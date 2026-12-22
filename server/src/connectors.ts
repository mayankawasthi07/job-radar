import type { TargetCompany } from '@job-portal/shared';

export interface RawJobPosting {
  id: string;
  companyId: string;
  companyName: string;
  title: string;
  location: string;
  postedAt: string;
  applyUrl: string;
  descriptionText: string;
}

export interface ConnectorResult {
  companyId: string;
  status: 'live' | 'portal-only' | 'error';
  jobs: RawJobPosting[];
  error?: string;
}

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const APPLE_CACHE_TTL_MS = 20 * 60 * 1000; // 20 minutes (polite rate-limit buffer for Apple)
const APPLE_DETAIL_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours per job detail
const cache = new Map<string, { fetchedAt: number; result: ConnectorResult }>();
const appleDetailCache = new Map<string, { fetchedAt: number; text: string }>();

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function stripHtml(html: string): string {
  if (!html) return '';
  return html
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchJson<T>(url: string, init?: RequestInit, timeoutMs = 8000): Promise<T> {
  const res = await fetch(url, {
    ...init,
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      'User-Agent': 'JobRadar/1.0 (Personal Career Tracker)',
      Accept: 'application/json',
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

async function fetchGreenhouse(company: TargetCompany): Promise<RawJobPosting[]> {
  if (!company.boardToken) return [];
  const url = `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(
    company.boardToken
  )}/jobs?content=true`;

  interface GhJob {
    id: number;
    title: string;
    absolute_url: string;
    updated_at?: string;
    first_published?: string;
    location?: { name?: string };
    content?: string;
  }

  const data = await fetchJson<{ jobs?: GhJob[] }>(url, undefined, 10000);
  return (data.jobs || []).map((job) => ({
    id: `${company.id}-gh-${job.id}`,
    companyId: company.id,
    companyName: company.name,
    title: job.title || 'Untitled Role',
    location: job.location?.name || 'Unspecified',
    postedAt: job.first_published || job.updated_at || new Date().toISOString(),
    applyUrl: job.absolute_url || company.indiaSearchUrl,
    descriptionText: stripHtml(job.content || ''),
  }));
}

async function fetchLever(company: TargetCompany): Promise<RawJobPosting[]> {
  if (!company.boardToken) return [];
  const url = `https://api.lever.co/v0/postings/${encodeURIComponent(
    company.boardToken
  )}?mode=json`;

  interface LeverJob {
    id: string;
    text: string;
    hostedUrl?: string;
    applyUrl?: string;
    createdAt?: number;
    categories?: { location?: string; allLocations?: string[] };
    descriptionPlain?: string;
    description?: string;
    lists?: { text?: string; content?: string }[];
  }

  const data = await fetchJson<LeverJob[]>(url);
  return (Array.isArray(data) ? data : []).map((job) => {
    const loc =
      job.categories?.allLocations?.join(', ') || job.categories?.location || 'Unspecified';
    const extraLists = (job.lists || [])
      .map((l) => `${l.text || ''} ${stripHtml(l.content || '')}`)
      .join(' ');
    return {
      id: `${company.id}-lv-${job.id}`,
      companyId: company.id,
      companyName: company.name,
      title: job.text || 'Untitled Role',
      location: loc,
      postedAt: job.createdAt ? new Date(job.createdAt).toISOString() : new Date().toISOString(),
      applyUrl: job.hostedUrl || job.applyUrl || company.indiaSearchUrl,
      descriptionText: `${job.descriptionPlain || stripHtml(job.description || '')} ${extraLists}`.trim(),
    };
  });
}

async function fetchAshby(company: TargetCompany): Promise<RawJobPosting[]> {
  if (!company.boardToken) return [];
  const url = `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(
    company.boardToken
  )}`;

  interface AshbyJob {
    id: string;
    title: string;
    location?: string;
    secondaryLocations?: { location?: string }[];
    isRemote?: boolean;
    publishedAt?: string;
    jobUrl?: string;
    applyUrl?: string;
    descriptionPlain?: string;
    descriptionHtml?: string;
  }

  const data = await fetchJson<{ jobs?: AshbyJob[] }>(url);
  return (data.jobs || []).map((job) => {
    const locs = [
      job.location,
      ...(job.secondaryLocations || []).map((s) => s.location),
      job.isRemote ? 'Remote' : undefined,
    ]
      .filter(Boolean)
      .join(' / ');
    return {
      id: `${company.id}-as-${job.id}`,
      companyId: company.id,
      companyName: company.name,
      title: job.title || 'Untitled Role',
      location: locs || 'Unspecified',
      postedAt: job.publishedAt || new Date().toISOString(),
      applyUrl: job.jobUrl || job.applyUrl || company.indiaSearchUrl,
      descriptionText: job.descriptionPlain || stripHtml(job.descriptionHtml || ''),
    };
  });
}

async function fetchSmartRecruiters(company: TargetCompany): Promise<RawJobPosting[]> {
  if (!company.boardToken) return [];
  const url = `https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(
    company.boardToken
  )}/postings?limit=100`;

  interface SrPosting {
    id: string;
    name: string;
    releasedDate?: string;
    location?: { city?: string; country?: string; remote?: boolean };
    department?: { label?: string };
    ref?: string;
  }

  const data = await fetchJson<{ content?: SrPosting[] }>(url);
  return (data.content || []).map((job) => {
    const locParts = [
      job.location?.city,
      job.location?.country?.toUpperCase() === 'IN' ? 'India' : job.location?.country,
      job.location?.remote ? 'Remote' : undefined,
    ].filter(Boolean);
    return {
      id: `${company.id}-sr-${job.id}`,
      companyId: company.id,
      companyName: company.name,
      title: job.name || 'Untitled Role',
      location: locParts.join(', ') || 'Unspecified',
      postedAt: job.releasedDate || new Date().toISOString(),
      applyUrl: `https://jobs.smartrecruiters.com/${company.boardToken}/${job.id}`,
      descriptionText: `${job.name} ${job.department?.label || ''}`,
    };
  });
}

function parseRelativeWorkdayDate(postedOn?: string): string {
  if (!postedOn) return new Date().toISOString();
  const lower = postedOn.toLowerCase();
  const now = Date.now();
  if (lower.includes('today')) return new Date(now).toISOString();
  if (lower.includes('yesterday')) return new Date(now - 86400000).toISOString();
  const daysMatch = lower.match(/(\d+)\+?\s*days?\s*ago/);
  if (daysMatch) {
    const days = parseInt(daysMatch[1], 10);
    return new Date(now - days * 86400000).toISOString();
  }
  return new Date(now - 35 * 86400000).toISOString();
}

async function fetchWorkday(company: TargetCompany): Promise<RawJobPosting[]> {
  if (!company.endpointUrl) return [];

  interface WdPosting {
    title: string;
    externalPath?: string;
    locationsText?: string;
    postedOn?: string;
    bulletFields?: string[];
  }

  const data = await fetchJson<{ jobPostings?: WdPosting[] }>(
    company.endpointUrl,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        appliedFacets: {},
        limit: 20,
        offset: 0,
        searchText: 'software engineer',
      }),
    },
    7000
  );

  const origin = new URL(company.endpointUrl).origin;
  return (data.jobPostings || []).map((job, idx) => ({
    id: `${company.id}-wd-${idx}-${job.externalPath || job.title.slice(0, 20)}`,
    companyId: company.id,
    companyName: company.name,
    title: job.title || 'Untitled Role',
    location: job.locationsText || 'Unspecified',
    postedAt: parseRelativeWorkdayDate(job.postedOn),
    applyUrl: job.externalPath
      ? `${origin}${job.externalPath.startsWith('/') ? '' : '/'}${job.externalPath}`
      : company.indiaSearchUrl,
    descriptionText: `${job.title} ${(job.bulletFields || []).join(' ')}`,
  }));
}

async function fetchAtlassian(company: TargetCompany): Promise<RawJobPosting[]> {
  interface AtlassianJob {
    id: string | number;
    title: string;
    locations?: string[];
    portalJobPost?: { portalUrl?: string; updatedDate?: string };
    overview?: string;
    responsibilities?: string;
    qualifications?: string;
  }

  const data = await fetchJson<AtlassianJob[]>(
    'https://www.atlassian.com/endpoint/careers/listings',
    undefined,
    15000
  );
  return (Array.isArray(data) ? data : []).map((job) => {
    const rawDate = job.portalJobPost?.updatedDate;
    const parsedTs = rawDate ? Date.parse(rawDate) : NaN;
    const postedAt = !Number.isNaN(parsedTs)
      ? new Date(parsedTs).toISOString()
      : new Date().toISOString();

    return {
      id: `${company.id}-at-${job.id}`,
      companyId: company.id,
      companyName: company.name,
      title: job.title || 'Untitled Role',
      location: (job.locations || []).join(' / ') || 'Unspecified',
      postedAt,
      applyUrl: job.portalJobPost?.portalUrl || company.indiaSearchUrl,
      descriptionText: stripHtml(
        `${job.overview || ''} ${job.responsibilities || ''} ${job.qualifications || ''}`
      ),
    };
  });
}

async function fetchEightfold(company: TargetCompany): Promise<RawJobPosting[]> {
  if (!company.endpointUrl) return [];

  interface EfPosition {
    id: number | string;
    name: string;
    location?: string;
    locations?: string[];
    t_create?: number;
    t_update?: number;
    canonicalPositionUrl?: string;
    job_description?: string;
    department?: string;
  }

  const data = await fetchJson<{ positions?: EfPosition[] }>(company.endpointUrl, undefined, 7000);
  return (data.positions || []).map((job) => {
    const ts = job.t_create || job.t_update;
    return {
      id: `${company.id}-ef-${job.id}`,
      companyId: company.id,
      companyName: company.name,
      title: job.name || 'Untitled Role',
      location: (job.locations && job.locations.join(' / ')) || job.location || 'Unspecified',
      postedAt: ts ? new Date(ts * 1000).toISOString() : new Date().toISOString(),
      applyUrl: job.canonicalPositionUrl || company.indiaSearchUrl,
      descriptionText: stripHtml(job.job_description || `${job.name} ${job.department || ''}`),
    };
  });
}

async function fetchApple(company: TargetCompany): Promise<RawJobPosting[]> {
  const headers: Record<string, string> = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    Accept: 'application/json, text/plain, */*',
    'Accept-Language': 'en-US,en;q=0.9',
    Referer: 'https://jobs.apple.com/en-in/search',
  };

  const csrfRes = await fetch('https://jobs.apple.com/api/v1/CSRFToken', {
    headers,
    signal: AbortSignal.timeout(9000),
  });
  if (!csrfRes.ok) {
    throw new Error(`Apple CSRF HTTP ${csrfRes.status}`);
  }

  const csrfToken = csrfRes.headers.get('x-apple-csrf-token') || '';
  const setCookies =
    typeof csrfRes.headers.getSetCookie === 'function'
      ? csrfRes.headers.getSetCookie()
      : [csrfRes.headers.get('set-cookie')].filter((v): v is string => Boolean(v));
  const cookieHeader = setCookies.map((c) => c.split(';')[0]).join('; ');

  interface AppleLoc {
    name?: string;
    city?: string;
    countryName?: string;
  }

  interface AppleJob {
    positionId?: string | number;
    id?: string;
    postingTitle?: string;
    transformedPostingTitle?: string;
    postDateInGMT?: string;
    jobSummary?: string;
    team?: { teamName?: string };
    locations?: AppleLoc[];
  }

  const collected: AppleJob[] = [];
  const seenIds = new Set<string>();

  for (let page = 1; page <= 4; page++) {
    if (page > 1) await sleep(350);
    const searchRes = await fetch('https://jobs.apple.com/api/v1/search', {
      method: 'POST',
      headers: {
        ...headers,
        'Content-Type': 'application/json',
        'X-Apple-CSRF-Token': csrfToken,
        Cookie: cookieHeader,
      },
      body: JSON.stringify({
        query: 'engineer',
        filters: { locations: ['postLocation-BGS'] },
        page,
        locale: 'en-in',
        sort: 'newest',
        format: { longDate: 'MMMM D, YYYY', mediumDate: 'MMM D, YYYY' },
      }),
      signal: AbortSignal.timeout(9000),
    });

    if (!searchRes.ok) {
      if (collected.length > 0) break;
      throw new Error(`Apple Search HTTP ${searchRes.status}`);
    }

    const data = (await searchRes.json()) as { res?: { searchResults?: AppleJob[] } };
    const list = data?.res?.searchResults || [];
    for (const item of list) {
      const pid = String(item.positionId || item.id || '');
      if (!pid || seenIds.has(pid)) continue;
      seenIds.add(pid);
      collected.push(item);
    }

    if (list.length < 20) break;
  }

  // Politely enrich frontend/UI/web/software roles with full Minimum Qualifications & stack text
  // (Apple search summaries omit Minimum Qualifications such as "9-15 years" and React/TS keywords)
  const APPLE_ENRICH_REGEX =
    /\b(ui|ux|front[\s-]*end|frontend|web|react|javascript|typescript|full[\s-]*stack|software\s+engineer)\b/i;
  let fetchedDetails = 0;
  const enrichedDescriptions = new Map<string, string>();

  const maxAppleDetails = process.env.VERCEL ? 5 : 15;
  const appleDetailTimeout = process.env.VERCEL ? 4000 : 5000;

  for (const job of collected) {
    const pid = String(job.positionId || job.id || '');
    const title = job.postingTitle || '';
    if (!pid || !APPLE_ENRICH_REGEX.test(title)) continue;

    const cachedDetail = appleDetailCache.get(pid);
    if (cachedDetail && Date.now() - cachedDetail.fetchedAt < APPLE_DETAIL_TTL_MS) {
      enrichedDescriptions.set(pid, cachedDetail.text);
      continue;
    }

    if (fetchedDetails >= maxAppleDetails) continue;
    fetchedDetails += 1;
    try {
      await sleep(180);
      const detRes = await fetch(
        `https://jobs.apple.com/api/v1/jobDetails/${encodeURIComponent(pid)}`,
        { headers, signal: AbortSignal.timeout(appleDetailTimeout) }
      );
      if (detRes.ok) {
        const detJson = (await detRes.json()) as {
          res?: {
            minimumQualifications?: string;
            preferredQualifications?: string;
            description?: string;
            responsibilities?: string;
          };
        };
        const r = detJson?.res;
        const fullText = stripHtml(
          `${r?.minimumQualifications || ''} ${r?.preferredQualifications || ''} ${r?.description || ''} ${r?.responsibilities || ''}`
        );
        if (fullText) {
          appleDetailCache.set(pid, { fetchedAt: Date.now(), text: fullText });
          enrichedDescriptions.set(pid, fullText);
        }
      }
    } catch {
      // fall back gracefully to jobSummary
    }
  }

  return collected.map((job) => {
    const pid = String(job.positionId || job.id || '');
    const locs = (job.locations || [])
      .map((l) => [l.name || l.city, l.countryName].filter(Boolean).join(', '))
      .filter(Boolean);
    const locationStr = locs.length > 0 ? locs.join(' / ') : 'Bengaluru, India';
    const slug = job.transformedPostingTitle ? `/${job.transformedPostingTitle}` : '';
    const applyUrl = pid
      ? `https://jobs.apple.com/en-in/details/${encodeURIComponent(pid)}${slug}`
      : company.indiaSearchUrl;

    const detailText = enrichedDescriptions.get(pid) || '';
    return {
      id: `${company.id}-ap-${pid}`,
      companyId: company.id,
      companyName: company.name,
      title: job.postingTitle || 'Untitled Role',
      location: locationStr,
      postedAt: job.postDateInGMT || new Date().toISOString(),
      applyUrl,
      descriptionText: stripHtml(
        `${job.postingTitle || ''} ${job.team?.teamName || ''} ${job.jobSummary || ''} ${detailText}`
      ),
    };
  });
}

