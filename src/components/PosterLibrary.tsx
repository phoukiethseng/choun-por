import { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  LayoutGrid,
  LayoutTemplate,
  List,
  MoreHorizontal,
  Pencil,
  PencilLine,
  PenLine,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useElementSize, MAX_INSTANCES, type PosterInstance } from '../hooks/usePosterWorkspace';
import { useI18n } from '../lib/i18n';
import {
  ARTBOARDS,
  ARTBOARD_IDS,
  BODY_FONTS,
  DISPLAY_FONTS,
  LAYOUTS,
  PATTERNS,
  TEMPLATES,
  type PosterState,
} from '../data/presets';
import { PosterRenderer } from '../poster/PosterRenderer';
import { Select } from './Select';

interface PosterLibraryProps {
  instances: PosterInstance[];
  activeId: string;
  renamingId: string | null;
  renameDraft: string;
  onRenameDraft: (value: string) => void;
  onStartRename: (id: string) => void;
  onCommitRename: () => void;
  onCancelRename: () => void;
  onOpen: (id: string) => void;
  onDuplicate: (ids: string[]) => void;
  onDelete: (ids: string[]) => void;
  onNew: () => void;
  onQuickStart: () => void;
  onBatch: () => void;
  onOpenInfo: () => void;
  onExportProject: () => void;
  onImportProject: () => void;
}

type SortId = 'current' | 'name-asc' | 'name-desc' | 'style' | 'format';
type ViewMode = 'grid' | 'list';

