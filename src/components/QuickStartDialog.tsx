import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, LayoutTemplate, Sparkles, X } from 'lucide-react';
import {
  ARTBOARDS,
  DEFAULT_DECORATION,
  FRAME_IDS,
  SAMPLE_CONTENT,
  SAMPLE_PHOTO,
  TEMPLATES,
  recipesForOccasion,
  type ArtboardFormat,
  type PosterState,
  type Recipe,
  type SampleContent,
} from '../data/presets';
import { useElementSize } from '../hooks/usePosterWorkspace';
import { useI18n } from '../lib/i18n';
import { PosterRenderer } from '../poster/PosterRenderer';

type ApplyTarget = 'new' | 'current';

interface QuickStartDialogProps {
  open: boolean;
  onClose: () => void;
  mode: 'library' | 'editor';
  format: ArtboardFormat;
  onApply: (sample: SampleContent, recipe: Recipe, target: ApplyTarget, styleOnly: boolean) => void;
}

function recipePoster(sample: SampleContent, recipe: Recipe, format: ArtboardFormat): PosterState {
  return {
    template: recipe.template,
    layout: recipe.layout,
    format,
    motion: 'ceremonial',
    motionSpeed: 1,
    pattern: recipe.pattern,
    patternStrength: 1,
    ...DEFAULT_DECORATION,
    border: 'frame',
    ornament: recipe.border === 'corners' ? 'kbach'
      : (FRAME_IDS as readonly string[]).includes(recipe.border) ? 'none'
        : recipe.border as PosterState['ornament'],
    displayFont: recipe.displayFont,
    bodyFont: recipe.bodyFont,
    ...sample.content,
    photo: SAMPLE_PHOTO,
    portraitSize: 1,
    photoZoom: 1.08,
    photoX: 0,
    photoY: 0,
    logo: null,
    showLogo: true,
    textScale: 1,
    textSizes: { opening: 1, headline: 1, address: 1, name: 1, role: 1, message: 1, footer: 1 },
    textOrder: ['opening', 'headline', 'address', 'name', 'role', 'message', 'footer'],
    blockGap: 14,
    recipientGap: 6,
    lineHeight: 1.75,
    shadowStrength: 0.35,
    textShadow: false,
  };
}

function RecipeThumb({ sample, recipe, format }: { sample: SampleContent; recipe: Recipe; format: ArtboardFormat }) {
  const { ref, size } = useElementSize<HTMLDivElement>();
  const artboard = ARTBOARDS[format] ?? ARTBOARDS.print;
  const scale = size.width > 0 ? size.width / artboard.width : 0;
  const poster = useMemo(() => recipePoster(sample, recipe, format), [sample, recipe, format]);
  return (
    <div
      className="recipe-thumb"
      ref={ref}
      style={{ aspectRatio: `${artboard.width} / ${artboard.height}` }}
    >
      <div
        className="recipe-thumb__scale"
        style={{
          width: `${artboard.width}px`,
          height: `${artboard.height}px`,
          transform: `scale(${scale})`,
          visibility: scale > 0 ? 'visible' : 'hidden',
        }}
        aria-hidden="true"
      >
        <PosterRenderer poster={poster} logoUrl={null} />
      </div>
    </div>
  );
}

export function QuickStartDialog({ open, onClose, mode, format, onApply }: QuickStartDialogProps) {
  const { t, isKm } = useI18n();
  const [selectedId, setSelectedId] = useState(SAMPLE_CONTENT[0]?.id ?? 'new-year');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const selected = SAMPLE_CONTENT.find((sample) => sample.id === selectedId) ?? SAMPLE_CONTENT[0];
  const recipes = useMemo(() => recipesForOccasion(selected.id), [selected.id]);
  if (!open || !selected) return null;

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="modal quickstart-modal" role="dialog" aria-modal="true" aria-labelledby="quickstart-title">
        <header className="modal__head">
          <div className="modal__title">
            <span className="modal__icon"><LayoutTemplate size={18} /></span>
            <div>
              <h2 id="quickstart-title">{t('Start with an occasion')}</h2>
              <p>{t('Pick an occasion, choose a curated look, and make it your own. Everything stays editable.')}</p>
            </div>
          </div>
          <button type="button" className="icon-btn modal__close" onClick={onClose} aria-label={t('Close')}>
            <X size={18} />
          </button>
        </header>

        <div className="quickstart-body">
          <aside className="quickstart-occasions" aria-label={t('Occasions')}>
            <div className="quickstart-label">{t('Occasions')} <span>{SAMPLE_CONTENT.length}</span></div>
            <div className="quickstart-occasion-list">
              {SAMPLE_CONTENT.map((sample) => {
                const active = sample.id === selected.id;
                return (
                  <button
                    key={sample.id}
                    type="button"
                    className={`quick-occasion ${active ? 'is-active' : ''}`}
                    onClick={() => setSelectedId(sample.id)}
                    aria-pressed={active}
                  >
                    <span className="quick-occasion__copy">
                      <strong>{isKm ? sample.khmerLabel : sample.label}</strong>
                      <span lang={isKm ? 'en' : 'km'}>{isKm ? sample.label : sample.khmerLabel}</span>
                    </span>
                    {active ? <Check size={14} strokeWidth={2.5} /> : null}
                  </button>
                );
              })}
            </div>
          </aside>

          <div className="quickstart-recipes">
            <div className="quickstart-selected">
              <div>
                <span className="quickstart-label">{t('Selected occasion')}</span>
                <h3>{isKm ? selected.khmerLabel : selected.label}</h3>
                <p>{t(selected.description)}</p>
              </div>
              <span className="quickstart-count">
                <Sparkles size={13} /> {t('{count} curated looks', { count: recipes.length })}
              </span>
            </div>

            <div className="quickstart-recipe-grid">
              {recipes.map((recipe) => {
                const template = TEMPLATES[recipe.template];
                return (
                  <article className="quick-recipe" key={recipe.id}>
                    <RecipeThumb sample={selected} recipe={recipe} format={format} />
                    <div className="quick-recipe__body">
                      <div className="quick-recipe__title">
                        <h4>{isKm ? recipe.khmerLabel : recipe.label}</h4>
                        <span>{isKm ? template.name : template.khmerName}</span>
                      </div>
                      <p>{t(recipe.description)}</p>
                      <div className="quick-recipe__actions">
                        <button
                          type="button"
                          className="btn btn--primary btn--sm"
                          onClick={() => {
                            onApply(selected, recipe, mode === 'library' ? 'new' : 'current', false);
                            onClose();
                          }}
                        >
                          {mode === 'library' ? t('Create poster') : t('Apply full recipe')}
                          <ArrowRight size={13} />
                        </button>
                        {mode === 'editor' ? (
                          <>
                            <button
                              type="button"
                              className="btn btn--soft btn--sm"
                              onClick={() => {
                                onApply(selected, recipe, 'current', true);
                                onClose();
                              }}
                            >
                              {t('Style only')}
                            </button>
                            <button
                              type="button"
                              className="btn btn--ghost btn--sm"
                              onClick={() => {
                                onApply(selected, recipe, 'new', false);
                                onClose();
                              }}
                            >
                              {t('New poster')}
                            </button>
                          </>
                        ) : null}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
