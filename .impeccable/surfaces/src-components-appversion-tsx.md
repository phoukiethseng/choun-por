---
version: 1
slug: "src-components-appversion-tsx"
primary_target: "src/components/AppVersion.tsx"
related_targets: ["src/App.tsx","src/styles.css","src/components/AppSettingsPage.tsx","vite.config.ts"]
---

# App Version

Mode: Operate. Scope: the persistent version badge and its About and Updates views. Reading the installed version must take no work and must not disturb editor or library actions. Desktop and mobile have equal weight.

## Direction contract

**THESIS:** Keep installed version glanceable and put explicit update actions a click away without interrupting poster work.

**OWN-WORLD:** The editor’s sage segmented tabs, deep teal open group with gold icon and version accents, white utility rows, and the existing DM Sans / Kantumruy Pro UI type stack.

**STORY:** The user opens the version badge for app identity and license, switches to Updates, checks for a release, then chooses whether to install. A back action restores the previous app view.

**FIRST VIEWPORT:** A compact version button stays before the language toggle. Both pages open with the editor’s two-item segmented bar and one expanded teal-headed panel. About follows with link rows; Updates places the manual action in the open panel and the automatic check switch on a separate white row below it. Actions wrap below the copy on narrow screens.

**FORM:** seed: none (pinned) — extend the existing top bar with the requested About and Updates patterns: “manually check for update, manually start the update”.

**FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
