import { memo } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import {
  ARTBOARDS,
  BORDERS,
  DEFAULT_TEXT_SIZES,
  LAYOUTS,
  TEMPLATES,
  TEXT_ROLE_FIELDS,
  formatHonoreeName,
  TYPE_BASE_EM,
  modularTypeScale,
  orderBlocks,
  decorationGeometry,
  defaultPortraitDecorForShape,
  isPortraitDecorCompatible,
  resolvedBorderInset,
  resolvedOrnamentMargin,
  type BorderId,
  type PosterState,
  type TextOrderId as TextRoleId,
} from '../data/presets';
import {
  AzureLattice,
  DefaultSeal,
  EmeraldWeave,
  EmeraldWreath,
  KbachCorner,
  KbachCrest,
  KbachDivider,
  KbachHalo,
  LotusPedestal,
  PaperGrain,
  PeacockStars,
  PortraitCrown,
  PortraitLaurel,
  PortraitSunburst,
  RoseArches,
  RiverRipples,
  PetalMargins,
  OrnamentCorner,
  isOrnamentFamily,
  RubySunburst,
  SaffronBloom,
} from './Ornaments';
import { useFitText } from './useFitText';

export const POSTER_WIDTH = 1080;
export const POSTER_HEIGHT = 1620;

export function artboardFor(poster: Pick<PosterState, 'format'>) {
  return ARTBOARDS[poster.format] ?? ARTBOARDS.print;
}

// SVG presentation attributes must contain literal colors: html-to-image does
// not resolve CSS custom properties inside serialized SVG attributes.
export const FRAME_ACCENTS: Record<PosterState['template'], string> = {
  azure: '#ffe04a',
  emerald: '#edc570',
  'emerald-blessing': '#dfce8c',
  ruby: '#f5ce78',
  midnight: '#f0ca76',
  plum: '#f1ca7c',
  ivory: '#97632b',
  saffron: '#fff0b0',
  peacock: '#f2c3a0',
  rose: '#f6d9b0',
  mekong: '#d5b779',
  coral: '#b7493d',
};

const PATTERN_COLORS: Record<PosterState['template'], { a: string; b: string }> = {
  azure: { a: '#A9E9FF', b: '#B8EDFF' },
  emerald: { a: '#7FD9C0', b: '#E8C77E' },
  'emerald-blessing': { a: '#9FE0CE', b: '#DFCE8C' },
  ruby: { a: '#FFD88A', b: '#FFE8B0' },
  midnight: { a: '#F0C46A', b: '#FFE8B0' },
  plum: { a: '#E3C4F2', b: '#EBC574' },
  ivory: { a: '#7A562C', b: '#7A562C' },
  saffron: { a: '#FFE3A0', b: '#FFF1BE' },
  peacock: { a: '#9BE0D4', b: '#D6F2E8' },
  rose: { a: '#F4C6C1', b: '#FFE1D6' },
  mekong: { a: '#79B9BA', b: '#D5B779' },
  coral: { a: '#B7493D', b: '#9C8055' },
};

interface TemplateProps {
  poster: PosterState;
  interactive?: boolean;
  onPhotoPointerDown?: (event: ReactPointerEvent<HTMLDivElement>) => void;
  logoUrl: string | null;
  /** Preview-only motion. Exports and library thumbnails omit this. */
  animated?: boolean;
  paused?: boolean;
  /** Defer the first fit measurement to the next frame (thumbnails/exports). */
  deferFit?: boolean;
}

