// What a carried thing looks like, the half that comes with the walk (carrylook.js is the start-up half). The follow camera is behind her, so a
// small thing is hidden by her own head: it is laid crosswise (its longest side across her face) and drawn big enough to stick out both sides.
// It bobs as she walks. Importing this file puts it to work.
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
  const m = { base: mesh.scale.clone(), set: new THREE.Vector3(), lay: new THREE.Quaternion(), mid: new THREE.Vector3(), x: NaN, z: 0, walked: 0, grow: 1 };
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
  m.grow = Math.min(MAX_GROW, Math.max(1, CARRY_SPAN / big));
  m.mid.multiplyScalar(m.grow);
  if (m.mid.lengthSq() < 1e-6) m.mid.setScalar(0);
  return m;
}

// After placeInMouth has put it at her mouth: its size, its lie across her face, its middle on the spot, and the bob.
function fit(/** @type {THREE.Object3D} */ mesh, /** @type {THREE.Object3D} */ holder) {
  let m = mesh.userData.inMouth;
  if (!m || !mesh.scale.equals(m.set)) { // (new in her mouth, or its owner drew it anew since; its turn is read as it lay)
    m = mesh.userData.inMouth = measure(mesh);
    mesh.scale.copy(m.base).multiplyScalar(m.grow);
    m.set.copy(mesh.scale);
  }
  mesh.quaternion.multiply(m.lay);
  mesh.position.sub(_v.copy(m.mid).applyQuaternion(mesh.quaternion));
  const step = Math.hypot(holder.position.x - m.x, holder.position.z - m.z);
  m.walked = step < 0.5 ? m.walked + step : 0; // (the first frame and a jump of place: no bob)
  m.x = holder.position.x;
  m.z = holder.position.z;
  mesh.position.y += BOB * Math.abs(Math.sin(m.walked * Math.PI * 2.5));
}

carryLook.fit = fit;
