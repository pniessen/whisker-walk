// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS 30 (2026-11-29), drawn shells (a second atlas row) and a duck hen leading her ducklings along the strand. NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no sound, no gameplay effect, no progress.
//   THE ATLAS     lighthousesprites.js gains a second row (64 cells per row, kinds 64 and up) and a clamp of every point to the GPU's own largest point; pass 29's shells are now a scallop and a spiral shell instead of pink egg mounds. New cells: scallop, spiral, duck.
//   THE DUCKS     on a calm morning (1 walk in 5, low tide) a duck hen leads three ducklings in a line along the wet strand, bobbing as they go, and slips away at the far end.
// Reduced motion: the hen and her ducklings stand in a line midway. Lite and the bare rung: none of it.
// No Date and no random number: the hour comes in, the walk's seconds add to it, a hash of the room seed decides the rare one. It can be forced ('now') for the tests and the picture page.
// =============================================================================
import { KIND } from './lighthousesprites.js';
import { sst, walk, span } from './lighthousemath.js';
import { facing } from './lighthousedetail31.js'; // pass 31: the hen turns round, and the drawing faces the way she goes

export const D30 = Object.freeze({ solid: 4, glow: 0, solidLite: 0, glowLite: 0, every: 5, round: 64, ducklings: 3, x: 33.4, z0: 5, z1: 36, lag: 0.045 });
/** Whether a walk in room `seed` sees the ducks. Pure. */
export const duckWalk = (seed) => walk(seed, 157, 113, D30.every);
/** The hours of the ducks (morning), 0..1. Pure. */
export const duckHour = (h) => span(h, 6.5, 11, 0.8);
/** The family at walk second t: { r second of the round, k 0..1 along the strand, e 0..1 seen }. Pure. */
export const duckAt = (t) => { const r = (((t % D30.round) + D30.round) % D30.round); return { r, n: Math.floor(t / D30.round), k: sst(r / D30.round), e: sst(r / 3) * sst((D30.round - 2 - r) / 3) }; };
/** The strand point (x, z) at 0..1 along the walk. Pure. */
export const duckSpot = (k) => { const z = D30.z0 + (D30.z1 - D30.z0) * k; return { x: D30.x + 0.5 * Math.sin(z * 0.35), z }; };

/** One frame of pass 30. `put` is the tide module's. Returns the glow weight (none). */
export function drawDetail30({ put, t, hour, motion, lite, wx, seed, gy, tideLevel, duck, frozen, cam }) {
  if (lite) return 0; const storm = wx ? wx.storm : 0; const h24 = ((hour % 24) + 24) % 24; const calm = 1 - Math.min(1, storm * 2); const q = (on, w) => on === 'now' || (!frozen && w(seed));
  const low = sst((0.5 - (tideLevel ?? 0.5)) / 0.4); const dk = duckHour(h24) * calm * low;
  if (!q(duck, duckWalk) || dk < 0.3) return 0;
  const a = motion ? duckAt(t) : { k: 0.5, e: 1 }; const e = a.e * dk; if (e < 0.02) return 0;
  const back = motion && (a.n & 1) === 1; // pass 31: every other round she walks the strand the other way
  for (let i = 0; i <= D30.ducklings; i++) {
    const kk0 = Math.max(0, a.k - D30.lag * i); const kk = back ? 1 - kk0 : kk0; const P = duckSpot(kk); const Q = duckSpot(back ? kk - 0.02 : kk + 0.02); const bob = motion ? 0.04 * Math.abs(Math.sin(t * 5 + i * 1.7)) : 0; const hen = i === 0;
    put(0, P.x, gy(P.x, P.z) + (hen ? 0.34 : 0.2) + bob, P.z, (hen ? 1.25 : 0.62) * e, hen ? 0.58 : 0.92, hen ? 0.42 : 0.78, hen ? 0.3 : 0.38, facing(cam, P.x, P.z, Q.x - P.x, Q.z - P.z, KIND.duck, KIND.duckL));
  }
  return 0;
}
