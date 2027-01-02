# UI design rules — stable controls and containers

These rules apply to the Choun Por editor chrome (not to the poster artwork itself).

## Rule 1 — A control must not resize when its state, label, badge or language changes

Any button, tab, toggle, segmented control, badge slot, or container that encompasses a hidden/shown element or a switchable element **must keep the same outer width and height across every state**. The container must be sized for the **largest** variant it can ever show.

This applies when:

- a tab becomes active/inactive;
- a label changes (`Export PNG` ↔ `Export PDF` ↔ `Rendering…`, `Autosave on` ↔ `Saved` ↔ `Storage full`);
- a badge appears or changes (`10`, `2×`, `A4`, `Letter`, `10×15`, `20×30`);
- the UI language changes between English and Khmer;
- an option is selected inside a segmented control or toggle group;
- an inline element is conditionally hidden or shown.

### Why

- Switching state must not move neighbouring controls or shift the user's click target.
- Spatial memory matters: a tab or toolbar button should stay where the user last saw it.
- Khmer labels are frequently longer than their English equivalents, so widths must be reserved for the longer language too.
- Tiny layout shifts are especially visible in dense toolbars and segmented controls.

### Required patterns

1. **Fixed track for tabs and segmented controls.** Give the group a fixed inline size in `rem`, and make every item share the track equally. Never let the group shrink-to-fit its content.

   ```css
   .tabs {
     width: 22rem;
     max-width: 100%;
     display: flex;
   }
   .tab {
     flex: 1 1 0;      /* equal tracks regardless of label/badge */
     min-width: 0;
   }
   ```

2. **Reserve the widest variant.** Use `min-width` sized for the longest label, badge, and language. For labels whose full set is not known at authoring time, stack a hidden sizer and the live value in the same grid cell:

   ```html
   <span class="stable-label">
     <span class="stable-label__ghost" aria-hidden="true">Longest possible variant</span>
     <span class="stable-label__value">Current label</span>
   </span>
   ```

   ```css
   .stable-label { display: inline-grid; }
   .stable-label > * { grid-area: 1 / 1; }
   .stable-label__ghost { visibility: hidden; }
   ```

3. **Never change typography metrics on the active state.** Do not switch `font-weight`, `font-size`, `letter-spacing`, or font family only for `.is-active` / `.is-selected`; those change text width and can resize shrink-to-fit containers. Use colour, background, border, shadow, or an underline instead. If bold is required, use the same weight in every state or reserve the width.

4. **Reserve badge and counter slots.** Counters and format badges (`2×`, `A4`, `10`) must live in a fixed or minimum-width slot so appearing/changing does not resize the button. Prefer short badge codes (`A4`, `A5`, `A3`, `Letter`, `10×15`, `20×30`) over long words.

5. **Equal-width options.** In a two-option switch (for example Preview / Edit) give both options the same `min-width` so labels do not shift and the pair looks balanced.

6. **Conditional content.** If an icon, badge, spinner, or secondary label can be hidden/shown inside a control, reserve its slot (fixed width, `visibility`, or grid stack) instead of letting `display: none` collapse the layout — unless the entire control intentionally switches to a different fixed-size variant.

7. **Responsive rules must keep the guarantee.** When a breakpoint hides a label or badge, the reserved `min-width` may be reduced only to the largest variant still visible at that breakpoint. Re-check every breakpoint where a variant is hidden.

8. **Verify in both languages and every state.** Measure the bounding box of the control and its neighbours before and after each switch.

### Current audit

