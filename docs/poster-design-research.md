# Poster design research — reference review

Research date: 31 December 2026. Status: Moonlit Mekong and Coral Paper approved and implemented.

## Implementation result

The first two recommended directions are available in the Style picker, with independently selectable River ripples and Petal margins patterns. Water Festival and Thank-you Quick Start include the new recipes. See [artwork provenance](poster-artwork-provenance.md).

![Moonlit Mekong and Coral Paper live previews](previews/original-theme-review.png)

Validation: production TypeScript/Vite build passed; default-copy fit checks passed for both themes across four layouts and four artboard formats (32 cases); both print previews rendered successfully to 1080 × 1620 PNG canvases. PDF output and exhaustive long-copy combinations were not separately tested in this round.

## Scope and method

This round studies visual design for Choun Por, rather than repeating the product-feature comparisons in the earlier market reports. Two web searches found 20 Behance projects. All 20 are linked below; four project artworks were opened and visually inspected. Search-discovered projects are explicitly distinguished from inspected artwork. This is a qualitative design sample, not evidence of market share, sales or audience preferences.

Searches: “Behance Khmer new year wishing poster design congratulations Cambodia” and “Cambodia Pchum Ben Water Festival poster design Behance”.

Existing assets inspected: `docs/previews/azure.jpg` and `docs/previews/ivory.jpg`, plus the README's existing design-system inventory. These saved previews may differ from the current application.

## Existing asset assessment

- **Royal Azure:** strong ceremonial identity, centred portrait and prominent gold frame. The dense lattice, pedestal, corner ornaments and gold lettering compete for attention. Refine with quieter texture behind copy, less brilliant body-adjacent ornament and a clearer priority between portrait frame and corner decoration.
- **Ivory Lotus:** already offers a useful quieter direction: paper ground, dark green reading text, bronze accents and generous space. Extend this light-palette family with distinct motifs rather than merely recolouring the gold-heavy recipe.
- **Opportunity:** add seasonal atmosphere and varied pattern scale while retaining readable Khmer text, independent palette/pattern controls and portrait-led wishing compositions.

## Four visually studied references

### R01 — Pchum Ben Festival

**Creator:** Chhem Chhoem. **Published:** 12 October 2023.

