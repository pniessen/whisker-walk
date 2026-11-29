// SNOWVILLE, BEAUTY PASS 21: A BIRD FEEDER UNDER AN EAVE. A trim pass (the passes' shared helpers now live in snowvillesmallkit.js) with one small new thing. NET ZERO triangles, meshes and casters: one more slot of
// pass 12's pooled Points ("snowville:night") and one silhouette cell (a hanging feeder: string, a pitched roof, a box with an open front, a seed tray), drawn by drawSmall21Cells below. Part of the lazy story stage.
// What passes 11 to 20 did not do (animals, a kite, cats, lights and weather; nothing HUNG from an eave and nothing fed the birds): a wooden feeder hangs from the east cottage's front corner under the eave, swinging a little on its
// string; every few seconds a seed or two drops from the tray and falls to the snow, one pale dot at a time. Day and night alike (darker and bluer at night).
// Reduced motion = still (the feeder hangs straight, no seed); identical at every hour and date. Lite = one falling seed. Draws no random number, reads no clock (time as `t`, the hour's dusk as `night`). No sound.
import * as P from './snowvilleplan.js';
import { sm, cellPen, slotKit } from './snowvillesmallkit.js';
import { DOT } from './snowvilletales.js';
import { CELLS as PREV } from './snowvillesmall20.js';
export const FEEDER = PREV; export const CELLS = PREV + 1; // (pass 21's atlas cell, after pass 20's)

export const SMALL21 = Object.freeze({ id: 'east1', side: 0.45, out: 0.4, hang: 0.62, size: 1.05, sway: 0.05, seeds: 2, drop: 3.4, fall: 1.4 }); // (the cottage; across its front as a share of its width, out from the wall, and its hanging height as a share of the wall)
const WOOD = [0.2, 0.05, 0.04]; const SEED = [0.7, 0.58, 0.28];
/** Where the feeder hangs (world x, y of its centre, z, and the wall's outward normal). Pure. */
export function feederSpot() {
  const K = SMALL21; const c = P.COTTAGES.find((k) => k.id === K.id); const s = Math.sin(c.yaw); const co = Math.cos(c.yaw); const lx = K.side * c.w; const lz = c.d / 2 + K.out;
  const x = c.x + lx * co + lz * s; const z = c.z - lx * s + lz * co; return { x, z, y: P.snowY(c.x, c.z) + c.h * K.hang, nx: s, nz: co, rx: co, rz: -s };
}

/** Draw pass 21's cell (64 px, from x = FEEDER * 64): a hanging feeder, facing the viewer. */
export function drawSmall21Cells(g) {
  const { E, L, T, at } = cellPen(g);
  at(FEEDER, () => { L(32, 0, 32, 20, 1.6, 150); T([14, 24, 32, 12, 50, 24], 235); T([19, 26, 45, 26, 45, 52, 19, 52], 255); T([24, 31, 40, 31, 40, 48, 24, 48], 90); E(32, 55, 20, 3.4, 210); });
}

export function small21Count(rung = 'high') { return createSmall21({ put: () => {}, rung, dry: true }).count; }
export function createSmall21({ put, rung = 'high', motion = true, dry = false }) {
  const nS = rung === 'lite' ? 1 : SMALL21.seeds; const N = 1 + nS;
  const st = { count: N, shown: { all: 0 }, pos: { x: 0, y: 0, z: 0 } };
  if (dry) return { count: N, offsets: { all: 0 }, state: st };
  const { P_, rcol, cnt } = slotKit(st, put); const F = feederSpot(); const K = SMALL21;
  function step({ t, night = 0 }) {
    const T = motion ? t : 0; const tone = motion ? 1 - 0.3 * night : 1; const sw = motion ? K.sway * Math.sin(T * 0.8) : 0;
    P_(0, FEEDER, F.x + F.rx * sw, F.y, F.z + F.rz * sw, rcol(WOOD, tone), 1, K.size); st.pos.x = F.x + F.rx * sw; st.pos.y = F.y; st.pos.z = F.z + F.rz * sw;
    for (let j = 0; j < nS; j++) { // (each seed drops once every K.drop seconds, the two a half-cycle apart, and fades as it reaches the snow)
      const v = motion ? ((T / K.drop + j / nS) % 1 + 1) % 1 : 0; const f = Math.min(1, v * K.drop / K.fall); const a = motion && v * K.drop < K.fall ? sm(f * 6) * (1 - sm((f - 0.8) / 0.2)) : 0;
      const y0 = F.y - 0.25 * K.size; P_(1 + j, DOT, F.x + F.rx * sw + F.nx * 0.04, y0 + (P.snowY(F.x, F.z) + 0.05 - y0) * f * f, F.z + F.rz * sw + F.nz * 0.04, SEED, a, 0.05);
    }
    cnt('all', 0, N);
  }
  return { step, state: st, count: N, offsets: { all: 0 }, dispose() { st.vis.fill(0); } };
}
