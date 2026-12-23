// The Gorge: the painted floor (the shared nature kit's ground, src/world/natureground*.js; docs/nature-kit/ground.md). The floor plane keeps its mesh and its vertex colours (the damp stream edge, the
// darker wall feet, the warm open middle and the clear day's paint, all unchanged); the kit's material is laid on it, so each colour is multiplied by a map read by world x and z. The map's colours are
// near white (a multiplier): sand that drifts paler and greyer in broad soft patches, bedded grit and broken sandstone at the wall feet, round river cobbles and a damp, faintly green edge along the stream,
// and the paths' own calm strip. Then one merged mesh in the life: a few half-sunk sandstone stones and pebbles, and dry tufts, thicker at the path edges, the wall feet and the water. The old flat
// bank and talus cells (gorge.js meadowMesh) are no longer drawn: they would read as cut paper on a grained floor, and the map paints their job. Seeded; no light, no collider; nothing moves.
// Only the Gorge's own chunk imports it (gorge.js), so the start-up does not grow. It never imports gorge.js (the world hands over its own plans), so there is no cycle.
import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing, dressingPlacements } from './naturegrounddress.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
/** @typedef {{ paths: readonly (readonly number[])[], width: number, walls: readonly (readonly number[])[], stream: { minX: number, maxX: number, minZ: number, maxZ: number }, segDist: (x: number, z: number, x1: number, z1: number, x2: number, z2: number) => number }} GorgeFloorPlan */

/** @type {WeakMap<import('three').Scene, ReturnType<typeof makePaintedGround>>} */
export const painted = new WeakMap(); // each build's painted floor, tiered and dressed by that scene's life

const HALF = 60; // the plane is 120 m square, centred on the origin

/** The plan's distance fields: the paths as the kit's groups, the nearest wall foot, the stream's edge. */
function fields(/** @type {GorgeFloorPlan} */ plan) {
  const paths = [{ w: plan.width, segs: plan.paths }];
  const walls = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(...plan.walls.map(([x1, z1, x2, z2]) => plan.segDist(x, z, x1, z1, x2, z2))) - 0.2;
  const S = plan.stream;
  const water = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(Math.max(S.minX - x, 0, x - S.maxX), Math.max(S.minZ - z, 0, z - S.maxZ)) - 0.1;
  return { paths, walls, water };
}

/** The recipe: the plane's whole 120 m square. Colours are multipliers on the plane's own vertex colours. */
export function gorgeGroundRecipe(/** @type {GorgeFloorPlan} */ plan) {
  const { paths, walls, water } = fields(plan);
  return {
    ground: /** @type {const} */ ('packedEarth'),
    box: { minX: -HALF, maxX: HALF, minZ: -HALF, maxZ: HALF },
    size: 512,
    seed: 61,
    colours: [0xfffaf2, 0xf6e8d2, 0xfffdf8, 0xeee0c6],
    defaults: false,
    paths, walls, water,
    zones: /** @type {Zone[]} */ ([
      { near: () => 0, within: 1, colour: 0xffffff, amount: 0, mode: 0.03, modeAmount: 1 }, // the open floor is calm: soft sand with grain, no crazing
      { near: 'noise', scale: 7, within: 0.6, colour: 0xffffff, amount: 0.45, modeAmount: 0 }, // paler, finer sand in the open
      { near: 'noise', scale: 3.4, within: 0.5, colour: 0xe2d4ba, amount: 0.45, mode: 0.4, modeAmount: 0.6 }, // coarser, greyer gravel in patches
      { near: (/** @type {number} */ x, /** @type {number} */ z) => walls(x, z), from: 0, within: 3.2, colour: 0xe4d6c2, amount: 0.55, mode: 0.3, modeAmount: 0.8, wobble: 1.4 }, // the wall's grit
      { near: (/** @type {number} */ x, /** @type {number} */ z) => walls(x, z), from: 0, within: 1.0, colour: 0xd9c6ac, amount: 0.5, mode: 0.8, wobble: 0.6 }, // bedded broken sandstone at the very foot
      { near: (/** @type {number} */ x, /** @type {number} */ z) => water(x, z), from: 0.2, within: 1.4, colour: 0xe0d8cc, amount: 0.45, mode: 0.65, modeAmount: 0.7, wobble: 0.7 }, // faint river cobbles on the banks
      { near: (/** @type {number} */ x, /** @type {number} */ z) => water(x, z), from: 0.2, within: 4.5, colour: 0xdcdcb8, amount: 0.4, modeAmount: 0.15, wobble: 1.6 }, // a damp, faintly green strip beyond them
      { near: (/** @type {number} */ x, /** @type {number} */ z) => water(x, z), from: 0, within: 1.3, colour: 0xc4b498, amount: 0.55, modeAmount: 0, wobble: 0.5 }, // darkest at the water's own edge
    ]),
    key: 'gorge',
  };
}

