// FOUR FLOATS: where things lie (world/windisleplan.js: north is -z, the cove south, the windy hill east, the lookout north-east, the crater lake north-west). Numbers only; the contract test floods the walk and checks each
// spot is off every collider and reached (the lake float inside the wadeable band, the cove float a short lean from the jetty's end).
const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

/** The four cork floats, in the order they are found: the windy hill (the pennant points east at it), the lookout's side, the lake's near raft, the cove. */
export const FLOATS = Object.freeze([pt(16.8, 5.2), pt(31, -12.2), pt(-23, -15.6), pt(4, 29.4)]);
/** Where a float that has waited a long time drifts to (a gust, the tide): on the path or the jetty, so no walk can stall. */
export const FLOAT_EASY = Object.freeze([pt(14, 16.4), pt(27.1, -10), pt(-18, -22), pt(2.4, 29.6)]);
/** The net basket on the shore at the jetty's foot: a float is set down here, one at a time. */
export const BASKET = pt(4.8, 22.6);
export const BASKET_REACH = 2.4;
/** Where the net floats once it is out: a flat mesh on the cove's water beside the jetty. */
export const NET_AT = pt(4.6, 30.6);
/** Pumice's place when the life is not there (a test): the jetty's end. */
export const PUMICE_AT = pt(2, 31);
