// =============================================================================
// PLACE JOBS, THE MARKET SQUARE: WHERE THINGS ARE (lazy jobs chunk only). Pure numbers: no THREE, no imports. x east, z south; the Square's bounds are x -21..21, z -21..23.
// Read with src/world/marketplan.js (the fountain, the cheese and fish stalls, the crate stack, the lamps and clutter) and test/jobsmarket.test.js, which holds every number here
// equal to the world's own and walks every point.
// =============================================================================
const P = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
const list = (/** @type {{ x: number, z: number, stop?: number }[]} */ ...pts) => Object.freeze(pts.map((p) => Object.freeze(p)));

export const SPAWN = P(0, 20.5);
// The cheese seller (he ran out after his cheese, so his own stall's keeper sits out) waits in plain view up the square from the spawn, 6.5 m off, at the cheese's feet.
export const SELLER_START = P(1.2, 14);
export const CHEESE_START = P(2, 13.2);
export const FOUNTAIN = Object.freeze({ x: 0, z: 0, r: 3.2 }); // the basin's edge
export const CHEESE_R = 0.3; // the rolling cheese's own radius
// The roll: out from the seller (step 1 ends with it at the first point), up to the fountain's rim (it bumps there and sits a moment), round the basin's west side and on
// to the fish stall's north end, where it comes to rest (the follow path).
export const ROLL = list(
  { x: 1.2, z: 6.6 },
  { x: -0.2, z: 3.5, stop: 1.2 }, // the bump at the basin
  { x: -1.1, z: 3.45 }, // (round the basin's west side, kept 0.4 m off its edge)
  { x: -2.1, z: 3 },
  { x: -3.1, z: 1.9 },
  { x: -7.2, z: 0.4 },
  { x: -10.6, z: -3.6 },
);
export const CHEESE_REST = ROLL[ROLL.length - 1];
// While she follows the cheese he trots (round the east side of the fountain and the bench by the cheese stall's lane) to the open cobbles north of it, in plain view of the fish stall,
// and waits there waving. When she has the cheese in her mouth he walks home ahead of her, to his stall's front left of the counter, waiting whenever she falls back.
export const SELLER_MEET_ROUTE = list({ x: 6.4, z: 4.6 }, { x: 7.6, z: -4.5 }, { x: 3.4, z: -8.2 }, { x: -3, z: -8.6 });
export const SELLER_MEET = SELLER_MEET_ROUTE[SELLER_MEET_ROUTE.length - 1];
export const SELLER_HOME = Object.freeze({ x: 7.47, z: -7.78 });
export const LEAD_FAR = 11, LEAD_NEAR = 7; // he stops when she is further behind than this, and goes on when she is nearer than that
export const KEEPER_ID = 'cheese'; // the stall whose own keeper sits out (world/marketlife.js has the same id)
export const COUNTER_Y = 0.9; // the cheese stall's counter top (world/market.js COUNTER_H)
export const COUNTER_AT = P(7.0, -10.5); // the middle of the counter
export const DELIVER = Object.freeze({ x: 5.89, z: -8.84, r: 1.6 }); // in front of the counter, beside the treat's stand
// The stray guards the cheese at the fish stall's north-west corner, in view from the east. The stall's north end and its crate stack hide the cat on the way in along the stall's front.
export const STRAY_AT = P(-12.8, -2.4);
export const STRAY_COAT = Object.freeze({ base: 0x7d7468, belly: 0xd9d0bd, accent: 0x4f4840, scale: 1, stripes: true });
export const STACK = Object.freeze({ x: -11.27, z: -0.03, r: 0.9 }); // the fish stall's crate stack (crates-fish)
export const FISH_STALL = Object.freeze([P(-10.9, 0.9), P(-10.9, 2.1), P(-10.9, 3.2)]); // the stall's counter, seen as circles from the stray's side
export const SNEAK_RETRY = P(-6, 0.6);
export const SNEAK_R = 0.9;
export const STRAY_YAWS = Object.freeze([Math.atan2(SNEAK_RETRY.x - STRAY_AT.x, SNEAK_RETRY.z - STRAY_AT.z), Math.atan2(SNEAK_RETRY.x - STRAY_AT.x, SNEAK_RETRY.z - STRAY_AT.z) + Math.PI]);
