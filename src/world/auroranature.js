// =============================================================================
// AURORA ICE BAY, beauty pass "nature corners": three small natural scenes at the cat's height, close beside the arrival trail, each ONE composed group (a big thing, middle things, a few tiny
// ones) of the kind that truly lies under snow-laden spruce on a sub-arctic coast (Norway, Iceland): 1. a fallen spruce log, snow along its top, moss and grey lichen painted into its bark, red-belted
// bracket fungi (Fomitopsis) on the path side, a broken end and a cut end, three cones; 2. a squirrel's feeding stump: a snow-capped stump with a splintered spike, bracket fungi, and the heap of
// stripped cone scales a red squirrel leaves at its foot; 3. a lichen-crusted boulder with a snow cap, a cushion of crowberry (dark evergreen mats) with red lingonberries, and pebbles.
// ONE merged mesh, ONE draw call, no light, no collider (the pieces are low: the cat steps over a log; they lie off every trail), no clock: nothing moves, so reduced motion is the same picture.
// Seeded only (the plan's own numbers and hash01). LOW draws plainer shapes without the tiny finds (about half), LITE none. Every piece is sunk into the snow, so nothing hovers.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';

export const NC = Object.freeze({ maxTris: 2500, seed: 83 });

/** The three corners: where, which way the path side faces (yaw, radians), and a name. [x, z] in metres on the snow beside the arrival trail (the trail runs x = 0, 1.5 m each side). */
export const CORNERS = Object.freeze([
  Object.freeze({ id: 0, name: 'fallen log', x: -3.4, z: 18.6, yaw: Math.PI / 2 + 0.85, s: 1.3 }),
  Object.freeze({ id: 1, name: 'squirrel stump', x: 3.9, z: 19.1, yaw: -Math.PI / 2 + 0.3, s: 1.4 }),
  Object.freeze({ id: 2, name: 'lichen boulder', x: -3.3, z: 11.8, yaw: Math.PI / 2 - 0.2, s: 1.35 }),
]);

const _c = new THREE.Color();
const SNOW = 0xdce9f7;
const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => _c.setHex(a).lerp(new THREE.Color(b), Math.min(1, Math.max(0, t))).getHex();
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/** @typedef {{ pos: number[], col: number[], idx: number[] }} Bag */
/** @typedef {{ x: number, z: number, yaw: number, s: number, id: number }} Corner */

/** Finishes indexed arrays as a smooth-shaded, painted, non-indexed geometry. */
function finish(/** @type {Bag} */ b) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
  g.setIndex(b.idx);
  g.computeVertexNormals();
  const out = g.toNonIndexed();
  g.dispose();
  return out;
}

const pushColour = (/** @type {Bag} */ b, /** @type {number} */ hex) => { _c.setHex(hex); b.col.push(_c.r, _c.g, _c.b); };

/**
 * A tube from a to b: rings of `sides` points, radius and colour set by the caller (snow, moss and bark are painted into the one skin), with painted end caps.
 * @param {{ a: number[], b: number[], n: number, sides: number, sag?: number, radius: (u: number) => number, wob: (j: number, k: number, up: number) => number, colour: (u: number, k: number, up: number, j: number) => number, capA?: number[] | null, capB?: number[] | null }} o
 */
