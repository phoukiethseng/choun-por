import { toPng } from 'html-to-image';
import { POSTER_HEIGHT, POSTER_WIDTH } from '../poster/PosterRenderer';

const FONT_REQUESTS: Array<[string, string]> = [
  ['400 48px "Moul"', 'អបអរសាទរ សុខ ចន្ទរស្មី ABC ២០២៦'],
  ['400 48px "Bayon"', 'អបអរសាទរ សុខ ចន្ទរស្មី ABC ២០២៦'],
  ['400 48px "Koulen"', 'អបអរសាទរ សុខ ចន្ទរស្មី ABC ២០២៦'],
  ['400 48px "Angkor"', 'អបអរសាទរ សុខ ចន្ទរស្មី ABC ២០២៦'],
  ['400 32px "Battambang"', 'អបអរសាទរ សុខភាពល្អ សុភមង្គល ABC ២០២៦'],
  ['700 32px "Battambang"', 'អបអរសាទរ សុខភាពល្អ សុភមង្គល ABC ២០២៦'],
  ['400 32px "Hanuman"', 'អបអរសាទរ សុខភាពល្អ សុភមង្គល ABC ២០២៦'],
  ['700 32px "Hanuman"', 'អបអរសាទរ សុខភាពល្អ សុភមង្គល ABC ២០២៦'],
  ['500 32px "Noto Sans Khmer"', 'អបអរសាទរ សុខភាពល្អ សុភមង្គល ABC ២០២៦'],
  ['600 32px "Noto Sans Khmer"', 'អបអរសាទរ សុខភាពល្អ សុភមង្គល ABC ២០២៦'],
  ['700 32px "Noto Sans Khmer"', 'អបអរសាទរ សុខភាពល្អ សុភមង្គល ABC ២០២៦'],
  ['500 32px "Noto Serif Khmer"', 'អបអរសាទរ សុខភាពល្អ សុភមង្គល ABC ២០២៦'],
  ['600 32px "Noto Serif Khmer"', 'អបអរសាទរ សុខភាពល្អ សុភមង្គល ABC ២០២៦'],
  ['700 32px "Noto Serif Khmer"', 'អបអរសាទរ សុខភាពល្អ សុភមង្គល ABC ២០២៦'],
  ['800 32px "Noto Serif Khmer"', 'អបអរសាទរ សុខភាពល្អ សុភមង្គល ABC ២០២៦'],
  ['600 20px "Kantumruy Pro"', 'គណៈកម្មាធិការរៀបចំពិធី រាជធានីភ្នំពេញ'],
  ['700 20px "Kantumruy Pro"', 'គណៈកម្មាធិការរៀបចំពិធី រាជធានីភ្នំពេញ'],
];

async function ensureFontsAndImages(node: HTMLElement) {
  await Promise.allSettled(FONT_REQUESTS.map(([font, sample]) => document.fonts.load(font, sample)));
  await document.fonts.ready;

  const images = Array.from(node.querySelectorAll('img'));
  await Promise.all(
    images.map(
      (image) =>
        new Promise<void>((resolve) => {
          if (image.complete && image.naturalWidth > 0) {
            image.decode?.().then(() => resolve()).catch(() => resolve());
            // decode() can stay pending in some browsers for SVG images; don't block on it.
            window.setTimeout(resolve, 250);
            return;
          }
          image.addEventListener('load', () => resolve(), { once: true });
          image.addEventListener('error', () => resolve(), { once: true });
          window.setTimeout(resolve, 1500);
        }),
    ),
  );
}

export async function renderPosterToPng(node: HTMLElement, scale: 1 | 2 | 3): Promise<string> {
  await ensureFontsAndImages(node);
  const options = {
    width: POSTER_WIDTH,
    height: POSTER_HEIGHT,
    pixelRatio: scale,
    cacheBust: true,
    backgroundColor: '#0b2340',
    style: {
      transform: 'none',
      transformOrigin: 'top left',
      margin: '0',
      width: `${POSTER_WIDTH}px`,
      height: `${POSTER_HEIGHT}px`,
    },
  };

  try {
    return await toPng(node, options);
  } catch (firstError) {
    // A short pause lets freshly embedded fonts settle, then retry once.
    await new Promise((resolve) => window.setTimeout(resolve, 350));
    try {
      return await toPng(node, options);
    } catch {
      throw firstError;
    }
  }
}

export function downloadDataUrl(dataUrl: string, filename: string) {
  const [header, payload] = dataUrl.split(',');
  const mime = header.match(/data:([^;]+)/)?.[1] ?? 'image/png';
  const binary = atob(payload);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  const blob = new Blob([bytes], { type: mime });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 15000);
}
