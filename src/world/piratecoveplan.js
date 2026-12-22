// =============================================================================
// PIRATE COVE: THE PLAN (slice 1: the place). A small, sheltered, sandy cove (80 x 64 m): the beach and its arrival, the sea with its 0.8 m shallows as a soft
// wall, a wrecked ship half sunk bow-north on the shallows (a driftwood ramp at its stern, a tilted plank deck with rails, a hatch with a lit rim, two masts,
// barrels), the gull stack and the lookout stack rising from the shallows on the east, the rope bridge between their tops, three shallow tide pools on the
// west beach, the old sailor's bench and the dinghy dock on the south spine, and the cliffs that wall the west and the south-east: pure data and pure
// functions (no THREE, no clock, no Math.random; the scatters use seeded streams). North is -z, east is +x, metres. Slice 1 is layout only: no life, no map,
// no story, no ride. Nothing real is named: no real place, street, person or ship; the "crew" of a later slice are gulls, and the old sailor is never seen.
// Words: the wreck is "the wrecked ship"; the bridge is "the rope bridge"; there are no weapons, no fighting and no skull flag anywhere in this plan.
//
//   z -32 ~~~~~~~~~~~~~~ open shallow sea (0.8 m or less everywhere) ~~~~~~~~~~~~~~
//          (LOOKOUT STACK (27,-25), barrel on a mast)          (GULL STACK (14,-20))
//                    \___ the rope bridge (14,-20)..(27,-25) ___/
//          ####   __,-=[ WRECKED SHIP: stern (0,0), bow (0,-28), 8 m wide ]=-,__
//          ####  /   driftwood ramp .. deck .. hatch (2.3,-10) .. two masts .. \
//          ####   ~~~~~ waterline z -18 ~~~~~   (the shallows, never a drowning screen)
//          ####   (pool 5x3)(pool 3x2)   ........ soft sand, driftwood ........
//   z  0   ####    X tide pools (west)                                  (cliffs SE)
//          ######  [SPAWN (-4,28)]  [the old sailor's bench (8,30)]  [dinghy dock (18,31)]
//   z +32  ######  ~~~ the beach spine, the south path ~~~
// =============================================================================

import { mulberry32 } from '../rng.js';
import { createGround } from '../ground.js';

export const PIRATECOVE_NAME = 'Pirate Cove';
export const PIRATECOVE_BOUNDS = Object.freeze({ minX: -40, maxX: 40, minZ: -32, maxZ: 32 });
export const PIRATECOVE_SPAWN = Object.freeze({ x: -4, z: 28 }); // on the beach spine, the whole cove in view, north

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the water: the sea, a soft wall of 0.8 m shallows; crossed only by the ship's ramp-and-deck path and the rope bridge ------------------------
export const WATERS = freeze([freeze({ id: 'sea', kind: /** @type {const} */ ('rect'), minX: -40, maxX: 40, minZ: -32, maxZ: -18 })]); // the sea: its south edge is the waterline at z -18; the tide pools are NOT water here (0.2 to 0.25 m deep, the spec says no swimming is needed, so the cat walks in them)
/** True where the cat would be in the sea: inside the sea rect. The tide pools are shallow ground props, not water. */
export function inWater(/** @type {number} */ x, /** @type {number} */ z) {
  return WATERS.some((w) => x > w.minX && x < w.maxX && z > w.minZ && z < w.maxZ);
}

