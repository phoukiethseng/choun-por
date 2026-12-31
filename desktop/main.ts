import { existsSync, mkdirSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { BrowserView, BrowserWindow, Updater, Utils, type RPCSchema } from 'electrobun/main';
import type { DesktopPlatform, DesktopRPC, ExportTarget, OkResult, WindowState } from '../src/shared/desktop-rpc';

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
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': '*',
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    const url = new URL(request.url);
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

const rpc = BrowserView.defineRPC<{
  bun: RPCSchema<DesktopRPC['bun']>;
  webview: RPCSchema<DesktopRPC['webview']>;
}>({
  maxRequestTime: 120_000,
  handlers: {
    requests: {
      getExportTarget: () => getExportTarget(),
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
  // traffic lights, nudged down to sit centred in our 72px top bar.
  titleBarStyle: 'hiddenInset',
  ...(PLATFORM === 'mac' ? { trafficLightOffset: { x: 0, y: 20 } } : {}),
});

console.log(
  `Choun Por desktop started (exports endpoint ${uploadUrl}${exportFolder ? `, folder ${exportFolder}` : ', folder chosen on first export'}).`,
);
