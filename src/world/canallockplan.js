// =============================================================================
// CANAL LOCK: THE PLAN (slice 1: the place). A quiet English-style canal on a soft grey-green morning, always a little misty:
// the canal climbs two and a half metres in one stone lock, and the towpath of packed earth climbs with it on stone steps.
// Two pounds (water y 0 west, y +2.4 east), two pairs of black-and-white gates with long balance beams, iron ladders in the
// chamber walls, a red windlass crank on the lock-side lawn, the moored boat Wren at the lower pound, the boatyard and the
// bench at the upper pound, the weir footbridge (always open: the way across that never waits), and the lock-keeper's cottage
// with its garden: pure data and pure functions (no THREE, no clock, no Math.random; the scatters use seeded streams).
// North is -z, east is +x, metres. Nothing real is named: no real canal, lock, boat, brand, place or person; the place is
// our own invention. The life (the keeper, the helper, the ducks, the heron), the story and the jobs are later slices; the
// swing bridge is slice 2 and is cut first if the budget bites (without it the place is still complete). The water is
// swimmable with a way out every 10 m and iron ladders in the chamber walls give a way up at any level: nothing can strand her.
//
//   N: the pollard willows, the hawthorn hedge and the ditch at all four edges (never a wall); a painted horizon of far fields beyond
//   ================================= THE CANAL (west low, east high; swimmable, a way out every 10 m) =================================
//        THE LOWER POUND (water y 0, x -60..-8)            THE LOCK (x -8..+7: two gate pairs, balance beams,     THE UPPER POUND (water y +2.4, x +7..60)
//        Wren moored at x -35; reeds and ducks              ladders; the windlass posts on the lawn)             the boatyard moorings and bench; the swing bridge at x +34
//                                                            the chamber 11 x 2.6 m, rise 2.4, coping y +3        (slice 2; cut first if the budget bites)
//   ~ the towpath of packed earth (2.5 m) follows the south bank at z 4; stone steps at the lock (1 in 5, about 12 m) so it climbs with the water ~
//   the weir footbridge (x -22, 1.5 m, always open)            the lock-keeper's cottage (48, 14, 9 x 6): garden, bench
//   SPAWN (-52, 28), the southwest meadow: the meadow path north to the towpath, the canal and the lock in view, north-east
//   ~ a soft grey-green morning, always a little misty; the fog line caps at 85 m ~
// =============================================================================

import { mulberry32 } from '../rng.js';

export const CANALLOCK_NAME = 'Canal Lock'; // a placeholder; the place is our own invention (no real canal, lock, boat or brand)
export const CANALLOCK_BOUNDS = Object.freeze({ minX: -60, maxX: 60, minZ: -25, maxZ: 45 });
export const CANALLOCK_SPAWN = Object.freeze({ x: -52, z: 28 }); // the southwest meadow, on the meadow path, the canal and the lock in view, north-east

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the water: two pounds and the lock -------------------------------------------------------------------------------------------------------------------------------------------------
export const POUNDS = freeze({
  lower: freeze({ minX: -60, maxX: -8, minZ: -8, maxZ: 2, waterY: 0 }), // the lower pound: 10 m wide, water y 0
  upper: freeze({ minX: 7, maxX: 60, minZ: -8, maxZ: 2, waterY: 2.4 }), // the upper pound: water y +2.4
});
export const LOCK = freeze({ minX: -8, maxX: 7, chamberL: 11, chamberW: 2.6, riseM: 2.4, copingY: 3.0, gates: freeze([freeze({ x: -8 }), freeze({ x: 7 })]), beams: true, ladders: true }); // the stone lock: two gate pairs (lower x -8, upper x +7), balance beams, iron ladders in both side walls; the gates are shut and static in slice 1
export const STAIRS = freeze({ z: 4, fromX: -8, toX: 7, runM: 12, riseM: 2.4 }); // the towpath's stone steps at the lock (1 in 5, est.): the path climbs with the water
export const TOWPATH = freeze({ z: 4, w: 2.5, minX: -58, maxX: 56 }); // the towpath of packed earth follows the south bank
export const WREN = freeze({ x: -35, z: -3 }); // the moored boat at the lower pound (a landmark; the seat and the ride are slice 2)
export const WEIR = freeze({ x: -22, w: 4 }); // the weir the footbridge crosses (est.)
export const FOOTBRIDGE = freeze({ x: -22, w: 1.5, alwaysOpen: true }); // the footbridge at the weir: always open, the way across that never waits
export const SWING_BRIDGE = freeze({ x: 34, w: 2.5, d: 10 }); // the white swing bridge (slice 2; cut first if the budget bites; without it the place is still complete)

