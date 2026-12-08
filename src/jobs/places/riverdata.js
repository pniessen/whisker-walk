// =============================================================================
// PLACE JOBS, THE RIVER: WHERE THINGS ARE (lazy jobs chunk only). Pure numbers: no THREE, no imports. x east, z south (north is -z); the River's bounds are x, z +-50.
// Read with src/world/river.js (the pond on the east edge, its reed arc on the west bank, the long path and the pond path) and test/jobsriver.test.js, which holds every number
// here equal to the world's own and walks every point. Everything of the job happens on the pond and its banks: a cat with no Sea Legs wades the pond's shallow band (1.2 m
// round its shore, isWadeableAt) and never swims, so the wade step is a wade out to the mother in the shallows.
// =============================================================================
const P = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

export const SPAWN = P(44, 40);
export const POND = Object.freeze({ x: 44, z: -6, r: 6, shallow: 1.2 });
export const wetAt = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - POND.x, z - POND.z) < POND.r; // on the pond (the duck swims, the ground is not under her)
export const WATER_Y = 0.02;

// The mother is the pond's own duck that swims by its south bank (the world's duck at (45, -2): she is adopted, not copied). She calls, waddles up the pond path toward the
// cat (MEET, 12 m from the spawn), turns and waddles back to the pond's south-west bank (BANK_END), waiting whenever the cat falls behind.
export const MOTHER_START = P(44.6, -1.6);
export const MEET = P(33, 36);
export const BANK_END = P(37.4, 2.4);
export const BANK_GAZE = P(40, -3); // from the bank she stares out over the water
export const ROUTES = Object.freeze({
  edge: Object.freeze([P(43, 2), P(38, 7), P(34.5, 12.5), P(33, 18), P(32.4, 27), Object.freeze({ ...MEET, turn: true }), P(32.4, 26.5), P(33, 18.5), P(34.6, 12.5), P(37, 8.2), BANK_END]),
});
// Step 1 ends on the bank beside her; step 2 wades out into the shallows to her (the band is 4.8..6 m from the pond's middle, the cat is held at its inner line).
export const BANK = Object.freeze({ x: 38, z: 2.6, r: 2.8 });
export const SWIM_TO = P(41.4, -4.4); // she swims out to the deep water and calls
export const WADE = Object.freeze({ x: 39, z: -4.7, r: 1.3 }); // in the west shallows, 5.1 m from the pond's middle
// Three clumps of reeds by the west bank, one with the duckling in it (seeded). On dry grass 1.5 m behind the pond's own reeds (the reed arc is at 6.7 m from the middle).
export const SPOTS = Object.freeze([P(36.4, -1.8), P(35.8, -4.8), P(36.8, -7.2)]);
export const REED_MID = P(36.4, -4.6);
export const MOTHER_AT = P(37.1, -3.4); // in step 3 she comes ashore beside the clumps and stares at them
// The reunion: the mother waits at the south bank, on the water's edge, and the duckling is led to her.
export const HOME = P(43.6, 0.4);
export const PADDLE_TO = Object.freeze({ mother: P(44.4, -3.4), duckling: P(45.6, -3.0) });
// The duckling sits a little in front of its clump (toward the pond), so it can be seen through the blades once it peeks out.
export const duckAt = (/** @type {{ x: number, z: number }} */ spot) => Object.freeze({ x: spot.x + 0.8, z: spot.z });

const ps = (/** @type {number[][]} */ ...a) => Object.freeze(a.map(([x, z]) => P(x, z)));

// ---- river-kingfisher: the west bank. The bird waits in the willow by the path, hops tree to tree north past the old willow to river-west, and plunges into its shallows.
export const FISHER_AT = P(-8, 24); // the willow beside the path (where the trouble is noticed)
export const FISHER_LISTEN = P(-7.4, 22.8);
export const FISHER_PATH = ps([-8, 24], [-8.5, 12], [-13, 0], [-17, -11], [-16.5, -20], [-17, -27], [-13, -28]);
export const FISHER_HIDES = ps([-5.5, 12], [-10.5, -1], [-19.5, -13], [-18.5, -23]); // where a rushed bird flits to
export const FISHER_RETRY = P(-8, 22);
export const FISHER_WADE = P(-13, -29.7); // river-west's south shallows (z -30.2..-29), by the old willow
export const DIVE = P(-13, -30.9); // out of the shallows: where it plunges
export const FISHER_PERCH = P(-11.6, -28.2); // where it sits with its fish at the end

// ---- river-dragonfly: the stepping stones over river-east (world RIVER_STONES x 28, z -15..-8; held equal by the test), then the low Sun-warmed Rock.
export const FLY_AT = P(28, -9.5); // the cloud over the stones (where the trouble is noticed)
export const FLY_LISTEN = P(28, -5.6); // far enough back that waiting there touches no stone
export const FLY_MID = P(28, -11.5);
export const FLY_STONES = ps([28, -14], [28, -11.5], [28, -9]);
export const FLY_ORDER = Object.freeze([2, 0, 1]); // the nearest stone first
export const WARM_ROCK = Object.freeze({ x: 34, z: -26, y: 0.72 });
export const WARM_RETRY = P(31.5, -23);
