import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import {
  ARTBOARDS,
  BODY_FONTS,
  BORDERS,
  DEFAULT_RECIPIENTS,
  DEFAULT_SIGNOFFS,
  DEFAULT_STATE,
  DEFAULT_TEXT_ORDER,
  DEFAULT_TEXT_SIZES,
  DISPLAY_FONTS,
  LAYOUTS,
  MAX_RECIPIENTS,
  MAX_SIGNOFFS,
  MOTIONS,
  PATTERNS,
  TEMPLATES,
  DEFAULT_DECORATION,
  normalizeDecoration,
  splitHonorificTitle,
  TEXT_ROLE_OPTIONS,
  type BrandKit,
  type BorderId,
  type MotionId,
  type PatternId,
  type PosterState,
  type Recipient,
  type SignOff,
  type TextOrderId,
  type TextRole,
} from '../data/presets';
import { isDesktop } from '../platform';
import {
  LEGACY_WORKSPACE_KEYS,
  WORKSPACE_STORAGE_KEY,
  clearLocalStorageCopies,
  loadWorkspaceFromDb,
  requestPersistentStorage,
  saveWorkspaceToDb,
} from '../lib/workspaceStore';

const STORAGE_KEY = WORKSPACE_STORAGE_KEY;
const LEGACY_KEYS = LEGACY_WORKSPACE_KEYS;
const MAX_HISTORY = 50;
const COALESCE_MS = 700;
export const MAX_INSTANCES = 24;
const BACKUP_VERSION = 7;
const MAX_BRAND_KITS = 24;

export interface WorkspaceBackup {
  app: 'chounpor';
  version: number;
  exportedAt: string;
  activeId: string;
  instances: PosterInstance[];
  brandKits?: BrandKit[];
  signoffs?: SignOff[];
  recipients?: Recipient[];
}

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
  brandKits: BrandKit[];
  signoffs: SignOff[];
  recipients: Recipient[];
}

type Action =
  | { type: 'set'; patch: Partial<PosterState>; key?: string; coalesce?: boolean }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'reset' }
  | { type: 'add'; instance: PosterInstance }
  | { type: 'addMany'; instances: PosterInstance[] }
  | { type: 'hydrate'; workspace: WorkspaceState }
  | { type: 'delete'; id: string }
  | { type: 'deleteMany'; ids: string[] }
  | { type: 'rename'; id: string; name: string }
  | { type: 'switch'; id: string }
  | { type: 'saveBrandKit'; kit: BrandKit }
  | { type: 'renameBrandKit'; id: string; name: string }
  | { type: 'deleteBrandKit'; id: string }
  | { type: 'addBrandKits'; kits: BrandKit[] }
  | { type: 'addSignoff'; signoff: SignOff }
  | { type: 'updateSignoff'; id: string; patch: Partial<Pick<SignOff, 'label' | 'text'>> }
  | { type: 'deleteSignoff'; id: string }
  | { type: 'addSignoffs'; signoffs: SignOff[] }
  | { type: 'addRecipient'; recipient: Recipient }
  | { type: 'updateRecipient'; id: string; patch: Partial<Pick<Recipient, 'label' | 'photo' | 'title' | 'name' | 'role'>> }
  | { type: 'deleteRecipient'; id: string }
  | { type: 'addRecipients'; recipients: Recipient[] };

/* ------------------------------------------------------------------ */
/*  Sanitising + persistence                                           */
/* ------------------------------------------------------------------ */

function clampNumber(value: unknown, min: number, max: number, fallback: number) {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

const ROLE_IDS: TextRole[] = TEXT_ROLE_OPTIONS.map((role) => role.id);
const LEGACY_ROLE_MAP: Record<string, TextOrderId> = {
  kicker: 'opening',
  opening: 'opening',
  headline: 'headline',
  salutation: 'address',
  address: 'address',
  name: 'name',
  role: 'role',
  message: 'message',
  footer: 'footer',
};

function sanitizeTextOrder(raw: unknown): TextOrderId[] {
  const order: TextOrderId[] = [];
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item !== 'string') continue;
      const mapped = LEGACY_ROLE_MAP[item];
      if (mapped && !order.includes(mapped)) order.push(mapped);
    }
  }
  for (const role of DEFAULT_TEXT_ORDER) {
    if (order.includes(role)) continue;
    const defaultIndex = DEFAULT_TEXT_ORDER.indexOf(role);
    const insertAt = order.findIndex((existing) => DEFAULT_TEXT_ORDER.indexOf(existing) > defaultIndex);
    if (insertAt >= 0) order.splice(insertAt, 0, role);
    else order.push(role);
  }
  return order;
}

