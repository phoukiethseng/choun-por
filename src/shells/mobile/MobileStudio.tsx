import { useCallback, useEffect, useState } from 'react';
import {
  BookUser,
  CircleAlert,
  CircleCheck,
  Info,
  LayoutGrid,
  Settings,
  X,
} from 'lucide-react';
import {
  DEFAULT_STATE,
  MAX_RECIPIENTS,
  MAX_SIGNOFFS,
  formatRecipientName,
  recipeStylePatch,
  type PosterState,
  type Recipe,
  type SampleContent,
  type SignOff,
} from '../../data/presets';
import {
  MAX_INSTANCES,
  createWorkspaceBackup,
  useAutoSave,
  usePosterWorkspace,
} from '../../hooks/usePosterWorkspace';
import { useAppUpdates } from '../../hooks/useAppUpdates';
import { useBackHandler } from '../../lib/backButton';
import { useI18n } from '../../lib/i18n';
import { readPlayMotionPreference, savePlayMotionPreference } from '../../lib/playMotion';
import { saveBlob } from '../../platform';
import { QuickStartDialog } from '../../components/QuickStartDialog';
import { InfoManagementPage, type InfoSection } from '../../components/InfoManagementPage';
import { AppSettingsPage, type AppSettingsSection } from '../../components/AppSettingsPage';
import { HomeScreen } from './HomeScreen';
import { EditorScreen } from './EditorScreen';

type MobileView = 'home' | 'editor' | 'info' | 'settings';
type ToastKind = 'success' | 'error' | 'info';
interface ToastState {
  id: number;
  message: string;
  kind: ToastKind;
}

/**
 * Mobile shell: phone-intended navigation (Home / Editor / Info / Settings)
 * sharing the workspace data layer, poster renderer and export engine with
 * the desktop shell. See docs/mobile-shell-plan.md.
 */
