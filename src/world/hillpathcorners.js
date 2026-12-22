// THE LONG HILL: NATURE CORNERS (beauty pass). Five small natural scenes at the cat's height, two or three metres off the path, each ONE composed group (a big thing, middle things, a few tiny finds):
//   1 a fallen cedar log with moss painted into its bark, three bracket fungi on the path side, a snapped branch, ferns at its ends, acorns and a cedar cone at its foot (in the arrival view, to the right)
//   2 a nest of straw with three eggs on a broken cedar stub with two side branches (beside the first bend)
//   3 a mossy cedar stump with a snail on its cut top, honey-fungus toadstools at its foot, buttress roots, a fern (in the arrival view, to the left)
//   4 a mossy granite boulder with two small stones, ferns at its foot and an acorn
//   5 a second, smaller fallen log with bracket fungi, a fern and acorns (beside the bench's climb)
// Why these: a Japanese hill of cedars, bamboo and old granite carries exactly this: sugi logs and stumps going green in the shade, turkey-tail brackets, honey fungus at stump feet, shield ferns, konara acorns, a bulbul's straw nest, a garden snail.
// The moss is vertex colour on the surface (the shaded +x +z side, the top of the log), never separate lumps; the ferns are the shared plant kit (makeFern, one draw call); the rest is ONE merged non-casting mesh. Every piece starts inside what it rests on.
// Nothing solid is added: no collider, no light, no perch, no word, no random draw (hash01 of the place), and nothing but the kit's ferns moves (its own wind; reduced motion holds the kit's still frame). LOW keeps every other corner
// (half), LITE (bare, rung 7 or more) none. Part of the lazy stage (hillpathstageb.js wraps the life slot with addCorners); nothing here runs at start-up.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as P from './hillpathplan.js';
import { terrainY } from './hillpathground.js';
import { hash01 } from './hashmath.js';
import { rockBarkLevel } from './hillpathrock.js';
import { makeFern } from './natureplant.js';
import { soup, tube, shelf, toadstool, mixc, smooth } from './hillpathcornerparts.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {{ id: string, kind: string, leg: number, t: number, side: 1 | -1, gap: number, spin: number, len: number, r: number, face?: number[] }} Spec */
/** @typedef {Spec & { x: number, z: number, ax: number, az: number, tx: number, tz: number, seed: number }} Corner */

export const cornersLevel = rockBarkLevel;

// Where each corner stands: on a leg of the climb (t along it), on the right (+1) or left (-1) of the way up, `gap` metres past the path's edge (the gate posts stand on the edge itself).
/** @type {Spec[]} */
export const SPECS = [
  { id: 'log-arrival', kind: 'log', leg: 0, t: 0.2, side: -1, gap: 2.3, spin: 0.4, len: 3.0, r: 0.36 },
  { id: 'nest-stub', kind: 'nest', leg: 0, t: 0.7, side: -1, gap: 2.3, spin: 0, len: 0, r: 0.1 },
  { id: 'boulder-ferns', kind: 'boulder', leg: 2, t: 0.3, side: 1, gap: 2.4, spin: 0.4, len: 0, r: 0.6 },
  { id: 'stump-arrival', kind: 'stump', leg: 0, t: 0.3, side: -1, gap: 2.6, spin: 0, len: 0, r: 0.5 },
  { id: 'log-bench', kind: 'log', leg: 3, t: 0.25, side: 1, gap: 2.2, spin: -0.5, len: 2.2, r: 0.28 },
];

