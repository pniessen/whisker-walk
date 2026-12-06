// The guided first walk's follow step: is the guide in the picture, and turning the view to her. The view never turns by itself, and
// she trots off to one side, so the check is made again while the child stands still, not only when the step starts. A phone held
// upright shows only about 18 degrees to each side, so "in the picture" is a good way inside it.
import { Vector3 } from 'three';

export const VIEW_FRACTION = 0.6;   // the guide counts as in view inside this much of the half-angle the screen shows
export const TURN_GAP_S = 1.5;      // at least this long between two turns
export const OUT_TURN_S = 2.5;      // out of the picture this long, the view turns even while she walks
export const TURNS_MAX = 5;         // turns in one follow step (a nudge gives it more)

/** @typedef {{ x: number, z: number }} Point */
/** @typedef {{ fov?: number, aspect?: number, position: Point, getWorldDirection: (v: Vector3) => Vector3 }} Eye */
const ahead = new Vector3();

/** Whether `p` is inside the middle of the picture the camera really shows (true with no camera to ask). @param {Eye | undefined} camera @param {Point} p */
export function guideInView(camera, p) {
  if (!camera?.getWorldDirection || !camera.position) return true;
  const half = Math.atan(Math.tan(((camera.fov || 70) * Math.PI) / 360) * (camera.aspect || 0.46));
  camera.getWorldDirection(ahead).setY(0).normalize();
  const dx = p.x - camera.position.x, dz = p.z - camera.position.z;
  const len = Math.hypot(dx, dz) || 1;
  return ahead.x * (dx / len) + ahead.z * (dz / len) > Math.cos(Math.min(half * VIEW_FRACTION, 0.6));
}

/** Turns the view so the guide lies ahead of her, unless she is in the picture already. Returns whether it turned. @param {Eye | undefined} camera @param {{ setViewYaw?: (yaw: number) => void }} player @param {Point} cat @param {Point} guide */
export function showGuide(camera, player, cat, guide) {
  if (guideInView(camera, guide) || !player?.setViewYaw) return false;
  player.setViewYaw(Math.atan2(cat.x - guide.x, cat.z - guide.z));
  return true;
}
