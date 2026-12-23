// Scottish Highlands: the heather carpet. Wide, low, ragged-edged mats lying on the ground (one instanced mesh, one draw), mottled purple, plum and rust with dark woody
// patches, so that a drift reads as a carpet and not as single balls; the flower sprigs (scottishhighlandsflora.js) stand loose between and on top of them.
// Thick enough to walk through: no collider, and never on a trail or in the water (the placements come from floraRoom).
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';

/** @typedef {{ x: number, z: number, rx: number, rz: number, h: number, yaw: number, colour: number }} HeatherMat */
const RINGS = 4, SEGS = 12;

/** The mat's height above the ground at (x, z): the highest of the mats there (0 off every mat). */
export function matHeightAt(/** @type {readonly HeatherMat[]} */ mats, /** @type {number} */ x, /** @type {number} */ z) {
  let best = 0;
  for (const m of mats) {
    const dx = x - m.x, dz = z - m.z, c = Math.cos(m.yaw), s = Math.sin(m.yaw);
    const u = (dx * c - dz * s) / m.rx, v = (dx * s + dz * c) / m.rz, d2 = u * u + v * v;
    if (d2 < 1) best = Math.max(best, m.h * Math.pow(1 - d2, 1.2));
  }
  return best;
}

/** One unit mat: a flattened, lumpy dome of radius 1 and height 1 with a ragged rim that tucks under the ground; its vertex colours mottle the instance's colour. */
function matGeometry() {
  /** @type {number[]} */ const pos = [], col = [], idx = [];
  const dark = new THREE.Color(0.38, 0.32, 0.3), stem = new THREE.Color(0.62, 0.66, 0.46), fleck = new THREE.Color(1.3, 1.1, 1.25), rim = new THREE.Color(0.55, 0.56, 0.42), c = new THREE.Color();
  pos.push(0, 0.9, 0); col.push(1, 1, 1);
  for (let k = 1; k <= RINGS; k++) {
    for (let j = 0; j < SEGS; j++) {
      const a = (j + (k % 2) * 0.5) / SEGS * Math.PI * 2, rag = k === RINGS ? 0.78 + 0.34 * hash01(j, k, 7) : 1;
      const r = (k / RINGS) * rag * (0.9 + 0.2 * hash01(j, k, 3)), lump = 0.65 + hash01(j, k, 11) * 0.7;
      const y = k === RINGS ? -0.3 : Math.pow(1 - (k / RINGS) ** 2, 1.2) * lump;
      pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
      const t = hash01(j, k, 19);
      c.setRGB(1, 1, 1).lerp(dark, t < 0.4 ? 0.6 : 0.2 * t).lerp(stem, t > 0.5 && t < 0.62 ? 0.7 : 0).lerp(fleck, t > 0.86 ? 0.8 : 0);
      if (k === RINGS) c.lerp(rim, 0.55);
      col.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < SEGS; j++) idx.push(0, 1 + ((j + 1) % SEGS), 1 + j);
  for (let k = 1; k < RINGS; k++) {
    const a0 = 1 + (k - 1) * SEGS, b0 = 1 + k * SEGS;
    for (let j = 0; j < SEGS; j++) {
      const a = a0 + j, a1 = a0 + ((j + 1) % SEGS), b = b0 + j, b1 = b0 + ((j + 1) % SEGS);
      if (k % 2) idx.push(a, a1, b1, a, b1, b); else idx.push(a, a1, b, a1, b1, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** The mats as one instanced mesh, with the plant parts' { object, update, dispose } shape. The 'lite' tier draws none. */
export function makeHeatherMats(/** @type {readonly HeatherMat[]} */ mats, /** @type {{ tier?: unknown }} */ o = {}) {
  const group = new THREE.Group();
  group.name = 'scottishhighlands:heather-mat';
  const keep = o.tier === 'lite' ? [] : mats;
  const geometry = matGeometry(), material = litMaterial(0xffffff, { vertexColors: true, roughness: 1 });
  const mesh = new THREE.InstancedMesh(geometry, material, Math.max(1, keep.length));
  mesh.name = 'scottishhighlands:heather-mat';
  mesh.count = keep.length;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), at = new THREE.Vector3(), sc = new THREE.Vector3(), tint = new THREE.Color();
  keep.forEach((m, i) => {
    mesh.setMatrixAt(i, m4.compose(at.set(m.x, 0, m.z), q.setFromAxisAngle(up, m.yaw), sc.set(m.rx, m.h, m.rz)));
    mesh.setColorAt(i, tint.setHex(m.colour).offsetHSL(0, -0.24, -0.05 + (hash01(m.x, m.z, 5) - 0.5) * 0.06)); // duller and darker than the sprigs: the woody mat under the flowers
  });
  mesh.computeBoundingSphere();
  if (keep.length) group.add(mesh);
  return { object: group, update() {}, dispose() { group.clear(); geometry.dispose(); material.dispose(); }, stats: { count: keep.length, trianglesEach: idxCount(geometry) / 3 } };
}
const idxCount = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : 0);
