// Where a story's own carried thing sits (these never go in the walk's mouth slot): at the cat's mouth, by the same helper the
// walk's carried things use. The thing keeps its own turn, so setting it down again is as before. A cat with no head (a stand-in)
// has it just in front of her: a cat looks down -sin/-cos of its yaw (player.js turns the avatar to atan2(vx, vz) + PI).
import * as THREE from 'three';
import { placeInMouth } from '../carryables.js';

const turned = new THREE.Quaternion();

/** @param {THREE.Object3D} thing @param {{ rotation?: { y: number }, userData?: { parts?: { head?: THREE.Object3D } } } | undefined} cat @param {{ x: number, z: number }} at @param {number} y @param {number} [middle] how far the thing's middle is above its own origin */
export function carryAtMouth(thing, cat, at, y, middle = 0) {
  if (cat?.userData?.parts?.head) {
    turned.copy(thing.quaternion);
    placeInMouth(thing, /** @type {THREE.Object3D} */ (/** @type {unknown} */ (cat)));
    thing.quaternion.copy(turned);
    thing.position.y -= middle;
    return;
  }
  const yaw = cat?.rotation?.y ?? 0;
  thing.position.set(at.x - Math.sin(yaw) * 0.5, y, at.z - Math.cos(yaw) * 0.5);
}
