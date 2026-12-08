// carryAt(mesh, session, at): carrylook.js for a place's own mission, which knows her by `session.cat` (its own module so that it comes with the places, not at start-up).
// A walk with no cat model gets the thing just ahead of `at`.
import { placeInMouth } from './carrylook.js';

export function carryAt(/** @type {import('three').Object3D} */ mesh, /** @type {unknown} */ session, /** @type {{ x: number, y?: number, z: number }} */ at) {
  const cat = /** @type {{ cat?: { isObject3D?: boolean, rotation?: { y: number } } } | null | undefined} */ (session)?.cat;
  if (cat?.isObject3D) return placeInMouth(mesh, /** @type {import('three').Object3D} */ (cat));
  const yaw = cat?.rotation?.y ?? 0;
  mesh.position.set(at.x - Math.sin(yaw) * 0.45, (at.y ?? 0) + 0.55, at.z - Math.cos(yaw) * 0.45);
}