// ---- the buildings and the posts -------------------------------------------------------------------------------------------------------------------------------------------------
export const COTTAGE = freeze({ x: 48, z: 14, w: 9, d: 6, garden: true, bench: freeze({ x: 45, z: 8 }) }); // the lock-keeper's cottage with its garden and bench (the keeper is slice 2)
export const BOATYARD = freeze({ x: 40, z: 8, bench: freeze({ x: 36, z: 7 }) }); // the boatyard moorings and bench at the upper pound (est. positions)
export const SHED = freeze({ x: 40, z: 12 }); // the shed behind the boatyard (est.)
export const WINDLASS_POSTS = freeze([[0, 6], [-8, 6], [7, 6]].map(([x, z]) => freeze({ x, z, r: 0.25 }))); // the red windlass cranks: one on the lock-side lawn, one at each gate (est. on the same lawn line)
export const EDGES = freeze({ hedge: true, ditch: true, willows: true }); // the pollard willows, the hawthorn hedge and the ditch at all four edges: never a wall; the ditch is the world's edge, not walkable water

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ----------------------------------------------------------------------------------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(2.4, [[-52, 31, -52, 4]]), // the meadow path: from the spawn north to the towpath (the spawn is 3 m inside its end, on its middle line)
  group(2.5, [[-58, 4, 56, 4]]), // the towpath: the spine, west (low) to east (high), climbing with the water at the lock
  group(2, [[48, 4, 48, 10]]), // the cottage garden path: from the towpath to the cottage's garden gate
  group(1.5, [[-22, 4, -22, -12]]), // the weir footbridge: the way across that never waits, always open
]);

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** How far (x, z) is past the nearest path's edge (negative: on a path). */
export function pathGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (const g of PATHS) {
    for (const [ax, az, bx, bz] of g.segs) {
      const t = clamp01(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
      best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) - g.w / 2);
    }
  }
  return best;
}
export const onPath = (/** @type {number} */ x, /** @type {number} */ z) => pathGap(x, z) <= 0;

/** Is (x, z) in the canal (either pound or the chamber)? The canal is swimmable with a way out every 10 m and iron ladders in the chamber walls, so the water is never a trap; the decks (the footbridge) are the dry way. */
export function inWater(/** @type {number} */ x, /** @type {number} */ z) {
  if (onPath(x, z)) return false; // the decks are the dry way
  return z >= POUNDS.lower.minZ && z <= POUNDS.lower.maxZ && x >= POUNDS.lower.minX && x <= POUNDS.upper.maxX;
}

// ---- the zones the spec names ------------------------------------------------------------------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze([
  Z('lock', 0, -3, 8, 'The Lock'),
  Z('cottage', 48, 14, 8, 'The Cottage Garden'),
  Z('wren', -35, -3, 5, "Wren's Mooring"),
  Z('footbridge', -22, -3, 5, 'The Weir Footbridge'),
]);
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the seeded willows and reeds --------------------------------------------------------------------------------------------------------------------------------------------------------------------------
const WILLOW = freeze([0x6e8f5c, 0x7c9e66, 0x5f7f50]); // the grey-green of the pollard willows
/** Where a willow may stand: inside the bounds and clear of the rim, the paths, the water, the cottage, the shed and the spawn. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = CANALLOCK_BOUNDS;
  if (x < B.minX + 2 + r || x > B.maxX - 2 - r || z < B.minZ + 2 + r || z > B.maxZ - 2 - r) return false; // the rim: the hedge and the ditch are the edge
  if (pathGap(x, z) < 1 + r) return false;
  if (inWater(x, z)) return false;
  if (Math.hypot(x - COTTAGE.x, z - COTTAGE.z) < 4 + r) return false;
  if (Math.hypot(x - SHED.x, z - SHED.z) < 3 + r) return false;
  if (Math.hypot(x - CANALLOCK_SPAWN.x, z - CANALLOCK_SPAWN.z) < 3) return false;
  return true;
}
export function willows() {
  const rnd = mulberry32(0xc4a1);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 400 && out.length < 36; i++) {
    const x = -58 + rnd() * 116, z = -23 + rnd() * 66;
    const s = 0.9 + rnd() * 0.5;
    if (!room(x, z, 0.5 * s)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: WILLOW[Math.floor(rnd() * WILLOW.length)] }));
  }
  return out;
}
export function reeds() {
  const rnd = mulberry32(0x7d2e);
  /** @type {{ x: number, z: number }[]} */
  const out = [];
  for (let i = 0; i < 300 && out.length < 30; i++) { // reeds grow along the canal's banks, at the waterline
    const x = -58 + rnd() * 116, z = -10 + rnd() * 13;
    const nearEdge = Math.abs(z - POUNDS.lower.minZ) <= 2 || Math.abs(z - POUNDS.lower.maxZ) <= 1.5;
    if (!nearEdge) continue;
    if (pathGap(x, z) < 0.5) continue; // nothing crowds the towpath
    if (x < CANALLOCK_BOUNDS.minX + 1.5 || x > CANALLOCK_BOUNDS.maxX - 1.5) continue;
    out.push(freeze({ x: round2(x), z: round2(z) }));
  }
  return out;
}

