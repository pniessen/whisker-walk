// =============================================================================
// THE GREENHOUSE'S SOUND BEDS (beauty pass 14, 2026-11-28). Lazy chunk code, made once a walk by greenhouselife.js when the walk hands it the
// game's audio; update(dt, catPos, o) every frame, dispose() at the walk's end. Soft, slow layers that follow where she stands and
// cross-fade over about three seconds, on top of greenhousesound.js's near sounds (they add to it, they do not repeat it):
//   * BEES at the flower beds the near sounds do not cover (the hibiscus pair and the kitchen bed), by day, a low hum that swells and fades;
//   * WATER by the fountain, in the court: small falling plinks with a soft echo;
//   * THE WIND-CHIME by the return arch's door: a few high pentatonic bell notes, now and then;
//   * THE GLASS CREAKING in the sun, under the Palm House's roof: a low slow groan, now and then, only when the sun is on it;
//   * THE RADIO (the gardener's, on the potting bench, afternoons): a soft six-note tune, ONE phrase at a time, heard within a few metres.
//   * (pass 15) CRICKETS by the cold frames after dark, and the DRIP of the rain barrel (steadier in rain).
//   * (pass 17) THE WATERING CAN's slow drip beside the potting bench's can, and THE WIND IN THE VENTS under the Palm House's roof (a soft flutter).
// CAP (capBeds): the eight beds share one ceiling: when their levels add to more than one they are scaled down together, so standing where
// two meet is never louder than one.
// Every note is one or two oscillators through their own gain envelope into the game's master (audio.getMaster()); each note takes ONE voice
// of the shared ledger (greenhousebudget.js voiceFree, as an ambient sound). MUTED: while audio.isMuted?.() is anything but false nothing
// plays and the context is never asked for (an audio without isMuted, a stub, is silent). A suspended or closed context plays nothing; a
// context that throws silences the rest of the walk. Sound is not motion: reduced motion changes nothing here. Timing is by hash01 streams
// of the salt below plus the hour handed in (never a clock of its own).
// =============================================================================
import { hash01 } from './warehouselook.js';
import { loudness } from './roofssound.js';
import * as P from './greenhouseplan.js';
import { voiceFree } from './greenhousebudget.js';
import { phaseOf, RADIO } from './greenhousegardener.js';

export const BEDS_SALT = 0x6e7a0;
export const BEDS = Object.freeze(['bees', 'water', 'chime', 'creak', 'crickets', 'drip', 'can', 'vents']);
export const EVERY = /** @type {Readonly<Record<string, number[]>>} */ (Object.freeze({ bees: [2.6, 4.2], water: [0.5, 1.1], chime: [3.5, 8], creak: [8, 15], radio: [6, 10], crickets: [1.1, 2.2], drip: [1.4, 3], can: [1.9, 3.1], vents: [4, 8] }));
export const GAIN = /** @type {Readonly<Record<string, number>>} */ (Object.freeze({ bees: 0.007, water: 0.008, chime: 0.006, creak: 0.008, radio: 0.011, crickets: 0.005, drip: 0.007, can: 0.006, vents: 0.006 }));
export const EAR = Object.freeze({ bees: 7, water: 10, chime: 9, radio: 11, crickets: 9, drip: 7, can: 6, vents: 7 });
export const FADE = 0.35; // per second: a bed's level moves this share of the way to its target each second (about three seconds across)
export const CAP = 1;
const FLOOR = 0.0001;
const QUIET = 0.0003;
const TUNE = Object.freeze([392, 440, 523.25, 440, 392, 329.63]); // a small soft pentatonic phrase
const BELLS = Object.freeze([1046.5, 1174.7, 1318.5, 1568, 1760]);
const BEE_SPOTS = Object.freeze([...P.HIBISCUS_SPOTS, [P.KITCHEN_BED.x, P.KITCHEN_BED.z]]);
const CRICKET_SPOTS = Object.freeze(P.COLD_FRAMES.map((f) => [f.x, f.z]));
const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {number} */ x, /** @type {number} */ z) => Math.hypot(a.x - x, a.z - z);

/** the beds' ceiling: levels that add to more than CAP are scaled down together (pure) */
export function capBeds(/** @type {Record<string, number>} */ levels) {
  const sum = Object.values(levels).reduce((t, v) => t + Math.max(0, v), 0);
  const k = sum > CAP ? CAP / sum : 1;
  const out = /** @type {Record<string, number>} */ ({});
  for (const key of Object.keys(levels)) out[key] = Math.max(0, levels[key]) * k;
  return out;
}

