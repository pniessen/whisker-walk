// The Secret Garden, beauty pass "big plants": every tree of the garden is the nature kit's (natureplantwoody.js, docs/nature-kit/plants.md), trunk and crown in one piece, in place of the old faceted blobs on bare poles.
//   NATURE IS TRUE. A walled English kitchen garden grows orchard fruit (the three old apple trees, now real broadleaf trees with forked limbs and sky between the leaf clusters, and a young quince trained
//   against the west wall where the wall bush stood), and the lime, ash and poplar of the park or hedgerow rise over its walls from outside: that is what makes a walled garden look walled, so the arrival
//   view (the north wall) now has tall crowns over it, where there was only sky. Beyond the south kerb the meadow keeps a loose line of poplars and one old broadleaf.
//   Several sizes (no tree over its natural size; the young one at half), none in a row: gaps, pairs and a group of three. Round two: small apples (gardenapples.js) on the three apple trees, each half inside a leaf cluster.
// Three instanced draws (and one shade stand-in each for the two broadleaf groups on HIGH: the old trees cast shade on the lawn, the kit crowns do not) (west broadleaf, east broadleaf, poplars: split by side so no one box reaches into the camera's volume behind the landing), no light, no collider (the apple trees keep the old circles of garden.js; every other tree stands outside the garden's bounds). `keep: 'all'` on every one: on LOW a tree is
// drawn in a cheap shape of at most 160 triangles and on LITE in the 40-triangle far shape, each on a trunk to the ground, so no tree is ever bare or missing. Seeded only (the plan below and the kit's own seeds).
import { makeTreeCrown } from './natureplantwoody.js';
import { tierName } from './natureplantbase.js';
import { createApples } from './gardenapples.js'; // round two: small apples on the three apple trees

/** @typedef {{ x: number, z: number, scale: number }} Spot */
/** The garden's fixed trees, as data the tests and the colliders read: y is the ground the trunk starts in (the meadow beyond the walls lies 4 cm lower than the lawn). */
export const GARDEN_TREE_PLAN = Object.freeze({
  /** The west side, in one draw (its box stays clear of the camera's volume behind the landing): the old apple tree in the north-west corner, the young quince on the west wall (its trunk just outside the bounds), a limb over the north wall and one over the west wall. */
  west: Object.freeze(/** @type {Spot[]} */ ([{ x: -7, z: -6.6, scale: 0.98 }, { x: -9.45, z: -5.6, scale: 0.5 }, { x: -5.6, z: -11.7, scale: 1 }, { x: -11.7, z: -1.5, scale: 0.95 }])),
  /** The east side, in one draw: the two apple trees (circle colliders in garden.js) and two old broadleaf trees in the south meadow. */
  east: Object.freeze(/** @type {Spot[]} */ ([{ x: 7.5, z: -3.2, scale: 0.92 }, { x: 7.6, z: 6.4, scale: 0.88 }, { x: 3.4, z: 21.5, scale: 0.95 }, { x: 10.5, z: 22.5, scale: 0.9 }])),
  /** Poplars: a pair over the north wall, two over the east wall, and a loose line in the south meadow. */
  poplar: Object.freeze(/** @type {Spot[]} */ ([
    { x: -1.3, z: -11.8, scale: 0.95 }, { x: 4.3, z: -11.6, scale: 1 },
    { x: 11.6, z: -6.4, scale: 1 }, { x: 11.8, z: 1.4, scale: 0.84 },
    { x: -0.4, z: 24.4, scale: 1 },
  ])),
});
/** Ground under a tree: the garden's lawn is level, the meadow outside the walls 4 cm lower. */
const groundAt = (/** @type {number} */ x, /** @type {number} */ z) => (Math.abs(x) <= 10.8 && z >= -10.8 && z <= 10.8 ? 0 : -0.04);
const LEAF = [0x5c9c46, 0x70b252, 0x4c8c3e], POPLAR = [0x569448, 0x6aaa56, 0x468640];
const BARK = 0x6b4f35, POPLAR_BARK = 0x7a6a52;
const SEED = Object.freeze({ west: 32, east: 34, poplar: 33 });

/** Builds the garden's trees into `scene` on `tier` (a name or quality.js's object). Returns { update(t, cat), dispose(), stats() } like the kit's own plants. */
export function createGardenTrees(/** @type {{ scene: import('three').Scene, tier?: unknown, reducedMotion?: boolean }} */ { scene, tier, reducedMotion = false }) {
  const name = tierName(/** @type {import('./natureplantbase.js').TierLike} */ (tier ?? 'high'));
  const put = (/** @type {Spot[]} */ list) => list.map((s) => ({ x: s.x, z: s.z, y: groundAt(s.x, s.z), scale: s.scale }));
  const kit = (/** @type {'broadleaf' | 'poplar'} */ kind, /** @type {readonly Spot[]} */ list, /** @type {number} */ seed) => makeTreeCrown({ kind, placements: put([...list]), colours: kind === 'poplar' ? POPLAR : LEAF, trunk: kind === 'poplar' ? POPLAR_BARK : BARK, seed, tier: name, reducedMotion, keep: 'all', shadow: kind === 'broadleaf' });
  const plants = [kit('broadleaf', GARDEN_TREE_PLAN.west, SEED.west), kit('broadleaf', GARDEN_TREE_PLAN.east, SEED.east), kit('poplar', GARDEN_TREE_PLAN.poplar, SEED.poplar)];
  for (const p of plants) scene.add(p.object);
  const at = (/** @type {readonly Spot[]} */ l, /** @type {number[]} */ ix) => put(ix.map((i) => l[i]));
  const apples = createApples({ scene, tier: name, groups: [{ spots: at(GARDEN_TREE_PLAN.west, [0]), seed: SEED.west }, { spots: at(GARDEN_TREE_PLAN.east, [0, 1]), seed: SEED.east }] });
  return {
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of plants) p.update(t, cat); },
    dispose() { apples.dispose(); for (const p of plants) { scene.remove(p.object); p.dispose(); } },
    /** Triangles drawn now, and draw calls. */
    stats() { return { triangles: plants.reduce((n, p) => n + p.stats.count * p.stats.trianglesEach, 0) + apples.stats().triangles, calls: plants.length + apples.stats().calls }; },
  };
}
