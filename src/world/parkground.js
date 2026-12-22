// City Park: the painted ground (the shared nature kit's ground, src/world/natureground*.js; docs/nature-kit/ground.md). The lawn keeps its one mesh (park.js); its material is swapped for the kit's painted
// turf, read by world x and z, so it has no new draw and nothing to flicker: a mown lawn in several soft greens with fresher clover patches and drier, sun-warmed ones; trodden earth under the benches and the
// lamp posts; litter and moss at the trees' feet; a damp, mossy bank round the duck pond; an earthy ring at the fountain's beds; and the gravel walks' own calm, dry strip with a worn verge. Then one merged
// mesh of tufts, half-sunk stones and pebbles (thicker at the walks, the pond and the trees). Seeded, no light, no collider, nothing moves. Not a start-up file: the Park's own download carries it.
import { makePaintedGround, makeGroundDressing, dressingPlacements } from './natureground.js';
import { PARK_BENCHES, PARK_LAMPS } from './parkbeauty.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
/** @typedef {{ x: number, z: number, r: number }} Disc */

const BOX = Object.freeze({ minX: -60, maxX: 60, minZ: -60, maxZ: 60 });
const POND = Object.freeze({ x: -14, z: 2, r: 7 });
const FOUNTAIN = Object.freeze({ x: 0, z: 20 });
const PICNIC = Object.freeze({ x: 0, z: 24 });
/** The walks (park.js PARK_PATHS), 3 m wide. */
const WALKS = Object.freeze([[0, 48, 0, 20], [0, 20, -4, 4], [-4, 4, -8, -18], [-8, -18, 12, -30], [0, 20, 16, 10]]);
/** The big trees: park.js's twelve tree spots (scale 1.2 + ((x + z) % 4) * 0.15), the four corner trees and the oak. */
const TREE_SPOTS = Object.freeze([[-24, 30], [-30, 10], [-26, -14], [-16, -34], [8, -38], [22, -22], [28, 0], [24, 24], [12, 36], [-6, 34], [6, -8], [16, -6], [-40, -40], [40, 40], [-40, 40], [40, -40], [4.5, 27.3]]);
const TREES = TREE_SPOTS.map(([x, z]) => ({ x, z, r: 0.55 }));
const pondGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - POND.x, z - POND.z) - POND.r;
const fountainGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - FOUNTAIN.x, z - FOUNTAIN.z) - 3;
const benchGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(...PARK_BENCHES.map(([bx, bz]) => Math.hypot(x - bx, z - bz) - 1.1), ...PARK_LAMPS.map(([lx, lz]) => Math.hypot(x - lx, z - lz) - 0.4));

/** The recipe: the lawn's whole 120 m square, edge to edge. */
export const PARK_GROUND_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('turf'),
  box: BOX,
  size: 512, // 23 cm a texel: the zones are metres wide and soft; the grain and the pattern carry the fine detail
  seed: 61,
  colours: [0x5fa84c, 0x549c44, 0x6aae4f, 0x5ea74a], // the lawn's own green (0x5c9e4e), lifted a few percent so each view is as bright as the plain lawn was (within 2%)
  paths: [{ w: 3, segs: WALKS.map((s) => [...s]) }],
  water: pondGap,
  trees: TREES,
  zones: /** @type {Zone[]} */ ([
    { near: () => -1, within: 1, amount: 0, modeAmount: 1, mode: 0 }, // open lawn: the calm, mown pattern
    { near: 'noise', scale: 9, within: 0.6, ground: 'straw', amount: 0.22, modeAmount: 0, wobble: 4 }, // sun-warmed, drier patches
    { near: 'noise', scale: 5, within: 0.66, ground: 'turf', amount: 0.45, modeAmount: 0.8, mode: 0.5, wobble: 2 }, // fresher, longer clover-green patches
    { near: pondGap, within: 3.2, ground: 'moss', amount: 0.55, wobble: 1.4 }, // the pond's damp bank
    { near: pondGap, within: 0.9, ground: 'mud', amount: 0.55, wobble: 0.5 }, // a wet, dark rim at the waterline
    { near: fountainGap, from: 0.2, within: 2.4, ground: 'packedEarth', amount: 0.35, modeAmount: 0.3, wobble: 0.8 }, // the beds' earth round the fountain
    { near: benchGap, within: 0.9, ground: 'packedEarth', amount: 0.5, wobble: 0.5 }, // trodden under the benches and lamp posts
    { near: (x, z) => Math.hypot(x - PICNIC.x, z - PICNIC.z) - 1.8, within: 1.6, ground: 'turf', amount: 0.25, modeAmount: 0, wobble: 0.8 }, // the picnic spot, flattened
  ]),
  key: 'park',
});

/** Paints the lawn (the scene's ground mesh that is not a trail) for the tier the walk builds at. Returns the kit's handle, or null when there is none. @param {import('three').Scene} scene @param {unknown} [tier] */
export function paintParkGround(scene, tier) {
  const lawn = /** @type {import('three').Mesh | undefined} */ ((scene.children ?? []).find((c) => /** @type {import('three').Mesh} */ (c).isMesh && c.userData.ground && !c.userData.trail));
  return lawn ? makePaintedGround({ ...PARK_GROUND_RECIPE, onto: lawn, grain: 0.9, tier: /** @type {import('./naturegroundmat.js').TierLike} */ (tier) }) : null;
}

/** The dressing's places: never on a walk, a collider, the pond, the fountain and its beds, a bench, a lamp, the picnic, the holiday spots or the spawn. Same every time. @param {readonly Disc[]} solid */
export function parkDressingPlacements(solid) {
  return dressingPlacements({
    box: { minX: -47, maxX: 47, minZ: -52, maxZ: 53 },
    seed: 67, tufts: 24, stones: 20, pebbles: 60, // about 2,076 triangles on HIGH (the pass's 2,500 cap): the painted floor carries the change, these are the few solid things
    paths: [{ w: 3, segs: WALKS.map((s) => [...s]) }],
    trees: TREES,
    water: pondGap,
    avoid: (x, z, r) => solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.4)
      || Math.hypot(x - FOUNTAIN.x, z - FOUNTAIN.z) < 6.2 + r
      || Math.hypot(x - PICNIC.x, z - PICNIC.z) < 2.4 + r
      || benchGap(x, z) < r + 0.5
      || Math.hypot(x + 14.5, z - 17) < 2.8 + r || Math.hypot(x + 9.2, z - 8.6) < 3 + r // the holiday tree and menorah
      || Math.hypot(x, z - 45) < 3 + r || Math.hypot(x - 6, z - 38) < 3 + r // the spawn, the billboard
      || [[5, 33], [-12, -14], [2, 32], [-10, -8]].some(([bx, bz]) => Math.hypot(x - bx, z - bz) < 1.8 + r), // the boxes and puddles
  });
}

/** Strews the lawn with tufts, half-sunk stones and pebbles (one merged mesh, added to the scene) for the tier the walk builds at. Nothing moves, so reduced motion is the same picture. The walk takes the scene down at its end. @param {import('three').Scene} scene @param {readonly Disc[]} solid @param {unknown} [tier] */
export function dressParkGround(scene, solid, tier) {
  const dress = makeGroundDressing({ placements: parkDressingPlacements(solid), seed: 67, tier: /** @type {import('./naturegroundmat.js').TierLike} */ (tier) });
  dress.object.userData.dressing = true; // the silhouette count subtracts it, as it does the harbour dressing
  scene.add(dress.object);
  return dress;
}
