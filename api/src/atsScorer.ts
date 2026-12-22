import type { JobMatchBucket, ParsedResume } from '@job-portal/shared';
import { SKILL_RULES } from './resumeParser.js';
import { getCandidateEffectiveYears } from './eligibility.js';

export type CareerDomain =
  | 'frontend'
  | 'backend'
  | 'fullstack'
  | 'mobile'
  | 'data-ml'
  | 'devops-sre'
  | 'security'
  | 'qa-sdet'
  | 'management'
  | 'product'
  | 'design'
  | 'software-general';

const DOMAIN_TITLE_PATTERNS: Record<Exclude<CareerDomain, 'software-general'>, RegExp> = {
  frontend:
    /\b(front[\s-]*end|frontend|ui\s+(?:engineer|developer)|web\s+(?:engineer|developer)|react|angular|vue|next\.?js|design\s+system)\b/i,
  backend:
    /\b(back[\s-]*end|backend|distributed\s+systems?|systems?\s+engineer|api\s+engineer|server[\s-]*side|database\s+engineer|storage\s+engineer|payments?\s+engineer|core\s+engineer)\b/i,
  fullstack: /\b(full[\s-]*stack|product\s+engineer)\b/i,
  mobile: /\b(ios\b|android\b|mobile\s+(?:engineer|developer)|react\s+native|flutter|swift)\b/i,
  'data-ml':
    /\b(machine\s+learning|ml\s+engineer|ai\s+engineer|data\s+(?:scientist|engineer|analyst)|applied\s+scientist|research\s+scientist|nlp|computer\s+vision|llm\s+engineer)\b/i,
  'devops-sre':
    /\b(devops|sre\b|site\s+reliability|infrastructure\s+engineer|cloud\s+engineer|platform\s+engineer|kubernetes|release\s+engineer)\b/i,
  security:
    /\b(security\s+engineer|appsec|infosec|cybersecurity|cryptography|threat|identity\s+security)\b/i,
  'qa-sdet':
    /\b(qa\s+engineer|quality\s+(?:engineer|assurance)|sdet\b|test\s+(?:engineer|automation)|automation\s+engineer)\b/i,
  management:
    /\b(engineering\s+manager|head\s+of\s+engineering|director\s+of\s+engineering|vp\s+of\s+engineering|software\s+development\s+manager|technical\s+program\s+manager)\b/i,
  product: /\b(product\s+manager|group\s+product|technical\s+product\s+manager|apm\b)\b/i,
  design: /\b(product\s+designer|ux\s+designer|ui\/ux\s+designer|interaction\s+designer|design\s+lead)\b/i,
};

const GENERAL_SOFTWARE_TITLE_REGEX =
  /\b(software\s+engineer|software\s+developer|sde\b|sde[\s-]*[1-4i]+|member\s+of\s+technical\s+staff|mts\b|application\s+engineer|solutions?\s+engineer|solutions?\s+architect|software\s+architect|forward\s+deployed\s+engineer|tech(?:nical)?\s+lead)\b/i;

const UNRELATED_NON_TECH_REGEX =
  /\b(account\s+executive|sales\s+rep|recruiter|talent\s+acquisition|legal\s+counsel|payroll|accounting|tax\s+manager|facilities|receptionist|executive\s+assistant|driver|warehouse|nurse|physician|chef|barista|marketing\s+coordinator|brand\s+manager|supply\s+chain|procurement)\b/i;

const ENGINEERING_DOMAINS: CareerDomain[] = [
  'frontend',
  'backend',
  'fullstack',
  'mobile',
  'data-ml',
  'devops-sre',
  'security',
  'qa-sdet',
  'management',
  'software-general',
];

export interface AtsScoreResult {
  atsScore: number;
  bucket: JobMatchBucket;
  matchedSkills: string[];
  missingSkills: string[];
  skillsScore: number;
  roleScore: number;
}

export function extractJdSkills(title: string, descriptionText: string): string[] {
  const combined = `${title}\n${descriptionText}`;
  const found: string[] = [];
  for (const rule of SKILL_RULES) {
    if (rule.pattern.test(combined)) {
      found.push(rule.label);
    }
  }
  return found;
}

