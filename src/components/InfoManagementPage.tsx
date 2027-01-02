import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowLeft, ChevronRight, ImagePlus, Loader2, PenLine, Plus, Search, Trash2, UserRound, X } from 'lucide-react';
import {
  MAX_RECIPIENTS,
  MAX_SIGNOFFS,
  formatRecipientName,
  type Recipient,
  type SignOff,
} from '../data/presets';
import { useBackHandler } from '../lib/backButton';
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

function searchable(value: string) {
  return value.normalize('NFC').toLowerCase();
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
  const [queries, setQueries] = useState<Record<InfoSection, string>>({ signoffs: '', recipients: '' });
  const [editor, setEditor] = useState<{ id: string; isNew: boolean } | null>(null);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<{ id: string; message: string } | null>(null);
  const pageRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLUListElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const editorTitleRef = useRef<HTMLHeadingElement>(null);
  const newRecordFieldRef = useRef<HTMLTextAreaElement>(null);
  const previousRecordRef = useRef<string | null>(null);
  const directoryScroll = useRef({ page: 0, window: 0 });
  const tabRefs = useRef<Record<InfoSection, HTMLButtonElement | null>>({ signoffs: null, recipients: null });

  const isSignoffs = section === 'signoffs';
  const records = isSignoffs ? signoffs : recipients;
  const count = records.length;
  const limit = isSignoffs ? MAX_SIGNOFFS : MAX_RECIPIENTS;
  const selectedIndex = records.findIndex((item) => item.id === editor?.id);
  const activeId = records[selectedIndex]?.id;
  const signoff = isSignoffs ? signoffs[selectedIndex] : undefined;
  const recipient = isSignoffs ? undefined : recipients[selectedIndex];
  const n = selectedIndex + 1;

  useLayoutEffect(() => {
    const previousId = previousRecordRef.current;
    previousRecordRef.current = activeId ?? null;
    if (activeId) {
      pageRef.current?.scrollTo(0, 0);
      window.scrollTo(0, 0);
      const target = editor?.isNew ? newRecordFieldRef.current : editorTitleRef.current;
      target?.focus({ preventScroll: true });
    } else if (previousId) {
      const cards = Array.from(gridRef.current?.querySelectorAll<HTMLButtonElement>('[data-record-id]') ?? []);
      const previousCard = cards.find((card) => card.dataset.recordId === previousId);
      const fallback = searchRef.current?.disabled ? addRef.current : searchRef.current;
      (previousCard ?? fallback)?.focus({ preventScroll: true });
      pageRef.current?.scrollTo(0, directoryScroll.current.page);
      window.scrollTo(0, directoryScroll.current.window);
    }
  }, [activeId, editor?.isNew]);

  const openRecord = (id: string, isNew = false) => {
    directoryScroll.current = { page: pageRef.current?.scrollTop ?? 0, window: window.scrollY };
    setEditor({ id, isNew });
  };

  useBackHandler(() => {
    if (!editor) return false;
    setEditor(null);
    return true;
  }, editor !== null);

  const handleAdd = () => {
    const created = isSignoffs ? onAddSignoff() : onAddRecipient();
    if (created) openRecord(created.id, true);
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
    onSectionChange(nextSection);
    tabRefs.current[nextSection]?.focus();
  };

  const updateQuery = (value: string) => {
    setQueries((current) => ({ ...current, [section]: value }));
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
        preview: item.text.trim() || t('(empty sign-off)'),
        photo: null,
        searchableDetails: item.text,
      }))
    : recipients.map((item, index) => ({
        id: item.id,
        name: formatRecipientName(item) || t('Recipient {n}', { n: index + 1 }),
        preview: firstLine(item.role),
        photo: item.photo,
        searchableDetails: [item.name, item.title, item.role, item.label].join(' '),
      }));
  const activeName = listItems[selectedIndex]?.name;
  const query = queries[section];
  const needle = searchable(query.trim());
  const visibleItems = listItems.filter((item) => searchable(`${item.name} ${item.searchableDetails}`).includes(needle));
  const SectionIcon = isSignoffs ? PenLine : UserRound;
  const searchLabel = isSignoffs ? t('Search sign-off messages') : t('Search recipients');

  return (
    <main className="info-page" ref={pageRef}>
      <div className="info-page__inner">
        {!activeId && (
          <>
            <header className="info-hero">
              <div className="info-hero__title-row">
                <h1 className="info-title">{t('Info management')}</h1>
                <p className="info-directory__results" role="status">
                  {needle && count > 0 && t('Showing {count} of {total}', { count: visibleItems.length, total: count })}
                </p>
                <span className="info-directory__count" aria-hidden="true">{count} / {limit}</span>
                <span className="visually-hidden">{t('Showing {count} of {total}', { count, total: limit })}</span>
              </div>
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
                      onClick={() => onSectionChange(tab)}
                      onKeyDown={handleTabKeyDown}
                    >
                      <Icon size={16} aria-hidden="true" />
                      {tab === 'signoffs' ? t('Sign-off messages') : t('Recipients')}
                    </button>
                  );
                })}
              </div>
              <div className="info-search" role="search" aria-label={searchLabel}>
                <Search size={17} aria-hidden="true" />
                <input
                  className="input"
                  ref={searchRef}
                  type="search"
                  aria-label={searchLabel}
                  placeholder={searchLabel}
                  value={query}
                  disabled={count === 0}
                  onChange={(event) => updateQuery(event.target.value)}
                />
                <button
                  type="button"
                  className="icon-btn info-search__clear"
                  aria-label={t('Clear search')}
                  hidden={!query || count === 0}
                  onClick={() => {
                    updateQuery('');
                    searchRef.current?.focus();
                  }}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
              <button
                type="button"
                className="btn btn--primary"
                ref={addRef}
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

            <section role="tabpanel" id="info-panel" aria-labelledby={`info-tab-${section}`}>
              {count === 0 ? (
                <div className="info-empty">
                  <span className="info-empty__icon"><SectionIcon size={22} aria-hidden="true" /></span>
                  <h3>{isSignoffs ? t('No saved sign-offs yet.') : t('No saved recipients yet.')}</h3>
                  <p>{isSignoffs
                    ? t('Add one to reuse it across posters and export versions.')
                    : t('Add one to reuse the portrait, title, name and position on any poster.')}</p>
                </div>
              ) : visibleItems.length === 0 ? (
                <div className="info-empty">
                  <span className="info-empty__icon"><Search size={22} aria-hidden="true" /></span>
                  <h3>{t('No matching records')}</h3>
                  <p>{t('Try a different search or clear the filter.')}</p>
                </div>
              ) : (
                <ul className="info-grid" role="list" ref={gridRef}>
                  {visibleItems.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        className={`info-record ${isSignoffs ? 'info-record--signoff' : 'info-record--recipient'}`}
                        data-record-id={item.id}
                        aria-label={t('Edit {name}', { name: item.name })}
                        title={item.name}
                        onClick={() => openRecord(item.id)}
                      >
                        {!isSignoffs ? (
                          <span className="info-record__portrait" aria-hidden="true">
                            {item.photo
                              ? <img src={item.photo} alt="" draggable={false} loading="lazy" />
                              : <UserRound size={30} />}
                          </span>
                        ) : null}
                        <span className="info-record__copy">
                          <strong>{item.name}</strong>
                          {item.preview ? <span>{item.preview}</span> : null}
                        </span>
                        <span className="info-record__action">
                          {t('Edit')}
                          <ChevronRight size={14} aria-hidden="true" />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
        {activeId && (
          <div className="info-detail">
            <button type="button" className="info-detail__back" onClick={() => setEditor(null)}>
              <ArrowLeft size={16} aria-hidden="true" />
              {isSignoffs ? t('Back to sign-off messages') : t('Back to recipients')}
            </button>

              <section className="info-editor" id="info-record-editor" aria-labelledby="info-editor-title" key={activeId}>
                <header className="info-editor__head">
                  <h1 ref={editorTitleRef} tabIndex={-1} id="info-editor-title">{activeName}</h1>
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
                        ref={newRecordFieldRef}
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
                          ref={newRecordFieldRef}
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
          </div>
        )}
      </div>
    </main>
  );
}
