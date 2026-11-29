// =============================================================================
// THE JUNGLE LODGE: BEAUTY PASS 22 (2026-11-29), a kingfisher on a snag by the river. Lives in the lazy story stage (junglestagestory.js); nothing here is in the start-up chunk.
// No mesh, no triangle, no caster, no collider, no word, no sound, no gameplay effect: ONE sprite (cell 40, an eleventh atlas row) on a slot of pass 13's one pooled normal-blend Points
// (`jungle:visitors`). It takes NO new slot: it shares the shooting star's slot (pass 18), which is only ever used deep in the night, while the kingfisher is only out by day.
//   A KINGFISHER perches on a bare snag on the bank west of the log bridge by day: blue back, orange breast, white throat, a long dark bill. Every twenty-eight seconds it drops
//   from the snag into the water (a quick dive), is gone for a few seconds and flits back up to its perch. It stays away in rain and at night (it fades with the light).
// Reduced motion: it simply sits on its snag all day (no dive, no return). The lite and low rungs draw none (the star's slot exists on the high rung only); the bare rung hides every Points in one place (render/baregate.js).
// Clocks arrive as the walk's seconds `t`; nothing here reads the real clock or the date, draws a random number at run time or allocates per frame.
// =============================================================================
import * as P from './jungleplan.js';
import { sst } from './junglebeauty14.js';

export const CELL22 = Object.freeze({ kingfisher: 40 });
export const V22 = Object.freeze({ slots: [1, 0, 0], x: 2.4, z: -3.1, every: 28, dive: 20.5, dived: 0.6, gone: 3.4, back: 1.1, perch: 0.62 });
/** How many slots pass 22 uses on a rung (all of them borrowed from the shooting star's slot). Pure. */
export const count22 = (rung) => V22.slots[rung === 'high' ? 0 : rung === 'low' ? 1 : 2];
/** The kingfisher's pose at the cycle's second c (0..every): { a: opacity 0..1, drop: 0 on the snag .. 1 in the water }. Pure. */
export function kingAt(c) {
  const d0 = V22.dive; const d1 = d0 + V22.dived; const r0 = d1 + V22.gone; const r1 = r0 + V22.back;
  if (c < d0 || c >= r1) return { a: 1, drop: 0 };
  if (c < d1) { const u = (c - d0) / V22.dived; return { a: 1 - u * u * 0.9, drop: u * u }; }
  if (c < r0) return { a: 0, drop: 1 };
  const u = (c - r0) / V22.back; return { a: sst(u), drop: 1 - sst(u) };
}

/** The sprite (cell 40): a kingfisher upright on a snag, facing left. `h` = { at, ell, poly, line }. */
export function drawCells22(h) {
  const { at, ell, poly, line } = h;
  at(CELL22.kingfisher, () => {
    line([36, 62], [33, 44], '#5a4630', 4.6); line([33, 50], [44, 44], '#5a4630', 2.4); line([36, 62], [33, 44], 'rgba(255,255,255,0.18)', 1.2);
    poly([[40, 40], [47, 54], [41, 52], [37, 44]], '#1a6aa8'); line([42, 47], [44, 52], '#e8f4ff', 1);
    ell(36, 33, 9, 12.5, '#2090d0', 0.12); ell(34, 38, 6.4, 9, '#f08a30'); ell(33, 41, 4.2, 6, '#ffb060');
    ell(40, 32, 5, 10.5, '#1a74b4', 0.18); line([38, 24], [41, 38], '#7fd8ff', 1.4); line([41, 24], [44, 36], '#7fd8ff', 1.1);
    ell(30, 25, 4.6, 3.2, '#f4f4ee'); ell(32, 19, 8, 7.4, '#1f88c8'); ell(26, 21.5, 3, 2.6, '#f08a30'); ell(32, 14.5, 4.2, 1.6, 'rgba(180,240,255,0.55)', -0.2);
    poly([[24, 18.5], [3, 21.5], [24, 24]], '#16161c'); line([24, 21.4], [6, 21.7], 'rgba(255,255,255,0.22)', 0.9);
    ell(28.4, 18.6, 2.1, 2.1, '#fff6d8'); ell(28, 18.6, 1.3, 1.3, '#101010'); ell(27.6, 18.1, 0.45, 0.45, '#ffffff');
    line([34, 55], [33, 60], '#d8402a', 1.4); line([37, 55], [36, 60], '#d8402a', 1.4);
  });
}

/** Pass 22's one borrowed slot `i` (the shooting star's; pass 18 hides it by day before this runs). `h` = { put, still }. update(t, day, rain) writes it for this frame; it never hides it (the star owns that). */
export function createSlots22(i, rung, h) {
  const n = i >= 0 ? count22(rung) : 0; const { put } = h; const mo = h.still ? 0 : 1; const g = P.jungleY;
  return {
    count: n,
    update(t, day, rain) {
      if (!n) return;
      const sun = (1 - day.night) * (1 - Math.min(1, rain * 1.6)); const w = sst((sun - 0.4) / 0.3); if (w < 0.02) return;
      const k = mo ? kingAt(t % V22.every) : { a: 1, drop: 0 }; const a = w * k.a; if (a < 0.02) return;
      const sz = 2.75 * (1 - 0.35 * k.drop); put(i, V22.x, g(V22.x, V22.z) + V22.perch + 0.5 * sz - 0.55 * k.drop, V22.z, sz, Math.min(0.97, a), CELL22.kingfisher, 1);
    },
  };
}
