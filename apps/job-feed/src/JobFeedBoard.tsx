import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  CompanySyncSummary,
  EligibilityTier,
  JobOpening,
  JobsSearchResponse,
  ParsedResume,
  TargetCompany,
} from '@job-portal/shared';
import AddCompanyModal from './AddCompanyModal';
import CompanyLogo from './CompanyLogo';

export interface JobFeedBoardProps {
  companies: TargetCompany[];
  resume?: ParsedResume | null;
  apiBaseUrl?: string;
  onInspectTweaks?: (job: JobOpening) => void;
  onToggleCompany?: (companyId: string) => void;
  onAddCompany?: (company: TargetCompany) => void;
  onAddCompanies?: (companies: TargetCompany[]) => void;
}

type TrackedStatus = 'saved' | 'applied' | 'dismissed';
type ActiveTab = 'strong-match' | 'needs-tweaks' | 'saved' | 'applied';

const TRACKER_KEY = 'jp_job_tracker_v1';
const SEEN_JOBS_KEY = 'jp_seen_job_ids_v1';

function loadSeenIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(SEEN_JOBS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as string[];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function saveSeenIds(ids: Set<string>) {
  try {
    window.localStorage.setItem(SEEN_JOBS_KEY, JSON.stringify(Array.from(ids).slice(-500)));
  } catch {
    // ignore
  }
}

function loadTracker(): Record<string, TrackedStatus> {
  try {
    const raw = window.localStorage.getItem(TRACKER_KEY);
    return raw ? (JSON.parse(raw) as Record<string, TrackedStatus>) : {};
  } catch {
    return {};
  }
}

function formatRelativeDate(isoDate: string): string {
  const diffMs = Date.now() - Date.parse(isoDate);
  if (Number.isNaN(diffMs) || diffMs < 0) return 'Recent';
  const days = Math.floor(diffMs / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return '1d ago';
  return `${days}d ago`;
}

const tierShortLabel: Record<EligibilityTier, string> = {
  bengaluru: 'Bengaluru',
  india: 'India',
  'global-remote-india-eligible': 'Global Remote',
  'verify-eligibility': 'Remote',
};

export default function JobFeedBoard({
  companies,
  resume = null,
  apiBaseUrl = '',
  onInspectTweaks,
  onToggleCompany,
  onAddCompany,
  onAddCompanies,
}: JobFeedBoardProps) {
  const [jobs, setJobs] = useState<JobOpening[]>([]);
  const [summaries, setSummaries] = useState<CompanySyncSummary[]>([]);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('strong-match');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCompany, setSelectedCompany] = useState<string>('all');
  const [selectedTier, setSelectedTier] = useState<'all' | EligibilityTier>('all');
  const [daysWindow, setDaysWindow] = useState<number>(30);
  const [frontendOnly, setFrontendOnly] = useState<boolean>(true);
  const [strictExperience, setStrictExperience] = useState<boolean>(true);
  const [showCompaniesPanel, setShowCompaniesPanel] = useState<boolean>(false);
  const [watchlistSearch, setWatchlistSearch] = useState<string>('');
  const [watchlistFilter, setWatchlistFilter] = useState<'all' | 'live'>('all');
  const [addModalOpen, setAddModalOpen] = useState<boolean>(false);
  const [onlyNew, setOnlyNew] = useState<boolean>(false);
  const [seenIds, setSeenIds] = useState<Set<string>>(() => loadSeenIds());
  const [tracker, setTracker] = useState<Record<string, TrackedStatus>>(() => loadTracker());

  const setJobStatus = (jobId: string, status: TrackedStatus | null) => {
    setTracker((prev) => {
      const next = { ...prev };
      if (!status || next[jobId] === status) {
        delete next[jobId];
      } else {
        next[jobId] = status;
      }
      try {
        window.localStorage.setItem(TRACKER_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const fetchLiveJobs = useCallback(
    async (bypassCache = false) => {
      if (companies.length === 0) return;
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${apiBaseUrl}/api/jobs/search`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            resume,
            companies,
            daysWindow,
            atsThreshold: 70,
            refresh: bypassCache,
            frontendOnly,
            strictExperience,
          }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as JobsSearchResponse;
        setJobs(data.jobs || []);
        setSummaries(data.companySummaries || []);
        setFetchedAt(data.fetchedAt);
      } catch (err) {
        setError(
          `Could not sync live openings (${(err as Error).message}). Make sure the API server (:4003) is running.`
        );
      } finally {
        setLoading(false);
      }
    },
    [apiBaseUrl, companies, daysWindow, frontendOnly, resume, strictExperience]
  );

  useEffect(() => {
    fetchLiveJobs(false);
  }, [fetchLiveJobs]);

  // Apply search, company, and location filters first so tab counts & "N New" always match active filters
  const attributeFilteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return jobs.filter((job) => {
      if (selectedCompany !== 'all' && job.companyId !== selectedCompany) return false;
      if (selectedTier !== 'all') {
        if (selectedTier === 'bengaluru') {
          const isBlrOrIndiaRemote =
            job.eligibilityTier === 'bengaluru' ||
            (job.eligibilityTier === 'india' && job.remote);
          if (!isBlrOrIndiaRemote) return false;
        } else if (job.eligibilityTier !== selectedTier) {
          return false;
        }
      }
      if (q) {
        const hay = `${job.title} ${job.companyName} ${job.location} ${job.matchedSkills.join(' ')} ${job.missingSkills.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [jobs, searchQuery, selectedCompany, selectedTier]);

  const tabJobs = useMemo(() => {
    return attributeFilteredJobs.filter((job) => {
      const status = tracker[job.id];
      if (activeTab === 'saved') return status === 'saved';
      if (activeTab === 'applied') return status === 'applied';
      return status !== 'dismissed' && job.bucket === activeTab;
    });
  }, [activeTab, attributeFilteredJobs, tracker]);

  const counts = useMemo(() => {
    const nonDismissed = attributeFilteredJobs.filter((j) => tracker[j.id] !== 'dismissed');
    const strong = nonDismissed.filter((j) => j.bucket === 'strong-match').length;
    const tweaks = nonDismissed.filter((j) => j.bucket === 'needs-tweaks').length;
    const saved = attributeFilteredJobs.filter((j) => tracker[j.id] === 'saved').length;
    const applied = attributeFilteredJobs.filter((j) => tracker[j.id] === 'applied').length;
    const dismissed = jobs.filter((j) => tracker[j.id] === 'dismissed').length;
    const totalAll = jobs.filter((j) => tracker[j.id] !== 'dismissed').length;
    const unseen =
      seenIds.size > 0 ? tabJobs.filter((j) => !seenIds.has(j.id)).length : 0;
    return { total: totalAll, strong, tweaks, saved, applied, dismissed, unseen };
  }, [attributeFilteredJobs, jobs, seenIds, tabJobs, tracker]);

  useEffect(() => {
    if (onlyNew && counts.unseen === 0) {
      setOnlyNew(false);
    }
  }, [counts.unseen, onlyNew]);

  useEffect(() => {
    if (jobs.length > 0 && seenIds.size === 0) {
      const initial = new Set(jobs.map((j) => j.id));
      setSeenIds(initial);
      saveSeenIds(initial);
    }
  }, [jobs, seenIds.size]);

  const markAllSeen = () => {
    const merged = new Set(seenIds);
    for (const j of jobs) merged.add(j.id);
    setSeenIds(merged);
    saveSeenIds(merged);
    setOnlyNew(false);
  };

  const restoreDismissed = () => {
    setTracker((prev) => {
      const next: Record<string, TrackedStatus> = {};
      for (const [id, st] of Object.entries(prev)) {
        if (st !== 'dismissed') next[id] = st;
      }
      try {
        window.localStorage.setItem(TRACKER_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const exportTrackedCsv = () => {
    const trackedJobs = jobs.filter(
      (j) => tracker[j.id] === 'saved' || tracker[j.id] === 'applied'
    );
    if (trackedJobs.length === 0) return;
    const escapeCsv = (val: string) => `"${String(val).replace(/"/g, '""')}"`;
    const rows = [
      ['Company', 'Title', 'Location', 'Status', 'ATS Score', 'Posted At', 'Apply URL'].join(','),
      ...trackedJobs.map((j) =>
        [
          j.companyName,
          j.title,
          j.location,
          tracker[j.id],
          `${j.atsScore}%`,
          j.postedAt.slice(0, 10),
          j.applyUrl,
        ]
          .map(escapeCsv)
          .join(',')
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `job-radar-tracker-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredJobs = useMemo(() => {
    if (!onlyNew) return tabJobs;
    return tabJobs.filter((job) => !seenIds.has(job.id));
  }, [onlyNew, seenIds, tabJobs]);

  const summaryByCompanyId = useMemo(() => {
    const map = new Map<string, CompanySyncSummary>();
    for (const s of summaries) map.set(s.companyId, s);
    return map;
  }, [summaries]);

  const companyById = useMemo(() => {
    const map = new Map<string, TargetCompany>();
    for (const c of companies) map.set(c.id, c);
    return map;
  }, [companies]);

  const liveCompanyCount = summaries.filter((s) => s.status === 'live').length;

  const filteredWatchlist = useMemo(() => {
    const q = watchlistSearch.trim().toLowerCase();
    return companies.filter((c) => {
      if (watchlistFilter === 'live') {
        const sum = summaryByCompanyId.get(c.id);
        if (sum?.status !== 'live' && c.ats === 'custom') return false;
      }
      if (q && !c.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [companies, summaryByCompanyId, watchlistFilter, watchlistSearch]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    selectedCompany !== 'all' ||
    selectedTier !== 'all' ||
    onlyNew;

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCompany('all');
    setSelectedTier('all');
    setOnlyNew(false);
  };

  return (
    <section className="space-y-4">
      {/* Clean Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pt-1">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-zinc-950">Openings</h2>
          <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
            {counts.total} eligible in last {daysWindow}d · {liveCompanyCount} live ATS boards
            {fetchedAt ? ` · synced ${new Date(fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCompaniesPanel((v) => !v)}
            aria-expanded={showCompaniesPanel}
            className={`jr-pressable inline-flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-lg border ${
              showCompaniesPanel
                ? 'bg-zinc-900 text-white border-zinc-900'
                : 'bg-white text-zinc-700 border-zinc-200/90 hover:border-zinc-300 hover:bg-zinc-50'
            }`}
          >
            <span>Watchlist</span>
            <span className="tabular-nums opacity-70">{companies.length}</span>
          </button>

          {(onAddCompanies || onAddCompany) && (
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="jr-pressable text-xs font-medium bg-white hover:bg-zinc-50 text-zinc-800 border border-zinc-200/90 hover:border-zinc-300 px-3 py-1.5 rounded-lg"
            >
              + Add Companies
            </button>
          )}

          {(counts.saved > 0 || counts.applied > 0) && (
            <button
              type="button"
              onClick={exportTrackedCsv}
              className="jr-pressable text-xs font-medium bg-white hover:bg-zinc-50 text-zinc-700 border border-zinc-200/90 px-3 py-1.5 rounded-lg"
            >
              Export CSV
            </button>
          )}

          <button
            type="button"
            onClick={() => fetchLiveJobs(true)}
            disabled={loading}
            className="jr-pressable text-xs font-medium bg-zinc-950 hover:bg-zinc-800 disabled:opacity-50 text-white px-3.5 py-1.5 rounded-lg shadow-sm"
          >
            {loading ? 'Syncing...' : '↻ Refresh'}
          </button>
        </div>
      </div>

      {/* Collapsible Watchlist with Real Company Logos */}
      {showCompaniesPanel && (
        <div className="jr-fade-up rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-xs font-semibold text-zinc-900">
                Target Company Watchlist ({companies.length})
              </h3>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                Live ATS companies sync openings automatically. Click Careers to open a company&apos;s official job portal directly.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg bg-zinc-100/80 p-0.5 text-[11px] font-medium">
                <button
                  type="button"
                  onClick={() => setWatchlistFilter('all')}
                  className={`px-2.5 py-1 rounded-md transition-colors tabular-nums ${
                    watchlistFilter === 'all'
                      ? 'bg-white text-zinc-950 shadow-sm'
                      : 'text-zinc-500 hover:text-zinc-900'
                  }`}
                >
                  All ({companies.length})
                </button>
                <button
                  type="button"
                  onClick={() => setWatchlistFilter('live')}
                  className={`px-2.5 py-1 rounded-md transition-colors tabular-nums ${
                    watchlistFilter === 'live'
                      ? 'bg-white text-zinc-950 shadow-sm'
                      : 'text-zinc-500 hover:text-zinc-900'
                  }`}
                >
                  Live ATS ({liveCompanyCount || companies.filter((c) => c.ats !== 'custom').length})
                </button>
              </div>
              <input
                type="text"
                value={watchlistSearch}
                onChange={(e) => setWatchlistSearch(e.target.value)}
                placeholder="Filter companies..."
                className="rounded-lg border border-zinc-200/90 bg-white px-2.5 py-1 text-xs text-zinc-900 placeholder:text-zinc-400 outline-none focus:border-zinc-900 w-40"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-80 overflow-y-auto pr-0.5">
            {filteredWatchlist.map((c) => {
              const sum = summaryByCompanyId.get(c.id);
              const isLive = sum?.status === 'live';
              return (
                <div
                  key={c.id}
                  className={`flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 transition-colors ${
                    c.enabled
                      ? 'border-zinc-200/80 bg-white hover:border-zinc-300'
                      : 'border-zinc-100 bg-zinc-50/50 opacity-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {onToggleCompany && (
                      <input
                        type="checkbox"
                        checked={c.enabled}
                        onChange={() => onToggleCompany(c.id)}
                        className="rounded border-zinc-300 accent-zinc-900 cursor-pointer"
                        aria-label={`Toggle ${c.name}`}
                      />
                    )}
                    <CompanyLogo name={c.name} careersUrl={c.careersUrl} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-zinc-900 truncate">{c.name}</p>
                      <p
                        className="text-[10.5px] text-zinc-500 flex items-center gap-1.5 tabular-nums truncate"
                        title={
                          isLive
                            ? `Auto-synced via ${sum.ats} ATS API (${sum.eligibleCount} matched your filters out of ${sum.fetchedTotal} openings)`
                            : 'This company uses a private/custom portal without an open public ATS API — click Careers to browse directly'
                        }
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            isLive
                              ? 'bg-emerald-500'
                              : sum?.status === 'error'
                              ? 'bg-amber-400'
                              : 'bg-zinc-300'
                          }`}
                        />
                        {isLive
                          ? `${sum.eligibleCount} eligible · ${sum.fetchedTotal} total`
                          : sum?.status === 'error'
                          ? 'Feed busy · use portal'
                          : 'Manual portal (no public ATS)'}
                      </p>
                    </div>
                  </div>
                  <a
                    href={sum?.indiaSearchUrl || c.indiaSearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-medium text-zinc-500 hover:text-zinc-950 shrink-0 px-1.5 py-1 rounded-md hover:bg-zinc-100 transition-colors"
                  >
                    Careers ↗
                  </a>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Feed Surface */}
      <div className="relative rounded-2xl border border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden">
        {loading && (
          <div className="absolute top-0 inset-x-0 h-[2px] bg-zinc-100 overflow-hidden z-10">
            <div className="jr-progress-bar h-full w-1/3 bg-zinc-900 rounded-full" />
          </div>
        )}
        {/* Segmented Tabs + Quick Filter Toggles */}
        <div className="px-4 sm:px-5 pt-4 pb-3 border-b border-zinc-100 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center gap-1 bg-zinc-100/80 p-1 rounded-xl">
            {(
              [
                { id: 'strong-match', label: 'Strong Matches', count: counts.strong },
                { id: 'needs-tweaks', label: 'Needs Tweaks', count: counts.tweaks },
                { id: 'saved', label: 'Saved', count: counts.saved },
                { id: 'applied', label: 'Applied', count: counts.applied },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`jr-pressable inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg tabular-nums ${
                    active
                      ? 'bg-white text-zinc-950 shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[11px] px-1.5 py-0.2 rounded-md ${
                      active ? 'bg-zinc-100 text-zinc-800' : 'text-zinc-400'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {counts.unseen > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setOnlyNew((v) => !v)}
                  className={`jr-pressable text-[11px] font-medium px-2.5 py-1.5 rounded-lg border tabular-nums ${
                    onlyNew
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-emerald-50/80 text-emerald-700 border-emerald-200/80 hover:bg-emerald-100/70'
                  }`}
                >
                  {counts.unseen} New
                </button>
                <button
                  type="button"
                  onClick={markAllSeen}
                  className="text-[11px] text-zinc-400 hover:text-zinc-700 px-1.5 py-1"
                >
                  Mark seen
                </button>
              </>
            )}

            <button
              type="button"
              aria-pressed={strictExperience}
              onClick={() => setStrictExperience((v) => !v)}
              className={`jr-pressable text-[11px] font-medium px-2.5 py-1.5 rounded-lg border ${
                strictExperience
                  ? 'bg-zinc-900 text-white border-zinc-900'
                  : 'bg-white text-zinc-600 border-zinc-200 hover:border-zinc-300'
              }`}
            >
              {strictExperience ? '✓ ' : ''}Match experience
            </button>

            <button
              type="button"
              aria-pressed={frontendOnly}
              onClick={() => setFrontendOnly((v) => !v)}
              title="Filter openings to match your resume's field & role"
              className={`jr-pressable text-[11px] font-medium px-2.5 py-1.5 rounded-lg border ${
                frontendOnly
                  ? 'bg-zinc-900 text-white border-zinc-900'
                  : 'bg-white text-zinc-600 border-zinc-200 hover:border-zinc-300'
              }`}
            >
              {frontendOnly ? '✓ ' : ''}Match my role
            </button>

            {counts.dismissed > 0 && (
              <button
                type="button"
                onClick={restoreDismissed}
                className="text-[11px] font-medium text-zinc-500 hover:text-zinc-900 px-2 py-1"
              >
                Restore ({counts.dismissed})
              </button>
            )}
          </div>
        </div>

        {/* Compact Filter Bar */}
        <div className="px-4 sm:px-5 py-3 bg-zinc-50/50 border-b border-zinc-100 grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <div className="md:col-span-5 relative">
            <svg
              aria-hidden="true"
              className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search role, company, or skill..."
              className="w-full rounded-lg border border-zinc-200/90 bg-white pl-8 pr-3 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 outline-none focus:border-zinc-900 transition-colors"
            />
          </div>

          <select
            value={selectedCompany}
            onChange={(e) => setSelectedCompany(e.target.value)}
            aria-label="Filter by company"
            className="md:col-span-3 rounded-lg border border-zinc-200/90 bg-white px-2.5 py-1.5 text-xs text-zinc-700 outline-none focus:border-zinc-900"
          >
            <option value="all">All companies</option>
            {companies
              .filter((c) => c.enabled)
              .map((c) => {
                const s = summaryByCompanyId.get(c.id);
                return (
                  <option key={c.id} value={c.id}>
                    {c.name} {s?.status === 'live' ? `(${s.eligibleCount})` : ''}
                  </option>
                );
              })}
          </select>

          <select
            value={selectedTier}
            onChange={(e) => setSelectedTier(e.target.value as 'all' | EligibilityTier)}
            aria-label="Filter by location"
            className="md:col-span-2 rounded-lg border border-zinc-200/90 bg-white px-2.5 py-1.5 text-xs text-zinc-700 outline-none focus:border-zinc-900"
          >
            <option value="all">All locations</option>
            <option value="bengaluru">Bengaluru (+ Remote India)</option>
            <option value="india">India (Other)</option>
            <option value="global-remote-india-eligible">Global Remote</option>
          </select>

          <select
            value={daysWindow}
            onChange={(e) => setDaysWindow(Number(e.target.value))}
            aria-label="Posted timeframe"
            className="md:col-span-2 rounded-lg border border-zinc-200/90 bg-white px-2.5 py-1.5 text-xs text-zinc-700 outline-none focus:border-zinc-900"
          >
            <option value={7}>Last 7 days</option>
            <option value={14}>Last 14 days</option>
            <option value={30}>Last 30 days</option>
            <option value={60}>Last 60 days</option>
            <option value={90}>Last 90 days</option>
          </select>
        </div>

        {/* Active Filter Summary Row */}
        {hasActiveFilters && (
          <div className="px-4 sm:px-5 py-2 bg-zinc-50/30 border-b border-zinc-100 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-zinc-400">Active:</span>
              {selectedCompany !== 'all' && (
                <button
                  type="button"
                  onClick={() => setSelectedCompany('all')}
                  className="inline-flex items-center gap-1 bg-zinc-100 hover:bg-zinc-200/80 text-zinc-800 px-2 py-0.5 rounded-md font-medium"
                >
                  <span>{companyById.get(selectedCompany)?.name || selectedCompany}</span>
                  <span className="text-zinc-400">×</span>
                </button>
              )}
              {selectedTier !== 'all' && (
                <button
                  type="button"
                  onClick={() => setSelectedTier('all')}
                  className="inline-flex items-center gap-1 bg-zinc-100 hover:bg-zinc-200/80 text-zinc-800 px-2 py-0.5 rounded-md font-medium"
                >
                  <span>
                    {selectedTier === 'bengaluru'
                      ? 'Bengaluru (+ Remote India)'
                      : tierShortLabel[selectedTier]}
                  </span>
                  <span className="text-zinc-400">×</span>
                </button>
              )}
              {searchQuery.trim() && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="inline-flex items-center gap-1 bg-zinc-100 hover:bg-zinc-200/80 text-zinc-800 px-2 py-0.5 rounded-md font-medium"
                >
                  <span>&ldquo;{searchQuery.trim()}&rdquo;</span>
                  <span className="text-zinc-400">×</span>
                </button>
              )}
              {onlyNew && (
                <button
                  type="button"
                  onClick={() => setOnlyNew(false)}
                  className="inline-flex items-center gap-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/80 px-2 py-0.5 rounded-md font-medium"
                >
                  <span>New only</span>
                  <span>×</span>
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="text-zinc-500 hover:text-zinc-950 font-medium hover:underline"
            >
              Reset filters
            </button>
          </div>
        )}

        {error && (
          <div className="m-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
            {error}
          </div>
        )}

        {/* Job Openings List */}
        {loading && jobs.length === 0 ? (
          <div className="divide-y divide-zinc-100">
            <div className="px-5 py-3 text-xs text-zinc-500 bg-zinc-50/40">
              Syncing live ATS feeds across your watchlist…
            </div>
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="p-5 flex items-start gap-3.5 animate-pulse">
                <div className="w-10 h-10 rounded-xl bg-zinc-100 shrink-0" />
                <div className="flex-1 space-y-2.5">
                  <div className="h-4 w-2/5 bg-zinc-100 rounded" />
                  <div className="h-3 w-1/3 bg-zinc-50 rounded" />
                  <div className="flex gap-1.5 pt-1">
                    <div className="h-5 w-14 bg-zinc-100 rounded-md" />
                    <div className="h-5 w-16 bg-zinc-100 rounded-md" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-1.5">
            <p className="text-sm font-medium text-zinc-900">No openings match these filters</p>
            <p className="text-xs text-zinc-500 max-w-sm mx-auto leading-relaxed">
              {activeTab === 'strong-match' && counts.tweaks > 0
                ? `Check "Needs Tweaks (${counts.tweaks})" for target-company roles that are a few resume keywords away.`
                : 'Try clearing your search, expanding to Last 60–90 days, or checking portal-only companies in Watchlist.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-100">
            {filteredJobs.map((job, idx) => {
              const status = tracker[job.id];
              const isNew = seenIds.size > 0 && !seenIds.has(job.id);
              const companyMeta = companyById.get(job.companyId);

              const scoreDot =
                job.atsScore >= 70
                  ? 'bg-emerald-500'
                  : job.atsScore >= 55
                  ? 'bg-amber-500'
                  : 'bg-zinc-400';
              const scoreText =
                job.atsScore >= 70
                  ? 'text-emerald-700 bg-emerald-50/80 border-emerald-200/70'
                  : job.atsScore >= 55
                  ? 'text-amber-800 bg-amber-50/80 border-amber-200/70'
                  : 'text-zinc-600 bg-zinc-100/80 border-zinc-200';

              const visibleMatched = job.matchedSkills.slice(0, 4);
              const visibleMissing = job.missingSkills.slice(0, 3);
              const extraMissingCount = Math.max(0, job.missingSkills.length - visibleMissing.length);

              return (
                <article
                  key={job.id}
                  style={idx < 8 ? { animationDelay: `${idx * 22}ms` } : undefined}
                  className="jr-fade-up group px-4 sm:px-5 py-4 hover:bg-zinc-50/70 transition-colors"
                >
                  <div className="flex items-start gap-3.5">
                    {/* Real Company Logo */}
                    <CompanyLogo
                      name={job.companyName}
                      careersUrl={companyMeta?.careersUrl || job.applyUrl}
                      size="md"
                    />

                    {/* Main Job Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-[14.5px] font-semibold text-zinc-950 leading-snug">
                              {job.title}
                            </h3>
                            {isNew && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-600 text-white leading-none">
                                New
                              </span>
                            )}
                          </div>

                          {/* Calm single-line metadata */}
                          <p className="text-xs text-zinc-500 mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 tabular-nums">
                            <span className="font-medium text-zinc-700">{job.companyName}</span>
                            <span className="text-zinc-300">·</span>
                            <span>{tierShortLabel[job.eligibilityTier]}</span>
                            {job.remote && (
                              <>
                                <span className="text-zinc-300">·</span>
                                <span>Remote</span>
                              </>
                            )}
                            {job.requiredMinYears !== undefined && (
                              <>
                                <span className="text-zinc-300">·</span>
                                <span>{job.requiredMinYears}+ yrs</span>
                              </>
                            )}
                            <span className="text-zinc-300">·</span>
                            <span className="text-zinc-400">{formatRelativeDate(job.postedAt)}</span>
                          </p>
                        </div>

                        {/* Crisp ATS Score Pill */}
                        <div
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg border shrink-0 tabular-nums ${scoreText}`}
                          title={job.bucket === 'strong-match' ? 'Strong ATS Match' : 'Needs Resume Tweaks'}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${scoreDot}`} />
                          <span>{job.atsScore}%</span>
                        </div>
                      </div>

                      {/* Restrained Skill Signals */}
                      {(visibleMatched.length > 0 || visibleMissing.length > 0) && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                          {visibleMatched.map((skill) => (
                            <span
                              key={`m-${skill}`}
                              className="text-[11px] text-zinc-600 bg-zinc-100/90 px-2 py-0.5 rounded-md"
                            >
                              {skill}
                            </span>
                          ))}
                          {visibleMissing.map((skill) => (
                            <span
                              key={`g-${skill}`}
                              className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200/70 px-2 py-0.5 rounded-md"
                            >
                              + {skill}
                            </span>
                          ))}
                          {extraMissingCount > 0 && onInspectTweaks && (
                            <button
                              type="button"
                              onClick={() => onInspectTweaks(job)}
                              className="text-[11px] font-medium text-zinc-400 hover:text-zinc-800 px-1"
                            >
                              +{extraMissingCount} more
                            </button>
                          )}
                        </div>
                      )}

                      {/* Clean Action Row */}
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <a
                            href={job.applyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="jr-pressable inline-flex items-center gap-1 text-xs font-medium bg-zinc-950 hover:bg-zinc-800 text-white px-3 py-1.5 rounded-lg"
                          >
                            Apply ↗
                          </a>
                          {onInspectTweaks && (
                            <button
                              type="button"
                              onClick={() => onInspectTweaks(job)}
                              className="jr-pressable text-xs font-medium text-zinc-700 hover:text-zinc-950 bg-white hover:bg-zinc-100 border border-zinc-200/90 px-3 py-1.5 rounded-lg"
                            >
                              ATS Tweaks
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-1 text-xs">
                          <button
                            type="button"
                            onClick={() => setJobStatus(job.id, 'saved')}
                            className={`jr-pressable px-2.5 py-1 rounded-lg font-medium ${
                              status === 'saved'
                                ? 'bg-zinc-900 text-white'
                                : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100'
                            }`}
                          >
                            {status === 'saved' ? 'Saved' : 'Save'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setJobStatus(job.id, 'applied')}
                            className={`jr-pressable px-2.5 py-1 rounded-lg font-medium ${
                              status === 'applied'
                                ? 'bg-emerald-600 text-white'
                                : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100'
                            }`}
                          >
                            {status === 'applied' ? '✓ Applied' : 'Applied'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setJobStatus(job.id, 'dismissed')}
                            className="jr-pressable px-2 py-1 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50"
                            title="Hide opening"
                          >
                            Hide
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {(onAddCompanies || onAddCompany) && (
        <AddCompanyModal
          open={addModalOpen}
          existingNames={companies.map((c) => c.name)}
          apiBaseUrl={apiBaseUrl}
          onClose={() => setAddModalOpen(false)}
          onAddMany={(newCompanies) => {
            if (onAddCompanies) {
              onAddCompanies(newCompanies);
            } else if (onAddCompany) {
              for (const c of newCompanies) onAddCompany(c);
            }
          }}
        />
      )}
    </section>
  );
}
