import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { isDesktop } from '../platform';

export type Lang = 'en' | 'km';

const LANG_KEY = 'chounpor-wishing-studio:lang';

/**
 * Lightweight UI dictionary. English strings double as keys so components stay
 * readable and untranslated strings fall back to English instead of breaking.
 */
const KM: Record<string, string> = {
  // Brand and top bar
  'Khmer Wishing Studio': 'ស្ទូឌីយោសារជូនពរខ្មែរ',
  Version: 'កំណែ',
  'Choun Por version {version}': 'Choun Por កំណែ {version}',
  'Back to poster library': 'ត្រឡប់ទៅបញ្ជីផ្ទាំងរូបភាព',
  Pages: 'ទំព័រ',
  Posters: 'ផ្ទាំងរូបភាព',
  Editor: 'កែសម្រួល',
  Undo: 'ត្រឡប់ក្រោយ',
  Redo: 'ធ្វើវិញ',
  'Undo (Ctrl+Z)': 'ត្រឡប់ក្រោយ (Ctrl+Z)',
  'Redo (Ctrl+Shift+Z)': 'ធ្វើវិញ (Ctrl+Shift+Z)',
  Saved: 'បានរក្សាទុក',
  'Saving…': 'កំពុងរក្សាទុក…',
  'Autosave on': 'រក្សាទុកស្វ័យប្រវត្តិ',
  'Storage full': 'ទំហំផ្ទុកពេញ',
  'Your work is saved in this browser': 'ការងាររបស់អ្នកត្រូវបានរក្សាទុកក្នុងកម្មវិធីរុករកនេះ',
  'Your posters are saved in this browser': 'ផ្ទាំងរូបភាពរបស់អ្នកត្រូវបានរក្សាទុកក្នុងកម្មវិធីរុករកនេះ',
  'Saved on this device': 'រក្សាទុកលើឧបករណ៍នេះ',
  Reset: 'កំណត់ឡើងវិញ',
  'Reset the whole project': 'កំណត់គម្រោងទាំងមូលឡើងវិញ',
  'Export PNG': 'ទាញយក PNG',
  'Export GIF': 'ទាញយក GIF',
  'Export PDF': 'ទាញយក PDF',
  'Rendering…': 'កំពុងបង្កើត…',
  'Choose export resolution': 'ជ្រើសរើសគុណភាពនាំចេញ',
  'Export resolution': 'គុណភាពនាំចេញ',
  Export: 'នាំចេញ',
  'Export type': 'ប្រភេទនាំចេញ',
  'Image · PNG': 'រូបភាព · PNG',
  'Print · PDF': 'បោះពុម្ព · PDF',
  Standard: 'ស្តង់ដារ',
  High: 'ខ្ពស់',
  Ultra: 'អ៊ុលត្រា',
  Recommended: 'ណែនាំ',
  'Fast sharing for chats & stories': 'ចែករំលែកលឿនសម្រាប់ជជែក និងស្តូរី',
  'Crisp for Facebook & A4 print': 'ច្បាស់សម្រាប់ Facebook និងបោះពុម្ព A4',
  'Large-format printing': 'បោះពុម្ពទំហំធំ',
  'Page size': 'ទំហំទំព័រ',
  Bleed: 'គែមបន្ថែម (Bleed)',
  'No bleed': 'គ្មានគែមបន្ថែម',
  'Crop marks': 'សញ្ញាកាត់',
  'Crop marks are drawn in the bleed area.': 'សញ្ញាកាត់ត្រូវបានគូរនៅតំបន់គែមបន្ថែម។',
  'Renders at 300 DPI with bleed and optional crop marks.': 'បង្កើតនៅ 300 DPI ជាមួយគែមបន្ថែម និងសញ្ញាកាត់តាមជម្រើស។',
  'Everyday home and office printing': 'ការបោះពុម្ពប្រចាំថ្ងៃនៅផ្ទះ និងការិយាល័យ',
  'Small flyers and handouts': 'ខិត្តប័ណ្ណ និងសន្លឹកចែក',
  'Large posters for events': 'ផ្ទាំងរូបភាពធំសម្រាប់កម្មវិធី',
  'US letter size': 'ទំហំសន្លឹកបែបអាមេរិក',
  'Photo print · exact 2:3': 'បោះពុម្ពរូបថត · 2:3 ពិតប្រាកដ',
  'Poster print · exact 2:3': 'បោះពុម្ពផ្ទាំងរូបភាព · 2:3 ពិតប្រាកដ',
  'Install app': 'ដំឡើងកម្មវិធី',
  'Switch language': 'ប្តូរភាសា',
  'Preview and edit': 'មើលជាមុន និងកែសម្រួល',
  Preview: 'មើលជាមុន',
  Edit: 'កែសម្រួល',
  'Show poster controls': 'បង្ហាញការគ្រប់គ្រងផ្ទាំងរូបភាព',
  'Hide poster controls': 'លាក់ការគ្រប់គ្រងផ្ទាំងរូបភាព',

  // Workspace / editor
  'All posters': 'ផ្ទាំងរូបភាពទាំងអស់',
  'Poster editor': 'កម្មវិធីកែសម្រួលផ្ទាំងរូបភាព',
  Content: 'ខ្លឹមសារ',
  Style: 'រចនាបថ',
  Portrait: 'រូបថត',
  'Message controls': 'ការគ្រប់គ្រងសារ',
  'Message sections': 'ផ្នែកសារ',
  'Occasion & opening': 'ព្រឹត្តិការណ៍ និងបន្ទាត់បើក',
  Recipient: 'អ្នកទទួល',
  'Wishes & sign-off': 'សារជូនពរ និងសារបញ្ចប់',
  'Set the opening line and headline.': 'កំណត់បន្ទាត់បើក និងចំណងជើក។',
  'Address the honoree and add their title.': 'បញ្ជាក់អ្នកទទួល និងតំណែកនៃបុគ្គលគោរព។',
  'Write the main message and closing line.': 'សរសេរសារសំខាន់ និងបន្ទាត់បញ្ចប់។',
  'Write the main message and manage sign-off versions.': 'សរសេរសារសំខាន់ និងគ្រប់គ្រងកំណែសារបញ្ចប់។',
  '{count} fields': '{count} ប្រអប់',
  '{count} sections': '{count} ផ្នែក',
  '{count} saved': 'បានរក្សាទុក {count}',
  'Style sections': 'ផ្នែករចនាបថ',
  'Format & motion': 'ទម្រង់ និងចលនា',
  'Layout & spacing': 'ប្លង់ និងចន្លោះ',
  'Theme & decoration': 'រចនាបថ និងក្បាច់',
  'Choose the output canvas and preview motion.': 'ជ្រើសទំហំទំព័រ និងចលនាមើលជាមុន។',
  'Arrange the composition and fine-tune breathing room.': 'រៀបចំប្លង់ និងកែសម្រួលចន្លោះ។',
  'Set the palette, patterns, borders and depth.': 'កំណត់ពណ៌ លំនាំ ស៊ុម និងជម្រៅ។',
  'Choose Khmer typefaces and text sizing.': 'ជ្រើសពុម្ពអក្សរខ្មែរ និងទំហំអក្សរ។',
  'Portrait sections': 'ផ្នែករូបថត',
  'Portrait photo': 'រូបថត',
  'Upload, size and position the portrait.': 'បញ្ចូល ប្តូរទំហំ និងទីតាំងរូបថត។',
  'Choose the mark at the foot of the poster.': 'ជ្រើសសញ្ញានៅផ្នែកក្រោយផ្ទាំងរូបភាព។',
  'Style controls': 'ការគ្រប់គ្រងរចនាបថ',
  'Portrait controls': 'ការគ្រប់គ្រងរូបថត',
  'Portrait shape': 'រាងរូបថត',
  'Portrait decoration': 'ក្បាច់រូបថត',
  'Choose the photo frame shape. It stays independent of the layout and decoration.':
    'ជ្រើសរើសរាងស៊ុមរូបថត។ វាដាច់ដោយឡែកពីប្លង់ និងក្បាច់រូបថត។',
  'Add an ornament around the portrait. It works with every shape and layout.':
    'បន្ថែមក្បាច់ជុំវិញរូបថត។ វាប្រើបានជាមួយគ្រប់រាង និងប្លង់។',
  'Available decorations depend on the selected portrait shape.':
    'ក្បាច់ដែលអាចប្រើបានអាស្រ័យលើរាងរូបថតដែលបានជ្រើស។',
  'Arch': 'ក្លោងទ្វារ',
  'Oval': 'រាងមូលវែង',
  'Circle': 'រង្វង់',
  'Rounded': 'ជ្រុងមូល',
  'Hexagon': 'ឆកោណ',
  'Diamond': 'ពេជ្រ',
  'Lotus pedestal': 'ផ្កាឈូកមូលដ្ឋាន',
  'Gold wreath': 'កម្រងមាស',
  'Sunburst halo': 'ពន្លឺព្រះអាទិត្យ',
  'Laurel branches': 'មែកឈើចម្រុង',
  'Kbach crown': 'មកុដក្បាច់',
  'Decoration size': 'ទំហំក្បាច់រូបថត',
  'Horizontal offset': 'ផ្លាស់ទីផ្តេក',
  'Vertical offset': 'ផ្លាស់ទីបញ្ឈរ',
  'Decoration opacity': 'ភាពស្រអាប់ក្បាច់រូបថត',
  'Reset decoration adjustments': 'កំណត់ការលៃតម្រូវក្បាច់ឡើងវិញ',
  'Live preview': 'មើលជាមុនផ្ទាល់',
  'Zoom out': 'បង្រួម',
  'Zoom in': 'ពង្រីក',
  Fit: 'សម',
  'Fit the whole poster in the window': 'បង្ហាញផ្ទាំងរូបភាពទាំងមូលក្នុងផ្ទាំង',
  'View at actual size (100%) to inspect Khmer lettering': 'មើលទំហំពិត (100%) ដើម្បីពិនិត្យអក្សរខ្មែរ',
  'Preview scale on screen': 'មាត្រដ្ឋានមើលជាមុនលើអេក្រង់',
  'Zoomed in — scroll to pan, or press Fit to see the whole poster':
    'បានពង្រីក — រំកិលដើម្បីមើល ឬចុច សម ដើម្បីមើលទាំងមូល',
  'Drag the portrait on the poster to reposition it': 'អូសរូបថតលើផ្ទាំងរូបភាពដើម្បីផ្លាស់ទីតំណែង',
  'Zoom the portrait in to drag and reposition it': 'ពង្រីករូបថតជាមុនសិន ដើម្បីអូសផ្លាស់ទីតំណែង',
  '2:3 portrait': '2:3 បញ្ឈរ',
  'PNG up to 3×': 'PNG រហូតដល់ 3×',

  // Sections
  'Quick start': 'ចាប់ផ្តើមរហ័ស',
  Message: 'សារ',
  Layout: 'ប្លង់',
  'Decorative style': 'រចនាបថ',
  'Text and portrait layout': 'ប្លង់អត្ថបទ និងរូបថត',
  'Drop shadow strength': 'កម្រិតស្រមោល',
  'Background pattern': 'លំនាំផ្ទៃ',
  'Border & kbach': 'ស៊ុម និងក្បាច់',
  'Text order': 'លំដាប់អត្ថបទ',
  'Depth & shadow': 'ជម្រៅ និងស្រមោល',
  'Khmer typeface': 'ពុម្ពអក្សរខ្មែរ',
  Typography: 'អក្សរ',
  Spacing: 'ចន្ទៃអក្សរ',
  'Seal or logo': 'ត្រា / និមិត្តសញ្ញា',

  // Hints and controls
  'Choose a traditional message, then make it your own.': 'ជ្រើសរើសសារប្រពៃណី បន្ទាប់មកកែសម្រួលតាមអ្នក។',
  'Edit each line below. Press Enter to add a line break.': 'កែសម្រួលជួរនីមួយៗខាងក្រោម។ ចុច Enter ដើម្បីបន្ថែមបន្ទាត់ថ្មី។',
  'Choose a complete decorative style. Picking one sets palette, background pattern, frame, ornaments, portrait shape, typefaces and curated typography defaults together.':
    'ជ្រើសរើសរចនាបថលម្អពេញលេញ។ ការជ្រើសរើសមួយនឹងកំណត់ពណ៌ លំនាំផ្ទៃ ស៊ុម ក្បាច់ រាងរូបថត ពុម្ពអក្សរ និងការកំណត់អក្សរតាមលំនាំដើមដែលបានរៀបចំ ជាមួយគ្នា។',
  'Move blocks within the stacks this layout supports. Auto-fit keeps everything inside the frame.':
    'ផ្លាស់ទីប្លុកអត្ថបទក្នុងជង់ដែលប្លង់នេះគាំទ្រ។ ការសមទំហំស្វ័យប្រវត្តិរក្សាអ្វីៗក្នុងស៊ុម។',
  'All message text shares one base size and one modular scale; each role sits on a scale step and the active layout and theme set the ratio. 100% means the default for that role.':
    'អត្ថបទសារទាំងអស់ប្រើទំហំមូលដ្ឋានតែមួយ និងមាត្រដ្ឋានអក្សរតែមួយ។ តួនាទីនីមួយៗស្ថិតលើជំហាននៃមាត្រដ្ឋាន ហើយប្លង់ និងពណ៌សកម្មកំណត់សមាមាត្ររបស់វា។ 100% មានន័យថាលំនាំដើមសម្រាប់តួនាទីនោះ។',
  'Resize the portrait and its frame. Text below adjusts to the available space.':
    'ប្តូរទំហំរូបថត និងស៊ុម។ អត្ថបទខាងក្រោមនឹងសមតាមទំហំដែលនៅសល់។',
  'Drag the portrait directly on the poster to reposition it. Zoom in for more room to move.':
    'អូសរូបថតដោយផ្ទាល់លើផ្ទាំងរូបភាពដើម្បីផ្លាស់ទីតំណែង។ ពង្រីកដើម្បីមានទំហំរំកិលច្រើនជាង។',
  'Auto-fits the layout': 'សមទំហំស្វ័យប្រវត្តិតាមប្លង់',
  'Optional · leave blank to hide': 'ស្រេចចិត្ត · ទុកទទេដើម្បីលាក់',
  'Pattern strength': 'កម្រិតលំនាំ',
  Subtle: 'ស្រាល',
  Full: 'ពេញ',
  'No added shadow': 'គ្មានស្រមោលបន្ថែម',
  Deep: 'ជ្រៅ',
  'Text shadow': 'ស្រមោលអក្សរ',
  'A tight shadow for lettering; uses the strength above.': 'ស្រមោលជិតសម្រាប់អក្សរ ប្រើកម្រិតខាងលើ។',
  'Type preview': 'មើលពុម្ពអក្សរជាមុន',
  'Display face': 'ពុម្ពបង្ហាញ',
  'Reading face': 'ពុម្ពអត្ថបទ',
  'Overall size': 'ទំហំសរុប',
  'Text elements': 'ធាតុអក្សរ',
  'Block gap': 'ចន្លោះប្លុក',
  'Recipient gap': 'ចន្លោះជួរអ្នកទទួល',
  'Line height': 'កម្ពស់បន្ទាត់',
  'Move {label} up': 'ផ្លាស់ {label} ឡើងលើ',
  'Move {label} down': 'ផ្លាស់ {label} ចុះក្រោម',
  'Decrease {label} size': 'បង្រួមទំហំ {label}',
  'Increase {label} size': 'ពង្រីកទំហំ {label}',
  '{label} relative size': 'ទំហំដែលទាក់ទង {label}',

  // Fields and roles
  'Opening line': 'បន្ទាត់បើក',
  'Occasion / headline': 'ព្រឹត្តិការណ៍ / ចំណងជើង',
  'Addressed to': 'ជូនចំពោះ',
  Title: 'គោរមងារ',
  Position: 'តំណែង',
  'No title': 'គ្មានគោរមងារ',
  'Custom…': 'ផ្ទាល់ខ្លួន…',
  'Custom title': 'គោរមងារផ្ទាល់ខ្លួន',
  'Enter a custom title': 'បញ្ចូលគោរមងារផ្ទាល់ខ្លួន',
  'Title for recipient {n}': 'គោរមងារសម្រាប់អ្នកទទួល {n}',
  'Position for recipient {n}': 'តំណែងសម្រាប់អ្នកទទួល {n}',
  'Honoree name': 'ឈ្មោះបុគ្គលគោរព',
  'Title or position': 'តំណែង',
  'Wishing message': 'សារជូនពរ',
  'Sign-off / footer': 'សារបញ្ចប់ / ផ្នែកខាងក្រោម',
  Opening: 'បន្ទាត់បើក',
  'Title / position': 'តំណែង',
  'Sign-off': 'សារបញ្ចប់',
  '{count} characters': '{count} តួអក្សរ',
  Heading: 'ចំណងជើង',
  'Honoree block': 'ប្លុកបុគ្គលគោរព',
  'Below the portrait': 'ក្រោមរូបថត',

  // Portrait and logo
  'Preparing portrait…': 'កំពុងរៀបចំរូបថត…',
  'Upload your portrait': 'បញ្ចូលរូបថតរបស់អ្នក',
  'Replace portrait': 'បញ្ចូលរូបថតថ្មី',
  'Drag & drop or click · JPG, PNG, WebP up to 12 MB': 'អូសទម្លាក់ ឬចុច · JPG, PNG, WebP រហូតដល់ 12 MB',
  'Showing the illustrated sample portrait': 'កំពុងបង្ហាញរូបថតគំរូជាគំនូរ',
  'Custom portrait in use': 'កំពុងប្រើរូបថតផ្ទាល់ខ្លួន',
  'Use sample illustration': 'ប្រើរូបគំរូវិញ',
  'Portrait size': 'ទំហំរូបថត',
  'Reset portrait size': 'កំណត់ទំហំរូបថតឡើងវិញ',
  'Photo zoom & position': 'ពង្រីក និងទីតាំងរូបថត',
  'Reset zoom and position': 'កំណត់ពង្រីក និងទីតាំងឡើងវិញ',
  'Close-up': 'ជិត',
  'Default committee seal': 'ត្រាគណៈកម្មាធិការលំនាំដើម',
  'Custom logo': 'ឡូហ្គោផ្ទាល់ខ្លួន',
  'A custom logo replaces the default seal.': 'ឡូហ្គោផ្ទាល់ខ្លួនជំនួសត្រាលំនាំដើម។',
  'A lotus seal with Khmer lettering, drawn for this studio.': 'ត្រាផ្កាឈូកជាមួយអក្សរខ្មែរ គូរសម្រាប់ស្ទូឌីយោនេះ។',
  'Upload logo': 'បញ្ចូលឡូហ្គោ',
  'Replace logo': 'បញ្ចូលឡូហ្គោថ្មី',
  'Preparing…': 'កំពុងរៀបចំ…',
  'Remove logo': 'លុបឡូហ្គោ',
  'Show seal or logo': 'បង្ហាញត្រា ឬឡូហ្គោ',
  'Turn off for a clean sign-off.': 'បិទដើម្បីឱ្យសារបញ្ចប់ស្អាត។',
  'Text parts': 'ផ្នែកអត្ថបទ',
  'Turn any text part on or off for this poster. Hidden parts are left out of previews and exports.':
    'បើក ឬបិទផ្នែកអត្ថបទណាមួយសម្រាប់ផ្ទាំងរូបភាពនេះ។ ផ្នែកដែលបានបិទនឹងមិនបង្ហាញនៅក្នុងការមើលជាមុន ឬការនាំចេញទេ។',
  'Show {label}': 'បង្ហាញ {label}',
  'Your portrait, logo and text stay in this browser. Nothing is uploaded to a server, and your work is saved automatically on this device.':
    'រូបថត ឡូហ្គោ និងអត្ថបទរបស់អ្នកនៅក្នុងកម្មវិធីរុករកនេះ។ គ្មានអ្វីត្រូវបានបញ្ជូនទៅម៉ាស៊ីនមេទេ ហើយការងាររបស់អ្នកត្រូវបានរក្សាទុកដោយស្វ័យប្រវត្តិនៅលើឧបករណ៍នេះ។',

  // Library
  'Khmer wishing studio': 'ស្ទូឌីយោសារជូនពរខ្មែរ',
  'Your posters': 'ផ្ទាំងរូបភាពរបស់អ្នក',
  'Search posters': 'ស្វែងរកផ្ទាំងរូបភាព',
  'Search by name, style or font…': 'ស្វែងរកតាមឈ្មោះ រចនាបថ ឬពុម្ពអក្សរ…',
  'Clear search': 'សម្អាតការស្វែងរក',
  'Filter by style': 'ត្រងតាមរចនាបថ',
  'Filter by format': 'ត្រងតាមទម្រង់',
  'All styles': 'រចនាបថទាំងអស់',
  'All formats': 'ទម្រង់ទាំងអស់',
  'Sort posters': 'តម្រៀបផ្ទាំងរូបភាព',
  'Current first': 'បច្ចុប្បន្នជាមុន',
  'Name A–Z': 'ឈ្មោះ A–Z',
  'Name Z–A': 'ឈ្មោះ Z–A',
  Format: 'ទម្រង់',
  'View': 'ទិដ្ឋភាព',
  'Grid view': 'មើលបែបក្របច័ះ',
  'List view': 'មើលបែបបញ្ជី',
  'Showing {count} of {total}': 'បង្ហាញ {count} ក្នុងចំណោម {total}',
  'Select all visible': 'ជ្រើសរើសទាំងអស់ដែលបង្ហាញ',
  'Select {name}': 'ជ្រើសរើស {name}',
  'Bulk actions': 'សកម្មភាពជាបាច់',
  '{count} selected': 'បានជ្រើសរើស {count}',
  '{count} hidden': '{count} ត្រូវបានលាក់',
  Selected: 'បានជ្រើសរើស',
  'Select poster': 'ជ្រើសផ្ទាំងរូបភាព',
  'Clear selection': 'បោះបង់ការជ្រើសរើស',
  'Duplicate selected': 'ចម្លងដែលបានជ្រើស',
  'Delete selected': 'លុបដែលបានជ្រើស',
  'No posters found': 'រកមិនឃើញផ្ទាំងរូបភាព',
  'Try a different search or clear the filters.': 'សាកល្បងស្វែងរកផ្សេង ឬសម្អាតតម្រង។',
  'Reset filters': 'កំណត់តម្រងឡើងវិញ',
  'Delete this poster?': 'លុបផ្ទាំងរូបភាពនេះ?',
  'Delete {count} posters?': 'លុបផ្ទាំងរូបភាព {count}?',
  'Delete posters': 'លុបផ្ទាំងរូបភាព',
  'This action cannot be undone.': 'សកម្មភាពនេះមិនអាចត្រឡប់វិញបានទេ។',
  'The selected text, styling, portraits and logos will be removed from this workspace.': 'អត្ថបទ រចនាបថ រូបថត និងឡូហ្គោដែលបានជ្រើសនឹងត្រូវលុបចេញពីកន្លែងធ្វើការ។',
  'Duplicated {count} posters.': 'បានចម្លងផ្ទាំងរូបភាព {count}។',
  '{count} skipped because the library is full.': '{count} ត្រូវបានរំលង ព្រោះបណ្ណាល័យពេញ។',
  'Deleted {count} posters.': 'បានលុបផ្ទាំងរូបភាព {count}។',
  'Personal words, thoughtfully set. Open a design to refine its message, portrait and ceremonial details.':
    'ពាក្យផ្ទាល់ខ្លួន រៀបចំយ៉ាងយកចិត្តទុកដាក់។ បើកការរចនាដើម្បីកែសារ រូបថត និងព័ត៌មានពិធី។',
  'New poster': 'ផ្ទាំងរូបភាពថ្មី',
  'More actions': 'សកម្មភាពបន្ថែម',
  'Each design keeps its own words, portrait, typefaces and style.':
    'ការរចនានីមួយៗរក្សាអត្ថបទ រូបថត ពុម្ពអក្សរ និងរចនាប័ទ្មរៀងៗខ្លួន។',
  'Saved designs': 'ការរចនាដែលបានរក្សាទុក',
  '{count} poster': '{count} ផ្ទាំងរូបភាព',
  '{count} posters': '{count} ផ្ទាំងរូបភាព',
  'Edit poster': 'កែសម្រួលផ្ទាំងរូបភាព',
  'Edit {name}': 'កែសម្រួល {name}',
  'Rename poster': 'ប្តូរឈ្មោះផ្ទាំងរូបភាព',
  'Rename {name}': 'ប្តូរឈ្មោះ {name}',
  'Duplicate poster': 'ចម្លងផ្ទាំងរូបភាព',
  'Duplicate {name}': 'ចម្លង {name}',
  'Delete poster': 'លុបផ្ទាំងរូបភាព',
  'Delete {name}': 'លុប {name}',
  'Keep at least one poster': 'រក្សាទុកយ៉ាងតិចមួយផ្ទាំងរូបភាព',
  'Create another poster': 'បង្កើតផ្ទាំងរូបភាពមួយទៀត',
  'Start with the New Year sample': 'ចាប់ផ្តើមជាមួយគំរូឆ្នាំថ្មី',
  'Saved in this browser · {count} of {max} posters': 'រក្សាទុកក្នុងកម្មវិធីរុករកនេះ · {count} ក្នុងចំណោម {max} ផ្ទាំងរូបភាព',
  'Poster name': 'ឈ្មោះផ្ទាំងរូបភាព',
  'Project backup': 'បម្រុងទុកគម្រោង',
  'Export project': 'នាំចេញគម្រោង',
  'Import project': 'នាំចូលគម្រោង',
  'Backup all posters as a JSON file, or restore a backup from another device.':
    'បម្រុងទុកផ្ទាំងរូបភាពទាំងអស់ជាឯកសារ JSON ឬស្តារការបម្រុងទុកពីឧបករណ៍ផ្សេង។',

  // Presets: layouts, patterns, borders, taglines
  'Arched portrait': 'រូបថតក្លោងទ្វារ',
  'Oval court': 'សាលរាងមូល',
  Editorial: 'បែបសារព័ត៌មាន',
  'Circular blessing': 'ជូនពររាងមូល',
  'Diamond lattice': 'ក្រឡាចត្រង្គពេជ្រ',
  'Silk weave': 'សូត្រត្បាញ',
  Sunburst: 'ពន្លឺព្រះអាទិត្យ',
  'Silk + sunburst': 'សូត្រ + ពន្លឺព្រះអាទិត្យ',
  'Lattice + rays': 'ក្រឡាចត្រង្គ + ពន្លឺ',
  'Paper grain': 'វាយនភាពក្រដាស',
  'Saffron bloom': 'ផ្កាលឿងលឿង',
  'Peacock stars': 'ផ្កាយក្ងោក',
  'Rose arches': 'ក្លោងផ្កាកុលាប',
  'River ripples': 'រលកទន្លេ',
  'Petal margins': 'គែមស្រទាប់ផ្កា',
  'Fine flowing curves gathered at the edges, with a quiet reading centre.': 'ខ្សែកោងស្រាលនៅគែម ទុកកណ្ដាលសម្រាប់អាន។',
  'Airy botanical linework along the margins, leaving the text clear.': 'លំនាំរុក្ខជាតិស្រាលតាមគែម ទុកអត្ថបទឱ្យច្បាស់។',
  'Flowing · Composed': 'ហូរហែរ · ស្ងប់ស្ងាត់',
  'Botanical · Airy': 'រុក្ខជាតិ · ស្រឡះ',
  'Midnight blue and deep teal, pearl lettering and fine champagne river lines.': 'ពណ៌ខៀវរាត្រី និងបៃតងទឹកជ្រៅ អក្សរពណ៌គុជ និងខ្សែរលកពណ៌មាសស្រាល។',
  'Warm paper, dark botanical ink and restrained coral with delicate petal margins.': 'ក្រដាសពណ៌កក់ក្ដៅ អក្សរពណ៌ងងឹត និងពណ៌ផ្កាថ្ម ជាមួយគែមស្រទាប់ផ្កាស្រាល។',
  'Clean background with no pattern layer.': 'ផ្ទៃស្អាតគ្មានលំនាំ។',
  'Khmer diamond trellis with small lotus buds.': 'ក្រឡាចត្រង្គពេជ្រខ្មែរជាមួយផ្កាឈូកតូចៗ។',
  'Fine diagonal woven silk texture.': 'វាយនភាពសូត្រត្បាញទ្រនាប់។',
  'Radiating ceremonial rays behind the portrait.': 'ពន្លឺរាងស្រួចពិធីនៅខាងក្រោយរូបថត។',
  'Woven silk with radiating rays.': 'សូត្រត្បាញជាមួយពន្លឺរាងស្រួច។',
  'Diamond trellis with radiating rays.': 'ក្រឡាចត្រង្គពេជ្រជាមួយពន្លឺរាងស្រួច។',
  'Subtle dotted paper texture.': 'វាយនភាពក្រដាសចុចតូចស្រាល។',
  'Marigold-like petal lattice.': 'ក្រឡាចត្រង្គផ្កាឈូករដូវលឿង។',
  'Star-and-diamond celestial motif.': 'លំនាំផ្កាយ និងពេជ្របែបស្ថានសួគ៌។',
  'Delicate arched filigree.': 'ក្បូរក្លោងឆ្មារស្រស់ស្អាត។',
  'Frame + kbach': 'ស៊ុម + ក្បាច់',
  'Border & ornaments': 'ស៊ុម និងក្បាច់',
  'Border': 'ស៊ុម',
  'Ornaments': 'ក្បាច់តុល្យភាព',
  Kbach: 'ក្បាច់',
  None: 'គ្មាន',
  'Single frame': 'ស៊ុមតែមួយ',
  'One thin frame around the poster.': 'ស៊ុមស្តើងមួយនៅជុំវិញផ្ទាំង។',
  'Double frame': 'ស៊ុមពីរជាន់',
  'Two nested frames with an adjustable gap.': 'ស៊ុមពីរជាន់ដែលមានចម្ងាយអាចកែបាន។',
  'Triple frame': 'ស៊ុមបីជាន់',
  'Three nested frames with adjustable gaps.': 'ស៊ុមបីជាន់ដែលមានចម្ងាយអាចកែបាន។',
  'Dashed frame': 'ស៊ុមខ្សែដាច់ៗ',
  'A single frame with a dashed stroke.': 'ស៊ុមមួយជាមួយខ្សែដាច់ៗ។',
  'Dotted frame': 'ស៊ុមចំណុច',
  'A single frame with rounded dots.': 'ស៊ុមមួយជាមួយចំណុចមូល។',
  'No frame': 'គ្មានស៊ុម',
  'No frame around the poster.': 'គ្មានស៊ុមនៅជុំវិញផ្ទាំង។',
  'Border inset': 'ចម្ងាយស៊ុម',
  'Horizontal inset': 'ចម្ងាយស៊ុមផ្តេក',
  'Vertical inset': 'ចម្ងាយស៊ុមបញ្ឈរ',
  'Border gap': 'ចម្ងាយស៊ុមទ្វេ',
  'Border thickness': 'កម្រាស់ស៊ុម',
  'Border opacity': 'ភាពស្រអាប់ស៊ុម',
  'Ornament size': 'ទំហំក្បាច់',
  'Ornament margin': 'ចន្លោះព្រំដែនក្បាច់',
  'Horizontal margin': 'ចន្លោះព្រំដែនផ្តេក',
  'Vertical margin': 'ចន្លោះព្រំដែនបញ្ឈរ',
  'Ornament opacity': 'ភាពស្រអាប់ក្បាច់',
  'Corner placement': 'ទីតាំងមូល',
  'Content padding': 'ចន្លោះខ្លឹមសារ',
  'Content margin': 'ចម្ងាយខ្លឹមសារ',
  'Adds breathing room inside the frame. Auto-fit keeps the content complete.': 'បន្ថែមចន្លោះក្នុងស៊ុម។ ការសម្រួលស្វ័យប្រហលរក្សាខ្លឹមសារឲ្យពេញលេញ។',
  'Horizontal padding': 'ចន្លោះផ្តេក',
  'Vertical padding': 'ចន្លោះបញ្ឈរ',
  'Clean corners without ornaments.': 'មូលស្អាតគ្មានក្បាច់។',
  All: 'ទាំងអស់',
  Top: 'ខាងលើ',
  Bottom: 'ខាងក្រោម',
  Diagonal: 'អង្កត់',
  'Lotus fans': 'ក្បាច់កង្ហារផ្កាឈូក',
  'Botanical sprigs': 'ក្បាច់មែករុក្ខជាតិ',
  'River scrolls': 'ក្បាច់រលកទន្លេ',
  'Stepped diamonds': 'ក្បាច់ពេជ្រជាជាន់',
  'Layered petal fans and pearl buds.': 'ស្រទាប់ផ្ការាងកង្ហារ និងគ្រាប់គុជ។',
  'Open leafy branches and seed clusters.': 'មែកស្លឹក និងគ្រាប់តូចៗ។',
  'Flowing nested scrolls and droplets.': 'ក្បាច់រលក និងតំណក់ទឹក។',
  'Architectural stepped lines and diamond inlays.': 'ខ្សែជាជាន់ និងក្បាច់ពេជ្រ។',
  'Kbach corners': 'ក្បាច់ជ្រុង',
  'Mirrored kbach corner rosettes.': 'ក្បាច់ផ្កាជ្រុងឆ្លុះ។',
  'Kbach corners without a frame.': 'ក្បាច់ជ្រុងគ្មានស៊ុម។',
  'Ceremonial · Radiant': 'ពិធី · ភ្លឺថ្លា',
  'Stately · Timeless': 'ថ្លៃថ្នូរ · អមតៈ',
  'Classic · Gracious': 'បុរាណ · សប្បុរស',
  'Festive · Auspicious': 'បុណ្យ · សិរីសួស្តី',
  'Regal · Nocturnal': 'រាជ · ពេលយប់',
  'Noble · Graceful': 'ខ្ពង់ខ្ពស់ · ទន់ភ្លន់',
  'Editorial · Serene': 'បែបសារព័ត៌មាន · ស្ងប់ស្ងាត់',
  'Radiant · Joyous': 'ភ្លឺថ្លា · រីករាយ',
  'Elegant · Celestial': 'ឆើតឆាយ · បែបស្ថានសួគ៌',
  'Romantic · Refined': 'ស្នេហា · ឆ្មារតូចឆើតឆាយ',
  'New Year': 'ចូលឆ្នាំថ្មី',
  Appointment: 'តែងតាំង',
  Wedding: 'មង្គលការ',

  // Toasts and dialogs
  'Browser storage is full. Delete an unused poster or use smaller images so autosave can continue.':
    'ទំហំផ្ទុកក្នុងកម្មវិធីរុករកពេញ។ លុបផ្ទាំងរូបភាពដែលមិនប្រើ ឬប្រើរូបភាពតូចជាង ដើម្បីបន្តរក្សាទុកស្វ័យប្រវត្តិ។',
  'Loaded the “{label}” sample text. Press Undo to restore your previous wording.':
    'បានបញ្ចូលអត្ថបទគំរូ “{label}”។ ចុច ត្រឡប់ក្រោយ ដើម្បីស្តារអត្ថបទដើមវិញ។',
  '“{name}” was reset to the original sample. Undo is available if you change your mind.':
    '“{name}” ត្រូវបានកំណត់ទៅគំរូដើមវិញ។ អ្នកអាចចុច ត្រឡប់ក្រោយ ប្រសិនបើប្តូរគំនិត។',
  'You can keep up to {max} posters in one workspace. Delete an unused poster first.':
    'អ្នកអាចរក្សាបានរហូតដល់ {max} ផ្ទាំងរូបភាពក្នុងមួយកន្លែង។ សូមលុបផ្ទាំងរូបភាពដែលមិនប្រើជាមុនសិន។',
  'Created “{name}” — it has its own text, style, portrait and fonts.':
    'បានបង្កើត “{name}” — មានអត្ថបទ រចនាប័ទ្ម រូបថត និងពុម្ពអក្សររៀងៗខ្លួន។',
  'Duplicated as “{name}”. It is now your current poster.':
    'បានចម្លងជា “{name}”។ ឥឡូវនេះវាជាផ្ទាំងរូបភាពបច្ចុប្បន្នរបស់អ្នក។',
  'Delete “{name}”? Its text, styling, portrait and logo will be removed from this workspace.':
    'លុប “{name}” មែនទេ? អត្ថបទ រចនាប័ទ្ម រូបថត និងឡូហ្គោនឹងត្រូវបានលុបចេញពីកន្លែងនេះ។',
  'Deleted “{name}”.': 'បានលុប “{name}”។',
  'Zoom the portrait in first, then drag it to fine-tune the crop.':
    'ពង្រីករូបថតជាមុនសិន បន្ទាប់មកអូសដើម្បីកែសម្រួលការកាត់។',
  'Portrait added. Zoom in and drag on the poster to fine-tune the crop.':
    'បានបន្ថែមរូបថត។ ពង្រីក និងអូសលើផ្ទាំងរូបភាពដើម្បីកែការកាត់។',
  'Logo added at the foot of the poster.': 'បានបន្ថែមឡូហ្គោនៅផ្នែកខាងក្រោមផ្ទាំងរូបភាព។',
  'Restored the sample portrait illustration.': 'បានស្តាររូបគំរូវិញ។',
  'Restored the default committee seal.': 'បានស្តារត្រាគណៈកម្មាធិការលំនាំដើមវិញ។',
  'Poster exported at {w} × {h} px. Check your downloads.':
    'បាននាំចេញផ្ទាំងរូបភាពទំហំ {w} × {h} px។ ពិនិត្យការទាញយករបស់អ្នក។',
  'Poster exported at {w} × {h} px. Saved to {folder}.':
    'បាននាំចេញផ្ទាំងរូបភាពទំហំ {w} × {h} px។ បានរក្សាទុកទៅ {folder}។',
  'PDF exported ({size}, {bleed}). Check your downloads.':
    'បាននាំចេញ PDF ({size}, {bleed})។ ពិនិត្យការទាញយករបស់អ្នក។',
  'PDF exported ({size}, {bleed}). Saved to {folder}.':
    'បាននាំចេញ PDF ({size}, {bleed})។ បានរក្សាទុកទៅ {folder}។',
  'Export failed. Please try a lower resolution or a smaller photo.':
    'ការនាំចេញបរាជ័យ។ សូមសាកល្បងគុណភាពទាបជាង ឬរូបថតតូចជាង។',
  'Project exported as {filename}.': 'បាននាំចេញគម្រោងជា {filename}។',
  'Imported {count} poster(s) from the backup.': 'បាននាំចូល {count} ផ្ទាំងរូបភាពពីការបម្រុងទុក។',
  'Imported {count} poster(s). {skipped} skipped because the library is full.':
    'បាននាំចូល {count} ផ្ទាំងរូបភាព។ រំលង {skipped} ព្រោះបណ្ណាល័យពេញ។',
  'That file is not a Choun Por project backup.': 'ឯកសារនេះមិនមែនជាការបម្រុងទុកគម្រោង Choun Por ទេ។',
  'Could not read that backup file.': 'មិនអាចអានឯកសារបម្រុងទុកនេះបានទេ។',
  'App installed. You can open Choun Por from your home screen.':
    'បានដំឡើងកម្មវិធី។ អ្នកអាចបើក Choun Por ពីអេក្រង់ដើម។',

  // P0: artboards, quick start, batch
  'Export image': 'នាំចេញរូបភាព',
  'Export {format}': 'នាំចេញ {format}',
  Image: 'រូបភាព',
  'Image format': 'ទម្រង់រូបភាព',
  'Image scale': 'មាត្រដ្ឋានរូបភាព',
  'Image up to 3×': 'រូបភាពរហូតដល់ 3×',
  Artboard: 'ទំហំផ្ទាំង',
  'Artboard format': 'ទម្រង់ផ្ទាំង',
  '2:3 Poster': '2:3 ផ្ទាំងរូបភាព',
  '4:5 Feed': '4:5 ហ្វីត',
  '1:1 Square': '1:1 ការ៉េ',
  '9:16 Story': '9:16 ស្តូរី',
  'Classic poster and print format': 'ទម្រង់ផ្ទាំងរូបភាព និងបោះពុម្ពបុរាណ',
  'Facebook and Instagram feed posts': 'ផុស Facebook និង Instagram',
  'Square posts and profile cards': 'ផុសការ៉េ និងកាតប្រវត្តិរូប',
  'Stories, Reels and TikTok covers': 'ស្តូរី Reels និងគម្រប TikTok',
  'Switch the output format without retyping. The layout reflows for each ratio; text and portraits stay editable.':
    'ប្តូរទម្រង់នាំចេញដោយមិនបាច់វាយឡើងវិញ។ ប្លង់នឹងសមតាមសមាមាត្រនីមួយៗ ហើយអត្ថបទ និងរូបថតនៅតែកែបាន។',
  'Start with a preset': 'ចាប់ផ្តើមតាមរូបមន្ត',
  'Browse all {count} occasions & looks': 'មើលព្រឹត្តិការណ៍ និងរចនាបថទាំង {count}',
  'Each preset pairs occasion-ready Khmer copy with a complete decorative style — palette, pattern, frame and type. Everything stays editable.':
    'រូបមន្តនីមួយៗផ្គូផ្គងសារខ្មែរដែលត្រៀមរួចសម្រាប់ព្រឹត្តិការណ៍ ជាមួយរចនាបថលម្អពេញលេញ — ពណ៌ លំនាំ ស៊ុម និងពុម្ពអក្សរ។ អ្វីៗនៅតែកែបាន។',
  Occasions: 'ព្រឹត្តិការណ៍',
  'Selected occasion': 'ព្រឹត្តិការណ៍ដែលបានជ្រើស',
  '{count} presets': 'រូបមន្ត {count}',
  'Create poster': 'បង្កើតផ្ទាំងរូបភាព',
  'Apply full recipe': 'ប្រើរូបមន្តពេញលេញ',
  'Style only': 'រចនាបថតែប៉ុណ្ណោះ',
  'Created “{name}” from the “{recipe}” recipe.': 'បានបង្កើត “{name}” ពីរូបមន្ត “{recipe}”។',
  'Applied the “{recipe}” recipe. Press Undo to restore your previous design.':
    'បានប្រើរូបមន្ត “{recipe}”។ ចុច ត្រឡប់ក្រោយ ដើម្បីស្តារការរចនាមុន។',
  'Batch posters': 'ផ្ទាំងរូបភាពជាបាច់',
  'Batch posters…': 'ផ្ទាំងរូបភាពជាបាច់…',
  'Personalise this design for a list of recipients': 'កែរចនានេះសម្រាប់បញ្ជីអ្នកទទួល',
  'One design, many recipients. Everything is processed in this browser.':
    'ការរចនាមួយ អ្នកទទួលច្រើន។ អ្វីៗដំណើរការក្នុងកម្មវិធីរុករកនេះ។',
  'Base poster': 'ផ្ទាំងគោល',
  'Up to {max} recipients per batch': 'រហូតដល់ {max} អ្នកទទួលក្នុងមួយបាច់',
  Recipients: 'អ្នកទទួល',
  'Paste names one per line, or import a CSV': 'បិទភ្ជាប់ឈ្មោះម្នាក់ក្នុងមួយជួរ ឬនាំចូល CSV',
  'Recipient One\nRecipient Two\nRecipient Three': 'ឈ្មោះអ្នកទទួល ១\nឈ្មោះអ្នកទទួល ២\nឈ្មោះអ្នកទទួល ៣',
  'Import CSV': 'នាំចូល CSV',
  'Add photos': 'បន្ថែមរូបថត',
  Clear: 'សម្អាត',
  'CSV columns: title, name, role, headline, footer, photo. The photo column matches an uploaded file name; rows without a match use the base portrait.':
    'ជួរឈរ CSV៖ title, name, role, headline, footer, photo។ ជួរឈរ photo ផ្គូផ្គងឈ្មោះឯកសារដែលបានបញ្ចូល។ ជួរដែលគ្មានផ្គូផ្គងប្រើរូបថតគោល។',
  'CSV needs a “name” column. Paste names one per line if you only need names.':
    'CSV ត្រូវការជួរឈរ “name”។ ប្រសិនបើគ្រាន់តែចង់បានឈ្មោះ សូមបិទភ្ជាប់ម្នាក់ក្នុងមួយជួរ។',
  'Could not read that CSV file.': 'មិនអាចអានឯកសារ CSV នោះបានទេ។',
  '{count} extra row(s) were ignored — the limit is {max}.':
    'បានបោះបង់ជួរបន្ថែម {count} — ដែនកំណត់គឺ {max}។',
  Output: 'លទ្ធផល',
  'Choose images, a print PDF, or both': 'ជ្រើសរូបភាព PDF បោះពុម្ព ឬទាំងពីរ',
  'Images in a ZIP': 'រូបភាពក្នុង ZIP',
  'Print PDF · one page per recipient': 'PDF បោះពុម្ព · មួយទំព័រក្នុងម្នាក់',
  '{count} recipient(s) ready': 'អ្នកទទួលរួចរាល់ {count}',
  '{count} warning(s) — check the preview below.': 'ការព្រមាន {count} — សូមពិនិត្យមើលខាងក្រោម។',
  'No warnings found.': 'រកមិនឃើញការព្រមានទេ។',
  'Add at least one recipient name to continue.': 'បន្ថែមឈ្មោះអ្នកទទួលយ៉ាងតិចមួយដើម្បីបន្ត។',
  '(missing name)': '(ខ្វះឈ្មោះ)',
  '+ {count} more': '+ {count} ទៀត',
  'Missing name — row skipped': 'ខ្វះឈ្មោះ — រំលងជួរនេះ',
  'Long name — auto-fit will shrink it': 'ឈ្មោះវែង — ការសមទំហំនឹងបង្រួមវា',
  'Duplicate name': 'ឈ្មោះស្ទួន',
  'Long role — auto-fit will shrink it': 'តំណែងវែង — ការសមទំហំនឹងបង្រួមវា',
  'Long headline — auto-fit will shrink it': 'ចំណងជើងវែង — ការសមទំហំនឹងប្រួមវា',
  'Photo file not found — base portrait used': 'រកមិនឃើញឯកសាររូបថត — ប្រើរូបថតគោល',
  'Rendering {current} of {total}…': 'កំពុងបង្កើត {current} ក្នុងចំណោម {total}…',
  'Packaging downloads…': 'កំពុងវេចខ្ចប់ការទាញយក…',
  'Batch cancelled. Nothing was downloaded.': 'បានបោះបង់បាច់។ គ្មានអ្វីត្រូវបានទាញយកទេ។',
  'Done: {images} image(s) and {pages} PDF page(s). Check your downloads.':
    'រួចរាល់៖ រូបភាព {images} និងទំព័រ PDF {pages}។ ពិនិត្យការទាញយករបស់អ្នក។',
  'Done: {images} image(s) and {pages} PDF page(s). Saved to {folder}.':
    'រួចរាល់៖ រូបភាព {images} និងទំព័រ PDF {pages}។ បានរក្សាទុកទៅ {folder}។',
  'Render batch': 'បង្កើតជាបាច់',
  'Cancel batch': 'បោះបង់បាច់',
  'Batch export failed. Please try fewer rows or a lower image scale.':
    'ការនាំចេញជាបាច់បរាជ័យ។ សូមសាកល្បងជួរតិចជាង ឬមាត្រដ្ឋានរូបភាពទាបជាង។',
  'Poster is not ready yet.': 'ផ្ទាំងរូបភាពមិនទាន់រួចរាល់ទេ។',
  'Sign-off versions': 'កំណែសារបញ្ចប់',
  '{count} version(s)': '{count} កំណែ',
  'Add version': 'បន្ថែមកំណែ',
  'Each version uses this same poster design. Select one to preview it, or export all versions together from the Export menu.':
    'កំណែនីមួយៗប្រើរចនាបថផ្ទាំងរូបភាពដូចគ្នា។ ជ្រើសរើសមួយដើម្បីមើលជាមុន ឬនាំចេញគ្រប់កំណែជាមួយគ្នាពីម៉ឺនុយនាំចេញ។',
  'Sign-off {n}': 'សារបញ្ចប់ {n}',
  '(empty sign-off)': '(សារបញ្ចប់ទទេ)',
  'Delete sign-off version': 'លុបកំណែសារបញ្ចប់',
  'Delete sign-off version “{name}”': 'លុបកំណែសារបញ្ចប់ “{name}”',
  'Delete sign-off version “{name}”? You can press Undo to restore it.':
    'លុបកំណែសារបញ្ចប់ “{name}” មែនទេ? អ្នកអាចចុច ត្រឡប់ក្រោយ ដើម្បីស្តារវាឡើងវិញ។',
  'Deleted sign-off version “{name}”.': 'បានលុបកំណែសារបញ្ចប់ “{name}”។',
  'You can keep up to {max} sign-off versions. Delete an unused version first.':
    'អ្នកអាចរក្សាកំណែសារបញ្ចប់បានរហូតដល់ {max}។ សូមលុបកំណែដែលមិនប្រើជាមុនសិន។',
  'Version name': 'ឈ្មោះកំណែ',
  'Optional · used in export file names': 'ស្រេចចិត្ត · ប្រើក្នុងឈ្មោះឯកសារនាំចេញ',
  'Shown at the foot of the poster': 'បង្ហាញនៅផ្នែកខាងក្រោមនៃផ្ទាំងរូបភាព',
  'e.g. Organising committee': 'ឧ. គណៈកម្មាធិការរៀបចំពិធី',
  'Uploading…': 'កំពុងបញ្ចូល…',
  'Export sign-off versions…': 'នាំចេញកំណែសារបញ្ចប់…',
  'One poster, {count} sign-off versions': 'ផ្ទាំងរូបភាពមួយ កំណែសារបញ្ចប់ {count}',
  'Export sign-off versions': 'នាំចេញកំណែសារបញ្ចប់',
  'One poster design, one output per sign-off version. Everything is processed in this browser.':
    'រចនាប័ទ្មផ្ទាំងរូបភាពមួយ លទ្ធផលមួយក្នុងមួយកំណែសារបញ្ចប់។ អ្វីៗដំណើរការក្នុងកម្មវិធីរុករកនេះ។',
  '{count} sign-off version(s)': 'កំណែសារបញ្ចប់ {count}',
  'Select all': 'ជ្រើសទាំងអស់',
  'Each output uses the same poster with a different sign-off message. Uncheck any version you do not want to export.':
    'លទ្ធផលនីមួយៗប្រើផ្ទាំងរូបភាពដូចគ្នា ជាមួយសារបញ្ចប់ផ្សេងគ្នា។ ដោះធីកកំណែណាមួយដែលអ្នកមិនចង់នាំចេញ។',
  'Print PDF · one page per sign-off version': 'PDF បោះពុម្ព · មួយទំព័រក្នុងមួយកំណែសារបញ្ចប់',
  '{count} sign-off version(s) ready': 'កំណែសារបញ្ចប់រួចរាល់ {count}',
  'Images and PDF pages are named after each version.': 'រូបភាព និងទំព័រ PDF ត្រូវបានដាក់ឈ្មោះតាមកំណែនីមួយៗ។',
  'Select at least one sign-off version to continue.': 'ជ្រើសរើសកំណែសារបញ្ចប់យ៉ាងតិចមួយដើម្បីបន្ត។',
  'Export cancelled. Nothing was downloaded.': 'បានបោះបង់ការនាំចេញ។ គ្មានអ្វីត្រូវបានទាញយកទេ។',
  'Cancel export': 'បោះបង់ការនាំចេញ',
  'Export versions': 'នាំចេញកំណែទាំងអស់',
  'Sign-off export failed. Please try fewer versions or a lower image scale.':
    'ការនាំចេញកំណែសារបញ្ចប់បរាជ័យ។ សូមសាកល្បងកំណែតិចជាង ឬមាត្រដ្ឋានរូបភាពទាបជាង។',
  'Sign-offs': 'សារបញ្ចប់',
  'Sign-off messages': 'សារបញ្ចប់',
  'Reusable sign-off messages shared across all posters in this workspace.':
    'សារបញ្ចប់ដែលអាចប្រើឡើងវិញ និងប្រើរួមគ្នាសម្រាប់គ្រប់ផ្ទាំងរូបភាពក្នុងកន្លែងការងារនេះ។',
  'Saved sign-offs': 'សារបញ្ចប់ដែលបានរក្សាទុក',
  Manage: 'គ្រប់គ្រង',
  'Add sign-off': 'បន្ថែមសារបញ្ចប់',
  'Apply a saved sign-off': 'អនុវត្តសារបញ្ចប់ដែលបានរក្សាទុក',
  'Custom sign-off': 'សារបញ្ចប់ផ្ទាល់ខ្លួន',
  'No saved sign-offs yet.': 'មិនទាន់មានសារបញ្ចប់ដែលបានរក្សាទុកទេ។',
  'Saved sign-offs are shared across all posters. Pick one to use it on this poster, or manage the list. Export multiple versions from the Export menu.':
    'សារបញ្ចប់ដែលបានរក្សាទុកត្រូវបានប្រើរួមគ្នាសម្រាប់គ្រប់ផ្ទាំងរូបភាព។ ជ្រើសរើសមួយដើម្បីប្រើលើផ្ទាំងនេះ ឬគ្រប់គ្រងបញ្ជី។ នាំចេញច្រើនកំណែពីម៉ឺនុយនាំចេញ។',
  'Version name (optional)': 'ឈ្មោះកំណែ (ស្រេចចិត្ត)',
  'Sign-off message': 'សារបញ្ចប់',
  'Version name for sign-off {n}': 'ឈ្មោះកំណែសម្រាប់សារបញ្ចប់ {n}',
  'Sign-off message {n}': 'សារបញ្ចប់ {n}',
  'Delete sign-off message': 'លុបសារបញ្ចប់',
  'Delete sign-off message “{name}”': 'លុបសារបញ្ចប់ “{name}”',
  Delete: 'លុប',
  'Posters that already use it are not changed.': 'ផ្ទាំងរូបភាពដែលបានប្រើវារួចមិនផ្លាស់ប្តូរទេ។',
  'Delete sign-off message “{name}”?': 'លុបសារបញ្ចប់ “{name}” មែនទេ?',
  'Delete recipient “{name}”?': 'លុបអ្នកទទួល “{name}” មែនទេ?',
  'Delete sign-off message “{name}”? Posters that already use it are not changed.':
    'លុបសារបញ្ចប់ “{name}” មែនទេ? ផ្ទាំងរូបភាពដែលបានប្រើវារួចមិនផ្លាស់ប្តូរទេ។',
  'Deleted sign-off message “{name}”.': 'បានលុបសារបញ្ចប់ “{name}”។',
  'You can keep up to {max} sign-off messages. Delete an unused message first.':
    'អ្នកអាចរក្សាសារបញ្ចប់បានរហូតដល់ {max}។ សូមលុបសារដែលមិនប្រើជាមុនសិន។',
  'No saved sign-offs yet. Add one to reuse it across posters and export versions.':
    'មិនទាន់មានសារបញ្ចប់ដែលបានរក្សាទុកទេ។ បន្ថែមមួយដើម្បីប្រើឡើងវិញលើគ្រប់ផ្ទាំងរូបភាព និងនាំចេញច្រើនកំណែ។',
  'Imported {count} poster(s), {signoffs} sign-off message(s) and {recipients} recipient(s). {skipped} skipped because a limit was reached.':
    'បាននាំចូលផ្ទាំងរូបភាព {count} សារបញ្ចប់ {signoffs} និងអ្នកទទួល {recipients}។ រំលង {skipped} ព្រោះដល់ដែនកំណត់។',
  Info: 'ព័ត៌មាន',
  'Reusable details': 'ព័ត៌មានដែលអាចប្រើឡើងវិញ',
  'Info management': 'គ្រប់គ្រងព័ត៌មាន',
  'Manage sign-off messages and recipients once, then use them on any poster.':
    'គ្រប់គ្រងសារបញ្ចប់ និងអ្នកទទួលតែម្តង បន្ទាប់មកប្រើលើគ្រប់ផ្ទាំងរូបភាព។',
  'Info sections': 'ផ្នែកព័ត៌មាន',
  'Search sign-off messages': 'ស្វែងរកសារបញ្ចប់',
  'Search recipients': 'ស្វែងរកអ្នកទទួល',
  'No matching records': 'រកមិនឃើញព័ត៌មានដែលត្រូវគ្នា',
  'Try a different search or clear the filter.': 'សាកល្បងស្វែងរកដោយពាក្យផ្សេង ឬសម្អាតការស្វែងរក។',
  'Back to sign-off messages': 'ត្រឡប់ទៅសារបញ្ចប់',
  'Back to recipients': 'ត្រឡប់ទៅអ្នកទទួល',
  'Closing lines for the foot of a poster': 'បន្ទាត់បញ្ចប់នៅផ្នែកខាងក្រោមផ្ទាំងរូបភាព',
  'Address line, honoree name and title': 'បន្ទាត់អាសយដ្ឋាន ឈ្មោះបុគ្គលគោរព និងតំណែង',
  'Title, honoree name and position': 'គោរមងារ ឈ្មោះបុគ្គលគោរព និងតំណែង',
  'Reusable closing lines shared by every poster. Name each one so exported files stay recognisable.':
    'បន្ទាត់បញ្ចប់ដែលអាចប្រើឡើងវិញ និងប្រើរួមគ្នាសម្រាប់គ្រប់ផ្ទាំងរូបភាព។ ដាក់ឈ្មោះនីមួយៗ ដើម្បីឱ្យឯកសារនាំចេញងាយសម្គាល់។',
  'Reusable recipient blocks shared by every poster. Pick one in the editor to fill the portrait, title, name and position at once.':
    'ព័ត៌មានអ្នកទទួលដែលអាចប្រើឡើងវិញ និងប្រើរួមគ្នាសម្រាប់គ្រប់ផ្ទាំងរូបភាព។ ជ្រើសរើសមួយក្នុងកម្មវិធីកែសម្រួល ដើម្បីបំពេញរូបថត គោរមងារ ឈ្មោះ និងតំណែងក្នុងពេលតែមួយ។',
  'Add recipient': 'បន្ថែមអ្នកទទួល',
  'Recipient {n}': 'អ្នកទទួល {n}',
  'Name (optional)': 'ឈ្មោះ (ស្រេចចិត្ត)',
  'Addressed to for recipient {n}': 'ជូនចំពោះសម្រាប់អ្នកទទួល {n}',
  'Portrait for recipient {n}': 'រូបថតសម្រាប់អ្នកទទួល {n}',
  'Choose photo': 'ជ្រើសរូបថត',
  'Change photo': 'ប្តូររូបថត',
  'Remove photo': 'លុបរូបថត',
  'Uploading portrait…': 'កំពុងបញ្ចូលរូបថត…',
  'Could not open that image.': 'មិនអាចបើករូបភាពនោះបានទេ។',
  'Honoree name for recipient {n}': 'ឈ្មោះបុគ្គលគោរពសម្រាប់អ្នកទទួល {n}',
  'Title or position for recipient {n}': 'តំណែងសម្រាប់អ្នកទទួល {n}',
  'Delete recipient': 'លុបអ្នកទទួល',
  'Delete recipient “{name}”': 'លុបអ្នកទទួល “{name}”',
  'Delete recipient “{name}”? Posters that already use it are not changed.':
    'លុបអ្នកទទួល “{name}” មែនទេ? ផ្ទាំងរូបភាពដែលបានប្រើវារួចមិនផ្លាស់ប្តូរទេ។',
  'Deleted recipient “{name}”.': 'បានលុបអ្នកទទួល “{name}”។',
  'You can keep up to {max} saved recipients. Delete an unused recipient first.':
    'អ្នកអាចរក្សាអ្នកទទួលបានរហូតដល់ {max}។ សូមលុបអ្នកទទួលដែលមិនប្រើជាមុនសិន។',
  'Saved recipients': 'អ្នកទទួលដែលបានរក្សាទុក',
  'Apply a saved recipient': 'អនុវត្តអ្នកទទួលដែលបានរក្សាទុក',
  'Custom recipient': 'អ្នកទទួលផ្ទាល់ខ្លួន',
  'No saved recipients yet.': 'មិនទាន់មានអ្នកទទួលដែលបានរក្សាទុកទេ។',
  'Add one to reuse the portrait, title, name and position on any poster.':
    'បន្ថែមមួយដើម្បីប្រើរូបថត គោរមងារ ឈ្មោះ និងតំណែងឡើងវិញលើគ្រប់ផ្ទាំងរូបភាព។',
  'No saved recipients yet. Add one to reuse the address line, name and title on any poster.':
    'មិនទាន់មានអ្នកទទួលដែលបានរក្សាទុកទេ។ បន្ថែមមួយដើម្បីប្រើអាសយដ្ឋាន ឈ្មោះ និងតំណែងឡើងវិញលើគ្រប់ផ្ទាំងរូបភាព។',
  'No saved recipients yet. Add one to reuse the portrait, title, name and position on any poster.':
    'មិនទាន់មានអ្នកទទួលដែលបានរក្សាទុកទេ។ បន្ថែមមួយដើម្បីប្រើរូបថត គោរមងារ ឈ្មោះ និងតំណែងឡើងវិញលើគ្រប់ផ្ទាំងរូបភាព។',
  'Saved recipients are shared across all posters. Pick one to fill the address, name and title, or manage the list.':
    'អ្នកទទួលដែលបានរក្សាទុកត្រូវបានប្រើរួមគ្នាសម្រាប់គ្រប់ផ្ទាំងរូបភាព។ ជ្រើសរើសមួយដើម្បីបំពេញអាសយដ្ឋាន ឈ្មោះ និងតំណែង ឬគ្រប់គ្រងបញ្ជី។',
  'Saved recipients are shared across all posters. Pick one to fill the portrait, title, name and position, or manage the list.':
    'អ្នកទទួលដែលបានរក្សាទុកត្រូវបានប្រើរួមគ្នាសម្រាប់គ្រប់ផ្ទាំងរូបភាព។ ជ្រើសរើសមួយដើម្បីបំពេញរូបថត គោរមងារ ឈ្មោះ និងតំណែង ឬគ្រប់គ្រងបញ្ជី។',
  Close: 'បិទ',

  // Preview motion
  Motion: 'ចលនា',
  'Motion style': 'រចនាបថចលនា',
  'Motion speed': 'ល្បឿនចលនា',
  Still: 'នៅស្ងៀម',
  Ceremonial: 'បែបពិធីការ',
  Gentle: 'ទន់ភ្លន់',
  Festive: 'អបអរ',
  'No motion — a classic still poster.': 'គ្មានចលនា — ផ្ទាំងរូបភាពបុរាណស្ងប់ស្ងាត់។',
  'Pattern, portrait and text pop in one after another, with a soft glow and sheen.':
    'លំនាំផ្ទៃ រូបថត និងអត្ថបទលេចឡើងម្តងមួយៗ ជាមួយពន្លឺទន់ និងពន្លឺរាយ។',
  'Ambient motion only — pattern drift, portrait float, soft glow and a slow frame sheen.':
    'ចលនាស្រាលៗតែប៉ុណ្ណោះ — លំនាំផ្ទៃរំកិល រូបថតអណ្តែត ពន្លឺទន់ និងពន្លឺរាយលើស៊ុមយឺតៗ។',
  'A faster pop-in reveal with a stronger sheen and sparkling kbach corners.':
    'ការលេចឡើងលឿនជាងមុន ជាមួយពន្លឺចែងចាំងខ្លាំង និងក្បាច់ជ្រុងភ្លឺផ្លេក។',
  'Bring the preview to life with a gentle loop. Export the motion as an animated GIF from the export menu.':
    'ធ្វើឱ្យការមើលជាមុនរស់រវើកជាមួយចលនារង្វិលថ្នមៗ។ ទាញយកចលនាជា GIF មានចលនា ពីម៉ឺនុយទាញយក។',
  'Animated GIF': 'GIF មានចលនា',
  'Choose a motion style in Style → Motion before exporting a GIF.': 'ជ្រើសរើសរចនាបថចលនាក្នុង រចនាបថ → ចលនា មុននឹងនាំចេញ GIF។',
  'Uses the {motion} motion and speed from this poster. Keep this tab open while it renders.':
    'ប្រើរចនាបថចលនា {motion} និងល្បឿនពីផ្ទាំងនេះ។ សូមទុកផ្ទាំងនេះបើកពេលបង្កើត។',
  'Rendering GIF…': 'កំពុងបង្កើត GIF…',
  'Keep this tab open. GIF rendering happens on your device.': 'សូមទុកផ្ទាំងនេះបើក។ GIF ត្រូវបានបង្កើតនៅលើឧបករណ៍របស់អ្នក។',
  'Animated GIF exported ({w} × {h}, {duration}). Check your downloads.':
    'បានទាញយក GIF មានចលនា ({w} × {h}, {duration})។ សូមពិនិត្យថតទាញយករបស់អ្នក។',
  'Animated GIF exported ({w} × {h}, {duration}). Saved to {folder}.':
    'បានទាញយក GIF មានចលនា ({w} × {h}, {duration})។ បានរក្សាទុកក្នុង {folder}។',
  'Choose a motion style before exporting a GIF.': 'ជ្រើសរើសរចនាបថចលនាមុននឹងនាំចេញ GIF។',
  'GIF export cancelled. Nothing was downloaded.': 'បានបោះបង់ការនាំចេញ GIF។ គ្មានអ្វីត្រូវបានទាញយកទេ។',
  'GIF export failed. Please try again in a current browser.': 'ការនាំចេញ GIF បរាជ័យ។ សូមសាកល្បងម្តងទៀតក្នុងកម្មវិធីរុករកបច្ចុប្បន្ន។',
  Cancel: 'បោះបង់',
  'Pause motion': 'ផ្អាកចលនា',
  'Play motion': 'ចាក់ចលនា',
  'Motion is off': 'ចលនាត្រូវបានបិទ',
  motion: 'ចលនា',
  Slow: 'យឺត',
  Lively: 'រស់រវើក',
  'About Choun Por': 'អំពី Choun Por',
  'About Choun Por, version {version}': 'អំពី Choun Por កំណែ {version}',
  'App settings': 'ការកំណត់កម្មវិធី',
  General: 'ទូទៅ',
  'Language and motion preferences': 'ចំណង់ចំណូលចិត្តភាសា និងចលនា',
  Language: 'ភាសា',
  'Choose the language for the app interface. Poster content is not translated.': 'ជ្រើសរើសភាសាសម្រាប់ចំណុចប្រទាក់កម្មវិធី។ ខ្លឹមសារផ្ទាំងរូបភាពមិនត្រូវបានបកប្រែទេ។',
  'Play animations by default': 'ចាក់ចលនាតាមលំនាំដើម',
  'Start animated posters playing when you open the editor. You can still pause them from the preview controls.': 'ចាប់ផ្តើមចាក់ផ្ទាំងរូបភាពមានចលនាពេលអ្នកបើកកម្មវិធីកែសម្រួល។ អ្នកនៅតែអាចផ្អាកវាបានពីការគ្រប់គ្រងមើលជាមុន។',
  About: 'អំពីកម្មវិធី',
  Back: 'ត្រឡប់ក្រោយ',
  Updates: 'បច្ចុប្បន្នភាព',
  'Installed version': 'កំណែដែលបានដំឡើង',
  'Created by Phou Kiethseng. Released under the GNU AGPL v3.0.': 'បង្កើតដោយ Phou Kiethseng។ ចេញផ្សាយក្រោមអាជ្ញាបណ្ណ GNU AGPL v3.0។',
  'Source code': 'កូដប្រភព',
  License: 'អាជ្ញាបណ្ណ',
  'Third-party notices': 'សេចក្ដីជូនដំណឹងអំពីសមាសភាគភាគីទីបី',
  'Couldn’t open the link.': 'មិនអាចបើកតំណបានទេ។',
  'Check for updates automatically': 'ពិនិត្យរកបច្ចុប្បន្នភាពដោយស្វ័យប្រវត្តិ',
  'Check on launch and every six hours while the app runs.': 'ពិនិត្យពេលបើកកម្មវិធី និងរៀងរាល់ប្រាំមួយម៉ោងពេលកម្មវិធីកំពុងដំណើរការ។',
  'Check for updates': 'ពិនិត្យរកបច្ចុប្បន្នភាព',
  'Check now': 'ពិនិត្យឥឡូវ',
  'Check now to look for a newer version.': 'ពិនិត្យឥឡូវ ដើម្បីរកមើលកំណែថ្មី។',
  'Checking for updates…': 'កំពុងពិនិត្យរកបច្ចុប្បន្នភាព…',
  'Update available': 'មានបច្ចុប្បន្នភាពថ្មី',
  'Version {version} is available.': 'មានកំណែ {version}។',
  'Version {version} is ready to install.': 'កំណែ {version} ត្រៀមរួចសម្រាប់ដំឡើង។',
  'You’re up to date.': 'អ្នកកំពុងប្រើកំណែថ្មីបំផុត។',
  'No Android release has been published yet.': 'មិនទាន់មានកំណែ Android ដែលបានចេញផ្សាយនៅឡើយទេ។',
  'Update failed. Check again to retry.': 'ការធ្វើបច្ចុប្បន្នភាពបរាជ័យ។ សូមពិនិត្យម្តងទៀត។',
  'Updates are unavailable in this build.': 'កំណែនេះមិនអាចធ្វើបច្ចុប្បន្នភាពបានទេ។',
  'In-app updates are available on Android and desktop.': 'ការធ្វើបច្ចុប្បន្នភាពក្នុងកម្មវិធីអាចប្រើបានលើ Android និងកុំព្យូទ័រ។',
  'Couldn’t check for updates. Check your connection and try again.': 'មិនអាចពិនិត្យរកបច្ចុប្បន្នភាពបានទេ។ សូមពិនិត្យការតភ្ជាប់ ហើយសាកល្បងម្តងទៀត។',
  'Couldn’t install the update. Try again.': 'មិនអាចដំឡើងបច្ចុប្បន្នភាពបានទេ។ សូមសាកល្បងម្តងទៀត។',
  'Couldn’t access update preferences.': 'មិនអាចចូលប្រើការកំណត់បច្ចុប្បន្នភាពបានទេ។',
  'Allow Choun Por to install apps in Android settings, then return and tap Install update again.': 'អនុញ្ញាតឱ្យ Choun Por ដំឡើងកម្មវិធីក្នុងការកំណត់ Android បន្ទាប់មកត្រឡប់មកចុច «ដំឡើងបច្ចុប្បន្នភាព» ម្តងទៀត។',
  'Follow the prompts in the Android installer to finish updating.': 'ធ្វើតាមការណែនាំរបស់ Android ដើម្បីបញ្ចប់ការធ្វើបច្ចុប្បន្នភាព។',
  'Install update': 'ដំឡើងបច្ចុប្បន្នភាព',
  'Restart to update': 'ចាប់ផ្តើមឡើងវិញដើម្បីធ្វើបច្ចុប្បន្នភាព',
  'Downloading update…': 'កំពុងទាញយកបច្ចុប្បន្នភាព…',
  'Downloading update… {percent}%': 'កំពុងទាញយកបច្ចុប្បន្នភាព… {percent}%',
  'Restarting…': 'កំពុងចាប់ផ្តើមឡើងវិញ…',

  // Cinema billboard shell
  'Now showing': 'កំពុងបង្ហាញ',
  Playbill: 'បញ្ជីបង្ហាញ',
  '{filled} filled · {open} open': 'បានបំពេញ {filled} · ទំនេរ {open}',
  'Open {name}': 'បើក {name}',
  'Create poster in slot {n}': 'បង្កើតផ្ទាំងរូបភាពក្នុងជម្រក {n}',
  '{open} frames still open': 'នៅសល់ {open} ស៊ុមទំនេរ',
  'Poster tools': 'ឧបករណ៍ផ្ទាំងរូបភាព',
  Settings: 'ការកំណត់',
  'Local first': 'ផ្ទុកលើឧបករណ៍ជាមុន',
  '{count} of {max} slots': '{count} ក្នុងចំណោម {max} ជម្រក',
  'Your work is saved on this device': 'ការងាររបស់អ្នកត្រូវបានរក្សាទុកលើឧបករណ៍នេះ',
  Filters: 'តម្រង',
  'Filter & view': 'តម្រង និងទិដ្ឋភាព',
  'Show {count} posters': 'បង្ហាញ {count} ផ្ទាំងរូបភាព',
  Grid: 'ក្រឡាចត្រង្គ',
  List: 'បញ្ជី',
  Sort: 'តម្រៀប',
  Select: 'ជ្រើសរើស',
  Done: 'រួចរាល់',
  'Deselect all': 'ឈប់ជ្រើសទាំងអស់',
  'Select posters': 'ជ្រើសរើសផ្ទាំងរូបភាព',
};

