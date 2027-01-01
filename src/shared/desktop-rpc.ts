/**
 * RPC contract shared by the Bun main process (`desktop/main.ts`) and the
 * renderer's desktop bridge (`src/platform/desktop.ts`).
 */
export interface ExportTarget {
  ok: boolean;
  canceled?: boolean;
  /** Local upload endpoint served by the Bun main process. */
  url?: string;
  /** Per-session bearer token required by the upload endpoint. */
  token?: string;
  /** Folder chosen for this session's exports. */
  folder?: string;
}

export type DesktopPlatform = 'win' | 'mac' | 'linux';

export interface WindowState {
  maximized: boolean;
  platform: DesktopPlatform;
}

export interface OkResult {
  ok: boolean;
}

export interface StoredWorkspace {
  version: number;
  activeId: string;
  instances: unknown[];
  signoffs?: unknown[];
  recipients?: unknown[];
  savedAt?: number;
}

export interface WorkspaceTarget {
  ok: boolean;
  /** Loopback endpoint served by the Bun main process for SQLite persistence. */
  url?: string;
  /** Per-session bearer token required by the workspace endpoint. */
  token?: string;
}

export interface SettingValue {
  value: string | null;
}

export const AUTO_UPDATE_SETTING = 'check-updates-automatically';

export const ABOUT_LINKS = {
  source: 'https://github.com/phoukiethseng/choun-por',
  license: 'https://github.com/phoukiethseng/choun-por/blob/main/LICENSE',
  notices: 'https://github.com/phoukiethseng/choun-por/blob/main/public/THIRD_PARTY_NOTICES.txt',
} as const;

export type UpdatePhase =
  | 'idle'
  | 'checking'
  | 'available'
  | 'downloading'
  | 'ready'
  | 'applying'
  | 'up-to-date'
  | 'not-published'
  | 'error'
  | 'unsupported';

export interface UpdateState {
  phase: UpdatePhase;
  currentVersion: string;
  version?: string;
  channel?: string;
  error?: string;
}

export interface UpdateActionResult {
  ok: boolean;
  error?: string;
}

export type DesktopRPC = {
  bun: {
    requests: {
      getExportTarget: { params: { filename: string }; response: ExportTarget };
      getWorkspaceTarget: { params: {}; response: WorkspaceTarget };
      getSetting: { params: { key: string }; response: SettingValue };
      setSetting: { params: { key: string; value: string }; response: OkResult };
      getWindowState: { params: {}; response: WindowState };
      minimizeWindow: { params: {}; response: OkResult };
      toggleMaximizeWindow: { params: {}; response: WindowState };
      closeWindow: { params: {}; response: OkResult };
      openAboutLink: { params: { link: keyof typeof ABOUT_LINKS }; response: OkResult };
      getUpdateState: { params: {}; response: UpdateState };
      checkForUpdate: { params: {}; response: UpdateState };
      applyUpdate: { params: {}; response: UpdateActionResult };
    };
    messages: {};
  };
  webview: {
    requests: {};
    messages: {};
  };
};
