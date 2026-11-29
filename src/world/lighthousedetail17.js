// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS 17 (2026-11-28), more small living things and a few rare ones. NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no gameplay effect, no progress.
// Drawn into the tide module's two pooled Points (lighthousetide.js calls drawDetail17 each frame; fixed slots, nothing made or grown while she walks):
//   THE POOLS    on about one walk in three, at low tide by day, a grey heron wades at the rim of the second rock pool, steps slowly and now and then dips its head to strike (a faint ripple).
//   THE LAMP     at night small pale moths flutter round the cottage door's lantern.
//   THE TOWER    at dusk (warm seasons, calm weather) four bats stream out of the lamp room's roof and wheel round the tower.
//   RARE (1 in 8)  a sea otter floats on its back in the bay by day, a shell on its chest, and taps it twice (sound.tick, one of the four accents; a ripple and a glint).
//   RARE (1 in 6)  a wild rabbit sits up on the lawn near the bench at dawn or dusk, twitches, and hops to a new spot.
// Pass 16's whale is moved off the dark headland (see drawWhale16 in lighthousedetail16.js).
// Reduced motion: still poses (the heron stands, the moths rest at the lantern; no bats, no otter, no rabbit). Lite: the heron only.
// No Date and no random number: the hour comes in, the walk's seconds add to it, a hash of counters decides the rest. The rare ones can be forced for the tests and the picture page.
// =============================================================================
import { KIND } from './lighthousesprites.js';
import { TOWER, GALLERY_Y, POOLS } from './lighthouseplan.js';

