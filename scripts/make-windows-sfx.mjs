#!/usr/bin/env node
/**
 * Build a single-file Windows installer from an Electrobun/Hutch build directory.
 *
 * Electrobun's Setup.exe is a small stub that normally looks for a sibling
 * `.tar.zst` payload and `.metadata.json` file. The extractor also supports an
 * embedded payload: metadata JSON and the archive appended to the stub between
 * the `ELECTROBUN_METADATA_V1` and `ELECTROBUN_ARCHIVE_V1` markers.
 *
 * Usage:
 *   node scripts/make-windows-sfx.mjs <build-dir> <output.exe>
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const METADATA_MARKER = Buffer.from('ELECTROBUN_METADATA_V1', 'utf8');
const ARCHIVE_MARKER = Buffer.from('ELECTROBUN_ARCHIVE_V1', 'utf8');

function fail(message) {
  console.error(`make-windows-sfx: ${message}`);
  process.exit(1);
}

const [buildDirArg, outputArg] = process.argv.slice(2);
if (!buildDirArg || !outputArg) {
  fail('usage: node scripts/make-windows-sfx.mjs <build-dir> <output.exe>');
}

const buildDir = resolve(buildDirArg);
const output = resolve(outputArg);

let files;
try {
  files = readdirSync(buildDir);
} catch (error) {
  fail(`could not read build directory ${buildDir}: ${error.message}`);
}

function pick(suffix, description) {
  const matches = files.filter((name) => name.includes('Setup') && name.endsWith(suffix));
  if (matches.length !== 1) {
    fail(`expected one ${description} matching *Setup*${suffix} in ${buildDir}, found ${matches.length}`);
  }
  return join(buildDir, matches[0]);
}

const stubPath = pick('.exe', 'installer stub');
const metadataPath = pick('.metadata.json', 'installer metadata');
const archivePath = pick('.tar.zst', 'installer archive');

let metadata;
try {
  metadata = JSON.parse(readFileSync(metadataPath, 'utf8'));
} catch (error) {
  fail(`could not parse ${metadataPath}: ${error.message}`);
}
if (!metadata || typeof metadata.identifier !== 'string' || typeof metadata.name !== 'string') {
  fail(`${metadataPath} is missing identifier or name`);
}
if (metadata.channel !== 'stable' && metadata.channel !== 'canary') {
  fail(`${metadataPath} has unsupported channel ${JSON.stringify(metadata.channel)}`);
}

const stub = readFileSync(stubPath);
const archive = readFileSync(archivePath);
const metadataBytes = Buffer.from(JSON.stringify(metadata), 'utf8');
if (metadataBytes.length > 4096) {
  fail('installer metadata exceeds the 4096-byte embedded limit');
}

const outputBytes = Buffer.concat([
  stub,
  METADATA_MARKER,
  metadataBytes,
  ARCHIVE_MARKER,
  archive,
]);
writeFileSync(output, outputBytes);

console.log(
  `Built ${output} (${outputBytes.length} bytes) from ${stubPath}, ${metadataPath}, and ${archivePath}`,
);
