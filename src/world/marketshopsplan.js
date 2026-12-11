// The Market Square's shops (docs/market-shops.md), the plan, pure: no three.js, no rng, so the tests and the drawing read the same numbers.
// Behind ?shops=1 (off for players until the owner has seen it). Three doors in the north row of town fronts, each into a small room
// drawn far north of the square (ROOM_Z) so nothing of the square overlaps it. North = -z, east = +x, metres.
//
// THE WAY IN AND OUT. A door is a doorway she walks through: standing in its ZONE (a metre wide, on the doormat just inside the front)
// she is put down inside, a metre in from the room's own door, still facing in. The room's door (in its south wall) has the same kind
// of zone; walking through it puts her down in the square outside the shop. While inside, the walk's bounds and colliders are the room's
// (swapped in by marketshops.js and put back on the way out), so the follow camera, which cannot see through a wall, is held inside the room.

const freeze = Object.freeze;

/** The north row's facade face (market.js SIDES 'north': bounds.minZ - 0.8). */
export const FRONT_Z = -21.8;
/** The room's inner half-sizes and the cat's own limits inside it. */
export const ROOM = freeze({ halfX: 3.0, halfZ: 2.7, wallH: 2.9, wallT: 0.3, southH: 0.55, camSouth: 3.4, catX: 2.65, catMinZ: -2.25, catMaxZ: 2.35, doorW: 1.1 });
/** Rooms stand in a row far north of the square, beyond the far town's ring (market.js MARKET_HORIZON, out to 92 m) and its fog. */
export const ROOM_Z = -130;

/**
 * @typedef {{ x: number, z: number, r: number }} Spot
 * @typedef {{ id: string, name: string, door: { x: number }, room: { x: number, z: number }, trade: string, wall: number, trim: number, floor: number, rug: number, awning: readonly number[], keeper: Spot, counter: { x: number, w: number }, nap: Spot, balls: readonly { x: number, z: number, color: number }[], emblem: string }} Shop
 */

/** @type {readonly Shop[]} */
export const SHOPS = freeze([
  // the bakery, by the baker's stall: a brick oven's warm shelf to nap on
  freeze({ id: 'bakery', name: 'The Bakery', door: freeze({ x: -8 }), room: freeze({ x: -24, z: ROOM_Z }), trade: 'baker', wall: 0xe9d3a0, trim: 0x7a4a2a, floor: 0xb98a5a, rug: 0xb8564e, awning: [0xd9a441, 0xf4ead0],
    keeper: freeze({ x: 0.5, z: -2.05, r: 0 }), counter: freeze({ x: 0.5, w: 3.0 }), nap: freeze({ x: -1.95, z: -0.2, r: 0.75 }), balls: freeze([]), emblem: 'loaf' }),
  // the wool and toy shop, by the toy stall: wool on the floor to bat about
  freeze({ id: 'wool', name: 'Wool and Toys', door: freeze({ x: -14.5 }), room: freeze({ x: 0, z: ROOM_Z }), trade: 'toys', wall: 0xf0d8dc, trim: 0x6a4a7a, floor: 0xc49a6a, rug: 0x4a7ab8, awning: [0xd9566a, 0xf4ead0],
    keeper: freeze({ x: -0.6, z: -2.05, r: 0 }), counter: freeze({ x: -0.6, w: 2.8 }), nap: freeze({ x: 1.95, z: -0.4, r: 0.75 }),
    balls: freeze([freeze({ x: 0.9, z: 0.9, color: 0xe2433a }), freeze({ x: -1.1, z: 1.2, color: 0x4a9ad0 }), freeze({ x: 0.1, z: 0.2, color: 0xf2c14e }), freeze({ x: -1.9, z: 0.1, color: 0x6ac46a })]), emblem: 'wool' }),
  // the dairy, by the cheese stall: a basket by the window to nap in
  freeze({ id: 'dairy', name: 'Cheese and Cream', door: freeze({ x: 9.5 }), room: freeze({ x: 24, z: ROOM_Z }), trade: 'cheese', wall: 0xe8e6c8, trim: 0x3d6b4f, floor: 0xa98a64, rug: 0x7aa05a, awning: [0x3d8a6a, 0xf4ead0],
    keeper: freeze({ x: 0.6, z: -2.05, r: 0 }), counter: freeze({ x: 0.6, w: 2.9 }), nap: freeze({ x: 1.95, z: 0.6, r: 0.75 }), balls: freeze([]), emblem: 'cheese' }),
]);

/** @param {string} id */
export const shopById = (id) => /** @type {Shop} */ (SHOPS.find((s) => s.id === id));

// ---- the doorways ----------------------------------------------------------------------------------------------------------------
/** A door's zone in the square: its mat, a metre wide, against the front (the square's bounds stop her at z -21). */
export const DOOR_ZONE = freeze({ halfW: 0.55, z: -20.3 });
/** The room's own door: the zone just in front of its south wall's gap. */
export const EXIT_ZONE = freeze({ halfW: 0.5, z: ROOM.catMaxZ - 0.35 });
/** Where she is put down: in the room a metre and a half in, and in the square a metre and a half out from the door. */
export const IN_AT = freeze({ z: 0.85 });
export const OUT_AT = freeze({ z: -18.9 });
/** She may not come back through a door at once (s). */
export const DOOR_COOL = 0.7;
/** The room is built when she comes this near its door (m); it is drawn only while she is inside. */
export const BUILD_NEAR = 9;


