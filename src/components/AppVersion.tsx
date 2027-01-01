import { useI18n } from '../lib/i18n';

/**
 * Build-time app version from package.json. Vite replaces __APP_VERSION__ at
 * build time so the value always matches the release being shipped.
 */
export const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '0.0.0';

export function AppVersion({ onOpen }: { onOpen: () => void }) {
  const { t } = useI18n();
  const label = `v${APP_VERSION}`;

  return (
    <button
      type="button"
      className="app-version"
      onClick={onOpen}
      title={t('About Choun Por')}
      aria-label={t('About Choun Por, version {version}', { version: label })}
    >
      <span className="app-version__label">{t('Version')}</span>
      <span className="app-version__value">{label}</span>
    </button>
  );
}