[View original project](https://www.behance.net/gallery/182012011/-Pchum-Ben-Festival)

![R01 — reference artwork by Chhem Chhoem](https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/214d7a182012011.65261492371e0.png)

**Observed:** pale blue sky and paper-like surface; oversized coral Khmer heading; black reading copy; illustrated pagoda architecture, bunting and lotus pond concentrated toward the sides and bottom. Commercial products appear in the scene.

**Design lesson:** an occasion can feel recognisably festive without a metallic frame. Large environmental shapes at the perimeter preserve a relatively quiet reading area.

**Proposed adaptation:** “Coral Paper” palette with dark ink, warm off-white and restrained coral; original petal/leaf linework near the edges. Use real Khmer fonts for editable headings. The reference's illustrated scene and custom lettering are not reusable app assets.

### R02 — Wishing for Khmer New Year 2026

**Creator:** Khon Sokkhay [SK]. **Published:** 1 April 2026.

[View original project](https://www.behance.net/gallery/246813713/Wishing-For-Khmer-New-Year-2026-Poster-by-Sokkhay)

![R02 — reference artwork by Khon Sokkhay](https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/1aa32d246813713.69d9ecab14829.jpg)

**Observed:** cyan sky, greenery, palms, colourful festive ornaments and a gold headline. A large white rounded panel contains long multilingual wishes; branding occupies the footer.

**Design lesson:** separate high-energy occasion decoration from long-form reading copy. The white panel does more for readability than adding text shadows.

**Proposed adaptation:** “Celadon Celebration” palette and an optional quiet central field, with sparse original pennant or petal accents at the perimeter. Preserve portrait and honoree hierarchy; the reference itself is message-led.

### R03 — 2025 Cambodia Water Festival

**Creator:** Som Panha / Panha Design. **Published:** 6 November 2025.

[View original project](https://www.behance.net/gallery/237862109/2025-Cambodia-Water-Festival-Poster-Design-by-PD)

![R03 — reference artwork by Panha Design](https://mir-s3-cdn-cf.behance.net/project_modules/hd_webp/dfc652237862109.6909895aefcde.jpg)

**Observed:** navy night sky, teal water, white headline, gold focal decoration and repeated fine white wave lines. A strongly centred decorated boat/emblem composition dominates the lower half.

**Design lesson:** horizontal wave rhythm is a meaningful alternative to diamond lattices. Cool grounds plus restrained warm accents can support a formal festival treatment.

**Proposed adaptation:** “Moonlit Mekong” palette with a new original “River Ripples” pattern, stronger near the bottom and quiet behind text. Retain the user's portrait/logo as the focal point rather than reproducing the illustrated boat or emblem.

### R04 — Water Festival Khmer Poster / Lucky Burger

**Creators:** concept and sketch by Phun Navi; graphic design and drawing by Nouch Sopheaktra. **Published:** 4 November 2024.

[View original project](https://www.behance.net/gallery/211680023/Water-Festival-Khmer-Poster)

![R04 — reference artwork by Phun Navi and Nouch Sopheaktra](https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/10eff9211680023.67282bcf2189e.jpg)

**Observed:** bright turquoise water, oversized white Khmer headline, distant softened architecture and a playful illustrated boat with branded food characters. Broad water marks create movement.

**Design lesson:** separate the headline zone from the main image zone; use broad, low-detail background marks instead of uniformly dense ornament.

**Proposed adaptation:** “River Daylight” palette, simplified flowing bands and strong dark reading text on pale regions. This playful commercial treatment is more suitable for casual festival greetings than official appointments.

## Recommended design directions for approval

Colours below are proposed original tokens, not sampled source colours.

| Direction | Proposed palette | New pattern | Best fit | References |
| --- | --- | --- | --- | --- |
| **Moonlit Mekong — first priority** | Navy `#102C46`, teal `#165963`, pearl `#F4F0DF`, champagne `#D5B779` | River Ripples: fine horizontal curves, bottom-weighted | Water Festival, formal evening wishes | R03 |
| **Coral Paper — first priority** | Paper `#FFF7EB`, ink `#293C39`, coral `#B7493D`, sand `#D9BE91` | Petal Margins: sparse botanical curves framing a quiet centre | Thank-you, birthday, seasonal greetings | R01 |
| **Celadon Celebration** | Celadon `#E3F0E8`, forest `#193F38`, antique gold `#A57A39`, ivory `#FFFCF3` | Festive Canopy: small peripheral pennants and dotted arcs | Khmer New Year, community celebrations | R02 |
| **River Daylight** | Mist `#E6F8FA`, deep teal `#134853`, turquoise `#21AFC1`, amber `#D49A3A` | Flowing Bands: broad curves with low visual density | Informal Water Festival and social cards | R04 |

### Refinement work proposed alongside the additions

1. Reduce pattern prominence directly behind long wishes and honoree text; retain stronger detail at margins.
2. Establish ornament hierarchy: one dominant frame or crest, with quieter corners and separators.
3. Add distinct light-background recipes with dark reading text.
4. Keep new motifs as original SVG geometry, colourable by any theme and controlled by pattern strength.
5. Review short and long Khmer copy in all four artboard formats; check portrait framing, stacked marks, text contrast and PNG/PDF output.

The central reading panel and edge-weighted patterns may need renderer support beyond new colour tokens. Assess that during implementation.

## Complete discovery register

Every project returned by the two searches is recorded here. “Discovered” means title/creator metadata appeared in search results; its visual design has **not** been assessed. “Studied” means the specific artwork shown above was inspected, not necessarily every image in that project.

| ID | Project / credited creator | Review status |
| --- | --- | --- |
| R01 | [Pchum Ben Festival — Chhem Chhoem](https://www.behance.net/gallery/182012011/-Pchum-Ben-Festival) | Studied |
| R02 | [Wishing for Khmer New Year 2026 — Khon Sokkhay](https://www.behance.net/gallery/246813713/Wishing-For-Khmer-New-Year-2026-Poster-by-Sokkhay) | Studied |
| R03 | [2025 Cambodia Water Festival — Panha Design](https://www.behance.net/gallery/237862109/2025-Cambodia-Water-Festival-Poster-Design-by-PD) | Studied |
| R04 | [Water Festival Khmer Poster — Phun Navi / Nouch Sopheaktra](https://www.behance.net/gallery/211680023/Water-Festival-Khmer-Poster) | Studied |
| R05 | [New Year 2026 Wishing Poster — Khon Sokkhay](https://www.behance.net/gallery/241333787/New-Year-2026-Wishing-Poster) | Discovered |
| R06 | [Happy New Year 2026 — Design with Panha](https://www.behance.net/gallery/241323857/Happy-New-Year-2026) | Discovered |
| R07 | [Khmer New Year 2026 — Thaksuya](https://www.behance.net/gallery/246529387/-2026-Khmer-New-Year-2026) | Discovered |
| R08 | [Happy New Year 2026 Poster — Nouch Sopheaktra](https://www.behance.net/gallery/241342959/Happy-New-Year-2026-Poster) | Discovered |
| R09 | [Khmer New Year Poster 2026 — Computer Design](https://www.behance.net/gallery/247642437/Khmer-New-Year-Poster-2026) | Discovered |
| R10 | [Happy Khmer New Year 2026 — LY PICH Designer](https://www.behance.net/gallery/247211445/Happy-khmer-new-year-2026) | Discovered |
| R11 | [Khmer New Year Poster — Nim Vannchhai](https://www.behance.net/gallery/247357459/Khmer-new-year-poster) | Discovered |
| R12 | [Kampong Speu Sangkranta Poster — NARONG GRAPHIC / Phuong Bunnarong](https://www.behance.net/gallery/178830279/Kampong-Speu-Sangkranta-Poster) | Discovered |
| R13 | [Khmer New Year 2026 — Tongheng Bun](https://www.behance.net/gallery/246545789/Khmer-New-Year-2026) | Discovered |
| R14 | [Cambodia Water Festival Poster Design (2020) — Panha Design](https://www.behance.net/gallery/107028831/Cambodia-Water-Festival-Poster-Design) | Discovered |
| R15 | [Cambodia Water Festival Poster Design (2023) — Sem Samboon](https://www.behance.net/gallery/183914709/Cambodia-Water-Festival-Poster-Design) | Discovered |
| R16 | [2024 Cambodia Water Festival Celebration — Panha Design](https://www.behance.net/gallery/212312605/2024-Cambodia-Water-Festival-Celebration-Poster-by-PD) | Discovered |
| R17 | [Cambodia Water Festival 2017 — Nai Monyoudom](https://www.behance.net/gallery/58361045/Cambodia-Water-Festival-2017) | Discovered |
| R18 | [Cambodia Water Festival 2024 — Rin 2.0 / Phang Dorin](https://www.behance.net/gallery/212406907/Cambodia-water-festival-2024(-)) | Discovered |
| R19 | [Cambodia Water Festival — Brown Guy](https://www.behance.net/gallery/121009423/Cambodia-Water-Festival) | Discovered |
| R20 | [Khmer Water Festival — Thaksuya](https://www.behance.net/gallery/212378303/Khmer-Water-Festival) | Discovered |

## Review decision

Please choose the directions to develop, or identify reference IDs you want studied more closely. Recommended starting pair: **Moonlit Mekong + Coral Paper**, because they add contrasting dark and light treatments and genuinely different pattern structures.

Reference images are externally hosted, attributed review material; their availability depends on the source. New application artwork should be original and follow the approved design principles.
