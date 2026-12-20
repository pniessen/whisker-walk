// =============================================================================
// CHIMNEY VALLEY: THE PLAN as the world builder reads it. The numbers are Codex's plan (cappadociavalleyplan.js, re-exported here, never copied); this file adds only what the walk and
// the drawing derive from them: the ground the cat walks on (the launch field's low flat and its ramps), the six basket rings and the dawn light.
// Pure data and pure functions (no THREE, no clock, no Math.random). chimneyvale.js and its stage draw from these; test/chimneyvale.contract.test.js reads them. North is -z, east is +x.
// =============================================================================

import { createGround } from '../ground.js';
import * as C from './cappadociavalleyplan.js';

export * from './cappadociavalleyplan.js';
export const CHIMNEYVALE_NAME = C.CAPPADOCIAVALLEY_NAME;
export const CHIMNEYVALE_BOUNDS = C.CAPPADOCIAVALLEY_BOUNDS;
export const CHIMNEYVALE_SPAWN = C.CAPPADOCIAVALLEY_SPAWN;
export const CHIMNEYVALE_POIS = C.CAPPADOCIAVALLEY_POIS;

const R = C.RIM;
const RAMP_LEN = 4.2; // 1.2 m over 4.2 m: a grade of 0.29, under the walk's 1 in 3
export const RAMP_WIDTH = 8;
/** The launch field's ramps, from the foot (y 0) to the flat's edge (y RIM.y): south (the lane arrives here), north and east. The west is a rim: a chimney stands close by. */
export const RAMPS = Object.freeze([
  { x0: R.x, z0: R.z + R.d / 2 + RAMP_LEN, x1: R.x, z1: R.z + R.d / 2 },
  { x0: R.x, z0: R.z - R.d / 2 - RAMP_LEN, x1: R.x, z1: R.z - R.d / 2 },
  { x0: R.x + R.w / 2 + RAMP_LEN, z0: R.z, x1: R.x + R.w / 2, z1: R.z },
].map((r) => Object.freeze({ ...r, w: RAMP_WIDTH, y: R.y })));

export function chimneyvaleGroundSpec() {
  return {
    base: 0,
    strips: [
      { x0: R.x - R.w / 2, z0: R.z, x1: R.x + R.w / 2, z1: R.z, width: R.d, y: R.y }, // the flat
      ...RAMPS.map((r) => ({ x0: r.x0, z0: r.z0, x1: r.x1, z1: r.z1, width: r.w, y0: 0, y1: r.y })),
    ],
  };
}
export const createChimneyvaleGround = () => createGround(chimneyvaleGroundSpec());

/** The six basket rings on the field: two rows of three, clear of the keeper's hut (unlit in this slice). */
export const RINGS = Object.freeze(Array.from({ length: C.LAUNCH_FIELD.rings }, (_, i) => Object.freeze({
  x: C.LAUNCH_FIELD.x - 8 + (i % 3) * 6.5, z: C.LAUNCH_FIELD.z + (i < 3 ? -3 : 2.5), r: 1.3,
})));

/** The dawn light: a low warm sun and a pale haze (the walk's "evening" switch makes it the place's own light, no weather). */
export const DAWN = Object.freeze({ sunColor: 0xffd8a8, sunIntensity: 0.95, hemiSky: 0xf6e9d6, hemiIntensity: 0.74, envScale: 0.6, fogNear: 32, fogFar: 120 });
export const PATH_COLOUR = 0xcdb893;
