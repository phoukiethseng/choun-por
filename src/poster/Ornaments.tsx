import { useId } from 'react';

function useUid(prefix: string) {
  return `${prefix}-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
}

type OrnamentTone = 'gold' | 'bronze';

export type OrnamentFamily = 'lotus-fan' | 'botanical' | 'river-scroll' | 'stepped-diamond';

export function isOrnamentFamily(value: string): value is OrnamentFamily {
  return ['lotus-fan', 'botanical', 'river-scroll', 'stepped-diamond'].includes(value);
}

/** Independently drawn corner families. No traced or externally sourced artwork. */
export function OrnamentCorner({
  family, color, className = '', flipX = false, flipY = false, style,
}: {
  family: OrnamentFamily;
  color: string;
  className?: string;
  flipX?: boolean;
  flipY?: boolean;
  style?: React.CSSProperties;
}) {
  return (
    <svg viewBox="0 0 280 280" className={className} aria-hidden="true"
      style={{ ...style, transform: `scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1})` }}>
      <g fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        {family === 'lotus-fan' ? (
          <>
            <path d="M28 220 V28 H220 M39 183 V39 H183" strokeOpacity=".45" />
            <g transform="translate(66 66) rotate(-45)">
              {[-62, -31, 0, 31, 62].map((angle) => (
                <path key={angle} transform={`rotate(${angle})`}
                  d="M0 0 C-24 29 -22 78 0 116 C22 78 24 29 0 0 Z"
                  fill={color} fillOpacity=".08" />
              ))}
              <path d="M0 18 V96" strokeOpacity=".5" />
            </g>
            <circle cx="66" cy="66" r="9" fill={color} fillOpacity=".3" />
            <circle cx="225" cy="28" r="4" fill={color} />
            <circle cx="28" cy="225" r="4" fill={color} />
          </>
        ) : family === 'botanical' ? (
          <>
            <path d="M31 239 C76 173 14 95 63 63 C95 14 173 76 239 31" />
            {[0, 1].map((axis) => (
              <g key={axis} transform={axis ? 'translate(0 0) matrix(0 1 1 0 0 0)' : undefined}>
                {[85, 135, 185].map((x, i) => (
                  <g key={x} transform={`translate(${x} ${i === 1 ? 45 : 39}) rotate(${i * 9})`}>
                    <path d="M0 0 C-8 -21 4 -33 24 -32 C22 -14 12 -2 0 0 Z" fill={color} fillOpacity=".12" />
                    <path d="M0 0 C9 20 28 23 40 12 C27 -2 13 -6 0 0 Z" />
                  </g>
                ))}
              </g>
            ))}
            <circle cx="47" cy="47" r="5" fill={color} fillOpacity=".45" />
            <circle cx="30" cy="58" r="3" /><circle cx="58" cy="30" r="3" />
          </>
        ) : family === 'river-scroll' ? (
          <>
            {[0, 1, 2, 3].map((i) => (
              <path key={i} d={`M${28 + i * 10} 238 V${85 + i * 6} Q${28 + i * 10} ${28 + i * 10} ${85 + i * 6} ${28 + i * 10} H238`}
                strokeOpacity={1 - i * .18} />
            ))}
            <path d="M95 73 C154 62 166 101 146 120 C130 134 108 119 117 105 C123 96 134 100 133 108" />
            <path d="M73 95 C62 154 101 166 120 146 C134 130 119 108 105 117 C96 123 100 134 108 133" />
            <path d="M177 71 Q197 50 213 71 Q195 86 177 71 Z M71 177 Q50 197 71 213 Q86 195 71 177 Z"
              fill={color} fillOpacity=".15" />
          </>
        ) : (
          <>
            <path d="M24 236 V24 H236 M38 199 V77 H77 V38 H199 M52 175 V91 H91 V52 H175" />
            <path d="M64 64 L100 28 L136 64 L100 100 Z M28 100 L64 64 L100 100 L64 136 Z"
              fill={color} fillOpacity=".08" />
            <path d="M86 64 L100 50 L114 64 L100 78 Z M50 100 L64 86 L78 100 L64 114 Z"
              fill={color} fillOpacity=".4" />
            <path d="M174 24 L184 14 L194 24 L184 34 Z M24 174 L14 184 L24 194 L34 184 Z" />
          </>
        )}
      </g>
    </svg>
  );
}

const TONES = {
  gold: {
    stopsA: ['#FFF7D9', '#F9DA84', '#E4A939', '#B9761D', '#F2C45E', '#955B15'],
    stopsB: ['#B8761E', '#F3C558', '#FFE8A6', '#CC8B2A'],
    highlight: '#FFF6D8',
    shadow: '#6F440F',
    drop: '#042A44',
    dropOpacity: 0.38,
  },
  bronze: {
    stopsA: ['#F4DDB0', '#D6A15A', '#B27A3C', '#8A5626', '#C8944C', '#6D401A'],
    stopsB: ['#8A5626', '#C28D47', '#E8C68A', '#A06A32'],
    highlight: '#F6E3BE',
    shadow: '#4A2A10',
    drop: '#3A2410',
    dropOpacity: 0.16,
  },
} as const;

function GoldStops({ id, stops, x1 = '0', y1 = '0', x2 = '1', y2 = '1' }: { id: string; stops: readonly string[]; x1?: string; y1?: string; x2?: string; y2?: string }) {
  const offsets = stops.length === 6 ? ['0', '0.24', '0.48', '0.7', '0.88', '1'] : ['0', '0.4', '0.72', '1'];
  return (
    <linearGradient id={id} x1={x1} y1={y1} x2={x2} y2={y2}>
      {stops.map((color, index) => (
        <stop key={index} offset={offsets[index]} stopColor={color} />
      ))}
    </linearGradient>
  );
}

/* ------------------------------------------------------------------ */
/*  Gold kbach corner ornament (top-left orientation, 280 × 280)      */
/* ------------------------------------------------------------------ */

function CornerArm({ gold, gold2, light, shadow, uid }: { gold: string; gold2: string; light: string; shadow: string; uid: string }) {
  const line = { stroke: shadow, strokeWidth: 1, strokeOpacity: 0.55, strokeLinejoin: 'round' as const };
  return (
    <g>
      {/* scrolling stem */}
      <path
        d="M72 56 C94 34 118 70 148 58 C176 48 200 40 228 52 C242 58 254 58 270 54"
        fill="none"
        stroke={`url(#${gold})`}
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path
        d="M76 52 C96 33 118 65 148 54 C176 45 200 38 228 49 C242 54 254 55 268 51"
        fill="none"
        stroke="#FFF7DA"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.72"
      />
      {/* upper flame */}
      <path d="M96 48 C108 20 146 12 180 28 C154 30 137 41 131 62 C121 51 109 46 96 48 Z" fill={`url(#${gold})`} {...line} />
      <path d="M108 44 C124 30 146 26 166 28" fill="none" stroke="#FFF4CE" strokeWidth="2.2" strokeLinecap="round" opacity="0.8" />
      {/* drooping leaf */}
      <path d="M121 60 C127 83 154 99 186 93 C164 89 151 78 153 64 C143 68 132 67 121 60 Z" fill={`url(#${gold2})`} {...line} />
      <path d="M132 68 C140 80 154 86 170 88" fill="none" stroke="#FFF1C2" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
      {/* upper right flame */}
      <path d="M172 54 C188 30 220 24 250 36 C225 38 210 47 204 63 C194 53 184 51 172 54 Z" fill={`url(#${gold})`} {...line} />
      <path d="M184 48 C198 38 216 34 234 35" fill="none" stroke="#FFF4CE" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
      {/* lower curl leaf */}
      <path d="M203 60 C209 77 228 87 248 81 C233 77 226 69 228 60 C220 64 212 64 203 60 Z" fill={`url(#${gold2})`} {...line} />
      {/* tip flame */}
      <path d="M240 50 C253 40 271 42 284 53 C269 54 258 60 251 69 C250 61 246 55 240 50 Z" fill={`url(#${gold})`} {...line} />
      {/* small crest */}
      <path d="M140 36 C147 22 164 16 181 18 C167 24 158 33 156 45 C150 39 146 37 140 36 Z" fill={`url(#${gold2})`} {...line} />
      {/* little scroll */}
      <path d="M70 56 C58 44 63 26 78 25 C90 24 96 36 88 43 C82 48 74 43 77 36" fill="none" stroke={`url(#${gold})`} strokeWidth="5.2" strokeLinecap="round" />
      {/* buds */}
      <circle cx="214" cy="74" r="4.6" fill={`url(#${gold2})`} stroke={shadow} strokeWidth="0.8" />
      <circle cx="190" cy="44" r="3.2" fill="#FFE9A8" />
      <circle cx="258" cy="68" r="2.6" fill="#FFE9A8" />
      <circle cx="118" cy="88" r="3" fill={`url(#${gold})`} />
    </g>
  );
}

