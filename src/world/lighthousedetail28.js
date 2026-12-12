// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS 28 (2026-11-29), a ring of starfish in a rock pool, a child's paper boat sailing across another, a dewy spider's web at dawn. NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no sound, no gameplay effect, no progress.
// Drawn into the tide module's pooled Points (lighthousetide.js calls drawDetail28 each frame; fixed slots, nothing made or grown while she walks; no new drawn cell: it reuses the starfish, the sail and the dot):
//   THE STARFISH RING  at a good low tide (1 walk in 5) five starfish of five colours gather in the fourth pool, a slow ring that breathes in and out.
//   THE PAPER BOAT     at low tide by day (1 walk in 5, calm) a folded paper boat sails across the second pool on the breeze, bobbing, with a small wake, and is gone at the far rim.
//   THE DEW WEB        at dawn (1 walk in 3, no rain) a spider's web by the bench: sixteen beads of dew on eight spokes and one at the hub, sparkling as the sun climbs.
// Reduced motion: the ring stands open, the boat rests mid-pool with its wake, the beads hang still. Lite and the bare rung: none of it.
// No Date and no random number: the hour comes in, the walk's seconds add to it, a hash of the room seed decides the rare ones. They can be forced ('now') for the tests and the picture page.
// =============================================================================
import { KIND } from './lighthousesprites.js';
import { sst, walk, span } from './lighthousemath.js';
import { POOLS } from './lighthouseplan.js';
import { SIZE } from './lighthousedetail15.js';

/** @typedef {{ put: (add: number, x: number, y: number, z: number, s: number, r: number, g: number, b: number, kd?: number) => void, t: number, hour: number, motion: boolean, lite: boolean, wx: { storm: number } | null | undefined, seed: number | string | null | undefined, gy: (x: number, z: number) => number, tideLevel: number | undefined, frozen: boolean }} Draw28 */
export const D28 = Object.freeze({ solid: 9, glow: 17, solidLite: 0, glowLite: 0, ringEvery: 5, boatEvery: 5, webEvery: 3, ringPool: 3, boatPool: 1, boatRound: 44, stars: 5, wake: 3, spokes: 8, web: Object.freeze({ x: -11.7, y: 7.05, z: -5.4 }) });
/** Whether a walk in room `seed` sees the starfish ring / the paper boat / the web. Pure. */
export const ringWalk = (/** @type {number|string|null|undefined} */ seed) => walk(seed, 131, 97, D28.ringEvery);
export const boatWalk = (/** @type {number|string|null|undefined} */ seed) => walk(seed, 137, 101, D28.boatEvery);
export const webWalk = (/** @type {number|string|null|undefined} */ seed) => walk(seed, 139, 103, D28.webEvery);
/** The hours of the boat (day) and of the web (dawn), 0..1. Pure. */
export const boatHour = (/** @type {number} */ h) => span(h, 8, 18, 0.8);
export const webHour = (/** @type {number} */ h) => span(h, 5.3, 9.6, 0.8);
/** Starfish i of the ring at walk second t: { a (angle), d (0..1 of the pool's radius) }; the ring breathes. Pure. */
export const ringAt = (/** @type {number} */ t, /** @type {number} */ i) => ({ a: (i / D28.stars) * 2 * Math.PI + 0.05 * t, d: 0.68 + 0.06 * Math.sin(t * 0.4) });
/** The boat at walk second t: { k 0..1 across the pool, e 0..1 seen }. It sails 0..34 s, the rest of the round it is gone. Pure. */
export const boatAt = (/** @type {number} */ t) => { const r = (((t % D28.boatRound) + D28.boatRound) % D28.boatRound); return { k: Math.min(1, r / 34), e: sst(r / 2) * sst((36 - r) / 2) }; };
/** Where bead j of the web hangs (j 0..15: spoke j>>1, the inner or outer bead; 16 is the hub): { x, y }, relative to the web's centre. Pure. */
export const beadAt = (/** @type {number} */ j) => { if (j >= 2 * D28.spokes) return { x: 0, y: 0 }; const a = (j >> 1) * (Math.PI / D28.spokes * 2) + 0.2; const r = j % 2 ? 0.34 : 0.16; return { x: Math.cos(a) * r, y: Math.sin(a) * r }; };
/** The sparkle of bead j at walk second t, 0..1. Pure. */
export const sparkAt = (/** @type {number} */ t, /** @type {number} */ j) => (0.5 + 0.5 * Math.sin(t * 2.2 + j * 1.7)) ** 2;
const STAR = Object.freeze([[0.98, 0.4, 0.1], [0.84, 0.2, 0.46], [0.9, 0.7, 0.16], [0.6, 0.3, 0.7], [0.98, 0.55, 0.3]]);

