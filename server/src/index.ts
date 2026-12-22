import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import multer from 'multer';
import type {
  AiAuthStatus,
  AiProviderId,
  CompanySyncSummary,
  JobOpening,
  JobsSearchResponse,
  ParsedResume,
  TargetCompany,
} from '@job-portal/shared';
import { DEFAULT_TARGET_COMPANIES } from './companies.js';
import { isPlaceholderGoogleUrl, resolveCompanyConfig } from './companyResolver.js';
import { decryptJson, encryptJson, safeCompare } from './crypto.js';
import { extractPdfText, parseResumeText } from './resumeParser.js';
import { fetchCompanyJobs } from './connectors.js';
import {
  classifyIndiaEligibility,
  eligibilityPriority,
  extractRequiredMinYears,
  isExperienceEligible,
  isWithinDays,
} from './eligibility.js';
import { isRoleRelevantToResume, scoreJobAgainstResume } from './atsScorer.js';
import { buildDeterministicTweaks } from './tweakAdvisor.js';
import { generateAiResumeTweaks } from './aiProviders.js';
import { createRateLimiter } from './rateLimit.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
});

const app = express();
const PORT = Number(process.env.PORT || 4003);
const IS_VERCEL = Boolean(process.env.VERCEL);
const IS_PROD = process.env.NODE_ENV === 'production' || IS_VERCEL;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:4000';
const SERVE_STATIC = !IS_VERCEL && (process.env.SERVE_STATIC === 'true' || IS_PROD);

// Trust first reverse proxy (Render / Vercel / Cloudflare) so req.ip and Secure cookies work over HTTPS
app.set('trust proxy', 1);

if (IS_PROD && !process.env.COOKIE_ENCRYPTION_SECRET) {
  console.warn(
    '[@job-portal/api] Warning: COOKIE_ENCRYPTION_SECRET is not set. Set a 32+ char secret in production env vars.'
  );
}

const searchLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 45,
  message: 'Job sync rate limit reached — please wait a couple of minutes before refreshing again.',
});
const resolveLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Company lookup rate limit reached — please wait a minute and try again.',
});
const resumeLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: 'Resume parsing rate limit reached — please wait a minute and try again.',
});
const aiLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 40,
  message: 'AI tweaks rate limit reached — please wait a minute and try again.',
});

const BYOK_COOKIE = 'jp_byok_key';
const OWNER_COOKIE = 'jp_owner_session';
const VALID_PROVIDERS: AiProviderId[] = ['gemini', 'openai', 'anthropic', 'openrouter'];

interface ByokCookiePayload {
  provider: AiProviderId;
  apiKey: string;
  model?: string;
}

interface OwnerCookiePayload {
  role: 'owner';
  issuedAt: number;
}

const ownerUsageByDate = new Map<string, number>();

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getOwnerDailyLimit(): number {
  return Number(process.env.OWNER_DAILY_LIMIT || 30);
}

