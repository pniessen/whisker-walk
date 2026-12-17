// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS 15 (2026-11-28), small living details and a few rare surprises. NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no gameplay effect, no progress.
// Drawn into the tide module's two pooled Points (lighthousetide.js calls drawDetail15 each frame; fixed slots, nothing made or grown while she walks):
//   THE KEEPER'S ROOMS   smoke curls from the cottage chimney in the morning and from the afternoon on (and all day in a storm), firelight flickers in the lit window at night's start.
//   BOATS                a little fishing dinghy rides the swell off the north bay with its sail furled low; at dusk and night its lantern glows and rocks.
//   SEA CREATURES        a silver shoal darts and turns in the bay by day; soft jellyfish drift and pulse in the night water; on a rare walk (1 in 6) a whale shows its back far out,
//                        blows a plume, and sings one low soft note (sound.whale, one of the four accents; raises the 'surprise' level).
//   WEATHER              rain ripples dot the bay in a storm, and drips fall from the porch roof.
//   POLISH               the little drawn things read bigger (see SIZE): seal, starfish, crabs, mugs, the keeper's shape, the bottle.
// Reduced motion: still poses (smoke column, window glow steady, the boat level, the shoal still, jellyfish in place, no whale, no ripples moving). Lite: fewer points, no jellyfish, no whale, no ripples, no drips.
// No Date and no random number: the hour comes in, the walk's seconds add to it, a hash of counters decides the rest.
// =============================================================================
import { KIND } from './lighthousesprites.js';
import { drawWhale16 } from './lighthousedetail16.js';

import { sst, hash } from './lighthousemath.js';
/** @type {(h: number, a: number, b: number, f: number) => number} */
const band = (h, a, b, f) => sst((h - a) / f) * sst((b - h) / f);
export const D15 = Object.freeze({ solid: 20, glow: 26, solidLite: 12, glowLite: 8, whaleAt: 55, whaleLen: 7, whaleEvery: 6 });
/** The pass's bigger little things (the older sizes were 1.25, 1.7, 1.5, 0.62, 0.42, 0.62, 1.5): used by the tide and night modules. */
export const SIZE = Object.freeze({ seal: 1.6, starfish: 2.0, crab: 1.8, mugPorch: 0.8, mugBench: 0.55, keeper: 0.76, bottle: 1.8 });
const CHIMNEY = Object.freeze({ x: -35.45, y: 11.6, z: -7 });
const FIRE = Object.freeze({ x: -33.4, y: 7.7, z: -4.36 }); // the lit south window
const BOAT = Object.freeze({ x: 51, z: -23 });
const SHOAL = Object.freeze({ x: 46, z: -6, r: 2.4 });
const DRIPS = Object.freeze({ x: -30.9, y: 8.4, z: -8.2 }); // the porch roof's front edge (east of the door)
const JELLY = Object.freeze([[44, -14], [48, 3], [41, 18], [52, -2]]);

/** Whether the hearth burns at `hour` (0..1): morning, and from the afternoon into the night. Pure. */
/** @param {number} hour */
export function hearthAt(hour) { const h = ((hour % 24) + 24) % 24; return Math.max(band(h, 5.4, 9.6, 0.6), band(h, 15, 24.6, 0.8), band(h + 24, 15, 24.6, 0.8), band(h, 0, 1.6, 0.6)); }
/** Whether a walk in room `seed` sees the whale (1 in 6, rare). Pure. */
/** @type {(seed: unknown) => boolean} */
export const whaleWalk = (seed) => seed !== null && seed !== undefined && Math.floor(hash(Number(seed) * 7 + 23) * D15.whaleEvery) === 0;
/** Bed ceiling: scales the list of bed gains down so they sum to at most `ceil` (never up). Pure. */
/** @param {number[]} gains @param {number} ceil */
export function capBeds(gains, ceil) { const s = gains.reduce((a, b) => a + b, 0); const k = s > ceil && s > 0 ? ceil / s : 1; return gains.map((g) => g * k); }

