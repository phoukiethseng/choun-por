import { ARTBOARDS, type PosterState } from '../data/presets';
import {
  ensureFontsAndImages,
  posterSize,
  renderPosterFrameToCanvas,
  settleComposition,
} from './exportPoster';

export const GIF_WIDTH = 540;
export const GIF_FPS = 12;

export interface GifExportSpec {
  width: number;
  height: number;
  fps: number;
  frameCount: number;
  durationMs: number;
  frameDelayMs: number;
}

export interface GifExportOptions {
  signal?: AbortSignal;
  onProgress?: (current: number, total: number) => void;
}

type GifEncoder = {
  writeFrame: (
    index: Uint8Array,
    width: number,
    height: number,
    options: { palette?: number[][]; delay?: number; repeat?: number },
  ) => void;
  finish: () => void;
  bytes: () => Uint8Array;
};

type GifEncoderModule = {
  GIFEncoder: () => GifEncoder;
  quantize: (
    rgba: Uint8Array | Uint8ClampedArray,
    maxColors: number,
    options?: { format?: 'rgb565' | 'rgb444' | 'rgba4444' },
  ) => number[][];
  applyPalette: (
    rgba: Uint8Array | Uint8ClampedArray,
    palette: number[][],
    format?: 'rgb565' | 'rgb444' | 'rgba4444',
  ) => Uint8Array;
};

export function getGifExportSpec(
  poster: Pick<PosterState, 'format' | 'motion' | 'motionSpeed'>,
): GifExportSpec {
  const artboard = ARTBOARDS[poster.format] ?? ARTBOARDS.print;
  const speed = Math.min(1.5, Math.max(0.75, poster.motionSpeed || 1));
  // Ceremonial has a seven-second reveal at 1×; the other presets use six.
  const durationMs = Math.round((poster.motion === 'ceremonial' ? 7000 : 6000) / speed);
  const frameCount = Math.max(1, Math.round((durationMs / 1000) * GIF_FPS));
  return {
    width: GIF_WIDTH,
    height: Math.round(GIF_WIDTH * (artboard.height / artboard.width)),
    fps: GIF_FPS,
    frameCount,
    durationMs,
    frameDelayMs: durationMs / frameCount,
  };
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

function throwIfAborted(signal?: AbortSignal) {
  if (!signal?.aborted) return;
  throw signal.reason ?? new DOMException('GIF export cancelled.', 'AbortError');
}

function isAbortError(error: unknown) {
  return error instanceof DOMException && error.name === 'AbortError';
}

/**
 * Captures the poster's existing CSS motion on a deterministic timeline and
 * encodes it locally. The export node is temporarily animated, then restored
 * to its normal static state in all cases.
 */
export async function renderPosterToGif(
  node: HTMLElement,
  spec: GifExportSpec,
  { signal, onProgress }: GifExportOptions = {},
): Promise<Blob> {
  throwIfAborted(signal);
  const poster = node.querySelector<HTMLElement>('.poster') ?? node.closest<HTMLElement>('.poster');
  if (!poster) throw new Error('Poster is not ready yet.');
  if (typeof poster.getAnimations !== 'function') {
    throw new Error('This browser does not support animated GIF export.');
  }

  await ensureFontsAndImages(node);
  await settleComposition(node);
  throwIfAborted(signal);

  const { GIFEncoder, quantize, applyPalette } = (await import('gifenc')) as GifEncoderModule;
  throwIfAborted(signal);

  const wasAnimated = poster.classList.contains('is-animated');
  const wasPaused = poster.classList.contains('is-motion-paused');
  const hadExportClass = poster.classList.contains('is-gif-export');
  poster.classList.add('is-animated', 'is-gif-export');
  poster.classList.remove('is-motion-paused');

  let animations: Animation[] = [];
  try {
    // Let CSS create the animation objects before taking control of time.
    await nextFrame();
    await nextFrame();
    throwIfAborted(signal);
    animations = poster.getAnimations({ subtree: true });
    if (animations.length === 0) {
      throw new Error('Choose a motion style before exporting a GIF.');
    }
    for (const animation of animations) animation.pause();

    const { width: sourceWidth, height: sourceHeight } = posterSize(node);
    const outputWidth = Math.min(spec.width, sourceWidth);
    const scale = outputWidth / sourceWidth;
    const middleFrame = Math.floor(spec.frameCount / 2);

    const capture = async (frame: number): Promise<ImageData> => {
      throwIfAborted(signal);
      const time = frame * spec.frameDelayMs;
      for (const animation of animations) animation.currentTime = time;
      // Flush the sought style before html-to-image reads computed styles.
      await nextFrame();
      throwIfAborted(signal);
      const canvas = await renderPosterFrameToCanvas(node, scale);
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) throw new Error('Could not read the rendered GIF frame.');
      return context.getImageData(0, 0, canvas.width, canvas.height);
    };

    // A fully revealed middle frame represents every colour used by the loop.
    // Reusing its palette prevents visible colour pulsing between frames.
    const paletteFrame = await capture(middleFrame);
    const palette = quantize(paletteFrame.data, 256, { format: 'rgb565' });
    const gif = GIFEncoder();

    for (let frame = 0; frame < spec.frameCount; frame += 1) {
      throwIfAborted(signal);
      const image = frame === middleFrame ? paletteFrame : await capture(frame);
      const index = applyPalette(image.data, palette, 'rgb565');
      gif.writeFrame(index, image.width, image.height, {
        palette: frame === 0 ? palette : undefined,
        delay: spec.frameDelayMs,
        repeat: frame === 0 ? 0 : undefined,
      });
      onProgress?.(frame + 1, spec.frameCount);
      // Give the progress UI a chance to paint between expensive frames.
      await nextFrame();
    }

    throwIfAborted(signal);
    gif.finish();
    return new Blob([new Uint8Array(gif.bytes())], { type: 'image/gif' });
  } catch (error) {
    if (signal?.aborted || isAbortError(error)) {
      throw signal?.reason ?? new DOMException('GIF export cancelled.', 'AbortError');
    }
    throw error;
  } finally {
    for (const animation of animations) animation.cancel();
    poster.classList.toggle('is-animated', wasAnimated);
    poster.classList.toggle('is-motion-paused', wasPaused);
    poster.classList.toggle('is-gif-export', hadExportClass);
  }
}
