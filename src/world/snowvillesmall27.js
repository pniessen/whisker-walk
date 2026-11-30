// SNOWVILLE, BEAUTY PASS 27: A FOX MOUSING IN THE SNOW. NET ZERO triangles, meshes and casters: up to seven slots of pass 12's pooled Points ("snowville:night") and three cells (a fox trotting, in two strides, and a fox
// diving nose-first, tail up), drawn by drawSmall27Cells below. Part of the lazy story stage. What passes 11 to 26 did not do (the fox so far only slept by the brazier or left prints): a red fox trots in over the open
// snow west of the arch, stops with ears up, listens, springs in an arc and dives head-first into the drift, tail in the air, a puff of snow and a dark dent where it went in; then it backs out and trots on, and fades
// from sight. The round repeats every 44 s. Orange against white, with a white tail tip. Day and night alike (darker at night). Reduced motion = the fox standing still, ears up, at its listening place; identical at
// every hour and date. Lite = two puffs, no dent. Draws no random number, reads no clock (time as `t`, the hour's dusk as `night`). No sound.
import * as P from './snowvilleplan.js';
import { sm, SHADE, cellPen, slotKit, count } from './snowvillesmallkit.js';
import { DOT, BALL, POOL } from './snowvilletales.js';
import { CELLS as PREV } from './snowvillesmall26.js';
export const TROTA = PREV; export const TROTB = PREV + 1; export const DIVE = PREV + 2; export const CELLS = PREV + 3; // (pass 27's atlas cells, after pass 26's)

export const SMALL27 = Object.freeze({ ax: -19, bx: -7, z: 25.4, sx: -13.6, hx: -12.3, size: 1.45, every: 44, come: 2, stop: 11, leap: 15, land: 15.7, out: 19, gone: 27, away: 30, beat: 0.28, puffs: 4, litePuffs: 2, arc: 0.55 });
const FUR = [0.8, 0.28, 0.03]; const TIP = [1, 1, 1]; const PUFF = [0.86, 0.92, 1];
const TROTTIP = [-0.47, -0.05]; const DIVETIP = [-0.42, 0.47]; // (the white tip's place in a trot and in the dive, in cells from the middle)
const gy = (x) => P.snowY(x, SMALL27.z);
/** Where the fox is at u seconds into the round: x, height above the ground (the leap's arc), which pose (0 trot A, 1 trot B, 2 standing, 3 airborne, 4 dived), and how much of it shows (0 .. 1). Pure. */
export function foxAt(u) {
  const K = SMALL27; let x = /** @type {number} */ (K.sx); let lift = 0; let pose = 2; let a = 1; const w = ((u % K.every) + K.every) % K.every;
  if (w < K.come) { x = K.ax; a = 0; } else if (w < K.stop) { x = K.ax + (K.sx - K.ax) * sm((w - K.come) / (K.stop - K.come)); pose = 0; a = Math.min(1, (w - K.come) / 1.2); }
  else if (w < K.leap) pose = 2;
  else if (w < K.land) { const q = (w - K.leap) / (K.land - K.leap); x = K.sx + (K.hx - K.sx) * q; lift = K.arc * Math.sin(Math.PI * q); pose = 3; }
  else if (w < K.out) { x = K.hx; pose = 4; }
  else { x = K.hx + (K.bx - K.hx) * sm((w - K.out) / (K.gone - K.out)); pose = 0; a = 1 - sm((w - K.gone + 3) / 3); }
  return { x, lift, pose, a };
}

/** Draw pass 27's three cells (64 px each, from x = TROTA * 64): the fox faces screen-right; the trot's legs are dark; the dive has its head down at the lower right and the tail and hind legs up at the left. */
export function drawSmall27Cells(g) {
  const { E, L, T, at } = cellPen(g);
  const head = (x, y) => { E(x, y, 7.5, 6, 255); T([x + 4, y - 3, x + 13, y + 2, x + 4, y + 4], 255); T([x - 4, y - 4, x - 1, y - 12, x + 3, y - 4], 150); };
  const trot = (legs) => { E(34, 36, 16, 8, 255); E(9, 38, 12, 4.6, 255, -0.35); head(51, 31); for (const [a, b, c, d] of legs) L(a, b, c, d, 4.6, 100); };
  at(TROTA, () => trot([[22, 41, 15, 58], [28, 42, 31, 58], [41, 42, 49, 58], [46, 40, 43, 58]]));
  at(TROTB, () => trot([[22, 41, 29, 58], [28, 42, 21, 58], [41, 42, 42, 58], [46, 40, 53, 58]]));
  at(DIVE, () => { L(16, 24, 44, 46, 15, 255); head(51, 52); L(15, 24, 9, 38, 3.6, 110); L(21, 28, 17, 42, 3.6, 110); E(8, 12, 5.4, 12, 255, 0.35); });
}

export const small27Count = count(createSmall27);
export function createSmall27({ put, rung = 'high', motion = true, dry = false }) {
  const K = SMALL27; const nP = rung === 'lite' ? K.litePuffs : K.puffs; const N = 3 + nP; const st = { count: N, shown: { all: 0 }, pos: { x: 0, y: 0, z: 0 }, pose: 2 };
  if (dry) return { count: N, offsets: { all: 0 }, state: st };
  const { P_, rcol, cnt } = slotKit(st, put);
  function step({ t, night = 0 }) {
    const f = motion ? foxAt(t) : { x: K.sx, lift: 0, pose: 2, a: 1 }; const tone = motion ? 1 - 0.3 * night : 1; const w = t % K.every; const dug = motion && w >= K.land && w < K.gone ? sm((w - K.land) / 0.4) * (1 - sm((w - K.gone + 3) / 3)) : 0;
    const cell = f.pose === 0 ? (Math.floor(t / K.beat) % 2 ? TROTB : TROTA) : f.pose === 3 ? TROTB : f.pose === 4 ? DIVE : TROTA; const bob = f.pose === 0 ? Math.abs(Math.sin(t * 11)) * 0.04 : f.pose === 4 ? Math.sin(t * 13) * 0.02 : 0;
    const y = gy(f.x) + K.size * (f.pose === 4 ? 0.36 : 0.5) + f.lift + bob; const q = f.pose === 4 ? DIVETIP : TROTTIP;
    st.pos.x = f.x; st.pos.y = y; st.pos.z = K.z; st.pose = f.pose;
    P_(0, cell, f.x, y, K.z, rcol(FUR, tone), f.a, K.size);
    P_(1, DOT, f.x + q[0] * K.size, y + q[1] * K.size, K.z + 0.02, rcol(TIP, tone), 0.95 * f.a, 0.16);
    P_(2, POOL, K.hx + 0.3, gy(K.hx) + 0.04, K.z, SHADE, 0.7 * dug, 0.7);
    const u = w - K.land;
    for (let j = 0; j < nP; j++) { const s = (j - (nP - 1) / 2) / Math.max(1, nP - 1); const k = motion && u > 0 && u < 1.6 ? u / 1.6 : 1; P_(3 + j, BALL, K.hx + 0.3 + s * 1.3 * k, gy(K.hx) + 0.15 + Math.sin(Math.PI * Math.min(1, k * 1.2)) * (0.45 - Math.abs(s) * 0.2) + (j % 2) * 0.2, K.z + 0.1, PUFF, k < 1 ? 0.9 * (1 - k * k) : 0, 0.14 + 0.2 * k); }
    cnt('all', 0, N);
  }
  return { step, state: st, count: N, offsets: { all: 0 }, dispose() { st.vis.fill(0); } };
}
