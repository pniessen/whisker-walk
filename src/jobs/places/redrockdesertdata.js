// =============================================================================
// PLACE JOBS, RED ROCK DESERT: WHERE THINGS ARE (lazy jobs chunk only). Numbers only, the same ground as the world's pure plan (redrockdesertplan.js: no THREE; test/redrockdesert.contract.test.js reads both), so a job and the picture can
// never disagree. x east, z south; the place's bounds are -50..50 by -120..40. Read with src/world/redrockdesert.js and test/redrockdesert.contract.test.js.
//   redrockdesert-run     Follow the Roadrunner   listen (a young roadrunner peeps), follow (it runs past three cairns), listen (rest where it stops)
//   redrockdesert-wash    The Fallen Branch       listen (a column of light on a branch in the dry wash), carry (the branch), carry (out of the wash, onto the high bank)
//   redrockdesert-window  The Little Window       listen (a young wren sings at a slot), follow (it flits up the slot), search (three pale pebbles), reach (the little stone window)
//   redrockdesert-pools   After the Rain          listen (the east potholes shine), search (three full potholes), listen (sit and look into one)
// Every job is a place away from the story's own spots (the First Water, src/placestory/redrockdesert/spots.js): a test holds them apart, so no job opens beside an open story step.
// Animals only; nothing is hunted, scared or fed; no people, no ruins, no rock art.
// =============================================================================
const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

// ---- redrockdesert-run ----
export const RUN_LISTEN = pt(11.5, 16.5);
export const RUN_LISTEN_R = 2.4;
/** A young roadrunner's dash across the open flats: the cat follows at a walk. */
export const RUN_PATH = Object.freeze([pt(14, 14.5), pt(24, 9), pt(32, 3), pt(38.4, -5.2)]);
export const RUN_END = RUN_PATH[3];
export const RUN_END_R = 1.8;
/** Three cairns beside the dash (a small stack of flat stones each): the cat passes them as she follows. */
export const CAIRNS = Object.freeze([pt(19.2, 13.1), pt(28.2, 6.2), pt(35.6, -1.4)]);
export const RUN_REST_HOLD = 1.6;

// ---- redrockdesert-wash ----
export const BRANCH_LISTEN = pt(-6.5, 9.2); // on the high bank
export const BRANCH_LISTEN_R = 2.4;
export const BRANCH_AT = pt(-10.5, 5.2); // lying in the dry bed
export const BRANCH_R = 1.6;
export const BANK_DROP = pt(-5.4, 11.2); // out of the bed, on the high bank
export const BANK_DROP_R = 1.8;

// ---- redrockdesert-window ----
export const WINDOW_LISTEN = pt(-3.6, -60.4);
export const WINDOW_LISTEN_R = 2.4;
export const WREN_PATH = Object.freeze([pt(-3.6, -64), pt(-3.6, -68), pt(-3.6, -71)]);
export const PEBBLES = Object.freeze([pt(-3.6, -72.5), pt(-3.6, -75), pt(-3.6, -77.5)]);
export const PEBBLE_RANGE = 3;
export const WINDOW_AT = pt(-3.6, -81.3); // the little stone window at the slot's north end
export const WINDOW_SPOT = pt(-3.6, -79.5);
export const WINDOW_R = 1.3;
export const WINDOW_RETRY = pt(-3.6, -61.5);

// ---- redrockdesert-pools ----
export const POOLS_LISTEN = pt(43, -66);
export const POOLS_LISTEN_R = 2.2;
/** The three east dishes of the pothole field (the plan's own, in the order the world paints them: 8, 3 and 5). */
export const POOL_DISHES = Object.freeze([pt(40.11, -64.5), pt(37.71, -63.77), pt(38.97, -67.89)]);
export const POOLS_WHERE = pt(39.3, -65.9);
export const POOLS_R = 3;
export const POOLS_LOOK_HOLD = 2;
