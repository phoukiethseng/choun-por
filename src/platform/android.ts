import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import type { UpdateState } from '../shared/desktop-rpc';
import type { SaveResult } from './index';

export interface AndroidUpdateProgress {
  downloaded: number;
  total: number;
}

const DocumentExport = registerPlugin<{
  save(options: { filename: string; mimeType: string; data: string }): Promise<SaveResult>;
}>('DocumentExport');

const AppUpdate = registerPlugin<{
  isSupported(): Promise<{ supported: boolean }>;
  install(options: { tag: string }): Promise<{ needsPermission: boolean }>;
  addListener(
    eventName: 'downloadProgress',
    listener: (progress: AndroidUpdateProgress) => void,
  ): Promise<PluginListenerHandle>;
}>('AppUpdate');

const Share = registerPlugin<{
  share(options: { filename: string; mimeType: string; data: string }): Promise<{ shared: boolean }>;
}>('Share');

async function blobToBase64(blob: Blob): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
  return dataUrl.slice(dataUrl.indexOf(',') + 1);
}

export async function shareBlobAndroid(blob: Blob, filename: string): Promise<'shared'> {
  const data = await blobToBase64(blob);
  await Share.share({
    filename,
    mimeType: blob.type || 'application/octet-stream',
    data,
  });
  return 'shared';
}

const UPDATE_FEED = 'https://api.github.com/repos/phoukiethseng/choun-por/releases/tags/android';

type ParsedVersion = { version: string; code: number };

const VERSION_TOKEN = /\bv?(\d{1,4})\.(\d{1,3})\.(\d{1,3})\b/;

function parseVersion(value: string): ParsedVersion | null {
  const match = /^v?(\d{1,4})\.(\d{1,3})\.(\d{1,3})$/.exec(value.trim());
  if (!match) return null;
  const [, major, minor, patch] = match;
  return {
    version: `${Number(major)}.${Number(minor)}.${Number(patch)}`,
    code: Number(major) * 1000000 + Number(minor) * 1000 + Number(patch) + 1,
  };
}

function versionFromText(value: unknown): ParsedVersion | null {
  if (typeof value !== 'string') return null;
  const exact = parseVersion(value);
  if (exact) return exact;
  // Older feeds wrote the versioned APK filename or plain text instead of a tag.
  const token = VERSION_TOKEN.exec(value);
  return token ? parseVersion(token[0]) : null;
}

function feedVersion(release: unknown): ParsedVersion | null {
  if (!release || typeof release !== 'object') return null;
  const { body, tag_name: tagName, assets } = release as {
    body?: unknown;
    tag_name?: unknown;
    assets?: unknown;
  };
  const direct = versionFromText(body) ?? versionFromText(tagName);
  if (direct) return direct;
  if (Array.isArray(assets)) {
    for (const asset of assets) {
      const name = asset && typeof asset === 'object' ? (asset as { name?: unknown }).name : null;
      if (typeof name === 'string' && /^chounpor-android-.*\.apk$/i.test(name)) {
        const parsed = versionFromText(name);
        if (parsed) return parsed;
      }
    }
  }
  return null;
}

async function fetchUpdateFeed(): Promise<Response> {
  let lastError: unknown = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(UPDATE_FEED, {
        cache: 'no-cache',
        headers: { Accept: 'application/vnd.github+json' },
        signal: AbortSignal.timeout(10000),
      });
      if (response.ok || response.status === 404 || response.status === 403 || response.status === 429 || attempt === 1) {
        return response;
      }
    } catch (error) {
      lastError = error;
      if (attempt === 1) throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw lastError instanceof Error ? lastError : new Error('Update feed request failed.');
}

export async function checkAndroidUpdate(currentVersion: string): Promise<UpdateState> {
  const { supported } = await AppUpdate.isSupported();
  if (!supported) return { phase: 'unsupported', currentVersion };

  const response = await fetchUpdateFeed();
  if (response.status === 404) return { phase: 'not-published', currentVersion };
  if (!response.ok) throw new Error(`Update feed returned ${response.status}.`);
  let release: unknown;
  try {
    release = await response.json();
  } catch {
    throw new Error('Update feed returned invalid JSON.');
  }
  const latest = feedVersion(release);
  const current = parseVersion(currentVersion.split(/[-+]/, 1)[0]);
  if (!latest || !current) throw new Error('Invalid update version.');
  return latest.code > current.code
    ? { phase: 'available', currentVersion, version: latest.version }
    : { phase: 'up-to-date', currentVersion };
}

export function installAndroidUpdate(tag: string): Promise<{ needsPermission: boolean }> {
  return AppUpdate.install({ tag });
}

export function addAndroidUpdateProgressListener(
  listener: (progress: AndroidUpdateProgress) => void,
): Promise<PluginListenerHandle> {
  return AppUpdate.addListener('downloadProgress', listener);
}

export async function saveBlobAndroid(blob: Blob, filename: string): Promise<SaveResult> {
  const data = await blobToBase64(blob);
  return DocumentExport.save({
    filename,
    mimeType: blob.type || 'application/octet-stream',
    data,
  });
}
