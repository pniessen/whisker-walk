// =============================================================================
// PLACE JOBS, SUNSET SAVANNA: WHERE THINGS ARE (lazy jobs chunk only). Numbers only, read from the world's own pure files (savannaplan.js, savannaherd.js: no THREE), so a job and the picture
// can never disagree. x east, z south; the savanna's bounds are -55..55 both ways. Read with src/world/savanna.js and test/savanna.contract.test.js.
//   savanna-count  Count the herd from the lookout   listen (the foot of the rock), reach (the top), listen (sit and watch: a twinkle over each herd's leader)
//   savanna-calf   The calf that strayed             listen (it bleats on the east plain), lead (to the herd at the hole, never into the water), listen (the herd lows)
//   savanna-butterfly  The butterfly in the tall grass  listen (it dances over the grass), hunt (creep up: rushing sends it to the next stalk), listen (it is let go)
//   savanna-race       The gazelle race         listen (the gazelle at the start pole), lead (the sprint: a rubber band, nobody loses), listen (both at the ribbon)
// The tall patch also has the stalk errand of the day (src/errands/spots.js: its prey is a butterfly).
// =============================================================================
import { KOPJE, KOPJE_TOP, HOLE, RIBBON_LINE } from '../../world/savannaplan.js';
import { CALF_SPOTS, CALF_HOME, DRINKERS, BUTTERFLY_SPOTS } from '../../world/savannaherd.js';

const P = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

// ---- savanna-count ----
export const COUNT_FOOT = P(KOPJE.tiers[0].x + 3.5, KOPJE.tiers[0].z + 4.5); // the grass at the foot of the lookout rock, in view of the first hop
export const COUNT_FOOT_R = 2.6;
export const COUNT_TOP = Object.freeze({ x: KOPJE_TOP.x, z: KOPJE_TOP.z, y: KOPJE_TOP.y });
export const COUNT_TOP_R = 1.8;
export const COUNT_HOLD = 3; // seconds she sits up there and watches before the herds are counted
export const COUNT_SHOW = DRINKERS[0]; // what the first sight shows: the drinkers at the hole

// ---- savanna-calf ----
export { CALF_SPOTS, CALF_HOME };
export const CALF_LISTEN_R = 5;
export const CALF_NEAR = 1.8;
export const CALF_FAR = 6;
export const CALF_CALL = 11;
export const CALF_SPEED = 1.4;
export const CALF_HOLD = 1.5;
/** The herd's bank: the pool's near edge in the direction of the calf's home, where the glimpse looks. */
export const HERD_BANK = P(CALF_HOME.x, HOLE.cz + HOLE.r + 1.6);

// ---- savanna-butterfly ----
export { BUTTERFLY_SPOTS };
export const BF_LISTEN = P(44, 40.5); // the patch's south-east corner, in the open: the butterfly dances in view
export const BF_LISTEN_R = 3;
export const BF_PATCH = Object.freeze({ x: 42, z: 34, r: 6 }); // the hunt, and the let-go, happen anywhere on the tall grass
export const BF_HOLD = 1.2;

// ---- savanna-race (job D: the gazelle race, a 40 m sprint along the ribbon line; the gazelle runs a lane to her left, so they never touch) ----
export const RACE_START = P(RIBBON_LINE.x1 + 2.5, RIBBON_LINE.z1);
export const RACE_START_R = 3;
export const RACE_FINISH = P(RIBBON_LINE.x2 - 2.5, RIBBON_LINE.z2);
export const RACE_FINISH_R = 4;
export const RACE_LANE = Object.freeze({ from: P(RACE_START.x, RIBBON_LINE.z1 - 1.8), to: P(RACE_FINISH.x, RIBBON_LINE.z2 - 1.8) });
export const RACE_HOLD = 1.5;
