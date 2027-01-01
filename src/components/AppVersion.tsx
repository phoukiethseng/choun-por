import { useI18n } from '../lib/i18n';

/**
 * Build-time app version from package.json. Vite replaces __APP_VERSION__ at
 * build time so the value always matches the release being shipped.
 */
export const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '0.0.0';

/**
 * Quiet top-bar readout of the installed app version. It is non-interactive
 * so it never competes with the language toggle or update controls.
 */
export function AppVersion() {
  const { t } = useI18n();
  const label = `v${APP_VERSION}`;

  return (
    <span
      className="app-version"
      title={t('Choun Por version {version}', { version: label })}
      aria-label={t('Choun Por version {version}', { version: label })}
    >
      <span className="app-version__label">{t('Version')}</span>
      <span className="app-version__value">{label}</span>
    </span>
  );
}
