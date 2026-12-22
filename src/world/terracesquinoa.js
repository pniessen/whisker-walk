// ANDEAN TERRACES: THE QUINOA ROWS (a beauty pass). Four short rows of quinoa on the high terrace's east half: a thin green stalk with broad leaves and a loose, tapering plume of small clusters (some nodding), red, crimson, orange or gold, in
// patches (a plant's colour is a hash of its clump). ONE merged, non-casting mesh of vertex colours (one draw, under 2,500 triangles), static: no update, no light, no collider, no random draw (hash01 only).
// The lower tiers keep every other plant; the bare tier draws none. Reduced motion changes nothing (it never moves). An ordinary food plant, nothing more.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { paint, place } from './hollowkit.js';
import * as P from './terracesplan.js';

export const QUINOA = Object.freeze({ rows: 4, perRow: 10, x0: 1.6, step: 0.8, z0: -20.4, rowGap: 1.0, y: 4.8, maxTriangles: 2500 });
const STALK = 0x7c9a45;
const HEADS = Object.freeze([0xb02f3c, 0x8e2438, 0xe0a82e, 0xd98a2b, 0xc43d3a]);
export const quinoaLow = (/** @type {{ name?: string, shadows?: boolean, rung?: number } | null | undefined} */ t) => !!t && (t.name === 'low' || t.shadows === false || (t.rung ?? 0) >= 3);
export const quinoaBare = (/** @type {{ bare?: boolean, rung?: number } | null | undefined} */ t) => !!t && (t.bare === true || (t.rung ?? 0) >= 7);

/** The plants: where each stands, how tall, how it leans and its head's colour (pure; `low` keeps every other plant of a row). */
export function quinoaPlan(low = false) {
  /** @type {{ x: number, z: number, h: number, lean: number, lean2: number, fat: number, head: number }[]} */
  const out = [];
  for (let r = 0; r < QUINOA.rows; r++) {
    for (let i = 0; i < QUINOA.perRow; i++) {
      if (low && i % 2) continue;
      const x = QUINOA.x0 + i * QUINOA.step + (hash01(i, r, 201) - 0.5) * 0.2;
      const z = QUINOA.z0 - r * QUINOA.rowGap + 0.14 * Math.sin(x * 0.5 + r) + (hash01(i, r, 202) - 0.5) * 0.12;
      out.push({ x, z, h: 0.8 + hash01(i, r, 203) * 0.3, lean: (hash01(i, r, 204) - 0.5) * 0.24, lean2: (hash01(i, r, 205) - 0.5) * 0.24, fat: hash01(i, r, 208) * 0.035, head: Math.floor(hash01(Math.floor(i / 3), r, 206) * HEADS.length) });
    }
  }
  return out;
}

/** A small tapering cluster (four-sided cone, base at the origin) pointing out from the plume's axis by `tilt`, turned `az` about it, standing at height `y`. */
function cluster(/** @type {number} */ len, /** @type {number} */ rad, /** @type {number} */ tilt, /** @type {number} */ az, /** @type {number} */ y) {
  return new THREE.ConeGeometry(rad, len, 3, 1, true).translate(0, len / 2, 0).rotateZ(-tilt).rotateY(az).translate(0, y, 0);
}

/** A broad leaf: a flat diamond, base at the origin, reaching out and drooping (double-sided material). */
function leaf(/** @type {number} */ len, /** @type {number} */ wide, /** @type {number} */ az, /** @type {number} */ y, /** @type {number} */ droop) {
  const g = new THREE.BufferGeometry();
  const v = [0, 0, 0, wide, len * 0.4, 0, 0, len, 0, -wide, len * 0.4, 0]; // in the xy plane
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g.rotateY(0.5).rotateZ(-(1.15 + droop)).rotateY(az).translate(0, y, 0);
}

/** One plant: a thin stalk with a few broad leaves, and a loose plume of small clusters that fattens low and tapers to a point; some plumes nod over. */
function plantGeometry(/** @type {ReturnType<typeof quinoaPlan>[number]} */ p) {
  const plumeH = 0.46 + hash01(p.x, p.z, 207) * 0.22, stalkH = p.h - plumeH * 0.55;
  const hex = HEADS[p.head], tip = hash01(p.x, p.z, 210), nod = tip < 0.45 ? 0.5 + hash01(p.x, p.z, 211) * 0.7 : tip < 0.6 ? 0.2 : 0;
  const az0 = hash01(p.x, p.z, 212) * 6.28, wide = 0.07 + p.fat * 1.4;
  const parts = [paint(new THREE.CylinderGeometry(0.014, 0.034, stalkH, 3, 1, true).translate(0, stalkH / 2, 0), STALK, 0)];
  for (let k = 0; k < 3; k++) {
    const ly = stalkH * (0.18 + k * 0.24), len = (0.26 - k * 0.05) * (0.9 + hash01(p.x, p.z, 213 + k) * 0.3);
    parts.push(paint(leaf(len, len * 0.3, az0 + k * 2.4, ly, hash01(p.x, p.z, 216 + k) * 0.3), 0x6d8f3c, k + p.lean * 6));
  }
  // the plume, built upright from its foot, then bent over at its foot for the nodding ones
  const plume = [paint(new THREE.CylinderGeometry(0.006, 0.016, plumeH, 3, 1, true).translate(0, plumeH / 2, 0), STALK, 1)];
  const levels = 6;
  for (let k = 0; k < levels; k++) {
    const t = k / levels, len = 0.17 - t * 0.07 + p.fat, rad = 0.06 - t * 0.02 + p.fat * 0.3, tilt = 0.85 - t * 0.55;
    for (let s = 0; s < 2; s++) plume.push(paint(cluster(len, rad, tilt + s * 0.12, az0 + k * 2.4 + s * 3.14, plumeH * (0.06 + t * 0.78)), hex, k + s * 2 - 3));
  }
  plume.push(paint(cluster(0.14, 0.04, 0.05, az0, plumeH * 0.88), hex, 2)); // the pointed tip
  const top = /** @type {THREE.BufferGeometry} */ (mergeGeometries(plume));
  for (const q of plume) q.dispose();
  top.rotateX(nod).translate(0, stalkH - 0.04, 0);
  parts.push(top);
  const g = /** @type {THREE.BufferGeometry} */ (mergeGeometries(parts));
  for (const q of parts) q.dispose();
  return place(g, p.x, QUINOA.y, p.z, { pitch: p.lean, roll: p.lean2 });
}

/** @param {{ scene: THREE.Object3D, tier?: { name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null, reducedMotion?: boolean }} opts */
export function createTerracesQuinoa({ scene, tier = null }) {
  if (quinoaBare(tier)) return { mesh: null, triangles: 0, dispose() {} };
  const plan = quinoaPlan(quinoaLow(tier));
  const parts = plan.map(plantGeometry);
  const geo = /** @type {THREE.BufferGeometry} */ (mergeGeometries(parts));
  for (const g of parts) g.dispose();
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'terraces:quinoa';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  scene.add(mesh);
  let done = false;
  return {
    mesh,
    triangles: geo.attributes.position.count / 3,
    dispose() {
      if (done) return;
      done = true;
      scene.remove(mesh);
      geo.dispose();
      mat.dispose();
    },
  };
}
