import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import {
  BODY_FONTS, DEFAULT_STATE, DEFAULT_TEXT_SIZES, DISPLAY_FONTS, LAYOUTS,
  TEMPLATES, TEXT_ROLE_OPTIONS, type PosterState, type TextRole, type TextSizes,
} from '../data/presets';

const STORAGE_KEY = 'chounpor-wishing-studio:v2';
// Saves made under the app's previous name (Sovann) are adopted automatically.
const LEGACY_KEYS = ['sovann-wishing-studio:v2', 'sovann-wishing-studio:v1'] as const;
const MAX_HISTORY = 50;
const COALESCE_MS = 700;
export const MAX_INSTANCES = 24;

export interface PosterInstance {
  id: string;
  name: string;
  poster: PosterState;
}

interface InstanceHistory {
  past: PosterState[];
  future: PosterState[];
  lastKey: string | null;
  lastTime: number;
}

interface WorkspaceState {
  instances: PosterInstance[];
  activeId: string;
  histories: Record<string, InstanceHistory>;
}

type Action =
  | { type: 'set'; patch: Partial<PosterState>; key?: string; coalesce?: boolean }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'reset' }
  | { type: 'add'; instance: PosterInstance }
  | { type: 'delete'; id: string }
  | { type: 'rename'; id: string; name: string }
  | { type: 'switch'; id: string };

/* ------------------------------------------------------------------ */
/*  Sanitising + persistence                                           */
/* ------------------------------------------------------------------ */

function clampNumber(value: unknown, min: number, max: number, fallback: number) {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function sanitizePoster(raw: unknown): PosterState {
  if (!raw || typeof raw !== 'object') return DEFAULT_STATE;
  const value = raw as Partial<PosterState>;
  const template = typeof value.template === 'string' && Object.hasOwn(TEMPLATES, value.template)
    ? (value.template as PosterState['template'])
    : 'azure';
  const ornament = (['full', 'refined', 'minimal'] as const).includes(value.ornament as PosterState['ornament'])
    ? (value.ornament as PosterState['ornament'])
    : 'full';
  const displayFont = DISPLAY_FONTS.some((font) => font.id === value.displayFont)
    ? (value.displayFont as PosterState['displayFont'])
    : 'moul';
  const bodyFont = BODY_FONTS.some((font) => font.id === value.bodyFont)
    ? (value.bodyFont as PosterState['bodyFont'])
    : 'noto-serif';
  const photoZoom = clampNumber(value.photoZoom, 1, 2.4, 1.08);
  const maxPan = Math.max(0, (photoZoom - 1) * 45);
  const rawSizes = value.textSizes && typeof value.textSizes === 'object' ? value.textSizes : {};
  const textSizes = { ...DEFAULT_TEXT_SIZES };
  for (const { id } of TEXT_ROLE_OPTIONS) {
    textSizes[id] = Math.round(clampNumber((rawSizes as Partial<TextSizes>)[id], 0.6, 1.6, DEFAULT_TEXT_SIZES[id]) * 20) / 20;
  }
  return {
    template,
    layout: value.layout && Object.hasOwn(LAYOUTS, value.layout) ? value.layout : TEMPLATES[template].layout,
    ornament,
    displayFont,
    bodyFont,
    kicker: typeof value.kicker === 'string' ? value.kicker : DEFAULT_STATE.kicker,
    headline: typeof value.headline === 'string' ? value.headline : DEFAULT_STATE.headline,
    salutation: typeof value.salutation === 'string' ? value.salutation : DEFAULT_STATE.salutation,
    name: typeof value.name === 'string' ? value.name : DEFAULT_STATE.name,
    role: typeof value.role === 'string' ? value.role : DEFAULT_STATE.role,
    message: typeof value.message === 'string' ? value.message : DEFAULT_STATE.message,
    footer: typeof value.footer === 'string' ? value.footer : DEFAULT_STATE.footer,
    photo: typeof value.photo === 'string' && value.photo ? value.photo : DEFAULT_STATE.photo,
    portraitSize: clampNumber(value.portraitSize, 0.6, 1.15, 1),
    photoZoom,
    photoX: clampNumber(value.photoX, -maxPan, maxPan, 0),
    photoY: clampNumber(value.photoY, -maxPan, maxPan, 0),
    logo: typeof value.logo === 'string' && value.logo ? value.logo : null,
    showLogo: typeof value.showLogo === 'boolean' ? value.showLogo : true,
    textScale: clampNumber(value.textScale, 0.88, 1.14, 1),
    textSizes,
    blockGap: clampNumber(value.blockGap, 0, 48, DEFAULT_STATE.blockGap),
    recipientGap: clampNumber(value.recipientGap, 0, 32, DEFAULT_STATE.recipientGap),
    lineHeight: clampNumber(value.lineHeight, 1.5, 2.2, DEFAULT_STATE.lineHeight),
    shadowStrength: clampNumber(value.shadowStrength, 0, 1, DEFAULT_STATE.shadowStrength),
    textShadow: typeof value.textShadow === 'boolean' ? value.textShadow : DEFAULT_STATE.textShadow,
  };
}

function shallowEqual(a: PosterState, b: PosterState) {
  return (Object.keys(a) as (keyof PosterState)[]).every((key) => a[key] === b[key]);
}

function sanitizeName(raw: unknown, fallback: string) {
  const text = typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim().slice(0, 60) : '';
  return text || fallback;
}

let idCounter = 0;

function makeId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  idCounter += 1;
  return `poster-${Date.now().toString(36)}-${idCounter}-${Math.random().toString(36).slice(2, 7)}`;
}

