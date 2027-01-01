import { existsSync, mkdirSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { BrowserView, BrowserWindow, Updater, Utils, type RPCSchema } from 'electrobun/main';
import { ABOUT_LINKS, AUTO_UPDATE_SETTING } from '../src/shared/desktop-rpc';
import type {
  DesktopPlatform,
  DesktopRPC,
  ExportTarget,
  OkResult,
  StoredWorkspace,
  UpdateActionResult,
  UpdateState,
  WindowState,
} from '../src/shared/desktop-rpc';
import {
  configureWorkspaceDatabase,
  deleteWorkspace,
  getSetting,
  loadWorkspace,
  saveWorkspace,
  setSetting,
} from './workspace-db';

let workspaceDatabaseConfigured = false;

function ensureWorkspaceDatabase(): void {
  if (workspaceDatabaseConfigured) return;
  configureWorkspaceDatabase(
    Bun.env.CHOUNPOR_DB_PATH?.trim() || join(Utils.paths.userData, 'workspace.sqlite'),
  );
  workspaceDatabaseConfigured = true;
}

// Desktop HMR runs on its own port so a web dev server on 5173 is never
// mistaken for the desktop view bundle (which needs VITE_PLATFORM=desktop).
const DEV_SERVER_URL = 'http://127.0.0.1:5174';
const PLATFORM: DesktopPlatform =
  process.platform === 'win32' ? 'win' : process.platform === 'darwin' ? 'mac' : 'linux';

/**
 * Exports never travel through the JSON RPC channel: the renderer uploads the
 * finished blob to this loopback-only endpoint and Bun writes it straight to
 * the chosen folder. One random token per session guards the endpoint.
 */
const EXPORT_TOKEN = crypto.randomUUID();
let exportFolder: string | null = null;

// Optional override for automated tests and scripted deployments; when set,
// exports skip the folder picker and go straight to this directory.
const presetExportFolder = Bun.env.CHOUNPOR_EXPORT_FOLDER?.trim();
if (presetExportFolder) {
  mkdirSync(presetExportFolder, { recursive: true });
  exportFolder = presetExportFolder;
}

function sanitizeFilename(raw: string): string {
  const name = basename(raw)
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_')
    .trim()
    .slice(0, 180);
  return name && name !== '.' && name !== '..' ? name : 'chounpor-export';
}

function uniquePath(folder: string, filename: string): string {
  const ext = extname(filename);
  const stem = filename.slice(0, filename.length - ext.length);
  let candidate = join(folder, filename);
  let index = 2;
  while (existsSync(candidate)) {
    candidate = join(folder, `${stem} (${index})${ext}`);
    index += 1;
  }
  return candidate;
}

const server = Bun.serve({
  hostname: '127.0.0.1',
  port: 0,
  async fetch(request) {
    const headers = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': '*',
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    const url = new URL(request.url);
    if (url.pathname === '/workspace') {
      if (url.searchParams.get('token') !== EXPORT_TOKEN) {
        return new Response('Forbidden', { status: 403, headers });
      }
      try {
        ensureWorkspaceDatabase();
        if (request.method === 'GET') {
          return Response.json({ workspace: loadWorkspace() }, { headers });
        }
        if (request.method === 'PUT' || request.method === 'POST') {
          const payload = (await request.json()) as StoredWorkspace;
          saveWorkspace(payload);
          return Response.json({ ok: true }, { headers });
        }
        if (request.method === 'DELETE') {
          deleteWorkspace();
          return Response.json({ ok: true }, { headers });
        }
        return new Response('Method not allowed', { status: 405, headers });
      } catch (error) {
        return Response.json(
          { ok: false, error: error instanceof Error ? error.message : String(error) },
          { status: 400, headers },
        );
      }
    }
    if (request.method !== 'POST' || url.pathname !== '/save') {
      return new Response('Not found', { status: 404, headers });
    }
    if (url.searchParams.get('token') !== EXPORT_TOKEN) {
      return new Response('Forbidden', { status: 403, headers });
    }
    if (!exportFolder) {
      return new Response('No export folder selected', { status: 409, headers });
    }
    const filename = sanitizeFilename(url.searchParams.get('name') ?? '');
    const target = uniquePath(exportFolder, filename);
    await Bun.write(target, await request.arrayBuffer());
    return Response.json({ path: target }, { headers });
  },
});
const uploadUrl = `http://127.0.0.1:${server.port}/save`;
const workspaceUrl = `http://127.0.0.1:${server.port}/workspace`;

async function getExportTarget(): Promise<ExportTarget> {
  if (!exportFolder) {
    const chosen = await Utils.openFileDialog({
      startingFolder: Utils.paths.downloads || Utils.paths.documents || Utils.paths.home || '~/',
      canChooseFiles: false,
      canChooseDirectory: true,
      allowsMultipleSelection: false,
    });
    const folder = chosen.find((path) => path.trim().length > 0);
    if (!folder) return { ok: false, canceled: true };
    if (!existsSync(folder)) mkdirSync(folder, { recursive: true });
    exportFolder = folder;
  }
  return { ok: true, url: uploadUrl, token: EXPORT_TOKEN, folder: exportFolder };
}

let mainWindow: BrowserWindow | null = null;

function windowState(): WindowState {
  return { maximized: mainWindow?.isMaximized() ?? false, platform: PLATFORM };
}

/* --------------------------- automatic updates --------------------------- */

let updateState: UpdateState = { phase: 'idle', currentVersion: '' };
let updateCheckPromise: Promise<void> | null = null;

function setUpdateState(next: Partial<UpdateState>): void {
  updateState = { ...updateState, ...next };
}

// Reflect native updater progress in the state the renderer polls.
Updater.onStatusChange((entry) => {
  const details = entry.details;
  if (entry.status === 'checking') {
    setUpdateState({ phase: 'checking', error: undefined });
    return;
  }
  if (
    entry.status === 'download-starting' ||
    entry.status === 'downloading' ||
    entry.status === 'download-progress' ||
    entry.status === 'downloading-full-bundle' ||
    entry.status === 'downloading-patch' ||
    entry.status === 'fetching-patch' ||
    entry.status === 'applying-patch' ||
    entry.status === 'decompressing' ||
    entry.status === 'extracting'
  ) {
    setUpdateState({ phase: 'downloading', error: undefined });
    return;
  }
  if (entry.status === 'no-update') {
    setUpdateState({ phase: 'up-to-date' });
    return;
  }
  if (entry.status === 'error') {
    setUpdateState({ phase: 'error', error: details?.errorMessage || entry.message });
  }
});

async function downloadUpdate(version: string | undefined): Promise<void> {
  setUpdateState({ phase: 'downloading', version });
  await Updater.downloadUpdate();
  const ready = Updater.updateInfo();
  if (!ready.updateReady) throw new Error(ready.error || 'Update download did not complete.');
  setUpdateState({ phase: 'ready', version: ready.version || version, error: undefined });
}

async function checkForUpdates(download: boolean): Promise<void> {
  if (updateCheckPromise) return updateCheckPromise;
  if (['ready', 'downloading', 'applying'].includes(updateState.phase)) return;
  updateCheckPromise = (async () => {
    try {
      const local = await Updater.getLocalInfo();
      setUpdateState({
        currentVersion: local.version,
        channel: local.channel,
        error: undefined,
      });
      if (
        local.channel === 'dev' ||
        local.updateAuthority === 'external' ||
        local.updateAuthority === 'none'
      ) {
        setUpdateState({ phase: 'unsupported' });
        return;
      }
      setUpdateState({ phase: 'checking' });
      const info = await Updater.checkForUpdate();
      if (info.error) throw new Error(info.error);
      if (!info.updateAvailable) {
        setUpdateState({ phase: 'up-to-date', version: info.version || updateState.version });
        return;
      }
      if (download) {
        await downloadUpdate(info.version);
      } else {
        setUpdateState({ phase: 'available', version: info.version });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setUpdateState({ phase: 'error', error: message });
    } finally {
      updateCheckPromise = null;
    }
  })();
  return updateCheckPromise;
}

async function applyUpdate(): Promise<UpdateActionResult> {
  if (updateState.phase !== 'ready' && updateState.phase !== 'available') {
    return { ok: false, error: 'No update is available to install.' };
  }
  try {
    if (updateState.phase === 'available') await downloadUpdate(updateState.version);
    setUpdateState({ phase: 'applying', error: undefined });
    await Updater.applyUpdate();
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    setUpdateState({ phase: 'error', error: message });
    return { ok: false, error: message };
  }
}

const rpc = BrowserView.defineRPC<{
  bun: RPCSchema<DesktopRPC['bun']>;
  webview: RPCSchema<DesktopRPC['webview']>;
}>({
  maxRequestTime: 120_000,
  handlers: {
    requests: {
      getExportTarget: () => getExportTarget(),
      getWorkspaceTarget: () => ({ ok: true, url: workspaceUrl, token: EXPORT_TOKEN }),
      getSetting: ({ key }) => {
        ensureWorkspaceDatabase();
        return { value: getSetting(key) };
      },
      setSetting: ({ key, value }): OkResult => {
        ensureWorkspaceDatabase();
        setSetting(key, value);
        return { ok: true };
      },
      getWindowState: () => windowState(),
      minimizeWindow: (): OkResult => {
        mainWindow?.minimize();
        return { ok: true };
      },
      toggleMaximizeWindow: (): WindowState => {
        if (mainWindow) {
          if (mainWindow.isMaximized()) mainWindow.unmaximize();
          else mainWindow.maximize();
        }
        return windowState();
      },
      closeWindow: (): OkResult => {
        mainWindow?.close();
        return { ok: true };
      },
      openAboutLink: ({ link }): OkResult => ({
        ok: Object.hasOwn(ABOUT_LINKS, link) && Utils.openExternal(ABOUT_LINKS[link]),
      }),
      getUpdateState: () => updateState,
      checkForUpdate: async () => {
        await checkForUpdates(false);
        return updateState;
      },
      applyUpdate: () => applyUpdate(),
    },
    messages: {},
  },
});

/** Dev + running Vite server => HMR against the dev server; otherwise bundled views://. */
async function mainViewUrl(): Promise<string> {
  const channel = await Updater.localInfo.channel();
  if (channel === 'dev') {
    try {
      const response = await fetch(DEV_SERVER_URL, { method: 'HEAD' });
      if (response.ok) return DEV_SERVER_URL;
    } catch {
      // Vite dev server is not running; fall back to the bundled build.
    }
  }
  return 'views://mainview/index.html';
}

mainWindow = new BrowserWindow({
  title: 'Choun Por',
  url: await mainViewUrl(),
  rpc,
  frame: { width: 1440, height: 920 },
  // No system title bar on any platform. On Windows/Linux hiddenInset keeps
  // edge resizing without native controls; on macOS it keeps the inset
  // traffic lights, nudged down to sit centred in our 48px top bar.
  titleBarStyle: 'hiddenInset',
  ...(PLATFORM === 'mac' ? { trafficLightOffset: { x: 0, y: 8 } } : {}),
});

console.log(
  `Choun Por desktop started (exports endpoint ${uploadUrl}${exportFolder ? `, folder ${exportFolder}` : ', folder chosen on first export'}).`,
);

// Check for a newer packaged release shortly after launch; download it in the
// background and leave the final restart decision to the user.
function checkAutomatically(): void {
  try {
    ensureWorkspaceDatabase();
    if (getSetting(AUTO_UPDATE_SETTING) === 'false') return;
    void checkForUpdates(true);
  } catch (error) {
    console.warn('Could not read the automatic update preference.', error);
  }
}

setTimeout(checkAutomatically, 2500);
const UPDATE_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;
setInterval(checkAutomatically, UPDATE_CHECK_INTERVAL_MS);
