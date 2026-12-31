import { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Download, FileSpreadsheet, ImagePlus, Loader2, Users, X } from 'lucide-react';
import {
  ARTBOARDS,
  formatHonoreeName,
  splitHonorificTitle,
  type PosterState,
} from '../data/presets';
import {
  MAX_BATCH_ROWS,
  parseBatchText,
  slugify,
  validateBatchRows,
  type BatchRow,
} from '../lib/batch';
import {
  canvasToBlob,
  renderPosterToCanvas,
  scaleCanvas,
} from '../lib/exportPoster';
import { saveBlob } from '../platform';
import {
  BLEED_OPTIONS,
  PRINT_SIZES,
  createPrintPdf,
  type BleedMm,
  type PrintPdfBuilder,
  type PrintSizeId,
} from '../lib/exportPdf';
import { preparePortrait } from '../lib/images';
import { useI18n } from '../lib/i18n';
import { PosterRenderer } from '../poster/PosterRenderer';
import { createZipBlob, type ZipFile } from '../lib/zip';
import { Select } from './Select';

type ImageFormat = 'png' | 'jpeg' | 'webp';
type ImageScale = 1 | 2;

interface BatchDialogProps {
  open: boolean;
  onClose: () => void;
  basePoster: PosterState;
  baseName: string;
  pdfDefaults: { sizeId: PrintSizeId; bleedMm: BleedMm; cropMarks: boolean };
}

interface BatchResult {
  images: number;
  pdfPages: number;
  cancelled: boolean;
  folder?: string;
}

const MIME: Record<ImageFormat, string> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};

const EXT: Record<ImageFormat, string> = {
  png: 'png',
  jpeg: 'jpg',
  webp: 'webp',
};

function padNumber(value: number) {
  return String(value).padStart(3, '0');
}

