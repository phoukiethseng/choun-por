import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ChevronRight, ImagePlus, Loader2, PenLine, Plus, Trash2, UserRound, X } from 'lucide-react';
import {
  MAX_RECIPIENTS,
  MAX_SIGNOFFS,
  formatRecipientName,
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
    patch: Partial<Pick<Recipient, 'photo' | 'title' | 'name' | 'role'>>,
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
  const { t } = useI18n();
  const [selection, setSelection] = useState<Partial<Record<InfoSection, string>>>({});
  const [focusId, setFocusId] = useState<string | null>(null);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<{ id: string; message: string } | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const tabRefs = useRef<Record<InfoSection, HTMLButtonElement | null>>({ signoffs: null, recipients: null });

  const isSignoffs = section === 'signoffs';
  const records = isSignoffs ? signoffs : recipients;
  const count = records.length;
  const limit = isSignoffs ? MAX_SIGNOFFS : MAX_RECIPIENTS;
  const selectedIndex = Math.max(0, records.findIndex((item) => item.id === selection[section]));
  const activeId = records[selectedIndex]?.id;
  const signoff = isSignoffs ? signoffs[selectedIndex] : undefined;
  const recipient = isSignoffs ? undefined : recipients[selectedIndex];
  const n = selectedIndex + 1;

  useEffect(() => {
    const list = listRef.current;
    const row = list?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!list || !row) return;
    const revealRecord = () => {
      const listRect = list.getBoundingClientRect();
      const rowRect = row.getBoundingClientRect();
      if (rowRect.bottom > listRect.top + list.clientHeight || rowRect.top < listRect.top) {
        list.scrollTop += rowRect.top - listRect.top;
      }
      if (rowRect.right > listRect.left + list.clientWidth || rowRect.left < listRect.left) {
        list.scrollLeft += rowRect.left - listRect.left;
      }
    };
    revealRecord();
    const observer = new ResizeObserver(revealRecord);
    observer.observe(list);
    return () => observer.disconnect();
  }, [section, activeId]);

  const selectRecord = (id: string) => {
    setSelection((current) => ({ ...current, [section]: id }));
    setFocusId(null);
  };

  const handleAdd = () => {
    const created = isSignoffs ? onAddSignoff() : onAddRecipient();
    if (!created) return;
    selectRecord(created.id);
    setFocusId(created.id);
  };

  const changeSection = (next: InfoSection) => {
    if (next === section) return;
    setFocusId(null);
    onSectionChange(next);
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const currentIndex = SECTION_ORDER.indexOf(section);
    let nextIndex = currentIndex;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % SECTION_ORDER.length;
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + SECTION_ORDER.length) % SECTION_ORDER.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = SECTION_ORDER.length - 1;
    else return;
    event.preventDefault();
    const nextSection = SECTION_ORDER[nextIndex];
    changeSection(nextSection);
    tabRefs.current[nextSection]?.focus();
  };

  const handleRecordKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    let nextIndex = selectedIndex;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') nextIndex = Math.min(count - 1, selectedIndex + 1);
    else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') nextIndex = Math.max(0, selectedIndex - 1);
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = count - 1;
    else return;
    event.preventDefault();
    selectRecord(records[nextIndex].id);
    listRef.current?.querySelectorAll('button')[nextIndex]?.focus();
  };

  const handlePhotoFile = async (id: string, file: File | undefined) => {
    if (!file || uploadingId !== null) return;
    setPhotoError(null);
    setUploadingId(id);
    try {
      const photo = await preparePortrait(file);
      onUpdateRecipient(id, { photo });
    } catch (error) {
      setPhotoError({ id, message: error instanceof Error ? error.message : t('Could not open that image.') });
    } finally {
      setUploadingId(null);
    }
  };

  const listItems = isSignoffs
    ? signoffs.map((item, index) => ({
        id: item.id,
        name: item.label.trim() || t('Sign-off {n}', { n: index + 1 }),
        preview: firstLine(item.text) || t('(empty sign-off)'),
        photo: null,
      }))
    : recipients.map((item, index) => ({
        id: item.id,
        name: formatRecipientName(item) || t('Recipient {n}', { n: index + 1 }),
        preview: firstLine(item.role),
        photo: item.photo,
      }));
  const activeName = listItems[selectedIndex]?.name;
  const SectionIcon = isSignoffs ? PenLine : UserRound;
  const listTitle = isSignoffs ? t('Saved sign-offs') : t('Saved recipients');

  return (
    <main className="info-page">
      <div className="info-page__inner">
        <header className="info-hero">
          <p className="info-kicker">{t('Reusable details')}</p>
          <h1 className="info-title">{t('Info management')}</h1>
          <p className="info-sub">
            {t('Manage sign-off messages and recipients once, then use them on any poster.')}
          </p>
        </header>

        <div className="info-toolbar">
          <div className="info-tabs" role="tablist" aria-label={t('Info sections')}>
            {SECTION_ORDER.map((tab) => {
              const Icon = tab === 'signoffs' ? PenLine : UserRound;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  id={`info-tab-${tab}`}
                  aria-selected={section === tab}
                  aria-controls="info-panel"
                  tabIndex={section === tab ? 0 : -1}
                  ref={(node) => {
                    tabRefs.current[tab] = node;
                  }}
                  className="info-tab"
                  onClick={() => changeSection(tab)}
                  onKeyDown={handleTabKeyDown}
                >
                  <Icon size={16} aria-hidden="true" />
                  {tab === 'signoffs' ? t('Sign-off messages') : t('Recipients')}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className="btn btn--primary"
            onClick={handleAdd}
            disabled={count >= limit}
            title={
              count >= limit
                ? isSignoffs
                  ? t('You can keep up to {max} sign-off messages. Delete an unused message first.', { max: MAX_SIGNOFFS })
                  : t('You can keep up to {max} saved recipients. Delete an unused recipient first.', { max: MAX_RECIPIENTS })
                : undefined
            }
          >
            <Plus size={16} aria-hidden="true" />
            {isSignoffs ? t('Add sign-off') : t('Add recipient')}
          </button>
        </div>

        <section
          className={`info-panel ${count ? 'info-panel--split' : ''}`}
          role="tabpanel"
          id="info-panel"
          aria-labelledby={`info-tab-${section}`}
        >
          {count === 0 ? (
            <div className="info-empty">
              <span className="info-empty__icon"><SectionIcon size={22} aria-hidden="true" /></span>
              <h2>{isSignoffs ? t('No saved sign-offs yet.') : t('No saved recipients yet.')}</h2>
              <p>{isSignoffs
                ? t('Add one to reuse it across posters and export versions.')
                : t('Add one to reuse the portrait, title, name and position on any poster.')}</p>
            </div>
          ) : (
            <>
              <aside className="info-sidebar" aria-labelledby="info-list-title">
                <div className="info-sidebar__head">
                  <h2 id="info-list-title">{listTitle}</h2>
                  <span className="info-sidebar__count" aria-hidden="true">{count} / {limit}</span>
                  <span className="visually-hidden">{t('Showing {count} of {total}', { count, total: limit })}</span>
                </div>
                <ul className="info-list" role="list" ref={listRef}>
                  {listItems.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        className="info-record"
                        aria-current={activeId === item.id || undefined}
                        aria-controls="info-record-editor"
                        tabIndex={activeId === item.id ? 0 : -1}
                        title={item.name}
                        onClick={() => selectRecord(item.id)}
                        onKeyDown={handleRecordKeyDown}
                      >
                        <span className="info-record__icon" aria-hidden="true">
                          {item.photo
                            ? <img src={item.photo} alt="" draggable={false} loading="lazy" />
                            : <SectionIcon size={16} />}
                        </span>
                        <span className="info-record__copy">
                          <strong>{item.name}</strong>
                          {item.preview ? <small>{item.preview}</small> : null}
                        </span>
                        <ChevronRight className="info-record__arrow" size={14} aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </aside>

              <section className="info-editor" id="info-record-editor" aria-labelledby="info-editor-title" key={activeId}>
                <header className="info-editor__head">
                  <div className="info-editor__heading">
                    <p>{isSignoffs ? t('Sign-off details') : t('Recipient details')}</p>
                    <h2 id="info-editor-title">{activeName}</h2>
                  </div>
                  <button
                    type="button"
                    className="icon-btn info-editor__delete"
                    title={isSignoffs ? t('Delete sign-off message') : t('Delete recipient')}
                    aria-label={isSignoffs
                      ? t('Delete sign-off message “{name}”', { name: activeName })
                      : t('Delete recipient “{name}”', { name: activeName })}
                    onClick={() => {
                      if (signoff) onDeleteSignoff(signoff, selectedIndex);
                      if (recipient) onDeleteRecipient(recipient, selectedIndex);
                    }}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </header>

                {signoff ? (
                  <div className="info-editor__fields">
                    <label className="info-field info-field--version">
                      <span className="info-field__label">{t('Version name')}</span>
                      <input
                        className="input"
                        value={signoff.label}
                        maxLength={60}
                        placeholder={t('e.g. Organising committee')}
                        autoComplete="off"
                        aria-label={t('Version name for sign-off {n}', { n })}
                        aria-describedby="info-version-hint"
                        onChange={(event) => onUpdateSignoff(signoff.id, { label: event.target.value })}
                      />
                      <span className="info-field__hint" id="info-version-hint">{t('Optional · used in export file names')}</span>
                    </label>
                    <label className="info-field">
                      <span className="info-field__label">{t('Sign-off message')}</span>
                      <textarea
                        className="textarea info-field__message"
                        lang="km"
                        rows={4}
                        value={signoff.text}
                        placeholder={t('Sign-off message')}
                        aria-label={t('Sign-off message {n}', { n })}
                        aria-describedby="info-message-hint"
                        autoFocus={signoff.id === focusId}
                        onChange={(event) => onUpdateSignoff(signoff.id, { text: event.target.value })}
                      />
                      <span className="info-field__hint" id="info-message-hint">{t('Shown at the foot of the poster')}</span>
                    </label>
                  </div>
                ) : recipient ? (
                  <div className="info-recipient-body">
                    <div className="info-recipient-fields">
                      <div className="info-field">
                        <span className="info-field__label">{t('Title')}</span>
                        <TitleSelect
                          value={recipient.title}
                          ariaLabel={t('Title for recipient {n}', { n })}
                          focusCustomOnMount={false}
                          onChange={(value) => onUpdateRecipient(recipient.id, { title: value })}
                        />
                      </div>
                      <label className="info-field">
                        <span className="info-field__label">{t('Honoree name')}</span>
                        <textarea
                          className="textarea"
                          lang="km"
                          rows={1}
                          value={recipient.name}
                          autoFocus={recipient.id === focusId}
                          placeholder="ឈ្មោះអ្នកទទួល…"
                          aria-label={t('Honoree name for recipient {n}', { n })}
                          onChange={(event) => onUpdateRecipient(recipient.id, { name: event.target.value })}
                        />
                      </label>
                      <label className="info-field info-field--wide">
                        <span className="info-field__label">{t('Position')}</span>
                        <textarea
                          className="textarea info-field__position"
                          lang="km"
                          rows={2}
                          value={recipient.role}
                          placeholder="តួនាទី នៃអង្គភាព…"
                          aria-label={t('Position for recipient {n}', { n })}
                          onChange={(event) => onUpdateRecipient(recipient.id, { role: event.target.value })}
                        />
                      </label>
                    </div>
                    <div className="info-portrait-field">
                      <span className="info-field__label">{t('Portrait')}</span>
                      <div className={`info-portrait ${recipient.photo ? 'has-photo' : ''}`}>
                        {recipient.photo
                          ? <img src={recipient.photo} alt="" draggable={false} />
                          : <UserRound size={26} aria-hidden="true" />}
                      </div>
                      <div className="info-portrait__actions">
                        <label className={`info-portrait__upload ${uploadingId !== null ? 'is-busy' : ''}`}>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/svg+xml"
                            aria-label={t('Portrait for recipient {n}', { n })}
                            disabled={uploadingId !== null}
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              event.target.value = '';
                              void handlePhotoFile(recipient.id, file);
                            }}
                          />
                          {uploadingId === recipient.id
                            ? <Loader2 size={14} className="is-spinning" aria-hidden="true" />
                            : <ImagePlus size={14} aria-hidden="true" />}
                          {uploadingId === recipient.id
                            ? t('Uploading…')
                            : recipient.photo ? t('Change photo') : t('Choose photo')}
                        </label>
                        {recipient.photo ? (
                          <button
                            type="button"
                            className="info-portrait__remove"
                            disabled={uploadingId === recipient.id}
                            onClick={() => onUpdateRecipient(recipient.id, { photo: null })}
                          >
                            {t('Remove photo')}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ) : null}
                {photoError && photoError.id === recipient?.id ? (
                  <p className="info-alert" role="alert">
                    {photoError.message}
                    <button type="button" onClick={() => setPhotoError(null)} aria-label={t('Close')}>
                      <X size={14} aria-hidden="true" />
                    </button>
                  </p>
                ) : null}
              </section>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