/** The corners placed on the plan's path (a pure function of the plan). */
export function placed() {
  return SPECS.map((s, n) => {
    const [ax, az, bx, bz] = P.PATHS[0].segs[s.leg], L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
    const rx = -dz * s.side, rz = dx * s.side, off = P.PATHS[0].w / 2 + s.gap; // the unit sideways direction (away from the path) and the distance from its middle
    const x = Math.round((ax + (bx - ax) * s.t + rx * off) * 100) / 100, z = Math.round((az + (bz - az) * s.t + rz * off) * 100) / 100;
    const c = Math.cos(s.spin), sn = Math.sin(s.spin);
    return /** @type {Corner} */ ({ ...s, x, z, ax: dx * c - dz * sn, az: dx * sn + dz * c, tx: s.face ? s.face[0] / Math.hypot(s.face[0], s.face[1]) : -rx, tz: s.face ? s.face[1] / Math.hypot(s.face[0], s.face[1]) : -rz, seed: 11 + n * 17 }); // (ax, az) the long way, (tx, tz) toward the path
  });
}

/** The corners a level draws: HIGH all five, LOW the first and the fourth (the two in the arrival view), LITE none. */
export function cornersPlan(/** @type {string} */ level = 'high') {
  if (level === 'lite') return { level, corners: /** @type {Corner[]} */ ([]), ferns: /** @type {{ x: number, z: number, scale: number }[]} */ ([]) };
  const corners = placed().filter((_, i) => level === 'high' || i % 3 === 0);
  return { level, corners, ferns: corners.flatMap(fernsOf) };
}

const FERNS = /** @type {Record<string, (c: Corner) => [number, number, number][]>} */ ({ // [along, across, scale] in the corner's own frame (across: + toward the path)
  log: (c) => (c.len > 2.4 ? [[-c.len / 2 - 0.2, 0.15, 0.95], [c.len / 2 + 0.3, -0.1, 0.85]] : []),
  stump: () => [[0.1, -0.5, 0.9]],
  boulder: () => [],
});
function fernsOf(/** @type {Corner} */ c) {
  return (FERNS[c.kind]?.(c) ?? []).map(([a, b, scale]) => ({ x: Math.round((c.x + c.ax * a + c.tx * b) * 100) / 100, z: Math.round((c.z + c.az * a + c.tz * b) * 100) / 100, scale }));
}

// ---- the colours (a cedar hill: red-grey bark, bright damp moss, grey granite) ---------------------------------------------------------------------------------------------------
const BARK_A = 0x6e4a38, BARK_B = 0x4a3226, MOSS_D = 0x335e26, MOSS_L = 0x56812f, GRANITE_A = 0x8f918a, GRANITE_B = 0x72746f;
/** The ground height under (x, z). */
const gy = (/** @type {number} */ x, /** @type {number} */ z) => terrainY(x, z);
const V = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => new THREE.Vector3(x, y, z);
/** The same dimming in red, green and blue (a shaded side keeps its own colour). */
const dim = (/** @type {THREE.Color} */ c, /** @type {number} */ f) => c.multiplyScalar(f);
/** Moss weight on a surface: more on the up-facing and the shaded side, more at the foot, with soft noise so no edge is a line. `up` is the surface's upward turn (-1..1), `shade` the turn from the sun (-1..1). */
const mossAt = (/** @type {number} */ up, /** @type {number} */ shade, /** @type {number} */ low, /** @type {number} */ noise) => smooth(0.0, 0.62, 0.55 * up + 0.35 * shade + low + (noise - 0.5) * 0.7);
/** A vertical object's turn from the sun (the sun is north-west, so shade is +x +z): th maps to world (sin th, -cos th) on an upright tube. */
const shadeOf = (/** @type {number} */ th) => (Math.sin(th) - Math.cos(th)) * 0.7071;

/** A log's end: bark rim, pale sapwood, brown heartwood, a weathered grey. */
const cutFace = (/** @type {number} */ seed) => (/** @type {number} */ f, /** @type {number} */ k) => (f > 0.9 ? dim(new THREE.Color(0x5a4a3c), 0.95 + hash01(k, seed, 2) * 0.1) : f > 0.4 ? mixc(0xbca57f, 0x9a8e78, hash01(k, seed, 3)) : new THREE.Color(0x8a6844));

