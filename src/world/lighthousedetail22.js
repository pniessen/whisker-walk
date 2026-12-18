// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS 22 (2026-11-29), puffins on the cliff, a seal pup on the rocks, a far kite-surfer, a dawn sea mist. NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no sound, no gameplay effect, no progress.
// Drawn into the tide module's pooled Points (lighthousetide.js calls drawDetail22 each frame; fixed slots, nothing made or grown while she walks):
//   THE PUFFINS   in spring and summer by day (1 walk in 3) two puffins stand on the plateau's west lip and nod to each other in turn (calm weather).
//   THE PUP       at low tide by day (1 in 5) a seal pup lies on the rocks by the fifth pool and breathes slowly.
//   THE SURFER    by day, in a fair wind (1 in 6) a kite-surfer tacks across the far east sea, a small bright kite over a board.
//   THE MIST      at dawn (1 in 3) three soft banks of sea mist lie low over the bay, drift a little and thin away by mid-morning; fog and storms have their own weather.
// Reduced motion: the puffins stand, the pup lies, the surfer is held part way across, the mist hangs. Lite: none of it.
// No Date and no random number: the hour comes in, the walk's seconds add to it, a hash of the room seed decides the rare ones. They can be forced ('now') for the tests and the picture page.
// =============================================================================
import { KIND } from './lighthousesprites.js';
import { POOLS, PLATEAU } from './lighthouseplan.js';
import { sst, hash, walk, span } from './lighthousemath.js';

export const D22 = Object.freeze({ solid: 4, glow: 3, solidLite: 0, glowLite: 0, puffinEvery: 3, pupEvery: 5, surfEvery: 6, mistEvery: 3, surfAt: 15, surfLen: 150, surfX: 84, surfZ: 52 });
/** @typedef {(add: number, x: number, y: number, z: number, s: number, r: number, g: number, b: number, kd?: number) => void} PutFn */
/** @typedef {{ storm: number, fog: number }} Wx22 */
const LIP = Object.freeze({ x: PLATEAU.minX + 0.9, z: -24 });
const MIST = Object.freeze([[46, -14, 0.9], [60, 8, 1.1], [72, 30, 0.8]]); // [x, z, lift]

/** Whether a walk in room `seed` sees the puffins (1 in 3) / the seal pup (1 in 5) / the kite-surfer (1 in 6) / the dawn mist (1 in 3). Pure. */
export const puffinWalk = (/** @type {number | string | null | undefined} */ seed) => walk(seed, 43, 17, D22.puffinEvery);
export const pupWalk = (/** @type {number | string | null | undefined} */ seed) => walk(seed, 47, 19, D22.pupEvery);
export const surfWalk = (/** @type {number | string | null | undefined} */ seed) => walk(seed, 53, 23, D22.surfEvery);
export const mistWalk = (/** @type {number | string | null | undefined} */ seed) => walk(seed, 59, 29, D22.mistEvery);
/** The kite-surfer at 0..1 of the crossing: { x, z, e (fade 0..1) }; it tacks to and fro while it goes the length of the sea. Pure. */
export const surfAt = (/** @type {number} */ u) => ({ x: D22.surfX + 7 * Math.sin(u * 9), z: D22.surfZ - 2 * D22.surfZ * u, e: sst(u / 0.06) * sst((1 - u) / 0.06) });
/** The hours of the puffins (0..1), the pup, the surfer and the dawn mist. Pure. */
export const puffinHour = (/** @type {number} */ h) => span(h, 7, 18.5, 0.7);
export const pupHour = (/** @type {number} */ h) => span(h, 9, 17, 0.6);
export const surfHour = (/** @type {number} */ h) => span(h, 10, 17, 0.6);
export const mistHour = (/** @type {number} */ h) => span(h, 4.8, 9.2, 1.1);

/** One frame of pass 22. `put` is the tide module's; `st` its state. Returns the glow weight. */
/** @param {{ put: PutFn, st: Record<string, unknown>, t: number, hour: number, motion: boolean, lite: boolean, wx: Wx22 | null, seed: number | string | null | undefined, gy: (x: number, z: number) => number, tideLevel: number | null | undefined, season: string, puffin: unknown, pup: unknown, surf: unknown, mist: unknown, frozen: boolean }} a */
export function drawDetail22({ put, st, t, hour, motion, lite, wx, seed, gy, tideLevel, season, puffin, pup, surf, mist, frozen }) {
  let gw = 0; if (lite) return gw; const storm = wx ? wx.storm : 0; const fog = wx ? wx.fog : 0; const h24 = ((hour % 24) + 24) % 24; st.surf = 0; st.mist = 0; const calm = 1 - Math.min(1, storm * 1.5);
  // ---- THE PUFFINS on the cliff lip: they nod in turn
  const pk = puffinHour(h24) * calm * (1 - Math.min(1, fog));
  if ((puffin === 'now' || (!frozen && (season === 'spring' || season === 'summer') && puffinWalk(seed))) && pk > 0.1) {
    for (let k = 0; k < 2; k++) { const x = LIP.x + k * 0.7; const z = LIP.z + k * 0.8; const nod = motion ? Math.max(0, Math.sin(t * 1.1 + k * 3.1)) ** 5 * 0.06 : 0; put(0, x, gy(x, z) + 0.3 - nod, z, 0.8 * pk, 0.95, 0.92, 0.9, KIND.puffin); }
  }
  // ---- THE PUP on the rocks by the fifth pool at low tide, breathing
  const low = sst((0.5 - (tideLevel ?? 0.5)) / 0.4); const uk = pupHour(h24) * low * calm;
  if ((pup === 'now' || (!frozen && pupWalk(seed))) && uk > 0.1) { const P = POOLS[4]; const x = P.x + P.r * 0.95; const z = P.z + 0.4; put(0, x, gy(x, z) + 0.22, z, (1.5 + (motion ? 0.05 * Math.sin(t * 1.6) : 0)) * uk, 0.78, 0.74, 0.7, KIND.pup); }
  // ---- THE SURFER far out on the east sea, tacking south to north
  const sk = surfHour(h24) * (1 - Math.min(1, storm * 2)) * (1 - Math.min(1, fog * 1.2));
  if ((surf === 'now' || (!frozen && surfWalk(seed))) && sk > 0.05) {
    const u = motion ? (t - (surf === 'now' ? 1 : D22.surfAt)) / D22.surfLen : 0.35;
    if (u > 0 && u < 1) { const p = surfAt(u); const e = p.e * sk; st.surf = e; put(0, p.x, 1.5 + (motion ? 0.12 * Math.sin(t * 1.3) : 0), p.z, 7 * e, 1, 0.55, 0.2, KIND.surfer); }
  }
  // ---- THE MIST at dawn: three low banks, drifting, thinning with the morning
  const mk = mistHour(h24) * calm * (1 - Math.min(1, fog * 1.5));
  if ((mist === 'now' || (!frozen && mistWalk(seed))) && mk > 0.05) {
    const env = motion ? sst(t / 20) : 1; st.mist = mk * env;
    for (let k = 0; k < MIST.length; k++) { const M = MIST[k]; const dx = motion ? 3 * Math.sin(t * 0.04 + k * 2) : 0; const w = 0.035 * mk * env; put(1, M[0] + dx, M[2] * 0.5, M[1], 60 * (0.9 + (motion ? 0.1 * Math.sin(t * 0.09 + k) : 0)), w, w * 1.1, w * 1.3); gw += 0.002 * mk * env; }
  }
  return gw;
}
