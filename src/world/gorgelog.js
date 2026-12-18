import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial, surfaceProps } from '../render/materials.js';
import { withLocalUuids } from './localuuids.js';
import { noise3 } from './rockrelief.js';
import { mulberry32, seedFromCode } from '../rng.js';
import { HIGHLANDS, WEST_TOP } from './gorgeshape.js';
import { bridgeMesh, swayBridge } from './gorgebridge.js';

// =============================================================================
// The Pine Highlands' floor, and the two meshes the Highlands add to the Gorge:
// that floor and the hanging bridge (gorgebridge.js; the shapes are
// gorgehighlands.js). The file keeps its name from the fallen pine that crossed
// here before the bridge.
//
// THE FLOOR. The Highlands are rock; they are dressed as a pine forest floor:
// cells of needle brown and moss, drifts of needles, and the hollow (a bowl of
// needles ringed by mossy stones, a quiet spot to sit). One flat mesh, lifted
// 6 mm, as the clifftop's meadow is.
//
// Everything is built under local uuids, so the Gorge build's Math.random draws
// stay where waterlooks.test.js pins them.
// =============================================================================

const STONE = new THREE.Color(0x8d8576);
const NEEDLE_A = new THREE.Color(0x8a6a3e);
const NEEDLE_B = new THREE.Color(0x6e5a34);
const MOSS = new THREE.Color(0x6f7f45);
const SEED = seedFromCode('gorge-fallen-pine'); // the floor's own seed, unchanged
const LIFT = 0.006;

/** @param {THREE.BufferGeometry} g */
const smooth = (g) => { g.deleteAttribute('uv'); g.computeVertexNormals(); return g; };
/** @param {THREE.BufferGeometry} g */
const toFlat = (g) => (g.index ? g.toNonIndexed() : g);

