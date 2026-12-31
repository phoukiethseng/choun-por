import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ImagePlus, Loader2, PenLine, Plus, Trash2, UserRound, X } from 'lucide-react';
import {
  MAX_RECIPIENTS,
  MAX_SIGNOFFS,
  formatHonoreeName,
  type Recipient,
  type SignOff,
} from '../data/presets';
import { preparePortrait } from '../lib/images';
import { useI18n } from '../lib/i18n';
import { TitleSelect } from './TitleSelect';

export type InfoSection = 'signoffs' | 'recipients';

interface InfoManagementPageProps {
  signoffs: SignOff[];
  recipients: Recipient[];
  section: InfoSection;
  onSectionChange: (section: InfoSection) => void;
  onAddSignoff: () => SignOff | null;
  onUpdateSignoff: (id: string, patch: Partial<Pick<SignOff, 'label' | 'text'>>) => void;
  onDeleteSignoff: (item: SignOff, index: number) => void;
  onAddRecipient: () => Recipient | null;
  onUpdateRecipient: (
    id: string,
    patch: Partial<Pick<Recipient, 'label' | 'photo' | 'title' | 'name' | 'role'>>,
  ) => void;
  onDeleteRecipient: (item: Recipient, index: number) => void;
}

const SECTION_ORDER: InfoSection[] = ['signoffs', 'recipients'];

function firstLine(value: string) {
  return value.split(/\r?\n/).map((line) => line.trim()).find(Boolean) ?? '';
}

