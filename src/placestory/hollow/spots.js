// BURDOCK'S LONG SLEEP, the first half: where things stand (world/hollowplan.js: north is -z, the orchard west, the burrow and the great oak north). Numbers only; the contract test floods the walk and checks each is
// free and reached.
import * as P from '../../world/hollowplan.js';
import { SQUIRREL } from '../../world/hollowlifeplan.js';

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

// Stage 1, The Apples: the second orchard tree from the green on the north side of the west path (the squirrel's is the one south of the path), and Burdock's cart between the tree and the path
export const APPLE_TREE = Object.freeze(/** @type {{ x: number, z: number, s: number }} */ (P.orchardTrees().find((t) => t.x === -12 && t.z === -3)));
export const APPLE_CROWN = 2.7 * APPLE_TREE.s; // the height the apples let go at
export const APPLE_SPOTS = Object.freeze([pt(-10.7, -3.6), pt(-11.3, -1.5), pt(-12.9, -1.3)]); // where the three come to rest (in the grass round the trunk)
export const CART = Object.freeze({ x: -9, z: -1.9, r: 0.6, yaw: 0.35 });
export const CART_REACH = 2.5;
export const BURDOCK_AT_TREE = Object.freeze({ x: -7.8, z: -3.4, lookX: APPLE_TREE.x, lookZ: APPLE_TREE.z });

// Stage 2, The Pantry: a trail of acorns from the cart along the paths and into the great oak's shade, four acorns lying under the oak, and the shelf at Burdock's door
export const ACORN_TRAIL = Object.freeze([pt(-6.5, 0), pt(0, 0), pt(0, -16), pt(-3, -19.2), pt(-6, -21.8)]); // the legs of the trail: a mark every 1.5 m along them
export const ACORN_SPOTS = Object.freeze([pt(-7.7, -22.6), pt(-7.6, -25.4), pt(-5, -21.8), pt(-2.9, -25.6)]);
export const SHELF = Object.freeze({ x: 3.3, z: -20.3, r: 0.5, yaw: 0.5 });
export const SHELF_REACH = 2.6;
export const BURDOCK_AT_SHELF = Object.freeze({ x: 5.6, z: -18.9, lookX: SHELF.x, lookZ: SHELF.z });
/** Burdock's way from the tree to the pantry, on the paths (she is slow, and she is busy). */
export const BURDOCK_ROUTE = Object.freeze([pt(-8.2, -0.2), pt(0, 0), pt(0, -17.5), pt(BURDOCK_AT_SHELF.x, BURDOCK_AT_SHELF.z)]);
/** Where the squirrel runs to on the shelf, and the branch it starts from (hollowlifeplan.js). */
export const SQUIRREL_FROM = Object.freeze({ x: SQUIRREL.x, y: SQUIRREL.y, z: SQUIRREL.z });
const onShelf = (/** @type {number} */ lx, /** @type {number} */ lz) => ({ x: SHELF.x + lx * Math.cos(SHELF.yaw) + lz * Math.sin(SHELF.yaw), z: SHELF.z - lx * Math.sin(SHELF.yaw) + lz * Math.cos(SHELF.yaw) }); // a place on the shelf's own top board (it faces +z, turned by its yaw)
export const SQUIRREL_TO = Object.freeze({ ...onShelf(0.32, 0.05), y: 1.38 });

/** The marks of the acorn trail, every `gap` metres along its legs (a plain walk along each; the same every time). */
export function trailMarks(gap = 1.5) {
  /** @type {{ x: number, z: number }[]} */ const out = [];
  for (let i = 1; i < ACORN_TRAIL.length; i++) {
    const a = ACORN_TRAIL[i - 1], b = ACORN_TRAIL[i], len = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.floor(len / gap));
    for (let k = 0; k < n; k++) {
      const t = k / n, side = ((out.length * 7) % 5 - 2) * 0.12; // a small sideways scatter, seeded by the count
      out.push({ x: Math.round((a.x + (b.x - a.x) * t + (-(b.z - a.z) / len) * side) * 100) / 100, z: Math.round((a.z + (b.z - a.z) * t + ((b.x - a.x) / len) * side) * 100) / 100 });
    }
  }
  return out;
}
