// THE ZINC QUAYS, beauty pass "nature corners": three small natural scenes close beside the paths, each one big thing, some middle things and a few tiny ones (the corner rule). What truly lies about a quay of plane trees and limestone:
//   1. a plane bough that has come down on the upper quay, 1.7 m off the square path (west): bark in the plane's own camouflage of cream, olive and brown, moss painted into its upper side, bracket fungi on the path side, ferns at both ends,
//      a snail, a few spiny seed balls that fell with it.
//   2. the stump of an old plane (east of the same path): flared at the foot, moss painted over its top edge, bracket fungi, a snail on the cut, ferns, fallen seed balls.
//   3. the foot of the quay's front wall above the towpath: three fallen limestone blocks, damp and mossy, a wren's nest of dry grass with three eggs on the top block, two ferns.
// ONE merged vertex-coloured mesh (paris:nature) plus ONE kit fern call (paris:ferns): two draw calls, no collider, no light, no texture. Seeded by hash01 only; same every build. The ferns sway in the kit's own wind (a clock from the life);
// reduced motion holds the kit's still frame and the mesh never moves. LOW keeps the big things and drops the small finds and half the ferns, LITE draws none. Part of the lazy stage (parisstageb.js wraps the life slot); nothing here runs at start-up.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './parisplan.js';
import { airLevel } from './parisair.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';

/** @typedef {{ x: number, y: number, z: number }} V3 */
export const NATURE = Object.freeze({ mesh: 'paris:nature', ferns: 'paris:ferns' });
const QY = P.LEVELS.quayY;
const ground = (/** @type {number} */ x, /** @type {number} */ z) => P.PARIS_GROUND.y(x, z);

/** Where each corner stands (centre, yaw of its long axis, the radius that holds all its pieces) and the ferns, in world metres. */
export const CORNERS = Object.freeze({
  bough: Object.freeze({ x: -4.5, z: 17.0, yaw: 0.45, len: 3.0, r: 0.3 }),
  stump: Object.freeze({ x: 3.6, z: 16.6, r: 0.58, h: 0.7 }),
  wall: Object.freeze({ x: 3.0, z: 6.2 }),
});
/** The kit ferns' places: two at the bough's ends, one at the stump, two at the wall's foot. */
export function fernPlaces() {
  const b = CORNERS.bough, s = CORNERS.stump, w = CORNERS.wall, c = Math.cos(b.yaw), n = Math.sin(b.yaw), h = b.len / 2 + 0.1;
  return [
    { x: b.x + c * h + n * 0.35, z: b.z - n * h + c * 0.35, scale: 0.95 }, { x: b.x - c * h + n * 0.3, z: b.z + n * h + c * 0.3, scale: 0.85 },
    { x: s.x - 0.62, z: s.z - 0.28, scale: 0.9 },
    { x: w.x + 0.95, z: w.z + 0.05, scale: 0.9 },
  ].map((p) => ({ ...p, y: ground(p.x, p.z) }));
}

