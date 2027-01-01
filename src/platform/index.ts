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
export const isAndroid = import.meta.env.MODE === 'android';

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
