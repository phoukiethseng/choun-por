import { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Download, Loader2, PenLine, X } from 'lucide-react';
import { ARTBOARDS, type PosterState, type SignOff } from '../data/presets';
import { slugify } from '../lib/batch';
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
import { useI18n } from '../lib/i18n';
import { PosterRenderer } from '../poster/PosterRenderer';
import { createZipBlob, type ZipFile } from '../lib/zip';
import { Select } from './Select';

type ImageFormat = 'png' | 'jpeg' | 'webp';
type ImageScale = 1 | 2 | 3;

interface SignOffDialogProps {
  open: boolean;
  onClose: () => void;
  basePoster: PosterState;
  baseName: string;
  signoffs: SignOff[];
  pdfDefaults: { sizeId: PrintSizeId; bleedMm: BleedMm; cropMarks: boolean };
}

interface SignOffResult {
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

export function SignOffDialog({
  open,
  onClose,
  basePoster,
  baseName,
  signoffs,
  pdfDefaults,
}: SignOffDialogProps) {
  const { t } = useI18n();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [imageEnabled, setImageEnabled] = useState(true);
  const [imageFormat, setImageFormat] = useState<ImageFormat>('png');
  const [imageScale, setImageScale] = useState<ImageScale>(2);
  const [pdfEnabled, setPdfEnabled] = useState(true);
  const [pdfSizeId, setPdfSizeId] = useState<PrintSizeId>(pdfDefaults.sizeId);
  const [pdfBleed, setPdfBleed] = useState<BleedMm>(pdfDefaults.bleedMm);
  const [pdfCropMarks, setPdfCropMarks] = useState(pdfDefaults.cropMarks);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0, phase: 'render' });
  const [result, setResult] = useState<SignOffResult | null>(null);
  const [error, setError] = useState('');
  const [renderPoster, setRenderPoster] = useState<PosterState | null>(null);

  const exportRef = useRef<HTMLDivElement | null>(null);
  const cancelRef = useRef(false);
  const artboard = ARTBOARDS[basePoster.format] ?? ARTBOARDS.print;

  useEffect(() => {
    if (!open) return;
    setSelectedIds(signoffs.map((item) => item.id));
    setResult(null);
    setError('');
    setProgress({ current: 0, total: 0, phase: 'render' });
    setPdfSizeId(pdfDefaults.sizeId);
    setPdfBleed(pdfDefaults.bleedMm);
    setPdfCropMarks(pdfDefaults.cropMarks);
    // Only reset selections/defaults when the dialog opens.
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

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const selected = useMemo(
    () =>
      signoffs
        .map((item, index) => ({ item, index }))
        .filter(({ item }) => selectedSet.has(item.id)),
    [signoffs, selectedSet],
  );
  const canRun = !running && selected.length > 0 && (imageEnabled || pdfEnabled);
  const labelFor = (item: SignOff, index: number) =>
    item.label.trim() || t('Sign-off {n}', { n: index + 1 });

  const toggle = (id: string) => {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
    setResult(null);
    setError('');
  };

  const selectAll = () => {
    setSelectedIds(signoffs.map((item) => item.id));
    setResult(null);
    setError('');
  };

  const clearAll = () => {
    setSelectedIds([]);
    setResult(null);
    setError('');
  };

  const runExport = async () => {
    if (!canRun) return;
    setRunning(true);
    setResult(null);
    setError('');
    cancelRef.current = false;
    setProgress({ current: 0, total: selected.length, phase: 'render' });

    let pdfBuilder: PrintPdfBuilder | null = null;
    const zipFiles: ZipFile[] = [];
    let cancelled = false;
    let failed = false;
    let pdfPages = 0;
    let savedFolder: string | undefined;

    try {
      if (pdfEnabled) {
        pdfBuilder = await createPrintPdf(
          { sizeId: pdfSizeId, bleedMm: pdfBleed, cropMarks: pdfCropMarks },
          `${baseName} — ${t('Sign-off versions')}`,
        );
      }

      for (let exportIndex = 0; exportIndex < selected.length; exportIndex += 1) {
        if (cancelRef.current) {
          cancelled = true;
          break;
        }
        const { item, index } = selected[exportIndex];
        flushSync(() => setRenderPoster({ ...basePoster, footer: item.text }));
        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        });

        const node = exportRef.current;
        if (!node) throw new Error(t('Poster is not ready yet.'));

        const fileBase = `${padNumber(exportIndex + 1)}-${slugify(
          item.label.trim() || `sign-off-${index + 1}`,
          'sign-off',
        )}`;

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
              name: `${fileBase}.${EXT[imageFormat]}`,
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
            name: `${fileBase}.${EXT[imageFormat]}`,
            data: new Uint8Array(await blob.arrayBuffer()),
          });
        }

        setProgress({ current: exportIndex + 1, total: selected.length, phase: 'render' });
      }

      if (!cancelled) {
        setProgress((current) => ({ ...current, phase: 'package' }));
        const date = new Date().toISOString().slice(0, 10);
        const stem = `chounpor-${slugify(baseName, 'poster')}-signoffs-${date}`;
        const pdfBlob = pdfBuilder && pdfPages > 0 ? pdfBuilder.finish() : null;
        let output: { blob: Blob; name: string } | null = null;
        if (imageEnabled && zipFiles.length > 0 && pdfBlob) {
          const pdfBytes = new Uint8Array(await pdfBlob.arrayBuffer());
          output = {
            blob: createZipBlob([
              ...zipFiles,
              { name: `signoff-versions-${pdfPages}p.pdf`, data: pdfBytes },
            ]),
            name: `${stem}-${zipFiles.length}-images-${pdfPages}p.zip`,
          };
        } else if (imageEnabled && zipFiles.length > 0) {
          output = { blob: createZipBlob(zipFiles), name: `${stem}-${zipFiles.length}.zip` };
        } else if (pdfBlob) {
          output = { blob: pdfBlob, name: `${stem}-${pdfPages}p.pdf` };
        }
        if (output) {
          const saved = await saveBlob(output.blob, output.name);
          if (saved.canceled) cancelled = true;
          else savedFolder = saved.folder;
        }
      }
    } catch (runError) {
      failed = true;
      console.error('Sign-off export failed', runError);
      setError(
        runError instanceof Error
          ? runError.message
          : t('Sign-off export failed. Please try fewer versions or a lower image scale.'),
      );
    } finally {
      setRenderPoster(null);
      setRunning(false);
      if (!failed) {
        setResult({
          images: cancelled ? 0 : zipFiles.length,
          pdfPages: cancelled ? 0 : pdfPages,
          cancelled,
          folder: savedFolder,
        });
      }
    }
  };

  if (!open) return null;

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !running) onClose();
    }}>
      <section className="modal batch-modal signoff-modal" role="dialog" aria-modal="true" aria-labelledby="signoff-export-title">
        <header className="modal__head">
          <div className="modal__title">
            <span className="modal__icon"><PenLine size={18} /></span>
            <div>
              <h2 id="signoff-export-title">{t('Export sign-off versions')}</h2>
              <p>{t('One poster design, one output per sign-off version. Everything is processed in this browser.')}</p>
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
          <span className="batch-base__meta">
            {artboard.ratio} · {t('{count} sign-off version(s)', { count: signoffs.length })}
          </span>
        </div>

        <div className="batch-grid">
          <div className="batch-column">
            <div className="batch-field-head">
              <span>{t('Sign-off versions')}</span>
              <span>{t('{count} selected', { count: selected.length })}</span>
            </div>
            <div className="signoff-pick-list" role="group" aria-label={t('Sign-off versions')}>
              {signoffs.map((item, index) => {
                const checked = selectedSet.has(item.id);
                return (
                  <label key={item.id} className={`signoff-pick ${checked ? 'is-selected' : ''}`}>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={running}
                      onChange={() => toggle(item.id)}
                    />
                    <span className="signoff-pick__copy">
                      <strong>{labelFor(item, index)}</strong>
                      <span lang="km">{item.text.trim() || t('(empty sign-off)')}</span>
                    </span>
                  </label>
                );
              })}
            </div>
            <div className="batch-input-actions">
              <button
                type="button"
                className="btn btn--soft btn--sm"
                disabled={running || selected.length === signoffs.length}
                onClick={selectAll}
              >
                {t('Select all')}
              </button>
              <button
                type="button"
                className="btn btn--soft btn--sm"
                disabled={running || selected.length === 0}
                onClick={clearAll}
              >
                {t('Clear selection')}
              </button>
            </div>
            <p className="batch-hint">
              {t('Each output uses the same poster with a different sign-off message. Uncheck any version you do not want to export.')}
            </p>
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
                      { value: '3', label: `${t('Ultra')} · 3× (${artboard.width * 3} × ${artboard.height * 3})` },
                    ]}
                  />
                </div>
              ) : null}
            </div>

            <div className="batch-option">
              <label className="batch-check">
                <input type="checkbox" checked={pdfEnabled} disabled={running} onChange={(event) => setPdfEnabled(event.target.checked)} />
                <span><strong>{t('Print PDF · one page per sign-off version')}</strong></span>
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
              <strong>{t('{count} sign-off version(s) ready', { count: selected.length })}</strong>
              {selected.length > 0 ? (
                <span>{t('Images and PDF pages are named after each version.')}</span>
              ) : (
                <span>{t('Select at least one sign-off version to continue.')}</span>
              )}
              {selected.length > 0 ? (
                <ul className="batch-preview-list">
                  {selected.slice(0, 4).map(({ item, index }) => (
                    <li key={item.id}>
                      <span>{labelFor(item, index)}</span>
                    </li>
                  ))}
                  {selected.length > 4 ? (
                    <li className="batch-preview-more">
                      {t('+ {count} more', { count: selected.length - 4 })}
                    </li>
                  ) : null}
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
              ? t('Export cancelled. Nothing was downloaded.')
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
              {t('Cancel export')}
            </button>
          ) : (
            <button type="button" className="btn btn--primary" onClick={() => void runExport()} disabled={!canRun}>
              <Download size={15} />
              {t('Export versions')}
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
