// Fjord Harbour's spruce, the plain stand-in: a spruce of three drooping tiers on a trunk, 52 triangles, for every tree the nature kit leaves out on LOW (about half) and on LITE (all of them), so that every trunk
// (each has a collider in the plan) still carries a crown on every setting. One instanced draw, no wind, nothing at start-up (the fjord's lazy stage loads it). Triangles wind outward (sides: apex, next, this; undersides: centre, this, next).
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { viewClearMaterial } from './natureplantclear.js'; // it clears the view like the kit's own trees

const SIDES = 7, TIERS = /** @type {const} */ ([[0.9, 1.25, 2.1], [1.9, 0.98, 2.1], [2.95, 0.66, 2.05]]); // [base height, base radius, cone height] at scale 1 (a 5 m tree)

/** @param {number[]} out @param {number[]} col @param {number[][]} tri three points @param {number[]} rgb */
const push = (out, col, tri, rgb) => { for (const p of tri) { out.push(...p); col.push(...rgb); } };

/** The one stand-in spruce, at scale 1: three cones with 7 sides and a 5-sided trunk. Flat-shaded, dark underneath. */
export function standInSpruceGeometry() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  const leaf = new THREE.Color(0x28573c), light = [leaf.r * 1.15, leaf.g * 1.15, leaf.b * 1.15], dark = [leaf.r * 0.35, leaf.g * 0.35, leaf.b * 0.35];
  const bark = new THREE.Color(0x4a3a2c), bk = [bark.r, bark.g, bark.b];
  const ring = (/** @type {number} */ n, /** @type {number} */ r, /** @type {number} */ y, /** @type {number} */ rot) => Array.from({ length: n }, (_, i) => [Math.cos(rot + (i / n) * 6.2832) * r, y, Math.sin(rot + (i / n) * 6.2832) * r]);
  const tr = 0.15, trunkTop = 4.2, b = ring(5, tr, 0, 0), t = ring(5, tr * 0.5, trunkTop, 0);
  for (let i = 0; i < 5; i++) { const j = (i + 1) % 5; push(pos, col, [b[i], t[i], b[j]], bk); push(pos, col, [b[j], t[i], t[j]], bk); }
  TIERS.forEach(([y, r, h], k) => {
    const base = ring(SIDES, r, y, k * 0.45), apex = [0, y + h, 0], centre = [0, y + 0.1, 0];
    for (let i = 0; i < SIDES; i++) {
      const j = (i + 1) % SIDES;
      push(pos, col, [apex, base[j], base[i]], light);
      push(pos, col, [centre, base[i], base[j]], dark);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** The stand-ins: one instanced draw for `spots` ({ x, z, scale, yaw }); no mesh at all when there are none. `dispose()` frees it. */
export function makeStandInSpruce(/** @type {{ x: number, z: number, scale: number, yaw: number }[]} */ spots) {
  const group = new THREE.Group();
  group.name = 'fjord:spruce-standin';
  if (!spots.length) return { object: group, dispose() {} };
  const material = viewClearMaterial(litMaterial(0xffffff, { vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })), geometry = standInSpruceGeometry();
  const mesh = new THREE.InstancedMesh(geometry, material, spots.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(), p = new THREE.Vector3();
  spots.forEach((o, i) => { q.setFromAxisAngle(up, o.yaw); m.compose(p.set(o.x, 0, o.z), q, s.setScalar(o.scale)); mesh.setMatrixAt(i, m); });
  mesh.name = 'fjord:spruce-standin';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  group.add(mesh);
  return { object: group, dispose() { group.remove(mesh); geometry.dispose(); material.dispose(); mesh.dispose(); } };
}
