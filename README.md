# Choun Por — Khmer Wishing Studio

A browser-based builder for Khmer wishing, congratulation and ceremonial posters. *Choun Por* (ជូនពរ) means “to offer wishes and blessings”. Create a library of posters, write each one in Khmer (or any language), add a portrait and logo, choose a decorative style and Khmer typefaces, then export a print-ready PNG.

Everything runs in the browser. There is no backend, account or upload step.

![Poster library](docs/previews/library.jpg)

## What it does

- **Poster library as its own page** — every poster is a separate instance with its own text, portrait, logo, decorative style, ornament density, typefaces, text size and framing.
- **Six decorative styles** — Royal Azure, Emerald Court, Ruby Crown, Midnight Gold, Royal Plum and Ivory Lotus.
- **Khmer typeface control** — 5 display faces × 5 reading faces, with a live type sample.
- **Custom content** — opening line, occasion/headline, honoree name, title, wishing message, sign-off, portrait, custom logo and seal toggle.
- **Three ready messages** — New Year, Appointment and Wedding samples in Khmer.
- **Clarity tools** — automatic text fitting, 1:1 preview with scrolling/panning, crisp webfonts and high-resolution export.
- **PNG export** at 1080 × 1620, 2160 × 3240 or 3240 × 4860 px with fonts embedded.
- **Autosave** in the browser, with undo/redo per poster.
- **Responsive** desktop and mobile layouts.

## Poster library (instances)

The app opens on the **Poster library**, a separate management page showing every poster as a real, live thumbnail card.

![Library page](docs/previews/library.jpg)

Each card shows:

- a live thumbnail of the poster (not a generic placeholder),
- the poster name and decorative style,
- its display/reading typefaces and ornament density,
- a **Current** badge on the poster that is open in the editor.

Card actions:

| Action | What it does |
| --- | --- |
| Click thumbnail or **Edit** | Opens that poster in the editor. |
| **Rename** (pencil-line icon) | Rename inline; press Enter to save or Escape to cancel. |
| **Duplicate** (copy icon) | Creates a full copy — text, style, fonts, photo, logo and framing. |
| **Delete** (trash icon) | Deletes that poster after confirmation. The last remaining poster cannot be deleted. |
| **New poster** | Creates a blank Royal Azure poster with the New Year sample and opens it in the editor. |

Switching between posters never mixes their content. Up to 24 posters can be kept in one workspace, and the whole library is saved automatically under `chounpor-wishing-studio:v2` in `localStorage`. Libraries saved under the app’s previous name (Sovann: `sovann-wishing-studio:v2`, or the older single-poster `sovann-wishing-studio:v1`) are picked up automatically, re-saved under the new key, and the old copies are removed once the new save succeeds.

Use the top-bar **Posters / Editor** switch (or the brand mark) to move between pages. Inside the editor, **← All posters** returns to the library.

## Editor

![Editor](docs/previews/editor.jpg)

The editor has three tabs and a live preview:

### Content

- **Quick start** — New Year, Appointment or Wedding Khmer sample text. Loading a sample can be undone.
- **Opening line** (`សារលិខិតអបអរសាទរ`)
- **Occasion / headline** — line breaks are preserved.
- **Honoree name**
- **Title or position**
- **Wishing message**
- **Sign-off / footer**

Each field belongs only to the current poster. Text blocks measure themselves and shrink smoothly when a headline or message is long, so copy stays inside the frame. The fit calculation is monotonic and re-checks after Khmer webfonts finish loading, avoiding clipped diacritics.

### Style

- **Decorative style** — six styles with different layouts, portrait frames, patterns and reading orders.
- **Ornament detail** — Full, Refined or Minimal. This controls corner kbach, background pattern strength, pedestal/wreath scale and secondary flourishes independently of the style.
- **Khmer typeface** — separate Display face and Reading face selectors with a live sample.
- **Text size** — 88%–114% base scale; auto-fit still protects against overflow.
- **Show seal or logo** — toggle the mark at the foot of the poster.

### Portrait

- Upload or drag-and-drop a portrait (JPG, PNG, WebP or SVG, up to 12 MB). Large images are downscaled in the browser before use.
- **Framing** — zoom from 100% to 240% and drag the portrait directly on the poster to reposition it.
- **Seal or logo** — keep the default lotus committee seal or upload a custom logo (PNG transparency and SVG are preserved). Toggle it on or off.
- Photos, logos and text never leave the browser.

## Decorative styles

