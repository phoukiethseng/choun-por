#!/usr/bin/env node
/**
 * Build the Android app variant.
 *
 *   node scripts/android-build.mjs dev [--install]
 *   node scripts/android-build.mjs prod
 *
 * The dev variant is debug-signed, uses the separate
 * `io.github.phoukiethseng.chounpor.dev` package and is labelled "Choun Por Dev".
 * It can be installed alongside the production app and skips OTA updates.
 * The prod variant builds the unsigned release APK that the release workflow
 * signs before publishing.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const ANDROID_DIR = join(ROOT, 'android');
const args = process.argv.slice(2);
const variant = args[0];
const install = args.includes('--install');

if (variant !== 'dev' && variant !== 'prod') {
  console.error('Usage: node scripts/android-build.mjs <dev|prod> [--install]');
  process.exit(1);
}
if (install && variant !== 'dev') {
  console.error('--install is only supported for the dev variant; production APKs are signed by the release workflow.');
  process.exit(1);
}

function run(command, commandArgs, options = {}) {
  const useShell = options.shell ?? false;
  // Passing args together with shell:true triggers Node's DEP0190 warning, so
  // join the (static) command line when a Windows shell shim is needed.
  const result = useShell
    ? spawnSync([command, ...commandArgs].join(' '), {
      cwd: options.cwd ?? ROOT,
      stdio: 'inherit',
      env: process.env,
      shell: true,
    })
    : spawnSync(command, commandArgs, {
      cwd: options.cwd ?? ROOT,
      stdio: 'inherit',
      env: process.env,
    });
  if (result.error) {
    console.error(`Could not run ${command}: ${result.error.message}`);
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const isDev = variant === 'dev';
run('bun', ['run', isDev ? 'android:sync:dev' : 'android:sync'], {
  shell: process.platform === 'win32',
});

const gradlew = process.platform === 'win32' ? '.\\gradlew.bat' : './gradlew';
run(gradlew, [isDev ? ':app:assembleDebug' : ':app:assembleRelease'], {
  cwd: ANDROID_DIR,
  shell: process.platform === 'win32',
});

const apk = join(
  ANDROID_DIR,
  'app/build/outputs/apk',
  isDev ? 'debug/app-debug.apk' : 'release/app-release-unsigned.apk',
);
if (!existsSync(apk)) {
  console.error(`Expected APK was not produced: ${apk}`);
  process.exit(1);
}
console.log(`Built ${isDev ? 'dev' : 'production'} APK: ${apk}`);

if (install) {
  const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || '';
  const adbName = process.platform === 'win32' ? 'adb.exe' : 'adb';
  const sdkAdb = sdk ? join(sdk, 'platform-tools', adbName) : '';
  const adb = sdkAdb && existsSync(sdkAdb) ? sdkAdb : 'adb';
  run(adb, ['install', '-r', apk]);
  console.log('Installed the dev build alongside the production app.');
}
