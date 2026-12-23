// The Moor: the painted ground (the shared nature kit's ground, src/world/natureground*.js; docs/nature-kit/ground.md). The moor keeps its one ground mesh (moor.js); its material is swapped for the kit's painted
// heath turf, read by world x and z, so there is no new draw and nothing to flicker: tussocky olive moor-grass, drifts of dry straw and dark peat across the open, green sphagnum cushions and black peat in the damp
// hollows by the water, grey granite grit round the tors and shingle along the lake's shore, and the paths' own calm, trodden strip (the sheep tracks too). Then one merged mesh of moor-grass tufts, half-sunk
// granite stones and pebbles. Seeded, no light, no collider, nothing moves. Not a start-up file: the Moor's own download carries it. It imports nothing of the moor (moor.js hands in its facts), so no import cycle.
import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing, dressingPlacements } from './naturegrounddress.js';
import { waterGap } from './builder.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
/** @typedef {{ waters: readonly import('../types/water.js').WaterShape[], lake: import('../types/water.js').WaterShape, paths: readonly (readonly number[])[], trails: readonly (readonly number[])[], trailW: number, sheep: readonly (readonly (readonly number[])[])[], rocks: readonly { x: number, z: number, r: number }[], spawn: { x: number, z: number }, fits: (x: number, z: number) => boolean, boulders: readonly { x: number, z: number, r: number }[], heather: readonly { x: number, z: number }[], solid: readonly { x: number, z: number, r: number }[] }} MoorGroundWorld */
const PATH_W = 3;
/** The trodden strip the floor paints is narrower than the strip the trail quad draws (the quad's own feathered edge covers the rest), so no pale halo shows outside it. */
const PAINTED_NARROWER = 0.5;
const SEG = (/** @type {readonly (readonly number[])[]} */ segs) => segs.map((s) => [s[0], s[1], s[2], s[3]]);

/** The distance functions of a world: water (decks ignored: the ground under a bridge is still ground), the lake, the tors. @param {MoorGroundWorld} w */
function distances(w) {
  const open = w.waters.map((s) => ({ ...s, decks: [] }));
  const lake = { ...w.lake, decks: [] };
  return {
    water: (/** @type {number} */ x, /** @type {number} */ z) => Math.min(...open.map((s) => waterGap(s, x, z))),
    lake: (/** @type {number} */ x, /** @type {number} */ z) => waterGap(lake, x, z),
    rock: (/** @type {number} */ x, /** @type {number} */ z) => Math.min(...w.rocks.map((t) => Math.hypot(x - t.x, z - t.z) - t.r)),
  };
}

/** The paths as the kit's groups: the 3 m paths, the 2 m trails and the narrow sheep tracks. @param {MoorGroundWorld} w @param {number} [shrink] metres off the paths' widths */
export function moorKitPaths(w, shrink = 0) {
  const sheep = w.sheep.map((line) => ({ w: 0.8, segs: line.slice(1).map((p, i) => [line[i][0], line[i][1], p[0], p[1]]) }));
  return [{ w: PATH_W - shrink, segs: SEG(w.paths) }, { w: w.trailW - shrink, segs: SEG(w.trails) }, ...sheep];
}

/** The recipe: the moor's whole 120 m square (and the grown strip's, with the switch on), edge to edge. @param {MoorGroundWorld} w @param {boolean} [grown] */
export function moorGroundRecipe(w, grown = false) {
  const d = distances(w);
  const dry = (/** @type {number} */ x, /** @type {number} */ z) => { const g = d.water(x, z); return g < 0 ? 99 : g; }; // the water's own bed keeps the plain heath (the water shows it through)
  const dryLake = (/** @type {number} */ x, /** @type {number} */ z) => { const g = d.lake(x, z); return g < 0 ? 99 : g; };
  return {
    ground: /** @type {const} */ ('turf'),
    box: { minX: -60, maxX: 60, minZ: grown ? -100 : -60, maxZ: 60 },
    size: grown ? 768 : 512,
    seed: 67,
    colours: [0x66903a, 0x5e8634, 0x6f9a3e, 0x587f33], // the heath olive (0x6f8044) in four tones
    paths: moorKitPaths(w, PAINTED_NARROWER),
    defaults: false, // this place's own zones: no pale verge along the paths, so they stand out
    zones: /** @type {Zone[]} */ ([
      { near: 'noise', scale: 30, within: 0.42, colour: 0x9a9250, amount: 0.3, modeAmount: 0, wobble: 9 }, // broad drifts of dry, straw-gold moor-grass
      { near: 'noise', scale: 22, within: 0.4, colour: 0x6a5a3c, amount: 0.36, modeAmount: 0, wobble: 7 }, // peaty brown heath between
      { near: 'noise', scale: 17, within: 0.36, colour: 0x8c6c3c, amount: 0.32, modeAmount: 0, wobble: 5 }, // rusty dead bracken in patches
      { near: 'noise', scale: 34, within: 0.4, colour: 0x6d6a5a, amount: 0.26, modeAmount: 0, wobble: 8 }, // grey-brown old heather
      { near: 'noise', scale: 9, within: 0.66, ground: 'moss', amount: 0.3, modeAmount: 0, wobble: 3 }, // cushions of green moss
      { near: 'noise', scale: 5, within: 0.7, colour: 0x8d7a62, amount: 0.22, modeAmount: 0.3, wobble: 1.6 }, // bare peat showing through the grass
      { near: (x, z) => (d.water(x, z) < 0 ? 0 : 99), from: -1, within: 1.5, colour: 0x7a9a48, amount: 0.85, modeAmount: 0.2, wobble: 0.3 }, // the water's own bed (the water shows it through): fresh green, as the lawn was, and no drifts
      { near: dry, from: 0.6, within: 6, ground: 'moss', amount: 0.55, modeAmount: 0, wobble: 2.5 }, // damp sphagnum by the water
      { near: dry, from: 0, within: 2.2, ground: 'mud', amount: 0.5, modeAmount: 0.2, wobble: 1.1 }, // black peat at the edge
      { near: dryLake, from: 0.1, within: 1.7, ground: 'shingle', amount: 0.9, wobble: 0.6 }, // the lake's shingle shore
      { near: d.rock, from: 0.2, within: 3.2, ground: 'scree', amount: 0.5, wobble: 1.2 }, // grey granite grit round the tors
      { near: 'path', from: 0.1, within: 4.5, colour: 0x5f8834, amount: 0.78, modeAmount: 0, wobble: 1.8 }, // fresh green grass along the tracks (a little run-off), so the path reads at a glance
      { near: 'path', from: -0.25, within: 0.45, colour: 0xb09c76, amount: 0.92, mode: 0.14, wobble: 0.35 }, // the paths themselves, last: the calmest, clearest strip
    ]),
    key: 'moor',
  };
}

