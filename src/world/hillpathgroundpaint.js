// THE LONG HILL, the painted ground (beauty pass, ground texture): the shared nature kit's turf (src/world/natureground*.js) painted onto the hill's own ground mesh, edge to edge, and shared with the
// path's earth ribbons, so the trodden path is the ground's own colour (soft edges, no sheet laid on top): one colour map read by world x and z, no new draw call, no new triangle.
//   turf: sun-dried tussock patches and damp lush stripes, mossy banks along the climb, a dry worn verge, needle litter under the cedars, pale grit round the rocks, loam towards the far hills;
//   path: packed earth with a darker trodden centre, fading into the verge by a wobbled, soft edge.
// Seeded only. Reduced motion is the same picture (the ground holds still). LOW keeps the pattern with less grain, LITE the colours only.
import { makePaintedGround } from './naturegroundmat.js';
import * as P from './hillpathplan.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
const B = P.HILLPATH_BOUNDS;
/** The painted box: the walk, and a margin of ground round it (beyond it the colour map's edge carries on, drawn in the far haze's loam). */
export const PAINT_BOX = Object.freeze({ minX: B.minX - 10, maxX: B.maxX + 10, minZ: B.minZ - 10, maxZ: B.maxZ + 10 });
const inBox = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(x - PAINT_BOX.minX, PAINT_BOX.maxX - x, z - PAINT_BOX.minZ, PAINT_BOX.maxZ - z);

/** @returns {Zone[]} */
export function hillZones() {
  const trees = P.hillTrees(), rocks = P.hillRocks();
  const underTrees = (/** @type {number} */ x, /** @type {number} */ z) => { let d = 99; for (const t of trees) d = Math.min(d, Math.hypot(x - t.x, z - t.z) - 1.1 * t.s); return d; };
  const nearRocks = (/** @type {number} */ x, /** @type {number} */ z) => { let d = 99; for (const r of rocks) d = Math.min(d, Math.hypot(x - r.x, z - r.z) - r.r * 1.2); return d; };
  return [
    { near: 'noise', scale: 7, within: 0.6, colour: 0xb4a96a, amount: 0.55, modeAmount: 0 }, // sun-dried tussocks
    { near: 'noise', scale: 4.5, within: 0.63, colour: 0x4f8040, amount: 0.5, modeAmount: 0 }, // damp, lush stripes
    { near: 'noise', scale: 2.4, within: 0.7, colour: 0x7fae5a, amount: 0.3, modeAmount: 0 }, // clover
    { near: 'path', from: 0.3, within: 6, ground: 'moss', amount: 0.38, wobble: 2.4 }, // the mossy banks beside the climb
    { near: underTrees, from: 0, within: 2.6, colour: 0x8a7347, amount: 0.65, mode: 0.3, wobble: 1 }, // needle litter under the cedars
    { near: nearRocks, from: 0, within: 1.5, colour: 0xa7a595, amount: 0.55, mode: 0.3, wobble: 0.6 }, // pale grit round the rocks
    { near: (x, z) => inBox(x, z), from: 0, within: 10, colour: 0x8d8a55, amount: 0.4, modeAmount: 0, wobble: 3 }, // the far hillside is drier
    { near: 'path', from: 0.1, within: 1.5, colour: 0xa5a066, amount: 0.55, mode: 0.3, wobble: 0.9 }, // the verge: worn, dry turf
    { near: 'path', from: -0.2, within: 0.55, colour: 0xbdae84, amount: 0.95, mode: 0.14, wobble: 0.7 }, // the path: packed earth, pale
    { near: 'path', from: -1.5, within: -0.45, colour: 0xb3a279, amount: 0.3, mode: 0.12, wobble: 0.6 }, // the trodden centre, a shade deeper, fading out sideways
  ];
}

/** The kit's recipe for this hill (the plan's paths are the kit's own shape). */
export function hillRecipe() {
  return {
    ground: /** @type {const} */ ('turf'), box: PAINT_BOX, size: 1024, seed: 17, grain: 0.5, relief: 0.1, heightAt: P.hillY,
    colours: [0x759f5c, 0x6b9651, 0x86a95f, 0x628f4d], defaults: false, paths: P.PATHS, zones: hillZones(), key: 'hillpath',
  };
}

/**
 * Paints the ground (the scene's 'hillpath:ground') and gives the earth ribbons the same material, so the path is a part of the ground's own surface. Returns the kit's handle (dispose puts the old materials back), or null.
 * @param {import('three').Scene} scene @param {unknown} tier
 */
export function paintHillGround(scene, tier) {
  const ground = /** @type {import('three').Mesh | undefined} */ (scene.getObjectByName('hillpath:ground'));
  if (!ground) return null;
  const pg = makePaintedGround({ ...hillRecipe(), onto: ground, tier: /** @type {import('./naturegroundmat.js').TierLike} */ (tier) });
  const earth = /** @type {import('three').Mesh | undefined} */ (scene.getObjectByName('hillpath:earth'));
  const was = earth?.material;
  pg.material.polygonOffset = true; pg.material.polygonOffsetFactor = -2; pg.material.polygonOffsetUnits = -2; // the ribbons ride a hair over the coarse cells: the same colour, so no seam shows
  if (earth) earth.material = pg.material;
  const dispose = pg.dispose;
  pg.dispose = () => { if (earth && was && earth.material === pg.material) earth.material = was; dispose(); };
  return pg;
}
