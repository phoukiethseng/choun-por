# Preset curation

Presets are curated in `src/data/presets.ts` and rendered from one registry so the editor, Quick Start gallery, library thumbnails and exports stay in sync.

## Current inventory

| Layer | Count | Where |
| --- | --- | --- |
| Layouts | 4 (`arch`, `oval`, `editorial`, `circle`) | `LAYOUTS` |
| Decorative styles | 12 | `TEMPLATES` + `DECORATIVE_STYLE_DEFAULTS` |
| Occasions / copy packs | 14 | `SAMPLE_CONTENT` |
| Occasion × style recipes | 168 (14 × 12) | `RECIPES` + `OCCASION_STYLE_ORDER` |

## Style presets

Each decorative style bundles palette, pattern, frame/ornament, portrait shape and decoration, display/reading typefaces, a modular-scale ratio shift, and curated typography/spacing defaults:

| Style | Display / Reading | Portrait | Ratio shift | Text scale | Line height | Block / recipient gap | Shadow | Text shadow |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Royal Azure | Moul / Kantumruy Pro | Arch + pedestal | +0.005 | 1.00 | 1.75 | 14 / 6 | 0.35 | no |
| Emerald Court | Preahvihear / Noto Sans Khmer | Oval + laurel | 0 | 0.99 | 1.72 | 16 / 8 | 0.32 | no |
| Emerald Blessing | Moul / Kantumruy Pro | Circle + wreath | −0.005 | 0.98 | 1.70 | 15 / 7 | 0.30 | no |
| Ruby Crown | Bayon / Kantumruy Pro | Oval + crown | +0.010 | 1.01 | 1.74 | 14 / 6 | 0.42 | yes |
| Midnight Gold | Moul / Kantumruy Pro | Arch + pedestal | 0 | 1.00 | 1.72 | 15 / 7 | 0.45 | no |
| Royal Plum | Angkor / Noto Sans Khmer | Oval + crown | −0.005 | 0.99 | 1.74 | 15 / 7 | 0.34 | no |
| Ivory Lotus | Noto Serif Khmer / Noto Sans Khmer | Oval + laurel | −0.020 | 0.96 | 1.68 | 18 / 8 | 0.16 | no |
| Saffron Dawn | Bayon / Kantumruy Pro | Circle + wreath | +0.005 | 1.00 | 1.72 | 14 / 6 | 0.34 | no |
| Peacock Teal | Kdam Thmor Pro / Noto Sans Khmer | Oval + sunburst | −0.005 | 0.99 | 1.74 | 15 / 7 | 0.34 | no |
| Rose Quartz | Freehand / Kantumruy Pro | Arch + crown | 0 | 0.99 | 1.76 | 15 / 7 | 0.28 | no |
| Moonlit Mekong | Moul / Kantumruy Pro | Circle + sunburst | −0.005 | 0.97 | 1.70 | 16 / 8 | 0.24 | no |
| Coral Paper | Noto Serif Khmer / Noto Sans Khmer | Oval + laurel | −0.015 | 0.97 | 1.70 | 17 / 8 | 0.20 | no |

Choosing a decorative style in **Style** or applying a recipe from **Quick Start** now applies these typography/spacing defaults along with the visual style. Every value stays editable afterwards.

## Occasion recipe ordering

`OCCASION_STYLE_ORDER` ranks all 12 styles for each of the 14 occasions. The first three are the preferred pairings shown first in Quick Start; the rest remain available below. The full 168 recipe combinations are generated from that order.

## Typography scale model

Reading faces in the curated style presets are sans-serif only (Kantumruy Pro and Noto Sans Khmer); the serif reading faces remain available in the manual picker.

- Base size: `TYPE_BASE_EM = 30`
- Layout ratio: arch 1.125, oval 1.11, editorial 1.13, circle 1.115
- Style shift: `TEMPLATES[style].typeRatioShift` (see table above)
- Effective ratio: layout ratio + style shift
- Role multiplier: `ratio ^ step × BASE_ROLE_SCALE[role]`
- Steps: opening 0, headline +2, address 0, name +4, role +1, message 0, sign-off −1
- `BASE_ROLE_SCALE`: opening 1.30, headline 1.00, address 1.15, name 1.00, role 1.00, message 1.00, footer 0.95

### Open curation decision

At the default ratio (1.125) the calibrated base makes the opening line (1.30) slightly larger than the occasion headline (1.266), and the address (1.15) larger than the role (1.125). This is the current calibrated look and was left unchanged in the first pass; the next curation step should decide whether to:

1. keep the calibrated ceremonial look, or
2. lower opening/address base multipliers (for example opening 1.10, address 1.00) so the hierarchy reads name → headline → role → opening → message → address → sign-off.

Per-layout step maps are also currently identical; they can diverge once the base hierarchy is settled.

## Next steps

- Add per-recipe overrides on top of style defaults (for example a tighter condolence line height or a larger headline for graduation).
- Visually QA the top three recipes for each occasion at all four artboard formats.
- Decide the base role hierarchy above, then update `BASE_ROLE_SCALE` and the user guide together.
