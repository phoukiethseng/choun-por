# CI/CD and release procedure

The project ships two products from one codebase:

- **Android app (Capacitor)** — a signed APK published to GitHub Releases. The separate project landing page in `site/` deploys to GitHub Pages.
- **Desktop app (Electrobun)** — native installers built on each target OS with Hutch; Windows, macOS and Linux installers are published to GitHub Releases.

Both are automated in `.github/workflows/`:

| Workflow | Trigger | What it does |
| --- | --- | --- |
| `ci.yml` | Pull requests, pushes to `main`, manual | Checks version sync, builds the web/PWA bundle and lints on every run. Runs Playwright E2E tests on `main` pushes and manual runs when app paths change. Builds the landing page, Android and the desktop app on Windows, macOS and Linux only when relevant paths change, or on manual runs. |
| `deploy-landing.yml` | Landing source and asset changes on `main`; manual from `main` | Builds the landing page and publishes `_site/` to GitHub Pages. |
| `release.yml` | Tags matching `v*.*.*`, manual | Builds all desktop targets and the Android APK, publishes every installer and `SHA256SUMS.txt` to the versioned GitHub Release, and updates the desktop and Android feeds. A manual run on a branch is a build-only dry run. |

All third-party actions are pinned to full commit SHAs; `.github/dependabot.yml` updates them monthly.

## One-time repository setup