function sanitizeSignOffs(raw: unknown): SignOff[] {
  const signoffs: SignOff[] = [];
  if (!Array.isArray(raw)) return signoffs;
  const usedIds = new Set<string>();
  raw.slice(0, MAX_SIGNOFFS).forEach((entry, index) => {
    if (!entry || typeof entry !== 'object') return;
    const item = entry as Partial<SignOff>;
    let id = typeof item.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 80) : `signoff-${index + 1}`;
    while (usedIds.has(id)) id = `${id}-${index + 1}`;
    usedIds.add(id);
    signoffs.push({
      id,
      label: typeof item.label === 'string' ? item.label.slice(0, 60) : '',
      text: typeof item.text === 'string' ? item.text : '',
    });
  });
  return signoffs;
}

/** Collects existing poster footers (and legacy per-poster sign-offs) into the app-wide library. */
function deriveSignOffsFromRawInstances(rawInstances: unknown[]): SignOff[] {
  const signoffs: SignOff[] = [];
  const seenTexts = new Set<string>();
  const add = (label: string, text: string) => {
    if (!text.trim() || seenTexts.has(text) || signoffs.length >= MAX_SIGNOFFS) return;
    seenTexts.add(text);
    signoffs.push({ id: `signoff-${signoffs.length + 1}`, label: label.slice(0, 60), text });
  };
  for (const entry of rawInstances) {
    if (!entry || typeof entry !== 'object') continue;
    const poster = (entry as { poster?: unknown }).poster;
    if (!poster || typeof poster !== 'object') continue;
    const value = poster as { signoffs?: unknown; footer?: unknown };
    if (Array.isArray(value.signoffs)) {
      for (const item of value.signoffs) {
        if (!item || typeof item !== 'object') continue;
        const signoff = item as Partial<SignOff>;
        add(typeof signoff.label === 'string' ? signoff.label : '', typeof signoff.text === 'string' ? signoff.text : '');
      }
    }
    if (typeof value.footer === 'string') add('', value.footer);
    if (signoffs.length >= MAX_SIGNOFFS) break;
  }
  return signoffs;
}

function sanitizeRecipients(raw: unknown): Recipient[] {
  const recipients: Recipient[] = [];
  if (!Array.isArray(raw)) return recipients;
  const usedIds = new Set<string>();
  raw.slice(0, MAX_RECIPIENTS).forEach((entry, index) => {
    if (!entry || typeof entry !== 'object') return;
    const item = entry as Partial<Recipient>;
    let id = typeof item.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 80) : `recipient-${index + 1}`;
    while (usedIds.has(id)) id = `${id}-${index + 1}`;
    usedIds.add(id);
    const { title, name } = splitHonorificTitle(item.title, item.name);
    recipients.push({
      id,
      label: typeof item.label === 'string' ? item.label.slice(0, 60) : '',
      photo: typeof item.photo === 'string' && item.photo ? item.photo : null,
      title,
      name,
      role: typeof item.role === 'string' ? item.role : '',
    });
  });
  return recipients;
}

/** Collects distinct recipient blocks from existing posters into the app-wide library. */
function deriveRecipientsFromRawInstances(rawInstances: unknown[]): Recipient[] {
  const recipients: Recipient[] = [];
  const seen = new Set<string>();
  for (const entry of rawInstances) {
    if (!entry || typeof entry !== 'object') continue;
    const poster = (entry as { poster?: unknown }).poster;
    if (!poster || typeof poster !== 'object') continue;
    const value = poster as { photo?: unknown; title?: unknown; name?: unknown; role?: unknown };
    const photo = typeof value.photo === 'string' && value.photo ? value.photo : null;
    const { title, name } = splitHonorificTitle(value.title, value.name);
    const role = typeof value.role === 'string' ? value.role : '';
    if (!name.trim() && !title.trim() && !role.trim()) continue;
    const key = `${photo ?? ''}\u0000${title}\u0000${name}\u0000${role}`;
    if (seen.has(key)) continue;
    seen.add(key);
    recipients.push({
      id: `recipient-${recipients.length + 1}`,
      label: '',
      photo,
      title,
      name,
      role,
    });
    if (recipients.length >= MAX_RECIPIENTS) break;
  }
  return recipients;
}

