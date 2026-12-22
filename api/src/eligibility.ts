import type { EligibilityTier } from '@job-portal/shared';

const BENGALURU_REGEX = /\b(bengaluru|bangalore|blr|karnataka)\b/i;

const INDIA_LOCATION_REGEX =
  /\b(india|hyderabad|pune|mumbai|gurugram|gurgaon|noida|new\s*delhi|delhi\s*ncr|chennai|kolkata|ahmedabad|jaipur|kochi|indore|remote\s*[-–,/]\s*india|india\s*[-–,/]\s*remote)\b/i;

const REMOTE_SIGNAL_REGEX = /\b(remote|work\s*from\s*(?:home|anywhere)|distributed|anywhere)\b/i;

const GLOBAL_REMOTE_POSITIVE_REGEX =
  /\b(worldwide|global|anywhere|apac|asia[\s-]*pacific|international|any\s*location|remote\s*[-–,/]\s*global|remote\s*[-–,/]\s*apac|remote\s*[-–,/]\s*worldwide)\b/i;

const FOREIGN_ONLY_LOCATION_REGEX =
  /\b(us\s*only|usa\s*only|united\s*states|u\.s\.|north\s*america|canada|uk\s*only|united\s*kingdom|london|emea|europe|eu\s*only|germany|france|ireland|netherlands|spain|poland|australia|sydney|melbourne|singapore|japan|tokyo|brazil|latam|mexico|san\s*francisco|new\s*york|seattle|austin|boston|chicago|los\s*angeles|california|texas|washington|mountain\s*view|menlo\s*park|cupertino|dublin|amsterdam|berlin|paris|zurich|toronto|vancouver)\b/i;

const FOREIGN_AUTH_DISQUALIFIER_REGEX =
  /\b(must\s+(?:be\s+)?(?:located|reside|based)\s+in\s+(?:the\s+)?(?:us|u\.s\.|united\s*states|uk|canada|eu|europe)|authorized\s+to\s+work\s+in\s+(?:the\s+)?(?:us|u\.s\.|united\s*states|uk|canada)|us\s+work\s+authorization\s+required|united\s*states\s*only)\b/i;

export interface EligibilityResult {
  eligible: boolean;
  tier: EligibilityTier | null;
  remote: boolean;
}

export function isWithinDays(isoDate: string, daysWindow: number): boolean {
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return false;
  const now = Date.now();
  const maxAgeMs = daysWindow * 24 * 60 * 60 * 1000;
  // Allow slight future clock skew up to 48 hours
  return parsed <= now + 48 * 60 * 60 * 1000 && now - parsed <= maxAgeMs;
}

export function classifyIndiaEligibility(
  rawLocation: string,
  descriptionText = ''
): EligibilityResult {
  const loc = (rawLocation || '').trim();
  const isRemote = REMOTE_SIGNAL_REGEX.test(loc) || /\bfully\s+remote\b|\b100%\s+remote\b/i.test(descriptionText.slice(0, 800));

  // Priority 1: Bengaluru / Bangalore
  if (BENGALURU_REGEX.test(loc)) {
    return { eligible: true, tier: 'bengaluru', remote: isRemote };
  }

  // Priority 2: India (other cities or Remote - India)
  if (INDIA_LOCATION_REGEX.test(loc)) {
    return { eligible: true, tier: 'india', remote: isRemote };
  }

  // Priority 3: Global / APAC Remote eligible from India
  if (REMOTE_SIGNAL_REGEX.test(loc)) {
    const locBlocked = FOREIGN_ONLY_LOCATION_REGEX.test(loc);
    const jdBlocked = FOREIGN_AUTH_DISQUALIFIER_REGEX.test(descriptionText.slice(0, 3500));

    if (!locBlocked && !jdBlocked) {
      if (GLOBAL_REMOTE_POSITIVE_REGEX.test(loc) || GLOBAL_REMOTE_POSITIVE_REGEX.test(descriptionText.slice(0, 1200))) {
        return { eligible: true, tier: 'global-remote-india-eligible', remote: true };
      }
      // Plain "Remote" with no country mentioned -> include as verify-eligibility
      if (/^remote$/i.test(loc)) {
        return { eligible: true, tier: 'verify-eligibility', remote: true };
      }
    }
  }

  return { eligible: false, tier: null, remote: isRemote };
}

export function eligibilityPriority(tier: EligibilityTier): number {
  switch (tier) {
    case 'bengaluru':
      return 0;
    case 'india':
      return 1;
    case 'global-remote-india-eligible':
      return 2;
    case 'verify-eligibility':
      return 3;
  }
}