// ---------------------------------------------------------------- noise and colour
const sm = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Smooth value noise in 3D, 0..1. */
function vn(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ salt) {
  const x0 = Math.floor(x), y0 = Math.floor(y), z0 = Math.floor(z), fx = x - x0, fy = y - y0, fz = z - z0;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const h = (/** @type {number} */ i, /** @type {number} */ j, /** @type {number} */ k) => hash01(x0 + i + (z0 + k) * 131, y0 + j, salt);
  const l = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => a + (b - a) * t;
  return l(l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v), l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
/** @type {(hex: number) => number[]} */
const rgb = (hex) => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
const mix = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const sRGB = (/** @type {number[]} */ c) => c.map((q) => Math.pow(q, 2.2)); // the vertex colours are linear: author in sRGB, store linear

const BARK = [rgb(0x5f4c36), rgb(0x8a8a5e), rgb(0xbfb490), rgb(0x6f5f42)]; // plane bark: brown, olive-grey and cream patches
const MOSS = [rgb(0x3f5f27), rgb(0x587a31), rgb(0x73923e)];
const WOODPALE = rgb(0xcdb88c), WOODDARK = rgb(0x8f7650);
const LIME = [rgb(0xb9ab8c), rgb(0xa89b80), rgb(0xc7bba0), rgb(0xb0a48a)];

/** @typedef {(x: number, y: number, z: number, nx: number, ny: number, nz: number) => number[]} Paint */
/** Gives a placed geometry its smooth normals, zero uvs and a colour per vertex (sRGB from `paint`), as one non-indexed piece. @param {THREE.BufferGeometry} g @param {Paint} paint */
function finish(g, paint) {
  g.computeVertexNormals();
  const f = g.index ? g.toNonIndexed() : g;
  if (f !== g) g.dispose();
  const pos = f.attributes.position, nor = f.attributes.normal, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) col.set(sRGB(paint(pos.getX(i), pos.getY(i), pos.getZ(i), nor.getX(i), nor.getY(i), nor.getZ(i))), i * 3);
  f.setAttribute('color', new THREE.BufferAttribute(col, 3));
  f.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2));
  f.deleteAttribute('uv1');
  return f;
}
/** Moves each vertex of `g` by `fn` (local coordinates in, new local coordinates out). @param {THREE.BufferGeometry} g @param {(x: number, y: number, z: number) => number[]} fn */
function warp(g, fn) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const q = fn(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, q[0], q[1], q[2]); }
  return g;
}
/** Joins the shared corners of a non-indexed round shape so it shades smooth. @param {THREE.BufferGeometry} g */
function smooth(g) { g.deleteAttribute('normal'); g.deleteAttribute('uv'); return mergeVertices(g, 1e-4); }
/** Local geometry -> world: yaw about y, then to (x, y, z). @param {THREE.BufferGeometry} g */
function put(g, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, yaw = 0) { g.rotateY(yaw); g.translate(x, y, z); return g; }

