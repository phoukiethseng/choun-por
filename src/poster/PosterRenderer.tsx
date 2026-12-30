import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import type { PosterState, TemplateId } from '../data/presets';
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
  RubySunburst,
} from './Ornaments';
import { useFitText } from './useFitText';

export const POSTER_WIDTH = 1080;
export const POSTER_HEIGHT = 1620;

interface TemplateProps {
  poster: PosterState;
  interactive?: boolean;
  onPhotoPointerDown?: (event: ReactPointerEvent<HTMLDivElement>) => void;
  logoUrl: string | null;
}

function photoImageStyle(poster: PosterState): CSSProperties {
  return {
    transform: `translate(${poster.photoX}%, ${poster.photoY}%) scale(${poster.photoZoom})`,
  };
}

function Logo({
  poster,
  logoUrl,
  variant,
  className,
}: {
  poster: PosterState;
  logoUrl: string | null;
  variant: 'azure' | 'emerald' | 'ruby' | 'midnight' | 'plum';
  className?: string;
}) {
  if (!poster.showLogo) return null;
  if (logoUrl) {
    return (
      <div className={`poster-logo ${className ?? ''}`}>
        <img src={logoUrl} alt="" draggable={false} />
      </div>
    );
  }
  return <DefaultSeal variant={variant} className={className} />;
}

/* ------------------------------------------------------------------ */
/*  Template 01 — Royal Azure (arched frame, lotus pedestal)           */
/* ------------------------------------------------------------------ */

