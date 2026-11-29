// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS 37 (2026-11-29), a ladybird on a grass blade. NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no sound, no gameplay effect, no progress.
//   THE LADYBIRD  by day (1 walk in 5, calm, not in winter) a small red ladybird with seven spots climbs a grass blade by the bench, stops at the tip, opens its wing cases a moment, then walks back down and round again (two cells in row two: shut, and wing cases open).
// Reduced motion: it sits shut at the blade's foot. Lite and the bare rung: none of it.
// No Date and no random number: the hour comes in, the walk's seconds add to it, a hash of the room seed decides the walk. It can be forced ('now') for the tests and the picture page.
// =============================================================================
import { KIND } from './lighthousesprites.js';
import { sst, walk, span } from './lighthousemath.js';

export const D37 = Object.freeze({ solid: 1, glow: 0, solidLite: 0, glowLite: 0, every: 5, x: -10.6, z: 12.6, rise: 0.55, cycle: 24, climb: 9, rest: 4 });
/** Whether a walk in room `seed` sees the ladybird. Pure. */
export const ladyWalk = (seed) => walk(seed, 223, 167, D37.every);
/** The hours of the ladybird (the day), 0..1. Pure. */
export const ladyHour = (h) => span(h, 8, 18, 1.5);
/** The ladybird at walk second t: { u 0..1 up the blade, open (wing cases open at the tip) }. Pure. */
export const ladyAt = (t) => {
  const r = ((t % D37.cycle) + D37.cycle) % D37.cycle; const down = D37.cycle - D37.climb - D37.rest;
  if (r < D37.climb) return { u: sst(r / D37.climb), open: false };
  if (r < D37.climb + D37.rest) return { u: 1, open: r > D37.climb + 1 && r < D37.climb + D37.rest - 1 };
  return { u: 1 - sst((r - D37.climb - D37.rest) / down), open: false };
};

/** One frame of pass 37. `put` is the tide module's. Returns the glow weight (none). */
export function drawDetail37({ put, t, hour, motion, lite, wx, seed, gy, lady, cold, frozen }) {
  if (lite) return 0; const calm = 1 - Math.min(1, (wx ? wx.storm : 0) * 2); const lk = ladyHour(((hour % 24) + 24) % 24) * calm * (cold ? 0 : 1);
  if (lk < 0.3 || !(lady === 'now' || (!frozen && ladyWalk(seed)))) return 0;
  const a = motion ? ladyAt(t) : { u: 0, open: false };
  put(0, D37.x + 0.05 * a.u, gy(D37.x, D37.z) + 0.06 + D37.rise * a.u, D37.z, 0.2 * lk, 0.86, 0.16, 0.12, a.open ? KIND.ladyO : KIND.lady);
  return 0;
}