| Style | Preview | Layout and mood |
| --- | --- | --- |
| **Royal Azure** | <img src="docs/previews/azure.jpg" width="230" /> | Bright azure diamond lattice, arched gold frame, lotus pedestal, Moul name below the portrait. Inspired by the first reference. |
| **Emerald Court** | <img src="docs/previews/emerald.jpg" width="230" /> | Deep emerald silk weave, oval kbach wreath, small opening lines, gold name above the portrait. Inspired by the second reference. |
| **Ruby Crown** | <img src="docs/previews/ruby.jpg" width="230" /> | Lacquer crimson with golden sunburst, oval wreath and warm gold lettering. Festive and auspicious. |
| **Midnight Gold** | <img src="docs/previews/midnight.jpg" width="230" /> | Obsidian/charcoal with golden rays, lattice and the arched lotus pedestal. A formal evening counterpart to Royal Azure. |
| **Royal Plum** | <img src="docs/previews/plum.jpg" width="230" /> | Majestic purple with a soft sunburst, oval kbach wreath and warm gold type. |
| **Ivory Lotus** | <img src="docs/previews/ivory.jpg" width="230" /> | Warm ivory paper, bronze kbach crest, subtle halo medallion, thin bronze frame and generous white space. An editorial, gallery-style option. |

Every style uses the same content fields but arranges them differently. Switching style keeps the poster’s words, portrait, logo and typeface choices.

## Khmer typefaces

![Khmer typeface picker](docs/previews/typefaces.jpg)

**Display faces** (honoree name and the opening line in Royal Azure):

- **Moul** — classic ceremonial rounded display
- **Bayon** — bold, stately, geometric
- **Koulen** — condensed and very clear on screen
- **Angkor** — ornate and decorative
- **Noto Serif Khmer** (800) — editorial serif

**Reading faces** (headline, title, message, sign-off):

- **Noto Serif Khmer** — literary serif (default)
- **Battambang** — traditional and sturdy
- **Kantumruy Pro** — clear, modern sans
- **Hanuman** — classic bookish serif
- **Noto Sans Khmer** — clean sans-serif

Suggested pairings:

| Use | Display | Reading |
| --- | --- | --- |
| Classic ceremonial | Moul | Noto Serif Khmer |
| Clearest on screen | Koulen | Kantumruy Pro |
| Bold and traditional | Bayon | Battambang |
| Ornate and literary | Angkor | Hanuman |
| Modern editorial | Noto Serif Khmer | Noto Sans Khmer |

Font previews: [Koulen + Kantumruy Pro](docs/previews/type-koulen.jpg) · [Bayon + Battambang](docs/previews/type-bayon.jpg) · [Angkor + Hanuman](docs/previews/type-angkor.jpg) · [Noto Serif + Noto Sans](docs/previews/type-notoserif.jpg)

### Rendering clarity

Khmer clusters, subscript consonants and stacked vowels are demanding at small sizes. The builder addresses this in four ways:

1. **Hinted, full-weight text** — no geometric-precision rendering, no synthetic bold, no thin faux smoothing, and a heavier 600 weight for reading text.
2. **Less blur** — body copy uses only a crisp 1 px shadow; yellow/gold headings use a tight offset shadow rather than a wide glow.
3. **Auto-fitting** — long text shrinks in measured steps after fonts finish loading, keeping every line inside its frame.
4. **Inspection zoom** — the preview toolbar shows the real on-screen percentage. **Fit** shows the whole poster; **1:1** shows it at actual size and the stage becomes scrollable for panning. **+/−** zoom around the current centre.

## Export

The **Export PNG** button uses the selected resolution; the chevron opens the resolution menu:

| Option | Output | Good for |
| --- | --- | --- |
| Standard · 1× | 1080 × 1620 px | Messaging, quick sharing |
| High · 2× | 2160 × 3240 px | Facebook, A4 print |
| Ultra · 3× | 3240 × 4860 px | Large-format printing |

Exports are rendered from an unscaled full-size copy of the poster, with all used Khmer fonts and uploaded images embedded. Files are named like `chounpor-emerald-wedding-blessing-2026-12-30-2x.png`. Export quality is chosen independently of the open poster; filenames include the poster slug when it has Latin characters.

## Design research notes

The builder was shaped by studying how Khmer wishing and congratulatory posters are actually composed, alongside the two supplied references.

### Ceremonial grammar

Formal Khmer congratulatory posters and messages usually follow a recognizable order:

1. **Opening formula** — e.g. `សារលិខិតអបអរសាទរ` (“congratulatory message”) and `ក្នុងឱកាស...` (“on the occasion of…”).
2. **Occasion and date** — festival, appointment, wedding, award or anniversary, often with the Buddhist Era year.
3. **Honoree and title** — name with honorific (ឯកឧត្តម, លោក, លោកស្រី, កញ្ញា…) and position.
4. **Portrait** — a formal head-and-shoulders photograph in a ceremonial frame.
5. **Blessing body** — `សូមបួងសួង…`, `សូមជូនពរ…` wishes for health, happiness, success and prosperity.
6. **Sign-off and seal** — committee, family or organisation, with a circular seal or logo.

The editor fields and the three sample messages follow this structure. The two portrait layouts reflect the references: in Royal Azure the name and title sit below the portrait; in Emerald Court, Ruby Crown, Midnight Gold and Royal Plum the name sits above the oval/arch and the role opens the body below.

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

