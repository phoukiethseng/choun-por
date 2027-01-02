# Choun Por — Khmer Wishing Studio

[![CI](https://github.com/phoukiethseng/choun-por/actions/workflows/ci.yml/badge.svg)](https://github.com/phoukiethseng/choun-por/actions/workflows/ci.yml)
[![License: AGPL-3.0-only](https://img.shields.io/badge/license-AGPL--3.0--only-blue.svg)](LICENSE)
[![Latest release](https://img.shields.io/github/v/release/phoukiethseng/choun-por?include_prereleases&sort=semver)](https://github.com/phoukiethseng/choun-por/releases)
[![Sponsor](https://img.shields.io/badge/sponsor-GitHub-ea4aaa.svg)](https://github.com/sponsors/phoukiethseng)

Choun Por (ជូនពរ, “to offer wishes and blessings”) is a local-first builder for Khmer wishing, congratulation and ceremonial posters. Create a library of posters, write each one in Khmer (or any language), add a portrait and logo, choose a decorative style and Khmer typefaces, then export print-ready PNG, JPG, WebP, PDF or GIF files.

Everything runs on your device: there is no backend, account or upload step. The same studio runs offline as an **Android app** built with [Capacitor](https://capacitorjs.com/) and a **desktop app** built with [Electrobun](https://electrobun.dev) and Bun.

> **Project status: beta.** Expect rough edges and occasional storage or file-format changes between pre-releases. Use **Export project** in the library to back up your posters before upgrading.

![Poster library](docs/previews/library.jpg)

## Features

- **Make lots of posters** — keep all your designs in one place, each with its own words, photo, colours and style. You can have up to 24 posters at a time.
- **Start in a few clicks** — pick an occasion like New Year, a wedding or a birthday, choose a ready-made look, and change anything you want.
- **Make it look just right** — choose from 12 colour themes, 12 backgrounds, different borders and decorations, four layouts and four poster shapes (tall, square, story and more).
- **Beautiful Khmer text** — pick from lots of Khmer fonts for headings and body text. The app shrinks or grows the words automatically so nothing gets cut off.
- **Make posters for many people at once** — paste a list of names or bring a spreadsheet, add their photos, and get every poster ready in one go — up to 100 people.
- **Save the bits you reuse** — keep your favourite closing lines and recipient details handy so you don't have to type them again.
- **Share or print** — save as a picture, a ready-to-print PDF for professional printing, or a moving GIF.
- **Your work stays with you** — nothing is uploaded anywhere. Everything saves by itself, and you can back up all your posters to one file and open them on another device.
- **Works without internet** — install it like an app on your computer or phone and keep using it offline.
- **Khmer or English** — switch the whole interface with one button.
- **A real desktop app too** — install it on Windows, macOS or Linux, choose exactly where your files are saved, and let it quietly update itself when a new version is ready.

## Screenshots

| Editor | Khmer typefaces |
| --- | --- |
| ![Editor](docs/previews/editor.jpg) | ![Khmer typeface picker](docs/previews/typefaces.jpg) |

More previews and detailed explanations live in the [user guide](docs/user-guide.md).

## Download and install

### Android

Download `chounpor-android-<version>.apk` from [GitHub Releases](https://github.com/phoukiethseng/choun-por/releases/latest) when available. Open the APK on Android 7.0 or later and approve installation. When a newer signed build is available, **Install update** inside the app downloads it and opens Android’s installer.

Moving from the [original web app](https://phoukiethseng.github.io/choun-por/app/)? Open it in the same browser profile you used before. In the library, use **Export project**, then use **Import project** in the Android app.

### Desktop

Download from [GitHub Releases](https://github.com/phoukiethseng/choun-por/releases):

- **Windows x64** — download `chounpor-desktop-<version>-win-x64-setup.exe` and run it directly. No ZIP extraction is needed.
- **macOS arm64** — download `chounpor-desktop-<version>-macos-arm64.dmg` and drag Choun Por to Applications. The build is unsigned; approve it in **System Settings → Privacy & Security** if Gatekeeper blocks it.
- **Linux x64** — download `chounpor-desktop-<version>-linux-x64-setup.tar.gz`, extract it, and run the setup installer.

Pre-release builds (`-beta.N`, `-rc.N`) are published as GitHub pre-releases and may use a separate desktop data folder — use **Export project** before switching to a stable build. Desktop installers are currently unsigned, so Windows SmartScreen or macOS Gatekeeper may warn you. Installed desktop builds check GitHub Releases for updates automatically and show an **Update ready** button in the top bar when a new version is prepared.

## Run from source

Requirements: [Bun](https://bun.sh) 1.4.4+ (CI uses 1.5.0) and Node.js 20+ for the helper scripts. The desktop build uses Hutch, which `bun install` installs and prepares automatically.

```bash
git clone https://github.com/phoukiethseng/choun-por.git
cd choun-por

# Web / PWA
CHOUNPOR_SKIP_HUTCH=1 bun install --frozen-lockfile   # omit CHOUNPOR_SKIP_HUTCH to also set up desktop tooling
bun run dev        # http://127.0.0.1:5173
bun run build      # typecheck + production PWA bundle in dist/
bun run preview    # serve the production build

# Desktop app (Electrobun)
bun install --frozen-lockfile
bun run desktop:dev        # rebuild view bundle, launch and relaunch on changes
bun run desktop:dev:hmr    # Vite HMR against the running desktop window
bun run desktop:build      # stable installer/update bundle in build/stable-<os>-<arch>/
bun run desktop:build:canary
```

Set `CHOUNPOR_SKIP_HUTCH=1` during `bun install` to skip the Electrobun/Hutch toolchain for a web-only checkout. See [CONTRIBUTING.md](CONTRIBUTING.md) for the full project structure, conventions and extension notes.

## Usage

1. Open the **Poster library** and create, duplicate or open a poster (or pick an occasion in **Quick start**).
2. Edit **Content**, **Style** and **Portrait** in the right-hand panel; the preview updates live. On desktop the editor also keeps a **Playbill** rail of all 24 poster slots along the bottom.
3. Manage reusable sign-off messages and recipients on the **Info** page.
4. Use **Export** for PNG/JPG/WebP, print PDF or animated GIF, or **Export project** to back up the workspace as JSON.
5. On phones and tablets, use the bottom navigation (**Posters**, **Editor**, **Info**, **Settings**). The library puts **New poster** and search first, with style, format, sort and view controls inside the **Filter & view** sheet; the editor opens as a full-screen preview with a bottom tool dock and slide-up control sheets.

The [user guide](docs/user-guide.md) covers every panel, style preset, typeface, export option, persistence detail and the desktop shell in depth.

## Tech stack

- **Android** — Capacitor bundles the React, TypeScript and Vite app, including its Khmer and Latin fonts, in an offline APK.
- **Desktop** — Electrobun 2 on Bun, `bun:sqlite` workspace storage, Hutch build pipeline, native installers per OS.
- **Exports** — `html-to-image` canvas rendering, `jsPDF` print PDF, `gifenc` GIF encoding, dependency-free ZIP writer.

## Documentation

| Document | What it covers |
| --- | --- |
| [docs/user-guide.md](docs/user-guide.md) | Full feature guide: library, editor, styles, typefaces, exports, persistence and desktop shell |
| [docs/preset-curation.md](docs/preset-curation.md) | Style presets, occasion recipe ordering and typography scale model |
| [docs/release-procedure.md](docs/release-procedure.md) | CI/CD workflows, versioning, beta/stable release steps, checklist and rollback |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Local setup, project structure, conventions, extending templates and PR process |
| [SECURITY.md](SECURITY.md) | Private vulnerability reporting and scope |
| [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) | Community expectations and enforcement |
| [docs/ui-design-rules.md](docs/ui-design-rules.md) | Stable-controls rule for UI state and language changes |
| [docs/poster-motion.md](docs/poster-motion.md) | Preview animation presets and GIF export implementation |
| [docs/poster-design-research.md](docs/poster-design-research.md) | Visual research behind the decorative styles |
| [docs/poster-artwork-provenance.md](docs/poster-artwork-provenance.md) | Provenance of ornaments, seals and sample artwork |
| [docs/market-research.md](docs/market-research.md), [round 2](docs/market-research-round2.md) | Competitive landscape and prioritised ideas |

## Project structure

```text
.github/          CI, Pages deploy and release workflows; issue templates; funding config
desktop/          Electrobun Bun main process and SQLite workspace helpers
public/           self-hosted fonts, PWA icons/manifest and offline service worker
site/             GitHub Pages landing page (HTML/CSS), copied into _site/ by scripts/build-pages.mjs
scripts/          Hutch helper, version check/bump, service-worker stamping and Pages build
src/              React app: components, data registries, hooks, lib, poster renderer, platform bridge
docs/             user guide, release procedure, design/research notes and preview images
electrobun.config.ts, hutch.config.ts, vite.config.ts
```

See [CONTRIBUTING.md](CONTRIBUTING.md#project-structure) for the file-by-file map.

## CI/CD and releases

- **CI** (`.github/workflows/ci.yml`) runs on pull requests and pushes to `main`: version sync check, web/PWA build and desktop builds on Windows, macOS and Linux.
- **Landing deploy** (`.github/workflows/deploy-landing.yml`) publishes the project page to GitHub Pages when landing files change on `main`, or when run manually.
- **Release** (`.github/workflows/release.yml`) publishes the Windows installer, macOS DMG, Linux setup archive, signed Android APK, and `SHA256SUMS.txt`, and maintains the desktop and Android update feeds. Tags containing `-` (for example `v1.0.0-beta.1`) build the desktop canary channel and publish a pre-release.

```bash
node scripts/version.mjs check        # package.json and electrobun.config.ts must agree
node scripts/version.mjs set 1.1.0    # bump all version fields
```

See [docs/release-procedure.md](docs/release-procedure.md) for the full release process.

## Contributing

Contributions are welcome — bug reports, design feedback, documentation fixes and focused pull requests. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a PR, and use the issue templates for bugs and feature requests. No CLA is required.

- **Report a bug or request a feature** — open an issue using the templates.
- **Report a security issue** — follow [SECURITY.md](SECURITY.md); please do not open a public issue.
- **Ask a question or share a poster** — open a discussion if Discussions are enabled.

## License

Choun Por is free software licensed under the [GNU Affero General Public License v3.0](LICENSE) (**AGPL-3.0-only**).

You may use, study, share and modify it. If you distribute the app or a modified version, or make a modified version available to users over a network, you must make the complete corresponding source code available under the same license and keep existing copyright and license notices. Closed-source forks and closed hosted versions are not permitted. See [LICENSE](LICENSE) for the full terms.

## Support

Choun Por is free and open source. If it helps your work, you can support ongoing development through [GitHub Sponsors](https://github.com/sponsors/phoukiethseng). Sponsorship is optional and does not unlock extra features.

## Credits

- **Fonts** (via Google Fonts, SIL Open Font License): Moul, Bayon, Koulen, Angkor, Noto Serif Khmer, Noto Sans Khmer, Battambang, Kantumruy Pro, Hanuman, Preahvihear, Kdam Thmor Pro, Odor Mean Chey, Moulpali, Dangrek, Taprom, Freehand, Koh Santepheap, Suwannaphum, Nokora, Siemreap, Khmer, Cormorant Garamond, DM Sans, Khand, Public Sans.
- **Icons**: [Lucide](https://lucide.dev) (ISC License).
- **PNG export**: [html-to-image](https://github.com/bubkoo/html-to-image) (MIT).
- **GIF export**: [gifenc](https://github.com/mattdesl/gifenc) (MIT), lazy-loaded only when a GIF is requested.
- **PDF export**: [jsPDF](https://github.com/parallax/jsPDF) (MIT), lazy-loaded only when a PDF is requested.
- **Ornaments, seals and sample portrait**: original SVG work created for this project, inspired by traditional Khmer kbach and lotus motifs.
- **License notices**: bundled font OFL texts are in `public/fonts/OFL-*.txt`; third-party software notices are in `public/THIRD_PARTY_NOTICES.txt`.
