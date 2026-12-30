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
  | 'rose';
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
  | 'rose-arches';

export type BorderId = 'kbach' | 'frame' | 'corners' | 'none';

export type TextRole = 'opening' | 'headline' | 'address' | 'name' | 'role' | 'message' | 'footer';
export type TextOrderId = TextRole;
export type TextSizes = Record<TextRole, number>;
export type TypeScale = Record<TextRole, number>;

/** Shared base size (in em of the composition root) for all message text. */
export const TYPE_BASE_EM = 30;

/**
 * Default role multipliers over the shared base. These preserve the original
 * designed hierarchy (message = 1, name = 1.8, etc.) and can be overridden per
 * layout and optionally per theme.
 */
export const DEFAULT_TYPE_SCALE: TypeScale = {
  opening: 32 / 30,
  headline: 38 / 30,
  address: 28 / 30,
  name: 54 / 30,
  role: 32 / 30,
  message: 1,
  footer: 28 / 30,
};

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
    typeScale: { ...DEFAULT_TYPE_SCALE },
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
    typeScale: { ...DEFAULT_TYPE_SCALE },
  },
  editorial: {
    name: 'Editorial',
    description: 'Opening, occasion, name and role above a smaller portrait.',
    preview: 'ivory',
    orderGroups: [{ id: 'honoree', label: 'Honoree block', blocks: ['address', 'name', 'role'] }],
    typeScale: { ...DEFAULT_TYPE_SCALE },
  },
  circle: {
    name: 'Circular blessing',
    description: 'Name and role above; occasion below the portrait, with a boxed sign-off.',
    preview: 'emerald-blessing',
    orderGroups: [{ id: 'honoree', label: 'Honoree block', blocks: ['address', 'name', 'role'] }],
    typeScale: { ...DEFAULT_TYPE_SCALE },
  },
};
export type DisplayFontId = 'moul' | 'bayon' | 'koulen' | 'angkor' | 'noto-serif';
export type BodyFontId = 'noto-serif' | 'battambang' | 'kantumruy' | 'hanuman' | 'noto-sans';

export interface KhmerFontOption<T extends string> {
  id: T;
  name: string;
  note: string;
}

export const DISPLAY_FONTS: Array<KhmerFontOption<DisplayFontId>> = [
  { id: 'moul', name: 'Moul', note: 'Classic ceremonial' },
  { id: 'bayon', name: 'Bayon', note: 'Bold & stately' },
  { id: 'koulen', name: 'Koulen', note: 'Condensed & clear' },
  { id: 'angkor', name: 'Angkor', note: 'Ornate & decorative' },
  { id: 'noto-serif', name: 'Noto Serif Khmer', note: 'Editorial serif' },
];

export const BODY_FONTS: Array<KhmerFontOption<BodyFontId>> = [
  { id: 'noto-serif', name: 'Noto Serif Khmer', note: 'Literary serif' },
  { id: 'battambang', name: 'Battambang', note: 'Traditional & sturdy' },
  { id: 'kantumruy', name: 'Kantumruy Pro', note: 'Clear & modern' },
  { id: 'hanuman', name: 'Hanuman', note: 'Classic bookish' },
  { id: 'noto-sans', name: 'Noto Sans Khmer', note: 'Clean sans-serif' },
];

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
  kbach: {
    id: 'kbach',
    name: 'Frame + kbach',
    hint: 'Layout frame with mirrored kbach corner rosettes.',
    features: { frame: true, corners: true },
  },
  frame: {
    id: 'frame',
    name: 'Frame only',
    hint: 'Layout frame with no corner kbach.',
    features: { frame: true, corners: false },
  },
  corners: {
    id: 'corners',
    name: 'Kbach corners',
    hint: 'Corner kbach only, with no frame.',
    features: { frame: false, corners: true },
  },
  none: {
    id: 'none',
    name: 'None',
    hint: 'No frame or corner kbach — clean edge.',
    features: { frame: false, corners: false },
  },
};

export const BORDER_IDS: BorderId[] = ['kbach', 'frame', 'corners', 'none'];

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
  { id: 'role', label: 'Title / position', khmer: 'តំណែង', hint: 'Recipient role' },
  { id: 'message', label: 'Wishing message', khmer: 'សារជូនពរ', hint: 'Body copy' },
  { id: 'footer', label: 'Sign-off', khmer: 'ហត្ថលេខា', hint: 'Closing line' },
];

export interface PosterState {
  /** Color theme; retained as `template` for compatibility with saved workspaces. */
  template: TemplateId;
  layout: LayoutId;
  pattern: PatternId;
  patternStrength: number;
  border: BorderId;
  displayFont: DisplayFontId;
  bodyFont: BodyFontId;
  kicker: string;
  headline: string;
  salutation: string;
  name: string;
  role: string;
  message: string;
  footer: string;
  photo: string;
  portraitSize: number;
  photoZoom: number;
  photoX: number;
  photoY: number;
  logo: string | null;
  showLogo: boolean;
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
  content: Pick<PosterState, 'kicker' | 'headline' | 'salutation' | 'name' | 'role' | 'message' | 'footer'>;
}

export const SAMPLE_PHOTO = '/images/sample-portrait.svg';