/** where each bed WANTS to be now, 0..1 (pure): her place, whether she is under the glass, the weather, the hour */
export function targets(/** @type {{ x: number, z: number }} */ catPos, { under = false, raining = false, sun = 0, dusk = false, hour = 12, wind = 0, can = null } = /** @type {any} */ ({})) {
  const h = Number.isFinite(hour) ? ((hour % 24) + 24) % 24 : 12;
  const day = !dusk && h >= 6.5 && h < 18;
  let bees = 0;
  if (day && !raining) for (const [x, z] of BEE_SPOTS) bees = Math.max(bees, loudness(dist(catPos, x, z), EAR.bees));
  const water = loudness(dist(catPos, P.FOUNTAIN.x, P.FOUNTAIN.z), EAR.water) * (under ? 0.5 : 1) * (raining ? 0.6 : 1);
  const chime = loudness(dist(catPos, P.RETURN_ARCH.x, P.RETURN_ARCH.z), EAR.chime) * (raining ? 0.5 : 1);
  const creak = under && !raining && (sun > 0.3 || (day && h >= 11 && h < 16)) ? Math.max(0.5, sun) : 0;
  // pass 15: crickets by the cold frames after dark, and the drip of the rain barrel (steadier in rain)
  let crickets = 0;
  if (!day || dusk) for (const [x, z] of CRICKET_SPOTS) crickets = Math.max(crickets, loudness(dist(catPos, x, z), EAR.crickets) * (raining ? 0.3 : 1));
  const drip = Math.min(1, loudness(dist(catPos, P.RAIN_BARREL.x, P.RAIN_BARREL.z), EAR.drip) * (raining ? 1.6 : 0.6));
  // pass 17: the can's drip by the potting bench (day or night, quieter in rain), and the breeze in the roof vents (under the glass, stronger with wind)
  // (pass 19: it follows the can itself: handed its place and whether it hangs at its hook, the drip is heard only while the can is home, and from where it hangs)
  const canAt = can && Number.isFinite(can.x) && Number.isFinite(can.z) ? can : { x: P.POTTING.canHome.x, z: P.POTTING.canHome.z, home: true };
  const canLevel = canAt.home === false ? 0 : loudness(dist(catPos, canAt.x, canAt.z), EAR.can) * (raining ? 0.4 : 0.8);
  const vents = under ? Math.min(1, 0.35 + 0.65 * Math.max(0, Math.min(1, +wind || 0))) : 0;
  return { bees, water, chime, creak, crickets, drip, can: canLevel, vents };
}

