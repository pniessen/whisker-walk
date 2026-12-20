// =============================================================================
// KETTLE QUAY (Istanbul Cats): THE PLAN, as the walk reads it. The numbers are istanbulcatsplan.js's (Codex's plan; slice 1 fixed a few defects in it, listed in the pull request); this file adds
// only the ground the walk stands on (the terraces' three levels, the garden's rise, the steps, the ferry's deck and their ramps) and the dusk light. Pure data and pure functions (no THREE, no clock,
// no Math.random). North is -z, east is +x, metres.
// =============================================================================

import { createGround } from '../ground.js';
import * as R from './istanbulcatsplan.js';

export const KETTLEQUAY_NAME = R.ISTANBULCATS_NAME;
export const KETTLEQUAY_BOUNDS = R.ISTANBULCATS_BOUNDS;
export const KETTLEQUAY_SPAWN = R.ISTANBULCATS_SPAWN;
export const KETTLEQUAY_POIS = R.ISTANBULCATS_POIS;
export const LOOK = R.LOOK;
export const DECK_Y = 0.5; // the ferry's deck above the quay
export const GARDEN_Y = 0.6; // the tea garden, mid-height
export const STEPS_TOP_Y = 1.2; // the washing steps climb to the first terrace's level
/** The terrace ramps (a ramp 5 m long for each 1.2 m: a grade of 0.24, under the ground's 1 in 3), centred on the two x of the terraces' paths. */
export const TERRACE_RAMPS = Object.freeze([-40, 0].flatMap((x) => [
  Object.freeze({ x, z0: -19, z1: -24, y0: 1.2, y1: 2.4 }),
  Object.freeze({ x, z0: -29, z1: -34, y0: 2.4, y1: 3.6 }),
]));
/** The terrace bands, south to north: each a level of the whole 96 m width. */
export const TERRACE_BANDS = Object.freeze(R.TERRACE_STEPS.map((s, i) => Object.freeze({ z0: s.z, z1: R.TERRACE_STEPS[i + 1]?.z ?? R.TERRACES.minZ, y: s.topY })));

export function kettlequayGroundSpec() {
  const T = R.TERRACES, W = T.maxX - T.minX, S = R.STEPS, G = R.GARDEN;
  const cx = (T.minX + T.maxX) / 2;
  /** @type {{ x0: number, z0: number, x1: number, z1: number, width: number, y0?: number, y1?: number, y?: number }[]} */
  const strips = [
    { x0: R.FERRY.x - R.FERRY.w / 2, z0: R.FERRY.z, x1: R.FERRY.x + R.FERRY.w / 2, z1: R.FERRY.z, width: R.FERRY.d, y: DECK_Y }, // the ferry's deck, the whole hull (its rim is solid)
    { x0: -12.5, z0: R.GANGWAY.z, x1: -16.5, z1: R.GANGWAY.z, width: R.GANGWAY.w, y0: 0, y1: DECK_Y }, // the gangway: from the quay up onto the deck
    { x0: S.x, z0: S.z + S.d / 2, x1: S.x, z1: S.z - S.d / 2, width: S.w, y0: 0, y1: STEPS_TOP_Y }, // the washing steps: a long gentle flight
    { x0: S.x, z0: S.z - S.d / 2, x1: S.x, z1: -14, width: S.w, y: STEPS_TOP_Y }, // their landing, up to the first terrace
    { x0: -14, z0: -2, x1: -20, z1: -2, width: 3, y0: 0, y1: STEPS_TOP_Y }, // the lane's north exit, up onto the landing
    ...TERRACE_BANDS.map((b) => ({ x0: cx, z0: b.z0, x1: cx, z1: b.z1, width: W, y: b.y })),
    ...TERRACE_RAMPS.map((r) => ({ x0: r.x, z0: r.z0, x1: r.x, z1: r.z1, width: 3, y0: r.y0, y1: r.y1 })),
    { x0: G.x, z0: G.z - G.d / 2, x1: G.x, z1: G.z + G.d / 2, width: G.w, y: GARDEN_Y }, // the tea garden's floor
    { x0: G.x, z0: G.z - G.d / 2, x1: G.x, z1: -14, width: 3, y0: GARDEN_Y, y1: 1.2 }, // the garden's north ramp, to the terrace path
    { x0: 44, z0: -14, x1: 44, z1: G.z - G.d / 2, width: 3, y0: 1.2, y1: GARDEN_Y }, // the garden's east ramp, down from the terrace
    { x0: G.x, z0: 26, x1: G.x, z1: G.z + G.d / 2, width: 3, y0: 0, y1: GARDEN_Y }, // the garden's south entry, up from the quay
  ];
  return { base: 0, strips };
}
export const createKettlequayGround = () => createGround(kettlequayGroundSpec());
