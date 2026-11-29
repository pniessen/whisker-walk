// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS 21 (2026-11-29), two rock-pool crabs sparring, a postal boat at the strand, a rare aurora. NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no sound, no gameplay effect, no progress.
// Drawn into the tide module's pooled Points (lighthousetide.js calls drawDetail21 each frame; fixed slots, nothing made or grown while she walks):
//   THE DUEL     at low tide by day two crabs stand claw to claw in the fourth pool and jostle in bursts while a small third crab watches from the rim (1 walk in 4).
//   THE POST     by day on a rare walk (1 in 4) a little postal boat comes in across the bay with a post-carrier and a red flag, lies at the water's edge for a while, then goes back out.
//   THE AURORA   on a rare clear night (1 in 6) soft green and violet curtains drift low over the north sea; fog or a storm and it is not there.
// Reduced motion: the crabs hold their pose, the postal boat lies still at the edge, the aurora hangs unmoving. Lite: none of it.
// No Date and no random number: the hour comes in, the walk's seconds add to it, a hash of the room seed decides the rare ones. They can be forced ('now') for the tests and the picture page.
// =============================================================================
import { KIND } from './lighthousesprites.js';
import { POOLS } from './lighthouseplan.js';

const sst = (u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
const hash = (n) => { let h = (n * 374761393 + 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const D21 = Object.freeze({ solid: 3, glow: 4, solidLite: 0, glowLite: 0, duelEvery: 4, postEvery: 4, auroraEvery: 6, postAt: 25, postLen: 110, dockX: 41.2, dockZ: 9, farX: 74 });

/** Whether a walk in room `seed` sees the crabs spar (1 in 4) / the postal boat (1 in 4) / the aurora (1 in 6). Pure. */
export const duelWalk = (seed) => seed !== null && seed !== undefined && Math.floor(hash(Number(seed) * 31 + 7) * D21.duelEvery) === 0;
export const postWalk = (seed) => seed !== null && seed !== undefined && Math.floor(hash(Number(seed) * 37 + 11) * D21.postEvery) === 0;
export const auroraWalk = (seed) => seed !== null && seed !== undefined && Math.floor(hash(Number(seed) * 41 + 3) * D21.auroraEvery) === 0;
/** The postal boat at 0..1 of its visit: { x, e (fade 0..1), docked (0..1) }. In from the open bay, a long stay, back out. Pure. */
export const postAt = (u) => { const inK = sst(u / 0.28); const outK = sst((u - 0.76) / 0.24); const x = D21.farX + (D21.dockX - D21.farX) * inK + (D21.farX - D21.dockX) * outK; return { x, e: sst(u / 0.06) * sst((1 - u) / 0.06), docked: sst((u - 0.24) / 0.06) * sst((0.8 - u) / 0.06) }; };
/** The hours of the crabs and the post (0..1), and of the aurora's night (0..1). Pure. */
export const dayHour = (h) => { const x = ((h % 24) + 24) % 24; return x >= 9 && x < 17 ? sst((x - 9) / 0.6) * sst((17 - x) / 0.6) : 0; };
export const crabHour = (h) => { const x = ((h % 24) + 24) % 24; return x >= 7 && x < 18.5 ? sst((x - 7) / 0.6) * sst((18.5 - x) / 0.6) : 0; };
export const auroraHour = (h) => { const x = ((h % 24) + 24) % 24; return x >= 21 ? sst((x - 21) / 0.6) : x < 4 ? sst((4 - x) / 0.6) : 0; };

const CURTAINS = Object.freeze([[34, 15, -64, 0.1, 0.5, 0.32, 64], [56, 20, -68, 0.16, 0.56, 0.36, 70], [78, 17, -62, 0.26, 0.32, 0.56, 62], [98, 13, -56, 0.1, 0.46, 0.34, 56]]);

/** One frame of pass 21. `put` is the tide module's; `st` its state. Returns the glow weight. */
export function drawDetail21({ put, st, t, hour, motion, lite, wx, seed, gy, tideLevel, duel, post, aurora, frozen }) {
  let gw = 0; if (lite) return gw; const storm = wx ? wx.storm : 0; const fog = wx ? wx.fog : 0; const h24 = ((hour % 24) + 24) % 24; st.post = 0; st.aurora = 0;
  // ---- THE DUEL at low tide by day: two crabs claw to claw, a third watching
  const low = sst((0.5 - (tideLevel ?? 0.5)) / 0.4); const ck = crabHour(h24) * low * (1 - Math.min(1, storm * 1.5));
  if ((duel === 'now' || (!frozen && duelWalk(seed))) && ck > 0.1) {
    const P = POOLS[3]; const x = P.x + 0.2; const z = P.z - 0.3; const burst = motion ? Math.max(0, Math.sin(t * 0.6)) : 0; const jx = motion ? burst * 0.06 * Math.sin(t * 17) : 0; const hop = motion ? burst * 0.05 * Math.abs(Math.sin(t * 8.5)) : 0;
    put(0, x + jx, gy(x, z) + 0.34 + hop, z, 2.8 * ck, 0.9, 0.2, 0.12, KIND.duel);
    const wx2 = P.x - P.r * 0.55 + (motion ? 0.08 * Math.sin(t * 0.4) : 0); const wz2 = P.z + P.r * 0.5; put(0, wx2, gy(wx2, wz2) + 0.2, wz2, 0.7 * ck, 0.7, 0.3, 0.2, KIND.crab);
  }
  // ---- THE POST: a little boat in across the bay, a stay at the edge, out again
  const dk = crabHour(h24) * dayHour(h24) * (1 - Math.min(1, Math.max(storm * 1.5, fog * 1.1)));
  if ((post === 'now' || (!frozen && postWalk(seed))) && dk > 0.05) {
    const u = motion ? (t - (post === 'now' ? 1 : D21.postAt)) / D21.postLen : 0.5;
    if (u > 0 && u < 1) {
      const p = postAt(u); const e = p.e * dk; const bob = motion ? 0.07 * Math.sin(t * 0.9) * (1 - 0.6 * p.docked) : 0; st.post = e;
      put(0, p.x, 0.95 + bob, D21.dockZ + (motion ? 0.2 * Math.sin(t * 0.3) * (1 - p.docked) : 0), 3.8 * e, 0.4, 0.3, 0.26, KIND.postboat);
    }
  }
  // ---- THE AURORA on a rare clear night
  const ak = auroraHour(h24) * (1 - Math.min(1, storm * 3)) * (1 - Math.min(1, fog * 2.5));
  if ((aurora === 'now' || (!frozen && auroraWalk(seed))) && ak > 0.05) {
    const env = motion ? sst(t / 25) : 1; st.aurora = ak * env;
    for (let k = 0; k < CURTAINS.length; k++) { const C = CURTAINS[k]; const dr = motion ? 3.5 * Math.sin(t * 0.07 + k * 1.7) : 0; const sw = motion ? 0.7 + 0.3 * Math.sin(t * 0.21 + k * 2.3) : 0.85; put(1, C[0] + dr, C[1] + (motion ? 1.2 * Math.sin(t * 0.13 + k) : 0), C[2], C[6] * (0.9 + 0.1 * sw), C[3] * sw * ak * env, C[4] * sw * ak * env, C[5] * sw * ak * env); gw += 0.006 * ak * env; }
  }
  return gw;
}
