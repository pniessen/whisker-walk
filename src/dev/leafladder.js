// TRIAL ONLY (docs/trials/leaf-ladder.md): the rules of the Greenhouse leaf ladder, at the willow. Pure: no THREE, no DOM.
// Reached only through src/dev/leafladderlive.js, which main.js imports on the development server with ?ladder=1.
import { GREENHOUSE_BOUNDS, GREENHOUSE_PERCHES, TREE_SPOTS } from '../world/greenhouseplan.js';

export const STEP = 1.4; // across, one leaf to the next
export const RISE = 1.2; // up: under the 1.6 hop, and two rises are over it (Spring Paws' 2.2 too), so no leaf is skipped
export const BUDS = 6;
export const SLOTS = 8;
export const LEAF_R = 0.55;
export const WILLOW = TREE_SPOTS.find(([, , h]) => h >= 9) ?? TREE_SPOTS[0]; // [x, z, height]
export const ROOT = Object.freeze({ x: -31, z: 12 }); // on the grass east of the willow, between it and the pond
export const TWINKLE = Object.freeze({ x: -32, y: 6 * RISE, z: 10.5 }); // beside the willow's crown
export const TURN_RATE = 1.8; // rad a second at a full sideways stick: one aim in under half a second
const CROWN = 3.0; // a leaf this high keeps this far from the willow's trunk, outside its crown and strands
const EDGE = 4.5; // a leaf keeps this far inside the map's west edge, so the camera behind it stays in the map
const TURN = (Math.PI * 2) / SLOTS;

/** @param {string} search @param {boolean} dev */
export const ladderWanted = (search, dev) => !!dev && new URLSearchParams(search).get('ladder') === '1';
/** @param {number} yaw */
export const slotOf = (yaw) => ((Math.round(yaw / TURN) % SLOTS) + SLOTS) % SLOTS;
/** @param {number} slot */
export const slotYaw = (slot) => slot * TURN;
/** The way the camera looks at that aim (catcam.js viewForward). @param {number} slot */
export const slotDir = (slot) => ({ x: -Math.sin(slotYaw(slot)), z: -Math.cos(slotYaw(slot)) });

/** The camera's yaw after `dt` seconds of the stick held at `x` (-1 left, 1 right): right looks right, as a drag does.
 * @param {number} yaw @param {number} x @param {number} dt */
export const turnYaw = (yaw, x, dt) => yaw - x * TURN_RATE * dt;

/** @typedef {{ x: number, y: number, z: number }} Leaf */

/** @param {Leaf} p @param {Leaf[]} leaves */
function fits(p, leaves) {
  const { minX, maxX, minZ, maxZ } = GREENHOUSE_BOUNDS;
  if (p.x < minX + EDGE || p.x > maxX - 1 || p.z < minZ + 1 || p.z > maxZ - 1) return false;
  for (const [x, z, h] of TREE_SPOTS) {
    const crown = h >= 9 ? CROWN : 2.4;
    if (Math.hypot(p.x - x, p.z - z) < (p.y > 2 ? crown : 1)) return false; // its trunk, and its crown higher up
  }
  // out of the jump button's reach of the garden's own perches (the fallen log), or from the top it would go there
  if (GREENHOUSE_PERCHES.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < 2.6)) return false;
  // never over a lower leaf with no room for her between them (so never straight back)
  return leaves.every((q) => Math.hypot(p.x - q.x, p.z - q.z) >= 0.9 || p.y - q.y > 2.5);
}

/** Where the next leaf would grow with the camera at `yaw`, or null where none fits. @param {Leaf[]} leaves @param {number} yaw */
export function nextLeaf(leaves, yaw) {
  if (leaves.length >= BUDS) return null;
  const from = leaves.at(-1) ?? { x: ROOT.x, y: 0, z: ROOT.z };
  const dir = slotDir(slotOf(yaw));
  const p = { x: from.x + dir.x * STEP, y: (leaves.length + 1) * RISE, z: from.z + dir.z * STEP };
  return fits(p, leaves) ? p : null;
}

/** The hop spot of a leaf (src/climbing.js). No label and no vantage: nothing is recorded in the save. @param {Leaf} p */
export const perchOf = (p) => ({ x: p.x, y: p.y, z: p.z, kind: 'prop' });
/** @param {Leaf} p */
export const besideTwinkle = (p) => Math.hypot(p.x - TWINKLE.x, p.z - TWINKLE.z) <= 1 && Math.abs(p.y - TWINKLE.y) <= 0.5;

export function createLadder() {
  const leaves = /** @type {Leaf[]} */ ([]);
  let planted = false;
  return {
    leaves,
    get planted() { return planted; },
    get budsLeft() { return BUDS - leaves.length; },
    plant() { planted = true; },
    /** @param {number} yaw */
    next(yaw) { return planted ? nextLeaf(leaves, yaw) : null; },
    /** @param {number} yaw */
    grow(yaw) {
      const p = this.next(yaw);
      if (p) leaves.push(p);
      return p;
    },
  };
}