function sanitizePoster(raw: unknown): PosterState {
  if (!raw || typeof raw !== 'object') return DEFAULT_STATE;
  const value = { ...(raw as Partial<PosterState>) } as Partial<PosterState> & {
    /** v2 saved the palette id as `template`; an earlier refactor draft used `theme`. */
    theme?: unknown;
    /** Earlier refactor draft used `blockScale` before the semantic `textSizes` model. */
    blockScale?: Record<string, unknown>;
  };
  const templateId = typeof value.template === 'string' && Object.hasOwn(TEMPLATES, value.template)
    ? value.template
    : typeof value.theme === 'string' && Object.hasOwn(TEMPLATES, value.theme)
      ? value.theme
      : 'azure';
  const template = templateId as PosterState['template'];
  const displayFont = DISPLAY_FONTS.some((font) => font.id === value.displayFont)
    ? (value.displayFont as PosterState['displayFont'])
    : 'moul';
  const bodyFont = BODY_FONTS.some((font) => font.id === value.bodyFont)
    ? (value.bodyFont as PosterState['bodyFont'])
    : 'noto-serif';
  const photoZoom = clampNumber(value.photoZoom, 1, 2.4, 1.08);
  const maxPan = Math.max(0, (photoZoom - 1) * 45);
  const rawSizes: Partial<Record<TextRole, unknown>> =
    value.textSizes && typeof value.textSizes === 'object'
      ? (value.textSizes as Partial<Record<TextRole, unknown>>)
      : value.blockScale && typeof value.blockScale === 'object'
        ? {
            opening: value.blockScale.kicker,
            headline: value.blockScale.headline,
            address: 1,
            name: value.blockScale.name,
            role: value.blockScale.role,
            message: value.blockScale.message,
            footer: value.blockScale.footer,
          }
        : {};
  const textSizes = { ...DEFAULT_TEXT_SIZES };
  for (const { id } of TEXT_ROLE_OPTIONS) {
    textSizes[id] = Math.round(clampNumber(rawSizes[id], 0.6, 1.6, DEFAULT_TEXT_SIZES[id]) * 20) / 20;
  }
  const pattern = typeof value.pattern === 'string' && Object.hasOwn(PATTERNS, value.pattern)
    ? (value.pattern as PatternId)
    : TEMPLATES[template].pattern;
  const { border, ...decorationSettings } = normalizeDecoration(value);
  if ((raw as { border?: unknown }).border === undefined && (raw as { ornament?: unknown }).ornament === undefined) {
    Object.assign(decorationSettings, {
      ornament: 'none',
      borderInset: null,
      borderInsetX: null,
      borderInsetY: null,
      borderGap: null,
      ornamentMargin: null,
      ornamentMarginX: null,
      ornamentMarginY: null,
    });
  }
  const format = typeof value.format === 'string' && Object.hasOwn(ARTBOARDS, value.format)
    ? (value.format as PosterState['format'])
    : 'print';
  const motion = typeof value.motion === 'string' && Object.hasOwn(MOTIONS, value.motion)
    ? (value.motion as MotionId)
    : DEFAULT_STATE.motion;
  const honoree = splitHonorificTitle(
    typeof value.title === 'string' ? value.title : value.name === undefined ? DEFAULT_STATE.title : undefined,
    typeof value.name === 'string' ? value.name : DEFAULT_STATE.name,
  );
  return {
    template,
    layout: value.layout && Object.hasOwn(LAYOUTS, value.layout) ? value.layout : TEMPLATES[template].layout,
    format,
    motion,
    motionSpeed: clampNumber(value.motionSpeed, 0.75, 1.5, 1),
    pattern,
    patternStrength: clampNumber(value.patternStrength, 0, 1, 1),
    border,
    ...decorationSettings,
    displayFont,
    bodyFont,
    kicker: typeof value.kicker === 'string' ? value.kicker : DEFAULT_STATE.kicker,
    headline: typeof value.headline === 'string' ? value.headline : DEFAULT_STATE.headline,
    salutation: typeof value.salutation === 'string' ? value.salutation : DEFAULT_STATE.salutation,
    title: honoree.title,
    name: honoree.name,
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
    textOrder: sanitizeTextOrder(value.textOrder),
    blockGap: clampNumber(value.blockGap, 0, 48, DEFAULT_STATE.blockGap),
    recipientGap: clampNumber(value.recipientGap, 0, 32, DEFAULT_STATE.recipientGap),
    lineHeight: clampNumber(value.lineHeight, 1.5, 2.2, 1.75),
    shadowStrength: clampNumber(value.shadowStrength, 0, 1, DEFAULT_STATE.shadowStrength),
    textShadow: typeof value.textShadow === 'boolean' ? value.textShadow : DEFAULT_STATE.textShadow,
  };
}

function sanitizeBrandKit(raw: unknown, index = 0): BrandKit | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as Partial<BrandKit>;
  const templateId = typeof value.template === 'string' && Object.hasOwn(TEMPLATES, value.template)
    ? (value.template as BrandKit['template'])
    : 'azure';
  const displayFont = DISPLAY_FONTS.some((font) => font.id === value.displayFont)
    ? (value.displayFont as BrandKit['displayFont'])
    : 'moul';
  const bodyFont = BODY_FONTS.some((font) => font.id === value.bodyFont)
    ? (value.bodyFont as BrandKit['bodyFont'])
    : 'noto-serif';
  const pattern = typeof value.pattern === 'string' && Object.hasOwn(PATTERNS, value.pattern)
    ? (value.pattern as BrandKit['pattern'])
    : TEMPLATES[templateId].pattern;
  const decoration = normalizeDecoration(value);
  return {
    id: typeof value.id === 'string' && value.id ? value.id : makeId(),
    name: sanitizeName(value.name, `Brand kit ${index + 1}`),
    logo: typeof value.logo === 'string' && value.logo ? value.logo : null,
    showLogo: typeof value.showLogo === 'boolean' ? value.showLogo : true,
    template: templateId,
    pattern,
    patternStrength: clampNumber(value.patternStrength, 0, 1, 1),
    ...decoration,
    displayFont,
    bodyFont,
    footer: typeof value.footer === 'string' ? value.footer : '',
  };
}