// ---- the landmarks, positions only (the spec's section 2 table) ------------------------------------------------------------------------------------------------
export const SHIP = freeze({ x: 0, sternZ: 0, bowZ: -28, w: 8, len: 28, tiltDeg: 12, hatch: freeze({ x: 2.3, z: -10, r: 0.7 }), masts: freeze([freeze({ x: 2.4, z: -6, broken: true }), freeze({ x: -2.4, z: -20, broken: false })]), barrels: freeze([freeze({ x: 2.6, z: -4, r: 0.5 }), freeze({ x: -2.6, z: -8, r: 0.5 }), freeze({ x: 2.6, z: -22, r: 0.5 })]) }); // the wrecked ship: 28 m long, 8 m wide, bow north, half sunk in 0.8 m of shallows, deck tilted 10 to 14 degrees (12 here), a hatch with a bright rim (solid, no open holes), two masts (one broken, one standing), barrels
export const GULL_STACK = freeze({ x: 14, z: -20, r: 4.5, h: 3.5, top: 3.6 }); // the gull stack: 9 m across at its foot, 3.5 m high, east of the ship, a flat top 3.6 m in radius (the gulls' perch, a later slice)
export const LOOKOUT_STACK = freeze({ x: 27, z: -25, r: 4, h: 5.5, top: 3 }); // the lookout stack: 8 m across at its foot, 5.5 m high, north-east, a flat top 3 m in radius; the lookout barrel is a later slice
// (layout build: the tops are narrower than the feet so the bridge between them has 7.3 m to climb its 2 m, 1 in 3.6, under the ground's 1 in 3 cap; the old plan had 5.4 m, 1 in 2.7)
export const BRIDGE = freeze({ fromX: GULL_STACK.x, fromZ: GULL_STACK.z, toX: LOOKOUT_STACK.x, toZ: LOOKOUT_STACK.z, w: 1.4, len: Math.hypot(LOOKOUT_STACK.x - GULL_STACK.x, LOOKOUT_STACK.z - GULL_STACK.z) }); // the rope bridge: about 14 m between the two tops (13.93; the plan said 13.89), 1.4 m wide, solid-planked with rope rails both sides (the rails are collision walls; the sway is cosmetic, a later slice)
export const TIDE_POOLS = freeze([freeze({ x: -24, z: 8, w: 5, d: 3, depth: 0.25 }), freeze({ x: -31, z: 3, w: 3, d: 2, depth: 0.2 }), freeze({ x: -18, z: 4, w: 3, d: 2, depth: 0.2 })]); // the three tide pools, west: the largest 5 x 3 m and 0.25 m deep; crabs and a starfish are a later slice
export const BENCH = freeze({ x: 8, z: 30.6 }); // (30.6, not 30: at 30 its 0.55 m collider overlapped the spine's edge) the old sailor's bench on the beach (the hat on a post is a later slice; the sailor himself is never seen)
export const DINGHY_DOCK = freeze({ x: 18, z: 31, w: 3, d: 2 }); // the dinghy dock: flat and low, walkable, not solid; the dinghy ride is a later slice
export const ROWBOAT = freeze({ x: -11.6, z: 21.4, len: 3.2, w: 1.3, yaw: 0.2 }); // a beached rowing boat in view from the arrival (front left), clear of the spine and the logs: the first thing that says pirates
export const SEA_CHEST = freeze({ x: -8, z: 23.6, r: 0.55, yaw: -0.35 }); // a sea chest half sunk in the sand beside it (a prop: the story's finds stay on the bench)
/** The beached boat's four circles along its keel (turned little: the solid-prop test checks the middle of its box) and the chest's one. */
export function beachPropColliders() {
  const b = ROWBOAT, s = Math.sin(b.yaw), c = Math.cos(b.yaw);
  return [...[-1.2, -0.4, 0.4, 1.2].map((t) => ({ x: round2(b.x + t * s), z: round2(b.z + t * c), r: 0.7 })), { x: SEA_CHEST.x, z: SEA_CHEST.z, r: SEA_CHEST.r }];
}
export const CLIFFS = freeze([freeze({ id: 'west', x1: -38, z1: -14, x2: -38, z2: 26 }), freeze({ id: 'southeast', x1: 33, z1: 10, x2: 38, z2: 30 })]); // the cliffs: the walls of the cove, west and south-east; scenery and the box's own edge keep the cat in, they add no colliders here

