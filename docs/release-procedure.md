# CI/CD and release procedure

The project ships two products from one codebase:

- **Web/PWA** — static landing page in `site/` plus the Vite app in `dist/`, assembled into `_site/` and deployed to GitHub Pages (landing page at the root, app at `/app/`).
- **Desktop app (Electrobun)** — native installers built on each target OS with Hutch; the standalone Windows installer is published to GitHub Releases.

Both are automated in `.github/workflows/`:

| Workflow | Trigger | What it does |
| --- | --- | --- |
| `ci.yml` | Pull requests, pushes to `main`, manual | Builds the web/PWA bundle and the desktop app on Windows, macOS and Linux. Checks that versions are in sync. |
| `deploy-web.yml` | Pushes to `main`; stable tags matching `v*.*.*` (no prerelease suffix) | Validates the tag against the app version, builds the landing page from `main` and the PWA from the latest stable tag, stamps a fresh service-worker cache version and deploys `_site/` to GitHub Pages. Prerelease tags skip this workflow. Main pushes whose `package.json` version is a stable version with no matching tag yet are skipped so the tag push deploys that commit with the new PWA. |
| `release.yml` | Tags matching `v*.*.*`, manual | Validates the tag against the version, builds web + all desktop targets, attaches only the standalone Windows installer and `SHA256SUMS.txt` to the versioned GitHub Release, and updates the rolling `canary` / `stable` update feeds (`*-update.json`, checksum sidecars, `.tar.zst`, patches). A manual run on a branch is a build-only dry run. |

All third-party actions are pinned to full commit SHAs; `.github/dependabot.yml` updates them monthly.

## One-time repository setup

