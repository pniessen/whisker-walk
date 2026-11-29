// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS 18 (2026-11-28), a weather vane, gull chicks, tide-pool life and one rare first hop. NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no gameplay effect, no progress.
// Drawn into the tide module's two pooled Points (lighthousetide.js calls drawDetail18 each frame; fixed slots, nothing made or grown while she walks):
//   THE VANE     a little arrow-and-fish weather vane on the cottage ridge swings slowly with the breeze (faster in a storm, end-on as it turns); the low sun glints on it at dawn and dusk.
//   THE ROCKS    in summer by day (calm weather) a parent gull and fluffy chicks sit on the two sea stacks where spring left its eggs; the chicks bob.
//   THE POOLS    at low tide a hermit crab trundles round the first pool's rim in its spiral shell, and two sea anemones open and close in the third.
//   RARE (1 in 6) one chick takes its first hops on the rock, wings flicking, and lands with one tiny tick (sound.tick, one of the four accents; never a tune).
// Reduced motion: still poses (the vane faces east, the chicks sit, the hermit rests, the anemones stay open; no first hop). Lite: the vane and the hermit crab only.
// No Date and no random number: the hour comes in, the walk's seconds add to it, a hash of counters decides the rest. The rare one can be forced for the tests and the picture page.
// =============================================================================
import { KIND } from './lighthousesprites.js';
import { GULL_ROCK, PINNACLE, COTTAGE, POOLS, PLATEAU_Y } from './lighthouseplan.js';

