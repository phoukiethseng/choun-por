import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookUser,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CircleAlert,
  CircleCheck,
  Clapperboard,
  Download,
  FileText,
  Film,
  Image as ImageIcon,
  Info,
  LayoutGrid,
  LayoutTemplate,
  MessageSquareText,
  Loader2,
  Minus,
  Move,
  Palette,
  Pause,
  PenLine,
  Play,
  Plus,
  RotateCcw,
  Settings,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Redo2,
  Upload,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import {
  ARTBOARDS,
  ARTBOARD_IDS,
  BODY_FONTS,
  BORDERS,
  ORNAMENT_IDS,
  FRAME_IDS,
  decorationGeometry,
  resolvedBorderInset,
  resolvedOrnamentMargin,
  DEFAULT_STATE,
  DEFAULT_TEXT_SIZES,
  DISPLAY_FONTS,
  LAYOUTS,
  MAX_RECIPIENTS,
  MAX_SIGNOFFS,
  MOTIONS,
  MOTION_IDS,
  PATTERNS,
  PATTERN_IDS,
  PORTRAIT_DECORS,
  PORTRAIT_SHAPES,
  PORTRAIT_SHAPE_IDS,
  compatiblePortraitDecors,
  decorativeStylePatch,
  defaultPortraitDecorForShape,
  isPortraitDecorCompatible,
  recipeStylePatch,
  SAMPLE_CONTENT,
  SAMPLE_PHOTO,
  TEMPLATES,
  TEXT_ROLE_OPTIONS,
  formatHonoreeName,
  formatRecipientName,
  orderBlocks,
  type ArtboardFormat,
  type BodyFontId,
  type BorderId,
  type DisplayFontId,
  type FrameBorderId,
  type LayoutId,
  type MotionId,
  type PatternId,
  type PortraitDecorId,
  type PortraitShapeId,
  type PosterState,
  type Recipe,
  type Recipient,
  type SampleContent,
  type SignOff,
  type TemplateId,
  type TextOrderId,
  type TextRole,
} from '../../data/presets';
import {
  MAX_INSTANCES,
  createWorkspaceBackup,
  useAutoSave,
  useElementSize,
  useMediaQuery,
  usePosterWorkspace,
} from '../../hooks/usePosterWorkspace';
import {
  canvasToBlob,
  renderPosterToCanvas,
} from '../../lib/exportPoster';
import { saveBlob, isAndroid, isDesktop, toggleDesktopMaximize } from '../../platform';
import { WindowControls } from '../../components/WindowControls';
import { AppVersion } from '../../components/AppVersion';
import { AppSettingsPage, type AppSettingsSection } from '../../components/AppSettingsPage';
import { useAppUpdates } from '../../hooks/useAppUpdates';
import { getGifExportSpec, renderPosterToGif } from '../../lib/exportGif';
import {
  BLEED_OPTIONS,
  PRINT_SIZES,
  renderPosterToPdf,
  type BleedMm,
  type PrintSizeId,
} from '../../lib/exportPdf';
import { useI18n } from '../../lib/i18n';
import { prepareLogo, preparePortrait } from '../../lib/images';
import {
  BrandMark,
  DefaultSeal,
  EmeraldWreath,
  KbachCorner,
  LotusPedestal,
  OrnamentCorner,
  PortraitCrown,
  PortraitLaurel,
  PortraitSunburst,
  isOrnamentFamily,
} from '../../poster/Ornaments';
import { PosterRenderer } from '../../poster/PosterRenderer';
import { TemplateThumb } from '../../components/TemplateThumb';
import { PosterLibrary } from '../../components/PosterLibrary';
import { PlaybillRail } from '../../components/PlaybillRail';
import { BatchDialog } from '../../components/BatchDialog';
import { SignOffDialog } from '../../components/SignOffDialog';
import { InfoManagementPage, type InfoSection } from '../../components/InfoManagementPage';
import { QuickStartDialog } from '../../components/QuickStartDialog';
import { Select } from '../../components/Select';
import { TitleSelect } from '../../components/TitleSelect';

type TabId = 'content' | 'style' | 'photo';
type ContentGroupId = 'occasion' | 'recipient' | 'message';
type StyleGroupId = 'canvas' | 'layout' | 'decoration' | 'typography';
type PortraitGroupId = 'photo' | 'logo';
type ViewId = 'library' | 'editor' | 'info' | 'settings';
type ToastKind = 'success' | 'error' | 'info';
type PendingDelete =
  | { kind: 'signoff'; item: SignOff; index: number }
  | { kind: 'recipient'; item: Recipient; index: number };
type ExportScale = 1 | 2 | 3;
type ImageFormat = 'png' | 'jpeg' | 'webp' | 'gif';
type ExportFormat = ImageFormat | 'pdf';
type SheetState = 'collapsed' | 'half' | 'full';

function defaultSheetState(): SheetState {
  return typeof window !== 'undefined' && window.innerHeight < 560 ? 'collapsed' : 'half';
}

function defaultOpenSheetState(): Exclude<SheetState, 'collapsed'> {
  return typeof window !== 'undefined' && window.innerHeight < 560 ? 'full' : 'half';
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface ToastState {
  id: number;
  message: string;
  kind: ToastKind;
}

const RESOLUTIONS: Array<{
  scale: ExportScale;
  label: string;
  hint: string;
  tag?: string;
}> = [
  { scale: 1, label: 'Standard', hint: 'Fast sharing for chats & stories' },
  { scale: 2, label: 'High', hint: 'Crisp for social feeds & A4 print', tag: 'Recommended' },
  { scale: 3, label: 'Ultra', hint: 'Large-format printing' },
];

const IMAGE_FORMATS: Array<{ id: ImageFormat; label: string }> = [
  { id: 'png', label: 'PNG' },
  { id: 'jpeg', label: 'JPG' },
  { id: 'webp', label: 'WebP' },
  { id: 'gif', label: 'GIF' },
];

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 4;
const PLAY_MOTION_KEY = 'chounpor-wishing-studio:play-motion';

function readPlayMotionPreference() {
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!isDesktop && typeof window !== 'undefined') {
    try {
      const stored = window.localStorage.getItem(PLAY_MOTION_KEY);
      if (stored === 'true' || stored === 'false') return stored === 'true';
    } catch {
      // ignore blocked storage
    }
  }
  return !reduced;
}

const TABS: Array<{ id: TabId; label: string; icon: ReactNode }> = [
  { id: 'content', label: 'Content', icon: <Type size={15} /> },
  { id: 'style', label: 'Style', icon: <Palette size={15} /> },
  { id: 'photo', label: 'Portrait', icon: <ImageIcon size={15} /> },
];

interface ControlGroupDefinition<T extends string> {
  id: T;
  title: string;
  khmer: string;
  hint: string;
  icon: ReactNode;
  count?: number;
  countUnit?: 'fields' | 'sections';
}

const CONTENT_GROUPS: Array<ControlGroupDefinition<ContentGroupId>> = [
  {
    id: 'occasion',
    title: 'Occasion & opening',
    khmer: 'ព្រឹត្តិការណ៍ និងបន្ទាត់បើក',
    hint: 'Set the opening line and headline.',
    icon: <Sparkles size={17} />,
    count: 2,
    countUnit: 'fields',
  },
  {
    id: 'recipient',
    title: 'Recipient',
    khmer: 'អ្នកទទួល',
    hint: 'Address the honoree and add their title.',
    icon: <UserRound size={17} />,
    count: 3,
    countUnit: 'fields',
  },
  {
    id: 'message',
    title: 'Wishes & sign-off',
    khmer: 'សារជូនពរ និងសារបញ្ចប់',
    hint: 'Write the main message and manage sign-off versions.',
    icon: <MessageSquareText size={17} />,
    count: 2,
    countUnit: 'fields',
  },
];

const STYLE_GROUPS: Array<ControlGroupDefinition<StyleGroupId>> = [
  {
    id: 'canvas',
    title: 'Format & motion',
    khmer: 'ទម្រង់ និងចលនា',
    hint: 'Choose the output canvas and preview motion.',
    icon: <Smartphone size={17} />,
    count: 2,
    countUnit: 'sections',
  },
  {
    id: 'layout',
    title: 'Layout & spacing',
    khmer: 'ប្លង់ និងចន្លោះ',
    hint: 'Arrange the composition and fine-tune breathing room.',
    icon: <LayoutTemplate size={17} />,
    count: 4,
    countUnit: 'sections',
  },
  {
    id: 'decoration',
    title: 'Theme & decoration',
    khmer: 'រចនាបថ និងក្បាច់',
    hint: 'Set the palette, patterns, borders and depth.',
    icon: <Palette size={17} />,
    count: 5,
    countUnit: 'sections',
  },
  {
    id: 'typography',
    title: 'Typography',
    khmer: 'អក្សរ',
    hint: 'Choose Khmer typefaces and text sizing.',
    icon: <Type size={17} />,
    count: 2,
    countUnit: 'sections',
  },
];

const PORTRAIT_GROUPS: Array<ControlGroupDefinition<PortraitGroupId>> = [
  {
    id: 'photo',
    title: 'Portrait photo',
    khmer: 'រូបថត',
    hint: 'Upload, size and position the portrait.',
    icon: <ImageIcon size={17} />,
  },
  {
    id: 'logo',
    title: 'Seal or logo',
    khmer: 'ត្រា ឬនិមិត្តសញ្ញា',
    hint: 'Choose the mark at the foot of the poster.',
    icon: <ShieldCheck size={17} />,
  },
];

function Section({
  title,
  khmer,
  hint,
  children,
  className = '',
  hidden = false,
  hideHead = false,
}: {
  title: string;
  khmer: string;
  hint?: string;
  children: ReactNode;
  className?: string;
  hidden?: boolean;
  hideHead?: boolean;
}) {
  const { t, isKm } = useI18n();
  // Hidden control groups are not mounted at all. Keeping every section in the
  // DOM (even with `hidden`) made each keystroke reconcile hundreds of unused
  // controls and inflated the tree to ~900 nodes.
  if (hidden) return null;
  return (
    <section className={`section ${className}`.trim()}>
      {!hideHead ? (
        <div className="section__head">
          <h2 className="section__title">
            {isKm ? khmer : t(title)}
            {hint ? (
              <span className="section__hint-tip" title={hint} aria-label={hint} role="img" tabIndex={0}>
                <Info size={13} aria-hidden="true" />
              </span>
            ) : null}
          </h2>
          <span className="section__khmer" lang={isKm ? 'en' : 'km'}>
            {isKm ? title : khmer}
          </span>
        </div>
      ) : null}
      {children}
    </section>
  );
}

function PortraitDecorThumb({ id }: { id: PortraitDecorId }) {
  if (id === 'none') return <span className="ornament-picker__plain" />;
  const className = `portrait-decor-thumb portrait-decor-thumb--${id}`;
  if (id === 'pedestal') return <LotusPedestal className={className} />;
  if (id === 'wreath') return <EmeraldWreath className={className} />;
  if (id === 'sunburst') return <PortraitSunburst className={className} />;
  if (id === 'laurel') return <PortraitLaurel className={className} />;
  return <PortraitCrown className={className} />;
}

