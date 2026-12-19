// SNOWVILLE, BEAUTY PASS 25: A LAMPLIGHTER. A trim pass (the sounds, the shared shade and the slot counts of passes 16 to 24 now live once in snowvillesmallkit.js) with one small new thing. NET ZERO triangles, meshes
// and casters: three slots of pass 12's pooled Points ("snowville:night") and two cells (a dark figure with a long pole, in two strides), drawn by drawSmall25Cells below. Part of the lazy story stage. What passes 11 to 24
// did not do (nobody tended the lamps): a lamplighter in a near-black coat and tall hat walks the lane between two lamp posts with a long pole, stops by each, raises the pole and a warm ember at its tip flares, then
// walks back; the ember is the one warm orange spark against the white snow. Day and night alike (the ember brighter at dusk). Reduced motion = standing by the first lamp, pole down, the ember steady; identical at every
// hour and date. Lite = no halo. Draws no random number, reads no clock (time as `t`, the hour's dusk as `night`). No sound.
import * as P from './snowvilleplan.js';
import { sm, BLACK, cellPen, slotKit, count } from './snowvillesmallkit.js';
import { DOT } from './snowvilletales.js';
import { CELLS as PREV } from './snowvillesmall24.js';
export const LIGHTA = PREV; export const LIGHTB = PREV + 1; export const CELLS = PREV + 2; // (pass 25's atlas cells, after pass 24's)

export const SMALL25 = Object.freeze({ from: 0, to: 1, dx: -1.2, dz: 0.4, size: 1.5, every: 40, walkA: 4, tendB: 14, walkB: 20, tendA: 30, beat: 0.45, tipX: 0.305, tipY: 0.458, lift: 0.13 });
const EMBER = [1, 0.4, 0.04]; const HALO = [1, 0.62, 0.25];
/** Where the lamplighter stands by lamp i (0 = start, 1 = turn): world x, z, the ground under it. Pure. */
export function stopSpot(i) { const K = SMALL25; const L = P.LAMPS[i ? K.to : K.from]; const x = L.x + K.dx; const z = L.z + K.dz; return { x, z, y: P.snowY(x, z) }; }
/** Where along the lane he is at u seconds into the round (0 = at the first lamp, 1 = at the second), and whether the pole is up. Pure. */
export function roundAt(u) {
  const K = SMALL25; const w = ((u % K.every) + K.every) % K.every;
  if (w < K.walkA) return { p: 0, up: 0, go: 0 };
  if (w < K.tendB) return { p: sm((w - K.walkA) / (K.tendB - K.walkA)), up: 0, go: 1 };
  if (w < K.walkB) return { p: 1, up: sm((w - K.tendB) / 1.5) * (1 - sm((w - K.walkB + 1.5) / 1.5)), go: 0 };
  if (w < K.tendA) return { p: 1 - sm((w - K.walkB) / (K.tendA - K.walkB)), up: 0, go: 1 };
  return { p: 0, up: w < K.every - 2 ? sm((w - K.tendA) / 1.5) * (1 - sm((w - K.every + 3.5) / 1.5)) : 0, go: 0 };
}

/** Draw pass 25's two cells (64 px each, from x = LIGHTA * 64): the figure faces screen-right, the pole held at his front, its tip at about (50, 6). */
export function drawSmall25Cells(g) {
  const { E, L, T, at } = cellPen(g);
  const man = (legs) => { E(30, 14, 5, 5.2, 255); T([21, 10, 39, 10, 36, 7, 24, 7], 255); T([25, 7, 35, 7, 34, 0, 26, 0], 255); T([22, 20, 38, 20, 41, 46, 19, 46], 255); L(36, 25, 46, 32, 3, 255); L(46, 62, 50, 6, 1.8, 215); for (const [a, b, c, d] of legs) L(a, b, c, d, 4, 255); };
  at(LIGHTA, () => man([[25, 46, 20, 61], [35, 46, 41, 61]]));
  at(LIGHTB, () => man([[26, 46, 31, 61], [36, 46, 33, 61]]));
}

export const small25Count = count(createSmall25);
export function createSmall25({ put, rung = 'high', motion = true, dry = false, people = /** @type {import('./snowvillepeople.js').VillagerSink | null} */ (null) }) {
  const N = rung === 'lite' ? 2 : 3; const st = { count: N, shown: { all: 0 }, pos: { x: 0, y: 0, z: 0 }, face: 1, go: 0, up: 0 };
  if (dry) return { count: N, offsets: { all: 0 }, state: st };
  const { P_, rcol, cnt } = slotKit(st, put); const K = SMALL25; const A = stopSpot(0); const B = stopSpot(1);
  function step({ t, night = 0 }) {
    const r = motion ? roundAt(t) : { p: 0, up: 0, go: 0 }; const tone = motion ? 1 - 0.3 * night : 1; const dusk = motion ? night : 0;
    const x = A.x + (B.x - A.x) * r.p; const z = A.z + (B.z - A.z) * r.p; const y = A.y + (B.y - A.y) * r.p + K.size * 0.5;
    const goingBack = motion && t % K.every >= K.walkB; if (r.go) st.face = goingBack ? Math.sign(A.x - B.x) || 1 : Math.sign(B.x - A.x) || 1;
    const bob = r.go ? Math.abs(Math.sin(t * 5)) * 0.03 : 0; const cell = r.go && Math.floor(t / K.beat) % 2 ? LIGHTB : LIGHTA;
    st.go = r.go; st.up = r.up; st.pos.x = x; st.pos.y = y; st.pos.z = z;
    P_(0, cell * st.face, x, y + bob, z, rcol(BLACK, tone), people?.on ? 0 : 1, K.size);
    const tx = x + st.face * (people?.on ? 0.34 + 0.1 * r.up : K.tipX * K.size); const ty = y + bob + (K.tipY + K.lift * r.up) * K.size; const fl = motion ? 0.8 + 0.2 * Math.sin(t * 7) : 0.8;
    people?.show('lamper', { x, y: y - K.size * 0.5, z, hx: st.face, hz: r.go ? 0 : 0.6, act: r.up > 0.35 ? 'light' : 'carry', tip: [tx, ty, z + 0.08] });
    P_(1, DOT, tx, ty, z + 0.08, EMBER, (0.75 + 0.1 * dusk + 0.15 * r.up) * fl, 0.2 + 0.1 * r.up);
    if (N > 2) P_(2, DOT, tx, ty, z + 0.1, HALO, (0.1 + 0.2 * dusk + 0.35 * r.up) * fl, 0.36 + 0.26 * r.up);
    cnt('all', 0, N);
  }
  return { step, state: st, count: N, offsets: { all: 0 }, dispose() { st.vis.fill(0); } };
}
