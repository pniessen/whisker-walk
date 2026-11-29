// SNOWVILLE, BEAUTY PASS 22: A MAILBOX WITH A FLAG AND A CAT WEATHERVANE. NET ZERO triangles, meshes and casters: slots of pass 12's pooled Points ("snowville:night") and four silhouette cells (a mailbox on its post,
// its flag up, its flag down, a cat on a rod), drawn by drawSmall22Cells below. Part of the lazy story stage. What passes 11 to 21 did not do (animals, a kite, cats, a bird feeder; nothing stood on a post by the lane and nothing
// turned on a roof): (a) a dark-blue MAILBOX on a post at the gate cottage's lane, a pale lump of snow on its lid; every so often its small red flag swings up for a while and drops again, day and night. (b) a black CAT WEATHERVANE
// on the baker's ridge: it faces one way, fades as the wind turns, and faces the other, with a tiny sway.
// Reduced motion = still (the flag down, the cat faces right); identical at every hour and date. Lite = no snow lump. Draws no random number, reads no clock (time as `t`, the hour's dusk as `night`). No sound.
import * as P from './snowvilleplan.js';
import { sm, BLACK, cellPen, slotKit } from './snowvillesmallkit.js';
import { DOT } from './snowvilletales.js';
import { CELLS as PREV } from './snowvillesmall21.js';
export const MAIL = PREV; export const FLAGUP = PREV + 1; export const FLAGDN = PREV + 2; export const VANE = PREV + 3; export const CELLS = PREV + 4; // (pass 22's atlas cells, after pass 21's)

export const SMALL22 = Object.freeze({ mail: 'gate1', side: 0.5, along: 0.7, out: 2.6, size: 1.3, flagEvery: 52, flagUp: 0.4, vane: 'baker', vaneX: -0.3, vaneSize: 1.4, turn: 0.17, sway: 0.02 });
const BOX = [0.03, 0.045, 0.11]; const RED = [0.95, 0.04, 0.03]; const SNOWC = [0.93, 0.96, 1];
const cot = (id) => P.COTTAGES.find((k) => k.id === id);
/** Where the mailbox stands (world x, z, the ground under it). Pure. */
export function mailSpot() {
  const K = SMALL22; const c = cot(K.mail); const s = Math.sin(c.yaw); const co = Math.cos(c.yaw); const lx = K.side * c.w + K.along; const lz = c.d / 2 + K.out;
  const x = c.x + lx * co + lz * s; const z = c.z - lx * s + lz * co; return { x, z, y: P.snowY(x, z) };
}
/** Where the weathervane's foot stands on the baker's ridge (the roof's own rise, as the cottage is built). Pure. */
export function vaneSpot() {
  const K = SMALL22; const c = cot(K.vane); const s = Math.sin(c.yaw); const co = Math.cos(c.yaw); const rise = Math.min(c.w, c.d) * 0.36 + 0.4; const lx = K.vaneX * c.w;
  return { x: c.x + lx * co, z: c.z - lx * s, y: P.snowY(c.x, c.z) + c.h + rise + 0.1 };
}

/** Draw pass 22's four cells (64 px each, from x = MAIL * 64): grey levels tint the colour; the shapes face screen-right. */
export function drawSmall22Cells(g) {
  const { E, L, T, at } = cellPen(g);
  at(MAIL, () => { L(32, 64, 32, 35, 5, 210); E(32, 24, 18, 11, 255); T([14, 24, 50, 24, 50, 35, 14, 35], 255); L(46, 27, 46, 34, 1.6, 120); L(14, 35, 50, 35, 2, 170); });
  at(FLAGUP, () => { L(52, 27, 52, 6, 2.2, 255); T([52, 5, 62, 9, 52, 14], 255); });
  at(FLAGDN, () => { L(51, 27, 54, 40, 2.2, 255); T([54, 40, 62, 43, 53, 47], 255); });
  at(VANE, () => { L(32, 64, 32, 34, 2.6, 200); L(10, 52, 54, 52, 1.8, 200); T([54, 52, 48, 49, 48, 55], 200); E(31, 25, 9, 9.5, 255, 0.2); E(41, 13, 6.2, 5.8, 255); T([36, 10, 37, 1, 42, 7], 255); T([44, 9, 47, 1, 49, 9], 255); L(24, 30, 14, 25, 3.4, 255); L(14, 25, 12, 15, 3, 255); });
}

export function small22Count(rung = 'high') { return createSmall22({ put: () => {}, rung, dry: true }).count; }
export function createSmall22({ put, rung = 'high', motion = true, dry = false }) {
  const N = rung === 'lite' ? 3 : 4; const st = { count: N, shown: { all: 0 }, pos: { mx: 0, my: 0, mz: 0, vx: 0, vy: 0, vz: 0 }, flag: 0, face: 1 };
  if (dry) return { count: N, offsets: { all: 0 }, state: st };
  const { P_, rcol, cnt } = slotKit(st, put); const M = mailSpot(); const V = vaneSpot(); const K = SMALL22;
  const my = M.y + K.size * 0.5 - 0.02; const vy = V.y + K.vaneSize * 0.5 - 0.3; st.pos.mx = M.x; st.pos.my = my; st.pos.mz = M.z; st.pos.vx = V.x; st.pos.vy = vy; st.pos.vz = V.z;
  function step({ t, night = 0 }) {
    const T = motion ? t : 0; const tone = 1 - 0.3 * night;
    const ph = (T / K.flagEvery) % 1; st.flag = motion ? sm((ph - 0.3) / 0.06) * (1 - sm((ph - 0.3 - K.flagUp) / 0.05)) : 0; // (0 down, 1 up: the flag swings up quickly and drops quickly)
    P_(0, MAIL, M.x, my, M.z, rcol(BOX, tone), 1, K.size);
    P_(1, st.flag > 0.5 ? FLAGUP : FLAGDN, M.x, my, M.z, rcol(RED, tone), 1, K.size);
    const w = motion ? Math.sin(T * K.turn + 1.3) : 1; st.face = w >= 0 ? 1 : -1; const a = motion ? sm(Math.abs(w) * 30) : 1; const sw = motion ? K.sway * Math.sin(T * 1.1) : 0;
    P_(2, VANE * st.face, V.x + sw, vy, V.z, rcol(BLACK, tone), a, K.vaneSize);
    if (N > 3) P_(3, DOT, M.x, my + K.size * 0.3, M.z, SNOWC, 0.9, 0.24 * K.size);
    cnt('all', 0, N);
  }
  return { step, state: st, count: N, offsets: { all: 0 }, dispose() { st.vis.fill(0); } };
}
