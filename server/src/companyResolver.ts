import type { AtsProviderType, TargetCompany } from '@job-portal/shared';

type KnownCompanyEntry = Omit<TargetCompany, 'enabled'> & { aliases?: string[] };

export const KNOWN_COMPANY_DIRECTORY: KnownCompanyEntry[] = [
  // Indian Product, Foodtech & Fintech
  {
    id: 'zomato',
    name: 'Zomato',
    aliases: ['zomato limited', 'eternal'],
    ats: 'smartrecruiters',
    boardToken: 'Zomato',
    careersUrl: 'https://www.zomato.com/careers',
    indiaSearchUrl: 'https://careers.smartrecruiters.com/Zomato',
    focus: 'frontend-heavy',
  },
  {
    id: 'swiggy',
    name: 'Swiggy',
    aliases: ['bundl technologies'],
    ats: 'smartrecruiters',
    boardToken: 'Swiggy',
    careersUrl: 'https://careers.swiggy.com/',
    indiaSearchUrl: 'https://careers.smartrecruiters.com/Swiggy',
    focus: 'frontend-heavy',
  },
  {
    id: 'phonepe',
    name: 'PhonePe',
    aliases: ['phonepe limited', 'phone pe'],
    ats: 'smartrecruiters',
    boardToken: 'PHONEPELIMITED',
    careersUrl: 'https://www.phonepe.com/careers/',
    indiaSearchUrl: 'https://careers.smartrecruiters.com/PHONEPELIMITED',
    focus: 'fintech',
  },
  {
    id: 'razorpay',
    name: 'Razorpay',
    aliases: ['razorpay software'],
    ats: 'greenhouse',
    boardToken: 'razorpaysoftwareprivatelimited',
    careersUrl: 'https://razorpay.com/jobs/',
    indiaSearchUrl: 'https://razorpay.com/jobs/',
    focus: 'fintech',
  },
  {
    id: 'meesho',
    name: 'Meesho',
    ats: 'lever',
    boardToken: 'meesho',
    careersUrl: 'https://www.meesho.io/jobs',
    indiaSearchUrl: 'https://jobs.lever.co/meesho',
    focus: 'frontend-heavy',
  },
  {
    id: 'cred',
    name: 'CRED',
    aliases: ['dreamplug'],
    ats: 'lever',
    boardToken: 'cred',
    careersUrl: 'https://careers.cred.club/',
    indiaSearchUrl: 'https://jobs.lever.co/cred',
    focus: 'fintech',
  },
  {
    id: 'postman',
    name: 'Postman',
    ats: 'workday',
    endpointUrl: 'https://postman.wd108.myworkdayjobs.com/wday/cxs/postman/careers/jobs',
    careersUrl: 'https://www.postman.com/company/careers/open-positions/',
    indiaSearchUrl: 'https://postman.wd108.myworkdayjobs.com/careers',
    focus: 'frontend-heavy',
  },
  {
    id: 'freshworks',
    name: 'Freshworks',
    ats: 'smartrecruiters',
    boardToken: 'Freshworks',
    careersUrl: 'https://www.freshworks.com/company/careers/',
    indiaSearchUrl: 'https://careers.smartrecruiters.com/Freshworks',
    focus: 'enterprise',
  },
  {
    id: 'canva',
    name: 'Canva',
    ats: 'smartrecruiters',
    boardToken: 'Canva',
    careersUrl: 'https://www.lifeatcanva.com/en/jobs/',
    indiaSearchUrl: 'https://www.lifeatcanva.com/en/jobs/',
    focus: 'frontend-heavy',
  },
  // Global Frontend-Heavy & Product Companies
  {
    id: 'figma',
    name: 'Figma',
    ats: 'greenhouse',
    boardToken: 'figma',
    careersUrl: 'https://www.figma.com/careers/',
    indiaSearchUrl: 'https://www.figma.com/careers/#job-openings',
    focus: 'frontend-heavy',
  },
  {
    id: 'notion',
    name: 'Notion',
    ats: 'ashby',
    boardToken: 'notion',
    careersUrl: 'https://www.notion.so/careers',
    indiaSearchUrl: 'https://www.notion.so/careers',
    focus: 'frontend-heavy',
  },
  {
    id: 'linear',
    name: 'Linear',
    ats: 'ashby',
    boardToken: 'linear',
    careersUrl: 'https://linear.app/careers',
    indiaSearchUrl: 'https://linear.app/careers',
    focus: 'frontend-heavy',
  },
  {
    id: 'vercel',
    name: 'Vercel',
    ats: 'greenhouse',
    boardToken: 'vercel',
    careersUrl: 'https://vercel.com/careers',
    indiaSearchUrl: 'https://vercel.com/careers',
    focus: 'frontend-heavy',
  },
  {
    id: 'cloudflare',
    name: 'Cloudflare',
    ats: 'greenhouse',
    boardToken: 'cloudflare',
    careersUrl: 'https://www.cloudflare.com/careers/',
    indiaSearchUrl: 'https://www.cloudflare.com/careers/jobs/',
    focus: 'enterprise',
  },
  {
    id: 'supabase',
    name: 'Supabase',
    ats: 'ashby',
    boardToken: 'supabase',
    careersUrl: 'https://supabase.com/careers',
    indiaSearchUrl: 'https://jobs.ashbyhq.com/supabase',
    focus: 'frontend-heavy',
  },
  {
    id: 'databricks',
    name: 'Databricks',
    ats: 'greenhouse',
    boardToken: 'databricks',
    careersUrl: 'https://www.databricks.com/company/careers',
    indiaSearchUrl: 'https://www.databricks.com/company/careers/open-positions',
    focus: 'enterprise',
  },
  {
    id: 'mongodb',
    name: 'MongoDB',
    ats: 'greenhouse',
    boardToken: 'mongodb',
    careersUrl: 'https://www.mongodb.com/careers',
    indiaSearchUrl: 'https://www.mongodb.com/careers/locations/bengaluru',
    focus: 'enterprise',
  },
  {
    id: 'coinbase',
    name: 'Coinbase',
    ats: 'greenhouse',
    boardToken: 'coinbase',
    careersUrl: 'https://www.coinbase.com/careers',
    indiaSearchUrl: 'https://www.coinbase.com/careers/positions',
    focus: 'fintech',
  },
  {
    id: 'ramp',
    name: 'Ramp',
    ats: 'ashby',
    boardToken: 'ramp',
    careersUrl: 'https://ramp.com/careers',
    indiaSearchUrl: 'https://ramp.com/careers',
    focus: 'fintech',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    ats: 'ashby',
    boardToken: 'openai',
    careersUrl: 'https://openai.com/careers',
    indiaSearchUrl: 'https://openai.com/careers/search/',
    focus: 'big-tech',
  },
  {
    id: 'discord',
    name: 'Discord',
    ats: 'greenhouse',
    boardToken: 'discord',
    careersUrl: 'https://discord.com/careers',
    indiaSearchUrl: 'https://discord.com/careers',
    focus: 'frontend-heavy',
  },
  {
    id: 'dropbox',
    name: 'Dropbox',
    ats: 'greenhouse',
    boardToken: 'dropbox',
    careersUrl: 'https://jobs.dropbox.com/',
    indiaSearchUrl: 'https://jobs.dropbox.com/all-jobs',
    focus: 'frontend-heavy',
  },
  {
    id: 'pinterest',
    name: 'Pinterest',
    ats: 'greenhouse',
    boardToken: 'pinterest',
    careersUrl: 'https://www.pinterestcareers.com/',
    indiaSearchUrl: 'https://www.pinterestcareers.com/jobs/',
    focus: 'frontend-heavy',
  },
  {
    id: 'reddit',
    name: 'Reddit',
    ats: 'greenhouse',
    boardToken: 'reddit',
    careersUrl: 'https://www.redditinc.com/careers',
    indiaSearchUrl: 'https://boards.greenhouse.io/reddit',
    focus: 'frontend-heavy',
  },
  {
    id: 'robinhood',
    name: 'Robinhood',
    ats: 'greenhouse',
    boardToken: 'robinhood',
    careersUrl: 'https://careers.robinhood.com/',
    indiaSearchUrl: 'https://boards.greenhouse.io/robinhood',
    focus: 'fintech',
  },
  {
    id: 'twilio',
    name: 'Twilio',
    ats: 'greenhouse',
    boardToken: 'twilio',
    careersUrl: 'https://www.twilio.com/en-us/company/jobs',
    indiaSearchUrl: 'https://boards.greenhouse.io/twilio',
    focus: 'enterprise',
  },
  {
    id: 'duolingo',
    name: 'Duolingo',
    ats: 'greenhouse',
    boardToken: 'duolingo',
    careersUrl: 'https://careers.duolingo.com/',
    indiaSearchUrl: 'https://careers.duolingo.com/',
    focus: 'frontend-heavy',
  },
  {
    id: 'palantir',
    name: 'Palantir',
    ats: 'lever',
    boardToken: 'palantir',
    careersUrl: 'https://www.palantir.com/careers/',
    indiaSearchUrl: 'https://jobs.lever.co/palantir',
    focus: 'enterprise',
  },
  // Portal-only well-known companies with real career URLs
  {
    id: 'uber',
    name: 'Uber',
    ats: 'custom',
    careersUrl: 'https://www.uber.com/in/en/careers/',
    indiaSearchUrl: 'https://www.uber.com/in/en/careers/list/?location=IND-Karnataka-Bangalore',
    focus: 'big-tech',
  },
  {
    id: 'microsoft',
    name: 'Microsoft',
    ats: 'custom',
    careersUrl: 'https://careers.microsoft.com/',
    indiaSearchUrl: 'https://jobs.careers.microsoft.com/global/en/search?lc=India',
    focus: 'big-tech',
  },
  {
    id: 'amazon',
    name: 'Amazon',
    ats: 'custom',
    careersUrl: 'https://www.amazon.jobs/en-gb',
    indiaSearchUrl: 'https://www.amazon.jobs/en-gb/locations/bangalore-india',
    focus: 'big-tech',
  },
  {
    id: 'adobe',
    name: 'Adobe',
    ats: 'custom',
    careersUrl: 'https://www.adobe.com/careers.html',
    indiaSearchUrl: 'https://careers.adobe.com/us/en/search-results?qcountry=India',
    focus: 'frontend-heavy',
  },
  {
    id: 'zepto',
    name: 'Zepto',
    ats: 'custom',
    careersUrl: 'https://www.zeptonow.com/careers',
    indiaSearchUrl: 'https://www.zeptonow.com/careers',
    focus: 'frontend-heavy',
  },
  {
    id: 'paytm',
    name: 'Paytm',
    ats: 'lever',
    boardToken: 'paytm',
    careersUrl: 'https://paytm.com/careers/',
    indiaSearchUrl: 'https://jobs.lever.co/paytm',
    focus: 'fintech',
  },
  {
    id: 'agoda',
    name: 'Agoda',
    ats: 'greenhouse',
    boardToken: 'agoda',
    careersUrl: 'https://careersatagoda.com/',
    indiaSearchUrl: 'https://careersatagoda.com/vacancies/',
    focus: 'frontend-heavy',
  },
  {
    id: 'jiostar',
    name: 'JioStar',
    aliases: ['jio star'],
    ats: 'workday',
    endpointUrl: 'https://jiostar.wd102.myworkdayjobs.com/wday/cxs/jiostar/JioStar/jobs',
    careersUrl: 'https://jiostar.wd102.myworkdayjobs.com/JioStar',
    indiaSearchUrl: 'https://jiostar.wd102.myworkdayjobs.com/JioStar',
    focus: 'frontend-heavy',
  },
  {
    id: 'hotstar',
    name: 'Hotstar',
    aliases: ['jiohotstar', 'disney hotstar'],
    ats: 'custom',
    careersUrl: 'https://jiostar.wd102.myworkdayjobs.com/JioStar',
    indiaSearchUrl: 'https://jiostar.wd102.myworkdayjobs.com/JioStar',
    focus: 'frontend-heavy',
  },
  {
    id: 'redbus',
    name: 'redBus',
    ats: 'smartrecruiters',
    boardToken: 'redBus',
    careersUrl: 'https://www.redbus.in/info/careers',
    indiaSearchUrl: 'https://careers.smartrecruiters.com/redBus',
    focus: 'frontend-heavy',
  },
  {
    id: 'jio',
    name: 'Jio',
    aliases: ['reliance jio'],
    ats: 'custom',
    careersUrl: 'https://careers.jio.com/',
    indiaSearchUrl: 'https://careers.jio.com/',
    focus: 'enterprise',
  },
  {
    id: 'cricbuzz',
    name: 'Cricbuzz',
    ats: 'custom',
    careersUrl: 'https://www.cricbuzz.com/careers',
    indiaSearchUrl: 'https://www.cricbuzz.com/careers',
    focus: 'frontend-heavy',
  },
  {
    id: 'booking-com',
    name: 'Booking.com',
    aliases: ['booking'],
    ats: 'custom',
    careersUrl: 'https://careers.booking.com/',
    indiaSearchUrl: 'https://jobs.booking.com/booking/jobs',
    focus: 'frontend-heavy',
  },
  {
    id: 'makemytrip',
    name: 'MakeMyTrip',
    aliases: ['mmt'],
    ats: 'custom',
    careersUrl: 'https://careers.makemytrip.com/',
    indiaSearchUrl: 'https://careers.makemytrip.com/',
    focus: 'frontend-heavy',
  },
  {
    id: 'goibibo',
    name: 'Goibibo',
    ats: 'custom',
    careersUrl: 'https://careers.makemytrip.com/',
    indiaSearchUrl: 'https://careers.makemytrip.com/',
    focus: 'frontend-heavy',
  },
  {
    id: 'cleartrip',
    name: 'Cleartrip',
    ats: 'custom',
    careersUrl: 'https://www.cleartrip.com/careers',
    indiaSearchUrl: 'https://www.cleartrip.com/careers',
    focus: 'frontend-heavy',
  },
  {
    id: 'abhibus',
    name: 'AbhiBus',
    ats: 'custom',
    careersUrl: 'https://www.abhibus.com/careers/',
    indiaSearchUrl: 'https://www.abhibus.com/careers/',
    focus: 'frontend-heavy',
  },
  {
    id: 'ola',
    name: 'Ola',
    aliases: ['ola cabs', 'olacabs'],
    ats: 'custom',
    careersUrl: 'https://www.olacabs.com/careers',
    indiaSearchUrl: 'https://www.olacabs.com/careers',
    focus: 'frontend-heavy',
  },
  {
    id: 'rapido',
    name: 'Rapido',
    ats: 'custom',
    careersUrl: 'https://www.rapido.bike/Careers',
    indiaSearchUrl: 'https://www.rapido.bike/Careers',
    focus: 'frontend-heavy',
  },
  {
    id: 'myntra',
    name: 'Myntra',
    ats: 'custom',
    careersUrl: 'https://careers.myntra.com/',
    indiaSearchUrl: 'https://careers.myntra.com/',
    focus: 'frontend-heavy',
  },
];

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .trim();
}

function hyphenSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function titleCaseCompact(value: string): string {
  return value
    .trim()
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join('');
}

export function isPlaceholderGoogleUrl(url?: string): boolean {
  if (!url || !url.trim()) return true;
  return /google\.com\/search/i.test(url);
}

export function buildAtsPortalUrl(
  ats: AtsProviderType,
  boardToken?: string,
  endpointUrl?: string
): string | null {
  if (boardToken) {
    const token = encodeURIComponent(boardToken.trim());
    switch (ats) {
      case 'greenhouse':
        return `https://job-boards.greenhouse.io/${token}`;
      case 'lever':
        return `https://jobs.lever.co/${token}`;
      case 'ashby':
        return `https://jobs.ashbyhq.com/${token}`;
      case 'smartrecruiters':
        return `https://careers.smartrecruiters.com/${token}`;
      default:
        break;
    }
  }
  if (endpointUrl) {
    try {
      const parsed = new URL(endpointUrl);
      if (ats === 'workday') {
        // Convert /wday/cxs/<tenant>/<site>/jobs -> https://<host>/<site>
        const m = parsed.pathname.match(/\/wday\/cxs\/[^/]+\/([^/]+)\/jobs/i);
        if (m) return `${parsed.origin}/${m[1]}`;
      }
      if (ats === 'eightfold') {
        return `${parsed.origin}/careers?location=India`;
      }
      if (ats === 'amazon') {
        return 'https://www.amazon.jobs/en/search?country=IND';
      }
      if (ats === 'apple') {
        return 'https://jobs.apple.com/en-in/search?location=bengaluru-BGS';
      }
      if (ats === 'oracle') {
        const siteMatch = endpointUrl.match(/siteNumber=([^,&]+)/i);
        if (siteMatch) {
          return `${parsed.origin}/hcmUI/CandidateExperience/en/sites/${siteMatch[1]}/requisitions?location=India`;
        }
      }
    } catch {
      // ignore invalid endpoint URL
    }
  }
  return null;
}

