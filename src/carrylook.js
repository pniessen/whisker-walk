// What a carried thing looks like (clarity pass): the ONE way anything is drawn in a cat's mouth. The follow camera is behind her, so a small
// thing is hidden by her own head: it is laid crosswise (its longest side across her face) and drawn big enough to stick out both sides.
// It bobs as she walks. leaveMouth() gives the mesh its own size and turn back. Render only: nothing here decides what she holds.
import * as THREE from 'three';

// In the head's local space: just below and in front of the nose.
export const MOUTH = new THREE.Vector3(0, -0.08, -0.24);
export const CARRY_SPAN = 0.55; // metres across: wider than a cat's head
const MAX_GROW = 5; // (a thing already wider than CARRY_SPAN keeps its own size)
const BOB = 0.02; // metres, once every 0.4 m she walks
const HEADLESS_LIFT = 0.3; // metres above the holder's position when it has no head

const _box = new THREE.Box3();
const _part = new THREE.Box3();
const _v = new THREE.Vector3();
const QUARTER = Math.PI / 2;

// Its own size and middle as it stands (a halo or a glint is not the thing), and how to lay it crosswise (a creature stays upright).
function measure(/** @type {THREE.Object3D} */ mesh) {
  const m = { base: mesh.scale.clone(), turn: mesh.quaternion.clone(), set: new THREE.Vector3(), lay: new THREE.Quaternion(), mid: new THREE.Vector3(), x: NaN, z: 0, walked: 0, grow: 1 };
  const at = mesh.position.clone();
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
  mesh.quaternion.copy(m.turn);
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

// placeInMouth(mesh, holder): puts `mesh` at the holder's mouth (its head's MOUTH point, turned with the head), or just above a headless holder.
export function placeInMouth(/** @type {THREE.Object3D} */ mesh, /** @type {THREE.Object3D} */ holder) {
  let m = mesh.userData.inMouth;
  if (!m || !mesh.scale.equals(m.set)) { // (new in her mouth, or its owner drew it anew since)
    m = mesh.userData.inMouth = measure(mesh);
    mesh.scale.copy(m.base).multiplyScalar(m.grow);
    m.set.copy(mesh.scale);
  }
  const head = holder.userData?.parts?.head;
  if (head) {
    head.updateWorldMatrix(true, false);
    head.localToWorld(mesh.position.copy(MOUTH));
    head.getWorldQuaternion(mesh.quaternion);
  } else {
    holder.updateWorldMatrix(true, false);
    holder.getWorldPosition(mesh.position).y += HEADLESS_LIFT;
    mesh.quaternion.identity();
  }
  mesh.quaternion.multiply(m.lay);
  mesh.position.sub(_v.copy(m.mid).applyQuaternion(mesh.quaternion));
  const step = Math.hypot(holder.position.x - m.x, holder.position.z - m.z);
  m.walked = step < 0.5 ? m.walked + step : 0; // (the first frame and a jump of place: no bob)
  m.x = holder.position.x;
  m.z = holder.position.z;
  mesh.position.y += BOB * Math.abs(Math.sin(m.walked * Math.PI * 2.5));
}

// Out of her mouth: its own size and turn again (nothing to do for a mesh that was never held).
export function leaveMouth(/** @type {THREE.Object3D | null | undefined} */ mesh) {
  const m = mesh?.userData?.inMouth;
  if (!mesh || !m) return;
  delete mesh.userData.inMouth;
  mesh.scale.copy(m.base);
  mesh.quaternion.copy(m.turn);
}
