# Security policy

Choun Por runs entirely on the user's device: there is no backend, account system, analytics or upload step. Posters, photos, logos and settings stay in the browser (IndexedDB/localStorage) or in the desktop app's local SQLite database.

## Supported versions

Security fixes are made against the latest stable release and, during the beta period, the latest pre-release.

## Reporting a vulnerability

Please **do not** open a public issue for security problems.

Use GitHub's private vulnerability reporting: go to the repository's **Security** tab → **Report a vulnerability**. If that is not available, contact the maintainer privately through GitHub ([@phoukiethseng](https://github.com/phoukiethseng)).

Include:

- affected version and platform (web/PWA or desktop OS/architecture),
- steps to reproduce or a proof of concept,
- the impact you believe it has,
- any suggested fix, if you have one.

Please allow reasonable time for a fix before public disclosure. This is a volunteer-maintained project, so responses are best-effort; there is no bug bounty program.

## Areas of interest

- Project backup import (`chounpor-project-*.json`) handling of untrusted files,
- rendering of untrusted text or SVG/logo uploads (XSS, script execution),
- desktop loopback endpoints in `desktop/main.ts` (token checks, path traversal, export file naming),
- Electron/Electrobun/Hutch update and packaging integrity,
- service worker cache handling and offline shell poisoning,
- dependency vulnerabilities in shipped bundles.

## Out of scope

- Loss of local workspace data caused by clearing browser storage, deleting the desktop SQLite database, or switching between desktop channels with separate app-data folders,
- issues that require an attacker to already control the user's device or browser profile,
- missing security headers on a static host that the app does not control,
- social engineering and denial-of-service against third-party hosts.
