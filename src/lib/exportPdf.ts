import { renderPosterToCanvas } from './exportPoster';

export type PrintSizeId = 'a4' | 'a5' | 'a3' | 'letter' | 'photo-10x15' | 'poster-20x30';

export interface PrintSize {
  id: PrintSizeId;
  label: string;
  widthMm: number;
  heightMm: number;
  hintKey: string;
}

export const PRINT_SIZES: PrintSize[] = [
  { id: 'a4', label: 'A4 · 210 × 297 mm', widthMm: 210, heightMm: 297, hintKey: 'Everyday home and office printing' },
  { id: 'a5', label: 'A5 · 148 × 210 mm', widthMm: 148, heightMm: 210, hintKey: 'Small flyers and handouts' },
  { id: 'a3', label: 'A3 · 297 × 420 mm', widthMm: 297, heightMm: 420, hintKey: 'Large posters for events' },
  { id: 'letter', label: 'US Letter · 8.5 × 11 in', widthMm: 215.9, heightMm: 279.4, hintKey: 'US letter size' },
  { id: 'photo-10x15', label: 'Photo · 10 × 15 cm', widthMm: 100, heightMm: 150, hintKey: 'Photo print · exact 2:3' },
  { id: 'poster-20x30', label: 'Poster · 20 × 30 cm', widthMm: 200, heightMm: 300, hintKey: 'Poster print · exact 2:3' },
];

export const BLEED_OPTIONS = [0, 3, 5] as const;
export type BleedMm = (typeof BLEED_OPTIONS)[number];

export interface PdfExportOptions {
  sizeId: PrintSizeId;
  bleedMm: BleedMm;
  cropMarks: boolean;
}

const DPI = 300;
const MM_PER_INCH = 25.4;
const PDF_POINTS_PER_MM = 72 / MM_PER_INCH;

export function getPrintSize(sizeId: PrintSizeId): PrintSize {
  return PRINT_SIZES.find((size) => size.id === sizeId) ?? PRINT_SIZES[0];
}

function sampleEdgeColor(source: HTMLCanvasElement): [number, number, number] {
  try {
    const context = source.getContext('2d');
    if (!context) return [11, 35, 64];
    // Average the outer border so a single motif pixel does not tint the bleed.
    const width = source.width;
    const height = source.height;
    const strips: Array<[number, number, number, number]> = [
      [0, 0, width, 2],
      [0, height - 2, width, 2],
      [0, 0, 2, height],
      [width - 2, 0, 2, height],
    ];
    let red = 0;
    let green = 0;
    let blue = 0;
    let count = 0;
    for (const [x, y, w, h] of strips) {
      const data = context.getImageData(x, y, w, h).data;
      const step = Math.max(4, Math.floor(data.length / 4 / 256) * 4);
      for (let index = 0; index < data.length; index += step) {
        red += data[index];
        green += data[index + 1];
        blue += data[index + 2];
        count += 1;
      }
    }
    if (!count) return [11, 35, 64];
    return [Math.round(red / count), Math.round(green / count), Math.round(blue / count)];
  } catch {
    return [11, 35, 64];
  }
}

function drawPosterPage(
  posterCanvas: HTMLCanvasElement,
  size: PrintSize,
  bleedMm: number,
): HTMLCanvasElement {
  const pxPerMm = DPI / MM_PER_INCH;
  const pageWidthMm = size.widthMm + bleedMm * 2;
  const pageHeightMm = size.heightMm + bleedMm * 2;
  const pageWidthPx = Math.max(1, Math.round(pageWidthMm * pxPerMm));
  const pageHeightPx = Math.max(1, Math.round(pageHeightMm * pxPerMm));

  const page = document.createElement('canvas');
  page.width = pageWidthPx;
  page.height = pageHeightPx;
  const context = page.getContext('2d');
  if (!context) throw new Error('Could not prepare the print canvas.');
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';

  const [red, green, blue] = sampleEdgeColor(posterCanvas);
  context.fillStyle = `rgb(${red}, ${green}, ${blue})`;
  context.fillRect(0, 0, pageWidthPx, pageHeightPx);

  // Keep the 2:3 poster inside the trim box. On 2:3 photo/poster sizes it fills
  // the trim exactly; on A-series/Letter it is centred with matching edge colour.
  const bleedPx = bleedMm * pxPerMm;
  const trimWidthPx = size.widthMm * pxPerMm;
  const trimHeightPx = size.heightMm * pxPerMm;
  const sourceWidth = posterCanvas.width;
  const sourceHeight = posterCanvas.height;
  const scale = Math.min(trimWidthPx / sourceWidth, trimHeightPx / sourceHeight);
  const drawWidth = sourceWidth * scale;
  const drawHeight = sourceHeight * scale;
  const drawX = bleedPx + (trimWidthPx - drawWidth) / 2;
  const drawY = bleedPx + (trimHeightPx - drawHeight) / 2;
  context.drawImage(posterCanvas, drawX, drawY, drawWidth, drawHeight);

  return page;
}

