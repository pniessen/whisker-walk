// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS 16 (2026-11-28), new small living things and a whale that reads as a whale. NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no gameplay effect, no progress.
// Drawn into the tide module's two pooled Points (lighthousetide.js calls drawDetail16 each frame; fixed slots, nothing made or grown while she walks):
//   THE MEADOW     butterflies flutter over the grass by day (calm weather, not in winter); fireflies blink and drift there at dusk (warm seasons, not in rain).
//   THE WHALE      pass 15's whale is now drawn from several slots: a long dark back with a dorsal fin, a spout, and (as it dives) a tail fluke that lifts clear of the water.
//   RARE (1 in 5)  a sea turtle paddles across the bay by day, with a faint wake and one soft breath (sound.puff, one of the four accents).
//   RARE (1 in 7)  a striped hot-air balloon drifts across the east sky by day, its burner flaring now and then.
// Reduced motion: still poses (butterflies and fireflies in place, no turtle, no balloon, no whale). Lite: two butterflies, four fireflies, no turtle, balloon or whale.
// No Date and no random number: the hour comes in, the walk's seconds add to it, a hash of counters decides the rest. The rare ones can be forced for the tests and the picture page.
// =============================================================================
import { KIND } from './lighthousesprites.js';

import { sst, hash } from './lighthousemath.js';
export const D16 = Object.freeze({ solid: 12, glow: 12, solidLite: 2, glowLite: 4, turtleAt: 30, turtleLen: 16, turtleEvery: 5, balloonAt: 25, balloonLen: 90, balloonEvery: 7 });
/** @typedef {(add: number, x: number, y: number, z: number, s: number, r: number, g: number, b: number, kd?: number) => void} Put */
/** @typedef {{ d16?: { puffed: boolean }, turtle?: number, balloon?: number, counts: Record<string, number> }} D16State */
const MEADOW = Object.freeze({ x: -14, z: 4 });
export const WHALE_AT = Object.freeze({ x: 80, z: -7.5, k: 0.7 }); // (pass 17: moved into the open sea between the two far headlands (118,-38) and (138,26), so from the near and the play camera it is drawn against sea and sky, not the dark headland)
const BUTTER = /** @type {readonly [number, number, number][]} */ (Object.freeze([[0.98, 0.6, 0.2], [0.98, 0.88, 0.3], [0.5, 0.7, 1], [0.98, 0.5, 0.62]]));

/** Whether a walk in room `seed` sees the turtle / the balloon (rare). Pure. @param {unknown} seed */
export const turtleWalk = (seed) => seed !== null && seed !== undefined && Math.floor(hash(Number(seed) * 5 + 41) * D16.turtleEvery) === 0;
/** @param {unknown} seed */
export const balloonWalk = (seed) => seed !== null && seed !== undefined && Math.floor(hash(Number(seed) * 11 + 31) * D16.balloonEvery) === 0;
/** Where the turtle is at 0..1 of its swim: { x, z, e (fade 0..1) }. Pure. */
/** @param {number} u */
export const turtleAt = (u) => ({ x: 42 + 1.6 * Math.sin(u * 5), z: 2 + 22 * u, e: sst(u / 0.12) * sst((1 - u) / 0.12) });
/** Where the balloon is at 0..1 of its drift: { x, y, z, e }. Pure. */
/** @param {number} u */
export const balloonAt = (u) => ({ x: 72 + 6 * Math.sin(u * 4), y: 24 + 2 * Math.sin(u * 9), z: -64 + 128 * u, e: sst(u / 0.08) * sst((1 - u) / 0.08) });

/** The whale at `u` (0..1 of its visit), `up` how far it is out of the water (0..1). Several slots: back, fin, fluke, spout. */
/** @param {Put} put @param {number} u @param {number} up */
export function drawWhale16(put, u, up) {
  const K = WHALE_AT.k; const S = 15 * K * up; // sizes: a long low back of three overlapping segments, the middle one with its fin
  for (let k = 0; k < 3; k++) put(0, WHALE_AT.x, 0.15 + K * up * (0.85 - 0.25 * (k - 1) * (k - 1)), WHALE_AT.z + (k - 1) * 2.1 * K, S * (k === 1 ? 1.05 : 0.95), 0.17, 0.23, 0.31, k === 1 ? KIND.whaleFin : KIND.whale);
  const fl = sst((u - 0.6) / 0.14) * sst((0.94 - u) / 0.12); // the dive: the tail lifts clear and slides under
  if (fl > 0.01) put(0, WHALE_AT.x, 0.8 + 1.8 * K * fl, WHALE_AT.z + 4.8 * K, 11 * K * fl, 0.17, 0.23, 0.31, KIND.fluke);
  for (let k = 0; k < 4; k++) { const q = Math.max(0, (u - 0.25) / 0.5 - k * 0.1); if (q <= 0 || q >= 1) continue; put(0, WHALE_AT.x + 0.5 * q, 1.4 + 4.6 * K * q, WHALE_AT.z - 2.4 * K, K * (5 + 6 * q) * Math.sin(Math.PI * q), 0.95, 0.97, 1, KIND.wisp); } // the spout, over the head end
  put(1, WHALE_AT.x, 0.3, WHALE_AT.z - 2.4 * K, 3.4 * K * up, 0.5, 0.64, 0.8);
}

