// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS 26 (2026-11-29), geese flying south in a V, a gull that steals a chip from the bench, flying fish leaping in the bay. NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no sound, no gameplay effect, no progress.
// Drawn into the tide module's pooled Points (lighthousetide.js calls drawDetail26 each frame; fixed slots, nothing made or grown while she walks):
//   THE GEESE   in spring and autumn by day (1 walk in 4, calm) five geese in a V cross the high sky from west to east, wings beating in turn.
//   THE GULL    by day (1 in 4, calm, not on the sailor's walks) a chip lies at the bench's end; a gull glides in, stands, pecks, snatches it and flies off over the bay with it.
//   THE FISH    on a summer midday (1 in 5, calm) three flying fish leap one after another across the bay.
// Reduced motion: the geese hang mid-sky, the gull stands by the chip, the fish are held mid-leap. Lite: none of it.
// No Date and no random number: the hour and the season come in, the walk's seconds add to it, a hash of the room seed decides the rare ones. They can be forced ('now') for the tests and the picture page.
// =============================================================================
import { KIND } from './lighthousesprites.js';
import { sst, walk, span } from './lighthousemath.js';
import { sailorWalk } from './lighthousedetail24.js';

export const D26 = Object.freeze({ solid: 10, glow: 0, solidLite: 0, glowLite: 0, geeseEvery: 4, gullEvery: 4, fishEvery: 5, flock: 5, flockRound: 90, flockY: 24, flockZ: 14, gullRound: 36, benchX: -12, benchZ: -6.45, fishRound: 14, fishX: 46, fishZ: 14, fish: 3 });
/** Whether a walk in room `seed` sees the geese (1 in 4) / the gull (1 in 4) / the fish (1 in 5). Pure. */
export const geeseWalk = (/** @type {unknown} */ seed) => walk(seed, 103, 71, D26.geeseEvery);
export const gullWalk = (/** @type {unknown} */ seed) => walk(seed, 107, 73, D26.gullEvery);
export const fishWalk = (/** @type {unknown} */ seed) => walk(seed, 109, 79, D26.fishEvery);
/** The hours of the geese, the gull and the fish (0..1). Pure. */
export const geeseHour = (/** @type {number} */ h) => span(h, 7.5, 17.5, 1);
export const gullHour = (/** @type {number} */ h) => span(h, 7, 18, 0.8);
export const fishHour = (/** @type {number} */ h) => span(h, 10, 16, 1);
/** The flock's leader at walk second t: { x, e (0..1 seen) }, west to east, then gone for the rest of the round. Pure. */
export const flockAt = (/** @type {number} */ t) => { const r = (((t % D26.flockRound) + D26.flockRound) % D26.flockRound); return { x: -70 + r * 2.1, e: sst(r / 4) * sst((88 - r) / 4) }; };
/** Goose k's place behind the leader: { dx, dy, dz } (pass 27: a clear V as the sky shows it, the lead at the point and two even arms trailing up and down, pairs stepping back and out; no depth). Pure. */
export const gooseSlot = (/** @type {number} */ k) => { const n = Math.ceil(k / 2); return { dx: -2.1 * n, dy: (k % 2 ? 1 : -1) * 1.25 * n, dz: 0 }; };
/** The gull at walk second t: { mode 0 away / 1 gliding in / 2 on the bench / 3 flying off, x, y (above the seat), chip 0 gone / 1 on the bench / 2 in its beak, e }. Pure. */
export const gullAt = (/** @type {number} */ t) => {
  const r = (((t % D26.gullRound) + D26.gullRound) % D26.gullRound); const bx = D26.benchX;
  if (r < 7) { const k = sst(r / 7); return { mode: 1, x: bx + 16 * (1 - k), y: 4.5 * (1 - k), chip: 1, e: sst(r / 1.5) }; }
  if (r < 14) return { mode: 2, x: bx, y: 0, chip: 1, e: 1 };
  if (r < 21) { const u = sst((r - 14) / 7); return { mode: 3, x: bx + 16 * u, y: 4.5 * u, chip: 2, e: sst((21 - r) / 2) }; }
  return { mode: 0, x: bx, y: 0, chip: 0, e: 0 };
};
/** Flying fish k's leap at walk second t: { u 0..1 along the arc or -1 resting, x, y }. They leap in turn, 0.55 s apart. Pure. */
export const fishAt = (/** @type {number} */ t, /** @type {number} */ k) => { const r = (((t % D26.fishRound) + D26.fishRound) % D26.fishRound); const u = (r - k * 0.55) / 2.2; if (u < 0 || u > 1) return { u: -1, x: D26.fishX + k * 1.4, y: 0 }; return { u, x: D26.fishX + 7 * u + k * 1.4, y: 0.15 + 1.6 * Math.sin(Math.PI * u) }; };

