// Rock Canyon: nature corners. Three small scenes at the cat's height, each close beside the walk, the way a wadi really has them (docs/nature-kit/): (1) a flood-thrown log lying in the damp
// by the spring, grey driftwood with moss PAINTED into its sunny side, a broken branch stub, bracket fungi on the walk side, three kit ferns (the maidenhair kind that grows at a desert seep)
// at its ends and back, a few pebbles and two carob pods; (2) a dead acacia snag at the north wall foot with a stick nest in its fork and three pale eggs; (3) flood wrack: a sandstone
// boulder in its own cream, orange and rust bands with a smaller one leaning on it, sticks jammed on its upstream side, pebbles and pods at its foot. One merged mesh (one draw call) plus
// the kit's ferns (one more): two draws, no light, no new collider (the log is paw-high, the snag a thin stem). Seeded (hash01 of each vertex's own place, never a random number, no clock);
// off the paths, the water and the colliders. LOW draws the big shapes and half of the small ones, a LITE tier none; the ferns hold one still frame under reduced motion. Part of the lazy
// stage (canyonlife.js owns it).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { makeFern } from './natureplant.js';
import * as P from './canyonplan.js';
import { hash01 } from './hashmath.js';

/** The corners as data: where each stands (a spot on the floor, 1.5 to 3 m off the walk), which way it lies. */
export const CORNERS = Object.freeze({
  log: Object.freeze({ x: -50.4, z: -3.4, yaw: -0.12, len: 2.6, r: 0.21 }), // on the north side near the arrival, a flood-thrown trunk at the wall foot's seep
  snag: Object.freeze({ x: -41.4, z: -4.6, yaw: 0.6 }), // north wall foot further east, past the calf's rock
  rocks: Object.freeze({ x: -31.2, z: -5.1, yaw: 0.4 }), // where the flood left its wrack, on the north side further in
  maxTris: 2500, fernSeed: 0x7e5, ferns: Object.freeze([[-1.05, -0.4, 1.05], [1.12, -0.36, 0.95], [0.1, -0.72, 0.8]]), // [along the log, off it (towards the wall), scale]
});
const FERN = 0x5f9a48;

/** @typedef {{ x: number, z: number }} V */
/** @typedef {(x: number, y: number, z: number, nx: number, ny: number, nz: number, face: number, c: THREE.Color) => void} Paint */

const gy = (/** @type {number} */ x, /** @type {number} */ z) => P.relief(x, z);
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const noise = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ s) => hash01(Math.round(x * 14) + s, Math.round(z * 14) - s, Math.round(y * 14) + s * 3);

/** Faceted and painted: flat normals from the faces, then each corner coloured by `paint` (its world place and normal). */
function finish(/** @type {THREE.BufferGeometry} */ geo, /** @type {Paint} */ paint, flat = false) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    c.set(0x808080);
    const j = flat ? i - (i % 3) : i, k = flat ? 3 : 1; // flat: one colour for the whole face, from its middle (hard bands, no blurred blends)
    let x = 0, y = 0, z = 0;
    for (let q = 0; q < k; q++) { x += p.getX(j + q); y += p.getY(j + q); z += p.getZ(j + q); }
    paint(x / k, y / k, z / k, n.getX(i), n.getY(i), n.getZ(i), Math.floor(i / 3), c);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** A tube along `rings` ([x, y, z, radius]), `sides` round, each corner pushed in or out by a hash of where it is (bark ridges), both ends closed with a fan. */