Ornament density (Full / Refined / Minimal) lets a host keep the same decorative style while reducing visual noise.

### Colour and pattern themes

The references use saturated jewel tones with gold: azure with a diamond lattice and yellow type, and deep emerald with a fine silk weave and cream type. Research into Khmer wishing-letter tools and ornament resources shows a wider ceremonial palette: royal gold, imperial navy, ruby crimson, emerald, lotus bronze, royal purple, ivory silk and obsidian with gold. The six styles cover those families, with motifs chosen per palette: diamond lattice, silk weave, sunburst, and paper/watermark.

### Sources consulted

- Supplied references `pasted-image-1.png` and `pasted-image-2.png` (Royal Azure and Emerald Court layouts).
- [Khmer Kbach & Ornament Design — Prasatt Element](https://prasattelement.net/2026/12/khmer-kbach-ornament-design.html) — kbach anatomy, crest/pedestal/halo roles, type pairing and white-space guidance.
- [Khmer Wishing Letter Studio — BayonStore](https://bayonstore.com/utilities/wishing-letter) — occasion presets, colour/theme categories, background pattern types and photo-frame workflow.
- [Khmer Frame Name Maker — Kong Rotana](https://kongrotanaofficial.github.io/page/khmer-frame-name-maker.html) — Khmer typography support, photo integration and cultural framing.
- [Khmer Kbach & Ornament Gallery — Prasatt Element](https://prasattelement.net/2026/12/khmer-kbach-ornament-design.html) and [Khmer Graphic](https://khmergraphic.com) — visual reference for gold kbach frames and ceremonial poster motifs.
- Sample ceremonial message wording from public Khmer congratulatory messages (e.g. [CCCBIC](https://cccbic.org/news-events/751/congratulatory-message-from-oknha-kith-meng-president-of-the-cambodian-chamber-of-commerce)) — used only to understand formula and register; all sample names and wording in the app are fictional.

No stock photographs are used. The default portrait is an original SVG illustration, so it is clear that it is a placeholder and safe to replace.

## Persistence, privacy and limits

- All poster instances, text, styles, fonts, framing and data-URL photos/logos are stored in `localStorage` under `chounpor-wishing-studio:v2`.
- Nothing is sent to a server. Clearing site data removes the workspace.
- Browser `localStorage` is typically about 5 MB. Many high-resolution portraits can fill it; the top bar shows **Storage full** and a toast appears if autosave fails. Delete unused posters or use smaller images if that happens.
- Up to 24 posters per workspace.
- Undo/redo history is per poster, in memory for the current session (up to 50 steps per poster). Poster content and library changes are autosaved; undo history is not persisted across a reload.
- Built and tested in current Chromium/Edge. Khmer shaping relies on browser OpenType support and bundled webfonts.

## Run locally

Requires Node.js 20+.

```bash
npm install
npm run dev      # http://127.0.0.1:5173
npm run build    # production bundle in dist/
npm run preview  # serve the production build
```

The app is a Vite + React + TypeScript project. Fonts are self-hosted under `public/fonts/` so the studio and exports work offline after the first load.

## Project structure

```text
public/
  fonts/                  self-hosted Khmer + Latin woff2 files and fonts.css
  images/sample-portrait.svg   original illustrated placeholder portrait
  favicon.svg
src/
  App.tsx                 library/editor shell, top bar, editor tabs, export flow
  components/
    PosterLibrary.tsx     management page: live poster cards and actions
    TemplateThumb.tsx     small CSS previews for the six style cards
  data/presets.ts         sample messages, style metadata, font options, defaults
  hooks/usePosterWorkspace.ts  multi-poster reducer, per-poster history, autosave, migration
  lib/
    exportPoster.ts       PNG rendering and download
    images.ts             image validation, downscaling and data-URL handling
  poster/
    PosterRenderer.tsx    Royal Azure/Midnight, Court (Emerald/Ruby/Plum), Ivory layouts
    Ornaments.tsx         vector kbach corners, crest, halo, pedestal, wreath, seals
    useFitText.ts         monotonic auto-fit measurement for Khmer text
  styles.css              app chrome, library, responsive layout, all poster styles
docs/previews/            screenshots and sample exports used in this README
```

## Credits

- **Fonts** (via Google Fonts, SIL Open Font License): Moul, Bayon, Koulen, Angkor, Noto Serif Khmer, Noto Sans Khmer, Battambang, Kantumruy Pro, Hanuman, Cormorant Garamond, DM Sans.
- **Icons**: [Lucide](https://lucide.dev) (ISC License).
- **PNG export**: [html-to-image](https://github.com/bubkoo/html-to-image) (MIT).
- **Ornaments, seals and sample portrait**: original SVG work created for this project, inspired by traditional Khmer kbach and lotus motifs.
