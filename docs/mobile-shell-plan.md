# Mobile shell plan

Status: decisions resolved. Phases 1–2 done (shell split, shared export hook,
MobileStudio skeleton with Home / Editor / tool sheets / Export sheet, native
Android share plugin). Phase 3 next: finish mobile control parity, then migrate
Info / Settings and delete legacy mobile overrides.

Goal: the Android app (and phone-sized PWA) should feel designed for a phone,
not like the desktop studio squeezed into a narrow viewport. Keep the poster
renderer, export pipeline and workspace data shared with desktop.

## 1. Where mobile stands today

### How the shell is chosen

There is no mobile shell. One React tree renders both layouts and CSS media
queries rearrange it.

| Mechanism | Location | What it does |
| --- | --- | --- |
| `compactStage = useMediaQuery('(max-width: 980px)')` | `src/App.tsx:699` | Drives nearly every mobile branch in the app |
| `shortViewport` | `src/App.tsx:700` | Landscape phone adjustments |
| `.is-compact` class on `.app` | `src/App.tsx:2157` | CSS hook for compact overrides |
| `matchMedia('(max-width: 980px)')` | `src/components/PosterLibrary.tsx:134` | Defaults library to list view on phones |
| `isAndroid` (build mode) | `src/platform/index.ts:13` | Only used to route file saves to the native plugin |

Consequences:

- Width and platform are conflated. A narrow desktop window gets the phone
  shell (bottom tabs, bottom sheet); a wide tablet in the Android app gets the
  desktop shell (side rail, side panel).
- Mobile styling lives in ~30 `@media (max-width: …)` blocks totalling roughly
  2,300 lines in `src/styles.css` (lines 7715–10049) and 1,300 lines in
  `src/cinema.css` (lines 5313–6610). Both files redefine the same selectors
  (`.topbar`, `.library`, `.panel`, `.stage`, `.editor-dock`), so mobile
  behavior depends on cascade order between two stylesheets.
- Mobile DOM is the desktop DOM plus injected extra nodes (`.mobile-nav`,
  `.editor-dock`, `.panel__mobile-head`, `.sheet-handle`, `.library__more-menu`,
  filter sheet, bulk bar). Every feature added to desktop adds another mobile
  override.

### Screen-by-screen inventory

| Screen | Desktop implementation | Current "mobile" adaptation | Issues to fix in a mobile-intended design |
| --- | --- | --- | --- |
| App chrome | `.topbar` + `.siderail` left navigation + `PlaybillRail` in editor | Topbar compressed (brand name hidden, icon buttons), `.mobile-nav` bottom bar (Posters / Editor / Info / Settings) shown on non-editor views; Playbill rail hidden | Same topbar carries brand, version, update pill, install, evidence and undo/redo; bottom nav has 4 tabs and a separate editor dock appears only in editor, so navigation jumps between two bars |
| Library (`PosterLibrary.tsx`) | Hero, grid, toolbar with search/filters/view toggle, selection mode, bulk bar, card actions | List view by default, compact hero, More menu becomes bottom sheet, filters become bottom sheet, backup actions moved into More sheet, bulk selection bar | Closest to mobile-ready already, but still the desktop library: selection mode, bulk bar, filter sheets and backup menus all surface on a phone. Search, "New poster" and poster cards compete with management chrome |
| Editor canvas (`App.tsx` stage) | Center stage with zoom controls, stage bar, spec line, Playbill rail | Stage bar reduced to back/undo/redo; zoom and spec hidden; canvas padding reserved for collapsed sheet; poster rendered by same `PosterRenderer` | Canvas is good; the surrounding editor still assumes a desktop panel |
| Editor controls (`App.tsx` panel) | Right-side `.panel` with three tabs (Content / Style / Portrait), accordion control groups, template grid | `.panel` restyled as a draggable bottom sheet (`sheetState` peek/half/full measured in JS, pointer drag on `.sheet-handle`), `.panel__mobile-head` with title + close, `.editor-dock` with Content / Style / Portrait / Export | The sheet is the desktop panel with desktop tabs and dense control groups. No mobile-first editing flow, no thumb-reach grouping, export sits beside tool tabs |
| Export | Export popover in stage actions; PNG/JPG/WebP/PDF/GIF, scale, PDF size/bleed/crop marks | Export menu repositioned inside `.editor-dock`; GIF progress panel; Android saves via `DocumentExportPlugin` | No native share sheet; export options are desktop form density; sharing to Messenger/Telegram/Facebook (the main mobile use case) requires save-then-share |
| Quick Start dialog | Occasion presets + recipes modal | Modal becomes full-screen below 860px / 520px | Already modal-like, should become a native-feeling bottom sheet or full-screen picker with large touch targets |
| Batch personalization (`BatchDialog.tsx`) | Bulk generate per recipient | Full-screen modal on narrow screens | Desktop workflow; question whether it belongs on mobile v1 |
| Sign-off sheet (`SignOffDialog.tsx`) | Generate personalized sign-off variants | Full-screen modal on narrow screens | Same as batch |
| Info Management (`InfoManagementPage.tsx`) | Two-pane directory + detail editor with tabs, search, portrait field | CSS stacks panes; adds `.info-detail__back`; toolbar buttons compress | Already has a mobile list → detail pattern, but lives inside desktop page chrome and uses desktop form layout |
| Settings (`AppSettingsPage.tsx`) | Left tab nav (General / Updates / About) + panel | Tabs become horizontal scroll, rows stack, actions full width | Acceptable, but should be a simple mobile settings list, not tabbed desktop panel |
| Delete confirm / toast / GIF progress | Shared modals and toast | CSS-shrunk on small screens | Need mobile sheet/dialog presentation and safe-area placement |

