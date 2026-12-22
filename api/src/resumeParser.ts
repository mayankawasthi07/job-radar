import { extractText } from 'unpdf';
import type { ParsedResume } from '@job-portal/shared';

export interface SkillRule {
  label: string;
  pattern: RegExp;
}

export const SKILL_RULES: SkillRule[] = [
  // Languages
  { label: 'TypeScript', pattern: /\btypescript\b/i },
  { label: 'JavaScript', pattern: /\bjavascript\b|\bes6\+?\b/i },
  { label: 'HTML5', pattern: /\bhtml5?\b/i },
  { label: 'CSS3', pattern: /\bcss3?\b/i },
  { label: 'SASS/LESS', pattern: /\bsass\b|\bscss\b|\bless\b/i },
  { label: 'Python', pattern: /\bpython\b/i },
  { label: 'Java', pattern: /\bjava\b(?!script)/i },
  { label: 'Go', pattern: /\bgolang\b/i },
  { label: 'SQL', pattern: /\bsql\b|\bpostgresql\b|\bmysql\b/i },

  // Frontend Frameworks & State
  { label: 'React', pattern: /\breact(?:\.js)?\b/i },
  { label: 'Next.js', pattern: /\bnext(?:\.js)?\b/i },
  { label: 'Vue.js', pattern: /\bvue(?:\.js)?\b/i },
  { label: 'Angular', pattern: /\bangular\b/i },
  { label: 'Redux', pattern: /\bredux\b/i },
  { label: 'Zustand', pattern: /\bzustand\b/i },
  { label: 'SWR', pattern: /\bswr\b/i },
  { label: 'React Query', pattern: /\breact\s*query\b|\btanstack\s*query\b/i },
  { label: 'Context API', pattern: /\bcontext\s*api\b/i },
  { label: 'Micro Frontends', pattern: /\bmicro[\s-]*frontends?\b|\bmodule\s*federation\b/i },
  { label: 'WebViews', pattern: /\bwebviews?\b/i },

  // UI Engineering & Design Systems
  { label: 'Tailwind CSS', pattern: /\btailwind(?:\s*css)?\b/i },
  { label: 'Design Systems', pattern: /\bdesign\s*systems?\b/i },
  { label: 'Storybook', pattern: /\bstorybook\b/i },
  { label: 'Framer Motion', pattern: /\bframer\s*motion\b/i },
  { label: 'Material UI', pattern: /\bmaterial\s*ui\b|\bmui\b/i },
  { label: 'Styled-components', pattern: /\bstyled[\s-]*components?\b/i },
  { label: 'Chakra UI', pattern: /\bchakra\s*ui\b/i },
  { label: 'Accessibility (a11y)', pattern: /\baccessibility\b|\ba11y\b|\bwcag\b|\bkeyboard\s*navigation\b/i },
  { label: 'Responsive Design', pattern: /\bresponsive(?:\s*web)?\s*design\b/i },
  { label: 'CSS Animations', pattern: /\bcss\s*animations?\b/i },
  { label: 'Figma', pattern: /\bfigma\b/i },

  // AI / LLM Applications
  { label: 'LLMs', pattern: /\bllms?\b|\blarge\s*language\s*models?\b/i },
  { label: 'RAG', pattern: /\brag\b|\bretrieval[\s-]*augmented\s*generation\b/i },
  { label: 'Conversational AI', pattern: /\bconversational\s*ai\b|\bchatbot\b/i },
  { label: 'AI Search', pattern: /\bai[\s-]*powered\s*search\b|\bai\s*search\b/i },
  { label: 'Real-time Streaming', pattern: /\breal[\s-]*time\s*streaming\b|\bstreamed\s*ai\b|\bstreaming\b/i },
  { label: 'Prompt Engineering', pattern: /\bprompt\s*engineering\b|\bprompt\s*templates?\b/i },
  { label: 'Voice AI', pattern: /\bvoice\s*ai\b/i },
  { label: 'OpenAI API', pattern: /\bopenai\b/i },
  { label: 'Gemini API', pattern: /\bgemini\b/i },

  // Backend, APIs & Data
  { label: 'Node.js', pattern: /\bnode(?:\.js)?\b/i },
  { label: 'Express', pattern: /\bexpress(?:\.js)?\b/i },
  { label: 'REST APIs', pattern: /\brest(?:ful)?\s*apis?\b|\brest[\s-]*based\b/i },
  { label: 'GraphQL', pattern: /\bgraphql\b/i },
  { label: 'Microservices', pattern: /\bmicroservices?\b/i },
  { label: 'Elasticsearch', pattern: /\belasticsearch\b/i },
  { label: 'Redis', pattern: /\bredis\b/i },
  { label: 'MongoDB', pattern: /\bmongodb\b/i },

  // Testing, Analytics, Tooling & Cloud
  { label: 'Jest', pattern: /\bjest\b/i },
  { label: 'React Testing Library', pattern: /\breact\s*testing\s*library\b/i },
  { label: 'Cypress', pattern: /\bcypress\b/i },
  { label: 'Playwright', pattern: /\bplaywright\b/i },
  { label: 'A/B Testing', pattern: /\ba\/b\s*testing\b/i },
  { label: 'Mixpanel', pattern: /\bmixpanel\b/i },
  { label: 'Sentry', pattern: /\bsentry\b/i },
  { label: 'CleverTap', pattern: /\bclevertap\b/i },
  { label: 'Webpack', pattern: /\bwebpack\b/i },
  { label: 'Vite', pattern: /\bvite\b/i },
  { label: 'Git', pattern: /\bgit\b|\bgithub\b/i },
  { label: 'Docker', pattern: /\bdocker\b/i },
  { label: 'Kubernetes', pattern: /\bkubernetes\b|\bk8s\b/i },
  { label: 'Terraform', pattern: /\bterraform\b/i },
  { label: 'AWS', pattern: /\baws\b|\bamazon\s*web\s*services\b/i },
  { label: 'GCP', pattern: /\bgcp\b|\bgoogle\s*cloud\b/i },
  { label: 'Azure', pattern: /\bazure\b/i },
  { label: 'CI/CD', pattern: /\bci\/cd\b|\bgithub\s*actions\b|\bjenkins\b/i },
  { label: 'C++', pattern: /\bc\+\+\b/i },
  { label: 'C#/.NET', pattern: /\bc#\b|\b\.net\b/i },
  { label: 'Rust', pattern: /\brust\b/i },
  { label: 'Ruby', pattern: /\bruby(?:\s+on\s+rails)?\b/i },
  { label: 'Scala', pattern: /\bscala\b/i },
  { label: 'Kafka', pattern: /\bkafka\b/i },
  { label: 'Spark', pattern: /\bapache\s*spark\b|\bpyspark\b/i },
  { label: 'SRE/DevOps', pattern: /\bsre\b|\bdevops\b|\bsite\s+reliability\b/i },
  { label: 'Distributed Systems', pattern: /\bdistributed\s+systems?\b/i },
  { label: 'iOS/Swift', pattern: /\bswift\b|\bobjective-c\b/i },
  { label: 'Android/Kotlin', pattern: /\bkotlin\b/i },
  { label: 'Web Performance', pattern: /\bweb\s*performance\b|\blighthouse\b|\bcore\s*web\s*vitals\b/i },
];

const ROLE_PATTERNS: RegExp[] = [
  /\b(?:Distinguished|Principal|Staff|Lead|Senior|Sr\.?|Junior|Jr\.?)?\s*Front[\s-]*end\s+(?:Engineer|Developer)\b/gi,
  /\b(?:Distinguished|Principal|Staff|Lead|Senior|Sr\.?|Junior|Jr\.?)?\s*Back[\s-]*end\s+(?:Engineer|Developer)\b/gi,
  /\b(?:Distinguished|Principal|Staff|Lead|Senior|Sr\.?|Junior|Jr\.?)?\s*Full[\s-]*Stack\s+(?:Engineer|Developer)\b/gi,
  /\b(?:Distinguished|Principal|Staff|Lead|Senior|Sr\.?|Junior|Jr\.?)?\s*Software\s+(?:Engineer|Developer)(?:\s+(?:I{1,3}|[1-4]))?\b/gi,
  /\b(?:Principal|Staff|Lead|Senior|Sr\.?)?\s*UI(?:\/UX)?\s+(?:Engineer|Developer)\b/gi,
  /\b(?:Principal|Staff|Lead|Senior|Sr\.?)?\s*(?:iOS|Android|Mobile)\s+(?:Engineer|Developer)\b/gi,
  /\b(?:Principal|Staff|Lead|Senior|Sr\.?)?\s*(?:Machine\s+Learning|ML|AI)\s+Engineer\b/gi,
  /\b(?:Principal|Staff|Lead|Senior|Sr\.?)?\s*Data\s+(?:Scientist|Engineer|Analyst)\b/gi,
  /\b(?:Principal|Staff|Lead|Senior|Sr\.?)?\s*(?:DevOps|SRE|Site\s+Reliability|Cloud|Platform|Infrastructure)\s+Engineer\b/gi,
  /\b(?:Principal|Staff|Lead|Senior|Sr\.?)?\s*(?:Security|QA|Quality|Automation|Test)\s+Engineer\b/gi,
  /\b(?:Principal|Staff|Lead|Senior|Sr\.?)?\s*SDET\b/gi,
  /\b(?:Principal|Staff|Lead|Senior|Sr\.?)?\s*(?:Engineering\s+Manager|Tech(?:nical)?\s+Lead|Solutions?\s+Architect|Software\s+Architect)\b/gi,
  /\b(?:Principal|Group|Lead|Senior|Sr\.?)?\s*Product\s+(?:Manager|Designer)\b/gi,
  /\b(?:Senior|Lead)?\s*UX\s+Designer\b/gi,
  /\bReact(?:\.js)?\s+(?:Engineer|Developer)\b/gi,
];

const LOCATION_PATTERNS: { label: string; pattern: RegExp }[] = [
  { label: 'Bengaluru, India', pattern: /\bbengaluru\b|\bbangalore\b/i },
  { label: 'Hyderabad, India', pattern: /\bhyderabad\b/i },
  { label: 'Pune, India', pattern: /\bpune\b/i },
  { label: 'Mumbai, India', pattern: /\bmumbai\b/i },
  { label: 'Delhi NCR, India', pattern: /\bdelhi\b|\bgurugram\b|\bgurgaon\b|\bnoida\b/i },
  { label: 'Chennai, India', pattern: /\bchennai\b/i },
  { label: 'India', pattern: /\bindia\b/i },
];

export async function extractPdfText(buffer: Buffer): Promise<string> {
  const result = await extractText(new Uint8Array(buffer), { mergePages: true });
  return Array.isArray(result.text) ? result.text.join('\n') : String(result.text || '');
}

function extractCandidateName(lines: string[]): string | undefined {
  for (const line of lines.slice(0, 6)) {
    const clean = line.trim();
    if (!clean) continue;
    if (/resume|curriculum|vitae|@|http|\d{5,}/i.test(clean)) continue;
    if (clean.split(/\s+/).length >= 2 && clean.split(/\s+/).length <= 4 && clean.length <= 42) {
      return clean;
    }
  }
  return undefined;
}

function extractLocation(text: string): string | undefined {
  const headerSlice = text.slice(0, 500);
  for (const loc of LOCATION_PATTERNS) {
    if (loc.pattern.test(headerSlice)) return loc.label;
  }
  for (const loc of LOCATION_PATTERNS) {
    if (loc.pattern.test(text)) return loc.label;
  }
  return undefined;
}

function extractYearsOfExperience(text: string): number | undefined {
  const explicit = text.match(/(\d+(?:\.\d+)?)\+?\s*(?:years?|yrs?)\s+(?:of\s+)?experience/i);
  if (explicit) {
    return Math.round(parseFloat(explicit[1]));
  }

  // Fallback: inspect Experience section years if present
  const expIdx = text.search(/\bexperience\b/i);
  const expText = expIdx >= 0 ? text.slice(expIdx) : text;
  const yearMatches = Array.from(expText.matchAll(/\b(20\d{2})\b/g)).map((m) =>
    parseInt(m[1], 10)
  );
  if (yearMatches.length >= 2) {
    const minYear = Math.min(...yearMatches);
    const currentYear = new Date().getFullYear();
    const diff = currentYear - minYear;
    if (diff >= 0 && diff <= 30) return diff;
  }
  return undefined;
}

function extractSkills(text: string): string[] {
  const found: string[] = [];
  for (const rule of SKILL_RULES) {
    if (rule.pattern.test(text)) {
      found.push(rule.label);
    }
  }
  return found;
}

function extractRoles(text: string): string[] {
  const seen = new Set<string>();
  const roles: string[] = [];
  for (const regex of ROLE_PATTERNS) {
    const matches = text.match(regex) || [];
    for (const raw of matches) {
      const normalized = raw.replace(/\s+/g, ' ').trim();
      const key = normalized.toLowerCase();
      if (!seen.has(key) && normalized.length >= 6) {
        seen.add(key);
        roles.push(normalized);
      }
    }
  }
  return roles.slice(0, 6);
}

function extractBullets(rawText: string): string[] {
  const normalized = rawText.replace(/\r/g, '\n');
  // Split either on newline-bullets or inline bullet glyphs common in PDF text extraction
  const segments = normalized.split(/(?:\n\s*[•●▪‣◦-]\s+|\s*[•●▪‣◦]\s+)/);
  const bullets: string[] = [];

  for (let i = 1; i < segments.length; i++) {
    let seg = segments[i]
      .split(/\n(?=(?:TECHNICAL SKILLS|EDUCATION|EXPERIENCE|SUMMARY|PROJECTS)\b)/i)[0]
      .replace(/\s+/g, ' ')
      .trim();

    // Trim trailing company/date headers if glued at the end of a bullet
    seg = seg.replace(/\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+20\d{2}\s*[–-].*$/i, '').trim();

    if (seg.length >= 30 && seg.length <= 420) {
      bullets.push(seg);
    }
  }

  return bullets.slice(0, 30);
}

export function parseResumeText(rawText: string, fileName: string): ParsedResume {
  const cleaned = rawText.replace(/\u0000/g, '').trim();
  const lines = cleaned
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  return {
    fileName,
    uploadedAt: new Date().toISOString(),
    rawText: cleaned,
    candidateName: extractCandidateName(lines),
    location: extractLocation(cleaned),
    yearsOfExperience: extractYearsOfExperience(cleaned),
    skills: extractSkills(cleaned),
    roles: extractRoles(cleaned),
    bullets: extractBullets(cleaned),
  };
}
