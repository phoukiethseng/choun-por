import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const DEVKIT_ROOT = resolve(__dirname, '.hutch/devkit');
const ELECTROBUN_VIEW_STUB = resolve(__dirname, 'src/platform/electrobun-view.stub.ts');
const APP_VERSION = (JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf8')) as {
  version: string;
}).version;

/**
 * Web builds default to the site root. Set VITE_BASE to host the PWA under a
 * subpath (for example /choun-por/ on a GitHub Pages project site).
 */
function normalizeWebBase(value: string | undefined): string {
  const base = value?.trim();
  if (!base) return '/';
  if (base === './') return './';
  return base.endsWith('/') ? base : `${base}/`;
}

/**
 * Maps `electrobun/view` (and the rest of the SDK's export map) to the devkit
 * that `hutch electrobun prepare` projects into `.hutch/devkit`. When the
 * devkit is absent — e.g. a plain web checkout — fall back to a stub so
 * `vite build` still succeeds; the desktop bridge is never called there.
 */
function electrobunAliases() {
  const manifestPath = resolve(DEVKIT_ROOT, 'package.json');
  const alias: { find: RegExp; replacement: string }[] = [];
  if (existsSync(manifestPath)) {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
      exports?: Record<string, string>;
    };
    for (const [subpath, target] of Object.entries(manifest.exports ?? {})) {
      if (typeof target !== 'string' || !target.startsWith('./api/')) continue;
      const specifier = subpath === '.' ? 'electrobun' : `electrobun/${subpath.slice(2)}`;
      const escaped = specifier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      alias.push({ find: new RegExp(`^${escaped}$`), replacement: resolve(DEVKIT_ROOT, target) });
    }
  }
  if (!alias.some((entry) => entry.find.test('electrobun/view'))) {
    alias.push({ find: /^electrobun\/view$/, replacement: ELECTROBUN_VIEW_STUB });
  }
  return alias;
}

export default defineConfig(({ mode }) => {
  const desktop = mode === 'desktop';
  return {
    plugins: [react()],
    define: {
      __APP_VERSION__: JSON.stringify(APP_VERSION),
    },
    // Desktop loads the bundle from `views://mainview/index.html`, so every
    // asset URL must stay relative. The web/PWA build keeps root-absolute URLs.
    base: desktop ? './' : normalizeWebBase(process.env.VITE_BASE),
    resolve: {
      alias: desktop
        ? electrobunAliases()
        : [{ find: /^electrobun\/view$/, replacement: ELECTROBUN_VIEW_STUB }],
    },
    server: {
      host: '127.0.0.1',
      // Desktop HMR uses 5174 so it never collides with the web dev server.
      port: desktop ? 5174 : 5173,
      strictPort: desktop,
    },
  };
});
