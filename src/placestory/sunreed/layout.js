// Where Sunreed's story things are, in the world's coordinates (pyramidsplan.js, pyramidslifeplan.js). Numbers only; the contract test floods the walk and checks each is free and reached.
import * as P from '../../world/pyramidsplan.js';
import * as L from '../../world/pyramidslifeplan.js';

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

// Stage 1, The Watch: the cats' mat in the grain yard, where Mishmish keeps the watch
export const MAT = pt(L.MISHMISH.mat.x, L.MISHMISH.mat.z);
export const MAT_REACH = 2.4;
export const MISHMISH = pt(L.MISHMISH.spot.x, L.MISHMISH.spot.z);
// Stage 2, The Grain Trail: spilled grain from the torn sack along the bank path to the wet reed nest (the story's own scenery: not a paw trail)
export const TRAIL = Object.freeze([pt(7.2, 20.4), pt(10, 19.4), pt(14, 18), pt(19.3, 15.5), pt(19.3, 8), pt(19.3, 0), pt(19.3, -8), pt(19.3, -14), pt(19.3, -18)]);
export const NEST = pt(L.REED_NEST.x - 0.4, L.REED_NEST.z); // the wet reed nest by the Reed Bank path
export const NEST_REACH = 2.2;
/** Where the mouse mother and her two young sit by the nest. */
export const NEST_MICE = Object.freeze([pt(NEST.x - 1.2, NEST.z + 0.9), pt(NEST.x - 1.9, NEST.z + 0.3), pt(NEST.x - 1.5, NEST.z - 0.5)]);
// Stage 3, Reeds by the River: one bundle on the deck of jetty C, carried to the dry corner of the grain yard (the felucca is a later slice: she carries it on foot)
export const REEDS_AT = pt(23.4, -24);
export const HOME = pt(11.2, 20.4); // the dry corner, the mice's new home
export const HOME_REACH = 1.9;
/** Where the family settles in the dry corner. */
export const HOME_MICE = Object.freeze([pt(HOME.x + 0.6, HOME.z + 0.5), pt(HOME.x + 1.2, HOME.z - 0.1), pt(HOME.x + 0.7, HOME.z - 0.7)]);
export const BASKET = pt(HOME.x + 1.3, HOME.z + 0.9); // the family's own basket of grain, beside the dry corner (never from the stores)
// Stage 4, Lamps and the Long Look: the mice follow her home, then the lookout at the wall
export const LOOKOUT = pt(P.LOOKOUT.x, P.LOOKOUT.z);
export const LOOKOUT_REACH = 2.6;
export const LAMPS = Object.freeze([pt(HOME.x - 0.6, HOME.z - 1.6), pt(-36.6, -11.6), pt(-36.6, -16.4)]);
export const FOLLOW = Object.freeze({ gaps: Object.freeze([1.0, 1.7, 2.4]), speed: 3.4, home: 3.2 }); // how far behind each mouse trails, how fast, and how close to home counts as arrived
