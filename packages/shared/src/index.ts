export type AtsProviderType =
  | 'greenhouse'
  | 'lever'
  | 'ashby'
  | 'smartrecruiters'
  | 'workday'
  | 'eightfold'
  | 'atlassian'
  | 'apple'
  | 'amazon'
  | 'oracle'
  | 'jibe'
  | 'custom';

export interface TargetCompany {
  id: string;
  name: string;
  ats: AtsProviderType;
  boardToken?: string;
  /** Optional provider-specific endpoint URL (e.g. Workday CXS URL or Eightfold base URL) */
  endpointUrl?: string;
  careersUrl: string;
  indiaSearchUrl: string;
  focus: 'frontend-heavy' | 'fintech' | 'big-tech' | 'enterprise';
  enabled: boolean;
}

export interface CompanySyncSummary {
  companyId: string;
  companyName: string;
  ats: AtsProviderType;
  status: 'live' | 'portal-only' | 'error';
  fetchedTotal: number;
  eligibleCount: number;
  error?: string;
  indiaSearchUrl: string;
}

export interface JobsSearchResponse {
  jobs: JobOpening[];
  companySummaries: CompanySyncSummary[];
  fetchedAt: string;
  daysWindow: number;
  atsThreshold: number;
}

export type EligibilityTier =
  | 'bengaluru'
  | 'india'
  | 'global-remote-india-eligible'
  | 'verify-eligibility';

export type JobMatchBucket = 'strong-match' | 'needs-tweaks';

export interface JobOpening {
  id: string;
  companyId: string;
  companyName: string;
  title: string;
  location: string;
  eligibilityTier: EligibilityTier;
  remote: boolean;
  postedAt: string; // ISO date string
  applyUrl: string;
  descriptionText: string;
  atsScore: number; // 0-100
  bucket: JobMatchBucket;
  matchedSkills: string[];
  missingSkills: string[];
  requiredMinYears?: number;
}

export interface ParsedResume {
  fileName: string;
  uploadedAt: string;
  rawText: string;
  candidateName?: string;
  location?: string;
  yearsOfExperience?: number;
  skills: string[];
  roles: string[];
  bullets: string[];
}

export type AiProviderId = 'gemini' | 'openai' | 'anthropic' | 'openrouter';

export interface AiAuthStatus {
  byokConfigured: boolean;
  byokProvider: AiProviderId | null;
  byokModel: string | null;
  ownerUnlocked: boolean;
  ownerRemainingToday: number | null;
}

export interface ResumeTweakSuggestion {
  targetSection: string;
  existingBullet?: string;
  suggestedTweak: string;
  missingKeywordsAddressed: string[];
  reason: string;
}

export interface AtsAnalysisReport {
  jobId: string;
  overallScore: number;
  skillsScore: number;
  roleScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  tweaks: ResumeTweakSuggestion[];
  source: 'deterministic' | 'ai-byok' | 'ai-owner';
}