// ---------------------------------------------------------------- the pieces
/** A plane bough lying along local x: a tapering trunk with a broken, slanted end and a sawn one, camouflage bark, moss painted over its upper side and into its cracks. Its axis is `r` above the ground, sunk a quarter. */
export function boughPieces(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ len, /** @type {number} */ r, stubs = true) {
  const gy = ground(x, z), rad = 14, seg = 9;
  const g = new THREE.CylinderGeometry(r * 0.82, r, len, rad, seg);
  g.rotateZ(Math.PI / 2); // along x, the thick end at -x? (cylinder's top, the thin end, goes to -x), so flip
  g.rotateY(Math.PI);
  warp(g, (px, py, pz) => {
    const a = Math.atan2(pz, py), d = Math.hypot(py, pz), ridge = 1 + 0.07 * Math.sin(a * 5 + px * 2.1) + 0.12 * (vn(px * 2.2, a * 1.3, 0, 7) - 0.5) + 0.05 * Math.sin(a * 9 + px * 5);
    const bell = 1 + 0.18 * Math.exp(-Math.pow((px - len / 2) * 3, 2)); // the foot of the bough flares where it tore from the tree
    let nx = px;
    if (px > len / 2 - 0.01) nx = px - 0.18 * r * 2 * ((py / r + 1) / 2) * 1.2; // the torn end is cut on a slant
    return [nx, Math.cos(a) * d * ridge * bell, Math.sin(a) * d * ridge * bell];
  });
  const piece = put(g, x, gy + r * 0.72, z, yaw);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  /** @type {THREE.BufferGeometry[]} */ const out = [finish(piece, (px, py, pz, nx, ny, nz) => {
    const lx = (px - x) * c - (pz - z) * s, ly = py - gy; // along the bough, and height
    const endFace = Math.abs(nx * c - nz * s) > 0.8; // a cut end: pale wood with rings
    if (endFace) {
      const rr = Math.hypot(py - (gy + r * 0.72), ((px - x) * s + (pz - z) * c)) / r, ring = 0.5 + 0.5 * Math.sin(rr * 26 + vn(lx * 3, rr * 4, 0, 3) * 2);
      return mix(mix(WOODPALE, WOODDARK, ring * 0.5), rgb(0x4b3b28), sm(0.85, 1.05, rr));
    }
    const patch = vn(lx * 3.2, py * 4.4, (pz - z) * 3.2, 11), fine = vn(lx * 11, py * 9, (pz - z) * 11, 12);
    let col = mix(mix(BARK[0], BARK[1], sm(0.35, 0.55, patch)), BARK[2], sm(0.6, 0.78, patch));
    col = mix(col, BARK[3], 0.5 * sm(0.45, 0.8, fine)).map((q) => q * (0.85 + 0.3 * fine));
    const moss = sm(0.5, 0.78, ny * 0.5 + (vn(lx * 4.5, py * 3, (pz - z) * 4.5, 13) - 0.5) * 1.3 + 0.28);
    const mc = mix(mix(MOSS[0], MOSS[1], vn(lx * 8, py * 8, (pz - z) * 8, 14)), MOSS[2], sm(0.6, 0.9, vn(lx * 14, py * 14, (pz - z) * 14, 15)));
    col = mix(col, mc, 0.92 * moss);
    return mix(col, [col[0] * 0.55, col[1] * 0.55, col[2] * 0.5], sm(0.3, 0, ly)); // damp and dark where it lies on the ground
  })];
  // a broken branch stub on the far side (away from the path) and one near the thin end, short and sawn
  for (const [t, side, sr, sl] of stubs ? [[-0.18, -1, 0.07, 0.22], [0.3, -1, 0.05, 0.16]] : []) {
    const st = new THREE.CylinderGeometry(sr * 0.8, sr, sl, 7, 1);
    st.rotateX(side * (Math.PI / 2 - 0.5)); st.translate(t * len, r * 0.72 + r * 0.45, side * (r * 0.8));
    out.push(finish(put(st, x, gy, z, yaw), (px, py, pz, nx, ny) => (ny > 0.8 || ny < -0.8 ? mix(WOODPALE, WOODDARK, 0.4) : mix(BARK[0], BARK[1], 0.4))));
  }
  return out;
}

