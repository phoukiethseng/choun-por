import { Copy, Download, LayoutTemplate, Pencil, PencilLine, Plus, ShieldCheck, Trash2, Upload, Users } from 'lucide-react';
import { useElementSize, MAX_INSTANCES, type PosterInstance } from '../hooks/usePosterWorkspace';
import { useI18n } from '../lib/i18n';
import {
  ARTBOARDS,
  BODY_FONTS,
  DISPLAY_FONTS,
  LAYOUTS,
  PATTERNS,
  TEMPLATES,
  type PosterState,
} from '../data/presets';
import { PosterRenderer } from '../poster/PosterRenderer';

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
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onNew: () => void;
  onQuickStart: () => void;
  onBatch: () => void;
  onExportProject: () => void;
  onImportProject: () => void;
}

function PosterThumb({ poster }: { poster: PosterState }) {
  const { ref, size } = useElementSize<HTMLDivElement>();
  const artboard = ARTBOARDS[poster.format] ?? ARTBOARDS.print;
  const scale = size.width > 0 ? size.width / artboard.width : 0;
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
        <PosterRenderer poster={poster} logoUrl={poster.logo} />
      </div>
    </div>
  );
}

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
  onExportProject,
  onImportProject,
}: PosterLibraryProps) {
  const { t, isKm } = useI18n();

  return (
    <main className="library">
      <div className="library__inner">
        <div className="library__layout">
          <aside className="library__intro">
            <p className="library__kicker">{t('Khmer wishing studio')}</p>
            <h1 className="library__title">{t('Your posters')}</h1>
            <p className="library__khmer" lang="km" aria-hidden="true">ជូនពរ</p>
            <p className="library__sub">
              {t('Personal words, thoughtfully set. Open a design to refine its message, portrait and ceremonial details.')}
            </p>
            <div className="library__cta">
              <button type="button" className="btn btn--primary library__new" onClick={onNew}>
                <Plus size={17} />
                {t('New poster')}
              </button>
              <button type="button" className="btn btn--soft library__new" onClick={onQuickStart}>
                <LayoutTemplate size={16} />
                {t('Start with an occasion')}
              </button>
              <button type="button" className="btn btn--soft library__new" onClick={onBatch}>
                <Users size={16} />
                {t('Batch posters')}
              </button>
            </div>
            <div className="library__intro-note">
              <span className="library__intro-rule" aria-hidden="true" />
              <p>{t('Each design keeps its own words, portrait, typefaces and style.')}</p>
            </div>
          </aside>

          <section className="library__collection" aria-label={t('Saved designs')}>
            <div className="library__collection-head">
              <h2>{t('Saved designs')}</h2>
              <span>{t(instances.length === 1 ? '{count} poster' : '{count} posters', { count: instances.length })}</span>
            </div>

            <div className="library__backup">
              <div className="library__backup-copy">
                <strong>{t('Project backup')}</strong>
                <span>{t('Backup all posters as a JSON file, or restore a backup from another device.')}</span>
              </div>
              <div className="library__backup-actions">
                <button type="button" className="btn btn--soft btn--sm" onClick={onExportProject}>
                  <Download size={14} />
                  {t('Export project')}
                </button>
                <button type="button" className="btn btn--soft btn--sm" onClick={onImportProject}>
                  <Upload size={14} />
                  {t('Import project')}
                </button>
              </div>
            </div>

            <div className="library__grid">
          {instances.map((instance) => {
            const { poster } = instance;
            const template = TEMPLATES[poster.template];
            const displayFont = DISPLAY_FONTS.find((font) => font.id === poster.displayFont)?.name ?? 'Moul';
            const bodyFont = BODY_FONTS.find((font) => font.id === poster.bodyFont)?.name ?? 'Noto Serif Khmer';
            const isCurrent = instance.id === activeId;
            const isRenaming = renamingId === instance.id;

            return (
              <article key={instance.id} className={`poster-card ${isCurrent ? 'is-current' : ''}`}>
                <button
                  type="button"
                  className="poster-card__preview"
                  onClick={() => onOpen(instance.id)}
                  aria-label={t('Edit {name}', { name: instance.name })}
                >
                  <PosterThumb poster={poster} />
                  {isCurrent ? (
                    <span className="poster-card__badge">
                      <span className="dot" />
                      {t('Current')}
                    </span>
                  ) : null}
                  <span className="poster-card__overlay">
                    <span className="poster-card__open">
                      <Pencil size={13} />
                      {t('Edit poster')}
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
                      <h2 className="poster-card__name" title={instance.name}>
                        {instance.name}
                      </h2>
                    )}
                    <span className="poster-card__style" title={t(template.tagline)}>
                      <span
                        className="dot"
                        style={{ background: template.swatches[0], outline: `1px solid ${template.swatches[2]}` }}
                      />
                      {isKm ? template.khmerName : template.name}
                    </span>
                  </div>

                  <p className="poster-card__meta">
                    <strong>{displayFont}</strong> + <strong>{bodyFont}</strong>
                    <br />
                    {t(LAYOUTS[poster.layout].name)} · {t(PATTERNS[poster.pattern].name)} · {ARTBOARDS[poster.format]?.ratio ?? '2:3'}
                  </p>

                  <div className="poster-card__actions">
                    <button
                      type="button"
                      className="btn btn--primary btn--sm"
                      onClick={() => onOpen(instance.id)}
                    >
                      <Pencil size={12} />
                      {t('Edit')}
                    </button>
                    <span className="poster-card__spacer" />
                    <button
                      type="button"
                      className="icon-btn card-icon"
                      title={t('Rename poster')}
                      aria-label={t('Rename {name}', { name: instance.name })}
                      onClick={() => onStartRename(instance.id)}
                    >
                      <PencilLine size={15} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn card-icon"
                      title={t('Duplicate poster')}
                      aria-label={t('Duplicate {name}', { name: instance.name })}
                      onClick={() => onDuplicate(instance.id)}
                    >
                      <Copy size={15} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn card-icon card-icon--danger"
                      title={t(instances.length <= 1 ? 'Keep at least one poster' : 'Delete poster')}
                      aria-label={t('Delete {name}', { name: instance.name })}
                      onClick={() => onDelete(instance.id)}
                      disabled={instances.length <= 1}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </article>
            );
            })}
              <button type="button" className="library-create" onClick={onNew}>
                <span className="library-create__icon"><Plus size={22} /></span>
                <strong>{t('Create another poster')}</strong>
                <span>{t('Start with the New Year sample')}</span>
              </button>
            </div>

            <p className="library__foot">
              <ShieldCheck size={13} />
              {t('Saved on this device · {count} of {max} posters', {
                count: instances.length,
                max: MAX_INSTANCES,
              })}
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
