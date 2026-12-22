import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { encryptJson, decryptJson, safeCompare } from '../crypto.js';
import {
  classifyIndiaEligibility,
  extractRequiredMinYears,
  isExperienceEligible,
  isWithinDays,
} from '../eligibility.js';
import { detectResumeDomains, isRoleRelevantToResume, scoreJobAgainstResume } from '../atsScorer.js';
import { buildDeterministicTweaks } from '../tweakAdvisor.js';
import { extractPdfText, parseResumeText } from '../resumeParser.js';
import { isPlaceholderGoogleUrl, resolveCompanyConfig } from '../companyResolver.js';

test('AES-256-GCM cookie crypto round-trip and tamper rejection', () => {
  const payload = { provider: 'gemini', apiKey: 'AIza-sample-secret-12345' };
  const token = encryptJson(payload);
  assert.notEqual(token, JSON.stringify(payload));

  const decoded = decryptJson<typeof payload>(token);
  assert.deepEqual(decoded, payload);

  // Tampering with encrypted payload must return null
  const tampered = `${token.slice(0, -4)}AAAA`;
  assert.equal(decryptJson(tampered), null);

  assert.equal(safeCompare('secret-123', 'secret-123'), true);
  assert.equal(safeCompare('secret-123', 'secret-124'), false);
});

test('India, Bengaluru, and Global Remote eligibility classification', () => {
  assert.deepEqual(classifyIndiaEligibility('Bengaluru, Karnataka, India'), {
    eligible: true,
    tier: 'bengaluru',
    remote: false,
  });

  assert.deepEqual(classifyIndiaEligibility('Remote - India'), {
    eligible: true,
    tier: 'india',
    remote: true,
  });

  assert.deepEqual(classifyIndiaEligibility('Remote (Worldwide / APAC)'), {
    eligible: true,
    tier: 'global-remote-india-eligible',
    remote: true,
  });

  // Reject US-only and EU-only remote roles
  assert.equal(classifyIndiaEligibility('Remote - United States').eligible, false);
  assert.equal(
    classifyIndiaEligibility(
      'Remote',
      'Candidates must be located in the United States and hold US work authorization.'
    ).eligible,
    false
  );
  assert.equal(classifyIndiaEligibility('London, UK').eligible, false);
});

test('30-day freshness filter rejects stale openings', () => {
  const twoDaysAgo = new Date(Date.now() - 2 * 86400000).toISOString();
  const fortyDaysAgo = new Date(Date.now() - 40 * 86400000).toISOString();
  assert.equal(isWithinDays(twoDaysAgo, 30), true);
  assert.equal(isWithinDays(fortyDaysAgo, 30), false);
});

test('Experience eligibility parser blocks 12+ yrs Principal & Intern roles for 5 YoE', () => {
  const reqPrincipal = extractRequiredMinYears(
    'Principal Engineer, Finance Technology',
    'We require 12+ years of software engineering experience architecting financial systems.'
  );
  assert.equal(reqPrincipal, 12);
  assert.equal(isExperienceEligible('Principal Engineer, Finance Technology', reqPrincipal, 5, 2), false);

  const reqLeadApple = extractRequiredMinYears(
    'Lead UI Engineer',
    '9–15 years of professional software engineering experience, with strong hands-on expertise in frontend development.'
  );
  assert.equal(reqLeadApple, 9);
  assert.equal(isExperienceEligible('Lead UI Engineer', reqLeadApple, 5, 2), false);

  // Even without full JD text, Lead title floor (8 yrs) blocks 5 YoE when strict experience is enabled
  const reqLeadNoJd = extractRequiredMinYears('Lead UI Engineer', 'Build large-scale web apps at Apple.');
  assert.equal(reqLeadNoJd, 8);
  assert.equal(isExperienceEligible('Lead UI Engineer', reqLeadNoJd, 5, 2), false);

  const reqSenior = extractRequiredMinYears(
    'Senior Frontend Engineer',
    'Looking for 5+ years of experience with React and TypeScript.'
  );
  assert.equal(reqSenior, 5);
  assert.equal(isExperienceEligible('Senior Frontend Engineer', reqSenior, 5, 2), true);

  assert.equal(isExperienceEligible('Software Engineer (UI) - Winter Intern', undefined, 5, 2), false);
});

test('ATS scorer & deterministic tweak advisor produce scores and actionable bullet tweaks', () => {
  const resume = parseResumeText(
    `Mayank Awasthi
Senior Frontend Engineer
Bengaluru, India
5+ years of experience building React, TypeScript, Next.js, Tailwind CSS, and AI applications.
• Architected Conversational AI Search using React, TypeScript, and RAG workflows.
• Built reusable Storybook design system components reducing UI rework by 30%.`,
    'sample.txt'
  );

  const strong = scoreJobAgainstResume(
    'Senior Frontend Engineer',
    '5+ years of experience with React, TypeScript, Next.js, Tailwind CSS, Storybook, and Design Systems.',
    resume,
    70,
    5
  );
  assert.ok(strong.atsScore >= 80);
  assert.equal(strong.bucket, 'strong-match');

  const gapReport = buildDeterministicTweaks(
    {
      id: 'stripe-1',
      companyName: 'Stripe',
      title: 'Senior Frontend Engineer, Checkout',
      descriptionText: 'Requires 6+ years of experience with React, TypeScript, GraphQL, Playwright, and AWS.',
    },
    resume
  );
  assert.ok(gapReport.matchedKeywords.includes('React'));
  assert.ok(gapReport.missingKeywords.includes('Playwright'));
  assert.ok(gapReport.tweaks.length >= 3);
  assert.equal(gapReport.source, 'deterministic');
});