const KNOWN_COMPANY_DOMAINS: Record<string, string> = {
  airbnb: 'airbnb.com',
  stripe: 'stripe.com',
  rubrik: 'rubrik.com',
  okta: 'okta.com',
  groww: 'groww.in',
  atlassian: 'atlassian.com',
  wellsfargo: 'wellsfargo.com',
  netflix: 'netflix.com',
  americanexpress: 'americanexpress.com',
  walmart: 'walmart.com',
  walmartglobaltech: 'walmart.com',
  fujitsu: 'fujitsu.com',
  samsung: 'samsung.com',
  rippling: 'rippling.com',
  upstox: 'upstox.com',
  apple: 'apple.com',
  google: 'google.com',
  bytedance: 'bytedance.com',
  jpmorgan: 'jpmorganchase.com',
  jpmorganchase: 'jpmorganchase.com',
  morganstanley: 'morganstanley.com',
  flipkart: 'flipkart.com',
  zerodha: 'zerodha.com',
  zomato: 'zomato.com',
  swiggy: 'swiggy.com',
  phonepe: 'phonepe.com',
  razorpay: 'razorpay.com',
  meesho: 'meesho.com',
  cred: 'cred.club',
  postman: 'postman.com',
  freshworks: 'freshworks.com',
  canva: 'canva.com',
  figma: 'figma.com',
  notion: 'notion.so',
  linear: 'linear.app',
  vercel: 'vercel.com',
  cloudflare: 'cloudflare.com',
  supabase: 'supabase.com',
  databricks: 'databricks.com',
  mongodb: 'mongodb.com',
  coinbase: 'coinbase.com',
  ramp: 'ramp.com',
  openai: 'openai.com',
  discord: 'discord.com',
  dropbox: 'dropbox.com',
  pinterest: 'pinterest.com',
  reddit: 'reddit.com',
  robinhood: 'robinhood.com',
  twilio: 'twilio.com',
  duolingo: 'duolingo.com',
  palantir: 'palantir.com',
  uber: 'uber.com',
  microsoft: 'microsoft.com',
  amazon: 'amazon.com',
  adobe: 'adobe.com',
  zepto: 'zeptonow.com',
  paytm: 'paytm.com',
  myntra: 'myntra.com',
  jio: 'jio.com',
  jiostar: 'jiostar.com',
  hotstar: 'hotstar.com',
  jiohotstar: 'hotstar.com',
  cricbuzz: 'cricbuzz.com',
  booking: 'booking.com',
  bookingcom: 'booking.com',
  makemytrip: 'makemytrip.com',
  agoda: 'agoda.com',
  goibibo: 'goibibo.com',
  cleartrip: 'cleartrip.com',
  redbus: 'redbus.in',
  abhibus: 'abhibus.com',
  ola: 'olacabs.com',
  olacabs: 'olacabs.com',
  rapido: 'rapido.bike',
  sprinklr: 'sprinklr.com',
  sprinkler: 'sprinklr.com',
  cisco: 'cisco.com',
  sap: 'sap.com',
  saplabs: 'sap.com',
  salesforce: 'salesforce.com',
  standardchartered: 'sc.com',
  deutschebank: 'db.com',
  rakuten: 'rakuten.com',
  barclays: 'barclays.co.uk',
  bcg: 'bcg.com',
  bostonconsultinggroup: 'bcg.com',
  mckinsey: 'mckinsey.com',
  mckinseycompany: 'mckinsey.com',
  oracle: 'oracle.com',
  cleartax: 'cleartax.in',
  siemens: 'siemens.com',
  akamai: 'akamai.com',
  akamaitechnologies: 'akamai.com',
  tesco: 'tesco.com',
  coursera: 'coursera.org',
  udemy: 'udemy.com',
};

const GENERIC_ATS_HOSTS = [
  'greenhouse.io',
  'lever.co',
  'ashbyhq.com',
  'smartrecruiters.com',
  'myworkdayjobs.com',
  'myworkdaysite.com',
  'eightfold.ai',
  'oraclecloud.com',
  'google.com',
];

export function getCompanyDomain(companyName: string, careersUrl?: string): string | null {
  const key = companyName.toLowerCase().replace(/[^a-z0-9]+/g, '');
  if (KNOWN_COMPANY_DOMAINS[key]) {
    return KNOWN_COMPANY_DOMAINS[key];
  }

  if (careersUrl) {
    try {
      const host = new URL(careersUrl).hostname.replace(/^www\./i, '').toLowerCase();
      const isGenericAts = GENERIC_ATS_HOSTS.some(
        (atsHost) => host === atsHost || host.endsWith(`.${atsHost}`)
      );
      if (host && !isGenericAts) {
        const parts = host.split('.');
        if (parts.length >= 2) {
          return parts.slice(-2).join('.');
        }
        return host;
      }
    } catch {
      // ignore invalid URL
    }
  }

  return key.length >= 2 ? `${key}.com` : null;
}

export function getCompanyLogoUrl(companyName: string, careersUrl?: string): string | null {
  const domain = getCompanyDomain(companyName, careersUrl);
  if (!domain) return null;
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
}