/** The stump of an old plane: round, flared at the foot, a hollowed sawn top with rings, bark in cracks, moss painted on the top edge and the weather side. */
export function stumpPieces(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ h) {
  const gy = ground(x, z), g = new THREE.CylinderGeometry(r * 0.88, r, h, 16, 6);
  warp(g, (px, py, pz) => {
    const a = Math.atan2(pz, px), d = Math.hypot(px, pz), t = (py + h / 2) / h; // 0 at the foot, 1 at the top
    const flare = 1 + 0.45 * Math.pow(1 - t, 3) * (0.6 + 0.8 * Math.abs(Math.sin(a * 3 + 0.6))); // three root buttresses
    const crack = 1 + 0.06 * Math.sin(a * 7) + 0.1 * (vn(a * 2, py * 3, 0, 21) - 0.5);
    const dip = t > 0.99 ? -0.05 * (1 - Math.min(1, d / (r * 0.88)) ** 2) + 0.02 * Math.sin(a * 2) * (d / r) : 0; // the top is a little hollowed and uneven
    return [Math.cos(a) * d * flare * crack, py + dip, Math.sin(a) * d * flare * crack];
  });
  const cx = x, cz = z;
  return [finish(put(g, x, gy + h / 2 - 0.04, z), (px, py, pz, nx, ny) => {
    const lx = px - cx, lz = pz - cz, t = (py - gy) / h;
    if (ny > 0.7 && t > 0.85) { // the sawn top
      const rr = Math.hypot(lx, lz) / (r * 0.9), ring = 0.5 + 0.5 * Math.sin(rr * 30 + vn(lx * 4, lz * 4, 0, 22) * 3);
      let col = mix(mix(WOODPALE, WOODDARK, ring * 0.55), rgb(0x5a4630), sm(0.82, 1.0, rr) * 0.7);
      col = mix(col, MOSS[0], 0.55 * sm(0.55, 0.9, rr) * sm(0.4, 0.7, vn(lx * 9, lz * 9, 0, 23)));
      return col;
    }
    const patch = vn(lx * 3.2, py * 4.4, lz * 3.2, 24), fine = vn(lx * 11, py * 9, lz * 11, 25);
    let col = mix(mix(BARK[0], BARK[1], sm(0.35, 0.55, patch)), BARK[2], sm(0.62, 0.8, patch));
    col = col.map((q) => q * (0.8 + 0.4 * fine));
    col = mix(col, rgb(0x2f261a), 0.5 * sm(0.6, 0.75, vn(Math.atan2(lz, lx) * 3.2, py * 2.5, 0, 26))); // dark cracks
    const lean = 0.5 + 0.5 * (-lx * 0.6 + lz * 0.8) / Math.max(0.1, Math.hypot(lx, lz)); // moss grows thickest on the north-west, the damp side
    const moss = sm(0.55, 0.8, 0.3 * t + 0.35 * lean + (vn(lx * 5, py * 4, lz * 5, 27) - 0.5) * 1.2 + 0.1) * sm(0.15, 0.35, t);
    col = mix(col, mix(MOSS[0], MOSS[1], vn(lx * 9, py * 9, lz * 9, 28)), 0.9 * moss);
    return mix(col, col.map((q) => q * 0.55), sm(0.2, 0, t * h)); // damp at the foot
  })];
}

/** A rough limestone block (a displaced icosahedron, flattened and sunk): warm stone, moss painted on its top, dark and damp at the foot. */
export function blockPieces(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ sx, /** @type {number} */ sy, /** @type {number} */ sz, /** @type {number} */ yaw, /** @type {number} */ seed, sink = 0.25) {
  const gy = ground(x, z), g = smooth(new THREE.IcosahedronGeometry(1, 1));
  warp(g, (px, py, pz) => { const k = 1 + 0.34 * (vn(px * 1.8 + seed, py * 1.8, pz * 1.8, 31) - 0.5) * 2 + 0.06 * Math.sin(py * 7 + seed); return [px * k * sx, py * k * sy * (py > 0 ? 1 : 0.85), pz * k * sz]; });
  const tone = LIME[Math.floor(hash01(seed, 1, 32) * LIME.length)];
  return [finish(put(g, x, gy + sy * (1 - sink * 2), z, yaw), (px, py, pz, nx, ny) => {
    const t = (py - gy) / (2 * sy), fine = vn(px * 9, py * 9, pz * 9, 33), stain = vn(px * 3, py * 3, pz * 3, 34);
    let col = tone.map((q) => q * (0.86 + 0.24 * fine)); col = mix(col, rgb(0x7d6a4f), 0.3 * sm(0.55, 0.8, stain));
    const moss = sm(0.38, 0.62, ny * 0.6 + (vn(px * 5, py * 5, pz * 5, 35) - 0.5) * 1.2 + 0.22);
    col = mix(col, mix(MOSS[0], MOSS[0], vn(px * 12, py * 12, pz * 12, 36)).map((q) => q * 0.85), 0.8 * moss);
    return mix(col, col.map((q) => q * 0.58), sm(0.35, 0, t));
  })];
}

