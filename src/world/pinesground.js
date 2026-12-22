// The Pines and Swamp: the painted ground (the shared nature kit's ground, src/world/natureground*.js; docs/nature-kit/ground.md). The forest keeps its one ground mesh (pines.js); its material is swapped for the
// kit's painted floor, read by world x and z, so it has no new draw and nothing to flicker: a dark needle bed under every pine, mossy cushions in the open between them, wet black mud and moss round the bog
// and the lake's shore, drifts of rusty needles at the trunks, and the paths' own calm, trodden strip. Then one merged mesh of tufts, half-sunk stones and pebbles, in the same build. Seeded, no light, no collider,
// nothing moves. Not a start-up file: the Pines' own download carries it.
import { makePaintedGround, makeGroundDressing, dressingPlacements } from './natureground.js';
import { PINES_PATHS } from './pinespaths.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
/** @typedef {{ x: number, z: number, scale: number }} Pine */
/** @typedef {{ trees: readonly Pine[], water: (x: number, z: number) => number, solid: readonly { x: number, z: number, r: number }[], keepClear: readonly (readonly number[])[], camp: { cx: number, cz: number, r: number }, island: { x: number, z: number, r: number }, trail: readonly (readonly number[])[], trailW: number, pathW: number, box?: { minX: number, maxX: number, minZ: number, maxZ: number } }} PinesGroundWorld */

const BOX = Object.freeze({ minX: -60, maxX: 60, minZ: -60, maxZ: 60 });
/** The plain ground's colour was 0x56603e under the pines' tint; these four are that olive-brown, a few percent lighter so each view stays as bright as before (within 2%). */
const COLOURS = [0x455d31, 0x3e572d, 0x4e5c33, 0x436331];

/** The recipe for a world: the whole 120 m square, edge to edge. @param {PinesGroundWorld} w */
export function pinesGroundRecipe(w) {
  const trees = w.trees.map((t) => ({ x: t.x, z: t.z, r: Math.round(55 * t.scale) / 100 }));
  const camp = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - w.camp.cx, z - w.camp.cz) - w.camp.r;
  return {
    ground: /** @type {const} */ ('turf'),
    box: w.box ?? BOX,
    size: w.box ? 1024 : 512,
    seed: 53,
    colours: COLOURS,
    paths: [{ w: w.pathW, segs: PINES_PATHS.map((s) => [...s]) }, { w: w.trailW, segs: w.trail.map((s) => [...s]) }],
    water: w.water,
    trees,
    zones: /** @type {Zone[]} */ ([
      { near: 'noise', scale: 7, within: 0.62, ground: 'moss', amount: 0.5, modeAmount: 0, wobble: 3 }, // cushions of moss in the open
      { near: 'noise', scale: 4.5, within: 0.55, ground: 'litter', amount: 0.22, modeAmount: 0, wobble: 2 }, // drifts of needles between the pines
      { near: (x, z) => -27 - x, from: -4, within: 16, ground: 'mud', amount: 0.15, modeAmount: 0, wobble: 5 }, // the swamp, west of the truce path, wetter and blacker
      { near: (x, z) => Math.min(...trees.map((t) => Math.hypot(x - t.x, z - t.z) - t.r * 3.2)), within: 3.2, ground: 'litter', amount: 0.55, modeAmount: 0, wobble: 1.6 }, // a bed of rust-brown needles under each pine
      { near: camp, within: 2.5, ground: 'packedEarth', amount: 0.5, wobble: 1 }, // trodden at the clan's camp
    ]),
    key: 'pines',
  };
}

/** Strews the forest's floor with tufts, half-sunk stones and pebbles (one merged mesh, added to the scene) for the tier the walk builds at. Nothing moves, so reduced motion is the same picture. The walk takes the scene down at its end. @param {import('three').Scene} scene @param {PinesGroundWorld} world @param {unknown} [tier] */
export function dressPinesGround(scene, world, tier) {
  scene.add(makeGroundDressing({ placements: pinesDressingPlacements(world), seed: 59, tier: /** @type {import('./naturegroundmat.js').TierLike} */ (tier) }).object);
}

/** Paints the forest's ground (the build's ground mesh) for the tier the walk builds at. @param {import('three').Scene} scene @param {import('three').Mesh} lawn @param {PinesGroundWorld} world @param {unknown} [tier] */
export function paintPinesGround(scene, lawn, world, tier) {
  makePaintedGround({ ...pinesGroundRecipe(world), onto: lawn, grain: 0.5, tier: /** @type {import('./naturegroundmat.js').TierLike} */ (tier) });
  return {
    /** With the bigger-areas switch on: the two strips' ground patches take the same painted material (they share the core ground's, so there is no seam). */
    reach(/** @type {import('three').Scene} */ sc) { for (const c of sc.children) if (c.name === 'stripGroundNorth' || c.name === 'stripGroundWest') /** @type {import('three').Mesh} */ (c).material = lawn.material; },
  };
}

/** The dressing's places: never on a path, a collider, the water, a find, the camp, the island or the spawn. Same every time. @param {PinesGroundWorld} w */
export function pinesDressingPlacements(w) {
  return dressingPlacements({
    box: { minX: -48.5, maxX: 48.5, minZ: -48.5, maxZ: 48.5 },
    seed: 59, tufts: 12, stones: 24, pebbles: 50, // 1,556 triangles on HIGH (the pass's 2,500 cap): the painted floor carries the change, these are the few solid things
    paths: [{ w: w.pathW, segs: PINES_PATHS.map((s) => [...s]) }, { w: w.trailW, segs: w.trail.map((s) => [...s]) }],
    trees: w.trees.map((t) => ({ x: t.x, z: t.z, r: Math.round(55 * t.scale) / 100 })),
    water: w.water,
    avoid: (x, z, r) => w.solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.4)
      || w.keepClear.some((p) => Math.hypot(x - p[0], z - p[1]) < 1.6 + r)
      || Math.hypot(x - w.camp.cx, z - w.camp.cz) < w.camp.r + 1
      || Math.hypot(x - w.island.x, z - w.island.z) < w.island.r + 2.5,
  });
}

