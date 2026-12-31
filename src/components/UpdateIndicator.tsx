import { useEffect, useState } from 'react';
import { Download, LoaderCircle } from 'lucide-react';
import { applyDesktopUpdate, getDesktopUpdateState, isDesktop } from '../platform';
import type { UpdateState } from '../shared/desktop-rpc';
import { useI18n } from '../lib/i18n';

/**
 * Desktop-only auto-update indicator. The main process checks for a new
 * packaged release after launch and downloads it in the background; this pill
 * appears when the update is prepared so the user can restart into it.
 */
export function UpdateIndicator() {
  const { t } = useI18n();
  const [state, setState] = useState<UpdateState | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isDesktop) return;
    let cancelled = false;
    const poll = async () => {
      try {
        const next = await getDesktopUpdateState();
        if (!cancelled && next) setState(next);
      } catch {
        // The desktop bridge may not be ready yet; the next poll retries.
      }
    };
    void poll();
    const timer = window.setInterval(() => void poll(), 3000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  if (!isDesktop || !state) return null;

  if (state.phase === 'ready') {
    const version = state.version ? ` v${state.version}` : '';
    return (
      <button
        type="button"
        className="update-pill update-pill--ready electrobun-webkit-app-region-no-drag"
        disabled={busy}
        title={t('Restart to update')}
        onClick={() => {
          setBusy(true);
          void applyDesktopUpdate()
            .catch(() => undefined)
            .finally(() => setBusy(false));
        }}
      >
        <Download size={14} />
        <span>
          {t('Update ready')}
          {version}
        </span>
      </button>
    );
  }

  if (state.phase === 'downloading' || state.phase === 'applying') {
    return (
      <span className="update-pill update-pill--busy" role="status">
        <LoaderCircle size={14} className="update-pill__spin" />
        <span>{state.phase === 'applying' ? t('Restarting…') : t('Downloading update…')}</span>
      </span>
    );
  }

  return null;
}
