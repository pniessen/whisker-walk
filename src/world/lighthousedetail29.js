// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS 29 (2026-11-29), the keeper feeding the gulls at dawn, shells washing up on the strand, the dew web's strands. NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no sound, no gameplay effect, no progress.
// Drawn into the tide module's pooled Points (lighthousetide.js calls drawDetail29 each frame; fixed slots, nothing made or grown while she walks; no new drawn cell: it reuses the keeper, the gull, the tern, the egg and the dot):
//   THE FEEDING  at early morning (1 walk in 4, calm) the keeper stands on the strand and tosses crumbs; three gulls glide in, stand, and peck each crumb up in turn, then fly off over the sea.
//   THE SHELLS   by day (1 walk in 4, calm, low tide) six shells of six colours wash up one after another on the wet strand and stay.
//   THE STRANDS  pass 28's dew web gains eight faint silk strands, one on each spoke between its beads.
// Reduced motion: the keeper and the gulls stand with two crumbs down, the shells lie, the strands hang. Lite and the bare rung: none of it.
// No Date and no random number: the hour comes in, the walk's seconds add to it, a hash of the room seed decides the rare ones. They can be forced ('now') for the tests and the picture page.
// =============================================================================
import { KIND } from './lighthousesprites.js';
import { sst, walk, span } from './lighthousemath.js';
import { D28, webWalk, webHour } from './lighthousedetail28.js';

/** @typedef {{ put: (add: number, x: number, y: number, z: number, s: number, r: number, g: number, b: number, kd?: number) => void, t: number, hour: number, motion: boolean, lite: boolean, wx: { storm: number } | null | undefined, seed: number|string|null|undefined, gy: (x: number, z: number) => number, tideLevel: number | undefined, feed: unknown, shells: unknown, web: unknown, frozen: boolean }} Draw29 */
export const D29 = Object.freeze({ solid: 9, glow: 8, solidLite: 0, glowLite: 0, feedEvery: 4, shellEvery: 4, round: 46, crumbs: 5, gulls: 3, shells: 6, keeper: Object.freeze({ x: 34, z: 38.4 }), perch: Object.freeze([[31.6, 37.6], [31.2, 39], [32.2, 40.4]]), shellX: 33.9, shellZ: 16 });
/** Whether a walk in room `seed` sees the feeding / the shells. Pure. */
export const feedWalk = (/** @type {number|string|null|undefined} */ seed) => walk(seed, 149, 107, D29.feedEvery);
export const shellWalk = (/** @type {number|string|null|undefined} */ seed) => walk(seed, 151, 109, D29.shellEvery);
/** The hours of the feeding (early morning) and of the shells (day), 0..1. Pure. */
export const feedHour = (/** @type {number} */ h) => span(h, 6.4, 8.6, 0.5);
export const shellHour = (/** @type {number} */ h) => span(h, 9, 18, 1);
/** The feeding at walk second t: { e 0..1 seen, a (the gulls' arrival, 0..1), l (their leaving, 0..1) }; the round is D29.round seconds. Pure. */
export const feedAt = (/** @type {number} */ t) => { const r = (((t % D29.round) + D29.round) % D29.round); return { r, e: sst(r / 1.2) * sst((40 - r) / 3), a: sst((r - 0.5) / 3.5), l: sst((r - 29) / 5) }; };
/** Crumb k at second r of the round: { u (0..1 in the air, above 1 on the sand), on } (thrown at 3.5 + 3.4 k s, eaten 3 s on). Pure. */
export const crumbAt = (/** @type {number} */ r, /** @type {number} */ k) => { const u = (r - 3.5 - 3.4 * k) / 0.9; return { u, on: u > 0 && u < 3.4 }; };
/** Whether gull j is pecking a crumb at second r of the round. Pure. */
export const eating = (/** @type {number} */ r, /** @type {number} */ j) => { for (let k = j; k < D29.crumbs; k += D29.gulls) { const c = crumbAt(r, k); if (c.on && c.u > 1.6) return true; } return false; };
/** Shell k's wash-up at walk second t, 0..1 (6 and a bit seconds between shells; it stays). Pure. */
export const shellAt = (/** @type {number} */ t, /** @type {number} */ k) => sst((t - 4 - 7 * k) / 2.5);
const SH = Object.freeze([[0.95, 0.85, 0.72], [0.95, 0.65, 0.62], [0.78, 0.64, 0.85], [0.98, 0.75, 0.5], [0.96, 0.95, 0.92], [0.8, 0.65, 0.45]]);

