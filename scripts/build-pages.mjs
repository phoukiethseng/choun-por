#!/usr/bin/env node
/**
 * Build the GitHub Pages site:
 *
 *   _site/            landing page (from site/)
 *   _site/app/        the web/PWA app (Vite build with base <pages base>/app/)
 *   _site/assets/     screenshots, favicon, icons and landing-page fonts
 *
 * Usage:
 *   node scripts/build-pages.mjs
 *   PAGES_BASE_PATH=/choun-por node scripts/build-pages.mjs
 *   PAGES_SKIP_APP_BUILD=1 node scripts/build-pages.mjs   # reuse existing dist/
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const SITE_DIR = join(ROOT, 'site');
const OUT_DIR = join(ROOT, '_site');
const DIST_DIR = join(ROOT, 'dist');
const PREVIEWS_DIR = join(ROOT, 'docs', 'previews');
const PUBLIC_DIR = join(ROOT, 'public');

function normalizeBase(value) {
  const trimmed = (value || '/').trim();
  if (!trimmed || trimmed === '/') return '/';
  return `/${trimmed.replace(/^\/+|\/+$/g, '')}/`;
}

const basePath = normalizeBase(process.env.PAGES_BASE_PATH);
const appBasePath = `${basePath}app/`;

if (process.env.PAGES_SKIP_APP_BUILD !== '1') {
  console.log(`Building web app with VITE_BASE=${appBasePath}`);
  const result = spawnSync(process.platform === 'win32' ? 'bun.exe' : 'bun', ['run', 'build'], {
    cwd: ROOT,
    stdio: 'inherit',
    env: { ...process.env, VITE_BASE: appBasePath, CHOUNPOR_SKIP_HUTCH: '1' },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (!existsSync(DIST_DIR)) {
  console.error('dist/ is missing. Run the web build first or omit PAGES_SKIP_APP_BUILD.');
  process.exit(1);
}

rmSync(OUT_DIR, { recursive: true, force: true });
mkdirSync(OUT_DIR, { recursive: true });

// Landing page + the PWA under /app/.
cpSync(SITE_DIR, OUT_DIR, { recursive: true });
cpSync(DIST_DIR, join(OUT_DIR, 'app'), { recursive: true });
writeFileSync(join(OUT_DIR, '.nojekyll'), '');

// Landing-page assets copied from the repo's existing sources.
const assetsDir = join(OUT_DIR, 'assets');
const fontsDir = join(assetsDir, 'fonts');
mkdirSync(fontsDir, { recursive: true });

for (const image of ['library.jpg', 'editor.jpg', 'typefaces.jpg', 'quickstart.jpg', 'export.jpg']) {
  cpSync(join(PREVIEWS_DIR, image), join(assetsDir, image));
}
for (const icon of ['favicon.svg', join('icons', 'icon-192.png'), join('icons', 'icon-512.png'), join('icons', 'apple-touch-icon.png')]) {
  cpSync(join(PUBLIC_DIR, icon), join(assetsDir, icon.replace(/^icons[\\/]/, '')));
}
const fontFiles = [
  'cormorant-garamond-latin-normal-600.woff2',
  'cormorant-garamond-latin-normal-700.woff2',
  'dm-sans-latin-normal-400.woff2',
  'dm-sans-latin-normal-500.woff2',
  'dm-sans-latin-normal-600.woff2',
  'dm-sans-latin-normal-700.woff2',
  'kantumruy-pro-khmer-normal-400.woff2',
  'kantumruy-pro-khmer-normal-500.woff2',
  'kantumruy-pro-khmer-normal-600.woff2',
  'kantumruy-pro-khmer-normal-700.woff2',
  'OFL-CormorantGaramond.txt',
  'OFL-DMSans.txt',
  'OFL-KantumruyPro.txt',
];
for (const file of fontFiles) {
  cpSync(join(PUBLIC_DIR, 'fonts', file), join(fontsDir, file));
}

// Stamp the service worker with a unique cache token for this deployment.
// APP_VERSION / APP_SHA let the workflow stamp the PWA's own release tag when
// the landing page is built from main.
const version = process.env.APP_VERSION || JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version;
const sha = (process.env.APP_SHA || process.env.GITHUB_SHA || 'local').slice(0, 7);
execFileSync(process.execPath, [join(ROOT, 'scripts', 'stamp-sw.mjs'), `${version}-${sha}`, join(OUT_DIR, 'app', 'sw.js')], {
  stdio: 'inherit',
});

console.log(`Pages site built in _site/ (base ${basePath}, app at ${appBasePath}).`);