export function KbachCorner({
  className = '',
  flipX = false,
  flipY = false,
  tone = 'gold',
  style,
}: {
  className?: string;
  flipX?: boolean;
  flipY?: boolean;
  tone?: OrnamentTone;
  style?: React.CSSProperties;
}) {
  const raw = useUid('corner');
  const gold = `${raw}-gold`;
  const gold2 = `${raw}-gold2`;
  const light = `${raw}-light`;
  const shadow = `${raw}-shadow`;
  const blur = `${raw}-blur`;
  const palette = TONES[tone];
  const transform = `${flipX ? 'scaleX(-1) ' : ''}${flipY ? 'scaleY(-1) ' : ''}`.trim();
  return (
    <svg
      viewBox="0 0 280 280"
      className={className}
      aria-hidden="true"
      style={{ ...style, ...(transform ? { transform } : {}) }}
    >
      <defs>
        <GoldStops id={gold} stops={palette.stopsA} />
        <GoldStops id={gold2} stops={palette.stopsB} x1="0" y1="1" x2="1" y2="0" />
        <linearGradient id={light} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFBE8" />
          <stop offset="1" stopColor={tone === 'gold' ? '#F1C96E' : '#D9B37A'} />
        </linearGradient>
        <filter id={blur} x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor={palette.drop} floodOpacity={palette.dropOpacity} />
        </filter>
      </defs>
      <g filter={`url(#${blur})`}>
        <CornerArm gold={gold} gold2={gold2} light={light} shadow={shadow} uid={raw} />
        <g transform="matrix(0 1 1 0 0 0)">
          <CornerArm gold={gold} gold2={gold2} light={light} shadow={shadow} uid={raw} />
        </g>
        {/* corner rosette */}
        <g transform="translate(56 56)">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
            <g key={angle} transform={`rotate(${angle})`}>
              <path
                d="M0 -14 C9 -22 9 -35 0 -47 C-9 -35 -9 -22 0 -14 Z"
                fill={angle % 90 === 0 ? `url(#${gold})` : `url(#${gold2})`}
                stroke={shadow}
                strokeWidth="1"
                strokeOpacity="0.55"
              />
              <path d="M0 -20 L0 -39" stroke="#FFF5D2" strokeWidth="1.8" strokeLinecap="round" opacity="0.8" />
            </g>
          ))}
          <circle r="17" fill={`url(#${gold})`} stroke={shadow} strokeWidth="1.2" strokeOpacity="0.65" />
          <circle r="11.5" fill={`url(#${gold2})`} stroke={shadow} strokeWidth="0.9" />
          <circle r="5" fill={tone === 'gold' ? '#8A5414' : '#5A3414'} />
          <circle cx="-2.2" cy="-2.2" r="1.6" fill="#FFF4CC" opacity="0.9" />
        </g>
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Azure lattice pattern                                              */
/* ------------------------------------------------------------------ */

export function AzureLattice({
  className = '',
  colorA = '#A9E9FF',
  colorB = '#B8EDFF',
}: {
  className?: string;
  colorA?: string;
  colorB?: string;
}) {
  const uid = useUid('lattice');
  return (
    <svg className={className} width="100%" height="100%" aria-hidden="true" preserveAspectRatio="none">
      <defs>
        <pattern id={uid} width="132" height="132" patternUnits="userSpaceOnUse">
          <g fill="none" stroke={colorA} strokeWidth="1.15" opacity="0.42">
            <path d="M66 0 L132 66 L66 132 L0 66 Z" />
            <path d="M66 20 L112 66 L66 112 L20 66 Z" opacity="0.7" />
            <path d="M0 0 L18 18 M132 0 L114 18 M0 132 L18 114 M132 132 L114 114" opacity="0.55" />
          </g>
          <g fill={colorB} opacity="0.36">
            <path d="M66 46 C76 56 76 68 66 78 C56 68 56 56 66 46 Z" />
            <path d="M54 66 C60 56 70 56 78 66 C70 76 60 76 54 66 Z" />
            <path d="M66 54 C72 58 72 64 66 68 C60 64 60 58 66 54 Z" opacity="0.8" />
            <circle cx="0" cy="0" r="5" />
            <circle cx="132" cy="0" r="5" />
            <circle cx="0" cy="132" r="5" />
            <circle cx="132" cy="132" r="5" />
            <circle cx="66" cy="22" r="2.4" />
            <circle cx="66" cy="110" r="2.4" />
            <circle cx="22" cy="66" r="2.4" />
            <circle cx="110" cy="66" r="2.4" />
          </g>
          <g fill="none" stroke={colorA} strokeWidth="1" opacity="0.35">
            <path d="M40 40 C48 32 56 34 60 42 M92 40 C84 32 76 34 72 42 M40 92 C48 100 56 98 60 90 M92 92 C84 100 76 98 72 90" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${uid})`} />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Emerald silk pattern                                               */
/* ------------------------------------------------------------------ */

export function EmeraldWeave({
  className = '',
  colorA = '#7FD9C0',
  colorB = '#E8C77E',
}: {
  className?: string;
  colorA?: string;
  colorB?: string;
}) {
  const uid = useUid('weave');
  return (
    <svg className={className} width="100%" height="100%" aria-hidden="true" preserveAspectRatio="none">
      <defs>
        <pattern id={uid} width="92" height="92" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <g fill="none" stroke={colorA} strokeWidth="0.8" opacity="0.22">
            <path d="M0 23 H92 M0 69 H92" />
            <path d="M0 0 L92 0 M0 46 L92 46" opacity="0.4" />
          </g>
          <g fill={colorB} opacity="0.16">
            <path d="M46 34 L58 46 L46 58 L34 46 Z" />
            <circle cx="0" cy="46" r="2.2" />
            <circle cx="92" cy="46" r="2.2" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${uid})`} />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Subtle dotted paper grain                                          */
/* ------------------------------------------------------------------ */

