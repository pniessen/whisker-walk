// =============================================================================
// PLACE JOBS, THE PINES: WHERE THINGS ARE (lazy jobs chunk only). Plain numbers: no THREE, and nothing imported from src/world/ (a lazy jobs chunk must not pull a world stage or a
// start-up module into itself). Every number copied from the Pines' own plan (the spawn, the bay and its shallow band, the island, the bridge, the camp disc) is held equal to its source
// by test/jobspines.test.js. x east, z south (north is -z); the core is x, z +-50 (the west ring and the north strip are grow-only and never used here).
// =============================================================================
const P = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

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

// ---- the owl and its feather (pines-owl) ----------------------------------------------------------------------------------------------------------------
// The trouble waits just past the truce path's first bend (-10, 18); the owl sits on a branch of a big east pine, 8 m from the world's own owl feather find (24, -14). test/jobspines.test.js holds
// TRUNK, the hides' trunks and the paths equal to the Pines' own.
export const OWL_TROUBLE = P(-8, 16);
export const TRUNK = Object.freeze({ x: 16.42, z: -11.24, scale: 1.89 });
export const OWL_AT = P(15.35, -11); // the ground under the perch, on the side she comes from
export const OWL_SCALE = 2.6;
export const BRANCH_H = 1.35; // under the pine's lowest boughs (2.08 m at this scale)
export const OWL_LISTEN = P(5, -4);
export const OWL_RETRY = P(7, -8); // out of the owl's reach
export const FEATHER = P(14, -10.2);
export const FEATHER_R = 1;
export const STONES_SPOT = P(10.6, 3.2); // between the two standing stones at the bridge foot (9, 3.6) and (12.2, 3.6)
export const STONES_R = 1.4;
// pine trunks that hide a creeping cat (each is the trunk's own spot, r a little wider than its collider)
export const OWL_HIDES = Object.freeze([[11.21, -13.31, 1.1], [9.2, -6.49, 1.2], [14.64, -15.17, 1.1]].map(([x, z, r]) => Object.freeze({ x, z, r })));
// the two ways the owl's head turns (the watcher's yaw is atan2(dx, dz)): west toward her, and away to the east
export const OWL_YAWS = Object.freeze([-1.35, 1.4]);

// ---- the frog (pines-frog): bog-1's east rim, then up the west path and the stepping stones to the Frog Stones ------------------------------------------------
export const FROG_SPOTS = Object.freeze([P(-35.4, 16.2), P(-33, 13), P(-33.2, 19.8)]); // dry spots by its hide (-36.1, 16); the first is where it waits
export const FROG_LISTEN = P(-34, 16.4);
export const FROG_HUNT = P(-34, 16.4);
export const FROG_RETRY = P(-30, 16);
export const STONE_PERCH = P(-37, -15); // the low Frog Stone (a perch, y 0.72)
export const STONE_TOP = 0.72;
export const ON_STONE_R = 0.9;
export const FROG_WAY = Object.freeze([P(-36, 6), P(-39, 1), P(-42, -3), P(-42, -5), P(-42, -14), P(-39.5, -14.5), P(-37.2, -15.1)]); // (over mire-west by the stepping stones)
export const STONE_RETRY = P(-39, -13.5);
export const FROG_CHOIR = Object.freeze([P(-34.6, -13.6), P(-35.4, -17.6)]); // two more frogs that answer
