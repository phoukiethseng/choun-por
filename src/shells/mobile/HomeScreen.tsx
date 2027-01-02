import { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  Copy,
  Download,
  Info,
  Languages,
  LayoutGrid,
  List,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ARTBOARDS, TEMPLATES, type PosterState } from '../../data/presets';
import { useElementSize, type PosterInstance } from '../../hooks/usePosterWorkspace';
import { useBackHandler } from '../../lib/backButton';
import { useI18n } from '../../lib/i18n';
import { isAndroidDevBuild } from '../../platform';
import { BrandMark } from '../../poster/Ornaments';
import { PosterRenderer } from '../../poster/PosterRenderer';

type ViewMode = 'grid' | 'list';
const VIEW_KEY = 'chounpor-mobile-library-view';

function readViewMode(): ViewMode {
  try {
    const stored = window.localStorage.getItem(VIEW_KEY);
    if (stored === 'grid' || stored === 'list') return stored;
  } catch {
    // ignore blocked storage
  }
  return 'grid';
}

const MobileThumb = memo(function MobileThumb({ poster }: { poster: PosterState }) {
  const { ref, size } = useElementSize<HTMLDivElement>();
  const [mounted, setMounted] = useState(false);
  const artboard = ARTBOARDS[poster.format] ?? ARTBOARDS.print;
  const scale = size.width > 0 ? size.width / artboard.width : 0;

  // Mount the live poster preview only when the card approaches the viewport.
  useEffect(() => {
    if (mounted) return;
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      setMounted(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setMounted(true);
          observer.disconnect();
        }
      },
      { rootMargin: '400px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [mounted, ref]);

  return (
    <div
      className="m-thumb"
      ref={ref}
      style={{ aspectRatio: `${artboard.width} / ${artboard.height}` }}
    >
      <div
        className="m-thumb__scale"
        style={{
          width: `${artboard.width}px`,
          height: `${artboard.height}px`,
          transform: `scale(${scale})`,
          visibility: scale > 0 ? 'visible' : 'hidden',
        }}
        aria-hidden="true"
      >
        {mounted ? <PosterRenderer poster={poster} logoUrl={poster.logo} deferFit /> : null}
      </div>
    </div>
  );
});

type SheetState =
  | { kind: 'actions'; id: string }
  | { kind: 'rename'; id: string }
  | { kind: 'delete'; id: string }
  | { kind: 'more' }
  | null;

interface HomeScreenProps {
  instances: PosterInstance[];
  activeId: string;
  onOpen: (id: string) => void;
  onNew: () => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onExportProject: () => void;
  onImportProject: (file: File) => void;
  onOpenInfo: () => void;
}

export function HomeScreen({
  instances,
  activeId,
  onOpen,
  onNew,
  onDuplicate,
  onDelete,
  onRename,
  onExportProject,
  onImportProject,
  onOpenInfo,
}: HomeScreenProps) {
  const { t, isKm, toggleLang } = useI18n();
  const [query, setQuery] = useState('');
  const [view, setView] = useState<ViewMode>(readViewMode);
  const [sheet, setSheet] = useState<SheetState>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const importInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(VIEW_KEY, view);
    } catch {
      // ignore blocked storage
    }
  }, [view]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return instances;
    return instances.filter((instance) => {
      const template = TEMPLATES[instance.poster.template];
      return [instance.name, instance.poster.name, instance.poster.headline, template?.name, template?.khmerName]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q));
    });
  }, [instances, query]);

  const sheetInstance =
    sheet && 'id' in sheet ? instances.find((item) => item.id === sheet.id) ?? null : null;

  const closeSheet = () => setSheet(null);

  useBackHandler(() => {
    if (!sheet) return false;
    closeSheet();
    return true;
  }, sheet !== null);

  const openRename = (instance: PosterInstance) => {
    setRenameDraft(instance.name);
    setSheet({ kind: 'rename', id: instance.id });
  };

  const commitRename = () => {
    if (!sheet || sheet.kind !== 'rename') return;
    const name = renameDraft.trim();
    if (name) onRename(sheet.id, name);
    closeSheet();
  };

  return (
    <div className="m-home">
      <header className="m-home__head">
        <div className="m-home__brand">
          <BrandMark className="m-home__mark" />
          <div>
            <strong>
              Choun Por
              {isAndroidDevBuild ? <span className="m-dev-badge">DEV</span> : null}
            </strong>
            <span>{t('Khmer Wishing Studio')}</span>
          </div>
        </div>
        <button
          type="button"
          className="m-icon-btn"
          onClick={toggleLang}
          aria-label={t('Switch language')}
          title={t('Switch language')}
        >
          <Languages size={19} aria-hidden="true" />
          <span>{isKm ? 'EN' : 'ខ្មែរ'}</span>
        </button>
      </header>

      <div className="m-home__search">
        <Search size={18} aria-hidden="true" />
        <input
          className="m-home__search-input"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('Search posters')}
          aria-label={t('Search posters')}
        />
        {query ? (
          <button
            type="button"
            className="m-icon-btn m-icon-btn--plain"
            onClick={() => setQuery('')}
            aria-label={t('Clear search')}
          >
            <X size={17} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <div className="m-home__actions">
        <button type="button" className="btn btn--primary m-home__new" onClick={onNew}>
          <Plus size={18} aria-hidden="true" />
          {t('New poster')}
        </button>
        <div className="m-home__view-toggle" role="group" aria-label={t('Layout')}>
          <button
            type="button"
            className={view === 'grid' ? 'is-active' : ''}
            aria-pressed={view === 'grid'}
            onClick={() => setView('grid')}
            aria-label={t('Grid view')}
            title={t('Grid view')}
          >
            <LayoutGrid size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={view === 'list' ? 'is-active' : ''}
            aria-pressed={view === 'list'}
            onClick={() => setView('list')}
            aria-label={t('List view')}
            title={t('List view')}
          >
            <List size={18} aria-hidden="true" />
          </button>
        </div>
        <button
          type="button"
          className="m-icon-btn"
          onClick={() => setSheet({ kind: 'more' })}
          aria-label={t('More')}
          title={t('More')}
        >
          <MoreHorizontal size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="m-home__meta">
        <span>{t('{count} of {max} slots', { count: instances.length, max: 24 })}</span>
        <span>{isKm ? 'ផ្ទាំងរូបភាព' : 'Posters'}</span>
      </div>

      {filtered.length === 0 ? (
        <div className="m-home__empty">
          <Search size={26} aria-hidden="true" />
          <strong>{t('No posters match your search.')}</strong>
          <button type="button" className="btn btn--soft" onClick={() => setQuery('')}>
            {t('Clear search')}
          </button>
        </div>
      ) : view === 'grid' ? (
        <ul className={`m-grid${filtered.length === 1 ? ' is-single' : ''}`} role="list">
          {filtered.map((instance) => {
            const template = TEMPLATES[instance.poster.template];
            return (
              <li key={instance.id} className={`m-card${instance.id === activeId ? ' is-current' : ''}`}>
                <button type="button" className="m-card__open" onClick={() => onOpen(instance.id)}>
                  <MobileThumb poster={instance.poster} />
                  <span className="m-card__name">{instance.name}</span>
                  <span className="m-card__meta">
                    {isKm ? template?.khmerName : template?.name} · {t(ARTBOARDS[instance.poster.format]?.label ?? 'Print')}
                  </span>
                </button>
                <button
                  type="button"
                  className="m-card__more"
                  onClick={() => setSheet({ kind: 'actions', id: instance.id })}
                  aria-label={t('Poster actions')}
                  title={t('Poster actions')}
                >
                  <MoreHorizontal size={18} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <ul className="m-list" role="list">
          {filtered.map((instance) => {
            const template = TEMPLATES[instance.poster.template];
            return (
              <li key={instance.id} className={`m-row${instance.id === activeId ? ' is-current' : ''}`}>
                <button type="button" className="m-row__open" onClick={() => onOpen(instance.id)}>
                  <span className="m-row__thumb">
                    <MobileThumb poster={instance.poster} />
                  </span>
                  <span className="m-row__copy">
                    <strong>{instance.name}</strong>
                    <span>
                      {isKm ? template?.khmerName : template?.name} · {t(ARTBOARDS[instance.poster.format]?.label ?? 'Print')}
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  className="m-card__more"
                  onClick={() => setSheet({ kind: 'actions', id: instance.id })}
                  aria-label={t('Poster actions')}
                  title={t('Poster actions')}
                >
                  <MoreHorizontal size={18} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <input
        ref={importInputRef}
        className="visually-hidden"
        type="file"
        accept="application/json,.json"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onImportProject(file);
          if (importInputRef.current) importInputRef.current.value = '';
        }}
      />

      {sheet ? (
        <div
          className="m-sheet-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeSheet();
          }}
        >
          <section className="m-sheet m-sheet--menu" role="dialog" aria-modal="true">
            <div className="m-sheet__grabber" aria-hidden="true" />
            {sheet.kind === 'actions' && sheetInstance ? (
              <>
                <header className="m-sheet__head">
                  <h2>{sheetInstance.name}</h2>
                  <button type="button" className="m-icon-btn m-icon-btn--plain" onClick={closeSheet} aria-label={t('Close')}>
                    <X size={19} aria-hidden="true" />
                  </button>
                </header>
                <div className="m-menu">
                  <button type="button" className="m-menu__item" onClick={() => { closeSheet(); onOpen(sheetInstance.id); }}>
                    <Pencil size={18} aria-hidden="true" /> {t('Open editor')}
                  </button>
                  <button type="button" className="m-menu__item" onClick={() => openRename(sheetInstance)}>
                    <Pencil size={18} aria-hidden="true" /> {t('Rename')}
                  </button>
                  <button type="button" className="m-menu__item" onClick={() => { closeSheet(); onDuplicate(sheetInstance.id); }}>
                    <Copy size={18} aria-hidden="true" /> {t('Duplicate')}
                  </button>
                  <button type="button" className="m-menu__item m-menu__item--danger" onClick={() => setSheet({ kind: 'delete', id: sheetInstance.id })}>
                    <Trash2 size={18} aria-hidden="true" /> {t('Delete')}
                  </button>
                </div>
              </>
            ) : null}

            {sheet.kind === 'rename' && sheetInstance ? (
              <>
                <header className="m-sheet__head">
                  <h2>{t('Rename poster')}</h2>
                  <button type="button" className="m-icon-btn m-icon-btn--plain" onClick={closeSheet} aria-label={t('Close')}>
                    <X size={19} aria-hidden="true" />
                  </button>
                </header>
                <form
                  className="m-sheet__form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    commitRename();
                  }}
                >
                  <input
                    className="input"
                    value={renameDraft}
                    onChange={(event) => setRenameDraft(event.target.value)}
                    aria-label={t('Poster name')}
                    autoFocus
                  />
                  <div className="m-sheet__buttons">
                    <button type="button" className="btn btn--ghost" onClick={closeSheet}>{t('Cancel')}</button>
                    <button type="submit" className="btn btn--primary" disabled={!renameDraft.trim()}>{t('Save')}</button>
                  </div>
                </form>
              </>
            ) : null}

            {sheet.kind === 'delete' && sheetInstance ? (
              <>
                <header className="m-sheet__head">
                  <h2>{t('Delete “{name}”?', { name: sheetInstance.name })}</h2>
                </header>
                <p className="m-sheet__note">{t('This poster is removed from this device. Other posters are not changed.')}</p>
                <div className="m-sheet__buttons">
                  <button type="button" className="btn btn--ghost" onClick={closeSheet}>{t('Cancel')}</button>
                  <button
                    type="button"
                    className="btn btn--danger"
                    onClick={() => {
                      closeSheet();
                      onDelete(sheetInstance.id);
                    }}
                  >
                    <Trash2 size={16} aria-hidden="true" /> {t('Delete')}
                  </button>
                </div>
              </>
            ) : null}

            {sheet.kind === 'more' ? (
              <>
                <header className="m-sheet__head">
                  <h2>{t('Workspace')}</h2>
                  <button type="button" className="m-icon-btn m-icon-btn--plain" onClick={closeSheet} aria-label={t('Close')}>
                    <X size={19} aria-hidden="true" />
                  </button>
                </header>
                <div className="m-menu">
                  <button type="button" className="m-menu__item" onClick={() => { closeSheet(); onOpenInfo(); }}>
                    <Info size={18} aria-hidden="true" /> {t('Info management')}
                  </button>
                  <button
                    type="button"
                    className="m-menu__item"
                    onClick={() => {
                      closeSheet();
                      onExportProject();
                    }}
                  >
                    <Download size={18} aria-hidden="true" /> {t('Export project')}
                  </button>
                  <button type="button" className="m-menu__item" onClick={() => importInputRef.current?.click()}>
                    <Upload size={18} aria-hidden="true" /> {t('Import project')}
                  </button>
                </div>
              </>
            ) : null}
          </section>
        </div>
      ) : null}
    </div>
  );
}