export function PaperGrain({ className = '', color = '#7A562C' }: { className?: string; color?: string }) {
  const uid = useUid('paper');
  return (
    <svg className={className} width="100%" height="100%" aria-hidden="true" preserveAspectRatio="none">
      <defs>
        <pattern id={uid} width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="0.7" fill={color} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${uid})`} />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Azure lotus pedestal (920 × 380, centred at 460,205)               */
/* ------------------------------------------------------------------ */

function PedestalArm({ gold, gold2, shadow }: { gold: string; gold2: string; shadow: string }) {
  const line = { stroke: shadow, strokeWidth: 1.2, strokeOpacity: 0.55, strokeLinejoin: 'round' as const };
  return (
    <g>
      {/* stem */}
      <path
        d="M480 205 C548 158 616 236 698 196 C748 172 792 190 826 232"
        fill="none"
        stroke={`url(#${gold})`}
        strokeWidth="14"
        strokeLinecap="round"
      />
      <path
        d="M486 199 C550 155 616 229 698 190 C748 167 790 184 824 224"
        fill="none"
        stroke="#FFF6D6"
        strokeWidth="3.2"
        strokeLinecap="round"
        opacity="0.7"
      />
      {/* upper big flame */}
      <path d="M506 178 C548 106 634 74 724 86 C668 102 626 134 610 184 C574 162 540 166 506 178 Z" fill={`url(#${gold})`} {...line} />
      <path d="M540 154 C584 112 646 96 696 94" fill="none" stroke="#FFF5D3" strokeWidth="2.6" strokeLinecap="round" opacity="0.82" />
      {/* upper second */}
      <path d="M614 152 C656 108 722 100 784 118 C742 124 712 142 696 174 C670 156 642 152 614 152 Z" fill={`url(#${gold2})`} {...line} />
      <path d="M634 142 C670 118 716 110 756 116" fill="none" stroke="#FFF2CA" strokeWidth="2.2" strokeLinecap="round" opacity="0.78" />
      {/* upper tip */}
      <path d="M742 132 C776 102 820 104 858 130 C830 130 808 142 794 166 C778 148 760 138 742 132 Z" fill={`url(#${gold})`} {...line} />
      {/* lower big */}
      <path d="M510 232 C556 286 636 314 724 298 C670 288 630 264 614 224 C578 242 544 242 510 232 Z" fill={`url(#${gold2})`} {...line} />
      <path d="M542 250 C584 284 646 300 696 292" fill="none" stroke="#FFF2CA" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
      {/* lower second */}
      <path d="M618 256 C664 292 728 298 780 276 C744 272 714 256 696 230 C668 248 642 254 618 256 Z" fill={`url(#${gold})`} {...line} />
      {/* lower tip */}
      <path d="M744 272 C782 294 824 290 858 270 C834 270 812 262 794 246 C778 260 762 266 744 272 Z" fill={`url(#${gold2})`} {...line} />
      {/* outer scroll */}
      <path
        d="M820 190 C842 152 884 148 908 174 C928 198 910 232 884 224 C864 218 862 194 880 186 C874 202 890 212 898 198 C904 180 878 166 852 190"
        fill="none"
        stroke={`url(#${gold})`}
        strokeWidth="9.5"
        strokeLinecap="round"
      />
      <path
        d="M822 186 C844 150 884 146 908 172"
        fill="none"
        stroke="#FFF6D6"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.75"
      />
      {/* outer crest */}
      <path d="M832 150 C852 122 878 116 902 128 C886 132 874 142 868 156 C858 148 846 146 832 150 Z" fill={`url(#${gold})`} {...line} />
      {/* buds */}
      <circle cx="704" cy="198" r="9" fill={`url(#${gold})`} stroke={shadow} strokeWidth="1.1" strokeOpacity="0.6" />
      <circle cx="701" cy="195" r="3" fill="#FFF3C9" opacity="0.85" />
      <circle cx="774" cy="190" r="6" fill={`url(#${gold2})`} stroke={shadow} strokeWidth="0.9" />
      <circle cx="690" cy="270" r="5.5" fill={`url(#${gold})`} />
    </g>
  );
}

