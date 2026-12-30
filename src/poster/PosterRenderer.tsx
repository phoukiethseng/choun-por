import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { DEFAULT_TEXT_SIZES, type PosterState, type TextRole as TextRoleId } from '../data/presets';
import {
  AzureLattice, DefaultSeal, EmeraldWeave, EmeraldWreath, KbachCorner,
  KbachCrest, KbachDivider, KbachHalo, LotusPedestal, PeacockStars,
  RoseArches, RubySunburst, SaffronBloom,
} from './Ornaments';
import { useFitText } from './useFitText';

export const POSTER_WIDTH = 1080;
export const POSTER_HEIGHT = 1620;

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

interface TemplateProps {
  poster: PosterState;
  interactive?: boolean;
  onPhotoPointerDown?: (event: ReactPointerEvent<HTMLDivElement>) => void;
  logoUrl: string | null;
}

function layoutStyle(poster: PosterState): CSSProperties {
  const strength = poster.shadowStrength ?? 0.35;
  const ink = poster.template === 'ivory' ? '51, 35, 18' : '0, 0, 0';
  return {
    '--portrait-size': poster.portraitSize ?? 1,
    '--block-gap': `${poster.blockGap ?? 14}px`,
    '--recipient-gap': `${poster.recipientGap ?? 6}px`,
    '--copy-line-height': poster.lineHeight ?? 1.85,
    ...Object.fromEntries(
      (Object.keys(DEFAULT_TEXT_SIZES) as TextRoleId[]).map((role) => [
        `--text-size-${role}`, poster.textSizes?.[role] ?? DEFAULT_TEXT_SIZES[role],
      ]),
    ),
    '--fx-depth': strength > 0
      ? `drop-shadow(0 ${4 + 14 * strength}px ${3 + 13 * strength}px rgba(${ink}, ${0.55 * strength}))`
      : 'none',
    '--fx-text': poster.textShadow && strength > 0
      ? `0 ${1 + 2 * strength}px ${0.5 + strength}px rgba(${ink}, ${0.7 * strength})`
      : 'none',
  } as CSSProperties;
}

function PosterFrame({ poster }: { poster: PosterState }) {
  const { layout, template } = poster;
  const accent = FRAME_ACCENTS[template];
  if (layout === 'circle') {
    return (
      <svg className="bl-frame" viewBox="0 0 1080 1620" aria-hidden="true">
        <g fill="none" stroke={accent} strokeWidth="3">
          <path d="M100 48 H980 Q989 98 1032 108 V1512 Q989 1522 980 1572 H100 Q91 1522 48 1512 V108 Q91 98 100 48 Z" />
          <path d="M64 66 H1016 V1554 H64 Z" strokeOpacity=".75" />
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
    <svg className="poster-frame" viewBox="0 0 1080 1620" aria-hidden="true">
      <rect
        x={outer + outerWidth / 2}
        y={outer + outerWidth / 2}
        width={POSTER_WIDTH - (outer * 2 + outerWidth)}
        height={POSTER_HEIGHT - (outer * 2 + outerWidth)}
        fill="none"
        stroke={accent}
        strokeWidth={outerWidth}
      />
      <rect
        x={inner + innerWidth / 2}
        y={inner + innerWidth / 2}
        width={POSTER_WIDTH - (inner * 2 + innerWidth)}
        height={POSTER_HEIGHT - (inner * 2 + innerWidth)}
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
  const signatureMotif = ['saffron', 'peacock', 'rose'].includes(template);
  return (
    <>
      <div className="composition-background" />
      {layout === 'arch' || layout === 'circle'
        ? signatureMotif ? null : <AzureLattice className={layout === 'arch' ? 'az-lattice' : 'bl-pattern'} />
        : layout === 'editorial'
          ? <KbachHalo tone={tone} className="iv-halo" />
          : <EmeraldWeave className="court-weave" />}
      {['ruby', 'plum', 'midnight'].includes(template) && layout !== 'editorial'
        ? <RubySunburst className="court-sunburst" /> : null}
      {template === 'saffron' ? <SaffronBloom className="theme-pattern theme-pattern--saffron" /> : null}
      {template === 'peacock' ? <PeacockStars className="theme-pattern theme-pattern--peacock" /> : null}
      {template === 'rose' ? <RoseArches className="theme-pattern theme-pattern--rose" /> : null}
      <div className={`${family}-glow`} />
      <PosterFrame poster={poster} />
      <KbachCorner className={`${family}-corner ${family}-corner--tl`} tone={tone} />
      <KbachCorner className={`${family}-corner ${family}-corner--tr`} tone={tone} flipX />
      <KbachCorner className={`${family}-corner ${family}-corner--bl`} tone={tone} flipY />
      <KbachCorner className={`${family}-corner ${family}-corner--br`} tone={tone} flipX flipY />
    </>
  );
}

function Portrait({ poster, interactive, onPhotoPointerDown }: TemplateProps) {
  const image = (
    <img
      className="poster-photo"
      src={poster.photo}
      alt=""
      draggable={false}
      style={{ transform: `translate(${poster.photoX}%, ${poster.photoY}%) scale(${poster.photoZoom})` }}
    />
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

type TextRole = 'opening' | 'headline' | 'address' | 'name' | 'role' | 'message' | 'footer';

function Text({ role, children }: { role: TextRole; children: string }) {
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
  const { layout, template } = poster;
  // Individual controls shape the type ramp. One final fit protects the whole
  // composition proportionally when the chosen sizes/gaps cannot all fit.
  const typography = useFitText([
    poster.kicker, poster.headline, poster.salutation, poster.name, poster.role,
    poster.message, poster.footer, poster.textScale, poster.displayFont,
    poster.bodyFont, poster.portraitSize, poster.showLogo, layout,
    poster.textSizes, poster.blockGap, poster.recipientGap, poster.lineHeight,
  ], 0.45);
  const family = layout === 'arch' ? (template === 'midnight' ? 'midnight' : 'azure')
    : layout === 'editorial' ? 'ivory'
      : layout === 'circle' ? 'emerald-blessing'
        : (template === 'ruby' || template === 'plum' ? template : 'emerald');
  const honoree = (
    <div className="composition-group">
      <Text role="address">{poster.salutation ?? ''}</Text>
      <Text role="name">{poster.name}</Text>
      {layout !== 'oval' ? <Text role="role">{poster.role}</Text> : null}
    </div>
  );
  const headline = <Text role="headline">{poster.headline}</Text>;
  const portrait = <Portrait {...props} />;

  return (
    <div
      className={`poster poster--${family} poster--flow ornament--${poster.ornament}`}
      style={layoutStyle(poster)}
      lang="km"
      data-template={template}
      data-theme={template}
      data-layout={layout}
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
          <Text role="opening">{poster.kicker}</Text>
          {layout === 'editorial' ? <KbachCrest tone={template === 'ivory' ? 'bronze' : 'gold'} className="composition-crest" /> : null}
          {layout !== 'circle' ? headline : null}
          {layout === 'arch' ? portrait : null}
          {honoree}
          {layout !== 'arch' ? portrait : null}
          {layout === 'circle' && poster.headline.trim() ? <div className="composition-occasion">{headline}</div> : null}
          <div className="composition-group">
            {layout === 'oval' ? <Text role="role">{poster.role}</Text> : null}
            <Text role="message">{poster.message}</Text>
          </div>
          {layout !== 'arch' && layout !== 'circle' ? <KbachDivider className="composition-divider" /> : null}
          <Signature {...props} />
        </div>
      </div>
    </div>
  );
}
