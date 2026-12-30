export type TemplateId = 'azure' | 'emerald' | 'ruby' | 'ivory' | 'midnight' | 'plum';
export type OrnamentLevel = 'full' | 'refined' | 'minimal';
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

export interface PosterState {
  template: TemplateId;
  ornament: OrnamentLevel;
  displayFont: DisplayFontId;
  bodyFont: BodyFontId;
  kicker: string;
  headline: string;
  name: string;
  role: string;
  message: string;
  footer: string;
  photo: string;
  photoZoom: number;
  photoX: number;
  photoY: number;
  logo: string | null;
  showLogo: boolean;
  textScale: number;
}

export interface SampleContent {
  id: string;
  label: string;
  khmerLabel: string;
  content: Pick<PosterState, 'kicker' | 'headline' | 'name' | 'role' | 'message' | 'footer'>;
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
  ornament: 'full',
  displayFont: 'moul',
  bodyFont: 'noto-serif',
  ...SAMPLE_CONTENT[0].content,
  photo: SAMPLE_PHOTO,
  photoZoom: 1.08,
  photoX: 0,
  photoY: 0,
  logo: null,
  showLogo: true,
  textScale: 1,
};

export const TEMPLATES: Record<
  TemplateId,
  {
    name: string;
    khmerName: string;
    tagline: string;
    description: string;
    swatches: string[];
    layout: 'arch' | 'oval' | 'editorial';
  }
> = {
  azure: {
    name: 'Royal Azure',
    khmerName: 'រាជខៀវសាមព្រៅ',
    tagline: 'Ceremonial · Radiant',
    description: 'Azure lattice, arched lotus pedestal, name below portrait.',
    swatches: ['#0C8FC8', '#0A6FA9', '#F5C95A', '#FFF4D2'],
    layout: 'arch',
  },
  emerald: {
    name: 'Emerald Court',
    khmerName: 'មរកតរាជវាំង',
    tagline: 'Stately · Timeless',
    description: 'Deep emerald silk, oval kbach wreath, name above portrait.',
    swatches: ['#0B5A4A', '#063A33', '#E8BC62', '#F6E8C6'],
    layout: 'oval',
  },
  ruby: {
    name: 'Ruby Crown',
    khmerName: 'កុសុមក្រហមជ័យ',
    tagline: 'Festive · Auspicious',
    description: 'Lacquer crimson, golden sunburst and a regal oval wreath.',
    swatches: ['#8E162B', '#4F0A18', '#F2C868', '#FBEBD2'],
    layout: 'oval',
  },
  midnight: {
    name: 'Midnight Gold',
    khmerName: 'ខ្មៅមាសប្រណីត',
    tagline: 'Regal · Nocturnal',
    description: 'Obsidian lacquer, golden rays and the arched lotus pedestal.',
    swatches: ['#1C1F2A', '#0B0C12', '#E8BC62', '#F6E7C8'],
    layout: 'arch',
  },
  plum: {
    name: 'Royal Plum',
    khmerName: 'ស្វាយរាជវាំង',
    tagline: 'Noble · Graceful',
    description: 'Majestic purple silk, oval kbach wreath and warm gold lettering.',
    swatches: ['#5B2A6E', '#2E1438', '#EBC574', '#F7E7D6'],
    layout: 'oval',
  },
  ivory: {
    name: 'Ivory Lotus',
    khmerName: 'សូត្រផ្កាឈូក',
    tagline: 'Editorial · Serene',
    description: 'Warm ivory paper, bronze kbach crest and generous white space.',
    swatches: ['#F8F2E4', '#163F36', '#A5702F', '#D8B37A'],
    layout: 'editorial',
  },
};

export const ORNAMENT_LEVELS: Record<OrnamentLevel, { name: string; hint: string }> = {
  full: { name: 'Full', hint: 'All kbach corners, pattern and flourishes' },
  refined: { name: 'Refined', hint: 'Smaller corners and quieter pattern' },
  minimal: { name: 'Minimal', hint: 'Clean frame, ornament kept around the portrait' },
};
