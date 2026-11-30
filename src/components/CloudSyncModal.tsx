import React, { useState } from 'react';
import {
  Cloud,
  X,
  RefreshCw,
  Copy,
  Check,
  KeyRound,
  ShieldCheck,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import {
  CloudSyncConfig,
  createPrivateCloudSyncGist,
  pullCloudSyncGist,
  pushCloudSyncGist,
} from '../utils/cloudSync';

interface CloudSyncModalProps {
  isOpen: boolean;
  config: CloudSyncConfig;
  currentStatePayload: Record<string, unknown>;
  lastSyncedAt: string | null;
  onSaveConfig: (next: CloudSyncConfig) => void;
  onHydrateState: (remoteState: Record<string, unknown>) => void;
  onMarkSynced: () => void;
  onClose: () => void;
}

export const CloudSyncModal: React.FC<CloudSyncModalProps> = ({
  isOpen,
  config,
  currentStatePayload,
  lastSyncedAt,
  onSaveConfig,
  onHydrateState,
  onMarkSynced,
  onClose,
}) => {
  const [gistId, setGistId] = useState(config.gistId);
  const [githubToken, setGithubToken] = useState(config.githubToken);
  const [autoSync, setAutoSync] = useState(config.autoSync);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  if (!isOpen) return null;

  const handleSaveAndPull = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    const trimmedGist = gistId.trim();
    const trimmedToken = githubToken.trim();

    onSaveConfig({
      gistId: trimmedGist,
      githubToken: trimmedToken,
      autoSync,
    });

    if (!trimmedGist) {
      setStatusMsg('Saved local settings.');
      return;
    }

    setBusy(true);
    try {
      const remote = await pullCloudSyncGist(trimmedGist, trimmedToken);
      if (remote) {
        onHydrateState(remote);
        onMarkSynced();
        setStatusMsg(
          'Connected & pulled latest recruiting dashboard state from Cloud Sync!'
        );
      } else {
        setStatusMsg('Connected to Gist (no state file found yet).');
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not pull from Cloud Gist.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handlePushNow = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    const trimmedGist = gistId.trim();
    const trimmedToken = githubToken.trim();
    if (!trimmedGist || !trimmedToken) {
      setErrorMsg('Both Gist ID and GitHub Token are required to push.');
      return;
    }
    setBusy(true);
    try {
      await pushCloudSyncGist(trimmedGist, trimmedToken, currentStatePayload);
      onSaveConfig({
        gistId: trimmedGist,
        githubToken: trimmedToken,
        autoSync,
      });
      onMarkSynced();
      setStatusMsg('Successfully pushed recruiting state to the cloud!');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to push to Cloud Gist.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCreateNewGist = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    const trimmedToken = githubToken.trim();
    if (!trimmedToken) {
      setErrorMsg(
        'Enter a GitHub Personal Access Token (with "gist" scope) first to create a new private Cloud Sync Gist.'
      );
      return;
    }
    setBusy(true);
    try {
      const { gistId: newId } = await createPrivateCloudSyncGist(
        trimmedToken,
        currentStatePayload
      );
      setGistId(newId);
      onSaveConfig({
        gistId: newId,
        githubToken: trimmedToken,
        autoSync: true,
      });
      setAutoSync(true);
      onMarkSynced();
      setStatusMsg(
        `Created new private Cloud Sync Gist (${newId}) and enabled Auto-Sync!`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not create GitHub Gist.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCopyMagicLink = () => {
    const url = new URL(window.location.href);
    url.hash = '';
    if (gistId.trim()) {
      url.searchParams.set('gist', gistId.trim());
    }
    if (githubToken.trim()) {
      url.hash = `sync=${encodeURIComponent(gistId.trim())}:${encodeURIComponent(
        githubToken.trim()
      )}`;
    }
    navigator.clipboard.writeText(url.toString());
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-blue-500/20 p-2 text-blue-300">
              <Cloud className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold">
                Cross-Device Cloud Sync Setup
              </h3>
              <p className="text-xs text-slate-300">
                Real-time GitHub Gist cloud database sync across any browser or
                device
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-6 text-xs text-slate-700">
          <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 leading-relaxed text-slate-800">
            <div className="flex items-center gap-1.5 font-bold text-[#1E3A8A]">
              <ShieldCheck className="h-4 w-4 text-[#1E3A8A]" />
              How Cloud Sync Works (Zero Backend Servers Required)
            </div>
            <p className="mt-1">
              Your athlete profile, starred programs, ID camp calendar, coach
              notes, and outreach logs are stored in a{' '}
              <strong>private GitHub Gist</strong> on your GitHub account.
              Credentials stay strictly in your browser&apos;s{' '}
              <code>localStorage</code> and are never committed to the public
              repository.
            </p>
          </div>

          <div>
            <label className="block font-bold uppercase tracking-wider text-slate-500">
              1. Cloud Sync Gist ID
            </label>
            <input
              type="text"
              value={gistId}
              onChange={(e) => setGistId(e.target.value)}
              placeholder="e.g., 8f3a9c1b2d4e5f6a7b8c9d0e1f2a3b4c"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block font-bold uppercase tracking-wider text-slate-500">
                2. GitHub Personal Access Token (&ldquo;gist&rdquo; scope)
              </label>
              <a
                href="https://github.com/settings/tokens/new?description=Soccer+Recruiting+2029+Dashboard+Sync&scopes=gist"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#1E3A8A] hover:underline"
              >
                Generate 1-Click Gist Token
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div className="relative mt-1">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                value={githubToken}
                onChange={(e) => setGithubToken(e.target.value)}
                placeholder="ghp_... or github_pat_... (stored only in your browser)"
                className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pl-8 pr-3 font-mono text-xs text-slate-900 focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-3">
            <label className="flex cursor-pointer items-center gap-2 font-semibold text-slate-800">
              <input
                type="checkbox"
                checked={autoSync}
                onChange={(e) => setAutoSync(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-[#1E3A8A]"
              />
              <span>Automatically sync changes across paired devices</span>
            </label>
            {lastSyncedAt && (
              <span className="text-[11px] text-emerald-700 font-semibold">
                Last Synced: {lastSyncedAt}
              </span>
            )}
          </div>

          {statusMsg && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 font-semibold text-emerald-900">
              {statusMsg}
            </div>
          )}
          {errorMsg && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 font-semibold text-rose-900">
              {errorMsg}
            </div>
          )}

          {gistId.trim() && githubToken.trim() && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1 font-bold text-amber-950">
                    <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                    Pair Another Device via Magic Sync Link
                  </div>
                  <p className="mt-0.5 text-[11px] text-amber-800">
                    Copies the dashboard URL with a URL-fragment{' '}
                    <code>#sync=...</code> key. Opening it once on another
                    laptop or phone automatically pairs and syncs!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyMagicLink}
                  className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-amber-900 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-950"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-300" />
                      Copied Link!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Sync Link
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <button
            type="button"
            disabled={busy}
            onClick={handleCreateNewGist}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            <Cloud className="h-3.5 w-3.5 text-[#1E3A8A]" />
            Create New Private Gist
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={handlePushNow}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3A8A]/30 bg-white px-3 py-2 text-xs font-semibold text-[#1E3A8A] hover:bg-blue-50 disabled:opacity-50"
            >
              Push Now
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleSaveAndPull}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-900 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
              Save &amp; Pull Latest
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
