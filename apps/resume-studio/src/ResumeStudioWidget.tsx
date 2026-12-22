import { useRef, useState } from 'react';
import type { JobOpening, ParsedResume } from '@job-portal/shared';

export interface ResumeStudioWidgetProps {
  resume?: ParsedResume | null;
  onResumeReady?: (resume: ParsedResume) => void;
  onClearResume?: () => void;
  onAnalyzeCustomJd?: (job: JobOpening) => void;
  apiBaseUrl?: string;
}

export default function ResumeStudioWidget({
  resume = null,
  onResumeReady,
  onClearResume,
  onAnalyzeCustomJd,
  apiBaseUrl = '',
}: ResumeStudioWidgetProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [inputMode, setInputMode] = useState<'upload' | 'paste'>('upload');
  const [dragActive, setDragActive] = useState(false);
  const [pastedText, setPastedText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newSkill, setNewSkill] = useState('');
  const [expandedDetails, setExpandedDetails] = useState(false);
  const [showBullets, setShowBullets] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const [showCustomJd, setShowCustomJd] = useState(false);
  const [customCompany, setCustomCompany] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [customJdText, setCustomJdText] = useState('');

  const uploadFile = async (file: File) => {
    setError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('resume', file);
      const res = await fetch(`${apiBaseUrl}/api/resume/parse`, {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not parse resume.');
      onResumeReady?.(data.resume as ParsedResume);
      setReplacing(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handlePasteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pastedText.trim()) return;
    setError(null);
    setUploading(true);
    try {
      const res = await fetch(`${apiBaseUrl}/api/resume/parse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: pastedText, fileName: 'Pasted Resume.txt' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not parse resume text.');
      onResumeReady?.(data.resume as ParsedResume);
      setPastedText('');
      setReplacing(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) uploadFile(file);
  };

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newSkill.trim();
    if (!resume || !cleaned) return;
    if (resume.skills.some((s) => s.toLowerCase() === cleaned.toLowerCase())) {
      setNewSkill('');
      return;
    }
    onResumeReady?.({
      ...resume,
      skills: [...resume.skills, cleaned],
    });
    setNewSkill('');
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    if (!resume) return;
    onResumeReady?.({
      ...resume,
      skills: resume.skills.filter((s) => s !== skillToRemove),
    });
  };

  const showUploader = !resume || replacing;
  const initials = (resume?.candidateName || 'ME')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <section className="rounded-2xl border border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden">
      {/* Compact Profile Bar (when loaded) or Calm Header (when empty) */}
      {resume && !replacing ? (
        <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-zinc-900 text-white text-xs font-semibold flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <h2 className="text-sm font-semibold text-zinc-950 truncate">
                  {resume.candidateName || 'Uploaded Resume'}
                </h2>
                <span className="text-xs text-zinc-400">·</span>
                <span className="text-xs text-zinc-600 tabular-nums">
                  {resume.yearsOfExperience !== undefined
                    ? `${resume.yearsOfExperience}+ yrs`
                    : 'Profile active'}
                </span>
                {resume.location && (
                  <>
                    <span className="text-xs text-zinc-400 hidden sm:inline">·</span>
                    <span className="text-xs text-zinc-500 hidden sm:inline truncate">
                      {resume.location}
                    </span>
                  </>
                )}
              </div>
              <p className="text-[11px] text-zinc-400 truncate mt-0.5 tabular-nums">
                {resume.fileName} · {resume.skills.length} skills extracted for ATS scoring
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setExpandedDetails((v) => !v);
                setShowCustomJd(false);
              }}
              aria-expanded={expandedDetails}
              className={`jr-pressable text-xs font-medium px-3 py-1.5 rounded-lg border ${
                expandedDetails
                  ? 'bg-zinc-900 text-white border-zinc-900'
                  : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50 hover:border-zinc-300'
              }`}
            >
              Skills ({resume.skills.length})
            </button>
            {onAnalyzeCustomJd && (
              <button
                type="button"
                onClick={() => {
                  setShowCustomJd((v) => !v);
                  setExpandedDetails(false);
                }}
                aria-expanded={showCustomJd}
                className={`jr-pressable text-xs font-medium px-3 py-1.5 rounded-lg border ${
                  showCustomJd
                    ? 'bg-zinc-900 text-white border-zinc-900'
                    : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50 hover:border-zinc-300'
                }`}
              >
                Check Custom JD
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setReplacing(true);
                setExpandedDetails(false);
                setShowCustomJd(false);
              }}
              className="jr-pressable text-xs font-medium text-zinc-500 hover:text-zinc-900 px-2.5 py-1.5 rounded-lg hover:bg-zinc-100"
            >
              Replace
            </button>
          </div>
        </div>
      ) : (
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-zinc-950">Upload your resume</h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Parsed in-memory for instant ATS scoring and bullet-level suggestions — never stored on a server.
              </p>
            </div>
            {resume && replacing && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setReplacing(false)}
                  className="text-xs font-medium text-zinc-500 hover:text-zinc-900 px-2.5 py-1 rounded-lg hover:bg-zinc-100"
                >
                  Cancel
                </button>
                {onClearResume && (
                  <button
                    type="button"
                    onClick={() => {
                      setReplacing(false);
                      onClearResume();
                    }}
                    className="text-xs font-medium text-rose-600 hover:bg-rose-50 px-2.5 py-1 rounded-lg"
                  >
                    Remove
                  </button>
                )}
              </div>
            )}
          </div>

          {error && (
            <div className="jr-fade-up rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}

          <div className="inline-flex rounded-lg border border-zinc-200/90 bg-zinc-50 p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setInputMode('upload')}
              className={`px-3 py-1 rounded-md transition-all ${
                inputMode === 'upload'
                  ? 'bg-white text-zinc-950 shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              Upload PDF / TXT
            </button>
            <button
              type="button"
              onClick={() => setInputMode('paste')}
              className={`px-3 py-1 rounded-md transition-all ${
                inputMode === 'paste'
                  ? 'bg-white text-zinc-950 shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              Paste Text
            </button>
          </div>

          {inputMode === 'upload' ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`rounded-xl border border-dashed px-6 py-7 text-center transition-colors ${
                dragActive
                  ? 'border-zinc-900 bg-zinc-50'
                  : 'border-zinc-300 bg-zinc-50/50 hover:border-zinc-400'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,.md,application/pdf,text/plain"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadFile(file);
                  e.target.value = '';
                }}
              />
              <p className="text-sm font-medium text-zinc-900">
                {uploading ? 'Parsing resume...' : 'Drop your PDF resume here'}
              </p>
              <p className="text-xs text-zinc-500 mt-1 mb-4">PDF or TXT up to 5 MB</p>
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="jr-pressable bg-zinc-950 hover:bg-zinc-800 disabled:opacity-50 text-white text-xs font-medium px-4 py-2 rounded-lg shadow-sm"
              >
                {uploading ? 'Extracting skills...' : 'Choose file'}
              </button>
            </div>
          ) : (
            <form onSubmit={handlePasteSubmit} className="space-y-3">
              <textarea
                rows={5}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="Paste your resume text here..."
                className="w-full rounded-xl border border-zinc-200 p-3 text-xs text-zinc-800 outline-none focus:border-zinc-900 transition-colors"
              />
              <button
                type="submit"
                disabled={uploading || pastedText.trim().length < 40}
                className="jr-pressable bg-zinc-950 hover:bg-zinc-800 disabled:opacity-50 text-white text-xs font-medium px-4 py-2 rounded-lg"
              >
                {uploading ? 'Parsing...' : 'Parse Resume Text'}
              </button>
            </form>
          )}
        </div>
      )}

      {/* Expandable Custom JD Checker */}
      {resume && !showUploader && showCustomJd && onAnalyzeCustomJd && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!customTitle.trim() || !customJdText.trim()) return;
            onAnalyzeCustomJd({
              id: `custom-${Date.now()}`,
              companyId: 'custom',
              companyName: customCompany.trim() || 'Target Company',
              title: customTitle.trim(),
              location: 'Bengaluru / India',
              eligibilityTier: 'bengaluru',
              remote: false,
              postedAt: new Date().toISOString(),
              applyUrl: customUrl.trim() || '',
              descriptionText: customJdText.trim(),
              atsScore: 0,
              bucket: 'needs-tweaks',
              matchedSkills: [],
              missingSkills: [],
            });
          }}
          className="jr-fade-up border-t border-zinc-100 bg-zinc-50/60 px-5 py-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-zinc-900">
              Analyze any external JD (Google, Apple, Flipkart, Zerodha, etc.)
            </p>
            <button
              type="button"
              onClick={() => setShowCustomJd(false)}
              className="text-xs text-zinc-400 hover:text-zinc-800"
            >
              ✕
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={customCompany}
              onChange={(e) => setCustomCompany(e.target.value)}
              placeholder="Company (e.g. Google)"
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs outline-none focus:border-zinc-900"
            />
            <input
              type="text"
              required
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Job Title (e.g. Senior Frontend Engineer)"
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs outline-none focus:border-zinc-900"
            />
            <input
              type="url"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="Careers URL (optional)"
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs outline-none focus:border-zinc-900"
            />
          </div>
          <textarea
            rows={4}
            required
            value={customJdText}
            onChange={(e) => setCustomJdText(e.target.value)}
            placeholder="Paste the job description text here..."
            className="w-full rounded-lg border border-zinc-200 bg-white p-3 text-xs outline-none focus:border-zinc-900"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              className="jr-pressable text-xs font-medium bg-zinc-950 hover:bg-zinc-800 text-white px-4 py-2 rounded-lg"
            >
              Analyze ATS &amp; Open Tweaks →
            </button>
          </div>
        </form>
      )}

      {/* Expandable Skills & Bullets Panel */}
      {resume && !showUploader && expandedDetails && (
        <div className="jr-fade-up border-t border-zinc-100 bg-zinc-50/50 px-5 py-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-zinc-600">
              Extracted skills ({resume.skills.length}) — click × to remove or add missing keywords
            </p>
            <form onSubmit={handleAddSkill} className="flex items-center gap-1.5">
              <input
                type="text"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                placeholder="Add skill (e.g. WebSockets)"
                className="text-xs bg-white border border-zinc-200 rounded-lg px-2.5 py-1.5 outline-none focus:border-zinc-900 w-44"
              />
              <button
                type="submit"
                className="jr-pressable text-xs font-medium bg-zinc-900 text-white px-3 py-1.5 rounded-lg hover:bg-zinc-700"
              >
                Add
              </button>
            </form>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {resume.skills.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center gap-1 text-xs text-zinc-700 bg-white border border-zinc-200/90 px-2.5 py-1 rounded-lg"
              >
                <span>{skill}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveSkill(skill)}
                  aria-label={`Remove ${skill}`}
                  className="text-zinc-400 hover:text-zinc-900 ml-0.5"
                >
                  ×
                </button>
              </span>
            ))}
          </div>

          <div className="pt-2 border-t border-zinc-200/70 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowBullets((s) => !s)}
              className="text-xs font-medium text-zinc-600 hover:text-zinc-950 inline-flex items-center gap-1"
            >
              <span>
                {showBullets ? 'Hide' : 'Show'} extracted experience bullets ({resume.bullets.length})
              </span>
              <span>{showBullets ? '▴' : '▾'}</span>
            </button>

            {onClearResume && (
              <button
                type="button"
                onClick={() => {
                  setExpandedDetails(false);
                  onClearResume();
                }}
                className="text-xs font-medium text-rose-600 hover:underline"
              >
                Clear resume
              </button>
            )}
          </div>

          {showBullets && (
            <ul className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
              {resume.bullets.map((b, idx) => (
                <li
                  key={idx}
                  className="text-xs text-zinc-600 leading-relaxed bg-white border border-zinc-200/70 rounded-lg px-3 py-2"
                >
                  {b}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
