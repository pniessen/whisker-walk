// =============================================================================
// FLOATING MARKET: THE PLAN (slice 1: the place). A wide slow brown-green canal (18 m wide, 72 m long) on a bright morning that
// never ends: a plank walkway on the near bank, a low boarding platform at x -24, a row of small flat boats moored close together
// (14 route pads from the steps to the flower boat at the far end, 3 side boats, about 15 scenery boats with a grey roof and no
// mat so they read as "not for hopping"), a wooden bridge arching over the middle at x 6, and a far bank of 2 m back walk,
// 9 stilt houses (shells, no interiors) and trees as the horizon: pure data and pure functions (no THREE, no clock, no
// Math.random; the scatters use seeded streams).
// North is -z, east is +x, metres. The cat never walks freely over water: on a boat she is perched on a seat and moves only by
// an authored leap from pad to pad (slice 2), so the water here is declared but never entered; a 1 m flood of the land never
// reaches it. The rails are 0.9 m, unbroken on both banks and both sides of the bridge, no gate and no gap: they are solid
// colliders for every cat, and the boarding steps' "Hop on" is a button prompt that leaps her over the rail to the first boat.
// Nothing real is named: no real market, town, person, brand or country; the place is our own invention. The life (the sellers,
// the cats, the birds), the story and the jobs are later slices. The word "Gran" is the spec's own working name for the flower
// boat's seller, kept here as a position only; it is for the owner's read (spec decision D6).
//
//   N: the far bank (a 2 m back walk, 9 stilt houses, trees as the horizon; a painted horizon past them)
//   ============================================================ THE CANAL (18 m wide, z -9 to 9; flat water, slow ripple lines) =============================================================
//        THE BRIDGE (x 6, 3 m wide, arch peak 3.3 m, rails both sides; boats pass under it)        THE FAR WALK (z -11, 2 m)  the 9 stilt houses (shells)
//        ~ the route boats (14 pads, 3.6 x 1.8 m, deck 0.35 m over the water): from the steps (x -24, z 7.4) to the flower boat (x 28, z -6), 4 m apart along the canal, at most 1.4 m across per hop ~
//        THE SIDE BOATS (fruit x -8, noodles x 12, flowers x 20: each next to a route boat)        THE SCENERY BOATS (about 15, grey roof, no mat)
//   THE NEAR WALKWAY (planks 3 m wide, z 9 to 12, the whole length; grass and palms behind to z 24; spawn here)
//   THE BOARDING STEPS (x -24: a low platform, "Hop on" leaps her over the rail to the first boat)     THE RAIL (0.9 m, unbroken on both banks, no gate and no gap)
//   SPAWN (-24, 10.5), the near walkway at the steps: the canal, the boats and the bridge in view, south
//   ~ a bright morning that never ends; the water is never entered ~
// =============================================================================

import { mulberry32 } from '../rng.js';
import { createGround } from '../ground.js';

export const FLOATINGMARKET_NAME = 'Floating Market'; // a working name: no real market, town, person or brand is named anywhere a child sees
export const FLOATINGMARKET_BOUNDS = Object.freeze({ minX: -36, maxX: 36, minZ: -24, maxZ: 24 }); // 72 x 48 m (x along the canal, z across)
export const FLOATINGMARKET_SPAWN = Object.freeze({ x: -24, z: 10.5 }); // the near walkway at the boarding steps, on the plank lane, the canal and the boats in view, south

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the water: one wide slow canal -------------------------------------------------------------------------------------------------------------------------------------------------
export const CANAL = freeze({ minX: -36, maxX: 36, minZ: -9, maxZ: 9, waterY: 0 }); // 18 m wide (z -9 to 9), 72 m long; the water is flat, with slow ripple lines; it is never entered: the boats are pads, not ground
export const inWater = (/** @type {number} */ x, /** @type {number} */ z) => x >= CANAL.minX && x <= CANAL.maxX && z >= CANAL.minZ && z <= CANAL.maxZ; // true in the canal only; the land (the near walkway and its grass, the far walk and its bank) is never water, so a 1 m flood of the land never reaches the water

