#!/usr/bin/env node
/**
 * Build the GitHub Pages landing page and its assets into _site/.
 *
 * Usage:
 *   node scripts/build-pages.mjs
 */
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const SITE_DIR = join(ROOT, 'site');
const OUT_DIR = join(ROOT, '_site');
const PREVIEWS_DIR = join(ROOT, 'docs', 'previews');
const PUBLIC_DIR = join(ROOT, 'public');
const ISLAND_DIR = join(ROOT, 'build', 'landing-island');

rmSync(OUT_DIR, { recursive: true, force: true });
mkdirSync(OUT_DIR, { recursive: true });

cpSync(SITE_DIR, OUT_DIR, { recursive: true });
writeFileSync(join(OUT_DIR, '.nojekyll'), '');

// Build the small React island that powers the live poster stage and Playbill.
await build({
  configFile: join(ROOT, 'vite.landing.config.ts'),
  logLevel: 'warn',
});

// Landing-page assets copied from the repo's existing sources.
const assetsDir = join(OUT_DIR, 'assets');
const fontsDir = join(assetsDir, 'fonts');
mkdirSync(fontsDir, { recursive: true });

for (const image of [
  'library.jpg',
  'editor.jpg',
  'typefaces.jpg',
  'quickstart.jpg',
  'export.jpg',
  'azure.jpg',
  'ruby.jpg',
  'ivory.jpg',
  'emerald.jpg',
  'midnight.jpg',
  'plum.jpg',
]) {
  cpSync(join(PREVIEWS_DIR, image), join(assetsDir, image));
}

for (const icon of ['favicon.svg', join('icons', 'icon-192.png'), join('icons', 'icon-512.png'), join('icons', 'apple-touch-icon.png')]) {
  cpSync(join(PUBLIC_DIR, icon), join(assetsDir, icon.replace(/^icons[\\/]/, '')));
}

// The landing page and poster renderer share the app's self-hosted fonts.
cpSync(join(PUBLIC_DIR, 'fonts'), fontsDir, { recursive: true });
cpSync(join(PUBLIC_DIR, 'images', 'sample-portrait.svg'), join(assetsDir, 'sample-portrait.svg'));

for (const artifact of ['live-stage.js', 'live-stage.css']) {
  const source = join(ISLAND_DIR, artifact);
  if (!existsSync(source)) {
    throw new Error(`Landing island build did not produce ${artifact}`);
  }
  cpSync(source, join(assetsDir, artifact));
}

console.log('Landing page built in _site/.');
