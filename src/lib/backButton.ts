import { useEffect, useRef } from 'react';
import { isAndroid } from '../platform';

type BackHandler = () => boolean;

interface BackEntry {
  id: number;
  priority: number;
  handler: BackHandler;
}

const entries: BackEntry[] = [];
let nextId = 1;

/**
 * Register a handler for the Android hardware/gesture back action.
 * Higher priorities run first (overlays before page navigation); ties run
 * most-recently-registered first. A handler returns true when it consumed
 * the back press.
 */
export function registerBackHandler(handler: BackHandler, priority = 10): () => void {
  const entry: BackEntry = { id: nextId, priority, handler };
  nextId += 1;
  entries.push(entry);
  return () => {
    const index = entries.indexOf(entry);
    if (index !== -1) entries.splice(index, 1);
  };
}

/** Run the frontmost back handler. Returns true when the press was handled. */
export function dispatchBack(): boolean {
  const ordered = [...entries].sort((a, b) => b.priority - a.priority || b.id - a.id);
  for (const entry of ordered) {
    try {
      if (entry.handler()) return true;
    } catch (error) {
      console.error('Back handler failed.', error);
    }
  }
  return false;
}

/** React hook that registers a back handler while `enabled` is true. */
export function useBackHandler(handler: BackHandler, enabled = true, priority = 10) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    if (!enabled) return;
    return registerBackHandler(() => handlerRef.current(), priority);
  }, [enabled, priority]);
}

let listenerPromise: Promise<void> | null = null;

/**
 * Wire Capacitor's Android back button event to the handler stack. Unhandled
 * back presses at the root screen exit the app.
 */
export function installAndroidBackHandler(): Promise<void> {
  if (!isAndroid) return Promise.resolve();
  if (!listenerPromise) {
    listenerPromise = import('@capacitor/app')
      .then(async ({ App }) => {
        await App.addListener('backButton', () => {
          if (dispatchBack()) return;
          void App.exitApp();
        });
      })
      .catch((error) => {
        listenerPromise = null;
        console.error('Could not install Android back handling.', error);
      });
  }
  return listenerPromise;
}
