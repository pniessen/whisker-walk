// =============================================================================
// THE GREENHOUSE'S WEATHER AS EVENTS (beauty pass 6, 2026-11-28). No mesh, no triangle, no caster: uniforms on materials that already exist,
// plus ONE pooled Points (pollen in a sun burst, fireflies drifting into the hall at the dusk glow).
//   * RAIN ON GLASS: heavy rain streaks the whole roof (greenhouseglass.js), the floor's light turns into wobbly caustics, the lamp pools
//     warm up (greenhouselife.js reads state.cosy), the patter drums in gusts and thunder rolls far away (greenhousesound.js reads state.rain).
//   * A SUN BURST (dry day walks, and after a rain): crisp window-pane squares of light across the beds, pollen floating, the plants perk up.
//   * A MORNING HAZE (the real clock, 5 to 11:30): the garden lies in a warm haze that lifts over the first minute and a half of the walk.
//   * A DUSK GLOW (dusk walks, and the real evening): the lamp pools swell and fireflies drift in through the hall.
//   * A RARE WIND: every plant sways in sync, a whoosh through the vents.
//   * (pass 13) WEATHER SEEN FROM INSIDE: in rain, drops run down the south glass in runnels; in a heavy rain, now and then a storm flash lights the
//     floor's window-pane squares for a breath (two soft pulses, at most one storm in 70 s, none in reduced motion) and a muffled roll follows
//     on the walk's own audio; in the rare hail a few white ticks bounce on the tiles round her, with tiny ticks of sound; and on a dry sunny
//     morning soft steam rises from the beds. All of it on the one Points this module already has (extra slots), nothing else new.
// Pure functions of the walk's clock, the weather the walk hands in and the hash of the walk (no random number, no clock of its own).
// Reduced motion: no timed events (a still house; only the rain itself shows, as still caustics). Lite: fewer points, no haze.
// =============================================================================
import * as THREE from 'three';
import { hash01 } from './warehouselook.js';
import { GH_STORY_SALT } from './greenhousestory.js';
import { DAPPLE_FX, SHAFT_SPOTS, NIGHT } from './greenhouseglass.js';
import { PERK, WIND } from './greenhouseplants.js';
import * as P from './greenhouseplan.js';
import { voiceFree } from './greenhousebudget.js';

const SALT = GH_STORY_SALT + 70;
export const SUN_SLOT = 160; // s: one chance of a sun burst per slot (the first slot always has one, early)
export const WIND_SLOT = 330;
export const STORM_SLOT = 70, HAIL_SLOT = 150, HAIL_LEN = 12, STEAM_LIFT = 150;
export const SUN_LEN = 30, GLOW_LEN = 44, WIND_LEN = 14, POST_RAIN = 34, HAZE_LIFT = 95;
const sm = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const env = (/** @type {number} */ t, /** @type {number} */ at, /** @type {number} */ len, ramp = 3.5) => sm(0, ramp, t - at) * sm(0, ramp, at + len - t); // up, hold, down

// one timed event of a repeating slot: the slot's start (early in the first slot) and its envelope; slot 0 is always on
/** @param {number} clock @param {number} slot @param {number} len @param {number} salt @param {number} chance @param {number} first0 @param {number} first1 */
function slotEnv(clock, slot, len, salt, chance, first0, first1) {
  const n = Math.floor(clock / slot), at = n * slot + (n === 0 ? first0 + (first1 - first0) * hash01(n, 1, SALT + salt) : 25 + (slot - len - 50) * hash01(n, 1, SALT + salt));
  if (n > 0 && hash01(n, 2, SALT + salt) >= chance) return 0;
  return env(clock, at, len);
}

