// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS 35 (2026-11-29), a robin on the lawn. NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no sound, no gameplay effect, no progress.
//   THE ROBIN  by day (1 walk in 4, calm, any season) a robin stands on the lawn, pecks at the grass three times, then hops two small hops to its next spot, always facing the way it hopped (four cells in row two: upright or pecking, facing right or left).
// Reduced motion: it stands upright at its first spot. Lite and the bare rung: none of it.
// No Date and no random number: the hour comes in, the walk's seconds add to it, a hash of the room seed decides the walk. It can be forced ('now') for the tests and the picture page.
// =============================================================================
import { KIND } from './lighthousesprites.js';
import { sst, walk, span } from './lighthousemath.js';
import { facing } from './lighthousedetail31.js';

export const D35 = Object.freeze({ solid: 1, glow: 0, solidLite: 0, glowLite: 0, every: 4, leg: 7, hop: 1.2, pecks: Object.freeze([[1, 1.5], [2.4, 2.9], [3.8, 4.2]]), spots: Object.freeze([[-8, 12.5], [-5.5, 13.5], [-3.5, 12], [-6.5, 10.8]]) });
/** Whether a walk in room `seed` sees the robin. Pure. */
export const robinWalk = (seed) => walk(seed, 201, 157, D35.every);
/** The hours of the robin (by day), 0..1. Pure. */
export const robinHour = (h) => span(h, 7, 19, 1.5);
/** The robin at walk second t: { x, z, dx, dz (the leg's way), h 0..1 of a hop's height (0 on the ground), peck (bending to peck) }. Pure. */
export const robinAt = (t) => {
  const n = D35.spots.length; const L = D35.leg * n; const r = ((t % L) + L) % L; const i = Math.floor(r / D35.leg); const u = r - i * D35.leg; const a = D35.spots[i]; const b = D35.spots[(i + 1) % n];
  const d = sst((u - (D35.leg - D35.hop)) / D35.hop); const hp = u > D35.leg - D35.hop ? Math.abs(Math.sin(((u - (D35.leg - D35.hop)) / D35.hop) * Math.PI * 2)) : 0;
  return { x: a[0] + (b[0] - a[0]) * d, z: a[1] + (b[1] - a[1]) * d, dx: b[0] - a[0], dz: b[1] - a[1], h: hp, peck: D35.pecks.some((p) => u >= p[0] && u < p[1]) };
};

/** One frame of pass 35. `put` is the tide module's. Returns the glow weight (none). */
export function drawDetail35({ put, t, hour, motion, lite, wx, seed, gy, robin, frozen, cam }) {
  if (lite) return 0; const calm = 1 - Math.min(1, (wx ? wx.storm : 0) * 2); const rk = robinHour(((hour % 24) + 24) % 24) * calm;
  if (rk < 0.3 || !(robin === 'now' || (!frozen && robinWalk(seed)))) return 0;
  const a = motion ? robinAt(t) : { x: D35.spots[0][0], z: D35.spots[0][1], dx: 1, dz: 0, h: 0, peck: false };
  const k = facing(cam, a.x, a.z, a.dx, a.dz, a.peck ? KIND.robinP : KIND.robin, a.peck ? KIND.robinPL : KIND.robinL);
  put(0, a.x, gy(a.x, a.z) + 0.2 + 0.14 * a.h, a.z, 0.55 * rk, 0.78, 0.5, 0.34, k);
  return 0;
}
