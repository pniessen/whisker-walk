// THE GREAT WALL (ground, round two): the hillside's whole floor from the shared nature kit (src/world/natureground*.js, docs/nature-kit/ground.md). The hill mesh (greatwall:hill) keeps its own
// vertex colours (greatwallground.js shoulderTint: lush hollows, bare ochre loess, pale path, scree, needles), so the colour patches stay exactly as they were; the kit's painted material is put on it
// with vertex colours ON, so its map is a near-white "grain map": meadow tussock texture across the whole shoulder, clods and fine cracks in the bare loess patches, bedded stones under the wall and
// over the rock slope to the north, and a calm, smooth strip on the worn path. Same triangles as before (0 new), no new draw. LOW: less grain; LITE: the old colours only. Nothing moves.
import { pathZ, PATH_HALF } from './greatwallground.js';
import { makePaintedGround } from './naturegroundmat.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
/** The worn path as the kit's path (a line of short segments along pathZ). */
export const WALL_PATHS = Object.freeze([Object.freeze({ w: PATH_HALF * 2 - 0.6, segs: Object.freeze(Array.from({ length: 24 }, (_, i) => Object.freeze([-60 + i * 5, pathZ(-60 + i * 5), -60 + (i + 1) * 5, pathZ(-60 + (i + 1) * 5)]))) })]);

export const WALL_GROUND_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('meadow'),
  box: Object.freeze({ minX: -60, maxX: 60, minZ: -44, maxZ: 48 }), // the hill mesh, edge to edge
  size: 512,
  seed: 41,
  colours: Object.freeze([0xffffff, 0xf6f3ea, 0xeeeadc]), // near white: the hue is the vertex colours'
  defaults: false,
  paths: WALL_PATHS,
  zones: /** @type {Zone[]} */ ([
    { near: 'noise', scale: 7, within: 0.5, ground: 'packedEarth', amount: 0.85, modeAmount: 0.7, wobble: 1.5 }, // bare loess: clods and fine cracks (where the hill's ochre patches are)
    { near: 'noise', scale: 16, within: 0.4, colour: 0xe2dccb, amount: 0.3, modeAmount: 0, wobble: 3 }, // broad dry swells, a little duller
    { near: (/** @type {number} */ _x, /** @type {number} */ z) => z - 3.8, from: 0, within: 2.4, colour: 0xd9d4c4, amount: 0.7, mode: 0.95, wobble: 0.9 }, // scree bedded under the wall's foot
    { near: (/** @type {number} */ _x, /** @type {number} */ z) => z + 8, from: -2, within: 4, colour: 0xd0cdc2, amount: 0.8, mode: 0.9, wobble: 2.5 }, // the rock slope north of the wall: bedded stones
    { near: (/** @type {number} */ _x, /** @type {number} */ z) => 28 - z, from: -1, within: 4, ground: 'litter', amount: 0.55, modeAmount: 0.3, wobble: 2 }, // pine needles on the far slope
    { near: 'path', from: -0.2, within: 1.6, colour: 0xf2ecdc, amount: 0.8, mode: 0.12, wobble: 0.5 }, // the worn path: calm, smooth, the clearest strip
  ]),
  key: 'greatwall',
});

/** The brightness the grain map gives back (measured in the walk views against main: within 2%). */
export const GAIN = 1.3;

/** Paints the hillside (the scene's 'greatwall:hill'). Returns the kit's handle, or null when there is no hill. @param {import('three').Scene} scene @param {import('./naturegroundmat.js').TierLike} tier */
export function paintWallGround(scene, tier) {
  const hill = /** @type {import('three').Mesh | undefined} */ (scene.getObjectByName('greatwall:hill'));
  if (!hill) return null;
  const g = makePaintedGround({ ...WALL_GROUND_RECIPE, onto: hill, grain: 1, tier });
  g.material.vertexColors = true; // keep the hill's own colour patches under the grain
  g.material.color.setScalar(GAIN); // the grain map is a little under white on the whole: this keeps every view as bright as it was
  g.material.needsUpdate = true;
  return g;
}