// what the weather is doing now, 0..1 each (a pure function; the walk smooths nothing more)
export function eventsAt(/** @type {number} */ clock, { rain = 0, dusk = false, day = { morning: 0, warm: 0 }, sinceRain = 1e9, reducedMotion = false } = /** @type {any} */ ({})) {
  const dry = 1 - Math.min(1, rain * 1.5);
  const timed = reducedMotion ? 0 : 1;
  const sun = dusk ? 0 : Math.max(slotEnv(clock, SUN_SLOT, SUN_LEN, 1, 0.75, 22, 45) * timed, reducedMotion ? 0 : env(sinceRain, 0, POST_RAIN, 3.5)) * dry;
  const haze = dusk || reducedMotion ? 0 : Math.min(1, day.morning * 1.4) * (1 - sm(20, HAZE_LIFT, clock)) * dry;
  const evening = dusk ? 1 : sm(0.25, 0.6, day.warm);
  const glow = evening * (reducedMotion ? 0 : slotEnv(clock, 130, GLOW_LEN, 3, 0.8, 14, 34)) * dry;
  const wind = reducedMotion ? 0 : slotEnv(clock, WIND_SLOT, WIND_LEN, 4, 0.4, 60, 120) * (0.7 + 0.3 * Math.sin(clock * 0.9));
  // pass 13: steam off the beds on a dry morning (it thins over the walk's first minutes), a storm flash and hail in a heavy rain (none in reduced motion)
  const steam = dusk || reducedMotion ? 0 : Math.min(1, day.morning * 1.4) * sm(1, 8, clock) * (1 - sm(STEAM_LIFT * 0.4, STEAM_LIFT, clock)) * dry;
  const heavy = sm(0.7, 0.95, rain), storm = reducedMotion ? 0 : heavy;
  const ns = Math.floor(clock / STORM_SLOT), fs = clock - (ns * STORM_SLOT + 18 + 30 * hash01(ns, 1, SALT + 8));
  const flash = storm > 0 && hash01(ns, 2, SALT + 8) < 0.7 && fs >= 0 && fs < 0.5 ? Math.min(1, Math.max(0, 1 - fs / 0.14) + (fs > 0.2 ? 0.6 * Math.max(0, 1 - (fs - 0.2) / 0.2) : 0)) * storm : 0;
  const hail = reducedMotion ? 0 : slotEnv(clock, HAIL_SLOT, HAIL_LEN, 9, 0.35, 30, 70) * sm(0.8, 0.97, rain);
  return { rain, sun, haze, glow, wind: Math.max(0, wind), cosy: Math.max(rain * 0.45, glow * 0.5), steam, flash, hail };
}

