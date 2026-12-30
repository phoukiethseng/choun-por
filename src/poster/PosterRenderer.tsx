import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import {
  ARTBOARDS,
  BORDERS,
  DEFAULT_TEXT_SIZES,
  LAYOUTS,
  TEMPLATES,
  TEXT_ROLE_FIELDS,
  TYPE_BASE_EM,
  modularTypeScale,
  orderBlocks,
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
  RoseArches,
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
};

interface TemplateProps {
  poster: PosterState;
  interactive?: boolean;
  onPhotoPointerDown?: (event: ReactPointerEvent<HTMLDivElement>) => void;
  logoUrl: string | null;
  /** Preview-only motion. Exports and library thumbnails omit this. */
  animated?: boolean;
  paused?: boolean;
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
  return {
    '--poster-w': `${artboard.width}px`,
    '--poster-h': `${artboard.height}px`,
    '--motion-unit': `${1 / Math.max(0.5, poster.motionSpeed ?? 1)}s`,
    '--portrait-size': poster.portraitSize ?? 1,
    '--block-gap': `${poster.blockGap ?? 14}px`,
    '--recipient-gap': `${poster.recipientGap ?? 6}px`,
    '--copy-line-height': poster.lineHeight ?? 1.75,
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

export function circleFramePath(width: number, height: number) {
  const r = Math.min(52, width * 0.05, height * 0.04);
  const inset = 48;
  const left = 100;
  const right = width - 100;
  const top = inset;
  const bottom = height - inset;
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

function PosterFrame({ poster }: { poster: PosterState }) {
  const { layout, template } = poster;
  const accent = FRAME_ACCENTS[template];
  const { width, height } = artboardFor(poster);
  if (layout === 'circle') {
    return (
      <svg className="bl-frame" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
        <g fill="none" stroke={accent} strokeWidth="3">
          <path d={circleFramePath(width, height)} />
          <path d={`M64 66 H${width - 64} V${height - 66} H64 Z`} strokeOpacity=".75" />
        </g>
      </svg>
    );
  }

  // Paint the border as SVG rather than relying on cloned CSS borders. This
  // keeps both rules intact when html-to-image serializes the export poster.
  const [outer, inner, outerWidth, innerWidth] = layout === 'arch'
    ? [30, 45, 3.5, 1.3]
    : layout === 'editorial'
      ? [28, 41, 2.4, 1]
      : [24, 37, 2.6, 1];
  return (
    <svg className="poster-frame" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <rect
        x={outer + outerWidth / 2}
        y={outer + outerWidth / 2}
        width={width - (outer * 2 + outerWidth)}
        height={height - (outer * 2 + outerWidth)}
        fill="none"
        stroke={accent}
        strokeWidth={outerWidth}
      />
      <rect
        x={inner + innerWidth / 2}
        y={inner + innerWidth / 2}
        width={width - (inner * 2 + innerWidth)}
        height={height - (inner * 2 + innerWidth)}
        fill="none"
        stroke={accent}
        strokeWidth={innerWidth}
        strokeOpacity=".76"
      />
    </svg>
  );
}

function Background({ poster }: { poster: PosterState }) {
  const { layout, template } = poster;
  const family = layout === 'arch' ? 'az' : layout === 'editorial' ? 'iv' : layout === 'circle' ? 'bl' : 'court';
  const tone = template === 'ivory' ? 'bronze' : 'gold';
  const border = BORDERS[poster.border];
  return (
    <>
      <div className="composition-background" />
      <PatternLayer poster={poster} />
      <div className="poster-motion-sheen" aria-hidden="true" />
      {layout === 'editorial' ? <KbachHalo tone={tone} className="iv-halo" /> : null}
      <div className={`${family}-glow`} />
      {border.features.frame ? <PosterFrame poster={poster} /> : null}
      {border.features.corners ? (
        <>
          <KbachCorner className={`${family}-corner ${family}-corner--tl`} tone={tone} />
          <KbachCorner className={`${family}-corner ${family}-corner--tr`} tone={tone} flipX />
          <KbachCorner className={`${family}-corner ${family}-corner--bl`} tone={tone} flipY />
          <KbachCorner className={`${family}-corner ${family}-corner--br`} tone={tone} flipX flipY />
        </>
      ) : null}
    </>
  );
}

function Portrait({ poster, interactive, onPhotoPointerDown }: TemplateProps) {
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
  const tone = poster.template === 'ivory' ? 'bronze' : 'gold';
  return (
    <div className="composition-portrait">
      {poster.layout === 'arch' ? (
        <div className="composition-frame composition-frame--arch">
          <div className={`az-arch ${active}`} onPointerDown={pointer}>
            <div className="az-arch-inner">{image}<div className="az-arch-shade" /></div>
          </div>
          <LotusPedestal className="az-pedestal" />
        </div>
      ) : poster.layout === 'circle' ? (
        <div className={`composition-frame composition-frame--circle ${active}`} onPointerDown={pointer}>
          <div className="bl-photo-clip">{image}</div>
        </div>
      ) : (
        <div className="composition-frame composition-frame--oval">
          <div className={`oval-photo-ring ${active}`} onPointerDown={pointer}>
            <div className="oval-photo-clip">{image}<div className="oval-photo-shade" /></div>
          </div>
          <EmeraldWreath tone={tone} className="oval-wreath" />
        </div>
      )}
    </div>
  );
}

function Text({ role, children }: { role: TextRoleId; children: string }) {
  if (!children.trim()) return null;
  return <div className={`composition-text composition-text--${role}`} data-text-role={role}>{children}</div>;
}

function Signature({ poster, logoUrl }: TemplateProps) {
  if (!poster.footer.trim() && !poster.showLogo) return null;
  const variant = poster.template === 'ivory' || poster.template === 'emerald-blessing'
    ? 'emerald'
    : poster.template;
  return (
    <div className="composition-signature">
      <Text role="footer">{poster.footer}</Text>
      {poster.showLogo ? (
        logoUrl
          ? <div className="poster-logo composition-seal"><img src={logoUrl} alt="" draggable={false} /></div>
          : <DefaultSeal variant={variant} className="composition-seal" />
      ) : null}
    </div>
  );
}

export function PosterRenderer(props: TemplateProps) {
  const { poster } = props;
  const { layout, template, format } = poster;
  const artboard = artboardFor(poster);
  // Individual controls shape the type ramp. One final fit protects the whole
  // composition proportionally when the chosen sizes/gaps cannot all fit.
  const typography = useFitText([
    poster.kicker, poster.headline, poster.salutation, poster.name, poster.role,
    poster.message, poster.footer, poster.textScale, poster.displayFont,
    poster.bodyFont, poster.portraitSize, poster.showLogo, layout, template, format,
    poster.textSizes, poster.textOrder, poster.blockGap, poster.recipientGap, poster.lineHeight,
  ], 0.45, format === 'story' ? 1.1 : format === 'print' ? 1 : format === 'feed' ? 0.98 : 0.92);
  const family = layout === 'arch' ? (template === 'midnight' ? 'midnight' : 'azure')
    : layout === 'editorial' ? 'ivory'
      : layout === 'circle' ? 'emerald-blessing'
        : (template === 'ruby' || template === 'plum' ? template : 'emerald');

  const text = (role: TextRoleId) => (
    <Text key={role} role={role}>{poster[TEXT_ROLE_FIELDS[role]]}</Text>
  );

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
      data-format={format}
      data-motion={poster.motion}
      data-width={artboard.width}
      data-height={artboard.height}
      data-pattern={poster.pattern}
      data-border={poster.border}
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
          {layout === 'editorial' ? <KbachCrest tone={template === 'ivory' ? 'bronze' : 'gold'} className="composition-crest" /> : null}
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