// ---- the zones the spec names -------------------------------------------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {string} */ name) => freeze({ id, x, z, r: 0, name });
const ZONES = freeze([
  freeze({ id: 'beach', x: 0, z: 14, r: 22, name: 'The Beach' }),
  freeze({ id: 'ship', x: 0, z: -12, r: 16, name: 'The Wrecked Ship' }),
  freeze({ id: 'stacks', x: 20, z: -22, r: 14, name: 'The Two Stacks' }),
  freeze({ id: 'bridge', x: 20.5, z: -22.5, r: 8, name: 'The Rope Bridge' }),
  freeze({ id: 'pools', x: -24, z: 6, r: 10, name: 'The Tide Pools' }),
]);
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ---------------------------------------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(3, [[-36, 28, 36, 28]]), // the beach spine: the south path from west to east, past the bench and the dock
  group(3, [[0, 4, 0, -26]]), // the driftwood ramp and the ship's deck: from the beach up the ramp, along the tilted plank deck to the bow (over the water, so it must be a path)
  group(2.4, [[14, 28, 14, -14]]), // the boardwalk to the gull stack's foot: from the spine north past the ship's east side
  group(1.4, [[14, -20, 27, -25]]), // the rope bridge: between the two tops (its rails are colliders below, spaced 1 m apart)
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

// ---- the seeded driftwood: a scatter of weathered logs on the beach ----------------------------------------------------------------------------------------------
const WOODS = freeze([0x8f7a5c, 0x9a8465, 0x7d6a4e]); // the driftwood's weathered greys and browns
/** Where a log may stand: inside the bounds, clear of the paths, the sea, the ship, the pools, the bench, the dock and the spawn. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = PIRATECOVE_BOUNDS;
  if (x < B.minX + 1.5 + r || x > B.maxX - 1.5 - r || z < B.minZ + 1.5 + r || z > B.maxZ - 1.5 - r) return false;
  if (pathGap(x, z) < 1 + r) return false; // nothing crowds the paths
  if (inWater(x, z)) return false; // the sea keeps its own
  if (Math.abs(x - SHIP.x) < SHIP.w / 2 + 1 + r && z > SHIP.bowZ - 1 && z < SHIP.sternZ + 3) return false; // the ship and its ramp's foot
  if (TIDE_POOLS.some((p) => x > p.x - p.w / 2 - 1 - r && x < p.x + p.w / 2 + 1 + r && z > p.z - p.d / 2 - 1 - r && z < p.z + p.d / 2 + 1 + r)) return false; // the pools
  if (Math.hypot(x - BENCH.x, z - BENCH.z) < 2.5 + r) return false;
  if (Math.hypot(x - DINGHY_DOCK.x, z - DINGHY_DOCK.z) < 3 + r) return false;
  if (Math.hypot(x - PIRATECOVE_SPAWN.x, z - PIRATECOVE_SPAWN.z) < 3) return false;
  return true;
}
export function driftwood() {
  const rnd = mulberry32(0x517e);
  /** @type {{ x: number, z: number, r: number, colour: number, yaw: number }[]} */
  const out = [];
  for (let i = 0; i < 300 && out.length < 9; i++) {
    const x = -34 + rnd() * 62, z = -14 + rnd() * 40; // the beach, south of the waterline
    const r = 0.4 + rnd() * 0.25;
    if (!room(x, z, r)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < r + p.r + 1)) continue; // a gap between the logs
    out.push(freeze({ x: round2(x), z: round2(z), r: round2(r), colour: WOODS[Math.floor(rnd() * WOODS.length)], yaw: round2(rnd() * Math.PI * 2) }));
  }
  return out;
}