async function fetchAmazon(company: TargetCompany): Promise<RawJobPosting[]> {
  interface AmzJob {
    id_icims?: string;
    id?: string;
    title?: string;
    normalized_location?: string;
    location?: string;
    city?: string;
    country_code?: string;
    posted_date?: string;
    job_path?: string;
    description?: string;
    basic_qualifications?: string;
    preferred_qualifications?: string;
  }

  const url =
    company.endpointUrl ||
    'https://www.amazon.jobs/en/search.json?normalized_country_code[]=IND&sort=recent&result_limit=100';

  const data = await fetchJson<{ jobs?: AmzJob[] }>(
    url,
    {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      },
    },
    10000
  );

  return (data.jobs || []).map((job) => {
    const id = String(job.id_icims || job.id || Math.random());
    const rawLoc = job.normalized_location || job.location || job.city || 'India';
    const loc =
      job.country_code === 'IND' && !/\bindia\b/i.test(rawLoc) ? `${rawLoc}, India` : rawLoc;
    const parsedDate = job.posted_date ? Date.parse(job.posted_date) : NaN;
    const postedAt = !Number.isNaN(parsedDate)
      ? new Date(parsedDate).toISOString()
      : new Date().toISOString();
    const applyUrl = job.job_path
      ? `https://www.amazon.jobs${job.job_path.startsWith('/') ? '' : '/'}${job.job_path}`
      : company.indiaSearchUrl;

    return {
      id: `${company.id}-amz-${id}`,
      companyId: company.id,
      companyName: company.name,
      title: job.title || 'Untitled Role',
      location: loc,
      postedAt,
      applyUrl,
      descriptionText: stripHtml(
        `${job.title || ''} ${job.basic_qualifications || ''} ${job.preferred_qualifications || ''} ${job.description || ''}`
      ),
    };
  });
}

