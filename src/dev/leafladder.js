// TRIAL ONLY (docs/trials/leaf-ladder.md): the rules of the Greenhouse leaf ladder. Pure: no THREE, no DOM.
// Reached only through src/dev/leafladderlive.js, which main.js imports on the development server with ?ladder=1.
import { PALM_HOUSE, PALM_SPOTS } from '../world/greenhouseplan.js';

export const STEP = 1.4; // across, one leaf to the next
export const RISE = 1.2; // up: under the 1.6 hop, and two rises are over it (Spring Paws' 2.2 too), so no leaf is skipped
export const BUDS = 6;
export const SLOTS = 8;
export const LEAF_R = 0.55;
export const ROOT = Object.freeze({ x: 0, z: -14.5 }); // inside the Palm House, by its north wall
export const TWINKLE = Object.freeze({ x: -4, y: 6 * RISE, z: -12.5 });
const TURN = (Math.PI * 2) / SLOTS;
const WALL = 0.6; // a leaf's middle stays this far inside the glass

/** @param {string} search @param {boolean} dev */
export const ladderWanted = (search, dev) => !!dev && new URLSearchParams(search).get('ladder') === '1';
/** @param {number} yaw */
export const slotOf = (yaw) => ((Math.round(yaw / TURN) % SLOTS) + SLOTS) % SLOTS;
/** @param {number} slot */
export const slotYaw = (slot) => slot * TURN;
/** The way the camera looks at that aim (catcam.js viewForward). @param {number} slot */
export const slotDir = (slot) => ({ x: -Math.sin(slotYaw(slot)), z: -Math.cos(slotYaw(slot)) });

/** The glass over (x, z): greenhouseglass.js's half-oval roof, ridge running east-west. @param {number} z */
export function vaultY(z) {
  const { z0, z1, wallH, ridge } = PALM_HOUSE;
  const u = (z - (z0 + z1) / 2) / ((z1 - z0) / 2);
  return wallH + (ridge - wallH) * Math.sqrt(Math.max(0, 1 - u * u));
}

/** @typedef {{ x: number, y: number, z: number }} Leaf */

/** @param {Leaf} p @param {Leaf[]} leaves */
function fits(p, leaves) {
  const { x0, x1, z0, z1 } = PALM_HOUSE;
  if (p.x < x0 + WALL || p.x > x1 - WALL || p.z < z0 + WALL || p.z > z1 - WALL || p.y > vaultY(p.z) - 0.4) return false;
  for (const [x, z, h] of PALM_SPOTS) {
    const d = Math.hypot(p.x - x, p.z - z);
    if (p.y < h + 1 && d < (Math.abs(p.y - h) < 1 ? 2 : 0.6 + LEAF_R)) return false; // the trunk, and the crown near its top
  }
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
