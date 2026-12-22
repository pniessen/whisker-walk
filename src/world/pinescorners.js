// The Pines beauty pass: NATURE CORNERS. Three small scenes close beside the first path, at the cat's height, each ONE composed group (one big thing, some middle things, a few tiny ones) of things that really lie
// together on the floor of a boreal pine wood with bogs: a fallen pine log with moss painted into its bark, rust-banded bracket fungi on the path side, bracken at its ends and cones; a mossy stump with a snail and a bolete;
// a mossy stone with fly agarics at its foot (they grow with pines), cones and a fern. One merged mesh of painted round shapes (smooth round logs, domes, no flat patches) plus the plant kit's ferns (one more draw).
// Seeded and fixed, no light, small colliders for the solid pieces (cornerColliders), nothing taller than 0.7 m (the log's top) except the ferns. Nothing moves (the ferns hold the kit's still frame), so reduced motion is the same picture. LOW keeps the corners that fit in half the
// triangles, LITE none. Built once, under local uuids, by pines.js. The shape code is the Granite Valley corners' (the same mesher).
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { makeFern } from './natureplantflora.js';

/** @typedef {[number, number, number]} V3 */
/** @typedef {{ pos: number[], col: number[], idx: number[], ox: number, oz: number, yaw: number, k: number }} Sink */
/** @typedef {{ x: number, z: number, yaw: number, k: number, ferns: readonly (readonly [number, number, number])[] }} CornerSpot */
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

const BARK = [0x5c4838, 0x70594a, 0x4a3a2e], MOSS = [0x5a823b, 0x6c9443, 0x4c7435], GRANITE = [0x8a867c, 0x969084, 0x7c7a76, 0x9e9788];
const CONE = 0x7a5a38, CONE_TIP = 0x9c7a4c, CREAM = 0xe6d9b4, WOOD_END = 0xa59378, WOOD_HEART = 0x8b765b;

/** The three corners: where (metres, world), which way their +x runs, and the ferns beside them (corner-local x, z, scale; the kit's size, never enlarged). Their local +z faces the walk camera at the arrival. */
export const PINES_CORNERS = /** @type {readonly (CornerSpot & { id: string })[]} */ (Object.freeze([
  Object.freeze({ id: 'log', x: -31.7, z: 38.6, yaw: 0.3, k: 1.35, ferns: Object.freeze([Object.freeze([-1.75, -0.35, 0.95]), Object.freeze([1.6, -0.5, 0.9])]) }), // west of the first path, broadside to the arrival view
  Object.freeze({ id: 'stump', x: -22.3, z: 40.4, yaw: -0.5, k: 1.4, ferns: Object.freeze([]) }), // east of the first path
  Object.freeze({ id: 'stone', x: -21.3, z: 35.4, yaw: -0.47, k: 1.6, ferns: Object.freeze([Object.freeze([0.25, -0.7, 0.9])]) }), // east of the path, by the fork
]));
/** Where each corner's ferns stand in the world. */
export function cornerFerns(/** @type {CornerSpot} */ c) {
  const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
  return c.ferns.map(([lx, lz, scale]) => /** @type {FernSpot} */ ({ x: c.x + (lx * cs + lz * sn) * c.k, z: c.z + (lz * cs - lx * sn) * c.k, scale }));
}