const sst = (u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
const hash = (n) => { let h = (n * 374761393 + 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const D18 = Object.freeze({ solid: 9, glow: 2, solidLite: 2, glowLite: 0, hopAt: 24, hopLen: 6, fledgeEvery: 6 });
const VANE = Object.freeze({ x: COTTAGE.x + COTTAGE.w / 2 - 0.7, z: COTTAGE.z, y: PLATEAU_Y + 2.5 + 1.72 + 0.12 + 0.9 }); // on the ridge's east end, clear of the chimney
const CHICKS = Object.freeze([[GULL_ROCK, -0.3, 0.4], [GULL_ROCK, 0.05, -0.5], [PINNACLE, -0.3, 0.4]]); // [rock, dx, dz]
const ANEMONE = Object.freeze([[0.9, 0.95, 0.5, 0.62], [2.5, 0.5, 0.86, 0.8]]); // [angle round the third pool, r, g, b]

/** Whether a walk in room `seed` sees a chick's first hop (1 in 6). Pure. */
export const fledgeWalk = (seed) => seed !== null && seed !== undefined && Math.floor(hash(Number(seed) * 23 + 5) * D18.fledgeEvery) === 0;
/** Which drawn vane (KIND.vane facing east, KIND.vaneL west, KIND.vaneEnd end-on) it shows at heading `a` (radians, 0 = east). Pure. */
export const vaneKind = (a) => { const c = Math.cos(a); return c > 0.35 ? KIND.vane : c < -0.35 ? KIND.vaneL : KIND.vaneEnd; };
/** The vane's heading at walk second t in a storm of `storm` 0..1; still: east. Pure. */
export const vaneHeading = (t, storm = 0, motion = true) => (motion ? 0.9 + (0.9 + 0.8 * storm) * Math.sin(t * (0.15 + 0.3 * storm)) + 0.4 * Math.sin(t * 0.37) : 0);
/** The hermit crab's place round the pool's rim (radians) at second t. Pure. */
export const hermitAngle = (t, motion = true) => (motion ? 2.2 + 0.45 * Math.sin(t * 0.11) : 2.2);

/** One frame of pass 18. `put` is the tide module's; `st` its state (this pass keeps its bits on `st.d18`). Returns the glow weight. */
export function drawDetail18({ put, st, t, hour, motion, lite, wx, sound, seed, gy, chicks, fledge, season, tideLevel, frozen }) {
  let gw = 0; const storm = wx ? wx.storm : 0; const fog = wx ? wx.fog : 0; const calm = 1 - 0.7 * Math.max(storm, fog); const h24 = ((hour % 24) + 24) % 24;
  const d = st.d18 ?? (st.d18 = { hopped: false }); st.fledge = 0;
  // ---- THE VANE, always (a little brighter metal at dusk, glinting where the low sun catches it)
  const kd = vaneKind(vaneHeading(t, storm, motion)); const lowSun = Math.max(sst((h24 - 5.8) / 0.8) * sst((8.6 - h24) / 1.2), sst((h24 - 16.2) / 1.2) * sst((19.2 - h24) / 0.8));
  put(0, VANE.x, VANE.y, VANE.z, 2.4, 0.42, 0.36, 0.3, kd);
  if (!lite && lowSun > 0.05 && fog < 0.6) { const tw = motion ? 0.6 + 0.4 * Math.sin(t * 2.3) : 0.8; put(1, VANE.x + (kd === KIND.vaneL ? -0.6 : kd === KIND.vane ? 0.6 : 0), VANE.y + 0.1, VANE.z, 0.5 * lowSun * tw, 1, 0.9, 0.62); gw += 0.003 * lowSun; }
  // ---- THE POOLS at low tide: a hermit crab round the first rim, anemones in the third
  const low = sst((0.5 - (tideLevel ?? 0.5)) / 0.4);
  if (low > 0.1) {
    const P1 = POOLS[0]; const a = hermitAngle(t, motion); const x = P1.x + Math.cos(a) * P1.r * 0.78; const z = P1.z + Math.sin(a) * P1.r * 0.78; const mv = motion ? Math.abs(Math.sin(t * 5)) * (Math.cos(t * 0.11) > 0 ? 1 : 0.4) : 0;
    put(0, x, gy(x, z) + 0.26 + 0.03 * mv, z, 0.8 * low, 0.86, 0.52, 0.36, KIND.hermit);
    if (!lite) {
      const P3 = POOLS[2];
      for (let k = 0; k < ANEMONE.length; k++) { const A = ANEMONE[k]; const ax = P3.x + Math.cos(A[0]) * P3.r * 0.4; const az = P3.z + Math.sin(A[0]) * P3.r * 0.4; const op = motion ? 0.7 + 0.3 * Math.sin(t * 0.8 + k * 2.1) : 1; put(0, ax, gy(ax, az) + 0.2, az, 0.6 * op * low, A[1], A[2], A[3], KIND.bud); }
      if (low > 0.5 && motion && Math.sin(t * 0.11) > 0.97) { put(1, P1.x + Math.cos(hermitAngle(t)) * P1.r * 0.78, gy(P1.x, P1.z) + 0.22, P1.z + Math.sin(hermitAngle(t)) * P1.r * 0.78, 0.5, 0.7, 0.85, 0.95); gw += 0.002; }
    }
  }
  if (lite) return gw;
  // ---- THE ROCKS in summer by day: a parent gull and fluffy chicks (and, on a rare walk, one chick's first hops)
  const day = h24 >= 6.4 && h24 < 19.4 ? sst((h24 - 6.4) / 0.8) * sst((19.4 - h24) / 0.8) : 0;
  if ((season === 'summer' || chicks === 'now') && day > 0.4 && calm > 0.6) {
    for (const X of [GULL_ROCK, PINNACLE]) put(0, X.x + 0.5, gy(X.x, X.z) + 0.38, X.z + 0.1, 1.3 * day, 0.95, 0.93, 0.88, KIND.gull);
    const hopOn = motion && (fledge === 'now' || (!frozen && fledgeWalk(seed))); const u = (t - (fledge === 'now' ? 1 : D18.hopAt)) / D18.hopLen;
    for (let k = 0; k < CHICKS.length; k++) {
      const [X, dx, dz] = /** @type {any} */ (CHICKS[k]); const bob = motion ? 0.025 * Math.sin(t * 2.6 + k * 1.9) : 0; let up = 0;
      if (k === 0 && hopOn && u > 0 && u < 1) { up = 0.5 * Math.abs(Math.sin(u * Math.PI * 3)); st.fledge = Math.sin(u * Math.PI); if (!d.hopped && u > 0.1) { d.hopped = true; try { if (sound?.tick?.()) st.counts.hop = (st.counts.hop || 0) + 1; } catch { /* optional */ } } }
      put(0, X.x + dx, gy(X.x, X.z) + 0.38 + bob + up, X.z + dz, 0.9 * day, 0.66, 0.6, 0.52, KIND.chick);
    }
  }
  return gw;
}
