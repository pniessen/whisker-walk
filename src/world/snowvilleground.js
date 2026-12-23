// Snowville: the painted ground (the shared nature kit's ground, src/world/natureground*.js; docs/nature-kit/ground.md). The snow keeps its mesh (snowvilleparts.js drawGround, with its per-vertex
// tones: the gold of the low sun, the blue of the long shadows, the warm pools under the windows); its material is swapped for the kit's painted snow, which multiplies on top of those tones, read by
// world x and z: soft wind-scalloped snow in a few whites with blue hollows and bright wind-crust patches, a greyer trodden square and court, a cold shingle bank where the pond's ice meets the snow,
// grey needle dust round the fir feet, a thin wet dark line under each cottage's eaves, and the paths (the lane and the door paths) as trodden, darker, calmer snow with a pale banked verge.
// Then one merged mesh of dry grass tufts, half-sunk slate stones and pebbles poking through the thin snow (thicker at the path edges, the cottage feet and the fir feet) in the life.
// Seeded, no light, no collider, nothing moves. Lazy: only the story stage imports it (snowvillestagestory.js).
import * as P from './snowvilleplan.js';
import { LANE } from './snowvilleparts.js';
import { ST } from './snowvillestages.js';
import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing, dressingPlacements } from './naturegrounddress.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
/** @typedef {import('three').Scene} Scene */
/** @typedef {import('./naturegroundmat.js').PaintedGround} PaintedGround */
const FIRS = P.scatterFirs().filter((k) => !k.rim).map((k) => ({ x: k.x, z: k.z, r: Math.round(35 * k.s) / 100 }));
/** The gap from (x, z) to the nearest cottage footprint (a rotated rectangle). */
const cottageGap = (/** @type {number} */ x, /** @type {number} */ z) => {
  let best = 99;
  for (const c of P.COTTAGES) {
    const dx = x - c.x, dz = z - c.z, cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
    best = Math.min(best, Math.hypot(Math.max(0, Math.abs(lx) - c.w / 2), Math.max(0, Math.abs(lz) - c.d / 2)));
  }
  return best;
};
/** The paths: the lane up from the arch to the square, and the way trodden out from each cottage door. */
export const SNOWVILLE_PATHS = Object.freeze([
  { w: 2.2, segs: [[0, 34, 0, 26], ...LANE.slice(0, -1).map((a, i) => [a[0], a[1], LANE[i + 1][0], LANE[i + 1][1]])] },
  { w: 1.1, segs: P.COTTAGES.map((c) => { const ux = Math.sin(c.yaw), uz = Math.cos(c.yaw), sx = c.x + ux * (c.d / 2 + 0.3), sz = c.z + uz * (c.d / 2 + 0.3); return [sx, sz, sx + ux * 5.5, sz + uz * 5.5]; }) },
]);
const pondEdge = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - P.POND.x, z - P.POND.z) - P.POND.r;
const trodden = (/** @type {number} */ cx, /** @type {number} */ cz) => (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - cx, z - cz);

/** The recipe: the snow's whole drawn sheet, edge to edge. Colours are near white because the mesh's own vertex tones carry the brightness (the picture stays as bright as the plain snow was). */
export const SNOWVILLE_GROUND_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('snow'),
  size: 768,
  seed: 53,
  colours: [0xffffff, 0xf3f7fc, 0xfdfeff, 0xe9f1fa],
  defaults: false,
  paths: SNOWVILLE_PATHS,
  trees: FIRS,
  zones: /** @type {Zone[]} */ ([
    { near: 'noise', scale: 7, within: 0.6, colour: 0xe0eaf6, amount: 0.38, modeAmount: 0 }, // the blue of wind hollows
    { near: 'noise', scale: 3.4, within: 0.7, colour: 0xffffff, amount: 0.55, modeAmount: 0 }, // bright wind-crust
    { near: trodden(-4, 8), from: 5, within: 10, colour: 0xc9d2de, amount: 0.38, modeAmount: 0.3, wobble: 2.5 }, // the square, trodden grey
    { near: trodden(0, 30), from: 3, within: 7.5, colour: 0xc9d2de, amount: 0.3, modeAmount: 0.3, wobble: 2 }, // the gate court
    { near: pondEdge, from: -0.5, within: 1.4, ground: 'shingle', amount: 0.42, wobble: 0.5 }, // cold shingle where the ice meets the bank
    { near: 'tree', within: 1.3, colour: 0x8c9a98, amount: 0.5, modeAmount: 0.3, wobble: 0.5 }, // grey needle dust at the fir feet
    { near: cottageGap, from: 0, within: 1.2, colour: 0xaab6c6, amount: 0.4, modeAmount: 0.3, wobble: 0.5 }, // the eaves' drip, grey and wet
    { near: cottageGap, from: 0, within: 0.45, colour: 0x7c8286, amount: 0.45, modeAmount: 0.2, wobble: 0.2 }, // a thin dark line at each wall's foot
    { near: 'path', from: 0.15, within: 1.5, colour: 0xe6eef8, amount: 0.45, modeAmount: 0.4, wobble: 0.8 }, // the pale banked verge
    { near: 'path', from: -0.3, within: 0.6, colour: 0xa2b1c7, amount: 0.95, mode: 0.12, wobble: 0.3 }, // the trodden path, the calmest strip
  ]),
  key: 'snowville',
});

