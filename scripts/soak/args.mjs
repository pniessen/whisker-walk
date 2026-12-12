// Arguments for scripts/soak.mjs, and the replay command a crash report prints.
import { parseSize } from './diagnose.mjs';
import { isKnownCat, isKnownPlace } from './save.mjs';
import { GPU_LANES } from './classify.mjs';
import { PROFILES, PROFILE_NAMES } from './profiles.mjs';
import { parseFaults } from './faultplan.mjs';

export const USAGE = 'usage: soak.mjs --seed N --place reef|moon|<id> [--places a,b,c] --cat <preset|custom> [--tv 0|1] [--throttle K] [--minutes M] [--couch 0|1] [--out dir] [--chrome path] [--headed] [--hidden-tab 0|1] [--touch 0|1] [--self-test] [--eval-timeout S] [--boot-eval-timeout S] [--area-load-wait S] [--size WxH] [--quality low|auto] [--gpu software|intel|amd|mac] [--angle vulkan] [--profile desk|ipad7|phone|tv] [--rung 0-7] [--audio on|off] [--split 0|1] [--cycle SECONDS] [--plant throw|frame-throw|hang|crash|egress|fallback|wronggpu|leak|lose|stuck] [--browser chrome|safari] [--build web|ios] [--inject server|cdp] [--serve-only] [--lan] [--port N] [--faults all|none|F1,F3,...] [--fault-rate PER_MIN] [--fault-scale X] [--mem-cap 3G] [--rss-limit MB] [--stub-port N]';

export const PLANTS = Object.freeze(['throw', 'frame-throw', 'hang', 'crash', 'egress', 'fallback', 'wronggpu', 'leak', 'lose', 'stuck']);
// mac on darwin, software on linux, unless --gpu says otherwise
export const defaultGpu = (platform = process.platform) => (platform === 'darwin' ? 'mac' : 'software');

export const DEFAULTS = Object.freeze({
  seed: 1, place: 'reef', places: Object.freeze([]), cat: 'tabby', tv: 0, throttle: 1, minutes: 5, couch: 0, out: 'soak-out', chrome: null, headed: false, selfTest: false, evalTimeout: 20, bootEvalTimeout: 120, areaLoadWait: null, size: '1280x720', quality: 'auto', hiddenTab: 0, touch: 0, dist: 'dist',
  gpu: null, angle: null, profile: 'desk', rung: null, audio: 'on', split: 0, plant: null, cycle: 0,
  browser: 'chrome', build: 'web', inject: 'server', serveOnly: false, lan: false, port: 0,
  faults: [], faultRate: 1, faultScale: 1, memCap: null, rssLimit: null, stubPort: 0,
});

const int = (v, name, min, max) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new Error(`${name} must be a whole number from ${min} to ${max}, not "${v}"`);
  return n;
};
const flag = (v, name) => int(v, name, 0, 1);

