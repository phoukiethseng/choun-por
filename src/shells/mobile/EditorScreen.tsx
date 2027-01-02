import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Download,
  FileText,
  Film,
  Image as ImageIcon,
  Info,
  LayoutTemplate,
  Loader2,
  MoreHorizontal,
  Pause,
  Play,
  Redo2,
  RotateCcw,
  Share2,
  Trash2,
  Type,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import {
  ARTBOARDS,
  ARTBOARD_IDS,
  BODY_FONTS,
  BORDERS,
  DISPLAY_FONTS,
  FRAME_IDS,
  LAYOUTS,
  MOTIONS,
  MOTION_IDS,
  PATTERNS,
  PATTERN_IDS,
  PORTRAIT_DECORS,
  PORTRAIT_SHAPES,
  PORTRAIT_SHAPE_IDS,
  SAMPLE_PHOTO,
  TEMPLATES,
  TEXT_ROLE_OPTIONS,
  compatiblePortraitDecors,
  decorativeStylePatch,
  defaultPortraitDecorForShape,
  formatRecipientName,
  isPortraitDecorCompatible,
  type BodyFontId,
  type DisplayFontId,
  type FrameBorderId,
  type LayoutId,
  type PatternId,
  type PosterState,
  type Recipient,
  type SignOff,
  type TemplateId,
  type TextRole,
} from '../../data/presets';
import { useElementSize, type PosterInstance } from '../../hooks/usePosterWorkspace';
import {
  EXPORT_RESOLUTIONS,
  IMAGE_FORMATS,
  usePosterExport,
  type ExportArtifact,
  type ExportScale,
  type ImageFormat,
} from '../../hooks/usePosterExport';
import { useBackHandler } from '../../lib/backButton';
import { prepareLogo, preparePortrait } from '../../lib/images';
import { useI18n } from '../../lib/i18n';
import { BLEED_OPTIONS, PRINT_SIZES, type BleedMm, type PrintSizeId } from '../../lib/exportPdf';
import { saveBlob, shareBlob } from '../../platform';
import { PosterRenderer } from '../../poster/PosterRenderer';
import { Select } from '../../components/Select';
import { TitleSelect } from '../../components/TitleSelect';
import { TemplateThumb } from '../../components/TemplateThumb';

type ToolId = 'content' | 'style' | 'photo';
type SheetSize = 'half' | 'full';
type ToastKind = 'success' | 'error' | 'info';

const SHEET_EXIT_MS = 200;

function prefersReducedMotion() {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

interface EditorScreenProps {
  instance: PosterInstance;
  poster: PosterState;
  update: (patch: Partial<PosterState>, key?: string, coalesce?: boolean) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  signoffs: SignOff[];
  recipients: Recipient[];
  onBack: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onOpenInfo: (section: 'signoffs' | 'recipients') => void;
  onQuickStart: () => void;
  showToast: (message: string, kind?: ToastKind) => void;
}

function SheetSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="m-group">
      <h3 className="m-group__title">{title}</h3>
      <div className="m-group__body">{children}</div>
    </section>
  );
}

function SheetField({
  label,
  meta,
  children,
}: {
  label: string;
  meta?: ReactNode;
  children: ReactNode;
}) {
  return (
    <label className="m-field">
      <span className="m-field__label">
        <span>{label}</span>
        {meta ? <span className="m-field__meta">{meta}</span> : null}
      </span>
      {children}
    </label>
  );
}

function SheetRange({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="m-range">
      <span className="m-range__label">
        <span>{label}</span>
        <output>
          {value}
          {unit}
        </output>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

function SheetToggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="m-toggle">
      <span>{label}</span>
      <input type="checkbox" checked={checked} onChange={onChange} />
    </label>
  );
}

