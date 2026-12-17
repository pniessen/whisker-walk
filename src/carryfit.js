// What a carried thing looks like, the half that comes with the walk (carrylook.js is the start-up half). The follow camera is behind her, so a
// small thing is hidden by her own head: it is laid crosswise (its longest side across her face) and drawn big enough to stick out both sides.
// A small thing that must stay small says so (userData.carrySpan: the egg). It bobs as she walks. Only this sizes what she holds: `mesh.userData.heldBoost` (the job cue's, jobs/cuejob.js) is a factor it applies. Importing this file puts it to work.
import * as THREE from 'three';
import { carryLook } from './carrylook.js';

export const CARRY_SPAN = 0.8; // metres across: well past both sides of a cat’s head, seen from behind her
const MAX_GROW = 7; // (a thing already wider than CARRY_SPAN keeps its own size)
const BOB = 0.02; // metres, once every 0.4 m she walks

const _box = new THREE.Box3();
const _part = new THREE.Box3();
const _v = new THREE.Vector3();
const QUARTER = Math.PI / 2;

// Its own size and middle as it stands (a halo or a glint is not the thing), and how to lay it crosswise (a creature stays upright).
function measure(/** @type {THREE.Object3D} */ mesh) {
  const m = { span: /** @type {number} */ (mesh.userData.carrySpan ?? CARRY_SPAN), base: mesh.scale.clone(), set: new THREE.Vector3(), lay: new THREE.Quaternion(), mid: new THREE.Vector3(), off: new THREE.Vector3(), big: Infinity, boost: NaN, x: NaN, z: 0, walked: 0 };
  const at = mesh.position.clone(), was = mesh.quaternion.clone();
  mesh.position.setScalar(0);
  mesh.quaternion.identity();
  mesh.updateWorldMatrix(false, true);
  _box.makeEmpty();
  let creature = false;
  mesh.traverse((o) => {
    const part = /** @type {THREE.Mesh} */ (o);
    if (part.userData.parts) creature = true;
    if (!part.isMesh || part.name === 'halo' || /** @type {THREE.Material} */ (part.material)?.opacity < 0.4) return;
    if (!part.geometry.boundingBox) part.geometry.computeBoundingBox();
    _box.union(_part.copy(/** @type {THREE.Box3} */ (part.geometry.boundingBox)).applyMatrix4(part.matrixWorld));
  });
  mesh.position.copy(at);
  mesh.quaternion.copy(was);
  if (_box.isEmpty()) return m;
  const { x, y, z } = _box.getSize(_v);
  const big = Math.max(x, y, z);
  _box.getCenter(m.mid);
  if (!creature && big > x * 1.2) m.lay.setFromAxisAngle(_v.set(0, y === big ? 0 : 1, y === big ? 1 : 0), QUARTER);
  m.big = big;
  return m;
}

// The size it is drawn at, and its middle at that size: the boost first, then up to CARRY_SPAN if it is still smaller than that.
function size(/** @type {ReturnType<typeof measure>} */ m, /** @type {number} */ boost) {
  const k = boost * Math.min(MAX_GROW, Math.max(1, m.span / (m.big * boost)));
  m.boost = boost;
  m.set.copy(m.base).multiplyScalar(k);
  m.off.copy(m.mid).multiplyScalar(k);
  if (m.off.lengthSq() < 1e-6) m.off.setScalar(0);
}

// After placeInMouth has put it at her mouth: its size, its lie across her face, its middle on the spot, and the bob.
function fit(/** @type {THREE.Object3D} */ mesh, /** @type {THREE.Object3D} */ holder) {
  if (mesh.userData.ownFit) return; // its owner lays and sizes it (the Woods' kitten, by the scruff)
  let m = mesh.userData.inMouth;
  // Measured when new in her mouth, or when its owner drew it anew at another size (its own size given back is not that); its turn is read as it lay.
  if (!m || !(mesh.scale.equals(m.set) || mesh.scale.equals(m.base))) m = mesh.userData.inMouth = measure(mesh);
  const boost = mesh.userData.heldBoost ?? 1;
  if (boost !== m.boost) size(m, boost);
  mesh.scale.copy(m.set);
  mesh.quaternion.multiply(m.lay);
  mesh.position.sub(_v.copy(m.off).applyQuaternion(mesh.quaternion));
  const step = Math.hypot(holder.position.x - m.x, holder.position.z - m.z);
  m.walked = step < 0.5 ? m.walked + step : 0; // (the first frame and a jump of place: no bob)
  m.x = holder.position.x;
  m.z = holder.position.z;
  mesh.position.y += BOB * Math.abs(Math.sin(m.walked * Math.PI * 2.5));
}

carryLook.fit = fit;
