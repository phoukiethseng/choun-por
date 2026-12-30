import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  CircleAlert,
  CircleCheck,
  Download,
  Image as ImageIcon,
  Info,
  Layers,
  Loader2,
  Minus,
  Move,
  Palette,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Type,
  Undo2,
  Redo2,
  Upload,
} from 'lucide-react';
import {
  BODY_FONTS,
  DEFAULT_TEXT_SIZES,
  DISPLAY_FONTS,
  LAYOUTS,
  ORNAMENT_LEVELS,
  SAMPLE_CONTENT,
  SAMPLE_PHOTO,
  TEMPLATES,
  TEXT_ROLE_OPTIONS,
  type BodyFontId,
  type DisplayFontId,
  type LayoutId,
  type OrnamentLevel,
  type PosterState,
  type SampleContent,
  type TemplateId,
} from './data/presets';
import { MAX_INSTANCES, useAutoSave, useElementSize, useMediaQuery, usePosterWorkspace } from './hooks/usePosterWorkspace';
import { downloadDataUrl, renderPosterToPng } from './lib/exportPoster';
import { prepareLogo, preparePortrait } from './lib/images';
import { BrandMark, DefaultSeal } from './poster/Ornaments';
import { POSTER_HEIGHT, POSTER_WIDTH, PosterRenderer } from './poster/PosterRenderer';
import { TemplateThumb } from './components/TemplateThumb';
import { PosterLibrary } from './components/PosterLibrary';

type TabId = 'content' | 'style' | 'photo';
type ViewId = 'library' | 'editor';
type ToastKind = 'success' | 'error' | 'info';
type ExportScale = 1 | 2 | 3;

interface ToastState {
  id: number;
  message: string;
  kind: ToastKind;
}

const RESOLUTIONS: Array<{
  scale: ExportScale;
  label: string;
  dims: string;
  hint: string;
  tag?: string;
}> = [
  { scale: 1, label: 'Standard', dims: '1080 × 1620 px', hint: 'Fast sharing for chats & stories' },
  { scale: 2, label: 'High', dims: '2160 × 3240 px', hint: 'Crisp for Facebook & A4 print', tag: 'Recommended' },
  { scale: 3, label: 'Ultra', dims: '3240 × 4860 px', hint: 'Large-format printing' },
];

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 4;

const TABS: Array<{ id: TabId; label: string; icon: ReactNode }> = [
  { id: 'content', label: 'Content', icon: <Type size={15} /> },
  { id: 'style', label: 'Style', icon: <Palette size={15} /> },
  { id: 'photo', label: 'Portrait', icon: <ImageIcon size={15} /> },
];

const TAB_DETAILS: Record<TabId, { title: string; khmer: string }> = {
  content: { title: 'Message controls', khmer: 'ខ្លឹមសារ' },
  style: { title: 'Style controls', khmer: 'រចនាបថ' },
  photo: { title: 'Portrait controls', khmer: 'រូបថត' },
};

function Section({
  title,
  khmer,
  children,
  className = '',
}: {
  title: string;
  khmer: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`section ${className}`.trim()}>
      <div className="section__head">
        <h2 className="section__title">{title}</h2>
        <span className="section__khmer" lang="km">
          {khmer}
        </span>
      </div>
      {children}
    </section>
  );
}

function Field({
  label,
  khmer,
  children,
  meta,
}: {
  label: string;
  khmer: string;
  children: ReactNode;
  meta?: ReactNode;
}) {
  return (
    <label className="field">
      <span className="field__label">
        <span>{label}</span>
        <span className="kh" lang="km">
          {khmer}
        </span>
      </span>
      {children}
      {meta ? <span className="field__meta">{meta}</span> : null}
    </label>
  );
}

function AutoFitNote() {
  return (
    <span className="auto">
      <Sparkles size={11} /> Auto-fits the layout
    </span>
  );
}

function ToggleRow({
  title,
  hint,
  checked,
  onChange,
}: {
  title: string;
  hint: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <div className="toggle-row">
      <div className="toggle-row__copy">
        <strong>{title}</strong>
        <span>{hint}</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        className={`switch ${checked ? 'is-on' : ''}`}
        onClick={onChange}
      />
    </div>
  );
}

