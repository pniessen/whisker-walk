// =============================================================================
// PLACE JOBS, THE MOOR: WHERE THINGS ARE (lazy jobs chunk only). Plain numbers: no THREE, and nothing imported from src/world/ (a lazy jobs chunk must not pull a world stage or a
// start-up module into itself). Every number copied from the Moor's own plan (the waters, the log bridge, the stepping stones, the tor, the camp disc, the clan coats) is held equal to its
// source by test/jobsmoor.test.js. x east, z south (north is -z); the core is x, z +-50 (the north strip, z -90..-50, is grow-only and never used here).
// =============================================================================
const P = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
const ps = (/** @type {number[][]} */ ...a) => Object.freeze(a.map(([x, z]) => P(x, z)));

export const SPAWN = P(46, 44);

// ---- the clans' own coats (copied from clancast.js CLAN_COATS.moor; the test holds them equal): GaleClan's light greys and creams ------------
export const COATS = Object.freeze({
  guide: Object.freeze({ eyes: 'tabby', base: 0xc4bcac, belly: 0xebe6dc, accent: 0x8a8274, scale: 1, stripes: true }), // CLAN_COATS.moor[2]
  young: Object.freeze({ eyes: 'tabby', base: 0xe6d6b4, belly: 0xf6efdc, accent: 0xc8b58e, scale: 1 }), // CLAN_COATS.moor[1]
});

// ---- the water the apprentice is kept out of (copied from moor.js; the test holds them equal) --------------------------------------------
// Each rect is a footprint (minX, maxX, minZ, maxZ) and its decks (the log bridge, the stepping stones): a point is wet in a rect and not on a deck of it.
const rect = (/** @type {number} */ minX, /** @type {number} */ maxX, /** @type {number} */ minZ, /** @type {number} */ maxZ) => Object.freeze({ minX, maxX, minZ, maxZ });
export const LOG_BRIDGE = rect(3.1, 4.9, -5.5, 2.5); // LOG_X 4 +- 0.9
export const STEPPING_STONES = rect(16.5, 24.5, 29.25, 30.75);
export const WET = Object.freeze([
  Object.freeze({ ...rect(-120, -14, 8, 66), decks: Object.freeze([]) }), // the lake
  Object.freeze({ ...rect(18, 23, -4, 120), decks: Object.freeze([STEPPING_STONES]) }), // river-south
  Object.freeze({ ...rect(-40, 23, -4, 1), decks: Object.freeze([LOG_BRIDGE]) }), // river-west
  Object.freeze({ ...rect(-40, -35, -4, 10), decks: Object.freeze([]) }), // the river's mouth
]);
const inRect = (/** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ r, /** @type {number} */ x, /** @type {number} */ z) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ;
// Is (x, z) in water an apprentice will not walk into (the shallows too)?
export const wetAt = /** @type {(x: number, z: number) => boolean} */ ((x, z) => WET.some((w) => inRect(w, x, z) && !w.decks.some((d) => inRect(d, x, z))));

// ---- the way there ---------------------------------------------------------------------------------------------------------------------
// A GaleClan warrior is on the heath ahead of the spawn (it faces north), calls, and trots to each stop in turn, three short legs of the long way round the end of the two rivers
// (the heath north of the river is one piece with the spawn's side: the rivers meet at x 23, z -4, and the warrior goes wide of that corner) to the foot of High Tor.
export const WARRIOR_AT = P(43, 33);
export const STOP_A = P(34, 4.5); // the first wait, on the open heath east of the river
export const STOP_B = P(14, -16.5); // the second, north of the river and level with the log bridge's north end
export const TOR_FOOT = P(-15, -31); // the third, at the grey rock's foot below High Tor

// ---- High Tor (moor.js CHAIN_PERCHES and HIGH_TOR; held equal by the test) ----------------------------------------------------------------
export const TOR = Object.freeze({ x: -19, z: -35, y: 1.9 }); // the granite pillar's top; one hop from the grey rock (-18, -34, top 0.72), which is one hop from the heather
export const TOR_ROCK = Object.freeze({ x: -18, z: -34, y: 0.72 });
export const TOR_RETRY = P(-15.5, -31.5);

// ---- across the river ------------------------------------------------------------------------------------------------------------------
// The apprentice waits on the south bank of river-west, straight south of the tor, at the water's edge (the shore is z 1: the shallows are the 1.2 m inside it, where a cat without Sea Legs
// may stand). The way there is the log bridge (x 4) and then along the bank.
export const APPRENTICE_AT = P(-19, 2.7);
export const SHALLOWS = P(-19, 0.55); // a paw-deep step into the shallows by the apprentice: the wade
export const SHALLOWS_R = 0.8;
export const LOG_VIA = ps([4, 3.2], [4, -6.2]); // the log bridge's two ends, south then north (what the help ladder's trot heads for when the straight line would cross the river)

// ---- home ------------------------------------------------------------------------------------------------------------------------------
// The camp disc (rivalclans.js DISCS.moor: centre (-1, -43), r 6) is where a patrol turns a trespasser out: the job ends just outside it, where the clan's own cats are in sight.
export const CAMP = P(-1, -43);
export const CAMP_R = 6;
export const HOME = P(-1, -34.2);
export const HOME_R = 3;
export const WARRIOR_HOME = P(2, -36);
// The way a cat walks the apprentice home (the south bank, the log bridge, the paths over the heath): what a test (and the no-text driver) plays the lead step along.
// The mover does not read it: it follows whatever way she really walks.
export const LEAD_WAY = ps([-19, 2.7], [-8, 3.2], [4, 3.2], [4, -6.2], [2, -20], [-1, -31], [1, -35]);

// ---- moor-skylark: up out of the heather on the east bank, over the stepping stones (STEPPING_STONES, z 30) and along the lake heath to the boulder at the old hawthorn's foot ------------
export const LARK_AT = P(30, 24);
export const LARK_LISTEN = P(30, 24.8);
export const LARK_FORD = P(24.5, 30);
export const LARK_SPOT = P(-6, 30);
export const LARK_BANK = ps([30, 24], [28.5, 27], [26.5, 29.2], [24.5, 30]);
export const LARK_ROAD = ps([24.5, 30], [20.5, 30], [15.5, 30], [5, 30.5], [-6, 30]);
export const BOULDER = Object.freeze({ x: -3.6, z: 36.6, y: 0.72 }); // moor.js CHAIN_PERCHES
export const LARK_RETRY = Object.freeze({ bank: P(30, 25.5), road: P(24.5, 30), boulder: P(-5.8, 34.5) });

// ---- moor-warren: the rabbit warren on the north-east heath, approached from the south-west ----------------------------------------------------------------------------------------------
export const LOOKOUT = P(32, -30); // the two lookouts sit on the heath rabbits' own spots (see moor.js, the rabbit spawn list)
export const LOOKOUT_2 = P(36, -29);
export const DRUM_AT = P(29.8, -26); // where the drumming comes from (the trouble)
export const WARREN_LISTEN = P(27.4, -23.9);
export const WARREN_EDGE = P(30.3, -27.3); // the sneak's goal, behind a gorse clump
export const WARREN_COVER = P(28.4, -27.8); // the clump half-way
export const WARREN_RETRY = P(25.5, -26);
export const WARREN_YAWS = Object.freeze([-0.8, 2.2]); // atan2(x, z): the approach, then away
export const WATCH_SPOT = P(30, -31.6); // in the open, 4 m from the middle of the ring
export const WARREN_MID = P(33.2, -32); // where the little ones tumble
