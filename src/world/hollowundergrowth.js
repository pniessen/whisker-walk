// =============================================================================
// HARVEST HOLLOW (beauty pass: undergrowth). What truly grows under an autumn New England orchard and old field: goldenrod and asters (the two flowers of an October bank, purple and white asters,
// yellow goldenrod) in straw-coloured seeding grass, thickest where the banks lie against the ring of trees. Built from the shared nature kit (natureplant.js), as drifts and not as dots:
// the kit's meadow fills the two banks the cat sees on arrival (both sides of the cart lane) and the banks beside the north path to the burrow, with its flowers goldenrod yellow and purple and white aster. Nothing is planted on a path, the green, a doorstep, the pumpkin patch or round a collider. One kit draw (the meadow), at most 2,500
// triangles; LOW draws about half; LITE none; under reduced motion each holds one still, mid-breeze frame. Part of the lazy stage (hollowlife.js). Seeded, no clock.
// =============================================================================

import { makeMeadow } from './natureplantmeadow.js';
import { tierName } from './natureplantbase.js';
import * as P from './hollowplan.js';

export const UG = Object.freeze({ tufts: 64, maxTriangles: 2500, name: 'hollow:undergrowth' });
/** The flowers of the bank: goldenrod yellow, New England aster purple, a white aster. */
export const COLOURS = Object.freeze([0xe2b52a, 0xe2b52a, 0x9b7fc9, 0xece6d8]);
const GRASS = 0x5f8a34; // a fuller green than the dry ground (0xa6a04a), so the banks read plainly
const SEEDS = Object.freeze([0xd6c58a, 0xc9b377, 0xbfb06e]); // seeding grass in October: straw

/** The drifts: rectangles on the two banks of the cart lane (what she sees as she arrives) and either side of the north path up to the burrow. */
export const DRIFTS = Object.freeze([
  Object.freeze({ id: 'lane-west', minX: -4.6, maxX: -1.9, minZ: 11, maxZ: 25 }),
  Object.freeze({ id: 'lane-east', minX: 1.9, maxX: 4.6, minZ: 11, maxZ: 25 }),
  Object.freeze({ id: 'north-west', minX: -3.9, maxX: -1.9, minZ: -16, maxZ: -7 }),
  Object.freeze({ id: 'north-east', minX: 1.9, maxX: 3.9, minZ: -16, maxZ: -7 }),
]);
const colliders = P.hollowColliders();
const DOOR = Object.freeze({ x: P.BURROW.x, z: P.BURROW.z + P.BURROW.r * 0.86 + 0.55 });

/** May something grow at (x, z)? In a drift, off every path (a clear metre), off every collider (half a metre) and the doorstep, and inside the place. */
export function growsAt(/** @type {number} */ x, /** @type {number} */ z) {
  const B = P.HOLLOW_BOUNDS;
  if (x < B.minX + 2 || x > B.maxX - 2 || z < B.minZ + 2 || z > B.maxZ - 2) return false;
  if (!DRIFTS.some((d) => x >= d.minX && x <= d.maxX && z >= d.minZ && z <= d.maxZ)) return false;
  if (P.pathGap(x, z) < 0.5 || Math.hypot(x - P.GREEN.x, z - P.GREEN.z) < P.GREEN.r) return false;
  if (Math.hypot(x - DOOR.x, z - DOOR.z) < 1.6 || Math.hypot(x - P.BURROW.x, z - P.BURROW.z) < P.BURROW.r + 0.6) return false;
  return !colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.5);
}

const AREA = Object.freeze({ minX: -4.6, maxX: 4.6, minZ: -16, maxZ: 25 });
/** The kit's own options for the meadow, as data (a test and the pictures read the same spots through `meadowPlacements`). */
export function meadowOptions() {
  return { area: AREA, ok: growsAt, count: UG.tufts, edge: 0.8, flowers: 0.75, colours: [...COLOURS], grass: GRASS, seedColours: [...SEEDS], height: 1, seed: 29 };
}

/** The undergrowth: `{ objects, update, dispose, info }`. `tier`: the world's tier (LITE draws nothing). */
export function createHollowUndergrowth(/** @type {{ reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string } | null }} */ ctx = {}) {
  const tier = ctx.tier?.bare ? 'lite' : tierName(ctx.tier ?? undefined), reducedMotion = !!ctx.reducedMotion;
  const parts = tier === 'lite' ? [] : [
    makeMeadow({ ...meadowOptions(), tier, reducedMotion }),
  ];
  for (const p of parts) p.object.name = UG.name;
  return {
    objects: parts.map((p) => p.object),
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of parts) p.update(t, cat); },
    info: () => ({ drawCalls: parts.length, triangles: parts.reduce((s, p) => s + p.stats.count * p.stats.trianglesEach, 0) }),
    dispose() { for (const p of parts) p.dispose(); },
  };
}