function ControlGroupTabs<T extends string>({
  groups,
  active,
  onChange,
  label,
  children,
}: {
  groups: Array<ControlGroupDefinition<T>>;
  active: T;
  onChange: (id: T) => void;
  label: string;
  children?: ReactNode;
}) {
  const { t, isKm } = useI18n();
  const [closing, setClosing] = useState<T | null>(null);
  const closingChildrenRef = useRef<ReactNode>(null);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
  }, []);

  const handleSelect = (id: T) => {
    if (id === active) return;
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    closingChildrenRef.current = children;
    setClosing(active);
    onChange(id);
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      setClosing(null);
      closingChildrenRef.current = null;
    }, 200);
  };

  return (
    <div className="control-groups" role="tablist" aria-label={label} aria-orientation="vertical">
      {groups.map((group) => {
        const selected = active === group.id;
        const collapsing = closing === group.id;
        const activeLike = selected || collapsing;
        const panelChildren = selected ? children : collapsing ? closingChildrenRef.current : null;
        return (
          <div
            key={group.id}
            role="presentation"
            className={`control-group-item ${activeLike ? 'is-active' : ''} ${collapsing ? 'is-collapsing' : ''}`}
          >
            <button
              type="button"
              role="tab"
              id={`control-tab-${group.id}`}
              aria-selected={selected}
              aria-controls={selected ? `control-panel-${group.id}` : undefined}
              className={`control-group ${activeLike ? 'is-active' : ''}`}
              onClick={() => handleSelect(group.id)}
            >
              <span className="control-group__icon">{group.icon}</span>
              <span className="control-group__copy">
                <strong>{isKm ? group.khmer : t(group.title)}</strong>
                <small lang={isKm ? 'en' : 'km'}>{isKm ? group.title : group.khmer}</small>
              </span>
              {group.count !== undefined ? (
                <span className="control-group__count">
                  {t(`{count} ${group.countUnit ?? 'sections'}`, { count: group.count })}
                </span>
              ) : null}
              <ChevronRight size={15} aria-hidden="true" />
            </button>
            {activeLike && panelChildren ? (
              <div className="control-group-nested">
                <div className="control-group-nested__inner">{panelChildren}</div>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function Field({
  label,
  khmer,
  children,
  meta,
  group = false,
}: {
  label: string;
  khmer: string;
  children: ReactNode;
  meta?: ReactNode;
  group?: boolean;
}) {
  const { t, isKm } = useI18n();
  const Root = group ? 'div' : 'label';
  return (
    <Root className="field">
      <span className="field__label">
        <span>{isKm ? khmer : t(label)}</span>
        <span className={isKm ? 'field__label-en' : 'kh'} lang={isKm ? 'en' : 'km'}>
          {isKm ? label : khmer}
        </span>
      </span>
      {children}
      {meta ? <span className="field__meta">{meta}</span> : null}
    </Root>
  );
}

function RangeField({ label, khmer, value, min, max, step = 1, unit = '', onChange, onReset }: {
  label: string; khmer: string; value: number; min: number; max: number; step?: number; unit?: string;
  onChange: (value: number) => void;
  onReset?: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className="field">
      <label className="field__label" htmlFor={`decoration-${label.replaceAll(' ', '-')}`}>
        <span>{t(label)}</span><span className="kh" lang="km">{khmer}</span>
      </label>
      <div className="slider-row">
        <input id={`decoration-${label.replaceAll(' ', '-')}`} type="range" min={min} max={max} step={step}
          value={value} aria-label={t(label)} onChange={(event) => onChange(Number(event.target.value))} />
        <output className="slider-row__value">{Number.isInteger(value) ? value : value.toFixed(2)}{unit}</output>
        {onReset ? (
          <button
            type="button"
            className="icon-btn icon-btn--tiny"
            title={t('Reset')}
            aria-label={`${t('Reset')} ${t(label)}`}
            onClick={onReset}
          >
            <RotateCcw size={13} />
          </button>
        ) : null}
      </div>
    </div>
  );
}

function AutoFitNote() {
  const { t } = useI18n();
  return (
    <span className="auto">
      <Sparkles size={11} /> {t('Auto-fits the layout')}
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

export function DesktopStudio() {
  const { t, isKm } = useI18n();
  const {
    instances,
    signoffs,
    recipients,
    activeId,
    activeInstance,
    poster,
    hydrated,
    update,
    undo,
    redo,
    reset,
    canUndo,
    canRedo,
    addInstance,
    duplicateInstances,
    deleteInstances,
    renameInstance,
    switchInstance,
    importWorkspace,
    addSignoff,
    updateSignoff,
    deleteSignoff,
    addRecipient,
    updateRecipient,
    deleteRecipient,
  } = usePosterWorkspace();
  const { savedAt, saveError, saving } = useAutoSave(instances, activeId, signoffs, recipients, hydrated);

  const [view, setView] = useState<ViewId>(() => {
    if (typeof window === 'undefined') return 'library';
    const hash = window.location.hash.replace('#', '');
    return hash === 'editor' || hash === 'info' || hash === 'settings' ? hash : 'library';
  });
  const [settingsSection, setSettingsSection] = useState<AppSettingsSection>('general');
  const previousView = useRef<Exclude<ViewId, 'settings'>>('library');
  const updates = useAppUpdates();
  const [tab, setTab] = useState<TabId>('content');
  const [contentGroup, setContentGroup] = useState<ContentGroupId>('occasion');
  const [styleGroup, setStyleGroup] = useState<StyleGroupId>('canvas');
  const [portraitGroup, setPortraitGroup] = useState<PortraitGroupId>('photo');
  const [sheetState, setSheetState] = useState<SheetState>(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 980px)').matches
      ? 'collapsed'
      : defaultSheetState(),
  );
  const [sheetDragHeight, setSheetDragHeight] = useState<number | null>(null);
  const [sheetDragging, setSheetDragging] = useState(false);
  const [sheetHeights, setSheetHeights] = useState({ peek: 78, half: 400, full: 720 });
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [zoom, setZoom] = useState(1);
  const [exportScale, setExportScale] = useState<ExportScale>(2);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('png');
  const [lastImageFormat, setLastImageFormat] = useState<ImageFormat>('png');
  const [pdfSizeId, setPdfSizeId] = useState<PrintSizeId>('a4');
  const [pdfBleed, setPdfBleed] = useState<BleedMm>(3);
  const [pdfCropMarks, setPdfCropMarks] = useState(true);
  const [exportOpen, setExportOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [gifProgress, setGifProgress] = useState<{ current: number; total: number } | null>(null);
  const [quickStartOpen, setQuickStartOpen] = useState(false);
  const [batchOpen, setBatchOpen] = useState(false);
  const [signOffOpen, setSignOffOpen] = useState(false);
  const [infoSection, setInfoSection] = useState<InfoSection>('signoffs');
  const [playMotionDefault, setPlayMotionDefault] = useState(readPlayMotionPreference);
  const [motionPlaying, setMotionPlaying] = useState(playMotionDefault);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);

  useEffect(() => {
    if (!isDesktop) return;
    let active = true;
    void (async () => {
      try {
        const { loadSettingDesktop } = await import('../../platform/desktop');
        const stored = await loadSettingDesktop(PLAY_MOTION_KEY);
        if (active && (stored === 'true' || stored === 'false')) {
          const enabled = stored === 'true';
          setPlayMotionDefault(enabled);
          setMotionPlaying(enabled);
        }
      } catch {
        // Fall back to the reduced-motion default when the desktop setting is unavailable.
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const updatePlayMotionDefault = useCallback((enabled: boolean) => {
    setPlayMotionDefault(enabled);
    setMotionPlaying(enabled);
    if (isDesktop) {
      void import('../../platform/desktop')
        .then(({ saveSettingDesktop }) => saveSettingDesktop(PLAY_MOTION_KEY, String(enabled)))
        .catch(() => {});
      return;
    }
    try {
      window.localStorage.setItem(PLAY_MOTION_KEY, String(enabled));
    } catch {
      // ignore blocked storage
    }
  }, []);

  useEffect(() => {
    const modalOpen = Boolean(pendingDelete) || quickStartOpen || batchOpen || signOffOpen;
    if (!modalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && pendingDelete) setPendingDelete(null);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [pendingDelete, quickStartOpen, batchOpen, signOffOpen]);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [logoBusy, setLogoBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [exportMounted, setExportMounted] = useState(false);
  const [pageVisible, setPageVisible] = useState(() => typeof document === 'undefined' || !document.hidden);

  useEffect(() => {
    const onVisibilityChange = () => setPageVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  const { ref: canvasRef, size: canvasSize } = useElementSize<HTMLDivElement>(view);
  const compactStage = useMediaQuery('(max-width: 980px)');
  const shortViewport = useMediaQuery('(max-height: 520px)');
  const exportNodeRef = useRef<HTMLDivElement | null>(null);
  const exportWaitersRef = useRef<Array<(node: HTMLDivElement) => void>>([]);
  const gifCancelRef = useRef<AbortController | null>(null);
  const zoomAnchorRef = useRef<{ rx: number; ry: number; offsetX?: number; offsetY?: number } | null>(null);
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const zoomAnimRef = useRef<number | null>(null);
  const zoomFrameRef = useRef<number | null>(null);
  const pendingZoomRef = useRef<{ zoom: number; clientX: number; clientY: number } | null>(null);
  const posterRef = useRef(poster);
  posterRef.current = poster;
  const exportMenuRef = useRef<HTMLDivElement | null>(null);
  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);
  const panelHeaderRef = useRef<HTMLDivElement | null>(null);
  const lastOpenSheetRef = useRef<Exclude<SheetState, 'collapsed'>>(defaultOpenSheetState());
  const suppressSheetClickRef = useRef(false);
  const dragCleanupRef = useRef<(() => void) | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const panelBodyRef = useRef<HTMLDivElement | null>(null);
  const skipRenameCommitRef = useRef(false);
  const saveErrorNotifiedRef = useRef(false);

  // Measure the mobile bottom sheet snap points from the real workspace and
  // header heights so collapsed always shows the tabs and full fills the stage.
  useLayoutEffect(() => {
    if (!compactStage || view !== 'editor') return;
    const workspace = workspaceRef.current;
    const header = panelHeaderRef.current;
    if (!workspace || !header) return;
    const measure = () => {
      const full = Math.max(1, workspace.clientHeight);
      const panel = panelRef.current;
      const safeBottom = panel ? parseFloat(getComputedStyle(panel).paddingBottom) || 0 : 0;
      const peek = Math.min(full, Math.max(56, header.offsetHeight + 1 + safeBottom));
      const half = Math.min(full, Math.max(peek, Math.round(full * 0.55)));
      setSheetHeights((previous) =>
        previous.peek === peek && previous.half === half && previous.full === full
          ? previous
          : { peek, half, full },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(workspace);
    observer.observe(header);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [compactStage, view]);

  useEffect(() => {
    if (sheetState !== 'collapsed') lastOpenSheetRef.current = sheetState;
  }, [sheetState]);

  const currentSheetHeight =
    sheetDragHeight ??
    (sheetState === 'collapsed' ? sheetHeights[lastOpenSheetRef.current] : sheetHeights[sheetState]);

  const handleSheetToggle = () => {
    if (sheetState === 'collapsed') {
      setSheetState(lastOpenSheetRef.current);
    } else {
      lastOpenSheetRef.current = sheetState;
      setSheetState('collapsed');
    }
  };

  const handleSheetClick = () => {
    if (suppressSheetClickRef.current) {
      suppressSheetClickRef.current = false;
      return;
    }
    handleSheetToggle();
  };

  const handleSheetPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!compactStage || event.button !== 0 || !panelRef.current) return;
    const startY = event.clientY;
    const startHeight = panelRef.current.getBoundingClientRect().height;
    const minHeight = sheetHeights.peek;
    const maxHeight = sheetHeights.full;
    let currentHeight = startHeight;
    let moved = false;
    suppressSheetClickRef.current = false;
    setSheetDragging(true);
    setSheetDragHeight(startHeight);

    const onMove = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== event.pointerId) return;
      const delta = startY - moveEvent.clientY;
      if (!moved && Math.abs(delta) > 4) moved = true;
      if (!moved) return;
      currentHeight = Math.min(maxHeight, Math.max(minHeight, startHeight + delta));
      setSheetDragHeight(currentHeight);
    };

    const finish = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      setSheetDragging(false);
      setSheetDragHeight(null);
      if (!moved) return;
      suppressSheetClickRef.current = true;
      const candidates: Array<{ state: SheetState; height: number }> = [
        { state: 'collapsed', height: sheetHeights.peek },
        { state: 'half', height: sheetHeights.half },
        { state: 'full', height: sheetHeights.full },
      ];
      let nearest = candidates[0];
      for (const candidate of candidates) {
        if (Math.abs(candidate.height - currentHeight) < Math.abs(nearest.height - currentHeight)) {
          nearest = candidate;
        }
      }
      setSheetState(nearest.state);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
  };

  const showToast = useCallback((message: string, kind: ToastKind = 'success') => {
    setToast({ id: Date.now(), message, kind });
  }, []);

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

  // PWA install prompt (Chromium-based browsers). The button only appears when offered.
  useEffect(() => {
    if (isAndroid || isDesktop) return;
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstallPrompt(null);
      showToast(t('App installed. You can open Choun Por from your home screen.'), 'success');
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, [showToast, t]);

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') setInstallPrompt(null);
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Mobile pages scroll the document, so each new view or poster should start
  // at its top instead of inheriting the previous page's scroll offset.
  useEffect(() => {
    if (!compactStage) return;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [view, activeId, compactStage]);

  // Each editor tab starts from the top of its own controls. The panel body is
  // its own scroll container on both desktop and the mobile bottom sheet.
  useEffect(() => {
    panelBodyRef.current?.scrollTo({ top: 0 });
  }, [tab]);

  // Warn once if browser storage fills up (usually from many large portraits).
  useEffect(() => {
    if (saveError && !saveErrorNotifiedRef.current) {
      saveErrorNotifiedRef.current = true;
      showToast(
        t('Browser storage is full. Delete an unused poster or use smaller images so autosave can continue.'),
        'error',
      );
    }
    if (!saveError) saveErrorNotifiedRef.current = false;
  }, [saveError, showToast, t]);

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

  const artboard = ARTBOARDS[poster.format] ?? ARTBOARDS.print;
  const gifSpec = useMemo(
    () => getGifExportSpec(poster),
    [poster.format, poster.motion, poster.motionSpeed],
  );
  const gifDurationLabel = `${(gifSpec.durationMs / 1000).toFixed(1).replace(/\.0$/, '')}s`;

  const fitScale = useMemo(() => {
    if (canvasSize.width <= 0 || canvasSize.height <= 0) return 0;
    const padX = compactStage ? 28 : 56;
    // In portrait collapsed mode the compact zoom pill floats above the
    // poster, so reserve a little vertical breathing room for it.
    const reserveTop = compactStage && sheetState === 'collapsed' && !shortViewport;
    const padY = compactStage ? (reserveTop ? 92 : 16) : 24;
    const widthLimit = Math.max(80, canvasSize.width - padX - 10);
    const heightLimit = Math.max(80, canvasSize.height - padY - 10);
    return Math.min(widthLimit / artboard.width, heightLimit / artboard.height);
  }, [canvasSize, compactStage, sheetState, shortViewport, artboard.width, artboard.height]);

  const previewScale = fitScale * zoom;
  const zoomPercent = Math.round(previewScale * 100);
  const shellWidth = Math.max(1, artboard.width * previewScale);
  const shellHeight = Math.max(1, artboard.height * previewScale);

  const setAnchoredZoom = useCallback((nextZoom: number, point?: { clientX: number; clientY: number }) => {
    const clamped = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, nextZoom));
    const canvas = canvasRef.current;
    if (canvas) {
      if (point) {
        const rect = canvas.getBoundingClientRect();
        const offsetX = Math.min(Math.max(point.clientX - rect.left, 0), canvas.clientWidth);
        const offsetY = Math.min(Math.max(point.clientY - rect.top, 0), canvas.clientHeight);
        zoomAnchorRef.current = {
          rx: (canvas.scrollLeft + offsetX) / Math.max(canvas.scrollWidth, 1),
          ry: (canvas.scrollTop + offsetY) / Math.max(canvas.scrollHeight, 1),
          offsetX,
          offsetY,
        };
      } else if (canvas.scrollWidth > canvas.clientWidth + 1 && canvas.scrollHeight > canvas.clientHeight + 1) {
        zoomAnchorRef.current = {
          rx: (canvas.scrollLeft + canvas.clientWidth / 2) / canvas.scrollWidth,
          ry: (canvas.scrollTop + canvas.clientHeight / 2) / canvas.scrollHeight,
        };
      } else {
        // Coming from fit: zoom toward the heart of the poster (portrait + name).
        zoomAnchorRef.current = { rx: 0.5, ry: 0.5 };
      }
    }
    zoomRef.current = clamped;
    setZoom(clamped);
  }, [canvasRef]);

  const stopZoomMotion = useCallback(() => {
    if (zoomAnimRef.current !== null) {
      window.cancelAnimationFrame(zoomAnimRef.current);
      zoomAnimRef.current = null;
    }
    if (zoomFrameRef.current !== null) {
      window.cancelAnimationFrame(zoomFrameRef.current);
      zoomFrameRef.current = null;
    }
    pendingZoomRef.current = null;
  }, []);

  useEffect(() => () => stopZoomMotion(), [stopZoomMotion]);

  const resetZoom = useCallback(() => {
    stopZoomMotion();
    zoomRef.current = 1;
    setZoom(1);
  }, [stopZoomMotion]);

  const applyZoom = useCallback((nextZoom: number) => {
    stopZoomMotion();
    const target = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, nextZoom));
    const start = zoomRef.current;
    if (Math.abs(target - start) < 0.0005) {
      setAnchoredZoom(target);
      return;
    }
    const duration = 180;
    let startedAt: number | null = null;
    const step = (now: number) => {
      if (startedAt === null) startedAt = now;
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnchoredZoom(start + (target - start) * eased);
      if (progress < 1) {
        zoomAnimRef.current = window.requestAnimationFrame(step);
      } else {
        zoomAnimRef.current = null;
        setAnchoredZoom(target);
      }
    };
    zoomAnimRef.current = window.requestAnimationFrame(step);
  }, [setAnchoredZoom, stopZoomMotion]);

  const zoomAtPoint = useCallback((nextZoom: number, clientX: number, clientY: number) => {
    if (zoomAnimRef.current !== null) {
      window.cancelAnimationFrame(zoomAnimRef.current);
      zoomAnimRef.current = null;
    }
    const clamped = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, nextZoom));
    zoomRef.current = clamped;
    pendingZoomRef.current = { zoom: clamped, clientX, clientY };
    if (zoomFrameRef.current !== null) return;
    zoomFrameRef.current = window.requestAnimationFrame(() => {
      zoomFrameRef.current = null;
      const pending = pendingZoomRef.current;
      pendingZoomRef.current = null;
      if (!pending) return;
      setAnchoredZoom(pending.zoom, { clientX: pending.clientX, clientY: pending.clientY });
    });
  }, [setAnchoredZoom]);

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
    const offsetX = anchor.offsetX ?? canvas.clientWidth / 2;
    const offsetY = anchor.offsetY ?? canvas.clientHeight / 2;
    const left = anchor.rx * canvas.scrollWidth - offsetX;
    const top = anchor.ry * canvas.scrollHeight - offsetY;
    canvas.scrollTo({ left: Math.max(0, left), top: Math.max(0, top) });
    zoomAnchorRef.current = null;
  }, [zoom, previewScale, canvasRef]);

  // Trackpad pinch (ctrl + wheel), touch pinch and Safari gesture events all
  // zoom around the pointer so the artwork stays under the fingers.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      const factor = Math.exp(-event.deltaY * 0.01);
      zoomAtPoint(zoomRef.current * factor, event.clientX, event.clientY);
    };

    const touchDistance = (a: Touch, b: Touch) =>
      Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    const touchMidpoint = (a: Touch, b: Touch) => ({
      x: (a.clientX + b.clientX) / 2,
      y: (a.clientY + b.clientY) / 2,
    });
    let pinch: { startDistance: number; startZoom: number } | null = null;

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 2) return;
      event.preventDefault();
      dragCleanupRef.current?.();
      const [a, b] = [event.touches[0], event.touches[1]];
      pinch = {
        startDistance: Math.max(touchDistance(a, b), 1),
        startZoom: zoomRef.current,
      };
    };
    const onTouchMove = (event: TouchEvent) => {
      if (!pinch || event.touches.length !== 2) return;
      event.preventDefault();
      const [a, b] = [event.touches[0], event.touches[1]];
      const ratio = touchDistance(a, b) / pinch.startDistance;
      const mid = touchMidpoint(a, b);
      zoomAtPoint(pinch.startZoom * ratio, mid.x, mid.y);
    };
    const onTouchEnd = (event: TouchEvent) => {
      if (event.touches.length < 2) pinch = null;
    };

    type GestureLikeEvent = Event & { scale?: number; clientX?: number; clientY?: number };
    let gestureStartZoom = zoomRef.current;
    const onGestureStart = (event: Event) => {
      event.preventDefault();
      gestureStartZoom = zoomRef.current;
    };
    const onGestureChange = (event: Event) => {
      event.preventDefault();
      const gesture = event as GestureLikeEvent;
      if (typeof gesture.scale !== 'number') return;
      zoomAtPoint(gestureStartZoom * gesture.scale, gesture.clientX ?? 0, gesture.clientY ?? 0);
    };
    const onGestureEnd = (event: Event) => {
      event.preventDefault();
    };

    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('touchstart', onTouchStart, { passive: false });
    canvas.addEventListener('touchmove', onTouchMove, { passive: false });
    canvas.addEventListener('touchend', onTouchEnd);
    canvas.addEventListener('touchcancel', onTouchEnd);
    canvas.addEventListener('gesturestart', onGestureStart, { passive: false });
    canvas.addEventListener('gesturechange', onGestureChange, { passive: false });
    canvas.addEventListener('gestureend', onGestureEnd, { passive: false });
    return () => {
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchmove', onTouchMove);
      canvas.removeEventListener('touchend', onTouchEnd);
      canvas.removeEventListener('touchcancel', onTouchEnd);
      canvas.removeEventListener('gesturestart', onGestureStart);
      canvas.removeEventListener('gesturechange', onGestureChange);
      canvas.removeEventListener('gestureend', onGestureEnd);
    };
  }, [canvasRef, zoomAtPoint, view]);

  const fitToWindow = () => {
    applyZoom(1);
  };

  const viewActualSize = () => {
    if (fitScale <= 0) return;
    applyZoom(1 / fitScale);
  };

  const templateInfo = TEMPLATES[poster.template];
  const templateName = isKm ? templateInfo.khmerName : templateInfo.name;
  const nameShowsTemplate = activeInstance.name.toLocaleLowerCase().includes(templateName.toLocaleLowerCase());

  const setTextField = (key: keyof SampleContent['content'], value: string) => {
    update({ [key]: value } as Partial<PosterState>, `field-${key}`, true);
  };

  const activeSavedSignoff = signoffs.find((item) => item.text === poster.footer);

  const handleApplySignoff = (id: string) => {
    const target = signoffs.find((item) => item.id === id);
    if (!target) return;
    update({ footer: target.text }, `signoff-apply-${id}`, false);
  };

  const handleAddSignoff = (): SignOff | null => {
    const created = addSignoff();
    if (!created) {
      showToast(
        t('You can keep up to {max} sign-off messages. Delete an unused message first.', { max: MAX_SIGNOFFS }),
        'error',
      );
      return null;
    }
    return created;
  };

  const handleDeleteSignoff = (item: SignOff, index: number) => {
    setPendingDelete({ kind: 'signoff', item, index });
  };

  const activeSavedRecipient = recipients.find(
    (item) =>
      item.title === poster.title &&
      item.name === poster.name &&
      item.role === poster.role &&
      (!item.photo || item.photo === poster.photo),
  );

  const handleApplyRecipient = (id: string) => {
    const target = recipients.find((item) => item.id === id);
    if (!target) return;
    const patch: Partial<PosterState> = { title: target.title, name: target.name, role: target.role };
    if (target.photo) patch.photo = target.photo;
    update(patch, `recipient-apply-${id}`, false);
  };

  const handleAddRecipient = (): Recipient | null => {
    const created = addRecipient();
    if (!created) {
      showToast(
        t('You can keep up to {max} saved recipients. Delete an unused recipient first.', { max: MAX_RECIPIENTS }),
        'error',
      );
      return null;
    }
    return created;
  };

  const handleDeleteRecipient = (item: Recipient, index: number) => {
    setPendingDelete({ kind: 'recipient', item, index });
  };

  const handleQuickStartApply = (
    sample: SampleContent,
    recipe: Recipe,
    target: 'new' | 'current',
    styleOnly: boolean,
  ) => {
    const style = recipeStylePatch(recipe);
    const patch: Partial<PosterState> = styleOnly ? style : { ...sample.content, ...style };
    if (target === 'new') {
      const created = addInstance(
        { ...DEFAULT_STATE, ...patch },
        styleOnly ? recipe.label : `${sample.label} · ${recipe.label.split('·').pop()?.trim() ?? 'Recipe'}`,
      );
      if (!created) {
        showToast(
          t('You can keep up to {max} posters in one workspace. Delete an unused poster first.', { max: MAX_INSTANCES }),
          'error',
        );
        return;
      }
      zoomAnchorRef.current = null;
      resetZoom();
      setTab('content');
      setSheetState(compactStage ? 'collapsed' : defaultSheetState());
      lastOpenSheetRef.current = defaultOpenSheetState();
      setView('editor');
      showToast(t('Created “{name}” from the “{recipe}” recipe.', { name: created.name, recipe: isKm ? recipe.khmerLabel : recipe.label }), 'success');
    } else {
      update(patch, `recipe-${recipe.id}`, false);
      setTab('content');
      showToast(
        t('Applied the “{recipe}” recipe. Press Undo to restore your previous design.', {
          recipe: isKm ? recipe.khmerLabel : recipe.label,
        }),
        'info',
      );
    }
  };

  const signoffDisplayName = (item: SignOff, index: number) =>
    item.label.trim() || t('Sign-off {n}', { n: index + 1 });
  const recipientDisplayName = (item: Recipient, index: number) =>
    formatRecipientName(item) || t('Recipient {n}', { n: index + 1 });

  const confirmPendingDelete = () => {
    const pending = pendingDelete;
    if (!pending) return;
    setPendingDelete(null);
    if (pending.kind === 'signoff') {
      const name = signoffDisplayName(pending.item, pending.index);
      deleteSignoff(pending.item.id);
      showToast(t('Deleted sign-off message “{name}”.', { name }), 'info');
    } else {
      const name = recipientDisplayName(pending.item, pending.index);
      deleteRecipient(pending.item.id);
      showToast(t('Deleted recipient “{name}”.', { name }), 'info');
    }
  };

  const handleTemplate = (template: TemplateId) => {
    update(decorativeStylePatch(template), 'template', false);
  };

  const handlePattern = (pattern: PatternId) => {
    update({ pattern }, 'pattern', false);
  };

  const handleBorder = (border: FrameBorderId) => {
    update({ border }, 'border', false);
  };

  const moveBlockInGroup = (block: TextOrderId, direction: -1 | 1, groupBlocks: TextOrderId[]) => {
    const inGroup = new Set(groupBlocks);
    const indices: number[] = [];
    poster.textOrder.forEach((id, index) => {
      if (inGroup.has(id)) indices.push(index);
    });
    const position = indices.findIndex((index) => poster.textOrder[index] === block);
    if (position < 0) return;
    const target = position + direction;
    if (target < 0 || target >= indices.length) return;
    const order = [...poster.textOrder];
    const from = indices[position];
    const to = indices[target];
    [order[from], order[to]] = [order[to], order[from]];
    update({ textOrder: order }, 'text-order', false);
  };

  const toggleTextRole = (role: TextRole) => {
    const hidden = poster.hiddenTextRoles ?? [];
    const hiddenTextRoles = hidden.includes(role)
      ? hidden.filter((id) => id !== role)
      : [...hidden, role];
    update({ hiddenTextRoles }, `text-visibility-${role}`, false);
  };

  const handleReset = () => {
    reset();
    zoomAnchorRef.current = null;
    resetZoom();
    setTab('content');
    showToast(
      t('“{name}” was reset to the original sample. Undo is available if you change your mind.', {
        name: activeInstance.name,
      }),
      'info',
    );
  };

  /* --------------------------- poster instances -------------------------- */

  const openInstance = (id: string) => {
    if (renamingId) commitRename();
    zoomAnchorRef.current = null;
    resetZoom();
    switchInstance(id);
    setTab('content');
    setSheetState(compactStage ? 'collapsed' : defaultSheetState());
    lastOpenSheetRef.current = defaultOpenSheetState();
    setView('editor');
    setRenamingId(null);
  };

  const goLibrary = () => {
    if (renamingId) commitRename();
    setExportOpen(false);
    setView('library');
  };

  const goInfo = (section?: InfoSection) => {
    if (renamingId) commitRename();
    setExportOpen(false);
    if (section) setInfoSection(section);
    setView('info');
  };

  const goSettings = (section: AppSettingsSection) => {
    if (view !== 'settings') previousView.current = view;
    if (renamingId) commitRename();
    setExportOpen(false);
    setSettingsSection(section);
    setView('settings');
  };

  const goEditor = () => {
    if (view === 'editor') return;
    openInstance(activeId);
  };

  const openEditorSheet = (id: TabId) => {
    setTab(id);
    setSheetState((previous) => (previous === 'collapsed' ? lastOpenSheetRef.current : previous));
  };

  const closeEditorSheet = () => {
    setSheetState((previous) => {
      if (previous !== 'collapsed') lastOpenSheetRef.current = previous;
      return 'collapsed';
    });
  };

  const handleMobileTool = (id: TabId) => {
    if (sheetState !== 'collapsed' && tab === id) {
      closeEditorSheet();
      return;
    }
    openEditorSheet(id);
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
      showToast(
        t('You can keep up to {max} posters in one workspace. Delete an unused poster first.', { max: MAX_INSTANCES }),
        'error',
      );
      return;
    }
    zoomAnchorRef.current = null;
    resetZoom();
    setTab('content');
    setSheetState(compactStage ? 'collapsed' : defaultSheetState());
    lastOpenSheetRef.current = defaultOpenSheetState();
    setView('editor');
    showToast(t('Created “{name}” — it has its own text, style, portrait and fonts.', { name: created.name }), 'success');
  };

  const handleDuplicateInstances = (ids: string[]) => {
    const { created, skipped } = duplicateInstances(ids);
    if (created.length === 0) {
      showToast(
        t('You can keep up to {max} posters in one workspace. Delete an unused poster first.', { max: MAX_INSTANCES }),
        'error',
      );
      return;
    }
    zoomAnchorRef.current = null;
    resetZoom();
    if (created.length === 1) {
      showToast(t('Duplicated as “{name}”. It is now your current poster.', { name: created[0].name }), 'success');
    } else {
      showToast(
        t('Duplicated {count} posters.{skipped}', {
          count: created.length,
          skipped: skipped > 0 ? ` ${t('{count} skipped because the library is full.', { count: skipped })}` : '',
        }),
        'success',
      );
    }
  };

  const handleDeleteInstances = (ids: string[]) => {
    const targets = instances.filter((instance) => ids.includes(instance.id));
    if (targets.length === 0 || instances.length - targets.length < 1) return;
    deleteInstances(targets.map((instance) => instance.id));
    zoomAnchorRef.current = null;
    resetZoom();
    setRenamingId(null);
    if (targets.length === 1) {
      showToast(t('Deleted “{name}”.', { name: targets[0].name }), 'info');
    } else {
      showToast(t('Deleted {count} posters.', { count: targets.length }), 'info');
    }
  };

  /* ----------------------------- photo drag ----------------------------- */

  const handlePhotoPointerDown = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const current = posterRef.current;
    if (current.photoZoom <= 1.01) {
      setTab('photo');
      setSheetState((previous) => (previous === 'collapsed' ? lastOpenSheetRef.current : previous));
      showToast(t('Zoom the portrait in first, then drag it to fine-tune the crop.'), 'info');
      return;
    }
    event.preventDefault();
    dragCleanupRef.current?.();
    const target = event.currentTarget;
    const rect = target.getBoundingClientRect();
    const startX = event.clientX;
    const startY = event.clientY;
    const originX = current.photoX;
    const originY = current.photoY;

    const onMove = (moveEvent: PointerEvent) => {
      // Translate follows the pointer: dragging right/down moves the portrait right/down.
      const nextX = originX + ((moveEvent.clientX - startX) / Math.max(rect.width, 1)) * 100;
      const nextY = originY + ((moveEvent.clientY - startY) / Math.max(rect.height, 1)) * 100;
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
  }, [showToast, t, update]);

  /* ------------------------------ uploads ------------------------------- */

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
      showToast(t('Logo added at the foot of the poster.'), 'success');
    } catch (error) {
      showToast(error instanceof Error ? error.message : t('Could not open that logo.'), 'error');
    } finally {
      setLogoBusy(false);
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  /* ------------------------------ export -------------------------------- */

  const posterFilenameParts = () => {
    const date = new Date().toISOString().slice(0, 10);
    const slug = activeInstance.name
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32);
    return { date, slug };
  };

  const handleExportImage = async (scale: ExportScale, format: ImageFormat) => {
    if (exporting) return;
    setExportOpen(false);
    setExportFormat(format);
    setLastImageFormat(format);
    setExporting(true);
    try {
      const node = await ensureExportNode();
      const canvas = await renderPosterToCanvas(node, scale);
      const mime = format === 'png' ? 'image/png' : format === 'jpeg' ? 'image/jpeg' : 'image/webp';
      const blob = await canvasToBlob(canvas, mime, format === 'png' ? undefined : 0.92);
      const { date, slug } = posterFilenameParts();
      const ext = format === 'jpeg' ? 'jpg' : format;
      const saved = await saveBlob(
        blob,
        `chounpor-${poster.template}${slug ? `-${slug}` : ''}-${artboard.ratio.replace(':', 'x')}-${date}-${scale}x.${ext}`,
      );
      if (saved.canceled) {
        showToast(t('Export cancelled. Nothing was downloaded.'), 'info');
        return;
      }
      showToast(
        saved.folder
          ? t('Poster exported at {w} × {h} px. Saved to {folder}.', {
              w: artboard.width * scale,
              h: artboard.height * scale,
              folder: saved.folder,
            })
          : t('Poster exported at {w} × {h} px. Check your downloads.', {
              w: artboard.width * scale,
              h: artboard.height * scale,
            }),
        'success',
      );
    } catch (error) {
      console.error('Export failed', error);
      showToast(t('Export failed. Please try a lower resolution or a smaller photo.'), 'error');
    } finally {
      setExportMounted(false);
      setExporting(false);
    }
  };

  const handleExportGif = async () => {
    if (exporting) return;
    if (poster.motion === 'none') {
      showToast(t('Choose a motion style before exporting a GIF.'), 'info');
      return;
    }
    setExportOpen(false);
    setExportFormat('gif');
    setLastImageFormat('gif');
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
      const saved = await saveBlob(
        blob,
        `chounpor-${poster.template}${slug ? `-${slug}` : ''}-${artboard.ratio.replace(':', 'x')}-${date}-${gifDurationLabel}.gif`,
      );
      if (saved.canceled) {
        showToast(t('Export cancelled. Nothing was downloaded.'), 'info');
        return;
      }
      showToast(
        saved.folder
          ? t('Animated GIF exported ({w} × {h}, {duration}). Saved to {folder}.', {
              w: gifSpec.width,
              h: gifSpec.height,
              duration: gifDurationLabel,
              folder: saved.folder,
            })
          : t('Animated GIF exported ({w} × {h}, {duration}). Check your downloads.', {
              w: gifSpec.width,
              h: gifSpec.height,
              duration: gifDurationLabel,
            }),
        'success',
      );
    } catch (error) {
      if (controller.signal.aborted) {
        showToast(t('GIF export cancelled. Nothing was downloaded.'), 'info');
      } else {
        console.error('GIF export failed', error);
        showToast(t('GIF export failed. Please try again in a current browser.'), 'error');
      }
    } finally {
      gifCancelRef.current = null;
      setGifProgress(null);
      setExportMounted(false);
      setExporting(false);
    }
  };

  const handleExportPdf = async () => {
    if (exporting) return;
    setExportOpen(false);
    setExportFormat('pdf');
    setExporting(true);
    try {
      const node = await ensureExportNode();
      const { blob, size, bleedMm } = await renderPosterToPdf(
        node,
        { sizeId: pdfSizeId, bleedMm: pdfBleed, cropMarks: pdfCropMarks },
        `${activeInstance.name} — Choun Por`,
      );
      const { date, slug } = posterFilenameParts();
      const saved = await saveBlob(
        blob,
        `chounpor-${poster.template}${slug ? `-${slug}` : ''}-${date}-${size.id}${bleedMm ? `-bleed${bleedMm}mm` : ''}.pdf`,
      );
      if (saved.canceled) {
        showToast(t('Export cancelled. Nothing was downloaded.'), 'info');
        return;
      }
      showToast(
        saved.folder
          ? t('PDF exported ({size}, {bleed}). Saved to {folder}.', {
              size: size.label,
              bleed: bleedMm > 0 ? `${bleedMm} mm` : t('No bleed'),
              folder: saved.folder,
            })
          : t('PDF exported ({size}, {bleed}). Check your downloads.', {
              size: size.label,
              bleed: bleedMm > 0 ? `${bleedMm} mm` : t('No bleed'),
            }),
        'success',
      );
    } catch (error) {
      console.error('PDF export failed', error);
      showToast(t('Export failed. Please try a lower resolution or a smaller photo.'), 'error');
    } finally {
      setExportMounted(false);
      setExporting(false);
    }
  };

  const handleMainExport = () => {
    if (exportFormat === 'pdf') void handleExportPdf();
    else if (exportFormat === 'gif') void handleExportGif();
    else void handleExportImage(exportScale, exportFormat);
  };

  const imageFormatLabel = (format: ExportFormat) => {
    if (format === 'pdf') return 'PDF';
    if (format === 'jpeg') return 'JPG';
    if (format === 'webp') return 'WebP';
    if (format === 'gif') return 'GIF';
    return 'PNG';
  };

  /* --------------------------- project backup --------------------------- */

  const handleExportProject = async () => {
    try {
      const backup = createWorkspaceBackup(instances, activeId, signoffs, recipients);
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const filename = `chounpor-project-${new Date().toISOString().slice(0, 10)}.json`;
      const saved = await saveBlob(blob, filename);
      if (saved.canceled) {
        showToast(t('Export cancelled. Nothing was downloaded.'), 'info');
        return;
      }
      showToast(t('Project exported as {filename}.', { filename }), 'success');
    } catch (error) {
      console.error('Project export failed', error);
      showToast(t('Export failed. Please try a lower resolution or a smaller photo.'), 'error');
    }
  };

  const handleImportProjectFile = async (file: File | null | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const raw: unknown = JSON.parse(text);
      const result = importWorkspace(raw);
      if (result.invalid) {
        showToast(t('That file is not a Choun Por project backup.'), 'error');
        return;
      }
      if (
        result.added === 0 &&
        result.signoffsAdded === 0 &&
        result.recipientsAdded === 0
      ) {
        showToast(
          t('You can keep up to {max} posters in one workspace. Delete an unused poster first.', { max: MAX_INSTANCES }),
          'error',
        );
        return;
      }
      if (
        result.skipped > 0 ||
        result.signoffsAdded > 0 ||
        result.recipientsAdded > 0
      ) {
        showToast(
          t('Imported {count} poster(s), {signoffs} sign-off message(s) and {recipients} recipient(s). {skipped} skipped because a limit was reached.', {
            count: result.added,
            signoffs: result.signoffsAdded,
            recipients: result.recipientsAdded,
            skipped: result.skipped,
          }),
          'info',
        );
      } else {
        showToast(t('Imported {count} poster(s) from the backup.', { count: result.added }), 'success');
      }
      zoomAnchorRef.current = null;
      resetZoom();
      setRenamingId(null);
      setView('library');
    } catch (error) {
      console.error('Project import failed', error);
      showToast(t('Could not read that backup file.'), 'error');
    } finally {
      if (importInputRef.current) importInputRef.current.value = '';
    }
  };

  /* ------------------------------- render ------------------------------- */

  const saveLabel = saveError
    ? t('Storage full')
    : saving
      ? t('Saving…')
      : savedAt
        ? t('Saved')
        : t('Autosave on');
  // Short, fixed-width badges keep the export button stable across page sizes.
  const pdfSizeShort =
    pdfSizeId === 'photo-10x15'
      ? '10×15'
      : pdfSizeId === 'poster-20x30'
        ? '20×30'
        : pdfSizeId === 'letter'
          ? 'Letter'
          : pdfSizeId.toUpperCase();

  const pendingDeleteCopy = pendingDelete
    ? pendingDelete.kind === 'signoff'
      ? {
          title: t('Delete sign-off message “{name}”?', {
            name: signoffDisplayName(pendingDelete.item, pendingDelete.index),
          }),
        }
      : {
          title: t('Delete recipient “{name}”?', {
            name: recipientDisplayName(pendingDelete.item, pendingDelete.index),
          }),
        }
    : null;

  const handleTopbarDoubleClick = (event: React.MouseEvent<HTMLElement>) => {
    if (!isDesktop) return;
    if ((event.target as HTMLElement).closest('button, a, input, select, textarea, [role="menu"]')) return;
    void toggleDesktopMaximize();
  };

  const editorSaveState = (
    <span
      className={`save-state ${saveError ? 'is-error' : saving ? 'is-saving' : ''}`}
      title={t('Your work is saved in this browser')}
      aria-live="polite"
    >
      {saveError ? <CircleAlert size={13} /> : saving ? <Loader2 size={13} className="spin" /> : <CircleCheck size={13} />}
      {saveLabel}
    </span>
  );

  const saveTime = savedAt && !saving && !saveError
    ? new Intl.DateTimeFormat(isKm ? 'km-KH' : 'en-US', { hour: '2-digit', minute: '2-digit' }).format(savedAt)
    : null;

  const topbarEvidence = (
    <span
      className={`evidence ${saveError ? 'is-error' : saving ? 'is-saving' : ''}`}
      title={t('Your work is saved on this device')}
      aria-live="polite"
    >
      {saveError ? <CircleAlert size={13} /> : saving ? <Loader2 size={13} className="spin" /> : <CircleCheck size={13} />}
      <span className="evidence__label">{saveLabel}</span>
      {saveTime ? <span className="evidence__time"> · {saveTime}</span> : null}
      <span className="evidence__slots"> · {t('{count} of {max} slots', { count: instances.length, max: MAX_INSTANCES })}</span>
    </span>
  );

  const undoRedoButtons = (
    <>
      <button type="button" className="icon-btn" onClick={undo} disabled={!canUndo} title={t('Undo (Ctrl+Z)')} aria-label={t('Undo')}>
        <Undo2 size={17} />
      </button>
      <button type="button" className="icon-btn" onClick={redo} disabled={!canRedo} title={t('Redo (Ctrl+Shift+Z)')} aria-label={t('Redo')}>
        <Redo2 size={17} />
      </button>
    </>
  );

  const exportControl = (
  <div className="export" ref={exportMenuRef}>
    <button
      type="button"
      className="btn btn--primary export__main"
      onClick={handleMainExport}
      disabled={exporting}
      aria-label={
        exportFormat === 'pdf'
          ? t('Export PDF')
          : exportFormat === 'gif'
            ? t('Export GIF')
            : t('Export image')
      }
    >
      {exporting ? (
        <Loader2 size={16} className="spin" />
      ) : exportFormat === 'pdf' ? (
        <FileText size={16} />
      ) : exportFormat === 'gif' ? (
        <Film size={16} />
      ) : (
        <Download size={16} />
      )}
      <span className="export__label">
        {exporting
          ? t('Rendering…')
          : exportFormat === 'pdf'
            ? t('Export PDF')
            : t('Export {format}', { format: imageFormatLabel(exportFormat) })}
      </span>
      <span className="export__short-label">{exporting ? t('Rendering…') : t('Export')}</span>
      {!exporting ? (
        <span className="export__badge">
          {exportFormat === 'pdf' ? pdfSizeShort : exportFormat === 'gif' ? gifDurationLabel : `${exportScale}×`}
        </span>
      ) : null}
    </button>
    <button
      type="button"
      className="export__caret"
      aria-label={t('Choose export resolution')}
      aria-haspopup="menu"
      aria-expanded={exportOpen}
      onClick={() => setExportOpen((open) => !open)}
      disabled={exporting}
    >
      <ChevronDown size={15} />
    </button>

    {compactStage && exportOpen ? (
      <div className="sheet-backdrop export-backdrop" onClick={() => setExportOpen(false)} aria-hidden="true" />
    ) : null}
    {exportOpen ? (
      <div className="export__menu" role="menu" aria-label={t('Export')}>
        <div className="export__sheet-head">
          <span>{t('Export')}</span>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setExportOpen(false)}
            aria-label={t('Close')}
          >
            <X size={17} />
          </button>
        </div>
        <div className="export-group-tabs" role="radiogroup" aria-label={t('Export type')}>
          <button
            type="button"
            role="radio"
            aria-checked={exportFormat !== 'pdf'}
            className={`export-group-tab ${exportFormat !== 'pdf' ? 'is-active' : ''}`}
            onClick={() => setExportFormat(lastImageFormat)}
          >
            <ImageIcon size={15} />
            {t('Image')}
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={exportFormat === 'pdf'}
            className={`export-group-tab ${exportFormat === 'pdf' ? 'is-active' : ''}`}
            onClick={() => setExportFormat('pdf')}
          >
            <FileText size={15} />
            {t('Print · PDF')}
          </button>
        </div>
        {exportFormat !== 'pdf' ? (
          <>
        <div className="export__menu-title">{t('Image')}</div>
        <div className="export-format-tabs" role="radiogroup" aria-label={t('Image format')}>
          {IMAGE_FORMATS.map((item) => {
            const active = exportFormat === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={active}
                className={`export-format-tab ${active ? 'is-active' : ''}`}
                onClick={() => {
                  setExportFormat(item.id);
                  setLastImageFormat(item.id);
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        {exportFormat === 'gif' ? (
          <div className="export-gif">
            <div className="export-gif__spec">
              <span className="export-gif__icon"><Film size={18} /></span>
              <span>
                <strong>{t('Animated GIF')}</strong>
                <small>
                  {gifSpec.width} × {gifSpec.height} px · {gifSpec.fps} fps · {gifDurationLabel}
                </small>
              </span>
            </div>
            <p className="export__menu-hint">
              {poster.motion === 'none'
                ? t('Choose a motion style in Style → Motion before exporting a GIF.')
                : t('Uses the {motion} motion and speed from this poster. Keep this tab open while it renders.', {
                    motion: isKm ? MOTIONS[poster.motion].khmerLabel : MOTIONS[poster.motion].label,
                  })}
            </p>
            <button
              type="button"
              className="btn btn--primary export-gif__button"
              onClick={() => void handleExportGif()}
              disabled={exporting || poster.motion === 'none'}
            >
              {exporting ? <Loader2 size={15} className="spin" /> : <Film size={15} />}
              {exporting ? t('Rendering…') : t('Export GIF')}
            </button>
          </div>
        ) : RESOLUTIONS.map((option) => {
          const imageActive = exportScale === option.scale;
          return (
            <button
              key={option.scale}
              type="button"
              role="menuitemradio"
              aria-checked={imageActive}
              className={`export-option ${imageActive ? 'is-active' : ''}`}
              onClick={() => {
                setExportScale(option.scale);
                const format: ImageFormat = exportFormat;
                void handleExportImage(option.scale, format);
              }}
            >
              <span className="export-option__radio">
                <Check size={11} strokeWidth={3} />
              </span>
              <span className="export-option__body">
                <strong>
                  {t(option.label)} · {option.scale}×
                </strong>
                <span>
                  {artboard.width * option.scale} × {artboard.height * option.scale} px — {t(option.hint)}
                </span>
              </span>
              {option.tag ? <span className="export-option__tag">{t(option.tag)}</span> : null}
            </button>
          );
        })}
          </>
        ) : (
          <>
        <p className="export__menu-hint">{t('Renders at 300 DPI with bleed and optional crop marks.')}</p>
        <div className="export-pdf">
          <div className="export-pdf__row">
            <span>{t('Page size')}</span>
            <Select
              size="sm"
              ariaLabel={t('Page size')}
              value={pdfSizeId}
              onChange={(value) => setPdfSizeId(value as PrintSizeId)}
              options={PRINT_SIZES.map((size) => ({
                value: size.id,
                label: `${size.label} — ${t(size.hintKey)}`,
              }))}
            />
          </div>
          <div className="export-pdf__row">
            <span>{t('Bleed')}</span>
            <Select
              size="sm"
              ariaLabel={t('Bleed')}
              value={String(pdfBleed)}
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
              disabled={pdfBleed === 0}
              onChange={(event) => setPdfCropMarks(event.target.checked)}
            />
            <span>{t('Crop marks')}</span>
          </label>
          <button
            type="button"
            className="btn btn--primary export-pdf__button"
            onClick={() => void handleExportPdf()}
            disabled={exporting}
          >
            {exporting ? <Loader2 size={15} className="spin" /> : <FileText size={15} />}
            {exporting ? t('Rendering…') : t('Export PDF')}
          </button>
        </div>
          </>
        )}
        {signoffs.length > 1 ? (
          <>
            <div className="export__menu-divider" />
            <button
              type="button"
              className="export-batch-link"
              onClick={() => {
                setExportOpen(false);
                setSignOffOpen(true);
              }}
            >
              <PenLine size={15} />
              <span>
                <strong>{t('Export sign-off versions…')}</strong>
                <em>{t('One poster, {count} sign-off versions', { count: signoffs.length })}</em>
              </span>
            </button>
          </>
        ) : null}
        <div className="export__menu-divider" />
        <button
          type="button"
          className="export-batch-link"
          onClick={() => {
            setExportOpen(false);
            setBatchOpen(true);
          }}
        >
          <Users size={15} />
          <span>
            <strong>{t('Batch posters…')}</strong>
            <em>{t('Personalise this design for a list of recipients')}</em>
          </span>
        </button>
      </div>
    ) : null}
  </div>
);

  const showPlaybill = view === 'editor' && !compactStage;
  const activeTabLabel = t(TABS.find((item) => item.id === tab)?.label ?? 'Content');

  return (
    <div className={`app app--${view}${compactStage ? ' is-compact' : ''}${showPlaybill ? ' has-playbill' : ''}`}>
      <header
        className={`topbar topbar--${view}${isDesktop ? ' electrobun-webkit-app-region-drag' : ''}`}
        onDoubleClick={handleTopbarDoubleClick}
      >
        <div className={`topbar__lead${isDesktop ? ' electrobun-webkit-app-region-no-drag' : ''}`}>
          {view === 'editor' && compactStage ? (
            <div className="topbar__editor-identity">
              <button
                type="button"
                className="back-link topbar__editor-back"
                onClick={goLibrary}
                aria-label={t('All posters')}
                title={t('All posters')}
              >
                <ArrowLeft size={18} />
              </button>
              <span className="editor-bar__name" title={activeInstance.name}>
                {activeInstance.name}
              </span>
            </div>
          ) : (
            <button
              type="button"
              className="brand brand--button"
              onClick={goLibrary}
              title={t('Back to poster library')}
            >
              <BrandMark className="brand__mark" />
              <span className="brand__text">
                <span className="brand__name">CHOUN POR</span>
                <span className="brand__sub">
                  <span className="brand__khmer" lang="km">
                    ជូនពរ
                  </span>
                  <span aria-hidden="true">·</span> {t('Khmer Wishing Studio')}
                </span>
              </span>
            </button>
          )}
        </div>

        <div className={`topbar__actions${isDesktop ? ' electrobun-webkit-app-region-no-drag' : ''}`}>
          {view !== 'editor' ? topbarEvidence : null}
          {view !== 'settings' ? <AppVersion onOpen={() => goSettings('about')} /> : null}
          {view !== 'settings' && (updates.state.phase === 'ready' || updates.state.phase === 'available') ? (
            <button
              type="button"
              className="update-pill update-pill--ready"
              onClick={() => goSettings('updates')}
              aria-label={t('Update available')}
              title={t('Update available')}
            >
              <Download size={14} aria-hidden="true" />
              <span>{t('Update available')}</span>
            </button>
          ) : null}
          {view === 'library' && installPrompt ? (
            <button
              type="button"
              className="icon-btn install-btn"
              onClick={() => void handleInstall()}
              title={t('Install app')}
              aria-label={t('Install app')}
            >
              <Smartphone size={17} />
            </button>
          ) : null}

          {view === 'editor' && compactStage ? undoRedoButtons : null}
        </div>
        <WindowControls />
      </header>

      {!compactStage ? (
        <aside className="siderail" aria-label={t('Pages')}>
          <nav className="siderail__nav">
            <button
              type="button"
              className={`siderail__item${view === 'library' ? ' is-active' : ''}`}
              onClick={goLibrary}
              aria-current={view === 'library' ? 'page' : undefined}
            >
              <LayoutGrid size={20} aria-hidden="true" />
              <span>{t('Posters')}</span>
            </button>
            <button
              type="button"
              className={`siderail__item${view === 'editor' ? ' is-active' : ''}`}
              onClick={goEditor}
              aria-current={view === 'editor' ? 'page' : undefined}
            >
              <Clapperboard size={20} aria-hidden="true" />
              <span>{t('Editor')}</span>
            </button>
            <button
              type="button"
              className={`siderail__item${view === 'info' ? ' is-active' : ''}`}
              onClick={() => goInfo()}
              aria-current={view === 'info' ? 'page' : undefined}
            >
              <BookUser size={20} aria-hidden="true" />
              <span>{t('Info')}</span>
            </button>
            <button
              type="button"
              className={`siderail__item${view === 'settings' ? ' is-active' : ''}`}
              onClick={() => goSettings('general')}
              aria-current={view === 'settings' ? 'page' : undefined}
            >
              <Settings size={20} aria-hidden="true" />
              <span>{t('Settings')}</span>
            </button>
          </nav>
          <div className="siderail__foot">
            <ShieldCheck size={16} aria-hidden="true" />
            <span>{t('Local first')}</span>
          </div>
        </aside>
      ) : null}

      <div className="app__main">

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
          onDuplicate={handleDuplicateInstances}
          onDelete={handleDeleteInstances}
          onNew={handleNewInstance}
          onQuickStart={() => setQuickStartOpen(true)}
          onBatch={() => setBatchOpen(true)}
          onOpenInfo={() => goInfo()}
          onExportProject={handleExportProject}
          onImportProject={() => importInputRef.current?.click()}
        />
      ) : view === 'info' ? (
        <InfoManagementPage
          signoffs={signoffs}
          recipients={recipients}
          section={infoSection}
          onSectionChange={setInfoSection}
          onAddSignoff={handleAddSignoff}
          onUpdateSignoff={updateSignoff}
          onDeleteSignoff={handleDeleteSignoff}
          onAddRecipient={handleAddRecipient}
          onUpdateRecipient={updateRecipient}
          onDeleteRecipient={handleDeleteRecipient}
        />
      ) : view === 'settings' ? (
        <AppSettingsPage
          section={settingsSection}
          onSectionChange={setSettingsSection}
          updates={updates}
          playMotionDefault={playMotionDefault}
          onPlayMotionDefaultChange={updatePlayMotionDefault}
        />
      ) : (
      <div
        ref={workspaceRef}
        className={`workspace is-sheet-${sheetState}${sheetDragging ? ' is-sheet-dragging' : ''}`}
        style={compactStage ? ({ '--sheet-height': `${currentSheetHeight}px` } as CSSProperties) : undefined}
      >
        <aside
          className="panel"
          ref={panelRef}
          id="poster-controls-panel"
          aria-label={t('Poster editor')}
          inert={compactStage && sheetState === 'collapsed' ? true : undefined}
        >
          <div className="panel__header" ref={panelHeaderRef}>
            <button
              type="button"
              className="sheet-handle"
              onClick={handleSheetClick}
              onPointerDown={handleSheetPointerDown}
              aria-label={sheetState === 'collapsed' ? t('Show poster controls') : t('Hide poster controls')}
              aria-expanded={sheetState !== 'collapsed'}
              aria-controls="poster-controls-panel-body"
              title={sheetState === 'collapsed' ? t('Show poster controls') : t('Hide poster controls')}
            >
              <span className="sheet-handle__grabber" aria-hidden="true" />
            </button>
            <div className="panel__mobile-head">
              <strong>{activeTabLabel}</strong>
              <button
                type="button"
                className="icon-btn panel__mobile-close"
                onClick={closeEditorSheet}
                aria-label={t('Close')}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="tabs" role="tablist" aria-label={t('Poster editor')}>
              {TABS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.id}
                  className={`tab ${tab === item.id ? 'is-active' : ''}`}
                  onClick={() => {
                    setTab(item.id);
                    setSheetState((previous) => (previous === 'collapsed' ? lastOpenSheetRef.current : previous));
                  }}
                >
                  {item.icon}
                  {t(item.label)}
                  {item.id === 'style' ? <span className="tab__count">{Object.keys(TEMPLATES).length}</span> : null}
                </button>
              ))}
            </div>

          </div>

          <div
            className="panel__body"
            id="poster-controls-panel-body"
            ref={panelBodyRef}
            inert={compactStage && sheetState === 'collapsed' ? true : undefined}
            aria-hidden={compactStage && sheetState === 'collapsed' ? true : undefined}
          >
            {tab === 'content' ? (
              <>
                <div className="content-tools">
                  <button type="button" className="content-tool" onClick={() => setQuickStartOpen(true)}>
                    <span className="content-tool__icon"><LayoutTemplate size={17} /></span>
                    <span className="content-tool__copy">
                      <strong>{t('Quick start')}</strong>
                      <small>{t('Browse all {count} occasions & looks', { count: SAMPLE_CONTENT.length })}</small>
                    </span>
                    <ChevronRight size={15} aria-hidden="true" />
                  </button>
                </div>

                <ControlGroupTabs
                  groups={CONTENT_GROUPS}
                  active={contentGroup}
                  onChange={setContentGroup}
                  label={t('Message sections')}
                >
                  <section
                    className="control-group-panel"
                    role="tabpanel"
                    id={`control-panel-${contentGroup}`}
                    aria-labelledby={`control-tab-${contentGroup}`}
                  >
                    <div className="message-fields message-fields--grouped">
                    {contentGroup === 'occasion' ? (
                      <>
                        <Field
                          label="Opening line"
                          khmer="បន្ទាត់បើក"
                          meta={<span>{t('{count} characters', { count: poster.kicker.length })}</span>}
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
                          khmer="ព្រឹត្តិការណ៍ / ចំណងជើង"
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
                      </>
                    ) : null}

                    {contentGroup === 'recipient' ? (
                      <>
                        <div className="info-library">
                          <div className="info-library__head">
                            <span
                              className="info-library__title"
                              title={t('Saved recipients are shared across all posters. Pick one to fill the portrait, title, name and position, or manage the list.')}
                            >
                              <strong>{t('Saved recipients')}</strong>
                              <Info size={13} aria-hidden="true" />
                            </span>
                            <button
                              type="button"
                              className="text-link"
                              onClick={() => goInfo('recipients')}
                            >
                              {recipients.length > 0 ? t('Manage') : t('Add recipient')}
                            </button>
                          </div>
                          {recipients.length > 0 ? (
                            <Select
                              ariaLabel={t('Apply a saved recipient')}
                              value={activeSavedRecipient?.id ?? ''}
                              onChange={handleApplyRecipient}
                              options={[
                                ...(activeSavedRecipient
                                  ? []
                                  : [{ value: '', label: t('Custom recipient') }]),
                                 ...recipients.map((item, index) => ({
                                   value: item.id,
                                   label: recipientDisplayName(item, index),
                                   title: [formatHonoreeName(item.title, item.name), item.role]
                                     .filter((part) => part.trim())
                                     .join('\n'),
                                 })),
                              ]}
                            />
                          ) : (
                            <p className="seg-hint info-library__empty">{t('No saved recipients yet.')}</p>
                          )}
                        </div>

                        <Field
                          label="Addressed to"
                          khmer="ជូនចំពោះ"
                          meta={<span>{t('Optional · leave blank to hide')}</span>}
                        >
                          <textarea
                            className="textarea"
                            lang="km"
                            rows={2}
                            aria-label={t('Addressed to')}
                            value={poster.salutation}
                            onChange={(event) => setTextField('salutation', event.target.value)}
                            placeholder="សូមគោរពជូនចំពោះ"
                          />
                        </Field>

                        <Field
                          group
                          label="Title"
                          khmer="គោរមងារ"
                          meta={<span>{t('Optional · leave blank to hide')}</span>}
                        >
                          <TitleSelect
                            key={activeId}
                            value={poster.title}
                            ariaLabel={t('Title')}
                            onChange={(value) => update({ title: value }, 'title', false)}
                          />
                        </Field>

                        <Field
                          label="Honoree name"
                          khmer="ឈ្មោះបុគ្គលគោរព"
                          meta={<span>{t('{count} characters', { count: poster.name.length })}</span>}
                        >
                          <textarea
                            className="textarea"
                            lang="km"
                            rows={2}
                            value={poster.name}
                            onChange={(event) => setTextField('name', event.target.value)}
                            placeholder="ឈ្មោះអ្នកទទួល…"
                          />
                        </Field>

                        <Field
                          label="Position"
                          khmer="តំណែង"
                          meta={<span>{t('{count} characters', { count: poster.role.length })}</span>}
                        >
                          <textarea
                            className="textarea"
                            lang="km"
                            rows={2}
                            value={poster.role}
                            onChange={(event) => setTextField('role', event.target.value)}
                            placeholder="តួនាទី នៃអង្គភាព…"
                          />
                        </Field>
                      </>
                    ) : null}

                    {contentGroup === 'message' ? (
                      <>
                        <Field
                          label="Wishing message"
                          khmer="សារជូនពរ"
                          meta={
                            <>
                              <AutoFitNote />
                              <span>{t('{count} characters', { count: poster.message.length })}</span>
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

                        <div className="info-library">
                          <div className="info-library__head">
                            <span
                              className="info-library__title"
                              title={t('Saved sign-offs are shared across all posters. Pick one to use it on this poster, or manage the list. Export multiple versions from the Export menu.')}
                            >
                              <strong>{t('Saved sign-offs')}</strong>
                              <Info size={13} aria-hidden="true" />
                            </span>
                            <button
                              type="button"
                              className="text-link"
                              onClick={() => goInfo('signoffs')}
                            >
                              {signoffs.length > 0 ? t('Manage') : t('Add sign-off')}
                            </button>
                          </div>
                          {signoffs.length > 0 ? (
                            <Select
                              ariaLabel={t('Apply a saved sign-off')}
                              value={activeSavedSignoff?.id ?? ''}
                              onChange={handleApplySignoff}
                              options={[
                                ...(activeSavedSignoff ? [] : [{ value: '', label: t('Custom sign-off') }]),
                                ...signoffs.map((item, index) => ({
                                  value: item.id,
                                  label: item.label.trim() || t('Sign-off {n}', { n: index + 1 }),
                                  title: item.text,
                                })),
                              ]}
                            />
                          ) : (
                            <p className="seg-hint info-library__empty">{t('No saved sign-offs yet.')}</p>
                          )}
                        </div>

                        <Field
                          label="Sign-off / footer"
                          khmer="សារបញ្ចប់ / ផ្នែកខាងក្រោម"
                          meta={<span>{t('{count} characters', { count: poster.footer.length })}</span>}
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
                      </>
                    ) : null}
                  </div>
                </section>
                </ControlGroupTabs>
              </>
            ) : null}

            {tab === 'style' ? (
              <ControlGroupTabs
                groups={STYLE_GROUPS}
                active={styleGroup}
                onChange={setStyleGroup}
                label={t('Style sections')}
              >
                <div
                  className="control-group-panel control-group-panel--sections"
                  role="tabpanel"
                  id={`control-panel-${styleGroup}`}
                  aria-labelledby={`control-tab-${styleGroup}`}
                >
                <Section
                  title="Artboard"
                  khmer="ទំហំផ្ទាំង"
                  hint={t('Switch the output format without retyping. The layout reflows for each ratio; text and portraits stay editable.')}
                  hidden={styleGroup !== 'canvas'}
                >
                  <div className="artboard-grid" role="radiogroup" aria-label={t('Artboard format')}>
                    {ARTBOARD_IDS.map((id) => {
                      const item = ARTBOARDS[id];
                      const active = poster.format === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          title={t(item.hint)}
                          className={`artboard-card ${active ? 'is-active' : ''}`}
                          onClick={() => update({ format: id }, 'format', false)}
                        >
                          <span
                            className="artboard-card__shape"
                            style={{ aspectRatio: `${item.width} / ${item.height}` }}
                            aria-hidden="true"
                          />
                          <span className="artboard-card__copy">
                            <strong>{t(item.label)}</strong>
                            <span>{isKm ? item.khmerLabel : `${item.width} × ${item.height} px`}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </Section>

                <Section
                  title="Motion"
                  khmer="ចលនា"
                  hint={t('Bring the preview to life with a gentle loop. Export the motion as an animated GIF from the export menu.')}
                  hidden={styleGroup !== 'canvas'}
                >
                  <div className="motion-grid" role="radiogroup" aria-label={t('Motion style')}>
                    {MOTION_IDS.map((id) => {
                      const item = MOTIONS[id];
                      const active = poster.motion === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          title={t(item.hint)}
                          className={`motion-card ${active ? 'is-active' : ''}`}
                          onClick={() => {
                            update({ motion: id }, 'motion', false);
                            if (id !== 'none') setMotionPlaying(true);
                          }}
                        >
                          <span className={`motion-card__dot motion-card__dot--${id}`} aria-hidden="true" />
                          <span className="motion-card__copy">
                            <strong>{isKm ? item.khmerLabel : item.label}</strong>
                            <span lang={isKm ? 'en' : 'km'}>{isKm ? item.label : item.khmerLabel}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {poster.motion !== 'none' ? (
                    <div className="compact-setting motion-speed">
                      <label htmlFor="motion-speed">{t('Motion speed')}</label>
                      <div className="slider-row">
                        <input
                          id="motion-speed"
                          type="range"
                          min={75}
                          max={150}
                          step={5}
                          value={Math.round(poster.motionSpeed * 100)}
                          onChange={(event) =>
                            update({ motionSpeed: Number(event.target.value) / 100 }, 'motion-speed', true)
                          }
                        />
                        <output className="slider-row__value">{poster.motionSpeed.toFixed(2)}×</output>
                      </div>
                      <div className="range-labels">
                        <span>{t('Slow')}</span>
                        <span>{t('Lively')}</span>
                      </div>
                    </div>
                  ) : null}
                </Section>

                <Section title="Layout" khmer="ប្លង់" hidden={styleGroup !== 'layout'}>
                  <div className="template-grid layout-grid" role="radiogroup" aria-label={t('Text and portrait layout')}>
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
                        <span className="template-card__name">{t(LAYOUTS[id].name)}</span>
                      </button>
                    ))}
                  </div>
                </Section>

                <Section
                  title="Decorative style"
                  khmer="រចនាបថ"
                  hint={t('Choose a complete decorative style. Picking one sets palette, background pattern, frame, ornaments, portrait shape, typefaces and curated typography defaults together.')}
                  hidden={styleGroup !== 'decoration'}
                >
                  <div className="template-grid" role="radiogroup" aria-label={t('Decorative style')}>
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
                          <span className="template-card__name">{isKm ? item.khmerName : item.name}</span>
                          <span className="template-card__khmer" lang={isKm ? 'en' : 'km'}>
                            {isKm ? item.name : item.khmerName}
                          </span>
                          <span className="template-card__tag">{t(item.tagline)}</span>
                        </button>
                      );
                    })}
                  </div>
                </Section>

                <Section title="Background pattern" khmer="លំនាំផ្ទៃ" hidden={styleGroup !== 'decoration'}>
                  <div className="choice-grid" role="radiogroup" aria-label={t('Background pattern')}>
                    {PATTERN_IDS.map((id) => (
                      <button
                        key={id}
                        type="button"
                        role="radio"
                        aria-checked={poster.pattern === id}
                        className={`choice-btn ${poster.pattern === id ? 'is-active' : ''}`}
                        onClick={() => handlePattern(id)}
                      >
                        {t(PATTERNS[id].name)}
                      </button>
                    ))}
                  </div>
                  <p className="seg-hint">{t(PATTERNS[poster.pattern].hint)}</p>
                  {poster.pattern !== 'none' ? (
                    <div className="field">
                      <div className="field__label">
                        <span>{t('Pattern strength')}</span>
                        <span className={isKm ? 'field__label-en' : 'kh'} lang={isKm ? 'en' : 'km'}>
                          {isKm ? 'Pattern strength' : 'កម្រិតលំនាំ'}
                        </span>
                      </div>
                      <div className="slider-row">
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          value={Math.round(poster.patternStrength * 100)}
                          aria-label={t('Pattern strength')}
                          onChange={(event) =>
                            update({ patternStrength: Number(event.target.value) / 100 }, 'pattern-strength', true)
                          }
                        />
                        <span className="slider-row__value">{Math.round(poster.patternStrength * 100)}%</span>
                      </div>
                      <div className="range-labels">
                        <span>{t('Subtle')}</span>
                        <span>{t('Full')}</span>
                      </div>
                    </div>
                  ) : null}
                </Section>

                <Section title="Border" khmer="ស៊ុម" hidden={styleGroup !== 'decoration'}>
                  <div className="choice-grid choice-grid--three" role="radiogroup" aria-label={t('Border')}>
                    {FRAME_IDS.map((id) => (
                      <button key={id} type="button" role="radio" aria-checked={poster.border === id}
                        className={`choice-btn ${poster.border === id ? 'is-active' : ''}`} onClick={() => handleBorder(id)}>
                        <span className="ornament-picker__preview" aria-hidden="true">
                          <span className={`ornament-picker__plain border-preview--${id}`} />
                        </span>
                        {t(BORDERS[id].name)}
                      </button>
                    ))}
                  </div>
                  <p className="seg-hint">{t(BORDERS[poster.border].hint)}</p>
                  {poster.border !== 'none' ? <>
                    <RangeField label="Horizontal inset" khmer="ចម្ងាយស៊ុមផ្តេក" min={0} max={160} value={resolvedBorderInset(poster).x}
                      onChange={(borderInsetX) => update({ borderInsetX }, 'border-inset-x', true)} />
                    <RangeField label="Vertical inset" khmer="ចម្ងាយស៊ុមបញ្ឈរ" min={0} max={160} value={resolvedBorderInset(poster).y}
                      onChange={(borderInsetY) => update({ borderInsetY }, 'border-inset-y', true)} />
                    {poster.border === 'frame' || poster.border === 'triple' ? <RangeField label="Border gap" khmer="ចម្ងាយស៊ុមទ្វេ" min={2} max={60}
                      value={poster.borderGap ?? decorationGeometry(poster.layout, 'kbach').gap}
                      onChange={(borderGap) => update({ borderGap }, 'border-gap', true)} /> : null}
                    <RangeField label="Border thickness" khmer="កម្រាស់ស៊ុម" min={0.25} max={4} step={0.25} value={poster.borderWidth}
                      onChange={(borderWidth) => update({ borderWidth }, 'border-width', true)} />
                    <RangeField label="Border opacity" khmer="ភាពស្រអាប់ស៊ុម" min={0} max={100} step={5} value={Math.round(poster.borderOpacity * 100)} unit="%"
                      onChange={(v) => update({ borderOpacity: v / 100 }, 'border-opacity', true)} />
                  </> : null}
                </Section>

                <Section title="Ornaments" khmer="ក្បាច់តុល្យភាព" hidden={styleGroup !== 'decoration'}>
                  <div className="choice-grid choice-grid--three ornament-picker" role="radiogroup" aria-label={t('Ornaments')}>
                    {ORNAMENT_IDS.map((id) => (
                      <button key={id} type="button" role="radio" aria-checked={poster.ornament === id}
                        className={`choice-btn ${poster.ornament === id ? 'is-active' : ''}`}
                        onClick={() => update({ ornament: id }, 'ornament', false)}>
                        <span className="ornament-picker__preview" aria-hidden="true">
                          {id === 'none' ? <span className="ornament-picker__plain" />
                            : isOrnamentFamily(id) ? <OrnamentCorner family={id} color="#9c7535" />
                            : <KbachCorner />}
                        </span>
                        {t(id === 'kbach' ? 'Kbach' : id === 'none' ? 'None' : BORDERS[id].name)}
                      </button>
                    ))}
                  </div>
                  <p className="seg-hint">{t(poster.ornament === 'none' ? 'Clean corners without ornaments.' : BORDERS[poster.ornament].hint)}</p>
                  {poster.ornament !== 'none' ? <>
                    <RangeField label="Ornament size" khmer="ទំហំក្បាច់" min={40} max={180} value={Math.round(poster.ornamentSize * 100)} unit="%"
                      onChange={(v) => update({ ornamentSize: v / 100 }, 'ornament-size', true)} />
                    <RangeField label="Horizontal margin" khmer="ចន្លោះព្រំដែនផ្តេក" min={0} max={180} value={resolvedOrnamentMargin(poster).x}
                      onChange={(ornamentMarginX) => update({ ornamentMarginX }, 'ornament-margin-x', true)} />
                    <RangeField label="Vertical margin" khmer="ចន្លោះព្រំដែនបញ្ឈរ" min={0} max={180} value={resolvedOrnamentMargin(poster).y}
                      onChange={(ornamentMarginY) => update({ ornamentMarginY }, 'ornament-margin-y', true)} />
                    <RangeField label="Ornament opacity" khmer="ភាពស្រអាប់ក្បាច់" min={0} max={100} step={5}
                      value={Math.round(poster.ornamentOpacity * 100)} unit="%"
                      onChange={(v) => update({ ornamentOpacity: v / 100 }, 'ornament-opacity', true)} />
                    <div className="field">
                      <label className="field__label" htmlFor="ornament-placement"><span>{t('Corner placement')}</span><span className="kh" lang="km">ទីតាំងមូល</span></label>
                      <Select
                        id="ornament-placement"
                        ariaLabel={t('Corner placement')}
                        value={poster.ornamentPlacement}
                        onChange={(value) => update({ ornamentPlacement: value as PosterState['ornamentPlacement'] }, 'ornament-placement', false)}
                        options={(['all', 'top', 'bottom', 'diagonal'] as const).map((placement) => ({
                          value: placement,
                          label: t(placement),
                        }))}
                      />
                    </div>
                  </> : null}
                </Section>

                <Section
                  title="Content margin"
                  khmer="ចម្ងាយខ្លឹមសារ"
                  hint={t('Adds breathing room inside the frame. Auto-fit keeps the content complete.')}
                  hidden={styleGroup !== 'layout'}
                >
                  <RangeField label="Horizontal margin" khmer="ចន្លោះព្រំដែនផ្តេក" min={0} max={240} value={poster.contentPaddingX}
                    onChange={(contentPaddingX) => update({ contentPaddingX }, 'content-padding-x', true)} />
                  <RangeField label="Vertical margin" khmer="ចន្លោះព្រំដែនបញ្ឈរ" min={0} max={240} value={poster.contentPaddingY}
                    onChange={(contentPaddingY) => update({ contentPaddingY }, 'content-padding-y', true)} />
                </Section>

                <Section
                  title="Text order"
                  khmer="លំដាប់អត្ថបទ"
                  hint={t('Move blocks within the stacks this layout supports. Auto-fit keeps everything inside the frame.')}
                  hidden={styleGroup !== 'layout'}
                >
                  {LAYOUTS[poster.layout].orderGroups.map((group) => {
                    const ordered = orderBlocks(poster.textOrder, group.blocks);
                    return (
                      <div className="order-group" key={group.id}>
                        <div className="order-group__label">{t(group.label)}</div>
                        <div className="order-list">
                          {ordered.map((block, index) => {
                            const meta = TEXT_ROLE_OPTIONS.find((item) => item.id === block);
                            const label = meta ? (isKm ? meta.khmer : meta.label) : block;
                            return (
                              <div className="order-item" key={block}>
                                <span>{label}</span>
                                <span className="order-item__actions">
                                  <button
                                    type="button"
                                    className="order-item__btn"
                                    aria-label={t('Move {label} up', { label })}
                                    disabled={index === 0}
                                    onClick={() => moveBlockInGroup(block, -1, group.blocks)}
                                  >
                                    <ChevronUp size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    className="order-item__btn"
                                    aria-label={t('Move {label} down', { label })}
                                    disabled={index === ordered.length - 1}
                                    onClick={() => moveBlockInGroup(block, 1, group.blocks)}
                                  >
                                    <ChevronDown size={14} />
                                  </button>
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </Section>

                <Section
                  title="Text parts"
                  khmer="ផ្នែកអត្ថបទ"
                  hint={t('Turn any text part on or off for this poster. Hidden parts are left out of previews and exports.')}
                  hidden={styleGroup !== 'layout'}
                >
                  <div className="order-list">
                    {TEXT_ROLE_OPTIONS.map((role) => {
                      const visible = !poster.hiddenTextRoles.includes(role.id);
                      const label = isKm ? role.khmer : role.label;
                      return (
                        <div className={`order-item ${visible ? '' : 'is-hidden'}`.trim()} key={role.id}>
                          <span>{label}</span>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={visible}
                            aria-label={t('Show {label}', { label })}
                            title={t(role.hint)}
                            className={`switch ${visible ? 'is-on' : ''}`}
                            onClick={() => toggleTextRole(role.id)}
                          />
                        </div>
                      );
                    })}
                  </div>
                </Section>

                <Section title="Depth & shadow" khmer="ស្រមោល" hidden={styleGroup !== 'decoration'}>
                  <div className="slider-row">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={Math.round(poster.shadowStrength * 100)}
                      aria-label={t('Drop shadow strength')}
                      onChange={(event) => update({ shadowStrength: Number(event.target.value) / 100 }, 'shadow-strength', true)}
                    />
                    <span className="slider-row__value">{Math.round(poster.shadowStrength * 100)}%</span>
                  </div>
                  <div className="range-labels">
                    <span>{t('No added shadow')}</span>
                    <span>{t('Deep')}</span>
                  </div>
                  <div style={{ marginTop: 16 }}>
                    <ToggleRow
                      title={t('Text shadow')}
                      hint={t('A tight shadow for lettering; uses the strength above.')}
                      checked={poster.textShadow}
                      onChange={() => update({ textShadow: !poster.textShadow }, 'text-shadow', false)}
                    />
                  </div>
                </Section>

                <Section title="Khmer typeface" khmer="ពុម្ពអក្សរខ្មែរ" hidden={styleGroup !== 'typography'}>
                  <div className="font-select-grid">
                    <div className="font-select">
                      <span className="font-select__label">
                        <span>{t('Display face')}</span>
                        <span className={isKm ? 'field__label-en' : 'kh'} lang={isKm ? 'en' : 'km'}>
                          {isKm ? 'Display face' : 'ឈ្មោះ'}
                        </span>
                      </span>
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
                    </div>
                    <div className="font-select">
                      <span className="font-select__label">
                        <span>{t('Reading face')}</span>
                        <span className={isKm ? 'field__label-en' : 'kh'} lang={isKm ? 'en' : 'km'}>
                          {isKm ? 'Reading face' : 'អត្ថបទ'}
                        </span>
                      </span>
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
                    </div>
                  </div>

                  <div
                    className="font-preview"
                    data-display={poster.displayFont}
                    data-body={poster.bodyFont}
                    aria-live="polite"
                  >
                    <span className="font-preview__tag">{t('Type preview')}</span>
                    <span className="font-preview__display" lang="km">
                      សួស្តីឆ្នាំថ្មី
                    </span>
                    <span className="font-preview__body" lang="km">
                      សូមជូនពរសុខភាពល្អ សុភមង្គល និងជោគជ័យគ្រប់ប្រការ។
                    </span>
                  </div>
                </Section>

                <Section
                  title="Typography"
                  khmer="អក្សរ"
                  hint={t('All message text shares one base size; the active layout and theme apply their own role multipliers on top. 100% means the default for that role.')}
                  hidden={styleGroup !== 'typography'}
                >
                  <div className="compact-setting">
                    <label htmlFor="overall-text-size">{t('Overall size')}</label>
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
                    <span>{t('Text elements')}</span>
                    <button
                      type="button"
                      className="text-link"
                      onClick={() => update({ textSizes: { ...DEFAULT_TEXT_SIZES } }, 'text-sizes-reset', false)}
                    >
                      <RotateCcw size={12} />
                      {t('Reset')}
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
                      const roleLabel = isKm ? role.khmer : role.label;
                      return (
                        <div className="text-size-control" key={role.id}>
                          <label className="text-size-control__label" htmlFor={`text-size-${role.id}`}>
                            {roleLabel}
                          </label>
                          <div className="text-size-stepper">
                            <button
                              type="button"
                              className="icon-btn icon-btn--tiny"
                              aria-label={t('Decrease {label} size', { label: roleLabel })}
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
                              aria-label={t('{label} relative size', { label: roleLabel })}
                              onChange={(event) => setSize(Number(event.target.value))}
                            />
                            <button
                              type="button"
                              className="icon-btn icon-btn--tiny"
                              aria-label={t('Increase {label} size', { label: roleLabel })}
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

                <Section title="Spacing" khmer="ចន្ទៃអក្សរ" hidden={styleGroup !== 'layout'}>
                  <div className="spacing-controls">
                    <div className="compact-setting">
                      <label htmlFor="block-gap">{t('Block gap')}</label>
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
                      <label htmlFor="recipient-gap">{t('Recipient gap')}</label>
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
                      <label htmlFor="line-height">{t('Line height')}</label>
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
                </div>
              </ControlGroupTabs>
            ) : null}

            {tab === 'photo' ? (
              <>
                <ControlGroupTabs
                  groups={PORTRAIT_GROUPS}
                  active={portraitGroup}
                  onChange={setPortraitGroup}
                  label={t('Portrait sections')}
                >
                  <div
                    className="control-group-panel control-group-panel--sections"
                    role="tabpanel"
                    id={`control-panel-${portraitGroup}`}
                    aria-labelledby={`control-tab-${portraitGroup}`}
                  >
                <Section title="Portrait" khmer="រូបថត" hidden={portraitGroup !== 'photo'} hideHead>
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
                        ? t('Preparing portrait…')
                        : poster.photo === SAMPLE_PHOTO
                          ? t('Upload your portrait')
                          : t('Replace portrait')}
                    </span>
                    <span className="dropzone__hint">{t('Drag & drop or click · JPG, PNG, WebP up to 12 MB')}</span>
                    {poster.photo === SAMPLE_PHOTO ? (
                      <span className="dropzone__sample">{t('Showing the illustrated sample portrait')}</span>
                    ) : null}
                  </button>

                  {poster.photo !== SAMPLE_PHOTO ? (
                    <div className="inline-actions">
                      <span className="section__hint" style={{ margin: 0 }}>
                        {t('Custom portrait in use')}
                      </span>
                      <button
                        type="button"
                        className="text-link"
                        onClick={() => {
                          update({ photo: SAMPLE_PHOTO, photoZoom: 1.08, photoX: 0, photoY: 0 }, 'photo-reset', false);
                          showToast(t('Restored the sample portrait illustration.'), 'info');
                        }}
                      >
                        {t('Use sample illustration')}
                      </button>
                    </div>
                  ) : null}

                  <div className="photo-tools">
                    <div className="photo-tools__head">
                      <strong>{t('Portrait size')}</strong>
                      <button
                        type="button"
                        className="icon-btn icon-btn--tiny"
                        title={t('Reset portrait size')}
                        aria-label={t('Reset portrait size')}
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
                        aria-label={t('Portrait size')}
                        onChange={(event) => update({ portraitSize: Number(event.target.value) / 100 }, 'portrait-size', true)}
                      />
                      <span className="slider-row__value">{Math.round(poster.portraitSize * 100)}%</span>
                    </div>
                    <p className="seg-hint">{t('Resize the portrait and its frame. Text below adjusts to the available space.')}</p>
                  </div>

                  <div className="photo-tools">
                    <div className="photo-tools__head">
                      <strong>{t('Portrait shape')}</strong>
                    </div>
                    <div className="choice-grid choice-grid--three portrait-picker" role="radiogroup" aria-label={t('Portrait shape')}>
                      {PORTRAIT_SHAPE_IDS.map((id) => (
                        <button
                          key={id}
                          type="button"
                          role="radio"
                          aria-checked={poster.portraitShape === id}
                          title={t(PORTRAIT_SHAPES[id].hint)}
                          className={`choice-btn portrait-picker__btn ${poster.portraitShape === id ? 'is-active' : ''}`}
                          onClick={() => {
                            const nextShape = id as PortraitShapeId;
                            const nextDecor = isPortraitDecorCompatible(nextShape, poster.portraitDecor)
                              ? poster.portraitDecor
                              : defaultPortraitDecorForShape(nextShape);
                            update(
                              nextDecor === poster.portraitDecor
                                ? { portraitShape: nextShape }
                                : { portraitShape: nextShape, portraitDecor: nextDecor },
                              'portrait-shape',
                              false,
                            );
                          }}
                        >
                          <span className="portrait-picker__preview" aria-hidden="true">
                            <span className={`portrait-shape-swatch portrait-shape-swatch--${id}`} />
                          </span>
                          <span>{t(PORTRAIT_SHAPES[id].name)}</span>
                        </button>
                      ))}
                    </div>
                    <p className="seg-hint">{t('Choose the photo frame shape. It stays independent of the layout and decoration.')}</p>
                  </div>

                  <div className="photo-tools">
                    <div className="photo-tools__head">
                      <strong>{t('Portrait decoration')}</strong>
                      {poster.portraitDecor !== 'none' ? (
                        <button
                          type="button"
                          className="icon-btn icon-btn--tiny"
                          title={t('Reset decoration adjustments')}
                          aria-label={t('Reset decoration adjustments')}
                          onClick={() => update({
                            portraitDecorSize: 1,
                            portraitDecorX: 0,
                            portraitDecorY: 0,
                            portraitDecorOpacity: 1,
                          }, 'portrait-decor-reset', false)}
                        >
                          <RotateCcw size={14} />
                        </button>
                      ) : null}
                    </div>
                    <div className="choice-grid choice-grid--three portrait-picker" role="radiogroup" aria-label={t('Portrait decoration')}>
                      {compatiblePortraitDecors(poster.portraitShape).map((id) => (
                        <button
                          key={id}
                          type="button"
                          role="radio"
                          aria-checked={poster.portraitDecor === id}
                          title={t(PORTRAIT_DECORS[id].hint)}
                          className={`choice-btn portrait-picker__btn ${poster.portraitDecor === id ? 'is-active' : ''}`}
                          onClick={() => update({ portraitDecor: id as PortraitDecorId }, 'portrait-decor', false)}
                        >
                          <span className="portrait-picker__preview portrait-picker__preview--decor" aria-hidden="true">
                            <PortraitDecorThumb id={id} />
                          </span>
                          <span>{t(PORTRAIT_DECORS[id].name)}</span>
                        </button>
                      ))}
                    </div>
                    <p className="seg-hint">{t('Available decorations depend on the selected portrait shape.')}</p>
                    {poster.portraitDecor !== 'none' ? (
                      <>
                        <RangeField
                          label="Decoration size"
                          khmer="ទំហំក្បាច់"
                          min={40}
                          max={180}
                          value={Math.round(poster.portraitDecorSize * 100)}
                          unit="%"
                          onChange={(v) => update({ portraitDecorSize: v / 100 }, 'portrait-decor-size', true)}
                          onReset={() => update({ portraitDecorSize: 1 }, 'portrait-decor-size-reset', false)}
                        />
                        <RangeField
                          label="Horizontal offset"
                          khmer="ផ្លាស់ទីផ្តេក"
                          min={-180}
                          max={180}
                          value={poster.portraitDecorX}
                          unit="px"
                          onChange={(v) => update({ portraitDecorX: v }, 'portrait-decor-x', true)}
                          onReset={() => update({ portraitDecorX: 0 }, 'portrait-decor-x-reset', false)}
                        />
                        <RangeField
                          label="Vertical offset"
                          khmer="ផ្លាស់ទីបញ្ឈរ"
                          min={-180}
                          max={180}
                          value={poster.portraitDecorY}
                          unit="px"
                          onChange={(v) => update({ portraitDecorY: v }, 'portrait-decor-y', true)}
                          onReset={() => update({ portraitDecorY: 0 }, 'portrait-decor-y-reset', false)}
                        />
                        <RangeField
                          label="Decoration opacity"
                          khmer="ភាពស្រអាប់ក្បាច់"
                          min={0}
                          max={100}
                          step={5}
                          value={Math.round(poster.portraitDecorOpacity * 100)}
                          unit="%"
                          onChange={(v) => update({ portraitDecorOpacity: v / 100 }, 'portrait-decor-opacity', true)}
                          onReset={() => update({ portraitDecorOpacity: 1 }, 'portrait-decor-opacity-reset', false)}
                        />
                      </>
                    ) : null}
                  </div>

                  <div className="photo-tools">
                    <div className="photo-tools__head">
                      <strong>{t('Photo zoom & position')}</strong>
                      <button
                        type="button"
                        className="icon-btn icon-btn--tiny"
                        title={t('Reset zoom and position')}
                        aria-label={t('Reset zoom and position')}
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
                        aria-label={t('Photo zoom & position')}
                        onChange={(event) => update({ photoZoom: Number(event.target.value) / 100 }, 'photo-zoom', true)}
                      />
                      <span className="slider-row__value">{Math.round(poster.photoZoom * 100)}%</span>
                    </div>
                    <div className="range-labels">
                      <span>{t('Fit')}</span>
                      <span>{t('Close-up')}</span>
                    </div>
                    <p className="section__hint">
                      {t('Drag the portrait directly on the poster to reposition it. Zoom in for more room to move.')}
                    </p>
                  </div>
                </Section>

                <Section title="Seal or logo" khmer="ត្រា / និមិត្តសញ្ញា" hidden={portraitGroup !== 'logo'} hideHead>
                  <div className="logo-box">
                    <div className="logo-box__preview">
                      {poster.logo ? <img src={poster.logo} alt="" draggable={false} /> : <DefaultSeal variant="emerald" />}
                    </div>
                    <div className="logo-box__copy">
                      <strong>{poster.logo ? t('Custom logo') : t('Default committee seal')}</strong>
                      <span>
                        {poster.logo
                          ? t('A custom logo replaces the default seal.')
                          : t('A lotus seal with Khmer lettering, drawn for this studio.')}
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

                  <div style={{ marginTop: 16 }}>
                    <ToggleRow
                      title={t('Show seal or logo')}
                      hint={t('Turn off for a clean sign-off.')}
                      checked={poster.showLogo}
                      onChange={() => update({ showLogo: !poster.showLogo }, 'show-logo', false)}
                    />
                  </div>
                </Section>
                  </div>
                </ControlGroupTabs>

                <div className="privacy-note">
                  <ShieldCheck size={15} />
                  <span>
                    {t('Your portrait, logo and text stay in this browser. Nothing is uploaded to a server, and your work is saved automatically on this device.')}
                  </span>
                </div>
              </>
            ) : null}
          </div>

        </aside>

        <main className="stage">
          <div className="stage__bar">
            <div className="stage__identity">
              <div className="stage__title">
                <span className="dot" />
                <span className="stage__live">{t('Live preview')}</span>
                <span className="sep">/</span>
                <strong className="stage__name">{activeInstance.name}</strong>
                {!nameShowsTemplate ? <span className="stage__template">· {templateName}</span> : null}
              </div>
              {!compactStage ? (
                <>
                  <span className="workspace__divider stage__divider" aria-hidden="true" />
                  {editorSaveState}
                </>
              ) : null}
            </div>
            {!compactStage ? (
              <div className="stage__actions">
                <div className="stage__tools">{undoRedoButtons}</div>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={handleReset}
                  title={t('Reset the whole project')}
                  aria-label={t('Reset')}
                >
                  <RotateCcw size={15} />
                </button>
                {exportControl}
              </div>
            ) : null}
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
                <div className="poster-scale" style={{ width: `${artboard.width}px`, height: `${artboard.height}px`, transform: `scale(${previewScale})` }}>
                  <PosterRenderer
                    poster={poster}
                    logoUrl={poster.logo}
                    interactive
                    animated={poster.motion !== 'none'}
                    paused={!motionPlaying || !pageVisible || quickStartOpen || batchOpen || signOffOpen}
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
                ? t('Zoomed in — scroll to pan, or press Fit to see the whole poster')
                : poster.photoZoom > 1.01
                  ? t('Drag the portrait on the poster to reposition it')
                  : t('Zoom the portrait in to drag and reposition it')}
            </span>
            <div className="zoom" aria-label={t('Preview scale on screen')}>
              <button
                type="button"
                className={`zoom__step motion-toggle ${motionPlaying && poster.motion !== 'none' ? 'is-active' : ''}`}
                onClick={() => setMotionPlaying((playing) => !playing)}
                disabled={poster.motion === 'none'}
                aria-label={motionPlaying ? t('Pause motion') : t('Play motion')}
                title={poster.motion === 'none' ? t('Motion is off') : motionPlaying ? t('Pause motion') : t('Play motion')}
              >
                {motionPlaying ? <Pause size={14} /> : <Play size={14} />}
              </button>
              <span className="zoom__divider" aria-hidden="true" />
              <button
                type="button"
                className="zoom__step"
                onClick={() => applyZoom(zoom / 1.2)}
                disabled={zoom <= ZOOM_MIN + 0.001}
                aria-label={t('Zoom out')}
                title={t('Zoom out')}
              >
                <Minus size={14} />
              </button>
              <span className="zoom__value" aria-live="polite" title={t('Preview scale on screen')}>
                {zoomPercent}%
              </span>
              <button
                type="button"
                className="zoom__step"
                onClick={() => applyZoom(zoom * 1.2)}
                disabled={zoom >= ZOOM_MAX - 0.001}
                aria-label={t('Zoom in')}
                title={t('Zoom in')}
              >
                <Plus size={14} />
              </button>
              <span className="zoom__divider" aria-hidden="true" />
              <button
                type="button"
                className={`zoom__fit ${Math.abs(zoom - 1) < 0.01 ? 'is-active' : ''}`}
                onClick={fitToWindow}
                title={t('Fit the whole poster in the window')}
              >
                {t('Fit')}
              </button>
              <button
                type="button"
                className={`zoom__fit zoom__actual ${Math.abs(previewScale - 1) < 0.015 ? 'is-active' : ''}`}
                onClick={viewActualSize}
                title={t('View at actual size (100%) to inspect Khmer lettering')}
              >
                1:1
              </button>
            </div>

            <span className="stage__spec">
              <span>{artboard.width} × {artboard.height} px</span>
              <span className="dot" />
              <span>{t(artboard.label)}</span>
              <span className="dot" />
              <span>{poster.motion === 'none' ? t('Still') : `${t(MOTIONS[poster.motion].label)} ${t('motion')}`}</span>
            </span>
          </div>
        </main>

        {compactStage ? (
          <nav className="editor-dock" aria-label={t('Poster tools')}>
            <button
              type="button"
              className={`editor-dock__item${sheetState !== 'collapsed' && tab === 'content' ? ' is-active' : ''}`}
              onClick={() => handleMobileTool('content')}
              aria-expanded={sheetState !== 'collapsed' && tab === 'content'}
            >
              <Type size={19} aria-hidden="true" />
              <span>{t('Content')}</span>
            </button>
            <button
              type="button"
              className={`editor-dock__item${sheetState !== 'collapsed' && tab === 'style' ? ' is-active' : ''}`}
              onClick={() => handleMobileTool('style')}
              aria-expanded={sheetState !== 'collapsed' && tab === 'style'}
            >
              <Palette size={19} aria-hidden="true" />
              <span>{t('Style')}</span>
            </button>
            <button
              type="button"
              className={`editor-dock__item${sheetState !== 'collapsed' && tab === 'photo' ? ' is-active' : ''}`}
              onClick={() => handleMobileTool('photo')}
              aria-expanded={sheetState !== 'collapsed' && tab === 'photo'}
            >
              <ImageIcon size={19} aria-hidden="true" />
              <span>{t('Portrait')}</span>
            </button>
            <div className={`editor-dock__export${exportOpen ? ' is-open' : ''}`}>
              {exportControl}
            </div>
          </nav>
        ) : null}
      </div>
      )}

      </div>

      {showPlaybill ? (
        <PlaybillRail
          instances={instances}
          activeId={activeId}
          onOpen={openInstance}
          onNew={handleNewInstance}
        />
      ) : null}

      {compactStage && view !== 'editor' ? (
        <>
          <nav className="mobile-nav" aria-label={t('Pages')}>
            <button
              type="button"
              className={`mobile-nav__item${view === 'library' ? ' is-active' : ''}`}
              onClick={goLibrary}
              aria-current={view === 'library' ? 'page' : undefined}
            >
              <LayoutGrid size={20} aria-hidden="true" />
              <span>{t('Posters')}</span>
            </button>
            <button
              type="button"
              className="mobile-nav__item"
              onClick={goEditor}
            >
              <Clapperboard size={20} aria-hidden="true" />
              <span>{t('Editor')}</span>
            </button>
            <button
              type="button"
              className={`mobile-nav__item${view === 'info' ? ' is-active' : ''}`}
              onClick={() => goInfo()}
              aria-current={view === 'info' ? 'page' : undefined}
            >
              <BookUser size={20} aria-hidden="true" />
              <span>{t('Info')}</span>
            </button>
            <button
              type="button"
              className={`mobile-nav__item${view === 'settings' ? ' is-active' : ''}`}
              onClick={() => goSettings('general')}
              aria-current={view === 'settings' ? 'page' : undefined}
            >
              <Settings size={20} aria-hidden="true" />
              <span>{t('Settings')}</span>
            </button>
          </nav>
        </>
      ) : null}

      {/* Hidden picker for project backup import */}
      <input
        ref={importInputRef}
        className="visually-hidden"
        type="file"
        accept="application/json,.json"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => void handleImportProjectFile(event.target.files?.[0])}
      />

      {/* Full-size, unscaled copy used for image and PDF export. Mounted only
          while an export is running so editing never renders two posters. */}
      {exportMounted ? (
        <div className="export-holder" aria-hidden="true">
          <div
            className="export-poster"
            ref={setExportNode}
            style={{ width: `${artboard.width}px`, height: `${artboard.height}px` }}
          >
            <PosterRenderer poster={poster} logoUrl={poster.logo} deferFit />
          </div>
        </div>
      ) : null}

      <QuickStartDialog
        open={quickStartOpen}
        onClose={() => setQuickStartOpen(false)}
        mode={view === 'editor' ? 'editor' : 'library'}
        format={poster.format}
        onApply={handleQuickStartApply}
      />

      <BatchDialog
        open={batchOpen}
        onClose={() => setBatchOpen(false)}
        basePoster={poster}
        baseName={activeInstance.name}
        pdfDefaults={{ sizeId: pdfSizeId, bleedMm: pdfBleed, cropMarks: pdfCropMarks }}
      />

      <SignOffDialog
        open={signOffOpen}
        onClose={() => setSignOffOpen(false)}
        basePoster={poster}
        baseName={activeInstance.name}
        signoffs={signoffs}
        pdfDefaults={{ sizeId: pdfSizeId, bleedMm: pdfBleed, cropMarks: pdfCropMarks }}
      />

      {gifProgress ? (
        <div className="gif-progress" role="status" aria-live="polite">
          <div className="gif-progress__head">
            <Loader2 size={16} className="spin" />
            <strong>{t('Rendering GIF…')}</strong>
            <span>{Math.round((gifProgress.current / gifProgress.total) * 100)}%</span>
          </div>
          <div
            className="gif-progress__track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={gifProgress.total}
            aria-valuenow={gifProgress.current}
            aria-label={t('Rendering GIF…')}
          >
            <span style={{ width: `${(gifProgress.current / gifProgress.total) * 100}%` }} />
          </div>
          <p>{t('Keep this tab open. GIF rendering happens on your device.')}</p>
          <button type="button" className="btn btn--sm btn--soft" onClick={() => gifCancelRef.current?.abort()}>
            {t('Cancel')}
          </button>
        </div>
      ) : null}

      {pendingDeleteCopy ? (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setPendingDelete(null);
          }}
        >
          <div
            className="modal library__delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-delete-title"
          >
            <div className="modal__head">
              <div className="modal__title">
                <span className="modal__icon modal__icon--danger"><AlertTriangle size={19} /></span>
                <div>
                  <h2 id="confirm-delete-title">{pendingDeleteCopy.title}</h2>
                  <p>{t('Posters that already use it are not changed.')}</p>
                </div>
              </div>
              <button
                type="button"
                className="icon-btn modal__close"
                onClick={() => setPendingDelete(null)}
                aria-label={t('Close')}
              >
                <X size={17} />
              </button>
            </div>
            <div className="modal__foot">
              <button type="button" className="btn btn--ghost" onClick={() => setPendingDelete(null)} autoFocus>
                {t('Cancel')}
              </button>
              <button type="button" className="btn btn--danger" onClick={confirmPendingDelete}>
                <Trash2 size={15} />
                {t('Delete')}
              </button>
            </div>
          </div>
        </div>
      ) : null}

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
