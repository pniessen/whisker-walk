// SNOWVILLE, BEAUTY PASS 29: A BLUE JAY HOPPING ACROSS THE SNOW. NET ZERO triangles, meshes and casters: up to six slots of pass 12's pooled Points ("snowville:night") and three cells (a jay standing head up with its crest, a jay
// with its head down at the snow, and the white of its breast), drawn by drawSmall29Cells below. Part of the lazy story stage. What passes 11 to 28 did not do (every bird so far was red, black, brown or white; none was blue, and none
// left a trail of its own): a bright blue jay with a crest drops in on the open snow by the west-middle birch, hops along in six little hops, pecking after each, and leaves a row of small blue-grey prints; then it springs up and
// flies off, and the prints sink and fade. The round repeats every 34 s. By day (it sleeps at dusk and night). Reduced motion = the jay standing, crest up, still, no prints; identical at every hour and date. Lite = four slots (three prints).
// Draws no random number, reads no clock (time as `t`, the hour's dusk as `night`). No sound.
import * as P from './snowvilleplan.js';
import { sm, cellPen, slotKit, count } from './snowvillesmallkit.js';
import { DOT } from './snowvilletales.js';
import { CELLS as PREV } from './snowvillesmall28.js';
export const JAYUP = PREV; export const JAYDN = PREV + 1; export const BREAST = PREV + 2; export const CELLS = PREV + 3; // (pass 29's atlas cells, after pass 28's)

export const SMALL29 = Object.freeze({ x0: -27.6, z: 19.9, sz: 0.62, ev: 34, gl: 1.0, h0: 1.5, gap: 1.5, hop: 0.7, hops: 6, step: 0.36, lift: 0.14, ot: 11.4, run: 3.6, rise: 2.2, pf: 25, pe: 30 });
const BLUEJ = [0.1, 0.32, 0.92]; const CHEST = [0.97, 0.98, 1]; const PRINT = [0.4, 0.46, 0.68];
/** Where the jay is at u seconds into the round: along the snow from its first place (m), hop height (m), how much shows (0 .. 1), whether its head is down at the snow, and how many prints it has left. Pure. */
export function jayAt(u) {
  const K = SMALL29; const w = ((u % K.ev) + K.ev) % K.ev; let x = 0; let y = 0; let down = 0; let prints = 0;
  for (let i = 0; i < K.hops; i++) { const s = K.h0 + K.gap * i; const k = (w - s) / K.hop; x += K.step * sm(k); if (k > 0 && k < 1) y = K.lift * Math.sin(Math.PI * k); if (k >= 1) { prints = i + 1; if (w - s - K.hop > 0.2 && w - s - K.hop < 0.65) down = 1; } }
  const q = sm((w - K.ot) / 1.4);
  return { x: x + K.run * q, y: y + K.rise * q, a: w < K.gl ? w / K.gl : 1 - sm((w - K.ot - 0.5) / 0.9), down, prints, fade: 1 - sm((w - K.pf) / (K.pe - K.pf)) };
}

/** Draw pass 29's three cells (64 px each, from x = JAYUP * 64): a plump bird facing screen-right, a pointed crest, a short beak, a long tail down at the left. The third is the pale breast. */
export function drawSmall29Cells(g) {
  const { E, L, T, at } = cellPen(g);
  const bird = (up) => { T([6, 44, 22, 38, 20, 48], 255); E(32, 40, 15, 10.5, 255, up ? -0.35 : 0.1); const hx = up ? 44 : 47; const hy = up ? 27 : 38; E(hx, hy, 7.5, 7, 255); T([hx - 6, hy - 3, hx - 8, hy - 13, hx + 1, hy - 6], 255); T([hx + 6, hy - 2, hx + 14, hy + 1, hx + 6, hy + 3], 255); L(30, 50, 30, 58, 1.8, 255); };
  at(JAYUP, () => bird(true)); at(JAYDN, () => bird(false));
  at(BREAST, () => { E(36, 43, 8, 5.5, 255, 0.2); });
}

export const small29Count = count(createSmall29);
export function createSmall29({ put, rung = 'high', motion = true, dry = false }) {
  const K = SMALL29; const nP = rung === 'lite' ? 3 : 4; const N = 2 + nP; const st = { count: N };
  if (dry) return { count: N };
  const { P_ } = slotKit(st, put);
  function step({ t, night = 0 }) {
    const f = motion ? jayAt(t) : { x: 0, y: 0, a: 1, down: 0, prints: 0, fade: 1 };
    const a = motion ? f.a * (1 - sm((night - 0.3) * 2.5)) : f.a; const x = K.x0 + f.x; const gy = P.snowY(x, K.z); const y = gy + K.sz * 0.3 + f.y; const c = f.down ? JAYDN : JAYUP;
    P_(0, c, x, y, K.z, BLUEJ, a, K.sz); P_(1, BREAST, x, y, K.z + 0.01, CHEST, a, K.sz);
    for (let j = 0; j < nP; j++) { const px = K.x0 + K.step * (j + 1) - 0.04; P_(2 + j, DOT, px, P.snowY(px, K.z) + 0.03, K.z + 0.02, PRINT, motion && j < f.prints && night < 0.5 ? 0.75 * f.fade : 0, 0.07); }
  }
  return { step, state: st, count: N, offsets: { all: 0 }, dispose() { st.vis.fill(0); } };
}
