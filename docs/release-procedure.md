# CI/CD and release procedure

The project ships two products from one codebase:

- **Web/PWA** — static Vite build in `dist/`, deployed to GitHub Pages.
- **Desktop app (Electrobun)** — native installers built on each target OS with Hutch, published to GitHub Releases.

Both are automated in `.github/workflows/`:

| Workflow | Trigger | What it does |
| --- | --- | --- |
| `ci.yml` | Pull requests, pushes to `main`, manual | Builds the web/PWA bundle and the desktop app on Windows, macOS and Linux. Checks that versions are in sync. |
| `deploy-web.yml` | Pushes to `main`, manual | Builds the PWA with the Pages base path, stamps a fresh service-worker cache version, deploys to GitHub Pages. |
| `release.yml` | Tags matching `v*.*.*`, manual | Validates the tag against the version, builds web + all desktop targets, packages ZIPs and `SHA256SUMS.txt`, creates/updates a GitHub Release. A manual run on a branch is a build-only dry run. |

All third-party actions are pinned to full commit SHAs; `.github/dependabot.yml` updates them monthly.

## One-time repository setup

1. **Public repository** — open-sourcing unlocks GitHub Pages on the free plan, anonymous release downloads and GitHub Sponsors. The project is licensed under **AGPL-3.0-only** (`LICENSE`); keep the license and copyright notices intact in releases and in `public/THIRD_PARTY_NOTICES.txt`. Review `README.md`, `CONTRIBUTING.md`, `SECURITY.md` and `CODE_OF_CONDUCT.md` for anything you do not want public.
2. **GitHub Pages** — Settings → Pages → Build and deployment → Source: **GitHub Actions**. The `deploy-web.yml` workflow uses `actions/configure-pages` so the app is built for the correct base path automatically (`/choun-por/` for a project site, `/` for a custom domain or user site). Pages is available for public repositories on the free plan; private repositories need a plan that includes Pages.
3. **GitHub Sponsors** — set up your Sponsors profile, then `.github/FUNDING.yml` (`github: phoukiethseng`) adds the Sponsor button to the repository. Sponsorship is optional; keep all features free and do not gate beta access on it.
4. **Private vulnerability reporting** — Settings → Security → enable **Private vulnerability reporting** so `SECURITY.md` points to a working channel.
5. **Discussions (optional)** — enable GitHub Discussions if you want a place for beta feedback beyond issues.
6. **Actions permissions** — the workflows request the permissions they need (`contents: write` only in the release publish job, `pages: write` / `id-token: write` only in the deploy workflow). No repository secrets are required. All third-party actions are pinned to commit SHAs; `.github/dependabot.yml` keeps them updated monthly.
7. **Branch protection (recommended)** — require the `CI` checks (`Web build`, `Desktop build (win)`, `Desktop build (macos)`, `Desktop build (linux)`) before merging to `main`, and restrict who can push tags.
8. **Desktop auto-update** — not configured yet; see [Desktop updates](#desktop-updates) below.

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

`ci.yml` runs `version.mjs check` on every run, and `release.yml` additionally checks that the tag equals `v<version>`.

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

   `release.yml` builds the `canary` desktop channel and publishes a GitHub **pre-release**. Beta testers download the ZIP for their OS from the Releases page; the PWA on Pages is updated from `main` on every merge.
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

   Wait for `CI` to pass, merge to `main`, and wait for `Deploy web (GitHub Pages)` to finish on `main`.
4. **Tag the merged commit** and push the tag:

   ```bash
   git switch main && git pull --ff-only
   git tag -a v1.1.0 -m "Choun Por v1.1.0"
   git push origin v1.1.0
   ```

5. **Watch the `Release` workflow** for the tag. It must pass `meta`, `web`, all three `desktop` jobs and `publish`.
6. **Verify the GitHub Release** has:
   - `chounpor-web-1.1.0.zip`
   - `chounpor-desktop-1.1.0-win-x64.zip`
   - `chounpor-desktop-1.1.0-macos-<arch>.zip`
   - `chounpor-desktop-1.1.0-linux-x64.zip`
   - `SHA256SUMS.txt`
7. **Smoke-test the built artifacts** (see checklist below) and confirm the deployed PWA loads from the Pages URL.
8. **Announce** with the release link. Desktop users download the ZIP for their OS and run the installer inside.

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
- **Artifact integrity** — `SHA256SUMS.txt` matches the attached ZIPs (`sha256sum -c SHA256SUMS.txt`).

## Hotfixes and rollbacks

- **Fix forward.** Never move or reuse a published tag; bump a patch version and publish a new release.
- **Web rollback** — revert the offending commit on `main`; the `Deploy web` workflow redeploys the previous build automatically. Service-worker cache versions are stamped per build, so clients pick up the rollback on their next load.
- **Desktop rollback** — delete the bad GitHub Release (or mark it pre-release) and publish a fixed patch version. Installed copies do not downgrade automatically unless an update feed is configured.
- **Pre-release cleanup** — an unused `-rc` tag/release may be deleted and re-tagged before promotion; never do this for a stable release that has been announced.

## Desktop updates

The desktop shell currently checks the channel for development/HMR only (`Updater.localInfo.channel()` in `desktop/main.ts`); it does not call `checkForUpdate`, and `electrobun.config.ts` has no `release.baseUrl`. Desktop releases are therefore **manual downloads** from GitHub Releases — which is fine for the public beta.

To enable automatic updates later, choose one of:

1. **Electrobun Managed Deploys** — `hutch electrobun upload` / `publish` with an `ELECTROBUN_API_KEY` secret. Hutch stages artifacts and publishes channels/audiences; add an upload/publish step to the release workflow and wire `Updater.checkForUpdate()` in the main process.
2. **Direct updates via `release.baseUrl`** — point at a public HTTPS host. Once the repository is public, GitHub Releases can serve as the host (for example `https://github.com/phoukiethseng/choun-por/releases/latest/download`), but the release job must also publish the flat update artifacts Electrobun expects (`<channel>-<os>-<arch>-update.json`, `<channel>-<os>-<arch>-<AppName>.tar.zst`, optional `.patch` files). The current ZIP packaging is aimed at manual downloads, not the updater.

Also still open for desktop distribution:

- **Code signing / notarization** — installers are unsigned, so Windows SmartScreen and macOS Gatekeeper will warn users. Signing certificates are not configured in the build yet; document the warnings in the beta download instructions or add signing before a wider stable launch.
- **Target matrix** — current CI/release matrix is Windows x64, Linux x64 and the default macOS runner architecture. Add Intel macOS or ARM Linux/Windows builds if beta testers need them (Hutch supports same-OS `--arch` builds).

## Local equivalents

```bash
# Web/PWA build (same as CI, no Hutch download)
CHOUNPOR_SKIP_HUTCH=1 bun install --frozen-lockfile
bun run build

# Desktop build for the current OS
bun install --frozen-lockfile
bun run desktop:build          # stable -> build/stable-<os>-<arch>/
bun run desktop:build:canary   # canary -> build/canary-<os>-<arch>/

# Version checks
node scripts/version.mjs check
node scripts/version.mjs check --tag v1.0.0
```
