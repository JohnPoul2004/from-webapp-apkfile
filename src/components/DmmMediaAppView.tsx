import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileArchive,
  FileCode2,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Terminal,
  Upload,
  XCircle,
} from 'lucide-react';

interface AndroidAppInfo {
  appName: string;
  packageName: string;
  versionName: string;
  versionCode: number;
  compileSdk: string;
  targetSdk: string;
  minSdk: string;
  jdkVersion: string;
  jvmTarget: string;
  desugaringEnabled: boolean;
  desugaringVersion: string;
  gradleVersion: string;
  agpVersion: string;
  kotlinVersion: string;
  composeBomVersion: string;
  gradlePropertyKeys: string[];
  apkAvailable: boolean;
  apkFileName: string | null;
  apkSizeBytes: number;
  apkOutputRelativePath: string;
  apkError: string | null;
  sourceFileCount: number;
  sourceUncompressedBytes: number;
  sourceZipAvailable: boolean;
  serverHasJava: boolean;
  serverHasAndroidSdk: boolean;
  checkedAt: string;
}

type BuildTab = 'unix' | 'windows' | 'github';

interface ApkCheckResult {
  fileName: string;
  sizeBytes: number;
  hasZipHeader: boolean;
  headerHex: string;
  valid: boolean;
  message: string;
}

interface DownloadFeedback {
  tone: 'success' | 'error' | 'info';
  message: string;
}

const DEFAULT_ANDROID_INFO: AndroidAppInfo = {
  appName: 'DMM Media Studio',
  packageName: 'com.dmmnetwork.mediastudio',
  versionName: '2.5.0',
  versionCode: 1,
  compileSdk: '35',
  targetSdk: '35',
  minSdk: '24',
  jdkVersion: '17',
  jvmTarget: '17',
  desugaringEnabled: true,
  desugaringVersion: '2.1.3',
  gradleVersion: '8.10.2',
  agpVersion: '8.7.3',
  kotlinVersion: '2.0.21',
  composeBomVersion: '2024.10.01',
  gradlePropertyKeys: [],
  apkAvailable: false,
  apkFileName: null,
  apkSizeBytes: 0,
  apkOutputRelativePath: 'android-app/app/build/outputs/apk/debug/app-debug.apk',
  apkError: null,
  sourceFileCount: 0,
  sourceUncompressedBytes: 0,
  sourceZipAvailable: false,
  serverHasJava: false,
  serverHasAndroidSdk: false,
  checkedAt: '',
};

const ANDROID_VERSION_LABELS: Record<string, string> = {
  '24': 'Android 7.0 Nougat',
  '26': 'Android 8.0 Oreo',
  '28': 'Android 9 Pie',
  '29': 'Android 10',
  '30': 'Android 11',
  '31': 'Android 12',
  '33': 'Android 13',
  '34': 'Android 14',
  '35': 'Android 15',
  '36': 'Android 16',
};

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let unitIdx = 0;
  while (value >= 1024 && unitIdx < units.length - 1) {
    value /= 1024;
    unitIdx += 1;
  }
  return `${value.toFixed(value >= 100 ? 0 : 1)} ${units[unitIdx]}`;
}

function getSdkLabel(sdk: string): string {
  const version = ANDROID_VERSION_LABELS[sdk];
  return version ? `API ${sdk} (${version})` : `API ${sdk}`;
}

async function hasZipMagicBytes(blob: Blob): Promise<{ valid: boolean; headerHex: string }> {
  if (blob.size < 4) {
    return { valid: false, headerHex: '' };
  }
  const buffer = await blob.slice(0, 4).arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const headerHex = Array.from(bytes)
    .map((b) => b.toString(16).toUpperCase().padStart(2, '0'))
    .join(' ');
  const valid = bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
  return { valid, headerHex };
}

function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function getFilenameFromDisposition(header: string | null, fallback: string): string {
  if (!header) return fallback;
  const match = header.match(/filename="([^"]+)"/i);
  return match && match[1] ? match[1] : fallback;
}