export const SAMPLE_CONTENT: SampleContent[] = [
  {
    id: 'new-year',
    label: 'New Year',
    khmerLabel: 'ចូលឆ្នាំថ្មី',
    content: {
      kicker: 'សារលិខិតអបអរសាទរ',
      headline: 'ក្នុងឱកាសពិធីបុណ្យចូលឆ្នាំថ្មី\nប្រពៃណីជាតិខ្មែរ ឆ្នាំមមី ព.ស. ២៥៧០',
      salutation: 'សូមគោរពជូនចំពោះ',
      name: 'ឯកឧត្តម បណ្ឌិត សុខ ចន្ទរស្មី',
      role: 'នាយកប្រតិបត្តិ នៃអង្គការសហគមន៍អភិវឌ្ឍន៍កម្ពុជា',
      message:
        'យើងខ្ញុំទាំងអស់គ្នា សូមបួងសួងដល់គុណព្រះរតនត្រ័យ និងវត្ថុសក្តិសិទ្ធិទាំងឡាយ សូមជូនពរដល់ឯកឧត្តម និងគ្រួសារ ចូលឆ្នាំថ្មីប្រកបដោយសុខភាពល្អ សុភមង្គល ជោគជ័យ និងវិបុលសុខគ្រប់ប្រការ។ សូមឱ្យឆ្នាំថ្មីនាំមកនូវសេចក្តីសុខ ភាពរីករាយ និងពរជ័យដ៏ប្រពៃដល់គ្រប់គ្នា។',
      footer: 'សូមគោរពជូនពរដោយស្មោះស្ម័គ្រ — គណៈកម្មាធិការរៀបចំពិធី',
    },
  },
  {
    id: 'appointment',
    label: 'Appointment',
    khmerLabel: 'តែងតាំង',
    content: {
      kicker: 'សារលិខិតអបអរសាទរ',
      headline: 'ក្នុងឱកាសពិធីប្រគល់សច្ចាប័ន\nតែងតាំងជានាយកប្រតិបត្តិ',
      salutation: 'សូមគោរពជូនចំពោះ',
      name: 'លោក សេង វណ្ណៈ',
      role: 'នាយកប្រតិបត្តិ នៃក្រុមហ៊ុន អង្គរសូរិយា ឯ.ក',
      message:
        'យើងខ្ញុំទាំងអស់គ្នា សូមអបអរសាទរយ៉ាងផុសផុល ចំពោះជោគជ័យនៃការតែងតាំងលោក សេង វណ្ណៈ ជានាយកប្រតិបត្តិ។ សូមបួងសួងជូនពរលោក និងគ្រួសារ ទទួលបានសុខភាពល្អ ជោគជ័យ និងការគាំទ្រពីគ្រប់ភាគី។ សូមឱ្យលោកបន្តនាំយកភាពរីកចម្រើន និងជោគជ័យថ្មីៗជូនអង្គភាព។',
      footer: 'គណៈគ្រប់គ្រង និងបុគ្គលិកទាំងអស់គ្នា',
    },
  },
  {
    id: 'wedding',
    label: 'Wedding',
    khmerLabel: 'មង្គលការ',
    content: {
      kicker: 'សារលិខិតអបអរសាទរ',
      headline: 'ក្នុងឱកាសពិធីមង្គលការរបស់\nកញ្ញា សុភា និង លោក រិទ្ធី',
      salutation: 'ជូនចំពោះ',
      name: 'កញ្ញា សុភា សុខា\nនិង លោក រិទ្ធី វីរៈ',
      role: 'គូស្វាមីភរិយាថ្មី',
      message:
        'យើងខ្ញុំទាំងអស់គ្នា សូមអបអរសាទរចំពោះពិធីមង្គលការដ៏រីករាយនេះ សូមបួងសួងជូនពរឱ្យគូស្វាមីភរិយាថ្មី ប្រកបដោយសុភមង្គល សេចក្តីសុខ និងពរជ័យគ្រប់ប្រការ។ សូមឱ្យជីវិតគូថ្មីនេះសម្បូរទៅដោយសេចក្តីស្រលាញ់ ការយោគយល់ និងសុភមង្គលរហូតតទៅ។',
      footer: 'គ្រួសារ និងមិត្តភក្តិទាំងអស់គ្នា',
    },
  },
];

export const DEFAULT_STATE: PosterState = {
  template: 'azure',
  layout: 'arch',
  pattern: 'lattice',
  patternStrength: 1,
  border: 'kbach',
  displayFont: 'moul',
  bodyFont: 'noto-serif',
  ...SAMPLE_CONTENT[0].content,
  photo: SAMPLE_PHOTO,
  portraitSize: 1,
  photoZoom: 1.08,
  photoX: 0,
  photoY: 0,
  logo: null,
  showLogo: true,
  textScale: 1,
  textSizes: { ...DEFAULT_TEXT_SIZES },
  textOrder: [...DEFAULT_TEXT_ORDER],
  blockGap: 14,
  recipientGap: 6,
  lineHeight: 1.85,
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
    /** Optional theme-level typography multipliers applied over the layout ramp. */
    typeScale?: Partial<TypeScale>;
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
  },
};


