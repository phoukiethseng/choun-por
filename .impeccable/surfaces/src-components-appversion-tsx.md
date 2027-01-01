---
version: 1
slug: "src-components-appversion-tsx"
primary_target: "src/components/AppVersion.tsx"
related_targets: ["src/App.tsx","src/styles.css","vite.config.ts"]
---

# App Version

Mode: Operate. Scope: the persistent app-version readout in the existing top bar. Reading the installed version must take no work and must not disturb editor or library actions. Desktop and mobile have equal weight.

## Direction contract

**THESIS:** Make the installed app version glanceable from the existing top bar without competing with the poster library or editor actions.

**OWN-WORLD:** Flat paper top bar, deep teal and muted ink, a quiet outlined pill, and the existing DM Sans / Kantumruy Pro UI type stack.

**STORY:** The user glances at the top bar in the library, and on desktop in Info Management or the editor, reads the exact installed version, and continues working. On phones the pill shortens to the version value; the compact editor and Info Management hide it to keep export controls and the long Khmer back link intact.

**FIRST VIEWPORT:** A compact, non-interactive version pill sits at the start of the top-bar actions before the language toggle. Desktop reads “Version v0.1.0-beta.2”; narrow screens keep only “v0.1.0-beta.2”; the compact editor and Info Management hide the pill.

**FORM:** seed: none (pinned) — existing top bar; “add a page or ui component displaying the app version”.

**FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
