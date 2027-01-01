export type TemplateId =
  | 'azure'
  | 'emerald'
  | 'ruby'
  | 'ivory'
  | 'midnight'
  | 'plum'
  | 'emerald-blessing'
  | 'saffron'
  | 'peacock'
  | 'rose'
  | 'mekong'
  | 'coral';
export type LayoutId = 'arch' | 'oval' | 'editorial' | 'circle';

export type PatternId =
  | 'none'
  | 'lattice'
  | 'weave'
  | 'sunburst'
  | 'weave-sunburst'
  | 'lattice-sunburst'
  | 'paper'
  | 'saffron-bloom'
  | 'peacock-stars'
  | 'rose-arches'
  | 'river-ripples'
  | 'petal-margins';

/** Legacy combined IDs remain readable; frame controls write a frame style id. */
export type BorderId =
  | 'kbach'
  | 'frame'
  | 'single'
  | 'triple'
  | 'dashed'
  | 'dotted'
  | 'corners'
  | 'none'
  | 'lotus-fan'
  | 'botanical'
  | 'river-scroll'
  | 'stepped-diamond';
export type OrnamentId = 'none' | 'kbach' | 'lotus-fan' | 'botanical' | 'river-scroll' | 'stepped-diamond';
export const ORNAMENT_IDS: OrnamentId[] = ['none', 'kbach', 'lotus-fan', 'botanical', 'river-scroll', 'stepped-diamond'];
export const FRAME_IDS = ['none', 'single', 'frame', 'triple', 'dashed', 'dotted'] as const;
export type FrameBorderId = (typeof FRAME_IDS)[number];
export interface DecorationSettings {
  ornament: OrnamentId;
  /** Null follows the layout's original geometry. Dimensions use 1080px artboard units. */
  borderInset: number | null;
  /** Per-axis inset overrides; legacy `borderInset` remains the uniform fallback. */
  borderInsetX: number | null;
  borderInsetY: number | null;
  borderGap: number | null;
  borderWidth: number;
  borderOpacity: number;
  ornamentSize: number;
  ornamentMargin: number | null;
  /** Per-axis margin overrides; legacy `ornamentMargin` remains the uniform fallback. */
  ornamentMarginX: number | null;
  ornamentMarginY: number | null;
  ornamentOpacity: number;
  ornamentPlacement: 'all' | 'top' | 'bottom' | 'diagonal';
  contentPaddingX: number;
  contentPaddingY: number;
}
export const DEFAULT_DECORATION: DecorationSettings = {
  ornament: 'kbach', borderInset: null, borderInsetX: null, borderInsetY: null,
  borderGap: null, borderWidth: 1, borderOpacity: 1,
  ornamentSize: 1, ornamentMargin: null, ornamentMarginX: null, ornamentMarginY: null,
  ornamentOpacity: 1, ornamentPlacement: 'all', contentPaddingX: 0, contentPaddingY: 0,
};

