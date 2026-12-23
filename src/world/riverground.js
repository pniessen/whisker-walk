// The River and Marshes: the painted ground (the shared nature kit's ground, src/world/natureground*.js; docs/nature-kit/ground.md). The marsh meadow keeps its mesh (river.js, shared with the west and south strips,
// so they get the same floor); its material is swapped for the kit's painted meadow, read by world x and z: fresh green and dry straw knolls (the same fields as the grass tint, riverdress.js, so the blades and the
// floor agree), damp moss in the wet hollows, peaty mud in the west reedbed, silt and cobbles at the water's edge, litter under the trees, and the paths' own calm, trodden strip. Then one merged mesh of tufts, half-sunk
// river stones and pebbles (thicker at the path edges, the water and the tree feet) in the life. Seeded, no light, no collider, nothing moves. It takes the world's own records as arguments (river.js imports this file, never the other way).
import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing, dressingPlacements } from './naturegrounddress.js';
import { smoothField } from './dressing.js';
import { waterGap } from './builder.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
/** @typedef {{ minX: number, maxX: number, minZ: number, maxZ: number }} Rect */
/** @typedef {{ x: number, z: number, scale: number }} Tree */
/** @typedef {{ waters: readonly import('../types/water.js').WaterShape[], paths: readonly (readonly number[])[], trees: { willows: Tree[], alders: Tree[], pines: Tree[] }, reed: Rect, keep?: readonly (readonly number[])[], decks?: readonly Rect[] }} RiverGroundWorld */

/** The ground mesh's whole extent when the bigger River is on: the square plane (-60..60) and the west (x -100) and south (z 100) strips that share its material. */
export const RIVER_GROUND_BOX = Object.freeze({ minX: -100, maxX: 60, minZ: -60, maxZ: 100 });

/** The recipe for a world's records. */
export function riverGroundRecipe(/** @type {RiverGroundWorld} */ w) {
  const wet = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(...w.waters.map((q) => waterGap(q, x, z)));
  const reedGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(Math.max(w.reed.minX - x, 0, x - w.reed.maxX), Math.max(w.reed.minZ - z, 0, z - w.reed.maxZ));
  const trees = [...w.trees.willows.map((t) => ({ x: t.x, z: t.z, r: 0.6 * t.scale })), ...w.trees.alders.map((t) => ({ x: t.x, z: t.z, r: 0.5 * t.scale })), ...w.trees.pines.map((t) => ({ x: t.x, z: t.z, r: 0.45 * t.scale }))];
  return {
    ground: /** @type {const} */ ('meadow'),
    box: RIVER_GROUND_BOX,
    size: 640,
    seed: 57,
    colours: [0x6d9858, 0x639051, 0x79a35d, 0x729c58], // the marsh meadow's own greens (RIVER_GROUND 0x679553 under the day grade)
    paths: [{ w: 3, segs: w.paths }],
    water: wet,
    trees,
    zones: /** @type {Zone[]} */ ([
      { near: (x, z) => 0.5 - smoothField(x, z, 41, 22), from: 0, within: 0.45, ground: 'straw', amount: 0.2, modeAmount: 0, wobble: 0.1 }, // dry knolls (riverGroundTint's dry field): straw
      { near: (x, z) => 0.35 - smoothField(x, z, 61, 22), from: 0, within: 0.4, colour: 0x6e9f58, amount: 0.45, modeAmount: 0, wobble: 0.1 }, // lush: fresher, greener tussocks
      { near: (x, z) => 0.65 - smoothField(x, z, 81, 14), from: 0, within: 0.4, colour: 0x5f8c51, amount: 0.5, wobble: 0.1 }, // the wet hollows: damp moss
      { near: reedGap, within: 4, ground: 'mud', amount: 0.3, modeAmount: 0.3, wobble: 2 }, // the west reedbed: peaty, dark
      { near: (x, z) => wet(x, z) - 0.8, within: 2.2, ground: 'mud', amount: 0.6, modeAmount: 0.4, wobble: 0.9 }, // silt along every bank
    ]),
    key: 'river',
  };
}

/** Paints the marsh meadow (the mesh the area built first, before the cloud shade is patched on, so the shade carries on over it). Returns the kit's handle. */
export function paintRiverGround(/** @type {import('three').Mesh} */ mesh, /** @type {RiverGroundWorld} */ w) {
  return makePaintedGround({ ...riverGroundRecipe(w), onto: mesh, grain: 0.5 });
}

/** @type {WeakMap<import('three').Scene, ReturnType<typeof paintRiverGround>>} */
export const painted = new WeakMap(); // each build's painted meadow, tiered and dressed by that scene's life

/** The dressing's places: never on a path, a collider, a deck or in the water, nor on a find or a story point. Same every time. */
export function riverDressingPlacements(/** @type {RiverGroundWorld & { solid: readonly { x: number, z: number, r: number }[] }} */ w) {
  const wet = riverGroundRecipe(w).water;
  return dressingPlacements({
    box: { minX: -48, maxX: 48, minZ: -48, maxZ: 48 },
    seed: 59, tufts: 30, stones: 22, pebbles: 50, // about 2,300 triangles on HIGH (the pass's 2,500 cap): the painted floor carries the change, these are the few solid things
    paths: [{ w: 3, segs: w.paths }], water: wet, trees: riverGroundRecipe(w).trees,
    avoid: (x, z, r) => w.solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.3) || (w.keep ?? []).some((k) => Math.hypot(x - k[0], z - k[1]) < r + 1.2) || (w.decks ?? []).some((d) => x > d.minX - 1 && x < d.maxX + 1 && z > d.minZ - 1 && z < d.maxZ + 1),
  });
}

/** Adds the painted ground's tier and the dressing to the area's life (the tier is known only here); the life comes back with its dispose wrapped. @template {{ dispose?: () => void }} T */
export function withRiverGround(/** @type {T} */ life, /** @type {{ scene?: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx, /** @type {ReturnType<typeof paintRiverGround> | null} */ paint, /** @type {Parameters<typeof riverDressingPlacements>[0]} */ world) {
  const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier);
  paint?.setTier(tier);
  if (!ctx.scene) return life;
  const dress = makeGroundDressing({ placements: riverDressingPlacements(world), seed: 59, tier, reducedMotion: !!ctx.reducedMotion });
  ctx.scene.add(dress.object);
  const done = life.dispose;
  life.dispose = () => { dress.dispose(); paint?.dispose(); if (ctx.scene) painted.delete(ctx.scene); done?.call(life); };
  return life;
}
