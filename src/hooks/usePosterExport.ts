import { useCallback, useMemo, useRef, useState } from 'react';
import { ARTBOARDS, type PosterState } from '../data/presets';
import { canvasToBlob, renderPosterToCanvas } from '../lib/exportPoster';
import { getGifExportSpec, renderPosterToGif } from '../lib/exportGif';
import { renderPosterToPdf, type BleedMm, type PrintSizeId } from '../lib/exportPdf';

export type ExportScale = 1 | 2 | 3;
export type ImageFormat = 'png' | 'jpeg' | 'webp' | 'gif';
export type ExportFormat = ImageFormat | 'pdf';

export interface ExportArtifact {
  blob: Blob;
  filename: string;
}

export const EXPORT_RESOLUTIONS: Array<{
  scale: ExportScale;
  label: string;
  hint: string;
  tag?: string;
}> = [
  { scale: 1, label: 'Standard', hint: 'Fast sharing for chats & stories' },
  { scale: 2, label: 'High', hint: 'Crisp for social feeds & A4 print', tag: 'Recommended' },
  { scale: 3, label: 'Ultra', hint: 'Large-format printing' },
];

export const IMAGE_FORMATS: Array<{ id: ImageFormat; label: string }> = [
  { id: 'png', label: 'PNG' },
  { id: 'jpeg', label: 'JPG' },
  { id: 'webp', label: 'WebP' },
  { id: 'gif', label: 'GIF' },
];

interface UsePosterExportOptions {
  poster: PosterState;
  instanceName: string;
}

/**
 * Shared export job state for a poster. Renders the poster off-screen through
 * the same `PosterRenderer` the editor uses, then produces a file artifact.
 * The shell decides where the artifact goes (save picker, share sheet, …).
 *
 * The hidden export poster must be mounted by the shell while `exportMounted`
 * is true, with `ref={setExportNode}` on a full-size poster wrapper:
 *
 *   {exportMounted ? (
 *     <div className="export-holder" aria-hidden="true">
 *       <div className="export-poster" ref={setExportNode} style={{width, height}}>
 *         <PosterRenderer poster={poster} logoUrl={poster.logo} deferFit />
 *       </div>
 *     </div>
 *   ) : null}
 */
