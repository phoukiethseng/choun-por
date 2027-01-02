---
name: Choun Por
description: The cinema-billboard interface for a local-first Khmer poster studio.
colors:
  bill-paper: "#F5EAD2"
  sheet: "#FFF8E8"
  cobalt: "#173E66"
  tomato: "#D8472F"
  marquee: "#E8A72B"
  gold-soft: "#F3C96A"
  warm-black: "#1C1712"
  muted: "#6B5B48"
  rule: "#D8C6A4"
  rule-soft: "#E7DAC0"
  danger: "#B3261E"
typography:
  display:
    fontFamily: "Khand, Bayon, Kantumruy Pro, sans-serif"
    fontSize: "clamp(2.6rem, 4vw, 3.6rem)"
    fontWeight: 700
    lineHeight: 1.18
    letterSpacing: "0.01em"
  title:
    fontFamily: "Khand, Bayon, Kantumruy Pro, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.04em"
  body:
    fontFamily: "Public Sans, Kantumruy Pro, sans-serif"
    fontSize: "0.86rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Khand, Kantumruy Pro, sans-serif"
    fontSize: "0.78rem"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "0.06em"
rounded:
  sm: "6px"
  md: "10px"
  lg: "14px"
  xl: "20px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "14px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.tomato}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "42px"
    typography: "{typography.label}"
  button-primary-hover:
    backgroundColor: "#C63D27"
  button-secondary:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.cobalt}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "42px"
    typography: "{typography.label}"
  input:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.warm-black}"
    rounded: "{rounded.md}"
    padding: "9px 11px"
  poster-card:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.cobalt}"
    rounded: "{rounded.lg}"
    padding: "9px"
  playbill-frame:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.cobalt}"
    rounded: "{rounded.sm}"
    width: "36px"
    height: "54px"
  nav-rail-item-active:
    backgroundColor: "{colors.tomato}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.md}"
    padding: "10px 2px 8px"
---

# Design System: Choun Por

## Overview

**Creative North Star: "The Cinema Bill"**

Choun Por's chrome borrows the confidence of a 1960s Phnom Penh cinema bill: cream bill paper, cobalt ink, tomato-red action, marigold marquee light and warm black. The poster artwork stays the brightest thing on screen; the studio around it is flat, ruled and deliberate. The interface is built from standard controls and native patterns, never from literal film props.

The visual world lives in `src/cinema.css`, imported after the legacy chrome in `src/styles.css`; poster artwork and preset styles in `src/styles.css` are untouched. Desktop is a working studio with a cobalt side rail, a top bill line and a 24-frame Playbill rail in the editor. Phones and tablets use a mobile shell: bottom navigation, compact headers, a visible New poster action with search first, a full-screen poster editor and slide-up control sheets.

**Key Characteristics:**
- Cream and sheet-paper grounds with cobalt structure and one tomato live-state colour.
- Khand for Latin display and labels, Kantumruy Pro for Khmer, Public Sans for UI body.
- Ruled 2px borders, 10–14px corners and soft offset shadows, never hard offset blocks.
- One signature move: the 24-frame Playbill rail, shown only in the desktop editor.
- Every fact appears once per viewport; duplicate chrome is a defect.

## Colors

**The One Current-State Rule.** Tomato owns every live action and selected state; cobalt owns structure and navigation; marigold marks the current frame and attention. Do not add another accent colour.

### Primary
- **Cobalt** (`#173E66`): side rail, stage ground, panel borders, display headings and navigation icons. It is the structural ink of the studio.
- **Tomato** (`#D8472F`): primary actions, active tabs, current poster frame, live toasts and destructive emphasis. Hover deepens to `#C63D27`.

### Secondary
- **Marquee** (`#E8A72B`): current Playbill frame, small badge fills, bulb dots and focus warmth. **Gold-soft** (`#F3C96A`) is its hover tint.

### Neutral
- **Bill paper** (`#F5EAD2`): app shell, top bar, mobile navigation and modal headers' surrounding ground.
- **Sheet** (`#FFF8E8`): cards, panels, inputs and menu surfaces.
- **Warm black** (`#1C1712`): body copy and dark-on-light text.
- **Muted** (`#6B5B48`): secondary copy, metadata and placeholders.
- **Rule** (`#D8C6A4`) and **rule-soft** (`#E7DAC0`): borders, dividers and recessed controls.
- **Danger** (`#B3261E`): destructive actions and error feedback only.

## Typography

