/**
 * Workspace persistence.
 *
 * - Desktop builds store the workspace in SQLite (`bun:sqlite` in the Bun main
 *   process, reached through its loopback endpoint). The first launch migrates
 *   any existing IndexedDB copy into SQLite.
 * - Web builds keep using IndexedDB, with localStorage as the small fallback
 *   for browsers or private modes where IndexedDB is unavailable.
 */

import { isDesktop } from '../platform';
import type { StoredWorkspace } from '../shared/desktop-rpc';

export type { StoredWorkspace };

const DB_NAME = 'chounpor-wishing-studio';
const DB_VERSION = 1;
const STORE_NAME = 'kv';
const WORKSPACE_KEY = 'workspace';

export const WORKSPACE_STORAGE_KEY = 'chounpor-wishing-studio:v3';
export const LEGACY_WORKSPACE_KEYS = [
  'chounpor-wishing-studio:v2',
  'sovann-wishing-studio:v2',
  'sovann-wishing-studio:v1',
] as const;

export function clearLocalStorageCopies() {
  try {
    window.localStorage.removeItem(WORKSPACE_STORAGE_KEY);
    for (const key of LEGACY_WORKSPACE_KEYS) window.localStorage.removeItem(key);
  } catch {
    // ignore blocked storage
  }
}

function readLocalStorageWorkspace(): StoredWorkspace | null {
  try {
    for (const key of [WORKSPACE_STORAGE_KEY, ...LEGACY_WORKSPACE_KEYS]) {
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === 'object' && Array.isArray((parsed as { instances?: unknown }).instances)) {
        return parsed as StoredWorkspace;
      }
    }
  } catch {
    // ignore broken or blocked storage
  }
  return null;
}

/**
 * A localStorage fallback copy is only written when persistent storage failed
 * (or left behind by an upgrade). Treat it as newer than an older persistent
 * copy unless both carry timestamps that say otherwise.
 */
function localLooksNewer(local: StoredWorkspace, stored: StoredWorkspace): boolean {
  const localSaved = typeof local.savedAt === 'number' ? local.savedAt : null;
  const storedSaved = typeof stored.savedAt === 'number' ? stored.savedAt : null;
  if (localSaved !== null && storedSaved !== null) return localSaved > storedSaved;
  return true;
}

export function isIndexedDbAvailable(): boolean {
  try {
    return typeof indexedDB !== 'undefined' && indexedDB !== null;
  } catch {
    return false;
  }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbAvailable()) {
      reject(new Error('IndexedDB is not available.'));
      return;
    }
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(DB_NAME, DB_VERSION);
    } catch (error) {
      reject(error);
      return;
    }
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open the workspace database.'));
    request.onblocked = () => reject(new Error('The workspace database is blocked by another tab.'));
  });
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Workspace database request failed.'));
  });
}

async function loadWorkspaceFromIndexedDb(): Promise<StoredWorkspace | null> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const result = await requestResult(store.get(WORKSPACE_KEY));
    return result && typeof result === 'object' ? (result as StoredWorkspace) : null;
  } finally {
    database.close();
  }
}

async function saveWorkspaceToIndexedDb(workspace: StoredWorkspace): Promise<void> {
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite');
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error('Could not save the workspace.'));
      transaction.onabort = () => reject(transaction.error ?? new Error('Saving the workspace was aborted.'));
      transaction.objectStore(STORE_NAME).put(workspace, WORKSPACE_KEY);
    });
  } finally {
    database.close();
  }
}

async function deleteWorkspaceFromIndexedDb(): Promise<void> {
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite');
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error('Could not clear the workspace.'));
      transaction.onabort = () => reject(transaction.error ?? new Error('Clearing the workspace was aborted.'));
      transaction.objectStore(STORE_NAME).delete(WORKSPACE_KEY);
    });
  } finally {
    database.close();
  }
}

export async function loadWorkspaceFromDb(): Promise<StoredWorkspace | null> {
  if (isDesktop) {
    const desktop = await import('../platform/desktop');
    const stored = await desktop.loadWorkspaceDesktop();
    const local = readLocalStorageWorkspace();
    if (stored && local) {
      if (localLooksNewer(local, stored)) {
        await desktop.saveWorkspaceDesktop(local);
        await deleteWorkspaceFromIndexedDb().catch(() => {});
        clearLocalStorageCopies();
        return local;
      }
      clearLocalStorageCopies();
      return stored;
    }
    if (stored) return stored;
    if (local) {
      await desktop.saveWorkspaceDesktop(local);
      await deleteWorkspaceFromIndexedDb().catch(() => {});
      clearLocalStorageCopies();
      return local;
    }
    // One-time migration from the IndexedDB copy left by earlier desktop builds.
    let legacy: StoredWorkspace | null = null;
    try {
      legacy = await loadWorkspaceFromIndexedDb();
    } catch {
      return null;
    }
    if (!legacy) return null;
    try {
      await desktop.saveWorkspaceDesktop(legacy);
      await deleteWorkspaceFromIndexedDb().catch(() => {});
    } catch {
      // Keep the IndexedDB copy until the SQLite save succeeds.
    }
    return legacy;
  }
  return loadWorkspaceFromIndexedDb();
}

export async function saveWorkspaceToDb(workspace: StoredWorkspace): Promise<void> {
  if (isDesktop) {
    const desktop = await import('../platform/desktop');
    await desktop.saveWorkspaceDesktop(workspace);
    return;
  }
  await saveWorkspaceToIndexedDb(workspace);
}

export async function deleteWorkspaceFromDb(): Promise<void> {
  if (isDesktop) {
    const desktop = await import('../platform/desktop');
    await desktop.deleteWorkspaceDesktop();
    await deleteWorkspaceFromIndexedDb().catch(() => {});
    return;
  }
  await deleteWorkspaceFromIndexedDb();
}

/** Ask the browser not to evict the workspace under storage pressure (best effort). */
export async function requestPersistentStorage(): Promise<void> {
  // Desktop workspaces live in SQLite under the app's user-data folder, which
  // is not evicted like a browser origin. Web builds still use IndexedDB and
  // request persistence where available.
  if (isDesktop) return;
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) {
      await navigator.storage.persist();
    }
  } catch {
    // Optional enhancement only.
  }
}