export function usePosterExport({ poster, instanceName }: UsePosterExportOptions) {
  const [exportScale, setExportScale] = useState<ExportScale>(2);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('png');
  const [lastImageFormat, setLastImageFormat] = useState<ImageFormat>('png');
  const [pdfSizeId, setPdfSizeId] = useState<PrintSizeId>('a4');
  const [pdfBleed, setPdfBleed] = useState<BleedMm>(3);
  const [pdfCropMarks, setPdfCropMarks] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [gifProgress, setGifProgress] = useState<{ current: number; total: number } | null>(null);
  const [exportMounted, setExportMounted] = useState(false);

  const exportNodeRef = useRef<HTMLDivElement | null>(null);
  const exportWaitersRef = useRef<Array<(node: HTMLDivElement) => void>>([]);
  const gifCancelRef = useRef<AbortController | null>(null);

  const artboard = ARTBOARDS[poster.format] ?? ARTBOARDS.print;
  const gifSpec = useMemo(
    () => getGifExportSpec(poster),
    [poster.format, poster.motion, poster.motionSpeed],
  );
  const gifDurationLabel = `${(gifSpec.durationMs / 1000).toFixed(1).replace(/\.0$/, '')}s`;

  const setExportNode = useCallback((node: HTMLDivElement | null) => {
    exportNodeRef.current = node;
    if (!node) return;
    const waiters = exportWaitersRef.current;
    exportWaitersRef.current = [];
    for (const resolve of waiters) resolve(node);
  }, []);

  // The export copy is a second full poster. Keep it unmounted until an export
  // actually starts instead of rendering and fitting it on every edit.
  const ensureExportNode = useCallback((): Promise<HTMLDivElement> => {
    if (exportNodeRef.current) return Promise.resolve(exportNodeRef.current);
    setExportMounted(true);
    return new Promise<HTMLDivElement>((resolve, reject) => {
      let timer = 0;
      const waiterFn = (node: HTMLDivElement) => {
        window.clearTimeout(timer);
        resolve(node);
      };
      timer = window.setTimeout(() => {
        exportWaitersRef.current = exportWaitersRef.current.filter((waiter) => waiter !== waiterFn);
        if (exportNodeRef.current) resolve(exportNodeRef.current);
        else reject(new Error('Poster is not ready yet.'));
      }, 5000);
      exportWaitersRef.current.push(waiterFn);
    });
  }, []);

  const posterFilenameParts = () => {
    const date = new Date().toISOString().slice(0, 10);
    const slug = instanceName
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32);
    return { date, slug };
  };

  const buildImage = async (scale: ExportScale, format: ImageFormat): Promise<ExportArtifact> => {
    setExporting(true);
    try {
      const node = await ensureExportNode();
      const canvas = await renderPosterToCanvas(node, scale);
      const mime = format === 'png' ? 'image/png' : format === 'jpeg' ? 'image/jpeg' : 'image/webp';
      const blob = await canvasToBlob(canvas, mime, format === 'png' ? undefined : 0.92);
      const { date, slug } = posterFilenameParts();
      const ext = format === 'jpeg' ? 'jpg' : format;
      return {
        blob,
        filename: `chounpor-${poster.template}${slug ? `-${slug}` : ''}-${artboard.ratio.replace(':', 'x')}-${date}-${scale}x.${ext}`,
      };
    } finally {
      setExportMounted(false);
      setExporting(false);
    }
  };

  const cancelGif = () => {
    gifCancelRef.current?.abort();
  };

  /** Returns null when cancelled or when the poster has no motion. */
  const buildGif = async (): Promise<ExportArtifact | null> => {
    if (poster.motion === 'none') return null;
    setExporting(true);
    setGifProgress({ current: 0, total: gifSpec.frameCount });
    const controller = new AbortController();
    gifCancelRef.current = controller;
    try {
      const node = await ensureExportNode();
      const blob = await renderPosterToGif(node, gifSpec, {
        signal: controller.signal,
        onProgress: (current, total) => setGifProgress({ current, total }),
      });
      const { date, slug } = posterFilenameParts();
      return {
        blob,
        filename: `chounpor-${poster.template}${slug ? `-${slug}` : ''}-${artboard.ratio.replace(':', 'x')}-${date}-${gifDurationLabel}.gif`,
      };
    } catch (error) {
      if (controller.signal.aborted) return null;
      throw error;
    } finally {
      gifCancelRef.current = null;
      setGifProgress(null);
      setExportMounted(false);
      setExporting(false);
    }
  };

  const buildPdf = async (): Promise<ExportArtifact> => {
    setExporting(true);
    try {
      const node = await ensureExportNode();
      const { blob, size, bleedMm } = await renderPosterToPdf(
        node,
        { sizeId: pdfSizeId, bleedMm: pdfBleed, cropMarks: pdfCropMarks },
        `${instanceName} — Choun Por`,
      );
      const { date, slug } = posterFilenameParts();
      return {
        blob,
        filename: `chounpor-${poster.template}${slug ? `-${slug}` : ''}-${date}-${size.id}${bleedMm ? `-bleed${bleedMm}mm` : ''}.pdf`,
      };
    } finally {
      setExportMounted(false);
      setExporting(false);
    }
  };

  return {
    artboard,
    exportScale,
    setExportScale,
    exportFormat,
    setExportFormat,
    lastImageFormat,
    setLastImageFormat,
    pdfSizeId,
    setPdfSizeId,
    pdfBleed,
    setPdfBleed,
    pdfCropMarks,
    setPdfCropMarks,
    exporting,
    gifProgress,
    gifSpec,
    gifDurationLabel,
    exportMounted,
    setExportNode,
    buildImage,
    buildGif,
    buildPdf,
    cancelGif,
  };
}
