// The 3-D loading screen's cat bed (ending 'nap'): a soft round cushion with a raised rim, a little longer than wide, along her path (z).
import * as THREE from 'three';

/** `r` the rim's middle (z; x is `squash` of it), `tube` its thickness, `puff` its height over its thickness, `floor` the cushion's top. Metres. */
export const BED = Object.freeze({ r: 0.63, tube: 0.085, squash: 0.82, puff: 0.9, floor: 0.045 });

const clamp01 = (/** @type {number} */ x) => Math.min(1, Math.max(0, x));

/** How far a point on the floor is from the rim's middle line, metres. @param {number} dx from the bed's middle @param {number} dz */
export const fromRim = (dx, dz) => Math.hypot(dx / BED.squash, dz) - BED.r;

/** A padded ring: a torus laid flat, its tube swelling between ten soft seams. @param {number} r @param {number} tube @param {number} swell */
function ring(r, tube, swell) {
  const g = new THREE.TorusGeometry(r, tube, 12, 80).rotateX(Math.PI / 2);
  const p = g.attributes.position, v = new THREE.Vector3(), core = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const a = Math.atan2(v.z, v.x);
    core.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    v.sub(core).multiplyScalar(1 + swell * (Math.sqrt(Math.abs(Math.sin(5 * a))) - 0.75)).add(core);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

export function createBed() {
  const bed = new THREE.Group(); bed.name = 'bed'; bed.visible = false;
  const soft = (/** @type {number} */ color) => new THREE.MeshLambertMaterial({ color });
  const add = (/** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.Material} */ mat, y = 0) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.scale.x = BED.squash; bed.add(m); return m; };
  const shade = add(new THREE.CircleGeometry(BED.r + BED.tube + 0.04, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x20301c, transparent: true, opacity: 0.2 }), 0.003);
  shade.name = 'bed-shadow';
  const rim = add(ring(BED.r, BED.tube, 0.2), soft(0xd9684a), BED.tube * BED.puff);
  rim.scale.y = BED.puff; rim.name = 'bed-rim';
  add(ring(BED.r, 0.011, 0), soft(0xffd29a), 2 * BED.tube * BED.puff - 0.004).name = 'bed-piping';
  add(new THREE.CylinderGeometry(BED.r, BED.r, 0.03, 40), soft(0xb24f3b), 0.019);
  // the cushion: a low dome whose top is the floor she lies on
  const cushion = add(new THREE.SphereGeometry(1, 40, 10, 0, Math.PI * 2, 0, Math.PI / 2), soft(0xf7c58f), 0.02);
  cushion.scale.set((BED.r - BED.tube * 0.5) * BED.squash, BED.floor - 0.02, BED.r - BED.tube * 0.5);
  cushion.name = 'bed-cushion';
  bed.userData.cushion = cushion;
  return bed;
}

/**
 * Places the bed: `up` 0..1 as it puffs in (sliding up from her far side, a little past its size and back), `dip` metres the cushion
 * gives under her. @param {THREE.Object3D} bed @param {{ up: number, dip: number, z: number } | null} f null: not in this ending
 */
export function placeBed(bed, f) {
  const u = f ? clamp01(f.up) : 0;
  bed.visible = u > 0;
  if (!f || !bed.visible) return;
  const k = 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2; // ease out, with an overshoot
  bed.position.set(0, 0, f.z - 0.35 * (1 - u) ** 2);
  bed.scale.set(k, k * (1 - 1.5 * f.dip), k);
  bed.userData.cushion.position.y = 0.02 - f.dip;
}

/**
 * Lifts each leg that is over the rim, so she steps over it and not through it. @param {THREE.Object3D} cat @param {number} z the bed's middle
 */
export function stepOver(cat, z) {
  cat.updateMatrixWorld(true);
  const at = new THREE.Vector3();
  for (const leg of cat.userData.parts.legs) {
    leg.getWorldPosition(at);
    const near = clamp01((0.36 - Math.abs(fromRim(at.x, at.z - z))) / 0.16);
    leg.position.y += 0.125 * near * near * (3 - 2 * near);
  }
}

/** How high the cat's tail must stay at a point over the floor (metres): above the cushion inside the bed, above the rim over it and beyond. */
export const clearOfBed = (/** @type {number} */ dx, /** @type {number} */ dz) => (fromRim(dx, dz) > -BED.tube - 0.05 ? 2 * BED.tube * BED.puff + 0.065 : BED.floor + 0.045);
