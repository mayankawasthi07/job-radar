import { useEffect, useState } from 'react';
import type {
  AiAuthStatus,
  AtsAnalysisReport,
  JobOpening,
  ParsedResume,
} from '@job-portal/shared';
import CompanyLogo from './CompanyLogo';

export interface AtsTweakDrawerProps {
  job: JobOpening | null;
  resume?: ParsedResume | null;
  aiStatus?: AiAuthStatus;
  apiBaseUrl?: string;
  onClose: () => void;
  onOpenAiSettings?: () => void;
  onAiUsed?: () => void;
}

export default function AtsTweakDrawer({
  job,
  resume = null,
  aiStatus,
  apiBaseUrl = '',
  onClose,
  onOpenAiSettings,
  onAiUsed,
}: AtsTweakDrawerProps) {
  const [report, setReport] = useState<AtsAnalysisReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  useEffect(() => {
    if (!job) {
      setReport(null);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setReport(null);

    fetch(`${apiBaseUrl}/api/ai/tweaks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ job, resume, useAi: false }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not compute ATS report');
        if (!cancelled) setReport(data.report as AtsAnalysisReport);
      })
      .catch((err) => {
        if (!cancelled) setError((err as Error).message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [apiBaseUrl, job, resume]);

  useEffect(() => {
    if (!job) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [job, onClose]);

  if (!job) return null;

  const hasAiConfigured = Boolean(aiStatus?.byokConfigured || aiStatus?.ownerUnlocked);

  const runAiTweaks = async () => {
    if (!hasAiConfigured) {
      onOpenAiSettings?.();
      return;
    }
    setAiLoading(true);
    setError(null);
    try {
      const res = await fetch(`${apiBaseUrl}/api/ai/tweaks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ job, resume, useAi: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.report) setReport(data.report as AtsAnalysisReport);
        throw new Error(data.error || 'AI tweak generation failed.');
      }
      setReport(data.report as AtsAnalysisReport);
      onAiUsed?.();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setAiLoading(false);
    }
  };

  const handleCopy = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const overall = report?.overallScore ?? job.atsScore;
  const scoreTone =
    overall >= 70
      ? 'text-emerald-700 bg-emerald-50/70 border-emerald-200/80'
      : overall >= 55
      ? 'text-amber-700 bg-amber-50/70 border-amber-200/80'
      : 'text-rose-700 bg-rose-50/70 border-rose-200/80';

  return (
    <div
      className="jr-backdrop-in fixed inset-0 z-50 bg-zinc-950/45 backdrop-blur-[2px] flex justify-end"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`ATS Tweaks for ${job.title}`}
    >
      <div
        className="jr-drawer-in w-full max-w-xl bg-white h-full shadow-2xl border-l border-zinc-200/80 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-100 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <CompanyLogo name={job.companyName} careersUrl={job.applyUrl} size="md" />
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-zinc-950 leading-snug">{job.title}</h3>
              <p className="text-xs text-zinc-500 mt-0.5 truncate">
                {job.companyName} · {job.location}
                {job.requiredMinYears !== undefined ? ` · ${job.requiredMinYears}+ yrs req` : ''}
              </p>
              {report && (
                <p className="text-[11px] text-zinc-400 mt-1">
                  {report.source === 'ai-byok'
                    ? `AI tailored via ${aiStatus?.byokProvider?.toUpperCase()}`
                    : report.source === 'ai-owner'
                    ? 'AI tailored via Owner Gemini'
                    : 'Deterministic ATS breakdown'}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ATS drawer"
            className="text-zinc-400 hover:text-zinc-900 p-1.5 rounded-lg hover:bg-zinc-100 transition-colors shrink-0"
          >
            ✕
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Score Breakdown */}
          <div className="grid grid-cols-3 gap-3 tabular-nums">
            <div className={`rounded-xl border p-3.5 text-center ${scoreTone}`}>
              <p className="text-[10px] font-semibold uppercase tracking-wider opacity-75">
                Overall ATS
              </p>
              <p className="text-2xl font-bold mt-0.5">{overall}%</p>
            </div>
            <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3.5 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Skills Match
              </p>
              <p className="text-2xl font-bold text-zinc-950 mt-0.5">
                {report ? `${report.skillsScore}%` : '—'}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3.5 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Role Fit
              </p>
              <p className="text-2xl font-bold text-zinc-950 mt-0.5">
                {report ? `${report.roleScore}%` : '—'}
              </p>
            </div>
          </div>

          {!resume && (
            <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
              Upload your PDF resume above to get personalized bullet rewrites matched to your real experience.
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}

          {/* Matched vs Missing Keywords */}
          {report && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/50 p-3.5">
                <p className="text-xs font-semibold text-zinc-800 mb-2">
                  Matched ({report.matchedKeywords.length})
                </p>
                {report.matchedKeywords.length === 0 ? (
                  <p className="text-xs text-zinc-400">No direct overlap detected yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {report.matchedKeywords.map((kw) => (
                      <span
                        key={kw}
                        className="text-[11px] font-medium bg-white text-emerald-700 border border-emerald-200/80 px-2 py-0.5 rounded-md"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/50 p-3.5">
                <p className="text-xs font-semibold text-zinc-800 mb-2">
                  Missing ({report.missingKeywords.length})
                </p>
                {report.missingKeywords.length === 0 ? (
                  <p className="text-xs text-emerald-700 font-medium">
                    No major hard-skill gaps detected.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {report.missingKeywords.map((kw) => (
                      <span
                        key={kw}
                        className="text-[11px] font-medium bg-white text-amber-800 border border-amber-200/80 px-2 py-0.5 rounded-md"
                      >
                        + {kw}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* AI Upgrade Callout */}
          <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-zinc-950">AI Bullet Rewrites</p>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                {aiStatus?.ownerUnlocked
                  ? `Owner Gemini active · ${aiStatus.ownerRemainingToday} left today`
                  : aiStatus?.byokConfigured
                  ? `Using your ${aiStatus.byokProvider?.toUpperCase()} key`
                  : 'Connect your Gemini, OpenAI, Claude, or OpenRouter key for tailored rewrites.'}
              </p>
            </div>
            <button
              type="button"
              onClick={runAiTweaks}
              disabled={aiLoading || loading}
              className="jr-pressable text-xs font-medium bg-zinc-950 hover:bg-zinc-800 disabled:opacity-50 text-white px-3.5 py-2 rounded-lg shrink-0"
            >
              {aiLoading
                ? 'Generating...'
                : hasAiConfigured
                ? 'Generate AI Tweaks'
                : 'Configure AI Key'}
            </button>
          </div>

          {/* Tweaks List */}
          <div>
            <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">
              Recommended Tweaks ({report?.tweaks.length ?? 0})
            </h4>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="rounded-xl border border-zinc-200/80 p-4 animate-pulse space-y-2">
                    <div className="h-3 w-24 bg-zinc-200 rounded" />
                    <div className="h-3 w-full bg-zinc-100 rounded" />
                    <div className="h-3 w-4/5 bg-zinc-100 rounded" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {(report?.tweaks || []).map((tweak, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-zinc-200/80 bg-white p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-600 bg-zinc-100 px-2 py-0.5 rounded">
                        {tweak.targetSection}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(tweak.suggestedTweak, idx)}
                        className="jr-pressable text-[11px] font-medium text-zinc-500 hover:text-zinc-950 px-2 py-0.5 rounded hover:bg-zinc-100"
                      >
                        {copiedIdx === idx ? 'Copied ✓' : 'Copy'}
                      </button>
                    </div>

                    {tweak.existingBullet && (
                      <div className="rounded-lg bg-zinc-50 border border-zinc-100 px-3 py-2 text-[11px] text-zinc-500">
                        <span className="font-medium text-zinc-700">Current: </span>
                        {tweak.existingBullet}
                      </div>
                    )}

                    <p className="text-xs text-zinc-900 font-medium leading-relaxed">
                      {tweak.suggestedTweak}
                    </p>

                    <p className="text-[11px] text-zinc-500 leading-relaxed">{tweak.reason}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="px-6 py-3.5 border-t border-zinc-100 bg-zinc-50/70 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-zinc-600 hover:text-zinc-950 px-3 py-2"
          >
            Close
          </button>
          {job.applyUrl && (
            <a
              href={job.applyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="jr-pressable text-xs font-medium bg-zinc-950 hover:bg-zinc-800 text-white px-4 py-2 rounded-lg"
            >
              Apply on Official Careers ↗
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