**Display / Body / Label Fonts:** Khand (with Bayon and Kantumruy Pro fallbacks) for display, headings and Latin labels; Public Sans for UI body; Kantumruy Pro for all Khmer UI text. Khand gives the condensed sign-painter voice; Public Sans keeps dense controls readable; Kantumruy Pro protects Khmer clusters and stacked vowels.

### Hierarchy
- **Display** (Khand/Bayon/Kantumruy Pro, 700, `clamp(2.6rem, 4vw, 3.6rem)`, line-height 1.18): page titles such as "Your posters" and "Info management". The mobile library omits its display title so the New poster action and search come first; Info keeps `2.6rem` on mobile.
- **Title** (Khand/Bayon/Kantumruy Pro, 600, `1.5rem`, line-height 1.2): section headings, poster names, modal titles and active control-group headers.
- **Body** (Public Sans/Kantumruy Pro, 400–600, `0.82–0.9rem`, line-height 1.45–1.55): helper copy, field text, menu items and record previews.
- **Label** (Khand/Kantumruy Pro, 600, `0.7–0.9rem`, letter-spacing 0.04–0.08em, uppercase for Latin): buttons, navigation items, rail labels, badges and metadata.

**The Khmer Headroom Rule.** Display headings use line-height 1.18 or more so Khmer ascenders, vowels and subscripts never clip. Never set a display line-height below 1.1. Khmer copy keeps its natural tracking; Latin-only labels may use uppercase and tracking.

## Layout

Desktop uses a 64px top bill line, an 84px cobalt side rail and a flexible main area. In the editor only, a 88px Playbill rail sits under the stage and panel; library, Info and Settings do not carry it. The editor workspace is a two-column grid: the cobalt stage takes the remaining width and a 408px control panel holds the Content/Style/Portrait tabs. Library cards use a responsive grid (`minmax(240px, 1fr)`) and every card fits in the first 1440×900 viewport.

At `980px` and below the shell switches to the mobile pattern: a single column with the top app bar, the page, and a bottom navigation bar. The mobile library puts the tomato **New poster** button and the **More actions** button on the first row, then the search field and a filter button. Style, format, sort and the Grid/List view toggle live in a **Filter & view** sheet opened by that button; the default mobile view is the compact list row, and Grid switches to two columns. The library title, subtitle and "Saved designs" heading are hidden on mobile so posters start near the top. Selection is a mode: a **Select** button beside the count enters it, card checkboxes appear as circles, card actions hide, the results row becomes a count with **Select all** and **Done**, and a fixed bottom action bar offers Duplicate and Delete. The editor hides bottom navigation and gives the viewport to the poster: a full-height stage, a floating zoom pill and a 66px bottom tool dock for Content, Style, Portrait and Export. Control sheets rise above the dock; the sheet header carries a grabber and one close button. The sheet starts closed when a poster opens.

**The Playbill Rule.** The 24-frame Playbill rail appears only in the desktop editor. Filled frames switch posters; open frames create a new poster; the current frame is lit with a marquee border. No other screen carries the rail.

**The Measured Sheet Rule.** On phones the poster owns the viewport. Controls open in a sheet above the tool dock, never in a persistent desktop panel; half and full heights are measured from the real workspace.

## Elevation & Depth

The studio is flat-printed with soft offset shadows for lift, not glows or hard offset blocks. Depth increases with interaction: cards lift on hover, modals and sheets cast a broad downward shadow, and the poster shell gets a dark stage shadow. Selected and current states use 2px marigold rings rather than extra depth.

**Shadow Vocabulary**
- **Control lift** (`0 5px 12px -8px rgba(23, 62, 102, 0.55)`): primary buttons, compact cards, toast and small popovers.
- **Card lift** (`0 12px 26px -16px rgba(23, 62, 102, 0.55)`): poster cards, record cards and editor surfaces.
- **Modal/sheet** (`0 24px 44px -18px rgba(28, 23, 18, 0.55)`): menus, dialogs and mobile sheets.
- **Stage** (`0 24px 44px -20px rgba(8, 20, 35, 0.8), 0 0 0 1px rgba(232, 167, 43, 0.55)`): the poster shell on the cobalt stage.

## Shapes

Corners are firm but friendly: 6px on small swatches and Playbill frames, 10px on inputs, chips and buttons, 14px on cards, menus and panels, 20px on mobile sheets and dialogs, and full pills for language, version and count badges. Borders are 1.5–2px in cobalt or rule; the top bar and Playbill rail use 3–4px cobalt/marquee rules. The marquee bulb line is a 4px dotted strip at the top of the shell and a dotted top edge on the current poster card.

**The Hard Step Rule.** Interface state changes use a 90ms two-frame step (`steps(2, end)`); sheet height and entry use a 180ms step. Reduced-motion turns these off.

