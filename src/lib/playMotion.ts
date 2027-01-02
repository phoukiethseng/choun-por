import { isDesktop } from '../platform';

export const PLAY_MOTION_KEY = 'chounpor-wishing-studio:play-motion';

export function readPlayMotionPreference() {
  const reduced =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!isDesktop && typeof window !== 'undefined') {
    try {
      const stored = window.localStorage.getItem(PLAY_MOTION_KEY);
      if (stored === 'true' || stored === 'false') return stored === 'true';
    } catch {
      // ignore blocked storage
    }
  }
  return !reduced;
}

export function savePlayMotionPreference(enabled: boolean) {
  if (isDesktop) {
    void import('../platform/desktop')
      .then(({ saveSettingDesktop }) => saveSettingDesktop(PLAY_MOTION_KEY, String(enabled)))
      .catch(() => {});
    return;
  }
  try {
    window.localStorage.setItem(PLAY_MOTION_KEY, String(enabled));
  } catch {
    // ignore blocked storage
  }
}