type Vars = Record<string, string | number>;

function interpolate(text: string, vars?: Vars) {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.hasOwn(vars, key) ? String(vars[key]) : match,
  );
}

interface I18nValue {
  lang: Lang;
  isKm: boolean;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  t: (key: string, vars?: Vars) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

function readInitialLang(): Lang {
  if (!isDesktop) {
    try {
      const stored = window.localStorage.getItem(LANG_KEY);
      if (stored === 'km' || stored === 'en') return stored;
    } catch {
      // ignore blocked storage
    }
  }
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('km') ? 'km' : 'en';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readInitialLang);
  const [langReady, setLangReady] = useState(!isDesktop);

  useEffect(() => {
    if (!isDesktop) return;
    let cancelled = false;
    void (async () => {
      try {
        const { loadSettingDesktop } = await import('../platform/desktop');
        const stored = await loadSettingDesktop('lang');
        if (!cancelled && (stored === 'km' || stored === 'en')) setLangState(stored);
      } catch {
        // Fall back to the navigator language when the desktop setting is unavailable.
      } finally {
        if (!cancelled) setLangReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title =
      lang === 'km' ? 'Choun Por — ស្ទូឌីយោសារជូនពរខ្មែរ' : 'Choun Por — Khmer Wishing Studio';
    if (!langReady) return;
    if (isDesktop) {
      void import('../platform/desktop')
        .then(({ saveSettingDesktop }) => saveSettingDesktop('lang', lang))
        .catch(() => {});
      return;
    }
    try {
      window.localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore blocked storage
    }
  }, [lang, langReady]);

  const setLang = useCallback((next: Lang) => setLangState(next), []);
  const toggleLang = useCallback(() => setLangState((current) => (current === 'km' ? 'en' : 'km')), []);

  const value = useMemo<I18nValue>(() => {
    const t = (key: string, vars?: Vars) => interpolate(lang === 'km' ? KM[key] ?? key : key, vars);
    return { lang, isKm: lang === 'km', setLang, toggleLang, t };
  }, [lang, setLang, toggleLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used inside I18nProvider');
  return context;
}