// ---- the rails: posts 1 m apart, so the gap between post faces is 0.7 m and she cannot slip between ----------------------------------------------------------------
/** The deck rails: posts along both sides of the ship's deck, 1 m apart (the rails are collision walls; the hatch keeps its lit rim, no open holes). */
export function deckRails() {
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  const sx = SHIP.w / 2 - 0.1; // 3.9: just inside the hull's edge
  for (let z = SHIP.sternZ - 0.5; z >= SHIP.bowZ + 0.5; z -= 1) {
    for (const sgn of [1, -1]) out.push(freeze({ x: round2(sgn * sx), z: round2(z), r: 0.2 }));
  }
  return out;
}
/** The rope bridge's rails: posts along both sides of the bridge, 1 m apart, from one stack top's edge to the other's. They stand 1 m off the centre line (the plan had 0.85, which left the cat a 0.6 m corridor; the ground's own edge already keeps her on the planks), so she has 0.9 m. */
export function bridgeRails() {
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  const len = BRIDGE.len;
  const ux = (BRIDGE.toX - BRIDGE.fromX) / len, uz = (BRIDGE.toZ - BRIDGE.fromZ) / len; // the unit direction along the bridge
  const nx = -uz, nz = ux; // the unit normal: the two rails stand along it
  for (let s = GULL_STACK.top + 0.4; s <= len - LOOKOUT_STACK.top - 0.4; s += 1) { // from 4 to about 10.5: between the two tops' edges
    for (const sgn of [1, -1]) out.push(freeze({ x: round2(BRIDGE.fromX + ux * s + nx * 1 * sgn), z: round2(BRIDGE.fromZ + uz * s + nz * 1 * sgn), r: 0.2 }));
  }
  return out;
}

// ---- the sea's soft wall and the cliffs: chains of solid circles, 0.8 m apart (the plan had none: the sea and the cliffs were "not solid", so she could walk out to sea and through the rock) ----
/** @param {number} x1 @param {number} z1 @param {number} x2 @param {number} z2 */
function chain(x1, z1, x2, z2) {
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 0.8));
  for (let i = 0; i <= n; i++) out.push(freeze({ x: round2(x1 + ((x2 - x1) * i) / n), z: round2(z1 + ((z2 - z1) * i) / n), r: 0.9 }));
  return out;
}
/** The shallows' soft wall along the waterline (z -18), the ship's hull gap left open: the sea is drawn beyond it and she is turned back at the sand's edge. It stops where a stack's ring begins (below). */
export function shoreChain() {
  const z = WATERS[0].maxZ - 0.9; // each circle's face stands on the waterline
  const apart = (/** @type {{ x: number, z: number }} */ c) => [GULL_STACK, LOOKOUT_STACK].every((s) => Math.hypot(c.x - s.x, c.z - s.z) >= s.top + 1.8);
  return [...chain(-39.5, z, -(SHIP.w / 2 + 0.6), z), ...chain(SHIP.w / 2 + 0.6, z, 39.5, z)].filter(apart);
}
/** The bow's rail: the deck ends 0.5 m short of the bow and the sea starts there, so a row of circles shuts the open end. */
export function bowChain() {
  return chain(-(SHIP.w / 2 + 0.3), SHIP.bowZ - 0.4, SHIP.w / 2 + 0.3, SHIP.bowZ - 0.4);
}
const segDist = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz) => {
  const t = clamp01(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
  return Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t));
};
/** The two stacks' rings: circles just outside each flat top's edge, all the way round but for the lane of the boardwalk and the lane of the bridge (1.9 m either side of their centre lines). Without them the flat map of the walk (no heights) would let her wander off a top into the sea; with the ground's rim they are belt and braces. */
export function stackRings() {
  const lanes = [[GULL_RAMP.x, GULL_RAMP.z0, GULL_STACK.x, GULL_STACK.z], [BRIDGE.fromX, BRIDGE.fromZ, BRIDGE.toX, BRIDGE.toZ]];
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  for (const s of [GULL_STACK, LOOKOUT_STACK]) {
    const R = s.top + 0.9, n = Math.ceil((2 * Math.PI * R) / 0.8);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * Math.PI, x = round2(s.x + Math.cos(a) * R), z = round2(s.z + Math.sin(a) * R);
      if (lanes.some(([ax, az, bx, bz]) => segDist(x, z, ax, az, bx, bz) < 1.9)) continue;
      out.push(freeze({ x, z, r: 0.9 }));
    }
  }
  return out;
}
/** The two cliffs' feet: a chain of circles along each cliff's line (the rock is drawn behind it), and a short cap at each end across to the box's edge so she cannot walk round behind the rock. */
export function cliffChains() {
  const [w, se] = CLIFFS, B = PIRATECOVE_BOUNDS, sl = Math.hypot(se.x2 - se.x1, se.z2 - se.z1), ux = (se.x2 - se.x1) / sl, uz = (se.z2 - se.z1) / sl;
  const wz1 = w.z1 - 9.4, wz2 = w.z2 + 4.4, sx1 = se.x1 - ux * 4.6, sz1 = se.z1 - uz * 4.6, sx2 = se.x2 + ux * 3.6, sz2 = se.z2 + uz * 3.6; // the line runs on past each end as far as the drawn rock does (piratecovecliffs.js: the stacks go on into the sea and to the box's corner)
  return [
    ...chain(w.x1 - 0.2, wz1, w.x2 - 0.2, wz2), ...chain(w.x1 - 0.2, wz1, B.minX, wz1), ...chain(w.x2 - 0.2, wz2, B.minX, wz2),
    ...chain(sx1, sz1, sx2, sz2), ...chain(sx1, sz1, B.maxX, sz1), ...chain(sx2, sz2, B.maxX, sz2),
  ];
}