/** One frame of pass 16. `put` is the tide module's; `st` its state (this pass keeps its bits on `st.d16`). Returns the glow weight. */
/** @param {{ put: Put, st: D16State, t: number, hour: number, motion: boolean, lite: boolean, wx: { storm: number, fog: number } | null | undefined, sound: { puff?: () => unknown } | null | undefined, seed: unknown, gy: (x: number, z: number) => number, turtle: unknown, balloon: unknown, cold: boolean, nt: number, frozen: boolean }} a */
export function drawDetail16({ put, st, t, hour, motion, lite, wx, sound, seed, gy, turtle, balloon, cold, nt, frozen }) {
  let gw = 0; const storm = wx ? wx.storm : 0; const fog = wx ? wx.fog : 0; const calm = 1 - 0.7 * Math.max(storm, fog); const h24 = ((hour % 24) + 24) % 24;
  const day = h24 >= 6.8 && h24 < 17.2 ? sst((h24 - 6.8) / 1.2) * sst((17.2 - h24) / 1.2) : 0;
  const eve = sst((h24 - 17.6) / 1.2) * sst((22.6 - h24) / 1.4) * (h24 < 12 ? 0 : 1); // dusk into the evening
  // ---- THE MEADOW: butterflies by day, fireflies at dusk
  const bf = day * Math.max(0, 1 - storm * 2) * (cold ? 0 : 1) * (1 - fog);
  if (bf > 0.02) for (let k = 0; k < (lite ? 2 : 4); k++) {
    const a = motion ? t * (0.28 + 0.05 * k) + k * 1.9 : k * 1.9; const flap = motion ? 0.55 + 0.45 * Math.abs(Math.sin(t * 9 + k * 2.3)) : 0.85;
    const x = MEADOW.x + (3 + 2 * k) * Math.cos(a) + 0.8 * Math.sin(a * 2.7); const z = MEADOW.z + (2.5 + 1.5 * k) * Math.sin(a * 1.3);
    put(0, x, gy(x, z) + 1.0 + 0.45 * k + (motion ? 0.35 * Math.sin(t * 1.7 + k) : 0), z, 0.95 * flap * bf, BUTTER[k][0], BUTTER[k][1], BUTTER[k][2], KIND.butterfly);
  }
  const ff = eve * Math.max(0, 1 - storm * 2) * (cold ? 0 : 1) * (1 - fog);
  if (ff > 0.02) for (let k = 0; k < (lite ? 4 : 8); k++) {
    const a = motion ? t * 0.12 + k * 0.8 : k * 0.8; const x = MEADOW.x + (3 + 4 * hash(k + 170)) * Math.cos(a + k) + (motion ? 0.6 * Math.sin(t * 0.7 + k * 2) : 0); const z = MEADOW.z + (3 + 3 * hash(k + 180)) * Math.sin(a * 1.1 + k * 2);
    const bl = motion ? Math.max(0, Math.sin(t * 1.3 + k * 2.1)) ** 3 : 0.6;
    put(1, x, gy(x, z) + 0.6 + 1.2 * hash(k + 190) + (motion ? 0.2 * Math.sin(t * 0.9 + k) : 0), z, 0.8 * bl * ff, 0.75, 1, 0.35); gw += 0.003 * bl * ff;
  }
  // ---- RARE: a sea turtle crosses the bay, a balloon crosses the sky
  const d = st.d16 ?? (st.d16 = { puffed: false }); st.turtle = 0; st.balloon = 0;
  if (!lite && motion && day > 0.5 && calm > 0.6 && (turtle === 'now' || (!frozen && turtleWalk(seed)))) {
    const u = (t - (turtle === 'now' ? 1 : D16.turtleAt)) / D16.turtleLen;
    if (u > 0 && u < 1) {
      const p = turtleAt(u); const bob = 0.05 * Math.sin(t * 2.2); st.turtle = p.e;
      put(0, p.x, 0.12 + bob, p.z, 3.2 * p.e, 0.3, 0.5, 0.28, KIND.turtle);
      put(1, p.x, 0.25, p.z - 1.2, 1.5 * p.e, 0.7, 0.85, 0.95); put(1, p.x, 0.25, p.z - 2.4, 1.1 * p.e, 0.7, 0.85, 0.95); gw += 0.004 * p.e;
      if (!d.puffed && u > 0.3) { d.puffed = true; try { if (sound?.puff?.()) st.counts.puff = (st.counts.puff || 0) + 1; } catch { /* optional */ } }
    }
  }
  if (!lite && motion && day > 0.5 && calm > 0.6 && (balloon === 'now' || (!frozen && balloonWalk(seed)))) {
    const u = (t - (balloon === 'now' ? 1 : D16.balloonAt)) / D16.balloonLen;
    if (u > 0 && u < 1) {
      const p = balloonAt(u); st.balloon = p.e;
      put(0, p.x, p.y, p.z, 9 * p.e, 0.95, 0.42, 0.3, KIND.balloon);
      const fl = Math.max(0, Math.sin(t * 1.1)) ** 8; if (fl > 0.05) { put(1, p.x, p.y - 1.4, p.z, 1.3 * fl * p.e, 1, 0.7, 0.3); gw += 0.01 * fl * p.e; }
    }
  }
  return gw;
}