/** The shop whose door mat she stands on (on the cobbles, not perched), or null. @param {number} x @param {number} z */
export function doorAt(x, z) {
  if (!(z < DOOR_ZONE.z)) return null;
  return SHOPS.find((s) => Math.abs(x - s.door.x) <= DOOR_ZONE.halfW) ?? null;
}
/** True when she stands in the room's door zone. @param {Shop} shop @param {number} x @param {number} z */
export function atExit(shop, x, z) {
  return z - shop.room.z > EXIT_ZONE.z && Math.abs(x - shop.room.x) <= EXIT_ZONE.halfW;
}
/** The room's spot in the world for a local one. @param {Shop} shop @param {number} lx @param {number} lz */
export const roomPoint = (shop, lx, lz) => ({ x: shop.room.x + lx, z: shop.room.z + lz });

/** Her walk's bounds inside a room (world). @param {Shop} shop */
export function roomBounds(shop) {
  return { minX: shop.room.x - ROOM.catX, maxX: shop.room.x + ROOM.catX, minZ: shop.room.z + ROOM.catMinZ, maxZ: shop.room.z + ROOM.catMaxZ };
}
/** The solid circles inside a room (world): the counter, and the oven's front. @param {Shop} shop */
export function roomColliders(shop) {
  const out = [];
  const w = shop.counter.w;
  for (let x = -w / 2 + 0.3; x <= w / 2 - 0.29; x += 0.55) out.push({ ...roomPoint(shop, shop.counter.x + x, -1.55), r: 0.5 });
  return out;
}

// ---- the camera, held inside ----------------------------------------------------------------------------------------------------------
/**
 * The follow camera's offset from her, shrunk along its own line so the camera stays inside the room's walls (keeping its angle), and
 * never lower than `minY` above the floor. Pure: `off` is the player's wanted offset (x, y, z), `cat` her spot.
 * @param {Shop} shop @param {{ x: number, z: number }} cat @param {{ x: number, y: number, z: number }} off
 */
export function camScale(shop, cat, off, inner = 0.35) {
  const hx = ROOM.halfX - inner, hz = ROOM.halfZ - inner;
  let s = 1;
  const lim = (/** @type {number} */ c, /** @type {number} */ o, /** @type {number} */ lo, /** @type {number} */ hi) => {
    if (o > 1e-6 && c + o * s > hi) s = Math.min(s, (hi - c) / o);
    else if (o < -1e-6 && c + o * s < lo) s = Math.min(s, (lo - c) / o);
  };
  lim(cat.x, off.x, shop.room.x - hx, shop.room.x + hx);
  lim(cat.z, off.z, shop.room.z - hz, shop.room.z + ROOM.camSouth); // the south side is a low wall: the camera may stand over it, as in the den
  return Math.max(0.3, Math.min(1, s));
}

// ---- the wool: balls she bats ---------------------------------------------------------------------------------------------------------
export const BALL = freeze({ r: 0.16, friction: 1.9, bounce: 0.55, reach: 0.42, kick: 0.9, maxSpeed: 4.5 });

/**
 * One step of a ball (world metres): she pushes it when her paws are inside its reach (away from her, harder the faster she walks), it
 * rolls on with friction and bounces off the room's walls and the counter. Pure: `b` { x, z, vx, vz } is changed in place.
 * @param {Shop} shop @param {{ x: number, z: number, vx: number, vz: number }} b @param {number} dt @param {{ x: number, z: number, speed: number }} cat
 */
export function stepBall(shop, b, dt, cat) {
  const dx = b.x - cat.x, dz = b.z - cat.z, d = Math.hypot(dx, dz);
  if (d < BALL.reach && d > 1e-4) {
    const push = Math.min(BALL.maxSpeed, BALL.kick + cat.speed * 0.9);
    b.vx = (dx / d) * push;
    b.vz = (dz / d) * push;
  }
  b.x += b.vx * dt;
  b.z += b.vz * dt;
  const keep = Math.exp(-BALL.friction * dt);
  b.vx *= keep;
  b.vz *= keep;
  if (Math.hypot(b.vx, b.vz) < 0.03) { b.vx = 0; b.vz = 0; }
  const X = ROOM.halfX - BALL.r, Z = ROOM.halfZ - BALL.r;
  const lx = b.x - shop.room.x, lz = b.z - shop.room.z;
  if (lx > X) { b.x = shop.room.x + X; b.vx = -Math.abs(b.vx) * BALL.bounce; }
  if (lx < -X) { b.x = shop.room.x - X; b.vx = Math.abs(b.vx) * BALL.bounce; }
  if (lz > Z) { b.z = shop.room.z + Z; b.vz = -Math.abs(b.vz) * BALL.bounce; }
  if (lz < -Z) { b.z = shop.room.z - Z; b.vz = Math.abs(b.vz) * BALL.bounce; }
  for (const s of roomColliders(shop)) {
    const ex = b.x - s.x, ez = b.z - s.z, e = Math.hypot(ex, ez), min = s.r + BALL.r;
    if (e < min && e > 1e-4) {
      const nx = ex / e, nz = ez / e;
      b.x = s.x + nx * min;
      b.z = s.z + nz * min;
      const vn = b.vx * nx + b.vz * nz;
      if (vn < 0) { b.vx -= (1 + BALL.bounce) * vn * nx; b.vz -= (1 + BALL.bounce) * vn * nz; }
    }
  }
}