export function createBeds(/** @type {import('../types/net').AudioApi} */ audio, /** @type {{ hour?: number, dusk?: boolean, reducedMotion?: boolean }} */ { hour = 12, dusk = false, reducedMotion = false } = {}) {
  let ac = /** @type {AudioContext | null} */ (null), master = /** @type {AudioNode | null} */ (null), broken = false, disposed = false;
  const live = new Set();
  const lv = /** @type {Record<string, number>} */ ({ bees: 0, water: 0, chime: 0, creak: 0, crickets: 0, drip: 0, can: 0, vents: 0 });
  const count = /** @type {Record<string, number>} */ ({ bees: 0, water: 0, chime: 0, creak: 0, radio: 0, crickets: 0, drip: 0, can: 0, vents: 0 });
  const due = /** @type {Record<string, number>} */ ({});
  const ST = /** @type {Record<string, number>} */ ({ bees: 1, water: 2, chime: 3, creak: 4, radio: 5, crickets: 6, drip: 7, can: 8, vents: 9 });
  let walk = 0, radioUntil = 0;
  const radioOn = phaseOf(hour, { dusk }).radio > 0.5; // (the clock is the hour handed in; sound is not motion, so reduced motion does not change it)
  const gap = (/** @type {string} */ k) => { const [a, b] = EVERY[k]; return a + (b - a) * hash01(count[k], 1, BEDS_SALT + ST[k]); };
  for (const k of Object.keys(count)) due[k] = gap(k) * hash01(0, 2, BEDS_SALT + ST[k]);
  const muted = () => audio?.isMuted?.() !== false;
  void reducedMotion;

  const hush = () => { for (const o of live) { try { o.stop?.(); o.disconnect?.(); } catch { /* gone */ } } live.clear(); };
  const bus = () => {
    if (broken || disposed) return null;
    if (!ac) { try { ac = audio.getContext() ?? null; master = ac ? audio.getMaster() ?? null : null; } catch { broken = true; ac = null; return null; } }
    if (!ac || !master || ac.state === 'suspended' || ac.state === 'closed') return null;
    return ac;
  };
  // one oscillator: f -> to over dur, rising over `rise` then falling away; it takes no voice of its own (the note that made it did)
  function tone(/** @type {AudioContext} */ c, /** @type {OscillatorType} */ type, /** @type {number} */ f, /** @type {number} */ to, /** @type {number} */ at, /** @type {number} */ dur, /** @type {number} */ amp, /** @type {number} */ rise) {
    const t0 = c.currentTime + at, osc = c.createOscillator(), g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f, t0);
    osc.frequency.linearRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(FLOOR, t0);
    g.gain.linearRampToValueAtTime(Math.max(FLOOR, amp), t0 + Math.min(rise, dur / 2));
    g.gain.exponentialRampToValueAtTime(FLOOR, t0 + dur);
    osc.connect(g).connect(/** @type {AudioNode} */ (master));
    osc.start(t0); osc.stop(t0 + dur + 0.03);
    live.add(osc);
    osc.onended = () => { live.delete(osc); try { osc.disconnect(); g.disconnect(); } catch { /* gone */ } };
  }
  function make(/** @type {string} */ k, /** @type {number} */ level) {
    const c = bus();
    const amp = GAIN[k] * level;
    if (!c || amp < QUIET) return false;
    const h = hash01(count[k], 3, BEDS_SALT + ST[k]);
    const len = k === 'bees' ? 2.6 : k === 'creak' ? 1.5 : k === 'chime' ? 1.9 : k === 'radio' ? TUNE.length * 0.42 + 0.5 : k === 'crickets' ? 0.5 : k === 'vents' ? 1.6 : 0.4;
    if (!voiceFree(audio, len, false)) return false;
    try {
      if (k === 'bees') { const f = 150 + 40 * h; tone(c, 'sine', f, f * 1.15, 0, 2.6, amp, 1.0); tone(c, 'sine', f * 1.51, f * 1.7, 0.1, 2.3, amp * 0.45, 1.0); }
      else if (k === 'water') { const f = 1500 + 900 * h; tone(c, 'sine', f, f * 0.45, 0, 0.1, amp, 0.01); tone(c, 'sine', f * 0.8, f * 0.4, 0.28, 0.12, amp * 0.4, 0.01); }
      else if (k === 'chime') { const n = 1 + Math.floor(2 * hash01(count[k], 4, BEDS_SALT + ST[k]) + 0.5); for (let i = 0; i < n; i++) { const b = BELLS[Math.floor(hash01(count[k], 5 + i, BEDS_SALT + ST[k]) * BELLS.length) % BELLS.length]; tone(c, 'sine', b, b * 0.998, i * 0.2, 1.7, amp, 0.005); } }
      else if (k === 'creak') { const f = 105 + 25 * h; tone(c, 'sine', f, f * 0.72, 0, 1.4, amp, 0.4); tone(c, 'triangle', f * 1.45, f * 1.05, 0.12, 1.1, amp * 0.35, 0.4); }
      else if (k === 'crickets') { const f = 3700 + 400 * h; for (let i = 0; i < 3; i++) tone(c, 'sine', f, f * 1.02, i * 0.13, 0.08, amp, 0.02); }
      else if (k === 'drip') { const f = 760 + 260 * h; tone(c, 'sine', f * 1.4, f * 0.7, 0, 0.14, amp, 0.01); tone(c, 'sine', f * 0.9, f * 0.5, 0.2, 0.16, amp * 0.35, 0.01); }
      else if (k === 'can') { const f = 1150 + 300 * h; tone(c, 'sine', f * 1.25, f * 0.6, 0, 0.09, amp, 0.008); tone(c, 'sine', f * 0.7, f * 0.45, 0.13, 0.1, amp * 0.3, 0.01); }
      else if (k === 'vents') { const f = 480 + 90 * h; tone(c, 'sine', f, f * 1.12, 0, 1.6, amp, 0.6); tone(c, 'sine', f * 1.5, f * 1.4, 0.15, 1.3, amp * 0.4, 0.6); }
      else if (k === 'radio') { TUNE.forEach((f, i) => tone(c, 'triangle', f, f, i * 0.42, 0.5, amp, 0.04)); radioUntil = walk + len; }
    } catch { broken = true; return false; }
    return true;
  }

  return {
    levels: lv,
    update(/** @type {number} */ dt, /** @type {{ x: number, z: number } | null | undefined} */ catPos, o = {}) {
      if (disposed || !audio || !catPos) return;
      const step = dt > 0 ? dt : 0;
      walk += step;
      const quiet = muted();
      if (quiet) hush();
      const want = /** @type {Record<string, number>} */ (targets(catPos, { ...o, dusk, hour }));
      for (const k of BEDS) lv[k] += (want[k] - lv[k]) * Math.min(1, step * FADE); // the slow cross-fade
      const share = capBeds(lv);
      for (const k of Object.keys(count)) {
        if (walk < due[k]) continue;
        let l = quiet ? 0 : k === 'radio' ? (radioOn && walk >= radioUntil ? loudness(dist(catPos, RADIO.x, RADIO.z), EAR.radio) : 0) : share[k];
        if (l > 0.05) make(k, l);
        count[k]++;
        due[k] = walk + gap(k);
      }
    },
    dispose() { disposed = true; hush(); },
  };
}
