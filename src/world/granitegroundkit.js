// Granite Valley: the painted ground (the shared nature kit's ground, src/world/natureground*.js; docs/nature-kit/ground.md). The meadow keeps its mesh (granite.js); its material is swapped for the kit's painted
// meadow, read by world x and z: golden grass in the open middle, fresh green near the river, pale granite grit (scree) and broken rock under the great wall, round river cobbles and damp moss along the banks
// and the falls pool, needles and litter under the giants and the pines, trodden earth round the camp, and the paths' own calm, dry strip. Then one merged mesh of tufts, half-sunk granite stones and pebbles
// (thicker at the path edges, the wall foot and the tree feet) in the life. Seeded, no light, no collider, nothing moves. Lazy: only the stages import it.
import * as P from './graniteplan.js';
import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing, dressingPlacements } from './naturegrounddress.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
const TREES = [...P.pines().map((t) => ({ x: t.x, z: t.z, r: Math.round(30 * t.s) / 100 })), ...P.GROVE.map((g) => ({ x: g.x, z: g.z, r: g.r * 1.2 }))];
const waterGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(P.riverGap(x, z), Math.hypot(x - P.POOL.x, z - P.POOL.z) - P.POOL.r);

/** The recipe: the meadow's whole 120 m square, edge to edge. */
export const GRANITE_GROUND_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('meadow'),
  box: Object.freeze({ minX: -60, maxX: 60, minZ: -60, maxZ: 60 }),
  size: 512,
  seed: 41,
  colours: [0x87ad64, 0x709951, 0x9cb762, 0x98bd6a], // the meadow's own four greens, 6% lighter, so each view is as bright as the plain lawn was (within 2%)
  paths: P.PATHS,
  walls: (/** @type {number} */ x, /** @type {number} */ z) => z - P.WALL.face - 0.5, // the wall's foot: scree and grit
  water: waterGap,
  trees: TREES,
  zones: /** @type {Zone[]} */ ([
    { near: (x, z) => 30 - z, from: 8, within: 26, ground: 'straw', amount: 0.5, modeAmount: 0, wobble: 7 }, // the open meadow dries to gold towards the south
    { near: 'noise', scale: 6, within: 0.7, ground: 'turf', amount: 0.4, modeAmount: 0 }, // fresher, greener patches
    { near: (x, z) => z + 36, from: 0, within: 11, ground: 'scree', amount: 0.8, wobble: 3 }, // pale granite grit and talus under the wall
    { near: 'noise', scale: 4, within: 0.5, ground: 'scree', amount: 0.35, modeAmount: 0.4 }, // broken rock showing through the grit
    { near: P.riverGap, within: 3, ground: 'shingle', amount: 0.55, wobble: 1.2 }, // river cobbles on the banks
    { near: (x, z) => Math.hypot(x - P.POOL.x, z - P.POOL.z) - P.POOL.r, within: 3, ground: 'shingle', amount: 0.5, wobble: 1.2 }, // and round the falls pool
    { near: (x, z) => P.riverGap(x, z) - 3, within: 4, ground: 'moss', amount: 0.4, wobble: 2 }, // damp moss beyond the cobbles
    { near: (x, z) => Math.hypot(x - P.CAMP.x, z - P.CAMP.z) - P.CAMP.r + 1.5, within: 2.5, ground: 'packedEarth', amount: 0.6, wobble: 1.2 }, // trodden at the camp
  ]),
  key: 'granite',
});

/** Paints the meadow (the scene's ground mesh that is not a trail). Returns the kit's handle, or null when there is none. */
export function paintGraniteGround(/** @type {import('three').Scene} */ scene) {
  const lawn = /** @type {import('three').Mesh | undefined} */ (scene.children.find((c) => /** @type {import('three').Mesh} */ (c).isMesh && c.userData.ground && !c.userData.trail));
  return lawn ? makePaintedGround({ ...GRANITE_GROUND_RECIPE, onto: lawn, grain: 0.5 }) : null;
}

/** @type {WeakMap<import('three').Scene, NonNullable<ReturnType<typeof paintGraniteGround>>>} */
export const painted = new WeakMap(); // each build's painted meadow, made with the build, tiered and dressed by that scene's life

const SOLID = P.graniteColliders();
const raised = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([dx, dz]) => P.GRANITE_GROUND.y(x + dx, z + dz) > 0.01);
/** The dressing's places: never on a path, a collider, the river, the camp's core, the spawn, or ground the climb lifts. Same every time. */
export function graniteDressingPlacements() {
  const B = P.GRANITE_BOUNDS;
  return dressingPlacements({
    box: { minX: B.minX + 1.5, maxX: B.maxX - 1.5, minZ: B.minZ + 1.2, maxZ: B.maxZ - 1.2 },
    seed: 43, tufts: 28, stones: 24, pebbles: 50, // 2,316 triangles on HIGH (the pass's 2,500 cap): the painted floor carries the change, these are the few solid things
    paths: P.PATHS, walls: GRANITE_GROUND_RECIPE.walls, trees: TREES, water: waterGap,
    avoid: (x, z, r) => SOLID.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.3) || raised(x, z, r + 0.6) || Math.hypot(x - P.CAMP.x, z - P.CAMP.z) < 2 || Math.hypot(x - P.GRANITE_SPAWN.x, z - P.GRANITE_SPAWN.z) < 7,
  });
}

/** Adds the painted ground's tier and the dressing to the place's life (the tier is known only here); the life comes back with its dispose wrapped. @template {{ dispose: () => void }} T */
export function withGround(/** @type {T} */ life, /** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx) {
  const paint = painted.get(ctx.scene) ?? null;
  const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier);
  paint?.setTier(tier);
  const dress = makeGroundDressing({ placements: graniteDressingPlacements(), seed: 43, tier, reducedMotion: !!ctx.reducedMotion });
  ctx.scene.add(dress.object);
  const done = life.dispose;
  life.dispose = () => { dress.dispose(); paint?.dispose(); painted.delete(ctx.scene); done.call(life); };
  return life;
}
