import type {
  AtsAnalysisReport,
  JobOpening,
  ParsedResume,
  ResumeTweakSuggestion,
} from '@job-portal/shared';
import { scoreJobAgainstResume } from './atsScorer.js';
import { extractRequiredMinYears } from './eligibility.js';

function pickClosestBullet(bullets: string[], keywords: string[]): string | undefined {
  if (!bullets.length) return undefined;
  const lowerKws = keywords.map((k) => k.toLowerCase());
  let bestBullet = bullets[0];
  let bestScore = -1;

  for (const b of bullets) {
    const lb = b.toLowerCase();
    let score = 0;
    for (const kw of lowerKws) {
      if (lb.includes(kw)) score += 3;
    }
    if (/\b(react|typescript|api|performance|architecture|ui|design system|ai|llm|scale)\b/i.test(lb)) {
      score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestBullet = b;
    }
  }
  return bestBullet;
}

export function buildDeterministicTweaks(
  job: Pick<JobOpening, 'id' | 'title' | 'companyName' | 'descriptionText'>,
  resume: ParsedResume | null
): AtsAnalysisReport {
  const requiredMinYears = extractRequiredMinYears(job.title, job.descriptionText);
  const scored = scoreJobAgainstResume(
    job.title,
    job.descriptionText,
    resume,
    70,
    requiredMinYears
  );

  const tweaks: ResumeTweakSuggestion[] = [];
  const topMissing = scored.missingSkills.slice(0, 6);
  const topMatched = scored.matchedSkills.slice(0, 5);
  const bullets = resume?.bullets || [];

  // 1. Summary alignment tweak
  tweaks.push({
    targetSection: 'Summary',
    suggestedTweak:
      topMatched.length > 0
        ? `Tailor your top summary line to mirror "${job.title}" and lead with your verified strengths (${topMatched
            .slice(0, 4)
            .join(', ')})${
            topMissing.length > 0
              ? `, while noting any hands-on exposure to ${topMissing.slice(0, 2).join(' & ')}`
              : ''
          }.`
        : `Update your summary headline to mirror the exact role title ("${job.title}") and surface the core engineering stack requested by ${job.companyName}.`,
    missingKeywordsAddressed: topMissing.slice(0, 2),
    reason:
      'ATS parsers and recruiters scan the top third of your resume first to confirm title and domain alignment.',
  });

  // 2. Technical Skills gap tweak
  if (topMissing.length > 0) {
    tweaks.push({
      targetSection: 'Technical Skills',
      suggestedTweak: `Review these JD keywords currently missing from your resume: ${topMissing.join(
        ', '
      )}. Add any you have genuinely used (even in side projects or adjacent work) using the exact spelling from the JD.`,
      missingKeywordsAddressed: topMissing,
      reason: `Adding truthful matches for missing JD skills directly raises your Skills Match score (currently ${scored.skillsScore}%).`,
    });
  }

  // 3. Experience Bullet reframing tweak
  const closestBullet = pickClosestBullet(bullets, [...topMatched, ...topMissing]);
  if (closestBullet) {
    const focusTerms = topMissing.length > 0 ? topMissing.slice(0, 2) : topMatched.slice(0, 2);
    tweaks.push({
      targetSection: 'Experience Bullet',
      existingBullet: closestBullet,
      suggestedTweak:
        topMissing.length > 0
          ? `Reframe this bullet to explicitly connect your implementation to ${job.companyName}'s focus areas (${focusTerms.join(
              ', '
            )}) where truthful, and keep the quantified outcome at the end.`
          : `Move this bullet near the top of your latest role — it already aligns strongly with ${job.companyName}'s stack (${focusTerms.join(
              ', '
            )}).`,
      missingKeywordsAddressed: topMissing.slice(0, 2),
      reason:
        'Ordering your highest-signal, JD-aligned bullets first increases recruiter skim conversion.',
    });
  }

  // 4. Experience / Seniority framing notice if gap exists
  if (
    requiredMinYears !== undefined &&
    resume?.yearsOfExperience !== undefined &&
    requiredMinYears > resume.yearsOfExperience
  ) {
    tweaks.push({
      targetSection: 'Seniority Framing',
      suggestedTweak: `This role mentions ${requiredMinYears}+ years (your resume parses as ${resume.yearsOfExperience}+ yrs). Emphasize end-to-end architecture ownership, cross-team impact, mentoring, and scale metrics (e.g. DAU, cost savings, latency wins).`,
      missingKeywordsAddressed: [],
      reason:
        'Strong ownership and quantified impact signals help bridge a 1–2 year seniority stretch.',
    });
  }

  return {
    jobId: job.id,
    overallScore: scored.atsScore,
    skillsScore: scored.skillsScore,
    roleScore: scored.roleScore,
    matchedKeywords: scored.matchedSkills,
    missingKeywords: scored.missingSkills,
    tweaks,
    source: 'deterministic',
  };
}
