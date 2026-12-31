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
| Editor tabs (`.tabs` / `.tab`) | Content / Style 10 / Portrait (EN + KM), active state | Fixed-width panel track (`width: auto` inside the fixed-width panel, 366 px on mobile); equal `flex: 1 1 0`; constant `font-weight: 600` | Compliant |
| Language toggle (`.lang-toggle`) | `EN` / `ខ្មែរ` | `min-width: 4.5rem` (`3.25rem` ≤640, `3rem` ≤360 where the icon is hidden) | Compliant |
| Save status (`.save-state`) | `Autosave on` / `Saved` / `Storage full` / Khmer strings | `min-width: 7.25rem`, `flex: none` | Compliant |
| Export main button (`.export__main`) | `Export PNG` / `Export PDF` / `Rendering…` + badges `2×`, `3×`, `A4`, `A5`, `A3`, `Letter`, `10×15`, `20×30` | `min-width: 12.5rem`; `9.75rem` ≤640; `6.5rem` ≤560 (badge hidden); `2.5rem` ≤430 (label hidden) | Compliant |
| Mobile control sheet handle (`.sheet-handle`) | Collapsed / half / full, EN + KM | Fixed full-width 26px handle; chevron icon slot reserved; panel height intentionally snaps between measured states | Compliant |
| Zoom readout (`.zoom__value`) | 28% … 400% | `min-width: 46px`, `font-variant-numeric: tabular-nums` | Compliant |
| Slider readouts (`.slider-row__value`) | Percentages, px gaps, line-height | `min-width: 44px`, tabular numerals | Compliant |
| Text-size steppers (`.text-size-stepper output`) | 60% … 160% | Fixed `width: 38px`, tabular numerals | Compliant |
| Export option list (`.export-option`) | Radio selected state | Fixed-width menu; active state changes colour/radio only | Compliant |
| Template / layout / pattern / border cards | Selected state | Active state changes border/background/shadow only | Compliant |
| Sample message chips | Selected state | Active state changes colour only | Compliant |
| Info tabs (`.info-tabs` / `.info-tab`) | Sign-off messages / Recipients, EN + KM, active state, counts | Fixed 2-column grid (`width: min(640px, 100%)`), equal `flex` tracks, constant `font-weight: 600`, fixed-size count slots | Compliant |
| Info panel counter (`.info-panel__count`) | `1 / 24` … `24 / 24` | `min-width: 4rem`, `flex: none`, tabular numerals | Compliant |
| Info add button (`.info-panel__head .btn`) | `Add sign-off` ↔ `Add recipient`, EN + KM | `min-width: 10.5rem`; full-width ≤560 | Compliant |
| Recipient portrait action (`.info-portrait__upload`) | Choose photo / Change photo / Uploading… | Full-width label with fixed `height: 36px` | Compliant |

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
