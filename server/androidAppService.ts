import fs from "fs";
import os from "os";
import path from "path";
import { execFile } from "child_process";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

const APK_MAGIC_ZIP = Buffer.from([0x50, 0x4b, 0x03, 0x04]);

const EXCLUDED_DIR_NAMES = new Set([
  ".gradle",
  "build",
  ".idea",
  ".git",
  "node_modules",
]);

const EXCLUDED_FILE_NAMES = new Set([
  "local.properties",
  ".DS_Store",
  "Thumbs.db",
]);

const EXCLUDED_EXTENSIONS = [".apk", ".aab", ".jks", ".keystore"];

export interface AndroidAppInfo {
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

export interface VerifiedApkResult {
  filePath: string;
  fileName: string;
  sizeBytes: number;
}

export interface BuiltSourceZipResult {
  tempDir: string;
  zipPath: string;
  sizeBytes: number;
  fileCount: number;
  fileName: string;
}

function getWorkspaceRoot(): string {
  return path.resolve(process.cwd());
}

function getAndroidProjectRoot(): string {
  return path.resolve(getWorkspaceRoot(), "android-app");
}

function isConfinedPath(candidatePath: string, allowedRoot: string): boolean {
  const normalizedRoot = path.resolve(allowedRoot);
  const normalizedCandidate = path.resolve(candidatePath);
  return normalizedCandidate.startsWith(normalizedRoot + path.sep);
}

function readTextIfConfined(relativePath: string, allowedRoot: string): string {
  const target = path.resolve(allowedRoot, relativePath);
  if (!isConfinedPath(target, allowedRoot)) {
    return "";
  }
  try {
    const stat = fs.lstatSync(target);
    if (!stat.isFile() || stat.isSymbolicLink()) {
      return "";
    }
    const realRoot = fs.realpathSync(allowedRoot);
    const realTarget = fs.realpathSync(target);
    if (!realTarget.startsWith(realRoot + path.sep)) {
      return "";
    }
    return fs.readFileSync(realTarget, "utf-8");
  } catch {
    return "";
  }
}

function hasZipMagicHeader(filePath: string): boolean {
  let fd: number | null = null;
  try {
    fd = fs.openSync(filePath, "r");
    const header = Buffer.alloc(4);
    const bytesRead = fs.readSync(fd, header, 0, 4, 0);
    return bytesRead === 4 && header.equals(APK_MAGIC_ZIP);
  } catch {
    return false;
  } finally {
    if (fd !== null) {
      try {
        fs.closeSync(fd);
      } catch {
        // ignore close error
      }
    }
  }
}

function shouldExcludeFile(fileName: string): boolean {
  if (EXCLUDED_FILE_NAMES.has(fileName)) return true;
  if (fileName.startsWith(".env")) return true;
  const lower = fileName.toLowerCase();
  return EXCLUDED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

function collectSourceMetrics(androidRoot: string): { fileCount: number; totalBytes: number } {
  let fileCount = 0;
  let totalBytes = 0;

  let realRoot: string;
  try {
    realRoot = fs.realpathSync(androidRoot);
  } catch {
    return { fileCount: 0, totalBytes: 0 };
  }

  const stack: string[] = [realRoot];
  while (stack.length > 0) {
    const current = stack.pop()!;
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue;
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        if (!EXCLUDED_DIR_NAMES.has(entry.name)) {
          stack.push(fullPath);
        }
        continue;
      }
      if (!entry.isFile() || shouldExcludeFile(entry.name)) {
        continue;
      }
      try {
        const stat = fs.statSync(fullPath);
        fileCount += 1;
        totalBytes += stat.size;
      } catch {
        // ignore unreadable entry
      }
    }
  }

  return { fileCount, totalBytes };
}

function matchRegex(content: string, regex: RegExp, fallback: string): string {
  const match = content.match(regex);
  return match && match[1] ? match[1].trim() : fallback;
}

async function detectToolchainAvailability(): Promise<{ hasJava: boolean; hasAndroidSdk: boolean; hasPython: boolean }> {
  let hasJava = false;
  let hasPython = false;

  try {
    await execFileAsync("java", ["-version"], { timeout: 2500 });
    hasJava = true;
  } catch {
    hasJava = false;
  }

  try {
    await execFileAsync("python3", ["--version"], { timeout: 2500 });
    hasPython = true;
  } catch {
    hasPython = false;
  }

  const sdkHome = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || "";
  const hasAndroidSdk = Boolean(sdkHome && fs.existsSync(sdkHome));

  return { hasJava, hasAndroidSdk, hasPython };
}

