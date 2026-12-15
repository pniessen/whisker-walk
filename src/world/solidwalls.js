// SOLID WALLS: the WHOLE cat stays out of what is drawn. A collider stops her MIDDLE (CAT_RADIUS, 0.35 m), but her nose is
// 0.64 m ahead of it and her tail 0.75 m behind, so at a wall her head went into the bricks. A place that draws walls
// declares their shapes here, against its own colliders array, and the collision pass (playermove.js) then keeps her
// middle, her head and her tail out of them. A place that declares nothing is untouched.
//
// Two shapes. `box`: an axis-aligned footprint { x0, x1, z0, z1 }. `ring`: { x, z, r0, r1 } between two radii (r0 0 is a
// post or a drum), with `gaps` [[degrees, half-width in degrees]] left open (a doorway; 0 degrees is +x, 90 is +z).
// Each may say the floor heights it stands for: it holds her while her feet are in [y0, y1).
import { CAT_RADIUS, SOLIDS } from '../playermove.js';

/** @typedef {{ y0?: number, y1?: number }} Levels */
/** @typedef {Levels & { x0: number, x1: number, z0: number, z1: number }} Box */
/** @typedef {Levels & { x: number, z: number, r0: number, r1: number, gaps?: number[][] }} Ring */
/** @typedef {Box | Ring} Solid */

// Her points: metres ahead of her middle, and each one's own radius, at a breed scale of 1. The middle goes first and
// the head last, so where a spot is too narrow for all of her it is her face that stays out.
const POINTS = Object.freeze([[0, CAT_RADIUS], [-0.7, 0.05], [0.46, 0.18]]);
const Y_SLACK = 0.5;

const out = { x: 0, z: 0 };

// The move that takes the point (px, pz), radius r, out of a box, to the side her middle (mx, mz) is on.
function boxPush(/** @type {Box} */ b, /** @type {number} */ px, /** @type {number} */ pz, /** @type {number} */ r, /** @type {number} */ mx, /** @type {number} */ mz) {
  if (px <= b.x0 - r || px >= b.x1 + r || pz <= b.z0 - r || pz >= b.z1 + r) return false;
  const ox = Math.max(b.x0 - mx, mx - b.x1); // how far outside the box her middle is, on each axis
  const oz = Math.max(b.z0 - mz, mz - b.z1);
  out.x = 0; out.z = 0;
  if (ox >= oz) out.x = (mx * 2 < b.x0 + b.x1 ? b.x0 - r : b.x1 + r) - px;
  else out.z = (mz * 2 < b.z0 + b.z1 ? b.z0 - r : b.z1 + r) - pz;
  return true;
}

function ringPush(/** @type {Ring} */ w, /** @type {number} */ px, /** @type {number} */ pz, /** @type {number} */ r, /** @type {number} */ mx, /** @type {number} */ mz) {
  const dx = px - w.x;
  const dz = pz - w.z;
  const d = Math.hypot(dx, dz);
  if (d >= w.r1 + r || d <= w.r0 - r || d < 0.0001) return false;
  if (w.gaps) {
    const deg = (Math.atan2(dz, dx) * 180) / Math.PI;
    for (const [at, half] of w.gaps) if (Math.abs(((((deg - at) % 360) + 540) % 360) - 180) < half) return false;
  }
  const outward = w.r0 <= 0 || Math.hypot(mx - w.x, mz - w.z) * 2 >= w.r0 + w.r1;
  const k = ((outward ? w.r1 + r : w.r0 - r) - d) / d;
  out.x = dx * k; out.z = dz * k;
  return true;
}

/**
 * Keep the whole of a cat at `pos` (mutated), heading `yaw` and `size` big, out of `solids`.
 * @param {{ x: number, y: number, z: number }} pos @param {number} yaw @param {number} size @param {readonly Solid[]} solids
 */
export function pushWholeCat(pos, yaw, size, solids) {
  const fx = -Math.sin(yaw); // the way she faces (a walk at yaw 0 faces -z)
  const fz = -Math.cos(yaw);
  for (let i = 0; i < solids.length; i++) {
    const s = solids[i];
    if (pos.y < (s.y0 ?? -Infinity) - Y_SLACK || pos.y >= (s.y1 ?? Infinity)) continue;
    for (const [ahead, rad] of POINTS) {
      const a = ahead * size;
      const r = ahead === 0 ? rad : rad * size;
      const px = pos.x + fx * a;
      const pz = pos.z + fz * a;
      if ('r1' in s ? ringPush(s, px, pz, r, pos.x, pos.z) : boxPush(s, px, pz, r, pos.x, pos.z)) { pos.x += out.x; pos.z += out.z; }
    }
  }
}

/**
 * Declare a place's solid walls against its colliders array (the very array its record hands the walk). Returns it.
 * @template {object} C @param {C} colliders @param {readonly Solid[]} solids @returns {C}
 */
export function solidWalls(colliders, solids) {
  const list = Object.freeze(solids.slice());
  SOLIDS.set(colliders, (/** @type {import('three').Object3D} */ cat, /** @type {import('three').Vector3} */ velocity) => {
    const yaw = velocity.length() > 0.15 ? Math.atan2(velocity.x, velocity.z) + Math.PI : (cat.rotation?.y ?? 0); // (a bare probe point has no turn or size) // the heading she takes this frame
    pushWholeCat(cat.position, yaw, cat.scale?.x ?? 1, list);
  });
  return colliders;
}

/** The walls round a place's edge: drawn just past its bounds, where her middle already stops. */
export function edgeWalls(/** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ { minX, maxX, minZ, maxZ }) {
  const far = 10;
  return [
    { x0: minX - far, x1: minX, z0: minZ - far, z1: maxZ + far },
    { x0: maxX, x1: maxX + far, z0: minZ - far, z1: maxZ + far },
    { x0: minX - far, x1: maxX + far, z0: minZ - far, z1: minZ },
    { x0: minX - far, x1: maxX + far, z0: maxZ, z1: maxZ + far },
  ];
}
