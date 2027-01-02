import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const ROOT = dirname(fileURLToPath(import.meta.url));
const POSTER_SOURCE = resolve(ROOT, 'src/styles.css');

/**
 * The app's poster artwork lives in the middle of the legacy stylesheet.
 * Extract only that section so the landing island can render real posters
 * without inheriting app chrome, resets or unrelated rules.
 */
function posterCssPlugin(): Plugin {
  const virtualId = 'virtual:poster-css.css';
  const resolvedId = `\0${virtualId}`;
  return {
    name: 'choun-por-poster-css',
    resolveId(source) {
      return source === virtualId ? resolvedId : null;
    },
    load(source) {
      if (source !== resolvedId) return null;
      const css = readFileSync(POSTER_SOURCE, 'utf8');
      const start = css.indexOf('   POSTER BASE');
      const end = css.indexOf('   POSTER LIBRARY');
      if (start === -1 || end === -1 || end <= start) {
        throw new Error('Could not locate the poster section in src/styles.css');
      }
      return css.slice(css.lastIndexOf('/*', start), css.lastIndexOf('/*', end));
    },
  };
}

export default defineConfig({
  plugins: [react(), posterCssPlugin()],
  publicDir: false,
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
  build: {
    outDir: 'build/landing-island',
    emptyOutDir: true,
    cssCodeSplit: false,
    minify: 'esbuild',
    lib: {
      entry: resolve(ROOT, 'src/landing/main.tsx'),
      formats: ['es'],
      fileName: () => 'live-stage.js',
    },
    rollupOptions: {
      output: {
        assetFileNames: (assetInfo) => {
          const names = assetInfo.names ?? (assetInfo.name ? [assetInfo.name] : []);
          return names.some((name) => name.endsWith('.css'))
            ? 'live-stage.css'
            : 'assets/[name][extname]';
        },
      },
    },
  },
});
