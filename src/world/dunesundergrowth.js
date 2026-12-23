// =============================================================================
// DUNE OASIS, BEAUTY PASS (undergrowth): THE GREEN BANKS. Where the desert gets a little water the sand greens: a lush fringe of grass and small flowers round the spring, and after rain
// drifts of grass with yellow and lilac wild flowers on the dune slopes beside the arrival and the way to the pool (desert chamomile and coreopsis-like daisies, a thistle's lilac,
// sage), the way an oasis edge and a wadi bank really look. Built with the shared nature kit's makeMeadow (docs/nature-kit/plants.md), in two draws: DRY (olive and straw grass, three
// drifts by the arrival, the camp road and the way to the pool) and WET (a deeper green fringe on the pool's south and west shore, thickest at the water and growing taller toward it).
// Never on the water, the beach where she drinks, the walking lines, the arrival court, the camp's floor, a place of interest or within reach of any collider. Seeded (the kit's
// streams, no random number), no collider, no light; a pleasant still frame in reduced motion; LOW draws half, LITE none.
// =============================================================================
import * as THREE from 'three';
import * as P from './dunesplan.js';
import { makeMeadow, meadowPlacements } from './natureplantmeadow.js';
import { tierName } from './natureplantbase.js';

/** @typedef {{ x: number, z: number, rx: number, rz: number, yaw: number }} Drift */
/** The dry drifts: ellipses on the dune slopes, off the walking lines (the arrival to the pool, and to the camp). */
export const DRIFTS = Object.freeze([
  Object.freeze({ x: 10.5, z: 32, rx: 2.4, rz: 1.5, yaw: 0.2 }), // the bank south of the way to the pool (the first thing on her right)
  Object.freeze({ x: -8.5, z: 31.5, rx: 2.4, rz: 1.5, yaw: -0.15 }), // beside the camp road
]);
/** The walking lines kept clear: the arrival to the pool's near shore, and to the camp. [x0, z0, x1, z1] */
export const LINES = Object.freeze([[0, 35, 15, 23], [0, 35, -17, 22], [0, 35, 0, 22]]);
const LINE_CLEAR = 2.4;
const COLOURS = Object.freeze({ dryGrass: 0x95a05a, wetGrass: 0x5a9348, dryFlowers: [0xf0c93a, 0xc98ad0, 0xf2e7b8, 0xe8b23a], wetFlowers: [0xf5f0dc, 0xf0c93a, 0xd9a0d6] });

/** Distance from a point to a segment. @param {number} x @param {number} z @param {readonly number[]} s */
function segDist(x, z, s) {
  const dx = s[2] - s[0]; const dz = s[3] - s[1];
  const t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - (s[0] + dx * t), z - (s[1] + dz * t));
}
/** Is the ground free of anything solid or special at (x, z)? @param {number} x @param {number} z */
function free(x, z) {
  if (Math.abs(x) > P.DUNES_BOUNDS.maxX - 3 || z < P.DUNES_BOUNDS.minZ + 3 || z > P.DUNES_BOUNDS.maxZ - 3) return false;
  if (P.inPool(x, z, 0.5)) return false;
  if (P.FLATS.some((f) => f.id !== 'pool' && Math.hypot(x - f.x, z - f.z) < f.r + 1)) return false;
  if (P.DUNES_POIS.some((q) => Math.hypot(x - q.x, z - q.z) < 2.5)) return false;
  if (LINES.some((s) => segDist(x, z, s) < LINE_CLEAR)) return false;
  return !SOLIDS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.9);
}
const SOLIDS = P.dunesColliders();
/** The pool-side angle (radians, in the pool's own frame) of a point. @param {number} x @param {number} z */
function poolAngle(x, z) {
  const c = Math.cos(P.POOL.yaw); const s = Math.sin(P.POOL.yaw);
  const u = (x - P.POOL.x) * c + (z - P.POOL.z) * s; const v = -(x - P.POOL.x) * s + (z - P.POOL.z) * c;
  return Math.atan2(v / P.POOL.rz, u / P.POOL.rx);
}
/** @param {number} x @param {number} z */
export const dryOk = (x, z) => free(x, z) && DRIFTS.some((d) => {
  const c = Math.cos(d.yaw); const s = Math.sin(d.yaw);
  const u = ((x - d.x) * c + (z - d.z) * s) / d.rx; const v = (-(x - d.x) * s + (z - d.z) * c) / d.rz;
  return u * u + v * v <= 1;
});
/** The pool's shore ring from its east round the south to its west: not the open north-west beach (3.7 to 5.2 rad round the pool, as the shrubs keep it). @param {number} x @param {number} z */
export const wetOk = (x, z) => {
  if (!free(x, z) || P.inPool(x, z, 0.35) || !P.inPool(x, z, 2.1)) return false;
  const a = (poolAngle(x, z) + Math.PI * 2) % (Math.PI * 2);
  return a > 0.9 && a < 3.0;
};

/** The two meadows' options, shared by the builder and the tests. @param {'dry' | 'wet'} kind */
export function meadowOptions(kind) {
  const wet = kind === 'wet';
  return {
    area: wet ? { minX: 12, maxX: 32, minZ: 17, maxZ: 26 } : { minX: -11, maxX: 13, minZ: 29, maxZ: 34 },
    ok: wet ? wetOk : dryOk,
    count: wet ? 22 : 30,
    edge: wet ? 0.7 : 0.5,
    flowers: wet ? 0.7 : 0.9,
    colours: [...(wet ? COLOURS.wetFlowers : COLOURS.dryFlowers)],
    grass: wet ? COLOURS.wetGrass : COLOURS.dryGrass,
    height: wet ? 1 : 0.95,
    back: /** @type {[number, number]} */ (wet ? [P.POOL.x, P.POOL.z] : [0, -1]),
    y: P.duneY,
    seed: wet ? 41 : 17,
  };
}
/** Where every tuft stands: { dry, wet }, each a list of { x, z, y, scale, colour }. Pure and seeded. */
export function undergrowthPlan() {
  return { dry: meadowPlacements(meadowOptions('dry')), wet: meadowPlacements(meadowOptions('wet')) };
}

/** Both meadows in one group, ready to add to the scene: { object, update(t, cat), dispose(), plan }. `tier` is the walk's tier, `reducedMotion` holds the still frame. */
export function createUndergrowth(/** @type {{ tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean }} */ o = {}) {
  const object = new THREE.Group();
  object.name = 'dunes:undergrowth';
  const parts = tierName(o.tier) === 'lite' ? [] : [makeMeadow({ ...meadowOptions('dry'), tier: o.tier, reducedMotion: o.reducedMotion }), makeMeadow({ ...meadowOptions('wet'), tier: o.tier, reducedMotion: o.reducedMotion })];
  for (const p of parts) object.add(p.object);
  return {
    object,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { for (const p of parts) p.update(t, cat); },
    dispose() { for (const p of parts) p.dispose(); },
  };
}
