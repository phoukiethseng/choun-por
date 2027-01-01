import Electrobun, { Electroview } from 'electrobun/view';
import type {
  DesktopRPC,
  ExportTarget,
  OkResult,
  UpdateActionResult,
  UpdateState,
  WindowState,
  ABOUT_LINKS,
} from '../shared/desktop-rpc';
import type { SaveResult } from './index';
import type {
  SettingValue,
  StoredWorkspace,
  WorkspaceTarget,
} from '../shared/desktop-rpc';

interface DesktopRpcClient {
  request: {
    getExportTarget: (params: { filename: string }) => Promise<ExportTarget>;
    getWorkspaceTarget: (params: Record<string, never>) => Promise<WorkspaceTarget>;
    getSetting: (params: { key: string }) => Promise<SettingValue>;
    setSetting: (params: { key: string; value: string }) => Promise<OkResult>;
    getWindowState: (params: Record<string, never>) => Promise<WindowState>;
    minimizeWindow: (params: Record<string, never>) => Promise<OkResult>;
    toggleMaximizeWindow: (params: Record<string, never>) => Promise<WindowState>;
    closeWindow: (params: Record<string, never>) => Promise<OkResult>;
    openAboutLink: (params: { link: keyof typeof ABOUT_LINKS }) => Promise<OkResult>;
    getUpdateState: (params: Record<string, never>) => Promise<UpdateState>;
    checkForUpdate: (params: Record<string, never>) => Promise<UpdateState>;
    applyUpdate: (params: Record<string, never>) => Promise<UpdateActionResult>;
  };
}

let client: DesktopRpcClient | null = null;

function desktopRpc(): DesktopRpcClient {
  if (!client) {
    const rpc = Electroview.defineRPC<DesktopRPC>({
      maxRequestTime: 120_000,
      handlers: { requests: {}, messages: {} },
    });
    const electrobun = new Electrobun.Electroview({ rpc });
    client = electrobun.rpc as unknown as DesktopRpcClient;
  }
  return client;
}

export function getWindowState(): Promise<WindowState> {
  return desktopRpc().request.getWindowState({});
}

export function minimizeWindow(): Promise<OkResult> {
  return desktopRpc().request.minimizeWindow({});
}

export function toggleMaximizeWindow(): Promise<WindowState> {
  return desktopRpc().request.toggleMaximizeWindow({});
}

export function closeWindow(): Promise<OkResult> {
  return desktopRpc().request.closeWindow({});
}

export function openAboutLink(link: keyof typeof ABOUT_LINKS): Promise<OkResult> {
  return desktopRpc().request.openAboutLink({ link });
}

export function getUpdateState(): Promise<UpdateState> {
  return desktopRpc().request.getUpdateState({});
}

export function checkForUpdate(): Promise<UpdateState> {
  return desktopRpc().request.checkForUpdate({});
}

export function applyUpdate(): Promise<UpdateActionResult> {
  return desktopRpc().request.applyUpdate({});
}

/**
 * Ask the main process where to save (it prompts for a folder once per
 * session), then upload the bytes to its local endpoint. Large exports (3x
 * PNG, batch ZIPs) stay off the JSON RPC channel this way.
 */
export async function saveBlobDesktop(blob: Blob, filename: string): Promise<SaveResult> {
  const target = await desktopRpc().request.getExportTarget({ filename });
  if (!target.ok || !target.url || !target.token) {
    return { filename, canceled: true };
  }
  const url = `${target.url}?token=${encodeURIComponent(target.token)}&name=${encodeURIComponent(filename)}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream' },
    body: blob,
  });
  if (!response.ok) {
    throw new Error(`Could not save ${filename} (${response.status}).`);
  }
  const saved = (await response.json()) as { path?: string };
  return { filename, path: saved.path, folder: target.folder };
}

let workspaceTargetPromise: Promise<{ url: string; token: string }> | null = null;

function workspaceTarget(): Promise<{ url: string; token: string }> {
  if (!workspaceTargetPromise) {
    workspaceTargetPromise = desktopRpc()
      .request.getWorkspaceTarget({})
      .then((target) => {
        if (!target.ok || !target.url || !target.token) {
          throw new Error('Workspace storage endpoint is unavailable.');
        }
        return { url: target.url, token: target.token };
      })
      .catch((error) => {
        workspaceTargetPromise = null;
        throw error;
      });
  }
  return workspaceTargetPromise;
}

function workspaceEndpoint(target: { url: string; token: string }): string {
  return `${target.url}?token=${encodeURIComponent(target.token)}`;
}

export async function loadWorkspaceDesktop(): Promise<StoredWorkspace | null> {
  const target = await workspaceTarget();
  const response = await fetch(workspaceEndpoint(target));
  if (!response.ok) {
    throw new Error(`Could not load the workspace (${response.status}).`);
  }
  const payload = (await response.json()) as { workspace?: StoredWorkspace | null };
  return payload.workspace ?? null;
}

export async function saveWorkspaceDesktop(workspace: StoredWorkspace): Promise<void> {
  const target = await workspaceTarget();
  const response = await fetch(workspaceEndpoint(target), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(workspace),
  });
  if (!response.ok) {
    throw new Error(`Could not save the workspace (${response.status}).`);
  }
}

export async function deleteWorkspaceDesktop(): Promise<void> {
  const target = await workspaceTarget();
  const response = await fetch(workspaceEndpoint(target), { method: 'DELETE' });
  if (!response.ok) {
    throw new Error(`Could not clear the workspace (${response.status}).`);
  }
}

export async function loadSettingDesktop(key: string): Promise<string | null> {
  const result = await desktopRpc().request.getSetting({ key });
  return result.value ?? null;
}

export async function saveSettingDesktop(key: string, value: string): Promise<void> {
  await desktopRpc().request.setSetting({ key, value });
}