### Feature-level mobile branches in JS

All in `src/App.tsx` unless noted:

- Initial `sheetState` (`collapsed` on compact) and resets on view/instance change (lines 606, 1270, 1364, 1453)
- Snap-point measurement via `ResizeObserver` on workspace and panel header (lines 727–754)
- Sheet pointer drag, click suppression, keyboard-safe scroll (lines ~760–900)
- Auto-scroll to top on view/poster change for mobile (line ~896)
- Stage padding math for collapsed sheet (lines 971–979)
- Mobile topbar variant: back link + poster name, undo/redo in topbar (lines 2163–2226)
- Hide Playbill rail, show `.editor-dock`, show `.mobile-nav` (lines 2153, 3663–3750)
- `PosterLibrary` list-view default (line 134)

## 2. Proposed architecture: split the shell, keep the engine

```
src/
  App.tsx                      choose shell + own shared studio state
  platform/index.ts            add UI variant detection (platform, not width)
  shells/
    desktop/                   current desktop chrome, lifted out of App.tsx
    mobile/
      MobileStudio.tsx         view stack, safe areas, toast host, sheets
      screens/HomeScreen.tsx
      screens/EditorScreen.tsx
      screens/InfoScreen.tsx
      screens/SettingsScreen.tsx
      sheets/QuickStartSheet.tsx
      sheets/ExportSheet.tsx
      sheets/EditorToolSheet.tsx
      mobile.css               all mobile-shell styles (not overrides)
  poster/                      unchanged: PosterRenderer, Ornaments, useFitText
  lib/                         unchanged: exportPoster, exportPdf, exportGif, batch, zip
  hooks/usePosterWorkspace.ts  unchanged: data, persistence, CRUD
  components/                  desktop-shared pieces stay; mobile-only pieces live in shells/mobile
```

Rules:

1. **The poster stays web.** `PosterRenderer`, ornaments, `useFitText` and the
   `html-to-image` export path are the Khmer-shaping and export engine. Neither
   shell re-implements them; the mobile editor mounts the same component.
2. **One source of truth for state.** `usePosterWorkspace` plus a shared
   `useStudioController` (extracted from `App.tsx`) own active poster, view,
   undo/redo, export jobs, dialogs. Shells are presentation only.
3. **Platform chooses the shell, not width.** `isMobileShell = isAndroid || (pointer: coarse && viewport ≤ 980)` plus a `?ui=mobile` dev flag. Desktop stays responsive for narrow windows; Android always gets the mobile shell, including tablets, with a max-width content column.
4. **Mobile CSS is additive.** New shell classes only. Legacy mobile override blocks are deleted as each screen migrates, not kept alongside.

### Platform detection sketch

```ts
// src/platform/index.ts
export const isAndroid = import.meta.env.MODE === 'android';
export const isCoarsePhone =
  typeof window !== 'undefined' &&
  window.matchMedia('(pointer: coarse)').matches &&
  window.matchMedia('(max-width: 980px)').matches;
export const isMobileShell = isAndroid || isCoarsePhone;
```

(Dev override: `?ui=mobile` / `?ui=desktop` read once at startup.)

## 3. Mobile flow spec

Four destinations, bottom tab bar visible on Home / Info / Settings; Editor is
entered from a poster or New poster and uses its own bottom action bar.

### 3.1 Home (posters)

Purpose: find a poster or start a new one. Everything else is secondary.

- Top: compact header with app mark, language toggle, overflow (Import backup,
  Export backup, About/version/update).
