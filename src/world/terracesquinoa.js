// ANDEAN TERRACES: THE QUINOA ROWS (a beauty pass). Four short rows of quinoa on the high terrace's east half: a thin green stalk and a fat club of a seed head, red, crimson, orange or gold, in
// patches (a plant's colour is a hash of its clump). ONE merged, non-casting mesh of vertex colours (one draw, under 900 triangles), static: no update, no light, no collider, no random draw (hash01 only).
// The lower tiers keep every other plant; the bare tier draws none. Reduced motion changes nothing (it never moves). An ordinary food plant, nothing more.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { paint, place } from './hollowkit.js';
import * as P from './terracesplan.js';

export const QUINOA = Object.freeze({ rows: 4, perRow: 8, x0: 1.6, step: 1.15, z0: -20.4, rowGap: 1.2, y: 4.8, maxTriangles: 900 });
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

/** One plant: a three-sided stalk and a fat, blunt five-sided club of a head. */
function plantGeometry(/** @type {ReturnType<typeof quinoaPlan>[number]} */ p) {
  const headH = 0.3 + hash01(p.x, p.z, 207) * 0.16, stalkH = p.h - headH * 0.5;
  const stalk = new THREE.CylinderGeometry(0.016, 0.035, stalkH, 3, 1, true).translate(0, stalkH / 2, 0);
  const club = new THREE.CylinderGeometry(0.07 + p.fat, 0.045 + p.fat * 0.6, headH, 5, 1, false).translate(0, stalkH + headH / 2 - 0.12, 0); // blunt and fat, closed at both ends
  const hex = HEADS[p.head];
  const parts = [paint(stalk, STALK, 0), paint(club, hex, p.lean * 8)];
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
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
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