## Components

**Buttons.** Standard rectangular controls with a 2px cobalt border and 12px corners. Primary is tomato with sheet text; secondary is sheet with cobalt text; ghost is transparent; danger is deep red. Labels use Khand/Kantumruy Pro at 1.05rem, uppercase for Latin. Hover shifts to gold-soft for secondary and `#C63D27` for primary; active nudges 1px and drops the shadow. Disabled uses 50% opacity and no shadow.

**Inputs and selects.** Sheet ground, 1.5px rule border, 10px corners, 9–11px padding. Focus uses a cobalt border plus a 3px marigold halo. Custom selects open a sheet menu with a cobalt border and soft shadow; options show a cobalt selected row with marigold check.

**Navigation.** Desktop side rail: cobalt ground, stacked icon-and-label buttons, active item tomato with a marigold border. Mobile bottom navigation: cream ground with a 3px cobalt top rule, four equal items; active item tomato text on a marigold tint with a tomato top indicator. The editor swaps the bottom navigation for the four-cell tool dock; the export cell uses the short "Export" label.

**Poster cards.** Sheet cards with a 2px cobalt border, 14px corners, 9px padding, a live poster thumbnail and a title/meta/action body. Current card: tomato border, marigold ring, marquee dots and a "Now showing" badge. Selected card: marigold ring. On phones the default list view turns cards into a 104px-thumbnail row; the Grid view in the Filter & view sheet switches to two columns of vertical cards. The mobile library header is removed entirely: the action row, search and filter button are the first things under the top bar. In mobile selection mode the card actions and rename pencil hide, checkboxes appear as 26px circles in the top-right corner, and the bottom action bar sits above the navigation bar; leaving selection mode restores the normal card actions and removes the checkboxes.

**Selection header and action bar.** On mobile, the normal results row shows "Showing n of m" with a **Select** text button. In selection mode it becomes a contextual header: count or "Select posters" on the left, **Select all** / **Deselect all** and **Done** on the right. When at least one poster is selected, a fixed bottom bar above the navigation bar holds equal **Duplicate selected** and **Delete selected** buttons. Desktop keeps inline checkboxes, the results-row select-all checkbox and the sticky bulk bar.

**Playbill rail (signature).** Cobalt rail with a 4px marigold top rule, a label ("Playbill · n filled · n open"), 24 fixed 36×54 frames and a right-hand count. Filled frames render live poster thumbnails; open frames are numbered and create a poster on click; the current frame has a 2px marigold border, marigold bulbs and a soft halo. Only the desktop editor shows it.

**Control groups and sheets.** Content, Style and Portrait open as accordion groups inside the panel; the active group has a cobalt header, tomato icon tile and marigold count. On mobile the same groups live inside the sheet body; the sheet header shows the active tab title and one close button, with no duplicate chevron.

**Top bar and evidence.** The top bar holds the brand and actions only. Outside the editor it carries the save evidence line (`Saved · time · n of 24 slots`); inside the editor save state lives in the stage bar, so the top bar drops the evidence line. The top bar never repeats the poster identity that the stage bar already shows.

## Do's and Don'ts

### Do:
- **Do** keep `src/cinema.css` as the UI override layer and leave poster artwork styles in `src/styles.css` untouched.
- **Do** verify the main task in Khmer and English at desktop and mobile widths, including keyboard focus, long text, and empty states.
- **Do** keep one current-state colour (tomato) and use cobalt for structure, marigold for current/attention.
- **Do** keep display line-height at 1.18+ and test Khmer headings for clipping.
- **Do** keep the Playbill rail in the desktop editor only and keep the save evidence and poster identity in one place per viewport.
- **Do** follow the [stable-controls rules](docs/ui-design-rules.md) so changing a status, tab, or language does not shift neighbouring controls.
- **Do** keep decorative Khmer poster artwork and fonts when reviewing the poster canvas. Use the [artwork provenance notes](docs/poster-artwork-provenance.md) when changing them.

### Don't:
- **Don't** duplicate chrome facts across the top bar, stage bar and page body (no repeated save state, poster identity or page title).
- **Don't** add hard offset shadows, glass blur, gradient text or extra accent colours to the chrome.
- **Don't** put desktop panels, toolbars, inline filter rows or a Playbill rail on the phone library; use bottom navigation, the New poster action, the search field, the Filter & view sheet and the editor tool dock.
- **Don't** introduce a separate UI font, palette or control style without a project-wide reason.
- **Don't** let decorative treatments compete with the poster artwork.