- Search field first, full width.
- Primary action: prominent **New poster** button (thumb reach, sticky or directly under search).
- Content: list or grid of posters, switchable with a grid/list toggle kept
  from the current app and tuned for phones (not just desktop density):
  - **Grid**: two columns (min ~150px per card), poster thumbnail at the 2:3
    artboard ratio so the artwork is recognizable, name + small meta under it,
    card overflow button for actions.
  - **List**: full-width rows with a larger poster thumbnail (2:3), name, meta
    and overflow.
  - Toggle lives next to search; choice is remembered; both layouts keep
    44px touch targets and safe-area padding.
- Card tap opens Editor. Long-press or card overflow opens a small action
  sheet: Rename, Duplicate, Share image, Delete. No persistent selection mode /
  bulk bar on v1; keep bulk delete desktop-only unless requested.
- Filters: one sheet from a filter button (style, format, sort), showing active count. Reuse the existing filter sheet logic but as a mobile-owned component.
- Empty state: one illustration + New poster.

### 3.2 New poster

`New poster` opens the Quick Start sheet: occasion presets as large cards,
optional "start blank", then lands directly in Editor with the poster ready.
This replaces opening Quick Start as a modal over the library.

### 3.3 Editor

Canvas first; controls live in sheets.

- Top bar: Back (to Home), poster name (tap to rename), Undo, Redo, overflow
  (Duplicate, Share, Delete). Safe-area aware.
- Canvas: `PosterRenderer` in the same viewport-fit stage; no zoom controls on
  v1 (pinch optional later); collapsed sheet reserves space at the bottom.
- Bottom action bar: `Content`, `Style`, `Portrait` tool buttons plus a
  primary `Export` button. Tapping a tool opens that tool's bottom sheet at
  half height, expandable to full; tapping the active tool or dragging down
  closes it. The poster stays visible above the half sheet.
- Sheets are mobile-owned, not the desktop panel:
  - **Content**: honoree name/honorific/position, main blessing and body text
    as large multiline fields; recipient picker chip; sign-off picker chip.
    Text order and advanced text groups live behind "More" inside the sheet.
  - **Style**: template carousel with large previews, color/format, border and
    decoration toggles, motion on/off. All existing options preserved, grouped
    for one-thumb use.
  - **Portrait**: large portrait preview, **Choose from gallery** /
    **Take photo** (native picker), Remove, logo picker, portrait decor.
- Text input: sheets must stay above the keyboard (`interactive-widget=resizes-content` already set); focused field scrolls into view.
- Motion default follows the existing reduced-motion/play-motion setting.

#### Tool presentation: bottom sheet (chosen)

Tapping a tool raises a sheet over the
bottom half of the editor. The poster stays visible in the top half and updates
live as controls change. The sheet can be dragged to full height for dense
groups; tapping the active tool or dragging down closes it. Best for seeing
the design while adjusting it.

A full-screen tool page was considered and rejected (see Decisions): tapping a
tool pushes a full-screen page over the editor (slide-up or push transition),
with its own top bar (Back / tool title / Done) and a scrollable body. Because
the poster is covered, the page carries a sticky live mini-preview of the
poster near the top (roughly one third of the screen, tap to expand
full-screen), with the controls below. Android back button / back gesture
returns to the editor. It gives controls much more room and is simpler than
drag/snap sheets, but each change is judged through a small preview and every
tweak needs a page transition to compare against the poster.

### 3.4 Export

Export opens a bottom sheet, not a menu.

- Format chips: Image (PNG/JPG/WebP), PDF, GIF. Image is default.
- Primary button **Share**: generates the file and hands it to Android's system
  share sheet so it can go straight to Messenger/Telegram/Facebook, etc.
- Secondary button **Save to device**: existing `DocumentExport` picker (or
  gallery save for images if added later).
- What the native share plugin does (decided: add it): today `DocumentExportPlugin` only opens
  Android's "save as" document picker (`ACTION_CREATE_DOCUMENT`), so sharing
  means saving a file, finding it in Files, then sharing. A Capacitor share
  plugin writes the exported bytes to the app cache, exposes them through a
  `FileProvider` content URI with the right MIME type, and starts
  `Intent.ACTION_SEND` with a chooser. The OS shows every app that accepts
  that file type; nothing is uploaded by the plugin and no per-app
  integrations are needed. Implementation: a small `share` method on the
  existing native plugin (or a sibling `SharePlugin`) that writes the exported
  bytes to the app cache, grants read access via the already-declared
  `FileProvider` (extend `res/xml/file_paths.xml` with a share cache path) and
  starts `Intent.ACTION_SEND` with `FLAG_GRANT_READ_URI_PERMISSION` wrapped in
  `Intent.createChooser`. No extra Capacitor dependency needed.
- Quality/scale, PDF size/bleed/crop marks under "More options" (collapsed).
- Progress: inline progress in the sheet for GIF, spinner + cancel for others;
  sheet stays open with success state and "Share" / "Done".

### 3.5 Info

Keep the existing list → detail pattern, owned by mobile:

- Search field, segmented Recipients / Sign-offs, list rows with portrait thumb.
- Tap row → full-screen editor with Back, large fields, portrait picker,
  Save/Delete in header. No two-pane layout.

### 3.6 Settings

Single scrolling page, no tabs:

- Language segmented control.
- Poster motion default switch.
- Updates row (version, check, install).
- Backup: Import / Export project.
- About / license / credits.

### 3.7 Deferred from mobile v1 (desktop-only)

- Playbill rail (already hidden on mobile).
- Batch personalization dialog.
- Sign-off bulk dialog.
- Persistent bulk selection mode in Library (replace with per-card action sheet).
- Zoom controls and stage spec line.

These can return later as mobile sheets if users ask; deciding this explicitly
is what makes the mobile app feel focused rather than feature-stuffed.

## 4. Migration phases

Each phase is shippable behind a flag; desktop must not regress.

1. **Shell split (no visual change) — done.** Moved the current
   `src/App.tsx` implementation into `src/shells/desktop/DesktopStudio.tsx`
   and made `src/App.tsx` a thin shell selector that renders `DesktopStudio`.
   Web, Android-mode and desktop-mode builds pass.
2. **Shared export hook + MobileStudio skeleton — done.**
   - `src/platform/index.ts`: `isMobileShell` (Android build, coarse-pointer
     phone browser, `?ui=mobile|desktop` override).
   - `src/hooks/usePosterExport.ts`: shared image/GIF/PDF build jobs and hidden
     export poster state.
   - `src/shells/mobile/MobileStudio.tsx`, `HomeScreen.tsx`, `EditorScreen.tsx`,
     `mobile.css`: phone-intended Home (search, grid/list tuned to phone, card
     action sheets, backup import/export), canvas-first Editor with bottom
     action bar and half/full tool sheets (Content / Style / Portrait) plus an
     Export sheet with Share and Save to device.
   - Native share: `SharePlugin.java` (writes to cache, shares via existing
     `FileProvider` + `ACTION_SEND` chooser), `file_paths.xml` shared cache
     path, `platform/android.ts` `shareBlobAndroid`, `platform/index.ts`
     `shareBlob` (Android native share, Web Share API fallback, save fallback).
   - `src/lib/playMotion.ts`: shared play-motion preference helper.
   - Verified web, Android-mode and desktop-mode builds; mobile shell checked
     in browser (`?ui=mobile`) for Home, Editor, tool sheets, Export sheet,
     Info and Settings. Java plugin not yet compiled through Gradle.
   - Known gaps for phase 3: Info / Settings still reuse the existing desktop
     pages (mobile-owned screens land in phase 4); Quick Start dialog is the
     existing shared modal; some advanced Style controls are not yet in the
     mobile sheets (ornament picker, border inset/gap, shadow, per-role text
     sizes/order, typography detail sliders); DesktopStudio does not yet use
     `usePosterExport` (kept unchanged to avoid regressions).
3. **Mobile editor sheets.** Build Content / Style / Portrait / Export sheets
   with the existing controls bound to the same state. Add native share plugin.
   Remove the old `.editor-dock` / `.panel` mobile overrides for the editor path.
4. **Home, Info, Settings mobile screens.** Migrate one view at a time; delete
   the corresponding legacy `@media` blocks from `styles.css` and `cinema.css`
   after each migration (keep desktop rules untouched).
5. **Make mobile shell default for Android**, keep `?ui=desktop` escape hatch
   during rollout. Clean up remaining `compactStage` branches and mobile-only
   classes from the desktop tree.
6. **Polish.** Motion/filter cost on low-end devices, haptics, sheet
   transitions, landscape handling, tablet max-width.

## 5. Risks and guardrails

- **Khmer rendering:** unchanged because the renderer is shared; still check
  editor preview, fitted text, and exported PNG/PDF/GIF on device each phase.
- **Export parity:** export functions stay untouched; mobile only changes how
  options are collected and where the blob goes.
- **i18n:** reuse `t()` keys; add keys only for new mobile-only labels.
- **CSS debt:** no new mobile overrides in `styles.css`/`cinema.css`; mobile
  styles go in `shells/mobile/mobile.css`.
- **Scope creep:** every desktop feature is not automatically a mobile
  feature; deferred list above is the default answer.

## 6. Decisions

1. **Resolved:** Batch and Sign-off bulk dialogs are desktop-only for mobile v1.
2. **Resolved:** Library keeps the grid/list toggle, tuned to phone aspect
   ratio and touch targets (see 3.1).
3. **Resolved:** Editor tools use bottom sheets with half/full snap
   (Option A). Full-screen tool pages are not used.
4. **Resolved:** Add the native share sheet alongside Save to device (see 3.4).
