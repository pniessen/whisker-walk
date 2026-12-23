// THE ZINC QUAYS beauty pass "undergrowth": the grass and wild flowers that really root in a river town's stone (weeds in a wall's foot, grass in a tree's bare pit), packed into two tight drifts beside the arrival path:
//   A. the foot of the mansard block's west wall, along the square path (the cat's first sight, a few metres to her right);
//   B. the bare earth round the feet of the two plane trees the quay path looks at (the quay's tree pits).
// All from the nature kit's meadow (natureplantmeadow.js), nothing hand-modelled: ONE instanced mesh of tufts at the kit's own size (height 1, never enlarged), each with a few little flower heads (white, poppy red, a little
// yellow), no light, no collider, nothing on a path, a collider or a wall's face. The blades are a fresh green over straw seed heads. The kit's LOW draws about half, so this does not halve again; LITE draws none of this.
// Reduced motion holds the kit's still frame. Seeded only (the kit's own stream, hash01), no clock of its own.
import * as P from './parisplan.js';
import { makeMeadow, meadowPlacements } from './natureplantmeadow.js';
import { tierName } from './natureplantbase.js';

/** @typedef {import('./natureplantbase.js').PlantResult} Plant */

export const SEED = 4177, TUFT_COUNT = 119;
export const GRASS = 0x769848, STRAW = [0xd9cf94, 0xc5bf86, 0xcdb98a], BLOOMS = [0xf4f1e6, 0xc8412c, 0xf0cf3a];
const QY = P.LEVELS.quayY;

/** The drifts' common box: the kit scatters inside it wherever `ok` says yes. */
export const AREA = Object.freeze({ minX: -11, maxX: 14, minZ: 10.5, maxZ: 35.4 });
/** The plane trees the quay path looks at: their pits are the second drift. */
export function pitTrees() { return P.planeTrees().filter((t) => t.z > 11 && Math.abs(t.x - 2) < 12); }

/** @type {{ x: number, z: number, r: number }[] | null} */ let near = null;
/** @type {ReturnType<typeof pitTrees> | null} */ let pits = null;
/** The ground a plant of the drifts may root in: not on or beside a path, not on or beside a collider (a building's wall circles may be touched: the plant roots at the wall), not in the water. */
export function ok(/** @type {number} */ x, /** @type {number} */ z) {
  near ??= P.quaysColliders().filter((c) => c.x > AREA.minX - 4 && c.x < AREA.maxX + 4 && c.z > AREA.minZ - 4 && c.z < AREA.maxZ + 4);
  pits ??= pitTrees();
  if (x < AREA.minX || x > AREA.maxX || z < AREA.minZ || z > AREA.maxZ || P.pathGap(x, z) < 0.55 || P.inWater(x, z)) return false;
  for (const c of near) if (Math.hypot(x - c.x, z - c.z) < c.r + (c.r >= 0.9 ? 0.02 : 0.3)) return false;
  if (x > 1.95 && x < 4.15 && z > 25.2 && z < 35.3) return true; // A: the mansard's west wall foot (the wall's face is x 4)
  for (const t of pits) { const d = Math.hypot(x - t.x, z - t.z); if (d > 0.4 * t.s + 0.45 && d < 1.7) return true; } // B: the tree pits
  return false;
}

/** The kit's options for the meadow (the tests read them too). */
export function meadowOptions(/** @type {unknown} */ tier, reducedMotion = false) {
  return { area: AREA, ok, count: TUFT_COUNT, edge: 0.35, flowers: 0.42, colours: BLOOMS, grass: GRASS, seedColours: STRAW, y: (/** @type {number} */ _x, /** @type {number} */ z) => (z > P.LEVELS.quayEdgeZ ? QY : 0), seed: SEED, tier, reducedMotion };
}
/** Where the tufts stand (the kit's own scatter, pure). */
export function tuftSpots() { return meadowPlacements(meadowOptions('high')); }

/** @type {Plant | null} */ let live = null;
/** Builds the drifts into `scene` for this tier. */
export function drawUndergrowth(/** @type {import('three').Scene} */ scene, /** @type {unknown} */ quality, reducedMotion = false) {
  if (live) { live.object.removeFromParent(); live.dispose(); live = null; }
  const tier = tierName(/** @type {import('./natureplantbase.js').TierLike} */ (quality));
  if (tier === 'lite') return;
  live = makeMeadow(/** @type {Parameters<typeof makeMeadow>[0]} */ (meadowOptions(tier, reducedMotion)));
  scene.add(live.object);
}
/** The walk's clock and the cat's spot, once a frame. */
export function tickUndergrowth(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { live?.update(t, cat); }
/** Triangles the live drifts draw now (a test and the picture sheet read it). */
export function undergrowthTriangles() { return live ? live.stats.count * live.stats.trianglesEach : 0; }
