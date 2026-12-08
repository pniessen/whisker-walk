// Mochi's camera (slice 2). Two things, both eased and both gone the moment the child drags the view:
//   hold  during one of her beats, with no drag for two seconds, the view eases to hold both cats (the couch camera's maths,
//         src/coop/framing.js). Used by the Up and Hush lessons and the pay-offs.
//   shot  a fixed view the Hayloft asks for: the glimpse at the hay door, the three-quarter view of the stack while the cat is on
//         it, the view that opens over the Farm.
// Called once a frame after player.update, as longdry/climbview.js is. The walk's own camera is never moved by this, only
// pulled toward a place by a weight that rises while it is wanted and falls when it is not.
import * as THREE from 'three';
import { DEFAULT_ZOOM_STEP, MAX_ZOOM_STEP } from '../../camzoom.js';
import { CAT_LOOK_Y } from '../../cat/model.js';

export const IDLE_S = 2; // no drag for this long before the view eases to hold both cats
export const IN_RATE = 1.6; // weight per second while wanted
export const OUT_RATE = 3; // and back, when not
const PITCH = 0.18; // the walk camera's usual pitch (catcam.js)

/** @typedef {{ x: number, y: number, z: number }} V3 */
/** @typedef {{ pos: V3, look: V3 }} Shot */

/** @param {{ camera?: THREE.Camera & { fov?: number, aspect?: number }, player?: { viewYaw?: () => number, cameraZoomLevel?: number }, reducedMotion?: boolean }} walk */
export function createMochiCamera(walk) {
  const cam = walk.camera;
  /** @type {typeof import('../../coop/framing.js') | null} */ let framing = null; // (the couch camera's maths: fetched when the first beat wants it, never at start-up)
  const loadFraming = () => { if (!framing) import('../../coop/framing.js').then((m) => { framing = m; }, () => {}); };
  const mid = new THREE.Vector3(); const off = new THREE.Vector3(); const want = new THREE.Vector3(); const aim = new THREE.Vector3();
  let weight = 0; let idle = 0; let lastYaw = NaN; let lastZoom = NaN;
  let dragged = /** @type {Shot | null} */ (null); // the shot she dragged away from (until a different one is asked for)
  const target = { pos: new THREE.Vector3(), look: new THREE.Vector3() };

  /** @param {number} dt @param {V3} cat @param {V3 | null} other @param {{ hold?: boolean, shot?: Shot | null }} want_ */
  function update(dt, cat, other, want_) {
    if (!cam?.position?.isVector3) return;
    const yaw = walk.player?.viewYaw?.();
    const zoom = walk.player?.cameraZoomLevel;
    const moved = Number.isFinite(yaw) && Number.isFinite(lastYaw) && Math.abs(Number(yaw) - lastYaw) > 1e-3 || Number.isFinite(zoom) && Number.isFinite(lastZoom) && zoom !== lastZoom;
    if (Number.isFinite(yaw)) lastYaw = Number(yaw);
    if (Number.isFinite(zoom)) lastZoom = Number(zoom);
    if (moved) { idle = 0; weight = 0; dragged = want_.shot ?? null; } else idle += dt;
    if (want_.hold) loadFraming();
    const shot = want_.shot && want_.shot !== dragged ? want_.shot : null;
    const hold = !shot && !!want_.hold && !!other && !!framing && idle >= IDLE_S && !dragged;
    if (!want_.shot) dragged = null;
    if (!shot && !hold) { weight = Math.max(0, weight - OUT_RATE * dt); if (weight <= 0) return; }
    else weight = Math.min(1, weight + IN_RATE * dt * (walk.reducedMotion ? 99 : 1));
    if (shot) { target.pos.set(shot.pos.x, shot.pos.y, shot.pos.z); target.look.set(shot.look.x, shot.look.y, shot.look.z); }
    else if (hold && other && framing) {
      mid.set((cat.x + other.x) / 2, (cat.y + other.y) / 2, (cat.z + other.z) / 2);
      const lens = { pitch: PITCH, lookY: CAT_LOOK_Y, fov: cam.fov ?? 60, aspect: cam.aspect ?? 1 };
      const y = Number.isFinite(yaw) ? Number(yaw) : 0;
      const level = framing.neededLevel(framing.catPoints(cat, other), walk.player?.cameraZoomLevel ?? DEFAULT_ZOOM_STEP, mid, y, lens, MAX_ZOOM_STEP);
      framing.offsetAt(level, y, PITCH, off);
      target.pos.copy(mid).add(off); target.look.set(mid.x, mid.y + CAT_LOOK_Y, mid.z);
    } else if (!(weight > 0)) return; // (falling away: nothing to aim at; the walk's own camera has the frame)
    const k = weight * weight * (3 - 2 * weight); // (the walk's own camera has just been placed: a share of the way from it to the wanted view)
    want.copy(cam.position).lerp(target.pos, k);
    cam.position.copy(want);
    aim.set(cat.x, cat.y + CAT_LOOK_Y, cat.z).lerp(target.look, k);
    cam.lookAt(aim);
  }
  return { update, get weight() { return weight; } };
}
