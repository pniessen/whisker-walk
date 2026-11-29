// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS 34 (2026-11-29), a dragonfly over the lawn. NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no sound, no gameplay effect, no progress.
//   THE DRAGONFLY  by day (1 walk in 3, calm, not in the cold months) a blue dragonfly hovers over the lawn, wings a-flicker, darts to the next spot and hovers again, always facing the way it went (four cells: wings up or level, facing right or left).
// Reduced motion: it hovers at its first spot, wings up. Lite and the bare rung: none of it.
// No Date and no random number: the hour comes in, the walk's seconds add to it, a hash of the room seed decides the walk. It can be forced ('now') for the tests and the picture page.
// =============================================================================
import { KIND } from './lighthousesprites.js';
import { sst, walk, span } from './lighthousemath.js';
import { facing } from './lighthousedetail31.js';

export const D34 = Object.freeze({ solid: 1, glow: 0, solidLite: 0, glowLite: 0, every: 3, leg: 8, dart: 0.8, spots: Object.freeze([[-9, 7.5], [-5, 9], [-11, 4.5], [-6.5, 5.5]]) });
/** Whether a walk in room `seed` sees the dragonfly. Pure. */
export const dragonWalk = (seed) => walk(seed, 197, 149, D34.every);
/** The hours of the dragonfly (by day), 0..1. Pure. */
export const dragonHour = (h) => span(h, 9, 17.5, 1.5);
/** The dragonfly at walk second t: { x, z, dx, dz (the leg's way), d 0..1 how far through its dart (0 while it hovers) }. Pure. */
export const dragonAt = (t) => {
  const n = D34.spots.length; const L = D34.leg * n; const r = ((t % L) + L) % L; const i = Math.floor(r / D34.leg); const u = r - i * D34.leg; const a = D34.spots[i]; const b = D34.spots[(i + 1) % n];
  const d = sst((u - (D34.leg - D34.dart)) / D34.dart); return { x: a[0] + (b[0] - a[0]) * d, z: a[1] + (b[1] - a[1]) * d, dx: b[0] - a[0], dz: b[1] - a[1], d };
};

/** One frame of pass 34. `put` is the tide module's. Returns the glow weight (none). */
export function drawDetail34({ put, t, hour, motion, lite, wx, seed, gy, dragon, cold, frozen, cam }) {
  if (lite) return 0; const calm = 1 - Math.min(1, (wx ? wx.storm : 0) * 2); const dk = dragonHour(((hour % 24) + 24) % 24) * calm * (cold ? 0 : 1);
  if (dk < 0.3 || !(dragon === 'now' || (!frozen && dragonWalk(seed)))) return 0;
  const a = motion ? dragonAt(t) : { x: D34.spots[0][0], z: D34.spots[0][1], dx: 1, dz: 0, d: 0 }; const flat = motion && Math.floor(t * 18) % 2 === 1; const bob = motion ? 0.07 * Math.sin(t * 2.3) + 0.12 * Math.sin(a.d * Math.PI) : 0;
  const R = flat ? KIND.dragonF : KIND.dragon; const Lf = flat ? KIND.dragonLF : KIND.dragonL; const k = facing(cam, a.x, a.z, a.dx, a.dz, R, Lf);
  put(0, a.x, gy(a.x, a.z) + 1.3 + bob, a.z, 0.9 * dk, 0.42, 0.8, 0.92, k);
  return 0;
}