export function dotSprite() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d')), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createWeatherFx({ scene, reducedMotion = false, lite = false, dusk = false, day = { morning: 0, warm: 0 }, force = null, audio = null } = /** @type {any} */ ({})) {
  const POL = lite ? 8 : 18, FF = lite ? 5 : 11, RUN = lite ? 4 : 8, STM = lite ? 4 : 8, HAL = lite ? 3 : 6, N = POL + FF + RUN + STM + HAL;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 4), size = new Float32Array(N);
  for (let i = 0; i < N; i++) size[i] = i < POL ? 0.7 : i < POL + FF ? 1.8 : i < POL + FF + RUN ? 7 : i < POL + FF + RUN + STM ? 11 : 4; // (pass 13: runnel drops, steam puffs, hail ticks; pass 14: bigger and deeper in colour so they read at the play camera) // beauty pass 7: pollen small and gold, fireflies big enough to read from the camera behind her
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
  const sprite = dotSprite();
  const mat = new THREE.PointsMaterial({ size: 0.36, map: sprite, vertexColors: true, transparent: true, depthWrite: false, fog: false, sizeAttenuation: true });
  mat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSize;').replace('gl_PointSize = size;', 'gl_PointSize = size * aSize;'); };
  mat.customProgramCacheKey = () => 'greenhouse-weather-v3';
  const points = new THREE.Points(geo, mat);
  points.name = 'greenhouse:weather';
  points.frustumCulled = false;
  Object.assign(points.userData, { noCast: true, noContactShadow: true, noMerge: true });
  points.castShadow = false;
  points.visible = false;
  scene?.add(points);
  const fog = scene?.fog ?? null;
  let fk = 1; // the share of the far fog reach now taken by the haze (undone by division, so the game's own changes to the fog stand)
  let clock = 0, rain = 0, sinceRain = 1e9, was = false, disposed = false;
  const state = { rain: 0, sun: 0, haze: 0, glow: 0, wind: 0, cosy: 0, steam: 0, flash: 0, hail: 0 };
  let flashing = false, nextTick = 0;
  // sound only on the walk's own audio object, only while it is unmuted: a soft sine (the muffled roll after a flash, the little hail ticks)
  const tone = (/** @type {number} */ f, /** @type {number} */ to, /** @type {number} */ at, /** @type {number} */ len, /** @type {number} */ gain) => {
    try {
      if (!audio || typeof audio !== 'object' || audio.isMuted?.() !== false || !voiceFree(audio, at + len)) return;
      const ac = audio.getContext?.(); if (!ac || ac.state === 'closed' || ac.state === 'suspended') return;
      const t0 = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
      o.frequency.setValueAtTime(f, t0); o.frequency.linearRampToValueAtTime(to, t0 + len);
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(gain, t0 + Math.min(0.4, len / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
      o.connect(g); g.connect(audio.getMaster?.() ?? ac.destination); o.start(t0); o.stop(t0 + len + 0.03);
    } catch { /* sound is optional */ }
  };
  const extras = (/** @type {number} */ t, /** @type {{ x: number, z: number } | null} */ cat) => { // runnels, steam, hail: the slots after the pollen and fireflies
    let i = POL + FF;
    const cx = cat?.x ?? 0, cz = cat?.z ?? 0, rm = reducedMotion ? 0 : 1, wet = state.rain > 0.25 ? Math.min(1, (state.rain - 0.25) * 2) : 0;
    for (let k = 0; k < RUN; k++, i++) { // a drop sliding down the south glass, wobbling, a trail of wet behind
      const h = hash01(k, 7, SALT), u = (rm * t * (0.09 + 0.07 * h) + h * 9) % 1, y = reducedMotion ? 0.6 + 2.6 * h : 3.3 - 3.0 * u;
      pos.set([-12.5 + 25 * hash01(k, 8, SALT) + rm * 0.05 * Math.sin(t * 2.3 + k), y, P.PALM_HOUSE.z1 + 0.14], i * 3);
      col.set([0.22, 0.5, 0.92, wet * 1 * Math.min(1, u * 6) * (reducedMotion ? 0.7 : 1)], i * 4);
    }
    for (let k = 0; k < STM; k++, i++) { // steam: slow warm-white curls rising off the beds
      const beds = [P.KITCHEN_BED, P.KITCHEN_BED, P.CATNIP_BEDS[0], P.CATNIP_BEDS[1]], b = beds[k % 4], h = hash01(k, 9, SALT), u = (t * (0.07 + 0.04 * h) + h * 5) % 1;
      pos.set([b.x + (hash01(k, 10, SALT) - 0.5) * b.w + 0.25 * Math.sin(t * 0.8 + k * 2), 0.55 + 1.7 * u, b.z + (hash01(k, 11, SALT) - 0.5) * b.d], i * 3);
      col.set([1, 0.96, 0.85, Math.min(1, state.steam * 0.98 * Math.sin(Math.PI * u) ** 0.6)], i * 4);
    }
    for (let k = 0; k < HAL; k++, i++) { // hail: white ticks bouncing on the tiles round her
      const h = hash01(k, 12, SALT), ph = (t * (2.2 + h) + h * 4) % 1, bounce = 4 * ph * (1 - ph);
      pos.set([cx - 4.5 + 9 * h + 1.5 * Math.sin(k * 3.1), 0.08 + 0.5 * bounce, cz - 6 + 5 * hash01(k, 13, SALT)], i * 3);
      col.set([0.96, 0.99, 1, state.hail * 0.95], i * 4);
    }
  };

  /** @param {number} t @param {number} s @param {number} g @param {number} cx @param {number} cz */
  function swarm(t, s, g, cx, cz) {
    const rm = reducedMotion ? 0 : 1;
    for (let i = 0; i < POL; i++) { // pollen: slow loops round the sun shafts, warm gold
      const [sx, sz] = SHAFT_SPOTS[i % SHAFT_SPOTS.length], h = hash01(i, 3, SALT), a = rm * t * (0.12 + 0.1 * h) + h * 6.3;
      pos.set([sx + 2.6 * Math.sin(a) * (0.5 + h), 0.5 + 2.2 * ((h * 7 + rm * t * 0.05) % 1), sz + 2.6 * Math.cos(a * 0.8) * (0.5 + h)], i * 3);
      col.set([1, 0.62, 0.1, s * (0.8 + 0.2 * Math.sin(rm * t * 1.3 + h * 20) ** 2)], i * 4);
    }
    for (let j = 0; j < FF; j++) { // fireflies: drifting in through the hall, blinking
      const h = hash01(j, 4, SALT), a = rm * t * 0.25 + h * 6.3, i = POL + j;
      pos.set([cx - 4 + 8 * h + 1.0 * Math.sin(a), 0.5 + 1.2 * hash01(j, 5, SALT) + 0.3 * Math.sin(a * 1.7), cz - 5 + 5.5 * hash01(j, 6, SALT) + 1.0 * Math.cos(a * 0.9)], i * 3); // round her, ahead and to the sides (closer in since pass 7: a row she can see)
      col.set([0.62, 0.9, 0.18, g * (reducedMotion ? 0.9 : 0.4 + 0.6 * Math.max(0, Math.sin(t * 1.2 + h * 20)) ** 2)], i * 4);
    }
  }

  return {
    points,
    state,
    update(/** @type {number} */ dt, /** @type {number} */ t, raining = false, cat = /** @type {{ x: number, z: number } | null} */ (null)) {
      if (disposed) return;
      const step = dt > 0 ? dt : 0;
      clock += step;
      if (was && !raining) sinceRain = 0; else sinceRain += step;
      was = raining;
      rain += ((raining ? 1 : 0) - rain) * Math.min(1, step * 1.2);
      Object.assign(state, eventsAt(clock, { rain: reducedMotion ? (raining ? 1 : 0) : rain, dusk, day, sinceRain, reducedMotion }));
      if (force && typeof force === 'object') for (const k of Object.keys(force)) state[/** @type {keyof typeof state} */ (k)] = force[k]; // (pictures and tests)
      void t;
      if (state.flash > 0.02 && !flashing) { flashing = true; tone(64, 38, 1.4 + 0.5 * hash01(Math.floor(clock / STORM_SLOT), 3, SALT + 8), 2.6, 0.012); tone(48, 30, 2.2, 2.2, 0.009); } else if (state.flash <= 0.02) flashing = false; // a muffled roll after the flash
      if (state.hail > 0.3 && clock >= nextTick) { nextTick = clock + 0.22 + 0.2 * hash01(Math.floor(clock * 5), 4, SALT + 8); tone(5200 + 900 * hash01(Math.floor(clock * 5), 5, SALT + 8), 3800, 0, 0.02, 0.0045 * state.hail); }
      DAPPLE_FX.sun.value = Math.max(state.sun, state.glow * 0.55, state.flash * 0.9); DAPPLE_FX.wet.value = state.rain * (1 - 0.5 * Math.min(1, NIGHT.value)); // pass 10: rain caustics were the brightest thing in a night hall
      PERK.value = Math.min(1, state.sun * 1.15); WIND.value = state.wind;
      if (fog && Number.isFinite(fog.far)) { // a haze: the garden's far reach comes in a little (at most a fifth)
        const nk = 1 - 0.2 * (lite ? 0 : Math.min(1, state.haze + state.glow * 0.4));
        fog.far = fog.far / fk * nk; fk = nk;
      }
      const dots = Math.max(state.sun, state.glow, state.steam, state.hail, state.rain > 0.25 ? state.rain : 0);
      points.visible = dots > 0.01;
      if (points.visible) { swarm(clock, state.sun, state.glow, cat?.x ?? 0, cat?.z ?? 0); extras(clock, cat); geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      DAPPLE_FX.sun.value = 0; DAPPLE_FX.wet.value = 0; PERK.value = 0; WIND.value = 0;
      if (fog && Number.isFinite(fog.far)) fog.far /= fk;
      scene?.remove(points); geo.dispose(); mat.dispose(); sprite.dispose();
    },
  };
}
