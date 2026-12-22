import { useEffect, useState } from 'react';
import type { AtsProviderType, TargetCompany } from '@job-portal/shared';
import CompanyLogo from './CompanyLogo';

interface Props {
  open: boolean;
  existingNames?: string[];
  apiBaseUrl?: string;
  onClose: () => void;
  onAddMany: (companies: TargetCompany[]) => void;
}

const VERIFIED_PRESETS: Omit<TargetCompany, 'enabled'>[] = [
  // Indian Product & Fintech (verified live ATS)
  {
    id: 'swiggy',
    name: 'Swiggy',
    ats: 'smartrecruiters',
    boardToken: 'Swiggy',
    careersUrl: 'https://careers.swiggy.com/',
    indiaSearchUrl: 'https://careers.smartrecruiters.com/Swiggy',
    focus: 'frontend-heavy',
  },
  {
    id: 'phonepe',
    name: 'PhonePe',
    ats: 'smartrecruiters',
    boardToken: 'PHONEPELIMITED',
    careersUrl: 'https://www.phonepe.com/careers/',
    indiaSearchUrl: 'https://careers.smartrecruiters.com/PHONEPELIMITED',
    focus: 'fintech',
  },
  {
    id: 'razorpay',
    name: 'Razorpay',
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
    ats: 'lever',
    boardToken: 'cred',
    careersUrl: 'https://careers.cred.club/',
    indiaSearchUrl: 'https://jobs.lever.co/cred',
    focus: 'fintech',
  },
  {
    id: 'zomato',
    name: 'Zomato',
    ats: 'smartrecruiters',
    boardToken: 'Zomato',
    careersUrl: 'https://www.zomato.com/careers',
    indiaSearchUrl: 'https://careers.smartrecruiters.com/Zomato',
    focus: 'frontend-heavy',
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
  // Global Frontend & High-Growth Product (verified live ATS)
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
    id: 'canva',
    name: 'Canva',
    ats: 'smartrecruiters',
    boardToken: 'Canva',
    careersUrl: 'https://www.lifeatcanva.com/en/jobs/',
    indiaSearchUrl: 'https://www.lifeatcanva.com/en/jobs/',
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
    id: 'supabase',
    name: 'Supabase',
    ats: 'ashby',
    boardToken: 'supabase',
    careersUrl: 'https://supabase.com/careers',
    indiaSearchUrl: 'https://jobs.ashbyhq.com/supabase',
    focus: 'frontend-heavy',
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
];

const INITIAL_PRESET_LIMIT = 12;

function slugify(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function buildFallbackAtsUrl(ats: AtsProviderType, token: string, cleanName: string): string {
  const safeToken = encodeURIComponent(token.trim());
  switch (ats) {
    case 'greenhouse':
      return `https://boards.greenhouse.io/${safeToken}`;
    case 'lever':
      return `https://jobs.lever.co/${safeToken}`;
    case 'ashby':
      return `https://jobs.ashbyhq.com/${safeToken}`;
    case 'smartrecruiters':
      return `https://careers.smartrecruiters.com/${safeToken}`;
    default: {
      const compact = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '');
      return `https://www.${compact}.com/careers`;
    }
  }
}

export default function AddCompanyModal({
  open,
  existingNames = [],
  apiBaseUrl = '',
  onClose,
  onAddMany,
}: Props) {
  const [selectedPresets, setSelectedPresets] = useState<TargetCompany[]>([]);
  const [showAllPresets, setShowAllPresets] = useState(false);

  // Manual single-company fields
  const [name, setName] = useState('');
  const [ats, setAts] = useState<AtsProviderType>('greenhouse');
  const [boardToken, setBoardToken] = useState('');
  const [careersUrl, setCareersUrl] = useState('');
  const [showSlugTooltip, setShowSlugTooltip] = useState(false);
  const [validating, setValidating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const existingSet = new Set(existingNames.map((n) => n.toLowerCase()));
  const selectedPresetSet = new Set(selectedPresets.map((c) => c.name.toLowerCase()));

  // Only show new companies that are NOT already in the user's watchlist
  const availablePresets = VERIFIED_PRESETS.filter(
    (preset) => !existingSet.has(preset.name.toLowerCase())
  );
  const visiblePresets = showAllPresets
    ? availablePresets
    : availablePresets.slice(0, INITIAL_PRESET_LIMIT);
  const hiddenPresetCount = Math.max(0, availablePresets.length - visiblePresets.length);

  const togglePreset = (preset: Omit<TargetCompany, 'enabled'>) => {
    const key = preset.name.toLowerCase();
    if (selectedPresetSet.has(key)) {
      setSelectedPresets((prev) => prev.filter((c) => c.name.toLowerCase() !== key));
    } else {
      setSelectedPresets((prev) => [...prev, { ...preset, enabled: true }]);
    }
  };

  const buildManualCandidate = (): TargetCompany => {
    const cleanName = name.trim();
    const token = ats !== 'custom' ? boardToken.trim() || slugify(cleanName) : undefined;
    const url =
      careersUrl.trim() || buildFallbackAtsUrl(ats, token || slugify(cleanName), cleanName);

    return {
      id: `${slugify(cleanName)}-${Date.now().toString(36)}`,
      name: cleanName,
      ats,
      boardToken: token,
      careersUrl: url,
      indiaSearchUrl: url,
      focus: 'frontend-heavy',
      enabled: true,
    };
  };

  const handleValidateManual = async () => {
    if (!name.trim()) return;
    setValidating(true);
    setStatusMsg(null);
    try {
      const candidate = buildManualCandidate();
      const res = await fetch(`${apiBaseUrl}/api/companies/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(candidate),
      });
      const data = await res.json();
      const resolved = data.resolvedCompany as TargetCompany | undefined;

      if (data.status === 'live') {
        if (resolved) {
          if (
            resolved.ats === 'greenhouse' ||
            resolved.ats === 'lever' ||
            resolved.ats === 'ashby' ||
            resolved.ats === 'smartrecruiters'
          ) {
            setAts(resolved.ats);
          }
          if (resolved.boardToken) setBoardToken(resolved.boardToken);
          if (resolved.indiaSearchUrl && !careersUrl.trim()) {
            setCareersUrl(resolved.indiaSearchUrl);
          }
        }
        setStatusMsg({
          ok: true,
          text: `Connected! Found ${data.totalJobsFound} live postings on ${resolved?.ats || ats}.`,
        });
      } else if (data.status === 'portal-only') {
        setStatusMsg({ ok: true, text: 'Will be added as a direct Careers Portal shortcut.' });
      } else {
        setStatusMsg({
          ok: false,
          text: `Could not fetch board (${data.error || 'invalid slug'}). Double-check the slug or switch to Custom Careers Portal.`,
        });
      }
    } catch {
      setStatusMsg({ ok: false, text: 'Validation failed — make sure API (:4003) is running.' });
    } finally {
      setValidating(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalBatch: TargetCompany[] = [...selectedPresets];

    const manualName = name.trim();
    const manualKey = manualName.toLowerCase();
    const hasManual =
      Boolean(manualName) &&
      !existingSet.has(manualKey) &&
      !selectedPresetSet.has(manualKey);

    if (manualName && existingSet.has(manualKey) && finalBatch.length === 0) {
      setStatusMsg({ ok: false, text: `${manualName} is already in your watchlist.` });
      return;
    }

    if (hasManual) {
      setSubmitting(true);
      setStatusMsg(null);
      try {
        // Ask backend to auto-resolve verified ATS slug + real official careers URL
        const payload: Partial<TargetCompany> & { name: string } = {
          name: manualName,
          ats: boardToken.trim() ? ats : undefined,
          boardToken: boardToken.trim() || undefined,
          careersUrl: careersUrl.trim() || undefined,
          indiaSearchUrl: careersUrl.trim() || undefined,
        };

        const res = await fetch(`${apiBaseUrl}/api/companies/resolve`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ company: payload }),
        });

        if (res.ok) {
          const data = (await res.json()) as { company?: TargetCompany };
          if (data.company) {
            finalBatch.push(data.company);
          } else {
            finalBatch.push(buildManualCandidate());
          }
        } else {
          finalBatch.push(buildManualCandidate());
        }
      } catch {
        finalBatch.push(buildManualCandidate());
      } finally {
        setSubmitting(false);
      }
    }

    if (finalBatch.length === 0) return;

    onAddMany(finalBatch);
    setSelectedPresets([]);
    setName('');
    setBoardToken('');
    setCareersUrl('');
    setStatusMsg(null);
    onClose();
  };

  const manualPendingCount =
    name.trim() &&
    !existingSet.has(name.trim().toLowerCase()) &&
    !selectedPresetSet.has(name.trim().toLowerCase())
      ? 1
      : 0;
  const totalToAdd = selectedPresets.length + manualPendingCount;

  return (
    <div
      className="jr-backdrop-in fixed inset-0 z-50 bg-zinc-950/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Add Target Companies"
    >
      <form
        onSubmit={handleSubmit}
        className="jr-modal-in w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl border border-zinc-200/90 bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-zinc-950">Add Target Companies</h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Select multiple companies from Quick Select, or add a custom company manually below.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-zinc-400 hover:text-zinc-900 p-1.5 rounded-lg hover:bg-zinc-100 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1">
          {/* Multi-select Verified Presets (new companies only) */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Quick Select New Companies (select multiple)
              </p>
              {selectedPresets.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedPresets([])}
                  className="text-[11px] font-medium text-zinc-600 hover:text-zinc-950 hover:underline"
                >
                  Clear ({selectedPresets.length})
                </button>
              )}
            </div>

            {availablePresets.length === 0 ? (
              <p className="text-xs text-zinc-500 bg-zinc-50 border border-zinc-200/80 rounded-xl px-3.5 py-2.5">
                All quick-select companies are already in your watchlist. Add any other company manually below.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {visiblePresets.map((preset) => {
                  const selected = selectedPresetSet.has(preset.name.toLowerCase());
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => togglePreset(preset)}
                      className={`jr-pressable inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg border ${
                        selected
                          ? 'bg-zinc-950 text-white border-zinc-950 shadow-sm'
                          : 'bg-white hover:bg-zinc-50 text-zinc-800 border-zinc-200/90 hover:border-zinc-300'
                      }`}
                    >
                      <CompanyLogo name={preset.name} careersUrl={preset.careersUrl} size="xs" />
                      <span>{preset.name}</span>
                      {selected && <span className="text-[10px] opacity-80">✓</span>}
                    </button>
                  );
                })}
                {hiddenPresetCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowAllPresets(true)}
                    className="jr-pressable text-xs font-medium px-2.5 py-1.5 rounded-lg border border-dashed border-zinc-300 text-zinc-600 hover:border-zinc-500 hover:text-zinc-900"
                  >
                    + Show {hiddenPresetCount} more
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Or Add a Company Manually
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Company Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Razorpay"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ATS Provider
                </label>
                <select
                  value={ats}
                  onChange={(e) => setAts(e.target.value as AtsProviderType)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white outline-none focus:border-indigo-500"
                >
                  <option value="greenhouse">Greenhouse (Live API)</option>
                  <option value="lever">Lever (Live API)</option>
                  <option value="ashby">Ashby (Live API)</option>
                  <option value="smartrecruiters">SmartRecruiters (Live API)</option>
                  <option value="custom">Custom Careers Portal</option>
                </select>
              </div>
            </div>

            {ats !== 'custom' && (
              <div>
                <div
                  className="relative flex items-center gap-1.5 mb-1"
                  onMouseLeave={() => setShowSlugTooltip(false)}
                >
                  <label className="block text-xs font-semibold text-slate-700">
                    ATS Board Slug / Token
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowSlugTooltip((prev) => !prev)}
                    onMouseEnter={() => setShowSlugTooltip(true)}
                    onFocus={() => setShowSlugTooltip(true)}
                    aria-label="How to find the ATS Board Slug or Token"
                    aria-expanded={showSlugTooltip}
                    className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-slate-200 hover:bg-indigo-100 text-slate-600 hover:text-indigo-700 text-[10px] font-bold transition-colors cursor-help"
                  >
                    ?
                  </button>

                  {showSlugTooltip && (
                    <div className="jr-popover-in absolute left-0 top-full pt-1.5 z-30 w-full max-w-md">
                      <div
                        role="tooltip"
                        className="rounded-xl border border-slate-700 bg-slate-900 p-3 text-[11px] leading-relaxed text-slate-100 shadow-xl"
                      >
                        <p className="font-semibold text-white mb-1.5">
                          How to find the ATS Board Slug / Token
                        </p>
                        <p className="text-slate-300 mb-2">
                          Open any job listing on the company&apos;s site and check the URL (or the{' '}
                          <span className="text-white font-medium">Apply</span> link):
                        </p>
                        <ul className="space-y-1 text-slate-200 font-mono text-[10.5px]">
                          <li>
                            <span className="text-indigo-300">Greenhouse:</span>{' '}
                            boards.greenhouse.io/<span className="text-emerald-300 font-bold">slug</span>
                          </li>
                          <li>
                            <span className="text-indigo-300">Lever:</span>{' '}
                            jobs.lever.co/<span className="text-emerald-300 font-bold">slug</span>
                          </li>
                          <li>
                            <span className="text-indigo-300">Ashby:</span>{' '}
                            jobs.ashbyhq.com/<span className="text-emerald-300 font-bold">slug</span>
                          </li>
                          <li>
                            <span className="text-indigo-300">SmartRecruiters:</span>{' '}
                            jobs.smartrecruiters.com/<span className="text-emerald-300 font-bold">slug</span>
                          </li>
                        </ul>
                        <p className="mt-2 pt-2 border-t border-slate-700 text-slate-300">
                          Leave blank to auto-detect, or switch{' '}
                          <span className="text-white font-medium">ATS Provider</span> to{' '}
                          <span className="text-emerald-300 font-medium">Custom Careers Portal</span>{' '}
                          for Workday/custom portals.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
                <input
                  type="text"
                  value={boardToken}
                  onChange={(e) => setBoardToken(e.target.value)}
                  placeholder="Optional — leave blank to auto-detect, or e.g. stripe, airbnb"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  {ats === 'greenhouse' && (
                    <>
                      Check <code className="bg-slate-100 px-1 rounded">boards.greenhouse.io/&lt;slug&gt;</code>{' '}
                      (or leave blank to auto-detect).
                    </>
                  )}
                  {ats === 'lever' && (
                    <>
                      Check <code className="bg-slate-100 px-1 rounded">jobs.lever.co/&lt;slug&gt;</code>{' '}
                      (or leave blank to auto-detect).
                    </>
                  )}
                  {ats === 'ashby' && (
                    <>
                      Check <code className="bg-slate-100 px-1 rounded">jobs.ashbyhq.com/&lt;slug&gt;</code>{' '}
                      (or leave blank to auto-detect).
                    </>
                  )}
                  {ats === 'smartrecruiters' && (
                    <>
                      Check <code className="bg-slate-100 px-1 rounded">jobs.smartrecruiters.com/&lt;slug&gt;</code>{' '}
                      (or leave blank to auto-detect).
                    </>
                  )}
                </p>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Official Careers URL (optional)
              </label>
              <input
                type="url"
                value={careersUrl}
                onChange={(e) => setCareersUrl(e.target.value)}
                placeholder="https://company.com/careers"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
              />
            </div>

            {ats !== 'custom' && (
              <div>
                <button
                  type="button"
                  disabled={validating || !name.trim()}
                  onClick={handleValidateManual}
                  className="text-xs font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-50 px-3 py-1.5 rounded-lg"
                >
                  {validating ? 'Testing...' : 'Test Connection'}
                </button>
              </div>
            )}
          </div>

          {statusMsg && (
            <div
              className={`rounded-xl px-3 py-2 text-xs font-medium ${
                statusMsg.ok
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}
            >
              {statusMsg.text}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-zinc-100 bg-zinc-50/70 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-zinc-600 hover:text-zinc-950 px-3 py-2"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={totalToAdd === 0 || submitting}
            className="jr-pressable text-xs font-medium bg-zinc-950 hover:bg-zinc-800 disabled:opacity-40 text-white px-4 py-2 rounded-lg"
          >
            {submitting
              ? 'Resolving ATS & Portal...'
              : totalToAdd <= 1
              ? 'Add Company'
              : `Add ${totalToAdd} Companies`}
          </button>
        </div>
      </form>
    </div>
  );
}