function emptyHistory(): InstanceHistory {
  return { past: [], future: [], lastKey: null, lastTime: 0 };
}

function sanitizeWorkspace(raw: unknown): WorkspaceState | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as { instances?: unknown; activeId?: unknown };
  if (!Array.isArray(value.instances)) return null;

  const usedIds = new Set<string>();
  const usedNames = new Set<string>();
  const instances: PosterInstance[] = [];

  value.instances.slice(0, MAX_INSTANCES).forEach((entry, index) => {
    if (!entry || typeof entry !== 'object') return;
    const item = entry as { id?: unknown; name?: unknown; poster?: unknown };
    let id = typeof item.id === 'string' && item.id ? item.id : makeId();
    if (usedIds.has(id)) id = makeId();
    usedIds.add(id);

    let name = sanitizeName(item.name, `Poster ${index + 1}`);
    if (usedNames.has(name)) {
      const stem = name.slice(0, 48);
      let suffix = 2;
      let candidate = `${stem} ${suffix}`;
      while (usedNames.has(candidate)) {
        suffix += 1;
        candidate = `${stem} ${suffix}`;
      }
      name = candidate;
    }
    usedNames.add(name);
    instances.push({ id, name, poster: sanitizePoster(item.poster) });
  });

  if (instances.length === 0) return null;
  const activeId =
    typeof value.activeId === 'string' && usedIds.has(value.activeId) ? value.activeId : instances[0].id;
  return { instances, activeId, histories: {} };
}

function loadWorkspace(): WorkspaceState {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = sanitizeWorkspace(JSON.parse(stored));
      if (parsed) return parsed;
    }
  } catch {
    // fall through to saves from the previous app name or a fresh workspace
  }

  for (const key of LEGACY_KEYS) {
    try {
      const legacy = window.localStorage.getItem(key);
      if (!legacy) continue;
      const raw = JSON.parse(legacy) as unknown;
      const workspace = sanitizeWorkspace(raw);
      if (workspace) return workspace;
      // A v1 save is a single poster; skip anything else that is not a poster object.
      if (!raw || typeof raw !== 'object' || Array.isArray(raw) || 'instances' in raw) continue;
      const first: PosterInstance = {
        id: makeId(),
        name: 'Poster 1',
        poster: sanitizePoster(raw),
      };
      return { instances: [first], activeId: first.id, histories: {} };
    } catch {
      // ignore a broken legacy save and try the next one
    }
  }

  const first: PosterInstance = { id: makeId(), name: 'Poster 1', poster: DEFAULT_STATE };
  return { instances: [first], activeId: first.id, histories: {} };
}

/* ------------------------------------------------------------------ */
/*  Naming helpers                                                     */
/* ------------------------------------------------------------------ */

function nextPosterName(instances: PosterInstance[]) {
  const names = new Set(instances.map((instance) => instance.name));
  let number = instances.length + 1;
  while (names.has(`Poster ${number}`)) number += 1;
  return `Poster ${number}`;
}