export default function App() {
  const {
    instances,
    activeId,
    activeInstance,
    poster,
    update,
    undo,
    redo,
    reset,
    canUndo,
    canRedo,
    addInstance,
    duplicateInstance,
    deleteInstance,
    renameInstance,
    switchInstance,
  } = usePosterWorkspace();
  const { savedAt, saveError } = useAutoSave(instances, activeId);

  const [view, setView] = useState<ViewId>('library');
  const [tab, setTab] = useState<TabId>('content');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [zoom, setZoom] = useState(1);
  const [exportScale, setExportScale] = useState<ExportScale>(2);
  const [exportOpen, setExportOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [logoBusy, setLogoBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const { ref: canvasRef, size: canvasSize } = useElementSize<HTMLDivElement>(view);
  const compactStage = useMediaQuery('(max-width: 980px)');
  const exportNodeRef = useRef<HTMLDivElement | null>(null);
  const zoomAnchorRef = useRef<{ rx: number; ry: number } | null>(null);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);
  const dragCleanupRef = useRef<(() => void) | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const panelBodyRef = useRef<HTMLDivElement | null>(null);
  const skipRenameCommitRef = useRef(false);
  const saveErrorNotifiedRef = useRef(false);

  const showToast = useCallback((message: string, kind: ToastKind = 'success') => {
    setToast({ id: Date.now(), message, kind });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Each editor tab starts from the top of its own controls.
  useEffect(() => {
    panelBodyRef.current?.scrollTo({ top: 0 });
  }, [tab]);

  // Warn once if browser storage fills up (usually from many large portraits).
  useEffect(() => {
    if (saveError && !saveErrorNotifiedRef.current) {
      saveErrorNotifiedRef.current = true;
      showToast('Browser storage is full. Delete an unused poster or use smaller images so autosave can continue.', 'error');
    }
    if (!saveError) saveErrorNotifiedRef.current = false;
  }, [saveError, showToast]);

  useEffect(() => {
    if (!exportOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setExportOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setExportOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [exportOpen]);

  useEffect(() => {
    return () => dragCleanupRef.current?.();
  }, []);

  // Keyboard undo/redo when focus is not inside a form field.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || target?.isContentEditable) return;
      const mod = event.ctrlKey || event.metaKey;
      if (!mod) return;
      const key = event.key.toLowerCase();
      if (key === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
      } else if (key === 'y') {
        event.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo]);

  const fitScale = useMemo(() => {
    if (canvasSize.width <= 0 || canvasSize.height <= 0) return 0;
    const padX = compactStage ? 28 : 56;
    const padY = compactStage ? 16 : 24;
    const widthLimit = Math.max(80, canvasSize.width - padX - 10);
    const heightLimit = Math.max(80, canvasSize.height - padY - 10);
    return Math.min(widthLimit / POSTER_WIDTH, heightLimit / POSTER_HEIGHT);
  }, [canvasSize, compactStage]);

  const previewScale = fitScale * zoom;
  const zoomPercent = Math.round(previewScale * 100);
  const shellWidth = Math.max(1, POSTER_WIDTH * previewScale);
  const shellHeight = Math.max(1, POSTER_HEIGHT * previewScale);

  const applyZoom = useCallback((nextZoom: number) => {
    const clamped = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, nextZoom));
    const canvas = canvasRef.current;
    if (canvas) {
      if (canvas.scrollWidth > canvas.clientWidth + 1 && canvas.scrollHeight > canvas.clientHeight + 1) {
        zoomAnchorRef.current = {
          rx: (canvas.scrollLeft + canvas.clientWidth / 2) / canvas.scrollWidth,
          ry: (canvas.scrollTop + canvas.clientHeight / 2) / canvas.scrollHeight,
        };
      } else {
        // Coming from fit: zoom toward the heart of the poster (portrait + name).
        zoomAnchorRef.current = { rx: 0.5, ry: 0.5 };
      }
    }
    setZoom(clamped);
  }, [canvasRef]);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (zoom <= 1.001) {
      canvas.scrollTo({ left: 0, top: 0 });
      zoomAnchorRef.current = null;
      return;
    }
    const anchor = zoomAnchorRef.current;
    if (!anchor) return;
    const left = anchor.rx * canvas.scrollWidth - canvas.clientWidth / 2;
    const top = anchor.ry * canvas.scrollHeight - canvas.clientHeight / 2;
    canvas.scrollTo({ left: Math.max(0, left), top: Math.max(0, top) });
    zoomAnchorRef.current = null;
  }, [zoom, previewScale, canvasRef]);

  const fitToWindow = () => {
    zoomAnchorRef.current = null;
    setZoom(1);
  };

  const viewActualSize = () => {
    if (fitScale <= 0) return;
    applyZoom(1 / fitScale);
  };

  const templateInfo = TEMPLATES[poster.template];

  const activeSampleId = SAMPLE_CONTENT.find((sample) => {
    const keys = Object.keys(sample.content) as Array<keyof SampleContent['content']>;
    return keys.every((key) => sample.content[key] === poster[key]);
  })?.id;

  const setTextField = (key: keyof SampleContent['content'], value: string) => {
    update({ [key]: value } as Partial<PosterState>, `field-${key}`, true);
  };

  const applySample = (sample: SampleContent) => {
    update({ ...sample.content }, `sample-${sample.id}`, false);
    showToast(`Loaded the “${sample.label}” sample text. Press Undo to restore your previous wording.`, 'info');
  };

  const handleTemplate = (template: TemplateId) => {
    update({ template }, 'template', false);
  };

  const handleOrnament = (ornament: OrnamentLevel) => {
    update({ ornament }, 'ornament', false);
  };

  const handleReset = () => {
    reset();
    zoomAnchorRef.current = null;
    setZoom(1);
    setTab('content');
    showToast(`“${activeInstance.name}” was reset to the original sample. Undo is available if you change your mind.`, 'info');
  };

  /* --------------------------- poster instances -------------------------- */

  const openInstance = (id: string) => {
    if (renamingId) commitRename();
    zoomAnchorRef.current = null;
    setZoom(1);
    switchInstance(id);
    setTab('content');
    setView('editor');
    setRenamingId(null);
  };

  const goLibrary = () => {
    if (renamingId) commitRename();
    setExportOpen(false);
    setView('library');
  };

  const goEditor = () => {
    setView('editor');
  };

  const startRename = (id: string) => {
    const instance = instances.find((item) => item.id === id);
    if (!instance) return;
    skipRenameCommitRef.current = false;
    setRenamingId(id);
    setRenameDraft(instance.name);
  };

  const commitRename = () => {
    if (skipRenameCommitRef.current) {
      skipRenameCommitRef.current = false;
      return;
    }
    if (!renamingId) return;
    const name = renameDraft.trim();
    if (name) renameInstance(renamingId, name);
    setRenamingId(null);
  };

  const cancelRename = () => {
    skipRenameCommitRef.current = true;
    setRenamingId(null);
    setRenameDraft('');
  };

  const handleNewInstance = () => {
    const created = addInstance();
    if (!created) {
      showToast(`You can keep up to ${MAX_INSTANCES} posters in one workspace. Delete an unused poster first.`, 'error');
      return;
    }
    zoomAnchorRef.current = null;
    setZoom(1);
    setTab('content');
    setView('editor');
    showToast(`Created “${created.name}” — it has its own text, style, portrait and fonts.`, 'success');
  };

  const handleDuplicateInstance = (sourceId?: string) => {
    const created = duplicateInstance(sourceId);
    if (!created) {
      showToast(`You can keep up to ${MAX_INSTANCES} posters in one workspace. Delete an unused poster first.`, 'error');
      return;
    }
    zoomAnchorRef.current = null;
    setZoom(1);
    showToast(`Duplicated as “${created.name}”. It is now your current poster.`, 'success');
  };

  const handleDeleteInstance = (id: string = activeId) => {
    if (instances.length <= 1) return;
    const target = instances.find((instance) => instance.id === id);
    if (!target) return;
    const confirmed = window.confirm(
      `Delete “${target.name}”? Its text, styling, portrait and logo will be removed from this workspace.`,
    );
    if (!confirmed) return;
    deleteInstance(id);
    zoomAnchorRef.current = null;
    setZoom(1);
    setRenamingId(null);
    showToast(`Deleted “${target.name}”.`, 'info');
  };

  /* ----------------------------- photo drag ----------------------------- */

  const handlePhotoPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (poster.photoZoom <= 1.01) {
      setTab('photo');
      showToast('Zoom the portrait in first, then drag it to fine-tune the crop.', 'info');
      return;
    }
    event.preventDefault();
    dragCleanupRef.current?.();
    const target = event.currentTarget;
    const rect = target.getBoundingClientRect();
    const startX = event.clientX;
    const startY = event.clientY;
    const originX = poster.photoX;
    const originY = poster.photoY;

    const onMove = (moveEvent: PointerEvent) => {
      const nextX = originX - ((moveEvent.clientX - startX) / Math.max(rect.width, 1)) * 100;
      const nextY = originY - ((moveEvent.clientY - startY) / Math.max(rect.height, 1)) * 100;
      update({ photoX: nextX, photoY: nextY }, 'photo-drag', true);
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', cleanup);
      window.removeEventListener('pointercancel', cleanup);
      dragCleanupRef.current = null;
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', cleanup);
    window.addEventListener('pointercancel', cleanup);
    dragCleanupRef.current = cleanup;
  };

  /* ------------------------------ uploads ------------------------------- */

  const handlePhotoFile = async (file: File | null | undefined) => {
    if (!file || photoBusy) return;
    setPhotoBusy(true);
    try {
      const dataUrl = await preparePortrait(file);
      update({ photo: dataUrl, photoZoom: 1.06, photoX: 0, photoY: 0 }, 'photo', false);
      showToast('Portrait added. Zoom in and drag on the poster to fine-tune the crop.', 'success');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not open that image.', 'error');
    } finally {
      setPhotoBusy(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const handlePhotoDrop = (event: DragEvent<HTMLButtonElement>) => {
    event.preventDefault();
    setDragOver(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void handlePhotoFile(file);
  };

  const handleLogoFile = async (file: File | null | undefined) => {
    if (!file || logoBusy) return;
    setLogoBusy(true);
    try {
      const dataUrl = await prepareLogo(file);
      update({ logo: dataUrl, showLogo: true }, 'logo', false);
      showToast('Logo added at the foot of the poster.', 'success');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not open that logo.', 'error');
    } finally {
      setLogoBusy(false);
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  /* ------------------------------ export -------------------------------- */

  const handleExport = async (scale: ExportScale) => {
    if (exporting) return;
    setExportOpen(false);
    setExporting(true);
    try {
      const node = exportNodeRef.current;
      if (!node) throw new Error('Poster is not ready yet.');
      const dataUrl = await renderPosterToPng(node, scale);
      const date = new Date().toISOString().slice(0, 10);
      const slug = activeInstance.name
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 32);
      downloadDataUrl(dataUrl, `chounpor-${poster.template}${slug ? `-${slug}` : ''}-${date}-${scale}x.png`);
      showToast(`Poster exported at ${POSTER_WIDTH * scale} × ${POSTER_HEIGHT * scale} px. Check your downloads.`, 'success');
    } catch (error) {
      console.error('Export failed', error);
      showToast('Export failed. Please try a lower resolution or a smaller photo.', 'error');
    } finally {
      setExporting(false);
    }
  };

  /* ------------------------------- render ------------------------------- */

  const saveLabel = saveError ? 'Storage full' : savedAt ? 'Saved' : 'Autosave on';

  return (
    <div className="app">
      <header className="topbar">
        <button type="button" className="brand brand--button" onClick={goLibrary} title="Back to poster library">
          <BrandMark className="brand__mark" />
          <span className="brand__text">
            <span className="brand__name">CHOUN POR</span>
            <span className="brand__sub">
              <span className="brand__khmer" lang="km">
                ជូនពរ
              </span>
              <span aria-hidden="true">·</span> Khmer Wishing Studio
            </span>
          </span>
        </button>

        <nav className="topbar__nav" aria-label="Pages">
          <button
            type="button"
            className={view === 'library' ? 'is-active' : ''}
            aria-current={view === 'library' ? 'page' : undefined}
            onClick={goLibrary}
          >
            <Layers size={14} />
            Posters
            <span className="nav-count">{instances.length}</span>
          </button>
          <button
            type="button"
            className={view === 'editor' ? 'is-active' : ''}
            aria-current={view === 'editor' ? 'page' : undefined}
            onClick={goEditor}
          >
            <Type size={14} />
            Editor
          </button>
        </nav>

        <div className="topbar__actions">
          {view === 'editor' ? (
            <>
          <button type="button" className="icon-btn" onClick={undo} disabled={!canUndo} title="Undo (Ctrl+Z)" aria-label="Undo">
            <Undo2 size={17} />
          </button>
          <button type="button" className="icon-btn" onClick={redo} disabled={!canRedo} title="Redo (Ctrl+Shift+Z)" aria-label="Redo">
            <Redo2 size={17} />
          </button>

          <span className={`save-state ${saveError ? 'is-error' : ''}`} title="Your work is saved in this browser">
            {saveError ? <CircleAlert size={13} /> : <CircleCheck size={13} />}
            {saveLabel}
          </span>

          <button type="button" className="btn btn--ghost" onClick={handleReset} title="Reset the whole project">
            <RotateCcw size={15} />
            Reset
          </button>

          <div className="export" ref={exportMenuRef}>
            <button
              type="button"
              className="btn btn--primary export__main"
              onClick={() => void handleExport(exportScale)}
              disabled={exporting}
            >
              {exporting ? <Loader2 size={16} className="spin" /> : <Download size={16} />}
              {exporting ? 'Rendering…' : 'Export PNG'}
              {!exporting ? <span className="export__badge">{exportScale}×</span> : null}
            </button>
            <button
              type="button"
              className="export__caret"
              aria-label="Choose export resolution"
              aria-haspopup="menu"
              aria-expanded={exportOpen}
              onClick={() => setExportOpen((open) => !open)}
              disabled={exporting}
            >
              <ChevronDown size={15} />
            </button>

            {exportOpen ? (
              <div className="export__menu" role="menu" aria-label="Export resolution">
                <div className="export__menu-title">Export resolution</div>
                {RESOLUTIONS.map((option) => (
                  <button
                    key={option.scale}
                    type="button"
                    role="menuitemradio"
                    aria-checked={exportScale === option.scale}
                    className={`export-option ${exportScale === option.scale ? 'is-active' : ''}`}
                    onClick={() => {
                      setExportScale(option.scale);
                      void handleExport(option.scale);
                    }}
                  >
                    <span className="export-option__radio">
                      <Check size={11} strokeWidth={3} />
                    </span>
                    <span className="export-option__body">
                      <strong>
                        {option.label} · {option.scale}×
                      </strong>
                      <span>
                        {option.dims} — {option.hint}
                      </span>
                    </span>
                    {option.tag ? <span className="export-option__tag">{option.tag}</span> : null}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
            </>
          ) : (
            <span className={`save-state ${saveError ? 'is-error' : ''}`} title="Your posters are saved in this browser">
              {saveError ? <CircleAlert size={13} /> : <CircleCheck size={13} />}
              {saveLabel}
            </span>
          )}
        </div>
      </header>

      {view === 'library' ? (
        <PosterLibrary
          instances={instances}
          activeId={activeId}
          renamingId={renamingId}
          renameDraft={renameDraft}
          onRenameDraft={setRenameDraft}
          onStartRename={startRename}
          onCommitRename={commitRename}
          onCancelRename={cancelRename}
          onOpen={openInstance}
          onDuplicate={handleDuplicateInstance}
          onDelete={handleDeleteInstance}
          onNew={handleNewInstance}
        />
      ) : (
      <div className="workspace">
        <header className="workspace__bar">
          <div className="workspace__identity">
            <button type="button" className="back-link" onClick={goLibrary}>
              <ArrowLeft size={14} />
              All posters
            </button>
            <span className="workspace__divider" aria-hidden="true" />
            <span className="editor-bar__name" title={activeInstance.name}>
              {activeInstance.name}
            </span>
          </div>

          <div className="tabs" role="tablist" aria-label="Poster editor">
            {TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                className={`tab ${tab === item.id ? 'is-active' : ''}`}
                onClick={() => setTab(item.id)}
              >
                {item.icon}
                {item.label}
                {item.id === 'style' ? <span className="tab__count">{Object.keys(TEMPLATES).length}</span> : null}
              </button>
            ))}
          </div>

          <div className="workspace__theme">
            <span className="workspace__theme-dot" style={{ background: templateInfo.swatches[0] }} />
            {templateInfo.name}
          </div>
        </header>

        <aside className="panel">
          <div className="panel__context">
            <div>
              <h2>{TAB_DETAILS[tab].title}</h2>
              <span lang="km">{TAB_DETAILS[tab].khmer}</span>
            </div>
          </div>

          <div className="panel__body" ref={panelBodyRef}>
            {tab === 'content' ? (
              <>
                <Section title="Quick start" khmer="គំរូសារ" className="section--quick">
                  <p className="section__hint">Choose a traditional message, then make it your own.</p>
                  <div className="sample-row">
                    {SAMPLE_CONTENT.map((sample) => (
                      <button
                        key={sample.id}
                        type="button"
                        className={`sample-chip ${activeSampleId === sample.id ? 'is-active' : ''}`}
                        onClick={() => applySample(sample)}
                        aria-pressed={activeSampleId === sample.id}
                      >
                        <span className="sample-chip__copy">
                          <strong>{sample.label}</strong>
                          <span lang="km">{sample.khmerLabel}</span>
                        </span>
                        {activeSampleId === sample.id ? <Check size={14} strokeWidth={2.5} /> : null}
                      </button>
                    ))}
                  </div>
                </Section>

                <Section title="Message" khmer="ខ្លឹមសារ">
                  <p className="section__hint">Edit each line below. Press Enter to add a line break.</p>

                  <div className="message-fields">
                  <Field
                    label="Opening line"
                    khmer="បន្ទាត់បើក"
                    meta={<span>{poster.kicker.length} characters</span>}
                  >
                    <textarea
                      className="textarea"
                      lang="km"
                      rows={2}
                      value={poster.kicker}
                      onChange={(event) => setTextField('kicker', event.target.value)}
                      placeholder="សារលិខិតអបអរសាទរ"
                    />
                  </Field>

                  <Field
                    label="Occasion / headline"
                    khmer="ឱកាស / ចំណងជើង"
                    meta={
                      <>
                        <AutoFitNote />
                        <span>{poster.headline.length}</span>
                      </>
                    }
                  >
                    <textarea
                      className="textarea"
                      lang="km"
                      rows={2}
                      value={poster.headline}
                      onChange={(event) => setTextField('headline', event.target.value)}
                      placeholder="ក្នុងឱកាស…"
                    />
                  </Field>

                  <Field
                    label="Addressed to"
                    khmer="ជូនចំពោះ"
                    meta={<span>Optional · leave blank to hide</span>}
                  >
                    <textarea
                      className="textarea"
                      lang="km"
                      rows={2}
                      aria-label="Addressed to"
                      value={poster.salutation}
                      onChange={(event) => setTextField('salutation', event.target.value)}
                      placeholder="សូមគោរពជូនចំពោះ"
                    />
                  </Field>

                  <Field
                    label="Honoree name"
                    khmer="ឈ្មោះបុគ្គលគោរព"
                    meta={<span>{poster.name.length} characters</span>}
                  >
                    <textarea
                      className="textarea"
                      lang="km"
                      rows={2}
                      value={poster.name}
                      onChange={(event) => setTextField('name', event.target.value)}
                      placeholder="ឯកឧត្តម / លោក / លោកស្រី…"
                    />
                  </Field>

                  <Field
                    label="Title or position"
                    khmer="តំណែង"
                    meta={<span>{poster.role.length} characters</span>}
                  >
                    <textarea
                      className="textarea"
                      lang="km"
                      rows={2}
                      value={poster.role}
                      onChange={(event) => setTextField('role', event.target.value)}
                      placeholder="នាយកប្រតិបត្តិ នៃ…"
                    />
                  </Field>

                  <Field
                    label="Wishing message"
                    khmer="សារជូនពរ"
                    meta={
                      <>
                        <AutoFitNote />
                        <span>{poster.message.length} characters</span>
                      </>
                    }
                  >
                    <textarea
                      className="textarea textarea--tall"
                      lang="km"
                      rows={4}
                      value={poster.message}
                      onChange={(event) => setTextField('message', event.target.value)}
                      placeholder="យើងខ្ញុំទាំងអស់គ្នា សូមបួងសួង…"
                    />
                  </Field>

                  <Field
                    label="Sign-off / footer"
                    khmer="ហត្ថលេខា"
                    meta={<span>{poster.footer.length} characters</span>}
                  >
                    <textarea
                      className="textarea"
                      lang="km"
                      rows={2}
                      value={poster.footer}
                      onChange={(event) => setTextField('footer', event.target.value)}
                      placeholder="គណៈកម្មាធិការរៀបចំពិធី"
                    />
                  </Field>
                  </div>
                </Section>
              </>
            ) : null}

            {tab === 'style' ? (
              <>
                <Section title="Layout" khmer="ប្លង់">
                  <div className="template-grid layout-grid" role="radiogroup" aria-label="Text and portrait layout">
                    {(Object.keys(LAYOUTS) as LayoutId[]).map((id) => (
                      <button
                        key={id}
                        type="button"
                        role="radio"
                        aria-checked={poster.layout === id}
                        className={`template-card ${poster.layout === id ? 'is-active' : ''}`}
                        onClick={() => update({ layout: id }, 'layout', false)}
                      >
                        <TemplateThumb id={LAYOUTS[id].preview} />
                        <span className="template-card__name">{LAYOUTS[id].name}</span>
                      </button>
                    ))}
                  </div>
                </Section>

                <Section title="Decorative style" khmer="រចនាបថ">
                  <p className="section__hint">Choose a signature palette and background motif. Every style works with all four layouts.</p>
                  <div className="template-grid" role="radiogroup" aria-label="Decorative style">
                    {(Object.keys(TEMPLATES) as TemplateId[]).map((id) => {
                      const item = TEMPLATES[id];
                      const active = poster.template === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          className={`template-card ${active ? 'is-active' : ''}`}
                          onClick={() => handleTemplate(id)}
                        >
                          {active ? (
                            <span className="template-card__check">
                              <Check size={13} strokeWidth={3} />
                            </span>
                          ) : null}
                          <TemplateThumb id={id} />
                          <span className="template-card__name">{item.name}</span>
                          <span className="template-card__khmer" lang="km">
                            {item.khmerName}
                          </span>
                          <span className="template-card__tag">{item.tagline}</span>
                        </button>
                      );
                    })}
                  </div>
                </Section>

                <Section title="Ornament detail" khmer="កម្រិតក្បាច់">
                  <div className="seg" role="radiogroup" aria-label="Ornament detail">
                    {(Object.keys(ORNAMENT_LEVELS) as OrnamentLevel[]).map((level) => (
                      <button
                        key={level}
                        type="button"
                        role="radio"
                        aria-checked={poster.ornament === level}
                        className={`seg__btn ${poster.ornament === level ? 'is-active' : ''}`}
                        onClick={() => handleOrnament(level)}
                      >
                        {ORNAMENT_LEVELS[level].name}
                      </button>
                    ))}
                  </div>
                </Section>

                <Section title="Depth & shadow" khmer="ស្រមោល">
                  <div className="slider-row">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={Math.round(poster.shadowStrength * 100)}
                      aria-label="Drop shadow strength"
                      onChange={(event) => update({ shadowStrength: Number(event.target.value) / 100 }, 'shadow-strength', true)}
                    />
                    <span className="slider-row__value">{Math.round(poster.shadowStrength * 100)}%</span>
                  </div>
                  <div className="range-labels">
                    <span>No added shadow</span>
                    <span>Deep</span>
                  </div>
                  <div style={{ marginTop: 14 }}>
                    <ToggleRow
                      title="Text shadow"
                      hint="A tight shadow for lettering; uses the strength above."
                      checked={poster.textShadow}
                      onChange={() => update({ textShadow: !poster.textShadow }, 'text-shadow', false)}
                    />
                  </div>
                </Section>

                <Section title="Khmer typeface" khmer="ពុម្ពអក្សរខ្មែរ">
                  <div className="font-select-grid">
                    <label className="font-select">
                      <span className="font-select__label">
                        <span>Display face</span>
                        <span className="kh" lang="km">
                          ឈ្មោះ
                        </span>
                      </span>
                      <span className="select-wrap">
                        <select
                          className="select"
                          aria-label="Display font"
                          value={poster.displayFont}
                          onChange={(event) =>
                            update({ displayFont: event.target.value as DisplayFontId }, 'font-display', false)
                          }
                        >
                          {DISPLAY_FONTS.map((font) => (
                            <option key={font.id} value={font.id} title={`${font.name} — ${font.note}`}>
                              {font.name}
                            </option>
                          ))}
                        </select>
                        <ChevronDown size={14} aria-hidden="true" />
                      </span>
                    </label>
                    <label className="font-select">
                      <span className="font-select__label">
                        <span>Reading face</span>
                        <span className="kh" lang="km">
                          អត្ថបទ
                        </span>
                      </span>
                      <span className="select-wrap">
                        <select
                          className="select"
                          aria-label="Body font"
                          value={poster.bodyFont}
                          onChange={(event) =>
                            update({ bodyFont: event.target.value as BodyFontId }, 'font-body', false)
                          }
                        >
                          {BODY_FONTS.map((font) => (
                            <option key={font.id} value={font.id} title={`${font.name} — ${font.note}`}>
                              {font.name}
                            </option>
                          ))}
                        </select>
                        <ChevronDown size={14} aria-hidden="true" />
                      </span>
                    </label>
                  </div>

                  <div
                    className="font-preview"
                    data-display={poster.displayFont}
                    data-body={poster.bodyFont}
                    aria-live="polite"
                  >
                    <span className="font-preview__tag">Type preview</span>
                    <span className="font-preview__display" lang="km">
                      សួស្តីឆ្នាំថ្មី
                    </span>
                    <span className="font-preview__body" lang="km">
                      សូមជូនពរសុខភាពល្អ សុភមង្គល និងជោគជ័យគ្រប់ប្រការ។
                    </span>
                  </div>
                </Section>

                <Section title="Typography" khmer="អក្សរ">
                  <div className="compact-setting">
                    <label htmlFor="overall-text-size">Overall size</label>
                    <div className="slider-row">
                      <input
                        id="overall-text-size"
                        type="range"
                        min={88}
                        max={114}
                        step={1}
                        value={Math.round(poster.textScale * 100)}
                        onChange={(event) => update({ textScale: Number(event.target.value) / 100 }, 'text-scale', true)}
                      />
                      <output className="slider-row__value">{Math.round(poster.textScale * 100)}%</output>
                    </div>
                  </div>

                  <div className="typography-reset">
                    <span>Text elements</span>
                    <button
                      type="button"
                      className="text-link"
                      onClick={() => update({ textSizes: { ...DEFAULT_TEXT_SIZES } }, 'text-sizes-reset', false)}
                    >
                      <RotateCcw size={12} />
                      Reset
                    </button>
                  </div>
                  <div className="text-size-controls">
                    {TEXT_ROLE_OPTIONS.map((role) => {
                      const value = Math.round((poster.textSizes?.[role.id] ?? 1) * 100);
                      const setSize = (percent: number) => update(
                        { textSizes: { ...poster.textSizes, [role.id]: Math.min(1.6, Math.max(0.6, percent / 100)) } },
                        `text-size-${role.id}`,
                        true,
                      );
                      return (
                        <div className="text-size-control" key={role.id}>
                          <label className="text-size-control__label" htmlFor={`text-size-${role.id}`}>
                            {role.label}
                          </label>
                          <div className="text-size-stepper">
                            <button
                              type="button"
                              className="icon-btn icon-btn--tiny"
                              aria-label={`Decrease ${role.label} size`}
                              disabled={value <= 60}
                              onClick={() => setSize(value - 5)}
                            >
                              <Minus size={13} />
                            </button>
                            <input
                              id={`text-size-${role.id}`}
                              type="range"
                              min={60}
                              max={160}
                              step={5}
                              value={value}
                              aria-label={`${role.label} relative size`}
                              onChange={(event) => setSize(Number(event.target.value))}
                            />
                            <button
                              type="button"
                              className="icon-btn icon-btn--tiny"
                              aria-label={`Increase ${role.label} size`}
                              disabled={value >= 160}
                              onClick={() => setSize(value + 5)}
                            >
                              <Plus size={13} />
                            </button>
                            <output>{value}%</output>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Section>

                <Section title="Spacing" khmer="ចន្ទៃអក្សរ">
                  <div className="spacing-controls">
                    <div className="compact-setting">
                      <label htmlFor="block-gap">Block gap</label>
                      <div className="slider-row">
                        <input
                          id="block-gap"
                          type="range" min={0} max={48} step={1} value={poster.blockGap}
                          onChange={(event) => update({ blockGap: Number(event.target.value) }, 'block-gap', true)}
                        />
                        <output className="slider-row__value">{poster.blockGap}px</output>
                      </div>
                    </div>
                    <div className="compact-setting">
                      <label htmlFor="recipient-gap">Recipient gap</label>
                      <div className="slider-row">
                        <input
                          id="recipient-gap"
                          type="range" min={0} max={32} step={1} value={poster.recipientGap}
                          onChange={(event) => update({ recipientGap: Number(event.target.value) }, 'recipient-gap', true)}
                        />
                        <output className="slider-row__value">{poster.recipientGap}px</output>
                      </div>
                    </div>
                    <div className="compact-setting">
                      <label htmlFor="line-height">Line height</label>
                      <div className="slider-row">
                        <input
                          id="line-height"
                          type="range" min={1.5} max={2.2} step={0.05} value={poster.lineHeight}
                          onChange={(event) => update({ lineHeight: Number(event.target.value) }, 'line-height', true)}
                        />
                        <output className="slider-row__value">{poster.lineHeight.toFixed(2)}</output>
                      </div>
                    </div>
                  </div>
                </Section>
              </>
            ) : null}

            {tab === 'photo' ? (
              <>
                <Section title="Portrait" khmer="រូបថត">
                  <input
                    ref={photoInputRef}
                    className="visually-hidden"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/svg+xml"
                    tabIndex={-1}
                    aria-hidden="true"
                    onChange={(event) => void handlePhotoFile(event.target.files?.[0])}
                  />
                  <button
                    type="button"
                    className={`dropzone ${dragOver ? 'is-dragging' : ''}`}
                    onClick={() => photoInputRef.current?.click()}
                    onDragOver={(event) => {
                      event.preventDefault();
                      setDragOver(true);
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={handlePhotoDrop}
                  >
                    <span className="dropzone__avatar">
                      <img src={poster.photo} alt="" draggable={false} />
                    </span>
                    <span className="dropzone__title">
                      {photoBusy ? <Loader2 size={15} className="spin" /> : <Upload size={15} />}
                      {photoBusy
                        ? 'Preparing portrait…'
                        : poster.photo === SAMPLE_PHOTO
                          ? 'Upload your portrait'
                          : 'Replace portrait'}
                    </span>
                    <span className="dropzone__hint">Drag &amp; drop or click · JPG, PNG, WebP up to 12 MB</span>
                    {poster.photo === SAMPLE_PHOTO ? (
                      <span className="dropzone__sample">Showing the illustrated sample portrait</span>
                    ) : null}
                  </button>

                  {poster.photo !== SAMPLE_PHOTO ? (
                    <div className="inline-actions">
                      <span className="section__hint" style={{ margin: 0 }}>
                        Custom portrait in use
                      </span>
                      <button
                        type="button"
                        className="text-link"
                        onClick={() => {
                          update({ photo: SAMPLE_PHOTO, photoZoom: 1.08, photoX: 0, photoY: 0 }, 'photo-reset', false);
                          showToast('Restored the sample portrait illustration.', 'info');
                        }}
                      >
                        Use sample illustration
                      </button>
                    </div>
                  ) : null}

                  <div className="photo-tools">
                    <div className="photo-tools__head">
                      <strong>Portrait size</strong>
                      <button
                        type="button"
                        className="icon-btn icon-btn--tiny"
                        title="Reset portrait size"
                        aria-label="Reset portrait size"
                        onClick={() => update({ portraitSize: 1 }, 'portrait-size-reset', false)}
                      >
                        <RotateCcw size={14} />
                      </button>
                    </div>
                    <div className="slider-row">
                      <input
                        type="range"
                        min={60}
                        max={115}
                        step={1}
                        value={Math.round(poster.portraitSize * 100)}
                        aria-label="Portrait size"
                        onChange={(event) => update({ portraitSize: Number(event.target.value) / 100 }, 'portrait-size', true)}
                      />
                      <span className="slider-row__value">{Math.round(poster.portraitSize * 100)}%</span>
                    </div>
                    <p className="seg-hint">Resize the portrait and its frame. Text below adjusts to the available space.</p>
                  </div>

                  <div className="photo-tools">
                    <div className="photo-tools__head">
                      <strong>Photo zoom &amp; position</strong>
                      <button
                        type="button"
                        className="icon-btn icon-btn--tiny"
                        title="Reset zoom and position"
                        aria-label="Reset zoom and position"
                        onClick={() => update({ photoZoom: 1.08, photoX: 0, photoY: 0 }, 'photo-framing-reset', false)}
                      >
                        <RotateCcw size={14} />
                      </button>
                    </div>
                    <div className="slider-row">
                      <input
                        type="range"
                        min={100}
                        max={240}
                        step={1}
                        value={Math.round(poster.photoZoom * 100)}
                        aria-label="Portrait zoom"
                        onChange={(event) => update({ photoZoom: Number(event.target.value) / 100 }, 'photo-zoom', true)}
                      />
                      <span className="slider-row__value">{Math.round(poster.photoZoom * 100)}%</span>
                    </div>
                    <div className="range-labels">
                      <span>Fit</span>
                      <span>Close-up</span>
                    </div>
                    <p className="section__hint">
                      <strong>Drag the portrait</strong> directly on the poster to reposition it. Zoom in for more room
                      to move.
                    </p>
                  </div>
                </Section>

                <Section title="Seal or logo" khmer="ត្រា / និមិត្តសញ្ញា">
                  <div className="logo-box">
                    <div className="logo-box__preview">
                      {poster.logo ? <img src={poster.logo} alt="" draggable={false} /> : <DefaultSeal variant="emerald" />}
                    </div>
                    <div className="logo-box__copy">
                      <strong>{poster.logo ? 'Custom logo' : 'Default committee seal'}</strong>
                      <span>
                        {poster.logo
                          ? 'A custom logo replaces the default seal.'
                          : 'A lotus seal with Khmer lettering, drawn for this studio.'}
                      </span>
                      <div className="logo-box__actions">
                        <input
                          ref={logoInputRef}
                          className="visually-hidden"
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          tabIndex={-1}
                          aria-hidden="true"
                          onChange={(event) => void handleLogoFile(event.target.files?.[0])}
                        />
                        <button
                          type="button"
                          className="text-link"
                          disabled={logoBusy}
                          onClick={() => logoInputRef.current?.click()}
                        >
                          {logoBusy ? 'Preparing…' : poster.logo ? 'Replace logo' : 'Upload logo'}
                        </button>
                        {poster.logo ? (
                          <button
                            type="button"
                            className="text-link"
                            onClick={() => {
                              update({ logo: null }, 'logo-remove', false);
                              showToast('Restored the default committee seal.', 'info');
                            }}
                          >
                            Remove logo
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div style={{ marginTop: 12 }}>
                    <ToggleRow
                      title="Show seal or logo"
                      hint="Turn off for a clean sign-off."
                      checked={poster.showLogo}
                      onChange={() => update({ showLogo: !poster.showLogo }, 'show-logo', false)}
                    />
                  </div>
                </Section>

                <div className="privacy-note">
                  <ShieldCheck size={15} />
                  <span>
                    Your portrait, logo and text stay in this browser. Nothing is uploaded to a server, and your work
                    is saved automatically on this device.
                  </span>
                </div>
              </>
            ) : null}
          </div>

          <div className="panel__foot">
            <Sparkles size={14} />
            <span>Changes save automatically. Press <kbd>Ctrl</kbd> + <kbd>Z</kbd> to undo.</span>
          </div>
        </aside>

        <main className="stage">
          <div className="stage__bar">
            <div className="stage__title">
              <span className="dot" />
              <span>Live preview</span>
              <span className="sep">/</span>
              <strong className="stage__name">{activeInstance.name}</strong>
              <span className="stage__template">· {templateInfo.name}</span>
            </div>
            <div className="zoom" aria-label="Preview zoom">
              <button
                type="button"
                className="zoom__step"
                onClick={() => applyZoom(zoom / 1.2)}
                disabled={zoom <= ZOOM_MIN + 0.001}
                aria-label="Zoom out"
                title="Zoom out"
              >
                <Minus size={14} />
              </button>
              <span className="zoom__value" aria-live="polite" title="Preview scale on screen">
                {zoomPercent}%
              </span>
              <button
                type="button"
                className="zoom__step"
                onClick={() => applyZoom(zoom * 1.2)}
                disabled={zoom >= ZOOM_MAX - 0.001}
                aria-label="Zoom in"
                title="Zoom in"
              >
                <Plus size={14} />
              </button>
              <span className="zoom__divider" aria-hidden="true" />
              <button
                type="button"
                className={`zoom__fit ${Math.abs(zoom - 1) < 0.01 ? 'is-active' : ''}`}
                onClick={fitToWindow}
                title="Fit the whole poster in the window"
              >
                Fit
              </button>
              <button
                type="button"
                className={`zoom__fit zoom__actual ${Math.abs(previewScale - 1) < 0.015 ? 'is-active' : ''}`}
                onClick={viewActualSize}
                title="View at actual size (100%) to inspect Khmer lettering"
              >
                1:1
              </button>
            </div>
          </div>

          <div className="stage__canvas" ref={canvasRef}>
            <div className="poster-viewport">
              <div
                className="poster-shell"
                style={{
                  width: `${shellWidth}px`,
                  height: `${shellHeight}px`,
                  visibility: previewScale > 0 ? 'visible' : 'hidden',
                }}
              >
                <div className="poster-scale" style={{ transform: `scale(${previewScale})` }}>
                  <PosterRenderer
                    poster={poster}
                    logoUrl={poster.logo}
                    interactive
                    onPhotoPointerDown={handlePhotoPointerDown}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="stage__foot">
            <span className="stage__tip">
              <Move size={13} />
              {zoom > 1.001
                ? 'Zoomed in — scroll to pan, or press Fit to see the whole poster'
                : poster.photoZoom > 1.01
                  ? 'Drag the portrait on the poster to reposition it'
                  : 'Zoom the portrait in to drag and reposition it'}
            </span>
            <span className="stage__spec">
              <span>1080 × 1620 px</span>
              <span className="dot" />
              <span>2:3 portrait</span>
              <span className="dot" />
              <span>PNG up to 3×</span>
            </span>
          </div>
        </main>
      </div>
      )}

      {/* Full-size, unscaled copy used for PNG export */}
      <div className="export-holder" aria-hidden="true">
        <div className="export-poster" ref={exportNodeRef}>
          <PosterRenderer poster={poster} logoUrl={poster.logo} />
        </div>
      </div>

      {toast ? (
        <div className={`toast ${toast.kind === 'error' ? 'is-error' : ''}`} role="status" aria-live="polite">
          {toast.kind === 'error' ? (
            <CircleAlert size={17} />
          ) : toast.kind === 'info' ? (
            <Info size={17} />
          ) : (
            <CircleCheck size={17} />
          )}
          <span>{toast.message}</span>
        </div>
      ) : null}
    </div>
  );
}
