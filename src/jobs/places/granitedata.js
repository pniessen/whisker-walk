// =============================================================================
// PLACE JOBS, GRANITE VALLEY: WHERE THINGS ARE (lazy jobs chunk only). Numbers only, read from the world's own pure files (graniteplan.js, graniteliveplan.js: no THREE), so a job and the picture can
// never disagree. x east, z south; the valley's bounds are -55..55 by -38..38. Read with src/world/granite.js and test/granite.contract.test.js.
//   granite-snack  Snack Safe    listen (a squeak in the locker), follow (Wick and the jar), carry (the jar), carry (back to the locker)
//   granite-fish   Fish Supper   listen (the pool), search (three ripples), carry (the basket), carry (to the campsite)
//   granite-hay    Hay Day       listen (Tuft at the hay box), sneak (past the napping bear), carry (a bundle), carry (to the hay box)
// =============================================================================
import * as P from '../../world/graniteplan.js';
import * as L from '../../world/graniteliveplan.js';

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

// ---- granite-snack ----
export const SNACK_LISTEN = pt(-21.5, 12);
export const SNACK_LISTEN_R = 2.4;
export const LOCKER_AT = pt(P.LOCKER.x, P.LOCKER.z);
/** Wick's way with the jar, from the locker's front across the campsite to a quiet corner; the cat follows at a walk. */
export const SNACK_PATH = Object.freeze([pt(-21.5, 11.8), pt(-23.8, 15.3), pt(-26, 19.2)]);
export const JAR_SPOT = SNACK_PATH[2];
export const JAR_PUT = pt(-20.9, 11.7); // back at the locker's front: the lid shuts with a pika inside, and a sigh
export const JAR_PUT_R = 1.1;

// ---- granite-fish ----
export const FISH_LISTEN = pt(21, -24.5);
export const FISH_LISTEN_R = 3;
/** Six places a trout may rise in the falls pool; the job's seed picks three, so the ripples differ day to day. */
export const RIPPLE_SPOTS = Object.freeze([pt(13, -29), pt(15.5, -27), pt(18.5, -27.5), pt(21, -27.5), pt(23, -30), pt(14.5, -31)]);
export const RIPPLE_RANGE = 12; // all three are in sight of the first
export const BASKET_SPOT = pt(20.5, -23.5);
export const SUPPER_SPOT = pt(-22.4, 12.2);
export const SUPPER_CALL = pt(5, -9); // the river bend halfway home, where Bramwell's call is heard from the pool (the campsite itself is over 50 m away)
export const SUPPER_R = 1.8;

// ---- granite-hay ----
export const HAY_LISTEN = pt(-18.8, 13.6);
export const HAY_LISTEN_R = 2.4;
export const HAY_BOX = pt(L.HAY_BOX.x, L.HAY_BOX.z);
export const BEAR_NAP = pt(L.BEAR_SPOTS.nap.x, L.BEAR_SPOTS.nap.z);
export const NAP_HIDES = Object.freeze([{ x: P.NAP_ROCK.x, z: P.NAP_ROCK.z, r: P.NAP_ROCK.r }]);
/** Where the sleeper's gaze runs (radians, +z is 0): he sleeps with an ear up, so now and then he turns his head toward the campsite and back. */
export const BEAR_YAWS = Object.freeze([L.BEAR_SPOTS.nap.yaw, L.BEAR_SPOTS.nap.yaw - 0.9]);
export const BUNDLE_AT = pt(-30.2, 9.8);
export const BUNDLE_R = 1.5;
export const SNEAK_RETRY = pt(-20.5, 13.5); // a woken bear only puts a paw over his eyes: she starts again from the campsite
export const HAY_DROP_R = 1.6;