/** One frame of pass 15. `put` is the tide module's; `st` its state (this pass keeps its bits on `st.d15`). Returns the glow weight. */
/** @typedef {(add: number | boolean, x: number, y: number, z: number, s: number, r: number, g: number, b: number, kd?: number) => void} PutFn */
/** @typedef {{ put: PutFn, st: { hour: number, hearth: number, whale: number, d15?: { sang: boolean }, counts: { whale: number } }, t: number, hour: number, motion: boolean, lite: boolean, wx: { storm: number, fog: number } | null, sound: { whale?: () => unknown } | null, seed: unknown, whale: unknown, nt: number, frozen: boolean }} Detail15Args */
/** @param {Detail15Args} args */
export function drawDetail15({ put, st, t, hour, motion, lite, wx, sound, seed, whale, nt, frozen }) {
  let gw = 0; const storm = wx ? wx.storm : 0; const fog = wx ? wx.fog : 0; const calm = 1 - 0.7 * Math.max(storm, fog); const h24 = ((hour % 24) + 24) % 24;
  const day = h24 >= 6.5 && h24 < 17.5 ? 1 : 0; const dusk = Math.max(sst((h24 - 16.8) / 1.2) * (h24 < 12 ? 0 : 1), nt, h24 < 6.5 && h24 >= 4.6 ? sst((6.5 - h24) / 1.5) : 0);
  // ---- THE KEEPER'S ROOMS: chimney smoke, firelight
  const hearth = Math.max(hearthAt(hour), storm > 0.3 ? 0.8 : 0); st.hearth = hearth;
  if (hearth > 0.02) {
    const N = lite ? 3 : 5;
    for (let k = 0; k < N; k++) {
      const u = motion ? ((t * 0.16 + k / N) % 1) : (k + 0.5) / N; const sway = motion ? 0.25 * Math.sin(t * 0.7 + k * 1.3) : 0;
      put(0, CHIMNEY.x + 1.6 * u + sway * u, CHIMNEY.y + 0.2 + 2.6 * u, CHIMNEY.z, (1.1 + 1.6 * u) * hearth * Math.sin(Math.PI * u) ** 0.7, 0.8, 0.8, 0.82, KIND.wisp);
    }
    const fl = motion ? 0.82 + 0.12 * Math.sin(t * 7.3) + 0.06 * Math.sin(t * 11.9 + 1) : 0.9; const f = hearth * Math.max(dusk, 0.35) * fl;
    put(1, FIRE.x + 0.28, FIRE.y - 0.35, FIRE.z, 1.0 * f, 0.55, 0.28, 0.1); gw += 0.015 * f;
  }
  // ---- BOATS: a fishing dinghy off the north bay, a lantern from dusk
  {
    const bob = motion ? 0.09 * Math.sin(t * 0.9 + 1) + 0.04 * storm * Math.sin(t * 2.6) : 0; const roll = motion ? 0.35 * Math.sin(t * 0.7) : 0;
    const bx = BOAT.x; const bz = BOAT.z; const NH = lite ? 3 : 5;
    for (let k = 0; k < NH; k++) { const q = (k / (NH - 1)) * 2 - 1; put(0, bx + 0.08 * roll * q, 0.42 + bob + 0.1 * q * q, bz + q * (NH > 3 ? 0.75 : 0.6), 1.9 - 0.4 * Math.abs(q), 0.4, 0.2, 0.14); }
    put(0, bx, 1.15 + bob, bz - 0.15, 2.4, 0.95, 0.9, 0.8, KIND.sail);
    const ln = dusk * calm; if (ln > 0.02) { const fl = motion ? 0.9 + 0.1 * Math.sin(t * 4.1) : 0.95; put(1, bx + 0.05 * roll, 1.0 + bob, bz + 1.0, 1.0 * ln * fl, 1, 0.78, 0.4); gw += 0.03 * ln; }
  }
  // ---- SEA CREATURES: a silver shoal by day; jellyfish at night; the whale on a rare walk
  const shoal = day * calm * (lite ? 0.8 : 1);
  if (shoal > 0.02) {
    const NF = lite ? 3 : 6;
    for (let k = 0; k < NF; k++) {
      const a = motion ? t * 0.35 + k * 1.1 : k * 1.1; const turn = motion ? 0.5 + 0.5 * Math.sin(t * 1.7 + k * 2.1) : 0.7; const r = SHOAL.r * (0.55 + 0.45 * hash(k + 130));
      put(1, SHOAL.x + r * Math.cos(a), 0.3, SHOAL.z + r * Math.sin(a * 1.2), 0.95 * (0.4 + 0.6 * turn) * shoal, 0.82, 0.9, 0.95); gw += 0.002 * shoal;
    }
  }
  const sea = nt * calm;
  if (!lite && sea > 0.05) for (let k = 0; k < JELLY.length; k++) {
    const p = motion ? 0.55 + 0.45 * Math.sin(t * 0.8 + k * 1.9) : 0.8; const dx = motion ? 1.2 * Math.sin(t * 0.12 + k * 2) : 0; const dz = motion ? 1.2 * Math.cos(t * 0.1 + k * 3) : 0;
    put(1, JELLY[k][0] + dx, 0.28, JELLY[k][1] + dz, (1.0 + 0.5 * p) * sea, 0.72, 0.5, 1); gw += 0.003 * sea;
  }
  st.whale = 0;
  if (!lite && motion && (whale === 'now' || (!frozen && whaleWalk(seed))) && calm > 0.6) {
    const u = (t - (whale === 'now' ? 1 : D15.whaleAt)) / D15.whaleLen;
    if (u > 0 && u < 1) {
      const up = sst(u / 0.2) * sst((1 - u) / 0.25); st.whale = up;
      drawWhale16(put, u, up); gw += 0.01 * up; // (pass 16: a long back with its fin, a spout and a lifting tail fluke)
      const d = st.d15 ?? (st.d15 = { sang: false });
      if (!d.sang && u > 0.3) { d.sang = true; try { if (sound?.whale?.()) st.counts.whale++; } catch { /* optional */ } }
    }
  }
  // ---- WEATHER: rain ripples in the bay, drips from the porch roof
  if (!lite && storm > 0.25) {
    for (let k = 0; k < 8; k++) { const ph = motion ? ((t * 0.9 + hash(k + 150)) % 1) : (hash(k + 150) * 0.8); const e = Math.sin(Math.PI * ph); put(1, 40 + 12 * hash(k * 2 + 151), 0.3, -16 + 36 * hash(k * 2 + 152), (0.5 + 1.6 * ph) * e * storm, 0.62, 0.74, 0.9); gw += 0.002 * storm; }
    for (let k = 0; k < 2; k++) { const u = motion ? ((t * 1.1 + k * 0.5) % 1) : 0.25 + 0.4 * k; put(0, DRIPS.x + 0.6 * k, DRIPS.y - 2.2 * u * u, DRIPS.z, 0.18 * storm * (u < 0.9 ? 1 : 0), 0.6, 0.72, 0.9); }
  }
  return gw;
}