export function tube(o) {
  /** @type {Bag} */ const bag = { pos: [], col: [], idx: [] };
  const d = new THREE.Vector3(o.b[0] - o.a[0], o.b[1] - o.a[1], o.b[2] - o.a[2]).normalize();
  const U = new THREE.Vector3().crossVectors(d, Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize();
  const V = new THREE.Vector3().crossVectors(d, U);
  const centre = (/** @type {number} */ u) => [o.a[0] + (o.b[0] - o.a[0]) * u, o.a[1] + (o.b[1] - o.a[1]) * u - (o.sag ?? 0) * 4 * u * (1 - u), o.a[2] + (o.b[2] - o.a[2]) * u];
  for (let j = 0; j <= o.n; j++) {
    const u = j / o.n, c = centre(u);
    for (let k = 0; k < o.sides; k++) {
      const a = (k / o.sides) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      const dx = ca * U.x + sa * V.x, dy = ca * U.y + sa * V.y, dz = ca * U.z + sa * V.z;
      const r = o.radius(u) * o.wob(j, k, dy);
      bag.pos.push(c[0] + dx * r, c[1] + dy * r, c[2] + dz * r);
      pushColour(bag, o.colour(u, k, dy, j));
    }
  }
  const at = (/** @type {number} */ j, /** @type {number} */ k) => j * o.sides + (k % o.sides);
  for (let j = 0; j < o.n; j++) {
    for (let k = 0; k < o.sides; k++) {
      bag.idx.push(at(j, k), at(j, k + 1), at(j + 1, k), at(j, k + 1), at(j + 1, k + 1), at(j + 1, k));
    }
  }
  const parts = [finish(bag)];
  for (const [end, cols, sign] of /** @type {[number, number[] | null | undefined, number][]} */ ([[0, o.capA, -1], [1, o.capB, 1]])) {
    if (!cols) continue;
    // a cut face: rings of heartwood and sapwood (painted), a little recessed; `cols` runs from the rim to the middle
    /** @type {Bag} */ const cap = { pos: [], col: [], idx: [] };
    const c = centre(end), r0 = o.radius(end) * 0.94;
    cap.pos.push(c[0] - d.x * sign * 0.012, c[1] - d.y * sign * 0.012, c[2] - d.z * sign * 0.012);
    pushColour(cap, cols[cols.length - 1]);
    const base = 1;
    for (let q = 0; q < cols.length - 1; q++) {
      const f = 1 - q / (cols.length - 1) * 0.8;
      for (let k = 0; k < o.sides; k++) {
        const a = (k / o.sides) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        cap.pos.push(c[0] + (ca * U.x + sa * V.x) * r0 * f, c[1] + (ca * U.y + sa * V.y) * r0 * f, c[2] + (ca * U.z + sa * V.z) * r0 * f);
        pushColour(cap, cols[q]);
      }
    }
    const rows = cols.length - 1;
    for (let k = 0; k < o.sides; k++) {
      const k1 = (k + 1) % o.sides, f = (/** @type {number} */ q, /** @type {number} */ kk) => base + q * o.sides + kk;
      for (let q = 0; q < rows - 1; q++) {
        const p = [f(q, k), f(q, k1), f(q + 1, k), f(q, k1), f(q + 1, k1), f(q + 1, k)];
        cap.idx.push(...(sign > 0 ? p : [p[0], p[2], p[1], p[3], p[5], p[4]]));
      }
      const t = [f(rows - 1, k), f(rows - 1, k1), 0];
      cap.idx.push(...(sign > 0 ? [t[2], t[0], t[1]] : [t[2], t[1], t[0]]));
    }
    parts.push(finish(cap));
  }
  return parts.length > 1 ? mergeGeometries(parts) : parts[0];
}

/**
 * A faceted rounded lump (rock, snow cap, cone scale, berry): a low icosahedron pushed about by the hash of each direction, sunk by the caller's y.
 * @param {{ x: number, y: number, z: number, rx: number, ry: number, rz: number, yaw?: number, detail?: number, rough?: number, salt: number, colour: (nx: number, ny: number, nz: number, h: number) => number }} o
 */
export function lump(o) {
  const g = new THREE.IcosahedronGeometry(1, o.detail ?? 1);
  const pos = g.attributes.position, col = [];
  const cs = Math.cos(o.yaw ?? 0), sn = Math.sin(o.yaw ?? 0);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), h = hash01(x * 31.7 + y * 7.1, z * 13.3, o.salt);
    const r = 1 + (o.rough ?? 0.18) * (h - 0.5), px = x * o.rx * r, pz = z * o.rz * r;
    pos.setXYZ(i, o.x + px * cs + pz * sn, o.y + y * o.ry * r, o.z - px * sn + pz * cs);
    _c.setHex(o.colour(x, y, z, h));
    col.push(_c.r, _c.g, _c.b);
  }
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const flat = g.index ? g.toNonIndexed() : g;
  flat.computeVertexNormals();
  return flat;
}

