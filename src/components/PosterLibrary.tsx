import { Copy, Pencil, PencilLine, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useElementSize, MAX_INSTANCES, type PosterInstance } from '../hooks/usePosterWorkspace';
import {
  BODY_FONTS,
  DISPLAY_FONTS,
  LAYOUTS,
  ORNAMENT_LEVELS,
  TEMPLATES,
  type PosterState,
} from '../data/presets';
import { POSTER_WIDTH, PosterRenderer } from '../poster/PosterRenderer';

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
}

function PosterThumb({ poster }: { poster: PosterState }) {
  const { ref, size } = useElementSize<HTMLDivElement>();
  const scale = size.width > 0 ? size.width / POSTER_WIDTH : 0;
  return (
    <div className="library-thumb" ref={ref}>
      <div
        className="library-thumb__scale"
        style={{ transform: `scale(${scale})`, visibility: scale > 0 ? 'visible' : 'hidden' }}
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
}: PosterLibraryProps) {
  return (
    <main className="library">
      <div className="library__inner">
        <div className="library__layout">
          <aside className="library__intro">
            <p className="library__kicker">Khmer wishing studio</p>
            <h1 className="library__title">Your posters</h1>
            <p className="library__khmer" lang="km" aria-hidden="true">ជូនពរ</p>
            <p className="library__sub">
              Personal words, thoughtfully set. Open a design to refine its message, portrait and ceremonial details.
            </p>
            <button type="button" className="btn btn--primary library__new" onClick={onNew}>
              <Plus size={17} />
              New poster
            </button>
            <div className="library__intro-note">
              <span className="library__intro-rule" aria-hidden="true" />
              <p>Each design keeps its own words, portrait, typefaces and style.</p>
            </div>
          </aside>

          <section className="library__collection" aria-label="Saved posters">
            <div className="library__collection-head">
              <h2>Saved designs</h2>
              <span>{instances.length} {instances.length === 1 ? 'poster' : 'posters'}</span>
            </div>

            <div className="library__grid">
          {instances.map((instance) => {
            const { poster } = instance;
            const template = TEMPLATES[poster.template];
            const displayFont = DISPLAY_FONTS.find((font) => font.id === poster.displayFont)?.name ?? 'Moul';
            const bodyFont = BODY_FONTS.find((font) => font.id === poster.bodyFont)?.name ?? 'Noto Serif Khmer';
            const ornament = ORNAMENT_LEVELS[poster.ornament].name;
            const isCurrent = instance.id === activeId;
            const isRenaming = renamingId === instance.id;

            return (
              <article key={instance.id} className={`poster-card ${isCurrent ? 'is-current' : ''}`}>
                <button
                  type="button"
                  className="poster-card__preview"
                  onClick={() => onOpen(instance.id)}
                  aria-label={`Edit ${instance.name}`}
                >
                  <PosterThumb poster={poster} />
                  {isCurrent ? (
                    <span className="poster-card__badge">
                      <span className="dot" />
                      Current
                    </span>
                  ) : null}
                  <span className="poster-card__overlay">
                    <span className="poster-card__open">
                      <Pencil size={13} />
                      Edit poster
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
                        aria-label="Poster name"
                        autoFocus
                      />
                    ) : (
                      <h2 className="poster-card__name" title={instance.name}>
                        {instance.name}
                      </h2>
                    )}
                    <span className="poster-card__style" title={template.tagline}>
                      <span
                        className="dot"
                        style={{ background: template.swatches[0], outline: `1px solid ${template.swatches[2]}` }}
                      />
                      {template.name}
                    </span>
                  </div>

                  <p className="poster-card__meta">
                    <strong>{displayFont}</strong> + <strong>{bodyFont}</strong>
                    <br />
                    {LAYOUTS[poster.layout].name} · {ornament} ornament
                  </p>

                  <div className="poster-card__actions">
                    <button
                      type="button"
                      className="btn btn--primary btn--sm"
                      onClick={() => onOpen(instance.id)}
                    >
                      <Pencil size={12} />
                      Edit
                    </button>
                    <span className="poster-card__spacer" />
                    <button
                      type="button"
                      className="icon-btn card-icon"
                      title="Rename poster"
                      aria-label={`Rename ${instance.name}`}
                      onClick={() => onStartRename(instance.id)}
                    >
                      <PencilLine size={15} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn card-icon"
                      title="Duplicate poster"
                      aria-label={`Duplicate ${instance.name}`}
                      onClick={() => onDuplicate(instance.id)}
                    >
                      <Copy size={15} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn card-icon card-icon--danger"
                      title={instances.length <= 1 ? 'Keep at least one poster' : 'Delete poster'}
                      aria-label={`Delete ${instance.name}`}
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
                <strong>Create another poster</strong>
                <span>Start with the New Year sample</span>
              </button>
            </div>

            <p className="library__foot">
              <ShieldCheck size={13} />
              Saved in this browser · {instances.length} of {MAX_INSTANCES} posters
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
