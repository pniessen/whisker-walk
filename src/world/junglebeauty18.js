// =============================================================================
// THE JUNGLE LODGE: BEAUTY PASS 18 (2026-11-28), trim and polish: three more small things. Lives in the lazy story stage (junglestagestory.js); nothing here is in the start-up chunk.
// No mesh, no triangle, no caster, no collider, no word, no sound, no gameplay effect: four more slots of pass 13's one pooled normal-blend Points (`jungle:visitors`) and one more atlas sprite.
//   (a) A BAT at dusk flits across the sky ahead of her every little while.   (b) A LEAF drifts down the river by the log bridge.   (c) A rare SHOOTING STAR on about one night in five.
//   (d) POLISH: pass 17's ants' leaves are drawn bigger and a stronger green, one more leaf on the top rungs, so the trail reads at the walk's camera. (Also: passes 14-17 share one note and one sound gate.)
// Reduced motion: the bat, the leaf and the star do not move (they are not shown). Lower rungs draw fewer slots; the bare rung hides every Points in one place (render/baregate.js). Clocks arrive as the
// walk's seconds `t`; nothing here reads the real clock or the date, draws a random number at run time or allocates per frame.
// =============================================================================
import * as P from './jungleplan.js';
import { hash, sst } from './junglebeauty14.js';
import { DAY } from './junglereact.js';

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const CELL18 = Object.freeze({ bat: 34 });
export const V18 = Object.freeze({ bat: [1, 1, 0], leaf: [1, 1, 0], star: [1, 0, 0], batEvery: 14, batLen: 4.2, leafSpan: 48, starRare: 0.22, starLen: 1.3 });
/** How many slots pass 18 takes on a rung. Pure. */
export const count18 = (rung) => { const r = rung === 'high' ? 0 : rung === 'low' ? 1 : 2; return V18.bat[r] + V18.leaf[r] + V18.star[r]; };
/** Is the night after jungle day k a shooting-star night (about one in five, from the walk's seed)? Pure. */
export const starNight = (k, seed = 0) => hash(k * 17 + (seed | 0) * 3 + 8) < V18.starRare;
/** The star's flight in the day's phase p on day k: 0..1 through, or -1 when it is not flying (one streak, deep in the night). Pure. */
export const starProgress = (p, k, seed = 0) => { const u = ((p - 0.93 - 0.04 * hash(k * 5 + (seed | 0) + 1)) * DAY) / V18.starLen; return u >= 0 && u < 1 ? u : -1; };
/** The drifting leaf's place at t: { x, z, u } (u 0..1 along its way; it fades at both ends). Pure. */
export function leafAt(t) { const u = (t / V18.leafSpan) % 1; const x = P.LOG_BRIDGE.x - 8 + 9 * u; return { x, z: P.LOG_BRIDGE.z - 0.25 * Math.max(0, 4 - x) + 0.4 * Math.sin(u * 17), u }; }

/** The bat's sprite (one cell, the ninth row). `h` = { at, ell, poly } (13's helpers). */
export function drawCells18(h) {
  const { at, ell, poly } = h;
  at(CELL18.bat, () => { for (const s of [-1, 1]) { poly([[3, 28], [10, 20], [20, 17], [28, 24], [24, 26], [20, 31], [15, 29], [11, 34], [7, 31], [3, 36]].map(([a, b]) => [32 + s * a, b]), '#1e1a28'); } ell(32, 31, 3.4, 6.5, '#2a2434'); ell(32, 24, 3.2, 3.2, '#2a2434'); });
}

/** Pass 18's slots, from `i0` on (count18(rung) of them). `h` = { put, hide, tint, cell, st, still, seed }. update(t, day, rain, cx, cz) writes every slot for this frame. */
export function createSlots18(i0, rung, h) {
  const r = rung === 'high' ? 0 : rung === 'low' ? 1 : 2; const { put, hide, tint, cell, st } = h; const mo = h.still ? 0 : 1; const nB = V18.bat[r]; const nL = V18.leaf[r]; const nS = V18.star[r];
  const iB = i0; const iL = iB + nB; const iS = iL + nL; const g = P.jungleY; const mkL = () => ({ k: -1, x: 0, z: 0, rx: 1, rz: 0 }); const lb = mkL(); const ls = mkL(); // the latches: where she was looking as each flight began
  if (nB) tint(iB, 0xffffff); if (nL) tint(iL, 0xf0a040); if (nS) tint(iS, 0xffffff); // white now: pass 22 shares this slot by day
  const ahead = (a, k, cx, cz, d) => { if (a.k !== k) { a.k = k; a.x = cx + st.fx * d; a.z = cz + st.fz * d; a.rx = st.rx; a.rz = st.rz; } return a; };
  return {
    count: nB + nL + nS, starSlot: nS ? iS : -1,
    update(t, day, rain, cx, cz) {
      const dry = 1 - clamp01(rain * 1.4);
      if (nB) {
        const k = Math.floor(t / V18.batEvery); const u = (t - k * V18.batEvery) / V18.batLen; const w = mo && u < 1 ? sst(day.dusk / 0.4) * (1 - sst((day.night - 0.6) / 0.3)) * dry : 0;
        if (w < 0.02) hide(iB);
        else { const a = ahead(lb, k, cx, cz, 7); const s = 9 - 18 * u; const x = a.x + a.rx * s + 0.8 * Math.sin(u * 23) * st.fx; const z = a.z + a.rz * s + 0.8 * Math.sin(u * 23) * st.fz; put(iB, x, g(x, z) + 2.6 + 1.0 * Math.sin(u * 9) + 0.4 * Math.sin(u * 31), z, 1.1 + 0.5 * Math.abs(Math.sin(t * 14)), w * sst(u / 0.1) * sst((1 - u) / 0.1), CELL18.bat); }
      }
      if (nL) {
        const l = leafAt(t); const a = mo ? sst(l.u / 0.1) * sst((1 - l.u) / 0.1) * (0.55 + 0.45 * (1 - day.night)) : 0;
        if (a < 0.03) hide(iL); else put(iL, l.x, g(l.x, l.z) + P.RIVER_DEPTH + 0.07 + 0.015 * Math.sin(t * 2.2), l.z, 1.1, a, cell.leaf, Math.floor(l.u * 9) % 2 ? 1 : -1);
      }
      if (nS) {
        const k = Math.floor(t / DAY + 0.12); const u = mo && starNight(k, h.seed) && day.night > 0.7 && rain < 0.3 ? starProgress(day.p, k, h.seed) : -1;
        if (u < 0) hide(iS);
        else { const a = ahead(ls, k, cx, cz, 16); const x = a.x + a.rx * (8 - 16 * u); const z = a.z + a.rz * (8 - 16 * u); put(iS, x, g(a.x, a.z) + 4.6 - 1.6 * u, z, 3.4, sst(u / 0.08) * sst((1 - u) / 0.5), cell.spark); }
      }
    },
  };
}
