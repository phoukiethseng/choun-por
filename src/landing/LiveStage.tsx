import { useMemo, useState } from 'react';
import {
  DEFAULT_STATE,
  SAMPLE_CONTENT,
  TEMPLATES,
  decorativeStylePatch,
  recipeStylePatch,
  recipesForOccasion,
  type PosterState,
  type TemplateId,
} from '../data/presets';
import { ScaledPoster } from './ScaledPoster';
import { useDocLang } from './useDocLang';

const OCCASION_IDS = [
  'new-year',
  'wedding',
  'pchum-ben',
  'graduation',
  'birthday',
  'water-festival',
] as const;

const STYLE_IDS: TemplateId[] = ['azure', 'ruby', 'ivory', 'saffron', 'emerald', 'midnight'];

const STYLE_FOR_OCCASION: Record<(typeof OCCASION_IDS)[number], TemplateId> = {
  'new-year': 'azure',
  wedding: 'ruby',
  'pchum-ben': 'emerald',
  graduation: 'midnight',
  birthday: 'saffron',
  'water-festival': 'ivory',
};

const SAMPLE_NAME = 'សុខ ចន្ទ្រា';
const SAMPLE_PHOTO = './assets/sample-portrait.svg';

const COPY = {
  en: {
    live: 'Try it live',
    sample: 'Sample poster · real styles',
    occasion: 'Occasion',
    style: 'Style',
    who: 'Who is it for?',
    namePlaceholder: 'Recipient name',
    nameHint: 'Type a name — the poster updates as you go.',
    nowShowing: 'Current poster',
    previewNote: "Real Khmer type and auto-fit, using the app's renderer.",
  },
  km: {
    live: 'សាកល្បងផ្ទាល់',
    sample: 'គំរូផ្ទាំងរូបភាព · រចនាបថពិត',
    occasion: 'ព្រឹត្តិការណ៍',
    style: 'រចនាបថ',
    who: 'សម្រាប់អ្នកណា?',
    namePlaceholder: 'ឈ្មោះអ្នកទទួល',
    nameHint: 'វាយឈ្មោះ — ផ្ទាំងរូបភាពផ្លាស់ប្តូរភ្លាមៗ។',
    nowShowing: 'ផ្ទាំងរូបភាពបច្ចុប្បន្ន',
    previewNote: 'អក្សរខ្មែរពិត និងការសមទំហំអក្សរស្វ័យប្រវត្តិ ដោយប្រើប្រព័ន្ធរចនារបស់កម្មវិធី។',
  },
} as const;

function buildPoster(occasionId: string, style: TemplateId, name: string): PosterState {
  const sample = SAMPLE_CONTENT.find((item) => item.id === occasionId) ?? SAMPLE_CONTENT[0];
  const recipe = recipesForOccasion(sample.id).find((item) => item.template === style);
  const stylePatch = recipe ? recipeStylePatch(recipe) : decorativeStylePatch(style);
  return {
    ...DEFAULT_STATE,
    ...sample.content,
    ...stylePatch,
    name,
    photo: SAMPLE_PHOTO,
  };
}

export function LiveStage() {
  const lang = useDocLang();
  const copy = COPY[lang];
  const [occasionId, setOccasionId] = useState<(typeof OCCASION_IDS)[number]>('new-year');
  const [styleId, setStyleId] = useState<TemplateId>('azure');
  const [name, setName] = useState(SAMPLE_NAME);

  const poster = useMemo(() => buildPoster(occasionId, styleId, name), [occasionId, styleId, name]);
  const sample = SAMPLE_CONTENT.find((item) => item.id === occasionId) ?? SAMPLE_CONTENT[0];
  const occasionLabel = lang === 'km' ? sample.khmerLabel : sample.label;
  const styleLabel = lang === 'km' ? TEMPLATES[styleId].khmerName : TEMPLATES[styleId].name;

  function chooseOccasion(nextId: (typeof OCCASION_IDS)[number]) {
    setOccasionId(nextId);
    setStyleId(STYLE_FOR_OCCASION[nextId]);
  }

  return (
    <>
      <div className="stage-panel__top">
        <span className="stage-panel__label">
          <span className="live-dot" aria-hidden="true" />
          {copy.live}
        </span>
        <span className="stage-panel__sample">{copy.sample}</span>
      </div>

      <div className="stage-panel__body">
        <div className="stage-frame">
          <div className="stage-frame__bulbs" aria-hidden="true" />
          <div className="stage-frame__poster" key={`${occasionId}-${styleId}`}>
            <ScaledPoster poster={poster} animated />
          </div>
        </div>

        <div className="stage-controls">
          <fieldset className="stage-group">
            <legend>{copy.occasion}</legend>
            <div className="chip-grid">
              {OCCASION_IDS.map((id) => {
                const item = SAMPLE_CONTENT.find((entry) => entry.id === id);
                if (!item) return null;
                const active = id === occasionId;
                return (
                  <button
                    key={id}
                    type="button"
                    className={`chip${active ? ' is-active' : ''}`}
                    aria-pressed={active}
                    onClick={() => chooseOccasion(id)}
                  >
                    {lang === 'km' ? item.khmerLabel : item.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="stage-group">
            <legend>{copy.style}</legend>
            <div className="style-grid">
              {STYLE_IDS.map((id) => {
                const theme = TEMPLATES[id];
                const active = id === styleId;
                return (
                  <button
                    key={id}
                    type="button"
                    className={`style-chip${active ? ' is-active' : ''}`}
                    aria-pressed={active}
                    onClick={() => setStyleId(id)}
                  >
                    <span className="style-chip__swatch" aria-hidden="true">
                      {theme.swatches.slice(0, 3).map((color) => (
                        <span key={color} style={{ background: color }} />
                      ))}
                    </span>
                    <span className="style-chip__name">{lang === 'km' ? theme.khmerName : theme.name}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="stage-field">
            <label htmlFor="stage-name">{copy.who}</label>
            <input
              id="stage-name"
              className="stage-name-input"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={copy.namePlaceholder}
              autoComplete="off"
              spellCheck={false}
              aria-describedby="stage-name-hint"
            />
            <p id="stage-name-hint" className="stage-hint">{copy.nameHint}</p>
          </div>

          <p className="stage-status" aria-live="polite">
            <span className="stage-status__dot" aria-hidden="true" />
            {copy.nowShowing} · {occasionLabel} · {styleLabel}
          </p>
          <p className="stage-note">{copy.previewNote}</p>
        </div>
      </div>
    </>
  );
}