function shallowEqual(a: PosterState, b: PosterState) {
  const keys = Object.keys(a) as (keyof PosterState)[];
  return keys.every((key) => {
    if (key === 'textSizes') {
      return ROLE_IDS.every((role) => a.textSizes[role] === b.textSizes[role]);
    }
    if (key === 'textOrder') {
      return a.textOrder.length === b.textOrder.length && a.textOrder.every((id, index) => id === b.textOrder[index]);
    }
    return a[key] === b[key];
  });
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

function sanitizeBrandKits(raw: unknown): BrandKit[] {
  if (!Array.isArray(raw)) return [];
  const usedIds = new Set<string>();
  const usedNames = new Set<string>();
  const kits: BrandKit[] = [];
  raw.slice(0, MAX_BRAND_KITS).forEach((entry, index) => {
    const kit = sanitizeBrandKit(entry, index);
    if (!kit) return;
    if (usedIds.has(kit.id)) kit.id = makeId();
    usedIds.add(kit.id);
    let name = kit.name;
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
    kits.push({ ...kit, name });
  });
  return kits;
}

function sanitizeWorkspace(raw: unknown): WorkspaceState | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as {
    instances?: unknown;
    activeId?: unknown;
    brandKits?: unknown;
    signoffs?: unknown;
    recipients?: unknown;
  };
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
  const signoffs = Array.isArray(value.signoffs)
    ? sanitizeSignOffs(value.signoffs)
    : (() => {
        const derived = deriveSignOffsFromRawInstances(value.instances);
        return derived.length > 0 ? derived : DEFAULT_SIGNOFFS.map((item) => ({ ...item }));
      })();
  const recipients = Array.isArray(value.recipients)
    ? sanitizeRecipients(value.recipients)
    : (() => {
        const derived = deriveRecipientsFromRawInstances(value.instances);
        return derived.length > 0 ? derived : DEFAULT_RECIPIENTS.map((item) => ({ ...item }));
      })();
  return {
    instances,
    activeId,
    histories: {},
    brandKits: sanitizeBrandKits(value.brandKits),
    signoffs,
    recipients,
  };
}

function createFreshWorkspace(): WorkspaceState {
  const first: PosterInstance = { id: makeId(), name: 'Poster 1', poster: DEFAULT_STATE };
  return {
    instances: [first],
    activeId: first.id,
    histories: {},
    brandKits: [],
    signoffs: DEFAULT_SIGNOFFS.map((item) => ({ ...item })),
    recipients: DEFAULT_RECIPIENTS.map((item) => ({ ...item })),
  };
}

