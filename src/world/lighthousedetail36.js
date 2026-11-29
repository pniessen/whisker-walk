// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS 36 (2026-11-29), a frog on the lawn at dusk. NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no sound, no gameplay effect, no progress.
//   THE FROG  in the evening (1 walk in 4, calm, any season) a green frog sits on the damp lawn, its throat swelling and easing, then leaps in one long arc to its next spot, always facing the way it leapt (four cells in row two: sitting or leaping, facing right or left).
// Reduced motion: it sits at its first spot. Lite and the bare rung: none of it.
// No Date and no random number: the hour comes in, the walk's seconds add to it, a hash of the room seed decides the walk. It can be forced ('now') for the tests and the picture page.
// =============================================================================
import { KIND } from './lighthousesprites.js';
import { sst, walk, span } from './lighthousemath.js';
import { facing } from './lighthousedetail31.js';

export const D36 = Object.freeze({ solid: 1, glow: 0, solidLite: 0, glowLite: 0, every: 4, leg: 9, leap: 0.9, spots: Object.freeze([[-13, 14], [-11, 15.5], [-9.5, 14], [-12, 12.5]]) });
/** Whether a walk in room `seed` sees the frog. Pure. */
export const frogWalk = (seed) => walk(seed, 211, 163, D36.every);
/** The hours of the frog (the evening), 0..1. Pure. */
export const frogHour = (h) => span(h, 17, 23, 1.5);
/** The frog at walk second t: { x, z, dx, dz (the leg's way), h 0..1 of the leap's height (0 on the ground), air (leaping), pulse -1..1 (the throat) }. Pure. */
export const frogAt = (t) => {
  const n = D36.spots.length; const L = D36.leg * n; const r = ((t % L) + L) % L; const i = Math.floor(r / D36.leg); const u = r - i * D36.leg; const a = D36.spots[i]; const b = D36.spots[(i + 1) % n];
  const air = u > D36.leg - D36.leap; const f = air ? (u - (D36.leg - D36.leap)) / D36.leap : 0; const d = sst(f);
  return { x: a[0] + (b[0] - a[0]) * d, z: a[1] + (b[1] - a[1]) * d, dx: b[0] - a[0], dz: b[1] - a[1], h: air ? Math.sin(f * Math.PI) : 0, air, pulse: air ? 0 : Math.sin(u * 4.2) };
};

/** One frame of pass 36. `put` is the tide module's. Returns the glow weight (none). */
export function drawDetail36({ put, t, hour, motion, lite, wx, seed, gy, frog, frozen, cam }) {
  if (lite) return 0; const calm = 1 - Math.min(1, (wx ? wx.storm : 0) * 2); const fk = frogHour(((hour % 24) + 24) % 24) * calm;
  if (fk < 0.3 || !(frog === 'now' || (!frozen && frogWalk(seed)))) return 0;
  const a = motion ? frogAt(t) : { x: D36.spots[0][0], z: D36.spots[0][1], dx: 1, dz: 0, h: 0, air: false, pulse: 0 };
  const k = facing(cam, a.x, a.z, a.dx, a.dz, a.air ? KIND.frogJ : KIND.frog, a.air ? KIND.frogJL : KIND.frogL);
  put(0, a.x, gy(a.x, a.z) + 0.17 + 0.3 * a.h, a.z, (0.5 + 0.025 * a.pulse) * fk, 0.4, 0.58, 0.28, k);
  return 0;
}
