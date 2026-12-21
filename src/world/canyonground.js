// Rock Canyon's ground: the heights of canyonplan.js as the walk's ground object (the Moon's way, src/world/moonplan.js): one height function, a step is legal under the
// rule every raised ground shares (STEP_MAX plus MAX_GRADE a metre), so the 0.2 m risers are walked, the rock beside the walk is a wall both ways, and the floor's roll
// tilts her gently. Pure: nothing drawn here.
import { STEP_MAX, MAX_GRADE, SUBSTEP, LEVEL_TOL, groundTilt } from '../ground.js';
import { canyonY } from './canyonplan.js';

const EPS = 0.25;
export function createCanyonGround() {
  const y = canyonY;
  function canStep(/** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz) {
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.sqrt(dx * dx + dz * dz);
    if (len === 0) return true;
    const n = Math.max(1, Math.ceil(len / SUBSTEP - 1e-9));
    const seg = len / n;
    const tol = STEP_MAX + MAX_GRADE * seg;
    let prev = y(ax, az);
    for (let i = 1; i <= n; i++) {
      const cur = y(ax + (dx * i) / n, az + (dz * i) / n);
      if (Math.abs(cur - prev) > tol) return false;
      prev = cur;
    }
    return true;
  }
  function slide(/** @type {number} */ px, /** @type {number} */ pz, /** @type {{ x: number, z: number }} */ pos) {
    if (canStep(px, pz, pos.x, pos.z)) return false;
    if (canStep(px, pz, pos.x, pz)) pos.z = pz;
    else if (canStep(px, pz, px, pos.z)) pos.x = px;
    else { pos.x = px; pos.z = pz; }
    return true;
  }
  const self = Object.freeze({
    flat: false,
    y,
    ceil: () => Infinity,
    canStep,
    slide,
    sameLevel: (/** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz) => Math.abs(y(ax, az) - y(bx, bz)) <= LEVEL_TOL,
    gradient(/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number }} */ out) {
      out.x = (y(x + EPS, z) - y(x - EPS, z)) / (2 * EPS);
      out.z = (y(x, z + EPS) - y(x, z - EPS)) / (2 * EPS);
      return out;
    },
    tilt: (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {{ pitch: number, roll: number }} */ out) => groundTilt(self, x, z, yaw, out),
  });
  return self;
}
