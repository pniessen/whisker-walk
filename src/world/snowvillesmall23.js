// SNOWVILLE, BEAUTY PASS 23: AN ICE-FISHER'S HOLE AND A LINE OF DRYING MITTENS. NET ZERO triangles, meshes and casters: slots of pass 12's pooled Points ("snowville:night") and six silhouette cells (a dark hole in the ice, a propped rod with a
// bucket, a red float, a ripple, a cord between two posts, a hanging mitten), drawn by drawSmall23Cells below. Part of the lazy story stage. What passes 11 to 22 did not do (animals, a kite, cats, a feeder, a mailbox and a weathervane; nobody
// had been fishing and nothing hung out to dry): (a) at the pond's edge, clear of the skaters' loop, a small round hole in the ice with a rod propped over it and a bucket beside; a red float sits in the hole, bobbing a hair, and every
// half a minute it dips three times, each dip sending a pale ripple out over the dark water. (b) by the village hearth a cord is strung between two posts and three mittens (red, blue, yellow) hang from it, swaying a little in the warm air.
// Day and night alike (darker at night). Reduced motion = still (float at rest, no ripple, mittens straight); identical at every hour and date. Lite = no ripple, two mittens. Draws no random number, reads no clock (time as `t`,
// the hour's dusk as `night`). No sound.
import * as P from './snowvilleplan.js';
import { sm, cellPen, slotKit } from './snowvillesmallkit.js';
import { CELLS as PREV } from './snowvillesmall22.js';
export const HOLE = PREV; export const ROD = PREV + 1; export const FLOAT = PREV + 2; export const RIPPLE = PREV + 3; export const LINE = PREV + 4; export const MITT = PREV + 5; export const CELLS = PREV + 6; // (pass 23's atlas cells, after pass 22's)

export const SMALL23 = Object.freeze({ hx: 4.3, hz: -3.6, size: 1.2, every: 31, dipAt: 17, dips: 3, bob: 0.012, dip: 0.09, lineSize: 2.2, lx: 2.9, lz: -2.1, mit: 0.7, mitDx: [-0.62, 0.02, 0.6], sway: 0.02 });
const WATER = [0.02, 0.04, 0.1]; const WOOD = [0.3, 0.17, 0.07]; const FLOATC = [0.96, 0.1, 0.05]; const RIPC = [0.82, 0.92, 1]; const CORD = [0.26, 0.2, 0.17];
const MITTC = [[0.92, 0.06, 0.08], [0.1, 0.32, 0.95], [0.98, 0.78, 0.04]];
/** Where the ice-fisher's hole is (world x, z, the ground under it). Pure. */
export function holeSpot() { const K = SMALL23; const x = P.POND.x + K.hx; const z = P.POND.z + K.hz; return { x, z, y: P.snowY(x, z) }; }
/** Where the mitten line stands by the hearth (its middle, on the ground). Pure. */
export function lineSpot() { const K = SMALL23; const x = P.HEARTH.x + K.lx; const z = P.HEARTH.z + K.lz; return { x, z, y: P.snowY(x, z) }; }
/** The cord's height as a fraction of the line's cell (0 = ground, 1 = top) at u (0..1 along it): it sags in the middle. Pure. */
export const cordAt = (u) => 0.86 - 0.13 * Math.sin(Math.PI * Math.min(1, Math.max(0, u)));

/** Draw pass 23's six cells (64 px each, from x = HOLE * 64): grey levels tint the colour. */
export function drawSmall23Cells(g) {
  const { E, L, T, at } = cellPen(g);
  at(HOLE, () => { E(32, 56, 25, 8, 255); });
  at(ROD, () => { L(6, 62, 36, 14, 2.6, 255); L(36, 14, 32, 53, 0.9, 150); T([2, 44, 15, 44, 14, 60, 4, 60], 200); L(1, 44, 16, 44, 2, 255); });
  at(FLOAT, () => { E(32, 52, 4.2, 5.4, 255); T([30, 46, 34, 46, 32, 40], 255); E(32, 55, 4.4, 2.6, 130); });
  at(RIPPLE, () => { g.strokeStyle = 'rgb(255,255,255)'; g.lineWidth = 2.2; g.beginPath(); g.ellipse(32, 56, 20, 6, 0, 0, Math.PI * 2); g.stroke(); });
  at(LINE, () => { L(3, 64, 3, 6, 3.4, 255); L(61, 64, 61, 6, 3.4, 255); g.strokeStyle = 'rgb(255,255,255)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(3, 9); g.quadraticCurveTo(32, 25, 61, 9); g.stroke(); });
  at(MITT, () => { L(32, 2, 32, 9, 1.5, 150); E(31, 24, 9, 12.5, 255); E(19, 27, 4, 6, 255, -0.5); T([22, 31, 40, 31, 40, 39, 22, 39], 170); });
}

export function small23Count(rung = 'high') { return createSmall23({ put: () => {}, rung, dry: true }).count; }
export function createSmall23({ put, rung = 'high', motion = true, dry = false }) {
  const N = rung === 'lite' ? 6 : 8; const st = { count: N, shown: { all: 0 }, pos: { hx: 0, hy: 0, hz: 0, lx: 0, ly: 0, lz: 0 }, dip: 0 };
  if (dry) return { count: N, offsets: { all: 0 }, state: st };
  const { P_, rcol, cnt } = slotKit(st, put); const K = SMALL23; const H = holeSpot(); const L = lineSpot(); const hy = H.y + K.size * 0.5; const ly = L.y + K.lineSize * 0.5;
  st.pos = { hx: H.x, hy, hz: H.z, lx: L.x, ly, lz: L.z };
  const my = K.mitDx.map((d) => L.y + cordAt(0.5 + d / K.lineSize) * K.lineSize - 0.469 * K.mit); // (where each mitten hangs from the cord)
  function step({ t, night = 0 }) {
    const T = motion ? t : 0; const tone = 1 - 0.3 * night; const u = (T % K.every) - K.dipAt; const d = motion && u > 0 && u < K.dips ? Math.abs(Math.sin(u * Math.PI)) * (1 - u / K.dips) : 0; st.dip = d;
    P_(0, HOLE, H.x, hy, H.z, rcol(WATER, tone), 1, K.size); P_(1, ROD, H.x, hy, H.z, rcol(WOOD, tone), 1, K.size);
    P_(2, FLOAT, H.x, hy - K.dip * d + (motion ? K.bob * Math.sin(T * 1.7) : 0), H.z, rcol(FLOATC, tone), 1, K.size); P_(3, LINE, L.x, ly, L.z, rcol(CORD, tone), 1, K.lineSize);
    for (let i = 0; i < (N > 6 ? 3 : 2); i++) P_(4 + i, MITT, L.x + K.mitDx[i] + (motion ? K.sway * (Math.sin(T * 1.3 + i * 2.1) + 0.5 * Math.sin(T * 0.37 + i)) : 0), my[i], L.z, rcol(MITTC[i], tone), 1, K.mit);
    if (N > 6) { const rp = motion ? Math.min(1, Math.max(0, u / (K.dips + 1.5))) : 0; const rs = K.size * (0.4 + 0.9 * rp); P_(7, RIPPLE, H.x, H.y + K.size * 0.125 + rs * 0.375, H.z, rcol(RIPC, tone), rp > 0 && rp < 1 ? 0.8 * (1 - rp) : 0, rs); }
    cnt('all', 0, N);
  }
  return { step, state: st, count: N, offsets: { all: 0 }, dispose() { st.vis.fill(0); } };
}