function isOwnerCookieValid(rawCookie?: string): boolean {
  if (!rawCookie) return false;
  const parsed = decryptJson<OwnerCookiePayload>(rawCookie);
  return Boolean(parsed && parsed.role === 'owner');
}

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, true);
        return;
      }
      const allowed = [
        ...CORS_ORIGIN.split(',').map((s) => s.trim()),
        ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
        ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
          ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`]
          : []),
        'http://localhost:4000',
        'http://localhost:4001',
        'http://localhost:4002',
      ];
      if (allowed.includes(origin) || allowed.includes('*') || /\.vercel\.app$/i.test(origin)) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: '@job-portal/api',
    mode: IS_VERCEL ? 'vercel-serverless' : SERVE_STATIC ? 'single-origin-mfe' : 'api-only',
    timestamp: new Date().toISOString(),
  });
});

// Live target-company job search with 30-day freshness, India/Remote eligibility & ATS scoring
app.post('/api/jobs/search', searchLimiter, async (req, res) => {
  try {
    const body = (req.body || {}) as {
      resume?: ParsedResume | null;
      companies?: TargetCompany[];
      daysWindow?: number;
      atsThreshold?: number;
      refresh?: boolean;
      frontendOnly?: boolean;
      strictExperience?: boolean;
    };

    const daysWindow = Math.max(1, Math.min(90, Number(body.daysWindow || 30)));
    const atsThreshold = Math.max(30, Math.min(95, Number(body.atsThreshold || 70)));
    const refresh = Boolean(body.refresh);
    const frontendOnly = body.frontendOnly !== false; // default true
    const strictExperience = body.strictExperience !== false; // default true
    const resume = body.resume || null;

    const targetCompanies = (
      Array.isArray(body.companies) && body.companies.length > 0
        ? body.companies
        : DEFAULT_TARGET_COMPANIES
    ).filter((c) => c.enabled !== false);

    const results = await Promise.all(
      targetCompanies.map(async (rawCompany) => {
        const company =
          rawCompany.ats === 'custom' && isPlaceholderGoogleUrl(rawCompany.indiaSearchUrl)
            ? await resolveCompanyConfig(rawCompany)
            : rawCompany;
        const fetched = await fetchCompanyJobs(company, refresh);
        return { company, fetched };
      })
    );

    const allEligibleJobs: JobOpening[] = [];
    const companySummaries: CompanySyncSummary[] = [];

    for (const { company, fetched } of results) {
      let eligibleCount = 0;

      for (const raw of fetched.jobs) {
        if (!isWithinDays(raw.postedAt, daysWindow)) continue;
        if (frontendOnly && !isRoleRelevantToResume(raw.title, raw.descriptionText, resume)) continue;

        const elig = classifyIndiaEligibility(raw.location, raw.descriptionText);
        if (!elig.eligible || !elig.tier) continue;

        const requiredMinYears = extractRequiredMinYears(raw.title, raw.descriptionText);
        if (
          strictExperience &&
          !isExperienceEligible(
            raw.title,
            requiredMinYears,
            resume?.yearsOfExperience,
            2,
            resume?.roles || []
          )
        ) {
          continue;
        }

        const scored = scoreJobAgainstResume(
          raw.title,
          raw.descriptionText,
          resume,
          atsThreshold,
          requiredMinYears
        );
        eligibleCount += 1;

        allEligibleJobs.push({
          id: raw.id,
          companyId: raw.companyId,
          companyName: raw.companyName,
          title: raw.title,
          location: raw.location,
          eligibilityTier: elig.tier,
          remote: elig.remote,
          postedAt: raw.postedAt,
          applyUrl: raw.applyUrl,
          descriptionText: raw.descriptionText.slice(0, 4000),
          atsScore: scored.atsScore,
          bucket: scored.bucket,
          matchedSkills: scored.matchedSkills,
          missingSkills: scored.missingSkills,
          requiredMinYears,
        });
      }

      companySummaries.push({
        companyId: company.id,
        companyName: company.name,
        ats: company.ats,
        status: fetched.status,
        fetchedTotal: fetched.jobs.length,
        eligibleCount,
        error: fetched.error,
        indiaSearchUrl: company.indiaSearchUrl,
      });
    }

    // Sort: Bengaluru -> India -> Global Remote -> Verify; then ATS Score desc; then newest first
    allEligibleJobs.sort((a, b) => {
      const tierDiff = eligibilityPriority(a.eligibilityTier) - eligibilityPriority(b.eligibilityTier);
      if (tierDiff !== 0) return tierDiff;
      if (b.atsScore !== a.atsScore) return b.atsScore - a.atsScore;
      return Date.parse(b.postedAt) - Date.parse(a.postedAt);
    });

    const response: JobsSearchResponse = {
      jobs: allEligibleJobs,
      companySummaries,
      fetchedAt: new Date().toISOString(),
      daysWindow,
      atsThreshold,
    };

    res.json(response);
  } catch (err) {
    console.error('[jobs/search] failed:', err);
    res.status(500).json({ error: 'Failed to search live jobs.' });
  }
});

// Resolve a company's real ATS provider, board slug, and official careers portal URL
app.post('/api/companies/resolve', resolveLimiter, async (req, res) => {
  try {
    const body = (req.body || {}) as {
      company?: Partial<TargetCompany> & { name?: string };
      companies?: Array<Partial<TargetCompany> & { name?: string }>;
    };

    if (Array.isArray(body.companies)) {
      const valid = body.companies.filter(
        (c): c is Partial<TargetCompany> & { name: string } =>
          Boolean(c && typeof c.name === 'string' && c.name.trim())
      );
      const resolved = await Promise.all(valid.map((c) => resolveCompanyConfig(c)));
      res.json({ companies: resolved });
      return;
    }

    if (!body.company?.name || !body.company.name.trim()) {
      res.status(400).json({ error: 'Company name is required.' });
      return;
    }

    const resolved = await resolveCompanyConfig({
      ...body.company,
      name: body.company.name.trim(),
    });
    res.json({ company: resolved });
  } catch (err) {
    console.error('[companies/resolve] failed:', err);
    res.status(500).json({ error: 'Failed to resolve company ATS configuration.' });
  }
});

// Validate a custom Greenhouse / Lever / Ashby / SmartRecruiters board token before adding
app.post('/api/companies/validate', resolveLimiter, async (req, res) => {
  const company = req.body as TargetCompany;
  if (!company?.name || !company?.ats) {
    res.status(400).json({ error: 'Company name and ATS type are required.' });
    return;
  }
  let target = company;
  let result = await fetchCompanyJobs(target, true);

  // If the guessed slug/ATS failed, auto-resolve the company's real ATS board
  if (result.status === 'error') {
    const autoResolved = await resolveCompanyConfig({
      name: company.name,
      careersUrl: company.careersUrl,
      indiaSearchUrl: company.indiaSearchUrl,
    });
    if (autoResolved.ats !== 'custom') {
      const retry = await fetchCompanyJobs(autoResolved, true);
      if (retry.status === 'live') {
        target = autoResolved;
        result = retry;
      }
    }
  }

  res.json({
    ok: result.status === 'live' || result.status === 'portal-only',
    status: result.status,
    totalJobsFound: result.jobs.length,
    resolvedCompany: target,
    error: result.error,
  });
});

// Parse uploaded PDF/TXT resume (in-memory only, never saved to disk) or pasted text
app.post('/api/resume/parse', resumeLimiter, upload.single('resume'), async (req, res) => {
  try {
    if (req.file) {
      const { originalname, mimetype, buffer } = req.file;
      const lower = originalname.toLowerCase();
      let text = '';

      if (mimetype === 'application/pdf' || lower.endsWith('.pdf')) {
        text = await extractPdfText(buffer);
      } else if (mimetype.startsWith('text/') || lower.endsWith('.txt') || lower.endsWith('.md')) {
        text = buffer.toString('utf8');
      } else {
        res.status(400).json({ error: 'Unsupported file type. Please upload a PDF or TXT resume.' });
        return;
      }

      if (!text || text.trim().length < 40) {
        res.status(422).json({
          error: 'Could not extract readable text from this PDF. Try a text-based PDF or paste your resume text.',
        });
        return;
      }

      const parsed = parseResumeText(text, originalname);
      res.json({ resume: parsed });
      return;
    }

    const { text, fileName } = req.body as { text?: string; fileName?: string };
    if (!text || typeof text !== 'string' || text.trim().length < 40) {
      res.status(400).json({ error: 'Please upload a PDF/TXT file or paste at least 40 characters of resume text.' });
      return;
    }

    const parsed = parseResumeText(text, fileName?.trim() || 'Pasted Resume.txt');
    res.json({ resume: parsed });
  } catch (err) {
    console.error('[resume/parse] failed:', err);
    res.status(500).json({ error: 'Failed to parse resume. Please try another PDF or paste text directly.' });
  }
});

// Initial target companies registry
app.get('/api/companies', (_req, res) => {
  res.json({
    companies: DEFAULT_TARGET_COMPANIES,
    total: DEFAULT_TARGET_COMPANIES.length,
  });
});

// AI auth status (scoped to /api/ai so cookies are ONLY sent to /api/ai/*)
app.get('/api/ai/status', (req, res) => {
  const byokRaw = req.cookies?.[BYOK_COOKIE] as string | undefined;
  const byok = byokRaw ? decryptJson<ByokCookiePayload>(byokRaw) : null;
  const ownerUnlocked = isOwnerCookieValid(req.cookies?.[OWNER_COOKIE] as string | undefined);
  const usedToday = ownerUsageByDate.get(getTodayKey()) ?? 0;

  const status: AiAuthStatus = {
    byokConfigured: Boolean(byok?.apiKey),
    byokProvider: byok?.provider ?? null,
    byokModel: byok?.model ?? null,
    ownerUnlocked,
    ownerRemainingToday: ownerUnlocked
      ? Math.max(0, getOwnerDailyLimit() - usedToday)
      : null,
  };

  res.json(status);
});

// Store user's BYOK key in an AES-256-GCM encrypted HttpOnly cookie (zero DB storage)
app.post('/api/ai/key', (req, res) => {
  const { provider, apiKey, model, persistDays } = req.body as {
    provider?: AiProviderId;
    apiKey?: string;
    model?: string;
    persistDays?: number;
  };

  if (!provider || !VALID_PROVIDERS.includes(provider)) {
    res.status(400).json({ error: 'Invalid AI provider selected.' });
    return;
  }
  if (!apiKey || typeof apiKey !== 'string' || apiKey.trim().length < 8) {
    res.status(400).json({ error: 'Please provide a valid API key.' });
    return;
  }

  const encrypted = encryptJson<ByokCookiePayload>({
    provider,
    apiKey: apiKey.trim(),
    model: model?.trim() || undefined,
  });

  const cookieOptions = {
    httpOnly: true,
    secure: IS_PROD,
    sameSite: 'strict' as const,
    path: '/api/ai',
    ...(persistDays && persistDays > 0
      ? { maxAge: Math.min(persistDays, 7) * 24 * 60 * 60 * 1000 }
      : {}),
  };

  res.cookie(BYOK_COOKIE, encrypted, cookieOptions);
  res.json({
    ok: true,
    provider,
    sessionOnly: !(persistDays && persistDays > 0),
  });
});

app.delete('/api/ai/key', (_req, res) => {
  res.clearCookie(BYOK_COOKIE, {
    httpOnly: true,
    secure: IS_PROD,
    sameSite: 'strict',
    path: '/api/ai',
  });
  res.json({ ok: true });
});

// Owner-only unlock (for your personal server-side GEMINI_API_KEY)
app.post('/api/ai/owner/unlock', (req, res) => {
  const expectedSecret = process.env.OWNER_SECRET;
  const { passphrase } = req.body as { passphrase?: string };

  if (!expectedSecret) {
    res.status(503).json({
      error: 'Owner mode is not configured on this server (missing OWNER_SECRET).',
    });
    return;
  }
  if (!passphrase || !safeCompare(passphrase, expectedSecret)) {
    res.status(401).json({ error: 'Invalid owner passphrase.' });
    return;
  }

  const token = encryptJson<OwnerCookiePayload>({
    role: 'owner',
    issuedAt: Date.now(),
  });

  res.cookie(OWNER_COOKIE, token, {
    httpOnly: true,
    secure: IS_PROD,
    sameSite: 'strict',
    path: '/api/ai',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.json({ ok: true, ownerUnlocked: true });
});

app.delete('/api/ai/owner/lock', (_req, res) => {
  res.clearCookie(OWNER_COOKIE, {
    httpOnly: true,
    secure: IS_PROD,
    sameSite: 'strict',
    path: '/api/ai',
  });
  res.json({ ok: true, ownerUnlocked: false });
});

// ATS Tweak Advisor: instant deterministic analysis + optional BYOK / Owner-only AI bullet rewrites
app.post('/api/ai/tweaks', aiLimiter, async (req, res) => {
  try {
    const { job, resume, useAi } = req.body as {
      job?: Pick<JobOpening, 'id' | 'title' | 'companyName' | 'descriptionText'>;
      resume?: ParsedResume | null;
      useAi?: boolean;
    };

    if (!job?.title) {
      res.status(400).json({ error: 'Job details (title and description) are required.' });
      return;
    }

    const report = buildDeterministicTweaks(
      {
        id: job.id || 'custom-jd',
        title: job.title,
        companyName: job.companyName || 'Target Company',
        descriptionText: job.descriptionText || '',
      },
      resume || null
    );

    if (!useAi) {
      res.json({ report });
      return;
    }

    // Priority 1: User's own BYOK encrypted HttpOnly cookie
    const byokRaw = req.cookies?.[BYOK_COOKIE] as string | undefined;
    const byok = byokRaw ? decryptJson<ByokCookiePayload>(byokRaw) : null;

    if (byok?.apiKey) {
      const aiTweaks = await generateAiResumeTweaks({
        provider: byok.provider,
        apiKey: byok.apiKey,
        model: byok.model,
        jobTitle: job.title,
        companyName: job.companyName || 'Target Company',
        jobDescription: job.descriptionText || '',
        matchedSkills: report.matchedKeywords,
        missingSkills: report.missingKeywords,
        resumeSkills: resume?.skills || [],
        resumeBullets: resume?.bullets || [],
      });
      res.json({
        report: {
          ...report,
          tweaks: aiTweaks.length > 0 ? aiTweaks : report.tweaks,
          source: 'ai-byok',
        },
      });
      return;
    }

    // Priority 2: Owner-only server GEMINI_API_KEY (strictly protected behind Owner cookie + daily cap)
    const ownerUnlocked = isOwnerCookieValid(req.cookies?.[OWNER_COOKIE] as string | undefined);
    const serverGeminiKey = process.env.GEMINI_API_KEY;

    if (ownerUnlocked && serverGeminiKey) {
      const today = getTodayKey();
      const usedToday = ownerUsageByDate.get(today) ?? 0;
      if (usedToday >= getOwnerDailyLimit()) {
        res.status(429).json({
          error: `Owner daily Gemini limit (${getOwnerDailyLimit()}) reached for today.`,
          report,
        });
        return;
      }

      const aiTweaks = await generateAiResumeTweaks({
        provider: 'gemini',
        apiKey: serverGeminiKey,
        jobTitle: job.title,
        companyName: job.companyName || 'Target Company',
        jobDescription: job.descriptionText || '',
        matchedSkills: report.matchedKeywords,
        missingSkills: report.missingKeywords,
        resumeSkills: resume?.skills || [],
        resumeBullets: resume?.bullets || [],
      });

      ownerUsageByDate.set(today, usedToday + 1);
      res.json({
        report: {
          ...report,
          tweaks: aiTweaks.length > 0 ? aiTweaks : report.tweaks,
          source: 'ai-owner',
        },
      });
      return;
    }

    res.status(401).json({
      error: 'No AI key configured. Click "Configure AI Key (BYOK)" to add your own Gemini, OpenAI, Claude, or OpenRouter key.',
      report,
    });
  } catch (err) {
    console.error('[ai/tweaks] failed:', err);
    res.status(502).json({
      error: (err as Error).message || 'AI provider request failed.',
    });
  }
});

// Optional single-origin static hosting for $0 free-tier deployments (Render Free, etc.)
if (SERVE_STATIC) {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const workspaceRoot = path.resolve(__dirname, '..', '..');
  const shellDist = path.join(workspaceRoot, 'apps', 'shell', 'dist');
  const resumeDist = path.join(workspaceRoot, 'apps', 'resume-studio', 'dist');
  const feedDist = path.join(workspaceRoot, 'apps', 'job-feed', 'dist');

  const remoteStaticOpts = {
    setHeaders: (res: express.Response, filePath: string) => {
      res.setHeader('Access-Control-Allow-Origin', '*');
      if (filePath.endsWith('remoteEntry.js')) {
        res.setHeader('Cache-Control', 'no-cache');
      } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
    },
  };

  if (fs.existsSync(resumeDist)) {
    app.use('/remotes/resume-studio', express.static(resumeDist, remoteStaticOpts));
  }
  if (fs.existsSync(feedDist)) {
    app.use('/remotes/job-feed', express.static(feedDist, remoteStaticOpts));
  }
  if (fs.existsSync(shellDist)) {
    app.use(express.static(shellDist));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/remotes/')) {
        next();
        return;
      }
      res.sendFile(path.join(shellDist, 'index.html'));
    });
  }
}

if (!IS_VERCEL) {
  app.listen(PORT, () => {
    console.log(`[@job-portal/api] listening on http://localhost:${PORT}`);
  });
}

export default app;