// The Highlands' floor and the hollow: one flat, unshadowed mesh.
/** @param {{ y: (x: number, z: number) => number }} ground */
export function highlandsFloorMesh(ground) {
  const pos = /** @type {number[]} */ ([]);
  const col = /** @type {number[]} */ ([]);
  /** @param {number[]} a @param {number[]} b @param {number[]} c2 @param {THREE.Color} ca @param {THREE.Color} cb @param {THREE.Color} cc */
  const tri = (a, b, c2, ca, cb, cc) => {
    for (const [p, q] of /** @type {[number[], THREE.Color][]} */ ([[a, ca], [b, cb], [c2, cc]])) { pos.push(p[0], p[1], p[2]); col.push(q.r, q.g, q.b); }
  };
  /** @param {number} x0 @param {number} z0 @param {number} x1 @param {number} z1 @param {number} y @param {THREE.Color[]} cs */
  const quadUp = (x0, z0, x1, z1, y, cs) => {
    // wound to face up (+y)
    tri([x0, y, z0], [x0, y, z1], [x1, y, z1], cs[0], cs[3], cs[2]);
    tri([x0, y, z0], [x1, y, z1], [x1, y, z0], cs[0], cs[2], cs[1]);
  };
  /** @param {number} x @param {number} z @param {THREE.Color} out */
  const cellColour = (x, z, out) => {
    const n = noise3(x / 2.6, 0, z / 2.6, SEED + 31);
    const m = noise3(x / 1.3 + 9, 0, z / 1.3, SEED + 32);
    out.copy(NEEDLE_A).lerp(NEEDLE_B, n);
    out.lerp(MOSS, 0.65 * Math.max(0, m - 0.5) * 2);
    return out;
  };
  const Y = WEST_TOP + LIFT;
  const H = HIGHLANDS.hollow;
  /** @param {number} x @param {number} z */
  const rimDist = (x, z) => Math.hypot(x - H.x, z - H.z);
  // 2.2 m cells over every part of the Highlands (the whole cell on the rock top, off the hollow)
  const CELL = 2.2;
  for (let x = -40; x < -18.5; x += CELL) {
    for (let z = -50; z < -16.4; z += CELL) {
      const pts = [[x, z], [x + CELL, z], [x + CELL, z + CELL], [x, z + CELL], [x + CELL / 2, z + CELL / 2]];
      if (!pts.every(([px, pz]) => ground.y(px, pz) === WEST_TOP)) continue;
      if (pts.some(([px, pz]) => rimDist(px, pz) < H.r + 0.2)) continue;
      quadUp(x, z, x + CELL, z + CELL, Y, pts.slice(0, 4).map(([px, pz]) => cellColour(px, pz, new THREE.Color())));
    }
  }
  // the hollow: a bowl of needles (a ring fan, dark in the middle), mossy stones round its rim
  const segs = 20;
  const dark = new THREE.Color(0x5a4426);
  const edge = new THREE.Color();
  for (let k = 0; k < segs; k++) {
    const a0 = (k / segs) * Math.PI * 2;
    const a1 = ((k + 1) / segs) * Math.PI * 2;
    /** @param {number} a */
    const wob = (a) => H.r * (1 + 0.12 * (noise3(Math.cos(a) * 2, 0, Math.sin(a) * 2, SEED + 41) - 0.5));
    const p0 = [H.x + Math.cos(a0) * wob(a0), Y + 0.004, H.z + Math.sin(a0) * wob(a0)];
    const p1 = [H.x + Math.cos(a1) * wob(a1), Y + 0.004, H.z + Math.sin(a1) * wob(a1)];
    cellColour(p0[0], p0[2], edge);
    const e0 = edge.clone().lerp(dark, 0.35);
    tri([H.x, Y + 0.004, H.z], p1, p0, dark, e0, e0);
  }
  // loose needles: pale and dark strokes lying on the hollow and the Highlands near it
  const rng = mulberry32(SEED + 51);
  for (let i = 0; i < 90; i++) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng()) * (H.r + 1.2);
    const x = H.x + Math.cos(a) * d;
    const z = H.z + Math.sin(a) * d;
    const rot = rng() * Math.PI;
    const len = 0.22 + rng() * 0.14;
    const w = 0.02;
    const tone = rng() < 0.5 ? new THREE.Color(0xb59458) : new THREE.Color(0x3f3020);
    if (ground.y(x, z) !== WEST_TOP) continue;
    const dx = Math.cos(rot) * len / 2;
    const dz = Math.sin(rot) * len / 2;
    const nx = -Math.sin(rot) * w;
    const nz = Math.cos(rot) * w;
    const y = Y + 0.012;
    tri([x - dx - nx, y, z - dz - nz], [x + dx - nx, y, z + dz - nz], [x + dx + nx, y, z + dz + nz], tone, tone, tone);
    tri([x - dx - nx, y, z - dz - nz], [x + dx + nx, y, z + dz + nz], [x - dx + nx, y, z - dz + nz], tone, tone, tone);
  }
  // stones: round the hollow's rim
  const stones = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    stones.push([H.x + Math.cos(a) * (H.r + 0.1), H.z + Math.sin(a) * (H.r + 0.1), 0.22 + 0.12 * ((i * 7) % 3) / 2]);
  }
  const geos = [];
  for (const [sx, sz, sr] of stones) {
    if (ground.y(sx, sz) !== WEST_TOP) continue;
    const g = new THREE.IcosahedronGeometry(1, 0);
    const p = g.attributes.position;
    const cs = [];
    const c = new THREE.Color();
    for (let v = 0; v < p.count; v++) {
      const k = 1 + 0.25 * (noise3(p.getX(v) * 2 + sx, p.getY(v) * 2, p.getZ(v) * 2 + sz, SEED + 71) - 0.5);
      p.setXYZ(v, sx + p.getX(v) * sr * 1.2 * k, Y + Math.max(p.getY(v), -0.2) * sr * 0.8 * k + sr * 0.2, sz + p.getZ(v) * sr * k);
      c.copy(STONE).lerp(MOSS, p.getY(v) > 0.2 ? 0.55 : 0.1).multiplyScalar(0.9 + 0.2 * noise3(sx + p.getX(v), p.getY(v), sz, SEED + 72));
      cs.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
    geos.push(smooth(toFlat(g)));
  }
  const flat = new THREE.BufferGeometry();
  flat.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  flat.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  flat.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  // the flat dressing and the stones are one mesh, so give both the same attributes
  for (const g of geos) { g.deleteAttribute('uv'); }
  const geo = mergeGeometries([flat, ...geos], false);
  flat.dispose();
  for (const g of geos) g.dispose();
  const mat = litMaterial(0xffffff, { vertexColors: true, ...surfaceProps('grass') });
  mat.polygonOffset = true;
  mat.polygonOffsetFactor = -1;
  mat.polygonOffsetUnits = -1;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'highlandsFloor';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.userData.noCast = true;
  mesh.userData.ground = true;
  return mesh;
}

// Added to the Gorge's scene: the hanging bridge and the Highlands' floor. Hands back the bridge's sway.
/** @param {THREE.Object3D} scene @param {{ ground: { y: (x: number, z: number) => number } }} opts */
export function addHighlands(scene, { ground }) {
  const bridge = withLocalUuids('gorge-uuids-fallen-pine', bridgeMesh);
  scene.add(bridge);
  scene.add(withLocalUuids('gorge-uuids-highlands-floor', () => highlandsFloorMesh(ground)));
  return swayBridge(bridge);
}
