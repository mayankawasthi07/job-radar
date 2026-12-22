import type { AiProviderId, ResumeTweakSuggestion } from '@job-portal/shared';

interface AiCallInput {
  provider: AiProviderId;
  apiKey: string;
  model?: string;
  systemPrompt: string;
  userPrompt: string;
}

const DEFAULT_MODELS: Record<AiProviderId, string> = {
  gemini: 'gemini-2.5-flash',
  openai: 'gpt-4o-mini',
  anthropic: 'claude-3-5-haiku-latest',
  openrouter: 'google/gemini-2.5-flash',
};

function extractJsonBlock(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) return fenced[1].trim();
  const firstBrace = raw.indexOf('{');
  const lastBrace = raw.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return raw.slice(firstBrace, lastBrace + 1);
  }
  return raw.trim();
}

async function callGemini(input: AiCallInput): Promise<string> {
  const model = input.model || DEFAULT_MODELS.gemini;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(input.apiKey)}`;

  const res = await fetch(url, {
    method: 'POST',
    signal: AbortSignal.timeout(25000),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: input.systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: input.userPrompt }] }],
      generationConfig: {
        temperature: 0.3,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gemini error (HTTP ${res.status}): ${errText.slice(0, 180)}`);
  }

  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

async function callOpenAiCompatible(
  url: string,
  input: AiCallInput,
  extraHeaders?: Record<string, string>
): Promise<string> {
  const model = input.model || DEFAULT_MODELS[input.provider];
  const res = await fetch(url, {
    method: 'POST',
    signal: AbortSignal.timeout(25000),
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${input.apiKey}`,
      ...(extraHeaders || {}),
    },
    body: JSON.stringify({
      model,
      temperature: 0.3,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: input.systemPrompt },
        { role: 'user', content: input.userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`${input.provider} error (HTTP ${res.status}): ${errText.slice(0, 180)}`);
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  return data.choices?.[0]?.message?.content || '';
}

async function callAnthropic(input: AiCallInput): Promise<string> {
  const model = input.model || DEFAULT_MODELS.anthropic;
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    signal: AbortSignal.timeout(25000),
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': input.apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model,
      max_tokens: 1400,
      temperature: 0.3,
      system: input.systemPrompt,
      messages: [{ role: 'user', content: input.userPrompt }],
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Anthropic error (HTTP ${res.status}): ${errText.slice(0, 180)}`);
  }

  const data = (await res.json()) as {
    content?: { type?: string; text?: string }[];
  };
  return data.content?.find((c) => c.type === 'text')?.text || '';
}

export async function generateAiResumeTweaks(params: {
  provider: AiProviderId;
  apiKey: string;
  model?: string;
  jobTitle: string;
  companyName: string;
  jobDescription: string;
  matchedSkills: string[];
  missingSkills: string[];
  resumeSkills: string[];
  resumeBullets: string[];
}): Promise<ResumeTweakSuggestion[]> {
  const systemPrompt = `You are a senior technical recruiter and ATS resume strategist.
Rules:
1. NEVER fabricate companies, metrics, degrees, or fake skills the candidate does not possess.
2. Focus on honest reframing: align existing bullets with JD terminology, surface genuine adjacent experience, and call out real gaps transparently.
3. Return ONLY valid JSON with shape:
{
  "tweaks": [
    {
      "targetSection": "Experience Bullet" | "Technical Skills" | "Summary",
      "existingBullet": "exact short quote of existing bullet if rewriting one, or empty string",
      "suggestedTweak": "concise, ATS-friendly, truthful rewrite or action",
      "missingKeywordsAddressed": ["keyword1", "keyword2"],
      "reason": "1-sentence explanation of why this improves ATS & recruiter fit"
    }
  ]
}
Return 3 to 5 high-impact tweaks.`;

  const userPrompt = JSON.stringify({
    targetRole: `${params.jobTitle} at ${params.companyName}`,
    matchedSkills: params.matchedSkills,
    missingSkills: params.missingSkills,
    candidateSkills: params.resumeSkills.slice(0, 40),
    candidateBullets: params.resumeBullets.slice(0, 14),
    jobDescriptionExcerpt: params.jobDescription.slice(0, 3200),
  });

  let rawText = '';
  switch (params.provider) {
    case 'gemini':
      rawText = await callGemini({
        provider: 'gemini',
        apiKey: params.apiKey,
        model: params.model,
        systemPrompt,
        userPrompt,
      });
      break;
    case 'openai':
      rawText = await callOpenAiCompatible('https://api.openai.com/v1/chat/completions', {
        provider: 'openai',
        apiKey: params.apiKey,
        model: params.model,
        systemPrompt,
        userPrompt,
      });
      break;
    case 'openrouter':
      rawText = await callOpenAiCompatible(
        'https://openrouter.ai/api/v1/chat/completions',
        {
          provider: 'openrouter',
          apiKey: params.apiKey,
          model: params.model,
          systemPrompt,
          userPrompt,
        },
        { 'HTTP-Referer': 'http://localhost:4000', 'X-Title': 'Job Radar' }
      );
      break;
    case 'anthropic':
      rawText = await callAnthropic({
        provider: 'anthropic',
        apiKey: params.apiKey,
        model: params.model,
        systemPrompt,
        userPrompt,
      });
      break;
  }

  const parsed = JSON.parse(extractJsonBlock(rawText)) as {
    tweaks?: ResumeTweakSuggestion[];
  };

  if (!Array.isArray(parsed.tweaks)) return [];
  return parsed.tweaks
    .filter((t) => t && typeof t.suggestedTweak === 'string' && t.suggestedTweak.trim())
    .slice(0, 6)
    .map((t) => ({
      targetSection: t.targetSection || 'Experience Bullet',
      existingBullet: t.existingBullet?.trim() || undefined,
      suggestedTweak: t.suggestedTweak.trim(),
      missingKeywordsAddressed: Array.isArray(t.missingKeywordsAddressed)
        ? t.missingKeywordsAddressed.slice(0, 6)
        : [],
      reason: t.reason || 'Improves keyword alignment with this job description.',
    }));
}
