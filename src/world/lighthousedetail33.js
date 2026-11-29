// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS 33 (2026-11-29), a snail on the lawn. NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no sound, no gameplay effect, no progress.
//   THE SNAIL  by day (1 walk in 4, calm, not in the cold months) a garden snail inches across the open lawn, shell high and eye stalks up, so slowly that she can pass it and watch it have moved.
// Reduced motion: the snail rests midway. Lite and the bare rung: none of it.
// No Date and no random number: the hour comes in, the walk's seconds add to it, a hash of the room seed decides the rare one. It can be forced ('now') for the tests and the picture page.
// =============================================================================
import { KIND } from './lighthousesprites.js';
import { sst, walk, span } from './lighthousemath.js';

export const D33 = Object.freeze({ solid: 1, glow: 0, solidLite: 0, glowLite: 0, every: 4, round: 300, x0: -12.5, x1: -7, z0: 10.2, z1: 9 });
/** Whether a walk in room `seed` sees the snail. Pure. */
export const snailWalk = (seed) => walk(seed, 191, 139, D33.every);
/** The hours of the snail (by day), 0..1. Pure. */
export const snailHour = (h) => span(h, 6.5, 18.5, 1.5);
/** The snail at walk second t: { k 0..1 along its way, e 0..1 seen }. Pure. */
export const snailAt = (t) => { const r = (((t % D33.round) + D33.round) % D33.round); return { k: r / D33.round, e: sst(r / 8) * sst((D33.round - 8 - r) / 8) }; };
/** The lawn point (x, z) at 0..1 along the way. Pure. */
export const snailSpot = (k) => ({ x: D33.x0 + (D33.x1 - D33.x0) * k, z: D33.z0 + (D33.z1 - D33.z0) * k });

/** One frame of pass 33. `put` is the tide module's. Returns the glow weight (none). */
export function drawDetail33({ put, t, hour, motion, lite, wx, seed, gy, snail, cold, frozen }) {
  if (lite) return 0; const calm = 1 - Math.min(1, (wx ? wx.storm : 0) * 2); const h24 = ((hour % 24) + 24) % 24;
  const sk = snailHour(h24) * calm * (cold ? 0 : 1); if (sk < 0.3 || !(snail === 'now' || (!frozen && snailWalk(seed)))) return 0;
  const a = motion ? snailAt(t) : { k: 0.5, e: 1 }; const e = a.e * sk; if (e < 0.02) return 0;
  const P = snailSpot(a.k); const stalk = motion ? 1 + 0.03 * Math.sin(t * 0.9) : 1;
  put(0, P.x, gy(P.x, P.z) + 0.1, P.z, 0.6 * e * stalk, 0.62, 0.5, 0.36, KIND.snail);
  return 0;
}