/** A mossy bark paint for a lying trunk: the moss is the up-facing and shaded surface, colour only. */
function lyingPaint(/** @type {number} */ seed) {
  return (/** @type {import('./hillpathcornerparts.js').Q} */ q) => {
    const n = hash01(q.i * 1.31 + seed, q.k * 0.77, 2), m = mossAt(q.ny, 0, 0, n) * 0.96;
    const bark = mixc(BARK_A, BARK_B, hash01(q.k * 1.9, q.i * 0.6 + seed, 4));
    const moss = mixc(MOSS_D, MOSS_L, hash01(q.i * 0.9, q.k * 1.7 + seed, 5));
    const c = mixc(bark, moss, m);
    return q.ny < -0.35 ? dim(c, 0.78) : c;
  };
}
const lyingBulge = (/** @type {number} */ seed) => (/** @type {import('./hillpathcornerparts.js').Q} */ q) => 1 + 0.1 * mossAt(q.ny, 0, 0, hash01(q.i * 1.31 + seed, q.k * 0.77, 2));
/** Mossy bark paint for an upright trunk or boulder, moss on the shaded side and low down. */
function standingPaint(/** @type {number} */ seed, /** @type {number} */ bark0, /** @type {number} */ bark1, /** @type {number} */ amount) {
  return (/** @type {import('./hillpathcornerparts.js').Q} */ q) => {
    const m = mossAt(0.2 * (1 - q.t), shadeOf(q.th), (1 - q.t) * 0.3, hash01(q.i * 1.7 + seed, q.k * 1.1, 6)) * amount;
    const c = mixc(mixc(bark0, bark1, hash01(q.k * 1.3, q.i + seed, 7)), mixc(MOSS_D, MOSS_L, hash01(q.k, q.i * 0.7 + seed, 8)), m);
    return q.t < 0.12 ? dim(c, 0.82) : c;
  };
}
const standingBulge = (/** @type {number} */ seed, /** @type {number} */ amount) => (/** @type {import('./hillpathcornerparts.js').Q} */ q) => 1 + 0.09 * amount * mossAt(0.2 * (1 - q.t), shadeOf(q.th), (1 - q.t) * 0.3, hash01(q.i * 1.7 + seed, q.k * 1.1, 6));

/** @typedef {ReturnType<typeof soup>} Soup */

// ---- the small finds ------------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** An acorn lying on the ground: cap, then nut to a dark tip, half sunk. */
function acorn(/** @type {Soup} */ S, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw) {
  const dx = Math.cos(yaw), dz = Math.sin(yaw), y = gy(x, z) + 0.011;
  const pts = [0, 0.014, 0.04].map((u) => V(x + dx * u, y, z + dz * u));
  tube(S, pts, [0.014, 0.0165, 0.003], 5, (q) => (q.i < 1 ? mixc(0x6c5a3c, 0x5a4a30, hash01(q.k, x, 1)) : mixc(0xa87438, 0x6f4a22, q.t)), { plain: true, capB: () => new THREE.Color(0x4a3320) });
}
function pebble(/** @type {Soup} */ S, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ seed) {
  const y = gy(x, z);
  tube(S, [V(x, y - r * 0.4, z), V(x, y + r * 0.2, z), V(x, y + r * 0.62, z)], [r * 1.05, r, r * 0.45], 6, standingPaint(seed, GRANITE_A, GRANITE_B, 0.7), { rough: 0.16, seed, squash: 0.85, plain: true, capB: () => mixc(MOSS_L, MOSS_D, 0.4) });
}

