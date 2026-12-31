# Choun Por — Khmer Wishing Studio

A browser-based builder for Khmer wishing, congratulation and ceremonial posters. *Choun Por* (ជូនពរ) means “to offer wishes and blessings”. Create a library of posters, write each one in Khmer (or any language), add a portrait and logo, choose a decorative style and Khmer typefaces, then export a print-ready PNG.

Everything runs locally. There is no backend, account or upload step. The app ships three ways from one codebase: a web build that installs as an offline PWA (also the mobile version), and a native desktop app packaged with [Electrobun](https://electrobun.dev) whose main process runs on Bun.

![Poster library](docs/previews/library.jpg)

## What it does

- **Poster library as its own page** — every poster is a separate instance with its own text, portrait, logo, layout, theme, pattern, border, typefaces, text size, artboard format and framing.
- **Composable preset system** — a quick-start preset pairs occasion-ready Khmer copy with a complete decorative style (palette, background pattern, frame, ornaments, portrait framing and typefaces), while every axis stays independently editable.
- **Occasion Quick Start** — 14 occasion content packs with ready Khmer copy, each combinable with all 12 decorative styles (preferred styles shown first); browse by occasion, then apply the content + style preset, apply style only, or create a new poster.
- **Four artboard formats** — 2:3 poster/print, 4:5 feed, 1:1 square and 9:16 story/reel, reflowed from the same content.
- **Batch personalisation** — paste names or import CSV (title, name, role, headline, footer, photo), optionally match photos by file name, preview warnings, then export images in a ZIP and/or a multi-page print PDF. Up to 100 recipients, processed locally.
- **Layout & order controls** — four text/portrait arrangements, independent relative sizes for every text role, spacing/line-height controls, and reordering of text blocks within each layout’s stacks.
- **In-depth theme controls** — ten palettes, ten background patterns with a strength slider, four border/kbach treatments and depth/shadow controls.
- **Khmer typeface control** — 12 display faces × 7 reading faces, with a live type sample.
- **Custom content** — opening line, occasion/headline, honoree name, title, wishing message, sign-off, portrait, custom logo and seal toggle.
- **App-wide info management** — a dedicated **Info** page manages reusable sign-off messages and recipients for the whole workspace. Keep up to 24 of each, apply one to any poster from the editor, and export every selected sign-off version of the same poster as images in a ZIP and/or a multi-page print PDF.
- **Ready messages** — 14 occasion samples in Khmer, including New Year, Pchum Ben, Water Festival, Visak Bochea, Women's Day, birthday, graduation, retirement, opening, thank-you, appointment, wedding, anniversary and condolence.
- **Clarity tools** — automatic text fitting, 1:1 preview with scrolling/panning, crisp webfonts and high-resolution export.
- **Image export** at 1×, 2× or 3× as PNG, JPG or WebP, in the active artboard format.
- **Print PDF export** at 300 DPI with A4/A5/A3/Letter and exact 2:3 photo/poster sizes, optional 3 mm or 5 mm bleed, crop marks and trim/bleed boxes.
- **Preview motion** — Still, Gentle, Ceremonial and Festive motion presets with a speed slider and pause/play control. Animated presets can also be exported as a looping GIF.
- **Khmer / English UI toggle** for the whole interface, remembered on the device.
- **Project backup** — export every poster (text, styles, fonts, portraits, logos) as a JSON file and import it on another device.
- **SQLite storage on desktop** (with IndexedDB in the browser) for large portraits and automatic migration of older saves; the browser keeps a localStorage fallback, while desktop never writes workspaces to localStorage.
- **Installable PWA** with an offline app shell and a mobile **Preview / Edit** pane switch.
- **Autosave** in the browser, with undo/redo per poster.
- **Responsive** desktop and mobile layouts.

## Poster library (instances)

The app opens on the **Poster library**, a separate management page showing every poster as a real, live thumbnail card. The library includes workspace capacity stats, instant search across names/styles/fonts, style and format filters, sorting, grid/list views, multi-select bulk duplicate/delete actions, and a confirmation dialog for destructive changes.

![Library page](docs/previews/library.jpg)

Each card shows:

- a live thumbnail of the poster (not a generic placeholder),
- the poster name and decorative style,
- its display/reading typefaces, layout and pattern,
- a **Current** badge on the poster that is open in the editor.

Card actions:

| Action | What it does |
| --- | --- |
| Click thumbnail or **Edit** | Opens that poster in the editor. |
| **Rename** (pencil-line icon) | Rename inline; press Enter to save or Escape to cancel. |
| **Duplicate** (copy icon) | Creates a full copy — text, style, fonts, photo, logo and framing. |
| **Delete** (trash icon) | Deletes that poster after confirmation. The last remaining poster cannot be deleted. |
| **New poster** | Creates a blank Royal Azure poster with the New Year sample and opens it in the editor. |

Use the checkbox on each card to select multiple posters. Once selection is active, clicking a poster preview also toggles selection; Shift-click selects a range. The bulk action bar can duplicate or delete the selection, reports selections hidden by filters, and always preserves at least one poster in the workspace. Press Escape to clear selection.

Switching between posters never mixes their content. Up to 24 posters can be kept in one workspace, and the whole library is saved automatically — to SQLite in the desktop app, or IndexedDB (`chounpor-wishing-studio`) in the browser (with `localStorage` as a browser fallback only). Libraries saved under the previous `localStorage` schema (`chounpor-wishing-studio:v3`) or the app’s previous name (Sovann: `sovann-wishing-studio:v2`, or the older single-poster `sovann-wishing-studio:v1`) are picked up automatically, migrated onto the new pattern/border/text-order axes and into persistent storage, and the old copies are removed once the new save succeeds. Existing desktop IndexedDB saves are migrated into SQLite on first launch.

Use the top-bar **Posters / Info** switch (or the brand mark) to move between pages. Inside the editor, **← All posters** returns to the library.

## Info management page

The **Info** page is a dedicated workspace-level library for the reusable details posters share. Open it from the top bar, from **Info** on the poster library, or from **Manage** beside the saved pickers in the Content panel. It has two tabs:

- **Sign-off messages** — closing lines for the foot of a poster. Add, name, edit or delete up to 24 messages. Names are optional and are used in export file names.
- **Recipients** — reusable recipient blocks, each with an address line (`ជូនចំពោះ`), honorific title, honoree name and position, plus an optional profile name. Add, edit or delete up to 24 recipients.

Both libraries are shared across every poster, saved with the workspace (SQLite on desktop, IndexedDB in the browser) and included in project backups. Existing poster footers and recipient blocks are migrated into the libraries on first load. Editing or deleting a saved entry does not rewrite posters that already use its old text; re-apply it from the picker in the editor to update a poster.

## Editor

![Editor](docs/previews/editor.jpg)

The editor has three tabs — **Content**, **Style** and **Portrait** — at the top of the right-hand panel and a live preview. Back navigation (**← All posters**) sits in the top-left corner of the canvas bar; the theme name and poster name appear next to it. On mobile, a compact bar above the workspace keeps **← All posters**, the poster name and the **Preview / Edit** switch available in both panes.

### Content

The Content panel keeps secondary actions in a compact utility row and shows one message group at a time:

- **Quick start** — opens the full occasion-and-preset browser. Loading a sample can be undone.
- **Occasion & opening** — opening line (`សារលិខិតអបអរសាទរ`) and occasion/headline; line breaks are preserved.
- **Recipient** — addressed to / ជូនចំពោះ, honorific title, honoree name, and position. The address is an independent line before the honoree, defaulting to `សូមគោរពជូនចំពោះ`. Edit it to `សូមគោរពជូន`, `ជូនចំពោះ`, or another address formula; leave blank to hide it. A compact **Saved recipients** picker above the fields applies a managed recipient block to the current poster in one step, or open **Manage** to edit the library on the Info page.
- **Wishes & sign-off** — wishing message plus a compact **Saved sign-offs** picker. Sign-off messages are managed once for the whole app on the **Info** page (top bar → **Info**, or **Manage** in the Content panel) and shared by every poster. Pick one to apply its text to the current poster, or type a custom sign-off in the field below; editing the textarea does not change the saved message. The current poster's sign-off is what single-image, PDF, GIF and library previews use. Export menu → **Export sign-off versions…** renders the same poster once per selected saved sign-off into images in a ZIP and/or a multi-page print PDF, one page per version.

Each field belongs only to the current poster. The composition has a designed semantic hierarchy built on a **modular type scale**: all message text shares one base size (30 px at fit 1) and every role sits on a whole-number step of one constant ratio. The base step map is sign-off at −1; opening, address and message at 0; role at +1; occasion/headline at +2; and honoree name at +4. The calibrated base role scale then applies opening 130%, address 115% and sign-off 95% (others 100%) as part of the base, so every per-role slider defaults to 100% while rendering at those sizes. Each layout sets the scale ratio (arch 1.125, oval 1.11, editorial 1.13, circle 1.115) and each theme adds a small ratio shift (Ivory Lotus is the tightest at −0.02, Ruby Crown the widest at +0.01) — hierarchy stays geometric for every layout and style. Per-role steppers apply on top of that. Each role also has its own leading derived from the line-height slider — display lines and labels sit tighter (about 1.5) while the wishing message keeps the full reading line height (1.75 by default) — and each typeface carries an optical size correction so Moul, Koulen, Freehand and the other faces keep a consistent perceived size. This means 100% always means “the active layout/theme/font default for this role”, and new layouts, themes and faces can define their own typographic hierarchy without editing CSS. Text has natural height: long copy wraps instead of being squeezed into a fixed-height box. A shared final fit scales the entire composition only when the chosen sizes and spacing cannot fit, rather than silently collapsing one section. If the poster is still full at the minimum scale, shorten the copy or reduce portrait size. Block spacing, recipient-line spacing and line height are separately adjustable. The address line sits directly above the name in the same recipient block. Every field supports explicit line breaks, and Khmer word wrapping and vertical padding protect stacked vowels and subscripts.

### Style

Style controls are split into four focused groups so only one set of controls is shown at a time:

- **Format & motion** — artboard and motion.
- **Layout & spacing** — composition, content padding, text order and spacing.
- **Theme & decoration** — decorative style, background pattern, border, ornaments and depth/shadow.
- **Typography** — Khmer typefaces and text sizing.

- **Text & portrait layout** — Arched portrait, Oval court, Editorial or Circular blessing. Controls reading order, portrait shape and sign-off arrangement.
- **Decorative style** — twelve complete decorative-style presets that can be applied to any poster, shown with miniature poster previews. Picking one sets palette, background pattern, frame, ornaments, portrait framing, layout and typefaces together.
- **Background pattern** — None, Diamond lattice, Silk weave, Sunburst, Silk + sunburst, Lattice + rays, Paper grain, Saffron bloom, Peacock stars or Rose arches, with a 0–100% strength slider. Pattern colours follow the active theme.
- **Border & kbach** — Frame + kbach, Frame only, Kbach corners or None. Frame geometry follows the active layout.
- **Text order** — move text blocks up/down within the stacks the active layout supports (heading order, honoree block order, and role/message order below the oval portrait). Auto-fit keeps the composition inside the frame.
- **Khmer typeface** — separate Display face and Reading face selectors (16 × 9 faces) with a live sample.
- **Text size** — 88%–114% overall scale, plus independent 60–160% relative-size steppers for opening, headline, address, name, role, message and sign-off. 100% preserves the active layout/theme hierarchy; the shared base size, modular scale (layout ratio + theme shift), and per-face optical correction keep every role on one formula, and the shared fit protects the composition from overflow.
- **Spacing & rhythm** — adjust block gaps (0–48 px), recipient line gaps (0–32 px), and line height (1.50–2.20), independently of type size. Each role derives its own leading from this value so display lines stay tight while body copy remains airy.
- **Line breaks** — every text field supports explicit new lines; they are preserved in the preview and PNG/PDF export.
- **Depth & shadow** — adjustable added drop shadow (0–100%) behind the portrait, decorative frame and seal, plus an optional text drop shadow that scales with each role’s type size and the strength slider. Effects are independent of layout, saved per poster, and included in PNG and PDF exports.
- **Show seal or logo** — toggle the mark at the foot of the poster.

### Portrait

Portrait controls are split into **Portrait photo** and **Seal or logo** groups.

- Upload or drag-and-drop a portrait (JPG, PNG, WebP or SVG, up to 12 MB). Large images are downscaled in the browser before use.
- **Portrait size** — resize the entire portrait and decorative frame from 60% to 115%. Text below follows the frame and fits into the remaining space.
- **Photo zoom & position** — zoom the image inside its frame from 100% to 240% and drag it directly on the poster to reposition it.
- **Seal or logo** — keep the default lotus committee seal or upload a custom logo (PNG transparency and SVG are preserved). Toggle it on or off.
- Photos, logos and text never leave the browser.

## Original design additions

**Moonlit Mekong** adds a midnight-blue/teal palette with pearl text, champagne accents and original edge-weighted **River ripples**. **Coral Paper** adds warm paper, dark green ink, coral accents and original **Petal margins**. Both are available in Style, independently mixable with every layout and pattern; Water Festival and Thank-you Quick Start include their curated recipes.

The library now includes 12 themes, 12 patterns and 168 occasion-style presets (14 occasions × 12 decorative styles). See the [visual research report](docs/poster-design-research.md) and [artwork provenance](docs/poster-artwork-provenance.md) for the reference-to-original-design process.

**Border** and **Ornaments** are independent controls:

- Border: None, Single line or Double frame, with inset, inner-line gap, thickness and opacity.
- Ornaments: None, Kbach, Lotus fans, Botanical sprigs, River scrolls or Stepped diamonds, with size, margin, opacity and corner placement (all, top, bottom or diagonal).
- Content padding: independent horizontal and vertical breathing room, with auto-fit protecting the message.

[View the ornament comparison](docs/previews/ornament-families.png) and [custom settings preview](docs/previews/decoration-settings.png). Moonlit Mekong defaults to River scrolls; Coral Paper defaults to Botanical sprigs.

## Decorative styles

| Style | Preview | Layout and mood |
| --- | --- | --- |
| **Royal Azure** | <img src="docs/previews/azure.jpg" width="230" /> | Bright azure diamond lattice, arched gold frame, lotus pedestal, Moul name below the portrait. Inspired by the first reference. |
| **Emerald Court** | <img src="docs/previews/emerald.jpg" width="230" /> | Deep emerald silk weave, oval kbach wreath, small opening lines, gold name above the portrait. Inspired by the second reference. |
| **Emerald Blessing** | Circular portrait | Forest green with a warm overhead glow, gold floral corners and double border. Honoree and role above the circular portrait, occasion below between diamond rules, gold blessing text and a rounded, boxed sign-off. Inspired by the additional supplied reference. |
| **Ruby Crown** | <img src="docs/previews/ruby.jpg" width="230" /> | Lacquer crimson with golden sunburst, oval wreath and warm gold lettering. Festive and auspicious. |
| **Midnight Gold** | <img src="docs/previews/midnight.jpg" width="230" /> | Obsidian/charcoal with golden rays, lattice and the arched lotus pedestal. A formal evening counterpart to Royal Azure. |
| **Royal Plum** | <img src="docs/previews/plum.jpg" width="230" /> | Majestic purple with a soft sunburst, oval kbach wreath and warm gold type. |
| **Ivory Lotus** | <img src="docs/previews/ivory.jpg" width="230" /> | Warm ivory paper, bronze kbach crest, subtle halo medallion, thin bronze frame and generous white space. An editorial, gallery-style option. |
| **Saffron Dawn** | Marigold motif | Glowing saffron with a repeating marigold lattice, pale gold details and warm ivory lettering. Joyful and radiant. |
| **Peacock Teal** | Star motif | Deep peacock teal with a star-and-diamond lattice, rose-gold frame and soft cream lettering. Elegant and celestial. |
| **Rose Quartz** | Arch motif | Dusky rose with delicate arch filigree, champagne-gold accents and blush-white lettering. Romantic and refined. |

The table above describes the curated recipes and their original layout pairings. Layout, theme, background pattern and border/kbach are independently selectable: all four layouts work with all ten palettes, all ten patterns and all four border treatments. Switching any axis keeps the poster’s words, portrait, logo and typeface choices. Existing saved posters automatically retain their original layout and motif when first loaded.

## Extending the template system

The template system is registry-driven so new looks can be added without touching the editor or renderer logic:

- **Add a layout** — add metadata, reorderable `orderGroups` and a `typeScale` role ramp in `LAYOUTS` (`src/data/presets.ts`), add its geometry/flow CSS under `[data-layout='…']` in `src/styles.css`, and extend the layout branches in `PosterRenderer.tsx` (portrait placement, frame geometry, headline placement).
- **Add a theme** — add a `TEMPLATES` entry (swatches, pattern colours, default pattern/border, optional `typeScale` multipliers) and a `.poster[data-theme='…']` token block in `src/styles.css`; the flow composition reads `--theme-*` tokens, so the palette works on every layout.
- **Add a background pattern** — add an SVG pattern component in `src/poster/Ornaments.tsx`, register its colours/layers in `PatternLayer`/`PATTERN_COLORS` in `PosterRenderer.tsx`, and add metadata in `PATTERNS`.
- **Add a border treatment** — extend `BorderId` / `BORDERS` and compose the frame/corner layers in `Background`; update `drawExportFrame` in `src/lib/exportPoster.ts` if the frame changes.
- **Add a curated preset** — add a `TEMPLATES` entry plus its `DECORATIVE_STYLE_DEFAULTS` combination; the style picker and Quick Start will apply the full decorative style together.

## UI design rules

See [docs/ui-design-rules.md](docs/ui-design-rules.md). In short: **a button, tab, toggle, badge slot, or container that encloses a hidden/shown or switchable element must not resize when the state, label, badge, or language changes.** Size the container for the largest variant it can ever show, keep typography metrics constant across active states, and reserve space for counters and dynamic labels.

## Khmer typefaces

![Khmer typeface picker](docs/previews/typefaces.jpg)

**Display faces** (honoree name):

- **Moul** — classic ceremonial rounded display
- **Bayon** — bold, stately, geometric
- **Koulen** — condensed and very clear on screen
- **Angkor** — ornate and decorative
- **Noto Serif Khmer** (800) — editorial serif
- **Noto Sans Khmer** (700) — clean display sans
- **Preahvihear** — temple-inspired classic
- **Kdam Thmor Pro** — modern and bold
- **Odor Mean Chey** — rounded traditional
- **Moulpali** — heavy ceremonial
- **Dangrek** — strong and condensed
- **Taprom** — ornate flourish
- **Freehand** — handwritten and warm
- **Nokora** — modern and versatile
- **Siemreap** — soft and traditional
- **Khmer** — classic system face

**Reading faces** (headline, title, message, sign-off):

- **Noto Serif Khmer** — literary serif (default)
- **Battambang** — traditional and sturdy
- **Kantumruy Pro** — clear, modern sans
- **Hanuman** — classic bookish serif
- **Noto Sans Khmer** — clean sans-serif
- **Koh Santepheap** — contemporary and open
- **Suwannaphum** — traditional serif
- **Nokora** — modern and readable
- **Siemreap** — soft and readable

All selectable Khmer faces are self-hosted WOFF2 files. Before PNG, GIF or PDF export, the app loads and verifies every registered family/weight from the same registry that populates the pickers, then lets the canvas renderer embed the webfonts. Export stops with a clear error instead of silently substituting a fallback font.

Suggested pairings:

| Use | Display | Reading |
| --- | --- | --- |
| Classic ceremonial | Moul | Noto Serif Khmer |
| Clearest on screen | Koulen | Kantumruy Pro |
| Bold and traditional | Bayon | Battambang |
| Ornate and literary | Angkor | Hanuman |
| Modern editorial | Noto Serif Khmer | Noto Sans Khmer |
| Temple classic | Preahvihear | Koh Santepheap |
| Bold contemporary | Kdam Thmor Pro | Koh Santepheap |
| Warm and traditional | Odor Mean Chey | Suwannaphum |
| Heavy ceremonial | Moulpali | Suwannaphum |
| Handwritten greeting | Freehand | Kantumruy Pro |
| Modern ceremonial | Nokora | Siemreap |
| Soft traditional | Siemreap | Nokora |
| Clean contemporary | Noto Sans Khmer | Noto Serif Khmer |

Font previews: [Koulen + Kantumruy Pro](docs/previews/type-koulen.jpg) · [Bayon + Battambang](docs/previews/type-bayon.jpg) · [Angkor + Hanuman](docs/previews/type-angkor.jpg) · [Noto Serif + Noto Sans](docs/previews/type-notoserif.jpg)

### Rendering clarity

Khmer clusters, subscript consonants and stacked vowels are demanding at small sizes. The builder addresses this in four ways:

1. **Hinted, full-weight text** — no geometric-precision rendering, no synthetic bold, no thin faux smoothing, and a heavier 600 weight for reading text.
2. **Less blur** — body copy uses only a crisp 1 px shadow; yellow/gold headings use a tight offset shadow rather than a wide glow.
3. **Auto-fitting** — a bounded search measures actual text width and height after fonts finish loading. Text can both shrink and grow when content, font or portrait size changes.
4. **Inspection zoom** — the preview toolbar shows the real on-screen percentage. **Fit** shows the whole poster; **1:1** shows it at actual size and the stage becomes scrollable for panning. **+/−** zoom around the current centre.

## Export

The **Export** button exports using the last chosen format (PNG by default); the chevron opens the format menu.

### PNG

| Option | Output | Good for |
| --- | --- | --- |
| Standard · 1× | 1080 × 1620 px | Messaging, quick sharing |
| High · 2× | 2160 × 3240 px | Facebook, A4 print |
| Ultra · 3× | 3240 × 4860 px | Large-format printing |

### Animated GIF

Choose **GIF** in the export menu to render the poster's current motion preset as a local, looping animation. GIFs are 540 px wide at 12 fps; Ceremonial runs for 7 seconds at 1× speed, while Gentle and Festive use a 6-second base loop. The selected motion speed adjusts the duration. A shared 256-color palette keeps colors stable, and the export panel shows progress with a cancel button. Keep the tab open while rendering.

GIF export uses the Web Animations API to seek the same CSS motion as the live preview, so Khmer text shaping and layout stay unchanged. PNG, JPG, WebP and PDF exports remain still.

### PDF

Print PDFs are rendered at 300 DPI from the full-size poster and placed inside a trim box. Choose a page size, bleed and crop marks in the export menu:

| Page size | Trim size | Notes |
| --- | --- | --- |
| A4 | 210 × 297 mm | Everyday home and office printing |
| A5 | 148 × 210 mm | Small flyers and handouts |
| A3 | 297 × 420 mm | Large posters for events |
| US Letter | 8.5 × 11 in | US letter size |
| Photo | 10 × 15 cm | Exact 2:3 |
| Poster | 20 × 30 cm | Exact 2:3 |

- **Bleed** — none, 3 mm or 5 mm on every side. The page includes the bleed; `BleedBox` covers the full page and `TrimBox` marks the finished size.
- **Crop marks** — drawn in the bleed area when bleed is enabled.
- On A-series/Letter pages the 2:3 poster is centred inside the trim and the remaining margin is filled with the poster's edge colour; on the 10 × 15 cm and 20 × 30 cm sizes it fills the trim exactly.

Exports are rendered from an unscaled full-size copy of the poster, with all used Khmer fonts and uploaded images embedded. Files are named like `chounpor-emerald-wedding-blessing-2026-12-30-2x.png`, `chounpor-azure-…-4x5-…-1x.jpg` or `chounpor-azure-…-a4-bleed3mm.pdf`. Export quality and image format (PNG, JPG, WebP) are chosen independently of the open poster; filenames include the poster slug when it has Latin characters and the artboard ratio. Print PDF pages use the active artboard fitted inside the trim box; batch mode adds one page per recipient.

### Sign-off versions

Sign-off messages are managed in the app-wide library on the **Info** page, not as a per-poster list: add, rename and edit messages (each has an optional name used in export filenames), or delete them. The library is saved with the workspace and included in project backups. Existing poster footers are migrated into the library on first load.

When the library has two or more messages, the editor export menu shows **Export sign-off versions…** for any poster. The dialog lists every saved message with a checkbox (all selected by default), and lets you choose:

- **Images in a ZIP** — PNG, WebP or JPG at 1×, 2× or 3×, one file per selected version.
- **Print PDF · one page per sign-off version** — 300 DPI, with the same page size, bleed and crop-mark options as single-poster PDF export.
- **Both** — bundled into one ZIP containing the images and the multi-page PDF.

Only the sign-off message changes between versions; the poster design, portrait, logo, fonts, colours and layout stay identical. Files are named from each message's optional name (for example `001-organising-committee.png`), with a numbered fallback for unnamed messages. Cancelling stops the export without downloading anything. Deleting or editing a saved sign-off does not rewrite posters that already use its old text; re-apply it from the picker to update a poster.

## Design research notes

See [round 1 market research](docs/market-research.md) and [round 2 market research](docs/market-research-round2.md) for the competitive landscape and prioritised competitiveness ideas.

The builder was shaped by studying how Khmer wishing and congratulatory posters are actually composed, alongside the two supplied references.

### Ceremonial grammar

Formal Khmer congratulatory posters and messages usually follow a recognizable order:

1. **Opening formula** — e.g. `សារលិខិតអបអរសាទរ` (“congratulatory message”) and `ក្នុងឱកាស...` (“on the occasion of…”).
2. **Occasion and date** — festival, appointment, wedding, award or anniversary, often with the Buddhist Era year.
3. **Honoree and position** — separate honorific title (ឯកឧត្តម, លោក, លោកស្រី, កញ្ញា…), name, and position.
4. **Portrait** — a formal head-and-shoulders photograph in a ceremonial frame.
5. **Blessing body** — `សូមបួងសួង…`, `សូមជូនពរ…` wishes for health, happiness, success and prosperity.
6. **Sign-off and seal** — committee, family or organisation, with a circular seal or logo.

The editor fields and the three sample messages follow this structure. Arched portrait puts the name and title below the portrait; Oval court puts the name above and the role below. Editorial puts all introductory text above a smaller portrait. Circular blessing puts the name and role above the portrait, the occasion below, and the sign-off inside a rounded box.

### Kbach ornament roles

Khmer kbach is not a single repeating border. A useful working anatomy is:

- **ក្បាល (head/crown)** — lotus-bud or flame spire,
- **ខ្លួន (body)** — arched petal rib or layered petals,
- **កន្ទុយ (tail)** — lateral S-scrolls and curling tendrils.

The builder assigns ornament to clear roles instead of scattering it behind text:

- **Corner brackets** — gold or bronze kbach scroll rosettes, mirrored at all four corners.
- **Crest** — the bronze Kbach Angkor-style crown above the Ivory Lotus headline.
- **Pedestal** — a central lotus medallion with outward flame wings under the arched portraits.
- **Wreath** — an oval ring with beads, crown, side leaves and a pendant drop for oval portraits.
- **Halo** — a low-opacity radial medallion behind Ivory Lotus, kept away from body copy.
- **Divider** — a small flame-petal line above the sign-off.

Pattern strength and border/kbach controls let a host keep the same decorative style while reducing visual noise.

### Colour and pattern themes

The references use saturated jewel tones with gold: azure with yellow type, and deep emerald with cream type. Ten decorative palettes and signature motifs cover these families independently of the chosen text and portrait layout.

### Sources consulted

Address-line references consulted for the independent `ជូនចំពោះ` field:

- [KhSearch congratulatory-letter example](https://legacy.khsearch.com/qna/20638) explicitly places `ជូនចំពោះ` before the recipient’s name and title.
- [KhSearch wishing-letter example](https://legacy.khsearch.com/qna/20640) uses a standalone `សូមគោរពជូន` address line.
- [National Election Committee wishing-letter collection](https://nec.gov.kh/khmer/category/333) documents `គោរពជូន`, `សូមគោរពជូន` and `ជូនចំពោះ` variants.
- [Ministry of Agriculture wishing message](https://maff.gov.kh/newsdetail/Svb0IOE7Co?lang=kh) uses `សូមគោរពជូន` before the honoree and position.

These textual references inform the address hierarchy; the supplied poster image informs the circular portrait composition.

- Supplied references `pasted-image-1.png` and `pasted-image-2.png` (Royal Azure and Emerald Court layouts).
- [Khmer Kbach & Ornament Design — Prasatt Element](https://prasattelement.net/2026/12/khmer-kbach-ornament-design.html) — kbach anatomy, crest/pedestal/halo roles, type pairing and white-space guidance.
- [Khmer Wishing Letter Studio — BayonStore](https://bayonstore.com/utilities/wishing-letter) — occasion presets, colour/theme categories, background pattern types and photo-frame workflow.
- [Khmer Frame Name Maker — Kong Rotana](https://kongrotanaofficial.github.io/page/khmer-frame-name-maker.html) — Khmer typography support, photo integration and cultural framing.
- [Khmer Kbach & Ornament Gallery — Prasatt Element](https://prasattelement.net/2026/12/khmer-kbach-ornament-design.html) and [Khmer Graphic](https://khmergraphic.com) — visual reference for gold kbach frames and ceremonial poster motifs.
- Sample ceremonial message wording from public Khmer congratulatory messages (e.g. [CCCBIC](https://cccbic.org/news-events/751/congratulatory-message-from-oknha-kith-meng-president-of-the-cambodian-chamber-of-commerce)) — used only to understand formula and register; all sample names and wording in the app are fictional.

No stock photographs are used. The default portrait is an original SVG illustration, so it is clear that it is a placeholder and safe to replace.

## Persistence, privacy and limits

- All poster instances, text, layouts, themes, patterns, borders, text order/sizes, spacing, depth/shadow settings, fonts, framing and data-URL photos/logos are stored in **SQLite** (`workspace.sqlite` under the desktop app's user-data folder) in the desktop build, and in **IndexedDB** (database `chounpor-wishing-studio`) in the browser. This removes the old ~5 MB `localStorage` ceiling, so high-resolution portraits and logos can be kept in the library.
- On first load after upgrading, an existing `localStorage` save (`chounpor-wishing-studio:v3`, plus the older v2/v1 and Sovann keys) is migrated into SQLite/IndexedDB automatically and the old copy is removed once the new save succeeds; the desktop app also migrates any existing IndexedDB workspace into SQLite. After migration the desktop build uses SQLite exclusively and never falls back to `localStorage`. In the browser, if persistent storage is unavailable (for example in some private modes), autosave falls back to `localStorage` and the top bar shows **Storage full** if that also fails.
- **Project backup** — the library has **Export project** and **Import project** buttons. Export downloads `chounpor-project-YYYY-MM-DD.json` containing every poster, saved sign-off message and recipient with images embedded; import validates and sanitises the file, merges posters, sign-off messages and recipients into the current library with fresh IDs and unique names, and reports how many were added or skipped because the limits were reached.
- Nothing is sent to a server. In the browser, clearing site data removes the workspace; on desktop, delete the SQLite file in the app's user-data folder to reset it. Set `CHOUNPOR_DB_PATH` before launch to use a different database path (useful for automated tests).
- The language toggle is stored under `chounpor-wishing-studio:lang` in the browser and in the SQLite `workspace_settings` table on desktop.
- Up to 24 posters per workspace.
- Undo/redo history is per poster, in memory for the current session (up to 50 steps per poster). Poster content and library changes are autosaved; undo history is not persisted across a reload.
- Built and tested in current Chromium/Edge. Khmer shaping relies on browser OpenType support and bundled webfonts.

## Desktop app (Electrobun)

The desktop shell lives in `desktop/main.ts` and runs on Bun as the Electrobun main process. The React app in `src/` is shared unchanged with the web/PWA build; the only platform-aware code sits in `src/platform/`.

- **View bundle** — `vite build --mode desktop` (configured by `.env.desktop`, which sets `VITE_PLATFORM=desktop`) builds with `base: './'` so every asset URL works from `views://mainview/index.html`, disables the service worker and PWA install prompt, and aliases `electrobun/view` to the devkit projected by `hutch electrobun prepare`. Web builds alias a stub instead, so `bun run build` works without the devkit.
- **Saving exports** — the renderer never uses browser downloads in the desktop build. `saveBlob()` in `src/platform/` asks the main process for a destination (`getExportTarget` RPC), which opens the native folder picker once per session, then uploads the finished PNG/PDF/ZIP/JSON blob to a loopback-only endpoint (`127.0.0.1`, random port, per-session token) and Bun writes it into that folder. Duplicate names get ` (2)`, ` (3)` suffixes. Set `CHOUNPOR_EXPORT_FOLDER` before launch to preset the folder and skip the picker (useful for automated tests). Export success toasts and batch results name the folder the files were saved to; the web build keeps “Check your downloads.”.
- **SQLite persistence** — the desktop main process owns the workspace database (`desktop/workspace-db.ts`, `bun:sqlite`, `workspace.sqlite` in `Utils.paths.userData`) with tables for workspace metadata, posters, sign-offs, recipients and app settings. The renderer gets the loopback workspace endpoint through the `getWorkspaceTarget` RPC and loads/saves/deletes the workspace over HTTP so large embedded portraits stay off the JSON RPC channel. The desktop build uses SQLite exclusively (including the language preference); the web build keeps IndexedDB/localStorage persistence. Existing desktop IndexedDB or legacy localStorage workspaces are migrated into SQLite on first launch.
- **Renderer choice** — Windows uses the system WebView2 (Chromium, the engine exports are tested in). macOS and Linux bundle Electrobun's pinned Chromium (`bundleCEF: true`, `defaultRenderer: "cef"`) because WKWebView and WebKitGTK have not been verified for `html-to-image`, canvas and animated GIF export. After testing the export matrix on those engines, switch `mac`/`linux` back to `bundleCEF: false` to drop the CEF download.
- **Custom window chrome** — the window uses `titleBarStyle: "hiddenInset"`: no system title bar or native caption buttons on Windows/Linux (edge resizing still works), while macOS keeps its native traffic lights nudged into the 72 px top bar. The app's own top bar is the drag region: the header carries Electrobun's `electrobun-webkit-app-region-drag` class, and the brand, nav, actions and window controls carry `electrobun-webkit-app-region-no-drag` so clicks inside them still work. Dragging is driven by those compatibility classes rather than CSS `app-region` / `-webkit-app-region` declarations — the CSS route stalled WebView2 font loading and export on Windows. `WindowControls` renders minimise / maximise-restore / close buttons at the top-right on Windows/Linux, double-clicking empty top-bar space toggles maximise, and the maximise icon stays in sync through the `resize` event. The window state and controls are exposed over RPC (`getWindowState`, `minimizeWindow`, `toggleMaximizeWindow`, `closeWindow`).
- **Fonts and sample images** — `public/fonts/fonts.css` uses relative `url('./…')` references and `SAMPLE_PHOTO` is relative so the same files load from `/` (web) and `views://mainview/` (desktop). `electrobun.config.ts` copies `dist/index.html`, `assets`, `fonts`, `images`, `icons` and `favicon.svg` into the bundle.
- **App icon** — `desktop/assets/` holds the native icons derived from `public/icons/icon-512.png`: `icon.ico` (Windows, 16–256 px PNG entries), `icon.iconset/` (macOS, 16–1024 px) and `icon.png` (Linux, 1024 px), wired through `build.win.icon`, `build.mac.icons` and `build.linux.icon`. Replace the PNGs there (or regenerate from a new 1024 px source) to rebrand the installer, taskbar and dock icon.
- **No permission prompts** — the desktop build skips `navigator.storage.persist()`. Electrobun's WebView2 wrapper turns WebView2's `PersistentStorage` permission into a native “Permission Request — This page wants to access additional permissions” dialog, and its `autoGrantPermissions` option only covers camera, microphone, geolocation and notifications. The app requests none of those; the desktop workspace lives in SQLite under the app's own user-data folder, so it is not evicted like a browser origin.
- **Mobile** — Electrobun does not officially support mobile targets yet. The mobile version remains the installable PWA above; if App Store / Play Store builds are needed later, wrap the same `dist/` output with Capacitor.

```bash
# `bun install` also installs Hutch if it is missing and runs `hutch electrobun prepare`
bun install
bun run desktop:dev        # rebuild the view bundle, launch, relaunch on changes
bun run desktop:dev:hmr    # Vite HMR against the running desktop window
bun run desktop:build      # stable installer, update bundle and metadata in build/
bun run desktop:build:canary
```

`bun run desktop:prepare` re-runs the Hutch devkit preparation on demand. Set `CHOUNPOR_SKIP_HUTCH=1` before `bun install` to skip the desktop toolchain for a web-only install. If you prefer to install Hutch yourself, use the one-time installer above and the `desktop:*` scripts will pick it up.

Release artifacts land in `build/<channel>-<os>-<arch>/` (on Windows: `Choun Por-Setup.exe`, update archive and metadata). Releases are built on each target OS; Hutch packages its pinned Bun runtime (1.4.4) and downloads it on first use.

Troubleshooting:

- If `hutch electrobun prepare` fails with `AccessDenied` on Windows, stop any running Vite dev server and retry — its `esbuild` process locks `node_modules` while Hutch projects `.hutch/devkit`.
- `hutch.config.ts` sets `packageManager: "bun"`, so desktop tasks call `bun x vite …` directly; `hutch pm exec` is avoided because Bun 1.4.4's `bun exec` does not resolve project-local binaries.
- `hutch` tasks need `hutch` on `PATH` (`~/.hutch/bin` on Windows).

## PWA, offline and mobile

- `public/manifest.webmanifest` and the icons in `public/icons/` make the studio installable. Chromium browsers offer an install button in the top bar of the library when available; iOS uses the standard **Add to Home Screen** action and the supplied Apple touch icon.
- `public/sw.js` is registered only in production builds. It precaches the app shell, serves navigations network-first with a cached fallback, and serves static assets (scripts, styles, fonts, images) cache-first with a background refresh. After the first successful load the studio opens and works offline.
- On screens up to 980 px the workspace shows one pane at a time: a **Preview / Edit** switch in the workspace bar swaps between the live poster and the controls, so the editor is usable on a phone without scrolling past a full-height preview. Choosing a tab or opening a poster switches to Edit.
- Safe-area padding is applied for notched devices, and the export menu becomes a full-width sheet on small screens.

## Khmer / English interface

The top bar has a language toggle (`ខ្មែរ` / `EN`). It translates the interface chrome, controls, hints, library actions, export dialog and toasts; Khmer ceremonial sample text and font previews stay in Khmer. The preference is remembered per device, and the browser language is used as the initial default when no preference has been saved. Poster content itself is never translated automatically.

## Run locally

Requires Bun 1.4.4+ for the scripts (Hutch also expects an exact Bun 1.4.4 runtime; it downloads one if missing) and Node.js 20+ if you prefer npm for the web-only workflow.

```bash
bun install
bun run dev      # http://127.0.0.1:5173
bun run build    # production web/PWA bundle in dist/
bun run preview  # serve the production build
```

`bun install` runs a postinstall step that installs the Electrobun/Hutch desktop toolchain when it is missing and prepares `.hutch/devkit`, so no separate `hutch electrobun prepare` is needed. Set `CHOUNPOR_SKIP_HUTCH=1` to skip that step for a web-only install (for example offline or on CI).

The app is a Vite + React + TypeScript project. Fonts are self-hosted under `public/fonts/` so the studio and exports work offline after the first load. The desktop shell adds Electrobun and Hutch; see [Desktop app (Electrobun)](#desktop-app-electrobun).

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
    TemplateThumb.tsx     small CSS previews for the ten style cards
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
docs/previews/            screenshots and sample exports used in this README
docs/market-research.md   competitive landscape notes (round 1)
docs/market-research-round2.md  2026 competitive landscape and prioritised competitiveness ideas
docs/poster-motion.md     preview animation analysis, presets and GIF export implementation
docs/ui-design-rules.md   stable-controls rule: no resize on state, label, badge or language change
```

## Credits

- **Fonts** (via Google Fonts, SIL Open Font License): Moul, Bayon, Koulen, Angkor, Noto Serif Khmer, Noto Sans Khmer, Battambang, Kantumruy Pro, Hanuman, Preahvihear, Kdam Thmor Pro, Odor Mean Chey, Moulpali, Dangrek, Taprom, Freehand, Koh Santepheap, Suwannaphum, Nokora, Siemreap, Khmer, Cormorant Garamond, DM Sans.
- **Icons**: [Lucide](https://lucide.dev) (ISC License).
- **PNG export**: [html-to-image](https://github.com/bubkoo/html-to-image) (MIT).
- **GIF export**: [gifenc](https://github.com/mattdesl/gifenc) (MIT), lazy-loaded only when a GIF is requested.
- **PDF export**: [jsPDF](https://github.com/parallax/jsPDF) (MIT), lazy-loaded only when a PDF is requested.
- **Ornaments, seals and sample portrait**: original SVG work created for this project, inspired by traditional Khmer kbach and lotus motifs.
- **License notices**: bundled font OFL texts are in `public/fonts/OFL-*.txt`; third-party software notices are in `public/THIRD_PARTY_NOTICES.txt`.
