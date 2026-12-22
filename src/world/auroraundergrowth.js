// =============================================================================
// AURORA ICE BAY, beauty pass "undergrowth": what grows through the snow of a high-arctic shore. Lazy-stage file (aurorastaged.js calls createUndergrowth), built from the shared nature kit
// (docs/nature-kit/plants.md): two instanced draws, no collider, no light, no see-through layer.
//   * tussocks of pale, frost-dry sedge and cottongrass (the kit's makeGrassClump, dry, with a cold olive root), big enough to read from the cat's follow camera, standing where the wind has scoured the
//     snow thin: at the foot of the arrival lamp posts, along the arrival and east trails, on the outer side of the colony's ledges and at the foot of the edge ridge;
//   * round each tussock a drift of the real arctic flowers of such a shore (the kit's tulip cup, small): purple saxifrage, moss campion pink, white mountain avens and the pale yellow arctic poppy,
//     two or three species mixed in each drift and thickening toward the tussock, as plants gather where the snow melts first and the rock keeps the wind off.
// None stands on the frozen bay (onIce), a trail, the slide groove, a collider or the colony's open middle. Seeded only (hash01 of the numbers here): the same every time. Wind and the cat's push come
// from the kit; reduced motion holds the kit's own still frame. LOW draws about half (the kit's rule), the bare rung none.
// =============================================================================

import * as P from './auroraplan.js';
import { hash01 } from './hashmath.js';
import { makeGrassClump, makeFlowers } from './natureplantflora.js';

export const UG = Object.freeze({ maxTris: 2500, tussockTris: 180, flowerTris: 41 });
const FLOWER_COLOURS = Object.freeze([0xa24fd0, 0xe070a8, 0xf4f4ff, 0xf2d24a, 0xa24fd0, 0xe070a8]); // purple saxifrage and moss campion twice as common as avens and poppy

/** Each drift: [x, z, the tussocks' scales (the first stands on the anchor, the rest beside it), flowers round them]. The anchor is clear of everything (the test checks every plant). */
/** @type {readonly (readonly [number, number, readonly number[], number])[]} */
const DRIFTS = Object.freeze([
  [-3.4, 22.9, [3.1, 2.2], 3], [3.5, 21.6, [2.8, 2.0], 0], // the lamp posts' feet
  [3.9, 27.0, [2.9, 2.0], 0], // the arrival trail's edge, by the cat's first steps
  [-4.0, 16.6, [3.0, 2.2], 3], [4.2, 13.4, [2.6, 1.9], 0], // the arrival trail's edge, further on
  [14.8, 17.6, [2.8], 1], // the east trail to the slide
  [-28.4, 7.0, [2.8], 1], // the outer side of the colony's ledges
].map((d) => Object.freeze(/** @type {[number, number, number[], number]} */ (d))));

/** @typedef {{ x: number, z: number, scale: number, colour?: number }} Spot */

/** The plan: every tussock and every flower, in metres. Pure data. */
export function undergrowthPlan() {
  /** @type {Spot[]} */ const tussocks = [];
  /** @type {Spot[]} */ const flowers = [];
  DRIFTS.forEach(([x, z, scales, n], i) => {
    scales.forEach((sc, k) => { // the first on the anchor, the others close by and a little different in size
      const a = hash01(i, k, 311) * 6.2832, r = k ? 0.65 + 0.35 * hash01(i, k, 312) : 0;
      tussocks.push({ x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, scale: sc });
    });
    for (let k = 0; k < n; k++) { // the cups crowd the tussocks: the radius is squared so most sit close in
      const a = hash01(i, k, 301) * 6.2832, r = 0.9 + 0.8 * hash01(i, k, 302) ** 2;
      flowers.push({ x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, scale: 0.9 + 0.2 * hash01(i, k, 303), colour: FLOWER_COLOURS[Math.floor(hash01(i, k, 304) * FLOWER_COLOURS.length)] });
    }
  });
  return Object.freeze({ tussocks: Object.freeze(tussocks), flowers: Object.freeze(flowers) });
}

/** Triangles the plan draws at full (kit sizes: 180 a tussock, 41 a cup). */
export const planTris = (/** @type {ReturnType<typeof undergrowthPlan>} */ plan) => plan.tussocks.length * UG.tussockTris + plan.flowers.length * UG.flowerTris;
/** Is (x, z) a spot the undergrowth may stand on: snow, off every trail, the slide, the colliders and the colony's middle? */
export function clearSpot(/** @type {number} */ x, /** @type {number} */ z) {
  if (P.onIce(x, z) || P.pathGap(x, z) < 0.7 || P.slideGap(x, z) < 0.7) return false;
  if (Math.hypot(x - P.COLONY.x, z - P.COLONY.z) < P.COLONY.r - 1) return false;
  return P.auroraColliders().every((c) => Math.hypot(c.x - x, c.z - z) >= c.r + 0.3);
}

/** Adds the two instanced draws to the scene and returns { update, dispose, plants }. */
export function createUndergrowth(/** @type {{ scene: import('three').Scene, tier?: { bare?: boolean, rung?: number, name?: string } | null, reducedMotion?: boolean }} */ ctx) {
  const plan = undergrowthPlan(), rm = !!ctx.reducedMotion;
  const sedge = makeGrassClump({ placements: plan.tussocks.map((p) => ({ ...p })), colours: [0x8a9a72, 0x9aa886, 0x7f8f6e], seed: 5, tier: ctx.tier, reducedMotion: rm, blade: 0x7f9370, dry: 0.85 });
  const cups = makeFlowers({ head: 'tulip', placements: plan.flowers.map((p) => ({ ...p })), seed: 9, tier: ctx.tier, reducedMotion: rm, leaf: 0x6a7e58 });
  ctx.scene.add(sedge.object, cups.object);
  return {
    plants: { sedge, cups },
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { sedge.update(t, cat); cups.update(t, cat); },
    dispose() { ctx.scene.remove(sedge.object, cups.object); sedge.dispose(); cups.dispose(); },
  };
}
