// LIGHTHOUSE POINT: BIG PLANTS (a beauty pass). The headland had no tree at all: a keeper's cottage standing bare on the plateau, a bare cliff lip. Now it has the windbreak a real keeper plants and the wind
// then shapes: dark Monterey-cypress-like conifers and a few wind-pruned sycamores (the two trees that hold on in a salt gale), in three small groups of two or three of different ages and sizes, with gaps between:
// behind (north of) the cottage, on the plateau's south lip above the cove, and on its east lip. Nothing stands on a path, near the door, the bell, the bench or the flagpole, or between the arrival and an animal.
// All from the shared nature kit (makeTreeCrown, two draws), never above its natural size (scale 1), every tree kept on every setting (`keep: 'all'`: LOW draws the kit's cheap shape, LITE its far one), because each
// trunk has a collider (a small circle added to the area's own list) so a bare trunk is never walked through. Reduced motion holds the kit's one still frame. No light, no random number, no clock of its own.
// The kit is loaded lazily when the life starts, so the landing chunk grows by this small data file only.
import { hash01 } from './hashmath.js';
import { PLATEAU_Y } from './lighthouseplan.js';

/** @typedef {{ x: number, z: number, scale: number }} TreeAt */
/** @typedef {{ x: number, z: number, r: number }} Circle */

export const CONIFER_NEEDLE = Object.freeze([0x2e5a40, 0x35653f, 0x294f39, 0x3b6a45]);
export const SYCAMORE_LEAF = Object.freeze([0x6a8a46, 0x5d7e3f, 0x778f4c, 0x52703a]);
export const BARK_CONIFER = 0x6b4a36;
export const BARK_SYCAMORE = 0x6f6150;
export const TRUNK_R = 0.4; // the collider round each trunk
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
/** One tree's size from its place: a kit size of its own, 0.45 to 1 and never above (no enlarged kit plant). */
const sized = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ lo, /** @type {number} */ hi) => round2(Math.min(1, lo + (hi - lo) * hash01(x, z, 71)));

// [x, z, low, high]: the plateau is at PLATEAU_Y. Clear of the paths (PLATEAU_PATH_LINES), the cottage (and its door on the east side), the garden walls, the bell and its rope, the bench, the flagpole,
// the tower's stair and every boulder (test/lighthouse.contract.test.js keeps the list so).
const CONIFERS = Object.freeze([
  [-37.4, -13.4, 0.9, 1], [-34.5, -14.8, 0.74, 0.86], [-31.8, -13.6, 0.5, 0.62], // the windbreak behind the cottage: an old one, a middle one and a young one
  [-17.6, 1.5, 0.78, 0.9], [-15.4, 2.5, 0.52, 0.64], // the south lip, above the cove
  [-7.6, -3.7, 0.7, 0.82], // the east lip
  [-8.1, -29.6, 0.86, 1], [-10.0, -31.4, 0.58, 0.7], // the east lip's far end, north of the cave's roof: a pair on the cliff top, seen from the cove
]);
const SYCAMORES = Object.freeze([
  [-29.9, -15.6, 0.62, 0.74], [-27.4, -14.4, 0.42, 0.52], // beside the windbreak, wind-pruned and small
  [-19.8, 2.3, 0.5, 0.6], // the south lip's low one
]);

/** The trees of each kind, as kit placements on the plateau. Seeded, plain data. */
export function lighthouseTrees() {
  const place = (/** @type {readonly (readonly number[])[]} */ rows) => rows.map(([x, z, lo, hi]) => ({ x, z, y: PLATEAU_Y, scale: sized(x, z, lo, hi), yaw: round2(hash01(x, z, 72) * Math.PI * 2) }));
  return { conifers: place(CONIFERS), sycamores: place(SYCAMORES) };
}

/** The trunk colliders to add to the area's own (every tree, on every setting). */
export function lighthouseTreeColliders() {
  const t = lighthouseTrees();
  return [...t.conifers, ...t.sycamores].map((p) => ({ x: p.x, z: p.z, r: TRUNK_R }));
}

/** Adds the trees to a walk: `{ update(dt, cat), dispose() }`. @param {{ scene: import('three').Scene, tier?: unknown, reducedMotion?: boolean }} o */
export function createLighthousePlants({ scene, tier, reducedMotion = false }) {
  /** @type {{ object: import('three').Object3D, update: (t: number, cat?: { x: number, z: number }) => void, dispose: () => void }[]} */
  let builds = [];
  let done = false;
  let clock = 0;
  import('./natureplant.js').then(({ makeTreeCrown }) => {
    if (done) return;
    const t = lighthouseTrees();
    const t0 = /** @type {Parameters<typeof makeTreeCrown>[0]['tier']} */ (tier);
    builds = [
      makeTreeCrown({ kind: 'conifer', placements: t.conifers, colours: [...CONIFER_NEEDLE], trunk: BARK_CONIFER, seed: 41, tier: t0, keep: 'all', reducedMotion }),
      makeTreeCrown({ kind: 'broadleaf', placements: t.sycamores, colours: [...SYCAMORE_LEAF], trunk: BARK_SYCAMORE, seed: 42, tier: t0, keep: 'all', reducedMotion }),
    ];
    for (const b of builds) scene.add(b.object);
  });
  return {
    update(/** @type {number} */ dt, /** @type {{ x: number, z: number } | null | undefined} */ cat) { clock += dt || 0; for (const b of builds) b.update(clock, cat ?? undefined); },
    dispose() {
      if (done) return;
      done = true;
      for (const b of builds) { scene.remove(b.object); b.dispose(); }
      builds = [];
    },
  };
}
