// Screen points and the ground, for the Board's whole-glass touch (src/board/touchplay.js). Pure arithmetic over a THREE
// camera: no DOM, no game state, so it is tested without a browser. The one thing the game never had: a way from a finger
// to a place on the ground (and back from the cat to a place on the screen). Shared by finger-leads, tap-to-walk, tapping
// things in the world and the cat toy (a piece placed on the glass).
import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);
export const NEAR_DEAD_PX = 28; // a finger this close to the cat (CSS px) says "stay"
export const FULL_FRACTION = 0.22; // the finger this far from the cat, as a share of the screen's short side, is full speed
export const MAX_GROUND_M = 140; // a ray that meets the ground further off than this is looking at the horizon, not a place

/**
 * Where a world point lands on the screen, in CSS px (the page's own frame), or null behind the camera.
 * @param {{ x: number, y: number, z: number }} p
 * @param {THREE.Camera} camera
 * @param {number} w  @param {number} h  the screen's CSS size
 */
export function worldToScreen(p, camera, w, h) {
  const v = new THREE.Vector3(p.x, p.y, p.z).project(camera);
  if (!Number.isFinite(v.x) || v.z < -1 || v.z > 1) return null;
  return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h };
}

/**
 * The stick vector ({ x, z, mag }, z = screen-down, the shape player.setTouchMove takes) for a finger that leads the cat:
 * the direction is from the cat's place on the screen to the finger, the length (as a share of the screen) is the speed.
 * Very near the cat it is a stalk (mag under 0.45, src/touchinput.js isStalkMag); right on the cat it is nothing.
 * @param {{ x: number, y: number }} cat  @param {{ x: number, y: number }} finger  both in the page's frame
 * @param {number} w  @param {number} h
 */
export function fingerLead(cat, finger, w, h) {
  const dx = finger.x - cat.x;
  const dy = finger.y - cat.y;
  const d = Math.hypot(dx, dy);
  if (!(d > NEAR_DEAD_PX)) return { x: 0, z: 0, mag: 0 };
  const full = Math.max(NEAR_DEAD_PX + 1, Math.min(w, h) * FULL_FRACTION);
  const mag = Math.min(1, 0.2 + 0.8 * ((d - NEAR_DEAD_PX) / (full - NEAR_DEAD_PX)));
  return { x: (dx / d) * mag, z: (dy / d) * mag, mag };
}

/**
 * The ground point under a screen point: the ray from the camera meets the ground's height (read back from `groundY` and
 * refined twice, for the slopes of the Gorge), or null above the horizon or too far off.
 * @param {number} sx  @param {number} sy  CSS px in the page's frame
 * @param {number} w  @param {number} h
 * @param {THREE.Camera} camera
 * @param {(x: number, z: number) => number} [groundY]
 * @param {number} [startY]  the height to try first (the cat's feet)
 * @returns {{ x: number, y: number, z: number } | null}
 */
export function screenToGround(sx, sy, w, h, camera, groundY = () => 0, startY = 0) {
  if (!(w > 0) || !(h > 0)) return null;
  const ray = new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2((sx / w) * 2 - 1, -(sy / h) * 2 + 1), camera);
  const o = ray.ray.origin;
  const d = ray.ray.direction;
  if (!(d.y < -1e-4)) return null;
  let y = startY;
  let hit = /** @type {{ x: number, z: number } | null} */ (null);
  for (let i = 0; i < 3; i++) {
    const t = (y - o.y) / d.y;
    if (!(t > 0) || t > MAX_GROUND_M) return null;
    const here = { x: o.x + d.x * t, z: o.z + d.z * t };
    hit = here;
    y = groundY(here.x, here.z);
    if (!Number.isFinite(y)) return null;
  }
  return hit ? { x: hit.x, y, z: hit.z } : null;
}

/**
 * The stick vector that walks the cat along a world direction: the inverse of the turn the walk puts on the stick
 * (src/player.js touchDirection rotates it by the camera's yaw).
 * @param {number} dx  @param {number} dz  the way to go on the ground
 * @param {number} yaw  player.inputYaw ?? player.yaw
 * @param {number} mag  0 to 1
 */
export function stickFor(dx, dz, yaw, mag) {
  const d = Math.hypot(dx, dz);
  if (!(d > 1e-9) || !(mag > 0)) return { x: 0, z: 0, mag: 0 };
  const ux = dx / d;
  const uz = dz / d;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return { x: (ux * c - uz * s) * mag, z: (ux * s + uz * c) * mag, mag };
}

/**
 * The world direction a stick vector makes: the walk's own turn (src/player.js touchDirection). For the tests, to check stickFor against it.
 * @param {{ x: number, z: number }} vec  @param {number} yaw
 */
export function worldDirection(vec, yaw) {
  const v = new THREE.Vector3(vec.x, 0, vec.z).applyAxisAngle(UP, yaw);
  return { x: v.x, z: v.z };
}