/** One frame of pass 29. `put` is the tide module's. Returns the glow weight. */
export function drawDetail29(/** @type {Draw29} */ { put, t, hour, motion, lite, wx, seed, gy, tideLevel, feed, shells, web, frozen }) {
  let gw = 0; if (lite) return gw; const storm = wx ? wx.storm : 0; const h24 = ((hour % 24) + 24) % 24; const calm = 1 - Math.min(1, storm * 2); const q = (/** @type {unknown} */ on, /** @type {(seed: number|string|null|undefined) => boolean} */ w) => on === 'now' || (!frozen && w(seed));
  // ---- THE KEEPER feeding the gulls on the strand
  const fk = feedHour(h24) * calm;
  if (q(feed, feedWalk) && fk > 0.1) {
    const f = motion ? feedAt(t) : { r: 10, e: 1, a: 1, l: 0 }; const e = f.e * fk; const K = D29.keeper; const ky = gy(K.x, K.z);
    if (e > 0.02) {
      const th = motion && f.r > 3 && f.r < 19 ? 0.07 * Math.max(0, Math.sin((f.r - 3.5) * 1.85)) : 0; put(0, K.x, ky + 0.7 + th, K.z, 1.05 * e, 0.34, 0.4, 0.52, KIND.keeper);
      for (let j = 0; j < D29.gulls; j++) {
        const P = D29.perch[j]; const a = motion ? sst((f.r - 0.5 * j - 0.5) / 3.5) : 1; const l = motion ? sst((f.r - 29 - 1.5 * j) / 5) : 0; const air = a < 0.97 || l > 0.03; const m = air ? 1 - a + l : 0;
        const peck = motion && !air && eating(f.r, j) ? 0.07 * Math.abs(Math.sin(t * 6)) : 0;
        put(0, P[0] + m * 13, gy(P[0], P[1]) + 0.3 + m * 4.5 + (air ? 0.1 * Math.sin(t * 7 + j) : 0) - peck, P[1], (air ? 2 : 1.1) * e, 0.95, 0.95, 0.93, air ? KIND.tern : KIND.gull);
      }
      for (let k = 0; k < D29.crumbs; k++) { const c = motion ? crumbAt(f.r, k) : { u: 1.5, on: k < 2 }; if (!c.on) continue; const P = D29.perch[k % 3]; const u = Math.min(1, c.u); const x = K.x + (P[0] + 0.5 - K.x) * u; const z = K.z + (P[1] - K.z) * u; put(0, x, gy(x, z) + 0.16 + (c.u < 1 ? 0.9 * (1 - u) + 0.7 * Math.sin(u * Math.PI) : 0), z, 0.34 * e, 0.92, 0.78, 0.5, KIND.dot); }
    }
  }
  // ---- THE SHELLS washing up
  const low = sst((0.5 - (tideLevel ?? 0.5)) / 0.4); const sk = shellHour(h24) * calm * low;
  if (q(shells, shellWalk) && sk > 0.3) for (let k = 0; k < D29.shells; k++) {
    const u = motion ? shellAt(t, k) : 1; if (u < 0.02) continue; const x = D29.shellX + 0.3 * Math.sin(k * 2.1) + 1.6 * (1 - u); const z = D29.shellZ + 2.8 * k; const c = SH[k];
    put(0, x, gy(x, z) + 0.12 + (motion ? 0.03 * (1 - u) * Math.sin(t * 5 + k) : 0), z, 0.9 * sk, c[0], c[1], c[2], k % 2 ? KIND.spiral : KIND.scallop); // (pass 30: drawn shells from the atlas's second row)
  }
  // ---- THE STRANDS of pass 28's web, between its beads
  const wk = webHour(h24) * (1 - Math.min(1, storm * 3));
  if (q(web, webWalk) && wk > 0.2) { const w = D28.web; for (let j = 0; j < D29.glow; j++) { const a = (j * Math.PI) / D28.spokes * 2 + 0.2; put(1, w.x + Math.cos(a) * 0.25, w.y + Math.sin(a) * 0.25, w.z, 0.07 * wk, 0.9, 0.95, 1); } gw += 0.004 * wk; }
  return gw;
}