async function fetchOracle(company: TargetCompany): Promise<RawJobPosting[]> {
  if (!company.endpointUrl) return [];

  interface OrcReq {
    Id?: string;
    Title?: string;
    PrimaryLocation?: string;
    PostedDate?: string;
    ShortDescriptionStr?: string;
    JobFunction?: string;
  }

  const data = await fetchJson<{ items?: Array<{ requisitionList?: OrcReq[] }> }>(
    company.endpointUrl,
    {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      },
    },
    10000
  );

  const list = data.items?.[0]?.requisitionList || [];
  const basePortal = company.indiaSearchUrl.replace(/\/requisitions.*$/i, '').replace(/\/$/, '');

  return list.map((job) => {
    const id = String(job.Id || Math.random());
    const parsedDate = job.PostedDate ? Date.parse(job.PostedDate) : NaN;
    const postedAt = !Number.isNaN(parsedDate)
      ? new Date(parsedDate).toISOString()
      : new Date().toISOString();

    return {
      id: `${company.id}-orc-${id}`,
      companyId: company.id,
      companyName: company.name,
      title: job.Title || 'Untitled Role',
      location: job.PrimaryLocation || 'India',
      postedAt,
      applyUrl: job.Id ? `${basePortal}/job/${encodeURIComponent(job.Id)}` : company.indiaSearchUrl,
      descriptionText: stripHtml(
        `${job.Title || ''} ${job.JobFunction || ''} ${job.ShortDescriptionStr || ''}`
      ),
    };
  });
}

