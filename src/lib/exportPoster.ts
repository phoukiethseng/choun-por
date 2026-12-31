import { toCanvas } from 'html-to-image';
import { BORDERS, KHMER_FONT_REQUESTS, type BorderId } from '../data/presets';
import {
  FRAME_ACCENTS,
  POSTER_HEIGHT,
  POSTER_WIDTH,
  borderFrameGeometry,
  circleFrameGeometry,
} from '../poster/PosterRenderer';

type FrameTheme = keyof typeof FRAME_ACCENTS;
type FrameLayout = 'arch' | 'oval' | 'editorial' | 'circle';

const FONT_SAMPLE = 'អបអរសាទរ សុខភាពល្អ សុភមង្គល ចន្ទរស្មី ABC ២០២៦';
const FONT_REQUESTS = KHMER_FONT_REQUESTS.map(
  ({ family, weight }) => `${weight} 32px "${family}"`,
);

export async function ensureFontsAndImages(node: HTMLElement) {
  const results = await Promise.allSettled(
    FONT_REQUESTS.map((font) => document.fonts.load(font, FONT_SAMPLE)),
  );
  await document.fonts.ready;

  // Never silently export a fallback face. The picker registry is the source of
  // truth, so every selectable family/weight is warmed and verified here before
  // html-to-image embeds the webfonts into the exported canvas.
  const loadedFamilies = new Set(
    Array.from(document.fonts)
      .filter((face) => face.status === 'loaded')
      .map((face) => face.family.replace(/["']/g, '')),
  );
  const missing = KHMER_FONT_REQUESTS.filter(
    ({ family, weight }) =>
      !loadedFamilies.has(family) || !document.fonts.check(`${weight} 32px "${family}"`, FONT_SAMPLE),
  );
  if (missing.length > 0 || results.some((result) => result.status === 'rejected')) {
    const names = [...new Set(missing.map(({ family }) => family))];
    throw new Error(`Required fonts could not be loaded${names.length ? `: ${names.join(', ')}` : '.'}`);
  }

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

export function posterSize(node: HTMLElement): { width: number; height: number } {
  const poster = node.querySelector<HTMLElement>('.poster') ?? node.closest<HTMLElement>('.poster');
  const width = Number(poster?.dataset.width);
  const height = Number(poster?.dataset.height);
  if (Number.isFinite(width) && width > 0 && Number.isFinite(height) && height > 0) {
    return { width, height };
  }
  return { width: POSTER_WIDTH, height: POSTER_HEIGHT };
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
  const { width, height } = posterSize(node);
  const borderWidth = Number(poster.style.getPropertyValue('--border-width-scale')) || 1;
  const borderInset = Number.parseFloat(poster.style.getPropertyValue('--border-inset'));
  const geometry = borderFrameGeometry({ layout, border, borderWidth,
    borderInset: Number.isFinite(borderInset) ? borderInset : null, borderGap: null });

  const context = canvas.getContext('2d');
  if (!context) return;
  context.save();
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.strokeStyle = accent;
  context.lineJoin = 'miter';

  if (layout === 'circle') {
    const path = circleFrameGeometry(width, height, geometry.outer, border === 'single' ? 0 : geometry.inner - geometry.outer);
    context.lineWidth = border === 'single' ? geometry.outerWidth : 3 * borderWidth;
    context.stroke(new Path2D(path.outer));
    if (border !== 'single') {
      context.globalAlpha = 0.75;
      context.stroke(new Path2D(path.inner));
    }
  } else {
    const { outer, inner, outerWidth, innerWidth } = geometry;
    context.lineWidth = outerWidth;
    context.strokeRect(outer + outerWidth / 2, outer + outerWidth / 2,
      width - (outer * 2 + outerWidth), height - (outer * 2 + outerWidth));
    if (innerWidth > 0) {
      context.globalAlpha = 0.76;
      context.lineWidth = innerWidth;
      context.strokeRect(inner + innerWidth / 2, inner + innerWidth / 2,
        width - (inner * 2 + innerWidth), height - (inner * 2 + innerWidth));
    }
  }
  context.restore();
}

export async function renderPosterFrameToCanvas(node: HTMLElement, scale: number): Promise<HTMLCanvasElement> {
  const { width, height } = posterSize(node);
  const options = {
    width,
    height,
    pixelRatio: scale,
    cacheBust: true,
    backgroundColor: '#0b2340',
    style: {
      transform: 'none',
      transformOrigin: 'top left',
      margin: '0',
      width: `${width}px`,
      height: `${height}px`,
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

export async function renderPosterToCanvas(node: HTMLElement, scale: 1 | 2 | 3): Promise<HTMLCanvasElement> {
  await ensureFontsAndImages(node);
  await settleComposition(node);
  return renderPosterFrameToCanvas(node, scale);
}

export async function renderPosterToPng(node: HTMLElement, scale: 1 | 2 | 3): Promise<string> {
  const canvas = await renderPosterToCanvas(node, scale);
  return canvas.toDataURL('image/png');
}

export function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error(`Could not encode ${mime}.`));
      },
      mime,
      quality,
    );
  });
}

export function scaleCanvas(source: HTMLCanvasElement, scale: number): HTMLCanvasElement {
  if (scale === 1) return source;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  const context = canvas.getContext('2d');
  if (!context) return source;
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export function downloadBlob(blob: Blob, filename: string, revokeAfterMs = 15000) {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), revokeAfterMs);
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
