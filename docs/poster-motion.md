# Poster motion — animation analysis and preview implementation

**Status:** Preview animation implemented. Animated export (GIF) is intentionally deferred.

---

## 1. What can be animated

The poster is a layered composition. The safest animations use **transform** and **opacity** only, because they do not change layout or trigger the Khmer auto-fit measurement loop.

| Layer / element | What can move | Implementation | Risk / note |
| --- | --- | --- | --- |
| Background glow (`.az-glow`, `.court-glow`, `.iv-glow`, `.bl-glow`) | Soft opacity breathing | CSS opacity, alternate loop | Safe; subtle only |
| Background pattern (`.poster-pattern-motion` wrapper) | **Ceremonial/Festive:** fade + scale pop-in, then hold; **Gentle:** slow drift + scale + slight rotation | CSS transform/opacity on the wrapper, preserving configured pattern strength on `.poster-pattern-layer` | Safe; SVG patterns can be rasterized later for GIF frames |
| Light sheen (`.poster-motion-sheen`) | Diagonal light sweep across the poster | Translating gradient overlay, `screen` blend | Safe; kept below the text layer and at low opacity |
| Outer frame (`.poster-frame`, `.bl-frame`) | Light/sheen, glow pulse; future draw-on | Sheen overlay now; SVG stroke-dash animation later | Safe; frame geometry must not animate |
| Kbach corners (`.az-corner`, `.court-corner`, `.iv-corner`, `.bl-corner`) | Gentle twinkle: opacity + tiny scale | CSS transform/opacity | Safe; scale origin center; preserve ivory sepia filter |
| Crest and halo (`.composition-crest`, `.iv-halo`) | Soft float / glow | CSS transform/opacity | Safe |
| Portrait frame and pedestal/wreath (`.composition-portrait`, `.composition-frame`) | **Ceremonial/Festive:** fade + pop-in (scale/rise) timed with the text; **Gentle:** slow float + breathing scale | CSS transform/opacity | Safe; transforms do not affect layout height or auto-fit |
| Portrait photo (`.poster-photo-motion`) | **Gentle:** slow Ken Burns zoom/float; Ceremonial/Festive keep the photo still inside the popping frame | CSS transform on a wrapper around `.poster-photo` | Safe; wrapper multiplies with the user's inline zoom/pan transform without overriding it |
| Text blocks (`.composition-text--*`) | Staggered reveal: fade + rise | CSS opacity + translateY, per-role delay | Safe; do not animate font-size, line-height or letter-spacing |
| Divider (`.composition-divider`) | Opacity pulse | CSS opacity | Safe |
| Seal / logo (`.composition-seal`) | Gentle scale pulse | CSS transform | Safe; do not rotate official seals |
| Layout / type metrics | — | **Do not animate** | Would trigger fit recalculation, reflow and possible Khmer shaping jitter |
| Text filters / heavy blur | — | **Avoid** | Blur and strong glow hurt Khmer cluster legibility |

---

## 2. Implemented preview motion

### Presets

| Preset | Behaviour |
| --- | --- |
| **Still** | No motion. Static poster. |
| **Gentle** | Ambient only: pattern drift, portrait Ken Burns + float, frame breathing, glow pulse and slow sheen. No text reveal. |
| **Ceremonial** | Staggered pop-up reveal: background pattern → portrait → text lines in hierarchy order, with soft glow/sheen and ornament twinkle. No drifting. |
| **Festive** | Faster pop-up reveal with stronger sheen and twinkling kbach corners. No drifting. |

### Controls

- **Motion style** picker in the editor **Style → Motion** section.
- **Motion speed** slider: 0.75× (slow) to 1.50× (lively).
- **Pause / Play** button in the stage bar next to zoom controls.
- Motion is saved per poster (`motion`, `motionSpeed`) and included in project backup.
- `prefers-reduced-motion: reduce` starts the preview paused; the user can press Play.

### Safety rules

- Animations are applied only when the editor preview passes `animated` to `PosterRenderer`.
- Corner kbach mirroring uses inline `scaleX`/`scaleY` transforms; their twinkle animates the individual `scale` property and opacity instead of `transform`, so each corner keeps its correct orientation.
- **Library thumbnails, recipe previews, batch render nodes and export nodes never receive the `is-animated` class**, so PNG/JPG/WebP/PDF exports stay perfectly still.
- Pause removes the animations entirely rather than freezing mid-reveal, so text is always visible while paused.
- No animation changes layout, text content, font size or fit measurement.
- All motion is CSS keyframes; no JavaScript frame loop is running in preview.

### Files

- `src/data/presets.ts` — `MotionId`, `MOTIONS`, `MOTION_IDS`, default `motion: 'ceremonial'`, `motionSpeed: 1`.
- `src/hooks/usePosterWorkspace.ts` — sanitises motion fields for old and new saves.
- `src/poster/PosterRenderer.tsx` — `animated` / `paused` props, sheen layer, `data-motion`, `--motion-unit` speed variable.
- `src/App.tsx` — Motion section, speed slider, stage pause/play button, passes preview-only props.
- `src/styles.css` — preview-only keyframes and motion control styles.
- `src/lib/i18n.tsx` — Khmer/English motion labels and hints.

---

## 3. What animated export will need later

Nothing in the preview implementation blocks export, but export needs a deterministic timeline rather than live CSS time:

1. Add a timeline/seek layer: use Web Animations API (`element.getAnimations()`) to pause every animation and set `currentTime = frameTime` for each sampled frame.
2. Render frames at 12–15 fps for 5–7 seconds in a Web Worker or chunked main-thread loop, using the existing `renderPosterToCanvas` pipeline at a reduced GIF resolution (e.g. 540–720 px wide).
3. Encode GIF locally with palette optimization/dithering so gold gradients and Khmer edges survive; keep still PNG/WebP export as fallback.
4. Add progress/cancel and warn that the tab must stay open.
5. Keep MP4/WebM as a possible later addition for Reels/TikTok uploads.

For now, exports remain still images and PDFs as requested.
