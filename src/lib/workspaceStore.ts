/**
 * IndexedDB persistence for the poster workspace.
 *
 * Portrait and logo data URLs can easily exceed the ~5 MB localStorage quota,
 * so the full workspace lives in IndexedDB. localStorage remains only as a
 * small fallback for browsers or private modes where IndexedDB is unavailable.
 */

const DB_NAME = 'chounpor-wishing-studio';
const DB_VERSION = 1;
const STORE_NAME = 'kv';
const WORKSPACE_KEY = 'workspace';

export interface StoredWorkspace {
  version: number;
  activeId: string;
  instances: unknown[];
  brandKits?: unknown[];
  signoffs?: unknown[];
  recipients?: unknown[];
  savedAt?: number;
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

export async function loadWorkspaceFromDb(): Promise<StoredWorkspace | null> {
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

export async function saveWorkspaceToDb(workspace: StoredWorkspace): Promise<void> {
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

export async function deleteWorkspaceFromDb(): Promise<void> {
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

import { isDesktop } from '../platform';

/** Ask the browser not to evict the workspace under storage pressure (best effort). */
export async function requestPersistentStorage(): Promise<void> {
  // The desktop shell keeps IndexedDB in the app's own WebView2 user-data
  // folder, which is not evicted like a browser origin. Under Electrobun's
  // WebView2 wrapper navigator.storage.persist() raises a native "Permission
  // Request" dialog for PersistentStorage that autoGrantPermissions cannot
  // cover, so skip it there.
  if (isDesktop) return;
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) {
      await navigator.storage.persist();
    }
  } catch {
    // Optional enhancement only.
  }
}
