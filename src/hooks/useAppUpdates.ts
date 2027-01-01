import { useCallback, useEffect, useRef, useState } from 'react';
import { APP_VERSION } from '../components/AppVersion';
import { applyDesktopUpdate, checkDesktopUpdate, getDesktopUpdateState, isAndroid, isDesktop } from '../platform';
import { AUTO_UPDATE_SETTING, type UpdateState } from '../shared/desktop-rpc';

const CHECK_INTERVAL = 6 * 60 * 60 * 1000;

export function useAppUpdates() {
  const [state, setState] = useState<UpdateState>({
    phase: isAndroid || isDesktop ? 'idle' : 'unsupported',
    currentVersion: APP_VERSION,
  });
  const [automatic, setAutomatic] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [action, setAction] = useState<'check' | 'install' | null>(null);
  const activeAction = useRef(false);
  const [notice, setNotice] = useState<'check-error' | 'install-error' | 'settings-error' | 'permission' | 'installer' | null>(null);

  useEffect(() => {
    if (!(isDesktop || isAndroid)) return;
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
    if (!(isDesktop || isAndroid) || activeAction.current) return;
    activeAction.current = true;
    setAction('check');
    setNotice(null);
    try {
      if (isDesktop) {
        const next = await checkDesktopUpdate();
        if (next) setState(next);
      } else {
        const { checkAndroidUpdate } = await import('../platform/android');
        const tag = await checkAndroidUpdate(APP_VERSION);
        if (tag === 'unsupported') {
          setState({ phase: 'unsupported', currentVersion: APP_VERSION });
        } else {
          setState({ phase: tag ? 'available' : 'up-to-date', currentVersion: APP_VERSION, version: tag?.slice(1) });
        }
      }
    } catch {
      if (manual) setNotice('check-error');
    } finally {
      activeAction.current = false;
      setAction(null);
    }
  }, []);

  useEffect(() => {
    if (!isAndroid || !automatic) return;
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
    if (activeAction.current || (state.phase !== 'available' && state.phase !== 'ready')) return;
    activeAction.current = true;
    setAction('install');
    setNotice(null);
    try {
      if (isDesktop) {
        const result = await applyDesktopUpdate();
        if (!result?.ok) setNotice('install-error');
      } else if (state.version) {
        const { installAndroidUpdate } = await import('../platform/android');
        const result = await installAndroidUpdate(`v${state.version}`);
        setNotice(result.needsPermission ? 'permission' : 'installer');
      }
    } catch {
      setNotice('install-error');
    } finally {
      activeAction.current = false;
      setAction(null);
    }
  }

  return { state, action, notice, automatic, saving, check, install, saveAutomatic };
}
