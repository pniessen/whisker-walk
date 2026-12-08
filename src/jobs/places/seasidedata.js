// =============================================================================
// PLACE JOBS, THE SEASIDE: WHERE THINGS ARE (lazy jobs chunk only). Pure numbers: no THREE, no imports. x east (the sea), z south; north is -z.
// Read with src/world/seasideplan.js (the castles, the bathers, the pier's posts and deck) and test/jobsseaside.test.js, which holds every number here equal to the world's own
// and walks every point. The Seaside's ground is flat (y 0) but the pier's deck is drawn 0.25 above it: anything the job puts on the deck stands on DECK_Y.
// =============================================================================
const P = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

export const SPAWN = P(18, 42); // the beach's south end, facing north
export const DECK = Object.freeze({ minX: 22, maxX: 46, minZ: -11.5, maxZ: -8.5 }); // the pier (seaside.js PIER); the walkable part ends at x 36
export const DECK_Y = 0.25;
export const POST = Object.freeze({ x: 30, y: 1.2, z: -11.8 }); // the pier's first gull post (seasideplan.js SEASIDE_POSTS[0], POST_TOP): the thief sits on it, the world's own gull there sits this walk out

// The castle that is only a mound so far (SEASIDE_CASTLES[0]) and its kneeling child (SEASIDE_FOLK 'kneel-kid', which sits out on a job walk: the job's own boy stands in).
export const CASTLE = P(7, 11.5);
export const KID_START = P(16.8, 27.5); // 14.5 m ahead of the spawn, a little left of straight on, north of the billboard and south of the lemonade stand
export const KID_RUN = P(14.5, 16); // the few steps he runs up the beach toward the pier
export const KID_KNEEL = P(7, 12.5); // the old kneeling spot: south of the mound, facing it
export const KID_WAVE = P(19.6, -6.5); // the boardwalk at the pier's landward end, ~11 m from where the hunt ends: where he runs to, jumping and waving, once the gull lets go
export const DELIVER = Object.freeze({ x: 8.2, z: 12.2, r: 1.6 }); // the flag goes down by the boy's knee

// STEP 1: the pier's landward end, where the boardwalk meets the deck.
export const PIER_FOOT = Object.freeze({ x: 23, z: -9.9, r: 2.2 });

// STEP 2, the sneak: the thief watches the deck from its post; a stack of fish crates (a job prop) stands on the deck for her to hide behind.
export const SNEAK_RETRY = P(22.6, -9.9); // 7.6 m from the post: out of its reach
export const SNEAK_TO = Object.freeze({ x: 29.6, z: -9.4, r: 0.9 });
export const STACK = P(28.3, -10.4);
export const STACK_YAW = 0.35;
export const STACK_HIDE = Object.freeze({ x: 28.3, z: -10.4, r: 0.6 });
// the crate stack's solid footprints (as the Docks' yard has them: two columns of crates)
export const STACK_COLLIDERS = Object.freeze([
  Object.freeze({ x: STACK.x + Math.cos(STACK_YAW) * 0.42, z: STACK.z - Math.sin(STACK_YAW) * 0.42, r: 0.45 }),
  Object.freeze({ x: STACK.x - Math.cos(STACK_YAW) * 0.42, z: STACK.z + Math.sin(STACK_YAW) * 0.42, r: 0.45 }),
]);
export const WATCH_YAWS = Object.freeze([-1.45, -0.4, 1.7]); // down the deck toward her, then at the deck below it, then out to sea

// STEP 3, the hunt: it hops down from the post and runs along the deck, from spot to spot, with the flag in its beak.
export const HUNT = Object.freeze([P(30.3, -10.1), P(35, -9.4), P(26.4, -9.2), P(34.2, -9.9)]);
export const HUNT_RETRY = P(29.8, -9.0);

// ---- SEASIDE-LUNCH: the fisherman's lunch bag floats in the shallows, gulls wheel over it -------------------------------------------------------------
// The sea's walkable shallows are the first 1.5 m (SEA: x 25 .. 26.5), so the bag floats there, not out where only Sea Legs reach (the premise said 31, -3). Nothing needs a skill.
export const FISHER = P(32, -10); // the pier's villager spot (seasidelife.js JOB_BORROWS.villager): the world's own sits out on a job walk, the job's fisherman stands in
export const FISHER_LISTEN = Object.freeze({ x: 30.4, z: -9.7, r: 2 }); // on the deck by him
export const LUNCH_BAG = P(26, -2.5);
export const LUNCH_WADE = Object.freeze({ x: 26, z: -2.5, r: 1.2 });
export const LUNCH_DELIVER = Object.freeze({ x: 31, z: -9.7, r: 1.8 });
export const LUNCH_ID = 'seaside-lunch';
export const BAG_BOB = 0.12; // m above the water: the bag's lowest
// The gulls over the bag: circle centre, radius, height, turns per second (negative: the other way), where in the circle they begin. They never dive.
export const GLIDERS = Object.freeze([
  Object.freeze({ cx: LUNCH_BAG.x, cz: LUNCH_BAG.z, radius: 2.4, height: 3.6, speed: 0.14, phase: 0 }),
  Object.freeze({ cx: LUNCH_BAG.x, cz: LUNCH_BAG.z, radius: 3.2, height: 4.4, speed: -0.11, phase: 2.2 }),
  Object.freeze({ cx: LUNCH_BAG.x, cz: LUNCH_BAG.z, radius: 2.8, height: 3.1, speed: 0.12, phase: 4.1 }),
]);

// ---- SEASIDE-BALL: the kids' beach ball skips from snag to snag down the beach -----------------------------------------------------------------------
// The world's own tossing pair stands at (9.2, -3.4) and (12, -5.8) (SEASIDE_FOLK 'toss-adult', 'toss-child'): the job's own pair stands in the same two spots while the world's sit out (and so does the world's ball).
export const TOSS_ADULT = P(9.2, -3.4);
export const TOSS_CHILD = P(12, -5.8);
export const TOSS_IDS = Object.freeze(['toss-adult', 'toss-child']);
export const BALL_LISTEN = Object.freeze({ x: 10.5, z: -4.4, r: 2.6 });
export const BALL_SNAGS = Object.freeze([P(7.6, -8.6), P(-6.6, 10.8), P(5.4, 19.2)]); // the finished castle, the rock, the towels
export const BALL_RETRY = P(9.4, -6.6);
export const BALL_START = P(8.6, -6.2); // between the kids and the first snag
export const BALL_REACH_RETRY = P(8.4, 13.4); // where a fall on the last leg puts her back: open sand, in sight of the towels
export const BALL_REST = P(4.2, 19.0); // held for good by the towels, by the umbrella
export const BALL_REACH = Object.freeze({ x: 4.6, z: 18.0, r: 1.8 });
export const BALL_SPEED = 3.6; // m/s along the beach
export const BALL_R = 0.28;
export const BALL_ID = 'seaside-ball';
export const KIDS_RUN_SPEED = 2.6;