// ---- everything solid ------------------------------------------------------------------------------------------------------------------------------------------------
/** Driftwood logs, the hatch, the two masts, the three barrels, the deck rails and the bridge rails, as { x, z, r } circles (the walk's colliders). The sea, the cliff edges and the dock are not solid; the stacks are solid rock (their own colliders, below). */
export function pirateCoveColliders() {
  return [
    ...driftwood().map((d) => ({ x: d.x, z: d.z, r: d.r })),
    { x: SHIP.hatch.x, z: SHIP.hatch.z, r: SHIP.hatch.r },
    ...SHIP.masts.map((m) => ({ x: m.x, z: m.z, r: 0.35 })),
    ...SHIP.barrels.map((b) => ({ x: b.x, z: b.z, r: 0.5 })),
    ...deckRails().map((r) => ({ x: r.x, z: r.z, r: r.r })),
    ...bridgeRails().map((r) => ({ x: r.x, z: r.z, r: r.r })),
    // the stacks are solid by their own height (the ground's rim is a wall from every side but the ramp and the bridge), so they have no circle: the plan's two circles stood ON the tops and ramp and made them unreachable
    { x: BENCH.x, z: BENCH.z, r: 0.55 }, // the old sailor's bench
    ...beachPropColliders(), // the beached rowing boat and the half-sunk chest
    ...shoreChain(),
    ...bowChain(),
    ...stackRings(),
    ...cliffChains(),
  ];
}