export function parseSoakArgs(argv, platform = process.platform) {
  const o = { ...DEFAULTS };
  let tvSet = false;
  let throttleSet = false;
  let distSet = false;
  let placeSet = false;
  let faultsText = 'none';
  const val = (i, name) => {
    if (argv[i] === undefined) throw new Error(`${name} needs a value\n${USAGE}`);
    return argv[i];
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--seed') o.seed = int(val(++i, a), a, 0, 4294967295);
    else if (a === '--place') { o.place = val(++i, a); placeSet = true; }
    else if (a === '--places') { // a fixed rotation the bot plays, in this order
      o.places = val(++i, a).split(',').filter(Boolean);
      if (!o.places.length) throw new Error(`--places needs at least one place, not "${argv[i]}"`);
      for (const p of o.places) if (!isKnownPlace(p)) throw new Error(`unknown place "${p}"`);
    }
    else if (a === '--cat') o.cat = val(++i, a);
    else if (a === '--tv') { o.tv = flag(val(++i, a), a); tvSet = true; }
    else if (a === '--couch') o.couch = flag(val(++i, a), a);
    else if (a === '--touch') o.touch = flag(val(++i, a), a);
    else if (a === '--hidden-tab') o.hiddenTab = flag(val(++i, a), a);
    else if (a === '--throttle') { o.throttle = int(val(++i, a), a, 1, 20); throttleSet = true; }
    else if (a === '--minutes') {
      const m = Number(val(++i, a));
      if (!(m > 0 && m <= 600)) throw new Error(`--minutes must be above 0 and at most 600, not "${argv[i]}"`);
      o.minutes = m;
    } else if (a === '--out') o.out = val(++i, a);
    else if (a === '--dist') { o.dist = val(++i, a); distSet = true; }
    else if (a === '--chrome') o.chrome = val(++i, a);
    else if (a === '--headed') o.headed = true;
    else if (a === '--self-test') o.selfTest = true;
    else if (a === '--eval-timeout') o.evalTimeout = int(val(++i, a), a, 5, 3600);
    else if (a === '--boot-eval-timeout') o.bootEvalTimeout = int(val(++i, a), a, 5, 3600);
    else if (a === '--area-load-wait') o.areaLoadWait = int(val(++i, a), a, 5, 3600);
    else if (a === '--size') { o.size = val(++i, a); parseSize(o.size); }
    else if (a === '--quality') { o.quality = val(++i, a); if (!['low', 'auto'].includes(o.quality)) throw new Error('--quality is low or auto'); }
    else if (a === '--gpu') { o.gpu = val(++i, a); if (!GPU_LANES.includes(o.gpu)) throw new Error(`--gpu is ${GPU_LANES.join('|')}, not "${o.gpu}"`); }
    else if (a === '--angle') { o.angle = val(++i, a); if (o.angle !== 'vulkan') throw new Error('--angle is vulkan'); }
    else if (a === '--profile') { o.profile = val(++i, a); if (!PROFILE_NAMES.includes(o.profile)) throw new Error(`--profile is ${PROFILE_NAMES.join('|')}, not "${o.profile}"`); }
    else if (a === '--rung') o.rung = int(val(++i, a), a, 0, 7);
    else if (a === '--audio') { o.audio = val(++i, a); if (!['on', 'off'].includes(o.audio)) throw new Error('--audio is on or off'); }
    else if (a === '--split') o.split = flag(val(++i, a), a);
    else if (a === '--cycle') o.cycle = int(val(++i, a), a, 0, 3600);
    else if (a === '--browser') { o.browser = val(++i, a); if (!['chrome', 'safari'].includes(o.browser)) throw new Error(`--browser is chrome|safari, not "${o.browser}"`); }
    else if (a === '--build') { o.build = val(++i, a); if (!['web', 'ios'].includes(o.build)) throw new Error(`--build is web|ios, not "${o.build}"`); }
    else if (a === '--inject') { o.inject = val(++i, a); if (!['server', 'cdp'].includes(o.inject)) throw new Error(`--inject is server|cdp, not "${o.inject}"`); }
    else if (a === '--serve-only') o.serveOnly = true;
    else if (a === '--lan') o.lan = true;
    else if (a === '--port') o.port = int(val(++i, a), a, 0, 65535);
    else if (a === '--faults') faultsText = val(++i, a);
    else if (a === '--fault-rate') { o.faultRate = Number(val(++i, a)); if (!(o.faultRate > 0 && o.faultRate <= 60)) throw new Error(`--fault-rate is faults per minute, above 0 and at most 60, not "${argv[i]}"`); }
    else if (a === '--fault-scale') { o.faultScale = Number(val(++i, a)); if (!(o.faultScale >= 0.01 && o.faultScale <= 10)) throw new Error(`--fault-scale is from 0.01 to 10, not "${argv[i]}"`); }
    else if (a === '--mem-cap') { o.memCap = val(++i, a); if (!/^[1-9]\d{0,3}[MG]$/.test(o.memCap)) throw new Error(`--mem-cap is a size such as 3G or 2500M, not "${o.memCap}"`); }
    else if (a === '--rss-limit') o.rssLimit = int(val(++i, a), a, 0, 65536);
    else if (a === '--stub-port') o.stubPort = int(val(++i, a), a, 1, 65535);
    else if (a === '--plant') { o.plant = val(++i, a); if (!PLANTS.includes(o.plant)) throw new Error(`--plant is ${PLANTS.join('|')}, not "${o.plant}"`); }
    else throw new Error(`unexpected argument: ${a}\n${USAGE}`);
  }
  // a profile supplies what was not said: its throttle and its TV layout
  if (!throttleSet) o.throttle = PROFILES[o.profile].throttle;
  if (!tvSet) o.tv = PROFILES[o.profile].tv;
  if (o.browser === 'safari') {
    if (platform !== 'darwin') throw new Error('--browser safari needs macOS (safaridriver ships only there); use --browser chrome on this machine');
    if (o.inject === 'cdp') throw new Error('--browser safari has no DevTools: the bot comes from the server (--inject server)');
    if (o.plant === 'crash' || o.plant === 'stuck' || o.plant === 'fallback' || o.plant === 'wronggpu') throw new Error(`--plant ${o.plant} needs Chrome (DevTools or GL flags)`);
  }
  if (!placeSet && o.places.length) o.place = o.places[0]; // the run starts where the rotation does
  o.faults = parseFaults(faultsText, { hasStub: o.stubPort > 0 });
  if (o.faults.length && o.browser === 'safari') throw new Error('--faults needs Chrome (DevTools); Safari faults are not built yet');
  if (o.memCap && platform !== 'linux') throw new Error('--mem-cap needs Linux (systemd-run); on this machine use --rss-limit');
  if (o.lan && !o.serveOnly) throw new Error('--lan goes with --serve-only (a real device opens the address)');
  if (o.serveOnly) o.inject = 'server';
  if (!distSet) o.dist = o.build === 'ios' ? 'ios/web' : 'dist';
  o.gpu ??= defaultGpu(platform);
  const hw = o.gpu === 'intel' || o.gpu === 'amd';
  if (hw && platform !== 'linux') throw new Error(`--gpu ${o.gpu} needs Linux`);
  if (o.gpu === 'mac' && platform !== 'darwin') throw new Error('--gpu mac needs macOS');
  if (o.angle && o.gpu !== 'amd') throw new Error('--angle vulkan goes with --gpu amd');
  if (o.plant === 'wronggpu' && o.gpu !== 'amd') throw new Error('--plant wronggpu needs --gpu amd');
  if (o.plant === 'fallback' && !hw) throw new Error('--plant fallback needs --gpu intel or amd');
  if (hw) o.headed = o.plant !== 'fallback'; // the hardware lanes are always headed, except the fallback plant (headless SwiftShader, lane kept)
  if (!isKnownPlace(o.place)) throw new Error(`unknown place "${o.place}"`);
  if (!isKnownCat(o.cat)) throw new Error(`unknown cat "${o.cat}"`);
  return o;
}