test('PDF resume parser extracts real structured data from Mayank_Awasthi_Resume.pdf', async () => {
  const pdfPath = path.resolve(
    process.cwd(),
    '..',
    '..',
    'portfolio',
    'public',
    'Mayank_Awasthi_Resume.pdf'
  );
  if (!fs.existsSync(pdfPath)) return;

  const buf = fs.readFileSync(pdfPath);
  const text = await extractPdfText(buf);
  const parsed = parseResumeText(text, 'Mayank_Awasthi_Resume.pdf');

  assert.equal(parsed.candidateName, 'Mayank Awasthi');
  assert.equal(parsed.location, 'Bengaluru, India');
  assert.equal(parsed.yearsOfExperience, 5);
  assert.ok(parsed.skills.length >= 35);
  assert.ok(parsed.bullets.length >= 20);
});

test('Company resolver maps Zomato, Razorpay & Postman to real ATS + job portals (never Google Search)', async () => {
  const zomato = await resolveCompanyConfig({
    name: 'Zomato',
    ats: 'custom',
    indiaSearchUrl: 'https://www.google.com/search?q=Zomato+careers+india',
  });
  assert.equal(zomato.ats, 'smartrecruiters');
  assert.equal(zomato.boardToken, 'Zomato');
  assert.equal(isPlaceholderGoogleUrl(zomato.indiaSearchUrl), false);
  assert.ok(zomato.indiaSearchUrl.includes('smartrecruiters.com/Zomato'));

  const razorpay = await resolveCompanyConfig({ name: 'Razorpay' });
  assert.equal(razorpay.ats, 'greenhouse');
  assert.equal(razorpay.boardToken, 'razorpaysoftwareprivatelimited');
  assert.ok(razorpay.indiaSearchUrl.includes('razorpay.com'));

  const postman = await resolveCompanyConfig({ name: 'Postman' });
  assert.equal(postman.ats, 'workday');
  assert.ok(postman.endpointUrl?.includes('myworkdayjobs.com'));
  assert.ok(postman.indiaSearchUrl.includes('myworkdayjobs.com'));
});

test('Eligibility & domain matching adapt dynamically to any uploaded resume (Staff/Lead, Backend, etc.)', () => {
  const staffBackendResume = parseResumeText(
    `Priya Nair
Staff Backend Engineer
Bengaluru, India
10+ years of experience designing distributed systems in Go, Java, Kafka, Kubernetes, and PostgreSQL.
• Led architecture of high-throughput payment microservices handling 50k RPS.`,
    'priya-staff-backend.txt'
  );

  const domains = detectResumeDomains(staffBackendResume);
  assert.ok(domains.includes('backend'));
  assert.equal(domains.includes('frontend'), false);

  // Staff Backend Engineer (10 YoE) IS eligible for Staff/Lead Backend roles (9+ yrs)
  const reqStaff = extractRequiredMinYears(
    'Staff Backend Engineer',
    '9–15 years of backend software engineering experience with Go and Kafka.'
  );
  assert.equal(
    isExperienceEligible(
      'Staff Backend Engineer',
      reqStaff,
      staffBackendResume.yearsOfExperience,
      2,
      staffBackendResume.roles
    ),
    true
  );

  // Staff Backend Engineer matches Backend roles, filters out pure Frontend roles and Junior roles
  assert.equal(
    isRoleRelevantToResume('Staff Backend Engineer', 'Go, Kafka, Distributed Systems', staffBackendResume),
    true
  );
  assert.equal(
    isRoleRelevantToResume('Senior Frontend Engineer', 'React, Tailwind CSS, Storybook', staffBackendResume),
    false
  );
  assert.equal(
    isExperienceEligible(
      'Junior Software Engineer (SDE-1)',
      1,
      staffBackendResume.yearsOfExperience,
      2,
      staffBackendResume.roles
    ),
    false
  );

  // Score Backend role high for Backend resume
  const backendScore = scoreJobAgainstResume(
    'Staff Backend Engineer',
    '9+ years of experience in Go, Java, Kafka, Kubernetes, Microservices, and Distributed Systems.',
    staffBackendResume,
    70,
    reqStaff
  );
  assert.ok(backendScore.atsScore >= 80);

  // A 6 YoE candidate who ALREADY holds a Lead UI Engineer title IS eligible for Lead UI roles
  const leadUiResume = parseResumeText(
    `Rohan Verma
Lead UI Engineer
Bengaluru, India
6 years of experience building React and TypeScript web applications.`,
    'rohan-lead-ui.txt'
  );
  assert.equal(
    isExperienceEligible(
      'Lead UI Engineer',
      9,
      leadUiResume.yearsOfExperience,
      2,
      leadUiResume.roles
    ),
    true
  );
});