const YOE_PATTERNS: RegExp[] = [
  /(?:minimum(?:\s+of)?|at\s+least|requires?|with)\s+(\d{1,2})\s*(?:\+|plus)?\s*(?:[-–—]\s*\d{1,2}\s*)?(?:years?|yrs?)(?:'s?)?\s+(?:of\s+)?(?:[\w/,-]+\s+){0,5}(?:experience|exp\b|software|engineering|development|frontend|front-end|building|industry)/gi,
  /\b(\d{1,2})\s*\+\s*(?:years?|yrs?)(?:'s?)?\s+(?:of\s+)?(?:[\w/,-]+\s+){0,5}(?:experience|exp\b|software|engineering|development|frontend|front-end|building|hands-on|professional|industry)/gi,
  /\b(\d{1,2})\s*(?:-|to|–|—)\s*(\d{1,2})\s*\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:[\w/,-]+\s+){0,5}(?:experience|exp\b|software|engineering|development|frontend|front-end|professional|industry)/gi,
  /\b(\d{1,2})\s*\+\s*(?:years?|yrs?)\s+in\s+(?:software|engineering|frontend|web|product|tech)/gi,
];

export function extractTitleSeniorityFloor(title: string): number | undefined {
  if (/\bsenior\s+principal\b|\bdistinguished\b|\bvp\b|\bvice\s+president\b/i.test(title)) {
    return 12;
  }
  if (/\bprincipal\b|\bdirector\b|\bhead\s+of\b/i.test(title)) {
    return 10;
  }
  if (
    (/\bstaff\b/i.test(title) && !/\bsenior\s*\/\s*staff\b/i.test(title)) ||
    /\b(?:lead|tech\s*lead|team\s*lead|architect|engineering\s+manager)\b/i.test(title)
  ) {
    return 8;
  }
  if (/\bsenior\b|\bsr\.?\b|\bsde[\s-]*3\b|\bsde[\s-]*iii\b|\bl5\b/i.test(title)) {
    return 4;
  }
  return undefined;
}

export function extractRequiredMinYears(title: string, descriptionText: string): number | undefined {
  const candidates: number[] = [];

  for (const regex of YOE_PATTERNS) {
    regex.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(descriptionText)) !== null) {
      const yrs = parseInt(match[1], 10);
      if (yrs >= 1 && yrs <= 20) {
        candidates.push(yrs);
      }
    }
  }

  // Title-based minimum seniority floor for Staff/Lead/Principal/Director when JD omits explicit YoE
  const rawTitleFloor = extractTitleSeniorityFloor(title);
  const titleFloor = rawTitleFloor && rawTitleFloor >= 8 ? rawTitleFloor : undefined;

  // If multiple YoE requirements appear in the JD (e.g., "12+ years total, 5+ years React"),
  // the highest plausible requirement represents the overall seniority bar.
  const jdMax = candidates.length > 0 ? Math.max(...candidates) : undefined;

  if (jdMax !== undefined && titleFloor !== undefined) {
    return Math.max(jdMax, titleFloor);
  }
  return jdMax ?? titleFloor;
}

export function getCandidateEffectiveYears(
  candidateYears: number | undefined,
  candidateRoles: string[] = []
): number | undefined {
  let roleFloor = 0;
  for (const role of candidateRoles) {
    const floor = extractTitleSeniorityFloor(role);
    if (floor && floor > roleFloor) {
      roleFloor = floor;
    }
  }
  if (candidateYears === undefined) {
    return roleFloor > 0 ? roleFloor : undefined;
  }
  // If candidate's resume already holds a Staff/Lead/Principal title, reflect that seniority level
  return roleFloor > candidateYears ? roleFloor : candidateYears;
}

export function isExperienceEligible(
  title: string,
  requiredMinYears: number | undefined,
  candidateYears: number | undefined,
  maxStretchYears = 2,
  candidateRoles: string[] = []
): boolean {
  const effectiveYears = getCandidateEffectiveYears(candidateYears, candidateRoles);
  if (effectiveYears === undefined) return true;

  // Filter out intern / new grad roles for experienced candidates (3+ YoE)
  if (
    effectiveYears >= 3 &&
    /\b(intern|internship|co-op|new\s*grad|university\s*grad|campus\s*hire)\b/i.test(title)
  ) {
    return false;
  }

  // Filter out clearly junior / entry-level roles for Staff/Lead/Principal candidates (8+ YoE)
  if (
    effectiveYears >= 8 &&
    /\b(junior|jr\.?|entry[\s-]*level|associate\s+software|sde[\s-]*1\b|sde[\s-]*i\b)\b/i.test(title)
  ) {
    return false;
  }

  // Filter out Senior/Staff/Lead/Principal roles for entry-level/fresher resumes (<= 1 YoE)
  if (
    effectiveYears <= 1 &&
    /\b(senior|sr\.?|staff|lead|principal|architect|director|manager)\b/i.test(title)
  ) {
    return false;
  }

  if (requiredMinYears === undefined) return true;

  // If the candidate's resume ALREADY holds a matching seniority title (e.g. Lead/Staff/Principal),
  // allow roles up to their effective seniority + stretch even if raw YoE is slightly lower
  return requiredMinYears <= effectiveYears + maxStretchYears;
}