// The exact command that repeats a run (same seed, same flags).
export function replayCommand(o) {
  const parts = ['node', 'scripts/soak.mjs', '--seed', o.seed, '--place', o.place, '--cat', o.cat, '--tv', o.tv, '--throttle', o.throttle,
    '--minutes', o.minutes, '--couch', o.couch, '--hidden-tab', o.hiddenTab, '--touch', o.touch];
  if (o.places?.length) parts.push('--places', o.places.join(','));
  parts.push('--gpu', o.gpu);
  if (o.angle) parts.push('--angle', o.angle);
  parts.push('--profile', o.profile);
  if (o.rung !== null) parts.push('--rung', o.rung);
  if (o.audio !== DEFAULTS.audio) parts.push('--audio', o.audio);
  if (o.split) parts.push('--split', o.split);
  if (o.cycle) parts.push('--cycle', o.cycle);
  if (o.plant) parts.push('--plant', o.plant);
  if (o.faults?.length) parts.push('--faults', o.faults.join(','), '--fault-rate', o.faultRate);
  if (o.faults?.length && o.faultScale !== 1) parts.push('--fault-scale', o.faultScale);
  if (o.stubPort) parts.push('--stub-port', o.stubPort);
  if (o.memCap) parts.push('--mem-cap', o.memCap);
  if (o.rssLimit !== null && o.rssLimit !== undefined) parts.push('--rss-limit', o.rssLimit);
  if (o.selfTest) parts.push('--self-test');
  if (o.browser !== 'chrome') parts.push('--browser', o.browser);
  if (o.build !== 'web') parts.push('--build', o.build);
  if (o.inject !== 'server') parts.push('--inject', o.inject);
  if (o.headed && o.gpu !== 'intel' && o.gpu !== 'amd') parts.push('--headed');
  if (o.evalTimeout !== DEFAULTS.evalTimeout) parts.push('--eval-timeout', o.evalTimeout);
  if (o.bootEvalTimeout !== DEFAULTS.bootEvalTimeout) parts.push('--boot-eval-timeout', o.bootEvalTimeout);
  if (o.areaLoadWait !== DEFAULTS.areaLoadWait) parts.push('--area-load-wait', o.areaLoadWait);
  if (o.size !== DEFAULTS.size) parts.push('--size', o.size);
  if (o.quality !== DEFAULTS.quality) parts.push('--quality', o.quality);
  return parts.join(' ');
}

// A run's folder name: sorts by time, says what it was.
export function runName(o, stamp) {
  return `${stamp}-${o.place}-${o.cat}-s${o.seed}-tv${o.tv}-t${o.throttle}-c${o.couch}`;
}
