import { useEffect, useRef, useState } from 'react';
import {
  closeDesktopWindow,
  getDesktopWindowState,
  isDesktop,
  minimizeDesktopWindow,
  toggleDesktopMaximize,
} from '../platform';
import type { DesktopPlatform } from '../shared/desktop-rpc';

const OS_CLASS: Record<DesktopPlatform, string> = {
  win: 'desktop-os-win',
  mac: 'desktop-os-mac',
  linux: 'desktop-os-linux',
};

/**
 * Custom window chrome for the Electrobun desktop shell. The app's own top bar
 * doubles as the title bar: it is the drag region, and these buttons replace
 * the system minimise / maximise / close controls on Windows and Linux.
 * macOS keeps its native traffic lights (titleBarStyle: hiddenInset).
 */
export function WindowControls() {
  const [state, setState] = useState<{ maximized: boolean; platform: DesktopPlatform } | null>(null);
  const frameRef = useRef(0);

  useEffect(() => {
    if (!isDesktop) return;
    let cancelled = false;
    const sync = async () => {
      try {
        const next = await getDesktopWindowState();
        if (!cancelled && next) setState(next);
      } catch {
        // Bridge not ready yet; the next resize or interaction retries.
      }
    };
    void sync();
    const onResize = () => {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = requestAnimationFrame(() => void sync());
    };
    window.addEventListener('resize', onResize);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frameRef.current);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  useEffect(() => {
    if (!state) return;
    const osClass = OS_CLASS[state.platform];
    document.documentElement.classList.add('platform-desktop', osClass);
    return () => document.documentElement.classList.remove(osClass);
  }, [state]);

  // macOS keeps its native traffic lights.
  if (!state || state.platform === 'mac') return null;

  const handleMaximize = async () => {
    try {
      const next = await toggleDesktopMaximize();
      if (next) setState(next);
    } catch (error) {
      console.warn('Could not toggle the desktop window size.', error);
    }
  };

  return (
    <div
      className="window-controls electrobun-webkit-app-region-no-drag"
      role="group"
      aria-label="Window controls"
    >
      <button
        type="button"
        className="window-controls__btn"
        title="Minimize"
        aria-label="Minimize"
        onClick={() => void minimizeDesktopWindow()}
      >
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
          <path d="M0 5.5h10" stroke="currentColor" strokeWidth="1" />
        </svg>
      </button>
      <button
        type="button"
        className="window-controls__btn"
        title={state.maximized ? 'Restore down' : 'Maximize'}
        aria-label={state.maximized ? 'Restore down' : 'Maximize'}
        onClick={() => void handleMaximize()}
      >
        {state.maximized ? (
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1">
            <rect x="2.5" y="2.5" width="7" height="7" />
            <path d="M1.5 7.5V1.5H7.5" />
          </svg>
        ) : (
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1">
            <rect x="0.5" y="0.5" width="9" height="9" />
          </svg>
        )}
      </button>
      <button
        type="button"
        className="window-controls__btn window-controls__btn--close"
        title="Close"
        aria-label="Close window"
        onClick={() => void closeDesktopWindow()}
      >
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
          <path d="M0.5 0.5l9 9M9.5 0.5l-9 9" stroke="currentColor" strokeWidth="1.1" />
        </svg>
      </button>
    </div>
  );
}