function layoutStyle(poster: PosterState): CSSProperties {
  const strength = poster.shadowStrength ?? 0.35;
  const ink = poster.template === 'ivory' ? '51, 35, 18' : '0, 0, 0';
  const roles = Object.keys(DEFAULT_TEXT_SIZES) as TextRoleId[];
  const layoutMeta = LAYOUTS[poster.layout];
  const themeMeta = TEMPLATES[poster.template];
  // One modular scale per poster: layout ratio plus a small theme shift. Every
  // role is a whole-number step on that scale, so hierarchy stays geometric.
  const ratio = layoutMeta.ratio + (themeMeta?.typeRatioShift ?? 0);
  const typeScale = modularTypeScale(layoutMeta.steps, ratio);
  const artboard = artboardFor(poster);
  const borderInset = resolvedBorderInset(poster);
  const ornamentMargin = resolvedOrnamentMargin(poster);
  // Follow the decoration sliders, but keep a clearance inside the actual
  // innermost border line so content can never cross the frame.
  const layoutGeometry = decorationGeometry(poster.layout, poster.ornament);
  const borderActive = Boolean(BORDERS[poster.border]?.features.frame);
  const ornamentActive = poster.ornament !== 'none';
  const contentShiftX = (borderActive ? borderInset.x : 0)
    + (ornamentActive ? ornamentMargin.x : 0)
    - layoutGeometry.inset
    - layoutGeometry.margin;
  const contentShiftY = (borderActive ? borderInset.y : 0)
    + (ornamentActive ? ornamentMargin.y : 0)
    - layoutGeometry.inset
    - layoutGeometry.margin;
  const frameGeometry = borderFrameGeometry(poster);
  const lastBorderLine = frameGeometry.lines[frameGeometry.lines.length - 1];
  const borderEdgeX = lastBorderLine
    ? lastBorderLine.insetX + lastBorderLine.width / 2
    : 0;
  const borderEdgeY = lastBorderLine
    ? lastBorderLine.insetY + lastBorderLine.width / 2
    : 0;
  const contentSafeX = lastBorderLine ? borderEdgeX + 12 : 24;
  const contentSafeY = lastBorderLine ? borderEdgeY + 12 : 24;
  return {
    '--poster-w': `${artboard.width}px`,
    '--poster-h': `${artboard.height}px`,
    '--motion-unit': `${1 / Math.max(0.5, poster.motionSpeed ?? 1)}s`,
    '--portrait-size': poster.portraitSize ?? 1,
    '--portrait-decor-scale': poster.portraitDecorSize ?? 1,
    '--portrait-decor-x': `${poster.portraitDecorX ?? 0}px`,
    '--portrait-decor-y': `${poster.portraitDecorY ?? 0}px`,
    '--portrait-decor-opacity': poster.portraitDecorOpacity ?? 1,
    '--block-gap': `${poster.blockGap ?? 14}px`,
    '--recipient-gap': `${poster.recipientGap ?? 6}px`,
    '--copy-line-height': poster.lineHeight ?? 1.75,
    '--content-pad-x': `${poster.contentPaddingX ?? 0}px`,
    '--outer-width-default': `${poster.border === 'single' ? 2.6 : 0}px`,
    '--content-pad-y': `${poster.contentPaddingY ?? 0}px`,
    '--border-width-scale': poster.borderWidth,
    '--border-inset': `${borderInset.x}px`,
    '--border-inset-x': `${borderInset.x}px`,
    '--border-inset-y': `${borderInset.y}px`,
    '--border-gap': `${poster.borderGap ?? decorationGeometry(poster.layout, 'kbach').gap}px`,
    '--content-shift-x': `${contentShiftX}px`,
    '--content-shift-y': `${contentShiftY}px`,
    '--content-safe-x': `${contentSafeX}px`,
    '--content-safe-y': `${contentSafeY}px`,
    '--type-base': TYPE_BASE_EM,
    '--type-ratio': ratio,
    ...Object.fromEntries(
      roles.map((role) => [`--type-mult-${role}`, typeScale[role]]),
    ),
    ...Object.fromEntries(
      roles.map((role) => [
        `--text-size-${role}`,
        poster.textSizes?.[role] ?? DEFAULT_TEXT_SIZES[role],
      ]),
    ),
    '--fx-depth': strength > 0
      ? `drop-shadow(0 ${4 + 14 * strength}px ${3 + 13 * strength}px rgba(${ink}, ${0.55 * strength}))`
      : 'none',
    // Em-based so the shadow scales with each role's type size (small body copy
    // gets a tight shadow, large display names get a proportionally deeper one).
    '--fx-text': poster.textShadow && strength > 0
      ? [
          `0 ${(0.04 + 0.06 * strength).toFixed(3)}em ${(0.02 + 0.04 * strength).toFixed(3)}em rgba(${ink}, ${(0.55 + 0.3 * strength).toFixed(2)})`,
          `0 ${(0.08 + 0.12 * strength).toFixed(3)}em ${(0.06 + 0.12 * strength).toFixed(3)}em rgba(${ink}, ${(0.25 + 0.35 * strength).toFixed(2)})`,
        ].join(', ')
      : 'none',
  } as CSSProperties;
}

