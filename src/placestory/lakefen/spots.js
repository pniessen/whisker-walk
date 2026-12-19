// GLIM'S LIGHT: where things stand (world/lakefenplan.js: north is -z; the boardwalk runs up the middle of the fen to the big dark lantern; the east pool is the lily-pad ring). Numbers only.
import { DARK_LANTERN, FEN_LANTERNS, POOLS, BOARDWALK } from '../../world/lakefenplan.js';

const P = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
export const LANTERN = DARK_LANTERN; // the big paper lantern (stage 1)
export const GLIM_AT = P(0.55, -33.75); // where the life rests her (lakefenlifeplan.js GLIM)
export const FAR_SPARK = P(-17, -23.5); // the spark that answers, far over the reeds
export const REED_SPARK = P(6, -24.5); // a glint on a reed beside the boardwalk: the first spark
export const SMALL_LANTERNS = FEN_LANTERNS; // stage 2, in the order they are lit: from the shore end to the big one
export const POOL = POOLS[1]; // the east pool, shallow all through
const RING_R = 3.4, PADS_N = 7;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
/** The seven story pads, a ring round the east pool's middle (pad 3 faces the boardwalk). */
export const PAD_RING = Object.freeze(Array.from({ length: PADS_N }, (_, i) => P(round2(POOL.x + Math.cos(0.4 + (i * Math.PI * 2) / PADS_N) * RING_R), round2(POOL.z + Math.sin(0.4 + (i * Math.PI * 2) / PADS_N) * RING_R))));
export const PAD_R = 0.62;
export const SPARK_PADS = Object.freeze([1, 3, 5]); // the pads that hold a spark
/** The boardwalk's glow in four stretches (z from, z to): the first lights with the big lantern, each small lantern lights the stretch beyond it. */
export const STRETCHES = Object.freeze([[BOARDWALK.maxZ, SMALL_LANTERNS[0].z], [SMALL_LANTERNS[0].z, SMALL_LANTERNS[1].z], [SMALL_LANTERNS[1].z, SMALL_LANTERNS[2].z], [SMALL_LANTERNS[2].z, BOARDWALK.minZ]].map(([a, b]) => Object.freeze({ a, b })));
export const BOARDWALK_X = BOARDWALK.x;