const LIFT = 1.2;
/** Scales the mesh's vertex tones (floats, so a tone may pass 1). */
const lift = (/** @type {import('three').Mesh} */ m, /** @type {number} */ k) => { const c = m.geometry.attributes.color; if (c) { for (let i = 0; i < c.array.length; i++) c.array[i] *= k; c.needsUpdate = true; } };
/** Paints the snow (the scene's ground mesh that is not a trail), keeping its vertex tones. Returns the kit's handle, or null when there is none. */
/** @param {Scene} scene @returns {PaintedGround | null} */
export function paintSnowvilleGround(scene) {
  const snow = /** @type {import('three').Mesh | undefined} */ (scene.children.find((c) => /** @type {import('three').Mesh} */ (c).isMesh && c.userData.ground && !c.userData.trail));
  if (!snow) return null;
  snow.geometry.computeBoundingBox();
  const bb = /** @type {import('three').Box3} */ (snow.geometry.boundingBox);
  const paint = makePaintedGround({ ...SNOWVILLE_GROUND_RECIPE, box: { minX: bb.min.x, maxX: bb.max.x, minZ: bb.min.z, maxZ: bb.max.z }, onto: snow, grain: 0.5 });
  paint.material.vertexColors = true; // the sun's gold, the long blue shadows and the window light stay in the vertices; the paint multiplies on top
  lift(snow, LIFT); // a little lift: the paint's whites average just under 1, and each view must stay as bright as the plain snow (within 2%)
  paint.material.needsUpdate = true;
  painted.set(scene, paint);
  return paint;
}
/** @type {WeakMap<Scene, PaintedGround>} */
export const painted = new WeakMap(); // each build's painted snow, tiered and dressed by that scene's life

/** The dressing's places: never on a path, the pond, a collider, a story spot or the sled hill. Same every time. `colliders` are the place's own. */
export function snowvilleDressingPlacements(/** @type {readonly { x: number, z: number, r: number }[]} */ colliders = [...P.snowvilleColliders(), ...(ST.b?.colliders?.() ?? [])]) {
  const B = P.SNOWVILLE_BOUNDS;
  return dressingPlacements({
    box: { minX: B.minX + 3, maxX: B.maxX - 3, minZ: B.minZ + 3, maxZ: B.maxZ - 3 },
    seed: 59, tufts: 24, stones: 28, pebbles: 90, // 2,424 triangles on HIGH (the pass's 2,500 cap): the painted snow carries the change, these are the few solid things
    paths: SNOWVILLE_PATHS, walls: cottageGap, trees: FIRS, water: (x, z) => pondEdge(x, z) - 2.5,
    avoid: (x, z, r) => !P.clearOf(x, z, r) || Math.hypot(x - P.HILL.x, z - P.HILL.z) < P.HILL.r || colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.4) || cottageGap(x, z) < r + 0.5,
  });
}

/** Tiers the painted snow and strews the dressing (the tier is known only in the life). Returns the teardown. */
export function attachGround(/** @type {{ scene: Scene, reducedMotion?: boolean, tier?: unknown, ground?: { y: (x: number, z: number) => number } }} */ ctx) {
  const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier);
  const paint = painted.get(ctx.scene) ?? null;
  paint?.setTier(tier);
  const dress = makeGroundDressing({
    placements: snowvilleDressingPlacements(), seed: 65, tier, reducedMotion: !!ctx.reducedMotion, heightAt: ctx.ground?.y ?? P.snowY,
    tuftColours: [0xb9a878, 0xa89a6a, 0x9a9468, 0xc4b88e, 0x8c8a5c], colours: [0x7b8190, 0x6c7280, 0x8a8f98, 0x5f6672, 0x9a9ea6], // winter grass, and cold slate
  });
  ctx.scene.add(dress.object);
  return () => { dress.dispose(); if (paint) lift(paint.object, 1 / LIFT); paint?.dispose(); painted.delete(ctx.scene); };
}