// ---- the six kinds ------------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** A fallen log along (ax, az) with its fungi on the path side, a snapped branch on the far side and the finds at its foot. */
function logCorner(/** @type {Soup} */ S, /** @type {Corner} */ c) {
  const { len, r, seed } = c, n = len > 2.4 ? 7 : 5, pts = [], radii = [];
  const px = -c.az, pz = c.ax, sgn = px * c.tx + pz * c.tz < 0 ? -1 : 1, sx = px * sgn, sz = pz * sgn; // the horizontal way across the log, toward the path
  /** @type {(i: number) => number} */ const rad = (i) => r * (1.04 - 0.28 * (i / (n - 1)));
  for (let i = 0; i < n; i++) {
    const u = (i / (n - 1) - 0.5) * len, bend = 0.07 * Math.sin((Math.PI * i) / (n - 1));
    const x = c.x + c.ax * u + sx * bend, z = c.z + c.az * u + sz * bend;
    pts.push(V(x, gy(x, z) + rad(i) * 0.78, z));
    radii.push(rad(i));
  }
  tube(S, pts, radii, 9, lyingPaint(seed), { rough: 0.07, seed, bulge: lyingBulge(seed), capA: cutFace(seed), capB: cutFace(seed + 1) });
  for (const [f, hf, reach] of n > 5 ? [[0.3, 0.1, 0.2], [0.46, 0.34, 0.16], [0.62, 0.12, 0.24]] : [[0.3, 0.12, 0.19], [0.55, 0.3, 0.17]]) { // the brackets: one stack, tiered, on the side that faces the path
    const i = Math.round(f * (n - 1)), cen = pts[i], R = rad(i), h = hf * R, d = Math.sqrt(Math.max(0, R * R - h * h)) * 0.96;
    shelf(S, V(cen.x + sx * d, cen.y + h, cen.z + sz * d), V(sx, 0, sz), reach, seed + i);
  }
  const br = pts[2], R2 = rad(2), bx = -sx, bz = -sz; // a snapped branch stub on the far side, rising from inside the log
  tube(S, [V(br.x - sx * 0.0, br.y + R2 * 0.55, br.z), V(br.x + bx * 0.16, br.y + R2 * 0.55 + 0.17, br.z + bz * 0.16), V(br.x + bx * 0.3, br.y + R2 * 0.55 + 0.3, br.z + bz * 0.3)], [0.05, 0.04, 0.032], 6, lyingPaint(seed + 2), { rough: 0.06, plain: true, capB: cutFace(seed + 3) });
  const foot = pts[1];
  for (let a = 0; a < 1; a++) acorn(S, foot.x + sx * (R2 + 0.14 + a * 0.08) + c.ax * (a * 0.12 - 0.1), foot.z + sz * (R2 + 0.14 + a * 0.08) + c.az * (a * 0.12 - 0.1), 0.9 + a * 1.9 + seed);
}