/* ------------------------------------------------------------------ */
/*  Background pattern layer — independent of layout and theme palette */
/* ------------------------------------------------------------------ */

function PatternLayer({ poster }: { poster: PosterState }) {
  if (poster.pattern === 'none') return null;
  const palette = PATTERN_COLORS[poster.template];
  const themeMeta = TEMPLATES[poster.template];
  const opacity = Math.max(0, Math.min(1, poster.patternStrength * (themeMeta.patternOpacity ?? 1)));
  if (opacity <= 0) return null;

  const parts: ReactNode[] = [];
  const add = (key: string, node: ReactNode, base: number) => {
    parts.push(
      <div key={key} className="poster-pattern-part" style={{ opacity: base }}>
        {node}
      </div>,
    );
  };

  switch (poster.pattern) {
    case 'lattice':
      add('lattice', <AzureLattice colorA={palette.a} colorB={palette.b} />, 0.9);
      break;
    case 'weave':
      add('weave', <EmeraldWeave colorA={palette.a} colorB={palette.b} />, 0.85);
      break;
    case 'sunburst':
      add('sunburst', <RubySunburst colorA={palette.a} colorB={palette.b} ringColor={palette.b} />, 1);
      break;
    case 'weave-sunburst':
      add('weave', <EmeraldWeave colorA={palette.a} colorB={palette.b} />, 0.85);
      add('sunburst', <RubySunburst colorA={palette.a} colorB={palette.b} ringColor={palette.b} />, 0.7);
      break;
    case 'lattice-sunburst':
      add('lattice', <AzureLattice colorA={palette.a} colorB={palette.b} />, 0.9);
      add('sunburst', <RubySunburst colorA={palette.a} colorB={palette.b} ringColor={palette.b} />, 0.62);
      break;
    case 'paper':
      add('paper', <PaperGrain color={palette.a} />, 0.5);
      break;
    case 'saffron-bloom':
      add('bloom', <SaffronBloom colorA={palette.a} colorB={palette.b} />, 0.34);
      break;
    case 'peacock-stars':
      add('stars', <PeacockStars colorA={palette.a} colorB={palette.b} />, 0.34);
      break;
    case 'rose-arches':
      add('arches', <RoseArches colorA={palette.a} colorB={palette.b} />, 0.34);
      break;
    case 'river-ripples':
      add('ripples', <RiverRipples colorA={palette.a} colorB={palette.b} />, 1);
      break;
    case 'petal-margins':
      add('petals', <PetalMargins colorA={palette.a} colorB={palette.b} />, 1);
      break;
    default:
      break;
  }

  return (
    <div className="poster-pattern-motion" aria-hidden="true">
      <div className="poster-pattern-layer" style={{ opacity }}>
        {parts}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Frame + kbach border layer                                         */
/* ------------------------------------------------------------------ */

function roundedFramePath(left: number, top: number, right: number, bottom: number, radius: number) {
  const r = Math.max(0, Math.min(radius, (right - left) / 2, (bottom - top) / 2));
  if (r === 0) return `M${left} ${top} H${right} V${bottom} H${left} Z`;
  return [
    `M${left} ${top}`,
    `H${right - r}`,
    `Q${right} ${top} ${right} ${top + r}`,
    `V${bottom - r}`,
    `Q${right} ${bottom} ${right - r} ${bottom}`,
    `H${left + r}`,
    `Q${left} ${bottom} ${left} ${bottom - r}`,
    `V${top + r}`,
    `Q${left} ${top} ${left + r} ${top}`,
    'Z',
  ].join(' ');
}

export function circleFramePath(width: number, height: number) {
  const r = Math.min(52, width * 0.05, height * 0.04);
  return roundedFramePath(100, 48, width - 100, height - 48, r);
}

export type FrameStroke = 'solid' | 'dashed' | 'dotted';

export function frameStyleFor(border: BorderId): { lines: number; stroke: FrameStroke } {
  if (border === 'triple') return { lines: 3, stroke: 'solid' };
  if (border === 'dashed') return { lines: 1, stroke: 'dashed' };
  if (border === 'dotted') return { lines: 1, stroke: 'dotted' };
  if (border === 'single') return { lines: 1, stroke: 'solid' };
  if (border === 'none' || border === 'corners') return { lines: 0, stroke: 'solid' };
  return { lines: 2, stroke: 'solid' };
}

export function frameDashSpec(stroke: FrameStroke, borderWidth: number): { dash: number[]; cap: 'butt' | 'round' } {
  if (stroke === 'dashed') return { dash: [16 * borderWidth, 10 * borderWidth], cap: 'butt' };
  if (stroke === 'dotted') return { dash: [0.01, 8 * borderWidth], cap: 'round' };
  return { dash: [], cap: 'butt' };
}

export function borderFrameGeometry(poster: Pick<PosterState, 'layout' | 'border' | 'borderInset' | 'borderInsetX' | 'borderInsetY' | 'borderGap' | 'borderWidth'>) {
  const original = decorationGeometry(poster.layout, 'kbach');
  const inset = resolvedBorderInset(poster);
  const gap = poster.borderGap ?? original.gap;
  const outerWidth = (poster.layout === 'arch' ? 3.5
    : poster.layout === 'editorial' ? 2.4
      : poster.layout === 'circle' ? 3 : 2.6) * poster.borderWidth;
  const innerWidth = (poster.layout === 'editorial' ? 1
    : poster.layout === 'circle' ? 2 : 1.3) * poster.borderWidth;
  const style = frameStyleFor(poster.border);
  const lines = Array.from({ length: style.lines }, (_, index) => ({
    insetX: inset.x + index * gap,
    insetY: inset.y + index * gap,
    width: index === 0 ? outerWidth : innerWidth,
    opacity: index === 0 ? 1 : 0.76,
  }));
  return {
    outer: inset.x,
    outerX: inset.x,
    outerY: inset.y,
    inner: inset.x + gap,
    outerWidth,
    innerWidth,
    gap,
    style,
    lines,
  };
}

export function circleFrameGeometry(
  width: number,
  height: number,
  insetX: number,
  insetY: number,
  gap: number,
  lineCount = 2,
) {
  const r = Math.min(52, width * 0.05, height * 0.04);
  const baseX = insetX;
  const baseY = insetY;
  const paths = Array.from({ length: Math.max(1, lineCount) }, (_, index) => {
    const dx = baseX + index * gap;
    const dy = baseY + index * gap;
    return roundedFramePath(
      dx,
      dy,
      width - dx,
      height - dy,
      Math.max(0, r - index * gap),
    );
  });
  return { outer: paths[0], inner: paths[1] ?? paths[0], paths };
}

function PosterFrame({ poster }: { poster: PosterState }) {
  const { layout, template } = poster;
  const accent = FRAME_ACCENTS[template];
  const { width, height } = artboardFor(poster);
  const geometry = borderFrameGeometry(poster);
  const dash = frameDashSpec(geometry.style.stroke, poster.borderWidth);
  const dashProps = {
    strokeDasharray: dash.dash.length ? dash.dash.join(' ') : undefined,
    strokeLinecap: dash.cap,
  };
  if (layout === 'circle') {
    const firstLine = geometry.lines[0];
    const paths = circleFrameGeometry(
      width,
      height,
      firstLine?.insetX ?? geometry.outerX,
      firstLine?.insetY ?? geometry.outerY,
      geometry.gap,
      geometry.lines.length,
    ).paths;
    return (
      <svg className="bl-frame" viewBox={`0 0 ${width} ${height}`} aria-hidden="true" opacity={poster.borderOpacity}>
        <g fill="none" stroke={accent} {...dashProps}>
          {geometry.lines.map((line, index) => (
            <path
              key={index}
              d={paths[index]}
              strokeWidth={line.width}
              strokeOpacity={line.opacity === 1 ? undefined : line.opacity}
            />
          ))}
        </g>
      </svg>
    );
  }

  // Paint the border as SVG rather than relying on cloned CSS borders. This
  // keeps every rule intact when html-to-image serializes the export poster.
  return (
    <svg className="poster-frame" viewBox={`0 0 ${width} ${height}`} aria-hidden="true" opacity={poster.borderOpacity}>
      <g fill="none" stroke={accent} {...dashProps}>
        {geometry.lines.map((line, index) => (
          <rect
            key={index}
            x={line.insetX + line.width / 2}
            y={line.insetY + line.width / 2}
            width={width - (line.insetX * 2 + line.width)}
            height={height - (line.insetY * 2 + line.width)}
            strokeWidth={line.width}
            strokeOpacity={line.opacity === 1 ? undefined : line.opacity}
          />
        ))}
      </g>
    </svg>
  );
}

function BackgroundImpl({ poster }: { poster: PosterState }) {
  const { layout, template } = poster;
  const family = layout === 'arch' ? 'az' : layout === 'editorial' ? 'iv' : layout === 'circle' ? 'bl' : 'court';
  const tone = template === 'ivory' || template === 'coral' ? 'bronze' : 'gold';
  const geometry = decorationGeometry(layout, poster.ornament);
  const size = (poster.ornamentSize ?? 1) * geometry.size;
  const margin = resolvedOrnamentMargin(poster);
  const corners = [
    { key: 'tl', h: 'left', v: 'top', flipX: false, flipY: false },
    { key: 'tr', h: 'right', v: 'top', flipX: true, flipY: false },
    { key: 'bl', h: 'left', v: 'bottom', flipX: false, flipY: true },
    { key: 'br', h: 'right', v: 'bottom', flipX: true, flipY: true },
  ] as const;
  const visibleCorners = corners.filter(({ key }) => poster.ornamentPlacement === 'all'
    || (poster.ornamentPlacement === 'top' && key.startsWith('t'))
    || (poster.ornamentPlacement === 'bottom' && key.startsWith('b'))
    || (poster.ornamentPlacement === 'diagonal' && (key === 'tl' || key === 'br')));
  return (
    <>
      <div className="composition-background" />
      <PatternLayer poster={poster} />
      <div className="poster-motion-sheen" aria-hidden="true" />
      {layout === 'editorial' ? <KbachHalo tone={tone} className="iv-halo" /> : null}
      <div className={`${family}-glow`} />
      {BORDERS[poster.border]?.features.frame ? <div className="poster-frame-motion"><PosterFrame poster={poster} /></div> : null}
      {poster.ornament !== 'none' ? (
        <div className={`poster-ornaments ornament-${poster.ornament}`} aria-hidden="true" style={{ opacity: poster.ornamentOpacity }}>
          {visibleCorners.map(({ key, h, v, flipX, flipY }) => {
            const props = { className: `poster-ornament poster-ornament--${key}`, flipX, flipY };
            const style = {
              width: `${size}px`,
              height: `${size}px`,
              ...(h === 'right' ? { right: `${margin.x}px` } : { left: `${margin.x}px` }),
              ...(v === 'bottom' ? { bottom: `${margin.y}px` } : { top: `${margin.y}px` }),
            };
            return isOrnamentFamily(poster.ornament)
              ? <OrnamentCorner key={key} family={poster.ornament} color={FRAME_ACCENTS[template]} {...props} style={style} />
              : <KbachCorner key={key} tone={tone} {...props} style={style} />;
          })}
        </div>
      ) : null}
    </>
  );
}

/**
 * The decorative layers only depend on palette, pattern, frame and ornament
 * settings. Text/portrait edits change the poster object on every keystroke,
 * so compare those decoration fields instead of the object identity to avoid
 * re-rendering the (large) SVG/pattern tree while typing.
 */
const Background = memo(BackgroundImpl, (prev, next) => {
  const a = prev.poster;
  const b = next.poster;
  return a.layout === b.layout &&
    a.template === b.template &&
    a.pattern === b.pattern &&
    a.patternStrength === b.patternStrength &&
    a.border === b.border &&
    a.borderWidth === b.borderWidth &&
    a.borderInset === b.borderInset &&
    a.borderInsetX === b.borderInsetX &&
    a.borderInsetY === b.borderInsetY &&
    a.borderGap === b.borderGap &&
    a.borderOpacity === b.borderOpacity &&
    a.ornament === b.ornament &&
    a.ornamentSize === b.ornamentSize &&
    a.ornamentOpacity === b.ornamentOpacity &&
    a.ornamentPlacement === b.ornamentPlacement &&
    a.ornamentMargin === b.ornamentMargin &&
    a.ornamentMarginX === b.ornamentMarginX &&
    a.ornamentMarginY === b.ornamentMarginY;
});

function PortraitImpl({ poster, interactive, onPhotoPointerDown }: TemplateProps) {
  const image = (
    <div className="poster-photo-motion">
      <img
        className="poster-photo"
        src={poster.photo}
        alt=""
        draggable={false}
        style={{ transform: `translate(${poster.photoX}%, ${poster.photoY}%) scale(${poster.photoZoom})` }}
      />
    </div>
  );
  const pointer = interactive ? onPhotoPointerDown : undefined;
  const active = interactive ? 'is-interactive' : '';
  const tone = poster.template === 'ivory' || poster.template === 'coral' ? 'bronze' : 'gold';
  const shape = poster.portraitShape;
  const decor = isPortraitDecorCompatible(shape, poster.portraitDecor)
    ? poster.portraitDecor
    : defaultPortraitDecorForShape(shape);
  return (
    <div
      className="composition-portrait"
      data-portrait-shape={shape}
      data-portrait-decor={decor}
    >
      <div className={`composition-frame composition-frame--${shape}`}>
        <div className={`portrait-ring ${active}`} onPointerDown={pointer}>
          <div className="portrait-clip">
            {image}
            <div className="portrait-shade" />
          </div>
        </div>
        {decor !== 'none' ? (
          <div className={`portrait-decor-layer portrait-decor-layer--${decor}`}>
            {decor === 'sunburst' ? <PortraitSunburst tone={tone} className="portrait-decor" /> : null}
            {decor === 'pedestal' ? <LotusPedestal className="portrait-decor" /> : null}
            {decor === 'wreath' ? <EmeraldWreath tone={tone} className="portrait-decor" circular={shape === 'circle'} /> : null}
            {decor === 'laurel' ? <PortraitLaurel tone={tone} className="portrait-decor" /> : null}
            {decor === 'crown' ? <PortraitCrown tone={tone} className="portrait-decor" /> : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

const Portrait = memo(PortraitImpl, (prev, next) => {
  const a = prev.poster;
  const b = next.poster;
  return a.photo === b.photo &&
    a.photoX === b.photoX &&
    a.photoY === b.photoY &&
    a.photoZoom === b.photoZoom &&
    a.portraitShape === b.portraitShape &&
    a.portraitDecor === b.portraitDecor &&
    a.template === b.template &&
    prev.interactive === next.interactive &&
    prev.onPhotoPointerDown === next.onPhotoPointerDown;
});

function Text({ role, children }: { role: TextRoleId; children: string }) {
  if (!children.trim()) return null;
  return <div className={`composition-text composition-text--${role}`} data-text-role={role}>{children}</div>;
}

function SignatureImpl({ poster, logoUrl }: TemplateProps) {
  const showFooter = !poster.hiddenTextRoles.includes('footer');
  if ((!poster.footer.trim() || !showFooter) && !poster.showLogo) return null;
  const variant = poster.template === 'ivory' || poster.template === 'emerald-blessing' || poster.template === 'coral'
    ? 'emerald'
    : poster.template === 'mekong' ? 'midnight' : poster.template;
  return (
    <div className="composition-signature-motion">
      <div className="composition-signature">
        {showFooter ? <Text role="footer">{poster.footer}</Text> : null}
        {poster.showLogo ? (
          logoUrl
            ? <div className="poster-logo composition-seal"><img src={logoUrl} alt="" draggable={false} /></div>
            : <DefaultSeal variant={variant} className="composition-seal" />
        ) : null}
      </div>
    </div>
  );
}

const Signature = memo(SignatureImpl, (prev, next) => (
  prev.poster.footer === next.poster.footer &&
  prev.poster.showLogo === next.poster.showLogo &&
  prev.poster.hiddenTextRoles.includes('footer') === next.poster.hiddenTextRoles.includes('footer') &&
  prev.poster.template === next.poster.template &&
  prev.logoUrl === next.logoUrl
));

function PosterRendererImpl(props: TemplateProps) {
  const { poster } = props;
  const { layout, template, format } = poster;
  const artboard = artboardFor(poster);
  const honoreeName = formatHonoreeName(poster.title, poster.name);
  // Individual controls shape the type ramp. One final fit protects the whole
  // composition proportionally when the chosen sizes/gaps cannot all fit.
  const typography = useFitText([
    poster.kicker, poster.headline, poster.salutation, honoreeName, poster.role,
    poster.message, poster.footer, poster.textScale, poster.displayFont,
    poster.bodyFont, poster.portraitSize, poster.portraitShape, poster.portraitDecor,
    poster.portraitDecorSize, poster.portraitDecorX, poster.portraitDecorY, poster.portraitDecorOpacity,
    poster.showLogo, poster.hiddenTextRoles, layout, template, format,
    poster.textSizes, poster.textOrder, poster.blockGap, poster.recipientGap, poster.lineHeight,
    poster.contentPaddingX, poster.contentPaddingY,
    poster.border, poster.ornament, poster.borderInset, poster.borderInsetX, poster.borderInsetY,
    poster.borderWidth, poster.borderGap,
    poster.ornamentMargin, poster.ornamentMarginX, poster.ornamentMarginY,
  ], 0.45, format === 'story' ? 1.1 : format === 'print' ? 1 : format === 'feed' ? 0.98 : 0.92, Boolean(props.deferFit));
  const family = layout === 'arch' ? (template === 'midnight' ? 'midnight' : 'azure')
    : layout === 'editorial' ? 'ivory'
      : layout === 'circle' ? 'emerald-blessing'
        : (template === 'ruby' || template === 'plum' ? template : 'emerald');
  const portraitDecor = isPortraitDecorCompatible(poster.portraitShape, poster.portraitDecor)
    ? poster.portraitDecor
    : defaultPortraitDecorForShape(poster.portraitShape);

  const hiddenRoles = poster.hiddenTextRoles ?? [];
  const text = (role: TextRoleId) => {
    if (hiddenRoles.includes(role)) return null;
    return (
      <Text key={role} role={role}>
        {role === 'name' ? honoreeName : poster[TEXT_ROLE_FIELDS[role]]}
      </Text>
    );
  };

  const headerOrder: TextRoleId[] = ['opening', 'headline'];
  const honoreeOrder: TextRoleId[] = layout === 'oval' ? ['address', 'name'] : ['address', 'name', 'role'];
  const bodyOrder: TextRoleId[] = layout === 'oval' ? ['role', 'message'] : ['message'];

  const honoree = (
    <div className="composition-group">
      {orderBlocks(poster.textOrder, honoreeOrder).map(text)}
    </div>
  );
  const body = (
    <div className="composition-group">
      {orderBlocks(poster.textOrder, bodyOrder).map(text)}
    </div>
  );
  const portrait = <Portrait {...props} />;

  return (
    <div
      className={`poster poster--${family} poster--flow ${props.animated ? 'is-animated' : ''} ${props.paused ? 'is-motion-paused' : ''}`.trim()}
      style={layoutStyle(poster)}
      lang="km"
      data-template={template}
      data-theme={template}
      data-layout={layout}
      data-portrait-shape={poster.portraitShape}
      data-portrait-decor={portraitDecor}
      data-format={format}
      data-motion={poster.motion}
      data-width={artboard.width}
      data-height={artboard.height}
      data-pattern={poster.pattern}
      data-border={poster.border}
      data-ornament={poster.ornament}
      data-display={poster.displayFont}
      data-body={poster.bodyFont}
      data-type-fit={typography.fit}
    >
      <Background poster={poster} />
      <div
        className="poster-composition post-fit"
        ref={typography.outerRef}
        style={{ fontSize: `${typography.fit * poster.textScale}px` }}
      >
        <div className="post-fit__inner composition-stack" ref={typography.innerRef}>
          {layout === 'arch' || layout === 'oval'
            ? orderBlocks(poster.textOrder, headerOrder).map(text)
            : text('opening')}
          {layout === 'editorial' ? <KbachCrest tone={template === 'ivory' || template === 'coral' ? 'bronze' : 'gold'} className="composition-crest" /> : null}
          {layout === 'editorial' ? text('headline') : null}
          {layout === 'arch' ? portrait : null}
          {honoree}
          {layout !== 'arch' ? portrait : null}
          {layout === 'circle' && poster.headline.trim() ? (
            <div className="composition-occasion">{text('headline')}</div>
          ) : null}
          {body}
          {layout !== 'arch' && layout !== 'circle' ? <KbachDivider className="composition-divider" /> : null}
          <Signature {...props} />
        </div>
      </div>
    </div>
  );
}

export const PosterRenderer = memo(PosterRendererImpl);