export function resolveVerifiedApk(): { apk: VerifiedApkResult | null; reason: string | null } {
  const workspaceRoot = getWorkspaceRoot();
  const candidates: Array<{ root: string; relative: string; downloadName: string }> = [
    {
      root: path.resolve(workspaceRoot, "android-app"),
      relative: "app/build/outputs/apk/debug/app-debug.apk",
      downloadName: "DMM-Media-App-debug.apk",
    },
    {
      root: path.resolve(workspaceRoot, "android-app"),
      relative: "app/build/outputs/apk/release/app-release.apk",
      downloadName: "DMM-Media-App-release.apk",
    },
    {
      root: path.resolve(workspaceRoot, "public", "downloads"),
      relative: "app-debug.apk",
      downloadName: "DMM-Media-App-debug.apk",
    },
    {
      root: path.resolve(workspaceRoot, "public", "downloads"),
      relative: "dmm-media-app.apk",
      downloadName: "DMM-Media-App.apk",
    },
  ];

  let foundEmptyOrInvalid: string | null = null;

  for (const candidate of candidates) {
    if (!fs.existsSync(candidate.root)) continue;
    const candidatePath = path.resolve(candidate.root, candidate.relative);
    if (!isConfinedPath(candidatePath, candidate.root)) continue;
    try {
      const lstat = fs.lstatSync(candidatePath);
      if (!lstat.isFile() || lstat.isSymbolicLink()) continue;

      const realRoot = fs.realpathSync(candidate.root);
      const realTarget = fs.realpathSync(candidatePath);
      if (!realTarget.startsWith(realRoot + path.sep)) continue;

      const stat = fs.statSync(realTarget);
      if (stat.size <= 0) {
        foundEmptyOrInvalid = "A 0 KB APK file was detected and blocked from download.";
        continue;
      }
      if (!hasZipMagicHeader(realTarget)) {
        foundEmptyOrInvalid = "The APK file failed ZIP/APK header integrity validation and was blocked.";
        continue;
      }

      return {
        apk: {
          filePath: realTarget,
          fileName: candidate.downloadName,
          sizeBytes: stat.size,
        },
        reason: null,
      };
    } catch {
      continue;
    }
  }

  return {
    apk: null,
    reason:
      foundEmptyOrInvalid ||
      "No compiled non-0 KB APK binary is available on this server yet. This runtime does not have JDK 17 or Android SDK 35 installed to compile APKs. Download the Android Project (.zip) or GitHub Actions workflow to build a verified APK.",
  };
}