const PosterThumb = memo(function PosterThumb({ poster }: { poster: PosterState }) {
  const { ref, size } = useElementSize<HTMLDivElement>();
  const [mounted, setMounted] = useState(false);
  const artboard = ARTBOARDS[poster.format] ?? ARTBOARDS.print;
  const scale = size.width > 0 ? size.width / artboard.width : 0;

  // With up to 24 posters in a library, mounting every full 1080×1620 poster
  // (with its SVG ornaments, patterns and fit measurement) on first paint is
  // expensive. Mount a card's live preview only when it is near the viewport.
  useEffect(() => {
    if (mounted) return;
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      setMounted(true);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setMounted(true);
        observer.disconnect();
      }
    }, { rootMargin: '600px 0px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, [mounted, ref]);

  return (
    <div
      className="library-thumb"
      ref={ref}
      style={{ aspectRatio: `${artboard.width} / ${artboard.height}` }}
    >
      <div
        className="library-thumb__scale"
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

export function PosterLibrary({
  instances,
  activeId,
  renamingId,
  renameDraft,
  onRenameDraft,
  onStartRename,
  onCommitRename,
  onCancelRename,
  onOpen,
  onDuplicate,
  onDelete,
  onNew,
  onQuickStart,
  onBatch,
  onOpenInfo,
  onExportProject,
  onImportProject,
}: PosterLibraryProps) {
  const { t, isKm } = useI18n();
  const [query, setQuery] = useState('');
  const [styleFilter, setStyleFilter] = useState('all');
  const [formatFilter, setFormatFilter] = useState('all');
  const [sort, setSort] = useState<SortId>('current');
  const [view, setView] = useState<ViewMode>(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 980px)').matches ? 'list' : 'grid',
  );
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [deleteIds, setDeleteIds] = useState<string[] | null>(null);
  const [actionsOpen, setActionsOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const actionsMenuRef = useRef<HTMLDivElement | null>(null);
  const lastSelectedIndexRef = useRef<number | null>(null);


  const filteredInstances = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    const locale = isKm ? 'km' : 'en';
    const result = instances.filter((instance) => {
      const { poster } = instance;
      const template = TEMPLATES[poster.template];
      const displayFont = DISPLAY_FONTS.find((font) => font.id === poster.displayFont)?.name ?? '';
      const bodyFont = BODY_FONTS.find((font) => font.id === poster.bodyFont)?.name ?? '';
      const searchable = [
        instance.name,
        template?.name,
        template?.khmerName,
        template?.tagline,
        displayFont,
        bodyFont,
        LAYOUTS[poster.layout]?.name,
        PATTERNS[poster.pattern]?.name,
        ARTBOARDS[poster.format]?.ratio,
      ]
        .filter(Boolean)
        .join(' ')
        .toLocaleLowerCase();

      return (
        (!normalizedQuery || searchable.includes(normalizedQuery)) &&
        (styleFilter === 'all' || poster.template === styleFilter) &&
        (formatFilter === 'all' || poster.format === formatFilter)
      );
    });

    return result.sort((a, b) => {
      if (sort === 'name-asc') return a.name.localeCompare(b.name, locale);
      if (sort === 'name-desc') return b.name.localeCompare(a.name, locale);
      if (sort === 'style') {
        return (TEMPLATES[a.poster.template]?.name ?? '').localeCompare(
          TEMPLATES[b.poster.template]?.name ?? '',
          locale,
        );
      }
      if (sort === 'format') {
        return (ARTBOARDS[a.poster.format]?.ratio ?? '').localeCompare(ARTBOARDS[b.poster.format]?.ratio ?? '');
      }
      return Number(b.id === activeId) - Number(a.id === activeId);
    });
  }, [instances, query, styleFilter, formatFilter, sort, activeId, isKm]);

  useEffect(() => {
    setSelectedIds((current) => {
      const validIds = new Set(instances.map((instance) => instance.id));
      const next = new Set([...current].filter((id) => validIds.has(id)));
      return next.size === current.size ? current : next;
    });
  }, [instances]);

  useEffect(() => {
    if (!deleteIds) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDeleteIds(null);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [deleteIds]);

  useEffect(() => {
    if (!actionsOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!actionsMenuRef.current?.contains(event.target as Node)) setActionsOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActionsOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [actionsOpen]);

  useEffect(() => {
    if (!filtersOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFiltersOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [filtersOpen]);

  useEffect(() => {
    if (selectedIds.size === 0 || deleteIds) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setSelectedIds(new Set());
      lastSelectedIndexRef.current = null;
      setSelectionMode(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedIds.size, deleteIds]);

  const selectedCount = selectedIds.size;
  const selectionActive = selectionMode || selectedCount > 0;
  const visibleSelectedCount = filteredInstances.filter((instance) => selectedIds.has(instance.id)).length;
  const hiddenSelectedCount = selectedCount - visibleSelectedCount;
  const allVisibleSelected =
    filteredInstances.length > 0 && filteredInstances.every((instance) => selectedIds.has(instance.id));
  const someVisibleSelected = visibleSelectedCount > 0 && !allVisibleSelected;
  const deleteTargets = deleteIds
    ? deleteIds.map((id) => instances.find((instance) => instance.id === id)).filter((instance): instance is PosterInstance => Boolean(instance))
    : [];
  const canDeleteSelection = selectedCount > 0 && selectedCount < instances.length;
  const hasFilters = query.trim() !== '' || styleFilter !== 'all' || formatFilter !== 'all';
  const activeFilterCount =
    Number(styleFilter !== 'all') + Number(formatFilter !== 'all') + Number(sort !== 'current');

  const toggleSelected = (id: string, range = false) => {
    const index = filteredInstances.findIndex((instance) => instance.id === id);
    if (index < 0) return;
    setSelectedIds((current) => {
      const next = new Set(current);
      const lastIndex = lastSelectedIndexRef.current;
      if (range && lastIndex !== null) {
        const start = Math.min(lastIndex, index);
        const end = Math.max(lastIndex, index);
        const shouldSelect = !next.has(id);
        for (let cursor = start; cursor <= end; cursor += 1) {
          const instance = filteredInstances[cursor];
          if (!instance) continue;
          if (shouldSelect) next.add(instance.id);
          else next.delete(instance.id);
        }
      } else if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
    lastSelectedIndexRef.current = index;
  };

  const toggleVisibleSelected = () => {
    setSelectedIds((current) => {
      const next = new Set(current);
      for (const instance of filteredInstances) {
        if (allVisibleSelected) next.delete(instance.id);
        else next.add(instance.id);
      }
      return next;
    });
    lastSelectedIndexRef.current = null;
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
    lastSelectedIndexRef.current = null;
    setSelectionMode(false);
  };

  const resetFilters = () => {
    setQuery('');
    setStyleFilter('all');
    setFormatFilter('all');
  };

  const confirmDelete = () => {
    if (!deleteIds || deleteIds.length === 0) return;
    onDelete(deleteIds);
    setSelectedIds((current) => {
      const next = new Set(current);
      for (const id of deleteIds) next.delete(id);
      return next;
    });
    setSelectionMode(false);
    setDeleteIds(null);
  };

  return (
    <main className={`library${selectionActive ? ' is-selecting' : ''}`}>
      <div className="library__inner">
        <header className="library__hero">
          <div className="library__hero-copy">
            <h1 className="library__title">{t('Your posters')}</h1>
            <p className="library__sub">
              {t('Personal words, thoughtfully set. Open a design to refine its message, portrait and ceremonial details.')}
            </p>
          </div>
          <div className="library__cta">
            <button type="button" className="btn btn--primary library__new" onClick={onNew}>
              <Plus size={17} />
              {t('New poster')}
            </button>
            <div className="library__more" ref={actionsMenuRef}>
              <button
                type="button"
                className="btn btn--soft library__new library__more-toggle"
                aria-haspopup="menu"
                aria-expanded={actionsOpen}
                aria-label={t('More actions')}
                title={t('More actions')}
                onClick={() => setActionsOpen((open) => !open)}
              >
                <MoreHorizontal size={18} />
              </button>
              {actionsOpen ? (
                <>
                  <div className="sheet-backdrop library__more-backdrop" onClick={() => setActionsOpen(false)} aria-hidden="true" />
                  <div className="library__more-menu" role="menu" aria-label={t('More actions')}>
                    <div className="library__more-sheet-head">
                      <strong>{t('More actions')}</strong>
                      <button type="button" className="icon-btn" onClick={() => setActionsOpen(false)} aria-label={t('Close')}>
                        <X size={16} />
                      </button>
                    </div>
                  <button
                    type="button"
                    role="menuitem"
                    className="library__more-item"
                    onClick={() => {
                      setActionsOpen(false);
                      onQuickStart();
                    }}
                  >
                    <span className="library__more-icon"><LayoutTemplate size={16} /></span>
                    {t('Start with a preset')}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="library__more-item"
                    onClick={() => {
                      setActionsOpen(false);
                      onBatch();
                    }}
                  >
                    <span className="library__more-icon"><Users size={16} /></span>
                    {t('Batch posters')}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="library__more-item"
                    onClick={() => {
                      setActionsOpen(false);
                      onOpenInfo();
                    }}
                  >
                    <span className="library__more-icon"><PenLine size={16} /></span>
                    {t('Info')}
                  </button>
                  <div className="library__more-divider" role="separator" />
                  <button
                    type="button"
                    role="menuitem"
                    className="library__more-item"
                    onClick={() => {
                      setActionsOpen(false);
                      onExportProject();
                    }}
                  >
                    <span className="library__more-icon"><Download size={16} /></span>
                    {t('Export project')}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="library__more-item"
                    onClick={() => {
                      setActionsOpen(false);
                      onImportProject();
                    }}
                  >
                    <span className="library__more-icon"><Upload size={16} /></span>
                    {t('Import project')}
                  </button>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </header>

        <section className="library__collection" aria-label={t('Saved designs')}>
          <div className="library__toolbar">
            <label className="library__search">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('Search by name, style or font…')}
                aria-label={t('Search posters')}
              />
              {query ? (
                <button type="button" onClick={() => setQuery('')} aria-label={t('Clear search')}>
                  <X size={14} />
                </button>
              ) : null}
            </label>

            <button
              type="button"
              className={`library__filter-toggle${filtersOpen ? ' is-open' : ''}${activeFilterCount > 0 ? ' has-filters' : ''}`}
              onClick={() => setFiltersOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={filtersOpen}
              aria-label={t('Filters')}
              title={t('Filters')}
            >
              <SlidersHorizontal size={18} aria-hidden="true" />
              <span>{t('Filters')}</span>
              {activeFilterCount > 0 ? <b>{activeFilterCount}</b> : null}
            </button>

            <div className="library__filters">
              <div className="library__select">
                <Select
                  value={styleFilter}
                  ariaLabel={t('Filter by style')}
                  onChange={setStyleFilter}
                  options={[
                    { value: 'all', label: t('All styles') },
                    ...(Object.keys(TEMPLATES) as Array<keyof typeof TEMPLATES>).map((id) => ({
                      value: id,
                      label: isKm ? TEMPLATES[id].khmerName : TEMPLATES[id].name,
                    })),
                  ]}
                />
              </div>
              <div className="library__select">
                <Select
                  value={formatFilter}
                  ariaLabel={t('Filter by format')}
                  onChange={setFormatFilter}
                  options={[
                    { value: 'all', label: t('All formats') },
                    ...ARTBOARD_IDS.map((id) => ({
                      value: id,
                      label: `${t(ARTBOARDS[id].label)} · ${ARTBOARDS[id].ratio}`,
                    })),
                  ]}
                />
              </div>
              <div className="library__select library__select--sort">
                <Select
                  value={sort}
                  ariaLabel={t('Sort posters')}
                  onChange={(value) => setSort(value as SortId)}
                  options={[
                    { value: 'current', label: t('Current first') },
                    { value: 'name-asc', label: t('Name A–Z') },
                    { value: 'name-desc', label: t('Name Z–A') },
                    { value: 'style', label: t('Style') },
                    { value: 'format', label: t('Format') },
                  ]}
                />
              </div>
            </div>

            <div className="library__view-toggle" role="group" aria-label={t('View')}>
              <button
                type="button"
                className={view === 'grid' ? 'is-active' : ''}
                aria-label={t('Grid view')}
                aria-pressed={view === 'grid'}
                onClick={() => setView('grid')}
              >
                <LayoutGrid size={16} />
              </button>
              <button
                type="button"
                className={view === 'list' ? 'is-active' : ''}
                aria-label={t('List view')}
                aria-pressed={view === 'list'}
                onClick={() => setView('list')}
              >
                <List size={17} />
              </button>
            </div>
          </div>

          <div className={`library__results-bar${selectionActive ? ' is-selecting' : ''}`}>
            <div className="library__results-normal">
              <span>{t('Showing {count} of {total}', { count: filteredInstances.length, total: instances.length })}</span>
              {filteredInstances.length > 0 ? (
                <div className="library__results-tools">
                  <label className="library__select-all">
                    <input
                      ref={(input) => { if (input) input.indeterminate = someVisibleSelected; }}
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleVisibleSelected}
                    />
                    {t('Select all visible')}
                  </label>
                  <button type="button" className="text-link library__select-mode" onClick={() => setSelectionMode(true)}>
                    {t('Select')}
                  </button>
                </div>
              ) : null}
            </div>
            {selectionActive ? (
              <div className="library__selection-head">
                <strong>{selectedCount > 0 ? t('{count} selected', { count: selectedCount }) : t('Select posters')}</strong>
                <div className="library__selection-tools">
                  {filteredInstances.length > 0 ? (
                    <button type="button" className="text-link" onClick={toggleVisibleSelected}>
                      {allVisibleSelected ? t('Deselect all') : t('Select all')}
                    </button>
                  ) : null}
                  <button type="button" className="btn btn--sm btn--soft" onClick={clearSelection}>
                    {t('Done')}
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          {selectedCount > 0 ? (
            <div className="library__bulkbar" role="region" aria-label={t('Bulk actions')}>
              <div className="library__bulkbar-copy">
                <strong>{t('{count} selected', { count: selectedCount })}</strong>
                {hiddenSelectedCount > 0 ? <span className="library__bulkbar-hidden">{t('{count} hidden', { count: hiddenSelectedCount })}</span> : null}
                <button type="button" className="text-link" onClick={clearSelection}>
                  {t('Clear selection')}
                </button>
              </div>
              <div className="library__bulkbar-actions">
                <button type="button" className="btn btn--soft btn--sm" onClick={() => { onDuplicate([...selectedIds]); clearSelection(); }}>
                  <Copy size={14} />
                  {t('Duplicate selected')}
                </button>
                <button
                  type="button"
                  className="btn btn--danger btn--sm"
                  disabled={!canDeleteSelection}
                  title={!canDeleteSelection ? t('Keep at least one poster') : undefined}
                  onClick={() => setDeleteIds([...selectedIds])}
                >
                  <Trash2 size={14} />
                  {t('Delete selected')}
                </button>
              </div>
            </div>
          ) : null}

          {filteredInstances.length > 0 ? (
            <div className={`library__grid ${view === 'list' ? 'is-list' : ''}`}>
              {filteredInstances.map((instance) => {
                const { poster } = instance;
                const isCurrent = instance.id === activeId;
                const isRenaming = renamingId === instance.id;
                const isSelected = selectedIds.has(instance.id);
                const template = TEMPLATES[poster.template];
                const artboard = ARTBOARDS[poster.format] ?? ARTBOARDS.print;

                return (
                  <article key={instance.id} className={`poster-card ${isCurrent ? 'is-current' : ''} ${isSelected ? 'is-selected' : ''} ${selectionActive ? 'is-selecting' : ''}`}>
                    {isCurrent ? <span className="poster-card__now">{t('Now showing')}</span> : null}
                    <label className="poster-card__select" title={t('Select {name}', { name: instance.name })}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(event) => toggleSelected(instance.id, (event.nativeEvent as MouseEvent).shiftKey)}
                        aria-label={t('Select {name}', { name: instance.name })}
                      />
                    </label>
                    <button
                      type="button"
                      className="poster-card__preview"
                      onClick={(event) => {
                        if (selectionActive) toggleSelected(instance.id, event.shiftKey);
                        else onOpen(instance.id);
                      }}
                      aria-label={selectionActive ? t('Select {name}', { name: instance.name }) : t('Edit {name}', { name: instance.name })}
                    >
                      <PosterThumb poster={poster} />
                      <span className="poster-card__overlay">
                        <span className="poster-card__open">
                          {selectionActive ? <Check size={13} /> : <Pencil size={13} />}
                          {selectionActive ? (isSelected ? t('Selected') : t('Select poster')) : t('Edit poster')}
                        </span>
                      </span>
                    </button>

                    <div className="poster-card__body">
                      <div className="poster-card__title-row">
                        {isRenaming ? (
                          <input
                            className="poster-card__rename"
                            value={renameDraft}
                            onChange={(event) => onRenameDraft(event.target.value)}
                            onBlur={onCommitRename}
                            onKeyDown={(event) => {
                              if (event.key === 'Enter') {
                                event.preventDefault();
                                event.currentTarget.blur();
                              } else if (event.key === 'Escape') {
                                event.preventDefault();
                                onCancelRename();
                                event.currentTarget.blur();
                              }
                            }}
                            onFocus={(event) => event.currentTarget.select()}
                            maxLength={60}
                            aria-label={t('Poster name')}
                            autoFocus
                          />
                        ) : (
                          <div className="poster-card__title-wrap">
                            <h2 className="poster-card__name" title={instance.name}>{instance.name}</h2>
                            <button
                              type="button"
                              className="icon-btn card-icon poster-card__rename-btn"
                              title={t('Rename poster')}
                              aria-label={t('Rename {name}', { name: instance.name })}
                              onClick={() => onStartRename(instance.id)}
                            >
                              <PencilLine size={14} />
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="poster-card__meta">
                        <span>{isKm ? template.khmerName : template.name}</span>
                        <b>{artboard.ratio}</b>
                      </div>
                      <div className="poster-card__actions">
                        <button type="button" className="btn btn--primary btn--sm" onClick={() => onOpen(instance.id)}>
                          <Pencil size={12} />
                          {t('Edit')}
                        </button>
                        <span className="poster-card__spacer" />
                        <button
                          type="button"
                          className="icon-btn card-icon"
                          title={t('Duplicate poster')}
                          aria-label={t('Duplicate {name}', { name: instance.name })}
                          onClick={() => onDuplicate([instance.id])}
                        >
                          <Copy size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn card-icon card-icon--danger"
                          title={instances.length <= 1 ? t('Keep at least one poster') : t('Delete poster')}
                          aria-label={t('Delete {name}', { name: instance.name })}
                          onClick={() => setDeleteIds([instance.id])}
                          disabled={instances.length <= 1}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
              {!selectionActive && !hasFilters && instances.length < MAX_INSTANCES ? (
                <button type="button" className="library-create" onClick={onNew}>
                  <span className="library-create__icon"><Plus size={22} /></span>
                  <strong>{t('Create another poster')}</strong>
                  <span>{t('Start with the New Year sample')}</span>
                </button>
              ) : null}
            </div>
          ) : (
            <div className="library__empty">
              <span className="library__empty-icon"><Search size={24} /></span>
              <h3>{t('No posters found')}</h3>
              <p>{t('Try a different search or clear the filters.')}</p>
              <button type="button" className="btn btn--soft btn--sm" onClick={resetFilters}>
                {t('Reset filters')}
              </button>
            </div>
          )}

        </section>
      </div>

      {filtersOpen ? (
        <>
          <div className="sheet-backdrop library__filters-backdrop" onClick={() => setFiltersOpen(false)} aria-hidden="true" />
          <section className="library__filters-sheet" role="dialog" aria-modal="true" aria-labelledby="library-filters-title">
            <header className="library__filters-sheet-head">
              <strong id="library-filters-title">{t('Filter & view')}</strong>
              <button type="button" className="icon-btn" onClick={() => setFiltersOpen(false)} aria-label={t('Close')}>
                <X size={18} aria-hidden="true" />
              </button>
            </header>
            <div className="library__filters-sheet-body">
              <label className="library__sheet-field">
                <span>{t('Style')}</span>
                <Select
                  value={styleFilter}
                  ariaLabel={t('Filter by style')}
                  onChange={setStyleFilter}
                  options={[
                    { value: 'all', label: t('All styles') },
                    ...(Object.keys(TEMPLATES) as Array<keyof typeof TEMPLATES>).map((id) => ({
                      value: id,
                      label: isKm ? TEMPLATES[id].khmerName : TEMPLATES[id].name,
                    })),
                  ]}
                />
              </label>
              <label className="library__sheet-field">
                <span>{t('Format')}</span>
                <Select
                  value={formatFilter}
                  ariaLabel={t('Filter by format')}
                  onChange={setFormatFilter}
                  options={[
                    { value: 'all', label: t('All formats') },
                    ...ARTBOARD_IDS.map((id) => ({
                      value: id,
                      label: `${t(ARTBOARDS[id].label)} · ${ARTBOARDS[id].ratio}`,
                    })),
                  ]}
                />
              </label>
              <label className="library__sheet-field">
                <span>{t('Sort')}</span>
                <Select
                  value={sort}
                  ariaLabel={t('Sort posters')}
                  onChange={(value) => setSort(value as SortId)}
                  options={[
                    { value: 'current', label: t('Current first') },
                    { value: 'name-asc', label: t('Name A–Z') },
                    { value: 'name-desc', label: t('Name Z–A') },
                    { value: 'style', label: t('Style') },
                    { value: 'format', label: t('Format') },
                  ]}
                />
              </label>
              <div className="library__sheet-field">
                <span>{t('View')}</span>
                <div className="library__view-toggle" role="group" aria-label={t('View')}>
                  <button
                    type="button"
                    className={view === 'grid' ? 'is-active' : ''}
                    aria-label={t('Grid view')}
                    aria-pressed={view === 'grid'}
                    onClick={() => setView('grid')}
                  >
                    <LayoutGrid size={17} />
                    {t('Grid')}
                  </button>
                  <button
                    type="button"
                    className={view === 'list' ? 'is-active' : ''}
                    aria-label={t('List view')}
                    aria-pressed={view === 'list'}
                    onClick={() => setView('list')}
                  >
                    <List size={18} />
                    {t('List')}
                  </button>
                </div>
              </div>
            </div>
            <footer className="library__filters-sheet-foot">
              {hasFilters || activeFilterCount > 0 ? (
                <button type="button" className="btn btn--soft" onClick={resetFilters}>
                  {t('Reset filters')}
                </button>
              ) : null}
              <button type="button" className="btn btn--primary" onClick={() => setFiltersOpen(false)}>
                {t('Show {count} posters', { count: filteredInstances.length })}
              </button>
            </footer>
          </section>
        </>
      ) : null}

      {deleteIds ? (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setDeleteIds(null); }}>
          <div className="modal library__delete-modal" role="dialog" aria-modal="true" aria-labelledby="delete-posters-title">
            <div className="modal__head">
              <div className="modal__title">
                <span className="modal__icon modal__icon--danger"><AlertTriangle size={19} /></span>
                <div>
                  <h2 id="delete-posters-title">
                    {deleteTargets.length === 1 ? t('Delete this poster?') : t('Delete {count} posters?', { count: deleteTargets.length })}
                  </h2>
                  <p>{t('This action cannot be undone.')}</p>
                </div>
              </div>
              <button type="button" className="icon-btn modal__close" onClick={() => setDeleteIds(null)} aria-label={t('Close')}>
                <X size={17} />
              </button>
            </div>
            <div className="library__delete-body">
              <p>{t('The selected text, styling, portraits and logos will be removed from this workspace.')}</p>
              {deleteTargets.length > 0 ? (
                <ul>
                  {deleteTargets.slice(0, 4).map((instance) => <li key={instance.id}>{instance.name}</li>)}
                  {deleteTargets.length > 4 ? <li>{t('+ {count} more', { count: deleteTargets.length - 4 })}</li> : null}
                </ul>
              ) : null}
            </div>
            <div className="modal__foot">
              <button type="button" className="btn btn--ghost" onClick={() => setDeleteIds(null)} autoFocus>
                {t('Cancel')}
              </button>
              <button type="button" className="btn btn--danger" onClick={confirmDelete}>
                <Trash2 size={15} />
                {deleteTargets.length === 1 ? t('Delete poster') : t('Delete posters')}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
