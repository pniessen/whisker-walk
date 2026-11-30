// =============================================================================
// PLACE JOBS, THE SEASIDE: WHERE THINGS ARE (lazy jobs chunk only). Pure numbers: no THREE, no imports. x east (the sea), z south; north is -z.
// Read with src/world/seasideplan.js (the castles, the bathers, the pier's posts and deck) and test/jobsseaside.test.js, which holds every number here equal to the world's own
// and walks every point. The Seaside's ground is flat (y 0) but the pier's deck is drawn 0.25 above it: anything the job puts on the deck stands on DECK_Y.
// =============================================================================
const P = (x, z) => Object.freeze({ x, z });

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