export function findKnownCompany(name: string): KnownCompanyEntry | undefined {
  const clean = name.trim().toLowerCase();
  const compact = slugify(name);
  return KNOWN_COMPANY_DIRECTORY.find(
    (entry) =>
      entry.name.toLowerCase() === clean ||
      entry.id.toLowerCase() === clean ||
      slugify(entry.name) === compact ||
      (entry.aliases || []).some((a) => a.toLowerCase() === clean || slugify(a) === compact)
  );
}

interface ProbeHit {
  ats: AtsProviderType;
  boardToken: string;
  portalUrl: string;
  jobCount: number;
}

async function probePublicAts(companyName: string): Promise<ProbeHit | null> {
  const compact = slugify(companyName);
  const hyphen = hyphenSlug(companyName);
  const titleCompact = titleCaseCompact(companyName);
  if (!compact) return null;

  const slugs = Array.from(new Set([compact, hyphen].filter(Boolean)));
  const srSlugs = Array.from(new Set([titleCompact, compact, compact.toUpperCase()].filter(Boolean)));

  const probes: Array<Promise<ProbeHit | null>> = [];

  for (const s of slugs) {
    probes.push(
      fetch(`https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(s)}/jobs`, {
        signal: AbortSignal.timeout(4000),
      })
        .then(async (r) => {
          if (!r.ok) return null;
          const d = (await r.json()) as { jobs?: unknown[] };
          if (!Array.isArray(d.jobs)) return null;
          return {
            ats: 'greenhouse' as const,
            boardToken: s,
            portalUrl: `https://boards.greenhouse.io/${encodeURIComponent(s)}`,
            jobCount: d.jobs.length,
          };
        })
        .catch(() => null)
    );

    probes.push(
      fetch(`https://api.lever.co/v0/postings/${encodeURIComponent(s)}?mode=json`, {
        signal: AbortSignal.timeout(4000),
      })
        .then(async (r) => {
          if (!r.ok) return null;
          const d = (await r.json()) as unknown[];
          if (!Array.isArray(d) || d.length === 0) return null;
          return {
            ats: 'lever' as const,
            boardToken: s,
            portalUrl: `https://jobs.lever.co/${encodeURIComponent(s)}`,
            jobCount: d.length,
          };
        })
        .catch(() => null)
    );

    probes.push(
      fetch(`https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(s)}`, {
        signal: AbortSignal.timeout(4000),
      })
        .then(async (r) => {
          if (!r.ok) return null;
          const d = (await r.json()) as { jobs?: unknown[] };
          if (!Array.isArray(d.jobs) || d.jobs.length === 0) return null;
          return {
            ats: 'ashby' as const,
            boardToken: s,
            portalUrl: `https://jobs.ashbyhq.com/${encodeURIComponent(s)}`,
            jobCount: d.jobs.length,
          };
        })
        .catch(() => null)
    );
  }

  for (const s of srSlugs) {
    probes.push(
      fetch(
        `https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(s)}/postings?limit=1`,
        { signal: AbortSignal.timeout(4000) }
      )
        .then(async (r) => {
          if (!r.ok) return null;
          const d = (await r.json()) as { totalFound?: number; content?: unknown[] };
          const count = typeof d.totalFound === 'number' ? d.totalFound : d.content?.length ?? 0;
          if (count <= 0) return null;
          return {
            ats: 'smartrecruiters' as const,
            boardToken: s,
            portalUrl: `https://careers.smartrecruiters.com/${encodeURIComponent(s)}`,
            jobCount: count,
          };
        })
        .catch(() => null)
    );
  }

  const results = (await Promise.all(probes)).filter((h): h is ProbeHit => h !== null);
  if (results.length === 0) return null;
  results.sort((a, b) => b.jobCount - a.jobCount);
  return results[0];
}