/** A cut stump with its buttress roots, toadstools at its foot on the path side and a snail on the moss of its top. */
function stumpCorner(/** @type {Soup} */ S, /** @type {Corner} */ c) {
  const { x, z, r: R, seed } = c, g = gy(x, z), h = R * 1.7;
  const ys = [-0.08, h * 0.2, h * 0.62, h], rs = [1.45, 1.15, 0.97, 0.9];
  tube(S, ys.map((y) => V(x, g + y, z)), rs.map((k) => R * k), 9, standingPaint(seed, BARK_A, BARK_B, 1), {
    rough: 0.07, seed, bulge: standingBulge(seed, 1),
    capB: (f, k) => { const m = smooth(-0.35, 0.55, shadeOf((k / 9) * Math.PI * 2) + (f === 0 ? -0.3 : 0)) * 0.9; return mixc(f > 0.9 ? 0x5a4a3c : f > 0.4 ? 0xc9b28a : 0x9c7a50, mixc(MOSS_D, MOSS_L, hash01(k, seed, 9)), m); },
  });
  for (let k = 0; k < 2; k++) { // buttress roots running down into the ground from inside the flare
    const a = 0.5 + k * 2.1 + hash01(seed, k, 1) * 0.6, ca = Math.cos(a), sa = Math.sin(a);
    const p = (/** @type {number} */ d, /** @type {number} */ y) => V(x + ca * R * d, gy(x + ca * R * d, z + sa * R * d) + y, z + sa * R * d);
    tube(S, [p(0.85, 0.2), p(1.5, 0.07), p(2.2, -0.01)], [0.085, 0.055, 0.03], 5, standingPaint(seed + k, BARK_A, BARK_B, 1), { rough: 0.08, seed: seed + k });
  }
  const cx = c.tx, cz = c.tz, sx = -cz, sz = cx; // toward the path, and across
  const CAPS = [0xc79a4e, 0xb98a3e, 0xa9783a];
  for (let k = 0; k < 2; k++) {
    const d = R * (1.28 + hash01(seed, k, 11) * 0.3), s = (k - 1) * 0.13, px = x + cx * d + sx * s, pz = z + cz * d + sz * s;
    toadstool(S, V(px, gy(px, pz), pz), 0.11 + hash01(seed, k, 12) * 0.07, 0.05 + hash01(seed, k, 13) * 0.025, CAPS[k % 3], seed + k);
  }
  // the snail: shell standing on its body, on the top near the path side
  const hx = sx, hz = sz, bx0 = x + cx * R * 0.4, bz0 = z + cz * R * 0.4, ty = g + h + 0.006, K = 1.5; // K: the snail drawn a half larger than life, so a child sees it from the path
  tube(S, [V(bx0 - hx * 0.05 * K, ty + 0.004, bz0 - hz * 0.05 * K), V(bx0, ty + 0.012 * K, bz0), V(bx0 + hx * 0.05 * K, ty + 0.013 * K, bz0 + hz * 0.05 * K), V(bx0 + hx * 0.085 * K, ty + 0.026 * K, bz0 + hz * 0.085 * K)], [0.007 * K, 0.016 * K, 0.014 * K, 0.008 * K], 5,
    (q) => mixc(0xb7ab90, 0x948668, q.ny > 0.2 ? 0.7 : 0.1), { plain: true, capB: () => new THREE.Color(0x948668) });
  const whorl = (/** @type {number} */ f) => (f > 0.5 ? new THREE.Color(0xc9a56a) : new THREE.Color(0x7a5632));
  tube(S, [-0.02, 0, 0.02].map((u) => V(bx0 + cx * u * K - hx * 0.004, ty + 0.045 * K, bz0 + cz * u * K - hz * 0.004)), [0.03 * K, 0.04 * K, 0.03 * K], 8, (q) => mixc(0xc09a5f, 0x7a5632, 0.5 + 0.5 * Math.sin(q.th * 2)), { plain: true, capA: whorl, capB: whorl });
}

/** A broken stub with a fork of two side branches and a straw nest with three eggs across its top. */
function nestCorner(/** @type {Soup} */ S, /** @type {Corner} */ c) {
  const { x, z, seed } = c, g = gy(x, z), h = 0.8, K = 1.5; // K: the nest drawn a half larger than life, so a child sees it
  tube(S, [-0.07, 0.18, 0.5, h].map((y) => V(x, g + y, z)), [0.2, 0.15, 0.13, 0.145], 7, standingPaint(seed, BARK_A, BARK_B, 0.85), { rough: 0.07, seed, plain: true, capB: cutFace(seed) });
  for (const s of [-1, 1]) { // the two short side branches of the fork, from inside the stub
    tube(S, [V(x, g + 0.5, z), V(x + s * 0.28, g + 0.84, z + 0.05)], [0.05, 0.03], 6, standingPaint(seed + s, BARK_A, BARK_B, 0.8), { rough: 0.06, plain: true, capB: cutFace(seed + 2) });
  }
  const ny = g + h - 0.012; // the nest: a cup of straw, wall up and floor down
  const straw = (/** @type {import('./hillpathcornerparts.js').Q} */ q) => mixc(mixc(0x9a7a46, 0xc2a566, hash01(q.k, q.i, seed)), 0x6e5636, hash01(q.i, q.k * 1.3, seed + 1) * 0.5);
  tube(S, [0, 0.03, 0.062, 0.076, 0.045].map((dy) => V(x, ny + dy * K, z)), [0.045, 0.092, 0.118, 0.1, 0.06].map((r) => r * K), 8, straw, { rough: 0.12, seed, axis: V(0, 1, 0), plain: true, capA: () => new THREE.Color(0x7a6038), capB: () => new THREE.Color(0xb59a5c) });
  for (let e = 0; e < 3; e++) { // the eggs lie on the floor of the cup
    const a = 0.9 + e * 2.09, ex = x + Math.cos(a) * 0.04, ez = z + Math.sin(a) * 0.04, ey = ny + 0.074, yaw = a + 1.3;
    const ux = Math.cos(yaw), uz = Math.sin(yaw);
    tube(S, [-0.019, 0, 0.019].map((u) => V(ex + ux * u, ey + 0.016, ez + uz * u)), [0.017, 0.026, 0.017], 5, (q) => mixc(0xf1e6d8, 0xd9b8a4, q.i === 1 ? 0.25 : 0.05), { plain: true, capA: () => new THREE.Color(0xf1e6d8), capB: () => new THREE.Color(0xf1e6d8) });
  }
}