// ---- the two banks, the bridge and the steps -----------------------------------------------------------------------------------------------------------------------------------------
export const NEAR_WALK = freeze({ minX: -36, maxX: 36, z: 10.5, w: 3, grassToZ: 24, palms: true }); // the near walkway: planks 3 m wide (z 9 to 12) the whole length; grass and palms behind to z 24; the spawn is here
export const FAR_WALK = freeze({ minX: -36, maxX: 36, z: -11, w: 2 }); // the far bank's back walk: 2 m behind its rail (z -10 to -12)
export const RAIL = freeze({ h: 0.9, nearZ: 9, farZ: -9, unbroken: true, gate: false, gap: false }); // the rails: 0.9 m, unbroken on both banks and both sides of the bridge, no gate and no gap; they are solid colliders for every cat, so no cat can be pushed into the water
export const STEPS = freeze({ x: -24, z: 8, platform: true, prompt: 'Hop on' }); // the boarding steps: a low platform at the near bank; "Hop on" is a button prompt that leaps her over the rail to the first boat (the leap is slice 2)
export const BRIDGE = freeze({ x: 6, w: 3, archPeak: 3, rails: true, boatsPassUnder: true }); // the wooden bridge: 3 m wide, arch peak 3 m (the spec's 3.3 m over the 9 m half-span is 1 in 2.7, steeper than ground.js MAX_PATH_GRADE, 1 in 3: 3 m is exactly 1 in 3), at x 6, from bank to bank; rails both sides; the boats pass under it
/** The bridge deck's height at z: 0 on both banks (z 9 and -9, the canal's edges), the peak in the middle, a straight ramp each side (never steeper than 1 in 3, no step). */
export const bridgeY = (/** @type {number} */ z) => Math.max(0, BRIDGE.archPeak * (1 - Math.abs(z) / CANAL.maxZ));

// ---- the boats: pads, not ground -------------------------------------------------------------------------------------------------------------------------------------------------------
export const ROUTE_BOATS = freeze(14); // the route pads: 3.6 x 1.8 m, deck 0.35 m over the water, from the steps (x -24, z 7.4) to the flower boat (x 28, z -6), 4 m apart along the canal, at most 1.4 m across per hop; the cat is perched on a seat and moves only by an authored leap (slice 2)
export const BOAT = freeze({ w: 3.6, d: 1.8, deck: 0.35 }); // one pad: its length along the canal, its breadth, its deck's height over the water
export const ROUTE_START = freeze({ x: -24, z: 7.4 }); // the first pad: the boarding steps' own platform (the steps' collider is at z 8)
export const FLOWER_BOAT = freeze({ x: 28, z: -6 }); // the far end: the flower boat the route ends at (its seller is slice 2; "Gran" is the spec's working name, kept for the owner's read)
/** The route's pads after the steps' own platform (13 boats, so 14 pads in all): 4 m apart from x -20 to 28, z running straight from the steps to the flower boat (about 1 m across per hop). [{ x, z }] */
export function routeBoats() {
  const n = ROUTE_BOATS - 1;
  return Array.from({ length: n }, (_, i) => {
    const t = (i + 1) / n;
    return freeze({ x: round2(ROUTE_START.x + (FLOWER_BOAT.x - ROUTE_START.x) * t), z: round2(ROUTE_START.z + (FLOWER_BOAT.z - ROUTE_START.z) * t) });
  });
}
/** The z of the route's line at x. */
export const routeZ = (/** @type {number} */ x) => ROUTE_START.z + (FLOWER_BOAT.z - ROUTE_START.z) * ((x - ROUTE_START.x) / (FLOWER_BOAT.x - ROUTE_START.x));
// 3 pads off the route, each beside a route boat at the spec's x (the plan's old z values, 5, 5 and -3, sat on a route boat or 7 m from one): `side` is which bank it lies towards, 2.1 m from the route's line (a 0.3 m gap between decks). The goods are slice 2.
export const SIDE_BOATS = freeze([
  freeze({ x: -8, side: 1, goods: 'fruit' }),
  freeze({ x: 12, side: 1, goods: 'noodles' }),
  freeze({ x: 20, side: -1, goods: 'flowers' }),
].map((b) => freeze({ ...b, z: round2(routeZ(b.x) + b.side * (BOAT.d + 0.3)) })));
export const SCENERY_BOATS = freeze({ count: 15, roof: 'grey', mat: false }); // about 15 scenery boats, with a grey roof and no mat, so they read as "not for hopping"

// ---- the far bank's houses -------------------------------------------------------------------------------------------------------------------------------------------------------------
export const STILT_HOUSES = freeze({ count: 9, shells: true, interiors: false }); // 9 stilt houses on the far bank: shells, no interiors; the trees behind them are the horizon

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ----------------------------------------------------------------------------------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(3, [[-36, 10.5, 36, 10.5]]), // the near walkway: the plank lane, the whole length, the spawn on it (1.5 m inside its edge)
  group(2, [[-36, -11, 36, -11]]), // the far bank's back walk: behind its rail, the way home from the flower boat
  group(3, [[6, -11, 6, 10.5]]), // the bridge: from bank to bank at x 6, arch peak 3.3 m, rails both sides; the boats pass under it (the walk over the arch is slice 2's leap-free crossing)
]);

/** How far (x, z) is past the nearest path's edge (negative: on a path). */
export function pathGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (const g of PATHS) {
    for (const [ax, az, bx, bz] of g.segs) {
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
      best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) - g.w / 2);
    }
  }
  return best;
}
export const onPath = (/** @type {number} */ x, /** @type {number} */ z) => pathGap(x, z) <= 0;

