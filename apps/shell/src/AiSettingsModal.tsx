import { useEffect, useState } from 'react';
import type { AiAuthStatus, AiProviderId } from '@job-portal/shared';

interface Props {
  open: boolean;
  status: AiAuthStatus;
  onClose: () => void;
  onRefreshStatus: () => Promise<void>;
}

const providers: { id: AiProviderId; label: string; placeholder: string }[] = [
  { id: 'gemini', label: 'Google Gemini', placeholder: 'AIza...' },
  { id: 'openai', label: 'OpenAI (ChatGPT)', placeholder: 'sk-...' },
  { id: 'anthropic', label: 'Anthropic (Claude)', placeholder: 'sk-ant-...' },
  { id: 'openrouter', label: 'OpenRouter', placeholder: 'sk-or-...' },
];

export default function AiSettingsModal({ open, status, onClose, onRefreshStatus }: Props) {
  const [tab, setTab] = useState<'byok' | 'owner'>('byok');
  const [provider, setProvider] = useState<AiProviderId>(status.byokProvider || 'gemini');
  const [apiKey, setApiKey] = useState('');
  const [sessionOnly, setSessionOnly] = useState(true);
  const [passphrase, setPassphrase] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const saveByokKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/ai/key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          provider,
          apiKey,
          persistDays: sessionOnly ? 0 : 7,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save key');
      setApiKey('');
      await onRefreshStatus();
      setFeedback({
        type: 'ok',
        text: `Saved in an encrypted HttpOnly cookie (${sessionOnly ? 'session only' : '7 days'}).`,
      });
    } catch (err) {
      setFeedback({ type: 'err', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const clearByokKey = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      await fetch('/api/ai/key', { method: 'DELETE', credentials: 'include' });
      await onRefreshStatus();
      setFeedback({ type: 'ok', text: 'Cleared encrypted API key cookie.' });
    } finally {
      setBusy(false);
    }
  };

  const unlockOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/ai/owner/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ passphrase }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unlock failed');
      setPassphrase('');
      await onRefreshStatus();
      setFeedback({ type: 'ok', text: 'Owner Gemini mode unlocked.' });
    } catch (err) {
      setFeedback({ type: 'err', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const lockOwner = async () => {
    setBusy(true);
    try {
      await fetch('/api/ai/owner/lock', { method: 'DELETE', credentials: 'include' });
      await onRefreshStatus();
      setFeedback({ type: 'ok', text: 'Owner mode locked.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="jr-backdrop-in fixed inset-0 z-50 bg-zinc-950/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="AI Provider Settings"
    >
      <div
        className="jr-modal-in w-full max-w-md rounded-2xl border border-zinc-200/90 bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-zinc-100 flex items-start justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-zinc-950">AI Provider Settings</h3>
            <p className="text-xs text-zinc-500 mt-0.5 leading-relaxed">
              Stored in AES-256-GCM encrypted HttpOnly cookies — never saved to disk or readable by JS.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI settings"
            className="text-zinc-400 hover:text-zinc-900 p-1 rounded-lg hover:bg-zinc-100 transition-colors"
          >
            ✕
          </button>
        </div>

        <div className="px-6 pt-3 border-b border-zinc-100 flex gap-5 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setTab('byok');
              setFeedback(null);
            }}
            className={`pb-2.5 border-b-2 transition-colors ${
              tab === 'byok'
                ? 'border-zinc-950 text-zinc-950'
                : 'border-transparent text-zinc-500 hover:text-zinc-800'
            }`}
          >
            Bring Your Own Key
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('owner');
              setFeedback(null);
            }}
            className={`pb-2.5 border-b-2 transition-colors ${
              tab === 'owner'
                ? 'border-zinc-950 text-zinc-950'
                : 'border-transparent text-zinc-500 hover:text-zinc-800'
            }`}
          >
            Owner Mode
          </button>
        </div>

        <div className="p-6 space-y-4">
          {feedback && (
            <div
              className={`jr-fade-up rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                feedback.type === 'ok'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80'
                  : 'bg-rose-50 text-rose-800 border border-rose-200/80'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {tab === 'byok' ? (
            <form onSubmit={saveByokKey} className="space-y-4">
              {status.byokConfigured && (
                <div className="flex items-center justify-between rounded-xl bg-emerald-50/70 border border-emerald-200/80 px-3.5 py-2.5 text-xs">
                  <span className="text-emerald-800 font-medium">
                    Active: <strong className="uppercase">{status.byokProvider}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={clearByokKey}
                    disabled={busy}
                    className="text-rose-600 font-medium hover:underline"
                  >
                    Remove
                  </button>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">Provider</label>
                <div className="grid grid-cols-2 gap-2">
                  {providers.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setProvider(p.id)}
                      className={`jr-pressable text-left text-xs font-medium px-3 py-2 rounded-xl border ${
                        provider === p.id
                          ? 'border-zinc-950 bg-zinc-950 text-white'
                          : 'border-zinc-200 text-zinc-700 hover:border-zinc-300 bg-white'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">API Key</label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder={providers.find((p) => p.id === provider)?.placeholder}
                  required
                  className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-xs outline-none focus:border-zinc-900 transition-colors"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-zinc-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sessionOnly}
                  onChange={(e) => setSessionOnly(e.target.checked)}
                  className="rounded border-zinc-300"
                />
                Session only (auto-clears on browser close)
              </label>

              <button
                type="submit"
                disabled={busy}
                className="jr-pressable w-full bg-zinc-950 hover:bg-zinc-800 disabled:opacity-50 text-white text-xs font-medium py-2.5 rounded-xl"
              >
                {busy ? 'Encrypting & saving...' : 'Save Encrypted Key'}
              </button>
            </form>
          ) : (
            <form onSubmit={unlockOwner} className="space-y-4">
              {status.ownerUnlocked ? (
                <div className="rounded-xl bg-zinc-50 border border-zinc-200 p-4 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-semibold text-zinc-900">Owner Gemini Active</p>
                    <p className="text-zinc-500 mt-0.5 tabular-nums">
                      {status.ownerRemainingToday} requests remaining today
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={lockOwner}
                    disabled={busy}
                    className="jr-pressable bg-white border border-zinc-200 hover:border-zinc-300 text-zinc-700 font-medium px-3 py-1.5 rounded-lg"
                  >
                    Lock
                  </button>
                </div>
              ) : (
                <>
                  <p className="text-xs text-zinc-600 leading-relaxed">
                    Unlocks your private server <code className="bg-zinc-100 px-1 rounded">GEMINI_API_KEY</code> with a daily usage cap.
                  </p>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      Owner Passphrase
                    </label>
                    <input
                      type="password"
                      value={passphrase}
                      onChange={(e) => setPassphrase(e.target.value)}
                      placeholder="Enter OWNER_SECRET"
                      required
                      className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-xs outline-none focus:border-zinc-900 transition-colors"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="jr-pressable w-full bg-zinc-950 hover:bg-zinc-800 disabled:opacity-50 text-white text-xs font-medium py-2.5 rounded-xl"
                  >
                    {busy ? 'Verifying...' : 'Unlock Owner Mode'}
                  </button>
                </>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