/** A big mossy granite boulder with a small stone and an acorn at its foot. */
function boulderCorner(/** @type {Soup} */ S, /** @type {Corner} */ c) {
  const { x, z, r: R, seed } = c, g = gy(x, z);
  const ys = [-0.12, 0.05, 0.26, 0.44, 0.54], rs = [0.95, 1.08, 1.0, 0.72, 0.3];
  tube(S, ys.map((y) => V(x, g + y, z)), rs.map((k) => R * k), 8, standingPaint(seed, GRANITE_A, GRANITE_B, 0.95), { rough: 0.13, seed, squash: 0.8, bulge: standingBulge(seed, 0.95), plain: true, capB: () => mixc(MOSS_L, MOSS_D, 0.35) });
  pebble(S, x + c.tx * (R + 0.2) + c.ax * 0.35, z + c.tz * (R + 0.2) + c.az * 0.35, 0.11, seed + 1);
  for (let a = 0; a < 1; a++) acorn(S, x + c.tx * (R + 0.15 + a * 0.1) - c.ax * (0.2 + a * 0.12), z + c.tz * (R + 0.15 + a * 0.1) - c.az * (0.2 + a * 0.12), 2 + a * 2 + seed);
}

const KINDS = /** @type {Record<string, (S: Soup, c: Corner) => void>} */ ({ log: logCorner, stump: stumpCorner, nest: nestCorner, boulder: boulderCorner });

/** The merged geometry of a plan's corners (one draw). */
export function cornersGeometry(/** @type {ReturnType<typeof cornersPlan>} */ plan) {
  const S = soup();
  for (const c of plan.corners) KINDS[c.kind](S, c);
  return S.geometry();
}

/** Adds the corners: one mesh and one kit fern draw on HIGH and LOW, nothing on LITE. Returns the life with its update and dispose wrapped. */
export function addCorners(/** @type {{ group: THREE.Group, update?: (dt: number, t: number, cat?: { x: number, z: number }) => void, dispose: () => void }} */ life, /** @type {{ reducedMotion?: boolean, tier?: Tier } | undefined} */ ctx) {
  const level = cornersLevel(ctx?.tier);
  const plan = cornersPlan(level);
  if (!life.group || !plan.corners.length) return life;
  const geo = cornersGeometry(plan);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.95 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'hillpath:corners';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  const still = !!ctx?.reducedMotion;
  const ferns = makeFern({ placements: plan.ferns.map((f) => ({ x: f.x, z: f.z, y: gy(f.x, f.z), scale: f.scale })), colours: [0x4e7a3c, 0x5c8a42, 0x45703a], seed: 23, tier: level, reducedMotion: still });
  ferns.object.name = 'hillpath:ferns';
  ferns.object.traverse((/** @type {THREE.Object3D} */ o) => { o.castShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); });
  life.group.add(mesh, ferns.object);
  let T = 0, done = false;
  ferns.update(0, undefined);
  return {
    ...life,
    corners: mesh,
    ferns,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      life.update?.(dt, t, cat);
      if (!still) T += Math.min(dt, 0.1);
      ferns.update(T, still ? undefined : cat);
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      life.group.remove(mesh, ferns.object);
      geo.dispose();
      mat.dispose();
      ferns.dispose();
    },
  };
}