async function fetchJibe(company: TargetCompany): Promise<RawJobPosting[]> {
  if (!company.endpointUrl) return [];

  interface JibeItem {
    data?: {
      slug?: string;
      req_id?: string;
      title?: string;
      city?: string;
      country?: string;
      location_name?: string;
      posted_date?: string;
      update_date?: string;
      create_date?: string;
      description?: string;
      apply_url?: string;
      meta_data?: { canonical_url?: string };
    };
  }

  const data = await fetchJson<{ jobs?: JibeItem[] }>(
    company.endpointUrl,
    {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      },
    },
    10000
  );

  return (data.jobs || []).map((item) => {
    const job = item.data || {};
    const id = String(job.slug || job.req_id || Math.random());
    const loc =
      [job.city, job.country].filter(Boolean).join(', ') || job.location_name || 'India';
    const rawDate = job.posted_date || job.update_date || job.create_date;
    const parsedDate = rawDate ? Date.parse(rawDate) : NaN;
    const postedAt = !Number.isNaN(parsedDate)
      ? new Date(parsedDate).toISOString()
      : new Date().toISOString();

    return {
      id: `${company.id}-jb-${id}`,
      companyId: company.id,
      companyName: company.name,
      title: job.title || 'Untitled Role',
      location: loc,
      postedAt,
      applyUrl: job.meta_data?.canonical_url || job.apply_url || company.indiaSearchUrl,
      descriptionText: stripHtml(`${job.title || ''} ${job.description || ''}`),
    };
  });
}