// ---- the zones the spec names -------------------------------------------------------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze([
  Z('canal', 0, 0, 12, 'The Canal'),
  Z('nearwalk', 0, 10.5, 10, 'The Near Walkway'),
  Z('farwalk', 0, -11, 10, 'The Far Walk'),
  Z('bridge', BRIDGE.x, 0, 4, 'The Bridge'),
  Z('steps', STEPS.x, STEPS.z, 4, 'The Boarding Steps'),
  Z('flowerboat', FLOWER_BOAT.x, FLOWER_BOAT.z, 5, 'The Flower Boat'),
  Z('houses', 20, -17, 12, 'The Stilt Houses'),
]);
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the seeded scatters: palms behind the near walkway, far trees, the scenery boats -----------------------------------------------------------------------------------------------
const TRUNK = freeze([0x8a6f4d, 0x7d6244]); // the palms' trunks
const LEAF = freeze([0x5f8f52, 0x6f9c5e, 0x527d47]); // the palms' and far trees' greens
const HULL = freeze([0x7a5c3e, 0x6d5238, 0x85654a]); // the boats' wood
/** Where a scatter may stand: inside the bounds, clear of the paths, the canal, the bridge and the steps. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = FLOATINGMARKET_BOUNDS;
  if (x < B.minX + 1 + r || x > B.maxX - 1 - r || z < B.minZ + 1 + r || z > B.maxZ - 1 - r) return false;
  if (pathGap(x, z) < 0.8 + r) return false; // nothing crowds the plank lane, the far walk or the bridge
  if (inWater(x, z)) return false; // nothing stands in the canal
  if (Math.hypot(x - STEPS.x, z - STEPS.z) < 2.5 + r) return false; // the boarding steps' platform stays clear
  return true;
}
export function palms() {
  const rnd = mulberry32(0x2f10);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 400 && out.length < 18; i++) { // the grass and palms behind the near walkway, to z 24
    const x = -35 + rnd() * 70, z = 13 + rnd() * 10;
    const s = 0.9 + rnd() * 0.5;
    if (!room(x, z, 0.7 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 0.7 * s + 0.7 * p.s + 1.6)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: LEAF[Math.floor(rnd() * LEAF.length)] }));
  }
  return out;
}
export function farTrees() {
  const rnd = mulberry32(0x7c31);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 400 && out.length < 14; i++) { // the trees as the horizon behind the stilt houses
    const x = -35 + rnd() * 70, z = -23 + rnd() * 7;
    const s = 0.9 + rnd() * 0.6;
    if (!room(x, z, 0.7 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 0.7 * s + 0.7 * p.s + 1.8)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: LEAF[Math.floor(rnd() * LEAF.length)] })); // (was TRUNK: a far tree's leaves are green)
  }
  return out;
}
/** Every pad's centre: the steps' platform, the route's 13 boats and the 3 side boats. */
export const allPads = () => [{ x: ROUTE_START.x, z: ROUTE_START.z }, ...routeBoats(), ...SIDE_BOATS];
export function sceneryBoats() {
  const rnd = mulberry32(0x41a2);
  const pads = allPads();
  /** @type {{ x: number, z: number, w: number, d: number, hull: number }[]} */
  const out = [];
  for (let i = 0; i < 600 && out.length < SCENERY_BOATS.count; i++) { // about 15, with a grey roof and no mat: they read as "not for hopping"
    const x = -33 + rnd() * 66, z = -7 + rnd() * 14;
    const w = 3 + rnd() * 1.2, d = 1.6 + rnd() * 0.6;
    if (Math.abs(x - BRIDGE.x) < 2.5 + w / 2) continue; // the boats pass under the bridge, so none stands in its line
    if (out.some((p) => Math.abs(x - p.x) < (w + p.w) / 2 + 1 && Math.abs(z - p.z) < (d + p.d) / 2 + 1)) continue; // a gap between the boats
    if (pads.some((p) => Math.abs(x - p.x) < (w + BOAT.w) / 2 + 1 && Math.abs(z - p.z) < (d + BOAT.d) / 2 + 1)) continue; // and none sits on a pad (the old plan let them)
    out.push(freeze({ x: round2(x), z: round2(z), w: round2(w), d: round2(d), hull: HULL[Math.floor(rnd() * HULL.length)] }));
  }
  return out;
}