function nextCopyName(instances: PosterInstance[], sourceName: string) {
  const names = new Set(instances.map((instance) => instance.name));
  const stem = sourceName.slice(0, 48).trim() || 'Poster';
  let candidate = `${stem} copy`;
  let suffix = 2;
  while (names.has(candidate)) {
    candidate = `${stem} copy ${suffix}`;
    suffix += 1;
  }
  return candidate;
}

/* ------------------------------------------------------------------ */
/*  Reducer                                                            */
/* ------------------------------------------------------------------ */

function patchActive(state: WorkspaceState, updater: (poster: PosterState) => PosterState) {
  return {
    ...state,
    instances: state.instances.map((instance) =>
      instance.id === state.activeId ? { ...instance, poster: updater(instance.poster) } : instance,
    ),
  };
}

function reducer(state: WorkspaceState, action: Action): WorkspaceState {
  const active = state.instances.find((instance) => instance.id === state.activeId) ?? state.instances[0];

  switch (action.type) {
    case 'set': {
      if (!active) return state;
      const nextPoster = sanitizePoster({ ...active.poster, ...action.patch });
      if (shallowEqual(nextPoster, active.poster)) return state;
      const history = state.histories[active.id] ?? emptyHistory();
      const now = Date.now();
      const coalesce =
        action.coalesce &&
        action.key != null &&
        history.lastKey === action.key &&
        now - history.lastTime < COALESCE_MS;
      const nextHistory: InstanceHistory = coalesce
        ? { ...history, future: [], lastKey: action.key ?? null, lastTime: now }
        : {
            past: [...history.past.slice(-(MAX_HISTORY - 1)), active.poster],
            future: [],
            lastKey: action.key ?? null,
            lastTime: now,
          };
      const updated = patchActive(state, () => nextPoster);
      return { ...updated, histories: { ...state.histories, [active.id]: nextHistory } };
    }

    case 'undo': {
      if (!active) return state;
      const history = state.histories[active.id];
      if (!history || history.past.length === 0) return state;
      const previous = history.past[history.past.length - 1];
      const updated = patchActive(state, () => previous);
      return {
        ...updated,
        histories: {
          ...state.histories,
          [active.id]: {
            past: history.past.slice(0, -1),
            future: [active.poster, ...history.future].slice(0, MAX_HISTORY),
            lastKey: null,
            lastTime: 0,
          },
        },
      };
    }

    case 'redo': {
      if (!active) return state;
      const history = state.histories[active.id];
      if (!history || history.future.length === 0) return state;
      const [next, ...rest] = history.future;
      const updated = patchActive(state, () => next);
      return {
        ...updated,
        histories: {
          ...state.histories,
          [active.id]: {
            past: [...history.past, active.poster].slice(-MAX_HISTORY),
            future: rest,
            lastKey: null,
            lastTime: 0,
          },
        },
      };
    }

    case 'reset': {
      if (!active) return state;
      const resetPoster = sanitizePoster(DEFAULT_STATE);
      if (shallowEqual(active.poster, resetPoster)) return state;
      const history = state.histories[active.id] ?? emptyHistory();
      const updated = patchActive(state, () => resetPoster);
      return {
        ...updated,
        histories: {
          ...state.histories,
          [active.id]: {
            past: [...history.past.slice(-(MAX_HISTORY - 1)), active.poster],
            future: [],
            lastKey: null,
            lastTime: 0,
          },
        },
      };
    }

    case 'add': {
      if (state.instances.length >= MAX_INSTANCES) return state;
      if (state.instances.some((instance) => instance.id === action.instance.id)) return state;
      return {
        instances: [...state.instances, action.instance],
        activeId: action.instance.id,
        histories: { ...state.histories, [action.instance.id]: emptyHistory() },
      };
    }

    case 'delete': {
      if (state.instances.length <= 1) return state;
      const index = state.instances.findIndex((instance) => instance.id === action.id);
      if (index < 0) return state;
      const remaining = state.instances.filter((instance) => instance.id !== action.id);
      const histories = { ...state.histories };
      delete histories[action.id];
      let activeId = state.activeId;
      if (state.activeId === action.id) {
        activeId = (remaining[Math.min(index, remaining.length - 1)] ?? remaining[0]).id;
      }
      return { instances: remaining, activeId, histories };
    }

    case 'rename': {
      const name = sanitizeName(action.name, '');
      if (!name) return state;
      let changed = false;
      const instances = state.instances.map((instance) => {
        if (instance.id !== action.id || instance.name === name) return instance;
        changed = true;
        return { ...instance, name };
      });
      return changed ? { ...state, instances } : state;
    }

    case 'switch': {
      if (action.id === state.activeId) return state;
      if (!state.instances.some((instance) => instance.id === action.id)) return state;
      return { ...state, activeId: action.id };
    }

    default:
      return state;
  }
}