const sst = (u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
const hash = (n) => { let h = (n * 374761393 + 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const D17 = Object.freeze({ solid: 10, glow: 4, solidLite: 1, glowLite: 0, otterAt: 35, otterLen: 40, otterEvery: 8, rabbitAt: 20, rabbitLen: 60, rabbitEvery: 6, heronEvery: 3 });
const LAMP = Object.freeze({ x: -29.3, y: 7.95, z: -6.2 }); // the cottage door's lantern (as lighthousetide.js)
const RABBIT = Object.freeze([[-6, 9], [-9, 11.5], [-12, 9.5], [-9.5, 7]]); // where it sits, in turn (open lawn, clear of the bench and bell)
const HERON_POOL = POOLS[1];

/** Whether a walk in room `seed` sees the heron (1 in 3) / the otter (1 in 8) / the rabbit (1 in 6). Pure. */
export const heronWalk = (seed) => seed !== null && seed !== undefined && Math.floor(hash(Number(seed) * 13 + 7) * D17.heronEvery) === 0;
export const otterWalk = (seed) => seed !== null && seed !== undefined && Math.floor(hash(Number(seed) * 17 + 3) * D17.otterEvery) === 0;
export const rabbitWalk = (seed) => seed !== null && seed !== undefined && Math.floor(hash(Number(seed) * 19 + 11) * D17.rabbitEvery) === 0;
/** Where the otter floats at 0..1 of its visit: { x, z, e (fade 0..1) }. Pure. */
export const otterAt = (u) => ({ x: 52 + 1.5 * Math.sin(u * 3), z: -8 + 6 * u, e: sst(u / 0.1) * sst((1 - u) / 0.1) });
/** The rabbit at 0..1 of its visit: { x, z, hop (0..1 in a hop, else 0), e }. It sits ~9 s at each spot, then hops (1 s) to the next. Pure. */
export function rabbitAt(u, len = D17.rabbitLen) {
  const s = u * len; const n = Math.floor(s / 10); const k = n % RABBIT.length; const f = s - n * 10; const A = RABBIT[k]; const B = RABBIT[(k + 1) % RABBIT.length]; const q = sst((f - 9) / 1);
  return { x: A[0] + (B[0] - A[0]) * q, z: A[1] + (B[1] - A[1]) * q, hop: f > 9 ? Math.sin((f - 9) * Math.PI) : 0, e: sst(u / 0.06) * sst((1 - u) / 0.06) };
}

/** One frame of pass 17. `put` is the tide module's; `st` its state (this pass keeps its bits on `st.d17`). Returns the glow weight. */
export function drawDetail17({ put, st, t, hour, motion, lite, wx, sound, seed, gy, heron, otter, rabbit, cold, tideLevel, frozen }) {
  let gw = 0; const storm = wx ? wx.storm : 0; const fog = wx ? wx.fog : 0; const calm = 1 - 0.7 * Math.max(storm, fog); const h24 = ((hour % 24) + 24) % 24;
  const day = h24 >= 6.8 && h24 < 17.2 ? sst((h24 - 6.8) / 1.2) * sst((17.2 - h24) / 1.2) : 0;
  const d = st.d17 ?? (st.d17 = { tapped: false }); st.otter = 0; st.rabbit = 0;
  // ---- THE HERON: low tide by day, at the second rock pool's rim
  const low = sst((0.5 - (tideLevel ?? 0.5)) / 0.4);
  if (low > 0.5 && day > 0.4 && calm > 0.6 && (heron === 'now' || (!frozen && heronWalk(seed)))) {
    const a = motion ? 0.7 + 0.35 * Math.sin(t * 0.05) : 0.7; const x = HERON_POOL.x + Math.cos(a) * HERON_POOL.r * 1.05; const z = HERON_POOL.z + Math.sin(a) * HERON_POOL.r * 1.05;
    const ph = motion ? (t * 0.09) % 1 : 0; const dip = ph > 0.9; const s = 2.3 * sst((low - 0.5) / 0.3);
    put(0, x, gy(x, z) + 0.15 + s * 0.5, z, s, 0.5, 0.57, 0.68, dip ? KIND.heronDip : KIND.heron);
    if (!lite && dip) { put(1, x + 0.55, gy(x, z) + 0.2, z, 0.9 * Math.sin((ph - 0.9) * 10 * Math.PI), 0.7, 0.85, 0.95); gw += 0.003; }
  }
  if (lite) return gw;
  // ---- THE LAMP at night: pale moths round the cottage door's lantern
  const nt = h24 >= 19 || h24 < 5.6 ? 1 : 0; const mo = nt * Math.max(0, 1 - storm * 2) * (1 - fog) * (cold ? 0 : 1);
  if (mo > 0.02) for (let k = 0; k < 3; k++) {
    const a = motion ? t * (1.3 + 0.25 * k) + k * 2.1 : k * 2.1; const r = 0.38 + 0.12 * k; const flap = motion ? 0.5 + 0.5 * Math.abs(Math.sin(t * 17 + k * 1.7)) : 0.8;
    put(0, LAMP.x + r * Math.cos(a), LAMP.y + 0.1 + 0.18 * k + (motion ? 0.12 * Math.sin(t * 3 + k) : 0), LAMP.z + r * Math.sin(a), 0.8 * flap * mo, 0.92, 0.86, 0.68, KIND.moth);
  }
  // ---- THE TOWER at dusk: bats wheel out of the lamp room's roof
  const bt = motion && !cold && h24 >= 12 ? sst((h24 - 17.8) / 0.6) * sst((20.0 - h24) / 0.6) * Math.max(0, 1 - storm * 2) * (1 - fog) : 0;
  if (bt > 0.02) for (let k = 0; k < 4; k++) {
    const a = t * (0.32 + 0.045 * k) + k * 1.6; const R = 6 + 2.2 * k; const flap = 0.45 + 0.55 * Math.abs(Math.sin(t * 13 + k * 2.3));
    put(0, TOWER.x + R * Math.cos(a), GALLERY_Y + 2 + 2.4 * Math.sin(t * 0.6 + k * 1.3) + 0.35 * k, TOWER.z + R * 0.8 * Math.sin(a), 2.2 * flap * bt, 0.14, 0.12, 0.2, KIND.bat);
  }
  // ---- RARE: an otter floats in the bay; a rabbit sits up on the lawn
  if (motion && day > 0.5 && calm > 0.6 && (otter === 'now' || (!frozen && otterWalk(seed)))) {
    const u = (t - (otter === 'now' ? 1 : D17.otterAt)) / D17.otterLen;
    if (u > 0 && u < 1) {
      const p = otterAt(u); const bob = 0.04 * Math.sin(t * 1.7); st.otter = p.e;
      put(0, p.x, 0.22 + bob, p.z, 2.6 * p.e, 0.5, 0.34, 0.2, KIND.otter);
      const tap = u > 0.4 && u < 0.5 ? Math.max(0, Math.sin((u - 0.4) / 0.1 * Math.PI * 2)) : 0; // two taps
      put(1, p.x, 0.12, p.z, (1.5 + 0.6 * Math.sin(t * 1.7)) * 0.7 * p.e, 0.6, 0.78, 0.9); if (tap > 0.1) { put(1, p.x + 0.1, 0.9, p.z - 0.1, 0.5 * tap * p.e, 1, 0.95, 0.8); gw += 0.004 * tap; }
      if (!d.tapped && u > 0.4) { d.tapped = true; try { if (sound?.tick?.()) st.counts.tap = (st.counts.tap || 0) + 1; } catch { /* optional */ } }
    }
  }
  const rw = (h24 >= 5.5 && h24 < 8.5) || (h24 >= 16.5 && h24 < 19.5);
  if (motion && rw && calm > 0.6 && (rabbit === 'now' || (!frozen && rabbitWalk(seed)))) {
    const u = (t - (rabbit === 'now' ? 1 : D17.rabbitAt)) / D17.rabbitLen;
    if (u > 0 && u < 1) {
      const p = rabbitAt(u); st.rabbit = p.e; const tw = 1 + 0.04 * Math.sin(t * 9);
      put(0, p.x, gy(p.x, p.z) + 0.5 * p.e + 0.6 * p.hop, p.z, 1.1 * p.e * (p.hop > 0 ? 1.1 : tw), 0.62, 0.5, 0.4, KIND.rabbit);
    }
  }
  return gw;
}
