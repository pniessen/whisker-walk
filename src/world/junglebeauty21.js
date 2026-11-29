// =============================================================================
// THE JUNGLE LODGE: BEAUTY PASS 21 (2026-11-29), a turtle sunning on the bank. Lives in the lazy story stage (junglestagestory.js); nothing here is in the start-up chunk.
// No mesh, no triangle, no caster, no collider, no word, no sound, no gameplay effect: one more slot of pass 13's one pooled normal-blend Points (`jungle:visitors`) and one more sprite (cell 39).
//   A RIVER TURTLE basks on a flat wet stone at the water's edge by the log bridge on sunny days, neck stretched out, shell patterned. If she comes near (about five metres) it
//   pulls in and slides off into the water (it shrinks and sinks, over about a second); a few seconds after she has gone it climbs back out. It hides in rain and at night.
//   (This pass also gives the coatis a longer snout and bolder tail rings.)
// Reduced motion: the turtle does not slide (it is simply there when she is far and gone when she is near, no easing). The lite rung draws none; the bare rung hides every Points in one place (render/baregate.js).
// Clocks arrive as the walk's seconds `t`; nothing here reads the real clock or the date, draws a random number at run time or allocates per frame.
// =============================================================================
import * as P from './jungleplan.js';

export const CELL21 = Object.freeze({ turtle: 39 });
export const V21 = Object.freeze({ slots: [1, 1, 0], x: 6.4, z: -3.0, near: 5, back: 7, rate: 1.1 });
/** How many slots pass 21 takes on a rung. Pure. */
export const count21 = (rung) => V21.slots[rung === 'high' ? 0 : rung === 'low' ? 1 : 2];
/** The turtle's target presence (0 gone, 1 basking) for the cat at distance d, in light `sun` (0..1): hysteresis is held by the caller. Pure. */
export const turtleWant = (d, sun, away) => (sun < 0.35 || d < V21.near || (away && d < V21.back) ? 0 : 1);

/** The sprite (cell 39): a river turtle on a flat wet stone, facing right, neck out. `h` = { at, ell, poly, line }. */
export function drawCells21(h) {
  const { at, ell, poly, line } = h;
  at(CELL21.turtle, () => {
    ell(30, 52, 27, 6, '#6c7078'); ell(30, 50, 25, 4, '#8a9098'); ell(22, 49, 9, 1.8, 'rgba(255,255,255,0.35)');
    line([12, 46], [8, 51], '#4a6a30', 4.2); line([40, 47], [44, 51], '#4a6a30', 4.2); line([22, 47], [20, 51], '#5a7a38', 3.6);
    line([8, 42], [3, 46], '#4a6a30', 3); poly([[6, 44], [1, 48], [10, 46]], '#4a6a30');
    ell(27, 38, 19, 12, '#4a3a22'); ell(27, 36, 17, 10, '#6a5430'); ell(27, 36, 14, 7.6, '#7c6638');
    for (const [x, y] of [[27, 31], [18, 34], [36, 34], [22, 40], [32, 40]]) ell(x, y, 5, 3.4, 'rgba(40,28,10,0.55)');
    ell(27, 31, 3.6, 2, '#a08a52'); ell(22, 29, 6, 1.6, 'rgba(255,255,255,0.35)', -0.2);
    line([42, 41], [52, 33], '#5a7a38', 7); ell(54, 31, 5.6, 4.6, '#5a7a38'); ell(56, 30, 1.7, 1.7, '#fff6d8'); ell(56.4, 30, 0.95, 0.95, '#101010'); line([53, 35], [59, 34], '#2a3a18', 1.2); ell(52, 31.5, 2.2, 1.2, '#e0b838');
  });
}

/** Pass 21's slot, at `i0` (count21(rung) of them). `h` = { put, hide, tint, still }. update(t, day, rain, cx, cz) writes it for this frame. */
export function createSlots21(i0, rung, h) {
  const n = count21(rung); const { put, hide, tint } = h; const mo = h.still ? 0 : 1; const g = P.jungleY; const s = { a: 0, t: -1, away: false };
  if (n) tint(i0, 0xffffff);
  return {
    count: n,
    update(t, day, rain, cx, cz) {
      if (!n) return;
      const dt = s.t < 0 ? 0 : Math.min(0.25, Math.max(0, t - s.t)); s.t = t;
      const d = Math.hypot(cx - V21.x, cz - V21.z); const sun = (1 - day.night) * (1 - Math.min(1, rain * 1.6)); s.away = d < V21.near ? true : d >= V21.back ? false : s.away; const want = turtleWant(d, sun, s.away);
      s.a = mo ? s.a + Math.sign(want - s.a) * Math.min(Math.abs(want - s.a), dt * V21.rate) : want;
      if (s.a < 0.02) { hide(i0); return; }
      const e = s.a * s.a * (3 - 2 * s.a); const sz = 1.6 + 1.2 * e; put(i0, V21.x, g(V21.x, V21.z) + 0.36 * sz - 0.2 * (1 - e), V21.z, sz, Math.min(0.97, e), CELL21.turtle, 1);
    },
  };
}
