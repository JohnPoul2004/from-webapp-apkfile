import React, { useState, useEffect, useCallback } from 'react';
import {
  Download,
  ExternalLink,
  Smartphone,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FolderGit2,
  ShieldCheck,
  History,
  ArrowLeft,
  ChevronRight
} from 'lucide-react';
import { getRelativeTime } from '../utils/dateHelper';

interface GitHubReleaseAsset {
  id: number;
  name: string;
  size: number;
  download_count: number;
  browser_download_url: string;
  updated_at?: string;
}

interface GitHubRelease {
  id: number;
  tag_name: string;
  name: string;
  body?: string;
  html_url: string;
  published_at: string;
  prerelease: boolean;
  draft: boolean;
  assets: GitHubReleaseAsset[];
}

interface DownloadApkViewProps {
  onBack?: () => void;
}

const STORAGE_REPO_KEY = 'dmm_github_apk_repo';
const APP_NAME = 'DMM Media Studio';
const APP_PACKAGE_ID = 'com.dmm.mediastudio';
const CONFIGURED_APP_VERSION = 'v1.0.0';

function normalizeRepoSlug(input: string): string {
  const trimmed = (input || '').trim();
  if (!trimmed) return '';
  const match = trimmed.match(/github\.com\/([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)/i);
  if (match && match[1]) {
    return match[1].replace(/\.git$/i, '').replace(/\/+$/, '');
  }
  return trimmed.replace(/^\/+|\/+$/g, '').replace(/\.git$/i, '');
}

function isValidRepoSlug(slug: string): boolean {
  return /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(slug);
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return 'Pending build';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(2)} MB`;
  const kb = bytes / 1024;
  return `${kb.toFixed(0)} KB`;
}

function formatDateDisplay(iso?: string): string {
  if (!iso) return 'Not published yet';
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return iso;
  }
}

function pickPreferredApk(assets: GitHubReleaseAsset[] = []): GitHubReleaseAsset | null {
  const apks = assets.filter((a) => a.name.toLowerCase().endsWith('.apk'));
  if (apks.length === 0) return null;
  return (
    apks.find((a) => a.name.toLowerCase() === 'app-release.apk') ||
    apks.find((a) => a.name.toLowerCase().includes('release') && !a.name.toLowerCase().includes('unsigned')) ||
    apks.find((a) => a.name.toLowerCase() === 'app-debug.apk') ||
    apks[0]
  );
}

export default function DownloadApkView({ onBack }: DownloadApkViewProps) {
  const envDefaultRepo = normalizeRepoSlug((import.meta as any).env?.VITE_GITHUB_REPO || '');
  const [repoSlug, setRepoSlug] = useState<string>(() => {
    try {
      const saved = normalizeRepoSlug(localStorage.getItem(STORAGE_REPO_KEY) || '');
      return saved || envDefaultRepo;
    } catch {
      return envDefaultRepo;
    }
  });
  const [repoInput, setRepoInput] = useState<string>(repoSlug);
  const [releases, setReleases] = useState<GitHubRelease[]>([]);
  const [selectedAssetId, setSelectedAssetId] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [logoError, setLogoError] = useState<boolean>(false);

  const fetchReleases = useCallback(async (slugToFetch: string) => {
    const clean = normalizeRepoSlug(slugToFetch);
    if (!clean || !isValidRepoSlug(clean)) {
      setReleases([]);
      setErrorMsg('');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch(`https://api.github.com/repos/${clean}/releases?per_page=10`, {
        headers: { Accept: 'application/vnd.github+json' }
      });

      if (res.status === 404) {
        setReleases([]);
        setErrorMsg(
          `Repository "${clean}" was not found or is private. Make sure the repository is public and spelled owner/my-android-apk-builder.`
        );
        return;
      }

      if (!res.ok) {
        throw new Error(`GitHub API returned status ${res.status}`);
      }

      const data: GitHubRelease[] = await res.json();
      const published = (Array.isArray(data) ? data : []).filter((r) => !r.draft);
      setReleases(published);

      if (published.length > 0) {
        const preferred = pickPreferredApk(published[0].assets);
        setSelectedAssetId(preferred ? preferred.id : null);
      } else {
        setSelectedAssetId(null);
      }
    } catch (err: any) {
      setReleases([]);
      setErrorMsg(err?.message || 'Unable to fetch releases from GitHub.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (repoSlug && isValidRepoSlug(repoSlug)) {
      fetchReleases(repoSlug);
    }
  }, [repoSlug, fetchReleases]);

  const handleSaveRepo = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeRepoSlug(repoInput);
    if (!cleaned) {
      try {
        localStorage.removeItem(STORAGE_REPO_KEY);
      } catch {}
      setRepoSlug('');
      setReleases([]);
      setErrorMsg('');
      return;
    }
    if (!isValidRepoSlug(cleaned)) {
      setErrorMsg('Enter a valid GitHub repository in "username/my-android-apk-builder" format or paste the GitHub URL.');
      return;
    }
    try {
      localStorage.setItem(STORAGE_REPO_KEY, cleaned);
    } catch {}
    setRepoInput(cleaned);
    setRepoSlug(cleaned);
  };

  const latestRelease = releases[0] || null;
  const latestApkAssets = (latestRelease?.assets || []).filter((a) =>
    a.name.toLowerCase().endsWith('.apk')
  );
  const selectedApkAsset =
    latestApkAssets.find((a) => a.id === selectedAssetId) ||
    pickPreferredApk(latestRelease?.assets || []);
  const previousReleases = releases.slice(1);
  const releasesPageUrl =
    latestRelease?.html_url ||
    (isValidRepoSlug(repoSlug) ? `https://github.com/${repoSlug}/releases` : '');
  const actionsPageUrl = isValidRepoSlug(repoSlug)
    ? `https://github.com/${repoSlug}/actions`
    : '';

  const installSteps = [
    {
      num: '01.',
      title: 'Download the APK file',
      detail: 'Tap Download APK on your Android phone and wait until the .apk file finishes saving to your Downloads folder.'
    },
    {
      num: '02.',
      title: 'Allow unknown app installs',
      detail: 'When Android prompts for permission, open Settings and enable "Allow from this source" for your browser or Files app.'
    },
    {
      num: '03.',
      title: 'Confirm installation',
      detail: 'Tap Install on the package prompt. If Google Play Protect asks to scan, allow the check and continue.'
    },
    {
      num: '04.',
      title: 'Launch DMM Media Studio',
      detail: 'Open the installed app from your Android home screen or app drawer and sign in with your existing account.'
    }
  ];

  return (
    <div className="w-full h-full overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-8 pb-10">
        {onBack && (
          <div>
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer min-h-[40px]"
            >
              <ArrowLeft size={16} />
              <span>Back</span>
            </button>
          </div>
        )}

        {/* Primary App Download Header & Live Release Card */}
        <section className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-4 min-w-0">
              {!logoError ? (
                <img
                  src="/logo-list/logo.png"
                  alt="DMM Media Studio Logo"
                  referrerPolicy="no-referrer"
                  onError={() => setLogoError(true)}
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-contain bg-zinc-950 border border-zinc-800 p-2 shrink-0"
                />
              ) : (
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-zinc-950 border border-zinc-800 text-white flex items-center justify-center shrink-0">
                  <Smartphone size={30} />
                </div>
              )}

              <div className="min-w-0 space-y-1.5">
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Android Application Package · {APP_PACKAGE_ID}
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-white text-balance">
                  {APP_NAME}
                </h2>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 tabular-nums">
                  <span>
                    Version:{' '}
                    <strong className="text-zinc-900 dark:text-zinc-100 font-semibold">
                      {latestRelease?.tag_name || CONFIGURED_APP_VERSION}
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    APK Size:{' '}
                    <strong className="text-zinc-900 dark:text-zinc-100 font-semibold">
                      {selectedApkAsset ? formatBytes(selectedApkAsset.size) : 'Awaiting GitHub Release'}
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Android 7.0+ (API 24+)</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row md:flex-col items-stretch sm:items-center md:items-end gap-2.5 shrink-0">
              {selectedApkAsset ? (
                <a
                  href={selectedApkAsset.browser_download_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-100 text-sm font-bold transition-colors min-h-[44px] whitespace-nowrap"
                >
                  <Download size={17} />
                  <span>Download APK</span>
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  title="Connect your GitHub repository and publish a GitHub Release with an APK asset to enable downloads"
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-zinc-200 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 text-sm font-bold cursor-not-allowed min-h-[44px] whitespace-nowrap"
                >
                  <Download size={17} />
                  <span>Download APK</span>
                </button>
              )}

              {releasesPageUrl && (
                <a
                  href={releasesPageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white underline underline-offset-4 min-h-[40px] whitespace-nowrap"
                >
                  <span>Open GitHub Releases</span>
                  <ExternalLink size={14} />
                </a>
              )}
            </div>
          </div>

          {/* APK Variant Picker when a release provides both app-release.apk & app-debug.apk */}
          {latestApkAssets.length > 1 && (
            <div className="pt-4 border-t border-zinc-200/80 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                Available APK Builds in {latestRelease?.tag_name}
              </span>
              <div className="flex items-center gap-1.5 p-1 bg-zinc-100 dark:bg-zinc-800 rounded-xl w-fit">
                {latestApkAssets.map((asset) => {
                  const isSelected = selectedApkAsset?.id === asset.id;
                  return (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => setSelectedAssetId(asset.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                        isSelected
                          ? 'bg-white dark:bg-zinc-700 text-zinc-950 dark:text-white shadow-xs'
                          : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                      }`}
                    >
                      {asset.name} ({formatBytes(asset.size)})
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Latest Build Information Strip */}
          <div className="pt-5 border-t border-zinc-200/80 dark:border-zinc-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 tabular-nums">
            <div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Latest Release</p>
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-1">
                {latestRelease ? `${latestRelease.tag_name}${latestRelease.name && latestRelease.name !== latestRelease.tag_name ? ` — ${latestRelease.name}` : ''}` : 'No release published yet'}
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">APK Asset</p>
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-1 truncate">
                {selectedApkAsset ? selectedApkAsset.name : 'Pending GitHub Actions build'}
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Published Date</p>
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-1">
                {latestRelease?.published_at
                  ? `${formatDateDisplay(latestRelease.published_at)} (${getRelativeTime(latestRelease.published_at)})`
                  : 'Waiting for v1.0.0 tag'}
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Total Downloads</p>
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-1">
                {selectedApkAsset ? selectedApkAsset.download_count.toLocaleString() : '0'}
              </p>
            </div>
          </div>
        </section>

        {/* Connect GitHub Repository Form */}
        <section className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <FolderGit2 size={18} className="text-zinc-500" />
                <span>GitHub Releases Connection</span>
              </h3>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
                Enter your public GitHub repository (for example, <code className="font-mono text-zinc-800 dark:text-zinc-200">username/my-android-apk-builder</code>) to load the real APK release assets and direct download URL.
              </p>
            </div>
            {isValidRepoSlug(repoSlug) && (
              <button
                type="button"
                onClick={() => fetchReleases(repoSlug)}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer min-h-[40px] whitespace-nowrap self-start"
              >
                {loading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                <span>Refresh Releases</span>
              </button>
            )}
          </div>

          <form onSubmit={handleSaveRepo} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={repoInput}
              onChange={(e) => setRepoInput(e.target.value)}
              placeholder="your-github-username/my-android-apk-builder"
              aria-label="GitHub repository slug or URL"
              className="flex-1 min-w-0 px-3.5 py-2.5 min-h-[44px] bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-300 dark:border-zinc-700 rounded-xl text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-300"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-100 text-xs sm:text-sm font-bold transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
            >
              Load GitHub Releases
            </button>
          </form>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 text-xs sm:text-sm text-rose-800 dark:text-rose-200 flex items-start gap-2.5">
              <AlertCircle size={16} className="shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {!errorMsg && !loading && isValidRepoSlug(repoSlug) && releases.length === 0 && (
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-xs sm:text-sm text-amber-900 dark:text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertCircle size={16} className="shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <span>
                  Connected to <strong>{repoSlug}</strong>, but no GitHub Releases with an <code className="font-mono">.apk</code> file were found yet. Push a version tag like <code className="font-mono">v1.0.0</code> to trigger the release workflow.
                </span>
              </div>
              {actionsPageUrl && (
                <a
                  href={actionsPageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  <span>Check Actions</span>
                  <ChevronRight size={14} />
                </a>
              )}
            </div>
          )}

          {!errorMsg && !loading && selectedApkAsset && (
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 flex items-center gap-2.5">
              <CheckCircle2 size={16} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span className="min-w-0 truncate">
                Ready to download <strong>{selectedApkAsset.name}</strong> from release <strong>{latestRelease?.tag_name}</strong> ({repoSlug}).
              </span>
            </div>
          )}
        </section>

        {/* Release Notes (when available) */}
        {latestRelease?.body && (
          <section className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-2xl p-6 space-y-3">
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              Release Notes · {latestRelease.tag_name}
            </h3>
            <div className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap leading-relaxed">
              {latestRelease.body}
            </div>
          </section>
        )}

        {/* Android Installation Instructions */}
        <section className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <ShieldCheck size={18} className="text-zinc-500" />
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              Android Installation Instructions
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5">
            {installSteps.map((step) => (
              <div key={step.num} className="space-y-1">
                <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {step.num} {step.title}
                </h4>
                <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {step.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Previous Releases Archive */}
        {previousReleases.length > 0 && (
          <section className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <History size={18} className="text-zinc-500" />
              <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                Previous Versions
              </h3>
            </div>

            <div className="divide-y divide-zinc-200/80 dark:divide-zinc-800 tabular-nums">
              {previousReleases.map((rel) => {
                const apk = pickPreferredApk(rel.assets);
                return (
                  <div
                    key={rel.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {rel.tag_name}
                        {rel.name && rel.name !== rel.tag_name ? ` — ${rel.name}` : ''}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {formatDateDisplay(rel.published_at)} · {apk ? `${apk.name} · ${formatBytes(apk.size)}` : 'No APK asset attached'}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      {apk && (
                        <a
                          href={apk.browser_download_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-bold text-zinc-900 dark:text-zinc-100 transition-colors min-h-[40px] whitespace-nowrap"
                        >
                          <Download size={14} />
                          <span>Download APK</span>
                        </a>
                      )}
                      <a
                        href={rel.html_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white underline underline-offset-4 whitespace-nowrap"
                      >
                        Release Notes
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
