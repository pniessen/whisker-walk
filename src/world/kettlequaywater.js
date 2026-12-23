// Kettle Quay beauty pass: WATER AND WEATHER (docs/nature-kit/water.md). The strait is drawn by the world (kettlequay.js, never in `waters`: the railing keeps her out), so this pass only seats it:
// a dark damp band of wet paving along the quay's whole south edge where the sea reaches up (the kit's makeShoreline: calm water, no foam to speak of), and rings where the water is touched now and
// then (a small fish dimpling the evening water off the quay, the ferry's hull lapping at its berth: makeRipples, ambient only). No weed (a quay wall), no mist, nothing in the sky. Part of the lazy
// stage (kettlequaystageb.js). Seeded; the clock is the walk's own; two draw calls, no light, no collider. LOW draws about half, LITE nothing; reduced motion holds one still frame.
import * as R from './istanbulcatsplan.js';
import * as P from './kettlequayplan.js';
import { makeShoreline } from './naturewatershore.js';
import { makeRipples } from './naturewaterripples.js';
/** @import * as THREE from 'three' */

export const KQ_WATER_SEED = 0x4b51;
/** The sea's y (kettlequay.js draws the strait at 0.04) and the paving's top (the quay's joints stand at 0.016). */
export const SEA_Y = 0.04, PAVING_Y = 0.02;
/** The water records the kit reads: the strait as the plan has it, but reaching a long way out, plus a cover over the open sea so only the quay's own edge is a shore (only `strait` is drawn). A third cover is the ferry's hull, which stands on the quay's edge. */
export function kettlequayShoreWaters() {
  return Object.freeze([
    Object.freeze({ ...R.STRAIT, maxZ: 400 }),
    Object.freeze({ id: 'sea', kind: /** @type {const} */ ('rect'), minX: -400, maxX: 400, minZ: 36.3, maxZ: 800, decks: Object.freeze([]) }),
    Object.freeze({ id: 'hull', kind: /** @type {const} */ ('rect'), minX: -44.2, maxX: -15.8, minZ: 35, maxZ: 37, decks: Object.freeze([]) }), // (the ferry's hull stands on the quay's edge there: no wet paving to show)
    Object.freeze({ id: 'end0', kind: /** @type {const} */ ('rect'), minX: -60, maxX: -47.7, minZ: 35, maxZ: 37, decks: Object.freeze([]) }), // (the quay's two ends: no spill round the corner of the place)
    Object.freeze({ id: 'end1', kind: /** @type {const} */ ('rect'), minX: 47.7, maxX: 60, minZ: 35, maxZ: 37, decks: Object.freeze([]) }),
  ]);
}
/** Where the water is touched now and then, seeded by hand: a small fish off the quay (five spots), the hull lapping at its berth (three). All beyond the railing, on water. */
export const TOUCH_SPOTS = Object.freeze([
  [6, 39.4], [13.5, 38.6], [21, 40.2], [29, 39], [38, 40.6], [-42.5, 37.5], [-30, 37.6], [-18, 37.5],
].map(([x, z]) => Object.freeze({ x, z })));

export function createKettlequayWater(/** @type {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: { name?: string, bare?: boolean, rung?: number } | null }} */ ctx) {
  const waters = kettlequayShoreWaters();
  const base = { seed: KQ_WATER_SEED, tier: ctx.tier, reducedMotion: !!ctx.reducedMotion };
  const shore = makeShoreline({ ...base, waters, ids: ['strait'], y: SEA_Y, ground: PAVING_Y, water: P.LOOK.water, light: 0xd9c3d8, wet: 0x2c241d, wetWidth: 1.3, minAcross: 0 }); // wet stone at dusk, a few faint wisps
  const rings = makeRipples({ ...base, ambient: TOUCH_SPOTS.map((s) => ({ ...s })), every: 1.8, y: SEA_Y, color: 0xdde3ee, max: 4 });
  const pieces = [shore, rings];
  for (const p of pieces) { if (!(/** @type {THREE.Mesh} */ (p.object).isMesh)) continue; p.object.userData.noMerge = true; p.object.userData.noCast = true; ctx.scene.add(p.object); } // (a LITE tier gives an empty group: nothing to add)
  return {
    pieces,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of pieces) p.update(t, cat); },
    dispose() { for (const p of pieces) p.dispose(); },
  };
}