function loadWorkspace(): WorkspaceState {
  // Desktop keeps its workspace in SQLite only; it starts with a fresh
  // in-memory workspace until the main process hydrates it.
  if (isDesktop) return createFreshWorkspace();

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
      const poster = sanitizePoster(raw);
      const first: PosterInstance = {
        id: makeId(),
        name: 'Poster 1',
        poster,
      };
      const signoffs = poster.footer.trim()
        ? [{ id: 'signoff-1', label: '', text: poster.footer }]
        : DEFAULT_SIGNOFFS.map((item) => ({ ...item }));
      const recipients = poster.title.trim() || poster.name.trim() || poster.role.trim()
        ? [{
            id: 'recipient-1',
            label: '',
            photo: poster.photo,
            title: poster.title,
            name: poster.name,
            role: poster.role,
          }]
        : DEFAULT_RECIPIENTS.map((item) => ({ ...item }));
      return { instances: [first], activeId: first.id, histories: {}, brandKits: [], signoffs, recipients };
    } catch {
      // ignore a broken legacy save and try the next one
    }
  }

  return createFreshWorkspace();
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
        brandKits: state.brandKits,
        signoffs: state.signoffs,
        recipients: state.recipients,
      };
    }

    case 'addMany': {
      const room = MAX_INSTANCES - state.instances.length;
      if (room <= 0) return state;
      const existingIds = new Set(state.instances.map((instance) => instance.id));
      const incoming = action.instances
        .filter((instance) => !existingIds.has(instance.id))
        .slice(0, room);
      if (incoming.length === 0) return state;
      const histories = { ...state.histories };
      for (const instance of incoming) histories[instance.id] = emptyHistory();
      return {
        instances: [...state.instances, ...incoming],
        activeId: incoming[0].id,
        histories,
        brandKits: state.brandKits,
        signoffs: state.signoffs,
        recipients: state.recipients,
      };
    }

    case 'hydrate': {
      return action.workspace;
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
      return {
        instances: remaining,
        activeId,
        histories,
        brandKits: state.brandKits,
        signoffs: state.signoffs,
        recipients: state.recipients,
      };
    }

    case 'deleteMany': {
      const ids = new Set(action.ids);
      if (ids.size === 0) return state;
      const firstDeletedIndex = state.instances.findIndex((instance) => ids.has(instance.id));
      if (firstDeletedIndex < 0) return state;
      const remaining = state.instances.filter((instance) => !ids.has(instance.id));
      if (remaining.length === 0) return state;
      const histories = { ...state.histories };
      for (const id of ids) delete histories[id];
      const activeId = ids.has(state.activeId)
        ? (remaining[Math.min(firstDeletedIndex, remaining.length - 1)] ?? remaining[0]).id
        : state.activeId;
      return {
        instances: remaining,
        activeId,
        histories,
        brandKits: state.brandKits,
        signoffs: state.signoffs,
        recipients: state.recipients,
      };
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

    case 'saveBrandKit': {
      if (state.brandKits.length >= MAX_BRAND_KITS) return state;
      const kits = state.brandKits.some((kit) => kit.id === action.kit.id)
        ? state.brandKits.map((kit) => (kit.id === action.kit.id ? action.kit : kit))
        : [...state.brandKits, action.kit];
      return { ...state, brandKits: kits };
    }

    case 'renameBrandKit': {
      const name = sanitizeName(action.name, '');
      if (!name) return state;
      return {
        ...state,
        brandKits: state.brandKits.map((kit) => (kit.id === action.id ? { ...kit, name } : kit)),
      };
    }

    case 'deleteBrandKit': {
      return { ...state, brandKits: state.brandKits.filter((kit) => kit.id !== action.id) };
    }

    case 'addBrandKits': {
      const room = MAX_BRAND_KITS - state.brandKits.length;
      if (room <= 0) return state;
      const incoming = action.kits.slice(0, room);
      if (incoming.length === 0) return state;
      return { ...state, brandKits: [...state.brandKits, ...incoming] };
    }

    case 'addSignoff': {
      if (state.signoffs.length >= MAX_SIGNOFFS) return state;
      if (state.signoffs.some((item) => item.id === action.signoff.id)) return state;
      return {
        ...state,
        signoffs: [
          ...state.signoffs,
          {
            id: action.signoff.id,
            label: action.signoff.label.slice(0, 60),
            text: action.signoff.text,
          },
        ],
      };
    }

    case 'updateSignoff': {
      let changed = false;
      const signoffs = state.signoffs.map((item) => {
        if (item.id !== action.id) return item;
        const label = action.patch.label !== undefined ? action.patch.label.slice(0, 60) : item.label;
        const text = action.patch.text !== undefined ? action.patch.text : item.text;
        if (label === item.label && text === item.text) return item;
        changed = true;
        return { ...item, label, text };
      });
      return changed ? { ...state, signoffs } : state;
    }

    case 'deleteSignoff': {
      if (!state.signoffs.some((item) => item.id === action.id)) return state;
      return { ...state, signoffs: state.signoffs.filter((item) => item.id !== action.id) };
    }

    case 'addSignoffs': {
      const room = MAX_SIGNOFFS - state.signoffs.length;
      if (room <= 0) return state;
      const existingIds = new Set(state.signoffs.map((item) => item.id));
      const incoming = action.signoffs.filter((item) => !existingIds.has(item.id)).slice(0, room);
      if (incoming.length === 0) return state;
      return { ...state, signoffs: [...state.signoffs, ...incoming] };
    }

    case 'addRecipient': {
      if (state.recipients.length >= MAX_RECIPIENTS) return state;
      if (state.recipients.some((item) => item.id === action.recipient.id)) return state;
      return {
        ...state,
        recipients: [
          ...state.recipients,
          {
            id: action.recipient.id,
            label: action.recipient.label.slice(0, 60),
            photo: action.recipient.photo,
            title: action.recipient.title,
            name: action.recipient.name,
            role: action.recipient.role,
          },
        ],
      };
    }

    case 'updateRecipient': {
      let changed = false;
      const recipients = state.recipients.map((item) => {
        if (item.id !== action.id) return item;
        const label = action.patch.label !== undefined ? action.patch.label.slice(0, 60) : item.label;
        const photo = action.patch.photo !== undefined ? action.patch.photo : item.photo;
        const title = action.patch.title !== undefined ? action.patch.title : item.title;
        const name = action.patch.name !== undefined ? action.patch.name : item.name;
        const role = action.patch.role !== undefined ? action.patch.role : item.role;
        if (
          label === item.label &&
          photo === item.photo &&
          title === item.title &&
          name === item.name &&
          role === item.role
        ) {
          return item;
        }
        changed = true;
        return { ...item, label, photo, title, name, role };
      });
      return changed ? { ...state, recipients } : state;
    }

    case 'deleteRecipient': {
      if (!state.recipients.some((item) => item.id === action.id)) return state;
      return { ...state, recipients: state.recipients.filter((item) => item.id !== action.id) };
    }

    case 'addRecipients': {
      const room = MAX_RECIPIENTS - state.recipients.length;
      if (room <= 0) return state;
      const existingIds = new Set(state.recipients.map((item) => item.id));
      const incoming = action.recipients.filter((item) => !existingIds.has(item.id)).slice(0, room);
      if (incoming.length === 0) return state;
      return { ...state, recipients: [...state.recipients, ...incoming] };
    }

    default:
      return state;
  }
}

