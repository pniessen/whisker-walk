// The Secret Garden: the painted ground (the shared nature kit's ground, src/world/natureground*.js). The lawn plane (garden.js) keeps its mesh; its material is swapped for the kit's painted
// meadow, read by world x and z: a soft turf of lush and sun-bleached patches edge to edge, moss and damp at the foot of the brick walls, fallen leaves and windfall under the three apple trees,
// turned dark earth round the raised beds, a darker, greener ring where the toadstools grow (a real fairy ring), and the two gravel paths and the fountain's ring painted INTO the same floor
// (they were flat sheets laid on the lawn, which read as cut-outs once the grass has grain). The paths stay the calmest, palest strip; their edges are shaggy with lawn. Then a few half-sunk
// limestone stones, pebbles and tufts, mostly along the path edges and wall feet. The paint is made at build (no tier is known yet, so HIGH); the life sets the tier (LOW: less grain and half
// the dressing; LITE: the colours only, no dressing). Nothing moves, so reduced motion is the same picture. The plan (circles, beds, paths) is handed in by garden.js, which keeps its data.
import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing, dressingPlacements } from './naturegrounddress.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
/** @typedef {{ x: number, z: number, r: number }} Circle */
/** @typedef {{ colliders: readonly Circle[], beds: readonly { x: number, z: number }[], trees: readonly { x: number, z: number, s: number }[], ring: { x: number, z: number, r: number }, fountain: Circle, bench: { x: number, z: number }, wall: number, half: number }} GardenPlan */

/** Half the lawn plane (garden.js draws 22 m). */
export const GARDEN_LAWN_HALF = 11;
/** The two crossing gravel paths (1.4 m, gate to kerb and wall to wall) and the ring round the fountain (1.5 to 2.6 m out), as the kit's paths. */
export const GARDEN_PATHS = Object.freeze([
  Object.freeze({ w: 1.6, segs: Object.freeze([Object.freeze([0, -9.9, 0, 9.9])]) }),
  Object.freeze({ w: 1.6, segs: Object.freeze([Object.freeze([-9.9, 0, 9.9, 0])]) }),
  Object.freeze({ w: 1.2, segs: Object.freeze(Array.from({ length: 24 }, (_, i) => Object.freeze([Math.cos((i / 24) * Math.PI * 2) * 2.05, Math.sin((i / 24) * Math.PI * 2) * 2.05, Math.cos(((i + 1) / 24) * Math.PI * 2) * 2.05, Math.sin(((i + 1) / 24) * Math.PI * 2) * 2.05]))) }),
]);
const BED_HALF = Object.freeze({ x: 1.2, z: 0.65 });
/** Distance to a raised bed's frame (2.4 by 1.3 m), negative inside. */
const bedGap = (/** @type {{ x: number, z: number }} */ b, /** @type {number} */ x, /** @type {number} */ z) => {
  const dx = Math.abs(x - b.x) - BED_HALF.x, dz = Math.abs(z - b.z) - BED_HALF.z;
  return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0);
};

/** The recipe for a plan: the 22 m lawn, edge to edge (the grass pattern is the ground's own; the zones are this place's). */
export function gardenGroundRecipe(/** @type {GardenPlan} */ plan) {
  const H = GARDEN_LAWN_HALF, wallGap = (/** @type {number} */ x, /** @type {number} */ z) => plan.wall - 0.2 - Math.max(Math.abs(x), Math.abs(z));
  const nearBeds = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(...plan.beds.map((b) => bedGap(b, x, z)));
  return {
    ground: /** @type {const} */ ('meadow'),
    box: Object.freeze({ minX: -H, maxX: H, minZ: -H, maxZ: H }),
    size: 768, // 3 cm a texel is not needed: the patches and edges are soft; the blades are the repeating tile's
    seed: 41,
    colours: Object.freeze([0x76a857, 0x82b35d, 0x6ba152, 0x8cb963]),
    defaults: false,
    walls: wallGap,
    trees: plan.trees.map((t) => ({ x: t.x, z: t.z, r: 0.5 * t.s })),
    paths: GARDEN_PATHS,
    zones: /** @type {Zone[]} */ ([
      { near: 'noise', scale: 7.5, within: 0.52, colour: 0x5c9446, amount: 0.22, modeAmount: 0, wobble: 3 }, // lush, shaded patches
      { near: 'noise', scale: 5.2, within: 0.55, colour: 0x8ab85c, amount: 0.26, modeAmount: 0, wobble: 2 }, // sun-warmed patches
      { near: 'noise', scale: 2.6, within: 0.64, colour: 0x829c48, amount: 0.16, modeAmount: 0.2, wobble: 1 }, // a little dry clover and moss-yellow
      { near: 'wall', from: 0, within: 1.7, ground: 'moss', amount: 0.3, modeAmount: 0.2, wobble: 0.7 }, // damp moss at the brick feet
      { near: 'wall', from: 0, within: 0.55, colour: 0x5a7f42, amount: 0.2, modeAmount: 0, wobble: 0.4 }, // darkest in the corner against the brick
      { near: 'tree', from: 0.3, within: 1.7, ground: 'litter', amount: 0.38, modeAmount: 0.4, wobble: 0.6 }, // leaves and windfall under the apple trees
      { near: nearBeds, from: 0, within: 0.8, colour: 0x6a5238, amount: 0.5, mode: 0.3, wobble: 0.3 }, // turned earth where she has dug round the beds
      { near: (x, z) => Math.abs(Math.hypot(x - plan.ring.x, z - plan.ring.z) - plan.ring.r), from: 0.1, within: 0.7, colour: 0x4e8c3e, amount: 0.5, modeAmount: 0, wobble: 0.25 }, // the fairy ring: darker, lusher grass
      { near: 'path', from: 0.15, within: 0.6, colour: 0x5f9a47, amount: 0.3, modeAmount: 0.4, wobble: 0.3 }, // lawn shaggy and rich along the gravel's edge
      { near: 'path', from: 0, within: 0.16, colour: 0xa9a27c, amount: 0.5, mode: 0.2, wobble: 0.12 }, // the gravel's worn, mossy rim
      { near: 'path', from: -0.1, within: 0.3, colour: 0xd2c6a2, amount: 0.95, mode: 0.14, wobble: 0.08 }, // the gravel paths: pale, packed, the calmest strip
    ]),
    key: 'garden',
  };
}