1. **Public repository** — open-sourcing unlocks GitHub Pages on the free plan, anonymous release downloads and GitHub Sponsors. The project is licensed under **AGPL-3.0-only** (`LICENSE`); keep the license and copyright notices intact in releases and in `public/THIRD_PARTY_NOTICES.txt`. Review `README.md`, `CONTRIBUTING.md`, `SECURITY.md` and `CODE_OF_CONDUCT.md` for anything you do not want public.
2. **GitHub Pages** — Settings → Pages → Build and deployment → Source: **GitHub Actions**. Under Settings → Environments → `github-pages` → Deployment branches and tags, allow `main`. Pages is available for public repositories on the free plan; private repositories need a plan that includes Pages.
3. **GitHub Sponsors** — set up your Sponsors profile, then `.github/FUNDING.yml` (`github: phoukiethseng`) adds the Sponsor button to the repository. Sponsorship is optional; keep all features free and do not gate beta access on it.
4. **Private vulnerability reporting** — Settings → Security → enable **Private vulnerability reporting** so `SECURITY.md` points to a working channel.
5. **Discussions (optional)** — enable GitHub Discussions if you want a place for beta feedback beyond issues.
6. **Actions permissions** — release publish jobs use `contents: write`; the landing deploy job uses `pages: write` and `id-token: write`. Android release signing uses the secrets below.
7. **Branch protection (recommended)** — require the `CI` check `Web build` before merging to `main`, and restrict who can push tags. Platform build jobs are path-filtered and the `Release` workflow builds the full matrix on tags.
8. **Desktop auto-update** — configured for GitHub Releases; see [Desktop updates](#desktop-updates) below. The repository must be public for installed apps to read release assets anonymously.

### Android signing and OTA updates

1. Use the project’s permanent `chounpor-release-hybrid.p12` and retain a secure backup of it, its password, and both signing lineage files. The keystore contains `chounpor-legacy-ec` (ECDSA P-384 for Android 7–16), `chounpor-hybrid-ec` (a different ECDSA P-384 key), and `chounpor-hybrid-pqc` (ML-DSA-65). Android 17 and later verify both hybrid signatures under [APK Signature Scheme v3.2](https://source.android.com/docs/security/features/apksigning/v3-2). Older versions verify the compatibility ECDSA signature and don’t receive post-quantum verification.
2. Add these repository secrets under GitHub **Settings → Secrets and variables → Actions**. Base64 is transport encoding; store the keystore and its password only in approved secret storage. PowerShell can encode a file with `[Convert]::ToBase64String([IO.File]::ReadAllBytes((Resolve-Path '<file>').Path))`.

   | Secret | Value |
   | --- | --- |
   | `ANDROID_KEYSTORE_BASE64` | Base64 of `chounpor-release-hybrid.p12` |
   | `ANDROID_KEYSTORE_PASSWORD` | Shared PKCS#12 store and key password |
   | `ANDROID_CLASSICAL_LINEAGE_BASE64` | Base64 of `classical-lineage.bin` |
   | `ANDROID_PQC_LINEAGE_BASE64` | Base64 of `pqc-lineage.bin` |

3. Publish a new stable tag after the workflows are merged. The Android job builds the unsigned APK with JDK 21, then signs with JDK 25 and Android Build Tools 37.0.0 using `scripts/sign-android.mjs`. The job requires a verified v3.2 signature. The publish job waits for all desktop targets and Android, then uploads every installer, `SHA256SUMS.txt` and the update feed artifacts to the versioned release. The Android feed advertises the release tag in its notes (`v<version>`), which installed apps compare with their own version and use to download the versioned APK, and the APK job updates the rolling `android` prerelease after uploading that file. It also keeps the unversioned `chounpor-android.apk` alias for older installed builds whose OTA URL predates versioned filenames. Branch dry runs or stable builds without signing use a separate dev package (`io.github.phoukiethseng.chounpor.dev`, label **Choun Por Dev**, OTA disabled) and only upload a workflow artifact.
4. Install the first public APK on a device, then verify an upgrade to a newer signed build. The app checks the `android` feed on launch and periodically, and **Install update** opens Android’s installer. On Android 8+, if Android first opens **Install unknown apps**, allow Choun Por, return, then tap **Install update** again. Android verifies the new APK against the installed app’s signer and preserves app data on upgrade.

## Versioning

The app version lives in two places that must match:

- `package.json` → `version` (kept in sync with `package-lock.json` for npm users)
- `electrobun.config.ts` → `app.version`

Use the helper rather than editing them by hand:

```bash
node scripts/version.mjs get             # print the current version
node scripts/version.mjs check           # verify the two files agree
node scripts/version.mjs set 1.1.0       # bump all version fields
node scripts/version.mjs set 1.2.0-rc.1  # prerelease version
```

`ci.yml` checks version sync on every run. The release workflow also checks that the tag equals `v<version>`. Android reads `versionName` from `package.json` and derives `versionCode` from the stable version’s numeric components.

### Tag conventions

| Tag | Channel | GitHub Release |
| --- | --- | --- |
| `v1.1.0` | `stable` (`desktop:build`) | Published release |
| `v1.2.0-rc.1` | `canary` (`desktop:build:canary`) | Pre-release |

Anything after `-` in the version makes the tag a prerelease and switches the desktop build to the `canary` channel.

> **Desktop data folders:** Electrobun keeps `canary` and `stable` app data separate. A beta tester who installs a `-beta`/`-rc` build (canary) and later installs a stable build may not see their old workspace automatically — ask them to use **Export project** in the library before switching. If you would rather beta builds share the stable data folder, change the prerelease mapping in `release.yml` to build `desktop:build` and keep only the GitHub pre-release flag; decide this before the first public beta.

## Public beta releases

The pipeline is ready for public beta testing without further workflow changes:

1. **Beta tag** — use a prerelease version such as `1.0.0-beta.1`:

   ```bash
   node scripts/version.mjs set 1.0.0-beta.1
   # merge the version bump to main
   git tag -a v1.0.0-beta.1 -m "Choun Por v1.0.0-beta.1"
   git push origin v1.0.0-beta.1
   ```

   `release.yml` builds the `canary` desktop channel and publishes a GitHub **pre-release**. Beta testers download the standalone Windows installer from the Releases page. The Android update channel follows signed stable releases.
2. **Beta testers** report bugs and ideas through the issue templates (`bug_report.yml`, `feature_request.yml`) and any security concern privately via `SECURITY.md`. Remind testers not to attach personal photos, names or messages.
3. **Promote to stable** — set the final version (for example `1.0.0`), merge, tag `v1.0.0`; the workflow publishes a normal release with the stable desktop channel.
4. **Beta iterations** — increment the prerelease number (`-beta.2`, `-rc.1`) and tag again. Never move an existing tag.
5. **Sponsors** — the Sponsor button comes from `.github/FUNDING.yml` and the README support section; there is no paywalled functionality or sponsor-only build.

## Standard release procedure

1. **Start from a green `main`.** Pull the latest `main` and confirm the latest `CI` run passed.
2. **Choose the next semver version** — patch for fixes, minor for features, major for breaking changes or storage-format changes.
3. **Bump the version** and open a PR:

   ```bash
   node scripts/version.mjs set 1.1.0
   git switch -c release/v1.1.0
   git add package.json package-lock.json electrobun.config.ts
   git commit -m "chore(release): v1.1.0"
   git push -u origin release/v1.1.0
   ```

   Wait for `CI` to pass, merge to `main`, and confirm `CI` passes on the merged commit.
4. **Tag the merged commit** and push the tag:

   ```bash
   git switch main && git pull --ff-only
   git tag -a v1.1.0 -m "Choun Por v1.1.0"
   git push origin v1.1.0
   ```

5. **Watch `Release`** for the tag. Check `meta`, all three desktop jobs, and `publish`. For stable tags with Android signing configured, also check `Android APK` and `Publish Android APK and update feed`.
6. **Verify the GitHub Release** has:
   - `chounpor-desktop-<version>-win-x64-setup.exe` (single-file Windows installer)
   - `chounpor-desktop-<version>-macos-arm64.dmg` (unsigned macOS disk image)
   - `chounpor-desktop-<version>-linux-x64-setup.tar.gz` (Linux setup archive)
   - `chounpor-android-<version>.apk` (signed Android package on stable releases)
   - `SHA256SUMS.txt` (checksums for the release installers)
   - for the active channel, the rolling `canary` or `stable` pre-release contains the matching update artifacts (`*-update.json`, `*-checksum.json`, `.tar.zst`, and patches when a previous release was reachable)
7. **Smoke-test the built artifacts** (see checklist below).
8. **Announce** with the release link. Windows users download and run the standalone `.exe`; macOS users download the `.dmg`; Linux users extract and run the setup archive. `SHA256SUMS.txt` is attached beside them.

### Dry run

Run `Release` manually from a branch to build all three desktop targets and a debug APK without creating a release. The build artifacts are available on the workflow run for 7 days. Running `Release` from a tag publishes, just like pushing the tag.

### Prerelease / canary

Use a semver prerelease version and tag, for example:

```bash
node scripts/version.mjs set 1.2.0-rc.1
# merge the bump to main
git tag -a v1.2.0-rc.1 -m "Choun Por v1.2.0-rc.1"
git push origin v1.2.0-rc.1
```

This builds with `--env=canary` and publishes a GitHub pre-release. Promote to stable by setting the final version (`1.2.0`), merging, and tagging `v1.2.0`.

## Release checklist

There is no automated test suite yet, so the release sign-off is manual. Check at least:

- **Android** — test offline launch, photo picker, PNG and PDF saves, project import/export, and upgrade from the previous signed APK with workspace data preserved.
- **Desktop (each platform)** — installer launches the app, window controls and drag region work, export writes to the chosen folder, workspace persists across restart (SQLite), existing workspace migration path still works if the storage schema changed.
- **Version display** — the tag, `package.json`, `electrobun.config.ts` and release title all show the same version.
- **Artifact integrity** — `SHA256SUMS.txt` matches every published installer (`sha256sum -c SHA256SUMS.txt`).

## Hotfixes and rollbacks

- **Fix forward.** Never move or reuse a published tag; bump a patch version and publish a new release.
- **Android rollback** — publish the fix as a newer version signed by the same key. Android rejects in-place installs of older versions.
- **Desktop rollback** — delete the bad GitHub Release (or mark it pre-release) and publish a fixed patch version. Installed copies do not downgrade automatically unless an update feed is configured.
- **Pre-release cleanup** — an unused `-rc` tag/release may be deleted and re-tagged before promotion; never do this for a stable release that has been announced.

## Desktop updates

Automatic updates are enabled through Electrobun's built-in updater and GitHub Releases:

- **Stable builds** embed `https://github.com/phoukiethseng/choun-por/releases/download/stable` as `release.baseUrl`. The `release.yml` publish job creates/updates a rolling `stable` pre-release containing the flat update artifacts (`stable-<os>-<arch>-update.json`, checksum sidecar, `.tar.zst`, patches).
- **Canary builds** (pre-release tags such as `v1.0.0-beta.1`) embed `https://github.com/phoukiethseng/choun-por/releases/download/canary`. The publish job creates/updates a rolling `canary` pre-release with the matching `canary-*` update artifacts.
- **Release artifacts** — the versioned GitHub Release carries the Windows, macOS and Linux desktop installers, the signed Android APK, and `SHA256SUMS.txt`. Desktop update payloads stay on the rolling channel feeds. The publish job uploads payloads and checksums before the `*-update.json` manifests and prevents older release runs from replacing a newer feed. When the previous release is reachable, Hutch can generate a delta `.patch`; otherwise the updater uses the full archive.
- **App behaviour** — `desktop/main.ts` checks for updates shortly after launch (and every 6 hours while the app stays open), downloads a newer release in the background, and exposes the state over RPC. When the update is prepared, the desktop top bar shows an **Update ready** pill; clicking it asks the updater to restart into the new version. Errors are silent and retried on the next check. Development builds (`dev` channel) skip automatic updates.
- **Local testing** — set `CHOUNPOR_UPDATE_BASE_URL` before `bun run desktop:build` to point the embedded base URL at another HTTPS host (or a loopback HTTP host for packaged update tests).

Still open for desktop distribution:

- **Repository visibility** — GitHub Release assets require a public repository for anonymous updater fetches. Until the repository is public, automatic checks will fail quietly and users must download manually.
- **Code signing / notarization** — installers are unsigned, so Windows SmartScreen and macOS Gatekeeper will warn users. Signing certificates are not configured in the build yet; document the warnings in the beta download instructions or add signing before a wider stable launch. Update integrity is verified via the checksum sidecar, not a code signature.
- **Target matrix** — current CI/release matrix is Windows x64, Linux x64 and the default macOS runner architecture. Add Intel macOS or ARM Linux/Windows builds if beta testers need them (Hutch supports same-OS `--arch` builds).
- **Canary data folder** — canary and stable builds keep separate desktop app-data folders; beta testers should export a project backup before switching to a stable build (see [Public beta releases](#public-beta-releases)).

## Local equivalents

```bash
# Web/PWA build (same as CI, no Hutch download)
CHOUNPOR_SKIP_HUTCH=1 bun install --frozen-lockfile
bun run build
bun run lint

# End-to-end tests against the production build
bunx playwright install chromium
bun run test:e2e

# GitHub Pages landing page in _site/ (builds the React island with Vite)
node scripts/build-pages.mjs
# Preview locally, e.g. with: python -m http.server 4173 --directory _site

# Android dev APK (Node 22+, JDK 21, Android SDK 36 and build-tools 36.0.0)
# Debug-signed, separate dev package/app label, no OTA updates; installs alongside production.
bun run android:dev
bun run android:dev:install   # build + install on the USB-connected device via adb
# Output: android/app/build/outputs/apk/debug/app-debug.apk

# Android production release APK (unsigned; signed by the release workflow)
bun run android:prod
# Output: android/app/build/outputs/apk/release/app-release-unsigned.apk

# Desktop build for the current OS
bun install --frozen-lockfile
bun run desktop:build          # stable -> build/stable-<os>-<arch>/
bun run desktop:build:canary   # canary -> build/canary-<os>-<arch>/

# Single-file Windows installer from a Windows build directory
node scripts/make-windows-sfx.mjs build/stable-win-x64 "build/Choun Por-Setup.exe"

# Version checks
node scripts/version.mjs check
node scripts/version.mjs check --tag v1.0.0
```