/** A bracket fungus: a half-disc shelf with a pale rim, ochre then brown rings on the top and cream gills under, standing out of a surface at (x, y, z) towards direction `dir` (radians, in the xz plane). */
export function bracketPiece(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ dir, /** @type {number} */ rad, /** @type {number} */ seed) {
  const g = new THREE.CylinderGeometry(rad, rad * 0.92, rad * 0.22, 8, 1);
  warp(g, (px, py, pz) => [px * (0.75 + 0.5 * (px > 0 ? 1 : 0.25)) + rad * 0.55, py - (px + rad) * 0.05, pz * 0.8]); // a shelf: centre pulled back into the bark, the front a rounded lip, sloping a little down
  g.rotateZ(-0.12);
  g.rotateY(-dir);
  g.translate(x, y, z);
  return finish(g, (px, py, pz, nx, ny) => {
    const rr = Math.hypot(px - x, pz - z) / (rad * 1.2);
    const top = ny > -0.2;
    if (!top) return mix(rgb(0xe4d9b4), rgb(0xcfc09a), vn(px * 40, pz * 40, 0, 41)); // gills: cream
    const band = 0.5 + 0.5 * Math.sin(rr * 16 + hash01(seed, 2, 42) * 6);
    return mix(mix(rgb(0xb8742a), rgb(0x7a4b22), band * 0.7), rgb(0xe9dfb8), sm(0.8, 1.0, rr)); // ochre and brown bands, a pale growing rim
  });
}

/** A fallen plane seed ball: a round, spiky little head the size of a walnut, sitting on the ground at (x, z). */
export function seedBall(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ seed, y = ground(x, z)) {
  const rad = 0.032 + 0.008 * hash01(seed, 3, 51), g = smooth(new THREE.IcosahedronGeometry(rad, 0));
  warp(g, (px, py, pz) => { const k = 1 + 0.2 * (hash01(Math.round(px * 900), Math.round(py * 900 + pz * 700), 52) - 0.5); return [px * k, py * k, pz * k]; }); // a rough ball
  g.translate(x, y + rad * 0.85, z);
  return finish(g, (px, py, pz) => mix(rgb(0x8a6c44), rgb(0xb09468), hash01(Math.round(px * 400), Math.round(pz * 400), 53)));
}

/** A snail: a coiled shell in bands of brown and cream on a pale body, seen from the side, on a surface at (x, y, z), facing `dir`. */
export function snailPiece(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ dir, /** @type {number} */ sc = 1) {
  const shell = new THREE.SphereGeometry(0.03 * sc, 8, 6), body = new THREE.SphereGeometry(0.02 * sc, 7, 4);
  warp(shell, (px, py, pz) => [px, py * 1.05, pz * 0.85]); shell.translate(-0.012 * sc, 0.032 * sc, 0);
  warp(body, (px, py, pz) => [px * 2.5, py * 0.5, pz * 0.9]); body.translate(0.018 * sc, 0.008 * sc, 0);
  /** @type {THREE.BufferGeometry[]} */ const out = [];
  for (const [g, isShell] of /** @type {[THREE.BufferGeometry, boolean][]} */ ([[shell, true], [body, false]])) {
    g.rotateY(-dir); g.translate(x, y, z);
    out.push(finish(g, (px, py, pz) => (isShell ? mix(rgb(0x7a5530), rgb(0xd8c394), 0.5 + 0.5 * Math.sin(Math.atan2(pz - z, px - x) * 3 + (py - y) * 90)) : rgb(0xc9c0a4))));
  }
  return out;
}