/** Paints the lawn (the scene's 'garden:ground'). Returns the kit's handle, or null when there is no lawn. */
export function paintGardenGround(/** @type {import('three').Scene} */ scene, /** @type {GardenPlan} */ plan) {
  const lawn = /** @type {import('three').Mesh | undefined} */ (scene.getObjectByName('garden:ground'));
  return lawn ? makePaintedGround({ ...gardenGroundRecipe(plan), onto: lawn, grain: 0.5 }) : null;
}

export const LIMESTONE = Object.freeze([0xa89f8a, 0x978f7c, 0xb5aa92, 0x8a8474, 0x9d8d74]);
export const GARDEN_TUFTS = Object.freeze([0x5a8a42, 0x6f9a4a, 0x7fa850, 0x4f7f3c]);

/** The dressing's places: a few limestone stones and pebbles and tufts, thicker at the path edges and wall feet; never on a path, a collider, a bed, the fairy ring, the fountain or the bench. Same every time. */
export function gardenDressingPlacements(/** @type {GardenPlan} */ plan) {
  const B = plan.half - 0.7, solid = plan.colliders;
  return dressingPlacements({
    box: { minX: -B, maxX: B, minZ: -B, maxZ: B },
    seed: 43, tufts: 24, stones: 18, pebbles: 80,
    paths: GARDEN_PATHS, walls: (x, z) => plan.wall - 0.2 - Math.max(Math.abs(x), Math.abs(z)), trees: plan.trees.map((t) => ({ x: t.x, z: t.z, r: 0.5 * t.s })), edge: 0.7,
    avoid: (x, z, r) => Math.max(Math.abs(x), Math.abs(z)) > plan.half - 0.25 || solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.3)
      || plan.beds.some((b) => bedGap(b, x, z) < r + 0.25)
      || Math.hypot(x - plan.ring.x, z - plan.ring.z) < plan.ring.r + 0.8
      || Math.hypot(x - plan.fountain.x, z - plan.fountain.z) < 2.9
      || Math.hypot(x - plan.bench.x, z - plan.bench.z) < 1.4
      || Math.hypot(x, z + plan.wall) < 2.2, // the gate's doorstep
  }).map((p) => (p.kind === 'stone' ? { ...p, scale: Math.round((p.scale ?? 1) * 55) / 100 } : p)); // garden-sized stones: small ones, not boulders
}

/** Adds the painted ground's tier and the dressing to the place's life (the tier is known only here): the life comes back with its dispose wrapped. @template {{ dispose: () => void }} T */
export function withGardenGround(/** @type {T} */ life, /** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx, /** @type {ReturnType<typeof paintGardenGround>} */ painted, /** @type {GardenPlan} */ plan) {
  const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier);
  painted?.setTier(tier);
  const dress = makeGroundDressing({ placements: gardenDressingPlacements(plan), colours: LIMESTONE, tuftColours: GARDEN_TUFTS, seed: 43, tier, reducedMotion: !!ctx.reducedMotion });
  ctx.scene.add(dress.object);
  const done = life.dispose;
  life.dispose = () => { ctx.scene.remove(dress.object); dress.dispose(); painted?.dispose(); done.call(life); };
  return life;
}
