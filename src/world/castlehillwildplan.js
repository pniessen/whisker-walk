// CASTLE HILL, wild animals: WHERE they live (pure, seeded: hash01 only, no clock, no Math.random, no THREE). True to a hill meadow in a mild country: wild rabbits (a doe, a buck and a kit) feeding at the
// edge of the grass by their burrow's mound, a hedgehog snuffling at the foot of the bench's bank, and a common toad sitting in the damp floor of the dry ditch by the drawbridge. Every spot is clear
// of the paths, every collider, the hill and the spawn; the ways they may move (a rabbit trots to its burrow, a toad hops along the ditch) are checked in test/castlehill.contract.test.js.
import * as P from './castlehillplan.js';
import { hash01 } from './hashmath.js';

const freeze = Object.freeze;
const lerp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => a + (b - a) * t;
const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

/** A grass spot (the meadow, y 0) with room `r` all round: inside the bounds, off every path (by `gap`), collider, the hill, the spawn and the bench. */
export function meadowRoom(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, gap = 3) {
  const B = P.CASTLEHILL_BOUNDS;
  if (x < B.minX + 2 || x > B.maxX - 2 || z < B.minZ + 2 || z > B.maxZ - 2) return false;
  if (P.pathGap(x, z) < gap + r) return false;
  if (P.hillY(x, z) !== 0) return false;
  if (Math.hypot(x - P.CASTLEHILL_SPAWN.x, z - P.CASTLEHILL_SPAWN.z) < 5) return false;
  return !P.castleHillColliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.6);
}
/** The first of up to 80 seeded tries inside a box that passes `ok`; null if none (the box is then wrong). */
function seeded(/** @type {number} */ salt, /** @type {number[]} */ box, /** @type {(x: number, z: number) => boolean} */ ok) {
  for (let i = 0; i < 80; i++) {
    const x = lerp(box[0], box[1], hash01(i, salt, 11)), z = lerp(box[2], box[3], hash01(i, salt, 23));
    if (ok(x, z)) return { x: r2(x), z: r2(z) };
  }
  return null;
}

/** @typedef {{ x: number, z: number, yaw: number, s: number, phase: number }} Spot */

export const WILD = freeze({ rabbitAlert: 9, rabbitFlee: 4.2, rabbitBack: 9.5, hogCurl: 3.4, hogOpen: 5.8, toadHop: 2.6 });

/** @returns {{ rabbits: (Spot & { to: { x: number, z: number } })[], mound: { x: number, z: number, yaw: number }, hog: Spot & { run: number }, toad: Spot & { lo: number, hi: number, y: number } }} */
export function wildPlan() {
  // the rabbits: the grass left of the first bend, 6 to 12 m from the arrival, their mound a little further off, away from the path
  const mound = seeded(1, [-9.5, -7.5, 30, 34], (x, z) => meadowRoom(x, z, 1.4, 4)) ?? { x: -11, z: 34 };
  const heart = seeded(2, [-5.5, -3.5, 29.5, 32], (x, z) => meadowRoom(x, z, 2.2, 4.5) && Math.hypot(x - mound.x, z - mound.z) > 3.2) ?? { x: -6, z: 31 };
  const faceMound = Math.atan2(mound.x - heart.x, mound.z - heart.z);
  const rabbits = [0, 1, 2].map((i) => {
    const a = i * 2.1 + hash01(i, 5, 31) * 1.2, rr = i === 0 ? 0 : 0.9 + hash01(i, 6, 33) * 0.9;
    const x = r2(heart.x + Math.cos(a) * rr), z = r2(heart.z + Math.sin(a) * rr);
    const side = (i - 1) * 0.45, to = { x: r2(mound.x + Math.sin(faceMound + Math.PI) * 1.0 + Math.cos(faceMound) * side), z: r2(mound.z + Math.cos(faceMound + Math.PI) * 1.0 - Math.sin(faceMound) * side) }; // on the scraped soil in front of the hole
    return { x, z, to, yaw: r2(faceMound + Math.PI * (0.55 + 0.9 * hash01(i, 7, 35))), s: i === 2 ? 0.9 : 1.45 + (i === 1 ? 0.1 : 0), phase: r2(hash01(i, 8, 37) * 6.283) };
  });
  // the hedgehog: on the grass just below the bench's bend, a short line it shuffles along
  const hogAt = seeded(3, [-1.5, 0.5, 26, 28], (x, z) => meadowRoom(x, z, 0.9, 2.6) && Math.hypot(x - P.BENCH.x, z - P.BENCH.z) > 2 && Math.hypot(x - heart.x, z - heart.z) > 3.5) ?? { x: -6, z: 27 };
  const hog = { ...hogAt, yaw: r2(1.9 + hash01(4, 9, 39)), s: 1.4, phase: r2(hash01(4, 10, 41) * 6.283), run: 0.55 };
  // the toad: the damp floor of the dry ditch, east of the drawbridge's rail; it may hop between lo and hi
  const floorY = P.HILL.y - P.DITCH.depth;
  const toadX = r2(lerp(3.6, 4.6, hash01(5, 11, 43)));
  const toad = { x: toadX, z: r2(P.DITCH.minZ + 1.4 + hash01(5, 12, 45) * 0.6), yaw: r2(-0.35 + hash01(5, 13, 47) * 0.4), s: 2.4, phase: r2(hash01(5, 14, 49) * 6.283), lo: 3.4, hi: 7.4, y: floorY };
  return { rabbits, mound: { ...mound, yaw: r2(faceMound + Math.PI) }, hog, toad };
}
