import { useMemo, useState } from 'react';
import {
  DEFAULT_STATE,
  SAMPLE_CONTENT,
  recipeStylePatch,
  recipesForOccasion,
  type PosterState,
} from '../data/presets';
import { ScaledPoster } from './ScaledPoster';
import { useDocLang } from './useDocLang';

const SAMPLE_PHOTO = './assets/sample-portrait.svg';

const RECIPIENTS = [
  {
    id: 'sok',
    title: 'ឯកឧត្តម',
    name: 'សុខ ចន្ទ្រា',
    role: 'នាយកប្រតិបត្តិ នៃអង្គភាពគំរូ',
  },
  {
    id: 'sopha',
    title: 'លោកស្រី',
    name: 'លីហួរ សុភា',
    role: 'នាយិកាប្រតិបត្តិ នៃអង្គភាពគំរូ',
  },
  {
    id: 'dara',
    title: 'កញ្ញា',
    name: 'ដារា វណ្ណា',
    role: 'និស្សិតបញ្ចប់ការសិក្សា នៃសាកលវិទ្យាល័យគំរូ',
  },
] as const;

const SIGNOFFS = [
  'សូមគោរពជូនពរដោយស្មោះស្ម័គ្រ — គណៈកម្មាធិការរៀបចំពិធី',
  'គណៈគ្រប់គ្រង និងបុគ្គលិកទាំងអស់គ្នា',
  'គ្រួសារ និងមិត្តភក្តិទាំងអស់គ្នា',
];

const COPY = {
  en: {
    saved: 'Saved details',
    sample: 'Sample library',
    recipients: 'Recipients',
    signoffs: 'Sign-offs',
    preview: 'Poster preview',
  },
  km: {
    saved: 'ព័ត៌មានដែលបានរក្សាទុក',
    sample: 'បណ្ណាល័យគំរូ',
    recipients: 'អ្នកទទួល',
    signoffs: 'សារបញ្ចប់',
    preview: 'មើលផ្ទាំងរូបភាព',
  },
} as const;

function buildPreview(recipient: (typeof RECIPIENTS)[number]): PosterState {
  const sample = SAMPLE_CONTENT[0];
  const recipe = recipesForOccasion(sample.id).find((item) => item.template === 'azure');
  return {
    ...DEFAULT_STATE,
    ...sample.content,
    ...(recipe ? recipeStylePatch(recipe) : {}),
    title: recipient.title,
    name: recipient.name,
    role: recipient.role,
    photo: SAMPLE_PHOTO,
  };
}

/** Lightweight reuse demo: choosing a saved recipient updates the poster preview. */
export function ReusePanel() {
  const lang = useDocLang();
  const copy = COPY[lang];
  const [activeId, setActiveId] = useState<(typeof RECIPIENTS)[number]['id']>('sok');
  const active = RECIPIENTS.find((item) => item.id === activeId) ?? RECIPIENTS[0];
  const poster = useMemo(() => buildPreview(active), [active]);

  return (
    <div className="reuse-panel">
      <div className="reuse-panel__head">
        <span className="reuse-panel__label">{copy.saved}</span>
        <span className="reuse-panel__badge">{copy.sample}</span>
      </div>

      <div className="reuse-panel__body">
        <div className="reuse-preview" role="img" aria-label={copy.preview}>
          <ScaledPoster poster={poster} deferFit />
        </div>

        <div className="reuse-panel__details">
          <div className="reuse-group">
            <h3>{copy.recipients}</h3>
            <div className="reuse-people" role="group" aria-label={copy.recipients}>
              {RECIPIENTS.map((recipient) => {
                const isActive = recipient.id === activeId;
                return (
                  <button
                    key={recipient.id}
                    type="button"
                    className={`reuse-person${isActive ? ' is-active' : ''}`}
                    aria-pressed={isActive}
                    onClick={() => setActiveId(recipient.id)}
                  >
                    <img src={SAMPLE_PHOTO} alt="" width="40" height="40" loading="lazy" decoding="async" />
                    <span className="reuse-person__copy">
                      <strong>{recipient.title} {recipient.name}</strong>
                      <small>{recipient.role}</small>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="reuse-group">
            <h3>{copy.signoffs}</h3>
            <ul className="reuse-signoffs">
              {SIGNOFFS.map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
