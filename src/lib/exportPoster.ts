import { toCanvas } from 'html-to-image';
import { BORDERS, type BorderId } from '../data/presets';
import { FRAME_ACCENTS, POSTER_HEIGHT, POSTER_WIDTH } from '../poster/PosterRenderer';

type FrameTheme = keyof typeof FRAME_ACCENTS;
type FrameLayout = 'arch' | 'oval' | 'editorial' | 'circle';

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

export async function ensureFontsAndImages(node: HTMLElement) {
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

export async function settleComposition(node: HTMLElement) {
  // Fit is React state, so wait for the measured composition's font size to
  // stop changing before cloning it. Do not snapshot an intermediate fit.
  let last = '';
  let stable = 0;
  for (let i = 0; i < 24; i++) {
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    const composition = node.querySelector<HTMLElement>('.poster-composition');
    const current = composition ? `${composition.style.fontSize}|${composition.textContent?.length}` : '';
    if (current === last && current) stable++;
    else stable = 0;
    last = current;
    if (stable >= 2) return;
  }
}

function drawExportFrame(canvas: HTMLCanvasElement, node: HTMLElement, scale: number) {
  const poster = node.querySelector<HTMLElement>('.poster') ?? node.closest<HTMLElement>('.poster');
  if (!poster) return;
  const theme = poster.dataset.theme as FrameTheme;
  const layout = poster.dataset.layout as FrameLayout;
  const border = (poster.dataset.border ?? 'kbach') as BorderId;
  const accent = FRAME_ACCENTS[theme];
  if (!accent) return;
  if (!BORDERS[border]?.features.frame) return;

  const context = canvas.getContext('2d');
  if (!context) return;
  context.save();
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.strokeStyle = accent;
  context.lineJoin = 'miter';

  if (layout === 'circle') {
    context.lineWidth = 3;
    context.stroke(new Path2D('M100 48 H980 Q989 98 1032 108 V1512 Q989 1522 980 1572 H100 Q91 1522 48 1512 V108 Q91 98 100 48 Z'));
    context.globalAlpha = 0.75;
    context.stroke(new Path2D('M64 66 H1016 V1554 H64 Z'));
  } else {
    const [outer, inner, outerWidth, innerWidth] = layout === 'arch'
      ? [30, 45, 3.5, 1.3]
      : layout === 'editorial'
        ? [28, 41, 2.4, 1]
        : [24, 37, 2.6, 1];
    context.lineWidth = outerWidth;
    context.strokeRect(outer + outerWidth / 2, outer + outerWidth / 2,
      POSTER_WIDTH - (outer * 2 + outerWidth), POSTER_HEIGHT - (outer * 2 + outerWidth));
    context.globalAlpha = 0.76;
    context.lineWidth = innerWidth;
    context.strokeRect(inner + innerWidth / 2, inner + innerWidth / 2,
      POSTER_WIDTH - (inner * 2 + innerWidth), POSTER_HEIGHT - (inner * 2 + innerWidth));
  }
  context.restore();
}

export async function renderPosterToCanvas(node: HTMLElement, scale: 1 | 2 | 3): Promise<HTMLCanvasElement> {
  await ensureFontsAndImages(node);
  await settleComposition(node);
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
    const canvas = await toCanvas(node, options);
    drawExportFrame(canvas, node, scale);
    return canvas;
  } catch (firstError) {
    // A short pause lets freshly embedded fonts settle, then retry once.
    await new Promise((resolve) => window.setTimeout(resolve, 350));
    try {
      const canvas = await toCanvas(node, options);
      drawExportFrame(canvas, node, scale);
      return canvas;
    } catch {
      throw firstError;
    }
  }
}

export async function renderPosterToPng(node: HTMLElement, scale: 1 | 2 | 3): Promise<string> {
  const canvas = await renderPosterToCanvas(node, scale);
  return canvas.toDataURL('image/png');
}

export function downloadBlob(blob: Blob, filename: string) {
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

export function downloadDataUrl(dataUrl: string, filename: string) {
  const [header, payload] = dataUrl.split(',');
  const mime = header.match(/data:([^;]+)/)?.[1] ?? 'image/png';
  const binary = atob(payload);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  downloadBlob(new Blob([bytes], { type: mime }), filename);
}