/** One frame of pass 28. `put` is the tide module's. Returns the glow weight. */
export function drawDetail28(/** @type {Draw28 & { cluster: unknown, paper: unknown, web: unknown }} */ { put, t, hour, motion, lite, wx, seed, gy, tideLevel, cluster, paper, web, frozen }) {
  let gw = 0; if (lite) return gw; const storm = wx ? wx.storm : 0; const h24 = ((hour % 24) + 24) % 24; const calm = 1 - Math.min(1, storm * 2); const q = (/** @type {unknown} */ on, /** @type {(seed: number|string|null|undefined) => boolean} */ w) => on === 'now' || (!frozen && w(seed));
  const low = sst(((0.5 - (tideLevel ?? 0.5)) / 0.4));
  // ---- THE STARFISH RING in the fourth pool
  if (q(cluster, ringWalk) && low > 0.3) {
    const p = POOLS[D28.ringPool]; const y = gy(p.x, p.z) + 0.2;
    for (let i = 0; i < D28.stars; i++) { const a = motion ? ringAt(t, i) : ringAt(0, i); const c = STAR[i]; put(0, p.x + Math.cos(a.a) * a.d * p.r, y, p.z + Math.sin(a.a) * a.d * p.r, SIZE.starfish * 0.75 * low, c[0], c[1], c[2], KIND.star); }
  }
  // ---- THE PAPER BOAT across the second pool
  const bk = boatHour(h24) * low * calm;
  if (q(paper, boatWalk) && bk > 0.3) {
    const p = POOLS[D28.boatPool]; const a = motion ? boatAt(t + 3) : { k: 0.5, e: 1 }; const x = p.x + (a.k * 2 - 1) * p.r * 0.8; const z = p.z + 0.45 * p.r + 0.2 * p.r * Math.sin(a.k * 5); const y = gy(p.x, p.z) + 0.25 + (motion ? 0.03 * Math.sin(t * 2.4) : 0);
    if (a.e > 0.02) { put(0, x, y + 0.18, z, 1.3 * a.e * bk, 0.9, 0.86, 0.78, KIND.sail); for (let w = 0; w < D28.wake; w++) { const kk = Math.max(0, a.k - 0.05 * (w + 1)); put(0, p.x + (kk * 2 - 1) * p.r * 0.8, y + 0.02, p.z + 0.45 * p.r + 0.2 * p.r * Math.sin(kk * 5), 0.3 * (1 - 0.25 * w) * a.e * bk, 0.7, 0.8, 0.85, KIND.dot); } }
  }
  // ---- THE DEW WEB by the bench at dawn
  const wk = webHour(h24) * (1 - Math.min(1, storm * 3));
  if (q(web, webWalk) && wk > 0.2) {
    const w = D28.web; for (let j = 0; j <= 2 * D28.spokes; j++) { const b = beadAt(j); const s = motion ? sparkAt(t, j) : 0.6; put(1, w.x + b.x, w.y + b.y, w.z, 0.24 * (0.4 + 0.6 * s) * wk, 0.95, 0.98, 1); }
    gw += 0.01 * wk;
  }
  return gw;
}
