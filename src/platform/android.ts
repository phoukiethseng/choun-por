import { registerPlugin } from '@capacitor/core';
import type { UpdateState } from '../shared/desktop-rpc';
import type { SaveResult } from './index';

const DocumentExport = registerPlugin<{
  save(options: { filename: string; mimeType: string; data: string }): Promise<SaveResult>;
}>('DocumentExport');

const AppUpdate = registerPlugin<{
  isSupported(): Promise<{ supported: boolean }>;
  install(options: { tag: string }): Promise<{ needsPermission: boolean }>;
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

function versionCode(tag: string) {
  const version = /^v(\d{1,4})\.(\d{1,3})\.(\d{1,3})$/.exec(tag);
  if (!version) return null;
  const [, major, minor, patch] = version;
  return Number(major) * 1000000 + Number(minor) * 1000 + Number(patch) + 1;
}

export async function checkAndroidUpdate(currentVersion: string): Promise<UpdateState> {
  const { supported } = await AppUpdate.isSupported();
  if (!supported) return { phase: 'unsupported', currentVersion };

  const response = await fetch(UPDATE_FEED, { cache: 'no-cache', signal: AbortSignal.timeout(15000) });
  if (response.status === 404) return { phase: 'not-published', currentVersion };
  if (!response.ok) throw new Error(`Update feed returned ${response.status}.`);
  const release = (await response.json()) as { body?: string };
  const tag = release.body?.trim() ?? '';
  const latest = versionCode(tag);
  const current = versionCode(`v${currentVersion.split(/[-+]/, 1)[0]}`);
  if (latest === null || current === null) throw new Error('Invalid update version.');
  return latest > current
    ? { phase: 'available', currentVersion, version: tag.slice(1) }
    : { phase: 'up-to-date', currentVersion };
}

export function installAndroidUpdate(tag: string): Promise<{ needsPermission: boolean }> {
  return AppUpdate.install({ tag });
}

export async function saveBlobAndroid(blob: Blob, filename: string): Promise<SaveResult> {
  const data = await blobToBase64(blob);
  return DocumentExport.save({
    filename,
    mimeType: blob.type || 'application/octet-stream',
    data,
  });
}