/**
 * Paints the moor's ground (the build's ground mesh) for the tier the walk builds at; the grown strip's ground takes the same material, and so does the cloud shade (shadeProps, after this).
 * @param {import('three').Mesh} lawn @param {import('three').Object3D} scene @param {MoorGroundWorld} w @param {unknown} [tier] @param {boolean} [grown]
 */
export function paintMoorGround(lawn, scene, w, tier, grown = false) {
  const old = lawn.material;
  const paint = makePaintedGround({ ...moorGroundRecipe(w, grown), onto: lawn, grain: 0.5, tier: /** @type {import('./naturegroundmat.js').TierLike} */ (tier) });
  for (const c of scene.children ?? []) if (c !== lawn && /** @type {import('three').Mesh} */ (c).isMesh && c.userData.ground && /** @type {import('three').Mesh} */ (c).material === old) /** @type {import('three').Mesh} */ (c).material = lawn.material;
  return paint;
}

/** The dressing's places: never on a path, a find, the water, the camp, a collider, a heather cushion or a boulder. Same every time. @param {MoorGroundWorld} w */
export function moorDressingPlacements(w) {
  const d = distances(w);
  return dressingPlacements({
    box: { minX: -49, maxX: 49, minZ: -42, maxZ: 49 }, // (not the north edge: the bigger moor's worst spot for triangles lies just past it)
    seed: 71, tufts: 20, stones: 26, pebbles: 60, // about 1,950 triangles on HIGH (the pass's 2,500 cap): the painted floor carries the change, these are the few solid things
    paths: moorKitPaths(w).filter((p) => p.w > 1),
    water: d.water,
    avoid: (x, z, r) => !w.fits(x, z) || w.solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.4)
      || w.boulders.some((b) => Math.hypot(x - b.x, z - b.z) < b.r + r + 0.2) || w.heather.some((h) => Math.hypot(x - h.x, z - h.z) < 0.9 + r) || Math.hypot(x - w.spawn.x, z - w.spawn.z) < 6,
  });
}
/** Granite greys; the grass dry olive. */
export const MOOR_STONES = Object.freeze([0x8e8c88, 0x9a968e, 0x7f7d78, 0xa29d90, 0x86847c]);
export const MOOR_TUFTS = Object.freeze([0x8a8e4c, 0x7a8244, 0x9a9558, 0x6f7a3e]);

/** Strews the moor with tufts, half-sunk stones and pebbles (one merged mesh, added to the scene). Nothing moves, so reduced motion is the same picture. @param {import('three').Object3D} scene @param {MoorGroundWorld} w @param {unknown} [tier] */
export function dressMoorGround(scene, w, tier) {
  const placements = moorDressingPlacements(w);
  const dress = makeGroundDressing({ placements, colours: MOOR_STONES, tuftColours: MOOR_TUFTS, seed: 71, tier: /** @type {import('./naturegroundmat.js').TierLike} */ (tier) });
  dress.object.castShadow = false; dress.object.userData.noCast = true; // small and low: it needs no shadow of its own, so no caster is added
  scene.add(dress.object);
  return { object: dress.object, items: placements.map((p) => ({ x: p.x, z: p.z, r: p.kind === 'pebble' ? 0.15 : 0.4 })) }; // (the items are for the bigger moor's streaming: each piece is drawn near the cat)
}
