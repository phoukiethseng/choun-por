import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_STATE,
  SAMPLE_CONTENT,
  TEMPLATES,
  recipeStylePatch,
  recipesForOccasion,
  type PosterState,
  type TemplateId,
} from '../data/presets';
import { ScaledPoster } from './ScaledPoster';
import { useDocLang } from './useDocLang';

const RAIL_STYLES: TemplateId[] = [
  'azure',
  'ruby',
  'emerald',
  'midnight',
  'ivory',
  'saffron',
  'plum',
  'peacock',
  'rose',
  'mekong',
  'coral',
  'emerald-blessing',
];

const SAMPLE_NAME = 'សុខ ចន្ទ្រា';
const SAMPLE_PHOTO = './assets/sample-portrait.svg';

const COPY = {
  en: {
    previous: 'Previous styles',
    next: 'Next styles',
    viewLarger: 'View larger',
    close: 'Close',
    styles: '12 styles',
    download: 'Download the app to try all 12 styles',
    railLabel: 'Twelve decorative styles',
  },
  km: {
    previous: 'រចនាបថមុនៗ',
    next: 'រចនាបថបន្ទាប់ៗ',
    viewLarger: 'មើលធំជាង',
    close: 'បិទ',
    styles: 'រចនាបថ 12',
    download: 'ទាញយកកម្មវិធីដើម្បីសាកល្បងរចនាបថទាំង 12',
    railLabel: 'រចនាបថលម្អដប់ពីរ',
  },
} as const;

function buildRailPoster(style: TemplateId): PosterState {
  const sample = SAMPLE_CONTENT[0];
  const recipe = recipesForOccasion(sample.id).find((item) => item.template === style);
  return {
    ...DEFAULT_STATE,
    ...sample.content,
    ...(recipe ? recipeStylePatch(recipe) : {}),
    name: SAMPLE_NAME,
    photo: SAMPLE_PHOTO,
  };
}

export function PlaybillRail() {
  const lang = useDocLang();
  const copy = COPY[lang];
  const [active, setActive] = useState<TemplateId | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const posters = useMemo(() => {
    const map = new Map<TemplateId, PosterState>();
    for (const style of RAIL_STYLES) map.set(style, buildRailPoster(style));
    return map;
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (active && !dialog.open) dialog.showModal();
    if (!active && dialog.open) dialog.close();
  }, [active]);

  function scrollRail(direction: 1 | -1) {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({ left: direction * Math.max(280, track.clientWidth * 0.72), behavior: 'smooth' });
  }

  const activeTheme = active ? TEMPLATES[active] : null;

  return (
    <>
      <div className="playbill-toolbar">
        <span className="playbill-count">{copy.styles}</span>
        <div className="playbill-nav">
          <button type="button" className="rail-button" onClick={() => scrollRail(-1)} aria-label={copy.previous}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
          </button>
          <button type="button" className="rail-button" onClick={() => scrollRail(1)} aria-label={copy.next}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6" /></svg>
          </button>
        </div>
      </div>

      <div ref={trackRef} className="playbill-track" role="group" aria-label={copy.railLabel}>
        {RAIL_STYLES.map((style) => {
          const theme = TEMPLATES[style];
          const poster = posters.get(style);
          if (!poster) return null;
          const name = lang === 'km' ? theme.khmerName : theme.name;
          return (
            <button
              key={style}
              type="button"
              className="playbill-card"
              aria-label={`${name} — ${copy.viewLarger}`}
              onClick={() => setActive(style)}
            >
              <span className="playbill-card__poster">
                <ScaledPoster poster={poster} deferFit />
              </span>
              <span className="playbill-card__meta">
                <strong lang={lang === 'km' ? 'km' : 'en'}>{name}</strong>
                <span lang={lang === 'km' ? 'en' : 'km'}>{lang === 'km' ? theme.name : theme.khmerName}</span>
              </span>
            </button>
          );
        })}
      </div>

      {active && activeTheme ? (
        <dialog
          ref={dialogRef}
          className="playbill-dialog"
          onClose={() => setActive(null)}
          onClick={(event) => {
            if (event.target === dialogRef.current) setActive(null);
          }}
        >
          <div className="playbill-dialog__card">
            <button type="button" className="playbill-dialog__close" onClick={() => setActive(null)} aria-label={copy.close}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
            <div className="playbill-dialog__poster">
              <ScaledPoster poster={posters.get(active)!} />
            </div>
            <div className="playbill-dialog__meta">
              <span className="playbill-dialog__swatches" aria-hidden="true">
                {activeTheme.swatches.map((color) => (
                  <span key={color} style={{ background: color }} />
                ))}
              </span>
              <h3 lang={lang === 'km' ? 'km' : 'en'}>{lang === 'km' ? activeTheme.khmerName : activeTheme.name}</h3>
              <p lang={lang === 'km' ? 'en' : 'km'}>{lang === 'km' ? activeTheme.name : activeTheme.khmerName}</p>
              <a className="btn btn-primary btn-small" href="#download" onClick={() => setActive(null)}>
                {copy.download}
              </a>
            </div>
          </div>
        </dialog>
      ) : null}
    </>
  );
}