1. **Public repository** — open-sourcing unlocks GitHub Pages on the free plan, anonymous release downloads and GitHub Sponsors. The project is licensed under **AGPL-3.0-only** (`LICENSE`); keep the license and copyright notices intact in releases and in `public/THIRD_PARTY_NOTICES.txt`. Review `README.md`, `CONTRIBUTING.md`, `SECURITY.md` and `CODE_OF_CONDUCT.md` for anything you do not want public.
2. **GitHub Pages** — Settings → Pages → Build and deployment → Source: **GitHub Actions**. Under Settings → Environments → `github-pages` → Deployment branches and tags, allow the `main` branch and tags matching `v*.*.*` (the branch rule must be a branch rule, the tag pattern a tag rule). The `deploy-web.yml` workflow uses `actions/configure-pages` so `scripts/build-pages.mjs` builds the PWA for the correct base path automatically (`/choun-por/app/` for a project site, `/app/` for a custom domain or user site) and puts the landing page at the root. Pages is available for public repositories on the free plan; private repositories need a plan that includes Pages.
3. **GitHub Sponsors** — set up your Sponsors profile, then `.github/FUNDING.yml` (`github: phoukiethseng`) adds the Sponsor button to the repository. Sponsorship is optional; keep all features free and do not gate beta access on it.
4. **Private vulnerability reporting** — Settings → Security → enable **Private vulnerability reporting** so `SECURITY.md` points to a working channel.
5. **Discussions (optional)** — enable GitHub Discussions if you want a place for beta feedback beyond issues.
6. **Actions permissions** — the workflows request the permissions they need (`contents: write` only in the release publish job, `pages: write` / `id-token: write` only in the deploy workflow). No repository secrets are required. All third-party actions are pinned to commit SHAs; `.github/dependabot.yml` keeps them updated monthly.
7. **Branch protection (recommended)** — require the `CI` checks (`Web build`, `Desktop build (win)`, `Desktop build (macos)`, `Desktop build (linux)`) before merging to `main`, and restrict who can push tags.
8. **Desktop auto-update** — configured for GitHub Releases; see [Desktop updates](#desktop-updates) below. The repository must be public for installed apps to read release assets anonymously.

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

`ci.yml` runs `version.mjs check` on every run. The desktop release and Pages deploy workflows also check that the tag equals `v<version>`.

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

   `release.yml` builds the `canary` desktop channel and publishes a GitHub **pre-release**. Beta testers download the standalone Windows installer from the Releases page. The PWA on GitHub Pages is **not** updated by prerelease tags; it only deploys from stable releases. Pushes to `main` refresh the landing page but keep the PWA pinned to the latest stable tag.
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

5. **Watch both workflows** for the tag. `Release` must pass `meta`, `web`, all three `desktop` jobs and `publish`. `Deploy web (GitHub Pages)` must pass its gate, build and deploy jobs.
   - When the version bump merges to `main`, the Pages workflow skips that push because the stable version has no tag yet; the tag push then deploys the commit once with the new PWA. Confirm `/app/` reports the new version (for example in the top-bar version pill and `sw.js` cache token).
   - GitHub Pages can keep serving an earlier artifact when two deployments share a commit SHA. If a tag is pushed manually onto a commit that was already deployed with a different PWA, push a follow-up commit to `main` so `Deploy web` rebuilds the PWA from the latest stable tag under a fresh SHA.
6. **Verify the GitHub Release** has only:
   - `chounpor-desktop-1.1.0-win-x64-setup.exe` (single-file Windows installer)
   - `SHA256SUMS.txt` (checksum for the installer)
   - for the active channel, the rolling `canary` or `stable` pre-release contains the matching update artifacts (`*-update.json`, `*-checksum.json`, `.tar.zst`, and patches when a previous release was reachable)
7. **Smoke-test the built artifacts** (see checklist below) and confirm the landing page loads at the Pages root and the PWA loads from `/app/`.
8. **Announce** with the release link. Windows users download and run the standalone `.exe`; the checksum is attached beside it.

### Dry run

Run the `Release` workflow manually from a branch (`workflow_dispatch`) to build the web bundle and all three desktop targets without creating a release. The packaged build artifacts are available on the workflow run for 7 days. Running the workflow manually from a **tag** publishes, exactly like pushing that tag.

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

- **Web/PWA** — library loads, create/edit/duplicate/delete poster, PNG + PDF export, backup export/import, offline reload after first load (service worker), Khmer/English toggle.
- **Desktop (each platform)** — installer launches the app, window controls and drag region work, export writes to the chosen folder, workspace persists across restart (SQLite), existing workspace migration path still works if the storage schema changed.
- **Version display** — the tag, `package.json`, `electrobun.config.ts` and release title all show the same version.
- **Artifact integrity** — `SHA256SUMS.txt` matches the attached Windows installer (`sha256sum -c SHA256SUMS.txt`).

## Hotfixes and rollbacks

- **Fix forward.** Never move or reuse a published tag; bump a patch version and publish a new release.
- **Web rollback** — revert the offending change on `main`, bump the version, and push a new release tag to deploy the fix. Service-worker cache versions are stamped per build, so clients pick up the rollback on their next load.
- **Desktop rollback** — delete the bad GitHub Release (or mark it pre-release) and publish a fixed patch version. Installed copies do not downgrade automatically unless an update feed is configured.
- **Pre-release cleanup** — an unused `-rc` tag/release may be deleted and re-tagged before promotion; never do this for a stable release that has been announced.

## Desktop updates

Automatic updates are enabled through Electrobun's built-in updater and GitHub Releases:

- **Stable builds** embed `https://github.com/phoukiethseng/choun-por/releases/download/stable` as `release.baseUrl`. The `release.yml` publish job creates/updates a rolling `stable` pre-release containing the flat update artifacts (`stable-<os>-<arch>-update.json`, checksum sidecar, `.tar.zst`, patches).
- **Canary builds** (pre-release tags such as `v1.0.0-beta.1`) embed `https://github.com/phoukiethseng/choun-por/releases/download/canary`. The publish job creates/updates a rolling `canary` pre-release with the matching `canary-*` update artifacts.
- **Release artifacts** — versioned GitHub Releases carry only the standalone Windows installer (`chounpor-desktop-<version>-win-x64-setup.exe`) and `SHA256SUMS.txt`; update plumbing stays on the rolling channel feeds. The publish job uploads payloads/checksums first and `*-update.json` manifests last, so updater clients never see a manifest before its archive and checksum are available. When the previous release is reachable, Hutch also generates a delta `.patch`; otherwise the updater falls back to the full archive.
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

# Full GitHub Pages site (landing page + app under /app/) in _site/
node scripts/build-pages.mjs
# Preview locally, e.g. with: python -m http.server 4173 --directory _site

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
