// SNOWVILLE, BEAUTY PASS 28: A WOODPECKER DRUMMING ON A BIRCH. NET ZERO triangles, meshes and casters: up to seven slots of pass 12's pooled Points ("snowville:night") and three cells (a woodpecker clinging, head up, and
// with its head thrust at the trunk, and the white of its belly and wing), drawn by drawSmall28Cells below. Part of the lazy story stage. What passes 11 to 27 did not do (the birds so far were a cardinal, a chickadee, a crow, owls,
// the feeder's visitors; nothing worked at a tree): on the pale birch at the west edge (the plan's third birch; its place is copied here so the story stage does not pull in the detail plan, and a test pins it), past the fox's field, a big black woodpecker with a red crest and a white belly fades in, hitches up the trunk, drums in three bursts
// (dark chips fly off and fall to the snow), looks about, and flies off; the round repeats every 40 s. Black, white and red against the pale trunk and the snow. By day (it sleeps at dusk and night). Reduced motion = the
// bird clinging, head up, still; identical at every hour and date. Lite = two chips. Draws no random number, reads no clock (time as `t`, the hour's dusk as `night`). No sound.
import * as P from './snowvilleplan.js';
import { sm, BLACK, cellPen, slotKit, count } from './snowvillesmallkit.js';
import { DOT } from './snowvilletales.js';
import { CELLS as PREV } from './snowvillesmall27.js';
export const PECKA = PREV; export const PECKB = PREV + 1; export const WHITE = PREV + 2; export const CELLS = PREV + 3; // (pass 28's atlas cells, after pass 27's)

export const SMALL28 = Object.freeze({ bx: -22.72, bz: 28.46, dx: 0.27, sz: 0.85, ev: 40, gl: 1.6, cl: 3, rs: 0.7, bs: 1.5, ot: 22, gn: 23.4, bt: 0.11, f1: 7.5, gp: 3.5, rd: 3, fl: 0.8, dp: 2.4, aw: 4, lf: 2.2 });
const burstAt = (i) => SMALL28.f1 + SMALL28.gp * i; // (when burst i starts)
const CHIP = [0.3, 0.19, 0.09]; const CREST = [0.85, 0.08, 0.06]; const WHT = [1, 1, 1];
/** Where the woodpecker is at u seconds into the round: sideways and up from its perch (m), how much shows (0 .. 1), and whether the head is thrust at the trunk (a peck). Pure. */
export function peckerAt(u) {
  const K = SMALL28; const w = ((u % K.ev) + K.ev) % K.ev; const q = sm((w - K.ot) / (K.gn - K.ot)); let peck = 0;
  const climb = (sm((w - K.cl) / 0.4) + sm((w - K.cl - 1.3) / 0.4) + sm((w - K.cl - 2.6) / 0.4)) / 3;
  for (let i = 0; i < K.rd; i++) { const k = (w - burstAt(i)) / K.bt; if (k >= 0 && k < 8 + 4 * i) peck = Math.floor(k * 2) % 2; }
  return { x: -K.aw * q, y: K.rs * climb + K.lf * q, a: w < K.gl ? w / K.gl : 1 - sm((w - K.ot - 0.6) / 0.8), peck };
}

/** Draw pass 28's three cells (64 px each, from x = PECKA * 64): the bird faces screen-right to the trunk; a clinging body, a stiff tail braced down at the lower left, a long beak. The third cell is the white belly and wing bar. */
export function drawSmall28Cells(g) {
  const { E, L, T, at } = cellPen(g);
  const bird = (hx, hy, tilt) => { E(26, 36, 8, 17, 255, tilt); L(23, 48, 16, 61, 5.4, 255); E(hx, hy, 7, 7.5, 255); T([hx + 5, hy - 3, hx + 16, hy + 1, hx + 5, hy + 4], 255); };
  at(PECKA, () => bird(34, 17, 0.1)); at(PECKB, () => bird(40, 20, -0.12));
  at(WHITE, () => { E(31, 38, 3.2, 12, 255, 0.1); });
}

export const small28Count = count(createSmall28);
export function createSmall28({ put, rung = 'high', motion = true, dry = false }) {
  const K = SMALL28; const nC = rung === 'lite' ? 2 : 4; const N = 3 + nC; const st = { count: N };
  if (dry) return { count: N };
  const { P_ } = slotKit(st, put);
  function step({ t, night = 0 }) {
    const b = { x: K.bx, z: K.bz }; const gy = P.snowY(b.x, b.z); const f = motion ? peckerAt(t) : { x: 0, y: K.rs * 0.5, a: 1, peck: 0 };
    const a = motion ? f.a * (1 - sm((night - 0.3) * 2.5)) : f.a; const w = ((t % K.ev) + K.ev) % K.ev;
    const x = b.x - K.dx + f.x; const y = gy + K.bs + f.y; const z = b.z + 0.12; const c = f.peck ? PECKB : PECKA;
    P_(0, c, x, y, z, BLACK, a, K.sz);
    P_(1, WHITE, x, y, z + 0.01, WHT, a, K.sz);
    P_(2, DOT, x + (0.03 + 0.08 * f.peck) * K.sz, y + (0.31 - 0.03 * f.peck) * K.sz, z + 0.02, CREST, 0.95 * a, 0.13);
    const bt2 = K.bt * 2; const bi = Math.max(0, Math.min(K.rd - 1, Math.floor((w - K.f1) / K.gp))); const u = w - burstAt(bi); const on = motion && a > 0.01 && u >= 0 && u < (8 + 4 * bi) * K.bt + K.fl;
    for (let j = 0; j < nC; j++) { const live = on ? (((u - j * bt2) % K.fl) + K.fl) % K.fl / K.fl : -1; P_(3 + j, DOT, b.x - K.dx * 0.5 - live * 0.18, y + 0.2 - K.dp * live * live, z + 0.03, CHIP, on && u > j * bt2 ? 0.8 : 0, 0.11); }
  }
  return { step, state: st, count: N, offsets: { all: 0 }, dispose() { st.vis.fill(0); } };
}
