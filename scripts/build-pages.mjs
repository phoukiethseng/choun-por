#!/usr/bin/env node
/**
 * Build the GitHub Pages landing page and its assets into _site/.
 *
 * Usage:
 *   node scripts/build-pages.mjs
 */
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const SITE_DIR = join(ROOT, 'site');
const OUT_DIR = join(ROOT, '_site');
const PREVIEWS_DIR = join(ROOT, 'docs', 'previews');
const PUBLIC_DIR = join(ROOT, 'public');

rmSync(OUT_DIR, { recursive: true, force: true });
mkdirSync(OUT_DIR, { recursive: true });

cpSync(SITE_DIR, OUT_DIR, { recursive: true });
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

console.log('Landing page built in _site/.');
