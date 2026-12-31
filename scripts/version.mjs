#!/usr/bin/env node
/**
 * Version helper: keep package.json, package-lock.json and electrobun.config.ts
 * (app.version) in sync, and validate release tags against them.
 *
 *   node scripts/version.mjs get
 *   node scripts/version.mjs check [--tag vX.Y.Z]
 *   node scripts/version.mjs set X.Y.Z[-prerelease]
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const PACKAGE_JSON = join(ROOT, 'package.json');
const PACKAGE_LOCK = join(ROOT, 'package-lock.json');
const ELECTROBUN_CONFIG = join(ROOT, 'electrobun.config.ts');
const SEMVER = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
const APP_VERSION = /(app:\s*\{[\s\S]*?\bversion:\s*")([^"]+)(")/;

function fail(message) {
  console.error(`version: ${message}`);
  process.exit(1);
}

function readState() {
  const pkg = JSON.parse(readFileSync(PACKAGE_JSON, 'utf8'));
  const config = readFileSync(ELECTROBUN_CONFIG, 'utf8');
  const match = config.match(APP_VERSION);
  if (!match) fail('could not find app.version in electrobun.config.ts');
  return { pkg, config, match, packageVersion: pkg.version, configVersion: match[2] };
}

function writeJson(file, value) {
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

const [command, ...args] = process.argv.slice(2);

if (command === 'get') {
  console.log(JSON.parse(readFileSync(PACKAGE_JSON, 'utf8')).version);
} else if (command === 'check') {
  const { packageVersion, configVersion } = readState();
  const errors = [];
  if (packageVersion !== configVersion) {
    errors.push(
      `package.json version (${packageVersion}) does not match electrobun.config.ts app.version (${configVersion})`,
    );
  }
  const tagIndex = args.indexOf('--tag');
  if (tagIndex !== -1) {
    const tag = args[tagIndex + 1];
    if (!tag) errors.push('--tag requires a value');
    else if (tag !== `v${packageVersion}`) {
      errors.push(`tag ${tag} does not match package version (expected v${packageVersion})`);
    }
  }
  if (errors.length > 0) {
    for (const error of errors) console.error(`version check failed: ${error}`);
    process.exit(1);
  }
  console.log(`Version ${packageVersion} is in sync.`);
} else if (command === 'set') {
  const next = args[0];
  if (!next || !SEMVER.test(next)) {
    fail('usage: node scripts/version.mjs set <semver> (for example 1.1.0 or 1.1.0-rc.1)');
  }
  const { pkg, config } = readState();
  pkg.version = next;
  writeJson(PACKAGE_JSON, pkg);
  if (existsSync(PACKAGE_LOCK)) {
    const lock = JSON.parse(readFileSync(PACKAGE_LOCK, 'utf8'));
    lock.version = next;
    if (lock.packages?.['']) lock.packages[''].version = next;
    writeJson(PACKAGE_LOCK, lock);
  }
  writeFileSync(ELECTROBUN_CONFIG, config.replace(APP_VERSION, `$1${next}$3`));
  console.log(`Version set to ${next} (package.json, package-lock.json, electrobun.config.ts).`);
} else {
  fail('usage: node scripts/version.mjs <get|check|set> [args]');
}