export function LotusPedestal({ className = '' }: { className?: string }) {
  const raw = useUid('pedestal');
  const gold = `${raw}-gold`;
  const gold2 = `${raw}-gold2`;
  const shadow = `${raw}-shadow`;
  const blur = `${raw}-blur`;
  const petals = [0, 45, 90, 135, 180, 225, 270, 315];
  return (
    <svg viewBox="0 0 920 380" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gold} x1="0" y1="0" x2="0.85" y2="1">
          <stop offset="0" stopColor="#FFF8DF" />
          <stop offset="0.22" stopColor="#FADC88" />
          <stop offset="0.48" stopColor="#E5AA3B" />
          <stop offset="0.72" stopColor="#B9761D" />
          <stop offset="0.9" stopColor="#F2C45E" />
          <stop offset="1" stopColor="#955B15" />
        </linearGradient>
        <linearGradient id={gold2} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#B8761E" />
          <stop offset="0.4" stopColor="#F3C558" />
          <stop offset="0.72" stopColor="#FFE8A6" />
          <stop offset="1" stopColor="#CC8B2A" />
        </linearGradient>
        <filter id={blur} x="-15%" y="-25%" width="130%" height="160%">
          <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#042A44" floodOpacity="0.4" />
        </filter>
      </defs>
      <g filter={`url(#${blur})`}>
        <PedestalArm gold={gold} gold2={gold2} shadow={shadow} />
        <g transform="translate(920 0) scale(-1 1)">
          <PedestalArm gold={gold} gold2={gold2} shadow={shadow} />
        </g>

        {/* back lotus petals */}
        <g transform="translate(460 200)">
          {petals.map((angle) => (
            <g key={`back-${angle}`} transform={`rotate(${angle})`}>
              <path
                d="M0 -34 C40 -62 54 -114 0 -164 C-54 -114 -40 -62 0 -34 Z"
                fill={`url(#${gold})`}
                stroke={shadow}
                strokeWidth="1.4"
                strokeOpacity="0.55"
              />
              <path d="M0 -52 C15 -78 16 -112 0 -140 C-16 -112 -15 -78 0 -52 Z" fill={`url(#${gold2})`} opacity="0.9" />
              <path d="M0 -62 L0 -126" stroke="#FFF6D8" strokeWidth="2.6" strokeLinecap="round" opacity="0.72" />
            </g>
          ))}
          {petals.map((angle) => (
            <g key={`front-${angle}`} transform={`rotate(${angle + 22.5})`}>
              <path
                d="M0 -26 C28 -46 38 -84 0 -122 C-38 -84 -28 -46 0 -26 Z"
                fill={`url(#${gold2})`}
                stroke={shadow}
                strokeWidth="1.2"
                strokeOpacity="0.5"
              />
              <path d="M0 -42 C10 -60 10 -82 0 -102 C-10 -82 -10 -60 0 -42 Z" fill={`url(#${gold})`} />
              <path d="M0 -50 L0 -92" stroke="#FFF6D8" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
            </g>
          ))}
        </g>

        {/* central medallion */}
        <g transform="translate(460 200)">
          {Array.from({ length: 20 }).map((_, index) => {
            const angle = (index * 360) / 20;
            return <circle key={index} cx={Math.cos((angle * Math.PI) / 180) * 72} cy={Math.sin((angle * Math.PI) / 180) * 72} r="14" fill={`url(#${gold})`} stroke={shadow} strokeWidth="1" strokeOpacity="0.45" />;
          })}
          <circle r="76" fill={`url(#${gold})`} stroke={shadow} strokeWidth="1.6" strokeOpacity="0.6" />
          <circle r="64" fill={`url(#${gold2})`} stroke="#8C5615" strokeWidth="1.6" />
          <circle r="53" fill="#F9DC8D" stroke="#A66A1C" strokeWidth="1.4" />
          <circle r="40" fill={`url(#${gold})`} stroke="#8C5615" strokeWidth="1.6" />
          <circle r="29" fill="#B9761D" stroke="#FFE9A8" strokeWidth="1.4" />
          <circle r="19" fill={`url(#${gold2})`} stroke="#8C5615" strokeWidth="1.4" />
          <circle r="8" fill="#7D4A10" />
          <path d="M-38 -22 A44 44 0 0 1 20 -40" fill="none" stroke="#FFF8DF" strokeWidth="3.4" strokeLinecap="round" opacity="0.75" />
          <circle cx="-10" cy="-68" r="3.4" fill="#FFF8DF" opacity="0.85" />
          <circle cx="56" cy="-42" r="3" fill="#FFF8DF" opacity="0.8" />
          <circle cx="-52" cy="46" r="3" fill="#FFF8DF" opacity="0.7" />
        </g>
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Emerald oval wreath overlay (560 × 620, centre 280,300)            */
/* ------------------------------------------------------------------ */

function WreathSide({ gold, gold2, shadow, highlight }: { gold: string; gold2: string; shadow: string; highlight: string }) {
  const line = { stroke: shadow, strokeWidth: 1.1, strokeOpacity: 0.55, strokeLinejoin: 'round' as const };
  return (
    <g>
      {/* upper leaves */}
      <path d="M62 302 C32 280 18 248 26 214 C40 236 52 250 72 260 C58 272 56 286 62 302 Z" fill={`url(#${gold})`} {...line} />
      <path d="M46 272 C38 254 34 240 33 226" fill="none" stroke={highlight} strokeWidth="2.2" strokeLinecap="round" opacity="0.8" />
      <path d="M50 376 C22 352 10 318 18 286 C32 308 46 322 66 332 C52 346 48 360 50 376 Z" fill={`url(#${gold2})`} {...line} />
      <path d="M38 340 C30 322 26 306 25 296" fill="none" stroke={highlight} strokeWidth="2.2" strokeLinecap="round" opacity="0.75" />
      {/* upper scroll */}
      <path d="M66 230 C46 208 44 180 60 168 C74 158 92 170 88 188 C85 200 70 204 64 194 C70 194 78 188 74 180 C69 172 58 178 58 192 C58 204 66 214 76 220" fill="none" stroke={`url(#${gold})`} strokeWidth="7" strokeLinecap="round" />
      {/* lower leaves */}
      <path d="M54 464 C30 486 22 516 30 546 C42 526 56 514 72 504 C58 492 54 478 54 464 Z" fill={`url(#${gold})`} {...line} />
      <path d="M40 520 C36 506 34 496 34 488" fill="none" stroke={highlight} strokeWidth="2" strokeLinecap="round" opacity="0.78" />
      <path d="M66 476 C44 500 42 532 56 552 C64 532 76 518 90 508 C76 498 68 488 66 476 Z" fill={`url(#${gold2})`} {...line} />
      {/* lower scroll */}
      <path d="M78 482 C56 500 46 528 58 548 C68 562 88 558 92 542 C95 528 80 520 72 530 C78 530 84 536 82 544 C79 552 68 550 66 538 C64 524 72 510 86 500" fill="none" stroke={`url(#${gold})`} strokeWidth="7" strokeLinecap="round" />
      {/* mid curl */}
      <path d="M40 394 C24 388 20 370 30 360 C40 350 56 358 54 372 C52 382 40 384 36 376 C42 376 46 370 42 366" fill="none" stroke={`url(#${gold2})`} strokeWidth="5.4" strokeLinecap="round" />
      {/* buds */}
      <circle cx="94" cy="282" r="5" fill={`url(#${gold})`} stroke={shadow} strokeWidth="0.8" />
      <circle cx="88" cy="430" r="4.2" fill={`url(#${gold2})`} stroke={shadow} strokeWidth="0.8" />
      <circle cx="100" cy="560" r="3.6" fill={`url(#${gold})`} />
    </g>
  );
}

export function EmeraldWreath({ className = '', tone = 'gold', circular = false }: { className?: string; tone?: OrnamentTone; circular?: boolean }) {
  const raw = useUid('wreath');
  const gold = `${raw}-gold`;
  const gold2 = `${raw}-gold2`;
  const shadow = `${raw}-shadow`;
  const blur = `${raw}-blur`;
  const palette = TONES[tone];
  const highlight = palette.highlight;
  // The artwork is authored as an oval (rx 230 / ry 273). For circular
  // portrait frames, widen it horizontally by ry/rx so the rings, beads and
  // cardinal diamonds become true circles and hug the round frame.
  const scaleX = circular ? 273 / 230 : 1;
  const viewWidth = 560 * scaleX;
  const groupTransform = circular ? `matrix(${scaleX} 0 0 1 0 10)` : undefined;
  const cx = 280;
  const cy = 300;
  const beads = Array.from({ length: 52 }, (_, index) => {
    const angle = (index * 360) / 52;
    const rad = (angle * Math.PI) / 180;
    return {
      x: cx + Math.cos(rad) * 237,
      y: cy + Math.sin(rad) * 280,
      angle,
    };
  });
  return (
    <svg viewBox={`0 0 ${viewWidth} 620`} className={className} aria-hidden="true">
      <defs>
        <GoldStops id={gold} stops={palette.stopsA} />
        <GoldStops id={gold2} stops={palette.stopsB} x1="0" y1="1" x2="1" y2="0" />
        <filter id={blur} x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor={palette.drop} floodOpacity={tone === 'gold' ? 0.55 : 0.22} />
        </filter>
      </defs>
      <g filter={`url(#${blur})`} transform={groupTransform}>
        {/* side clusters */}
        <WreathSide gold={gold} gold2={gold2} shadow={shadow} highlight={highlight} />
        <g transform="translate(560 0) scale(-1 1)">
          <WreathSide gold={gold} gold2={gold2} shadow={shadow} highlight={highlight} />
        </g>

        {/* rings */}
        <ellipse cx={cx} cy={cy} rx="230" ry="273" fill="none" stroke={`url(#${gold})`} strokeWidth="3.4" />
        <ellipse cx={cx} cy={cy} rx="219" ry="262" fill="none" stroke={`url(#${gold2})`} strokeWidth="8.5" />
        <ellipse cx={cx} cy={cy} rx="212" ry="255" fill="none" stroke={shadow} strokeWidth="1.6" opacity="0.65" />
        <ellipse cx={cx} cy={cy} rx="222" ry="265" fill="none" stroke={highlight} strokeWidth="1.8" opacity="0.7" />

        {/* beads */}
        {beads.map((bead, index) =>
          index % 2 === 0 ? (
            <circle key={index} cx={bead.x} cy={bead.y} r="3.3" fill={`url(#${gold2})`} stroke={shadow} strokeWidth="0.6" />
          ) : null,
        )}

        {/* cardinal diamonds */}
        {[
          [cx, cy - 273],
          [cx, cy + 273],
          [cx - 230, cy],
          [cx + 230, cy],
        ].map(([x, y], index) => (
          <g key={index} transform={`translate(${x} ${y})`}>
            <path d="M0 -11 L8 0 L0 11 L-8 0 Z" fill={`url(#${gold})`} stroke={shadow} strokeWidth="0.9" />
            <circle r="2.4" fill="#FFF5D2" />
          </g>
        ))}

        {/* crown */}
        <g transform="translate(280 0)">
          <path d="M0 6 C17 24 19 46 0 62 C-19 46 -17 24 0 6 Z" fill={`url(#${gold})`} stroke={shadow} strokeWidth="1.1" strokeOpacity="0.55" />
          <path d="M0 18 C7 30 8 44 0 54 C-8 44 -7 30 0 18 Z" fill={`url(#${gold2})`} />
          <path d="M0 22 L0 48" stroke="#FFF6D8" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
          <path d="M-8 46 C-28 26 -50 24 -68 38 C-46 40 -30 50 -20 66 Z" fill={`url(#${gold})`} stroke={shadow} strokeWidth="1" strokeOpacity="0.55" />
          <path d="M8 46 C28 26 50 24 68 38 C46 40 30 50 20 66 Z" fill={`url(#${gold})`} stroke={shadow} strokeWidth="1" strokeOpacity="0.55" />
          <path d="M-36 40 C-26 36 -16 40 -8 50 C-20 50 -30 54 -40 62 Z" fill={`url(#${gold2})`} stroke={shadow} strokeWidth="0.9" strokeOpacity="0.5" />
          <path d="M36 40 C26 36 16 40 8 50 C20 50 30 54 40 62 Z" fill={`url(#${gold2})`} stroke={shadow} strokeWidth="0.9" strokeOpacity="0.5" />
          <circle cx="-80" cy="54" r="5" fill={`url(#${gold2})`} stroke={shadow} strokeWidth="0.8" />
          <circle cx="80" cy="54" r="5" fill={`url(#${gold2})`} stroke={shadow} strokeWidth="0.8" />
        </g>

        {/* bottom pendant */}
        <g transform={`translate(280 ${circular ? 562 : 572})`}>
          <path d="M0 46 C16 30 18 12 0 -4 C-18 12 -16 30 0 46 Z" fill={`url(#${gold})`} stroke={shadow} strokeWidth="1.1" strokeOpacity="0.55" />
          <path d="M0 32 C7 22 8 12 0 4 C-8 12 -7 22 0 32 Z" fill={`url(#${gold2})`} />
          <path d="M-14 22 C-30 22 -42 32 -48 46 C-34 42 -22 38 -12 38 Z" fill={`url(#${gold2})`} stroke={shadow} strokeWidth="0.9" strokeOpacity="0.5" />
          <path d="M14 22 C30 22 42 32 48 46 C34 42 22 38 12 38 Z" fill={`url(#${gold2})`} stroke={shadow} strokeWidth="0.9" strokeOpacity="0.5" />
        </g>
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Portrait decorators — independent of the portrait frame shape      */
/* ------------------------------------------------------------------ */

export function PortraitSunburst({ className = '', tone = 'gold' }: { className?: string; tone?: OrnamentTone }) {
  const raw = useUid('sunburst');
  const gold = `${raw}-gold`;
  const gold2 = `${raw}-gold2`;
  const shadow = `${raw}-shadow`;
  const blur = `${raw}-blur`;
  const palette = TONES[tone];
  const rays = Array.from({ length: 28 }, (_, index) => index);
  return (
    <svg viewBox="0 0 600 600" className={className} aria-hidden="true">
      <defs>
        <GoldStops id={gold} stops={palette.stopsA} />
        <GoldStops id={gold2} stops={palette.stopsB} x1="0" y1="1" x2="1" y2="0" />
        <filter id={blur} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor={palette.drop} floodOpacity={tone === 'gold' ? 0.45 : 0.18} />
        </filter>
      </defs>
      <g transform="translate(300 300)" filter={`url(#${blur})`}>
        {rays.map((index) => {
          const long = index % 2 === 0;
          const angle = (index * 360) / rays.length;
          return (
            <g key={index} transform={`rotate(${angle})`}>
              <path
                d={long
                  ? 'M0 -148 L13 -270 L0 -296 L-13 -270 Z'
                  : 'M0 -166 L8 -244 L0 -262 L-8 -244 Z'}
                fill={`url(#${index % 4 === 0 ? gold2 : gold})`}
                opacity={long ? 0.78 : 0.5}
                stroke={shadow}
                strokeWidth="1"
                strokeOpacity="0.32"
              />
              <path
                d={long ? 'M0 -164 L0 -270' : 'M0 -178 L0 -240'}
                stroke={palette.highlight}
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.68"
              />
            </g>
          );
        })}
        <circle r="216" fill="none" stroke={`url(#${gold2})`} strokeWidth="5" opacity="0.6" />
        <circle r="207" fill="none" stroke={palette.highlight} strokeWidth="1.7" opacity="0.68" strokeDasharray="2 10" strokeLinecap="round" />
        {Array.from({ length: 14 }, (_, index) => {
          const angle = (index * 360) / 14;
          const rad = (angle * Math.PI) / 180;
          const x = Math.cos(rad) * 234;
          const y = Math.sin(rad) * 234;
          return (
            <g key={`bead-${index}`} transform={`translate(${x} ${y}) rotate(${angle + 90})`}>
              <path d="M0 -8 L5.5 0 L0 8 L-5.5 0 Z" fill={`url(#${index % 2 === 0 ? gold : gold2})`} stroke={shadow} strokeWidth="0.8" />
            </g>
          );
        })}
      </g>
    </svg>
  );
}

function LaurelSide({ gold, gold2, shadow, highlight }: { gold: string; gold2: string; shadow: string; highlight: string }) {
  const line = { stroke: shadow, strokeWidth: 1, strokeOpacity: 0.5, strokeLinejoin: 'round' as const };
  const leaves = [
    { x: 122, y: 536, r: -72, s: 0.86, second: true },
    { x: 96, y: 462, r: -64, s: 1, second: false },
    { x: 76, y: 384, r: -56, s: 0.96, second: true },
    { x: 68, y: 306, r: -46, s: 1, second: false },
    { x: 74, y: 230, r: -34, s: 0.94, second: true },
    { x: 90, y: 160, r: -20, s: 0.9, second: false },
    { x: 112, y: 98, r: -4, s: 0.82, second: true },
  ];
  return (
    <g>
      <path d="M136 582 C64 496 42 318 116 42" fill="none" stroke={`url(#${gold})`} strokeWidth="8" strokeLinecap="round" />
      <path d="M136 582 C64 496 42 318 116 42" fill="none" stroke={highlight} strokeWidth="2" strokeLinecap="round" opacity="0.65" />
      {leaves.map((leaf, index) => (
        <g key={index} transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.r}) scale(${leaf.s})`}>
          <path
            d="M0 0 C24 -20 58 -20 82 4 C54 24 20 20 0 0 Z"
            fill={`url(#${leaf.second ? gold2 : gold})`}
            {...line}
          />
          <path d="M10 2 C32 -6 54 -4 70 3" fill="none" stroke={highlight} strokeWidth="2" strokeLinecap="round" opacity="0.7" />
          {index % 2 === 0 ? (
            <g transform="translate(28 -28) scale(0.72)">
              <path d="M0 0 C18 -16 44 -16 62 3 C40 18 15 15 0 0 Z" fill={`url(#${leaf.second ? gold : gold2})`} {...line} />
            </g>
          ) : null}
        </g>
      ))}
      <circle cx="134" cy="570" r="8" fill={`url(#${gold})`} stroke={shadow} strokeWidth="1" />
      <circle cx="128" cy="564" r="2.6" fill="#FFF6D8" opacity="0.85" />
    </g>
  );
}

export function PortraitLaurel({ className = '', tone = 'gold' }: { className?: string; tone?: OrnamentTone }) {
  const raw = useUid('laurel');
  const gold = `${raw}-gold`;
  const gold2 = `${raw}-gold2`;
  const shadow = `${raw}-shadow`;
  const blur = `${raw}-blur`;
  const palette = TONES[tone];
  return (
    <svg viewBox="0 0 560 620" className={className} aria-hidden="true">
      <defs>
        <GoldStops id={gold} stops={palette.stopsA} />
        <GoldStops id={gold2} stops={palette.stopsB} x1="0" y1="1" x2="1" y2="0" />
        <filter id={blur} x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor={palette.drop} floodOpacity={tone === 'gold' ? 0.5 : 0.2} />
        </filter>
      </defs>
      <g filter={`url(#${blur})`}>
        <LaurelSide gold={gold} gold2={gold2} shadow={shadow} highlight={palette.highlight} />
        <g transform="translate(560 0) scale(-1 1)">
          <LaurelSide gold={gold} gold2={gold2} shadow={shadow} highlight={palette.highlight} />
        </g>
        <g transform="translate(280 50)">
          <path d="M0 0 C20 24 22 52 0 74 C-22 52 -20 24 0 0 Z" fill={`url(#${gold})`} stroke={shadow} strokeWidth="1.1" strokeOpacity="0.5" />
          <path d="M0 16 C8 30 9 48 0 62 C-9 48 -8 30 0 16 Z" fill={`url(#${gold2})`} />
          <path d="M0 22 L0 56" stroke={palette.highlight} strokeWidth="2" strokeLinecap="round" opacity="0.78" />
          <path d="M-12 54 C-34 32 -60 30 -80 44 C-56 48 -38 58 -26 74 Z" fill={`url(#${gold})`} stroke={shadow} strokeWidth="1" strokeOpacity="0.5" />
          <path d="M12 54 C34 32 60 30 80 44 C56 48 38 58 26 74 Z" fill={`url(#${gold})`} stroke={shadow} strokeWidth="1" strokeOpacity="0.5" />
        </g>
        <g transform="translate(280 584)">
          <path d="M-42 0 C-24 -14 24 -14 42 0 C24 14 -24 14 -42 0 Z" fill={`url(#${gold})`} stroke={shadow} strokeWidth="1" strokeOpacity="0.5" />
          <circle r="8" fill={`url(#${gold2})`} stroke={shadow} strokeWidth="1" />
          <circle cx="-2.4" cy="-2.4" r="2.4" fill="#FFF5D2" opacity="0.85" />
        </g>
      </g>
    </svg>
  );
}

export function PortraitCrown({ className = '', tone = 'gold' }: { className?: string; tone?: OrnamentTone }) {
  const raw = useUid('crown');
  const gold = `${raw}-gold`;
  const gold2 = `${raw}-gold2`;
  const shadow = `${raw}-shadow`;
  const blur = `${raw}-blur`;
  const palette = TONES[tone];
  const line = { stroke: shadow, strokeWidth: 1.1, strokeOpacity: 0.52, strokeLinejoin: 'round' as const };
  const side = (mirror: boolean) => (
    <g transform={mirror ? 'translate(560 0) scale(-1 1)' : undefined}>
      <path d="M146 150 C112 124 82 118 54 132 C84 140 106 156 120 176 C128 162 136 154 146 150 Z" fill={`url(#${gold2})`} {...line} />
      <path d="M126 150 C102 140 78 140 60 146" fill="none" stroke={palette.highlight} strokeWidth="2" strokeLinecap="round" opacity="0.72" />
      <path d="M176 132 C148 100 122 80 88 76 C108 92 122 112 130 140 C144 132 160 130 176 132 Z" fill={`url(#${gold})`} {...line} />
      <path d="M118 90 C136 104 148 120 154 136" fill="none" stroke={palette.highlight} strokeWidth="2" strokeLinecap="round" opacity="0.7" />
      <path d="M108 164 C78 158 52 168 34 192 C60 182 84 182 106 190 C104 180 104 172 108 164 Z" fill={`url(#${gold})`} {...line} />
      <circle cx="76" cy="122" r="5" fill={`url(#${gold2})`} stroke={shadow} strokeWidth="0.9" />
      <circle cx="102" cy="190" r="4" fill={`url(#${gold})`} stroke={shadow} strokeWidth="0.8" />
    </g>
  );
  return (
    <svg viewBox="0 0 560 220" className={className} aria-hidden="true">
      <defs>
        <GoldStops id={gold} stops={palette.stopsA} />
        <GoldStops id={gold2} stops={palette.stopsB} x1="0" y1="1" x2="1" y2="0" />
        <filter id={blur} x="-15%" y="-25%" width="130%" height="160%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor={palette.drop} floodOpacity={tone === 'gold' ? 0.42 : 0.16} />
        </filter>
      </defs>
      <g filter={`url(#${blur})`}>
        {side(false)}
        {side(true)}
        <g transform="translate(280 198)">
          <path d="M-128 0 C-74 -14 74 -14 128 0 C74 14 -74 14 -128 0 Z" fill={`url(#${gold})`} {...line} />
          <path d="M-94 -2 C-48 -10 48 -10 94 -2" fill="none" stroke={palette.highlight} strokeWidth="2.4" strokeLinecap="round" opacity="0.75" />
          <path d="M0 -172 C30 -126 32 -64 0 -18 C-32 -64 -30 -126 0 -172 Z" fill={`url(#${gold})`} {...line} />
          <path d="M0 -140 C16 -110 17 -70 0 -38 C-17 -70 -16 -110 0 -140 Z" fill={`url(#${gold2})`} />
          <path d="M0 -128 L0 -52" stroke={palette.highlight} strokeWidth="2.4" strokeLinecap="round" opacity="0.82" />
          <path d="M-22 -28 C-54 -62 -86 -64 -112 -44 C-82 -38 -58 -22 -42 2 C-32 -14 -26 -22 -22 -28 Z" fill={`url(#${gold2})`} {...line} />
          <path d="M22 -28 C54 -62 86 -64 112 -44 C82 -38 58 -22 42 2 C32 -14 26 -22 22 -28 Z" fill={`url(#${gold2})`} {...line} />
          <circle cy="-12" r="17" fill={`url(#${gold})`} stroke={shadow} strokeWidth="1.2" strokeOpacity="0.55" />
          <circle cy="-12" r="10" fill={`url(#${gold2})`} stroke={shadow} strokeWidth="0.9" />
          <circle cy="-12" r="4.2" fill={tone === 'gold' ? '#8A5414' : '#5A3414'} />
          <circle cx="-1.6" cy="-13.6" r="1.4" fill="#FFF5D2" opacity="0.9" />
        </g>
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Default seal / logo                                                */
/* ------------------------------------------------------------------ */

export function DefaultSeal({
  variant = 'azure',
  className = '',
}: {
  variant?: 'azure' | 'emerald' | 'ruby' | 'midnight' | 'plum' | 'saffron' | 'peacock' | 'rose';
  className?: string;
}) {
  const uid = useUid('seal');
  const topArc = `${uid}-top`;
  const bottomArc = `${uid}-bottom`;
  const palette = {
    azure: { paper: '#FFF9EC', ink: '#0C5E8E', gold: '#E9BD5E', lotus: '#1384B8' },
    emerald: { paper: '#F5E6C2', ink: '#0B4A3E', gold: '#E8BC62', lotus: '#0E6E58' },
    ruby: { paper: '#FBEBD2', ink: '#7E1327', gold: '#F2C868', lotus: '#A51C33' },
    midnight: { paper: '#F8E9C9', ink: '#191A22', gold: '#EDC46C', lotus: '#B5852E' },
    plum: { paper: '#F8E7D8', ink: '#3E1E50', gold: '#EBC574', lotus: '#7B3A9A' },
    saffron: { paper: '#FFF8E6', ink: '#7A3412', gold: '#F5D478', lotus: '#D98A24' },
    peacock: { paper: '#EFF5E7', ink: '#063E47', gold: '#E9B99A', lotus: '#0C777A' },
    rose: { paper: '#FFF1EA', ink: '#672D43', gold: '#E8C69E', lotus: '#B86476' },
  }[variant];
  const { paper, ink, gold, lotus } = palette;
  return (
    <svg viewBox="0 0 120 120" className={className} aria-label="Committee seal">
      <defs>
        <path id={topArc} d="M 17 62 A 43 43 0 1 1 103 62" fill="none" />
        <path id={bottomArc} d="M 17 64 A 43 43 0 0 0 103 64" fill="none" />
      </defs>
      <circle cx="60" cy="60" r="58" fill={paper} />
      <circle cx="60" cy="60" r="55.5" fill="none" stroke={gold} strokeWidth="1.4" />
      <circle cx="60" cy="60" r="49" fill={ink} />
      <circle cx="60" cy="60" r="45.5" fill="none" stroke={gold} strokeWidth="1.2" />
      <circle cx="60" cy="60" r="30.5" fill={paper} stroke={gold} strokeWidth="1.8" />
      <text
        fontFamily="'Kantumruy Pro', sans-serif"
        fontSize="9.2"
        fontWeight="700"
        fill={paper}
        letterSpacing="0.1"
      >
        <textPath href={`#${topArc}`} startOffset="50%" textAnchor="middle">
          គណៈកម្មាធិការរៀបចំពិធី
        </textPath>
      </text>
      <text
        fontFamily="'Kantumruy Pro', sans-serif"
        fontSize="9"
        fontWeight="700"
        fill={gold}
        letterSpacing="0.1"
      >
        <textPath href={`#${bottomArc}`} startOffset="50%" textAnchor="middle">
          រាជធានីភ្នំពេញ
        </textPath>
      </text>
      {/* lotus emblem */}
      <g>
        <path d="M60 44 C67 51 67 60 60 67 C53 60 53 51 60 44 Z" fill={lotus} />
        <path d="M45 57 C53 54 59 58 60 67 C52 70 46 66 45 57 Z" fill={gold} />
        <path d="M75 57 C67 54 61 58 60 67 C68 70 74 66 75 57 Z" fill={gold} />
        <path d="M48 70 C54 73 66 73 72 70" fill="none" stroke={lotus} strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="60" cy="70" r="2.6" fill={ink} />
        <circle cx="60" cy="59" r="1.7" fill="#FFF8E4" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Small kbach divider                                                */
/* ------------------------------------------------------------------ */

export function KbachDivider({ className = '' }: { className?: string }) {
  const raw = useUid('div');
  const gold = `${raw}-gold`;
  return (
    <svg viewBox="0 0 420 34" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gold} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#E9B44C" stopOpacity="0" />
          <stop offset="0.2" stopColor="#F4CE72" />
          <stop offset="0.5" stopColor="#FFF0BC" />
          <stop offset="0.8" stopColor="#F4CE72" />
          <stop offset="1" stopColor="#E9B44C" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M8 17 H160 M260 17 H412" stroke={`url(#${gold})`} strokeWidth="1.6" strokeLinecap="round" />
      <g transform="translate(210 17)" fill={`url(#${gold})`}>
        <path d="M0 -15 C8 -7 8 7 0 15 C-8 7 -8 -7 0 -15 Z" />
        <path d="M-9 0 C-19 -7 -31 -7 -42 0 C-31 7 -19 7 -9 0 Z" />
        <path d="M9 0 C19 -7 31 -7 42 0 C31 7 19 7 9 0 Z" />
        <circle r="4.6" fill="#9A6119" />
        <circle cx="-1.4" cy="-1.4" r="1.5" fill="#FFF7DA" />
      </g>
      <circle cx="170" cy="17" r="2.2" fill="#F4CE72" />
      <circle cx="250" cy="17" r="2.2" fill="#F4CE72" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Ruby sunburst backdrop                                             */
/* ------------------------------------------------------------------ */

export function RubySunburst({
  className = '',
  colorA = '#FFD88A',
  colorB = '#FFE8B0',
  ringColor = '#F0C46A',
}: {
  className?: string;
  colorA?: string;
  colorB?: string;
  ringColor?: string;
}) {
  const rays = Array.from({ length: 48 }, (_, index) => {
    const angle = (index * 360) / 48;
    const rad = (angle * Math.PI) / 180;
    const spread = (Math.PI / 180) * 2.1;
    const length = 1900;
    return {
      x1: Math.cos(rad - spread) * length,
      y1: Math.sin(rad - spread) * length,
      x2: Math.cos(rad + spread) * length,
      y2: Math.sin(rad + spread) * length,
      wide: index % 2 === 0,
    };
  });
  return (
    <svg className={className} viewBox="0 0 1080 1620" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g transform="translate(540 430)">
        {rays.map((ray, index) => (
          <path
            key={index}
            d={`M0 0 L${ray.x1} ${ray.y1} L${ray.x2} ${ray.y2} Z`}
            fill={ray.wide ? colorA : colorB}
            opacity={ray.wide ? 0.075 : 0.035}
          />
        ))}
        <circle r="330" fill="none" stroke={ringColor} strokeWidth="1.5" opacity="0.16" />
        <circle r="470" fill="none" stroke={ringColor} strokeWidth="1" opacity="0.12" />
        <circle r="620" fill="none" stroke={ringColor} strokeWidth="1" opacity="0.1" strokeDasharray="2 14" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Kbach Angkor crown crest (360 × 160)                               */
/* ------------------------------------------------------------------ */

export function KbachCrest({ className = '', tone = 'bronze' }: { className?: string; tone?: OrnamentTone }) {
  const raw = useUid('crest');
  const gold = `${raw}-gold`;
  const gold2 = `${raw}-gold2`;
  const shadow = `${raw}-shadow`;
  const blur = `${raw}-blur`;
  const palette = TONES[tone];
  const line = { stroke: shadow, strokeWidth: 1.1, strokeOpacity: 0.5, strokeLinejoin: 'round' as const };

  const side = (mirror: boolean) => (
    <g transform={mirror ? 'translate(360 0) scale(-1 1)' : undefined}>
      {/* ascending side petals */}
      <path d="M160 84 C140 54 112 42 82 50 C110 60 128 78 138 102 C146 92 152 86 160 84 Z" fill={`url(#${gold})`} {...line} />
      <path d="M96 58 C116 66 130 80 138 94" fill="none" stroke={palette.highlight} strokeWidth="2" strokeLinecap="round" opacity="0.8" />
      <path d="M150 114 C126 94 96 96 80 116 C66 134 44 138 30 124 C18 110 28 88 48 90 C62 92 66 110 56 118 C50 108 40 108 38 118 C36 128 50 134 60 124 C72 110 70 96 54 92" fill="none" stroke={`url(#${gold})`} strokeWidth="7.5" strokeLinecap="round" />
      <path d="M148 110 C126 92 98 94 82 112" fill="none" stroke={palette.highlight} strokeWidth="2.2" strokeLinecap="round" opacity="0.75" />
      {/* lower leaf */}
      <path d="M156 118 C132 108 106 112 88 130 C112 132 132 140 146 154 C150 140 154 128 156 118 Z" fill={`url(#${gold2})`} {...line} />
      <path d="M104 122 C122 122 136 130 144 142" fill="none" stroke={palette.highlight} strokeWidth="2" strokeLinecap="round" opacity="0.75" />
      <circle cx="112" cy="84" r="4.6" fill={`url(#${gold2})`} stroke={shadow} strokeWidth="0.8" />
      <circle cx="92" cy="144" r="3.4" fill={`url(#${gold})`} />
    </g>
  );

  return (
    <svg viewBox="0 0 360 160" className={className} aria-hidden="true">
      <defs>
        <GoldStops id={gold} stops={palette.stopsA} />
        <GoldStops id={gold2} stops={palette.stopsB} x1="0" y1="1" x2="1" y2="0" />
        <filter id={blur} x="-15%" y="-20%" width="130%" height="140%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor={palette.drop} floodOpacity={tone === 'gold' ? 0.35 : 0.14} />
        </filter>
      </defs>
      <g filter={`url(#${blur})`}>
        {side(false)}
        {side(true)}
        {/* central lotus spire */}
        <path d="M180 6 C200 32 202 64 180 92 C158 64 160 32 180 6 Z" fill={`url(#${gold})`} {...line} />
        <path d="M180 24 C190 42 191 62 180 78 C169 62 170 42 180 24 Z" fill={`url(#${gold2})`} />
        <path d="M180 26 L180 74" stroke={palette.highlight} strokeWidth="2.4" strokeLinecap="round" opacity="0.85" />
        {/* side lotus petals */}
        <path d="M164 94 C146 74 120 72 102 88 C122 90 138 102 148 118 C154 108 158 100 164 94 Z" fill={`url(#${gold2})`} {...line} />
        <path d="M196 94 C214 74 240 72 258 88 C238 90 222 102 212 118 C206 108 202 100 196 94 Z" fill={`url(#${gold2})`} {...line} />
        {/* medallion */}
        <circle cx="180" cy="116" r="17" fill={`url(#${gold})`} stroke={shadow} strokeWidth="1.2" strokeOpacity="0.6" />
        <circle cx="180" cy="116" r="10.5" fill={`url(#${gold2})`} stroke={shadow} strokeWidth="0.9" />
        <circle cx="180" cy="116" r="4.4" fill={tone === 'gold' ? '#8A5414' : '#5A3414'} />
        <circle cx="178" cy="114" r="1.5" fill="#FFF5D2" opacity="0.9" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Kbach Chan medallion halo (600 × 600)                              */
/* ------------------------------------------------------------------ */

export function KbachHalo({ className = '', tone = 'bronze' }: { className?: string; tone?: OrnamentTone }) {
  const raw = useUid('halo');
  const gold = `${raw}-gold`;
  const gold2 = `${raw}-gold2`;
  const shadow = `${raw}-shadow`;
  const palette = TONES[tone];
  return (
    <svg viewBox="0 0 600 600" className={className} aria-hidden="true">
      <defs>
        <GoldStops id={gold} stops={palette.stopsA} />
        <GoldStops id={gold2} stops={palette.stopsB} x1="0" y1="1" x2="1" y2="0" />
      </defs>
      <g transform="translate(300 300)" fill="none" stroke={shadow}>
        <circle r="286" strokeWidth="2" opacity="0.55" />
        <circle r="270" strokeWidth="1.2" opacity="0.5" />
        <circle r="272" strokeWidth="6" opacity="0.5" strokeDasharray="1 16" strokeLinecap="round" />
        {Array.from({ length: 16 }).map((_, index) => (
          <g key={`a-${index}`} transform={`rotate(${index * 22.5})`}>
            <path d="M0 -70 C34 -116 34 -190 0 -252 C-34 -190 -34 -116 0 -70 Z" fill={`url(#${gold})`} fillOpacity="0.38" strokeWidth="1.6" />
            <path d="M0 -92 L0 -226" stroke={palette.highlight} strokeWidth="1.8" opacity="0.6" />
          </g>
        ))}
        {Array.from({ length: 8 }).map((_, index) => (
          <g key={`b-${index}`} transform={`rotate(${index * 45 + 22.5})`}>
            <path d="M0 -56 C26 -92 28 -138 0 -184 C-28 -138 -26 -92 0 -56 Z" fill={`url(#${gold2})`} fillOpacity="0.55" strokeWidth="1.6" />
            <path d="M0 -72 L0 -160" stroke={palette.highlight} strokeWidth="1.6" opacity="0.55" />
          </g>
        ))}
        <circle r="62" fill={`url(#${gold})`} fillOpacity="0.5" strokeWidth="2" />
        <circle r="42" fill="none" strokeWidth="1.6" />
        <circle r="18" fill={`url(#${gold2})`} fillOpacity="0.8" strokeWidth="1.6" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Signature background motifs for the expanded decorative styles    */
/* ------------------------------------------------------------------ */

export function SaffronBloom({
  className = '',
  colorA = '#FFE3A0',
  colorB = '#FFF1BE',
}: {
  className?: string;
  colorA?: string;
  colorB?: string;
}) {
  const uid = useUid('saffron');
  return (
    <svg className={className} width="100%" height="100%" aria-hidden="true" preserveAspectRatio="none">
      <defs>
        <pattern id={uid} width="150" height="150" patternUnits="userSpaceOnUse">
          <g fill="none" stroke={colorA} strokeWidth="1.4" opacity="0.62">
            <path d="M75 44 C87 55 87 69 75 80 C63 69 63 55 75 44 Z" />
            <path d="M75 106 C87 95 87 81 75 70 C63 81 63 95 75 106 Z" />
            <path d="M44 75 C55 63 69 63 80 75 C69 87 55 87 44 75 Z" />
            <path d="M106 75 C95 63 81 63 70 75 C81 87 95 87 106 75 Z" />
            <circle cx="75" cy="75" r="9" />
            <path d="M0 0 L18 18 M150 0 L132 18 M0 150 L18 132 M150 150 L132 132" opacity="0.5" />
          </g>
          <g fill={colorB} opacity="0.52">
            <circle cx="75" cy="75" r="3.2" />
            <circle cx="0" cy="0" r="2.6" />
            <circle cx="150" cy="0" r="2.6" />
            <circle cx="0" cy="150" r="2.6" />
            <circle cx="150" cy="150" r="2.6" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${uid})`} />
    </svg>
  );
}

export function PeacockStars({
  className = '',
  colorA = '#9BE0D4',
  colorB = '#D6F2E8',
}: {
  className?: string;
  colorA?: string;
  colorB?: string;
}) {
  const uid = useUid('peacock');
  return (
    <svg className={className} width="100%" height="100%" aria-hidden="true" preserveAspectRatio="none">
      <defs>
        <pattern id={uid} width="160" height="160" patternUnits="userSpaceOnUse">
          <g fill="none" stroke={colorA} strokeWidth="1.2" opacity="0.56">
            <path d="M80 0 L160 80 L80 160 L0 80 Z" />
            <path d="M80 24 L136 80 L80 136 L24 80 Z" opacity="0.55" />
            <path d="M80 58 C85 70 90 75 102 80 C90 85 85 90 80 102 C75 90 70 85 58 80 C70 75 75 70 80 58 Z" />
            <path d="M0 0 L20 20 M160 0 L140 20 M0 160 L20 140 M160 160 L140 140" opacity="0.45" />
          </g>
          <g fill={colorB} opacity="0.58">
            <circle cx="80" cy="80" r="2.6" />
            <circle cx="0" cy="0" r="2.2" />
            <circle cx="160" cy="0" r="2.2" />
            <circle cx="0" cy="160" r="2.2" />
            <circle cx="160" cy="160" r="2.2" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${uid})`} />
    </svg>
  );
}

export function RoseArches({
  className = '',
  colorA = '#F4C6C1',
  colorB = '#FFE1D6',
}: {
  className?: string;
  colorA?: string;
  colorB?: string;
}) {
  const uid = useUid('rose');
  return (
    <svg className={className} width="100%" height="100%" aria-hidden="true" preserveAspectRatio="none">
      <defs>
        <pattern id={uid} width="180" height="220" patternUnits="userSpaceOnUse">
          <g fill="none" stroke={colorA} strokeWidth="1.25" opacity="0.52">
            <path d="M20 200 V96 C20 48 56 18 90 18 C124 18 160 48 160 96 V200" />
            <path d="M38 200 V98 C38 61 61 37 90 37 C119 37 142 61 142 98 V200" opacity="0.6" />
            <path d="M90 18 C80 35 80 47 90 58 C100 47 100 35 90 18 Z" />
            <path d="M90 178 C78 163 62 162 50 174 C64 181 77 181 90 178 Z" />
            <path d="M90 178 C102 163 118 162 130 174 C116 181 103 181 90 178 Z" />
            <circle cx="90" cy="200" r="4" />
            <path d="M0 18 H12 M168 18 H180 M0 202 H12 M168 202 H180" opacity="0.5" />
          </g>
          <circle cx="90" cy="18" r="2.4" fill={colorB} opacity="0.6" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${uid})`} />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Brand mark (header + sidebar)                                      */
/* ------------------------------------------------------------------ */

export function BrandMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="13" fill="#0F2C26" />
      <rect x="1" y="1" width="46" height="46" rx="12" fill="none" stroke="#D7AE5B" strokeOpacity="0.55" />
      <g transform="translate(24 24)">
        <path d="M0 -17 C6 -10 7 -5 0 1 C-7 -5 -6 -10 0 -17 Z" fill="#F3CF7A" />
        <path d="M0 17 C-6 10 -7 5 0 -1 C7 5 6 10 0 17 Z" fill="#D9A441" />
        <path d="M-17 0 C-10 -6 -5 -7 1 0 C-5 7 -10 6 -17 0 Z" fill="#E7B956" />
        <path d="M17 0 C10 6 5 7 -1 0 C5 -7 10 -6 17 0 Z" fill="#F3CF7A" />
        <circle r="3.4" fill="#FFF6D9" />
        <circle r="1.5" fill="#0F2C26" />
      </g>
    </svg>
  );
}

/** Original procedural curves; no reference artwork or traced paths. */
export function RiverRipples({ colorA, colorB }: { colorA: string; colorB: string }) {
  return (
    <svg width="100%" height="100%" viewBox="0 0 1080 1620" preserveAspectRatio="none" aria-hidden="true">
      <g fill="none" strokeLinecap="round">
        {Array.from({ length: 13 }, (_, i) => (
          <path key={i}
            d={`M-80 ${1370 + i * 22} C180 ${1250 + i * 25} 330 ${1560 + i * 9} 590 ${1440 + i * 19} S920 ${1370 + i * 22} 1160 ${1480 + i * 17}`}
            stroke={i % 4 === 0 ? colorB : colorA}
            strokeWidth={i % 4 === 0 ? 2.2 : 1.2}
            opacity={0.18 + i * 0.035} />
        ))}
        {Array.from({ length: 7 }, (_, i) => (
          <path key={i}
            d={`M-50 ${110 + i * 22} C90 ${30 + i * 18} 160 ${260 + i * 12} 260 ${150 + i * 17} M820 ${150 + i * 17} C920 ${260 + i * 12} 990 ${30 + i * 18} 1130 ${110 + i * 22}`}
            stroke={colorA} strokeWidth="1.3" opacity={0.22 - i * 0.02} />
        ))}
      </g>
    </svg>
  );
}

/** Original open seed-petal sprigs, confined to the side margins. */
export function PetalMargins({ colorA, colorB }: { colorA: string; colorB: string }) {
  return (
    <svg width="100%" height="100%" viewBox="0 0 1080 1620" preserveAspectRatio="none" aria-hidden="true">
      {[false, true].map((right) => (
        <g key={String(right)} transform={right ? 'translate(1080 1620) rotate(180)' : undefined}>
          <path d="M32 1430 C142 1210 12 1050 64 830 S126 450 40 200"
            fill="none" stroke={colorB} strokeWidth="1.6" opacity=".5" />
          {[290, 490, 720, 960, 1190, 1370].map((y, i) => (
            <g key={y} transform={`translate(${i % 2 ? 68 : 46} ${y}) rotate(${i % 2 ? -18 : 16})`}
              fill="none" stroke={colorA} strokeWidth="1.5" opacity={i % 2 ? 0.48 : 0.3}>
              <path d="M0 32 C-40 7 -42 -34 -14 -64 C10 -32 15 4 0 32 Z" />
              <path d="M0 32 C12 -4 45 -24 64 -18 C61 14 33 37 0 32 Z" />
              <path d="M0 32 Q-5 -2 -14 -40 M0 32 Q23 10 45 -8" strokeWidth=".8" />
              <circle cx="18" cy="-49" r="3" fill={colorB} stroke="none" />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}