/** A wren's nest: a cup of dry grass and moss with a rim of loose stems, three pale eggs flecked red-brown, resting on a surface at (x, y, z). */
export function nestPieces(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  const pts = [[0.001, 0], [0.07, 0.006], [0.105, 0.035], [0.118, 0.075], [0.098, 0.098], [0.072, 0.082], [0.056, 0.042], [0.001, 0.034]].map(([a, b]) => new THREE.Vector2(a, b));
  const cup = new THREE.LatheGeometry(pts, 10);
  warp(cup, (px, py, pz) => { const k = 1 + 0.16 * (vn(px * 30, py * 30, pz * 30, 61) - 0.5); return [px * k, py, pz * k]; });
  cup.translate(x, y - 0.002, z);
  /** @type {THREE.BufferGeometry[]} */ const out = [finish(cup, (px, py, pz, nx, ny) => {
    const w = vn((px - x) * 70, (py - y) * 25, (pz - z) * 70, 62), inner = ny > 0.5 && Math.hypot(px - x, pz - z) < 0.06;
    return inner ? mix(rgb(0x7d6a3e), rgb(0x9a8a58), w) : mix(mix(rgb(0x8a7545), rgb(0xc2ad74), w), rgb(0x5f7a38), 0.35 * sm(0.5, 0.8, vn(px * 40, pz * 40, 0, 63)));
  })];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4, e = smooth(new THREE.IcosahedronGeometry(0.026, 0));
    warp(e, (px, py, pz) => [px * 0.85, py * 1.15, pz * 0.85]);
    e.rotateZ(1.2); e.translate(x + Math.cos(a) * 0.034, y + 0.05, z + Math.sin(a) * 0.034);
    out.push(finish(e, (px, py, pz) => mix(rgb(0xb7d3cb), rgb(0x9a5a3a), 0.45 * sm(0.62, 0.8, hash01(Math.round(px * 600), Math.round(py * 500 + pz * 450), 64)))));
  }
  return out;
}

/** The highest point of a piece within 6 cm of (x, z): where something may rest. */
function topAt(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ x, /** @type {number} */ z) {
  const p = g.attributes.position; let best = -Infinity;
  for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i) - x, p.getZ(i) - z) < 0.08 && p.getY(i) > best) best = p.getY(i);
  return best;
}

// ---------------------------------------------------------------- the corners
/** Every piece of the mesh for a level ('high' all, 'low' the big things and the nest, 'lite' none). */
export function naturePieces(/** @type {string} */ level) {
  if (level === 'lite') return [];
  const high = level === 'high';
  const B = CORNERS.bough, S = CORNERS.stump, W = CORNERS.wall;
  /** @type {THREE.BufferGeometry[]} */ const out = [];
  // 1. the bough: it lies with its long axis at `yaw`; the path (x 0) is to its east, so the fungi look east
  out.push(...boughPieces(B.x, B.z, B.yaw, B.len, B.r, high));
  const bc = Math.cos(B.yaw), bs = Math.sin(B.yaw), at = (/** @type {number} */ t, /** @type {number} */ side) => ({ x: B.x + bc * t * B.len - bs * side, z: B.z - bs * t * B.len - bc * side });
  const gb = ground(B.x, B.z);
  for (const [t, hgt, rad] of [[-0.22, 0.2, 0.1], [-0.22, 0.31, 0.075], [0.12, 0.25, 0.09]].filter((_, i) => high || i !== 1)) { const dy = hgt - B.r * 0.72, p = at(t, -Math.sqrt(Math.max(0.01, B.r * B.r - dy * dy)) * 0.95); out.push(bracketPiece(p.x, gb + hgt, p.z, Math.atan2(bc, bs), rad, Math.round(t * 100 + hgt * 10))); }
  if (high) {
    for (const [t, side] of [[-0.05, 0.5], [0.3, 0.42], [-0.38, 0.4]]) { const p = at(t, -(B.r + side)); out.push(seedBall(p.x, p.z, Math.round(t * 50 + side * 10))); }
    const sp = at(0.04, 0.0); out.push(...snailPiece(sp.x, gb + B.r * 1.66, sp.z, 2.4, 1.3));
  }
  // 2. the stump
  out.push(...stumpPieces(S.x, S.z, S.r, S.h));
  const gs = ground(S.x, S.z);
  for (const [a, hgt, rad] of [[Math.PI * 0.62, 0.25, 0.095], [Math.PI * 0.62, 0.36, 0.07], [Math.PI * 0.95, 0.31, 0.085]].filter((_, i) => high || i !== 1)) out.push(bracketPiece(S.x + Math.cos(a) * (S.r * 0.86), gs + hgt, S.z + Math.sin(a) * (S.r * 0.86), a, rad, Math.round(a * 30)));
  if (high) {
    out.push(...snailPiece(S.x + 0.1, gs + S.h - 0.045, S.z - 0.12, 0.8, 1.5));
    for (const [dx, dz] of [[-0.62, 0.42], [0.58, 0.55], [0.1, 0.86]]) out.push(seedBall(S.x + dx, S.z + dz, Math.round(dx * 90 + dz * 40)));
  }
  // 3. the wall's foot: three fallen blocks, the nest on the middle one
  const top = blockPieces(W.x, W.z, 0.42, 0.24, 0.3, 0.3, 3), ny = topAt(top[0], W.x, W.z);
  out.push(...top);
  out.push(...blockPieces(W.x - 0.55, W.z + 0.05, 0.3, 0.17, 0.26, -0.5, 5, 0.28));
  if (high) out.push(...blockPieces(W.x + 0.52, W.z - 0.02, 0.26, 0.15, 0.22, 0.9, 8, 0.3));
  out.push(...nestPieces(W.x + 0.02, ny - 0.045, W.z));
  return out;
}

