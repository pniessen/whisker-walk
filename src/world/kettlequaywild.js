// =============================================================================
// KETTLE QUAY (beauty pass: wild animals). Two hedgehogs (out at dusk, as in any old town garden) and a red squirrel by the plane tree, all in the tea garden, all from the
// shared nature kit (natureanimals.js: one joined body each, calm movement, feet on the ground). Each stands 1 to 4 m off a path, clear of the doors' plates, the tables, the trees and the cats' walls, so nothing
// is hidden or in a job spot; the kit moves them (clock-driven, never frightened) and they only look up and shuffle a little way off when the cat comes close. Seeded (the kit draws no random number); no light,
// no collider, one draw call; LOW keeps the two hedgehogs, LITE none; reduced motion holds one still frame. Part of the lazy stage (kettlequaylife.js is stage b); nothing here runs at start-up.
// =============================================================================

import { makeAnimals, animalTier } from './natureanimals.js';
import * as R from './istanbulcatsplan.js';
import * as F from './kettlequayfolkdata.js';

/** The three placements (metres; the kit's own bodies, scaled up a little so a phone sees them): a hedgehog either side of the tea garden's entry path (a dark brown coat, so it stands out on the pale ground) and a red squirrel by the plane tree (it sits up). */
const HEDGE = Object.freeze({ colours: Object.freeze([0x5c4531, 0xb99d78]) });
export const WILD = Object.freeze([
  Object.freeze({ kind: 'hedgehog', x: 27.2, z: 10.5, yaw: 2.2, scale: 2.4, look: HEDGE }),
  Object.freeze({ kind: 'squirrel', x: 27.6, z: 0.4, yaw: 1.4, scale: 1.9 }),
  Object.freeze({ kind: 'hedgehog', x: 32.9, z: 4.6, yaw: 5.0, scale: 2.4, look: HEDGE }),
]);
export const WILD_SEED = 0x6b9;

/** Where the animals may step: inside the place, 0.8 m off every path, clear of the house blocks, the garden's walls and the plates, and never out on the quay's water side. */
export function wildFree(/** @type {number} */ x, /** @type {number} */ z) {
  const B = R.ISTANBULCATS_BOUNDS;
  if (x < B.minX + 2 || x > B.maxX - 2 || z < B.minZ + 2 || z > R.RAIL.z - 1.5) return false;
  if (R.pathGap(x, z) < 0.8) return false;
  if (R.BLOCKS.some((b) => Math.abs(x - b.x) < b.w / 2 + 0.6 && Math.abs(z - b.z) < b.d / 2 + 0.6)) return false;
  if (R.GARDEN_WALLS.some((w) => x > w.x1 - 0.6 && x < w.x2 + 0.6 && Math.abs(z - w.z1) < 1.2)) return false;
  if (R.GARDEN_TABLES.some((t) => Math.hypot(x - t.x, z - t.z) < 1.6) || R.PLANE_TREES.some((t) => Math.hypot(x - t.x, z - t.z) < 1.8)) return false;
  if (R.CRATES.some((c) => Math.hypot(x - c.x, z - c.z) < 1.4) || R.BENCHES.some((b) => Math.hypot(x - b.x, z - b.z) < 1.4)) return false;
  return !F.PLATES.some((p) => Math.hypot(x - p.x, z - p.z) < 2);
}

/**
 * The wild animals as one kit group (one draw call, or none).
 * @param {{ ground: (x: number, z: number) => number, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} o
 */
export function createKettlequayWild(o) {
  const rung = o.tier ? (o.tier.bare === true ? 7 : o.tier.rung ?? 0) : 0;
  return makeAnimals({ animals: WILD.map((w) => ({ ...w, look: "look" in w ? { colours: [...w.look.colours] } : undefined })), seed: WILD_SEED, quality: animalTier(rung), reducedMotion: !!o.reducedMotion, ground: o.ground, ok: wildFree, name: 'kettlequay:wild' });
}