function drawCropMarks(
  pdf: { setDrawColor: (r: number, g: number, b: number) => void; setLineWidth: (w: number) => void; line: (x1: number, y1: number, x2: number, y2: number) => void },
  size: PrintSize,
  bleedMm: number,
  darkInk: boolean,
) {
  if (bleedMm <= 0) return;
  const offset = 0.8;
  const length = Math.max(1.2, Math.min(2.8, bleedMm - offset - 0.2));
  const left = bleedMm;
  const right = bleedMm + size.widthMm;
  const top = bleedMm;
  const bottom = bleedMm + size.heightMm;

  if (darkInk) pdf.setDrawColor(20, 20, 20);
  else pdf.setDrawColor(255, 255, 255);
  pdf.setLineWidth(0.2);

  const corners: Array<[number, number, number, number]> = [
    // [x, y, horizontal direction, vertical direction]
    [left, top, -1, -1],
    [right, top, 1, -1],
    [left, bottom, -1, 1],
    [right, bottom, 1, 1],
  ];
  for (const [x, y, dx, dy] of corners) {
    // Horizontal mark leaving the corner along the trim edge.
    pdf.line(x + dx * offset, y, x + dx * (offset + length), y);
    // Vertical mark leaving the corner along the trim edge.
    pdf.line(x, y + dy * offset, x, y + dy * (offset + length));
  }
}

interface JsPdfLike {
  setProperties: (properties: Record<string, string>) => void;
  addImage: (
    imageData: string,
    format: string,
    x: number,
    y: number,
    width: number,
    height: number,
    alias?: string,
    compression?: string,
  ) => void;
  addPage: (format?: [number, number], orientation?: 'portrait' | 'landscape') => void;
  getNumberOfPages?: () => number;
  setDrawColor: (r: number, g: number, b: number) => void;
  setLineWidth: (width: number) => void;
  line: (x1: number, y1: number, x2: number, y2: number) => void;
  output: (type: 'blob') => Blob;
  getPageInfo?: (pageNumber: number) => {
    pageContext?: {
      trimBox?: { bottomLeftX: number; bottomLeftY: number; topRightX: number; topRightY: number } | null;
      bleedBox?: { bottomLeftX: number; bottomLeftY: number; topRightX: number; topRightY: number } | null;
    };
  };
}

export interface PrintPdfBuilder {
  addPoster: (posterCanvas: HTMLCanvasElement) => void;
  finish: () => Blob;
  pageCount: () => number;
}

/**
 * Incremental print-PDF builder. Batch mode can render one poster at a time
 * and add it immediately instead of holding every 300 DPI canvas in memory.
 */
export async function createPrintPdf(
  options: PdfExportOptions,
  title: string,
): Promise<PrintPdfBuilder> {
  const size = getPrintSize(options.sizeId);
  const bleedMm = options.bleedMm;
  const pageWidthMm = size.widthMm + bleedMm * 2;
  const pageHeightMm = size.heightMm + bleedMm * 2;
  const { jsPDF } = await import('jspdf');
  let pdf: JsPdfLike | null = null;
  let pages = 0;

  const addPoster = (posterCanvas: HTMLCanvasElement) => {
    const pageCanvas = drawPosterPage(posterCanvas, size, bleedMm);
    const jpegDataUrl = pageCanvas.toDataURL('image/jpeg', 0.95);
    const [edgeRed, edgeGreen, edgeBlue] = sampleEdgeColor(posterCanvas);
    const luminance = (0.299 * edgeRed + 0.587 * edgeGreen + 0.114 * edgeBlue) / 255;

    if (!pdf) {
      pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [pageWidthMm, pageHeightMm],
        compress: true,
      }) as unknown as JsPdfLike;
      pdf.setProperties({
        title,
        subject: 'Choun Por print poster',
        creator: 'Choun Por — Khmer Wishing Studio',
      });
    } else {
      pdf.addPage([pageWidthMm, pageHeightMm], 'portrait');
    }

    const document = pdf;
    document.addImage(jpegDataUrl, 'JPEG', 0, 0, pageWidthMm, pageHeightMm, undefined, 'FAST');
    pages += 1;

    if (bleedMm > 0) {
      drawCropMarks(document, size, bleedMm, luminance > 0.55);
      // Tell print shops where the trim and bleed edges are.
      try {
        const pageNumber = document.getNumberOfPages?.() ?? pages;
        const pageContext = document.getPageInfo?.(pageNumber)?.pageContext;
        if (pageContext) {
          const trimLeft = bleedMm * PDF_POINTS_PER_MM;
          const trimBottom = bleedMm * PDF_POINTS_PER_MM;
          const trimRight = (bleedMm + size.widthMm) * PDF_POINTS_PER_MM;
          const trimTop = (bleedMm + size.heightMm) * PDF_POINTS_PER_MM;
          pageContext.trimBox = {
            bottomLeftX: trimLeft,
            bottomLeftY: trimBottom,
            topRightX: trimRight,
            topRightY: trimTop,
          };
          pageContext.bleedBox = {
            bottomLeftX: 0,
            bottomLeftY: 0,
            topRightX: pageWidthMm * PDF_POINTS_PER_MM,
            topRightY: pageHeightMm * PDF_POINTS_PER_MM,
          };
        }
      } catch {
        // Page boxes are a convenience for print shops; the PDF is still valid.
      }
    }
  };

  const finish = () => {
    if (!pdf) throw new Error('No posters were added to the PDF.');
    return pdf.output('blob');
  };

  return { addPoster, finish, pageCount: () => pages };
}

export async function renderPosterToPdf(
  node: HTMLElement,
  options: PdfExportOptions,
  title: string,
): Promise<{ blob: Blob; size: PrintSize; bleedMm: BleedMm }> {
  const size = getPrintSize(options.sizeId);
  const bleedMm = options.bleedMm;
  const posterCanvas = await renderPosterToCanvas(node, 3);
  const builder = await createPrintPdf(options, title);
  builder.addPoster(posterCanvas);
  return { blob: builder.finish(), size, bleedMm };
}
