# Poster motion — animation analysis and preview implementation

**Status:** Preview animation and animated GIF export implemented.

---

## 1. What can be animated

The poster is a layered composition. The safest animations use **transform** and **opacity** only, because they do not change layout or trigger the Khmer auto-fit measurement loop.

| Layer / element | What can move | Implementation | Risk / note |
| --- | --- | --- | --- |
| Background glow (`.az-glow`, `.court-glow`, `.iv-glow`, `.bl-glow`) | Soft opacity breathing | CSS opacity, alternate loop | Safe; subtle only |
| Background pattern (`.poster-pattern-motion` wrapper) | **Ceremonial/Festive:** fade + scale pop-in, then hold; **Gentle:** slow drift + scale + slight rotation | CSS transform/opacity on the wrapper, preserving configured pattern strength on `.poster-pattern-layer` | Safe; SVG patterns can be rasterized later for GIF frames |
| Light sheen (`.poster-motion-sheen`) | Diagonal light sweep across the poster | Translating gradient overlay, `screen` blend | Safe; kept below the text layer and at low opacity |
| Outer frame (`.poster-frame`, `.bl-frame`) | Light/sheen, glow pulse; future draw-on | Sheen overlay now; SVG stroke-dash animation later | Safe; frame geometry must not animate |
| SVG borders (`.poster-frame-motion`) | Gentle pulse/scale; Ceremonial/Festive reveal | CSS transform/opacity on a wrapper | Safe; user border opacity stays on the SVG; geometry does not move |
| Configurable ornaments (`.poster-ornament`) | Gentle twinkle; Ceremonial/Festive reveal | CSS individual `scale`/opacity | Safe; parent preserves configured ornament opacity; inline mirroring is untouched |
| Legacy corners (`.az-corner`, `.court-corner`, `.iv-corner`, `.bl-corner`) | Gentle twinkle | CSS individual `scale`/opacity | Safe; scale origin center; preserve ivory sepia filter |
| Crest and halo (`.composition-crest`, `.iv-halo`) | Crest float/reveal; halo glow | CSS transform/opacity/filter | Safe |
| Portrait frame and pedestal/wreath (`.composition-portrait`, `.composition-frame`, `.az-pedestal`, `.oval-wreath`) | Pedestal/wreath twinkle and reveal; portrait pop-in/float | CSS individual `scale`/transform/opacity | Safe; transforms do not affect layout height or auto-fit |
| Portrait photo (`.poster-photo-motion`) | **Gentle:** slow Ken Burns zoom/float; Ceremonial/Festive keep the photo still inside the popping frame | CSS transform on a wrapper around `.poster-photo` | Safe; wrapper multiplies with the user's inline zoom/pan transform without overriding it |
| Text blocks (`.composition-text--*`) | Staggered fade reveal | CSS opacity only, per-role delay | Safe; avoid transforms on scaled Khmer text because Chromium can composite clipped glyph bands |
| Divider (`.composition-divider`) | Opacity pulse | CSS opacity | Safe |
| Seal / logo (`.composition-seal`) | Gentle scale pulse | CSS transform | Safe; do not rotate official seals |
| Boxed sign-off (`.composition-signature-motion`) | Gentle breathing scale; Ceremonial/Festive reveal | CSS transform on a wrapper | Safe; footer text keeps its own opacity-only reveal |
| Layout / type metrics | — | **Do not animate** | Would trigger fit recalculation, reflow and possible Khmer shaping jitter |
| Text filters / heavy blur | — | **Avoid** | Blur and strong glow hurt Khmer cluster legibility |

---

## 2. Implemented preview motion

### Presets

| Preset | Behaviour |
| --- | --- |
| **Still** | No motion. Static poster. |
| **Gentle** | Ambient only: pattern drift, portrait Ken Burns + float, frame breathing, glow/sheen, and independent twinkle/glow for borders, ornaments, crests, halos, pedestals, wreaths, dividers, seals and the boxed sign-off. No text reveal. |
| **Ceremonial** | Staggered reveal: pattern → border/ornaments/layout decorations → portrait → fading text lines, with soft glow/sheen. No drifting. |
| **Festive** | Faster pop-up reveal with stronger sheen and the same decorative-element choreography. No drifting. |

### Controls

- **Motion style** picker in the editor **Style → Motion** section.
- **Motion speed** slider: 0.75× (slow) to 1.50× (lively).
- **Pause / Play** button in the stage bar next to zoom controls.
- Motion is saved per poster (`motion`, `motionSpeed`) and included in project backup.
- `prefers-reduced-motion: reduce` starts the preview paused; the user can press Play.

### Safety rules

- Animations are applied only when the editor preview passes `animated` to `PosterRenderer`.
- Corner kbach mirroring uses inline `scaleX`/`scaleY` transforms; their twinkle animates the individual `scale` property and opacity instead of `transform`, so each corner keeps its correct orientation. The same applies to all configurable ornament families.
- Border opacity stays on the SVG while `.poster-frame-motion` animates; ornament opacity stays on `.poster-ornaments` while each corner SVG animates. User decoration settings therefore remain effective during preview and GIF capture.
- **Library thumbnails, recipe previews and batch render nodes never receive the `is-animated` class**. The hidden still-export node also stays static except during a GIF capture, so PNG/JPG/WebP/PDF exports remain perfectly still.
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
- `src/lib/exportGif.ts` — deterministic timeline seeking, shared-palette GIF encoding, progress and cancellation.

---

## 3. Animated GIF export

The export menu includes a **GIF** tab alongside PNG, JPG and WebP. It uses the poster's saved motion preset and speed; choosing **Still** disables GIF export until a motion style is selected.

### Capture and encoding

1. The hidden export poster temporarily receives `is-animated` and `is-gif-export`. The latter also opts out of the global reduced-motion override for the duration of capture.
2. After fonts, images and text fitting settle, `element.getAnimations({ subtree: true })` collects the CSS animations. Each is paused and sought with `currentTime = frameTime`, producing a deterministic timeline instead of capturing live wall-clock time.
3. Frames are rendered through the existing `html-to-image` canvas pipeline at **540 px wide and 12 fps**. Ceremonial uses a 7-second base loop; Gentle and Festive use 6 seconds. Motion speed scales the duration.
4. A fully revealed middle frame supplies one shared 256-color palette for the whole animation, preventing palette pulsing. `gifenc` is lazy-loaded only when GIF export starts.
5. Encoding is chunked between animation frames so the progress UI can paint. The export panel shows percentage progress and a cancel button, and reminds the user to keep the tab open.
6. Cleanup always cancels the temporary animations and restores the export node's original classes, including after cancellation or failure.

PNG, JPG, WebP and PDF exports continue to use the static render path. MP4/WebM remains a possible later addition for Reels/TikTok uploads.