export async function fetchCompanyJobs(
  company: TargetCompany,
  bypassCache = false
): Promise<ConnectorResult> {
  if (company.ats === 'custom') {
    return { companyId: company.id, status: 'portal-only', jobs: [] };
  }

  const cacheKey = `${company.id}:${company.ats}:${company.boardToken || company.endpointUrl || ''}`;
  const cached = cache.get(cacheKey);
  const ttl = company.ats === 'apple' ? APPLE_CACHE_TTL_MS : CACHE_TTL_MS;
  if (!bypassCache && cached && Date.now() - cached.fetchedAt < ttl) {
    return cached.result;
  }

  try {
    let jobs: RawJobPosting[] = [];
    switch (company.ats) {
      case 'greenhouse':
        jobs = await fetchGreenhouse(company);
        break;
      case 'lever':
        jobs = await fetchLever(company);
        break;
      case 'ashby':
        jobs = await fetchAshby(company);
        break;
      case 'smartrecruiters':
        jobs = await fetchSmartRecruiters(company);
        break;
      case 'workday':
        jobs = await fetchWorkday(company);
        break;
      case 'atlassian':
        jobs = await fetchAtlassian(company);
        break;
      case 'eightfold':
        jobs = await fetchEightfold(company);
        break;
      case 'apple':
        jobs = await fetchApple(company);
        break;
      case 'amazon':
        jobs = await fetchAmazon(company);
        break;
      case 'oracle':
        jobs = await fetchOracle(company);
        break;
      case 'jibe':
        jobs = await fetchJibe(company);
        break;
      default:
        return { companyId: company.id, status: 'portal-only', jobs: [] };
    }

    const result: ConnectorResult = { companyId: company.id, status: 'live', jobs };
    cache.set(cacheKey, { fetchedAt: Date.now(), result });
    return result;
  } catch (err) {
    if (cached && cached.result.jobs.length > 0) {
      return cached.result;
    }
    return {
      companyId: company.id,
      status: 'error',
      jobs: [],
      error: (err as Error).message || 'Fetch failed',
    };
  }
}
