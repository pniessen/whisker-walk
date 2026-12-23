// Harvest Hollow beauty pass: NATURE CORNERS. Three small scenes close beside the paths, at the cat's height, each one composed group (one big thing, some middle things, a few tiny ones) of things that
// really lie together in an old New England orchard hollow in October: a fallen oak limb with moss painted into its bark, turkey-tail brackets on the side that faces the lane, bronze bracken at its ends and
// two acorns (beside the cart lane, in the arrival view); an old oak stump with a snail on its rim, a cluster of honey fungus at its foot and a bracket (the other side of the lane); and a mossy fieldstone on
// the orchard path with windfall apples against it (one with a bite out of it), two acorns and a pair of toadstools. One merged mesh of painted shapes (round logs, domes, no flat patches) plus the plant kit's
// ferns (one more draw). Seeded and fixed (no random number), no light, no collider, nothing taller than 0.42 m except the ferns, which sway with the kit's wind (reduced motion holds a still frame). LOW keeps the
// corners that fit in half the triangles, LITE none. Lazy: only the life stage imports it. Names are our own.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { makeFern } from './natureplantflora.js';

/** @typedef {[number, number, number]} V3 */
/** @typedef {{ pos: number[], col: number[], idx: number[], ox: number, oz: number, yaw: number }} Sink */
/** @typedef {{ x: number, z: number, yaw: number, ferns: readonly (readonly [number, number, number])[] }} CornerSpot */
/** @typedef {{ x: number, z: number, scale: number }} FernSpot */

const TAU = Math.PI * 2;
const _a = new THREE.Color(), _b = new THREE.Color();
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** One colour mixed from two hex colours, as linear r, g, b. */
const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => { _a.setHex(a); _b.setHex(b); _a.lerp(_b, clamp01(t)); return /** @type {V3} */ ([_a.r, _a.g, _a.b]); };
const blend = (/** @type {V3} */ a, /** @type {V3} */ b, /** @type {number} */ t) => { const k = clamp01(t); return /** @type {V3} */ ([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]); };
/** The same factor in red, green and blue (a shaded side keeps its colour). */
const dim = (/** @type {V3} */ c, /** @type {number} */ k) => /** @type {V3} */ ([c[0] * k, c[1] * k, c[2] * k]);
/** A hash in -1..1 for one grid vertex. */
const wob = (/** @type {number} */ i, /** @type {number} */ j, /** @type {number} */ seed) => hash01(i, j, seed) * 2 - 1;

const BARK = [0x6e5a46, 0x7e6a54, 0x5e4c3c], MOSS = [0x5f8a3a, 0x72994a, 0x4f7a34], STONE = [0xa8a398, 0xb6afa1, 0x9a9892];
const CREAM = 0xe6d9b4, WOOD_END = 0x8a6e4e, WOOD_HEART = 0x6e5238, APPLE = [0xc03a2c, 0xb02e26, 0xcf4a30], ACORN = 0xb48a4c, CUP = 0x7a5a36, HONEY = [0xb89460, 0xa8834e, 0xc4a06a];

