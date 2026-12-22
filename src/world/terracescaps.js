// ANDEAN TERRACES: THE CAPSTONES (a beauty pass: the landmark and the walls). A lip of long flat stones lies along the top of every terrace face, a hand proud of the face and a little out of line, so each wall ends in a clean edge with a shadow
// under it, as a real retaining wall's coping does. It stops at every flight (the stairs come up through it). ONE merged, non-casting mesh of vertex colours (one draw), static: no update, no light, no collider, no random draw (hash01 only).
// LOW lays stones twice as long (half the triangles, the same lip); LITE and the bare tier lay none (the faces keep their courses). Reduced motion changes nothing (it never moves).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { place } from './hollowkit.js';
import * as P from './terracesplan.js';
import { shade, stoneGeometry } from './terraceswalls.js';

export const CAPS = Object.freeze({ maxTriangles: 1600 });
const STONES = Object.freeze([P.LOOK.stone, P.LOOK.stoneLight, 0xa89578, 0xc2a982, 0xb3a58c]);
export const capsLow = (/** @type {{ name?: string, shadows?: boolean, rung?: number } | null | undefined} */ t) => !!t && (t.name === 'low' || t.shadows === false || (t.rung ?? 0) >= 3);
export const capsNone = (/** @type {{ name?: string, bare?: boolean, rung?: number } | null | undefined} */ t) => !!t && (t.name === 'lite' || t.bare === true || (t.rung ?? 0) >= 7);

/** Every capstone: where it lies, which way its face looks, how long it is (pure; `low` doubles the length). */
export function capPlan(low = false) {
  /** @type {{ x: number, z: number, y: number, yaw: number, len: number, hex: number }[]} */
  const out = [];
  const heads = P.STAIRS.map((f) => ({ x0: f.x0 - f.w / 2 - 0.1, x1: f.x0 + f.w / 2 + 0.1, z: f.z1 }));
  const run = (/** @type {'x' | 'z'} */ axis, /** @type {number} */ at, /** @type {number} */ from, /** @type {number} */ to, /** @type {number} */ y, /** @type {number} */ outSign, /** @type {(u: number) => boolean} */ skip) => {
    const yaw = axis === 'x' ? (outSign > 0 ? 0 : Math.PI) : outSign > 0 ? Math.PI / 2 : -Math.PI / 2;
    let u = from;
    for (let i = 0; u < to - 0.3; i++) {
      const len = Math.min((low ? 2.2 : 1) * (0.95 + hash01(u, at, 301) * 0.55), to - u), mid = u + len / 2;
      if (!skip(mid)) out.push({ x: axis === 'x' ? mid : at, z: axis === 'x' ? at : mid, y, yaw: yaw + (hash01(mid, at, 302) - 0.5) * 0.05, len: len - 0.05, hex: STONES[Math.floor(hash01(mid, at, 303) * STONES.length)] });
      u += len;
    }
  };
  for (const k of P.SLABS) {
    if (k.id === 't1') continue;
    const none = () => false;
    run('x', k.z1, k.x0 - 0.2, k.x1 + 0.2, k.y, 1, (u) => heads.some((h) => h.z === k.z1 && u > h.x0 && u < h.x1));
    run('z', k.x0, k.z0, k.z1, k.y, -1, none);
    run('z', k.x1, k.z0, k.z1, k.y, 1, none);
  }
  return out;
}

/** @param {{ scene: THREE.Object3D, tier?: { name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null, reducedMotion?: boolean }} opts */
export function createTerracesCaps({ scene, tier = null }) {
  if (capsNone(tier)) return { mesh: null, triangles: 0, dispose() {} };
  const parts = capPlan(capsLow(tier)).map((c) => {
    const g = stoneGeometry(c.len, 0.14, 0.5, { bulge: 0.02, bevel: 0.04, ends: false }).translate(0, 0, -0.2);
    return shade(place(g, c.x, c.y - 0.02, c.z, { yaw: c.yaw }), c.hex, { top: 1.14, foot: 0.85, jitter: 0.05, seed: Math.floor(c.x * 5 + c.z) });
  });
  const geo = /** @type {THREE.BufferGeometry} */ (mergeGeometries(parts));
  for (const g of parts) g.dispose();
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.94 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'terraces:caps';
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
