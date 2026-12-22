// =============================================================================
// VENICE S2 JOBS: WHERE THINGS ARE (lazy jobs chunk only). Pure numbers: no THREE, no imports. x east, z south.
// The three jobs: venice-lamp, venice-parcel, venice-pigeons.
// Read with src/world/veniceplan.js (coordinates) and test/venice.contract.test.js.
// =============================================================================

const P = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

// ---- venice-lamp: "The lost lamp" ----
// Listen at the south quay; follow ducks east; carry lamp from steps; deliver to hook at square landing
export const LAMP_LISTEN = P(0, 9);
export const LAMP_LISTEN_R = 2.2;
export const DUCK_PATH = Object.freeze([P(2, 7), P(6, 5), P(8, 3)]);
export const LAMP_STEPS = P(10, 1.5);
export const LAMP_HOOK = P(16.9, -17);
// Six lamp-drifting spots (daily variation)
export const LAMP_SPOTS = Object.freeze([P(10, 1.5), P(8, 2.5), P(6, 4), P(4, 5), P(2, 6), P(0, 7)]);

// ---- venice-parcel: "Parcel by boat" ----
// Listen at west lane; carry parcel from baker; deliver to glassmaker's door
export const PARCEL_LISTEN = P(-20, 18);
export const PARCEL_LISTEN_R = 2.2;
export const PARCEL_PICKUP = P(-20, 18.5);
export const PARCEL_DOOR = P(27.6, -13.4);
// Three parcel destinations (baker, café, tower keeper) for daily variation
export const PARCEL_DOORS = Object.freeze([
  { x: 27.6, z: -13.4 }, // glassmaker (the main one)
  { x: -17, z: -18 }, // café west side
  { x: -10.5, z: -15 }, // tower
]);
export const PARCEL_BRIDGE_CROSS = P(-20, 11.5);

// ---- venice-pigeons: "Follow the pigeons" ----
// Listen at column; follow pigeons across square; reach well and sit
export const PIGEON_LISTEN = P(8.5, -3.6);
export const PIGEON_LISTEN_R = 2.2;
export const PIGEON_START_LAND = P(8.5, -1);
// Five pigeon landing spots across the square (daily variation)
export const PIGEON_LANDS = Object.freeze([
  P(0, -6),
  P(-6, -12),
  P(-8, -18),
  P(4, -20),
  P(10, -18),
]);
export const PIGEON_WELL = P(-5.6, -13.7); // the sitting spot, on the open side of the square's drawn well (veniceplan WELL, -5.6 -15.4; a test pins the gap)

// ---- Cast ----
// Ducks for the lamp job
export const DUCKS_COAT = Object.freeze({ base: 0x2d5a3d, accent: 0xf4d03f, scale: 0.6 });
// Baker at west lane for parcel job
export const BAKER_AT = PARCEL_LISTEN;
// Pigeons flock behavior
export const PIGEON_FLOCK_SIZE = 8;
export const PIGEON_SCARE_RADIUS = 2.4;
