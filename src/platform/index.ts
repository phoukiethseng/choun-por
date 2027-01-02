/**
 * Platform boundary for saving exported files.
 *
 * - Browser builds download through a temporary blob URL.
 * - Android builds save through the Android document picker.
 * - Desktop builds (Vite mode `desktop`) hand the file to the Electrobun main
 *   process, which writes it into a folder the user picked once per session.
 *
 * Keep this module free of desktop-only imports so the web bundle never pulls
 * in the Electrobun bridge.
 */
export const isDesktop = import.meta.env.VITE_PLATFORM === 'desktop';
export const isAndroid = import.meta.env.MODE === 'android' || import.meta.env.MODE === 'android-dev';
/** Android dev builds install side-by-side with production and skip OTA updates. */
export const isAndroidDevBuild = import.meta.env.MODE === 'android-dev';

/**
 * Which UI shell to render. Platform decides the shell, not the window width:
 * the Android app always gets the mobile shell (including tablets, which the
 * shell constrains to a readable column), the desktop app always gets the
 * desktop shell, and browsers get the mobile shell only on coarse-pointer
 * phone-sized viewports. `?ui=mobile` / `?ui=desktop` overrides for development.
 */
function readUiOverride(): 'mobile' | 'desktop' | null {
  if (typeof window === 'undefined') return null;
  const value = new URLSearchParams(window.location.search).get('ui');
  return value === 'mobile' || value === 'desktop' ? value : null;
}

export const isMobileShell = (() => {
  const override = readUiOverride();
  if (override) return override === 'mobile';
  if (isDesktop) return false;
  if (isAndroid) return true;
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(pointer: coarse)').matches &&
    window.matchMedia('(max-width: 980px)').matches
  );
})();

export interface SaveResult {
  filename: string;
  /** Absolute path written on desktop; undefined in the browser. */
  path?: string;
  /** Destination folder chosen in the desktop app; undefined in the browser. */
  folder?: string;
  /** True when the user dismissed the destination-folder dialog. */
  canceled?: boolean;
}

export function downloadInBrowser(blob: Blob, filename: string, revokeAfterMs = 15000) {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), revokeAfterMs);
}

export async function saveBlob(blob: Blob, filename: string): Promise<SaveResult> {
  if (isDesktop) {
    const { saveBlobDesktop } = await import('./desktop');
    return saveBlobDesktop(blob, filename);
  }
  if (isAndroid) {
    const { saveBlobAndroid } = await import('./android');
    return saveBlobAndroid(blob, filename);
  }
  downloadInBrowser(blob, filename);
  return { filename };
}

export type ShareResult = 'shared' | 'saved' | 'canceled';

/**
 * Hand an exported file to the OS share sheet. Android uses the native Share
 * plugin; browsers with file sharing use the Web Share API; everywhere else
 * falls back to saving the file.
 */
export async function shareBlob(blob: Blob, filename: string): Promise<ShareResult> {
  if (isAndroid) {
    const { shareBlobAndroid } = await import('./android');
    return shareBlobAndroid(blob, filename);
  }
  if (
    !isDesktop &&
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof File !== 'undefined'
  ) {
    const file = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
    const data: ShareData = { files: [file], title: filename };
    if (!navigator.canShare || navigator.canShare(data)) {
      try {
        await navigator.share(data);
        return 'shared';
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return 'canceled';
        // Other share failures fall back to saving the file.
      }
    }
  }
  const saved = await saveBlob(blob, filename);
  return saved.canceled ? 'canceled' : 'saved';
}

/* ------------------------- desktop window chrome ------------------------- */

export async function getDesktopWindowState() {
  if (!isDesktop) return null;
  const desktop = await import('./desktop');
  return desktop.getWindowState();
}

export async function minimizeDesktopWindow() {
  if (!isDesktop) return;
  const desktop = await import('./desktop');
  await desktop.minimizeWindow();
}

export async function toggleDesktopMaximize() {
  if (!isDesktop) return null;
  const desktop = await import('./desktop');
  return desktop.toggleMaximizeWindow();
}

export async function closeDesktopWindow() {
  if (!isDesktop) return;
  const desktop = await import('./desktop');
  await desktop.closeWindow();
}

/* -------------------------- desktop auto-update -------------------------- */

export async function getDesktopUpdateState() {
  if (!isDesktop) return null;
  const desktop = await import('./desktop');
  return desktop.getUpdateState();
}

export async function checkDesktopUpdate() {
  if (!isDesktop) return null;
  const desktop = await import('./desktop');
  return desktop.checkForUpdate();
}

export async function applyDesktopUpdate() {
  if (!isDesktop) return { ok: false, error: 'Updates are only available in the desktop app.' };
  const desktop = await import('./desktop');
  return desktop.applyUpdate();
}