/** The three corners: where (metres, world), which way their +x runs, and the bracken beside them (corner-local x, z, scale; the kit's size, never enlarged). */
export const HOLLOW_CORNERS = /** @type {readonly (CornerSpot & { id: string })[]} */ (Object.freeze([
  Object.freeze({ id: 'log', x: 3.3, z: 21.8, yaw: 0.85, ferns: Object.freeze([Object.freeze([-1.55, 0.35, 0.9]), Object.freeze([1.5, 0.25, 0.85])]) }), // east of the cart lane, in the arrival view
  Object.freeze({ id: 'stump', x: -2.6, z: 22.0, yaw: 0, ferns: Object.freeze([Object.freeze([-0.55, 0.7, 0.85])]) }), // west of the cart lane, in the arrival view
  Object.freeze({ id: 'windfall', x: -9.6, z: 3.1, yaw: 0, ferns: Object.freeze([Object.freeze([-0.95, 0.5, 0.85])]) }), // south of the orchard path, between the green and the trees
]));
/** Whether (x, z) is on a corner's own ground (a log, a stump and a stone keep the grass off): the first-view tufts leave these places bare. */
export function onCorner(/** @type {number} */ x, /** @type {number} */ z) {
  return HOLLOW_CORNERS.some((c) => { const r = c.id === 'log' ? 1.75 : c.id === 'stump' ? 0.85 : 1.1; return Math.hypot(x - c.x, z - c.z) < r; });
}
/** Where each corner's ferns stand in the world. */
export function cornerFerns(/** @type {CornerSpot} */ c) {
  const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
  return c.ferns.map(([lx, lz, scale]) => /** @type {FernSpot} */ ({ x: c.x + lx * cs + lz * sn, z: c.z - lx * sn + lz * cs, scale }));
}