/* ------------------------------------------------------------------ */
/*  Hook                                                               */
/* ------------------------------------------------------------------ */

export function usePosterWorkspace() {
  const [state, dispatch] = useReducer(reducer, undefined, loadWorkspace);
  const activeInstance = state.instances.find((instance) => instance.id === state.activeId) ?? state.instances[0];
  const activeId = activeInstance.id;
  const poster = activeInstance.poster;
  const activeHistory = state.histories[activeId];

  const update = useCallback((patch: Partial<PosterState>, key?: string, coalesce = false) => {
    dispatch({ type: 'set', patch, key, coalesce });
  }, []);

  const undo = useCallback(() => dispatch({ type: 'undo' }), []);
  const redo = useCallback(() => dispatch({ type: 'redo' }), []);
  const reset = useCallback(() => dispatch({ type: 'reset' }), []);

  const addInstance = useCallback(() => {
    if (state.instances.length >= MAX_INSTANCES) return null;
    const instance: PosterInstance = {
      id: makeId(),
      name: nextPosterName(state.instances),
      poster: sanitizePoster(DEFAULT_STATE),
    };
    dispatch({ type: 'add', instance });
    return instance;
  }, [state.instances]);

  const duplicateInstance = useCallback(
    (sourceId?: string) => {
      if (state.instances.length >= MAX_INSTANCES) return null;
      const source =
        (sourceId ? state.instances.find((instance) => instance.id === sourceId) : undefined) ??
        state.instances.find((instance) => instance.id === state.activeId) ??
        state.instances[0];
      const instance: PosterInstance = {
        id: makeId(),
        name: nextCopyName(state.instances, source.name),
        poster: sanitizePoster(source.poster),
      };
      dispatch({ type: 'add', instance });
      return instance;
    },
    [state.instances, state.activeId],
  );

  const deleteInstance = useCallback((id: string) => dispatch({ type: 'delete', id }), []);
  const renameInstance = useCallback((id: string, name: string) => dispatch({ type: 'rename', id, name }), []);
  const switchInstance = useCallback((id: string) => dispatch({ type: 'switch', id }), []);

  return {
    instances: state.instances,
    activeId,
    activeInstance,
    poster,
    update,
    undo,
    redo,
    reset,
    canUndo: (activeHistory?.past.length ?? 0) > 0,
    canRedo: (activeHistory?.future.length ?? 0) > 0,
    addInstance,
    duplicateInstance,
    deleteInstance,
    renameInstance,
    switchInstance,
  };
}

/* ------------------------------------------------------------------ */
/*  Workspace autosave                                                 */
/* ------------------------------------------------------------------ */

export function useAutoSave(instances: PosterInstance[], activeId: string) {
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [saveError, setSaveError] = useState(false);
  const firstRun = useRef(true);

  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    setSaveError(false);
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 2, activeId, instances }));
        // The new save is safe; drop copies left under the previous app name to free space.
        for (const key of LEGACY_KEYS) window.localStorage.removeItem(key);
        setSavedAt(Date.now());
      } catch {
        setSaveError(true);
      }
    }, 450);
    return () => window.clearTimeout(timer);
  }, [instances, activeId]);

  return { savedAt, saveError };
}

/* ------------------------------------------------------------------ */
/*  Small UI hooks                                                     */
/* ------------------------------------------------------------------ */

export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const listener = () => setMatches(mq.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, [query]);
  return matches;
}

export function useElementSize<T extends HTMLElement>(dep?: unknown) {
  const ref = useRef<T | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) {
      setSize({ width: 0, height: 0 });
      return;
    }
    const apply = (width: number, height: number) => {
      setSize((previous) =>
        Math.abs(previous.width - width) < 0.5 && Math.abs(previous.height - height) < 0.5
          ? previous
          : { width, height },
      );
    };
    apply(el.clientWidth, el.clientHeight);
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      apply(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(el);
    return () => observer.disconnect();
    // `dep` lets callers re-attach when a measured element mounts conditionally.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dep]);
  return useMemo(() => ({ ref, size }), [size]);
}
