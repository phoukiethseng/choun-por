import { useCallback, useEffect, useRef, useState } from 'react';
import { APP_VERSION } from '../components/AppVersion';
import {
  applyDesktopUpdate,
  checkDesktopUpdate,
  getDesktopUpdateState,
  isAndroid,
  isAndroidDevBuild,
  isDesktop,
} from '../platform';
import type { AndroidUpdateProgress } from '../platform/android';
import { AUTO_UPDATE_SETTING, type UpdateState } from '../shared/desktop-rpc';

const CHECK_INTERVAL = 6 * 60 * 60 * 1000;
const UPDATES_SUPPORTED = isDesktop || (isAndroid && !isAndroidDevBuild);

export function useAppUpdates() {
  const [state, setState] = useState<UpdateState>({
    phase: UPDATES_SUPPORTED ? 'idle' : 'unsupported',
    currentVersion: APP_VERSION,
  });
  const [automatic, setAutomatic] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [action, setAction] = useState<'check' | 'install' | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<AndroidUpdateProgress | null>(null);
  const activeAction = useRef(false);
  const [notice, setNotice] = useState<'check-error' | 'install-error' | 'settings-error' | 'permission' | 'installer' | null>(null);

  useEffect(() => {
    if (!UPDATES_SUPPORTED) return;
    let active = true;
    const read = async () => {
      try {
        const saved = isDesktop
          ? await (await import('../platform/desktop')).loadSettingDesktop(AUTO_UPDATE_SETTING)
          : localStorage.getItem(AUTO_UPDATE_SETTING);
        if (active) setAutomatic(saved !== 'false');
      } catch {
        if (active) setNotice('settings-error');
      }
    };
    void read();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!isDesktop) return;
    let active = true;
    const poll = async () => {
      try {
        const next = await getDesktopUpdateState();
        if (active && next) setState(next);
      } catch {
        // The bridge may still be connecting; the next poll retries.
      }
    };
    void poll();
    const timer = window.setInterval(() => void poll(), 1500);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const check = useCallback(async (manual = true) => {
    if (!UPDATES_SUPPORTED || activeAction.current) return;
    activeAction.current = true;
    setAction('check');
    setNotice(null);
    try {
      if (isDesktop) {
        const next = await checkDesktopUpdate();
        if (next) setState(next);
      } else {
        const { checkAndroidUpdate } = await import('../platform/android');
        setState(await checkAndroidUpdate(APP_VERSION));
      }
    } catch {
      if (manual) setNotice('check-error');
    } finally {
      activeAction.current = false;
      setAction(null);
    }
  }, []);

  useEffect(() => {
    if (!isAndroid || isAndroidDevBuild || !automatic) return;
    void check(false);
    const timer = window.setInterval(() => void check(false), CHECK_INTERVAL);
    return () => window.clearInterval(timer);
  }, [automatic, check]);

  async function saveAutomatic(enabled: boolean) {
    setSaving(true);
    setNotice(null);
    try {
      if (isDesktop) {
        const { saveSettingDesktop } = await import('../platform/desktop');
        await saveSettingDesktop(AUTO_UPDATE_SETTING, String(enabled));
      } else {
        localStorage.setItem(AUTO_UPDATE_SETTING, String(enabled));
      }
      setAutomatic(enabled);
    } catch {
      setNotice('settings-error');
    } finally {
      setSaving(false);
    }
  }

  async function install() {
    if (!UPDATES_SUPPORTED || activeAction.current || (state.phase !== 'available' && state.phase !== 'ready')) return;
    activeAction.current = true;
    setAction('install');
    setNotice(null);
    setDownloadProgress(null);
    let removeProgressListener: (() => Promise<void>) | null = null;
    try {
      if (isDesktop) {
        const result = await applyDesktopUpdate();
        if (!result?.ok) setNotice('install-error');
      } else if (state.version) {
        const { addAndroidUpdateProgressListener, installAndroidUpdate } = await import('../platform/android');
        const listener = await addAndroidUpdateProgressListener(setDownloadProgress);
        removeProgressListener = () => listener.remove();
        const result = await installAndroidUpdate(`v${state.version}`);
        setNotice(result.needsPermission ? 'permission' : 'installer');
      }
    } catch {
      setNotice('install-error');
    } finally {
      if (removeProgressListener) void removeProgressListener().catch(() => {});
      activeAction.current = false;
      setAction(null);
      setDownloadProgress(null);
    }
  }

  return { state, action, notice, automatic, saving, downloadProgress, check, install, saveAutomatic };
}