// ---- the little mesher: a ring-and-row grid gives every round thing ---------------------------------------------------------------------
/** One vertex, in the corner's local frame (x along its yaw, y up, z across). */
function put(/** @type {Sink} */ s, /** @type {V3} */ p, /** @type {V3} */ c) {
  const cs = Math.cos(s.yaw), sn = Math.sin(s.yaw);
  s.pos.push(s.ox + p[0] * cs + p[2] * sn, p[1], s.oz - p[0] * sn + p[2] * cs);
  s.col.push(c[0], c[1], c[2]);
}
const same = (/** @type {Sink} */ s, /** @type {number} */ a, /** @type {number} */ b) => Math.abs(s.pos[a * 3] - s.pos[b * 3]) + Math.abs(s.pos[a * 3 + 1] - s.pos[b * 3 + 1]) + Math.abs(s.pos[a * 3 + 2] - s.pos[b * 3 + 2]) < 1e-6;
const tri = (/** @type {Sink} */ s, /** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => { if (!same(s, a, b) && !same(s, b, c) && !same(s, a, c)) s.idx.push(a, b, c); };
/** A wrapped grid (cols round, rows + 1 rings): `at(i, j)` is a point, `tint(i, j, p)` its colour. */
function grid(/** @type {Sink} */ s, /** @type {number} */ cols, /** @type {number} */ rows, /** @type {(i: number, j: number) => V3} */ at, /** @type {(i: number, j: number, p: V3) => V3} */ tint) {
  const base = s.pos.length / 3;
  for (let j = 0; j <= rows; j++) for (let i = 0; i < cols; i++) { const p = at(i, j); put(s, p, tint(i, j, p)); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = base + j * cols + i, b = base + j * cols + ((i + 1) % cols), c = a + cols, d = b + cols;
    tri(s, a, b, c); tri(s, b, d, c);
  }
}

/** @typedef {{ x: number, y: number, z: number, rx: number, ry: number, rz: number, yaw?: number, pole?: 'x' | 'y' | 'z', cols: number, rows: number, bottom?: number, wob?: number, ridge?: number, seed: number, tint: (i: number, j: number, p: V3, v: number) => V3 }} DomeOpts */
/** A dome or an ellipsoid: `ry` is its polar radius (the pole stands on `pole`, default up), `rx` and `rz` its round ones, `bottom` how far below its middle it goes (0 only the top half, 1 the whole). */
function dome(/** @type {Sink} */ s, /** @type {DomeOpts} */ o) {
  const tmax = Math.acos(-(o.bottom ?? 0)), yaw = o.yaw ?? 0, cy = Math.cos(yaw), sy = Math.sin(yaw);
  grid(s, o.cols, o.rows, (i, j) => {
    const th = (tmax * j) / o.rows, ph = (TAU * i) / o.cols;
    const w = j === 0 ? 1 : 1 + (o.wob ?? 0) * wob(i, j, o.seed) + (o.ridge ?? 0) * (i % 2 ? 1 : -1) * Math.sin(th);
    const e1 = o.rx * Math.sin(th) * Math.cos(ph) * w, e2 = o.rz * Math.sin(th) * Math.sin(ph) * w, pl = o.ry * Math.cos(th) * (j === 0 ? 1 : 1 + 0.4 * (o.wob ?? 0) * wob(i, j, o.seed + 3));
    const [lx, ly, lz] = o.pole === 'x' ? [pl, e1, e2] : o.pole === 'z' ? [e1, e2, pl] : [e1, pl, e2];
    return [o.x + lx * cy + lz * sy, o.y + ly, o.z - lx * sy + lz * cy];
  }, (i, j, p) => o.tint(i, j, p, j / o.rows));
}

/** @typedef {{ pts: V3[], rad: number[], cols: number, seed: number, wob?: number, endWob?: number, ridge?: number, dy?: (i: number, j: number) => number, tint: (i: number, j: number, p: V3, up: number) => V3, capStart?: [number, number], capEnd?: [number, number] }} TubeOpts */
/** A round tube along a path (the rings are `cols` round: 10 or more for anything that must read round), with flat ends if `capStart` / `capEnd` give their rim and middle colours (hex). */
function tube(/** @type {Sink} */ s, /** @type {TubeOpts} */ o) {
  const n = o.pts.length, up = [0, 1, 0];
  const frames = o.pts.map((p, k) => {
    const a = o.pts[Math.max(0, k - 1)], b = o.pts[Math.min(n - 1, k + 1)];
    let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const tl = Math.hypot(t[0], t[1], t[2]) || 1; t = t.map((v) => v / tl);
    let n1 = [up[1] * t[2] - up[2] * t[1], up[2] * t[0] - up[0] * t[2], up[0] * t[1] - up[1] * t[0]]; let nl = Math.hypot(n1[0], n1[1], n1[2]);
    if (nl < 0.2) { n1 = [1, 0, 0]; nl = 1; }
    n1 = n1.map((v) => v / nl);
    const n2 = [t[1] * n1[2] - t[2] * n1[1], t[2] * n1[0] - t[0] * n1[2], t[0] * n1[1] - t[1] * n1[0]];
    return { t, n1, n2 };
  });
  const ring = (/** @type {number} */ i, /** @type {number} */ j) => {
    const ph = (TAU * i) / o.cols, f = frames[j], r = o.rad[j] * (1 + (o.ridge ?? 0) * (i % 2 ? 1 : -1) + (j === n - 1 ? (o.endWob ?? o.wob ?? 0) : (o.wob ?? 0)) * wob(i, j, o.seed)), c = o.pts[j];
    return /** @type {V3} */ ([c[0] + r * (Math.cos(ph) * f.n1[0] + Math.sin(ph) * f.n2[0]), c[1] + r * (Math.cos(ph) * f.n1[1] + Math.sin(ph) * f.n2[1]) + (o.dy ? o.dy(i, j) : 0), c[2] + r * (Math.cos(ph) * f.n1[2] + Math.sin(ph) * f.n2[2])]);
  };
  grid(s, o.cols, n - 1, ring, (i, j, p) => o.tint(i, j, p, (p[1] - o.pts[j][1]) / (o.rad[j] || 1)));
  for (const [end, caps] of /** @type {[number, [number, number] | undefined][]} */ ([[0, o.capStart], [n - 1, o.capEnd]])) {
    if (!caps) continue;
    const c = o.pts[end], f = frames[end], out = end === 0 ? -1 : 1, dip = o.dy ? -0.02 : 0, base = s.pos.length / 3;
    put(s, [c[0] + f.t[0] * out * 0.012, c[1] + f.t[1] * out * 0.012 + dip, c[2] + f.t[2] * out * 0.012], mix(caps[1], caps[1], 0));
    for (let i = 0; i < o.cols; i++) put(s, ring(i, end), mix(caps[0], caps[1], 0.25 + 0.25 * hash01(i, end, o.seed + 9)));
    for (let i = 0; i < o.cols; i++) { const a = base + 1 + i, b = base + 1 + ((i + 1) % o.cols); if (out > 0) tri(s, base, a, b); else tri(s, base, b, a); }
  }
}

// ---- the small things the corners share ---------------------------------------------------------------------------------------------------
/** A turkey-tail bracket: a half-round shelf stuck out of a log's side, banded in browns and rust on top, cream underneath. */
function bracket(/** @type {Sink} */ s, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ seed, /** @type {number} */ yaw = 0) {
  dome(s, { x, y, z, rx: r, ry: r * 0.3, rz: r * 0.95, yaw, cols: 7, rows: 3, bottom: 0.4, wob: 0.06, seed, tint: (_i, _j, _p, v) => (v > 0.8 ? mix(CREAM, 0xcdbf9c, 0.5) : v > 0.5 ? mix(0xd9bf92, 0xb9824a, 0.4) : v > 0.2 ? mix(0x9c6130, 0x7c4a22, 0.3) : mix(0x5e3d22, 0x5e3d22, 0)) });
}
/** A toadstool: a pale stalk and a cap with a cream rim (its gills). `cap` is its colour (hex). */
function toadstool(/** @type {Sink} */ s, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ h, /** @type {number} */ capR, /** @type {number} */ cap, /** @type {number} */ seed, /** @type {boolean} */ flecks = false) {
  const sr = capR * 0.3;
  tube(s, { pts: [[x, -0.012, z], [x, h * 0.5, z], [x + capR * 0.05, h, z]], rad: [sr * 1.35, sr, sr * 0.85], cols: 5, seed, wob: 0.06, tint: (_i, j) => mix(CREAM, 0xcdbf9c, j * 0.4) });
  dome(s, { x: x + capR * 0.05, y: h - capR * 0.12, z, rx: capR, ry: capR * 0.62, rz: capR, cols: 7, rows: 3, bottom: 0.18, wob: 0.07, seed, tint: (i, j, _p, v) => (v > 0.8 ? mix(CREAM, 0xd5c8a4, 0.4) : flecks && j > 0 && hash01(i, j, seed + 2) > 0.72 ? mix(0xf0e8d2, 0xf0e8d2, 0) : dim(mix(cap, 0xe0b878, 0.3 * (1 - v)), 1 - 0.1 * v)) });
}
/** A windfall apple lying in the grass, sunk a little: `bite` takes a cream-fleshed bite out of its top. */
function apple(/** @type {Sink} */ s, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ seed, /** @type {boolean} */ bite = false) {
  const base = APPLE[Math.floor(hash01(x, z, seed) * APPLE.length) % APPLE.length];
  dome(s, { x, y: r * 0.72, z, rx: r, ry: r * 0.9, rz: r, cols: 8, rows: 4, bottom: 0.7, wob: 0.05, seed, tint: (i, j, p, v) => { const cx = (i / 8) * TAU; return bite && v < 0.55 && Math.cos(cx - 0.8) > 0.35 ? mix(0xefe3b0, 0xdcc88a, v) : dim(blend(mix(base, 0xd4a83a, 0.2 * Math.abs(Math.sin(cx * 0.5))), mix(0x6a3a1c, 0x6a3a1c, 0), j === 0 ? 0.35 : 0), 0.92 + 0.08 * (1 - v) - (p[1] < 0.02 ? 0.1 : 0)); } });
  tube(s, { pts: [[x, r * 1.6, z], [x + 0.004, r * 1.78, z + 0.004]], rad: [0.006, 0.005], cols: 4, seed: seed + 1, tint: () => mix(0x5a3a22, 0x5a3a22, 0) });
}
/** An acorn: a tan nut in a rough brown cap, lying on its side. */
function acorn(/** @type {Sink} */ s, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ seed) {
  dome(s, { x, y: 0.02, z, rx: 0.018, ry: 0.03, rz: 0.018, pole: 'x', yaw, cols: 6, rows: 3, bottom: 1, seed, tint: (_i, j) => mix(ACORN, 0x8f6a34, j * 0.25) });
  dome(s, { x: x + Math.cos(yaw) * 0.02, y: 0.02, z: z - Math.sin(yaw) * 0.02, rx: 0.014, ry: 0.02, rz: 0.021, pole: 'x', yaw, cols: 6, rows: 2, bottom: 0.2, seed: seed + 1, tint: (i, j) => dim(mix(CUP, 0x5a4026, 0.3), 0.9 + 0.1 * hash01(i, j, seed)) });
}

// ---- the three corners ----------------------------------------------------------------------------------------------------------------------
/** A fallen oak limb: 3 m long, thicker at the root end, mossy on top and at the thick end (the moss is in its skin), a broken branch stub, four turkey-tail brackets on the side that faces the lane (local -z), two acorns. */
function drawLog(/** @type {Sink} */ s) {
  const R = [0.2, 0.19, 0.182, 0.175, 0.167, 0.16, 0.15, 0.138].map((r) => r * 1.12);
  const pts = /** @type {V3[]} */ (R.map((r, k) => [-1.5 + (k * 3) / 7, r - 0.045, 0.05 * Math.sin(k * 0.8)]));
  tube(s, {
    pts, rad: R, cols: 12, ridge: 0.06, seed: 11, wob: 0.03, endWob: 0.16, capStart: [WOOD_END, WOOD_HEART], capEnd: [WOOD_END, WOOD_HEART],
    tint: (i, j, _p, up) => {
      const bark = mix(BARK[0], BARK[1], 0.5 + 0.5 * wob(i, j, 4)), moss = mix(MOSS[0], MOSS[1], 0.5 + 0.5 * wob(i, j, 5));
      const m = clamp01((up - 0.3) / 0.6) * (0.9 - 0.45 * (j / 7)) + 0.22 * wob(i, j, 6);
      return dim(blend(bark, moss, m), (up < -0.2 ? 0.86 : 1) * (i % 2 ? 0.8 : 1));
    },
  });
  tube(s, { pts: [[-0.25, 0.1, -0.09], [-0.27, 0.19, -0.2], [-0.3, 0.28, -0.27]], rad: [0.05, 0.04, 0.03], cols: 6, seed: 12, wob: 0.1, tint: (i, j) => mix(BARK[2], BARK[1], 0.4 + 0.2 * j), capEnd: [WOOD_END, WOOD_HEART] });
  bracket(s, 0.55, 0.08, -0.2, 0.17, 21, Math.PI); bracket(s, 0.62, 0.17, -0.19, 0.14, 22, Math.PI); bracket(s, 0.5, 0.26, -0.16, 0.11, 23, Math.PI); bracket(s, -0.82, 0.14, -0.2, 0.08, 24, Math.PI);
  acorn(s, -0.3, -0.44, 0.7, 41); acorn(s, 0.1, -0.5, 2.2, 42);
}
/** An old oak stump (0.36 m, flared, a broken top), a snail on its rim, a bracket on its flank and a cluster of honey fungus at its foot, toward the lane (local +x). */
function drawStump(/** @type {Sink} */ s) {
  tube(s, {
    pts: [[0, -0.04, 0], [0, 0.06, 0], [0, 0.26, 0], [0, 0.42, 0]], rad: [0.54, 0.43, 0.38, 0.36], cols: 12, ridge: 0.04, seed: 61, wob: 0.03, endWob: 0.09, capEnd: [WOOD_END, WOOD_HEART], dy: (i, j) => (j === 3 ? 0.045 * hash01(i, 3, 62) + (i % 2 ? 0.02 : 0) : 0),
    tint: (i, j, _p, up) => dim(blend(mix(0x8f745c, 0x7d6450, 0.5 + 0.5 * wob(i, j, 63)), mix(MOSS[2], MOSS[0], 0.4), clamp01(0.85 - (0.9 * j) / 3 + 0.15 * wob(i, j, 64))), (up < -0.5 ? 0.88 : 1) * (i % 2 ? 0.9 : 1)),
  });
  bracket(s, 0.4, 0.24, 0.22, 0.1, 65, -0.6);
  const sx = 0.12, sz = 0.24, sy = 0.44; // the snail, on the top's rim, her horns toward the lane
  tube(s, { pts: [[sx - 0.055, sy - 0.003, sz], [sx - 0.02, sy + 0.01, sz], [sx + 0.025, sy + 0.013, sz], [sx + 0.058, sy + 0.022, sz]], rad: [0.006, 0.011, 0.0115, 0.0085], cols: 5, seed: 67, tint: (_i, j) => mix(0xcfc3a8, 0xe0d6bc, j / 3), capEnd: [0xcfc3a8, 0xbdb18f] });
  dome(s, { x: sx - 0.008, y: sy + 0.04, z: sz, rx: 0.03, ry: 0.016, rz: 0.03, pole: 'z', cols: 6, rows: 4, bottom: 1, seed: 68, tint: (_i, j) => (j % 2 ? mix(0x9b6a3c, 0x7c5230, 0.4) : mix(0xe3cfa0, 0xc9a56c, 0.3)) });
  [[0.6, 0.12, 0.115, 0.05], [0.68, 0.3, 0.08, 0.04], [0.52, 0.4, 0.1, 0.045], [0.74, 0.05, 0.06, 0.032], [0.64, 0.5, 0.07, 0.034]].forEach(([x, z, h, c], k) => toadstool(s, x, z, h, c, HONEY[k % 3], 70 + k));
}
/** A mossy fieldstone (moss painted over its top), three windfall apples against it on the side that faces the path (local -z), one bitten, two acorns and a pair of toadstools. */
function drawWindfall(/** @type {Sink} */ s) {
  dome(s, { x: 0, y: -0.06, z: 0, rx: 0.56, ry: 0.42, rz: 0.4, cols: 10, rows: 5, bottom: 0.02, wob: 0.12, seed: 51, tint: (i, j, _p, v) => dim(blend(mix(STONE[1], STONE[0], 0.5 + 0.5 * wob(i, j, 52)), mix(MOSS[1], MOSS[0], 0.5 + 0.5 * wob(i, j, 54)), (1.25 - v * 1.7) + 0.25 * wob(i, j, 53)), 0.86 + 0.14 * (1 - v)) });
  apple(s, -0.18, -0.52, 0.085, 91); apple(s, 0.1, -0.64, 0.08, 92, true); apple(s, 0.42, -0.5, 0.075, 93);
  acorn(s, -0.5, -0.4, 0.4, 94); acorn(s, 0.7, -0.3, 2.6, 95);
  toadstool(s, -0.6, 0.3, 0.1, 0.06, 0xa8683a, 96); toadstool(s, -0.72, 0.18, 0.065, 0.04, 0xa8683a, 97);
}
const DRAW = /** @type {Record<string, (s: Sink) => void>} */ ({ log: drawLog, stump: drawStump, windfall: drawWindfall });
/** The order the LOW setting keeps them in (the arrival's two first). */
const PRIORITY = ['log', 'stump', 'windfall'];

/** Each corner's triangles on HIGH, by id. */
export function cornerTriangles() {
  /** @type {Record<string, number>} */ const out = {};
  for (const c of HOLLOW_CORNERS) { const s = /** @type {Sink} */ ({ pos: [], col: [], idx: [], ox: c.x, oz: c.z, yaw: c.yaw }); DRAW[c.id](s); out[c.id] = s.idx.length / 3; }
  return out;
}
/** The corners drawn on a setting: all on HIGH, those that fit in half the triangles on LOW (the priority order), none on LITE. */
export function cornersFor(/** @type {'high' | 'low' | 'lite'} */ tier) {
  if (tier === 'lite') return [];
  if (tier === 'high') return HOLLOW_CORNERS.map((c) => c.id);
  const tris = cornerTriangles(), half = Object.values(tris).reduce((a, b) => a + b, 0) / 2, keep = /** @type {string[]} */ ([]);
  let sum = 0;
  for (const id of PRIORITY) if (sum + tris[id] <= half) { keep.push(id); sum += tris[id]; }
  if (!keep.length) keep.push(PRIORITY[0]); // never a hole: the first corner stays
  return HOLLOW_CORNERS.filter((c) => keep.includes(c.id)).map((c) => c.id);
}

/** @typedef {import('./natureplantbase.js').TierLike} TierLike */
/**
 * The corners as one group at the world's origin: one merged mesh of the shapes, and the kit's ferns (one more draw). `update(t, cat)` sways the ferns (the mesh holds still); reduced motion holds the ferns' still frame.
 * @param {{ tier?: TierLike, reducedMotion?: boolean }} o
 */
export function makeHollowCorners(o) {
  const tier = /** @type {'high' | 'low' | 'lite'} */ (!o.tier ? 'high' : typeof o.tier === 'string' ? (o.tier === 'lite' || o.tier === 'low' ? o.tier : 'high') : o.tier.bare || (o.tier.rung ?? 0) >= 5 ? 'lite' : o.tier.name === 'low' || (o.tier.rung ?? 0) >= 3 ? 'low' : 'high');
  const group = new THREE.Group();
  group.name = 'hollow:corners';
  const ids = cornersFor(tier);
  if (!ids.length) return { object: group, update() {}, dispose() { group.removeFromParent(); }, stats: { triangles: 0, draws: 0, corners: 0, ferns: 0 } };
  const s = /** @type {Sink} */ ({ pos: [], col: [], idx: [], ox: 0, oz: 0, yaw: 0 });
  /** @type {FernSpot[]} */ const ferns = [];
  for (const c of HOLLOW_CORNERS) {
    if (!ids.includes(c.id)) continue;
    s.ox = c.x; s.oz = c.z; s.yaw = c.yaw;
    DRAW[c.id](s);
    ferns.push(...cornerFerns(c));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(s.col, 3));
  geo.setIndex(s.idx);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'hollow:corners-shapes';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true });
  group.add(mesh);
  const fern = makeFern({ placements: ferns.map((f, k) => ({ x: f.x, z: f.z, scale: f.scale, yaw: k * 2.4 })), frond: 0x6f8a36, seed: 5, tier, reducedMotion: !!o.reducedMotion });
  group.add(fern.object);
  let done = false;
  return {
    object: group,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { fern.update(t, cat); },
    dispose() { if (done) return; done = true; fern.dispose(); group.removeFromParent(); geo.dispose(); mat.dispose(); },
    stats: { triangles: s.idx.length / 3, draws: 2, corners: ids.length, ferns: ferns.length },
  };
}

/** Adds the corners to the place's life: the life's own update sways the ferns (on the life's own clock) and its dispose takes them away. @template {{ dispose: () => void }} T */
export function withCorners(/** @type {T & { group?: import('three').Object3D }} */ life, /** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx) {
  const corners = makeHollowCorners({ tier: /** @type {TierLike} */ (ctx.tier), reducedMotion: !!ctx.reducedMotion });
  (life.group ?? ctx.scene).add(corners.object); // in the life's group, so the life is still one child of the scene
  const base = /** @type {{ update?: (...a: unknown[]) => void }} */ (/** @type {unknown} */ (life));
  const upd = base.update;
  let clock = 0;
  const swayWith = (/** @type {unknown[]} */ ...a) => { clock += /** @type {number} */ (a[0]); upd?.apply(life, a); corners.update(clock, /** @type {{ x: number, z: number } | null} */ (a[2])); };
  if (upd) Object.assign(life, { update: swayWith });
  const done = life.dispose;
  life.dispose = () => { corners.dispose(); done.call(life); };
  return life;
}
