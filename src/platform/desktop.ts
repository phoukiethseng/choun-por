import Electrobun, { Electroview } from 'electrobun/view';
import type { DesktopRPC, ExportTarget } from '../shared/desktop-rpc';
import type { SaveResult } from './index';

interface DesktopRpcClient {
  request: {
    getExportTarget: (params: { filename: string }) => Promise<ExportTarget>;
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
  return { filename, path: saved.path };
}