export async function getAndroidAppInfo(): Promise<AndroidAppInfo> {
  const androidRoot = getAndroidProjectRoot();
  const appGradle = readTextIfConfined("app/build.gradle.kts", androidRoot);
  const rootGradle = readTextIfConfined("build.gradle.kts", androidRoot);
  const wrapperProps = readTextIfConfined("gradle/wrapper/gradle-wrapper.properties", androidRoot);
  const stringsXml = readTextIfConfined("app/src/main/res/values/strings.xml", androidRoot);
  const gradleProps = readTextIfConfined("gradle.properties", androidRoot);

  const gradlePropertyKeys = gradleProps
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#") && line.includes("="))
    .map((line) => line.slice(0, line.indexOf("=")).trim())
    .filter((key) => key.startsWith("DMM_"));

  const appName = matchRegex(stringsXml, /<string\s+name="app_name">([^<]+)<\/string>/, "DMM Media Studio");
  const packageName = matchRegex(appGradle, /applicationId\s*=\s*"([^"]+)"/, "com.dmmnetwork.mediastudio");
  const versionName = matchRegex(appGradle, /versionName\s*=\s*"([^"]+)"/, "2.5.0");
  const versionCodeRaw = matchRegex(appGradle, /versionCode\s*=\s*(\d+)/, "1");
  const compileSdk = matchRegex(appGradle, /compileSdk\s*=\s*(\d+)/, "35");
  const targetSdk = matchRegex(appGradle, /targetSdk\s*=\s*(\d+)/, "35");
  const minSdk = matchRegex(appGradle, /minSdk\s*=\s*(\d+)/, "24");
  const jdkVersion = matchRegex(appGradle, /sourceCompatibility\s*=\s*JavaVersion\.VERSION_(\d+)/, "17");
  const jvmTarget = matchRegex(appGradle, /jvmTarget\s*=\s*"([^"]+)"/, jdkVersion);
  const desugaringEnabled = /isCoreLibraryDesugaringEnabled\s*=\s*true/.test(appGradle);
  const desugaringVersion = matchRegex(appGradle, /desugar_jdk_libs:([0-9.]+)/, "2.1.3");
  const gradleVersion = matchRegex(wrapperProps, /gradle-([0-9.]+)-(?:bin|all)\.zip/, "8.10.2");
  const agpVersion = matchRegex(rootGradle, /com\.android\.application"\)\s+version\s+"([^"]+)"/, "8.7.3");
  const kotlinVersion = matchRegex(rootGradle, /org\.jetbrains\.kotlin\.android"\)\s+version\s+"([^"]+)"/, "2.0.21");
  const composeBomVersion = matchRegex(appGradle, /compose-bom:([0-9.]+)/, "2024.10.01");

  const { apk, reason } = resolveVerifiedApk();
  const { fileCount, totalBytes } = collectSourceMetrics(androidRoot);
  const { hasJava, hasAndroidSdk, hasPython } = await detectToolchainAvailability();

  return {
    appName,
    packageName,
    versionName,
    versionCode: Number.parseInt(versionCodeRaw, 10) || 1,
    compileSdk,
    targetSdk,
    minSdk,
    jdkVersion,
    jvmTarget,
    desugaringEnabled,
    desugaringVersion,
    gradleVersion,
    agpVersion,
    kotlinVersion,
    composeBomVersion,
    gradlePropertyKeys,
    apkAvailable: Boolean(apk),
    apkFileName: apk ? apk.fileName : null,
    apkSizeBytes: apk ? apk.sizeBytes : 0,
    apkOutputRelativePath: "android-app/app/build/outputs/apk/debug/app-debug.apk",
    apkError: reason,
    sourceFileCount: fileCount,
    sourceUncompressedBytes: totalBytes,
    sourceZipAvailable: hasPython && fileCount > 0 && totalBytes > 0,
    serverHasJava: hasJava,
    serverHasAndroidSdk: hasAndroidSdk,
    checkedAt: new Date().toISOString(),
  };
}

export function getGitHubActionsWorkflowYaml(info: Pick<AndroidAppInfo, "jdkVersion" | "compileSdk" | "versionName">): string {
  return `name: Build DMM Media App APK

on:
  workflow_dispatch:
  push:
    paths:
      - 'android-app/**'

jobs:
  build-apk:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up JDK ${info.jdkVersion}
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '${info.jdkVersion}'

      - name: Set up Android SDK ${info.compileSdk}
        uses: android-actions/setup-android@v3

      - name: Install Android SDK Platform & Build Tools
        run: sdkmanager "platforms;android-${info.compileSdk}" "build-tools;35.0.0"

      - name: Grant execute permission for gradlew
        working-directory: android-app
        run: chmod +x gradlew

      - name: Build Debug APK
        working-directory: android-app
        run: ./gradlew assembleDebug --no-daemon

      - name: Verify APK is non-empty (block 0 KB output)
        run: |
          APK_PATH="android-app/app/build/outputs/apk/debug/app-debug.apk"
          test -s "$APK_PATH"
          SIZE=$(stat -c%s "$APK_PATH")
          echo "Verified APK size: $SIZE bytes"
          test "$SIZE" -gt 102400

      - name: Upload DMM Media App APK
        uses: actions/upload-artifact@v4
        with:
          name: DMM-Media-App-v${info.versionName}-debug-apk
          path: android-app/app/build/outputs/apk/debug/app-debug.apk
          if-no-files-found: error
`;
}

export async function buildSourceZipArchive(): Promise<BuiltSourceZipResult> {
  const androidRoot = getAndroidProjectRoot();
  if (!fs.existsSync(androidRoot)) {
    throw new Error("Android project folder (android-app) was not found.");
  }

  const realAndroidRoot = fs.realpathSync(androidRoot);
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "dmm-android-zip-"));
  const zipPath = path.join(tempDir, "DMM-Media-App-Android-Project.zip");

  const pythonScript = `
import os, sys, zipfile

src_root = os.path.realpath(sys.argv[1])
out_zip = sys.argv[2]
excluded_dirs = {'.gradle', 'build', '.idea', '.git', 'node_modules'}
excluded_files = {'local.properties', '.DS_Store', 'Thumbs.db'}
excluded_exts = ('.apk', '.aab', '.jks', '.keystore')

count = 0
with zipfile.ZipFile(out_zip, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
    for dirpath, dirnames, filenames in os.walk(src_root):
        dirnames[:] = sorted([d for d in dirnames if d not in excluded_dirs])
        for filename in sorted(filenames):
            if filename in excluded_files or filename.startswith('.env'):
                continue
            if filename.lower().endswith(excluded_exts):
                continue
            full_path = os.path.join(dirpath, filename)
            if os.path.islink(full_path) or not os.path.isfile(full_path):
                continue
            real_file = os.path.realpath(full_path)
            if not real_file.startswith(src_root + os.sep):
                continue
            arcname = os.path.join('android-app', os.path.relpath(real_file, src_root))
            zf.write(real_file, arcname)
            count += 1

print(count)
`;

  try {
    const { stdout } = await execFileAsync(
      "python3",
      ["-c", pythonScript, realAndroidRoot, zipPath],
      { timeout: 15000, maxBuffer: 1024 * 1024 }
    );
    const stat = fs.statSync(zipPath);
    const fileCount = Number.parseInt(stdout.trim(), 10) || 0;
    if (stat.size <= 0 || fileCount <= 0 || !hasZipMagicHeader(zipPath)) {
      throw new Error("Generated source archive failed non-empty ZIP validation.");
    }

    return {
      tempDir,
      zipPath,
      sizeBytes: stat.size,
      fileCount,
      fileName: "DMM-Media-App-Android-Project.zip",
    };
  } catch (err) {
    cleanupTempDir(tempDir);
    throw err;
  }
}

export function cleanupTempDir(tempDir: string): void {
  try {
    fs.rmSync(tempDir, { recursive: true, force: true });
  } catch {
    // ignore cleanup failure
  }
}
