// =============================================================================
// THE JUNGLE LODGE: BEAUTY PASS 19 (2026-11-29), a clearer ants' trail and two small finds. Lives in the lazy story stage (junglestagestory.js); nothing here is in the start-up chunk.
// No mesh, no triangle, no caster, no collider, no word, no sound, no gameplay effect: two more slots of pass 13's one pooled normal-blend Points (`jungle:visitors`) and three more sprites (a tenth atlas row).
//   (a) A SNAKE'S SHED SKIN lies pale and ghostly on the grass by the path (a long thin S with the faint scales and a head); in the sun it glints now and then, in the rain it is dimmer.
//   (b) A RARE SWING: on about one midday in four a monkey swings across the clearing ahead of her on a liana, long tail trailing, and is gone.
//   (c) POLISH of pass 17: the ants' trail is a little ant carrying a big white-veined leaf over its head (a new sprite, drawn bigger), so the trail reads at the walk's camera.
// Reduced motion: the skin lies still (no glint) and the monkey does not swing (it is motion). Lower rungs draw fewer slots; the bare rung hides every Points in one place (render/baregate.js).
// Clocks arrive as the walk's seconds `t`; nothing here reads the real clock or the date, draws a random number at run time or allocates per frame.
// =============================================================================
import * as P from './jungleplan.js';
import { hash, sst } from './junglebeauty14.js';
import { DAY } from './junglereact.js';

export const CELL19 = Object.freeze({ shed: 35, swing: 36, carry: 37 });
export const V19 = Object.freeze({ shed: [1, 1, 1], swing: [1, 1, 0], swingRare: 0.27, swingLen: 5, skin: Object.freeze({ x: 2.6, z: 22.2 }) });
/** How many slots pass 19 takes on a rung. Pure. */
export const count19 = (rung) => { const r = rung === 'high' ? 0 : rung === 'low' ? 1 : 2; return V19.shed[r] + V19.swing[r]; };
/** Does a monkey swing through at midday on jungle day k (about one in four, from the walk's seed)? Pure. */
export const swingDay = (k, seed = 0) => hash(k * 13 + (seed | 0) * 5 + 19) < V19.swingRare;
/** The swing's flight in the day's phase p on day k: 0..1 through, or -1 when it is not swinging (one crossing, near midday). Pure. */
export const swingProgress = (p, k, seed = 0) => { const u = ((p - 0.4 - 0.12 * hash(k * 7 + (seed | 0) + 2)) * DAY) / V19.swingLen; return u >= 0 && u < 1 ? u : -1; };

/** The three sprites (cells 35 to 37). `h` = { at, ell, poly, line }. */
export function drawCells19(h) {
  const { at, ell, poly, line } = h;
  at(CELL19.shed, () => { const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push([6 + 52 * u, 40 + 7 * Math.sin(u * 9) * (1 - 0.5 * u)]); } for (let i = 0; i < 24; i++) line(pts[i], pts[i + 1], 'rgba(90,84,66,0.75)', 10 - 5 * (i / 24)); for (let i = 0; i < 24; i++) line(pts[i], pts[i + 1], 'rgba(255,255,255,0.95)', 7 - 3.4 * (i / 24)); ell(pts[0][0], pts[0][1], 5.5, 4, 'rgba(255,255,255,0.9)'); ell(pts[0][0] - 1, pts[0][1] - 1, 1.3, 1.3, 'rgba(120,120,110,0.7)'); });
  at(CELL19.swing, () => { line([32, 0], [32, 15], '#5a7a30', 2); ell(32, 22, 5, 7, '#7a4a28', 0.1); ell(32, 33, 8, 9, '#8c5c36'); ell(33, 45, 6, 6, '#a06a3e'); line([30, 24], [32, 14], '#6a4024', 3.4); line([34, 24], [32, 14], '#6a4024', 3.4); ell(32, 12, 3, 3, '#8c5c36'); line([27, 40], [18, 52], '#6a4024', 3.4); line([37, 40], [48, 50], '#6a4024', 3.4); line([38, 50], [56, 58], '#5a3a20', 3); line([56, 58], [60, 48], '#5a3a20', 3); ell(34, 21, 2.2, 2.2, '#e8c8a0'); });
  at(CELL19.carry, () => { poly([[10, 26], [22, 8], [46, 6], [58, 22], [46, 36], [22, 38]], '#ffffff'); line([12, 28], [54, 18], 'rgba(30,60,10,0.55)', 2); ell(32, 51, 5.5, 4, '#1c1812'); ell(42, 52, 3.5, 3.2, '#1c1812'); ell(24, 51, 4, 3.4, '#1c1812'); for (const dx of [-5, 0, 5]) { line([32 + dx, 51], [30 + dx * 1.6, 60], '#1c1812', 1.6); } line([32, 51], [30, 36], '#1c1812', 2); });
}

/** Pass 19's slots, from `i0` on (count19(rung) of them). `h` = { put, hide, tint, cell, st, still, seed }. update(t, day, rain, cx, cz) writes every slot for this frame. */
export function createSlots19(i0, rung, h) {
  const r = rung === 'high' ? 0 : rung === 'low' ? 1 : 2; const { put, hide, tint, st } = h; const mo = h.still ? 0 : 1; const nK = V19.shed[r]; const nS = V19.swing[r]; const g = P.jungleY;
  const iK = i0; const iS = iK + nK; const lat = { k: -1, x: 0, z: 0, rx: 1, rz: 0 }; const Q = V19.skin;
  if (nK) tint(iK, 0xf4f0e0); if (nS) tint(iS, 0xffffff);
  return {
    count: nK + nS,
    update(t, day, rain, cx, cz) {
      if (nK) {
        const sun = (1 - day.night) * (1 - 0.45 * Math.min(1, rain * 1.4)); const glint = mo ? 0.12 * Math.max(0, Math.sin(t * 0.9 + 1.3)) ** 6 : 0;
        if (sun < 0.3) hide(iK); else put(iK, Q.x, g(Q.x, Q.z) + 0.5, Q.z, 3.6, Math.min(0.95, (0.62 + glint * 4) * (0.4 + 0.6 * sun)), CELL19.shed);
      }
      if (nS) {
        const k = Math.floor(t / DAY + 0.12); const u = mo && swingDay(k, h.seed) && day.night < 0.3 && rain < 0.3 ? swingProgress(day.p, k, h.seed) : -1;
        if (u < 0) hide(iS);
        else {
          if (lat.k !== k) { lat.k = k; lat.x = cx + st.fx * 6; lat.z = cz + st.fz * 6; lat.rx = st.rx; lat.rz = st.rz; }
          const dir = hash(k * 3 + 29) < 0.5 ? 1 : -1; const s = dir * (7 - 14 * u); const x = lat.x + lat.rx * s; const z = lat.z + lat.rz * s;
          put(iS, x, g(lat.x, lat.z) + 4.6 - 1.7 * Math.sin(u * Math.PI), z, 3.4, sst(u / 0.1) * sst((1 - u) / 0.1), CELL19.swing, dir);
        }
      }
    },
  };
}