export function detectJobDomains(title: string, descriptionText = ''): CareerDomain[] {
  const domains: CareerDomain[] = [];
  for (const [domain, regex] of Object.entries(DOMAIN_TITLE_PATTERNS) as Array<
    [Exclude<CareerDomain, 'software-general'>, RegExp]
  >) {
    if (regex.test(title)) {
      domains.push(domain);
    }
  }

  if (GENERAL_SOFTWARE_TITLE_REGEX.test(title)) {
    domains.push('software-general');
  }

  // Fallback: generic "Engineer / Developer / Architect" titles check JD text for domain hints
  if (domains.length === 0 && /\b(engineer|developer|architect)\b/i.test(title)) {
    const snippet = descriptionText.slice(0, 1500);
    if (/\b(react|typescript|javascript|frontend|front-end|next\.js|css|html)\b/i.test(snippet)) {
      domains.push('frontend');
    }
    if (/\b(microservices|distributed\s+systems|golang|java|kafka|postgresql|backend)\b/i.test(snippet)) {
      domains.push('backend');
    }
    if (/\b(kubernetes|terraform|ci\/cd|sre|devops|aws|gcp)\b/i.test(snippet)) {
      domains.push('devops-sre');
    }
    if (/\b(pytorch|tensorflow|machine\s+learning|spark|data\s+pipeline)\b/i.test(snippet)) {
      domains.push('data-ml');
    }
    if (domains.length === 0) {
      domains.push('software-general');
    }
  }

  return domains;
}

export function detectResumeDomains(resume: ParsedResume | null): CareerDomain[] {
  if (!resume) return ['software-general', 'frontend', 'fullstack'];

  const roleText = resume.roles.join(' ');
  const skillSet = new Set(resume.skills.map((s) => s.toLowerCase()));
  const headerText = resume.rawText.slice(0, 1200);
  const found = new Set<CareerDomain>();

  // 1. Primary signal: explicit job titles in the uploaded resume
  for (const [domain, regex] of Object.entries(DOMAIN_TITLE_PATTERNS) as Array<
    [Exclude<CareerDomain, 'software-general'>, RegExp]
  >) {
    if (regex.test(roleText) || regex.test(headerText)) {
      found.add(domain);
    }
  }

  // 2. Secondary signal: skills cluster if title was generic (e.g. "Software Engineer")
  const hasFeSkills =
    ['react', 'next.js', 'vue.js', 'angular', 'tailwind css', 'css3', 'html5'].filter((s) =>
      skillSet.has(s)
    ).length >= 2;
  const hasBeSkills =
    ['java', 'go', 'python', 'rust', 'kafka', 'microservices', 'distributed systems', 'sql'].filter(
      (s) => skillSet.has(s)
    ).length >= 2;
  const hasMobileSkills = skillSet.has('ios/swift') || skillSet.has('android/kotlin');
  const hasDevopsSkills =
    ['kubernetes', 'terraform', 'docker', 'sre/devops'].filter((s) => skillSet.has(s)).length >= 2;
  const hasDataSkills =
    ['spark', 'python', 'sql'].filter((s) => skillSet.has(s)).length >= 2 &&
    /\b(machine\s+learning|data\s+science|pytorch|tensorflow|ml\b)\b/i.test(resume.rawText);

  if (found.size === 0 || (found.size === 1 && found.has('management'))) {
    if (hasFeSkills && hasBeSkills) {
      found.add('fullstack');
      found.add('frontend');
      found.add('backend');
    } else {
      if (hasFeSkills) found.add('frontend');
      if (hasBeSkills) found.add('backend');
      if (hasMobileSkills) found.add('mobile');
      if (hasDevopsSkills) found.add('devops-sre');
      if (hasDataSkills) found.add('data-ml');
    }
  }

  // Frontend resumes also naturally overlap with Full-Stack; Backend resumes also overlap with Full-Stack
  if (found.has('frontend') || found.has('backend')) {
    found.add('fullstack');
  }

  // Any engineering resume also matches generic "Software Engineer" / "MTS" titles
  if (
    found.size === 0 ||
    Array.from(found).some((d) => ENGINEERING_DOMAINS.includes(d))
  ) {
    found.add('software-general');
  }

  return Array.from(found);
}

export function isRoleRelevantToResume(
  title: string,
  descriptionText: string,
  resume: ParsedResume | null
): boolean {
  if (UNRELATED_NON_TECH_REGEX.test(title)) return false;

  const jobDomains = detectJobDomains(title, descriptionText);
  if (jobDomains.length === 0) return false;

  if (!resume) {
    // Before resume upload: show engineering roles broadly
    return jobDomains.some((d) => ENGINEERING_DOMAINS.includes(d));
  }

  const candidateDomains = new Set(detectResumeDomains(resume));
  return jobDomains.some((d) => candidateDomains.has(d));
}

// Backwards-compatible alias
export function isEngineeringOrFrontendRole(title: string, descriptionText: string): boolean {
  return isRoleRelevantToResume(title, descriptionText, null);
}

