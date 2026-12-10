#!/usr/bin/env node
// Build the Android app, and with --install put it on a phone plugged in by USB.
//
//   npm run android:build      the game build, then ./gradlew assembleDebug
//   npm run android:install    the same, then `adb install -r` (keeps the saves) on the phone
//   node android/build.mjs --skip-web     skip the game build (the assets are already there)
//
// The Android twin of the build half of ios/refresh.mjs. Nothing here downloads anything: the JDK, the
// Android SDK and adb must already be installed (android/README.md). The pure helpers are exported and
// unit-tested (test/androidshell.test.js); running tools is only at the bottom.

import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';
import { cloudProblem, wordsProblem } from '../ios/refresh-lib.mjs';
import { scanDir } from '../scripts/bundlewords.mjs';

export const APPLICATION_ID = 'org.whiskerwalk.app';
export const WEB_DIR = 'android/app/src/main/assets/web';
export const APK = 'android/app/build/outputs/apk/debug/app-debug.apk';

/** Where an Android SDK is usually found, first the environment, then the user-space defaults. */
export function sdkCandidates(env = process.env, home = homedir()) {
  return [env.ANDROID_HOME, env.ANDROID_SDK_ROOT, join(home, 'Library/Android/sdk'), join(home, 'android-sdk'), join(home, 'Android/Sdk')]
    .filter((p) => typeof p === 'string' && p !== '');
}

/** The adb to use: the one in the SDK's platform-tools, else whatever is on the PATH, else null. */
export function findAdb(exists = existsSync, env = process.env, home = homedir()) {
  for (const sdk of sdkCandidates(env, home)) {
    const adb = join(sdk, 'platform-tools', 'adb');
    if (exists(adb)) return adb;
  }
  const onPath = (env.PATH ?? '').split(':').map((d) => join(d, 'adb')).find((p) => exists(p));
  return onPath ?? null;
}

/** The device serials `adb devices` lists as ready ("device"), not "unauthorized" or "offline". */
export function readyDevices(adbDevicesOutput) {
  return String(adbDevicesOutput).split('\n').slice(1)
    .map((line) => line.trim().split(/\s+/))
    .filter(([serial, state]) => serial && state === 'device')
    .map(([serial]) => serial);
}

/** The reason there is nothing to install on, or null. */
export function deviceProblem(serials) {
  if (serials.length === 0) return 'no phone is ready: plug it in by USB, turn on USB debugging, unlock it, and accept the "Allow USB debugging?" question';
  if (serials.length > 1) return `more than one phone is plugged in (${serials.join(', ')}): unplug the others, or set ANDROID_SERIAL to the one to use, or run adb install -r ${APK} by hand with -s SERIAL`;
  return null;
}

function run(label, cmd, args, { cwd = process.cwd(), env = process.env } = {}) {
  console.log(`\n== ${label}`);
  const r = spawnSync(cmd, args, { cwd, env, stdio: 'inherit' });
  if (r.status !== 0) {
    console.error(`\nFailed: ${label}${r.error ? ` (${r.error.message})` : ''}`);
    process.exit(r.status ?? 1);
  }
}

function checkBuiltGame() {
  const env = loadEnv('android', process.cwd(), 'VITE_');
  const files = readdirSync(join(WEB_DIR, 'assets')).filter((n) => n.endsWith('.js'));
  const bundle = files.map((n) => readFileSync(join(WEB_DIR, 'assets', n), 'utf8')).join('\n');
  const cloud = cloudProblem(env, bundle);
  if (cloud) { console.error(`Not shipping a game without cloud saves: ${cloud}.`); process.exit(1); }
  const offences = scanDir(WEB_DIR);
  const words = wordsProblem(offences);
  if (words) { console.error(`${words}: ${offences.slice(0, 5).join('; ')}`); process.exit(1); }
}

function main(argv) {
  const install = argv.includes('--install');
  const skipWeb = argv.includes('--skip-web');
  const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  process.chdir(repo);

  const adb = findAdb();
  if (install && !adb) {
    console.error('adb was not found (it is in the Android SDK\'s platform-tools). See android/README.md, "Prerequisites".');
    process.exit(1);
  }
  const env = { ...process.env };
  if (!env.ANDROID_HOME && !env.ANDROID_SDK_ROOT) {
    const sdk = sdkCandidates(env).find((p) => existsSync(join(p, 'platforms')));
    if (sdk) env.ANDROID_HOME = sdk;
  }

  if (!skipWeb) run('Building the game for the app', 'npm', ['run', 'build:android']);
  checkBuiltGame();
  run('Building the app', './gradlew', ['assembleDebug'], { cwd: join(repo, 'android'), env });
  console.log(`\nBuilt ${APK}`);

  if (install) {
    let target = process.env.ANDROID_SERIAL || '';
    if (!target) {
      const listed = spawnSync(adb, ['devices'], { encoding: 'utf8' });
      // The same phone over Wi-Fi shows up twice (IP:port and an mDNS name): compare hardware serials.
      const serials = readyDevices(listed.stdout ?? '');
      const physical = new Map();
      for (const s of serials) {
        const r = spawnSync(adb, ['-s', s, 'shell', 'getprop', 'ro.serialno'], { encoding: 'utf8' });
        const id = (r.stdout ?? '').trim() || s;
        if (!physical.has(id)) physical.set(id, s);
      }
      const problem = deviceProblem([...physical.values()]);
      if (problem) { console.error(`\n${problem}.`); process.exit(1); }
      target = [...physical.values()][0];
    }
    // -r replaces the app and keeps its data, so a child's save is never lost to an update.
    run('Installing on the phone (keeps the saves)', adb, ['-s', target, 'install', '-r', APK]);
    console.log(`\nInstalled ${APPLICATION_ID}. Open "Whisker Walk" on the phone.`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