function AzurePoster({
  variant,
  poster,
  interactive,
  onPhotoPointerDown,
  logoUrl,
}: TemplateProps & { variant: 'azure' | 'midnight' }) {
  const s = poster.textScale;

  const header = useFitText([poster.kicker, poster.headline, s], 0.68);
  const name = useFitText([poster.name, s], 0.6);
  const role = useFitText([poster.role, s], 0.66);
  const body = useFitText([poster.message, s], 0.5);
  const footer = useFitText([poster.footer, s], 0.66);

  return (
    <div
      className={`poster poster--${variant} ornament--${poster.ornament}`}
      data-template={variant}
      data-display={poster.displayFont}
      data-body={poster.bodyFont}
    >
      <div className="az-bg" />
      {variant === 'midnight' ? <RubySunburst className="az-sunburst" /> : null}
      <AzureLattice className="az-lattice" />
      <div className="az-glow" />
      <div className="az-vignette" />

      <div className="az-border-outer" />
      <div className="az-border-inner" />

      <KbachCorner className="az-corner az-corner--tl" />
      <KbachCorner className="az-corner az-corner--tr" flipX />
      <KbachCorner className="az-corner az-corner--bl" flipY />
      <KbachCorner className="az-corner az-corner--br" flipX flipY />

      {/* heading */}
      <div className="az-header post-fit" ref={header.outerRef} style={{ fontSize: `${header.fit * s}px` }}>
        <div className="post-fit__inner" ref={header.innerRef}>
          <div className="az-kicker">{poster.kicker}</div>
          <div className="az-headline">{poster.headline}</div>
        </div>
      </div>

      {/* arched portrait */}
      <div className="az-portrait">
        <div
          className={`az-arch ${interactive ? 'is-interactive' : ''}`}
          onPointerDown={interactive ? onPhotoPointerDown : undefined}
        >
          <div className="az-arch-inner">
            <img
              className="poster-photo"
              src={poster.photo}
              alt=""
              draggable={false}
              style={photoImageStyle(poster)}
            />
            <div className="az-arch-shade" />
          </div>
        </div>
        <LotusPedestal className="az-pedestal" />
      </div>

      {/* name + role */}
      <div className="az-name post-fit" ref={name.outerRef} style={{ fontSize: `${name.fit * s}px` }}>
        <div className="post-fit__inner" ref={name.innerRef}>
          <div className="az-name__text">{poster.name}</div>
        </div>
      </div>
      <div className="az-role post-fit" ref={role.outerRef} style={{ fontSize: `${role.fit * s}px` }}>
        <div className="post-fit__inner" ref={role.innerRef}>
          <div className="az-role__text">{poster.role}</div>
        </div>
      </div>

      {/* message */}
      <div className="az-body post-fit" ref={body.outerRef} style={{ fontSize: `${body.fit * s}px` }}>
        <div className="post-fit__inner" ref={body.innerRef}>
          <div className="az-message">{poster.message}</div>
        </div>
      </div>

      {/* footer + seal */}
      <div className="az-footer post-fit" ref={footer.outerRef} style={{ fontSize: `${footer.fit * s}px` }}>
        <div className="post-fit__inner" ref={footer.innerRef}>
          <div className="az-footer__text">{poster.footer}</div>
        </div>
      </div>
      <Logo poster={poster} logoUrl={logoUrl} variant={variant} className="az-seal" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Templates 02 & 03 — Emerald Court / Ruby Crown (oval wreath)       */
/* ------------------------------------------------------------------ */

const COURT_DOTS = [
  [270, 24],
  [540, 24],
  [810, 24],
  [270, 1596],
  [540, 1596],
  [810, 1596],
  [24, 405],
  [24, 810],
  [24, 1215],
  [1056, 405],
  [1056, 810],
  [1056, 1215],
];

function CourtPoster({
  variant,
  poster,
  interactive,
  onPhotoPointerDown,
  logoUrl,
}: TemplateProps & { variant: 'emerald' | 'ruby' | 'plum' }) {
  const s = poster.textScale;

  const header = useFitText([poster.kicker, poster.headline, s], 0.7);
  const name = useFitText([poster.name, s], 0.6);
  const body = useFitText([poster.role, poster.message, s], 0.6);
  const footer = useFitText([poster.footer, s], 0.68);

  return (
    <div
      className={`poster poster--${variant} ornament--${poster.ornament}`}
      data-template={variant}
      data-display={poster.displayFont}
      data-body={poster.bodyFont}
    >
      <div className="court-bg" />
      {variant !== 'emerald' ? <RubySunburst className="court-sunburst" /> : null}
      <EmeraldWeave className={`court-weave court-weave--${variant}`} />
      <div className="court-glow" />
      <div className="court-vignette" />

      <div className="court-border-outer" />
      <div className="court-border-inner" />

      <svg className="court-border-dots" viewBox="0 0 1080 1620" aria-hidden="true">
        {COURT_DOTS.map(([x, y], index) => (
          <circle key={index} cx={x} cy={y} r="3.6" fill="var(--court-gold-2)" />
        ))}
        <path d="M540 12 L549 24 L540 36 L531 24 Z" fill="var(--court-gold-1)" />
        <path d="M540 1584 L549 1596 L540 1608 L531 1596 Z" fill="var(--court-gold-1)" />
        <path d="M12 810 L24 801 L36 810 L24 819 Z" fill="var(--court-gold-1)" />
        <path d="M1044 810 L1056 801 L1068 810 L1056 819 Z" fill="var(--court-gold-1)" />
      </svg>

      <KbachCorner className="court-corner court-corner--tl" />
      <KbachCorner className="court-corner court-corner--tr" flipX />
      <KbachCorner className="court-corner court-corner--bl" flipY />
      <KbachCorner className="court-corner court-corner--br" flipX flipY />

      {/* heading */}
      <div className="court-header post-fit" ref={header.outerRef} style={{ fontSize: `${header.fit * s}px` }}>
        <div className="post-fit__inner" ref={header.innerRef}>
          <div className="court-kicker">{poster.kicker}</div>
          <div className="court-headline">{poster.headline}</div>
        </div>
      </div>

      <div className="court-name post-fit" ref={name.outerRef} style={{ fontSize: `${name.fit * s}px` }}>
        <div className="post-fit__inner" ref={name.innerRef}>
          <div className="court-name__text">{poster.name}</div>
        </div>
      </div>

      {/* oval portrait */}
      <div className="oval-portrait court-portrait">
        <div
          className={`oval-photo-ring ${interactive ? 'is-interactive' : ''}`}
          onPointerDown={interactive ? onPhotoPointerDown : undefined}
        >
          <div className="oval-photo-clip">
            <img
              className="poster-photo"
              src={poster.photo}
              alt=""
              draggable={false}
              style={photoImageStyle(poster)}
            />
            <div className="oval-photo-shade" />
          </div>
        </div>
        <EmeraldWreath className="oval-wreath" />
      </div>

      {/* role + message */}
      <div className="court-body post-fit" ref={body.outerRef} style={{ fontSize: `${body.fit * s}px` }}>
        <div className="post-fit__inner" ref={body.innerRef}>
          <div className="court-role">{poster.role}</div>
          <div className="court-message">{poster.message}</div>
        </div>
      </div>

      <KbachDivider className="court-divider" />

      <div className="court-footer post-fit" ref={footer.outerRef} style={{ fontSize: `${footer.fit * s}px` }}>
        <div className="post-fit__inner" ref={footer.innerRef}>
          <div className="court-footer__text">{poster.footer}</div>
        </div>
      </div>
      <Logo poster={poster} logoUrl={logoUrl} variant={variant} className="court-seal" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Template 04 — Ivory Lotus (editorial light style)                  */
/* ------------------------------------------------------------------ */

function IvoryPoster({ poster, interactive, onPhotoPointerDown, logoUrl }: TemplateProps) {
  const s = poster.textScale;

  const kicker = useFitText([poster.kicker, s], 0.78);
  const headline = useFitText([poster.headline, s], 0.68);
  const name = useFitText([poster.name, s], 0.6);
  const role = useFitText([poster.role, s], 0.68);
  const body = useFitText([poster.message, s], 0.62);
  const footer = useFitText([poster.footer, s], 0.68);

  return (
    <div
      className={`poster poster--ivory ornament--${poster.ornament}`}
      data-template="ivory"
      data-display={poster.displayFont}
      data-body={poster.bodyFont}
    >
      <div className="iv-bg" />
      <div className="iv-paper" />
      <KbachHalo tone="bronze" className="iv-halo" />
      <div className="iv-glow" />

      <div className="iv-border-outer" />
      <div className="iv-border-inner" />

      <KbachCorner tone="bronze" className="iv-corner iv-corner--tl" />
      <KbachCorner tone="bronze" className="iv-corner iv-corner--tr" flipX />
      <KbachCorner tone="bronze" className="iv-corner iv-corner--bl" flipY />
      <KbachCorner tone="bronze" className="iv-corner iv-corner--br" flipX flipY />

      <div className="iv-kicker post-fit" ref={kicker.outerRef} style={{ fontSize: `${kicker.fit * s}px` }}>
        <div className="post-fit__inner" ref={kicker.innerRef}>
          <div className="iv-kicker__text">{poster.kicker}</div>
        </div>
      </div>

      <KbachCrest tone="bronze" className="iv-crest" />

      <div className="iv-headline post-fit" ref={headline.outerRef} style={{ fontSize: `${headline.fit * s}px` }}>
        <div className="post-fit__inner" ref={headline.innerRef}>
          <div className="iv-headline__text">{poster.headline}</div>
        </div>
      </div>

      <div className="iv-name post-fit" ref={name.outerRef} style={{ fontSize: `${name.fit * s}px` }}>
        <div className="post-fit__inner" ref={name.innerRef}>
          <div className="iv-name__text">{poster.name}</div>
        </div>
      </div>

      <div className="iv-role post-fit" ref={role.outerRef} style={{ fontSize: `${role.fit * s}px` }}>
        <div className="post-fit__inner" ref={role.innerRef}>
          <div className="iv-role__text">{poster.role}</div>
        </div>
      </div>

      <div className="oval-portrait iv-portrait">
        <div
          className={`oval-photo-ring ${interactive ? 'is-interactive' : ''}`}
          onPointerDown={interactive ? onPhotoPointerDown : undefined}
        >
          <div className="oval-photo-clip">
            <img
              className="poster-photo"
              src={poster.photo}
              alt=""
              draggable={false}
              style={photoImageStyle(poster)}
            />
            <div className="oval-photo-shade" />
          </div>
        </div>
        <EmeraldWreath tone="bronze" className="oval-wreath" />
      </div>

      <div className="iv-body post-fit" ref={body.outerRef} style={{ fontSize: `${body.fit * s}px` }}>
        <div className="post-fit__inner" ref={body.innerRef}>
          <div className="iv-message">{poster.message}</div>
        </div>
      </div>

      <KbachDivider className="iv-divider" />

      <div className="iv-footer post-fit" ref={footer.outerRef} style={{ fontSize: `${footer.fit * s}px` }}>
        <div className="post-fit__inner" ref={footer.innerRef}>
          <div className="iv-footer__text">{poster.footer}</div>
        </div>
      </div>
      <Logo poster={poster} logoUrl={logoUrl} variant="emerald" className="iv-seal" />
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function PosterRenderer(props: TemplateProps) {
  const template: TemplateId = props.poster.template;
  if (template === 'emerald' || template === 'ruby' || template === 'plum') {
    return <CourtPoster {...props} variant={template} />;
  }
  if (template === 'ivory') return <IvoryPoster {...props} />;
  if (template === 'midnight') return <AzurePoster {...props} variant="midnight" />;
  return <AzurePoster {...props} variant="azure" />;
}