export function DmmMediaAppView() {
  const [info, setInfo] = useState<AndroidAppInfo>(DEFAULT_ANDROID_INFO);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeBuildTab, setActiveBuildTab] = useState<BuildTab>('unix');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<DownloadFeedback | null>(null);
  const [apkCheck, setApkCheck] = useState<ApkCheckResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchInfo = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch('/api/android-app/info', { cache: 'no-store' });
      if (!res.ok) {
        throw new Error(`Unable to load Android configuration (HTTP ${res.status}).`);
      }
      const data = (await res.json()) as AndroidAppInfo;
      setInfo(data);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to reach the server to inspect Android build status.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInfo();
  }, [fetchInfo]);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2000);
    } catch {
      setFeedback({
        tone: 'error',
        message: 'Clipboard access was blocked. Select and copy the command manually.',
      });
    }
  };

  const handleDownloadApk = async () => {
    setDownloadingKey('apk');
    setFeedback(null);
    try {
      const res = await fetch('/api/android-app/download-apk', { cache: 'no-store' });
      if (!res.ok) {
        let message = 'No compiled non-0 KB APK binary is available on this server yet.';
        try {
          const payload = await res.json();
          if (payload?.message) message = payload.message;
        } catch {
          // keep default message
        }
        setFeedback({ tone: 'info', message });
        return;
      }

      const contentLengthHeader = res.headers.get('content-length');
      const declaredLength = contentLengthHeader ? Number.parseInt(contentLengthHeader, 10) : NaN;
      if (Number.isFinite(declaredLength) && declaredLength <= 0) {
        setFeedback({
          tone: 'error',
          message: 'Download blocked: server returned a 0 KB APK response.',
        });
        return;
      }

      const blob = await res.blob();
      if (blob.size <= 0) {
        setFeedback({
          tone: 'error',
          message: 'Download blocked: the received APK file is 0 KB.',
        });
        return;
      }

      const magic = await hasZipMagicBytes(blob);
      if (!magic.valid) {
        setFeedback({
          tone: 'error',
          message: 'Download blocked: the file failed APK/ZIP header verification.',
        });
        return;
      }

      const fileName = getFilenameFromDisposition(
        res.headers.get('content-disposition'),
        `DMM-Media-App-v${info.versionName}.apk`
      );
      triggerBlobDownload(blob, fileName);
      setFeedback({
        tone: 'success',
        message: `Verified and downloaded ${fileName} (${formatFileSize(blob.size)}).`,
      });
    } catch {
      setFeedback({
        tone: 'error',
        message: 'APK download failed due to a network error.',
      });
    } finally {
      setDownloadingKey(null);
    }
  };

  const handleDownloadSourceZip = async () => {
    setDownloadingKey('source');
    setFeedback(null);
    try {
      const res = await fetch('/api/android-app/download-source', { cache: 'no-store' });
      if (!res.ok) {
        let message = 'Failed to package the Android project archive.';
        try {
          const payload = await res.json();
          if (payload?.error) message = payload.error;
        } catch {
          // keep default message
        }
        setFeedback({ tone: 'error', message });
        return;
      }

      const blob = await res.blob();
      if (blob.size <= 0) {
        setFeedback({
          tone: 'error',
          message: 'Download blocked: generated project archive is 0 KB.',
        });
        return;
      }

      const magic = await hasZipMagicBytes(blob);
      if (!magic.valid) {
        setFeedback({
          tone: 'error',
          message: 'Download blocked: generated archive failed ZIP header verification.',
        });
        return;
      }

      const fileName = getFilenameFromDisposition(
        res.headers.get('content-disposition'),
        'DMM-Media-App-Android-Project.zip'
      );
      const fileCountHeader = res.headers.get('x-archive-file-count');
      triggerBlobDownload(blob, fileName);
      setFeedback({
        tone: 'success',
        message: `Downloaded ${fileName} (${formatFileSize(blob.size)}${
          fileCountHeader ? `, ${fileCountHeader} files` : ''
        }).`,
      });
    } catch {
      setFeedback({
        tone: 'error',
        message: 'Could not download the Android project archive. Please retry.',
      });
    } finally {
      setDownloadingKey(null);
    }
  };

  const handleDownloadWorkflow = async () => {
    setDownloadingKey('workflow');
    setFeedback(null);
    try {
      const res = await fetch('/api/android-app/build-workflow', { cache: 'no-store' });
      if (!res.ok) {
        setFeedback({
          tone: 'error',
          message: 'Failed to generate the GitHub Actions APK build workflow.',
        });
        return;
      }

      const blob = await res.blob();
      if (blob.size <= 0) {
        setFeedback({
          tone: 'error',
          message: 'Download blocked: workflow file is 0 KB.',
        });
        return;
      }

      const fileName = getFilenameFromDisposition(
        res.headers.get('content-disposition'),
        'build-dmm-apk.yml'
      );
      triggerBlobDownload(blob, fileName);
      setFeedback({
        tone: 'success',
        message: `Downloaded ${fileName} (${formatFileSize(blob.size)}). Place it in .github/workflows/ to compile the APK in CI.`,
      });
    } catch {
      setFeedback({
        tone: 'error',
        message: 'Could not download the GitHub Actions workflow.',
      });
    } finally {
      setDownloadingKey(null);
    }
  };

  const handleInspectLocalApk = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (file.size <= 0) {
      setApkCheck({
        fileName: file.name,
        sizeBytes: 0,
        hasZipHeader: false,
        headerHex: '—',
        valid: false,
        message: 'Invalid APK: file size is 0 KB (empty file). Rebuild the APK with JDK 17 and Android SDK 35.',
      });
      return;
    }

    const magic = await hasZipMagicBytes(file);
    if (!magic.valid) {
      setApkCheck({
        fileName: file.name,
        sizeBytes: file.size,
        hasZipHeader: false,
        headerHex: magic.headerHex || '—',
        valid: false,
        message: `Invalid APK: expected ZIP/APK header 50 4B 03 04, found ${magic.headerHex || 'unreadable bytes'}.`,
      });
      return;
    }

    setApkCheck({
      fileName: file.name,
      sizeBytes: file.size,
      hasZipHeader: true,
      headerHex: magic.headerHex,
      valid: true,
      message: `Valid non-empty APK archive (${formatFileSize(file.size)}, header ${magic.headerHex}). Ready for installation or distribution.`,
    });
  };

  const specRows = useMemo(
    () => [
      { label: 'Application Name', value: info.appName, mono: false },
      { label: 'Package / Application ID', value: info.packageName, mono: true },
      { label: 'Version', value: `${info.versionName} (code ${info.versionCode})`, mono: true },
      { label: 'Compile SDK', value: getSdkLabel(info.compileSdk), mono: true },
      { label: 'Target SDK', value: getSdkLabel(info.targetSdk), mono: true },
      { label: 'Minimum SDK', value: getSdkLabel(info.minSdk), mono: true },
      {
        label: 'JDK / Java Version',
        value: `JDK ${info.jdkVersion} (JavaVersion.VERSION_${info.jdkVersion}, jvmTarget ${info.jvmTarget})`,
        mono: true,
      },
      {
        label: 'Core Library Desugaring',
        value: info.desugaringEnabled ? `Enabled (desugar_jdk_libs ${info.desugaringVersion})` : 'Disabled',
        mono: true,
      },
      { label: 'Gradle Wrapper', value: info.gradleVersion, mono: true },
      { label: 'Android Gradle Plugin (AGP)', value: info.agpVersion, mono: true },
      { label: 'Kotlin Plugin', value: info.kotlinVersion, mono: true },
      { label: 'Jetpack Compose BOM', value: info.composeBomVersion, mono: true },
      {
        label: 'Server Build Toolchain',
        value:
          info.serverHasJava && info.serverHasAndroidSdk
            ? 'Java & Android SDK detected'
            : `Java: ${info.serverHasJava ? 'Installed' : 'Not installed'} · Android SDK: ${
                info.serverHasAndroidSdk ? 'Installed' : 'Not installed'
              }`,
        mono: false,
      },
    ],
    [info]
  );

  const buildCommandText = useMemo(() => {
    if (activeBuildTab === 'windows') {
      return `cd android-app
gradlew.bat assembleDebug --no-daemon

# Output APK:
# android-app\\app\\build\\outputs\\apk\\debug\\app-debug.apk`;
    }
    if (activeBuildTab === 'github') {
      return `# 1. Save build-dmm-apk.yml into .github/workflows/build-dmm-apk.yml
# 2. Push to GitHub or trigger "Build DMM Media App APK" manually
# 3. CI installs Temurin JDK ${info.jdkVersion} + Android SDK ${info.compileSdk} + Gradle ${info.gradleVersion}
# 4. CI verifies app-debug.apk is > 100 KB (never 0 KB) and uploads it as an artifact`;
    }
    return `cd android-app
chmod +x gradlew
./gradlew assembleDebug --no-daemon

# Verify APK is non-empty before installing:
ls -lh app/build/outputs/apk/debug/app-debug.apk`;
  }, [activeBuildTab, info.compileSdk, info.gradleVersion, info.jdkVersion]);

  const checkedAtLabel = useMemo(() => {
    if (!info.checkedAt) return null;
    try {
      return new Date(info.checkedAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return null;
    }
  }, [info.checkedAt]);

  return (
    <div className="w-full max-w-6xl mx-auto py-4 sm:py-6 px-3 sm:px-6 space-y-5 overflow-y-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-[#3895CF] shrink-0">
            <Smartphone className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                DMM Media App
              </h1>
              <span
                className={`text-xs font-semibold px-2 py-0.5 rounded-md border ${
                  info.apkAvailable
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/60'
                    : 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/60'
                }`}
              >
                {loading ? 'Checking…' : info.apkAvailable ? 'APK Ready' : 'APK Not Built'}
              </span>
            </div>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
              <span className="font-mono text-xs">{info.packageName}</span>
              <span className="mx-2 text-zinc-300 dark:text-zinc-700">·</span>
              <span className="tabular-nums">v{info.versionName}</span>
              <span className="mx-2 text-zinc-300 dark:text-zinc-700">·</span>
              <span className="tabular-nums">API {info.compileSdk}</span>
              <span className="mx-2 text-zinc-300 dark:text-zinc-700">·</span>
              <span className="tabular-nums">JDK {info.jdkVersion}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchInfo}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3895CF] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Status</span>
        </button>
      </div>

      {/* Load Error */}
      {loadError && (
        <div
          role="alert"
          className="flex items-start gap-3 p-4 rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50/70 dark:bg-rose-950/30 text-sm text-rose-800 dark:text-rose-200"
        >
          <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Failed to inspect Android project</p>
            <p className="mt-0.5 opacity-90">{loadError}</p>
          </div>
        </div>
      )}

      {/* 0 KB Protection Notice */}
      {!loading && !info.apkAvailable && (
        <div className="flex items-start gap-3 p-4 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/25 text-sm text-amber-900 dark:text-amber-100">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <div className="space-y-1">
            <p className="font-semibold">Direct APK download paused — 0 KB protection active</p>
            <p className="text-amber-800 dark:text-amber-200/90 leading-relaxed">
              {info.apkError ||
                'No compiled non-0 KB APK binary exists on this server yet because JDK 17 and Android SDK 35 are not installed in this runtime.'}{' '}
              Download the verified Android project archive below to compile a real, non-empty{' '}
              <span className="font-mono text-xs">app-debug.apk</span> locally or with GitHub Actions.
            </p>
          </div>
        </div>
      )}

      {/* Download Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className={`flex items-start gap-2.5 px-4 py-3 rounded-xl border text-sm ${
            feedback.tone === 'success'
              ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200'
              : feedback.tone === 'error'
              ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200'
              : 'border-sky-200 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/30 text-sky-900 dark:text-sky-200'
          }`}
        >
          {feedback.tone === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : feedback.tone === 'error' ? (
            <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Download Actions Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: APK Binary */}
        <section className="flex flex-col justify-between p-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Android APK Binary
              </h2>
              <Download className="w-4 h-4 text-zinc-400 shrink-0" />
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Verified non-0 KB <span className="font-mono">.apk</span> package checked for a valid ZIP
              header (<span className="font-mono">PK</span>) before serving.
            </p>
            <p className="text-xs font-mono tabular-nums text-zinc-700 dark:text-zinc-300 pt-1">
              {info.apkAvailable
                ? `${info.apkFileName} · ${formatFileSize(info.apkSizeBytes)}`
                : 'Not compiled yet (0 KB blocked)'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadApk}
            disabled={downloadingKey === 'apk' || loading || !info.apkAvailable}
            className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3895CF] ${
              info.apkAvailable
                ? 'bg-[#3895CF] hover:bg-[#2f84b8] text-white cursor-pointer'
                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 border border-zinc-200 dark:border-zinc-700 cursor-not-allowed'
            }`}
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>
              {downloadingKey === 'apk'
                ? 'Verifying APK…'
                : info.apkAvailable
                ? 'Download APK'
                : 'APK Unavailable'}
            </span>
          </button>
        </section>

        {/* Card 2: Android Project Source ZIP */}
        <section className="flex flex-col justify-between p-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Android Project (.zip)
              </h2>
              <FileArchive className="w-4 h-4 text-[#3895CF] shrink-0" />
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Complete Gradle & Jetpack Compose source project configured for SDK{' '}
              <span className="font-mono">{info.compileSdk}</span> and JDK{' '}
              <span className="font-mono">{info.jdkVersion}</span>. Excludes{' '}
              <span className="font-mono">local.properties</span> and secrets.
            </p>
            <p className="text-xs font-mono tabular-nums text-zinc-700 dark:text-zinc-300 pt-1">
              {info.sourceFileCount > 0
                ? `${info.sourceFileCount} files · ${formatFileSize(info.sourceUncompressedBytes)} source`
                : 'Checking project archive…'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadSourceZip}
            disabled={downloadingKey === 'source' || loading || !info.sourceZipAvailable}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-[#3895CF] hover:bg-[#2f84b8] text-white disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3895CF]"
          >
            <FileArchive className="w-4 h-4 shrink-0" />
            <span>{downloadingKey === 'source' ? 'Packaging ZIP…' : 'Download Project ZIP'}</span>
          </button>
        </section>

        {/* Card 3: GitHub Actions Build Workflow */}
        <section className="flex flex-col justify-between p-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                CI Build Workflow (.yml)
              </h2>
              <FileCode2 className="w-4 h-4 text-zinc-400 shrink-0" />
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              GitHub Actions workflow using Temurin JDK{' '}
              <span className="font-mono">{info.jdkVersion}</span> and Android SDK{' '}
              <span className="font-mono">{info.compileSdk}</span> with an automatic non-0 KB check.
            </p>
            <p className="text-xs font-mono text-zinc-700 dark:text-zinc-300 pt-1">
              .github/workflows/build-dmm-apk.yml
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadWorkflow}
            disabled={downloadingKey === 'workflow'}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-50 whitespace-nowrap cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3895CF]"
          >
            <FileCode2 className="w-4 h-4 shrink-0" />
            <span>{downloadingKey === 'workflow' ? 'Preparing YAML…' : 'Download Workflow'}</span>
          </button>
        </section>
      </div>

      {/* Main Content Grid: SDK/JDK Specs + Build Commands & Integrity Checker */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* SDK & JDK Configuration Table */}
        <section className="lg:col-span-7 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              SDK &amp; JDK Build Configuration
            </h2>
            {checkedAtLabel && (
              <span className="text-xs text-zinc-400 font-mono tabular-nums">
                Checked {checkedAtLabel}
              </span>
            )}
          </div>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {loading && !info.checkedAt
              ? Array.from({ length: 8 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="px-5 py-3 flex items-center justify-between gap-4 animate-pulse"
                  >
                    <div className="h-3.5 w-36 rounded bg-zinc-200 dark:bg-zinc-800" />
                    <div className="h-3.5 w-44 rounded bg-zinc-200 dark:bg-zinc-800" />
                  </div>
                ))
              : specRows.map((row) => (
                  <div
                    key={row.label}
                    className="px-5 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-4 text-sm hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                  >
                    <span className="text-zinc-500 dark:text-zinc-400 shrink-0">{row.label}</span>
                    <span
                      className={`text-zinc-900 dark:text-zinc-100 sm:text-right break-all sm:break-normal ${
                        row.mono ? 'font-mono text-xs sm:text-[13px] tabular-nums' : 'font-medium'
                      }`}
                    >
                      {row.value}
                    </span>
                  </div>
                ))}
          </div>
        </section>

        {/* Right Column: Build Commands + Client-Side APK Verifier */}
        <div className="lg:col-span-5 space-y-5">
          {/* Build Commands */}
          <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-zinc-400" />
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Compile Non-0 KB APK
                </h2>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('build-cmd', buildCommandText)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3895CF]"
              >
                {copiedKey === 'build-cmd' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <div className="px-5 pt-3 flex items-center gap-1 border-b border-zinc-100 dark:border-zinc-800">
              {(
                [
                  { id: 'unix', label: 'macOS / Linux' },
                  { id: 'windows', label: 'Windows' },
                  { id: 'github', label: 'GitHub Actions' },
                ] as Array<{ id: BuildTab; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveBuildTab(tab.id)}
                  className={`px-3 py-2 text-xs font-medium border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3895CF] ${
                    activeBuildTab === tab.id
                      ? 'border-[#3895CF] text-[#3895CF]'
                      : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-4">
              <pre className="p-3.5 rounded-lg bg-zinc-950 text-zinc-100 text-xs font-mono leading-relaxed overflow-x-auto">
                <code>{buildCommandText}</code>
              </pre>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-3 leading-relaxed">
                Requires JDK <span className="font-mono">{info.jdkVersion}</span> and Android SDK{' '}
                <span className="font-mono">{info.compileSdk}</span>. Expected output:{' '}
                <span className="font-mono break-all">{info.apkOutputRelativePath}</span>.
              </p>
            </div>
          </section>

          {/* Local APK Integrity Check */}
          <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-3.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#3895CF] shrink-0" />
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Verify Local APK File
              </h2>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Check any <span className="font-mono">.apk</span> file locally in your browser to confirm
              it is not 0 KB and contains a valid APK/ZIP header. Files never leave your device.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".apk,application/vnd.android.package-archive"
              onChange={handleInspectLocalApk}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3895CF]"
            >
              <Upload className="w-4 h-4 shrink-0" />
              <span>Select APK to Inspect</span>
            </button>

            {apkCheck && (
              <div
                className={`p-3 rounded-lg border text-xs space-y-1 ${
                  apkCheck.valid
                    ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                    : 'border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200'
                }`}
              >
                <div className="flex items-center gap-1.5 font-semibold">
                  {apkCheck.valid ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="truncate">{apkCheck.fileName}</span>
                </div>
                <p className="font-mono tabular-nums">
                  Size: {formatFileSize(apkCheck.sizeBytes)} ({apkCheck.sizeBytes.toLocaleString()} bytes) ·
                  Header: {apkCheck.headerHex}
                </p>
                <p className="leading-relaxed opacity-90">{apkCheck.message}</p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export default DmmMediaAppView;
