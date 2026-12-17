// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS 31 (2026-11-29), the duck turns round, a hedgehog snuffles across the lawn. NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no sound, no gameplay effect, no progress.
//   THE DUCKS     the hen now walks the strand both ways (every other round), and the drawing faces the way she goes on the screen (a mirrored cell; the camera comes in with the frame).
//   THE HEDGEHOG  at dawn and dusk (1 walk in 4, calm, not in the cold months) a hedgehog trundles across the open lawn, stopping twice to snuffle, and is gone at the far end.
// Reduced motion: the hedgehog stands midway, snout to the right; the hen walks to the right. Lite and the bare rung: none of it.
// No Date and no random number: the hour comes in, the walk's seconds add to it, a hash of the room seed decides the rare one. It can be forced ('now') for the tests and the picture page.
// =============================================================================
import { KIND } from './lighthousesprites.js';
import { sst, walk, span } from './lighthousemath.js';

export const D31 = Object.freeze({ solid: 1, glow: 0, solidLite: 0, glowLite: 0, every: 4, round: 44, x0: -15, x1: -2, z: 5.2 });
/** Whether a walk in room `seed` sees the hedgehog. Pure. */
/** @type {(seed: unknown) => boolean} */
export const hogWalk = (seed) => walk(seed, 173, 131, D31.every);
/** The hours of the hedgehog (dawn and dusk), 0..1. Pure. */
/** @type {(h: number) => number} */
export const hogHour = (h) => Math.max(span(h, 4.8, 7.4, 0.7), span(h, 17, 20.6, 0.7));
/** The hedgehog at walk second t: { k 0..1 along the lawn, e 0..1 seen, s 0..1 snuffling (it is nearly still) }. Pure. */
/** @type {(t: number) => { k: number, e: number, s: number }} */
export const hogAt = (t) => { const r = (((t % D31.round) + D31.round) % D31.round); const u = r / D31.round; const k = u + 0.079 * Math.sin(u * 4 * Math.PI); const v = 1 + 0.079 * 4 * Math.PI * Math.cos(u * 4 * Math.PI); return { k: Math.min(1, Math.max(0, k)), e: sst(r / 3) * sst((D31.round - 2 - r) / 3), s: sst((0.35 - v) / 0.3) }; };
/** The lawn point (x, z) at 0..1 along the walk. Pure. */
/** @type {(k: number) => { x: number, z: number }} */
export const hogSpot = (k) => ({ x: D31.x0 + (D31.x1 - D31.x0) * k, z: D31.z + 0.9 * Math.sin(k * 5) });
/** Which of a pair of cells (right-facing, left-facing) to draw for something at (x, z) moving by (dx, dz) as the camera `cam` {x, z} sees it: right when it goes to the right of the screen, and also with no camera. Pure. */
/** @type {<T>(cam: { x: number, z: number } | null | undefined, x: number, z: number, dx: number, dz: number, right: T, left: T) => T} */
export const facing = (cam, x, z, dx, dz, right, left) => { if (!cam || !Number.isFinite(cam.x + cam.z)) return right; const fx = x - cam.x; const fz = z - cam.z; return dz * fx - dx * fz >= 0 ? right : left; };

/** One frame of pass 31. `put` is the tide module's. Returns the glow weight (none). */
/** @typedef {{ put: (add: number | boolean, x: number, y: number, z: number, s: number, r: number, g: number, b: number, kd?: number) => void, t: number, hour: number, motion: boolean, lite: boolean, wx: { storm: number } | null, seed: unknown, gy: (x: number, z: number) => number, hog: unknown, cold: boolean, frozen: boolean, cam: { x: number, z: number } | null | undefined }} Detail31Args */
/** @param {Detail31Args} args */
export function drawDetail31({ put, t, hour, motion, lite, wx, seed, gy, hog, cold, frozen, cam }) {
  if (lite) return 0; const storm = wx ? wx.storm : 0; const h24 = ((hour % 24) + 24) % 24; const calm = 1 - Math.min(1, storm * 2);
  const hk = hogHour(h24) * calm * (cold ? 0 : 1); if (hk < 0.3 || !(hog === 'now' || (!frozen && hogWalk(seed)))) return 0;
  const a = motion ? hogAt(t) : { k: 0.5, e: 1, s: 0 }; const e = a.e * hk; if (e < 0.02) return 0;
  const P = hogSpot(a.k); const Q = hogSpot(Math.min(1, a.k + 0.02)); const nose = motion ? 0.03 * a.s * Math.abs(Math.sin(t * 7)) : 0;
  put(0, P.x, gy(P.x, P.z) + 0.3 + nose, P.z, 1.0 * e, 0.46, 0.34, 0.24, facing(cam, P.x, P.z, Q.x - P.x, Q.z - P.z, KIND.hog, KIND.hogL));
  return 0;
}
