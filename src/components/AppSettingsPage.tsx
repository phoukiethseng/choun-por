import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { ChevronRight, Code2, Download, FileText, Info, RefreshCw, Scale } from 'lucide-react';
import type { useAppUpdates } from '../hooks/useAppUpdates';
import { useI18n } from '../lib/i18n';
import { isAndroid, isDesktop } from '../platform';
import { ABOUT_LINKS } from '../shared/desktop-rpc';
import { APP_VERSION } from './AppVersion';

export type AppSettingsSection = 'about' | 'updates';

type Props = {
  section: AppSettingsSection;
  onSectionChange: (section: AppSettingsSection) => void;
  updates: ReturnType<typeof useAppUpdates>;
};

const aboutLinks = [
  { key: 'source', label: 'Source code', icon: Code2 },
  { key: 'license', label: 'License', icon: Scale },
  { key: 'notices', label: 'Third-party notices', icon: FileText },
] as const;

export function AppSettingsPage({ section, onSectionChange, updates }: Props) {
  const { t } = useI18n();
  const heading = useRef<HTMLHeadingElement>(null);
  const [linkError, setLinkError] = useState(false);
  const { state, action, notice, automatic, saving } = updates;
  const phase = state.phase;
  const busy = action !== null || phase === 'checking' || phase === 'downloading' || phase === 'applying';
  const hasUpdate = phase === 'available' || phase === 'ready';
  const canCheck = (isAndroid || isDesktop) && phase !== 'unsupported';
  const isAbout = section === 'about';
  const version = (isAbout ? APP_VERSION : state.currentVersion) || APP_VERSION;

  useEffect(() => { heading.current?.focus(); }, []);

  const status = {
    idle: t('Check now to look for a newer version.'),
    checking: t('Checking for updates…'),
    available: t('Version {version} is available.', { version: state.version ?? '' }),
    downloading: t('Downloading update…'),
    ready: t('Version {version} is ready to install.', { version: state.version ?? '' }),
    applying: t('Restarting…'),
    'up-to-date': t('You’re up to date.'),
    'not-published': t('No Android release has been published yet.'),
    error: t('Update failed. Check again to retry.'),
    unsupported: isDesktop || isAndroid
      ? t('Updates are unavailable in this build.')
      : t('In-app updates are available on Android and desktop.'),
  }[phase];
  const feedback = notice && {
    'check-error': t('Couldn’t check for updates. Check your connection and try again.'),
    'install-error': t('Couldn’t install the update. Try again.'),
    'settings-error': t('Couldn’t access update preferences.'),
    permission: t('Allow Choun Por to install apps in Android settings, then return and tap Install update again.'),
    installer: t('Follow the prompts in the Android installer to finish updating.'),
  }[notice];

  async function openLink(event: MouseEvent<HTMLAnchorElement>, link: keyof typeof ABOUT_LINKS) {
    if (!isDesktop) return;
    event.preventDefault();
    setLinkError(false);
    try {
      const { openAboutLink } = await import('../platform/desktop');
      if (!(await openAboutLink(link)).ok) setLinkError(true);
    } catch {
      setLinkError(true);
    }
  }

  return (
    <main className="info-page app-settings">
      <div className="info-page__inner app-settings__inner">
        <nav className="tabs app-settings__nav" aria-label={t('App settings')}>
          <button type="button" className={`tab${isAbout ? ' is-active' : ''}`} aria-pressed={isAbout} onClick={() => onSectionChange('about')}>
            <Info size={16} aria-hidden="true" />
            {t('About')}
          </button>
          <button type="button" className={`tab${isAbout ? '' : ' is-active'}`} aria-pressed={!isAbout} onClick={() => onSectionChange('updates')}>
            <RefreshCw size={16} aria-hidden="true" />
            {t('Updates')}
          </button>
        </nav>
        <section className="control-group-item is-active" aria-labelledby="app-settings-heading">
          <header className="control-group is-active app-settings__heading">
            <span className="control-group__icon">
              {isAbout ? <img src={`${import.meta.env.BASE_URL}favicon.svg`} width="32" height="32" alt="" />
                : <Download size={19} aria-hidden="true" />}
            </span>
            <div className="control-group__copy">
              <h1 id="app-settings-heading" ref={heading} tabIndex={-1}>{t(isAbout ? 'About Choun Por' : 'Updates')}</h1>
              <p>{t(isAbout ? 'Khmer Wishing Studio' : 'Installed version')}</p>
            </div>
            <bdi className="control-group__count app-settings__version">v{version}</bdi>
          </header>
          <div className="control-group-panel app-settings__panel">
            {isAbout ? (
              <p className="app-settings__credit">{t('Created by Phou Kiethseng. Released under the GNU AGPL v3.0.')}</p>
            ) : (
              <div className="app-settings__row">
                <div>
                  <strong>{t('Check for updates')}</strong>
                  <span role="status">
                    {action === 'check' && phase !== 'downloading' ? t('Checking for updates…')
                      : action === 'install' && phase !== 'applying' ? t('Downloading update…')
                        : status}
                  </span>
                </div>
                {canCheck ? (
                  <div className="app-settings__actions">
                    <button type="button" className={`btn ${hasUpdate || action === 'install' ? 'btn--ghost' : 'btn--primary'}`} disabled={busy} onClick={() => void updates.check()}>
                      <RefreshCw size={16} aria-hidden="true" />
                      {t('Check now')}
                    </button>
                    {hasUpdate || action === 'install' ? (
                      <button type="button" className="btn btn--primary" disabled={busy} onClick={() => void updates.install()}>
                        <Download size={16} aria-hidden="true" />
                        {phase === 'ready' && isDesktop ? t('Restart to update') : t('Install update')}
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            )}
            {!isAbout && feedback ? (
              <p className={`app-settings__feedback${notice?.endsWith('error') ? ' app-settings__error' : ''}`} role="status">{feedback}</p>
            ) : null}
          </div>
        </section>
        {isAbout ? (
          <>
            <div className="app-settings__links">
              {aboutLinks.map(({ key, label, icon: Icon }) => (
                <a key={key} className="content-tool" href={ABOUT_LINKS[key]} target="_blank" rel="noopener noreferrer" onClick={(event) => void openLink(event, key)}>
                  <span className="content-tool__icon"><Icon size={17} aria-hidden="true" /></span>
                  <span>{t(label)}</span>
                  <ChevronRight size={15} aria-hidden="true" />
                </a>
              ))}
            </div>
            {linkError ? <p className="app-settings__error" role="alert">{t('Couldn’t open the link.')}</p> : null}
          </>
        ) : canCheck ? (
          <label className="app-settings__preference app-settings__row">
            <span className="content-tool__icon"><RefreshCw size={17} aria-hidden="true" /></span>
            <span className="app-settings__preference-copy">
              <strong>{t('Check for updates automatically')}</strong>
              <span id="automatic-update-description">{t('Check on launch and every six hours while the app runs.')}</span>
            </span>
            <input
              className="app-settings__switch"
              type="checkbox"
              role="switch"
              aria-label={t('Check for updates automatically')}
              aria-describedby="automatic-update-description"
              checked={automatic === true}
              disabled={automatic === null || saving}
              onChange={(event) => void updates.saveAutomatic(event.target.checked)}
            />
          </label>
        ) : null}
      </div>
    </main>
  );
}
