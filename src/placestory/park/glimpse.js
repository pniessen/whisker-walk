// The Blackbirds' Tree: the day's glimpse. The first time the day's new thing shows (the half-nest, the eggs, the chicks, a
// fledgling, the family) the view eases to it, holds there for three seconds and eases back, so a child who walked in looking the
// other way still sees the change as it happens, and has time to take it in. Written after the walk's own camera each frame (afterCamera, boot/walkframe.js); the cat is never
// held. Skipped under reduced motion; a drag of the view or any touch of the controls ends it at once. Nothing is saved.
import * as THREE from 'three';
import { NEST, FAMILY, FLEDGE } from './spots.js';

const IN = 0.8, OUT = 0.8; // seconds easing in, and back
const HOLD = 3; // seconds on the thing
export const GLIMPSE_S = IN + HOLD + OUT;
const STAND_OFF = 6.5; // metres from the thing, on the side the camera is already on
const RISE = 1.4;

/** Where the day's new thing is, by the stage that is open (0 the pair, 1 the half-nest, 2 the eggs, 3 the chicks, 4 a fledgling, 5 the family). */
export function glimpseMark(/** @type {number} */ no) {
  if (no < 0 || no > 5) return null;
  if (no === 4) return { x: FLEDGE[0].from.x, y: 0.4, z: FLEDGE[0].from.z };
  if (no === 5) return { x: FAMILY[0].x, y: 0.5, z: FAMILY[0].z };
  return { x: NEST.x, y: NEST.y + 0.2, z: NEST.z };
}

/** How far the view has gone toward the glimpse at second `t`: 0 to 1 and back to 0, smooth. */
export function weightAt(/** @type {number} */ t, total = GLIMPSE_S) {
  if (t <= 0 || t >= total) return 0;
  const w = t < IN ? t / IN : t > total - OUT ? (total - t) / OUT : 1;
  return w * w * (3 - 2 * w);
}

/**
 * @param {{ camera?: THREE.Camera, player?: { viewYaw?: () => number, inputActive?: boolean } }} walk
 * @param {boolean} reduced
 */
export function createGlimpse(walk, reduced) {
  const cam = walk.camera;
  const target = new THREE.Vector3(), from = new THREE.Vector3(), shot = new THREE.Vector3(), aim = new THREE.Vector3(), keep = new THREE.Vector3();
  let t = -1, lastYaw = NaN, cat = { x: 0, y: 0, z: 0 };
  const off = () => { t = -1; };
  return {
    /** Begin, at the mark; false when it will not play (reduced motion, no camera). */
    start(/** @type {{ x: number, y: number, z: number }} */ at) {
      if (reduced || !cam?.position?.isVector3) return false;
      target.set(at.x, at.y, at.z);
      t = 0; lastYaw = NaN;
      return true;
    },
    /** @param {{ x: number, y: number, z: number }} p the cat */
    afterCamera(/** @type {number} */ dt, p) {
      if (t < 0 || !cam) return;
      const yaw = walk.player?.viewYaw?.();
      if (Number.isFinite(yaw) && Number.isFinite(lastYaw) && Math.abs(Number(yaw) - lastYaw) > 1e-3) { off(); return; }
      if (Number.isFinite(yaw)) lastYaw = Number(yaw);
      if (walk.player?.inputActive) { off(); return; }
      t += dt;
      if (t >= GLIMPSE_S) { off(); return; }
      cat = p;
      const k = weightAt(t);
      from.copy(cam.position);
      // the shot: the camera's own side of the thing, STAND_OFF away and a little above it
      shot.copy(from).sub(target); shot.y = 0;
      if (shot.lengthSq() < 1e-4) shot.set(0, 0, 1);
      shot.normalize().multiplyScalar(STAND_OFF).add(target); shot.y = target.y + RISE;
      cam.position.copy(from).lerp(shot, k);
      keep.set(cat.x, cat.y + 0.4, cat.z);
      aim.copy(keep).lerp(target, k);
      cam.lookAt(aim);
    },
    get active() { return t >= 0; },
    get t() { return t; },
    stop: off,
  };
}
