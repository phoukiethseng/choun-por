#!/usr/bin/env node
/**
 * Stamp the built service worker with a unique cache version so every deployed
 * or released web build replaces the previous offline app shell.
 *
 *   node scripts/stamp-sw.mjs <cache-token>
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const SW_FILE = process.argv[3] ? resolve(process.argv[3]) : join(ROOT, 'dist', 'sw.js');
const token = process.argv[2];

if (!token) {
  console.error('Usage: node scripts/stamp-sw.mjs <cache-token> [sw-file]');
  process.exit(1);
}

const safeToken = token.replace(/[^0-9A-Za-z._-]/g, '-');
const source = readFileSync(SW_FILE, 'utf8');
const pattern = /const CACHE_VERSION = '[^']*';/;

if (!pattern.test(source)) {
  console.error('Could not find CACHE_VERSION in dist/sw.js');
  process.exit(1);
}

writeFileSync(SW_FILE, source.replace(pattern, `const CACHE_VERSION = 'chounpor-shell-${safeToken}';`));
console.log(`Stamped ${SW_FILE} cache version: chounpor-shell-${safeToken}`);