export function BatchDialog({
  open,
  onClose,
  basePoster,
  baseName,
  pdfDefaults,
}: BatchDialogProps) {
  const { t } = useI18n();
  const [text, setText] = useState('');
  const [photoFiles, setPhotoFiles] = useState<Map<string, File>>(new Map());
  const [imageEnabled, setImageEnabled] = useState(true);
  const [imageFormat, setImageFormat] = useState<ImageFormat>('png');
  const [imageScale, setImageScale] = useState<ImageScale>(2);
  const [pdfEnabled, setPdfEnabled] = useState(true);
  const [pdfSizeId, setPdfSizeId] = useState<PrintSizeId>(pdfDefaults.sizeId);
  const [pdfBleed, setPdfBleed] = useState<BleedMm>(pdfDefaults.bleedMm);
  const [pdfCropMarks, setPdfCropMarks] = useState(pdfDefaults.cropMarks);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0, phase: 'render' });
  const [result, setResult] = useState<BatchResult | null>(null);
  const [error, setError] = useState('');
  const [renderPoster, setRenderPoster] = useState<PosterState | null>(null);

  const exportRef = useRef<HTMLDivElement | null>(null);
  const cancelRef = useRef(false);
  const csvInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const artboard = ARTBOARDS[basePoster.format] ?? ARTBOARDS.print;

  useEffect(() => {
    if (!open) return;
    setResult(null);
    setError('');
    setProgress({ current: 0, total: 0, phase: 'render' });
    setPdfSizeId(pdfDefaults.sizeId);
    setPdfBleed(pdfDefaults.bleedMm);
    setPdfCropMarks(pdfDefaults.cropMarks);
    // Only reset export defaults when the dialog opens; keep typed rows on accidental close.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !running) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, running, onClose]);

  const photoNames = useMemo(
    () => new Set(Array.from(photoFiles.keys()).map((name) => name.toLowerCase())),
    [photoFiles],
  );

  const parsed = useMemo(() => parseBatchText(text), [text]);
  const rows = useMemo(() => validateBatchRows(parsed.rows, photoNames), [parsed.rows, photoNames]);
  const validRows = useMemo(() => rows.filter((row) => row.name.trim()), [rows]);
  const warningCount = useMemo(
    () => rows.reduce((count, row) => count + row.warnings.length, 0),
    [rows],
  );
  const canRun = !running && validRows.length > 0 && (imageEnabled || pdfEnabled);

  const handleCsvFile = async (file: File | null | undefined) => {
    if (!file) return;
    try {
      const content = await file.text();
      setText(content);
      setResult(null);
      setError('');
    } catch {
      setError(t('Could not read that CSV file.'));
    } finally {
      if (csvInputRef.current) csvInputRef.current.value = '';
    }
  };

  const handlePhotoFiles = (files: FileList | null | undefined) => {
    if (!files || files.length === 0) return;
    setPhotoFiles((current) => {
      const next = new Map(current);
      for (const file of Array.from(files)) {
        next.set(file.name.toLowerCase(), file);
      }
      return next;
    });
    if (photoInputRef.current) photoInputRef.current.value = '';
  };

  const handleClear = () => {
    setText('');
    setPhotoFiles(new Map());
    setResult(null);
    setError('');
  };

  const warningLabel = (code: string) => {
    switch (code) {
      case 'missing-name':
        return t('Missing name — row skipped');
      case 'long-name':
        return t('Long name — auto-fit will shrink it');
      case 'duplicate-name':
        return t('Duplicate name');
      case 'long-role':
        return t('Long role — auto-fit will shrink it');
      case 'long-headline':
        return t('Long headline — auto-fit will shrink it');
      case 'missing-photo':
        return t('Photo file not found — base portrait used');
      default:
        return code;
    }
  };

  const runBatch = async () => {
    if (!canRun) return;
    setRunning(true);
    setResult(null);
    setError('');
    cancelRef.current = false;
    setProgress({ current: 0, total: validRows.length, phase: 'render' });

    let pdfBuilder: PrintPdfBuilder | null = null;
    const zipFiles: ZipFile[] = [];
    const preparedPhotos = new Map<string, string>();
    let cancelled = false;
    let pdfPages = 0;
    let savedFolder: string | undefined;

    try {
      if (pdfEnabled) {
        pdfBuilder = await createPrintPdf(
          { sizeId: pdfSizeId, bleedMm: pdfBleed, cropMarks: pdfCropMarks },
          `${baseName} — Choun Por batch`,
        );
      }

      for (let index = 0; index < validRows.length; index += 1) {
        if (cancelRef.current) {
          cancelled = true;
          break;
        }
        const row: BatchRow = validRows[index];
        let photo = basePoster.photo;
        if (row.photoFile) {
          const key = row.photoFile.toLowerCase();
          const file = photoFiles.get(key);
          if (file) {
            if (!preparedPhotos.has(key)) preparedPhotos.set(key, await preparePortrait(file));
            photo = preparedPhotos.get(key) ?? basePoster.photo;
          }
        }

        const honoree = splitHonorificTitle(row.title, row.name);
        const patch: Partial<PosterState> = { photo, title: honoree.title, name: honoree.name };
        if (row.role) patch.role = row.role;
        if (row.headline) patch.headline = row.headline;
        if (row.kicker) patch.kicker = row.kicker;
        if (row.salutation) patch.salutation = row.salutation;
        if (row.message) patch.message = row.message;
        if (row.footer) patch.footer = row.footer;

        flushSync(() => setRenderPoster({ ...basePoster, ...patch }));
        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        });

        const node = exportRef.current;
        if (!node) throw new Error(t('Poster is not ready yet.'));

        if (pdfBuilder) {
          const printCanvas = await renderPosterToCanvas(node, 3);
          pdfBuilder.addPoster(printCanvas);
          pdfPages = pdfBuilder.pageCount();
          if (imageEnabled) {
            const scaled = scaleCanvas(printCanvas, imageScale / 3);
            const blob = await canvasToBlob(
              scaled,
              MIME[imageFormat],
              imageFormat === 'png' ? undefined : 0.92,
            );
            zipFiles.push({
              name: `${padNumber(index + 1)}-${slugify(row.name, 'poster')}.${EXT[imageFormat]}`,
              data: new Uint8Array(await blob.arrayBuffer()),
            });
          }
        } else {
          const canvas = await renderPosterToCanvas(node, imageScale);
          const blob = await canvasToBlob(
            canvas,
            MIME[imageFormat],
            imageFormat === 'png' ? undefined : 0.92,
          );
          zipFiles.push({
            name: `${padNumber(index + 1)}-${slugify(row.name, 'poster')}.${EXT[imageFormat]}`,
            data: new Uint8Array(await blob.arrayBuffer()),
          });
        }

        setProgress({ current: index + 1, total: validRows.length, phase: 'render' });
      }

      if (!cancelled) {
        setProgress((current) => ({ ...current, phase: 'package' }));
        const date = new Date().toISOString().slice(0, 10);
        const pdfBlob = pdfBuilder && pdfPages > 0 ? pdfBuilder.finish() : null;
        let output: { blob: Blob; name: string } | null = null;
        if (imageEnabled && zipFiles.length > 0 && pdfBlob) {
          // One download avoids browsers blocking the second automatic file.
          const pdfBytes = new Uint8Array(await pdfBlob.arrayBuffer());
          output = {
            blob: createZipBlob([
              ...zipFiles,
              { name: `batch-print-${pdfPages}p.pdf`, data: pdfBytes },
            ]),
            name: `chounpor-batch-${date}-${zipFiles.length}-images-${pdfPages}p.zip`,
          };
        } else if (imageEnabled && zipFiles.length > 0) {
          output = {
            blob: createZipBlob(zipFiles),
            name: `chounpor-batch-${date}-${zipFiles.length}.zip`,
          };
        } else if (pdfBlob) {
          output = { blob: pdfBlob, name: `chounpor-batch-${date}-${pdfPages}p.pdf` };
        }
        if (output) {
          const saved = await saveBlob(output.blob, output.name);
          if (saved.canceled) cancelled = true;
          else savedFolder = saved.folder;
        }
      }
    } catch (runError) {
      console.error('Batch export failed', runError);
      setError(runError instanceof Error ? runError.message : t('Batch export failed. Please try fewer rows or a lower image scale.'));
    } finally {
      setRenderPoster(null);
      setRunning(false);
      setResult({
        images: cancelled ? 0 : zipFiles.length,
        pdfPages: cancelled ? 0 : pdfPages,
        cancelled,
        folder: savedFolder,
      });
    }
  };

  if (!open) return null;

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !running) onClose();
    }}>
      <section className="modal batch-modal" role="dialog" aria-modal="true" aria-labelledby="batch-title">
        <header className="modal__head">
          <div className="modal__title">
            <span className="modal__icon"><Users size={18} /></span>
            <div>
              <h2 id="batch-title">{t('Batch posters')}</h2>
              <p>{t('One design, many recipients. Everything is processed in this browser.')}</p>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn modal__close"
            onClick={onClose}
            disabled={running}
            aria-label={t('Close')}
          >
            <X size={18} />
          </button>
        </header>

        <div className="batch-base">
          <span>{t('Base poster')}</span>
          <strong>{baseName}</strong>
          <span className="batch-base__meta">{artboard.ratio} · {t('Up to {max} recipients per batch', { max: MAX_BATCH_ROWS })}</span>
        </div>

        <div className="batch-grid">
          <div className="batch-column">
            <div className="batch-field-head">
              <label htmlFor="batch-text">{t('Recipients')}</label>
              <span>{t('Paste names one per line, or import a CSV')}</span>
            </div>
            <textarea
              id="batch-text"
              className="textarea batch-textarea"
              rows={9}
              value={text}
              disabled={running}
              onChange={(event) => {
                setText(event.target.value);
                setResult(null);
                setError('');
              }}
              placeholder={t('Recipient One\nRecipient Two\nRecipient Three')}
            />
            <div className="batch-input-actions">
              <input
                ref={csvInputRef}
                className="visually-hidden"
                type="file"
                accept=".csv,.tsv,.txt,text/csv,text/plain"
                tabIndex={-1}
                aria-hidden="true"
                onChange={(event) => void handleCsvFile(event.target.files?.[0])}
              />
              <input
                ref={photoInputRef}
                className="visually-hidden"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/svg+xml"
                multiple
                tabIndex={-1}
                aria-hidden="true"
                onChange={(event) => handlePhotoFiles(event.target.files)}
              />
              <button type="button" className="btn btn--soft btn--sm" disabled={running} onClick={() => csvInputRef.current?.click()}>
                <FileSpreadsheet size={14} />
                {t('Import CSV')}
              </button>
              <button type="button" className="btn btn--soft btn--sm" disabled={running} onClick={() => photoInputRef.current?.click()}>
                <ImagePlus size={14} />
                {t('Add photos')}
                {photoFiles.size > 0 ? <span className="batch-count">{photoFiles.size}</span> : null}
              </button>
              <button type="button" className="text-link batch-clear" disabled={running} onClick={handleClear}>
                {t('Clear')}
              </button>
            </div>
            <p className="batch-hint">
              {t('CSV columns: title, name, role, headline, footer, photo. The photo column matches an uploaded file name; rows without a match use the base portrait.')}
            </p>
            {parsed.error === 'missing-name-column' ? (
              <p className="batch-error">{t('CSV needs a “name” column. Paste names one per line if you only need names.')}</p>
            ) : null}
            {parsed.skipped > 0 ? (
              <p className="batch-warn">{t('{count} extra row(s) were ignored — the limit is {max}.', { count: parsed.skipped, max: MAX_BATCH_ROWS })}</p>
            ) : null}
          </div>

          <div className="batch-column">
            <div className="batch-field-head">
              <span>{t('Output')}</span>
              <span>{t('Choose images, a print PDF, or both')}</span>
            </div>
            <div className="batch-option">
              <label className="batch-check">
                <input type="checkbox" checked={imageEnabled} disabled={running} onChange={(event) => setImageEnabled(event.target.checked)} />
                <span><strong>{t('Images in a ZIP')}</strong></span>
              </label>
              {imageEnabled ? (
                <div className="batch-inline">
                  <Select
                    size="sm"
                    ariaLabel={t('Image format')}
                    value={imageFormat}
                    disabled={running}
                    onChange={(value) => setImageFormat(value as ImageFormat)}
                    options={[
                      { value: 'png', label: 'PNG' },
                      { value: 'webp', label: 'WebP' },
                      { value: 'jpeg', label: 'JPG' },
                    ]}
                  />
                  <Select
                    size="sm"
                    ariaLabel={t('Image scale')}
                    value={String(imageScale)}
                    disabled={running}
                    onChange={(value) => setImageScale(Number(value) as ImageScale)}
                    options={[
                      { value: '1', label: `${t('Standard')} · 1× (${artboard.width} × ${artboard.height})` },
                      { value: '2', label: `${t('High')} · 2× (${artboard.width * 2} × ${artboard.height * 2})` },
                    ]}
                  />
                </div>
              ) : null}
            </div>

            <div className="batch-option">
              <label className="batch-check">
                <input type="checkbox" checked={pdfEnabled} disabled={running} onChange={(event) => setPdfEnabled(event.target.checked)} />
                <span><strong>{t('Print PDF · one page per recipient')}</strong></span>
              </label>
              {pdfEnabled ? (
                <div className="batch-pdf-options">
                  <div className="export-pdf__row">
                    <span>{t('Page size')}</span>
                    <Select
                      size="sm"
                      ariaLabel={t('Page size')}
                      value={pdfSizeId}
                      disabled={running}
                      onChange={(value) => setPdfSizeId(value as PrintSizeId)}
                      options={PRINT_SIZES.map((size) => ({ value: size.id, label: size.label }))}
                    />
                  </div>
                  <div className="batch-inline">
                    <div className="export-pdf__row">
                      <span>{t('Bleed')}</span>
                      <Select
                        size="sm"
                        ariaLabel={t('Bleed')}
                        value={String(pdfBleed)}
                        disabled={running}
                        onChange={(value) => setPdfBleed(Number(value) as BleedMm)}
                        options={BLEED_OPTIONS.map((mm) => ({
                          value: String(mm),
                          label: mm === 0 ? t('No bleed') : `${mm} mm`,
                        }))}
                      />
                    </div>
                    <label className={`export-pdf__check ${pdfBleed === 0 ? 'is-disabled' : ''}`}>
                      <input
                        type="checkbox"
                        checked={pdfCropMarks}
                        disabled={pdfBleed === 0 || running}
                        onChange={(event) => setPdfCropMarks(event.target.checked)}
                      />
                      <span>{t('Crop marks')}</span>
                    </label>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="batch-summary">
              <strong>{t('{count} recipient(s) ready', { count: validRows.length })}</strong>
              {warningCount > 0 ? (
                <span className="batch-warn">{t('{count} warning(s) — check the preview below.', { count: warningCount })}</span>
              ) : validRows.length > 0 ? (
                <span>{t('No warnings found.')}</span>
              ) : (
                <span>{t('Add at least one recipient name to continue.')}</span>
              )}
              {rows.length > 0 ? (
                <ul className="batch-preview-list">
                  {rows.slice(0, 4).map((row) => {
                    const honoree = splitHonorificTitle(row.title, row.name);
                    return (
                      <li key={row.id}>
                        <span>{formatHonoreeName(honoree.title, honoree.name) || t('(missing name)')}</span>
                        {row.warnings.length > 0 ? (
                          <em>{row.warnings.map(warningLabel).join(' · ')}</em>
                        ) : null}
                      </li>
                    );
                  })}
                  {rows.length > 4 ? <li className="batch-preview-more">{t('+ {count} more', { count: rows.length - 4 })}</li> : null}
                </ul>
              ) : null}
            </div>
          </div>
        </div>

        {running ? (
          <div className="batch-progress" role="status" aria-live="polite">
            <div className="batch-progress__copy">
              <Loader2 size={15} className="spin" />
              <span>
                {progress.phase === 'package'
                  ? t('Packaging downloads…')
                  : t('Rendering {current} of {total}…', { current: progress.current, total: progress.total })}
              </span>
            </div>
            <div className="batch-progress__bar">
              <span style={{ width: `${progress.total ? Math.round((progress.current / progress.total) * 100) : 0}%` }} />
            </div>
          </div>
        ) : null}

        {error ? <p className="batch-error batch-error--footer">{error}</p> : null}
        {result && !running ? (
          <p className={`batch-result ${result.cancelled ? 'is-warn' : ''}`}>
            {result.cancelled
              ? t('Batch cancelled. Nothing was downloaded.')
              : result.folder
                ? t('Done: {images} image(s) and {pages} PDF page(s). Saved to {folder}.', {
                    images: result.images,
                    pages: result.pdfPages,
                    folder: result.folder,
                  })
                : t('Done: {images} image(s) and {pages} PDF page(s). Check your downloads.', {
                    images: result.images,
                    pages: result.pdfPages,
                  })}
          </p>
        ) : null}

        <footer className="modal__foot">
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={running}>
            {t('Close')}
          </button>
          {running ? (
            <button type="button" className="btn btn--soft" onClick={() => { cancelRef.current = true; }}>
              {t('Cancel batch')}
            </button>
          ) : (
            <button type="button" className="btn btn--primary" onClick={() => void runBatch()} disabled={!canRun}>
              <Download size={15} />
              {t('Render batch')}
            </button>
          )}
        </footer>

        <div className="batch-export-holder" aria-hidden="true">
          <div
            className="export-poster"
            ref={exportRef}
            style={{ width: `${artboard.width}px`, height: `${artboard.height}px` }}
          >
            <PosterRenderer poster={renderPoster ?? basePoster} logoUrl={(renderPoster ?? basePoster).logo} />
          </div>
        </div>
      </section>
    </div>
  );
}