// ---- the ground the walk reads: the raised things (the ship's ramp and tilted deck, the gull stack's boardwalk, the two tops, the bridge) -------------------------------------
export const DECK_STERN_Y = 1; // the deck at the stern, level with the top of the driftwood ramp
const DECK_SLOPE = Math.tan((SHIP.tiltDeg * Math.PI) / 180); // the deck climbs 12 degrees toward the bow
/** The deck's height at z (the stern at 1 m, rising 0.21 m for every metre toward the bow). */
export const deckY = (/** @type {number} */ z) => round2(DECK_STERN_Y + (SHIP.sternZ - z) * DECK_SLOPE);
export const DECK_END_Z = SHIP.bowZ + 0.5; // the deck and its last rail post end 0.5 m short of the bow
const BRIDGE_UX = (BRIDGE.toX - BRIDGE.fromX) / BRIDGE.len, BRIDGE_UZ = (BRIDGE.toZ - BRIDGE.fromZ) / BRIDGE.len;
/** A point s metres along the bridge from the gull stack's centre. */
export const bridgeAt = (/** @type {number} */ s) => ({ x: BRIDGE.fromX + BRIDGE_UX * s, z: BRIDGE.fromZ + BRIDGE_UZ * s });
const BRIDGE_A = bridgeAt(GULL_STACK.top), BRIDGE_B = bridgeAt(BRIDGE.len - LOOKOUT_STACK.top); // from one top's edge to the other's, each at its top's own height
export const GULL_RAMP = freeze({ x: GULL_STACK.x, z0: 4, z1: GULL_STACK.z + GULL_STACK.top, w: 2.4 }); // the boardwalk climbs from the sand at z 4 to the gull top's edge
export function pirateCoveGroundSpec() {
  return {
    base: 0,
    strips: [
      { x0: SHIP.x, z0: 5, y0: 0, x1: SHIP.x, z1: SHIP.sternZ, y1: DECK_STERN_Y, width: 3 }, // the driftwood ramp
      { x0: SHIP.x, z0: SHIP.sternZ, y0: DECK_STERN_Y, x1: SHIP.x, z1: DECK_END_Z, y1: deckY(DECK_END_Z), width: SHIP.w - 0.2 }, // the tilted deck, rail to rail
      { x0: GULL_RAMP.x, z0: GULL_RAMP.z0, y0: 0, x1: GULL_RAMP.x, z1: GULL_RAMP.z1, y1: GULL_STACK.h, width: GULL_RAMP.w }, // the boardwalk up to the gull stack
      { x0: BRIDGE_A.x, z0: BRIDGE_A.z, y0: GULL_STACK.h, x1: BRIDGE_B.x, z1: BRIDGE_B.z, y1: LOOKOUT_STACK.h, width: BRIDGE.w }, // the rope bridge
    ],
    discs: [
      { x: GULL_STACK.x, z: GULL_STACK.z, r: GULL_STACK.top, y: GULL_STACK.h },
      { x: LOOKOUT_STACK.x, z: LOOKOUT_STACK.z, r: LOOKOUT_STACK.top, y: LOOKOUT_STACK.h },
    ],
    ceilings: [],
  };
}
export const PIRATECOVE_GROUND = createGround(pirateCoveGroundSpec());

// ---- the look (start: a pale cove at morning) ------------------------------------------------------------------------------------------------------------------------
export const LOOK = freeze({
  top: 0xa8c4d4, horizon: 0xe8ddc4, // a pale blue over a warm haze
  sand: 0xd4b88a, sea: 0x7fa8b8, rock: 0xb9ac96, // the soft sand, the shallow sea, the cove's rock
  wood: 0x8f7a5c, rope: 0xc9b891, // the driftwood, the bridge's rope
});
/** The points of interest: the arrival, the ramp's foot, the deck by the hatch, the boardwalk's end, the two stacks' tops, the largest tide pool, the bench and the dock. */
export const PIRATECOVE_POIS = freeze(/** @type {{ x: number, z: number }[]} */ ([
  freeze({ x: -4, z: 28 }), // the arrival, on the beach spine
  freeze({ x: 0, z: 3 }), // the ramp's foot, on the beach, under the ship's stern
  freeze({ x: 0, z: -10 }), // the ship's deck by the hatch
  freeze({ x: 14, z: -14 }), // the boardwalk's end, by the gull stack's foot
  freeze({ x: 14, z: -20 }), // the gull stack's top, in the shallows (a water point: the selfcheck skips it)
  freeze({ x: 27, z: -25 }), // the lookout stack's top, in the shallows (a water point: the selfcheck skips it)
  freeze({ x: -24, z: 8 }), // the largest tide pool, on the west beach
  freeze({ x: 8, z: 29.6 }), // the old sailor's bench (the spot in front of it: the bench itself is solid)
  freeze({ x: 18, z: 31 }), // the dinghy dock
]));