// ---- everything solid ------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** The rail posts, as { x, z, r }: 1 m apart on both banks and along both sides of the bridge (the stage draws a post at each; each is a collider for every cat). */
export function railPosts() {
  const out = [];
  // The rail posts stand 1 m apart (the cat's radius plus a post's is about 0.55 m each side, so no gap is wide enough to pass).
  // The bank rails are unbroken (no gate, no gap) along their whole length, except where the bridge deck meets the bank:
  // there the walkable deck fills the line (with its own side rails below), so it is a designed crossing, not a gap.
  for (let x = CANAL.minX; x <= CANAL.maxX; x += 1) { // the near rail
    if (Math.abs(x - BRIDGE.x) < BRIDGE.w / 2 + 0.2) continue; // the bridge deck meets the bank here
    out.push({ x: round2(x), z: CANAL.maxZ, r: 0.2 });
  }
  for (let x = CANAL.minX; x <= CANAL.maxX; x += 1) { // the far rail
    if (Math.abs(x - BRIDGE.x) < BRIDGE.w / 2 + 0.2) continue; // the bridge deck meets the bank here
    out.push({ x: round2(x), z: CANAL.minZ, r: 0.2 });
  }
  for (let z = CANAL.minZ; z <= CANAL.maxZ; z += 1) { // the bridge's two side rails, bank to bank
    out.push({ x: round2(BRIDGE.x - BRIDGE.w / 2), z: round2(z), r: 0.2 });
    out.push({ x: round2(BRIDGE.x + BRIDGE.w / 2), z: round2(z), r: 0.2 });
  }
  return out;
}
/** The rails (both banks, both sides of the bridge), the boarding platform, the stilt houses and every palm and far tree's trunk as { x, z, r } circles; the water, the boats, the bridge deck and the walkways are not solid, so these are the only solid structures; nothing solid stands on a path. */
export function floatingMarketColliders() {
  const out = railPosts();
  out.push({ x: STEPS.x, z: STEPS.z, r: 1 }); // the boarding platform
  for (const h of stiltHouses()) out.push({ x: h.x, z: h.z, r: 1.6 * h.s }); // the stilt houses' shells
  for (const t of palms()) out.push({ x: t.x, z: t.z, r: round2(0.3 * t.s) }); // a palm's trunk
  for (const t of farTrees()) out.push({ x: t.x, z: t.z, r: round2(0.5 * t.s) }); // a far tree's trunk
  return out;
}
export function stiltHouses() {
  const rnd = mulberry32(0x9b04);
  /** @type {{ x: number, z: number, s: number }[]} */
  const out = [];
  for (let i = 0; i < 400 && out.length < STILT_HOUSES.count; i++) { // 9 shells, no interiors, on the far bank behind the back walk
    const x = -33 + rnd() * 66, z = -17 - rnd() * 5;
    const s = 0.9 + rnd() * 0.5;
    if (!room(x, z, 1.6 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 1.6 * s + 1.6 * p.s + 1.2)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s) }));
  }
  return out;
}

// ---- the look (a bright morning that never ends) ----------------------------------------------------------------------------------------------------------------------------------------
export const LOOK = freeze({
  top: 0xbfe3ea, horizon: 0xd8ecdf, // a pale sky and a soft painted horizon
  water: 0x6f8f6a, ripple: 0x8fae86, // the brown-green canal, its slow ripple lines
  plank: 0x9c7a52, hull: 0x7a5c3e, // the near walkway's planks, the boats' wood
  rail: 0x6d5238, roof: 0x8b8f92, // the rails, the scenery boats' grey roofs
});
// Every place of interest is on foot: a gnome hidden at one must be findable. (The old list had the four boats, in the water, and the boarding platform, a collider.)
export const FLOATINGMARKET_POIS = freeze([
  [-24, 10.5], // the spawn, on the plank lane at the steps
  [-8, 10.5], // the near walkway, across from the fruit boat
  [12, 10.5], // the near walkway, across from the noodle boat
  [6, 10.5], // the bridge's near end
  [6, 0], // the top of the bridge
  [6, -11], // the bridge's far end
  [20, -11], // the far walk, across from the flowers boat
  [28, -11], // the far walk, across from the flower boat at the far end
  [-34, -11], // the far walk, west end
  [20, -14.5], // the stilt houses' front step
].map(([x, z]) => freeze({ x, z })));

// ---- the ground: the bridge's deck is the only raised ground (src/ground.js strips, y from bridgeY) --------------------------------------------------------------------------------------
export function floatingMarketGroundSpec() {
  const top = BRIDGE.archPeak, h = CANAL.maxZ;
  return { base: 0, strips: [
    { x0: BRIDGE.x, z0: h, y0: 0, x1: BRIDGE.x, z1: 0, y1: top, width: BRIDGE.w }, // the near ramp, from the near bank's edge to the crown
    { x0: BRIDGE.x, z0: 0, y0: top, x1: BRIDGE.x, z1: -h, y1: 0, width: BRIDGE.w }, // the far ramp, from the crown to the far bank's edge
  ], discs: [], ceilings: [] };
}
export const FLOATINGMARKET_GROUND = createGround(floatingMarketGroundSpec());
