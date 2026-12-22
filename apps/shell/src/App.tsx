import React, { Suspense, useCallback, useEffect, useState } from 'react';
import type { AiAuthStatus, JobOpening, ParsedResume, TargetCompany } from '@job-portal/shared';
import { MfeErrorBoundary } from './MfeErrorBoundary';
import AiSettingsModal from './AiSettingsModal';

const ResumeStudioWidget = React.lazy(() => import('resumeStudio/ResumeStudioWidget'));
const AtsTweakDrawer = React.lazy(() => import('resumeStudio/AtsTweakDrawer'));
const JobFeedBoard = React.lazy(() => import('jobFeed/JobFeedBoard'));

const DEFAULT_AI_STATUS: AiAuthStatus = {
  byokConfigured: false,
  byokProvider: null,
  byokModel: null,
  ownerUnlocked: false,
  ownerRemainingToday: null,
};

const RESUME_STORAGE_KEY = 'jp_parsed_resume_v1';
const COMPANIES_STORAGE_KEY = 'jp_target_companies_v2';

function loadStoredResume(): ParsedResume | null {
  try {
    const raw = window.localStorage.getItem(RESUME_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ParsedResume) : null;
  } catch {
    return null;
  }
}

function loadStoredCompanies(): TargetCompany[] | null {
  try {
    const raw = window.localStorage.getItem(COMPANIES_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TargetCompany[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [apiHealthy, setApiHealthy] = useState<boolean | null>(null);
  const [companies, setCompanies] = useState<TargetCompany[]>(() => loadStoredCompanies() || []);
  const [resume, setResume] = useState<ParsedResume | null>(() => loadStoredResume());
  const [selectedJob, setSelectedJob] = useState<JobOpening | null>(null);
  const [aiStatus, setAiStatus] = useState<AiAuthStatus>(DEFAULT_AI_STATUS);
  const [aiModalOpen, setAiModalOpen] = useState(false);

  const persistCompanies = useCallback((next: TargetCompany[]) => {
    setCompanies(next);
    try {
      window.localStorage.setItem(COMPANIES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const handleToggleCompany = useCallback(
    (companyId: string) => {
      persistCompanies(
        companies.map((c) => (c.id === companyId ? { ...c, enabled: !c.enabled } : c))
      );
    },
    [companies, persistCompanies]
  );

  const handleAddCompanies = useCallback(
    (incoming: TargetCompany[]) => {
      const existingLower = new Set(companies.map((c) => c.name.toLowerCase()));
      const uniqueNew = incoming.filter((c) => {
        const key = c.name.toLowerCase();
        if (existingLower.has(key)) return false;
        existingLower.add(key);
        return true;
      });
      if (uniqueNew.length === 0) return;
      persistCompanies([...uniqueNew, ...companies]);
    },
    [companies, persistCompanies]
  );

  const handleResumeReady = useCallback((parsed: ParsedResume) => {
    setResume(parsed);
    try {
      window.localStorage.setItem(RESUME_STORAGE_KEY, JSON.stringify(parsed));
    } catch {
      // ignore quota errors
    }
  }, []);

  const handleClearResume = useCallback(() => {
    setResume(null);
    try {
      window.localStorage.removeItem(RESUME_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const fetchAiStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/ai/status', { credentials: 'include' });
      if (res.ok) {
        const data = (await res.json()) as AiAuthStatus;
        setAiStatus(data);
      }
    } catch {
      // ignore when API offline
    }
  }, []);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => setApiHealthy(r.ok))
      .catch(() => setApiHealthy(false));

    const stored = loadStoredCompanies();
    fetch('/api/companies')
      .then((r) => (r.ok ? r.json() : { companies: [] }))
      .then((data: { companies?: TargetCompany[] }) => {
        const defaults = Array.isArray(data.companies) ? data.companies : [];
        if (!stored) {
          if (defaults.length > 0) persistCompanies(defaults);
          return;
        }

        // Merge any newly added default target companies into existing watchlist
        const existingNames = new Set(stored.map((c) => c.name.toLowerCase()));
        const existingIds = new Set(stored.map((c) => c.id.toLowerCase()));
        const defaultsByName = new Map(defaults.map((d) => [d.name.toLowerCase(), d]));

        // Sync upgraded live ATS connectors & corrected official portal URLs for built-in defaults
        // (preserving user's enabled/disabled toggle and any custom user-added companies)
        const upgradedStored = stored.map((c) => {
          const match = defaultsByName.get(c.name.toLowerCase());
          if (!match) return c;
          const isBroken =
            /google\.com\/search/i.test(c.indiaSearchUrl || '') ||
            /google\.com\/search/i.test(c.careersUrl || '');
          const upgradedToLiveAts = c.ats === 'custom' && match.ats !== 'custom';
          const urlChanged = c.indiaSearchUrl !== match.indiaSearchUrl;
          const endpointChanged = c.endpointUrl !== match.endpointUrl;
          return isBroken || upgradedToLiveAts || urlChanged || endpointChanged
            ? { ...match, enabled: c.enabled }
            : c;
        });

        const newDefaults = defaults.filter(
          (d) =>
            !existingNames.has(d.name.toLowerCase()) && !existingIds.has(d.id.toLowerCase())
        );

        const merged = newDefaults.length > 0 ? [...upgradedStored, ...newDefaults] : upgradedStored;
        if (newDefaults.length > 0 || upgradedStored.some((c, i) => c !== stored[i])) {
          persistCompanies(merged);
        }

        // Auto-repair any remaining custom companies that still have Google Search URLs
        const stillBroken = merged.filter(
          (c) =>
            /google\.com\/search/i.test(c.indiaSearchUrl || '') ||
            /google\.com\/search/i.test(c.careersUrl || '')
        );
        if (stillBroken.length > 0) {
          fetch('/api/companies/resolve', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ companies: stillBroken }),
          })
            .then((r) => (r.ok ? r.json() : null))
            .then((resData: { companies?: TargetCompany[] } | null) => {
              if (!resData?.companies?.length) return;
              const fixedById = new Map(resData.companies.map((c) => [c.id, c]));
              const fixedByName = new Map(
                resData.companies.map((c) => [c.name.toLowerCase(), c])
              );
              const repaired = merged.map(
                (c) => fixedById.get(c.id) || fixedByName.get(c.name.toLowerCase()) || c
              );
              persistCompanies(repaired);
            })
            .catch(() => {});
        }
      })
      .catch(() => {});

    fetchAiStatus();
  }, [fetchAiStatus, persistCompanies]);

  const aiActive = aiStatus.ownerUnlocked || aiStatus.byokConfigured;

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-zinc-900">
      {/* Minimal Top Navigation */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-zinc-200/80">
        <div className="max-w-5xl mx-auto px-5 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-zinc-950 text-white text-xs font-bold tracking-tight flex items-center justify-center shadow-sm">
              JR
            </div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-semibold tracking-tight text-zinc-950">Job Radar</h1>
              <span
                title={
                  apiHealthy
                    ? 'ATS Sync Engine Live'
                    : apiHealthy === false
                    ? 'ATS API Offline'
                    : 'Connecting to ATS Engine...'
                }
                className={`w-2 h-2 rounded-full transition-colors ${
                  apiHealthy
                    ? 'bg-emerald-500'
                    : apiHealthy === false
                    ? 'bg-rose-500'
                    : 'bg-zinc-300'
                }`}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAiModalOpen(true)}
            className="jr-pressable inline-flex items-center gap-2 text-xs font-medium bg-white hover:bg-zinc-50 text-zinc-800 border border-zinc-200/90 hover:border-zinc-300 px-3 py-1.5 rounded-lg shadow-[0_1px_2px_rgba(0,0,0,0.03)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20"
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                aiActive ? 'bg-emerald-500' : 'bg-zinc-300'
              }`}
            />
            {aiStatus.ownerUnlocked
              ? 'Owner Gemini'
              : aiStatus.byokConfigured
              ? `${aiStatus.byokProvider?.toUpperCase()} Key`
              : 'AI Settings'}
          </button>
        </div>
      </header>

      {/* Main Workspace Canvas */}
      <main className="max-w-5xl mx-auto px-5 sm:px-6 py-6 sm:py-8 space-y-5">
        <MfeErrorBoundary mfeName="resumeStudio/ResumeStudioWidget">
          <Suspense
            fallback={
              <div className="rounded-2xl border border-zinc-200/80 bg-white px-5 py-4 h-16 animate-pulse" />
            }
          >
            <ResumeStudioWidget
              resume={resume}
              onResumeReady={handleResumeReady}
              onClearResume={handleClearResume}
              onAnalyzeCustomJd={setSelectedJob}
            />
          </Suspense>
        </MfeErrorBoundary>

        <MfeErrorBoundary mfeName="jobFeed/JobFeedBoard">
          <Suspense
            fallback={
              <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-3 animate-pulse">
                <div className="h-5 w-40 bg-zinc-100 rounded" />
                <div className="h-20 bg-zinc-50 rounded-xl" />
                <div className="h-20 bg-zinc-50 rounded-xl" />
              </div>
            }
          >
            <JobFeedBoard
              companies={companies}
              resume={resume}
              onInspectTweaks={setSelectedJob}
              onToggleCompany={handleToggleCompany}
              onAddCompanies={handleAddCompanies}
            />
          </Suspense>
        </MfeErrorBoundary>
      </main>

      {/* Subtle Privacy & Zero-Cost Footer */}
      <footer className="max-w-5xl mx-auto px-5 sm:px-6 pb-8 pt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
        <span>Job Radar · Real-time ATS aggregator</span>
        <span>Resume stays in your browser · Optional BYOK keys stored in encrypted HttpOnly cookies</span>
      </footer>

      {/* Federated ATS Tweak Drawer */}
      <MfeErrorBoundary mfeName="resumeStudio/AtsTweakDrawer">
        <Suspense fallback={null}>
          <AtsTweakDrawer
            job={selectedJob}
            resume={resume}
            aiStatus={aiStatus}
            onClose={() => setSelectedJob(null)}
            onOpenAiSettings={() => setAiModalOpen(true)}
            onAiUsed={() => {
              fetchAiStatus();
            }}
          />
        </Suspense>
      </MfeErrorBoundary>

      {/* BYOK / Owner AI Settings Modal */}
      <AiSettingsModal
        open={aiModalOpen}
        status={aiStatus}
        onClose={() => setAiModalOpen(false)}
        onRefreshStatus={fetchAiStatus}
      />
    </div>
  );
}