/**
 * A bracket fungus: a half-disc shelf that grows out of a trunk (its back edge is at the origin, it reaches along local +z), dark brown on top with a red-orange belt, a pale rim and a cream underside.
 * @param {{ x: number, y: number, z: number, yaw: number, R: number, salt: number }} o
 */
export function shelf(o) {
  const N = 8, drop = o.R * 0.2, /** @type {number[]} */ pos = [], /** @type {number[]} */ col = [], /** @type {number[]} */ idx = [];
  const top = (/** @type {number} */ th, /** @type {number} */ f, /** @type {number} */ dy) => [Math.sin(th) * o.R * f, dy, Math.cos(th) * o.R * f];
  const add = (/** @type {number[]} */ p, /** @type {number} */ hex) => { pos.push(...p); pushColour({ pos, col, idx }, hex); return pos.length / 3 - 1; };
  const back = add([0, o.R * 0.16, -0.02], 0x3e2a20), under = add([0, -0.005, -0.02], 0xe6d8b4);
  const ring = [], belt = [], lip = [], low = [];
  for (let i = 0; i <= N; i++) {
    const th = -Math.PI / 2 + (i / N) * Math.PI, w = 0.9 + 0.2 * hash01(i, o.salt, 5);
    ring.push(add(top(th, 0.55 * w, o.R * 0.08), 0x4a3024));
    belt.push(add(top(th, 0.88 * w, -drop * 0.35), 0xb5502a));
    lip.push(add(top(th, w, -drop), 0xe4cf9e));
    low.push(add(top(th, 0.86 * w, -drop * 0.9), 0xdccaa0));
  }
  for (let i = 0; i < N; i++) {
    idx.push(back, ring[i], ring[i + 1], ring[i], belt[i], ring[i + 1], ring[i + 1], belt[i], belt[i + 1], belt[i], lip[i], belt[i + 1], belt[i + 1], lip[i], lip[i + 1]);
    idx.push(under, low[i + 1], low[i], low[i], low[i + 1], lip[i], lip[i + 1], lip[i], low[i + 1]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const out = g.toNonIndexed();
  g.dispose();
  out.rotateY(o.yaw);
  out.translate(o.x, o.y, o.z);
  return out;
}

const BARK = Object.freeze([0x80705c, 0x6a5946]);
const MOSS = 0x587a3e, LICHEN = 0xa9b79b;

/** One piece placed: rotated about its own origin by the corner's yaw, then moved to the corner. */
const placed = (/** @type {THREE.BufferGeometry} */ g, /** @type {{ x: number, z: number, yaw: number, s: number }} */ c) => { g.scale(c.s, c.s, c.s); g.rotateY(c.yaw); g.translate(c.x, 0, c.z); return g; };

/** Corner 0: the fallen spruce log (local +x along the log, +z toward the path). */
function logCorner(/** @type {boolean} */ low, /** @type {Corner} */ c) {
  const s = NC.seed, r0 = 0.21, L = 1.5, yc = 0.17;
  const out = [];
  const bark = (/** @type {number} */ u, /** @type {number} */ k, /** @type {number} */ up, /** @type {number} */ j) => {
    const sn = smooth(0.52 + 0.2 * hash01(j, 1, s), 0.86, up) * (u > 0.93 ? 0.2 : 1), base = BARK[k % 2];
    const mossy = smooth(0.0, 0.5, up) * smooth(0.45, 0.62, hash01(j * 0.5 + k, 2, s) + (u < 0.45 ? 0.18 : -0.1)); // moss on the sheltered shoulder, more at the root end
    const lich = hash01(k, j, s + 9) > 0.8 ? 0.55 : 0;
    return mix(mix(mix(base, MOSS, mossy), LICHEN, lich * smooth(-0.2, 0.2, up)), SNOW, sn);
  };
  out.push(placed(tube({
    a: [-L, yc, 0], b: [L, yc + 0.03, 0.05], n: low ? 6 : 11, sides: low ? 8 : 12, sag: 0.015,
    radius: (u) => r0 * (1.12 - 0.3 * u),
    wob: (j, k, up) => (1 + (k % 2 ? 0.05 : -0.04) + 0.05 * (hash01(j, k, s) - 0.5)) * (1 + 0.11 * smooth(0.5, 0.9, up)),
    colour: bark, capA: [0xb99a6b, 0xd6bb8a, 0xe6d0a2], capB: [0x6a5a48, 0xa48a62, 0xc9ad80],
  }), c));
  // a stub branch on the far side and a broken twig toward the path
  out.push(placed(tube({ a: [-0.2, yc + 0.06, -0.18], b: [-0.27, yc + 0.2, -0.34], n: 2, sides: 6, radius: (u) => 0.06 * (1 - u * 0.45), wob: () => 1, colour: (u, k, up) => mix(0x3b2d24, SNOW, smooth(0.5, 0.9, up) * 0.8), capB: [0xc8aa78, 0xe0c898] }), c));
  // red-belted bracket fungi on the path side, growing from the trunk's sheltered flank
  const fungi = low ? [[0.35, 0.1, 0.0, 0.15], [-0.45, 0.2, 0.16, 0.12]] : [[0.35, 0.1, 0.0, 0.15], [0.32, 0.2, 0.14, 0.12], [-0.45, 0.2, 0.16, 0.12], [-0.5, 0.12, -0.02, 0.1], [0.6, 0.15, 0.1, 0.1]];
  fungi.forEach(([x, y, , R], i) => {
    const ph = Math.asin(Math.min(0.95, Math.max(-0.5, (y - yc) / r0)));
    out.push(placed(shelf({ x, y: yc + r0 * 0.96 * Math.sin(ph) * 0.9, z: r0 * 0.98 * Math.cos(ph) - 0.015, yaw: (hash01(i, 3, s) - 0.5) * 0.5, R, salt: s + i }), c));
  });
  if (!low) {
    // tiny finds: three cones on the snow at the foot, one with its scales opened
    for (let i = 0; i < 3; i++) {
      out.push(placed(lump({ x: -0.7 + i * 0.5 + hash01(i, 4, s) * 0.2, y: 0.015, z: 0.38 + hash01(i, 5, s) * 0.3, rx: 0.075, ry: 0.032, rz: 0.032, yaw: hash01(i, 6, s) * 3, detail: 0, rough: 0.25, salt: s + 20 + i, colour: (nx, ny) => mix(0x74502f, 0x4c3320, ny < 0 ? 1 : 0.2) }), c));
    }
  }
  return out;
}

/** Corner 1: the squirrel's feeding stump with its midden of cone scales. */
function stumpCorner(/** @type {boolean} */ low, /** @type {Corner} */ c) {
  const s = NC.seed + 11, h = 0.5;
  const out = [];
  const wood = (/** @type {number} */ u, /** @type {number} */ k, /** @type {number} */ up, /** @type {number} */ j) => mix(mix(BARK[k % 2], MOSS, smooth(0.5, 0.8, hash01(k * 0.7, j, s)) * smooth(0.3, 0.0, u) * 0.9), 0x8d7458, smooth(0.2, 0.0, hash01(j, k, s + 2) - 0.1) * 0.2);
  out.push(placed(tube({
    a: [0, -0.04, 0], b: [0, h, 0], n: low ? 4 : 7, sides: low ? 8 : 12,
    radius: (u) => 0.27 * (1.28 - 0.42 * Math.min(1, u * 3.2)) * (u > 0.85 ? 0.96 : 1),
    wob: (j, k) => 1 + (k % 2 ? 0.07 : -0.05) + 0.1 * (hash01(j, k, s) - 0.5) + (j === 0 ? 0.12 * hash01(k, 1, s) : 0),
    colour: wood, capB: null, capA: null,
  }), c));
  // the snow cap, a soft dome that overhangs the rim a little
  out.push(placed(lump({ x: 0, y: h - 0.02, z: 0, rx: 0.3, ry: 0.1, rz: 0.3, detail: 1, rough: 0.12, salt: s + 5, colour: (nx, ny) => mix(SNOW, 0xbfd3e8, ny < 0.2 ? 0.6 : 0) }), c));
  // the splintered spike of the old break, bare wood, standing at the back
  out.push(placed(tube({
    a: [-0.12, h - 0.06, -0.16], b: [-0.1, h + 0.34, -0.18], n: 3, sides: 6, radius: (u) => 0.1 * (1 - 0.82 * u),
    wob: (j, k) => 1 + 0.15 * (hash01(j, k, s + 7) - 0.5), colour: (u, k, up) => mix(mix(0x9c8465, 0x6f5a45, hash01(k, 9, s)), SNOW, smooth(0.6, 0.95, up) * 0.9), capB: null,
  }), c));
  const fungi = low ? [[-0.1, 0.24]] : [[0.18, 0.2], [-0.12, 0.3], [0.05, 0.12]];
  fungi.forEach(([a, y], i) => {
    const R = 0.14 - i * 0.015;
    out.push(placed(shelf({ x: Math.sin(a) * 0.255, y, z: Math.cos(a) * 0.255 - 0.01, yaw: a + (hash01(i, 8, s) - 0.5) * 0.3, R, salt: s + i }), c));
  });
  if (!low) {
    // the midden: stripped cone scales in a drift on the path side, a few whole cones and gnawed cores among them
    for (let i = 0; i < 9; i++) {
      const a = (hash01(i, 11, s) - 0.5) * 2.4, d = 0.35 + hash01(i, 12, s) * 0.4;
      out.push(placed(lump({ x: Math.sin(a) * d, y: 0.012, z: Math.cos(a) * d, rx: 0.07 + 0.045 * hash01(i, 13, s), ry: 0.03, rz: 0.055 + 0.035 * hash01(i, 14, s), yaw: hash01(i, 15, s) * 3, detail: 0, rough: 0.4, salt: s + 30 + i, colour: (nx, ny, nz, hh) => mix(0x8a6a44, 0x5a4128, hh) }), c));
    }
    for (let i = 0; i < 3; i++) {
      out.push(placed(lump({ x: 0.15 + i * 0.28, y: 0.02, z: 0.42 + 0.16 * (i % 2) + hash01(i, 2, s) * 0.2, rx: 0.07, ry: 0.03, rz: 0.03, yaw: i * 1.1, detail: 0, rough: 0.2, salt: s + 50 + i, colour: (nx, ny) => mix(0x6c4a2c, 0x3f2c1c, ny < 0 ? 1 : 0.1) }), c));
    }
  }
  return out;
}

/** Corner 2: the lichen boulder, its snow cap, a crowberry cushion with lingonberries and pebbles. */
function boulderCorner(/** @type {boolean} */ low, /** @type {Corner} */ c) {
  const s = NC.seed + 23;
  const out = [];
  const rock = (/** @type {number} */ nx, /** @type {number} */ ny, /** @type {number} */ nz, /** @type {number} */ hh) => {
    const lich = smooth(0.62, 0.8, hash01(nx * 9, nz * 9 + ny * 5, s)) * smooth(-0.3, 0.1, ny) * smooth(0.0, 0.5, nz); // orange crust on the path side
    const green = smooth(0.7, 0.85, hash01(nx * 5 + 3, nz * 5, s + 1)) * 0.6;
    return mix(mix(mix(0x8793a2, 0xaab4c0, hh), 0xd2962f, lich * 0.85), 0xa9b79b, green * (1 - lich));
  };
  const paint = (/** @type {number} */ nx, /** @type {number} */ ny, /** @type {number} */ nz, /** @type {number} */ hh) => {
    const sn = smooth(0.22 + 0.22 * hh, 0.55, ny);
    return mix(rock(nx, ny, nz, hh), SNOW, sn);
  };
  out.push(placed(lump({ x: 0, y: 0.2, z: 0, rx: 0.62, ry: 0.4, rz: 0.46, yaw: 0.5, detail: low ? 1 : 2, rough: 0.34, salt: s, colour: paint }), c));
  out.push(placed(lump({ x: -0.6, y: 0.08, z: 0.28, rx: 0.3, ry: 0.2, rz: 0.26, yaw: 1.2, detail: low ? 0 : 1, rough: 0.34, salt: s + 1, colour: paint }), c));
  // the crowberry cushion: dark evergreen mats hugging the boulder's foot on the path side, berries on top
  const mats = low ? 2 : 4;
  for (let i = 0; i < mats; i++) {
    out.push(placed(lump({ x: -0.25 + i * 0.36, y: 0.02, z: 0.5 + 0.1 * (i % 2), rx: 0.26, ry: 0.07, rz: 0.2, yaw: i, detail: low ? 0 : 1, rough: 0.3, salt: s + 10 + i, colour: (nx, ny, nz, hh) => mix(mix(0x2f4a35, 0x4b6a3c, hh), SNOW, smooth(0.5, 0.9, ny) * 0.55) }), c));
  }
  if (!low) {
    for (let i = 0; i < 12; i++) {
      const a = hash01(i, 21, s) * 6.28, d = 0.05 + 0.2 * hash01(i, 22, s), m = i % 4;
      out.push(placed(lump({ x: -0.25 + m * 0.36 + Math.cos(a) * d * 1.1, y: 0.085, z: 0.5 + 0.1 * (m % 2) + Math.sin(a) * d * 0.8, rx: 0.026, ry: 0.026, rz: 0.026, detail: 0, rough: 0.1, salt: s + 40 + i, colour: (nx, ny) => mix(0xa81e2a, 0xd24b3c, smooth(0.2, 0.9, ny)) }), c));
    }
    for (let i = 0; i < 5; i++) {
      out.push(placed(lump({ x: 0.55 + hash01(i, 31, s) * 0.5, y: 0.01, z: 0.4 + hash01(i, 32, s) * 0.4, rx: 0.05 + 0.03 * hash01(i, 33, s), ry: 0.035, rz: 0.045, yaw: i, detail: 0, rough: 0.3, salt: s + 60 + i, colour: (nx, ny, nz, hh) => mix(0x6a7480, 0x98a2ac, hh) }), c));
    }
  }
  return out;
}

/** The pieces a tier draws, per corner. */
export function cornerGeometries(/** @type {boolean} */ low) {
  const f = [logCorner, stumpCorner, boulderCorner];
  return CORNERS.map((c) => f[c.id](low, c));
}

/** Triangles of a tier's pieces. */
export const cornerTris = (/** @type {boolean} */ low) => cornerGeometries(low).flat().reduce((n, g) => n + g.attributes.position.count / 3, 0);

/** Adds the one merged mesh to the scene (none on the bare rung). Returns { mesh, tris, dispose() }. */
export function createNatureCorners(/** @type {{ scene: THREE.Scene, tier?: { bare?: boolean, rung?: number, name?: string } | null }} */ ctx) {
  const t = ctx.tier;
  if (t && (t.bare === true || (t.rung ?? 0) >= 7)) return { mesh: null, tris: 0, dispose() {} };
  const low = !!t && (t.name === 'low' || (t.rung ?? 0) >= 3);
  const parts = cornerGeometries(low).flat();
  const geo = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  const material = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'auroranature:corners';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true });
  ctx.scene.add(mesh);
  return {
    mesh,
    tris: geo.attributes.position.count / 3,
    dispose() { ctx.scene.remove(mesh); geo.dispose(); material.dispose(); },
  };
}