/** Shared by hydration, import and curated recipe application. */
export function normalizeDecoration(value: Partial<DecorationSettings> & { border?: unknown }): DecorationSettings & { border: FrameBorderId; ornament: OrnamentId } {
  const legacy = value.border === 'kbach-dots' ? 'kbach' : value.border;
  const known = typeof legacy === 'string'
    && (['corners', ...ORNAMENT_IDS, ...FRAME_IDS] as string[]).includes(legacy);
  const border = known ? legacy as string : 'frame';
  const isFrameStyle = (FRAME_IDS as readonly string[]).includes(border);
  const inferred: OrnamentId = isFrameStyle ? 'none'
    : border === 'corners' ? 'kbach'
    : ORNAMENT_IDS.includes(border as OrnamentId) ? border as OrnamentId : 'kbach';
  const bounded = (v: unknown, min: number, max: number, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
  const nullable = (v: unknown, max: number) => typeof v === 'number' && Number.isFinite(v)
    ? Math.max(0, Math.min(max, v)) : null;
  return {
    border: border === 'corners' ? 'none' : isFrameStyle ? border as FrameBorderId : 'frame',
    ornament: ORNAMENT_IDS.includes(value.ornament as OrnamentId) ? value.ornament! : inferred,
    borderInset: nullable(value.borderInset, 160),
    borderInsetX: nullable(value.borderInsetX, 160),
    borderInsetY: nullable(value.borderInsetY, 160),
    borderGap: nullable(value.borderGap, 60),
    borderWidth: bounded(value.borderWidth, 0.25, 4, 1),
    borderOpacity: bounded(value.borderOpacity, 0, 1, 1),
    ornamentSize: bounded(value.ornamentSize, 0.4, 1.8, 1),
    ornamentMargin: nullable(value.ornamentMargin, 180),
    ornamentMarginX: nullable(value.ornamentMarginX, 180),
    ornamentMarginY: nullable(value.ornamentMarginY, 180),
    ornamentOpacity: bounded(value.ornamentOpacity, 0, 1, 1),
    ornamentPlacement: ['all', 'top', 'bottom', 'diagonal'].includes(value.ornamentPlacement ?? '')
      ? value.ornamentPlacement! : 'all',
    contentPaddingX: bounded(value.contentPaddingX, 0, 120, 0),
    contentPaddingY: bounded(value.contentPaddingY, 0, 160, 0),
  };
}

export function decorationGeometry(layout: LayoutId, ornament: OrnamentId) {
  return {
    inset: layout === 'circle' ? 48 : layout === 'arch' ? 30 : layout === 'editorial' ? 28 : 24,
    gap: layout === 'circle' ? 18 : layout === 'arch' ? 15 : 13,
    margin: layout === 'circle' ? 80 : layout === 'arch' ? 24 : 22,
    size: ornament !== 'kbach' ? 176 : layout === 'circle' ? 240 : layout === 'arch' ? 214 : layout === 'editorial' ? 160 : 188,
  };
}

export function resolvedBorderInset(
  poster: Pick<PosterState, 'layout' | 'borderInset' | 'borderInsetX' | 'borderInsetY'>,
) {
  const fallback = decorationGeometry(poster.layout, 'kbach').inset;
  const valid = (value: unknown) => typeof value === 'number' && Number.isFinite(value) ? value : null;
  const uniform = valid(poster.borderInset) ?? fallback;
  return {
    x: valid(poster.borderInsetX) ?? uniform,
    y: valid(poster.borderInsetY) ?? uniform,
  };
}

export function resolvedOrnamentMargin(
  poster: Pick<PosterState, 'layout' | 'ornament' | 'ornamentMargin' | 'ornamentMarginX' | 'ornamentMarginY'>,
) {
  const fallback = decorationGeometry(poster.layout, poster.ornament).margin;
  const valid = (value: unknown) => typeof value === 'number' && Number.isFinite(value) ? value : null;
  const uniform = valid(poster.ornamentMargin) ?? fallback;
  return {
    x: valid(poster.ornamentMarginX) ?? uniform,
    y: valid(poster.ornamentMarginY) ?? uniform,
  };
}

export type PortraitShapeId = 'arch' | 'oval' | 'circle' | 'rounded' | 'hexagon' | 'diamond';
export const PORTRAIT_SHAPE_IDS: PortraitShapeId[] = ['arch', 'oval', 'circle', 'rounded', 'hexagon', 'diamond'];

export interface PortraitShapeDefinition {
  id: PortraitShapeId;
  name: string;
  hint: string;
}

export const PORTRAIT_SHAPES: Record<PortraitShapeId, PortraitShapeDefinition> = {
  arch: { id: 'arch', name: 'Arch', hint: 'Ceremonial arched frame with a rounded crown.' },
  oval: { id: 'oval', name: 'Oval', hint: 'Soft courtly oval frame.' },
  circle: { id: 'circle', name: 'Circle', hint: 'Compact circular medallion frame.' },
  rounded: { id: 'rounded', name: 'Rounded', hint: 'Modern portrait card with soft corners.' },
  hexagon: { id: 'hexagon', name: 'Hexagon', hint: 'Faceted geometric frame with pointed ends.' },
  diamond: { id: 'diamond', name: 'Diamond', hint: 'Regal lozenge frame with crisp facets.' },
};

export type PortraitDecorId = 'none' | 'pedestal' | 'wreath' | 'sunburst' | 'laurel' | 'crown';
export const PORTRAIT_DECOR_IDS: PortraitDecorId[] = ['none', 'pedestal', 'wreath', 'sunburst', 'laurel', 'crown'];

export interface PortraitDecorDefinition {
  id: PortraitDecorId;
  name: string;
  hint: string;
}

export const PORTRAIT_DECORS: Record<PortraitDecorId, PortraitDecorDefinition> = {
  none: { id: 'none', name: 'None', hint: 'A clean frame with no added ornament.' },
  pedestal: { id: 'pedestal', name: 'Lotus pedestal', hint: 'Golden lotus blossoms resting beneath the portrait.' },
  wreath: { id: 'wreath', name: 'Gold wreath', hint: 'A laurel wreath encircling the frame.' },
  sunburst: { id: 'sunburst', name: 'Sunburst halo', hint: 'Radiating ceremonial rays behind the portrait.' },
  laurel: { id: 'laurel', name: 'Laurel branches', hint: 'Paired leafy branches framing both sides.' },
  crown: { id: 'crown', name: 'Kbach crown', hint: 'A lotus crown crest above the portrait.' },
};

export function isPortraitShape(value: unknown): value is PortraitShapeId {
  return typeof value === 'string' && (PORTRAIT_SHAPE_IDS as string[]).includes(value);
}

export function isPortraitDecor(value: unknown): value is PortraitDecorId {
  return typeof value === 'string' && (PORTRAIT_DECOR_IDS as string[]).includes(value);
}

/** Decorations that suit each portrait frame silhouette. */
export const PORTRAIT_SHAPE_DECORS: Record<PortraitShapeId, PortraitDecorId[]> = {
  arch: ['none', 'pedestal', 'wreath', 'sunburst', 'laurel', 'crown'],
  oval: ['none', 'pedestal', 'sunburst', 'laurel', 'crown'],
  circle: ['none', 'wreath', 'sunburst', 'laurel'],
  rounded: ['none', 'pedestal', 'wreath', 'sunburst', 'laurel', 'crown'],
  hexagon: ['none', 'sunburst', 'crown'],
  diamond: ['none', 'sunburst', 'laurel', 'crown'],
};

export function compatiblePortraitDecors(shape: PortraitShapeId): PortraitDecorId[] {
  return PORTRAIT_SHAPE_DECORS[shape] ?? PORTRAIT_DECOR_IDS;
}

export function isPortraitDecorCompatible(shape: PortraitShapeId, decor: PortraitDecorId): boolean {
  return compatiblePortraitDecors(shape).includes(decor);
}

/** Preferred fallback when a shape change makes the current decoration incompatible. */
export function defaultPortraitDecorForShape(shape: PortraitShapeId): PortraitDecorId {
  if (shape === 'arch') return 'pedestal';
  if (shape === 'oval') return 'laurel';
  if (shape === 'circle') return 'wreath';
  if (shape === 'rounded') return 'crown';
  return 'sunburst';
}

/** Legacy posters keep the portrait frame their layout used to draw. */
export function defaultPortraitShapeForLayout(layout: LayoutId): PortraitShapeId {
  if (layout === 'circle') return 'circle';
  if (layout === 'arch') return 'arch';
  return 'oval';
}

export function defaultPortraitDecorForLayout(layout: LayoutId): PortraitDecorId {
  if (layout === 'arch') return 'pedestal';
  if (layout === 'circle') return 'none';
  return 'laurel';
}

export type ArtboardFormat = 'print' | 'feed' | 'square' | 'story';

export interface ArtboardDefinition {
  id: ArtboardFormat;
  label: string;
  khmerLabel: string;
  width: number;
  height: number;
  ratio: string;
  hint: string;
}

/** Output artboards. Geometry is authored at 1080px wide and reflows by format. */
export const ARTBOARDS: Record<ArtboardFormat, ArtboardDefinition> = {
  print: {
    id: 'print',
    label: '2:3 Poster',
    khmerLabel: '2:3 បញ្ឈរ',
    width: 1080,
    height: 1620,
    ratio: '2:3',
    hint: 'Classic poster and print format',
  },
  feed: {
    id: 'feed',
    label: '4:5 Feed',
    khmerLabel: '4:5 ហ្វីត',
    width: 1080,
    height: 1350,
    ratio: '4:5',
    hint: 'Facebook and Instagram feed posts',
  },
  square: {
    id: 'square',
    label: '1:1 Square',
    khmerLabel: '1:1 ការ៉េ',
    width: 1080,
    height: 1080,
    ratio: '1:1',
    hint: 'Square posts and profile cards',
  },
  story: {
    id: 'story',
    label: '9:16 Story',
    khmerLabel: '9:16 ស្តូរី',
    width: 1080,
    height: 1920,
    ratio: '9:16',
    hint: 'Stories, Reels and TikTok covers',
  },
};

export const ARTBOARD_IDS: ArtboardFormat[] = ['print', 'feed', 'square', 'story'];

export type MotionId = 'none' | 'ceremonial' | 'gentle' | 'festive';

export interface MotionDefinition {
  id: MotionId;
  label: string;
  khmerLabel: string;
  hint: string;
}

export const MOTIONS: Record<MotionId, MotionDefinition> = {
  none: {
    id: 'none',
    label: 'Still',
    khmerLabel: 'គ្មានចលនា',
    hint: 'No motion — a classic still poster.',
  },
  ceremonial: {
    id: 'ceremonial',
    label: 'Ceremonial',
    khmerLabel: 'ពិធី',
    hint: 'Pattern, portrait and text pop in one after another, with a soft glow and sheen.',
  },
  gentle: {
    id: 'gentle',
    label: 'Gentle',
    khmerLabel: 'ទន់ភ្លន់',
    hint: 'Ambient motion only — pattern drift, portrait float, soft glow and a slow frame sheen.',
  },
  festive: {
    id: 'festive',
    label: 'Festive',
    khmerLabel: 'បុណ្យ',
    hint: 'A faster pop-in reveal with a stronger sheen and sparkling kbach corners.',
  },
};

export const MOTION_IDS: MotionId[] = ['none', 'gentle', 'ceremonial', 'festive'];

export type TextRole = 'opening' | 'headline' | 'address' | 'name' | 'role' | 'message' | 'footer';
export type TextOrderId = TextRole;
export type TextSizes = Record<TextRole, number>;
export type TypeScale = Record<TextRole, number>;
/** Whole-number steps on a modular scale, relative to the base (message) size. */
export type TypeSteps = Record<TextRole, number>;

/** Shared base size (in em of the composition root) for all message text. */
export const TYPE_BASE_EM = 30;

/**
 * Modular type scale: every role sits on a whole-number step above or below the
 * base size, so sizes grow by one constant ratio instead of arbitrary per-role
 * pixel values. `base * ratio^step` gives the size; the returned multipliers
 * are relative to the shared base.
 *
 * The calibrated role scale (opening 130%, address 115%, sign-off 95%, others
 * 100%) is baked into the base multipliers so every per-role slider defaults
 * to 100% while rendering at those sizes.
 */
export function modularTypeScale(steps: TypeSteps, ratio: number): TypeScale {
  const scale = {} as TypeScale;
  for (const role of Object.keys(steps) as TextRole[]) {
    scale[role] = ratio ** steps[role] * BASE_ROLE_SCALE[role];
  }
  return scale;
}

/** Calibrated base role offsets (applied on top of the modular step ramp). */
export const BASE_ROLE_SCALE: TypeScale = {
  opening: 1.3,
  headline: 1,
  address: 1.15,
  name: 1,
  role: 1,
  message: 1,
  footer: 0.95,
};

export const DEFAULT_TYPE_STEPS: TypeSteps = {
  opening: 0,
  headline: 2,
  address: 0,
  name: 4,
  role: 1,
  message: 0,
  footer: -1,
};

/** Major-second reference ratio (1.125): gentle, readable hierarchy. */
export const DEFAULT_TYPE_RATIO = 1.125;
export const DEFAULT_TYPE_SCALE: TypeScale = modularTypeScale(DEFAULT_TYPE_STEPS, DEFAULT_TYPE_RATIO);

export type OrderGroup = {
  id: string;
  label: string;
  blocks: TextRole[];
};

export const LAYOUTS: Record<
  LayoutId,
  {
    name: string;
    description: string;
    preview: TemplateId;
    orderGroups: OrderGroup[];
    /** Role-to-step mapping on the modular scale. */
    steps: TypeSteps;
    /** Scale ratio for this layout (around the 1.11–1.13 major-second range). */
    ratio: number;
    /** Derived role multipliers; kept for consumers that read the ramp directly. */
    typeScale: TypeScale;
  }
> = {
  arch: {
    name: 'Arched portrait',
    description: 'Opening and occasion above; name and role below the portrait.',
    preview: 'azure',
    orderGroups: [
      { id: 'header', label: 'Heading', blocks: ['opening', 'headline'] },
      { id: 'honoree', label: 'Honoree block', blocks: ['address', 'name', 'role'] },
    ],
    // Arch is the ceremonial hero layout: the name sits below the portrait and
    // gets the strongest step on the ramp, on the 1.125 reference ratio.
    steps: DEFAULT_TYPE_STEPS,
    ratio: 1.125,
    typeScale: modularTypeScale(DEFAULT_TYPE_STEPS, 1.125),
  },
  oval: {
    name: 'Oval court',
    description: 'Opening, occasion and name above; role and message below.',
    preview: 'emerald',
    orderGroups: [
      { id: 'header', label: 'Heading', blocks: ['opening', 'headline'] },
      { id: 'honoree', label: 'Honoree block', blocks: ['address', 'name'] },
      { id: 'body', label: 'Below the portrait', blocks: ['role', 'message'] },
    ],
    // Oval court splits the name above the portrait and the role below it:
    // a slightly tighter ratio keeps both ends reading as a pair.
    steps: DEFAULT_TYPE_STEPS,
    ratio: 1.11,
    typeScale: modularTypeScale(DEFAULT_TYPE_STEPS, 1.11),
  },
  editorial: {
    name: 'Editorial',
    description: 'Opening, occasion, name and role above a smaller portrait.',
    preview: 'ivory',
    orderGroups: [{ id: 'honoree', label: 'Honoree block', blocks: ['address', 'name', 'role'] }],
    // Editorial has no large portrait break in the middle, so a slightly wider
    // ratio lets the occasion lead while labels stay on the same label step.
    steps: DEFAULT_TYPE_STEPS,
    ratio: 1.13,
    typeScale: modularTypeScale(DEFAULT_TYPE_STEPS, 1.13),
  },
  circle: {
    name: 'Circular blessing',
    description: 'Name and role above; occasion below the portrait, with a boxed sign-off.',
    preview: 'emerald-blessing',
    orderGroups: [{ id: 'honoree', label: 'Honoree block', blocks: ['address', 'name', 'role'] }],
    // Circular blessing puts the occasion below the portrait between rules;
    // the name and occasion share the upper steps at a balanced ratio.
    steps: DEFAULT_TYPE_STEPS,
    ratio: 1.115,
    typeScale: modularTypeScale(DEFAULT_TYPE_STEPS, 1.115),
  },
};
export type DisplayFontId =
  | 'moul'
  | 'bayon'
  | 'koulen'
  | 'angkor'
  | 'noto-serif'
  | 'noto-sans'
  | 'preahvihear'
  | 'kdam-thmor'
  | 'odor-mean-chey'
  | 'moulpali'
  | 'dangrek'
  | 'taprom'
  | 'freehand'
  | 'nokora'
  | 'siemreap'
  | 'khmer';
export type BodyFontId =
  | 'noto-serif'
  | 'battambang'
  | 'kantumruy'
  | 'hanuman'
  | 'noto-sans'
  | 'koh-santepheap'
  | 'suwannaphum'
  | 'nokora'
  | 'siemreap';

export interface KhmerFontOption<T extends string> {
  id: T;
  name: string;
  note: string;
  /** Actual CSS family name used by the renderer and export embedder. */
  family: string;
  /** Every weight the preview or export pipeline may request. */
  weights: number[];
}

export const DISPLAY_FONTS: Array<KhmerFontOption<DisplayFontId>> = [
  { id: 'moul', name: 'Moul', note: 'Classic ceremonial', family: 'Moul', weights: [400] },
  { id: 'bayon', name: 'Bayon', note: 'Bold & stately', family: 'Bayon', weights: [400] },
  { id: 'koulen', name: 'Koulen', note: 'Condensed & clear', family: 'Koulen', weights: [400] },
  { id: 'angkor', name: 'Angkor', note: 'Ornate & decorative', family: 'Angkor', weights: [400] },
  { id: 'noto-serif', name: 'Noto Serif Khmer', note: 'Editorial serif', family: 'Noto Serif Khmer', weights: [400, 500, 600, 700, 800] },
  { id: 'noto-sans', name: 'Noto Sans Khmer', note: 'Clean display sans', family: 'Noto Sans Khmer', weights: [400, 500, 600, 700] },
  { id: 'preahvihear', name: 'Preahvihear', note: 'Temple-inspired classic', family: 'Preahvihear', weights: [400] },
  { id: 'kdam-thmor', name: 'Kdam Thmor Pro', note: 'Modern & bold', family: 'Kdam Thmor Pro', weights: [400] },
  { id: 'odor-mean-chey', name: 'Odor Mean Chey', note: 'Rounded traditional', family: 'Odor Mean Chey', weights: [400] },
  { id: 'moulpali', name: 'Moulpali', note: 'Heavy ceremonial', family: 'Moulpali', weights: [400] },
  { id: 'dangrek', name: 'Dangrek', note: 'Strong & condensed', family: 'Dangrek', weights: [400] },
  { id: 'taprom', name: 'Taprom', note: 'Ornate flourish', family: 'Taprom', weights: [400] },
  { id: 'freehand', name: 'Freehand', note: 'Handwritten & warm', family: 'Freehand', weights: [400] },
  { id: 'nokora', name: 'Nokora', note: 'Modern & versatile', family: 'Nokora', weights: [400, 700] },
  { id: 'siemreap', name: 'Siemreap', note: 'Soft & traditional', family: 'Siemreap', weights: [400] },
  { id: 'khmer', name: 'Khmer', note: 'Classic system face', family: 'Khmer', weights: [400] },
];

export const BODY_FONTS: Array<KhmerFontOption<BodyFontId>> = [
  { id: 'noto-serif', name: 'Noto Serif Khmer', note: 'Literary serif', family: 'Noto Serif Khmer', weights: [400, 500, 600, 700, 800] },
  { id: 'battambang', name: 'Battambang', note: 'Traditional & sturdy', family: 'Battambang', weights: [400, 700] },
  { id: 'kantumruy', name: 'Kantumruy Pro', note: 'Clear & modern', family: 'Kantumruy Pro', weights: [400, 500, 600, 700] },
  { id: 'hanuman', name: 'Hanuman', note: 'Classic bookish', family: 'Hanuman', weights: [400, 700] },
  { id: 'noto-sans', name: 'Noto Sans Khmer', note: 'Clean sans-serif', family: 'Noto Sans Khmer', weights: [400, 500, 600, 700] },
  { id: 'koh-santepheap', name: 'Koh Santepheap', note: 'Contemporary & open', family: 'Koh Santepheap', weights: [400, 700] },
  { id: 'suwannaphum', name: 'Suwannaphum', note: 'Traditional serif', family: 'Suwannaphum', weights: [400, 700] },
  { id: 'nokora', name: 'Nokora', note: 'Modern & readable', family: 'Nokora', weights: [400, 700] },
  { id: 'siemreap', name: 'Siemreap', note: 'Soft & readable', family: 'Siemreap', weights: [400] },
];

/** Unique family/weight requests shared by preview warming and export checks. */
export const KHMER_FONT_REQUESTS = Array.from(
  new Map(
    [...DISPLAY_FONTS, ...BODY_FONTS].flatMap((font) =>
      font.weights.map((weight) => [`${font.family}|${weight}`, { family: font.family, weight }] as const),
    ),
  ).values(),
);

export const DEFAULT_TEXT_ORDER: TextOrderId[] = [
  'opening',
  'headline',
  'address',
  'name',
  'role',
  'message',
  'footer',
];

export const TEXT_ROLE_FIELDS: Record<
  TextRole,
  'kicker' | 'headline' | 'salutation' | 'name' | 'role' | 'message' | 'footer'
> = {
  opening: 'kicker',
  headline: 'headline',
  address: 'salutation',
  name: 'name',
  role: 'role',
  message: 'message',
  footer: 'footer',
};

/** Returns `blocks` sorted by their position in the poster's global text order. */
export function orderBlocks(order: TextOrderId[], blocks: TextOrderId[]): TextOrderId[] {
  const rank = new Map(order.map((id, index) => [id, index]));
  return [...blocks].sort(
    (a, b) => (rank.get(a) ?? Number.MAX_SAFE_INTEGER) - (rank.get(b) ?? Number.MAX_SAFE_INTEGER),
  );
}

export interface PatternDefinition {
  id: PatternId;
  name: string;
  hint: string;
}

export const PATTERNS: Record<PatternId, PatternDefinition> = {
  none: { id: 'none', name: 'None', hint: 'Clean background with no pattern layer.' },
  lattice: { id: 'lattice', name: 'Diamond lattice', hint: 'Khmer diamond trellis with small lotus buds.' },
  weave: { id: 'weave', name: 'Silk weave', hint: 'Fine diagonal woven silk texture.' },
  sunburst: { id: 'sunburst', name: 'Sunburst', hint: 'Radiating ceremonial rays behind the portrait.' },
  'weave-sunburst': { id: 'weave-sunburst', name: 'Silk + sunburst', hint: 'Woven silk with radiating rays.' },
  'lattice-sunburst': { id: 'lattice-sunburst', name: 'Lattice + rays', hint: 'Diamond trellis with radiating rays.' },
  paper: { id: 'paper', name: 'Paper grain', hint: 'Subtle dotted paper texture.' },
  'saffron-bloom': { id: 'saffron-bloom', name: 'Saffron bloom', hint: 'Marigold-like petal lattice.' },
  'peacock-stars': { id: 'peacock-stars', name: 'Peacock stars', hint: 'Star-and-diamond celestial motif.' },
  'rose-arches': { id: 'rose-arches', name: 'Rose arches', hint: 'Delicate arched filigree.' },
  'river-ripples': { id: 'river-ripples', name: 'River ripples', hint: 'Fine flowing curves gathered at the edges, with a quiet reading centre.' },
  'petal-margins': { id: 'petal-margins', name: 'Petal margins', hint: 'Airy botanical linework along the margins, leaving the text clear.' },
};

export const PATTERN_IDS: PatternId[] = [
  'none',
  'lattice',
  'weave',
  'sunburst',
  'weave-sunburst',
  'lattice-sunburst',
  'paper',
  'saffron-bloom',
  'peacock-stars',
  'rose-arches',
  'river-ripples',
  'petal-margins',
];

export interface BorderDefinition {
  id: BorderId;
  name: string;
  hint: string;
  features: {
    frame: boolean;
    corners: boolean;
  };
}

export const BORDERS: Record<BorderId, BorderDefinition> = {
  single: {
    id: 'single', name: 'Single frame', hint: 'One thin frame around the poster.',
    features: { frame: true, corners: false },
  },
  'lotus-fan': {
    id: 'lotus-fan',
    name: 'Lotus fans',
    hint: 'Layered petal fans and pearl buds.',
    features: { frame: true, corners: true },
  },
  botanical: {
    id: 'botanical',
    name: 'Botanical sprigs',
    hint: 'Open leafy branches and seed clusters.',
    features: { frame: true, corners: true },
  },
  'river-scroll': {
    id: 'river-scroll',
    name: 'River scrolls',
    hint: 'Flowing nested scrolls and droplets.',
    features: { frame: true, corners: true },
  },
  'stepped-diamond': {
    id: 'stepped-diamond',
    name: 'Stepped diamonds',
    hint: 'Architectural stepped lines and diamond inlays.',
    features: { frame: true, corners: true },
  },
  kbach: {
    id: 'kbach',
    name: 'Frame + kbach',
    hint: 'Mirrored kbach corner rosettes.',
    features: { frame: true, corners: true },
  },
  frame: {
    id: 'frame',
    name: 'Double frame',
    hint: 'Two nested frames with an adjustable gap.',
    features: { frame: true, corners: false },
  },
  triple: {
    id: 'triple',
    name: 'Triple frame',
    hint: 'Three nested frames with adjustable gaps.',
    features: { frame: true, corners: false },
  },
  dashed: {
    id: 'dashed',
    name: 'Dashed frame',
    hint: 'A single frame with a dashed stroke.',
    features: { frame: true, corners: false },
  },
  dotted: {
    id: 'dotted',
    name: 'Dotted frame',
    hint: 'A single frame with rounded dots.',
    features: { frame: true, corners: false },
  },
  corners: {
    id: 'corners',
    name: 'Kbach corners',
    hint: 'Kbach corners without a frame.',
    features: { frame: false, corners: true },
  },
  none: {
    id: 'none',
    name: 'No frame',
    hint: 'No frame around the poster.',
    features: { frame: false, corners: false },
  },
};

export const BORDER_IDS: BorderId[] = [
  'kbach', 'lotus-fan', 'botanical', 'river-scroll', 'stepped-diamond',
  'frame', 'triple', 'dashed', 'dotted', 'corners', 'none',
];

/** Per-role relative sizes default to 100% of the calibrated base ramp. */
export const DEFAULT_TEXT_SIZES: TextSizes = {
  opening: 1,
  headline: 1,
  address: 1,
  name: 1,
  role: 1,
  message: 1,
  footer: 1,
};

export const TEXT_ROLE_OPTIONS: Array<{ id: TextRole; label: string; khmer: string; hint: string }> = [
  { id: 'opening', label: 'Opening', khmer: 'បន្ទាត់បើក', hint: 'Ceremonial opening' },
  { id: 'headline', label: 'Occasion / headline', khmer: 'ចំណងជើម្បី', hint: 'Main heading' },
  { id: 'address', label: 'Addressed to', khmer: 'ជូនចំពោះ', hint: 'Recipient address' },
  { id: 'name', label: 'Honoree name', khmer: 'ឈ្មោះ', hint: 'Primary emphasis' },
  { id: 'role', label: 'Position', khmer: 'តំណែង', hint: 'Recipient position' },
  { id: 'message', label: 'Wishing message', khmer: 'សារជូនពរ', hint: 'Body copy' },
  { id: 'footer', label: 'Sign-off', khmer: 'សារបញ្ចប់', hint: 'Closing line' },
];

export interface SignOff {
  id: string;
  /** Optional version name used in the picker and export file names. */
  label: string;
  text: string;
}

export const MAX_SIGNOFFS = 24;

export interface Recipient {
  id: string;
  /** Legacy profile name displayed when the honoree name is blank. */
  label: string;
  /** Optional portrait applied to the poster when this recipient is chosen. */
  photo: string | null;
  /** Honorific title, e.g. ឯកឧត្តម / លោក / លោកស្រី. */
  title: string;
  name: string;
  role: string;
}

export const HONORIFIC_TITLES = [
  'ឯកឧត្តម',
  'ឧត្តម',
  'លោកជំទាវ',
  'លោកស្រី',
  'លោក',
  'អ្នកឧកញ៉ា',
  'ឧកញ៉ា',
  'កញ្ញា',
  'អ្នកស្រី',
  'អ្នក',
  'សម្តេច',
  'សម្ដេច',
];

/** Splits a legacy combined honorific+name value into title and name. */
export function splitHonorificTitle(
  rawTitle: unknown,
  rawName: unknown,
): { title: string; name: string } {
  const name = typeof rawName === 'string' ? rawName : '';
  const explicitTitle = typeof rawTitle === 'string' ? rawTitle.trim() : '';
  if (explicitTitle || !name.trim()) return { title: explicitTitle, name };
  const match = name.trimStart().match(/^(\S+)\s+([\s\S]+)$/);
  if (match && HONORIFIC_TITLES.includes(match[1])) {
    return { title: match[1], name: match[2].trimStart() };
  }
  return { title: '', name };
}

export function formatHonoreeName(title: string | null | undefined, name: string | null | undefined): string {
  return [title, name]
    .map((part) => (typeof part === 'string' ? part.trim() : ''))
    .filter(Boolean)
    .join(' ');
}

export function formatRecipientName(recipient: Recipient): string {
  const name = recipient.name.split(/\r?\n/).map((line) => line.trim()).find(Boolean);
  return name ? formatHonoreeName(recipient.title, name) : recipient.label.trim() || recipient.title.trim();
}

export const MAX_RECIPIENTS = 24;

export interface PosterState extends DecorationSettings {
  /** Color theme; retained as `template` for compatibility with saved workspaces. */
  template: TemplateId;
  layout: LayoutId;
  /** Portrait frame shape, independent of layout and portrait decoration. */
  portraitShape: PortraitShapeId;
  /** Ornament drawn around the portrait, independent of its shape and layout. */
  portraitDecor: PortraitDecorId;
  /** Output artboard: 2:3 print, 4:5 feed, 1:1 square or 9:16 story. */
  format: ArtboardFormat;
  /** Preview motion preset. Exports stay still until an export path is added. */
  motion: MotionId;
  /** Motion speed multiplier (0.75 slow – 1.5 fast). */
  motionSpeed: number;
  pattern: PatternId;
  patternStrength: number;
  border: BorderId;
  displayFont: DisplayFontId;
  bodyFont: BodyFontId;
  kicker: string;
  headline: string;
  salutation: string;
  /** Honorific title, e.g. ឯកឧត្តម / លោក / លោកស្រី. */
  title: string;
  name: string;
  role: string;
  message: string;
  /** Current sign-off text on this poster. */
  footer: string;
  photo: string;
  portraitSize: number;
  /** Independent ornament adjustments around the portrait. */
  portraitDecorSize: number;
  portraitDecorX: number;
  portraitDecorY: number;
  portraitDecorOpacity: number;
  photoZoom: number;
  photoX: number;
  photoY: number;
  logo: string | null;
  showLogo: boolean;
  /** Text roles hidden on this poster (opening, address, message, etc.). */
  hiddenTextRoles: TextRole[];
  textScale: number;
  /** Relative size per semantic role; 1 keeps the designed type hierarchy. */
  textSizes: TextSizes;
  /** Global order of text roles; each layout applies it within its own stacks. */
  textOrder: TextOrderId[];
  blockGap: number;
  recipientGap: number;
  lineHeight: number;
  shadowStrength: number;
  textShadow: boolean;
}

export interface SampleContent {
  id: string;
  label: string;
  khmerLabel: string;
  description: string;
  content: Pick<PosterState, 'kicker' | 'headline' | 'salutation' | 'title' | 'name' | 'role' | 'message' | 'footer'>;
}

export interface Recipe {
  id: string;
  occasionId: string;
  label: string;
  khmerLabel: string;
  description: string;
  template: TemplateId;
  layout: LayoutId;
  pattern: PatternId;
  patternStrength: number;
  border: BorderId;
  ornament: OrnamentId;
  displayFont: DisplayFontId;
  bodyFont: BodyFontId;
  portraitShape: PortraitShapeId;
  portraitDecor: PortraitDecorId;
  /** Curated typography and spacing defaults for this occasion/style pairing. */
  textScale: number;
  lineHeight: number;
  blockGap: number;
  recipientGap: number;
  shadowStrength: number;
  textShadow: boolean;
}

/** Relative so the same build works from `/` (web) and `views://mainview/` (desktop). */
export const SAMPLE_PHOTO = './images/sample-portrait.svg';

export const SAMPLE_CONTENT: SampleContent[] = [
  {
    id: 'new-year',
    label: 'Khmer New Year',
    khmerLabel: 'ចូលឆ្នាំថ្មី',
    description: 'Traditional Khmer New Year greeting for 2027.',
    content: {
      kicker: 'សារលិខិតអបអរសាទរ',
      headline: 'ក្នុងឱកាសពិធីបុណ្យចូលឆ្នាំថ្មី\nប្រពៃណីជាតិខ្មែរ ឆ្នាំមមែ ព.ស. ២៥៧០',
      salutation: 'សូមគោរពជូនចំពោះ',
      title: 'ឯកឧត្តម',
      name: 'ឈ្មោះអ្នកទទួល',
      role: 'នាយកប្រតិបត្តិ នៃអង្គភាពគំរូ',
      message:
        'យើងខ្ញុំទាំងអស់គ្នា សូមបួងសួងដល់គុណព្រះរតនត្រ័យ និងវត្ថុសក្តិសិទ្ធិទាំងឡាយ សូមជូនពរដល់ឯកឧត្តម និងគ្រួសារ ចូលឆ្នាំថ្មីប្រកបដោយសុខភាពល្អ សុភមង្គល ជោគជ័យ និងវិបុលសុខគ្រប់ប្រការ។ សូមឱ្យឆ្នាំថ្មីនាំមកនូវសេចក្តីសុខ ភាពរីករាយ និងពរជ័យដ៏ប្រពៃដល់គ្រប់គ្នា។',
      footer: 'សូមគោរពជូនពរដោយស្មោះស្ម័គ្រ — គណៈកម្មាធិការរៀបចំពិធី',
    },
  },
  {
    id: 'pchum-ben',
    label: 'Pchum Ben',
    khmerLabel: 'ភ្ជុំបិណ្ឌ',
    description: 'Respectful Pchum Ben wishes for family and colleagues.',
    content: {
      kicker: 'សារលិខិតជូនពរ',
      headline: 'ក្នុងឱកាសពិធីបុណ្យភ្ជុំបិណ្ឌ\nប្រពៃណីជាតិខ្មែរ',
      salutation: 'សូមគោរពជូនចំពោះ',
      title: 'ឯកឧត្តម',
      name: 'ឈ្មោះអ្នកទទួល',
      role: 'នាយកប្រតិបត្តិ នៃអង្គភាពគំរូ',
      message:
        'យើងខ្ញុំទាំងអស់គ្នា សូមបួងសួងដល់គុណព្រះរតនត្រ័យ និងវត្ថុសក្តិសិទ្ធិទាំងឡាយ សូមជូនពរដល់ឯកឧត្តម និងគ្រួសារ ក្នុងឱកាសបុណ្យភ្ជុំបិណ្ឌ ប្រកបដោយសុខភាពល្អ សេចក្តីសុខ និងពរជ័យគ្រប់ប្រការ។ សូមឱ្យគ្រួសារទទួលបានសេចក្តីសុខ និងការគាំទ្រពីមិត្តភក្តិ និងសាច់ញាតិទាំងអស់គ្នា។',
      footer: 'សូមគោរពជូនពរដោយស្មោះស្ម័គ្រ — គណៈកម្មាធិការរៀបចំពិធី',
    },
  },
  {
    id: 'water-festival',
    label: 'Water Festival',
    khmerLabel: 'បុណ្យអុំទូក',
    description: 'Bon Om Touk greetings for the boat racing and moon festival.',
    content: {
      kicker: 'សារលិខិតអបអរសាទរ',
      headline: 'ក្នុងឱកាសពិធីបុណ្យអុំទូក\nបណ្តែតប្រទីប អកអំបុក និងសំពះព្រះខែ',
      salutation: 'សូមគោរពជូនចំពោះ',
      title: 'ឯកឧត្តម',
      name: 'ឈ្មោះអ្នកទទួល',
      role: 'នាយកប្រតិបត្តិ នៃអង្គភាពគំរូ',
      message:
        'យើងខ្ញុំទាំងអស់គ្នា សូមអបអរសាទរពិធីបុណ្យអុំទូក ហើយសូមបួងសួងជូនពរដល់ឯកឧត្តម និងគ្រួសារ ទទួលបានសុខភាពល្អ សុភមង្គល និងជោគជ័យគ្រប់ប្រការ។ សូមឱ្យពិធីបុណ្យនេះនាំមកនូវសេចក្តីរីករាយ និងពរជ័យដល់គ្រប់គ្នា។',
      footer: 'សូមគោរពជូនពរដោយស្មោះស្ម័គ្រ — គណៈកម្មាធិការរៀបចំពិធី',
    },
  },
  {
    id: 'visak-bochea',
    label: 'Visak Bochea',
    khmerLabel: 'វិសាខបូជា',
    description: 'Serene wishes for Visak Bochea.',
    content: {
      kicker: 'សារលិខិតជូនពរ',
      headline: 'ក្នុងឱកាសពិធីបុណ្យវិសាខបូជា\nដ៏មហាសក្ការៈ',
      salutation: 'សូមគោរពជូនចំពោះ',
      title: 'ឯកឧត្តម',
      name: 'ឈ្មោះអ្នកទទួល',
      role: 'នាយកប្រតិបត្តិ នៃអង្គភាពគំរូ',
      message:
        'យើងខ្ញុំទាំងអស់គ្នា សូមបួងសួងដល់គុណព្រះរតនត្រ័យ សូមជូនពរដល់ឯកឧត្តម និងគ្រួសារ ក្នុងឱកាសបុណ្យវិសាខបូជា ប្រកបដោយសុខភាពល្អ ចិត្តស្ងប់ស្ងាត់ និងសេចក្តីសុខ។ សូមឱ្យពុទ្ធពរទាំងឡាយប្រកបដោយសិរីមង្គលដល់គ្រប់គ្នា។',
      footer: 'សូមគោរពជូនពរដោយស្មោះស្ម័គ្រ — គណៈកម្មាធិការរៀបចំពិធី',
    },
  },
  {
    id: 'womens-day',
    label: "Women's Day",
    khmerLabel: 'ទិវានារីអន្តរជាតិ',
    description: 'International Women’s Day congratulations.',
    content: {
      kicker: 'សារលិខិតអបអរសាទរ',
      headline: 'ក្នុងឱកាសទិវាអន្តរជាតិនារី\n៨ មីនា',
      salutation: 'សូមគោរពជូនចំពោះ',
      title: 'លោកស្រី',
      name: 'ឈ្មោះអ្នកទទួល',
      role: 'នាយិកាប្រតិបត្តិ នៃអង្គភាពគំរូ',
      message:
        'យើងខ្ញុំទាំងអស់គ្នា សូមគោរពអបអរសាទរទិវាអន្តរជាតិនារី ៨ មីនា និងសូមជូនពរលោកស្រី និងក្រុមគ្រួសារ ទទួលបានសុខភាពល្អ ជោគជ័យ និងសេចក្តីសុខគ្រប់ប្រការ។ សូមឱ្យលោកស្រីបន្តបំពេញតួនាទីដ៏ថ្លៃថ្នូររបស់ខ្លួនដោយជោគជ័យ។',
      footer: 'គណៈគ្រប់គ្រង និងបុគ្គលិកទាំងអស់គ្នា',
    },
  },
  {
    id: 'birthday',
    label: 'Birthday',
    khmerLabel: 'ខួបកំណើត',
    description: 'Warm birthday wishes for a colleague or leader.',
    content: {
      kicker: 'សារលិខិតអបអរសាទរ',
      headline: 'ក្នុងឱកាសអបអរសាទរពិធីខួបកំណើត',
      salutation: 'សូមគោរពជូនចំពោះ',
      title: 'ឯកឧត្តម',
      name: 'ឈ្មោះអ្នកទទួល',
      role: 'នាយកប្រតិបត្តិ នៃអង្គភាពគំរូ',
      message:
        'យើងខ្ញុំទាំងអស់គ្នា សូមអបអរសាទរពិធីខួបកំណើតរបស់ឯកឧត្តម ហើយសូមបួងសួងជូនពរ ឱ្យទទួលបានសុខភាពល្អ អាយុវែង ជោគជ័យ និងសុភមង្គលគ្រប់ប្រការ។ សូមឱ្យឆ្នាំថ្មីនៃជីវិតនេះនាំមកនូវសេចក្តីរីករាយ និងពរជ័យដល់ឯកឧត្តម និងគ្រួសារ។',
      footer: 'គណៈគ្រប់គ្រង និងបុគ្គលិកទាំងអស់គ្នា',
    },
  },
  {
    id: 'graduation',
    label: 'Graduation',
    khmerLabel: 'បញ្ចប់ការសិក្សា',
    description: 'Graduation and degree ceremony congratulations.',
    content: {
      kicker: 'សារលិខិតអបអរសាទរ',
      headline: 'ក្នុងឱកាសអបអរសាទរពិធីបញ្ចប់ការសិក្សា\nនិងប្រគល់សញ្ញាបត្រ',
      salutation: 'សូមគោរពជូនចំពោះ',
      title: 'កញ្ញា',
      name: 'ឈ្មោះនិស្សិត',
      role: 'និស្សិតបញ្ចប់ការសិក្សា នៃសាកលវិទ្យាល័យគំរូ',
      message:
        'យើងខ្ញុំទាំងអស់គ្នា សូមអបអរសាទរយ៉ាងផុសផុលចំពោះជោគជ័យនៃការបញ្ចប់ការសិក្សា។ សូមបួងសួងជូនពរឱ្យកញ្ញា ទទួលបានសុខភាពល្អ ជោគជ័យក្នុងអាជីព និងភាពរីកចម្រើនគ្រប់ប្រការ។ សូមឱ្យចំណេះដឹងដែលទទួលបាននាំមកនូវឱកាសល្អៗជាច្រើន។',
      footer: 'គ្រួសារ និងមិត្តភក្តិទាំងអស់គ្នា',
    },
  },
  {
    id: 'retirement',
    label: 'Retirement',
    khmerLabel: 'ចូលនិវត្តន៍',
    description: 'Respectful retirement congratulations.',
    content: {
      kicker: 'សារលិខិតអបអរសាទរ',
      headline: 'ក្នុងឱកាសអបអរសាទរពិធីចូលនិវត្តន៍',
      salutation: 'សូមគោរពជូនចំពោះ',
      title: 'ឯកឧត្តម',
      name: 'ឈ្មោះអ្នកទទួល',
      role: 'អតីតនាយកប្រតិបត្តិ នៃអង្គភាពគំរូ',
      message:
        'យើងខ្ញុំទាំងអស់គ្នា សូមគោរពអបអរសាទរពិធីចូលនិវត្តន៍របស់ឯកឧត្តម និងសូមជូនពរ ឱ្យទទួលបានសុខភាពល្អ សេចក្តីសុខ និងពេលវេលាដ៏ផ្អែមល្ហែមជាមួយគ្រួសារ។ សូមរក្សាទុកនូវការគោរព និងការចងចាំដ៏ល្អពីស្ថាប័នយើងខ្ញុំ។',
      footer: 'គណៈគ្រប់គ្រង និងបុគ្គលិកទាំងអស់គ្នា',
    },
  },
  {
    id: 'housewarming',
    label: 'Opening',
    khmerLabel: 'សម្ពោធ',
    description: 'Grand opening and new business wishes.',
    content: {
      kicker: 'សារលិខិតអបអរសាទរ',
      headline: 'ក្នុងឱកាសអបអរសាទរពិធីសម្ពោធ\nនិងបើកដំណើរការថ្មី',
      salutation: 'សូមគោរពជូនចំពោះ',
      title: 'លោក',
      name: 'ឈ្មោះអ្នកទទួល',
      role: 'នាយកប្រតិបត្តិ នៃក្រុមហ៊ុនគំរូ ឯ.ក',
      message:
        'យើងខ្ញុំទាំងអស់គ្នា សូមអបអរសាទរពិធីសម្ពោធ និងបើកដំណើរការថ្មី។ សូមបួងសួងជូនពរឱ្យអាជីវកម្មរីកចម្រើន មានអតិថិជនច្រើន និងទទួលបានជោគជ័យគ្រប់ប្រការ។ សូមឱ្យការចាប់ផ្តើមថ្មីនេះនាំមកនូវវិបុលសុខ និងពរជ័យដល់គ្រប់គ្នា។',
      footer: 'គណៈគ្រប់គ្រង និងបុគ្គលិកទាំងអស់គ្នា',
    },
  },
  {
    id: 'appreciation',
    label: 'Thank you',
    khmerLabel: 'ថ្លែងអំណរគុណ',
    description: 'Formal appreciation letter for support and trust.',
    content: {
      kicker: 'សារលិខិតថ្លែងអំណរគុណ',
      headline: 'សារលិខិតថ្លែងអំណរគុណ\nចំពោះការគាំទ្រ និងការជឿទុកចិត្ត',
      salutation: 'សូមគោរពជូនចំពោះ',
      title: 'ឯកឧត្តម',
      name: 'ឈ្មោះអ្នកទទួល',
      role: 'នាយកប្រតិបត្តិ នៃអង្គភាពគំរូ',
      message:
        'យើងខ្ញុំទាំងអស់គ្នា សូមថ្លែងអំណរគុណយ៉ាងជ្រាលជ្រៅចំពោះការគាំទ្រ និងការជឿទុកចិត្តរបស់ឯកឧត្តម។ សូមបួងសួងជូនពរឱ្យទទួលបានសុខភាពល្អ ជោគជ័យ និងសេចក្តីសុខគ្រប់ប្រការ។ យើងខ្ញុំសូមសន្យាបន្តបម្រើដោយទំនុកចិត្ត និងគុណភាពខ្ពស់។',
      footer: 'គណៈគ្រប់គ្រង និងបុគ្គលិកទាំងអស់គ្នា',
    },
  },
  {
    id: 'appointment',
    label: 'Appointment',
    khmerLabel: 'តែងតាំង',
    description: 'Congratulations on a new appointment or promotion.',
    content: {
      kicker: 'សារលិខិតអបអរសាទរ',
      headline: 'ក្នុងឱកាសពិធីប្រគល់សច្ចាប័ន\nតែងតាំងជានាយកប្រតិបត្តិ',
      salutation: 'សូមគោរពជូនចំពោះ',
      title: 'លោក',
      name: 'ឈ្មោះអ្នកទទួល',
      role: 'នាយកប្រតិបត្តិ នៃក្រុមហ៊ុនគំរូ ឯ.ក',
      message:
        'យើងខ្ញុំទាំងអស់គ្នា សូមអបអរសាទរយ៉ាងផុសផុល ចំពោះជោគជ័យនៃការតែងតាំងជានាយកប្រតិបត្តិ។ សូមបួងសួងជូនពរលោក និងគ្រួសារ ទទួលបានសុខភាពល្អ ជោគជ័យ និងការគាំទ្រពីគ្រប់ភាគី។ សូមឱ្យលោកបន្តនាំយកភាពរីកចម្រើន និងជោគជ័យថ្មីៗជូនអង្គភាព។',
      footer: 'គណៈគ្រប់គ្រង និងបុគ្គលិកទាំងអស់គ្នា',
    },
  },
  {
    id: 'wedding',
    label: 'Wedding',
    khmerLabel: 'មង្គលការ',
    description: 'Warm wedding congratulations for a new couple.',
    content: {
      kicker: 'សារលិខិតអបអរសាទរ',
      headline: 'ក្នុងឱកាសពិធីមង្គលការរបស់\nកញ្ញា ឈ្មោះកូនក្រមុំ និង លោក ឈ្មោះកូនកំលោះ',
      salutation: 'ជូនចំពោះ',
      title: 'កញ្ញា',
      name: 'ឈ្មោះកូនក្រមុំ\nនិង លោក ឈ្មោះកូនកំលោះ',
      role: 'គូស្វាមីភរិយាថ្មី',
      message:
        'យើងខ្ញុំទាំងអស់គ្នា សូមអបអរសាទរចំពោះពិធីមង្គលការដ៏រីករាយនេះ សូមបួងសួងជូនពរឱ្យគូស្វាមីភរិយាថ្មី ប្រកបដោយសុភមង្គល សេចក្តីសុខ និងពរជ័យគ្រប់ប្រការ។ សូមឱ្យជីវិតគូថ្មីនេះសម្បូរទៅដោយសេចក្តីស្រលាញ់ ការយោគយល់ និងសុភមង្គលរហូតតទៅ។',
      footer: 'គ្រួសារ និងមិត្តភក្តិទាំងអស់គ្នា',
    },
  },
  {
    id: 'anniversary',
    label: 'Anniversary',
    khmerLabel: 'ខួបអាពាហ៍ពិពាហ៍',
    description: 'Wedding anniversary wishes for a couple.',
    content: {
      kicker: 'សារលិខិតអបអរសាទរ',
      headline: 'ក្នុងឱកាសអបអរសាទរខួបអាពាហ៍ពិពាហ៍\nគម្រប់ ១០ ឆ្នាំ',
      salutation: 'ជូនចំពោះ',
      title: 'លោក',
      name: 'ឈ្មោះស្វាមី\nនិង លោកស្រី ឈ្មោះភរិយា',
      role: 'គូស្វាមីភរិយា',
      message:
        'យើងខ្ញុំទាំងអស់គ្នា សូមអបអរសាទរខួបអាពាហ៍ពិពាហ៍គម្រប់ ១០ ឆ្នាំរបស់លោក និងលោកស្រី។ សូមបួងសួងជូនពរឱ្យគ្រួសារប្រកបដោយសុភមង្គល សេចក្តីស្រលាញ់ និងការយោគយល់គ្នារហូតតទៅ។',
      footer: 'គ្រួសារ និងមិត្តភក្តិទាំងអស់គ្នា',
    },
  },
  {
    id: 'condolence',
    label: 'Condolence',
    khmerLabel: 'រំលែកទុក្ខ',
    description: 'Respectful message of condolence.',
    content: {
      kicker: 'សារលិខិតរំលែកទុក្ខ',
      headline: 'សារលិខិតរំលែកទុក្ខយ៉ាងជ្រាលជ្រៅ\nចំពោះការបាត់បង់ដ៏គួរឱ្យសោកស្តាយ',
      salutation: 'សូមគោរពជូនចំពោះ',
      title: 'ឯកឧត្តម',
      name: 'ឈ្មោះអ្នកទទួល និងក្រុមគ្រួសារ',
      role: 'ក្រុមគ្រួសារសព',
      message:
        'យើងខ្ញុំទាំងអស់គ្នា សូមរួមរំលែកទុក្ខយ៉ាងជ្រាលជ្រៅចំពោះការបាត់បង់របស់ឯកឧត្តម។ សូមបួងសួងដល់វិញ្ញាណក្ខន្ធអ្នកស្លាប់ ឱ្យបានទៅកាន់សុគតិភព ហើយសូមជូនពរក្រុមគ្រួសារ ទទួលបានកម្លាំងចិត្ត និងការគាំទ្រក្នុងគ្រាដ៏លំបាកនេះ។',
      footer: 'គណៈគ្រប់គ្រង និងបុគ្គលិកទាំងអស់គ្នា',
    },
  },
];

export const DEFAULT_SIGNOFFS: SignOff[] = [
  { id: 'signoff-1', label: '', text: SAMPLE_CONTENT[0].content.footer },
];

export const DEFAULT_RECIPIENTS: Recipient[] = [
  {
    id: 'recipient-1',
    label: '',
    photo: SAMPLE_PHOTO,
    title: SAMPLE_CONTENT[0].content.title,
    name: SAMPLE_CONTENT[0].content.name,
    role: SAMPLE_CONTENT[0].content.role,
  },
];

export const DEFAULT_STATE: PosterState = {
  ...DEFAULT_DECORATION,
  template: 'azure',
  layout: 'arch',
  portraitShape: 'arch',
  portraitDecor: 'pedestal',
  format: 'print',
  motion: 'ceremonial',
  motionSpeed: 1,
  pattern: 'lattice',
  patternStrength: 1,
  border: 'kbach',
  displayFont: 'moul',
  bodyFont: 'kantumruy',
  ...SAMPLE_CONTENT[0].content,
  photo: SAMPLE_PHOTO,
  portraitSize: 1,
  portraitDecorSize: 1,
  portraitDecorX: 0,
  portraitDecorY: 0,
  portraitDecorOpacity: 1,
  photoZoom: 1.08,
  photoX: 0,
  photoY: 0,
  logo: null,
  showLogo: true,
  hiddenTextRoles: [],
  textScale: 1,
  textSizes: { ...DEFAULT_TEXT_SIZES },
  textOrder: [...DEFAULT_TEXT_ORDER],
  blockGap: 14,
  recipientGap: 6,
  lineHeight: 1.75,
  shadowStrength: 0.35,
  textShadow: false,
};

export const TEMPLATES: Record<
  TemplateId,
  {
    name: string;
    khmerName: string;
    tagline: string;
    description: string;
    swatches: string[];
    /** Only used to migrate posters saved before layouts were independent. */
    layout: LayoutId;
    /** Curated default background pattern and its base opacity. */
    pattern: PatternId;
    patternOpacity: number;
    border: BorderId;
    /** Optional shift to the layout's modular scale ratio (+0.01 = more contrast). */
    typeRatioShift?: number;
  }
> = {
  azure: {
    name: 'Royal Azure',
    khmerName: 'រាជខៀវសាមព្រៅ',
    tagline: 'Ceremonial · Radiant',
    description: 'Radiant azure, luminous gold and bright white lettering.',
    swatches: ['#0C8FC8', '#0A6FA9', '#F5C95A', '#FFF4D2'],
    layout: 'arch',
    pattern: 'lattice',
    patternOpacity: 1,
    border: 'kbach',
    // Radiant, ceremonial: a touch more contrast on the modular scale.
    typeRatioShift: 0.005,
  },
  emerald: {
    name: 'Emerald Court',
    khmerName: 'មរកតរាជវាំង',
    tagline: 'Stately · Timeless',
    description: 'Deep emerald, warm gold and cream lettering.',
    swatches: ['#0B5A4A', '#063A33', '#E8BC62', '#F6E8C6'],
    layout: 'oval',
    pattern: 'weave',
    patternOpacity: 1,
    border: 'kbach',
    // Courtly restraint: keep the reference ratio unchanged.
    typeRatioShift: 0,
  },
  'emerald-blessing': {
    name: 'Emerald Blessing',
    khmerName: 'មរកតជូនពរ',
    tagline: 'Classic · Gracious',
    description: 'Forest green, muted antique gold and ivory lettering.',
    swatches: ['#103E35', '#032724', '#CFB875', '#FFF9E7'],
    layout: 'circle',
    pattern: 'lattice',
    patternOpacity: 0.35,
    border: 'kbach',
    // The occasion is the feature below the portrait; keep the scale compact.
    typeRatioShift: -0.005,
  },
  ruby: {
    name: 'Ruby Crown',
    khmerName: 'កុសុមក្រហមជ័យ',
    tagline: 'Festive · Auspicious',
    description: 'Lacquer crimson with warm gold and cream lettering.',
    swatches: ['#8E162B', '#4F0A18', '#F2C868', '#FBEBD2'],
    layout: 'oval',
    pattern: 'weave-sunburst',
    patternOpacity: 1,
    border: 'kbach',
    // Festive emphasis: the widest ratio of the twelve styles.
    typeRatioShift: 0.01,
  },
  midnight: {
    name: 'Midnight Gold',
    khmerName: 'ខ្មៅមាសប្រណីត',
    tagline: 'Regal · Nocturnal',
    description: 'Obsidian charcoal with rich gold and warm ivory lettering.',
    swatches: ['#1C1F2A', '#0B0C12', '#E8BC62', '#F6E7C8'],
    layout: 'arch',
    pattern: 'lattice-sunburst',
    patternOpacity: 1,
    border: 'kbach',
    // Regal and nocturnal: keep the reference ratio unchanged.
    typeRatioShift: 0,
  },
  plum: {
    name: 'Royal Plum',
    khmerName: 'ស្វាយរាជវាំង',
    tagline: 'Noble · Graceful',
    description: 'Majestic purple with warm gold and pale cream lettering.',
    swatches: ['#5B2A6E', '#2E1438', '#EBC574', '#F7E7D6'],
    layout: 'oval',
    pattern: 'weave-sunburst',
    patternOpacity: 1,
    border: 'kbach',
    // Graceful and noble: a slightly more compact ratio.
    typeRatioShift: -0.005,
  },
  ivory: {
    name: 'Ivory Lotus',
    khmerName: 'សូត្រផ្កាឈូក',
    tagline: 'Editorial · Serene',
    description: 'Warm ivory paper with bronze accents and deep green lettering.',
    swatches: ['#F8F2E4', '#163F36', '#A5702F', '#D8B37A'],
    layout: 'editorial',
    pattern: 'paper',
    patternOpacity: 1,
    border: 'kbach',
    // Gallery-style restraint: the tightest ratio of the twelve styles.
    typeRatioShift: -0.02,
  },
  saffron: {
    name: 'Saffron Dawn',
    khmerName: 'ស្នោរព្រិលពេលព្រឹក',
    tagline: 'Radiant · Joyous',
    description: 'Glowing saffron with a marigold lattice, pale gold and warm ivory lettering.',
    swatches: ['#D98A24', '#6E2C0F', '#FFF0B0', '#FFF7E2'],
    layout: 'circle',
    pattern: 'saffron-bloom',
    patternOpacity: 1,
    border: 'kbach',
    // Joyous and bright: a touch more contrast, like Royal Azure.
    typeRatioShift: 0.005,
  },
  peacock: {
    name: 'Peacock Teal',
    khmerName: 'មរកតកច្ឆក',
    tagline: 'Elegant · Celestial',
    description: 'Deep peacock teal with a star-and-diamond motif, rose gold and soft cream lettering.',
    swatches: ['#0C6F73', '#032F3A', '#F2C3A0', '#F4F1DE'],
    layout: 'oval',
    pattern: 'peacock-stars',
    patternOpacity: 1,
    border: 'kbach',
    // Elegant and celestial: a slightly more compact ratio.
    typeRatioShift: -0.005,
  },
  rose: {
    name: 'Rose Quartz',
    khmerName: 'មរកតផ្កាកុំរ៉',
    tagline: 'Romantic · Refined',
    description: 'Dusky rose with delicate arch filigree, champagne gold and blush-white lettering.',
    swatches: ['#C9858D', '#5E263B', '#F6D9B0', '#FFF4EB'],
    layout: 'arch',
    pattern: 'rose-arches',
    patternOpacity: 1,
    border: 'kbach',
    // Romantic and refined: keep the reference ratio unchanged.
    typeRatioShift: 0,
  },
  mekong: {
    name: 'Moonlit Mekong',
    khmerName: 'ចន្ទរាត្រីមេគង្គ',
    tagline: 'Flowing · Composed',
    description: 'Midnight blue and deep teal, pearl lettering and fine champagne river lines.',
    swatches: ['#102C46', '#165963', '#D5B779', '#F4F0DF'],
    layout: 'circle',
    pattern: 'river-ripples',
    patternOpacity: 0.8,
    border: 'river-scroll',
    typeRatioShift: -0.005,
  },
  coral: {
    name: 'Coral Paper',
    khmerName: 'ក្រដាសផ្កាថ្ម',
    tagline: 'Botanical · Airy',
    description: 'Warm paper, dark botanical ink and restrained coral with delicate petal margins.',
    swatches: ['#FFF7EB', '#293C39', '#B7493D', '#D9BE91'],
    layout: 'editorial',
    pattern: 'petal-margins',
    patternOpacity: 0.65,
    border: 'botanical',
    typeRatioShift: -0.015,
  },
};

/**
 * The complete decorative half of a preset: palette (`template`) plus
 * background pattern, frame/ornament, portrait framing and typefaces.
 * Applied together from Style → Decorative style and from Quick Start.
 */
export const DECORATIVE_STYLE_DEFAULTS: Record<
  TemplateId,
  {
    ornament: OrnamentId;
    displayFont: DisplayFontId;
    bodyFont: BodyFontId;
    portraitShape: PortraitShapeId;
    portraitDecor: PortraitDecorId;
    patternStrength: number;
    /** Curated typography and spacing defaults applied with the style. */
    textScale: number;
    lineHeight: number;
    blockGap: number;
    recipientGap: number;
    shadowStrength: number;
    textShadow: boolean;
  }
> = {
  azure: {
    ornament: 'kbach', displayFont: 'moul', bodyFont: 'kantumruy',
    portraitShape: 'arch', portraitDecor: 'pedestal', patternStrength: 1,
    textScale: 1, lineHeight: 1.75, blockGap: 14, recipientGap: 6, shadowStrength: 0.35, textShadow: false,
  },
  emerald: {
    ornament: 'kbach', displayFont: 'preahvihear', bodyFont: 'noto-sans',
    portraitShape: 'oval', portraitDecor: 'laurel', patternStrength: 1,
    textScale: 0.99, lineHeight: 1.72, blockGap: 16, recipientGap: 8, shadowStrength: 0.32, textShadow: false,
  },
  'emerald-blessing': {
    ornament: 'kbach', displayFont: 'moul', bodyFont: 'kantumruy',
    portraitShape: 'circle', portraitDecor: 'wreath', patternStrength: 1,
    textScale: 0.98, lineHeight: 1.7, blockGap: 15, recipientGap: 7, shadowStrength: 0.3, textShadow: false,
  },
  ruby: {
    ornament: 'kbach', displayFont: 'bayon', bodyFont: 'kantumruy',
    portraitShape: 'oval', portraitDecor: 'crown', patternStrength: 1,
    textScale: 1.01, lineHeight: 1.74, blockGap: 14, recipientGap: 6, shadowStrength: 0.42, textShadow: true,
  },
  midnight: {
    ornament: 'kbach', displayFont: 'moul', bodyFont: 'kantumruy',
    portraitShape: 'arch', portraitDecor: 'pedestal', patternStrength: 1,
    textScale: 1, lineHeight: 1.72, blockGap: 15, recipientGap: 7, shadowStrength: 0.45, textShadow: false,
  },
  plum: {
    ornament: 'kbach', displayFont: 'angkor', bodyFont: 'noto-sans',
    portraitShape: 'oval', portraitDecor: 'crown', patternStrength: 1,
    textScale: 0.99, lineHeight: 1.74, blockGap: 15, recipientGap: 7, shadowStrength: 0.34, textShadow: false,
  },
  ivory: {
    ornament: 'kbach', displayFont: 'noto-serif', bodyFont: 'noto-sans',
    portraitShape: 'oval', portraitDecor: 'laurel', patternStrength: 1,
    textScale: 0.96, lineHeight: 1.68, blockGap: 18, recipientGap: 8, shadowStrength: 0.16, textShadow: false,
  },
  saffron: {
    ornament: 'kbach', displayFont: 'bayon', bodyFont: 'kantumruy',
    portraitShape: 'circle', portraitDecor: 'wreath', patternStrength: 1,
    textScale: 1, lineHeight: 1.72, blockGap: 14, recipientGap: 6, shadowStrength: 0.34, textShadow: false,
  },
  peacock: {
    ornament: 'kbach', displayFont: 'kdam-thmor', bodyFont: 'noto-sans',
    portraitShape: 'oval', portraitDecor: 'sunburst', patternStrength: 1,
    textScale: 0.99, lineHeight: 1.74, blockGap: 15, recipientGap: 7, shadowStrength: 0.34, textShadow: false,
  },
  rose: {
    ornament: 'kbach', displayFont: 'freehand', bodyFont: 'kantumruy',
    portraitShape: 'arch', portraitDecor: 'crown', patternStrength: 1,
    textScale: 0.99, lineHeight: 1.76, blockGap: 15, recipientGap: 7, shadowStrength: 0.28, textShadow: false,
  },
  mekong: {
    ornament: 'river-scroll', displayFont: 'moul', bodyFont: 'kantumruy',
    portraitShape: 'circle', portraitDecor: 'sunburst', patternStrength: 1,
    textScale: 0.97, lineHeight: 1.7, blockGap: 16, recipientGap: 8, shadowStrength: 0.24, textShadow: false,
  },
  coral: {
    ornament: 'botanical', displayFont: 'noto-serif', bodyFont: 'noto-sans',
    portraitShape: 'oval', portraitDecor: 'laurel', patternStrength: 1,
    textScale: 0.97, lineHeight: 1.7, blockGap: 17, recipientGap: 8, shadowStrength: 0.2, textShadow: false,
  },
};

export type DecorativeStylePatch = Pick<
  PosterState,
  | 'template'
  | 'layout'
  | 'pattern'
  | 'patternStrength'
  | 'border'
  | 'ornament'
  | 'displayFont'
  | 'bodyFont'
  | 'portraitShape'
  | 'portraitDecor'
  | 'textScale'
  | 'lineHeight'
  | 'blockGap'
  | 'recipientGap'
  | 'shadowStrength'
  | 'textShadow'
>;

export function decorativeStylePatch(template: TemplateId): DecorativeStylePatch {
  const preset = TEMPLATES[template];
  const extras = DECORATIVE_STYLE_DEFAULTS[template];
  const portraitDecor = isPortraitDecorCompatible(extras.portraitShape, extras.portraitDecor)
    ? extras.portraitDecor
    : defaultPortraitDecorForShape(extras.portraitShape);
  return {
    template,
    layout: preset.layout,
    pattern: preset.pattern,
    patternStrength: extras.patternStrength,
    border: 'frame',
    ornament: extras.ornament,
    displayFont: extras.displayFont,
    bodyFont: extras.bodyFont,
    portraitShape: extras.portraitShape,
    portraitDecor,
    textScale: extras.textScale,
    lineHeight: extras.lineHeight,
    blockGap: extras.blockGap,
    recipientGap: extras.recipientGap,
    shadowStrength: extras.shadowStrength,
    textShadow: extras.textShadow,
  };
}

/* ------------------------------------------------------------------ */
/*  Curated occasion recipes                                           */
/* ------------------------------------------------------------------ */

/** Curated style order for every occasion: preferred pairings first, then the remaining styles. */
const OCCASION_STYLE_ORDER: Record<string, TemplateId[]> = {
  'new-year': ['azure', 'ruby', 'saffron', 'peacock', 'rose', 'plum', 'emerald', 'ivory', 'midnight', 'coral', 'mekong', 'emerald-blessing'],
  'pchum-ben': ['emerald', 'ivory', 'plum', 'midnight', 'mekong', 'coral', 'azure', 'peacock', 'emerald-blessing', 'rose', 'ruby', 'saffron'],
  'water-festival': ['peacock', 'azure', 'mekong', 'emerald', 'ivory', 'coral', 'midnight', 'plum', 'saffron', 'rose', 'ruby', 'emerald-blessing'],
  'visak-bochea': ['ivory', 'emerald', 'midnight', 'mekong', 'coral', 'plum', 'azure', 'peacock', 'emerald-blessing', 'rose', 'saffron', 'ruby'],
  'womens-day': ['rose', 'saffron', 'coral', 'ivory', 'peacock', 'plum', 'azure', 'emerald', 'emerald-blessing', 'ruby', 'mekong', 'midnight'],
  birthday: ['saffron', 'ruby', 'rose', 'azure', 'plum', 'peacock', 'emerald', 'coral', 'ivory', 'midnight', 'mekong', 'emerald-blessing'],
  graduation: ['midnight', 'ivory', 'emerald', 'azure', 'peacock', 'plum', 'coral', 'emerald-blessing', 'mekong', 'ruby', 'rose', 'saffron'],
  retirement: ['ivory', 'emerald', 'midnight', 'plum', 'coral', 'mekong', 'peacock', 'azure', 'emerald-blessing', 'rose', 'ruby', 'saffron'],
  housewarming: ['ruby', 'azure', 'saffron', 'emerald', 'rose', 'peacock', 'plum', 'midnight', 'coral', 'ivory', 'mekong', 'emerald-blessing'],
  appreciation: ['ivory', 'peacock', 'coral', 'emerald', 'mekong', 'azure', 'plum', 'midnight', 'emerald-blessing', 'rose', 'ruby', 'saffron'],
  appointment: ['emerald', 'midnight', 'azure', 'plum', 'peacock', 'ivory', 'emerald-blessing', 'ruby', 'coral', 'rose', 'mekong', 'saffron'],
  wedding: ['rose', 'ivory', 'plum', 'emerald', 'peacock', 'coral', 'azure', 'mekong', 'midnight', 'emerald-blessing', 'ruby', 'saffron'],
  anniversary: ['rose', 'plum', 'ivory', 'peacock', 'emerald', 'azure', 'coral', 'midnight', 'mekong', 'emerald-blessing', 'ruby', 'saffron'],
  condolence: ['ivory', 'midnight', 'mekong', 'emerald', 'coral', 'plum', 'peacock', 'azure', 'emerald-blessing', 'rose', 'ruby', 'saffron'],
};

const STYLE_IDS = Object.keys(TEMPLATES) as TemplateId[];

export const RECIPES: Recipe[] = SAMPLE_CONTENT.flatMap((sample) => {
  const preferred = OCCASION_STYLE_ORDER[sample.id] ?? [];
  const ordered = [
    ...preferred.filter((template) => STYLE_IDS.includes(template)),
    ...STYLE_IDS.filter((template) => !preferred.includes(template)),
  ];
  return ordered.map((template) => {
    const style = decorativeStylePatch(template);
    const preset = TEMPLATES[template];
    return {
      id: `${sample.id}-${template}`,
      occasionId: sample.id,
      label: `${sample.label} · ${preset.name}`,
      khmerLabel: `${sample.khmerLabel} · ${preset.khmerName}`,
      description: `${sample.description} ${preset.name} decorative style.`,
      template,
      layout: style.layout,
      pattern: style.pattern,
      patternStrength: style.patternStrength,
      border: style.border,
      ornament: style.ornament,
      displayFont: style.displayFont,
      bodyFont: style.bodyFont,
      portraitShape: style.portraitShape,
      portraitDecor: style.portraitDecor,
      textScale: style.textScale,
      lineHeight: style.lineHeight,
      blockGap: style.blockGap,
      recipientGap: style.recipientGap,
      shadowStrength: style.shadowStrength,
      textShadow: style.textShadow,
    };
  });
});

export function recipeStylePatch(recipe: Recipe): DecorativeStylePatch {
  return {
    template: recipe.template,
    layout: recipe.layout,
    pattern: recipe.pattern,
    patternStrength: recipe.patternStrength,
    border: 'frame',
    ornament: recipe.ornament,
    displayFont: recipe.displayFont,
    bodyFont: recipe.bodyFont,
    portraitShape: recipe.portraitShape,
    portraitDecor: recipe.portraitDecor,
    textScale: recipe.textScale,
    lineHeight: recipe.lineHeight,
    blockGap: recipe.blockGap,
    recipientGap: recipe.recipientGap,
    shadowStrength: recipe.shadowStrength,
    textShadow: recipe.textShadow,
  };
}

export function recipesForOccasion(occasionId: string): Recipe[] {
  return RECIPES.filter((recipe) => recipe.occasionId === occasionId);
}


