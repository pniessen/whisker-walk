// =============================================================================
// THE JUNGLE LODGE: BEAUTY PASS 20 (2026-11-29), a coati family. Lives in the lazy story stage (junglestagestory.js); nothing here is in the start-up chunk.
// No mesh, no triangle, no caster, no collider, no word, no sound, no gameplay effect: one more slot of pass 13's one pooled normal-blend Points (`jungle:visitors`) and one more sprite (cell 38).
//   A COATI MOTHER AND TWO KITS trot in single file across the clearing ahead of her, long ringed tails held straight up like three little flags, snouts low; on about one afternoon in four.
//   (Pass 21 gave them a longer snout and bolder tail rings.)
//   They trot a little unevenly (a small bob), keep to the grass and are gone out of the other side. They never stop for her and never block her.
// Reduced motion: no family crosses (a crossing is motion). The lite rung draws none; the bare rung hides every Points in one place (render/baregate.js).
// Clocks arrive as the walk's seconds `t`; nothing here reads the real clock or the date, draws a random number at run time or allocates per frame.
// =============================================================================
import * as P from './jungleplan.js';
import { hash, sst } from './junglebeauty14.js';
import { DAY } from './junglereact.js';

export const CELL20 = Object.freeze({ coati: 38 });
export const V20 = Object.freeze({ slots: [1, 1, 0], rare: 0.27, len: 16 });
/** How many slots pass 20 takes on a rung. Pure. */
export const count20 = (rung) => V20.slots[rung === 'high' ? 0 : rung === 'low' ? 1 : 2];
/** Does a coati family cross on the afternoon of jungle day k (about one in four, from the walk's seed)? Pure. */
export const coatiDay = (k, seed = 0) => hash(k * 11 + (seed | 0) * 7 + 20) < V20.rare;
/** The crossing in the day's phase p on day k: 0..1 through, or -1 when they are not crossing (one trot, in the afternoon). Pure. */
export const coatiProgress = (p, k, seed = 0) => { const u = ((p - 0.56 - 0.1 * hash(k * 5 + (seed | 0) + 20)) * DAY) / V20.len; return u >= 0 && u < 1 ? u : -1; };

/** The sprite (cell 38): a mother and two kits in single file, facing right, tails straight up. `h` = { at, ell, poly, line }. */
export function drawCells20(h) {
  const { at, ell, poly, line } = h;
  at(CELL20.coati, () => {
    const one = (x, y, s) => {
      for (const dx of [-5, -2, 4, 7]) line([x + dx * s, y], [x + (dx + (dx % 2 ? 1 : -1)) * s, y + 8 * s], '#4a2c18', 2.2 * s);
      ell(x, y - 1 * s, 9 * s, 5.2 * s, '#a0683a');
      ell(x + 8 * s, y - 3 * s, 4.2 * s, 3.6 * s, '#8c5630');
      poly([[x + 10 * s, y - 6 * s], [x + 23 * s, y - 1.6 * s], [x + 22 * s, y + 1.2 * s], [x + 10 * s, y - 0.5 * s]], '#e4c8a0');
      ell(x + 23 * s, y - 1.8 * s, 1.9 * s, 1.6 * s, '#1c1410');
      ell(x + 9 * s, y - 5.4 * s, 1.5 * s, 1.5 * s, '#4a2c18');
      for (let i = 0; i < 5; i++) line([x - 8 * s, y - (2 + 4.4 * i) * s], [x - 8 * s, y - (2 + 4.4 * (i + 1)) * s], i % 2 ? '#fff6dc' : '#2a180c', 4.4 * s);
    };
    one(8, 54, 0.62); one(24, 55, 0.7); one(42, 56, 0.82);
  });
}

/** Pass 20's slot, at `i0` (count20(rung) of them). `h` = { put, hide, tint, st, still, seed }. update(t, day, rain, cx, cz) writes it for this frame. */
export function createSlots20(i0, rung, h) {
  const n = count20(rung); const { put, hide, tint, st } = h; const mo = h.still ? 0 : 1; const g = P.jungleY; const lat = { k: -1, x: 0, z: 0, rx: 1, rz: 0 };
  if (n) tint(i0, 0xffffff);
  return {
    count: n,
    update(t, day, rain, cx, cz) {
      if (!n) return;
      const k = Math.floor(t / DAY + 0.12); const u = mo && coatiDay(k, h.seed) && day.night < 0.3 && rain < 0.5 ? coatiProgress(day.p, k, h.seed) : -1;
      if (u < 0) { hide(i0); return; }
      if (lat.k !== k) { lat.k = k; lat.x = cx + st.fx * 4; lat.z = cz + st.fz * 4; lat.rx = st.rx; lat.rz = st.rz; }
      const dir = hash(k * 3 + 31) < 0.5 ? 1 : -1; const s = dir * (9 - 18 * u); const x = lat.x + lat.rx * s; const z = lat.z + lat.rz * s;
      put(i0, x, g(x, z) + 1.9 + 0.05 * Math.abs(Math.sin(t * 9)), z, 4.8, sst(u / 0.08) * sst((1 - u) / 0.08), CELL20.coati, -dir);
    },
  };
}