async function probeDirectCareersUrl(companyName: string): Promise<string | null> {
  const compact = slugify(companyName);
  if (!compact || compact.length < 2) return null;

  const candidates = [
    `https://www.${compact}.com/careers`,
    `https://careers.${compact}.com`,
    `https://${compact}.com/careers`,
  ];

  for (const candidate of candidates) {
    try {
      const res = await fetch(candidate, {
        method: 'GET',
        redirect: 'follow',
        signal: AbortSignal.timeout(3000),
        headers: { 'User-Agent': 'JobRadar/1.0' },
      });
      if (res.ok) {
        return res.url || candidate;
      }
    } catch {
      // try next candidate
    }
  }
  return null;
}

export async function resolveCompanyConfig(
  input: Partial<TargetCompany> & { name: string }
): Promise<TargetCompany> {
  const cleanName = input.name.trim();
  const baseId = input.id || `${hyphenSlug(cleanName)}-${Date.now().toString(36)}`;
  const hasRealUserUrl = !isPlaceholderGoogleUrl(input.careersUrl) || !isPlaceholderGoogleUrl(input.indiaSearchUrl);
  const userUrl = !isPlaceholderGoogleUrl(input.indiaSearchUrl)
    ? input.indiaSearchUrl!.trim()
    : !isPlaceholderGoogleUrl(input.careersUrl)
    ? input.careersUrl!.trim()
    : '';

  // 1. If user explicitly supplied a non-custom ATS + boardToken, verify/build its real portal URL
  if (input.ats && input.ats !== 'custom' && (input.boardToken || input.endpointUrl)) {
    const atsPortalUrl = buildAtsPortalUrl(input.ats, input.boardToken, input.endpointUrl);
    const known = findKnownCompany(cleanName);
    const resolvedUrl =
      userUrl ||
      (known && known.ats === input.ats ? known.indiaSearchUrl : '') ||
      atsPortalUrl ||
      known?.indiaSearchUrl ||
      `https://www.${slugify(cleanName)}.com/careers`;

    return {
      id: baseId,
      name: cleanName,
      ats: input.ats,
      boardToken: input.boardToken?.trim() || undefined,
      endpointUrl: input.endpointUrl?.trim() || undefined,
      careersUrl: userUrl || known?.careersUrl || resolvedUrl,
      indiaSearchUrl: resolvedUrl,
      focus: input.focus || known?.focus || 'frontend-heavy',
      enabled: input.enabled !== false,
    };
  }

  // 2. Check verified known-company directory (e.g., Zomato, Swiggy, PhonePe, Razorpay, Postman, etc.)
  const known = findKnownCompany(cleanName);
  if (known) {
    return {
      id: input.id || known.id,
      name: known.name,
      ats: known.ats,
      boardToken: known.boardToken,
      endpointUrl: known.endpointUrl,
      careersUrl: hasRealUserUrl ? userUrl : known.careersUrl,
      indiaSearchUrl: hasRealUserUrl ? userUrl : known.indiaSearchUrl,
      focus: input.focus || known.focus,
      enabled: input.enabled !== false,
    };
  }

  // 3. Auto-discover public ATS board (Greenhouse, Lever, Ashby, SmartRecruiters)
  const hit = await probePublicAts(cleanName);
  if (hit) {
    const resolvedUrl = userUrl || hit.portalUrl;
    return {
      id: baseId,
      name: cleanName,
      ats: hit.ats,
      boardToken: hit.boardToken,
      careersUrl: resolvedUrl,
      indiaSearchUrl: resolvedUrl,
      focus: input.focus || 'frontend-heavy',
      enabled: input.enabled !== false,
    };
  }

  // 4. Fallback: probe official company careers domain instead of Google search
  const directCareersUrl = userUrl || (await probeDirectCareersUrl(cleanName));
  const fallbackUrl =
    directCareersUrl || `https://www.${slugify(cleanName)}.com/careers`;

  return {
    id: baseId,
    name: cleanName,
    ats: 'custom',
    careersUrl: fallbackUrl,
    indiaSearchUrl: fallbackUrl,
    focus: input.focus || 'frontend-heavy',
    enabled: input.enabled !== false,
  };
}
