#!/usr/bin/env node
/**
 * Hutch helper for the Electrobun desktop workflow.
 *
 *   node scripts/hutch.mjs ensure      install Hutch if missing, then prepare the devkit
 *   node scripts/hutch.mjs run <task>  run a hutch.config.ts task with Hutch on PATH
 *
 * `bun install` calls `ensure` from its postinstall hook so a fresh checkout only
 * needs `bun install` before `bun run desktop:dev`. Set CHOUNPOR_SKIP_HUTCH=1 to
 * skip the desktop toolchain for a web-only install.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const HUTCH_HOME = process.env.HUTCH_HOME || join(homedir(), '.hutch');
const HUTCH_BIN_DIR = join(HUTCH_HOME, 'bin');
const HUTCH_EXE = process.platform === 'win32' ? 'hutch.exe' : 'hutch';
const INSTALL_HINT = 'See https://docs.electrobun.dev/electrobun/guides/hutch';

function pathKey(env) {
  return Object.keys(env).find((key) => key.toLowerCase() === 'path') || 'PATH';
}

/** Environment with ~/.hutch/bin prepended so child `hutch ...` calls resolve. */
function envWithHutch(extra = {}) {
  const env = { ...process.env, ...extra };
  const key = pathKey(env);
  const parts = (env[key] || '').split(delimiter).filter(Boolean);
  if (!parts.some((part) => part.toLowerCase() === HUTCH_BIN_DIR.toLowerCase())) {
    env[key] = [HUTCH_BIN_DIR, ...parts].join(delimiter);
  }
  return env;
}

/** Absolute path to the installed Hutch launcher, or a working PATH lookup. */
function findHutch() {
  const local = join(HUTCH_BIN_DIR, HUTCH_EXE);
  if (existsSync(local)) return local;
  const probe = spawnSync(HUTCH_EXE, ['--version'], { stdio: 'ignore', env: envWithHutch() });
  if (!probe.error && probe.status === 0) return HUTCH_EXE;
  return null;
}

function installHutch() {
  console.log('Hutch not found — installing the Electrobun build CLI (one-time)...');
  let result;
  if (process.platform === 'win32') {
    // Put Windows' own tar.exe first: Git Bash's GNU tar misreads C:\ paths and
    // breaks the installer's archive extraction when it inherits a POSIX PATH.
    const systemRoot = process.env.SystemRoot || 'C:\\Windows';
    const system32 = join(systemRoot, 'System32');
    const env = { ...process.env };
    const key = pathKey(env);
    const parts = (env[key] || '').split(delimiter).filter(Boolean);
    if (!parts.some((part) => part.toLowerCase() === system32.toLowerCase())) {
      env[key] = [system32, ...parts].join(delimiter);
    }
    result = spawnSync(
      'powershell.exe',
      [
        '-NoProfile',
        '-ExecutionPolicy',
        'Bypass',
        '-Command',
        '& ([scriptblock]::Create((irm https://hutch.blackboard.sh/hutch/install.ps1)))',
      ],
      { stdio: 'inherit', env },
    );
  } else {
    result = spawnSync('sh', ['-c', 'curl -fsSL https://hutch.blackboard.sh/hutch/install.sh | sh'], {
      stdio: 'inherit',
    });
  }
  if (result.error || result.status !== 0) {
    console.error(`Failed to install Hutch. ${INSTALL_HINT}`);
    return null;
  }
  return findHutch();
}

function ensureHutch() {
  return findHutch() || installHutch();
}

function run(args) {
  const hutch = ensureHutch();
  if (!hutch) process.exit(1);
  const result = spawnSync(hutch, args, { stdio: 'inherit', cwd: ROOT, env: envWithHutch() });
  if (result.error) {
    console.error(`Failed to run Hutch: ${result.error.message}`);
    process.exit(1);
  }
  process.exit(result.status ?? 1);
}

const [command, ...rest] = process.argv.slice(2);

if (command === 'ensure') {
  if (process.env.CHOUNPOR_SKIP_HUTCH) {
    console.log('Skipping Hutch setup (CHOUNPOR_SKIP_HUTCH is set).');
    process.exit(0);
  }
  const hutch = ensureHutch();
  if (!hutch) process.exit(1);
  console.log('Preparing the Electrobun devkit...');
  const result = spawnSync(hutch, ['electrobun', 'prepare'], {
    stdio: 'inherit',
    cwd: ROOT,
    env: envWithHutch(),
  });
  if (result.error || result.status !== 0) {
    console.error(`Hutch devkit preparation failed. ${INSTALL_HINT}`);
    process.exit(result.status || 1);
  }
  process.exit(0);
} else if (command === 'run') {
  run(['run', ...rest]);
} else {
  run(process.argv.slice(2));
}