/** @typedef {{ put: (add: number, x: number, y: number, z: number, s: number, r: number, g: number, b: number, kd?: number) => void, t: number, hour: number, motion: boolean, lite: boolean, wx?: { storm: number } | null, seed: unknown, gy: (x: number, z: number) => number, season: string, geese?: unknown, gullchip?: unknown, fish?: unknown, frozen?: boolean }} Frame26 */
/** One frame of pass 26. `put` is the tide module's. Returns the glow weight. */
export function drawDetail26(/** @type {Frame26} */ { put, t, hour, motion, lite, wx, seed, gy, season, geese, gullchip, fish, frozen }) {
  let gw = 0; if (lite) return gw; const storm = wx ? wx.storm : 0; const h24 = ((hour % 24) + 24) % 24; const calm = 1 - Math.min(1, storm * 2); const q = (/** @type {unknown} */ on, /** @type {(s: unknown) => boolean} */ w) => on === 'now' || (!frozen && w(seed));
  // ---- THE GEESE in a V across the high sky
  const gk = geeseHour(h24) * calm;
  if (q(geese, geeseWalk) && (geese === 'now' || season === 'spring' || season === 'autumn') && gk > 0.05) {
    const a = motion ? flockAt(t + 12) : { x: 20, e: 1 }; const e = a.e * gk;
    if (e > 0.02) for (let k = 0; k < D26.flock; k++) { const s = gooseSlot(k); put(0, a.x + s.dx, D26.flockY + s.dy + (motion ? 0.3 * Math.sin(t * 0.8) : 0), D26.flockZ + s.dz, 3.6 * e, 0.3, 0.29, 0.28, motion && Math.sin(t * 3.2 + k * 0.8) < 0 ? KIND.gooseD : KIND.goose); }
  }
  // ---- THE GULL and the chip on the bench's end
  const lk = gullHour(h24) * calm;
  if (lk > 0.1 && (gullchip === 'now' || (!frozen && gullWalk(seed) && !sailorWalk(seed)))) {
    const a = motion ? gullAt(t + 3) : { mode: 2, x: D26.benchX, y: 0, chip: 1, e: 1 }; const bx = D26.benchX; const bz = D26.benchZ; const seat = gy(bx, bz) + 0.56; const e = a.e * lk;
    if (a.mode > 0 && e > 0.02) {
      const air = a.mode === 1 || a.mode === 3; const peck = motion && a.mode === 2 ? 0.07 * Math.max(0, Math.sin(t * 5)) : 0;
      put(0, a.x, seat + 0.1 + a.y - peck + (air ? 0.12 * Math.sin(t * 7) : 0), bz, (air ? 1.5 : 0.8) * e, 0.95, 0.95, 0.93, air ? KIND.tern : KIND.gull);
      if (a.chip === 1) put(0, bx, seat + 0.05, bz + 0.6, 0.5 * e, 0.9, 0.7, 0.3, KIND.chip);
      else if (a.chip === 2) put(0, a.x + 0.35, seat + a.y - 0.05, bz, 0.42 * e, 0.9, 0.7, 0.3, KIND.chip);
    }
  }
  // ---- THE FISH leaping across the bay on a summer midday
  const fk = fishHour(h24) * (1 - Math.min(1, storm * 5));
  if (q(fish, fishWalk) && (fish === 'now' || season === 'summer') && fk > 0.1) {
    for (let k = 0; k < D26.fish; k++) {
      const a = motion ? fishAt(t, k) : { u: 0.5, x: D26.fishX + 3.5 + k * 1.4, y: 1.75 };
      if (a.u >= 0) { put(0, a.x, a.y, D26.fishZ + 0.5 * k, 1.1 * fk, 0.82, 0.9, 0.95, KIND.fish); }
    }
  }
  return gw;
}