/** Paints the floor plane (kept as it is: its vertex colours and the day's paint still apply). Returns the kit's handle. */
export function paintGorgeFloor(/** @type {import('three').Mesh} */ plane, /** @type {GorgeFloorPlan} */ plan, /** @type {import('three').Scene} */ scene) {
  const old = /** @type {import('three').MeshStandardMaterial} */ (plane.material);
  const floor = makePaintedGround({ ...gorgeGroundRecipe(plan), onto: plane, grain: 1 });
  floor.material.vertexColors = true; // the plane's colours stay; the map multiplies them
  floor.material.color.copy(old.color).multiplyScalar(1.1); // and its own base colour, the warm sand, a touch lifted for what the grain and the damp edges take away (each view stays within 2% of the plain floor's brightness)
  painted.set(scene, floor);
  return floor;
}

/** Sandstone chips of the canyon's own beds (cream, buff, rose, rust) and dry grass. */
export const SANDSTONE = Object.freeze([0xc9a97e, 0xb89870, 0xd2b48a, 0xa98a66, 0xbe9a78, 0xc4a080]);
export const DRY_TUFTS = Object.freeze([0xa8a468, 0x948f58, 0xb8ad74, 0x86904e]);

/** @typedef {{ plan: GorgeFloorPlan, onFloor: (x: number, z: number) => boolean, free: (x: number, z: number) => boolean, colliders: readonly { x: number, z: number, r: number }[] }} DressPlan */
/** The dressing's places: on the floor only, never on a path, in the stream, on a find, a cave mouth or a collider. Same every time. */
export function gorgeDressingPlacements(/** @type {DressPlan} */ d) {
  const { paths, walls, water } = fields(d.plan);
  return dressingPlacements({
    box: { minX: -49, maxX: 4.5, minZ: -49, maxZ: 49 },
    seed: 67, tufts: 8, stones: 44, pebbles: 120, // 2,076 triangles on HIGH (the pass's 2,500 cap)
    paths, walls, water,
    avoid: (x, z, r) => !d.onFloor(x, z) || !d.onFloor(x + r, z) || !d.onFloor(x - r, z) || !d.onFloor(x, z + r) || !d.onFloor(x, z - r) || !d.free(x, z)
      || d.colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.3) || walls(x, z) < 0.5,
  });
}

/** Adds the painted floor's tier and the dressing to the place's life (the tier is known only here); the life comes back with its dispose wrapped. @template {{ dispose: () => void }} T */
export function withGorgeGround(/** @type {T} */ life, /** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx, /** @type {DressPlan} */ d) {
  const floor = painted.get(ctx.scene) ?? null;
  const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier);
  floor?.setTier(tier);
  const dress = makeGroundDressing({ placements: gorgeDressingPlacements(d), colours: SANDSTONE, tuftColours: DRY_TUFTS, seed: 67, tier, reducedMotion: !!ctx.reducedMotion });
  ctx.scene.add(dress.object);
  const done = life.dispose;
  life.dispose = () => { dress.dispose(); floor?.dispose(); painted.delete(ctx.scene); done?.call(life); };
  return life;
}
