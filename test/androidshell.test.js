import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import config, { ANDROID_MODE, ANDROID_OUT_DIR, applyCsp } from '../vite.config.js';
import { androidHapticBridge, createHaptics, pickOutput } from '../src/haptics.js';
import { pickBridge } from '../src/game/nearby.js';
import { APPLICATION_ID, findAdb, readyDevices, deviceProblem, sdkCandidates } from '../android/build.mjs';

const root = join(import.meta.dirname, '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

describe('Android shell: the project is in place', () => {
  it('has the Gradle project and the Kotlin files', () => {
    for (const f of [
      'settings.gradle.kts', 'build.gradle.kts', 'gradlew', 'gradlew.bat', 'gradle/wrapper/gradle-wrapper.properties', 'build.mjs', 'README.md',
      'app/build.gradle.kts', 'app/src/main/AndroidManifest.xml',
      ...['MainActivity', 'WebRoot', 'NavigationRule', 'CrashRecovery', 'Haptics', 'DeviceProfile', 'LaunchCover', 'Nearby']
        .map((n) => `app/src/main/java/org/whiskerwalk/app/${n}.kt`),
    ]) expect(existsSync(join(root, 'android', f)), f).toBe(true);
  });

  it('uses the agreed id and SDK levels', () => {
    const gradle = read('android/app/build.gradle.kts');
    expect(APPLICATION_ID).toBe('org.whiskerwalk.app');
    expect(gradle).toContain(`applicationId = "${APPLICATION_ID}"`);
    expect(gradle).toMatch(/minSdk = 26/);
    expect(gradle).toMatch(/targetSdk = 35/);
    expect(gradle).toMatch(/compileSdk = 35/);
    expect(read('android/gradle/wrapper/gradle-wrapper.properties')).toMatch(/gradle-8\.\d+(\.\d+)?-bin\.zip/);
  });

  it('allows both orientations, keeps the screen on, and serves the game from the asset loader origin', () => {
    expect(read('android/app/src/main/AndroidManifest.xml')).toContain('android:screenOrientation="fullUser"');
    const main = read('android/app/src/main/java/org/whiskerwalk/app/MainActivity.kt');
    expect(main).toContain('FLAG_KEEP_SCREEN_ON');
    expect(read('android/app/src/main/java/org/whiskerwalk/app/WebRoot.kt')).toContain('appassets.androidplatform.net');
  });

  it('has the npm scripts, and the web build mode they use', () => {
    const scripts = JSON.parse(read('package.json')).scripts;
    expect(scripts['build:android']).toBe('vite build --mode android');
    expect(scripts['android:build']).toBe('node android/build.mjs');
    expect(scripts['android:install']).toBe('node android/build.mjs --install');
    const app = config({ command: 'build', mode: ANDROID_MODE });
    expect(app.base).toBe('./');
    expect(app.build.outDir).toBe(ANDROID_OUT_DIR);
    expect(app.plugins.map((p) => p.name)).toContain('android-prune');
    expect(read('.gitignore')).toContain(ANDROID_OUT_DIR);
  });

  it('leaves the page policy as it is at the asset loader origin: self matches, Supabase is still named', () => {
    const html = read('index.html');
    const out = applyCsp(html, { mode: ANDROID_MODE, env: { VITE_SUPABASE_URL: 'https://abcd.supabase.co' } });
    expect(out).toContain("default-src 'self'");
    expect(out).toMatch(/connect-src 'self' https:\/\/abcd\.supabase\.co wss:\/\/abcd\.supabase\.co/);
  });
});

describe('Android shell: the page side of the bridges', () => {
  it('picks the Android haptic bridge when WhiskerAndroid.haptic exists, and sends the word', () => {
    const sent = [];
    const win = { WhiskerAndroid: { haptic: (w) => sent.push(w) } };
    const bridge = androidHapticBridge(win);
    expect(pickOutput({ bridge, deviceHaptics: true, vibrate: null })).toBe('bridge');
    const h = createHaptics({ bridge, deviceHaptics: true, defer: (fn) => fn(), now: () => 1000 });
    h.play('success');
    expect(sent).toEqual(['success']);
  });

  it('has no Android bridge anywhere else, and falls back to navigator.vibrate', () => {
    expect(androidHapticBridge({})).toBeNull();
    expect(androidHapticBridge({ WhiskerAndroid: {} })).toBeNull();
    expect(androidHapticBridge(null)).toBeNull();
    const vibrated = [];
    const h = createHaptics({ bridge: androidHapticBridge({}), deviceHaptics: false, vibrate: (p) => vibrated.push(p), defer: (fn) => fn() });
    expect(h.output).toBe('vibrate');
  });

  it('stays still if the phone has no motor (the profile says haptics: false)', () => {
    const bridge = androidHapticBridge({ WhiskerAndroid: { haptic() {} } });
    expect(pickOutput({ bridge, deviceHaptics: false, vibrate: null })).toBe('none');
  });

  it('reports no nearby on Android: the page finds no handler to talk to', () => {
    expect(pickBridge({ WhiskerAndroid: { haptic() {}, painted() {} } })).toBeNull();
  });
});

describe('Android shell: the build script helpers', () => {
  it('finds adb in the SDK first, then on the PATH', () => {
    const has = new Set(['/home/x/android-sdk/platform-tools/adb', '/usr/bin/adb']);
    expect(findAdb((p) => has.has(p), { PATH: '/usr/bin' }, '/home/x')).toBe('/home/x/android-sdk/platform-tools/adb');
    expect(findAdb((p) => p === '/usr/bin/adb', { PATH: '/bin:/usr/bin' }, '/home/x')).toBe('/usr/bin/adb');
    expect(findAdb(() => false, { PATH: '/bin' }, '/home/x')).toBeNull();
    expect(sdkCandidates({ ANDROID_HOME: '/sdk' }, '/h')[0]).toBe('/sdk');
  });

  it('reads the device list and explains why there is nothing to install on', () => {
    const out = 'List of devices attached\nABC123\tdevice\nDEF456\tunauthorized\n\n';
    expect(readyDevices(out)).toEqual(['ABC123']);
    expect(deviceProblem([])).toMatch(/USB debugging/);
    expect(deviceProblem(['a', 'b'])).toMatch(/more than one/);
    expect(deviceProblem(['a'])).toBeNull();
  });
});