function ChoiceChips<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: Array<{ id: T; label: string }>;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div className="m-chips" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          role="radio"
          aria-checked={value === option.id}
          className={`m-chip${value === option.id ? ' is-active' : ''}`}
          onClick={() => onChange(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function EditorScreen({
  instance,
  poster,
  update,
  undo,
  redo,
  canUndo,
  canRedo,
  signoffs,
  recipients,
  onBack,
  onDuplicate,
  onDelete,
  onOpenInfo,
  onQuickStart,
  showToast,
}: EditorScreenProps) {
  const { t, isKm } = useI18n();
  const artboard = ARTBOARDS[poster.format] ?? ARTBOARDS.print;
  const exportApi = usePosterExport({ poster, instanceName: instance.name });
  const { ref: stageRef, size: stageSize } = useElementSize<HTMLDivElement>();
  const { ref: editorRef, size: editorSize } = useElementSize<HTMLDivElement>();

  const [tool, setTool] = useState<ToolId | null>(null);
  const [toolClosing, setToolClosing] = useState(false);
  const [sheetSize, setSheetSize] = useState<SheetSize>('half');
  const [dragHeight, setDragHeight] = useState<number | null>(null);
  const [sheetDragged, setSheetDragged] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportClosing, setExportClosing] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [motionPlaying, setMotionPlaying] = useState(true);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [logoBusy, setLogoBusy] = useState(false);
  const sheetRef = useRef<HTMLElement | null>(null);
  const toolCloseTimer = useRef<number | null>(null);
  const exportCloseTimer = useRef<number | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const fitScale = useMemo(() => {
    if (stageSize.width <= 0 || stageSize.height <= 0) return 0;
    const widthLimit = Math.max(80, stageSize.width - 24);
    const heightLimit = Math.max(80, stageSize.height - 24);
    return Math.min(widthLimit / artboard.width, heightLimit / artboard.height);
  }, [stageSize.width, stageSize.height, artboard.width, artboard.height]);

  const shellWidth = Math.max(1, artboard.width * fitScale);
  const shellHeight = Math.max(1, artboard.height * fitScale);

  const clearCloseTimers = () => {
    if (toolCloseTimer.current !== null) {
      window.clearTimeout(toolCloseTimer.current);
      toolCloseTimer.current = null;
    }
    if (exportCloseTimer.current !== null) {
      window.clearTimeout(exportCloseTimer.current);
      exportCloseTimer.current = null;
    }
  };

  useEffect(() => clearCloseTimers, []);

  const finishToolClose = () => {
    if (toolCloseTimer.current !== null) {
      window.clearTimeout(toolCloseTimer.current);
      toolCloseTimer.current = null;
    }
    setTool(null);
    setToolClosing(false);
    setDragHeight(null);
    setSheetDragged(false);
  };

  const cancelToolClose = () => {
    if (toolCloseTimer.current !== null) {
      window.clearTimeout(toolCloseTimer.current);
      toolCloseTimer.current = null;
    }
    setToolClosing(false);
  };

  const closeToolAnimated = (options?: { keepHeight?: boolean }) => {
    if (!tool) return;
    if (prefersReducedMotion()) {
      finishToolClose();
      return;
    }
    cancelToolClose();
    setToolClosing(true);
    if (!options?.keepHeight) setDragHeight(null);
    toolCloseTimer.current = window.setTimeout(() => {
      toolCloseTimer.current = null;
      finishToolClose();
    }, SHEET_EXIT_MS);
  };

  const finishExportClose = () => {
    if (exportCloseTimer.current !== null) {
      window.clearTimeout(exportCloseTimer.current);
      exportCloseTimer.current = null;
    }
    setExportOpen(false);
    setExportClosing(false);
  };

  const cancelExportClose = () => {
    if (exportCloseTimer.current !== null) {
      window.clearTimeout(exportCloseTimer.current);
      exportCloseTimer.current = null;
    }
    setExportClosing(false);
  };

  const closeExportAnimated = () => {
    if (!exportOpen) return;
    if (prefersReducedMotion()) {
      finishExportClose();
      return;
    }
    cancelExportClose();
    setExportClosing(true);
    exportCloseTimer.current = window.setTimeout(() => {
      exportCloseTimer.current = null;
      setExportOpen(false);
      setExportClosing(false);
    }, SHEET_EXIT_MS);
  };

  const closeSheets = () => {
    closeToolAnimated();
    closeExportAnimated();
  };

  const openTool = (id: ToolId) => {
    if (exportOpen) finishExportClose();
    setMoreOpen(false);
    if (tool === id) {
      if (toolClosing) cancelToolClose();
      else closeToolAnimated();
      return;
    }
    cancelToolClose();
    if (!tool) setSheetDragged(false);
    setTool(id);
    setSheetSize('half');
    setDragHeight(null);
  };

  const openExport = () => {
    if (tool) finishToolClose();
    setMoreOpen(false);
    if (exportOpen) {
      if (exportClosing) cancelExportClose();
      else closeExportAnimated();
      return;
    }
    cancelExportClose();
    setExportOpen(true);
  };

  const onHandlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!sheetRef.current || toolClosing) return;
    event.preventDefault();
    const total = editorSize.height || window.innerHeight;
    const startHeight = sheetRef.current.getBoundingClientRect().height;
    const startY = event.clientY;
    const halfHeight = total * 0.48;
    const fullHeight = total - 128;
    let currentHeight = startHeight;
    let moved = false;
    setSheetDragged(true);

    const onMove = (moveEvent: PointerEvent) => {
      const delta = startY - moveEvent.clientY;
      if (Math.abs(delta) > 6) moved = true;
      currentHeight = Math.max(96, Math.min(fullHeight, startHeight + delta));
      setDragHeight(currentHeight);
    };
    const finish = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      if (!moved) {
        setDragHeight(null);
        setSheetSize((previous) => (previous === 'half' ? 'full' : 'half'));
        return;
      }
      if (currentHeight < halfHeight * 0.6) {
        setDragHeight(currentHeight);
        closeToolAnimated({ keepHeight: true });
        return;
      }
      setDragHeight(null);
      if (currentHeight > (halfHeight + fullHeight) / 2) setSheetSize('full');
      else setSheetSize('half');
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
  };

  useBackHandler(() => {
    if (moreOpen) {
      setMoreOpen(false);
      return true;
    }
    if (exportOpen) {
      if (exportClosing) return false;
      closeExportAnimated();
      return true;
    }
    if (tool) {
      if (toolClosing) return false;
      closeToolAnimated();
      return true;
    }
    return false;
  });

  /* ------------------------------ content ------------------------------ */

  const setTextField = (key: keyof PosterState, value: string) => {
    update({ [key]: value } as Partial<PosterState>, `field-${key}`, true);
  };

  const activeSavedSignoff = signoffs.find((item) => item.text === poster.footer);
  const activeSavedRecipient = recipients.find(
    (item) =>
      item.title === poster.title &&
      item.name === poster.name &&
      item.role === poster.role &&
      (!item.photo || item.photo === poster.photo),
  );

  const applySignoff = (id: string) => {
    const target = signoffs.find((item) => item.id === id);
    if (target) update({ footer: target.text }, `signoff-apply-${id}`, false);
  };

  const applyRecipient = (id: string) => {
    const target = recipients.find((item) => item.id === id);
    if (!target) return;
    const patch: Partial<PosterState> = { title: target.title, name: target.name, role: target.role };
    if (target.photo) patch.photo = target.photo;
    update(patch, `recipient-apply-${id}`, false);
  };

  const toggleTextRole = (role: TextRole) => {
    const hidden = poster.hiddenTextRoles ?? [];
    const hiddenTextRoles = hidden.includes(role)
      ? hidden.filter((id) => id !== role)
      : [...hidden, role];
    update({ hiddenTextRoles }, `text-visibility-${role}`, false);
  };

  /* ------------------------------- style ------------------------------- */

  const handleTemplate = (template: TemplateId) => {
    update(decorativeStylePatch(template), 'template', false);
  };

  /* ------------------------------ portrait ----------------------------- */

  const handlePhotoFile = async (file: File | null | undefined) => {
    if (!file || photoBusy) return;
    setPhotoBusy(true);
    try {
      const dataUrl = await preparePortrait(file);
      update({ photo: dataUrl, photoZoom: 1.06, photoX: 0, photoY: 0 }, 'photo', false);
      showToast(t('Portrait added. Zoom in and drag on the poster to fine-tune the crop.'), 'success');
    } catch (error) {
      showToast(error instanceof Error ? error.message : t('Could not open that image.'), 'error');
    } finally {
      setPhotoBusy(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const handleLogoFile = async (file: File | null | undefined) => {
    if (!file || logoBusy) return;
    setLogoBusy(true);
    try {
      const dataUrl = await prepareLogo(file);
      update({ logo: dataUrl, showLogo: true }, 'logo', false);
      showToast(t('Logo added at the foot of the poster.'), 'success');
    } catch (error) {
      showToast(error instanceof Error ? error.message : t('Could not open that logo.'), 'error');
    } finally {
      setLogoBusy(false);
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  const handlePhotoPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = poster;
    if (current.photoZoom <= 1.01) return;
    event.preventDefault();
    const target = event.currentTarget;
    const rect = target.getBoundingClientRect();
    const startX = event.clientX;
    const startY = event.clientY;
    const originX = current.photoX;
    const originY = current.photoY;
    const onMove = (moveEvent: PointerEvent) => {
      const nextX = originX + ((moveEvent.clientX - startX) / Math.max(rect.width, 1)) * 100;
      const nextY = originY + ((moveEvent.clientY - startY) / Math.max(rect.height, 1)) * 100;
      update({ photoX: nextX, photoY: nextY }, 'photo-drag', true);
    };
    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', cleanup);
      window.removeEventListener('pointercancel', cleanup);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', cleanup);
    window.addEventListener('pointercancel', cleanup);
  };

  /* ------------------------------- export ------------------------------ */

  const deliverArtifact = async (artifact: ExportArtifact, mode: 'share' | 'save') => {
    if (mode === 'share') {
      const result = await shareBlob(artifact.blob, artifact.filename);
      if (result === 'shared') showToast(t('Shared.'), 'success');
      else if (result === 'saved') showToast(t('Poster exported. Check your downloads.'), 'success');
      else showToast(t('Export cancelled. Nothing was downloaded.'), 'info');
      return;
    }
    const saved = await saveBlob(artifact.blob, artifact.filename);
    if (saved.canceled) {
      showToast(t('Export cancelled. Nothing was downloaded.'), 'info');
      return;
    }
    showToast(
      saved.folder
        ? t('Saved to {folder}.', { folder: saved.folder })
        : t('Saved to your device. Check your downloads.'),
      'success',
    );
  };

  const runExport = async (mode: 'share' | 'save') => {
    if (exportApi.exporting) return;
    try {
      let artifact: ExportArtifact | null = null;
      if (exportApi.exportFormat === 'pdf') {
        artifact = await exportApi.buildPdf();
      } else if (exportApi.exportFormat === 'gif') {
        if (poster.motion === 'none') {
          showToast(t('Choose a motion style before exporting a GIF.'), 'info');
          return;
        }
        artifact = await exportApi.buildGif();
        if (!artifact) {
          showToast(t('GIF export cancelled. Nothing was downloaded.'), 'info');
          return;
        }
      } else {
        artifact = await exportApi.buildImage(exportApi.exportScale, exportApi.exportFormat);
      }
      if (artifact) await deliverArtifact(artifact, mode);
    } catch (error) {
      console.error('Export failed', error);
      showToast(t('Export failed. Please try a lower resolution or a smaller photo.'), 'error');
    }
  };

  const sheetStyle: CSSProperties | undefined = dragHeight
    ? { height: `${dragHeight}px` }
    : undefined;
  const sheetClass = [
    'm-sheet',
    'm-sheet--editor',
    `is-${sheetSize}`,
    dragHeight !== null && !toolClosing ? 'is-dragging' : '',
    sheetDragged ? 'has-dragged' : '',
    toolClosing ? 'is-closing' : '',
  ].filter(Boolean).join(' ');
  const activeTool = tool ? { content: t('Content'), style: t('Style'), photo: t('Portrait') }[tool] : '';

  return (
    <div className="m-editor" ref={editorRef}>
      <header className="m-editor__top">
        <button type="button" className="m-icon-btn" onClick={onBack} aria-label={t('All posters')} title={t('All posters')}>
          <ArrowLeft size={20} aria-hidden="true" />
        </button>
        <div className="m-editor__identity">
          <strong title={instance.name}>{instance.name}</strong>
          <span>
            {isKm ? TEMPLATES[poster.template]?.khmerName : TEMPLATES[poster.template]?.name} · {t(artboard.label)}
          </span>
        </div>
        <button type="button" className="m-icon-btn" onClick={undo} disabled={!canUndo} aria-label={t('Undo')} title={t('Undo')}>
          <Undo2 size={18} aria-hidden="true" />
        </button>
        <button type="button" className="m-icon-btn" onClick={redo} disabled={!canRedo} aria-label={t('Redo')} title={t('Redo')}>
          <Redo2 size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="m-icon-btn"
          onClick={() => {
            setTool(null);
            setExportOpen(false);
            setMoreOpen((open) => !open);
          }}
          aria-label={t('More')}
          title={t('More')}
        >
          <MoreHorizontal size={20} aria-hidden="true" />
        </button>
      </header>

      <div className="m-stage" ref={stageRef}>
        <div
          className="m-poster"
          style={{
            width: `${shellWidth}px`,
            height: `${shellHeight}px`,
            visibility: fitScale > 0 ? 'visible' : 'hidden',
          }}
        >
          <div
            className="m-poster__scale"
            style={{ width: `${artboard.width}px`, height: `${artboard.height}px`, transform: `scale(${fitScale})` }}
          >
            <PosterRenderer
              poster={poster}
              logoUrl={poster.logo}
              interactive
              animated={poster.motion !== 'none'}
              paused={!motionPlaying || tool !== null || exportOpen || moreOpen}
              onPhotoPointerDown={handlePhotoPointerDown}
            />
          </div>
        </div>
        {poster.motion !== 'none' ? (
          <button
            type="button"
            className="m-stage__motion"
            onClick={() => setMotionPlaying((playing) => !playing)}
            aria-label={motionPlaying ? t('Pause motion') : t('Play motion')}
            title={motionPlaying ? t('Pause motion') : t('Play motion')}
          >
            {motionPlaying ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
          </button>
        ) : null}
      </div>


      {tool ? (
        <section
          className={sheetClass}
          ref={sheetRef}
          style={sheetStyle}
          role="dialog"
          aria-modal="false"
          aria-label={activeTool}
        >
          <div
            className="m-sheet__handle"
            onPointerDown={onHandlePointerDown}
            role="button"
            tabIndex={0}
            aria-label={sheetSize === 'half' ? t('Expand controls') : t('Shrink controls')}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                setSheetSize((previous) => (previous === 'half' ? 'full' : 'half'));
              }
            }}
          >
            <span aria-hidden="true" />
          </div>
          <header className="m-sheet__head">
            <h2>{activeTool}</h2>
            <button type="button" className="m-icon-btn m-icon-btn--plain" onClick={closeSheets} aria-label={t('Close')}>
              <X size={19} aria-hidden="true" />
            </button>
          </header>
          <div className="m-sheet__body" key={tool}>
            {tool === 'content' ? (
              <>
                <button type="button" className="m-quickstart" onClick={onQuickStart}>
                  <span className="m-quickstart__icon"><LayoutTemplate size={18} aria-hidden="true" /></span>
                  <span className="m-quickstart__copy">
                    <strong>{t('Quick start')}</strong>
                    <small>{t('Browse occasions & looks')}</small>
                  </span>
                  <ChevronRight size={16} aria-hidden="true" />
                </button>

                <SheetField label={t('Opening line')}>
                  <textarea
                    className="textarea"
                    lang="km"
                    rows={2}
                    value={poster.kicker}
                    onChange={(event) => setTextField('kicker', event.target.value)}
                    placeholder="សារលិខិតអបអរសាទរ"
                  />
                </SheetField>
                <SheetField label={t('Occasion / headline')} meta={poster.headline.length}>
                  <textarea
                    className="textarea"
                    lang="km"
                    rows={2}
                    value={poster.headline}
                    onChange={(event) => setTextField('headline', event.target.value)}
                    placeholder="ក្នុងឱកាស…"
                  />
                </SheetField>

                <SheetSection title={t('Recipient')}>
                  {recipients.length > 0 ? (
                    <SheetField label={t('Saved recipients')}>
                      <Select
                        ariaLabel={t('Apply a saved recipient')}
                        value={activeSavedRecipient?.id ?? ''}
                        onChange={applyRecipient}
                        options={[
                          ...(activeSavedRecipient ? [] : [{ value: '', label: t('Custom recipient') }]),
                          ...recipients.map((item, index) => ({
                            value: item.id,
                            label: formatRecipientName(item) || t('Recipient {n}', { n: index + 1 }),
                            title: [item.title, item.name, item.role].filter(Boolean).join('\n'),
                          })),
                        ]}
                      />
                    </SheetField>
                  ) : (
                    <button type="button" className="text-link m-link" onClick={() => onOpenInfo('recipients')}>
                      {t('Add recipient')}
                    </button>
                  )}
                  <SheetField label={t('Addressed to')}>
                    <textarea
                      className="textarea"
                      lang="km"
                      rows={2}
                      value={poster.salutation}
                      onChange={(event) => setTextField('salutation', event.target.value)}
                      placeholder="សូមគោរពជូនចំពោះ"
                    />
                  </SheetField>
                  <SheetField label={t('Title')}>
                    <TitleSelect
                      key={instance.id}
                      value={poster.title}
                      ariaLabel={t('Title')}
                      onChange={(value) => update({ title: value }, 'title', false)}
                    />
                  </SheetField>
                  <SheetField label={t('Honoree name')} meta={poster.name.length}>
                    <textarea
                      className="textarea"
                      lang="km"
                      rows={2}
                      value={poster.name}
                      onChange={(event) => setTextField('name', event.target.value)}
                      placeholder="ឈ្មោះអ្នកទទួល…"
                    />
                  </SheetField>
                  <SheetField label={t('Position')} meta={poster.role.length}>
                    <textarea
                      className="textarea"
                      lang="km"
                      rows={2}
                      value={poster.role}
                      onChange={(event) => setTextField('role', event.target.value)}
                      placeholder="តួនាទី នៃអង្គភាព…"
                    />
                  </SheetField>
                </SheetSection>

                <SheetSection title={t('Message')}>
                  <SheetField label={t('Wishing message')} meta={poster.message.length}>
                    <textarea
                      className="textarea textarea--tall"
                      lang="km"
                      rows={4}
                      value={poster.message}
                      onChange={(event) => setTextField('message', event.target.value)}
                      placeholder="យើងខ្ញុំទាំងអស់គ្នា សូមបួងសួង…"
                    />
                  </SheetField>
                  {signoffs.length > 0 ? (
                    <SheetField label={t('Saved sign-offs')}>
                      <Select
                        ariaLabel={t('Apply a saved sign-off')}
                        value={activeSavedSignoff?.id ?? ''}
                        onChange={applySignoff}
                        options={[
                          ...(activeSavedSignoff ? [] : [{ value: '', label: t('Custom sign-off') }]),
                          ...signoffs.map((item, index) => ({
                            value: item.id,
                            label: item.label.trim() || t('Sign-off {n}', { n: index + 1 }),
                            title: item.text,
                          })),
                        ]}
                      />
                    </SheetField>
                  ) : (
                    <button type="button" className="text-link m-link" onClick={() => onOpenInfo('signoffs')}>
                      {t('Add sign-off')}
                    </button>
                  )}
                  <SheetField label={t('Sign-off / footer')} meta={poster.footer.length}>
                    <textarea
                      className="textarea"
                      lang="km"
                      rows={2}
                      value={poster.footer}
                      onChange={(event) => setTextField('footer', event.target.value)}
                      placeholder="គណៈកម្មាធិការរៀបចំពិធី"
                    />
                  </SheetField>
                </SheetSection>

                <SheetSection title={t('Show on poster')}>
                  <div className="m-chips">
                    {TEXT_ROLE_OPTIONS.map((role) => {
                      const visible = !(poster.hiddenTextRoles ?? []).includes(role.id);
                      return (
                        <button
                          key={role.id}
                          type="button"
                          aria-pressed={visible}
                          className={`m-chip${visible ? ' is-active' : ''}`}
                          onClick={() => toggleTextRole(role.id)}
                        >
                          {t(role.label)}
                        </button>
                      );
                    })}
                  </div>
                </SheetSection>
              </>
            ) : null}

            {tool === 'style' ? (
              <>
                <SheetSection title={t('Decorative style')}>
                  <div className="m-template-grid" role="radiogroup" aria-label={t('Decorative style')}>
                    {(Object.keys(TEMPLATES) as TemplateId[]).map((id) => {
                      const item = TEMPLATES[id];
                      const active = poster.template === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          className={`template-card${active ? ' is-active' : ''}`}
                          onClick={() => handleTemplate(id)}
                        >
                          {active ? (
                            <span className="template-card__check">
                              <Check size={13} strokeWidth={3} />
                            </span>
                          ) : null}
                          <TemplateThumb id={id} />
                          <span className="template-card__name">{isKm ? item.khmerName : item.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </SheetSection>

                <SheetSection title={t('Layout')}>
                  <div className="m-template-grid" role="radiogroup" aria-label={t('Text and portrait layout')}>
                    {(Object.keys(LAYOUTS) as LayoutId[]).map((id) => (
                      <button
                        key={id}
                        type="button"
                        role="radio"
                        aria-checked={poster.layout === id}
                        className={`template-card${poster.layout === id ? ' is-active' : ''}`}
                        onClick={() => update({ layout: id }, 'layout', false)}
                      >
                        <TemplateThumb id={LAYOUTS[id].preview} />
                        <span className="template-card__name">{t(LAYOUTS[id].name)}</span>
                      </button>
                    ))}
                  </div>
                </SheetSection>

                <SheetSection title={t('Artboard')}>
                  <ChoiceChips
                    label={t('Artboard format')}
                    value={poster.format}
                    options={ARTBOARD_IDS.map((id) => ({ id, label: t(ARTBOARDS[id].label) }))}
                    onChange={(format) => update({ format }, 'format', false)}
                  />
                </SheetSection>

                <SheetSection title={t('Motion')}>
                  <ChoiceChips
                    label={t('Motion style')}
                    value={poster.motion}
                    options={MOTION_IDS.map((id) => ({
                      id,
                      label: isKm ? MOTIONS[id].khmerLabel : MOTIONS[id].label,
                    }))}
                    onChange={(motion) => update({ motion }, 'motion', false)}
                  />
                  {poster.motion !== 'none' ? (
                    <SheetRange
                      label={t('Motion speed')}
                      value={Math.round(poster.motionSpeed * 100)}
                      min={75}
                      max={150}
                      step={5}
                      unit="%"
                      onChange={(value) => update({ motionSpeed: value / 100 }, 'motion-speed', true)}
                    />
                  ) : null}
                </SheetSection>

                <SheetSection title={t('Background pattern')}>
                  <ChoiceChips
                    label={t('Background pattern')}
                    value={poster.pattern}
                    options={PATTERN_IDS.map((id) => ({ id, label: t(PATTERNS[id].name) }))}
                    onChange={(pattern) => update({ pattern: pattern as PatternId }, 'pattern', false)}
                  />
                  {poster.pattern !== 'none' ? (
                    <SheetRange
                      label={t('Pattern strength')}
                      value={Math.round(poster.patternStrength * 100)}
                      min={0}
                      max={100}
                      step={5}
                      unit="%"
                      onChange={(value) => update({ patternStrength: value / 100 }, 'pattern-strength', true)}
                    />
                  ) : null}
                </SheetSection>

                <SheetSection title={t('Border')}>
                  <ChoiceChips
                    label={t('Border')}
                    value={poster.border}
                    options={FRAME_IDS.map((id) => ({ id: id as FrameBorderId, label: t(BORDERS[id].name) }))}
                    onChange={(border) => update({ border }, 'border', false)}
                  />
                  {poster.border !== 'none' ? (
                    <>
                      <SheetRange
                        label={t('Border thickness')}
                        value={poster.borderWidth}
                        min={0.25}
                        max={4}
                        step={0.25}
                        onChange={(borderWidth) => update({ borderWidth }, 'border-width', true)}
                      />
                      <SheetRange
                        label={t('Border opacity')}
                        value={Math.round(poster.borderOpacity * 100)}
                        min={0}
                        max={100}
                        step={5}
                        unit="%"
                        onChange={(value) => update({ borderOpacity: value / 100 }, 'border-opacity', true)}
                      />
                    </>
                  ) : null}
                </SheetSection>

                <SheetSection title={t('Khmer typeface')}>
                  <SheetField label={t('Display face')}>
                    <Select
                      ariaLabel={t('Display face')}
                      value={poster.displayFont}
                      onChange={(value) => update({ displayFont: value as DisplayFontId }, 'font-display', false)}
                      options={DISPLAY_FONTS.map((font) => ({
                        value: font.id,
                        label: font.name,
                        title: `${font.name} — ${font.note}`,
                      }))}
                    />
                  </SheetField>
                  <SheetField label={t('Reading face')}>
                    <Select
                      ariaLabel={t('Reading face')}
                      value={poster.bodyFont}
                      onChange={(value) => update({ bodyFont: value as BodyFontId }, 'font-body', false)}
                      options={BODY_FONTS.map((font) => ({
                        value: font.id,
                        label: font.name,
                        title: `${font.name} — ${font.note}`,
                      }))}
                    />
                  </SheetField>
                  <div className="font-preview" data-display={poster.displayFont} data-body={poster.bodyFont}>
                    <span className="font-preview__tag">{t('Type preview')}</span>
                    <span className="font-preview__display" lang="km">សួស្តីឆ្នាំថ្មី</span>
                    <span className="font-preview__body" lang="km">សូមជូនពរសុខភាពល្អ សុភមង្គល និងជោគជ័យគ្រប់ប្រការ។</span>
                  </div>
                </SheetSection>

                <SheetSection title={t('Spacing')}>
                  <SheetRange
                    label={t('Overall text size')}
                    value={Math.round(poster.textScale * 100)}
                    min={70}
                    max={130}
                    step={5}
                    unit="%"
                    onChange={(value) => update({ textScale: value / 100 }, 'text-scale', true)}
                  />
                  <SheetRange
                    label={t('Block gap')}
                    value={poster.blockGap}
                    min={0}
                    max={48}
                    unit="px"
                    onChange={(value) => update({ blockGap: value }, 'block-gap', true)}
                  />
                  <SheetRange
                    label={t('Recipient gap')}
                    value={poster.recipientGap}
                    min={0}
                    max={32}
                    unit="px"
                    onChange={(value) => update({ recipientGap: value }, 'recipient-gap', true)}
                  />
                  <SheetRange
                    label={t('Line height')}
                    value={poster.lineHeight}
                    min={1.5}
                    max={2.2}
                    step={0.05}
                    onChange={(value) => update({ lineHeight: value }, 'line-height', true)}
                  />
                </SheetSection>
              </>
            ) : null}

            {tool === 'photo' ? (
              <>
                <input
                  ref={photoInputRef}
                  className="visually-hidden"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/svg+xml"
                  tabIndex={-1}
                  aria-hidden="true"
                  onChange={(event) => void handlePhotoFile(event.target.files?.[0])}
                />
                <button type="button" className="m-dropzone" onClick={() => photoInputRef.current?.click()}>
                  <span className="m-dropzone__avatar">
                    <img src={poster.photo} alt="" draggable={false} />
                  </span>
                  <span className="m-dropzone__copy">
                    <strong>
                      {photoBusy
                        ? t('Preparing portrait…')
                        : poster.photo === SAMPLE_PHOTO
                          ? t('Choose a portrait')
                          : t('Replace portrait')}
                    </strong>
                    <small>{t('JPG, PNG or WebP up to 12 MB')}</small>
                  </span>
                  {photoBusy ? <Loader2 size={18} className="spin" aria-hidden="true" /> : <Upload size={18} aria-hidden="true" />}
                </button>
                {poster.photo !== SAMPLE_PHOTO ? (
                  <button
                    type="button"
                    className="text-link m-link"
                    onClick={() => {
                      update({ photo: SAMPLE_PHOTO, photoZoom: 1.08, photoX: 0, photoY: 0 }, 'photo-reset', false);
                      showToast(t('Restored the sample portrait illustration.'), 'info');
                    }}
                  >
                    {t('Use sample illustration')}
                  </button>
                ) : null}

                <SheetSection title={t('Portrait crop')}>
                  <SheetRange
                    label={t('Portrait size')}
                    value={Math.round(poster.portraitSize * 100)}
                    min={60}
                    max={115}
                    unit="%"
                    onChange={(value) => update({ portraitSize: value / 100 }, 'portrait-size', true)}
                  />
                  <SheetRange
                    label={t('Portrait zoom')}
                    value={Math.round(poster.photoZoom * 100)}
                    min={100}
                    max={220}
                    unit="%"
                    onChange={(value) => update({ photoZoom: value / 100 }, 'photo-zoom', true)}
                  />
                  <SheetRange
                    label={t('Horizontal position')}
                    value={Math.round(poster.photoX)}
                    min={-50}
                    max={50}
                    unit="%"
                    onChange={(value) => update({ photoX: value }, 'photo-x', true)}
                  />
                  <SheetRange
                    label={t('Vertical position')}
                    value={Math.round(poster.photoY)}
                    min={-50}
                    max={50}
                    unit="%"
                    onChange={(value) => update({ photoY: value }, 'photo-y', true)}
                  />
                  <p className="m-hint">{t('Drag the portrait directly on the poster to reposition it. Zoom in for more room to move.')}</p>
                </SheetSection>

                <SheetSection title={t('Portrait shape')}>
                  <ChoiceChips
                    label={t('Portrait shape')}
                    value={poster.portraitShape}
                    options={PORTRAIT_SHAPE_IDS.map((id) => ({ id, label: t(PORTRAIT_SHAPES[id].name) }))}
                    onChange={(shape) => {
                      const nextDecor = isPortraitDecorCompatible(shape, poster.portraitDecor)
                        ? poster.portraitDecor
                        : defaultPortraitDecorForShape(shape);
                      update(
                        nextDecor === poster.portraitDecor
                          ? { portraitShape: shape }
                          : { portraitShape: shape, portraitDecor: nextDecor },
                        'portrait-shape',
                        false,
                      );
                    }}
                  />
                  <ChoiceChips
                    label={t('Portrait ornament')}
                    value={poster.portraitDecor}
                    options={compatiblePortraitDecors(poster.portraitShape).map((id) => ({
                      id,
                      label: t(PORTRAIT_DECORS[id].name),
                    }))}
                    onChange={(portraitDecor) => update({ portraitDecor }, 'portrait-decor', false)}
                  />
                </SheetSection>

                <SheetSection title={t('Seal or logo')}>
                  <input
                    ref={logoInputRef}
                    className="visually-hidden"
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    tabIndex={-1}
                    aria-hidden="true"
                    onChange={(event) => void handleLogoFile(event.target.files?.[0])}
                  />
                  <div className="m-logo">
                    <div className="m-logo__preview">
                      {poster.logo ? <img src={poster.logo} alt="" draggable={false} /> : <Type size={22} aria-hidden="true" />}
                    </div>
                    <div className="m-logo__copy">
                      <strong>{poster.logo ? t('Custom logo') : t('Default committee seal')}</strong>
                      <div className="m-logo__actions">
                        <button
                          type="button"
                          className="text-link"
                          disabled={logoBusy}
                          onClick={() => logoInputRef.current?.click()}
                        >
                          {logoBusy ? t('Preparing…') : poster.logo ? t('Replace logo') : t('Upload logo')}
                        </button>
                        {poster.logo ? (
                          <button
                            type="button"
                            className="text-link"
                            onClick={() => {
                              update({ logo: null }, 'logo-remove', false);
                              showToast(t('Restored the default committee seal.'), 'info');
                            }}
                          >
                            {t('Remove logo')}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                  <SheetToggle
                    label={t('Show seal or logo')}
                    checked={poster.showLogo}
                    onChange={() => update({ showLogo: !poster.showLogo }, 'show-logo', false)}
                  />
                </SheetSection>
              </>
            ) : null}
          </div>
        </section>
      ) : null}

      {exportOpen ? (
        <section className={`m-sheet m-sheet--editor is-half m-sheet--export${exportClosing ? ' is-closing' : ''}`} role="dialog" aria-modal="false" aria-label={t('Export')}>
          <header className="m-sheet__head">
            <h2>{t('Export')}</h2>
            <button type="button" className="m-icon-btn m-icon-btn--plain" onClick={closeSheets} aria-label={t('Close')}>
              <X size={19} aria-hidden="true" />
            </button>
          </header>
          <div className="m-sheet__body">
            <div className="m-chips m-chips--segmented" role="radiogroup" aria-label={t('Export type')}>
              <button
                type="button"
                role="radio"
                aria-checked={exportApi.exportFormat !== 'pdf'}
                className={`m-chip${exportApi.exportFormat !== 'pdf' ? ' is-active' : ''}`}
                onClick={() => exportApi.setExportFormat(exportApi.lastImageFormat)}
              >
                <ImageIcon size={15} aria-hidden="true" /> {t('Image')}
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={exportApi.exportFormat === 'pdf'}
                className={`m-chip${exportApi.exportFormat === 'pdf' ? ' is-active' : ''}`}
                onClick={() => exportApi.setExportFormat('pdf')}
              >
                <FileText size={15} aria-hidden="true" /> {t('Print · PDF')}
              </button>
            </div>

            {exportApi.exportFormat !== 'pdf' ? (
              <>
                <div className="m-chips" role="radiogroup" aria-label={t('Image format')}>
                  {IMAGE_FORMATS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="radio"
                      aria-checked={exportApi.exportFormat === item.id}
                      className={`m-chip${exportApi.exportFormat === item.id ? ' is-active' : ''}`}
                      onClick={() => {
                        exportApi.setExportFormat(item.id);
                        exportApi.setLastImageFormat(item.id);
                      }}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                {exportApi.exportFormat === 'gif' ? (
                  <div className="m-export-note">
                    <Film size={17} aria-hidden="true" />
                    <span>
                      {exportApi.gifSpec.width} × {exportApi.gifSpec.height} px · {exportApi.gifSpec.fps} fps · {exportApi.gifDurationLabel}
                    </span>
                  </div>
                ) : (
                  <div className="m-export-scales" role="radiogroup" aria-label={t('Export resolution')}>
                    {EXPORT_RESOLUTIONS.map((option) => {
                      const active = exportApi.exportScale === option.scale;
                      return (
                        <button
                          key={option.scale}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          className={`m-export-scale${active ? ' is-active' : ''}`}
                          onClick={() => exportApi.setExportScale(option.scale as ExportScale)}
                        >
                          <span className="m-export-scale__radio" aria-hidden="true" />
                          <span className="m-export-scale__copy">
                            <strong>
                              {t(option.label)} · {option.scale}×
                            </strong>
                            <span>
                              {artboard.width * option.scale} × {artboard.height * option.scale} px — {t(option.hint)}
                            </span>
                          </span>
                          {option.tag ? <span className="m-export-scale__tag">{t(option.tag)}</span> : null}
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              <div className="m-export-pdf">
                <SheetField label={t('Page size')}>
                  <Select
                    ariaLabel={t('Page size')}
                    value={exportApi.pdfSizeId}
                    onChange={(value) => exportApi.setPdfSizeId(value as PrintSizeId)}
                    options={PRINT_SIZES.map((size) => ({
                      value: size.id,
                      label: `${size.label} — ${t(size.hintKey)}`,
                    }))}
                  />
                </SheetField>
                <SheetField label={t('Bleed')}>
                  <Select
                    ariaLabel={t('Bleed')}
                    value={String(exportApi.pdfBleed)}
                    onChange={(value) => exportApi.setPdfBleed(Number(value) as BleedMm)}
                    options={BLEED_OPTIONS.map((mm) => ({
                      value: String(mm),
                      label: mm === 0 ? t('No bleed') : `${mm} mm`,
                    }))}
                  />
                </SheetField>
                <SheetToggle
                  label={t('Crop marks')}
                  checked={exportApi.pdfCropMarks}
                  onChange={() => exportApi.setPdfCropMarks((value) => !value)}
                />
                <p className="m-hint">{t('Renders at 300 DPI with bleed and optional crop marks.')}</p>
              </div>
            )}

            {exportApi.gifProgress ? (
              <div className="m-progress" role="status" aria-live="polite">
                <div className="m-progress__head">
                  <Loader2 size={16} className="spin" aria-hidden="true" />
                  <strong>{t('Rendering GIF…')}</strong>
                  <span>
                    {Math.round((exportApi.gifProgress.current / exportApi.gifProgress.total) * 100)}%
                  </span>
                </div>
                <div className="m-progress__track">
                  <span
                    style={{
                      width: `${(exportApi.gifProgress.current / exportApi.gifProgress.total) * 100}%`,
                    }}
                  />
                </div>
                <button type="button" className="btn btn--soft btn--sm" onClick={exportApi.cancelGif}>
                  {t('Cancel')}
                </button>
              </div>
            ) : null}

            <div className="m-export-actions">
              <button
                type="button"
                className="btn btn--primary"
                disabled={exportApi.exporting}
                onClick={() => void runExport('share')}
              >
                {exportApi.exporting ? <Loader2 size={16} className="spin" aria-hidden="true" /> : <Share2 size={16} aria-hidden="true" />}
                {exportApi.exporting ? t('Rendering…') : t('Share')}
              </button>
              <button
                type="button"
                className="btn btn--soft"
                disabled={exportApi.exporting}
                onClick={() => void runExport('save')}
              >
                <Download size={16} aria-hidden="true" />
                {t('Save to device')}
              </button>
            </div>
            <p className="m-hint m-hint--center">
              <Info size={13} aria-hidden="true" /> {t('Everything is rendered on this device. Nothing is uploaded.')}
            </p>
          </div>
        </section>
      ) : null}

      <nav className="m-dock" aria-label={t('Poster tools')}>
        <button
          type="button"
          className={`m-dock__item${tool === 'content' && !toolClosing ? ' is-active' : ''}`}
          onClick={() => openTool('content')}
          aria-expanded={tool === 'content' && !toolClosing}
        >
          <Type size={20} aria-hidden="true" />
          <span>{t('Content')}</span>
        </button>
        <button
          type="button"
          className={`m-dock__item${tool === 'style' && !toolClosing ? ' is-active' : ''}`}
          onClick={() => openTool('style')}
          aria-expanded={tool === 'style' && !toolClosing}
        >
          <LayoutTemplate size={20} aria-hidden="true" />
          <span>{t('Style')}</span>
        </button>
        <button
          type="button"
          className={`m-dock__item${tool === 'photo' && !toolClosing ? ' is-active' : ''}`}
          onClick={() => openTool('photo')}
          aria-expanded={tool === 'photo' && !toolClosing}
        >
          <ImageIcon size={20} aria-hidden="true" />
          <span>{t('Portrait')}</span>
        </button>
        <button
          type="button"
          className={`m-dock__item m-dock__item--primary${exportOpen && !exportClosing ? ' is-active' : ''}`}
          onClick={openExport}
          aria-expanded={exportOpen && !exportClosing}
        >
          <Download size={20} aria-hidden="true" />
          <span>{t('Export')}</span>
        </button>
      </nav>

      {moreOpen ? (
        <div
          className="m-sheet-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) setMoreOpen(false);
          }}
        >
          <section className="m-sheet m-sheet--menu" role="dialog" aria-modal="true" aria-label={t('Poster actions')}>
            <div className="m-sheet__grabber" aria-hidden="true" />
            <header className="m-sheet__head">
              <h2>{instance.name}</h2>
              <button type="button" className="m-icon-btn m-icon-btn--plain" onClick={() => setMoreOpen(false)} aria-label={t('Close')}>
                <X size={19} aria-hidden="true" />
              </button>
            </header>
            <div className="m-menu">
              <button type="button" className="m-menu__item" onClick={() => { setMoreOpen(false); onQuickStart(); }}>
                <LayoutTemplate size={18} aria-hidden="true" /> {t('Quick start')}
              </button>
              <button type="button" className="m-menu__item" onClick={() => { setMoreOpen(false); onDuplicate(); }}>
                <Type size={18} aria-hidden="true" /> {t('Duplicate')}
              </button>
              <button type="button" className="m-menu__item" onClick={() => { setMoreOpen(false); onOpenInfo('signoffs'); }}>
                <Info size={18} aria-hidden="true" /> {t('Info management')}
              </button>
              <button
                type="button"
                className="m-menu__item m-menu__item--danger"
                onClick={() => {
                  setMoreOpen(false);
                  onDelete();
                }}
              >
                <Trash2 size={18} aria-hidden="true" /> {t('Delete')}
              </button>
            </div>
          </section>
        </div>
      ) : null}

      {exportApi.exportMounted ? (
        <div className="export-holder" aria-hidden="true">
          <div
            className="export-poster"
            ref={exportApi.setExportNode}
            style={{ width: `${artboard.width}px`, height: `${artboard.height}px` }}
          >
            <PosterRenderer poster={poster} logoUrl={poster.logo} deferFit />
          </div>
        </div>
      ) : null}
    </div>
  );
}
