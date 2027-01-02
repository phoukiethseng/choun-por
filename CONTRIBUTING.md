# Contributing to Choun Por

Thanks for your interest in Choun Por. The project is heading into public beta, and bug reports, design feedback and focused pull requests are all welcome.

## Ground rules

- Be respectful and constructive — see [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
- For bugs and feature ideas, open an issue using the templates. Include your platform (Android, desktop OS, or browser) and app version.
- Report security issues privately — see [SECURITY.md](SECURITY.md). Do not open a public issue for them.
- Please remove personal photos, names and messages from screenshots, logs and sample files before posting.
- No CLA is required. By submitting a pull request you agree that your contribution is licensed under the project license, **AGPL-3.0-only** (see [LICENSE](LICENSE)).
- Choun Por is strong copyleft software: if you distribute a modified version or make one available over a network, you must share the complete source under AGPL-3.0-only. Please send improvements back as a pull request so the whole community benefits.

## Local development

Requirements: Bun 1.4.4+ (CI uses 1.5.0) and Node.js 20+ for the helper scripts. The desktop build also uses Hutch/Electrobun, which `bun install` sets up automatically.

```bash
# Web-only install (skips the desktop toolchain)
CHOUNPOR_SKIP_HUTCH=1 bun install --frozen-lockfile
bun run dev          # http://127.0.0.1:5173
bun run build        # typecheck + production PWA bundle in dist/

# Desktop app (installs/prepares Hutch on first run)
bun install --frozen-lockfile
bun run desktop:dev
bun run desktop:build   # build/<channel>-<os>-<arch>/

# Android app (JDK 21 + Android SDK 36)
bun run android:dev          # dev build (io.github.phoukiethseng.chounpor.dev, "Choun Por Dev")
bun run android:dev:install  # build and install alongside production via adb
bun run android:prod         # unsigned production release APK
```

On Windows, if `hutch electrobun prepare` fails with `AccessDenied`, stop any running Vite dev server and retry (see the [desktop troubleshooting notes](docs/user-guide.md#desktop-app-electrobun)).

### Local checks before committing

Enable the pre-commit hook once per clone:

```bash
git config --local core.hooksPath .githooks
```

The hook runs `bash scripts/check-web.sh` (use Git Bash on Windows), then
`bun run lint`. `check-web.sh` is the same check used by the GitHub web CI job:
it checks version sync, installs from the frozen lockfile without Hutch,
typechecks, builds the PWA, and verifies the build output. It checks the working
tree, so unstaged edits can affect the result. You can also run the commands
directly or skip the hook for a WIP commit with `git commit --no-verify`.

End-to-end tests use Playwright against the production web build. Install
Chromium once, then run them after building:

```bash
bunx playwright install chromium
bun run build
bun run test:e2e
```

To also run the native desktop build on every commit in this clone, enable it
with `git config --local chounpor.checkDesktop true`. This uses Hutch and
builds only for your current OS. You can run it on demand with
`bun run desktop:build`.

GitHub runs the web CI check (build and lint) when a pull request is opened or
reopened, when new commits are pushed to it, after merges and other pushes to
`main`, and on manual runs. Playwright E2E tests run only on `main` pushes and
manual runs when app paths change; landing builds and Android/desktop builds
run only when relevant paths change, or on manual runs. Release tags always
build the full platform matrix. Pushing a feature branch without an open pull
request does not trigger CI. Deployments and releases run on GitHub.

## Project structure

```text
public/
  fonts/                  self-hosted Khmer + Latin woff2 files and fonts.css
  icons/                  PWA icons (192, 512, maskable 512, Apple touch)
  images/sample-portrait.svg   original illustrated placeholder portrait
  favicon.svg
  manifest.webmanifest    PWA manifest
  sw.js                   offline app-shell service worker (production only)
src/
  App.tsx                 library/editor shell, top bar, editor tabs, export flow, backup, install prompt
  components/
    PosterLibrary.tsx     management page: live poster cards, backup actions
    TemplateThumb.tsx     small CSS previews for the style cards
    QuickStartDialog.tsx  occasion-first recipe gallery with live previews
    BatchDialog.tsx       local batch personalisation, ZIP and multi-page PDF export
    SignOffDialog.tsx     export one poster once per saved sign-off version (ZIP images / multi-page PDF)
    InfoManagementPage.tsx  app-wide sign-off message and recipient library page
  data/presets.ts         layout/theme/pattern/border registries, artboards, occasions, recipes, defaults
  hooks/usePosterWorkspace.ts  multi-poster reducer, per-poster history, autosave, workspace hydration, backup import
  lib/
    batch.ts              CSV/list parsing, row validation, file naming
    zip.ts                dependency-free ZIP writer for batch image exports
    exportPoster.ts       PNG/JPG/WebP canvas rendering, frame redraw and download helpers
    exportGif.ts          deterministic CSS-motion capture and lazy-loaded GIF encoding
    exportPdf.ts          300 DPI print PDF, page sizes, bleed, crop marks, trim/bleed boxes, incremental batch PDF
    images.ts             image validation, downscaling and data-URL handling
    i18n.tsx              Khmer/English UI dictionary and provider
    workspaceStore.ts     SQLite (desktop) / IndexedDB (web) load/save helpers and persistent-storage request
  poster/
    PosterRenderer.tsx    flow composition, pattern/border layers, text ordering, portrait frames
    Ornaments.tsx         vector kbach corners, crest, halo, pedestal, wreath, patterns, seals
    useFitText.ts         width/height fitting with font and frame remeasurement
  styles.css              app chrome, library, responsive layout, theme tokens and poster styles
  vite-env.d.ts           Vite client types
  platform/
    index.ts              saveBlob() boundary: browser download vs desktop bridge
    desktop.ts            Electrobun RPC client + loopback endpoints for exports and SQLite workspace persistence
    electrobun-view.*     type stand-in and web-build stub for `electrobun/view`
  shared/desktop-rpc.ts   RPC contract shared by the Bun main process and renderer
desktop/
  main.ts                 Electrobun Bun main process: window, export folder picker, loopback save/workspace endpoints
  workspace-db.ts         SQLite workspace schema and load/save/delete helpers (bun:sqlite)
  assets/                 app icons: icon.ico (Windows), icon.iconset/ (macOS), icon.png (Linux)
  tsconfig.json           TypeScript config for the main process (extends .hutch/devkit)
electrobun.config.ts      app metadata, copied view assets, per-platform renderer/CEF choice
hutch.config.ts           Hutch tasks for desktop dev / HMR / release builds
.env.desktop              VITE_PLATFORM=desktop for the desktop Vite mode
docs/user-guide.md        full feature guide (library, editor, exports, desktop shell, persistence)
docs/preset-curation.md   style preset values, occasion recipe ordering and typography scale model
docs/previews/            screenshots and sample exports used in docs
docs/market-research.md   competitive landscape notes (round 1)
docs/market-research-round2.md  2026 competitive landscape and prioritised competitiveness ideas
docs/poster-motion.md     preview animation analysis, presets and GIF export implementation
docs/ui-design-rules.md   stable-controls rule: no resize on state, label, badge or language change
docs/release-procedure.md CI/CD workflows, versioning, release checklist and rollback steps
.github/workflows/        CI, GitHub Pages deploy and tag-driven release workflows
.github/ISSUE_TEMPLATE/   bug report and feature request forms
LICENSE                   GNU Affero General Public License v3.0 (AGPL-3.0-only)
site/                     GitHub Pages landing page (HTML/CSS/JS, copied to _site/ by build-pages.mjs)
src/landing/              React island for the landing page's live poster stage and Playbill rail
scripts/hutch.mjs         Hutch install/prepare helper used by postinstall and desktop scripts
scripts/build-pages.mjs   builds the landing page and its poster island into _site/ for GitHub Pages
scripts/version.mjs       version sync / tag check / bump helper
scripts/make-windows-sfx.mjs  builds a single-file Windows installer from a Windows desktop build
```

## Project conventions

- **Keep it local-first.** The app has no backend, account system or telemetry; user content must never leave the device.
- **Registry-driven poster system.** Layouts, themes, patterns, borders, ornaments and presets are registries in `src/data/presets.ts`; see [Extending the template system](#extending-the-template-system) below when adding one.
- **UI stability.** Follow [docs/ui-design-rules.md](docs/ui-design-rules.md): controls must not resize when state, labels, badges or language change.
- **Bilingual UI.** User-facing chrome strings belong in `src/lib/i18n.tsx` with both Khmer and English entries. Poster content is never auto-translated.
- **Exports are a first-class feature.** Changes touching rendering should be checked against PNG, JPG, WebP, GIF and print PDF export, including Khmer text shaping and fonts.
- **TypeScript** is strict; keep types explicit where the existing code does.

## Extending the template system

The template system is registry-driven so new looks can be added without touching the editor or renderer logic:

- **Add a layout** — add metadata, reorderable `orderGroups` and a `typeScale` role ramp in `LAYOUTS` (`src/data/presets.ts`), add its geometry/flow CSS under `[data-layout='…']` in `src/styles.css`, and extend the layout branches in `PosterRenderer.tsx` (portrait placement, frame geometry, headline placement).
- **Add a theme** — add a `TEMPLATES` entry (swatches, pattern colours, default pattern/border, optional `typeScale` multipliers) and a `.poster[data-theme='…']` token block in `src/styles.css`; the flow composition reads `--theme-*` tokens, so the palette works on every layout.
- **Add a background pattern** — add an SVG pattern component in `src/poster/Ornaments.tsx`, register its colours/layers in `PatternLayer`/`PATTERN_COLORS` in `PosterRenderer.tsx`, and add metadata in `PATTERNS`.
- **Add a border treatment** — extend `BorderId` / `BORDERS` and compose the frame/corner layers in `Background`; update `drawExportFrame` in `src/lib/exportPoster.ts` if the frame changes.
- **Add a curated preset** — add a `TEMPLATES` entry plus its `DECORATIVE_STYLE_DEFAULTS` combination; the style picker and Quick Start will apply the full decorative style together.

## UI design rules

See [docs/ui-design-rules.md](docs/ui-design-rules.md). In short: **a button, tab, toggle, badge slot, or container that encloses a hidden/shown or switchable element must not resize when the state, label, badge, or language changes.** Size the container for the largest variant it can ever show, keep typography metrics constant across active states, and reserve space for counters and dynamic labels.

### Design reviews with Impeccable

[Impeccable](https://github.com/pbakaus/impeccable) is an optional, project-local design tool. Install the pinned OpenCode skill once per checkout:

```bash
npx --yes impeccable@4.13.22 install --providers=opencode --scope=project
```

If the installer cannot download the bundle, extract `.opencode/skills/impeccable/` and `.opencode/commands/impeccable.md` from the [same release's `universal.zip`](https://github.com/pbakaus/impeccable/releases/download/skill-v4.13.22/universal.zip) into the repository root. OpenCode discovers the command and skill from those paths; use `/reload` if they do not appear immediately.

Start with `/impeccable critique Info Management` for a design review or `/impeccable audit Info Management` for accessibility and responsive behavior. The tool reads [PRODUCT.md](PRODUCT.md) and [DESIGN.md](DESIGN.md) for project context. Review the UI with sample data only; project-level Impeccable telemetry is disabled.

To run the detector without OpenCode:

```bash
npx --yes impeccable@4.13.22 detect src/components/InfoManagementPage.tsx
```

This source scan is a quick check. For contrast, focus, and touch targets, review the rendered screen at desktop and mobile widths. The detector reports findings with exit code `2`; it is not a CI gate.

## Pull requests

1. Fork the repository and create a branch from `main`.
2. Keep changes focused and update documentation when behaviour changes.
3. Fill in the pull request template, including what you tested manually.
4. Make sure the `CI` workflow passes (web build and lint; Playwright E2E runs on `main`/manual, and landing/Android/desktop builds run when relevant files change).
5. For visual changes, include before/after screenshots.

The release process is documented in [docs/release-procedure.md](docs/release-procedure.md).
