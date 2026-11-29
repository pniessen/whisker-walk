// =============================================================================
// THE JUNGLE LODGE: BEAUTY PASS 23 (2026-11-29), a white egret wading in the river. Lives in the lazy story stage (junglestagestory.js); nothing here is in the start-up chunk.
// No mesh, no triangle, no caster, no collider, no word, no sound, no gameplay effect: ONE more slot of pass 13's one pooled normal-blend Points (`jungle:visitors`), three sprites (cells 41-43).
//   A WHITE EGRET stands in the shallows west of the log bridge by day, still as a post, neck folded in an S, yellow feet under the water. Every thirty-one seconds the neck shoots
//   forward and down, a stab at a fish, and it straightens again. If she comes within about six metres it lifts off, wings wide, and drifts away; once she has left it glides back.
//   It is out in rain and at night (it fades with the light), like the kingfisher.
// Reduced motion: it simply stands there all day (no stab, no flight). The lite and low rungs draw none; the bare rung hides every Points in one place (render/baregate.js).
// Clocks arrive as the walk's seconds `t`; nothing here reads the real clock or the date, draws a random number at run time or allocates per frame.
// =============================================================================
import * as P from './jungleplan.js';
import { sst } from './junglebeauty14.js';

export const CELL23 = Object.freeze({ stand: 41, stab: 42, fly: 43 });
export const V23 = Object.freeze({ slots: [1, 0, 0], x: -3.2, z: -6.6, every: 31, stab: 24, stabLen: 1.3, near: 4.5, back: 8, rate: 0.55, size: 2.4 });
/** How many slots pass 23 takes on a rung. Pure. */
export const count23 = (rung) => V23.slots[rung === 'high' ? 0 : rung === 'low' ? 1 : 2];
/** Is the egret stabbing at the cycle's second c (0..every)? Pure. */
export const stabbing = (c) => c >= V23.stab && c < V23.stab + V23.stabLen;
/** Its target presence (0 gone, 1 standing) for the cat at distance d, in light `sun` (0..1); `away` is the hysteresis the caller holds. Pure. */
export const egretWant = (d, sun, away) => (sun < 0.35 || d < V23.near || (away && d < V23.back) ? 0 : 1);

/** The three sprites, all facing left: standing (41), stabbing (42), in flight (43). `h` = { at, ell, poly, line }. */
export function drawCells23(h) {
  const { at, ell, poly, line } = h; const W = '#f6f7f2'; const K = '#2a2a2a'; const Y = '#e8c030';
  const legs = (a, b) => { line([a, 44], [a - 1, 60], K, 1.8); line([b, 44], [b + 1, 60], K, 1.8); line([a - 1, 60], [a - 5, 61.5], Y, 1.6); line([b + 1, 60], [b + 5, 61.5], Y, 1.6); };
  at(CELL23.stand, () => {
    legs(31, 35); poly([[40, 32], [54, 34], [42, 40]], '#eef1ee'); ell(33, 36, 12, 7.5, W, 0.2); ell(33, 39, 9, 3.5, '#d4dcdf', 0.2); line([28, 35], [42, 38], '#dfe6e8', 1.4); line([36, 30], [48, 34], '#ffffff', 1.2);
    line([26, 32], [22, 24], W, 4); line([22, 24], [26, 17], W, 3.6); line([26, 17], [22, 11], W, 3.4);
    ell(21, 10, 3.6, 2.6, '#fafaf6'); poly([[18, 9], [3, 11.5], [18, 12.5]], K); ell(19, 10.6, 1.6, 1, '#e8d040'); ell(21.2, 9.3, 1, 1, '#101010');
  });
  at(CELL23.stab, () => {
    legs(33, 37); poly([[44, 28], [58, 24], [46, 34]], '#eef1ee'); ell(36, 33, 12, 6.5, W, 0.45); ell(37, 36, 8, 3, '#d4dcdf', 0.45); line([32, 32], [46, 33], '#dfe6e8', 1.3);
    line([28, 31], [18, 34], W, 4); line([18, 34], [10, 46], W, 3.6); ell(8, 50, 3.4, 2.4, '#fafaf6'); poly([[6, 50], [3, 63], [9, 52]], K); ell(9.4, 49, 0.9, 0.9, '#101010'); ell(6, 62.5, 6, 1.3, 'rgba(200,235,255,0.7)');
  });
  at(CELL23.fly, () => {
    poly([[28, 36], [24, 58], [44, 54], [46, 38]], '#e4eaec'); ell(32, 34, 13, 5, W, -0.1); poly([[28, 32], [18, 6], [36, 4], [44, 30]], '#fafaf6'); poly([[18, 6], [36, 4], [34, 9], [20, 11]], '#aab4b8');
    line([22, 32], [16, 30], W, 4); ell(14, 29, 3.2, 2.4, '#fafaf6'); poly([[11, 28], [0, 31], [11, 31]], K); ell(14.4, 28.4, 0.9, 0.9, '#101010'); line([44, 36], [60, 40], K, 1.4);
  });
}

/** Pass 23's one slot `i`. `h` = { put, hide, still }. update(t, day, rain, cx, cz) writes it for this frame. */
export function createSlots23(i, rung, h) {
  const n = count23(rung); const { put, hide } = h; const mo = h.still ? 0 : 1; const g = P.jungleY; const s = { a: 0, t: -1, away: false, side: 1 }; const sz = V23.size; const base = g(V23.x, V23.z) + 0.5 * sz - 0.06;
  return {
    count: n,
    update(t, day, rain, cx, cz) {
      if (!n) return;
      const first = s.t < 0; const dt = first ? 0 : Math.min(0.25, Math.max(0, t - s.t)); s.t = t; const sun = (1 - day.night) * (1 - Math.min(1, rain * 1.6));
      const d = Math.hypot(cx - V23.x, cz - V23.z); s.away = d < V23.near ? true : d >= V23.back ? false : s.away; const want = mo ? egretWant(d, sun, s.away) : (sun < 0.35 ? 0 : 1);
      if (d < V23.back && cx !== V23.x) s.side = cx < V23.x ? 1 : -1;
      s.a = !mo || first ? want : s.a + Math.sign(want - s.a) * Math.min(Math.abs(want - s.a), dt * V23.rate);
      if (s.a < 0.02) { hide(i); return; }
      const e = sst(s.a); const f = 1 - e; const air = mo && f > 0.001; const cell = air ? CELL23.fly : mo && stabbing(t % V23.every) ? CELL23.stab : CELL23.stand;
      put(i, V23.x + s.side * 6 * f * f, base + 2 * f, V23.z, sz, Math.min(0.97, e), cell, 1);
    },
  };
}