/** The plain triangle count of a list of pieces. */
export const triangleCount = (/** @type {THREE.BufferGeometry[]} */ gs) => gs.reduce((n, g) => n + g.attributes.position.count / 3, 0);

/** Adds the nature corners to the place's life: one merged mesh and one kit fern call (none on LITE). Returns the same life, grown. @template {{ dispose: () => void, update?: (dt: number, t: number, cat?: { x: number, z: number }, ...rest: unknown[]) => unknown }} T */
export function addNature(/** @type {T} */ life, /** @type {{ scene?: THREE.Scene, tier?: Parameters<typeof airLevel>[0], reducedMotion?: boolean }} */ ctx) {
  const scene = ctx?.scene, level = airLevel(ctx?.tier);
  const state = { level, triangles: 0, ferns: 0 };
  /** @type {THREE.Mesh | null} */ let mesh = null;
  /** @type {{ object: THREE.Object3D, update: (t: number, cat?: { x: number, z: number }) => void, dispose: () => void } | null} */ let ferns = null;
  if (scene && level !== 'lite') {
    // eslint-disable-next-line no-use-before-define
    const pieces = naturePieces(level);
    const geo = mergeAll(pieces);
    mesh = new THREE.Mesh(geo, nature());
    mesh.name = NATURE.mesh; mesh.castShadow = false; mesh.receiveShadow = true; mesh.userData.noCast = true; mesh.userData.noContactShadow = true;
    state.triangles = triangleCount(pieces);
    scene.add(mesh);
    const fp = fernPlaces();
    state.ferns = level === 'low' ? Math.ceil(fp.length / 2) : fp.length;
    import('./natureplant.js').then(({ makeFern }) => {
      if (!mesh) return; // disposed while loading
      ferns = makeFern({ placements: fp, colours: [0x4f7a3a, 0x5d8a43, 0x477236], seed: 77, tier: level === 'low' ? 'low' : 'high', reducedMotion: !!ctx.reducedMotion });
      ferns.object.name = NATURE.ferns;
      scene.add(ferns.object);
    });
  }
  const base = life.update;
  const dispose = life.dispose;
  return Object.assign(life, {
    nature: state,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {unknown[]} */ ...rest) {
      const r = base?.call(life, dt, t, cat, ...rest);
      ferns?.update(t, cat);
      return r;
    },
    dispose() {
      if (mesh) { scene?.remove(mesh); mesh.geometry.dispose(); mesh = null; }
      if (ferns) { scene?.remove(ferns.object); ferns.dispose(); ferns = null; }
      dispose();
    },
  });
}

const mergeAll = (/** @type {THREE.BufferGeometry[]} */ gs) => mergeGeometries(gs);
const nature = () => litMaterial(0xffffff, { vertexColors: true, roughness: 0.93 });