/* ------------------------------------------------------------------ */
/*  Backup helpers                                                     */
/* ------------------------------------------------------------------ */

export function createWorkspaceBackup(
  instances: PosterInstance[],
  activeId: string,
  brandKits: BrandKit[] = [],
  signoffs: SignOff[] = [],
  recipients: Recipient[] = [],
): WorkspaceBackup {
  return {
    app: 'chounpor',
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    activeId,
    instances,
    brandKits,
    signoffs,
    recipients,
  };
}

/** Parses a project backup file, tolerating older `{ instances }` saves. */
export function parseWorkspaceBackup(
  raw: unknown,
): {
  instances: PosterInstance[];
  activeId?: string;
  brandKits: BrandKit[];
  signoffs: SignOff[];
  recipients: Recipient[];
} | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const value = raw as {
    instances?: unknown;
    activeId?: unknown;
    brandKits?: unknown;
    signoffs?: unknown;
    recipients?: unknown;
  };
  if (!Array.isArray(value.instances)) return null;
  const workspace = sanitizeWorkspace(value);
  if (!workspace) return null;
  return {
    instances: workspace.instances,
    activeId: workspace.activeId,
    brandKits: workspace.brandKits,
    signoffs: workspace.signoffs,
    recipients: workspace.recipients,
  };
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
  const [hydrated, setHydrated] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Adopt the stored copy when present. On first run after upgrading from
  // localStorage, copy the existing workspace into persistence and free the
  // old (small) localStorage quota. On desktop this migrates IndexedDB to SQLite.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const stored = await loadWorkspaceFromDb();
        if (cancelled) return;
        const parsed = stored ? sanitizeWorkspace(stored) : null;
        if (parsed) {
          dispatch({ type: 'hydrate', workspace: parsed });
        } else {
          const current = stateRef.current;
          try {
            await saveWorkspaceToDb({
              version: BACKUP_VERSION,
              activeId: current.activeId,
              instances: current.instances,
              brandKits: current.brandKits,
              signoffs: current.signoffs,
              recipients: current.recipients,
              savedAt: Date.now(),
            });
            if (!isDesktop) clearLocalStorageCopies();
            void requestPersistentStorage();
          } catch {
            // Persistent storage unavailable; web builds fall back to localStorage.
          }
        }
      } catch {
        // Storage unavailable or blocked; keep the in-memory workspace.
      } finally {
        if (!cancelled) setHydrated(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const update = useCallback((patch: Partial<PosterState>, key?: string, coalesce = false) => {
    dispatch({ type: 'set', patch, key, coalesce });
  }, []);

  const undo = useCallback(() => dispatch({ type: 'undo' }), []);
  const redo = useCallback(() => dispatch({ type: 'redo' }), []);
  const reset = useCallback(() => dispatch({ type: 'reset' }), []);

  const addInstance = useCallback(
    (seed?: Partial<PosterState>, name?: string) => {
      if (state.instances.length >= MAX_INSTANCES) return null;
      const instance: PosterInstance = {
        id: makeId(),
        name: sanitizeName(name, '') || nextPosterName(state.instances),
        poster: sanitizePoster({ ...DEFAULT_STATE, ...seed }),
      };
      dispatch({ type: 'add', instance });
      return instance;
    },
    [state.instances],
  );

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

  const duplicateInstances = useCallback(
    (ids: string[]): { created: PosterInstance[]; skipped: number } => {
      const requestedIds = [...new Set(ids)];
      const sources = requestedIds
        .map((id) => state.instances.find((instance) => instance.id === id))
        .filter((instance): instance is PosterInstance => Boolean(instance));
      const room = Math.max(0, MAX_INSTANCES - state.instances.length);
      const usedInstances = [...state.instances];
      const created: PosterInstance[] = [];

      for (const source of sources) {
        if (created.length >= room) break;
        const instance: PosterInstance = {
          id: makeId(),
          name: nextCopyName(usedInstances, source.name),
          poster: sanitizePoster(source.poster),
        };
        created.push(instance);
        usedInstances.push(instance);
      }

      if (created.length > 0) dispatch({ type: 'addMany', instances: created });
      return { created, skipped: Math.max(0, sources.length - created.length) };
    },
    [state.instances],
  );

  const deleteInstance = useCallback((id: string) => dispatch({ type: 'delete', id }), []);
  const deleteInstances = useCallback((ids: string[]) => dispatch({ type: 'deleteMany', ids }), []);
  const renameInstance = useCallback((id: string, name: string) => dispatch({ type: 'rename', id, name }), []);
  const switchInstance = useCallback((id: string) => dispatch({ type: 'switch', id }), []);

  const importWorkspace = useCallback(
    (raw: unknown): { added: number; skipped: number; kitsAdded: number; signoffsAdded: number; recipientsAdded: number; invalid?: boolean } => {
      const parsed = parseWorkspaceBackup(raw);
      if (!parsed) return { added: 0, skipped: 0, kitsAdded: 0, signoffsAdded: 0, recipientsAdded: 0, invalid: true };
      const room = MAX_INSTANCES - state.instances.length;
      const usedNames = new Set(state.instances.map((instance) => instance.name));
      const usedIds = new Set(state.instances.map((instance) => instance.id));
      const incoming: PosterInstance[] = [];

      if (room > 0) {
        for (const item of parsed.instances) {
          if (incoming.length >= room) break;
          let id = makeId();
          while (usedIds.has(id)) id = makeId();
          usedIds.add(id);

          let name = sanitizeName(item.name, `Poster ${state.instances.length + incoming.length + 1}`);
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
          incoming.push({ id, name, poster: sanitizePoster(item.poster) });
        }
      }

      const kitRoom = MAX_BRAND_KITS - state.brandKits.length;
      const kitNames = new Set(state.brandKits.map((kit) => kit.name));
      const kitIds = new Set(state.brandKits.map((kit) => kit.id));
      const incomingKits: BrandKit[] = [];
      if (kitRoom > 0) {
        for (const kit of parsed.brandKits) {
          if (incomingKits.length >= kitRoom) break;
          let id = makeId();
          while (kitIds.has(id)) id = makeId();
          kitIds.add(id);
          let name = kit.name;
          if (kitNames.has(name)) {
            const stem = name.slice(0, 48);
            let suffix = 2;
            let candidate = `${stem} ${suffix}`;
            while (kitNames.has(candidate)) {
              suffix += 1;
              candidate = `${stem} ${suffix}`;
            }
            name = candidate;
          }
          kitNames.add(name);
          incomingKits.push({ ...kit, id, name });
        }
      }

      const signoffRoom = MAX_SIGNOFFS - state.signoffs.length;
      const signoffKeys = new Set(state.signoffs.map((item) => `${item.label}\u0000${item.text}`));
      const signoffIds = new Set(state.signoffs.map((item) => item.id));
      const incomingSignoffs: SignOff[] = [];
      if (signoffRoom > 0) {
        for (const signoff of parsed.signoffs) {
          if (incomingSignoffs.length >= signoffRoom) break;
          const key = `${signoff.label}\u0000${signoff.text}`;
          if (signoffKeys.has(key)) continue;
          let id = makeId();
          while (signoffIds.has(id)) id = makeId();
          signoffIds.add(id);
          signoffKeys.add(key);
          incomingSignoffs.push({ ...signoff, id });
        }
      }

      const recipientRoom = MAX_RECIPIENTS - state.recipients.length;
      const recipientKeys = new Set(
        state.recipients.map((item) => `${item.photo ?? ''}\u0000${item.title}\u0000${item.name}\u0000${item.role}`),
      );
      const recipientIds = new Set(state.recipients.map((item) => item.id));
      const incomingRecipients: Recipient[] = [];
      if (recipientRoom > 0) {
        for (const recipient of parsed.recipients) {
          if (incomingRecipients.length >= recipientRoom) break;
          const key = `${recipient.photo ?? ''}\u0000${recipient.title}\u0000${recipient.name}\u0000${recipient.role}`;
          if (recipientKeys.has(key)) continue;
          let id = makeId();
          while (recipientIds.has(id)) id = makeId();
          recipientIds.add(id);
          recipientKeys.add(key);
          incomingRecipients.push({ ...recipient, id });
        }
      }

      if (incoming.length > 0) dispatch({ type: 'addMany', instances: incoming });
      if (incomingKits.length > 0) dispatch({ type: 'addBrandKits', kits: incomingKits });
      if (incomingSignoffs.length > 0) dispatch({ type: 'addSignoffs', signoffs: incomingSignoffs });
      if (incomingRecipients.length > 0) dispatch({ type: 'addRecipients', recipients: incomingRecipients });
      return {
        added: incoming.length,
        skipped: parsed.instances.length - incoming.length,
        kitsAdded: incomingKits.length,
        signoffsAdded: incomingSignoffs.length,
        recipientsAdded: incomingRecipients.length,
      };
    },
    [state.instances, state.brandKits, state.signoffs, state.recipients],
  );

  const saveBrandKit = useCallback(
    (name: string): BrandKit | null => {
      if (state.brandKits.length >= MAX_BRAND_KITS) return null;
      const current = state.instances.find((instance) => instance.id === state.activeId) ?? state.instances[0];
      const source = current.poster;
      const kit: BrandKit = {
        id: makeId(),
        name: sanitizeName(name, `Brand kit ${state.brandKits.length + 1}`),
        logo: source.logo,
        showLogo: source.showLogo,
        template: source.template,
        pattern: source.pattern,
        patternStrength: source.patternStrength,
        border: source.border,
        ornament: source.ornament,
        borderInset: source.borderInset,
        borderInsetX: source.borderInsetX,
        borderInsetY: source.borderInsetY,
        borderGap: source.borderGap,
        borderWidth: source.borderWidth,
        borderOpacity: source.borderOpacity,
        ornamentSize: source.ornamentSize,
        ornamentMargin: source.ornamentMargin,
        ornamentMarginX: source.ornamentMarginX,
        ornamentMarginY: source.ornamentMarginY,
        ornamentOpacity: source.ornamentOpacity,
        ornamentPlacement: source.ornamentPlacement,
        contentPaddingX: source.contentPaddingX,
        contentPaddingY: source.contentPaddingY,
        displayFont: source.displayFont,
        bodyFont: source.bodyFont,
        footer: source.footer,
      };
      dispatch({ type: 'saveBrandKit', kit });
      return kit;
    },
    [state.instances, state.activeId, state.brandKits.length],
  );

  const deleteBrandKit = useCallback((id: string) => dispatch({ type: 'deleteBrandKit', id }), []);
  const renameBrandKit = useCallback((id: string, name: string) => dispatch({ type: 'renameBrandKit', id, name }), []);

  const addSignoff = useCallback(
    (label = '', text = ''): SignOff | null => {
      if (state.signoffs.length >= MAX_SIGNOFFS) return null;
      const signoff: SignOff = { id: makeId(), label: label.slice(0, 60), text };
      dispatch({ type: 'addSignoff', signoff });
      return signoff;
    },
    [state.signoffs.length],
  );

  const updateSignoff = useCallback(
    (id: string, patch: Partial<Pick<SignOff, 'label' | 'text'>>) => {
      dispatch({ type: 'updateSignoff', id, patch });
    },
    [],
  );

  const deleteSignoff = useCallback((id: string) => dispatch({ type: 'deleteSignoff', id }), []);

  const addRecipient = useCallback(
    (label = '', photo: string | null = null, title = '', name = '', role = ''): Recipient | null => {
      if (state.recipients.length >= MAX_RECIPIENTS) return null;
      const recipient: Recipient = { id: makeId(), label: label.slice(0, 60), photo, title, name, role };
      dispatch({ type: 'addRecipient', recipient });
      return recipient;
    },
    [state.recipients.length],
  );

  const updateRecipient = useCallback(
    (
      id: string,
      patch: Partial<Pick<Recipient, 'label' | 'photo' | 'title' | 'name' | 'role'>>,
    ) => {
      dispatch({ type: 'updateRecipient', id, patch });
    },
    [],
  );

  const deleteRecipient = useCallback((id: string) => dispatch({ type: 'deleteRecipient', id }), []);

  return {
    instances: state.instances,
    brandKits: state.brandKits,
    signoffs: state.signoffs,
    recipients: state.recipients,
    activeId,
    activeInstance,
    poster,
    hydrated,
    update,
    undo,
    redo,
    reset,
    canUndo: (activeHistory?.past.length ?? 0) > 0,
    canRedo: (activeHistory?.future.length ?? 0) > 0,
    addInstance,
    duplicateInstance,
    duplicateInstances,
    deleteInstance,
    deleteInstances,
    renameInstance,
    switchInstance,
    importWorkspace,
    saveBrandKit,
    deleteBrandKit,
    renameBrandKit,
    addSignoff,
    updateSignoff,
    deleteSignoff,
    addRecipient,
    updateRecipient,
    deleteRecipient,
  };
}

/* ------------------------------------------------------------------ */
/*  Workspace autosave                                                 */
/* ------------------------------------------------------------------ */

export function useAutoSave(
  instances: PosterInstance[],
  activeId: string,
  brandKits: BrandKit[],
  signoffs: SignOff[],
  recipients: Recipient[],
  hydrated: boolean,
) {
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [saveError, setSaveError] = useState(false);
  const [saving, setSaving] = useState(false);
  const firstRun = useRef(true);

  useEffect(() => {
    if (!hydrated) return;
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    setSaveError(false);
    setSaving(true);
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void (async () => {
        const savedAt = Date.now();
        const payload = { version: BACKUP_VERSION, activeId, instances, brandKits, signoffs, recipients, savedAt };
        try {
          await saveWorkspaceToDb(payload);
          if (!isDesktop) clearLocalStorageCopies();
          if (!cancelled) {
            setSavedAt(Date.now());
            setSaving(false);
          }
        } catch {
          if (isDesktop) {
            if (!cancelled) {
              setSaveError(true);
              setSaving(false);
            }
            return;
          }
          // Fall back to localStorage in the browser when persistent storage is unavailable.
          try {
            window.localStorage.setItem(
              STORAGE_KEY,
              JSON.stringify({ version: BACKUP_VERSION, activeId, instances, brandKits, signoffs, recipients, savedAt }),
            );
            if (!cancelled) {
              setSavedAt(Date.now());
              setSaving(false);
            }
          } catch {
            if (!cancelled) {
              setSaveError(true);
              setSaving(false);
            }
          }
        }
      })();
    }, 450);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [instances, activeId, brandKits, signoffs, recipients, hydrated]);

  return { savedAt, saveError, saving };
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
