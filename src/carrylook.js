// What a carried thing looks like (clarity pass): the ONE way anything is drawn in a cat's mouth. This is the start-up half: where her mouth is,
// and giving a thing back its own size. How big it is drawn, which way it lies and its bob are carryfit.js, which comes with the walk.
// Render only: nothing here decides what she holds.
import * as THREE from 'three';

// In the head's local space: just below and in front of the nose.
export const MOUTH = new THREE.Vector3(0, -0.08, -0.24);
const HEADLESS_LIFT = 0.3; // metres above the holder's position when it has no head

export const carryLook = { fit: /** @type {((mesh: THREE.Object3D, holder: THREE.Object3D) => void) | null} */ (null) };

// placeInMouth(mesh, holder): puts `mesh` at the holder's mouth (its head's MOUTH point, turned with the head), or just above a headless holder.
export function placeInMouth(/** @type {THREE.Object3D} */ mesh, /** @type {THREE.Object3D} */ holder) {
  mesh.userData.turn ??= mesh.quaternion.clone();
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
  carryLook.fit?.(mesh, holder);
}

// Out of her mouth: its own size and turn again (nothing to do for a mesh that was never held).
export function leaveMouth(/** @type {THREE.Object3D | null | undefined} */ mesh) {
  if (!mesh?.userData?.turn) return;
  if (mesh.userData.inMouth) mesh.scale.copy(mesh.userData.inMouth.base);
  mesh.quaternion.copy(mesh.userData.turn);
  delete mesh.userData.inMouth;
  delete mesh.userData.turn;
}

// carryAt(mesh, session, at): the same for a place's own mission, which knows her by `session.cat`. A walk with no cat model gets the thing just ahead of `at`.
export function carryAt(/** @type {THREE.Object3D} */ mesh, /** @type {unknown} */ session, /** @type {{ x: number, y?: number, z: number }} */ at) {
  const cat = /** @type {{ cat?: { isObject3D?: boolean, rotation?: { y: number } } } | null | undefined} */ (session)?.cat;
  if (cat?.isObject3D) return placeInMouth(mesh, /** @type {THREE.Object3D} */ (cat));
  const yaw = cat?.rotation?.y ?? 0;
  mesh.position.set(at.x - Math.sin(yaw) * 0.45, (at.y ?? 0) + 0.55, at.z - Math.cos(yaw) * 0.45);
}
