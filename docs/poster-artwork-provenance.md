# Moonlit Mekong and Coral Paper — artwork provenance

Created for Choun Por, 31 December 2026.

## New material

- `RiverRipples` in `src/poster/Ornaments.tsx`: original programmatic Bézier curves with independently chosen coordinates, spacing, widths and opacity. Thirteen lower-edge curves and seven paired upper-edge curves leave the reading centre quiet.
- `PetalMargins` in the same file: original seed-petal paths, branching curves and dots, positioned along two opposing margins. No image tracing or source SVG extraction.
- `mekong` and `coral` theme tokens in `src/styles.css`: independently chosen palettes and gradients.
- Theme metadata, thumbnail styling and pattern descriptions are newly authored.

## Relationship to research

The reference register is in `poster-design-research.md`. The general ideas carried forward are cool night colours, warm paper, horizontal water rhythms, botanical margins and clear reading areas. No downloaded artwork, photographs, custom lettering, boat illustration, pagoda illustration, logos or emblems from those projects are included in the application. The new compositions use the existing Choun Por layout system and ornaments.

The research document links attributed third-party images for review; these are not bundled into the poster renderer or export assets.

## Additional ornament families

`OrnamentCorner` adds four independently authored vector families:

- **Lotus fans:** five rotated seed-petal curves, nested corner rules and pearl dots.
- **Botanical sprigs:** a curved branching stem, paired leaf outlines and seed clusters.
- **River scrolls:** four nested curved corner rules, two spiral terminals and droplets.
- **Stepped diamonds:** orthogonal stepped rules with interlocking diamond outlines and small inlays.

Each is a separate selectable border treatment, mirrored into four corners and recoloured from the active theme. These are newly written SVG paths and procedural repetitions, not traced source illustrations. Existing portrait wreaths and other legacy ornaments remain separate components.

Validation: 64 default-copy combinations (four families × four layouts × four artboards) passed fit/corner-presence checks; each family rendered to a 1080 × 1620 PNG canvas. Production build passed.

![Four original ornament families](previews/ornament-families.png)

## Redesigned sample portrait

`public/images/sample-portrait.svg` was redrawn as an original fictional Khmer professional: warm ivory studio backdrop, soft circular halo, refined facial proportions, neatly swept dark hair, navy tailoring, folded red tie and subtle rim lighting. It contains no photograph, traced reference, real person's likeness or externally sourced artwork. The file path and 600 × 800 viewBox are unchanged; existing saves, circular clips and arched frames continue to work. The service-worker cache version was bumped so installed clients receive the updated illustration.

![Redesigned portrait in circular and arched layouts](previews/redesigned-sample-portrait.png)

## Independent border and ornament controls

Border style is now independent from ornament choice. Border inset/gap/thickness/opacity and ornament size/margin/opacity/placement are persisted per poster and brand kit. Content padding adjusts the safe reading area and triggers text re-fit. Legacy combined `border` values migrate to `border: frame` plus the matching ornament; new `ornament` values take precedence.

![Custom border, ornament and padding settings](previews/decoration-settings.png)

Validation: TypeScript/Vite production build passed. Legacy/default/new normalization cases passed. Live-app slider updates changed the SVG frame inset/thickness, ornament size/margin and composition padding; changing corner placement preserved every option's dimensions. PNG rendering passed for default, custom and border-free designs.

## Existing dependencies

Fonts, sample portrait, seal and legacy ornaments retain their existing provenance and licences; this change does not establish ownership of pre-existing material. Font notices are in `public/THIRD_PARTY_NOTICES.txt` and `public/fonts/OFL-*.txt`.

This records the independent creation process, not a legal clearance or a guarantee about all possible third-party rights.