// ---- the little mesher: a ring-and-row grid gives every round thing ---------------------------------------------------------------------
/** One vertex, in the corner's local frame (x along its yaw, y up, z across). */
function put(/** @type {Sink} */ s, /** @type {V3} */ p, /** @type {V3} */ c) {
  const cs = Math.cos(s.yaw), sn = Math.sin(s.yaw);
  s.pos.push(s.ox + (p[0] * cs + p[2] * sn) * s.k, p[1] * s.k, s.oz + (p[2] * cs - p[0] * sn) * s.k);
  s.col.push(c[0], c[1], c[2]);
}
const same = (/** @type {Sink} */ s, /** @type {number} */ a, /** @type {number} */ b) => Math.abs(s.pos[a * 3] - s.pos[b * 3]) + Math.abs(s.pos[a * 3 + 1] - s.pos[b * 3 + 1]) + Math.abs(s.pos[a * 3 + 2] - s.pos[b * 3 + 2]) < 1e-6;
const tri = (/** @type {Sink} */ s, /** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => { if (!same(s, a, b) && !same(s, b, c) && !same(s, a, c)) s.idx.push(a, b, c); };
/** A wrapped grid (cols round, rows + 1 rings): `at(i, j)` is a point, `tint(i, j, p)` its colour. Winding is outward for rings that grow with u round +y and v downward. */
function grid(/** @type {Sink} */ s, /** @type {number} */ cols, /** @type {number} */ rows, /** @type {(i: number, j: number) => V3} */ at, /** @type {(i: number, j: number, p: V3) => V3} */ tint) {
  const base = s.pos.length / 3;
  for (let j = 0; j <= rows; j++) for (let i = 0; i < cols; i++) { const p = at(i, j); put(s, p, tint(i, j, p)); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = base + j * cols + i, b = base + j * cols + ((i + 1) % cols), c = a + cols, d = b + cols;
    tri(s, a, b, c); tri(s, b, d, c);
  }
}

/** @typedef {{ x: number, y: number, z: number, rx: number, ry: number, rz: number, yaw?: number, pole?: 'x' | 'y' | 'z', cols: number, rows: number, bottom?: number, wob?: number, ridge?: number, seed: number, tint: (i: number, j: number, p: V3, v: number) => V3 }} DomeOpts */
/** A dome or an ellipsoid: `ry` is its polar radius (the pole stands on `pole`, default up), `rx` and `rz` its round ones, `bottom` how far below its middle it goes (0 only the top half, 1 the whole). Its wobble is wrapped, its poles are one point. */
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
/** A sugar-pine cone lying on the ground (about 0.22 m long, its scales a ridge round it). */
function pineCone(/** @type {Sink} */ s, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ seed) {
  dome(s, { x, y: 0.034, z, rx: 0.05, ry: 0.12, rz: 0.048, pole: 'x', yaw, cols: 6, rows: 4, bottom: 1, ridge: 0.1, seed, tint: (i, j, _p, v) => dim(mix(CONE, CONE_TIP, Math.abs(v - 0.5) * 1.2 + 0.2 * (i % 2)), 1 - 0.18 * Math.abs(wob(i, j, seed))) });
}
/** A grey stone, half sunk: `r` its radius. Round, a little flattened, grey with a warm or a cool hint. */
function stone(/** @type {Sink} */ s, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ seed, /** @type {number} [yaw] */ yaw = 0) {
  const base = GRANITE[Math.floor(hash01(x, z, seed) * GRANITE.length) % GRANITE.length];
  dome(s, { x, y: -0.03, z, rx: r, ry: r * 0.72, rz: r * 0.85, yaw, cols: 6, rows: 3, bottom: 0.05, wob: 0.14, seed, tint: (i, j, _p, v) => dim(mix(base, 0xcfc8b8, 0.18 * (1 - v)), 0.9 + 0.1 * hash01(i, j, seed + 5)) });
}
/** A toadstool or a bolete: a pale stalk, a cap with a cream rim (its gills) and, for the red kind, cream flecks. */
function toadstool(/** @type {Sink} */ s, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ h, /** @type {number} */ capR, /** @type {boolean} */ red, /** @type {number} */ seed) {
  const sr = capR * 0.3, cap = red ? 0xb53a2c : 0x8a5a36;
  tube(s, { pts: [[x, -0.012, z], [x, h * 0.5, z], [x + capR * 0.05, h, z]], rad: [sr * 1.35, sr, sr * 0.85], cols: 5, seed, wob: 0.06, tint: (_i, j) => mix(CREAM, 0xcdbf9c, j * 0.4) });
  dome(s, { x: x + capR * 0.05, y: h - capR * 0.12, z, rx: capR, ry: capR * 0.62, rz: capR, cols: 7, rows: 3, bottom: 0.18, wob: 0.07, seed, tint: (i, j, _p, v) => (v > 0.8 ? mix(CREAM, 0xd5c8a4, 0.4) : red && j > 0 && hash01(i, j, seed + 2) > 0.72 ? mix(0xf0e8d2, 0xf0e8d2, 0) : dim(mix(cap, 0xc9683a, red ? 0 : 0.35 * (1 - v)), 1 - 0.1 * v)) });
}
/** A bracket fungus: a half-round shelf stuck out of a log's side, rust-banded on top, cream underneath. `side` is the log's near surface in z. */
function bracket(/** @type {Sink} */ s, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ seed) {
  dome(s, { x, y, z, rx: r, ry: r * 0.3, rz: r * 0.95, cols: 7, rows: 3, bottom: 0.4, wob: 0.06, seed, tint: (_i, _j, _p, v) => (v > 0.8 ? mix(CREAM, 0xcdbf9c, 0.5) : v > 0.5 ? mix(0xe3cfa0, 0xc98a4a, 0.35) : v > 0.2 ? mix(0xb06a30, 0x8f5224, 0.3) : mix(0x6e4423, 0x6e4423, 0)) });
}

// ---- the three corners ----------------------------------------------------------------------------------------------------------------------
/** A fallen pine: 3 m long, thicker at the root end, mossy on top and at the thick end, a broken branch stub, four rust-and-cream brackets on the side that faces the path, two cones */
function drawLog(/** @type {Sink} */ s) {
  const R = [0.19, 0.18, 0.172, 0.165, 0.157, 0.15, 0.14, 0.128].map((r) => r * 1.55);
  const pts = /** @type {V3[]} */ (R.map((r, k) => [-1.5 + (k * 3) / 7, r - 0.045, 0.05 * Math.sin(k * 0.8)]));
  tube(s, {
    pts, rad: R, cols: 10, ridge: 0.035, seed: 11, wob: 0.03, endWob: 0.16, capStart: [WOOD_END, WOOD_HEART], capEnd: [WOOD_END, WOOD_HEART],
    tint: (i, j, _p, up) => {
      const bark = mix(BARK[0], BARK[1], 0.5 + 0.5 * wob(i, j, 4)), moss = mix(MOSS[0], MOSS[1], 0.5 + 0.5 * wob(i, j, 5));
      const m = clamp01((up + 0.3) / 0.9) * (0.95 - 0.45 * (j / 7)) + 0.16 * wob(i, j, 6);
      return dim(blend(bark, moss, m), (up < -0.2 ? 0.86 : 1) * (i % 2 ? 0.88 : 1));
    },
  });
  tube(s, { pts: [[-0.25, 0.16, 0.12], [-0.27, 0.3, 0.27], [-0.3, 0.43, 0.38]], rad: [0.075, 0.06, 0.042], cols: 6, seed: 12, wob: 0.1, tint: (i, j) => mix(BARK[2], BARK[1], 0.4 + 0.2 * j), capEnd: [WOOD_END, WOOD_HEART] });
  bracket(s, 0.55, 0.12, 0.26, 0.16, 21); bracket(s, 0.6, 0.21, 0.25, 0.13, 22); bracket(s, 0.5, 0.3, 0.2, 0.1, 23); bracket(s, -0.82, 0.2, 0.27, 0.1, 24);
  pineCone(s, -0.35, 0.5, 0.7, 41); pineCone(s, 0.15, 0.62, 2.2, 42);
}
/** A mossy stone (moss painted over its top), two small stones, three fly agarics at its foot (they grow with pines) and two cones. */
function drawStone(/** @type {Sink} */ s) {
  dome(s, { x: 0, y: -0.05, z: 0, rx: 0.5, ry: 0.4, rz: 0.36, cols: 10, rows: 5, bottom: 0.02, wob: 0.12, seed: 51, tint: (i, j, _p, v) => dim(blend(mix(GRANITE[1], GRANITE[3], 0.5 + 0.5 * wob(i, j, 52)), mix(MOSS[1], MOSS[0], 0.5 + 0.5 * wob(i, j, 54)), (1.6 - v * 1.5) + 0.25 * wob(i, j, 53)), 0.86 + 0.14 * (1 - v)) });
  stone(s, 0.62, -0.25, 0.13, 56); stone(s, -0.62, 0.34, 0.09, 57);
  pineCone(s, 0.35, 0.55, 0.4, 58); pineCone(s, -0.1, 0.62, 2.6, 59);
  toadstool(s, -0.62, 0.62, 0.1, 0.07, true, 82); toadstool(s, -0.8, 0.48, 0.065, 0.045, true, 83); toadstool(s, -0.42, 0.78, 0.095, 0.085, true, 85);
}
/** A pine stump (0.33 m, flared, a broken top with a hollow middle), a snail on its rim and two boletes at its foot. */
function drawStump(/** @type {Sink} */ s) {
  tube(s, {
    pts: [[0, -0.04, 0], [0, 0.05, 0], [0, 0.2, 0], [0, 0.32, 0]], rad: [0.42, 0.33, 0.29, 0.28], cols: 14, ridge: 0.07, seed: 61, wob: 0.03, endWob: 0.09, capEnd: [0x8a7458, 0x6a5640], dy: (i, j) => (j === 3 ? 0.045 * hash01(i, 3, 62) + (i % 2 ? 0.02 : 0) : 0),
    tint: (i, j, _p, up) => dim(blend(mix(0x7a5c48, 0x6a4e3c, 0.5 + 0.5 * wob(i, j, 63)), mix(MOSS[2], MOSS[2], 0), clamp01(0.85 - (0.9 * j) / 3 + 0.15 * wob(i, j, 64))), (up < -0.5 ? 0.88 : 1) * (i % 2 ? 0.9 : 1)),
  });
  // the snail, on the top's rim, her horns toward the path (local -x)
  const sx = -0.05, sz = 0.2, sy = 0.33;
  tube(s, { pts: [[sx + 0.055, sy - 0.003, sz], [sx + 0.02, sy + 0.01, sz], [sx - 0.025, sy + 0.013, sz], [sx - 0.058, sy + 0.022, sz]], rad: [0.006, 0.011, 0.0115, 0.0085], cols: 5, seed: 67, tint: (_i, j) => mix(0xcfc3a8, 0xe0d6bc, j / 3), capEnd: [0xcfc3a8, 0xbdb18f] });
  dome(s, { x: sx + 0.008, y: sy + 0.04, z: sz, rx: 0.03, ry: 0.016, rz: 0.03, pole: 'z', cols: 6, rows: 4, bottom: 1, seed: 68, tint: (_i, j) => (j % 2 ? mix(0x9b6a3c, 0x7c5230, 0.4) : mix(0xe3cfa0, 0xc9a56c, 0.3)) });
  toadstool(s, -0.62, 0.55, 0.12, 0.07, false, 71);
}
const DRAW = /** @type {Record<string, (s: Sink) => void>} */ ({ log: drawLog, stone: drawStone, stump: drawStump });
/** The order the LOW setting keeps them in (the arrival's two first). */
const PRIORITY = ['log', 'stump', 'stone'];

/** Each corner's triangles on HIGH, by id. */
export function cornerTriangles() {
  /** @type {Record<string, number>} */ const out = {};
  for (const c of PINES_CORNERS) { const s = /** @type {Sink} */ ({ pos: [], col: [], idx: [], ox: c.x, oz: c.z, yaw: c.yaw, k: c.k }); DRAW[c.id](s); out[c.id] = s.idx.length / 3; }
  return out;
}
/** The corners drawn on a setting: all on HIGH, those that fit in half the triangles on LOW (the priority order), none on LITE. */
export function cornersFor(/** @type {'high' | 'low' | 'lite'} */ tier) {
  if (tier === 'lite') return [];
  if (tier === 'high') return PINES_CORNERS.map((c) => c.id);
  const tris = cornerTriangles(), half = Object.values(tris).reduce((a, b) => a + b, 0) / 2, keep = /** @type {string[]} */ ([]);
  let sum = 0;
  for (const id of PRIORITY) if (sum + tris[id] <= half) { keep.push(id); sum += tris[id]; }
  return PINES_CORNERS.filter((c) => keep.includes(c.id)).map((c) => c.id);
}

/** @typedef {import('./natureplantbase.js').TierLike} TierLike */
/** The setting a quality value means: 'high', 'low' or 'lite'. */
function tierOf(/** @type {TierLike | undefined} */ t) {
  return /** @type {'high' | 'low' | 'lite'} */ (!t ? 'high' : typeof t === 'string' ? (t === 'lite' || t === 'low' ? t : 'high') : t.bare || (t.rung ?? 0) >= 5 ? 'lite' : t.name === 'low' || (t.rung ?? 0) >= 3 ? 'low' : 'high');
}
/** Small colliders for the solid pieces (circles in metres, world): four along the log (0.6 m rounds that cover its width, brackets and both ends), one on the stone (the same corners the setting draws). The cat walks round them; each stands 2 m or more from a path. */
export function cornerColliders(/** @type {TierLike | undefined} */ quality) {
  const ids = cornersFor(tierOf(quality));
  /** @type {{ x: number, z: number, r: number }[]} */ const out = [];
  for (const c of PINES_CORNERS) {
    if (!ids.includes(c.id)) continue;
    const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
    /** @type {[number, number, number][]} */ const spots = c.id === 'log' ? [-1.15, -0.38, 0.38, 1.15].map((lx) => [lx, 0, 0.6]) : c.id === 'stump' ? [[0, 0, 0.5]] : [[0, 0, 0.6]];
    for (const [lx, lz, r] of spots) out.push({ x: c.x + (lx * cs + lz * sn) * c.k, z: c.z + (lz * cs - lx * sn) * c.k, r });
  }
  return out;
}
/**
 * The corners as one group at the world's origin: one merged mesh of the shapes, and the kit's ferns (one more draw). `update(t, cat)` sways the ferns (the mesh holds still); reduced motion holds the ferns' still frame.
 * @param {{ tier?: TierLike, reducedMotion?: boolean }} o
 */
export function makePinesCorners(o) {
  const tier = tierOf(o.tier);
  const group = new THREE.Group();
  group.name = 'pinesCorners';
  const ids = cornersFor(tier);
  if (!ids.length) return { object: group, update() {}, dispose() { group.removeFromParent(); }, stats: { triangles: 0, draws: 0, corners: 0, ferns: 0 } };
  const s = /** @type {Sink} */ ({ pos: [], col: [], idx: [], ox: 0, oz: 0, yaw: 0, k: 1 });
  /** @type {FernSpot[]} */ const ferns = [];
  for (const c of PINES_CORNERS) {
    if (!ids.includes(c.id)) continue;
    s.ox = c.x; s.oz = c.z; s.yaw = c.yaw; s.k = c.k;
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
  mesh.name = 'pinesCornersShapes';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true });
  group.add(mesh);
  const fern = makeFern({ placements: ferns.map((f, k) => ({ x: f.x, z: f.z, scale: f.scale, yaw: k * 2.4 })), seed: 5, tier, reducedMotion: !!o.reducedMotion });
  group.add(fern.object);
  let done = false;
  return {
    object: group,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { fern.update(t, cat); },
    dispose() { if (done) return; done = true; fern.dispose(); group.removeFromParent(); geo.dispose(); mat.dispose(); },
    stats: { triangles: s.idx.length / 3, draws: 2, corners: ids.length, ferns: ferns.length },
  };
}

/**
 * Adds the corners to the Pines' scene (the build calls it once, under local uuids). The ferns hold the kit's still frame: nothing here moves, so nothing needs the walk's clock.
 * @param {import('three').Scene} scene
 * @param {{ quality?: TierLike, reducedMotion?: boolean }} o
 */
export function addPinesCorners(scene, { quality, reducedMotion = false }) {
  const corners = makePinesCorners({ tier: quality, reducedMotion });
  scene.add(corners.object);
  return corners;
}
