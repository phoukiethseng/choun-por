import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const [input, output] = process.argv.slice(2);
if (!input || !output || input === output) {
  throw new Error('Usage: node scripts/sign-android.mjs <unsigned.apk> <signed.apk>');
}

const required = [
  'ANDROID_HOME',
  'ANDROID_KEYSTORE_PATH',
  'ANDROID_KEYSTORE_PASSWORD',
  'ANDROID_CLASSICAL_LINEAGE_PATH',
  'ANDROID_PQC_LINEAGE_PATH',
];
for (const name of required) {
  if (!process.env[name]) throw new Error(`Missing ${name}.`);
}

const apksigner = join(process.env.ANDROID_HOME, 'build-tools', '37.0.0', 'lib', 'apksigner.jar');
const signer = (alias) => [
  '--ks', process.env.ANDROID_KEYSTORE_PATH,
  '--ks-key-alias', alias,
  '--ks-pass', 'env:ANDROID_KEYSTORE_PASSWORD',
];

execFileSync('java', [
  '-jar', apksigner, 'sign',
  '--v4-signing-enabled', 'false',
  ...signer('chounpor-legacy-ec'),
  '--next-signer', ...signer('chounpor-hybrid-ec'),
  '--signer-lineage', process.env.ANDROID_CLASSICAL_LINEAGE_PATH,
  '--hybrid-signer-role', 'classical',
  '--next-signer', ...signer('chounpor-hybrid-pqc'),
  '--signer-lineage', process.env.ANDROID_PQC_LINEAGE_PATH,
  '--hybrid-signer-role', 'pqc',
  '--out', output, input,
], { stdio: 'inherit' });

const result = execFileSync('java', [
  '-jar', apksigner, 'verify', '--verbose', '--min-sdk-version', '24', '--max-sdk-version', '37', output,
], { encoding: 'utf8' });
console.log(result.trim());
if (!/^Verified using v3\.2 scheme .*:\s*true$/m.test(result)) {
  throw new Error('The APK is missing a verified Android 17 hybrid signature.');
}