export function MobileStudio() {
  const { t, isKm } = useI18n();
  const {
    instances,
    signoffs,
    recipients,
    activeId,
    activeInstance,
    poster,
    hydrated,
    update,
    undo,
    redo,
    canUndo,
    canRedo,
    addInstance,
    duplicateInstances,
    deleteInstances,
    renameInstance,
    switchInstance,
    importWorkspace,
    addSignoff,
    updateSignoff,
    deleteSignoff,
    addRecipient,
    updateRecipient,
    deleteRecipient,
  } = usePosterWorkspace();
  const { savedAt, saveError, saving } = useAutoSave(instances, activeId, signoffs, recipients, hydrated);
  const updates = useAppUpdates();

  const [view, setView] = useState<MobileView>('home');
  const [viewHistory, setViewHistory] = useState<MobileView[]>([]);
  const [infoSection, setInfoSection] = useState<InfoSection>('signoffs');
  const [settingsSection, setSettingsSection] = useState<AppSettingsSection>('general');
  const [quickStartOpen, setQuickStartOpen] = useState(false);
  const [quickStartMode, setQuickStartMode] = useState<'library' | 'editor'>('library');
  const [playMotionDefault, setPlayMotionDefault] = useState(readPlayMotionPreference);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((message: string, kind: ToastKind = 'success') => {
    setToast({ id: Date.now(), message, kind });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const updatePlayMotionDefault = useCallback((enabled: boolean) => {
    setPlayMotionDefault(enabled);
    savePlayMotionPreference(enabled);
  }, []);

  /* --------------------------- poster instances -------------------------- */

  const navigate = (next: MobileView) => {
    if (next === view) return;
    setViewHistory((history) => [...history.slice(-19), view]);
    setView(next);
  };

  const resetView = (next: MobileView) => {
    setViewHistory([]);
    setView(next);
  };

  const goBack = () => {
    if (viewHistory.length > 0) {
      const previous = viewHistory[viewHistory.length - 1];
      setViewHistory(viewHistory.slice(0, -1));
      setView(previous);
      return;
    }
    if (view !== 'home') setView('home');
  };

  const openPoster = (id: string) => {
    switchInstance(id);
    navigate('editor');
  };

  const handleNewPoster = () => {
    setQuickStartMode('library');
    setQuickStartOpen(true);
  };

  const handleQuickStartApply = (
    sample: SampleContent,
    recipe: Recipe,
    target: 'new' | 'current',
    styleOnly: boolean,
  ) => {
    const style = recipeStylePatch(recipe);
    const patch: Partial<PosterState> = styleOnly ? style : { ...sample.content, ...style };
    if (target === 'new') {
      const created = addInstance(
        { ...DEFAULT_STATE, ...patch },
        styleOnly ? recipe.label : `${sample.label} · ${recipe.label.split('·').pop()?.trim() ?? 'Recipe'}`,
      );
      if (!created) {
        showToast(
          t('You can keep up to {max} posters in one workspace. Delete an unused poster first.', { max: MAX_INSTANCES }),
          'error',
        );
        return;
      }
      setQuickStartOpen(false);
      navigate('editor');
      showToast(
        t('Created “{name}” from the “{recipe}” recipe.', {
          name: created.name,
          recipe: isKm ? recipe.khmerLabel : recipe.label,
        }),
        'success',
      );
    } else {
      update(patch, `recipe-${recipe.id}`, false);
      setQuickStartOpen(false);
      showToast(
        t('Applied the “{recipe}” recipe. Press Undo to restore your previous design.', {
          recipe: isKm ? recipe.khmerLabel : recipe.label,
        }),
        'info',
      );
    }
  };

  const handleRename = (id: string, name: string) => {
    renameInstance(id, name);
    showToast(t('Renamed to “{name}”.', { name }), 'success');
  };

  const handleDuplicate = (id: string) => {
    const { created, skipped } = duplicateInstances([id]);
    if (created.length === 0) {
      showToast(
        t('You can keep up to {max} posters in one workspace. Delete an unused poster first.', { max: MAX_INSTANCES }),
        'error',
      );
      return;
    }
    showToast(t('Duplicated as “{name}”.', { name: created[0].name }), 'success');
    if (skipped > 0) {
      showToast(t('{count} skipped because the library is full.', { count: skipped }), 'info');
    }
  };

  const handleDeletePoster = (id: string) => {
    const target = instances.find((instance) => instance.id === id);
    if (!target) return;
    if (instances.length <= 1) {
      showToast(t('You need at least one poster in the workspace.'), 'info');
      return;
    }
    deleteInstances([id]);
    if (view === 'editor' && id === activeId) resetView('home');
    showToast(t('Deleted “{name}”.', { name: target.name }), 'info');
  };

  /* ------------------------------ backup -------------------------------- */

  const handleExportProject = async () => {
    try {
      const backup = createWorkspaceBackup(instances, activeId, signoffs, recipients);
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const filename = `chounpor-project-${new Date().toISOString().slice(0, 10)}.json`;
      const saved = await saveBlob(blob, filename);
      if (saved.canceled) {
        showToast(t('Export cancelled. Nothing was downloaded.'), 'info');
        return;
      }
      showToast(t('Project exported as {filename}.', { filename }), 'success');
    } catch (error) {
      console.error('Project export failed', error);
      showToast(t('Export failed. Please try a lower resolution or a smaller photo.'), 'error');
    }
  };

  const handleImportProject = async (file: File) => {
    try {
      const text = await file.text();
      const raw: unknown = JSON.parse(text);
      const result = importWorkspace(raw);
      if (result.invalid) {
        showToast(t('That file is not a Choun Por project backup.'), 'error');
        return;
      }
      if (result.added === 0 && result.signoffsAdded === 0 && result.recipientsAdded === 0) {
        showToast(
          t('You can keep up to {max} posters in one workspace. Delete an unused poster first.', { max: MAX_INSTANCES }),
          'error',
        );
        return;
      }
      if (result.skipped > 0 || result.signoffsAdded > 0 || result.recipientsAdded > 0) {
        showToast(
          t('Imported {count} poster(s), {signoffs} sign-off message(s) and {recipients} recipient(s). {skipped} skipped because a limit was reached.', {
            count: result.added,
            signoffs: result.signoffsAdded,
            recipients: result.recipientsAdded,
            skipped: result.skipped,
          }),
          'info',
        );
      } else {
        showToast(t('Imported {count} poster(s) from the backup.', { count: result.added }), 'success');
      }
      resetView('home');
    } catch (error) {
      console.error('Project import failed', error);
      showToast(t('Could not read that backup file.'), 'error');
    }
  };

  /* ------------------------------- info --------------------------------- */

  const handleAddSignoff = (): SignOff | null => {
    const created = addSignoff();
    if (!created) {
      showToast(
        t('You can keep up to {max} sign-off messages. Delete an unused message first.', { max: MAX_SIGNOFFS }),
        'error',
      );
      return null;
    }
    return created;
  };

  const handleAddRecipient = () => {
    const created = addRecipient();
    if (!created) {
      showToast(
        t('You can keep up to {max} saved recipients. Delete an unused recipient first.', { max: MAX_RECIPIENTS }),
        'error',
      );
      return null;
    }
    return created;
  };

  const signoffName = (item: SignOff, index: number) =>
    item.label.trim() || t('Sign-off {n}', { n: index + 1 });

  const savedLabel = saveError
    ? t('Storage full')
    : saving
      ? t('Saving…')
      : savedAt
        ? t('Saved')
        : t('Autosave on');

  const goInfo = (section?: InfoSection) => {
    if (section) setInfoSection(section);
    navigate('info');
  };

  /* ------------------------- Android back button ------------------------- */

  useBackHandler(() => {
    if (!quickStartOpen) return false;
    setQuickStartOpen(false);
    return true;
  }, quickStartOpen, 20);

  useBackHandler(() => {
    if (view === 'home') return false;
    goBack();
    return true;
  }, true, 0);

  return (
    <div className={`m-shell m-shell--${view}`}>
      <div className="m-shell__viewport">
        {view === 'home' ? (
          <HomeScreen
            instances={instances}
            activeId={activeId}
            onOpen={openPoster}
            onNew={handleNewPoster}
            onDuplicate={handleDuplicate}
            onDelete={handleDeletePoster}
            onRename={handleRename}
            onExportProject={() => void handleExportProject()}
            onImportProject={(file) => void handleImportProject(file)}
            onOpenInfo={() => goInfo()}
          />
        ) : null}

        {view === 'editor' ? (
          <EditorScreen
            instance={activeInstance}
            poster={poster}
            update={update}
            undo={undo}
            redo={redo}
            canUndo={canUndo}
            canRedo={canRedo}
            signoffs={signoffs}
            recipients={recipients}
            onBack={goBack}
            onDuplicate={() => handleDuplicate(activeId)}
            onDelete={() => handleDeletePoster(activeId)}
            onOpenInfo={(section) => goInfo(section)}
            onQuickStart={() => {
              setQuickStartMode('editor');
              setQuickStartOpen(true);
            }}
            showToast={showToast}
          />
        ) : null}

        {view === 'info' ? (
          <div className="m-page">
            <header className="m-page__head">
              <button type="button" className="m-icon-btn" onClick={goBack} aria-label={t('Back')}>
                <LayoutGrid size={19} aria-hidden="true" />
              </button>
              <strong>{t('Info management')}</strong>
              <span className="m-page__saved">{savedLabel}</span>
            </header>
            <div className="m-page__body">
              <InfoManagementPage
                signoffs={signoffs}
                recipients={recipients}
                section={infoSection}
                onSectionChange={setInfoSection}
                onAddSignoff={handleAddSignoff}
                onUpdateSignoff={updateSignoff}
                onDeleteSignoff={(item, index) => {
                  deleteSignoff(item.id);
                  showToast(t('Deleted sign-off message “{name}”.', { name: signoffName(item, index) }), 'info');
                }}
                onAddRecipient={handleAddRecipient}
                onUpdateRecipient={updateRecipient}
                onDeleteRecipient={(item, index) => {
                  deleteRecipient(item.id);
                  showToast(
                    t('Deleted recipient “{name}”.', { name: formatRecipientName(item) || t('Recipient {n}', { n: index + 1 }) }),
                    'info',
                  );
                }}
              />
            </div>
          </div>
        ) : null}

        {view === 'settings' ? (
          <div className="m-page">
            <header className="m-page__head">
              <button type="button" className="m-icon-btn" onClick={goBack} aria-label={t('Back')}>
                <LayoutGrid size={19} aria-hidden="true" />
              </button>
              <strong>{t('Settings')}</strong>
              <span className="m-page__saved">{savedLabel}</span>
            </header>
            <div className="m-page__body">
              <AppSettingsPage
                section={settingsSection}
                onSectionChange={setSettingsSection}
                updates={updates}
                playMotionDefault={playMotionDefault}
                onPlayMotionDefaultChange={updatePlayMotionDefault}
              />
            </div>
          </div>
        ) : null}
      </div>

      {view !== 'editor' ? (
        <nav className="m-tabbar" aria-label={t('Pages')}>
          <button
            type="button"
            className={`m-tabbar__item${view === 'home' ? ' is-active' : ''}`}
            onClick={() => resetView('home')}
            aria-current={view === 'home' ? 'page' : undefined}
          >
            <LayoutGrid size={21} aria-hidden="true" />
            <span>{t('Posters')}</span>
          </button>
          <button
            type="button"
            className={`m-tabbar__item${view === 'info' ? ' is-active' : ''}`}
            onClick={() => goInfo()}
            aria-current={view === 'info' ? 'page' : undefined}
          >
            <BookUser size={21} aria-hidden="true" />
            <span>{t('Info')}</span>
          </button>
          <button
            type="button"
            className={`m-tabbar__item${view === 'settings' ? ' is-active' : ''}`}
            onClick={() => navigate('settings')}
            aria-current={view === 'settings' ? 'page' : undefined}
          >
            <Settings size={21} aria-hidden="true" />
            <span>{t('Settings')}</span>
          </button>
        </nav>
      ) : null}

      <QuickStartDialog
        open={quickStartOpen}
        onClose={() => setQuickStartOpen(false)}
        mode={quickStartMode}
        format={poster.format}
        onApply={handleQuickStartApply}
      />

      {toast ? (
        <div className={`toast ${toast.kind === 'error' ? 'is-error' : ''}`} role="status" aria-live="polite">
          {toast.kind === 'error' ? (
            <CircleAlert size={17} aria-hidden="true" />
          ) : toast.kind === 'info' ? (
            <Info size={17} aria-hidden="true" />
          ) : (
            <CircleCheck size={17} aria-hidden="true" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            className="m-toast__close"
            onClick={() => setToast(null)}
            aria-label={t('Close')}
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