| Element | Switchable content | Reserved by | Status |
| --- | --- | --- | --- |
| Editor tabs (`.panel .tabs` / `.tab`) | Content / Style 12 / Portrait (EN + KM), active state | Fixed panel width (408px) on desktop; equal `flex: 1 1 0`; constant `font-weight: 600`; hidden on mobile in favour of the fixed four-cell dock | Compliant |
| Mobile editor dock (`.editor-dock`) | Content / Style / Portrait / Export, EN + KM, active state | Fixed `repeat(3, minmax(0, 1fr)) minmax(0, 1.45fr)` grid; constant font weight; 52px fixed export cell with short label | Compliant |
| Language toggle (`.lang-toggle`) | `EN` / `ខ្មែរ` | `min-width: 4.5rem` (`3.8rem` ≤980, `3.4rem` ≤380) | Compliant |
| Save evidence (`.evidence`) | `Autosave on` / `Saved` / `Storage full` + time + slot count, EN + KM | `min-width: 14.5rem` desktop; mobile hides time and slot count and reserves `5.4rem` (`5rem` ≤380); hidden on the editor where the stage bar carries save state | Compliant |
| Export main button (`.export__main`) | `Export PNG` / `Export PDF` / `Rendering…` + badges `2×`, `3×`, `A4`, `A5`, `A3`, `Letter`, `10×15`, `20×30` | `min-width: 11rem` desktop; mobile dock uses a fixed grid cell, hides the badge and shows the short `Export` label | Compliant |
| Mobile sheet header (`.sheet-handle` + `.panel__mobile-head`) | Collapsed / half / full; tab title; EN + KM | Fixed 26px grabber with no duplicate chevron; fixed 34px close button; panel height intentionally snaps between measured states | Compliant |
| Playbill rail frames (`.playbill__frame`) | 24 fixed slots; filled / current / empty | Fixed 36×54px frames; current state changes border and shadow only; rail is desktop editor-only | Compliant |
| Mobile selection mode (`.library__selection-head` / `.library__bulkbar`) | `Select` / `{count} selected` / `Select all` / `Done`, EN + KM | Contextual header replaces the results row; fixed bottom action bar with equal tracks; card checkboxes and actions swap without resizing the card grid | Compliant |
| Zoom readout (`.zoom__value`) | 28% … 400% | `min-width: 44px`, `font-variant-numeric: tabular-nums` | Compliant |
| Slider readouts (`.slider-row__value`) | Percentages, px gaps, line-height | `min-width: 48px`, tabular numerals | Compliant |
| Text-size steppers (`.text-size-stepper output`) | 60% … 160% | Fixed `width: 42px`, tabular numerals | Compliant |
| Export option list (`.export-option`) | Radio selected state | Fixed-width menu; active state changes colour/radio only; becomes a full-width sheet on mobile | Compliant |
| Template / layout / pattern / border cards | Selected state | Active state changes border/shadow only | Compliant |
| Info tabs (`.info-tabs` / `.info-tab`) | Sign-off messages / Recipients, EN + KM, active state | Equal grid tracks, 38px height, constant font weight | Compliant |
| Info directory counter (`.info-directory__count`) | `1 / 24` … `24 / 24` | Minimum width with tabular numerals | Compliant |
| Info add button (`.info-toolbar .btn--primary`) | `Add sign-off` ↔ `Add recipient`, EN + KM | Reserved `10.5rem` desktop track; becomes a fixed 56px round FAB on mobile | Compliant |
| Info search (`.info-search`) | Tab-specific placeholder and optional clear button | Fixed grid track; icon stays in flow; clear button has a reserved 30px slot | Compliant |

### Anti-patterns

- `width: auto` on a button whose label can change.
- Applying `font-weight: 600` only to `.is-active`.
- A shrink-to-fit tab group inside an auto-sized grid track (`width: min(360px, 100%)` in an auto column), so the active tab's text metrics resize the whole group.
- Hiding a badge with `display: none` inside a toolbar button whose width then changes.
- Long badge text (`US Letter`, `Photo`, `Poster`) in a tight toolbar button — use short codes.
- Reserving space in English only and forgetting longer Khmer strings.

### Review checklist

- [ ] Switch every tab, toggle, segmented option, and language.
- [ ] Compare the control's and its neighbours' bounding boxes before and after each switch.
- [ ] Check the longest label in English and Khmer, plus every dynamic status (`Autosave on`, `Saved`, `Storage full`, `Rendering…`).
- [ ] Check every badge/format value (`2×`, `3×`, `A4`, `A5`, `A3`, `Letter`, `10×15`, `20×30`).
- [ ] Check at 390 px, 640 px, 980 px, 1440 px and 1920 px wide.
- [ ] Confirm no horizontal overflow in the top bar, workspace bar, or panel.