export function InfoManagementPage({
  signoffs,
  recipients,
  section,
  onSectionChange,
  onAddSignoff,
  onUpdateSignoff,
  onDeleteSignoff,
  onAddRecipient,
  onUpdateRecipient,
  onDeleteRecipient,
}: InfoManagementPageProps) {
  const { t, isKm } = useI18n();
  const [focusId, setFocusId] = useState<string | null>(null);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const tabRefs = useRef<Record<InfoSection, HTMLButtonElement | null>>({
    signoffs: null,
    recipients: null,
  });

  useEffect(() => {
    setFocusId(null);
    setPhotoError(null);
  }, [section]);

  const isSignoffs = section === 'signoffs';
  const count = isSignoffs ? signoffs.length : recipients.length;
  const limit = isSignoffs ? MAX_SIGNOFFS : MAX_RECIPIENTS;
  const atLimit = count >= limit;

  const handleAdd = () => {
    if (isSignoffs) {
      const created = onAddSignoff();
      if (created) setFocusId(created.id);
    } else {
      const created = onAddRecipient();
      if (created) setFocusId(created.id);
    }
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const currentIndex = SECTION_ORDER.indexOf(section);
    let nextIndex = currentIndex;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % SECTION_ORDER.length;
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + SECTION_ORDER.length) % SECTION_ORDER.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = SECTION_ORDER.length - 1;
    const nextSection = SECTION_ORDER[nextIndex];
    onSectionChange(nextSection);
    tabRefs.current[nextSection]?.focus();
  };

  const handlePhotoFile = async (id: string, file: File | undefined) => {
    if (!file) return;
    setPhotoError(null);
    setUploadingId(id);
    try {
      const photo = await preparePortrait(file);
      onUpdateRecipient(id, { photo });
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : t('Could not open that image.'));
    } finally {
      setUploadingId(null);
    }
  };

  const signoffName = (item: SignOff, index: number) =>
    item.label.trim() || t('Sign-off {n}', { n: index + 1 });
  const recipientName = (item: Recipient, index: number) =>
    item.label.trim() || formatHonoreeName(item.title, firstLine(item.name)) || t('Recipient {n}', { n: index + 1 });

  return (
    <main className="info-page">
      <div className="info-page__inner">
        <header className="info-hero">
          <p className="library__kicker">{t('Reusable details')}</p>
          <h1 className="info-title">{isKm ? 'គ្រប់គ្រងព័ត៌មាន' : t('Info management')}</h1>
          <p className="info-sub">
            {t('Manage sign-off messages and recipients once, then use them on any poster.')}
          </p>
        </header>

        <div className="info-tabs" role="tablist" aria-label={t('Info sections')}>
          <button
            type="button"
            role="tab"
            id="info-tab-signoffs"
            aria-selected={isSignoffs}
            aria-controls="info-panel-signoffs"
            tabIndex={isSignoffs ? 0 : -1}
            ref={(node) => {
              tabRefs.current.signoffs = node;
            }}
            className={`info-tab ${isSignoffs ? 'is-active' : ''}`}
            onClick={() => onSectionChange('signoffs')}
            onKeyDown={handleTabKeyDown}
          >
            <span className="info-tab__icon"><PenLine size={16} /></span>
            <span className="info-tab__copy">
              <strong>{t('Sign-off messages')}</strong>
              <small>{t('Closing lines for the foot of a poster')}</small>
            </span>
            <span className="info-tab__count">{signoffs.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            id="info-tab-recipients"
            aria-selected={!isSignoffs}
            aria-controls="info-panel-recipients"
            tabIndex={!isSignoffs ? 0 : -1}
            ref={(node) => {
              tabRefs.current.recipients = node;
            }}
            className={`info-tab ${!isSignoffs ? 'is-active' : ''}`}
            onClick={() => onSectionChange('recipients')}
            onKeyDown={handleTabKeyDown}
          >
            <span className="info-tab__icon"><UserRound size={16} /></span>
            <span className="info-tab__copy">
              <strong>{t('Recipients')}</strong>
              <small>{t('Title, honoree name and position')}</small>
            </span>
            <span className="info-tab__count">{recipients.length}</span>
          </button>
        </div>

        <section
          className="info-panel"
          role="tabpanel"
          id={`info-panel-${section}`}
          aria-labelledby={`info-tab-${section}`}
        >
          <div className="info-panel__head">
            <div>
              <div className="info-panel__title">
                <h2>{isSignoffs ? t('Sign-off messages') : t('Recipients')}</h2>
                <span
                  className="info-panel__count"
                  aria-label={t('Showing {count} of {total}', { count, total: limit })}
                >
                  {count} / {limit}
                </span>
              </div>
              <p>
                {isSignoffs
                  ? t('Reusable closing lines shared by every poster. Name each one so exported files stay recognisable.')
                  : t('Reusable recipient blocks shared by every poster. Pick one in the editor to fill the portrait, title, name and position at once.')}
              </p>
            </div>
            <button
              type="button"
              className="btn btn--primary"
              onClick={handleAdd}
              disabled={atLimit}
              title={
                atLimit
                  ? isSignoffs
                    ? t('You can keep up to {max} sign-off messages. Delete an unused message first.', { max: MAX_SIGNOFFS })
                    : t('You can keep up to {max} saved recipients. Delete an unused recipient first.', { max: MAX_RECIPIENTS })
                  : undefined
              }
            >
              <Plus size={16} />
              {isSignoffs ? t('Add sign-off') : t('Add recipient')}
            </button>
          </div>

          {photoError ? (
            <p className="info-alert" role="alert">
              {photoError}
              <button type="button" onClick={() => setPhotoError(null)} aria-label={t('Close')}>
                <X size={14} />
              </button>
            </p>
          ) : null}

          {isSignoffs ? (
            signoffs.length === 0 ? (
              <div className="info-empty">
                <span className="info-empty__icon"><PenLine size={22} /></span>
                <strong>{t('No saved sign-offs yet.')}</strong>
                <p>{t('Add one to reuse it across posters and export versions.')}</p>
              </div>
            ) : (
              <div className="info-list">
                {signoffs.map((item, index) => (
                  <article className="info-card info-card--signoff" key={item.id}>
                    <div className="info-card__head">
                      <span className="info-card__index" aria-hidden="true">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <label className="info-card__name">
                        <span className="info-field-head">
                          <span className="info-field__label">{t('Version name')}</span>
                          <span className="info-field__hint">{t('Optional · used in export file names')}</span>
                        </span>
                        <input
                          className="input info-card__label"
                          value={item.label}
                          maxLength={60}
                          placeholder={t('e.g. Organising committee')}
                          autoComplete="off"
                          aria-label={t('Version name for sign-off {n}', { n: index + 1 })}
                          onChange={(event) => onUpdateSignoff(item.id, { label: event.target.value })}
                        />
                      </label>
                      <button
                        type="button"
                        className="icon-btn info-card__delete"
                        title={t('Delete sign-off message')}
                        aria-label={t('Delete sign-off message “{name}”', {
                          name: signoffName(item, index),
                        })}
                        onClick={() => onDeleteSignoff(item, index)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <label className="info-field info-card__message">
                      <span className="info-field-head">
                        <span className="info-field__label">{t('Sign-off message')}</span>
                        <span className="info-field__hint">{t('Shown at the foot of the poster')}</span>
                      </span>
                      <textarea
                        className="textarea info-card__text"
                        lang="km"
                        rows={3}
                        value={item.text}
                        placeholder={t('Sign-off message')}
                        aria-label={t('Sign-off message {n}', { n: index + 1 })}
                        autoFocus={item.id === focusId}
                        onChange={(event) => onUpdateSignoff(item.id, { text: event.target.value })}
                      />
                    </label>
                  </article>
                ))}
              </div>
            )
          ) : recipients.length === 0 ? (
            <div className="info-empty">
              <span className="info-empty__icon"><UserRound size={22} /></span>
              <strong>{t('No saved recipients yet.')}</strong>
              <p>{t('No saved recipients yet. Add one to reuse the portrait, title, name and position on any poster.')}</p>
            </div>
          ) : (
            <div className="info-list">
              {recipients.map((item, index) => (
                <article className="info-card info-card--recipient" key={item.id}>
                  <div className="info-card__head">
                    <span className="info-card__index" aria-hidden="true">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <label className="info-card__name">
                      <span className="info-field-head">
                        <span className="info-field__label">{t('Profile name')}</span>
                        <span className="info-field__hint">{t('Optional · shown in the recipient picker')}</span>
                      </span>
                      <input
                        className="input info-card__label"
                        value={item.label}
                        maxLength={60}
                        placeholder={t('e.g. Ministry of Education')}
                        autoComplete="off"
                        autoFocus={item.id === focusId}
                        aria-label={t('Profile name for recipient {n}', { n: index + 1 })}
                        onChange={(event) => onUpdateRecipient(item.id, { label: event.target.value })}
                      />
                    </label>
                    <button
                      type="button"
                      className="icon-btn info-card__delete"
                      title={t('Delete recipient')}
                      aria-label={t('Delete recipient “{name}”', {
                        name: recipientName(item, index),
                      })}
                      onClick={() => onDeleteRecipient(item, index)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <div className="info-recipient-body">
                    <div className="info-portrait-field">
                      <span className="info-field__label">{t('Portrait')}</span>
                      <div className="info-portrait-stack">
                        <div className={`info-portrait ${item.photo ? 'has-photo' : ''}`}>
                          {item.photo ? (
                            <img src={item.photo} alt="" draggable={false} />
                          ) : (
                            <span className="info-portrait__placeholder"><UserRound size={24} /></span>
                          )}
                        </div>
                        <div className="info-portrait__actions">
                          <label className={`info-portrait__upload ${uploadingId === item.id ? 'is-busy' : ''}`}>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/svg+xml"
                              aria-label={t('Portrait for recipient {n}', { n: index + 1 })}
                              disabled={uploadingId === item.id}
                              onChange={(event) => {
                                const file = event.target.files?.[0];
                                event.target.value = '';
                                void handlePhotoFile(item.id, file);
                              }}
                            />
                            {uploadingId === item.id
                              ? <Loader2 size={14} className="is-spinning" />
                              : <ImagePlus size={14} />}
                            {uploadingId === item.id
                              ? t('Uploading…')
                              : item.photo ? t('Change photo') : t('Choose photo')}
                          </label>
                          {item.photo ? (
                            <button
                              type="button"
                              className="info-portrait__remove"
                              onClick={() => onUpdateRecipient(item.id, { photo: null })}
                              title={t('Remove photo')}
                            >
                              <X size={13} />
                              {t('Remove photo')}
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="info-recipient-fields">
                      <div className="info-field">
                        <span className="info-field__label">{t('Title')}</span>
                        <TitleSelect
                          key={item.id}
                          value={item.title}
                          ariaLabel={t('Title for recipient {n}', { n: index + 1 })}
                          onChange={(value) => onUpdateRecipient(item.id, { title: value })}
                        />
                      </div>
                      <label className="info-field">
                        <span className="info-field__label">{t('Honoree name')}</span>
                        <textarea
                          className="textarea"
                          lang="km"
                          rows={2}
                          value={item.name}
                          placeholder="សុខ ចន្ទរស្មី…"
                          aria-label={t('Honoree name for recipient {n}', { n: index + 1 })}
                          onChange={(event) => onUpdateRecipient(item.id, { name: event.target.value })}
                        />
                      </label>
                      <label className="info-field info-field--position">
                        <span className="info-field__label">{t('Position')}</span>
                        <textarea
                          className="textarea"
                          lang="km"
                          rows={2}
                          value={item.role}
                          placeholder="នាយកប្រតិបត្តិ នៃ…"
                          aria-label={t('Position for recipient {n}', { n: index + 1 })}
                          onChange={(event) => onUpdateRecipient(item.id, { role: event.target.value })}
                        />
                      </label>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
