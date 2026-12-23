// Harvest Hollow beauty pass: ground texture, round two (the shared nature kit's ground, src/world/natureground*.js). The lawn (hollow.js) keeps its mesh; its material is swapped for the kit's painted
// meadow, read by world x and z, so it lies edge to edge with no new draw: dry gold and fresh green grass in soft drifts, a deep drift of fallen red-gold leaves under the ring of trees and the orchard,
// leaf litter at every trunk and round the leaf piles, the pumpkin patch's turned brown earth, damp moss under the great oak, a worn dry verge and trodden earth along the paths. Then one merged mesh
// of dry tufts, half-sunk fieldstones and pebbles (thicker at path edges and tree feet) in the life. No loose patches or strips: it is all the lawn's own surface. Seeded, no clock, no random number.
// Lazy: hollowstageb.js calls paint(scene) with the build and dress(life, ctx) in the life. The tier comes with the life (LOW: half the dressing, less grain; LITE: colours only, no dressing).
import * as P from './hollowplan.js';
import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing, dressingPlacements } from './naturegrounddress.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
const rectGap = (/** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ r, /** @type {number} */ x, /** @type {number} */ z) => Math.hypot(Math.max(r.minX - x, 0, x - r.maxX), Math.max(r.minZ - z, 0, z - r.maxZ));
const ORCHARD_BOX = Object.freeze({ minX: -27, maxX: -9, minZ: -12, maxZ: 12 });
const TREES = [...P.ringTrees().map((t) => ({ x: t.x, z: t.z, r: Math.round(40 * t.s) / 100 })), ...P.orchardTrees().map((t) => ({ x: t.x, z: t.z, r: Math.round(40 * t.s) / 100 })), { x: P.GREAT_OAK.x, z: P.GREAT_OAK.z, r: 0.5 * P.GREAT_OAK.s }];
const SOLID = P.hollowColliders();

/** The recipe: the lawn's middle 96 m, edge to edge (the lawn is 120 m; past the box the map's edge colour runs on). */
export const HOLLOW_GROUND_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('meadow'),
  box: Object.freeze({ minX: -48, maxX: 48, minZ: -48, maxZ: 48 }),
  size: 768, // 12.5 cm a texel
  seed: 41,
  paths: P.PATHS,
  trees: TREES,
  colours: Object.freeze([0xd4c76a, 0xddcf72, 0xc8c266, 0xe0d282]), // the old lawn's dry gold-green (0xa6a04a), a little lifted so the painted floor reads as bright as before
  zones: /** @type {Zone[]} */ ([
    { near: 'noise', scale: 7, within: 0.62, ground: 'straw', amount: 0.55, modeAmount: 0, wobble: 3 }, // dry gold drifts of late-season grass
    { near: 'noise', scale: 4.5, within: 0.7, ground: 'turf', amount: 0.3, modeAmount: 0 }, // fresher green patches
    { near: (x, z) => (P.RING.half - 9) - Math.max(Math.abs(x), Math.abs(z)), from: 0, within: 7, ground: 'litter', amount: 0.36, wobble: 3 }, // the ring's drift of fallen leaves
    { near: (x, z) => rectGap(ORCHARD_BOX, x, z), within: 4, ground: 'litter', amount: 0.26, wobble: 2.5 }, // under the orchard
    { near: (x, z) => Math.min(...P.LEAF_PILES.map((p) => Math.hypot(x - p.x, z - p.z) - p.r)), within: 2.2, ground: 'litter', amount: 0.85, wobble: 0.8 }, // spilled from each pile
    { near: (x, z) => rectGap(P.PATCH, x, z), within: 1.3, ground: 'mud', amount: 0.85, wobble: 0.7 }, // the patch's turned earth
    { near: (x, z) => Math.hypot(x - P.GREAT_OAK.x, z - P.GREAT_OAK.z) - 1.5, within: 3.5, ground: 'moss', amount: 0.6, wobble: 1.2 }, // damp under the great oak
    { near: (x, z) => Math.hypot(x - P.BURROW.x, z - P.BURROW.z) - P.BURROW.r, within: 2.4, ground: 'packedEarth', amount: 0.6, wobble: 0.8 }, // trodden round the burrow's mound
  ]),
  key: 'hollow',
});

/** Paints the lawn (the scene's ground mesh that is not a trail). Returns the kit's handle, or null when there is no lawn. */
export function paintHollowGround(/** @type {import('three').Scene} */ scene) {
  const lawn = /** @type {import('three').Mesh | undefined} */ (scene.children.find((c) => /** @type {import('three').Mesh} */ (c).isMesh && c.userData.ground && !c.userData.trail));
  return lawn ? makePaintedGround({ ...HOLLOW_GROUND_RECIPE, onto: lawn, grain: 0.5 }) : null;
}

const TUFTS = Object.freeze([0x9aa74a, 0xb2a050, 0x8a9a44, 0xc2a456, 0x7f9440, 0xa8a252]); // dry autumn grass: gold-green
/** The dressing's places: dry tufts, fieldstones and pebbles, never on a path, a collider, the patch, the burrow's door, a story spot or the spawn. Same every time. */
export function hollowDressingPlacements() {
  const B = P.HOLLOW_BOUNDS;
  return dressingPlacements({
    box: { minX: B.minX + 1.5, maxX: B.maxX - 1.5, minZ: B.minZ + 1.5, maxZ: B.maxZ - 1.5 },
    seed: 53, tufts: 34, stones: 12, pebbles: 36,
    paths: P.PATHS, trees: TREES,
    avoid: (x, z, r) => SOLID.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.4) || rectGap(P.PATCH, x, z) < 0.6 || Math.hypot(x - P.BURROW.x, z - P.BURROW.z) < P.BURROW.r + 2.4 || Math.hypot(x - P.GREAT_OAK.x, z - P.GREAT_OAK.z) < 4.2 || P.HOLLOW_POIS.some((p) => Math.hypot(x - p.x, z - p.z) < 1.2 + r) || Math.hypot(x - P.HOLLOW_SPAWN.x, z - P.HOLLOW_SPAWN.z) < 2 + r,
  });
}

/** Tiers the painted ground and adds the dressing to the life's group (so the life is still one child of the scene), disposing both with it. @template {{ dispose: () => void, group?: import('three').Object3D }} T */
export function withGround(/** @type {T} */ life, /** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx, /** @type {ReturnType<typeof paintHollowGround>} */ painted) {
  const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier);
  painted?.setTier(tier);
  const dress = makeGroundDressing({ placements: hollowDressingPlacements(), seed: 53, tier, reducedMotion: !!ctx.reducedMotion, tuftColours: TUFTS });
  (life.group ?? ctx.scene).add(dress.object);
  const done = life.dispose;
  life.dispose = () => { dress.dispose(); painted?.dispose(); done.call(life); };
  return life;
}
