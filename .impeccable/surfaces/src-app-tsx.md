---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: ["src/styles.css","src/components/PosterLibrary.tsx","src/components/InfoManagementPage.tsx","src/components/AppSettingsPage.tsx","src/components/QuickStartDialog.tsx","src/components/BatchDialog.tsx","src/components/SignOffDialog.tsx","src/components/Select.tsx","src/components/TitleSelect.tsx","src/components/AppVersion.tsx"]
---

# Choun Por UI Redesign

Mode: Operate. Scope: the whole Choun Por interface on desktop and Android — shell, navigation, poster library, editor, Info Management, Settings, dialogs and export. Desktop and mobile have equal weight; mobile uses native patterns (bottom tab bar, top app bar, FAB, bottom sheets, full-screen editor, thumb-reachable actions) rather than a squeezed desktop layout.

Audience: Cambodian individuals and organisations making Khmer wishing, congratulation and ceremonial posters, often repeating one design for a list of recipients.

Job: find, create or open a poster; edit content, style and portrait while the artwork stays visible; reuse saved recipients and sign-offs; export; manage the workspace without losing work.

Constraints: local-first and offline; Khmer and English; preserve poster artwork, presets, export formats, data and existing behaviour; keep control sizes stable across state and language; no backend.

## Direction contract

**THESIS:** A working poster studio that borrows the confidence of a 1960s Phnom Penh cinema bill — painted display type, marquee frames and a visible playbill — without turning the tools into nostalgia costume.

**OWN-WORLD:** Cream bill paper, cobalt ink, tomato-red action, marigold marquee light and warm black; Khand and Bayon display type over Public Sans and Kantumruy Pro; square ruled frames, hard two-frame 90ms steps, and a 24-frame playbill rail that shows every poster slot.

**STORY:** The user sees all posters as a playbill, opens one to the full artwork, edits in one measured control column, reuses saved people and sign-offs, exports, and always knows how many slots remain.

**FIRST VIEWPORT:** A cream bill-line top bar with the wordmark, current poster and evidence line; a cobalt left navigation rail; a bright programme of live poster cards with one tomato-red primary action; and a 24-frame playbill rail along the bottom with the current frame lit and open frames numbered.

**FORM:** Cinema billboard, position 7 of 7; seed:13cee9638080781c. Approved sketch: `.impeccable/mocks/decision/assigned-cinema.html`.

**FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
