// The camera never turns by itself, and she may arrive facing anywhere. This turns the view once, when something she should see is
// off the picture: the camera goes behind her and `target` lies beyond her. Nothing is turned when `target` is in the picture already
// (a phone held upright sees only about 25 degrees to each side). The caller keeps its own "only once".
import { Vector3 } from 'three';

/** @typedef {{ x: number, z: number }} Point */
/** @typedef {{ camera?: { position: Point, getWorldDirection?: (v: Vector3) => Vector3 }, player?: { setViewYaw?: (yaw: number) => void } }} Viewer */

const ahead = new Vector3();
export const IN_PICTURE = 0.9; // cosine of the angle off the camera's heading

/** Whether `target` is in the picture (true when there is no camera to ask). @param {Viewer | undefined} walk @param {Point} target */
export function inPicture(walk, target) {
  const camera = walk?.camera;
  if (!camera?.getWorldDirection || !camera.position) return true;
  camera.getWorldDirection(ahead).setY(0).normalize();
  const dx = target.x - camera.position.x, dz = target.z - camera.position.z;
  const len = Math.hypot(dx, dz) || 1;
  return ahead.x * (dx / len) + ahead.z * (dz / len) > IN_PICTURE;
}

/** Turns the view so `target` lies ahead of her, unless it does already. Returns whether it turned. @param {Viewer | undefined} walk @param {Point} cat @param {Point} target */
export function turnToward(walk, cat, target) {
  if (inPicture(walk, target) || !walk?.player?.setViewYaw) return false;
  walk.player.setViewYaw(Math.atan2(cat.x - target.x, cat.z - target.z));
  return true;
}
