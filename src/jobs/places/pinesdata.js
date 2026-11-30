// =============================================================================
// PLACE JOBS, THE PINES: WHERE THINGS ARE (lazy jobs chunk only). Plain numbers: no THREE, and nothing imported from src/world/ (a lazy jobs chunk must not pull a world stage or a
// start-up module into itself). Every number copied from the Pines' own plan (the spawn, the bay and its shallow band, the island, the bridge, the camp disc) is held equal to its source
// by test/jobspines.test.js. x east, z south (north is -z); the core is x, z +-50 (the west ring and the north strip are grow-only and never used here).
// =============================================================================
const P = (x, z) => Object.freeze({ x, z });

export const SPAWN = P(-26, 44);

// ---- the ducks' way: from the truce path, a few steps ahead of the spawn, round its bend and on to the bay's north shore (the path itself: pinespaths.js) ----------------------------
export const MUM_AT = P(-26, 37); // on the truce path, 7 m ahead of the spawn (she faces north), in frame
export const STOP_A = P(-9.5, 17.5); // the path's first bend, (-10, 18)
export const SHORE = P(3.2, 3.6); // the dry bank of the bay's north shore, 2.7 m from the egg and 6.8 m from the bridge foot
export const MUM_SHORE = P(3, 4.1);
export const DUCK2_AT = P(3.6, 5.1); // two more ducks fuss about the egg in the shallows, either side of it, from the glimpse on
export const DUCK3_AT = P(7, 5);
export const FUSS_R = 0.9;

// ---- the egg: bobbing in the shallow band of the bay's north shore (wadeable without Sea Legs: the band is 1 m wide inside the waterline at z 5) ------------------------------------
export const EGG = P(5.2, 5.5); // the middle of the band (the bay's north shore is z 5: the band is z 5 to 6)
export const EGG_R = 0.9;
export const SHALLOW = 1.0; // the lake's and the bay's band (pines.js SHALLOW_LAKE)

// ---- the nest: on the island, 4 m in from the bridge's island end (20.56, 18.08), in the open between the standing stones ----------------------------------------------------------------
export const NEST = P(23.5, 21.5);
export const NEST_R = 1.4;
export const NEST_MUM = P(24.5, 22.4); // she sits beside the nest, the egg goes down at its middle
export const BRIDGE_FOOT = P(10.6, 4.8); // where the deck meets the bank (pinespaths.js BRIDGE_FOOT)
export const BRIDGE_ISLAND_END = P(20.56, 18.08);

// ---- the camp (rivalclans.js DISCS.pines: centre (-38, 41), r 6): the job never goes near it; the nearest point is the spawn, 12 m off ------------------------------------------------
export const CAMP = P(-38, 41);
export const CAMP_R = 6;
