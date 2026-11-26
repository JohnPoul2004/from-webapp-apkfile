# DMM Media Studio — Android APK Builder (`my-android-apk-builder`)

This repository packages the **DMM Media Studio** React + Vite web application into a native Android APK using **Capacitor** and **GitHub Actions** cloud runners—**no Android Studio or local Android SDK installation required**.

---

## Repository Structure

```text
my-android-apk-builder/
├── www/                                 # Built web assets synced into Android WebView
├── android/                             # Capacitor Android Gradle project
│   ├── app/
│   │   ├── build.gradle                 # Android app config, dynamic versioning, secret-based signing
│   │   └── src/main/
│   │       ├── AndroidManifest.xml
│   │       └── res/                     # App icons (mipmap-*) and splash screens (drawable-*)
│   ├── build.gradle
│   ├── gradle/wrapper/
│   └── gradlew
├── src/                                 # React + TypeScript web application source
│   └── components/DownloadApkView.tsx   # Dedicated Download APK page connected to GitHub Releases
├── .github/workflows/build-apk.yml      # Cloud Android APK build & GitHub Release workflow
├── capacitor.config.ts                  # Capacitor appId, appName, webDir, SplashScreen & StatusBar
├── package.json
├── package-lock.json
└── README.md
```

---

## Step-by-Step Guide (No Android Studio Required)

### 1. Create a GitHub Account
1. Open [https://github.com/signup](https://github.com/signup) in your browser.
2. Enter your email address, choose a password and username, and complete the verification step.
3. Verify your email address using the code GitHub sends to your inbox.

### 2. Create a New Repository (`my-android-apk-builder`)
1. Sign in to GitHub and click the **+** icon at the top-right corner, then click **New repository**.
2. Set **Repository name** to `my-android-apk-builder`.
3. Select **Public** (recommended so GitHub Actions minutes are free and the web app's Download APK page can read public GitHub Releases without needing a token).
4. Leave **Add a README file** unchecked (since this project already includes `README.md`).
5. Click **Create repository**.

### 3. Upload Your Project Files to GitHub
You can upload the files using **Git** on the command line or directly in the **GitHub web UI**:

**Option A — Using Git in your terminal:**
```bash
git init
git add .
git commit -m "Initial Android APK builder setup"
git branch -M main
git remote add origin https://github.com/<your-username>/my-android-apk-builder.git
git push -u origin main
```

**Option B — Uploading via GitHub Web UI:**
1. Open your empty `my-android-apk-builder` repository on GitHub and click **uploading an existing file**.
2. Drag and drop all project folders and files (`src/`, `public/`, `www/`, `android/`, `.github/`, `capacitor.config.ts`, `package.json`, `package-lock.json`, `index.html`, `vite.config.ts`, `tsconfig.json`, `README.md`).
3. Ensure `.github/workflows/build-apk.yml` is included inside `.github/workflows/`.
4. Scroll down and click **Commit changes**.

### 4. Verify `.github/workflows/build-apk.yml`
Once uploaded, open your repository on GitHub and check that `.github/workflows/build-apk.yml` is present. The workflow automatically:
1. Installs Node.js 20 and project dependencies (`npm ci || npm install`).
2. Builds the web app (`npm run build:www` -> outputs to `dist/` and syncs `www/`).
3. Runs `npx cap sync android`.
4. Installs **Java JDK 21** and the **Android SDK** on the cloud `ubuntu-latest` runner.
5. Compiles `android/app/build/outputs/apk/debug/app-debug.apk` with Gradle.
6. Builds `android/app/build/outputs/apk/release/app-release.apk` when signing secrets are configured.
7. Uploads the APKs as downloadable GitHub Actions artifacts.

### 5. Run the APK Build (Automatic or Manual)
- **Automatic**: Every push to `main` or `master` (or any `v*` tag) automatically starts the workflow.
- **Manual (`workflow_dispatch`)**:
  1. Go to your repository on GitHub and click the **Actions** tab.
  2. In the left sidebar, click **Build & Release Android APK**.
  3. Click **Run workflow** on the right, optionally enter a release tag such as `v1.0.0`, and click **Run workflow**.

### 6. Download the Compiled APK from GitHub Actions
1. Open the **Actions** tab and click the latest completed green workflow run.
2. Scroll down to the **Artifacts** section at the bottom of the run summary.
3. Click **`dmm-media-studio-debug-apk`** (and **`dmm-media-studio-release-apk`** if signing secrets are configured) to download the ZIP containing the `.apk` file.

### 7. Publish the APK via GitHub Releases (Tag Automation)
Whenever you push a version tag starting with `v` (for example `v1.0.0`, `v1.0.1`), GitHub Actions compiles the APK and automatically creates a public **GitHub Release** with the `.apk` attached:

```bash
git tag v1.0.0
git push origin v1.0.0
```

Or create a tag directly in GitHub:
1. On your repository main page, click **Releases** on the right sidebar, then click **Draft a new release** (or run `workflow_dispatch` with `release_tag` set to `v1.0.0`).
2. When the workflow finishes, your **Releases** page displays the version tag (`v1.0.0`), auto-generated release notes, and downloadable `.apk` asset(s). Previous versions remain preserved in **Releases**.

### 8. Connect GitHub Releases to the Web App's Download APK Page
1. Open the web app and navigate to **Download APK** (available from the sidebar under **Account & Services**, the **Options** menu, or the **Download APK** button on the login screen).
2. Under **GitHub Releases Connection**, enter `<your-username>/my-android-apk-builder` (or set `VITE_GITHUB_REPO="<your-username>/my-android-apk-builder"` before building) and click **Load GitHub Releases**.
3. The page automatically fetches the latest release version, exact APK file size in MB, release notes, previous releases, and wires the **Download APK** button directly to the real GitHub Releases `.apk` asset URL.

---

## Optional: Signed Release APK Setup via GitHub Secrets

Never commit keystores (`.jks`) or passwords into your repository. To generate a signed `app-release.apk` alongside `app-debug.apk`:

1. Generate a keystore once (or use an existing upload keystore) and base64-encode it:
   ```bash
   keytool -genkeypair -v -keystore release-keystore.jks -keyalg RSA -keysize 2048 -validity 10000 -alias dmm-release
   base64 -w 0 release-keystore.jks > keystore.b64.txt
   ```
2. On GitHub, open **Settings -> Secrets and variables -> Actions -> New repository secret** and add these 4 secrets:
   - `KEYSTORE_BASE64`: contents of `keystore.b64.txt`
   - `KEYSTORE_PASSWORD`: your keystore password
   - `KEY_ALIAS`: e.g. `dmm-release`
   - `KEY_PASSWORD`: your key password
3. Delete `release-keystore.jks` and `keystore.b64.txt` from public directories so private credentials are never committed.