export function scoreJobAgainstResume(
  title: string,
  descriptionText: string,
  resume: ParsedResume | null,
  atsThreshold = 70,
  requiredMinYears?: number
): AtsScoreResult {
  const jdSkills = extractJdSkills(title, descriptionText);

  if (!resume || resume.skills.length === 0) {
    const jobDomains = detectJobDomains(title, descriptionText);
    const baseline = jobDomains.includes('frontend') ? 65 : 52;
    return {
      atsScore: baseline,
      bucket: baseline >= atsThreshold ? 'strong-match' : 'needs-tweaks',
      matchedSkills: [],
      missingSkills: jdSkills.slice(0, 12),
      skillsScore: 0,
      roleScore: baseline,
    };
  }

  const resumeSkillSet = new Set(resume.skills.map((s) => s.toLowerCase()));
  const resumeRawLower = resume.rawText.toLowerCase();

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const skill of jdSkills) {
    const lower = skill.toLowerCase();
    if (resumeSkillSet.has(lower) || resumeRawLower.includes(lower)) {
      matchedSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  }

  // Also check any custom skills user manually added to resume against JD text
  const combinedJdLower = `${title}\n${descriptionText}`.toLowerCase();
  for (const userSkill of resume.skills) {
    const alreadyCounted = matchedSkills.some(
      (m) => m.toLowerCase() === userSkill.toLowerCase()
    );
    if (!alreadyCounted && userSkill.length >= 2 && combinedJdLower.includes(userSkill.toLowerCase())) {
      matchedSkills.push(userSkill);
    }
  }

  // 1. Skills score (0-100, weight 65%)
  const candidateDomains = detectResumeDomains(resume);
  const candidateDomainSet = new Set(candidateDomains);
  const jobDomains = detectJobDomains(title, descriptionText);

  const primaryCandidateDomains: CareerDomain[] = candidateDomains.filter(
    (d) => d !== 'software-general' && d !== 'fullstack'
  );
  const exactDomainHit = jobDomains.some((d) => primaryCandidateDomains.includes(d));
  const adjacentDomainHit = jobDomains.some((d) => candidateDomainSet.has(d));

  const totalEvaluatedSkills = matchedSkills.length + missingSkills.length;
  const skillsScore =
    totalEvaluatedSkills > 0
      ? Math.round((matchedSkills.length / totalEvaluatedSkills) * 100)
      : exactDomainHit
      ? 72
      : 55;

  // 2. Resume-driven Role & Seniority alignment (0-100, weight 35%)
  const effectiveYears = getCandidateEffectiveYears(resume.yearsOfExperience, resume.roles) ?? 0;
  const isInternTitle = /\b(intern|internship|co-op|new\s*grad|university\s*grad)\b/i.test(title);
  const isLeadOrStaffTitle = /\b(staff|lead|principal|architect|director|engineering\s+manager)\b/i.test(title);
  const isSeniorTitle = /\b(senior|sr\.?|sde[\s-]*2|sde[\s-]*ii|sde[\s-]*3|sde[\s-]*iii|l4|l5)\b/i.test(title);

  let roleScore = 48;
  if (exactDomainHit) {
    roleScore = 92;
  } else if (jobDomains.includes('fullstack') && candidateDomainSet.has('fullstack')) {
    roleScore = 82;
  } else if (adjacentDomainHit) {
    roleScore = 72;
  } else if (jobDomains.length > 0) {
    // Job belongs to a DIFFERENT specialized track than the uploaded resume
    roleScore = 30;
  }

  // Seniority alignment based on THIS resume's effective experience / title level
  if (isLeadOrStaffTitle && effectiveYears >= 8) {
    roleScore = Math.min(100, roleScore + 8);
  } else if (isSeniorTitle && effectiveYears >= 4 && effectiveYears <= 9) {
    roleScore = Math.min(100, roleScore + 8);
  } else if (isInternTitle && effectiveYears >= 3) {
    roleScore = 15;
  }

  // Experience gap penalty relative to THIS resume's effective seniority
  if (
    requiredMinYears !== undefined &&
    effectiveYears > 0 &&
    requiredMinYears > effectiveYears
  ) {
    const gap = requiredMinYears - effectiveYears;
    if (gap >= 4) {
      roleScore = Math.max(10, roleScore - 55);
    } else if (gap === 3) {
      roleScore = Math.max(20, roleScore - 35);
    } else if (gap === 2) {
      roleScore = Math.max(35, roleScore - 15);
    }
  }

  if (UNRELATED_NON_TECH_REGEX.test(title)) {
    roleScore = 10;
  }

  let atsScore = Math.max(
    5,
    Math.min(99, Math.round(skillsScore * 0.65 + roleScore * 0.35))
  );
  if (isInternTitle && effectiveYears >= 3) {
    atsScore = Math.min(atsScore, 52);
  }
  if (
    requiredMinYears !== undefined &&
    effectiveYears > 0 &&
    requiredMinYears >= effectiveYears + 3
  ) {
    atsScore = Math.min(atsScore, 58);
  }

  return {
    atsScore,
    bucket: atsScore >= atsThreshold ? 'strong-match' : 'needs-tweaks',
    matchedSkills: matchedSkills.slice(0, 14),
    missingSkills: missingSkills.slice(0, 12),
    skillsScore,
    roleScore,
  };
}