// ---- the towpath's south verge: a meadow bank with wildflowers and four field trees (the nature kit, canallockverge.js); the trees are solid (their trunks, like the willows') ----
export const VERGE = freeze({ minX: -57, maxX: -10, minZ: 5.4, maxZ: 12.5 });
export const VERGE_TREES = freeze([[-46.5, 9.2, 1.0], [-37.5, 10.4, 0.9], [-28.5, 8.9, 1.1], [-16.5, 9.8, 0.95]].map(([x, z, s]) => freeze({ x, z, s, r: round2(0.3 * s) })));
/** Where the verge's plants may grow: on the verge, off every path, out of the water and clear of the trees' trunks. */
export function inVerge(/** @type {number} */ x, /** @type {number} */ z) {
  if (x < VERGE.minX || x > VERGE.maxX || z < VERGE.minZ || z > VERGE.maxZ || inWater(x, z) || pathGap(x, z) < 0.25) return false;
  return VERGE_TREES.every((t) => Math.hypot(x - t.x, z - t.z) > t.r + 0.35);
}

/** A w x d rectangle centred on (cx, cz) as two rows of circles (r 1.2) along its long sides, one every ~2 m: a cat's centre (0.35 out) cannot reach any point of the plan, corners included. */
function footprintCircles(/** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ w, /** @type {number} */ d, r = 1.2) {
  const n = Math.ceil(w / 2);
  return [-1, 1].flatMap((s) => Array.from({ length: n }, (_, i) => ({ x: round2(cx - w / 2 + (w * (i + 0.5)) / n), z: round2(cz + s * (d / 2 - r)), r })));
}

// ---- everything solid ------------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** The cottage, the shed and the windlass posts, as { x, z, r } circles; the boats, the gates, the beams, the ladders, the bridges and the benches are not solid to bump (the gates and beams are the lock's machinery, drawn by the renderer; the bridges are decks over water), so these are the only solid structures; nothing solid stands on a path. */
export function canalLockColliders() {
  return [
    ...footprintCircles(COTTAGE.x, COTTAGE.z, COTTAGE.w, COTTAGE.d), // the cottage: two rows of small circles that hold its whole 9 x 6 m plan, corners too (the one r 3.5 circle it had left the corners and a metre of each end wall walkable)
    { x: 40, z: 12, r: 1 }, // the shed behind the boatyard
    ...WINDLASS_POSTS.map((p) => ({ x: p.x, z: p.z, r: p.r })), // the windlass posts: thin, but solid
  ];
}

// ---- the look (a soft grey-green morning, always a little misty) ------------------------------------------------------------------------------------------------------------------------------
export const LOOK = freeze({
  top: 0xb9c4bd, horizon: 0xd2d9d2, // a cool grey-green sky and mist
  water: 0x8fa39a, reed: 0x7c9e66, // the still water, the reeds
  earth: 0x9a8468, stone: 0x8f8a80, // the towpath of packed earth, the lock's stone
  gate: 0x2e2e2e, gateWhite: 0xe8e4da, // the black-and-white gates
  crank: 0xb8402c, // the red windlass crank
});
export const CANALLOCK_POIS = freeze([
  [-52, 28], // the spawn, on the meadow path
  [0, 4], // the lock and the windlass, on the towpath
  [48, 10], // the cottage's garden gate
  [-35, 4], // Wren's mooring, on the towpath
  [-22, -3], // the weir footbridge, on the bridge
  [34, 4], // the swing bridge, on the towpath
  [40, 8], // the boatyard
].map(([x, z]) => freeze({ x, z })));
