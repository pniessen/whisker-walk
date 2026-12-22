// Alpine Village: the painted ground (the shared nature kit's ground, src/world/natureground*.js). The sloped lawn (alpine.js) keeps its mesh; its material is swapped for the kit's painted
// meadow, read by world x and z, so it lies on the slope with no new draw and nothing to flicker: a high meadow in several greens with clover and dry patches, mown fresh turf in the village,
// gold grass up the slope, scree and damp moss at the foot of the rock wall, needles and moss round the pines, a damp ring at the fountain, straw spilled round the hay huts, trodden earth at
// the chalets' feet and the paths' worn, dry verges. Then one merged mesh of tufts, half-sunk stones and pebbles (thicker at the path edges, the wall foot and the tree feet) in the life.
// The paint is made at build (no tier is known yet, so HIGH); the life sets the tier (LOW: one grain sample; LITE: the colours only, no dressing).
import * as P from './alpineplan.js';
import { makePaintedGround, makeGroundDressing, dressingPlacements } from './natureground.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
const rectGap = (/** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ r, /** @type {number} */ x, /** @type {number} */ z) => Math.hypot(Math.max(r.minX - x, 0, x - r.maxX), Math.max(r.minZ - z, 0, z - r.maxZ));
const footGap = (/** @type {{ x: number, z: number, w: number, d: number }} */ b, /** @type {number} */ x, /** @type {number} */ z) => rectGap({ minX: b.x - b.w / 2, maxX: b.x + b.w / 2, minZ: b.z - b.d / 2, maxZ: b.z + b.d / 2 }, x, z);
const BUILDINGS = [...P.CHALETS, P.DAIRY, P.VALLEY_STATION, P.TOP_STATION];
const TREES = P.slopeTrees().map((t) => ({ x: t.x, z: t.z, r: Math.round(45 * t.s) / 100 }));

/** The recipe: the lawn's whole 160 m square, edge to edge. */
export const ALPINE_GROUND_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('meadow'),
  box: Object.freeze({ minX: -80, maxX: 80, minZ: -80, maxZ: 80 }),
  size: 512, // 31 cm a texel: the zones are metres wide and soft; the grain and the pattern carry the fine detail
  seed: 17,
  paths: P.PATHS,
  walls: (/** @type {number} */ x, /** @type {number} */ z) => z - P.ROCK_WALL.z,
  water: (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - P.FOUNTAIN.x, z - P.FOUNTAIN.z) - P.FOUNTAIN.r, // the fountain's basin: damp moss round its foot
  trees: TREES,
  zones: /** @type {Zone[]} */ ([
    { near: (x, z) => z + 22, from: -8, within: 30, ground: 'straw', amount: 0.42, modeAmount: 0, wobble: 6 }, // gold grass up the slope
    { near: 'noise', scale: 5, within: 0.7, ground: 'turf', amount: 0.45, modeAmount: 0 }, // clover-fresh patches
    { near: (x, z) => rectGap(P.VILLAGE, x, z), within: 5, ground: 'turf', amount: 0.75, wobble: 2 }, // the village's mown grass
    { near: 'noise', scale: 11, within: 0.6, ground: 'straw', amount: 0.3, modeAmount: 0 }, // broad dry swells, so the open meadow is not one green
    { near: 'noise', scale: 3.2, within: 0.82, ground: 'moss', amount: 0.3, modeAmount: 0 }, // small damp hollows, soft-edged
    { near: (x, z) => Math.min(...BUILDINGS.map((b) => footGap(b, x, z))), within: 1.4, ground: 'packedEarth', amount: 0.55, wobble: 0.6 }, // trodden at the buildings' feet
    { near: (x, z) => Math.min(...P.HAY_HUTS.map((h) => Math.hypot(x - h.x, z - h.z) - 1.6)), within: 2.2, ground: 'straw', amount: 0.75, wobble: 1 }, // hay spilled round the huts
  ]),
  key: 'alpine',
});

/** Paints the lawn (the scene's ground mesh that is not a trail). Returns the kit's handle, or null when there is no lawn. */
export function paintAlpineGround(/** @type {import('three').Scene} */ scene) {
  const lawn = /** @type {import('three').Mesh | undefined} */ (scene.children.find((c) => /** @type {import('three').Mesh} */ (c).isMesh && c.userData.ground && !c.userData.trail));
  return lawn ? makePaintedGround({ ...ALPINE_GROUND_RECIPE, onto: lawn, grain: 0.5 }) : null;
}

const SOLID = P.ALPINE_COLLIDERS();
/** The dressing's places: tufts, stones and pebbles on the walk, never on a path, a collider, the village core or the fountain. Same every time. */
export function alpineDressingPlacements() {
  const B = P.ALPINE_BOUNDS;
  return dressingPlacements({
    box: { minX: B.minX + 1.5, maxX: B.maxX - 1.5, minZ: B.minZ + 1, maxZ: B.maxZ - 1.5 },
    seed: 29, tufts: 255, stones: 50, pebbles: 110,
    paths: P.PATHS, walls: ALPINE_GROUND_RECIPE.walls, trees: TREES, heightAt: P.slopeY,
    avoid: (x, z, r) => SOLID.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.3) || rectGap(P.VILLAGE, x, z) < 0.5 || BUILDINGS.some((b) => footGap(b, x, z) < r + 0.6),
  });
}

/** Adds the painted ground's tier and the dressing to the place's life (the tier is known only here), as withStone does (alpinestone.js): the life comes back with its dispose wrapped. @template {{ dispose: () => void }} T */
export function withGround(/** @type {T} */ life, /** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx, /** @type {ReturnType<typeof paintAlpineGround>} */ painted) {
  const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier);
  painted?.setTier(tier);
  const dress = makeGroundDressing({ placements: alpineDressingPlacements(), seed: 29, tier, reducedMotion: !!ctx.reducedMotion, heightAt: P.slopeY });
  ctx.scene.add(dress.object);
  const done = life.dispose;
  life.dispose = () => { dress.dispose(); painted?.dispose(); done.call(life); };
  return life;
}