function tube(/** @type {number[][]} */ rings, /** @type {number} */ sides, /** @type {number} */ jit, /** @type {number} */ salt) {
  const pos = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  rings.forEach((r, i) => {
    const a = rings[Math.max(0, i - 1)], b = rings[Math.min(rings.length - 1, i + 1)];
    const t = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const u = new THREE.Vector3().crossVectors(t, Math.abs(t.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize(), v = new THREE.Vector3().crossVectors(t, u);
    for (let k = 0; k < sides; k++) {
      const an = (k / sides) * Math.PI * 2, rad = r[3] * (1 + jit * (hash01(i + salt, k, salt * 3) - 0.5) * 2);
      pos.push(r[0] + (u.x * Math.cos(an) + v.x * Math.sin(an)) * rad, r[1] + (u.y * Math.cos(an) + v.y * Math.sin(an)) * rad, r[2] + (u.z * Math.cos(an) + v.z * Math.sin(an)) * rad);
    }
  });
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < sides; k++) {
    const a = i * sides + k, b = i * sides + ((k + 1) % sides), c = a + sides, d = b + sides;
    idx.push(a, b, c, b, d, c);
  }
  for (const [ring, flip] of [[0, true], [rings.length - 1, false]]) {
    const r = rings[/** @type {number} */ (ring)], at = pos.length / 3;
    pos.push(r[0], r[1], r[2]);
    for (let k = 0; k < sides; k++) { const a = /** @type {number} */ (ring) * sides + k, b = /** @type {number} */ (ring) * sides + ((k + 1) % sides); idx.push(...(flip ? [at, a, b] : [at, b, a])); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

/** A lump (an icosahedron of `detail`) with its corners pushed by a hash of the corner, stretched, turned, set on the ground at (x, z) and sunk by `sink` of its height. */
function lump(/** @type {number} */ r, /** @type {number[]} */ stretch, /** @type {number} */ detail, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ salt, sink = 0.3, rough = 0.2) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    let k = seen.get(key);
    if (k === undefined) seen.set(key, (k = 1 - rough / 2 + rough * hash01(p.getX(i) * 9 + salt, p.getZ(i) * 9 - salt, Math.round(p.getY(i) * 9) + salt)));
    p.setXYZ(i, p.getX(i) * k * r * stretch[0], p.getY(i) * k * r * stretch[1], p.getZ(i) * k * r * stretch[2]);
  }
  g.rotateY(yaw);
  g.translate(x, gy(x, z) + r * stretch[1] * (1 - sink), z);
  return g;
}

const rot = (/** @type {number} */ yaw, /** @type {number} */ a, /** @type {number} */ b) => [a * Math.cos(yaw) + b * Math.sin(yaw), -a * Math.sin(yaw) + b * Math.cos(yaw)];
/** @param {number} yaw @param {V} c the corner's centre @param {number} a along @param {number} b across */
const at = (yaw, c, a, b) => { const [dx, dz] = rot(yaw, a, b); return { x: c.x + dx, z: c.z + dz }; };

/** Bleached driftwood, with moss painted on whatever faces the sky, darker where it meets the ground. */
/** @type {(salt: number, moss?: number) => Paint} */
const wood = (salt, moss = 0.8) => (x, y, z, nx, ny, nz, face, c) => {
  const grain = 0.88 + 0.24 * noise(x * 0.3, y, z * 0.3, salt), g = gy(x, z), low = smooth(0, 0.22, y - g);
  c.setHex(0x8b7c68).multiplyScalar(grain * (0.55 + 0.45 * low));
  const m = smooth(0.15, 0.55, ny) * moss * smooth(0.1, 0.5, noise(Math.floor(x * 3) / 3, y, Math.floor(z * 3) / 3, salt + 9) * 0.5 + 0.5 * hash01(face, salt, 4));
  if (m > 0) c.lerp(new THREE.Color(hash01(face, 7, salt) < 0.5 ? 0x6f8c3c : 0x88a24c).multiplyScalar(0.85 + 0.25 * low), Math.min(1, m * 1.8));
};

/** The log: twelve rings along its length, lying on the ground with the ends sunk, a stub of a broken branch, cut-end paler. */
function logParts() {
  const L = CORNERS.log, parts = /** @type {{ g: THREE.BufferGeometry, low: boolean }[]} */ ([]);
  const rings = [];
  for (let i = 0; i <= 11; i++) {
    const s = i / 11 - 0.5, p = at(L.yaw, L, s * L.len, 0), r = L.r * (1.1 - 0.35 * (s + 0.5)) * (1 + 0.04 * Math.sin(i * 2.1)), sag = 0.05 * Math.sin((s + 0.5) * Math.PI);
    rings.push([p.x, gy(p.x, p.z) + r * 0.78 - 0.05 + sag, p.z, r]);
  }
  const a = rings[0], z = rings[11];
  parts.push({ g: finish(tube(rings, 9, 0.07, 3), (x, y, zz, nx, ny, nz, f, c) => {
    wood(11)(x, y, zz, nx, ny, nz, f, c);
    const end = Math.hypot(x - a[0], zz - a[2]) < 0.04 || Math.hypot(x - z[0], zz - z[2]) < 0.04; // the two cut ends: pale wood, a darker heart
    if (end) c.setHex(0xcdb68e).lerp(new THREE.Color(0x9a7b52), 0.5 * noise(x, y, zz, 5));
  }), low: true });
  // a broken branch stub rising from the walk side, slightly crooked
  const s = at(L.yaw, L, 0.35, -0.1), top = at(L.yaw, L, 0.45, -0.38), y0 = gy(s.x, s.z) + 0.2;
  parts.push({ g: finish(tube([[s.x, y0, s.z, 0.055], [(s.x + top.x) / 2, y0 + 0.1, (s.z + top.z) / 2, 0.045], [top.x, y0 + 0.2, top.z, 0.035]], 6, 0.12, 8), (x, y, zz, nx, ny, nz, f, c) => { c.setHex(ny > 0.9 ? 0xcdb68e : 0x7a6c58).multiplyScalar(0.9 + 0.2 * hash01(f, 3, 3)); }), low: true });
  // bracket fungi on the walk side, three tiers, each a half-buried plate that is tan on top with a darker rim and pale underneath
  const logAxis = (/** @type {number} */ along, /** @type {number} */ dy) => { const p = at(L.yaw, L, along, 0), r = L.r * (1.1 - 0.35 * (along / L.len + 0.5)), side = Math.sqrt(Math.max(0.0004, r * r - dy * dy)); return { r, side, p }; };
  [[-0.2, 0.04, 0.2], [-0.08, 0.17, 0.15], [0.2, 0.08, 0.13]].forEach(([al, dy, rad], i) => {
    const { p, side } = logAxis(al, dy), bx = at(L.yaw, p, 0, side * 0.95), y = gy(p.x, p.z) + L.r * 0.78 - 0.05 + dy;
    const g = new THREE.CylinderGeometry(rad * 0.8, rad, 0.05, 9, 1);
    g.scale(1, 1, 0.72); g.rotateZ(0.16); g.rotateY(-L.yaw - Math.PI / 2 + (i - 1) * 0.25); g.translate(bx.x, y, bx.z);
    parts.push({ g: finish(g, (x, yy, zz, nx, ny, nz, f, c) => { const d = Math.hypot(x - bx.x, zz - bx.z) / rad; c.setHex(ny < -0.3 ? 0xf2e6c4 : 0xe3a23a).lerp(new THREE.Color(0xf4e2a0), smooth(0.7, 1, d) * (ny > -0.3 ? 1 : 0.3)).lerp(new THREE.Color(0xb86a22), (1 - smooth(0, 0.7, d)) * 0.35 * (ny > -0.3 ? 1 : 0)); }), low: i < 2 });
  });
  return parts;
}

/** Small round pebbles (and pods) near a spot: 20-triangle lumps in the damp's brown-greys. */
function pebbles(/** @type {number} */ x0, /** @type {number} */ z0, /** @type {[number, number, number][]} */ list, /** @type {number} */ salt, /** @type {number[]} */ palette) {
  return list.map(([dx, dz, r], i) => ({ g: finish(lump(r, [1.25, 0.65, 1], 0, x0 + dx, z0 + dz, i * 1.7, salt + i, 0.35, 0.3), (x, y, z, nx, ny, nz, f, c) => { c.setHex(palette[(i + f) % palette.length]).multiplyScalar((0.6 + 0.4 * smooth(0, 0.1, y - gy(x, z))) * (0.92 + 0.16 * hash01(f, i, salt))); }), low: i % 2 === 0 }));
}
/** A carob pod: a dark flat bean about 14 cm long, gently curved, lying down. */
function pod(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw) {
  const ring = [], y = gy(x, z);
  for (let i = 0; i <= 4; i++) { const s = i / 4 - 0.5, [dx, dz] = rot(yaw, s * 0.15, 0.025 * Math.cos(s * 3)); ring.push([x + dx, y + 0.012, z + dz, 0.014 * (1 - 0.5 * Math.abs(s * 2) ** 2)]); }
  return { g: finish(tube(ring, 4, 0.1, 17), (xx, yy, zz, nx, ny, nz, f, c) => { c.setHex(0x4f301c).multiplyScalar(ny > 0.3 ? 1.25 : 0.8).multiplyScalar(0.9 + 0.2 * hash01(f, 2, 2)); }), low: true };
}

/** The snag: a bleached trunk with a root flare, forking into two limbs; a stick nest between them holding three pale blue-green eggs. */
function snagParts() {
  const S = CORNERS.snag, parts = /** @type {{ g: THREE.BufferGeometry, low: boolean }[]} */ ([]), y0 = gy(S.x, S.z) - 0.04, lean = 0.05;
  /** @type {(s: number) => Paint} */
  const bleach = (s) => (x, y, z, nx, ny, nz, f, c) => { c.setHex(0x8f7656).multiplyScalar((0.5 + 0.5 * smooth(0, 0.3, y - gy(x, z))) * (0.62 + 0.7 * noise(x * 2, y * 0.3, z * 2, s))); if (ny > 0.92) c.setHex(0xcdb68e); };
  const trunk = [[0, 0.5, 0.2], [0.02, 0.25, 0.15], [0.04, 0.55, 0.125], [0.06, 0.8, 0.115], [0.07, 0.95, 0.11]].map(([dx, h, r]) => [S.x + dx, y0 + h, S.z + lean * h, r]);
  trunk[0] = [S.x, y0 - 0.02, S.z, 0.2]; // the flare, sunk
  parts.push({ g: finish(tube(trunk, 8, 0.2, 21), bleach(21), true), low: true });
  const tx = trunk[4][0], ty = trunk[4][1], tz = trunk[4][2];
  for (const [side, up] of [[-1, 0.62], [1, 0.5]]) { // the two limbs of the fork
    const rings = [];
    for (let i = 0; i <= 3; i++) { const t = (i + 0.0) / 3; rings.push([tx + side * 0.3 * t - 0.02 * t, ty + 0.85 * up * t, tz + 0.05 * side * t, 0.085 * (1 - 0.6 * t)]); }
    parts.push({ g: finish(tube(rings, 6, 0.2, 31 + side), bleach(31 + side), true), low: true });
  }
  parts.push({ g: finish(tube([[tx - 0.02, ty - 0.35, tz + 0.04, 0.05], [tx - 0.2, ty - 0.25, tz + 0.12, 0.034], [tx - 0.4, ty - 0.2, tz + 0.18, 0.022]], 5, 0.1, 41), bleach(41)), low: false }); // a broken side stub
  // the nest: a lathed bowl of woven sticks sitting in the fork, with a few stick ends poking out of its rim, and the eggs in it
  const nx0 = tx, nz0 = tz + 0.01, ny0 = ty + 0.12, R = 0.24;
  const prof = [[0.0, 0.0], [0.5, 0.015], [0.82, 0.07], [1, 0.14], [1.04, 0.2], [0.86, 0.19], [0.55, 0.12], [0.0, 0.08]].map(([a, b]) => new THREE.Vector2(a * R, b));
  const bowl = new THREE.LatheGeometry(prof, 9);
  const bp = bowl.attributes.position;
  for (let i = 0; i < bp.count; i++) { const k = 0.9 + 0.2 * hash01(Math.round(bp.getX(i) * 99), Math.round(bp.getZ(i) * 99), Math.round(bp.getY(i) * 99)); bp.setXYZ(i, bp.getX(i) * k + nx0, bp.getY(i) + ny0, bp.getZ(i) * k + nz0); }
  parts.push({ g: finish(bowl, (x, y, z, nx, ny, nz, f, c) => { c.setHex(hash01(f, 5, 5) < 0.5 ? 0x7d6140 : 0x5e4630).multiplyScalar(ny > 0.5 && Math.hypot(x - nx0, z - nz0) < R * 0.75 ? 0.62 : 1); }), low: true });
  for (let i = 0; i < 6; i++) {
    const a = i * 1.1 + 0.3, ex = nx0 + Math.cos(a) * R * 0.95, ez = nz0 + Math.sin(a) * R * 0.95, ey = ny0 + 0.2, len = 0.18 + 0.07 * hash01(i, 2, 6);
    parts.push({ g: finish(tube([[ex, ey, ez, 0.018], [ex + Math.cos(a) * len * 0.5, ey + 0.04, ez + Math.sin(a) * len * 0.5, 0.014], [ex + Math.cos(a + 0.2) * len, ey + 0.09 + 0.04 * (i % 2), ez + Math.sin(a + 0.2) * len, 0.009]], 4, 0.1, 50 + i), () => {}), low: i === 0 });
    const g = parts[parts.length - 1].g, col = g.attributes.color, tw = new THREE.Color(i % 2 ? 0x6e5236 : 0x7b6040); for (let k = 0; k < col.count; k++) col.setXYZ(k, tw.r, tw.g, tw.b);
  }
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.4, ex = nx0 + Math.cos(a) * 0.085, ez = nz0 + Math.sin(a) * 0.085;
    const e = new THREE.IcosahedronGeometry(0.055, 0); e.scale(1, 1.25, 1); e.rotateY(a); e.translate(ex, ny0 + 0.17, ez);
    parts.push({ g: finish(e, (x, y, z, nx, ny, nz, f, c) => { c.setHex(0xa9cbc2).multiplyScalar(0.9 + 0.2 * smooth(-0.6, 0.8, ny)); if (hash01(f, i, 8) < 0.22) c.setHex(0x7d9c8d); }), low: true });
  }
  return parts;
}

/** The wrack: a boulder in its own bands (cream, orange, rust) with a smaller one leaning on it, sticks jammed on the upstream side, pebbles and pods at the foot. */
function rockParts(/** @type {boolean} */ low) {
  const R = CORNERS.rocks, parts = /** @type {{ g: THREE.BufferGeometry, low: boolean }[]} */ ([]);
  /** @type {(top: number, s: number) => Paint} */
  const bands = (top, s) => (x, y, z, nx, ny, nz, f, c) => {
    const h = (y - gy(x, z)) / top, band = Math.floor(h * 3.4 + 0.3 * noise(x, 0, z, s) + 0.25 * Math.sin(x * 3 + z * 2)), cols = [0xdcc190, 0xc4813f, 0x9d5c36, 0xd0a468];
    c.setHex(cols[((band % 4) + 4) % 4]).multiplyScalar((0.6 + 0.4 * smooth(0, 0.2, y - gy(x, z))) * (0.88 + 0.24 * hash01(f, s, 1)) * (0.85 + 0.12 * ny));
  };
  parts.push({ g: finish(lump(0.8, [1.35, 0.8, 1], low ? 1 : 2, R.x, R.z, R.yaw, 61, 0.3, 0.3), bands(0.8, 61), true), low: true });
  const b = at(R.yaw, R, 0.8, 0.75);
  parts.push({ g: finish(lump(0.38, [1.2, 0.8, 1], 1, b.x, b.z, R.yaw + 1, 62, 0.3, 0.24), bands(0.38, 62), true), low: false });
  const c3 = at(R.yaw, R, -0.8, -0.6);
  parts.push({ g: finish(lump(0.14, [1.2, 0.8, 1], 0, c3.x, c3.z, 0.9, 63, 0.3, 0.3), bands(0.14, 63), true), low: false });
  for (let i = 0; i < 6; i++) { // sticks leaning on the boulder's upstream (west) face, each two crooked pieces
    const sx = R.x - 0.9 - 0.1 * hash01(i, 1, 9) - 0.12 * (i % 3), sz = R.z - 0.5 + 0.22 * i, y = gy(sx, sz), a = hash01(i, 3, 9) * 0.5 - 0.25, len = 0.45 + 0.25 * hash01(i, 5, 9);
    const g = finish(tube([[sx, y + 0.01, sz, 0.024], [sx + 0.18 * len + 0.02, y + 0.3 * len, sz + a * 0.2, 0.02], [sx + 0.45 * len, y + 0.55 * len + 0.02, sz + a * 0.4, 0.016], [sx + 0.62 * len, y + 0.9 * len, sz + a * 0.45 + 0.03, 0.01]], 4, 0.12, 70 + i), () => {});
    const col = g.attributes.color, tw = new THREE.Color(i % 2 ? 0x5a4430 : 0x6c5238); for (let k = 0; k < col.count; k++) col.setXYZ(k, tw.r, tw.g, tw.b);
    parts.push({ g, low: i < 2 });
  }
  parts.push(...pebbles(R.x, R.z, [[0.95, 0.72, 0.045], [1.1, 0.5, 0.032], [-0.15, 0.95, 0.04], [0.5, 0.9, 0.03], [-0.9, -0.1, 0.035], [0.2, -0.88, 0.04]], 81, [0xb89a70, 0xa38968, 0xc4a77a, 0x998670]));
  parts.push(pod(R.x + 0.88, R.z + 0.34, 0.5), pod(R.x - 0.2, R.z + 1.0, 2.3), pod(R.x + 0.5, R.z - 0.95, 1.2));
  return parts;
}

/** Everything the corners draw as pieces (data first, so a test can read it). `low` marks the pieces LOW keeps. */
export function cornerParts(low = false) {
  const L = CORNERS.log, parts = [...logParts(), ...snagParts(), ...rockParts(low)];
  parts.push(...pebbles(L.x, L.z, [[-0.4, 0.6, 0.05], [0.5, 0.55, 0.04], [0.95, 0.4, 0.055], [-0.95, 0.35, 0.035]], 91, [0xa08c6e, 0x8c7c64, 0xb09a78]));
  parts.push(pod(L.x + 0.2, L.z + 0.7, 1.7), pod(L.x - 0.55, L.z + 0.8, 0.4));
  return parts;
}

/** The ferns at the log's two ends and back, as kit placements. */
export function fernPlacements() {
  const L = CORNERS.log;
  return CORNERS.ferns.map(([along, off, scale]) => { const p = at(L.yaw, L, along * L.len / 2, off); return { x: p.x, z: p.z, y: gy(p.x, p.z) - 0.02, scale }; });
}

/** Every spot the corners stand on (their centres and the ferns), for the tests. */
export function cornerSpots() { return [CORNERS.log, CORNERS.snag, CORNERS.rocks, ...fernPlacements()].map((s) => ({ x: s.x, z: s.z })); }

/** The corners in `ctx.scene` (null on a LITE tier): one merged mesh and the kit's ferns. */
export function createNatureCorners(/** @type {{ scene: THREE.Object3D, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string } | null }} */ ctx) {
  const rung = ctx.tier?.rung ?? 0;
  if (ctx.tier && (ctx.tier.bare === true || ctx.tier.name === 'lite' || rung >= 7)) return null;
  const low = !!ctx.tier && (ctx.tier.name === 'low' || rung >= 3);
  const all = cornerParts(low), kept = all.filter((p) => !low || p.low);
  const geo = mergeGeometries(kept.map((p) => p.g)) ?? new THREE.BufferGeometry();
  for (const p of all) p.g.dispose();
  const mesh = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true, roughness: 0.95 }));
  mesh.name = 'canyon:nature-corners';
  mesh.castShadow = false; mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  const ferns = makeFern({ placements: fernPlacements(), frond: FERN, seed: CORNERS.fernSeed, tier: low ? 'low' : 'high', reducedMotion: !!ctx.reducedMotion });
  ferns.object.name = 'canyon:corner-ferns';
  ctx.scene.add(mesh, ferns.object);
  let disposed = false;
  return {
    mesh, ferns,
    drawCalls: 2,
    triangles: () => geo.attributes.position.count / 3 + ferns.stats.count * ferns.stats.trianglesEach,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { ferns.update(t, cat); },
    hide() { mesh.visible = false; ferns.object.visible = false; },
    dispose() { if (disposed) return; disposed = true; ctx.scene.remove(mesh, ferns.object); geo.dispose(); /** @type {THREE.Material} */ (mesh.material).dispose(); ferns.dispose(); },
  };
}
