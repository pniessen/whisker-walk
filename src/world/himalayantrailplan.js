// =============================================================================
// THE HIMALAYAN TRAIL: THE PLAN (slice 1: the place). A dry, high mountain
// trail in four switchback legs from a flat foot shelf up to a village at 6 m:
// the gateway at the foot, three ramped legs with hairpin landings, the west
// rim with its lookout bench, the rope bridge across (a walked deck about 14 m,
// never a balance walk), and the east rim's village: a tea house, the yak shed
// and grazing pen, a drying line, firewood and a far lookout. Pure data and
// pure functions (no THREE, no clock, no Math.random; the scatters use seeded
// streams). North is -z, east is +x, metres, and the box runs x -42..42,
// z -36..36 (about 84 x 72 m) as the spec's layout gives it. Respect rules
// (the spec's binding section): no prayer flags, no sacred objects, no
// stupas or monastery, no people in this slice, far ridges are unnamed flat
// cards, plain unmarked cloth only. Every rim is a wall: nothing falls off.
// The calf, the bridge sway and the jobs come in later slices.
//
//   z=-36 . . . far ridge cards in fog (unnamed, never a target) . . .
//   THE VILLAGE (east rim, 6 m): TEA HOUSE (20,-18), YAK SHED (27,-12),
//        GRAZING PEN (32,-4), DRYING LINE, firewood, FAR LOOKOUT (36,4)
//   THE ROPE BRIDGE (0..14, -8): a walked deck, planks on ropes
//   WEST RIM (5 m): the lookout bench at (-8,-8)
//   leg 3 (3..5 m) with the marked 2.4 m gap and the plank-log shortcut
//   leg 2 (1..3 m), leg 1 (0..1 m): the hairpin switchbacks west
//   z=36  THE FOOT SHELF: GATEWAY (-34,28) and the spawn; the way back to the map
// =============================================================================

import { mulberry32 } from '../rng.js';

export const HIMALAYANTRAIL_NAME = 'The Himalayan Trail';
export const HIMALAYANTRAIL_BOUNDS = Object.freeze({ minX: -42, maxX: 42, minZ: -36, maxZ: 36 }); // the spec's about 84 x 72 m
export const HIMALAYANTRAIL_SPAWN = Object.freeze({ x: -34, z: 28 }); // on the foot shelf at the gateway, on the first leg

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the landmarks (positions only; the builders draw them; every height is ground-strip data) --------------------------------------------
export const GATEWAY = freeze({ x: -34, z: 28, y: 0 }); // the flat shelf at the foot: a gateway back to the map, not a building
export const LEGS = freeze(/** @type {{ id: string, y: number, note: string }[]} */ ([
  freeze({ id: 'leg1', y: 1, note: 'the first switchback leg: ramped walked ground, hairpin landings at least 1.5 m wide, rim walls on the outer edge' }),
  freeze({ id: 'leg2', y: 3, note: 'the second leg, the same rule' }),
  freeze({ id: 'leg3', y: 5, note: 'the third leg, with the marked gap (GAP 2.4 m) and a ground path around it for anyone who would rather not' }),
]));
export const GAP = freeze({ x: -20, z: 8, len: 2.4, note: 'the washed-out step on leg 3: a marked gap between GAP_MIN and GAP_MAX, with a ground path around it (no leap required)' });
export const PLANK_LOG = freeze({ x: -14, z: 14, len: 4, note: 'one optional balance crossing: a plank log over the side stream near leg 3 (a traversal plank; the ground under it stays what it is)' });
export const WEST_RIM = freeze({ y: 5, bench: freeze({ x: -8, z: -8 }) }); // the bridge's start: a lookout bench with the view
export const BRIDGE = freeze({ fromX: 0, toX: 14, z: -8, deck: 1.2, sag: 0.7 }); // the rope bridge: a walked deck, planks on ropes; the sway is drawn, the floor stays put
export const TEA_HOUSE = freeze({ x: 20, z: -18, r: 2.4, y: 6 }); // a single room with an awning of plain unmarked cloth (a tea house is a room, not a toy: no ceremony)
export const YAK_SHED = freeze({ x: 27, z: -12, r: 1.6, y: 6 }); // the yak shed (the calf and its mother are later slices)
export const PEN = freeze({ x: 32, z: -4, w: 8, d: 6, y: 6 }); // the grazing pen: its fence has a gate gap so she is never walled in
export const DRYING_LINE = freeze({ x: 24, z: -20, y: 6, note: 'a drying line with plain coloured cloth, mixed colours, no fixed order and no print: bunting, never a prayer flag' });
export const FIREWOOD = freeze({ x: 28, z: -18, y: 6, r: 0.6 }); // a stack of firewood by the tea house
export const FAR_LOOKOUT = freeze({ x: 36, z: 4, y: 6, note: 'the village far lookout; the far ridges are flat cards in fog, unnamed and never a job target' });

// ---- the water: the side stream under the plank log (shallow, crossed by the plank; never swum) ----------------------------------------
export const STREAM = freeze({ minX: -16, maxX: -12, minZ: 6, maxZ: 22 }); // the side stream near leg 3: ankle-deep wading ground, crossed by the plank log (a deck)
export const WATERS = freeze(/** @type {readonly { id: string, kind: 'rect', minX: number, maxX: number, minZ: number, maxZ: number, decks: readonly { minX: number, maxX: number, minZ: number, maxZ: number }[] }[]} */ ([
  freeze({ id: 'stream', kind: /** @type {const} */ ('rect'), minX: STREAM.minX, maxX: STREAM.maxX, minZ: STREAM.minZ, maxZ: STREAM.maxZ, decks: freeze([]) }),
]));
/** True where the cat would be in the stream: inside the shallow bed. The plank log crosses it as an optional balance plank above the bed (the ground under it stays what it is), so no path needs to cover the water. */
export function inWater(/** @type {number} */ x, /** @type {number} */ z) {
  return WATERS.some((w) => x > w.minX && x < w.maxX && z > w.minZ && z < w.maxZ);
}

// ---- the zones ---------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze(/** @type {{ id: string, x: number, z: number, r: number, name: string }[]} */ ([
  Z('foot', -34, 28, 8, 'The Foot Shelf'),
  Z('switchbacks', -20, 14, 16, 'The Switchbacks'),
  Z('westrim', -8, -8, 6, 'The West Rim'),
  Z('bridge', 7, -8, 9, 'The Rope Bridge'),
  Z('village', 28, -10, 10, 'The Village'),
]));
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ----------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(2, [[-34, 28, -30, 22], [-30, 22, -30, 20]]), // leg 1, the first ramped switchback from the shelf
  group(2, [[-30, 20, -8, 16], [-8, 16, -8, 12]]), // leg 1 on east to the hairpin landing
  group(2, [[-8, 12, -28, 8], [-28, 8, -28, 6]]), // leg 2, ramped back west
  group(2, [[-28, 6, -22, 8], [-22, 8, -18, 8], [-18, 8, -10, 2], [-10, 2, -10, -2]]), // leg 3 east, around the marked gap (its ground path keeps the crossing on dry ground)
  group(1.8, [[-10, -2, -8, -8], [-8, -8, 0, -8]]), // up to the west rim and onto the bridge's west end
  group(1.8, [[0, -8, 14, -8]]), // the rope bridge itself: a walked deck from rim to rim
  group(2, [[14, -8, 20, -8], [20, -8, 20, -18], [20, -18, 27, -12], [27, -12, 32, -4], [32, -4, 36, 4]]), // the village spread: tea house, shed, pen and far lookout
  group(2, [[-16, 14, -12, 14]]), // the way to the plank log's crossing at the side stream (optional; the ground path around it stays open)
]);

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** How far (x, z) is past the nearest path's edge (negative: on a path). */
export function pathGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (const g of PATHS) {
    for (const [ax, az, bx, bz] of g.segs) {
      const len = (bx - ax) ** 2 + (bz - az) ** 2;
      if (len === 0) continue; // no zero-length path segments
      const t = clamp01(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / len);
      best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) - g.w / 2);
    }
  }
  return best;
}
export const onPath = (/** @type {number} */ x, /** @type {number} */ z) => pathGap(x, z) <= 0;

// ---- the seeded scatters: juniper dots on the dry slopes, clear of every path, the stream and the landmarks ---------------------------
/** Where a juniper may stand: on the slopes inside the box, clear of the paths (with a margin) and the stream. */
function juniperRoom(/** @type {number} */ x, /** @type {number} */ z) {
  const B = HIMALAYANTRAIL_BOUNDS;
  if (x < B.minX + 2 || x > B.maxX - 2 || z < B.minZ + 2 || z > B.maxZ - 2) return false;
  if (pathGap(x, z) < 1.6) return false;
  if (x > STREAM.minX - 1.5 && x < STREAM.maxX + 1.5 && z > STREAM.minZ - 1.5 && z < STREAM.maxZ + 1.5) return false;
  if (x > -2 && z > -14) return false; // the bridge and the village stay bare
  if (Math.hypot(x - HIMALAYANTRAIL_SPAWN.x, z - HIMALAYANTRAIL_SPAWN.z) < 3) return false;
  return true;
}
export function junipersScatter() {
  const rnd = mulberry32(0x51a1);
  /** @type {{ x: number, z: number, s: number, yaw: number }[]} */
  const out = [];
  let tries = 0;
  while (out.length < 10 && tries < 600) {
    tries += 1;
    const x = -40 + rnd() * 80;
    const z = -34 + rnd() * 68;
    if (!juniperRoom(x, z)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(0.6 + rnd() * 0.6), yaw: round2(rnd() * Math.PI * 2) })); // dark juniper green, small and hardy
  }
  return out;
}

// ---- everything solid ---------------------------------------------------------------------------------------------------------------
/** The tea house, the yak shed and the firewood stack as { x, z, r } circles (the walk's colliders). The rims, the rim walls and the pen fence are drawn by the builder (the pen's fence has its gate gap as data); the bridge is a deck over ground; the stream is shallow water under the plank. */
export function himalayantrailColliders() {
  return [
    { x: TEA_HOUSE.x, z: TEA_HOUSE.z, r: TEA_HOUSE.r },
    { x: YAK_SHED.x, z: YAK_SHED.z, r: YAK_SHED.r },
    { x: FIREWOOD.x, z: FIREWOOD.z, r: FIREWOOD.r },
    ...junipersScatter().map((k) => ({ x: k.x, z: k.z, r: round2(0.3 * k.s) })),
  ];
}

// ---- the look (start: rust and dun rock, dark juniper green, a deep clear sky) -----------------------------------------------------------------------------------------
export const LOOK = freeze({
  top: 0x2e4a8a, horizon: 0xd8dce8, // a deep cobalt to pale: clear thin air, long fog distance
  rock: 0xa87a5a, ground: 0xb8926a, path: 0xc4a884, // the rust and dun rock; the dry slopes; the worn trail
  timber: 0x7a5f44, cloth: 0xc8503c, juniper: 0x4a6a4e, // the tea house's timbers; the plain unmarked awning cloth; the junipers
  water: 0x8aa8a0, ridge: 0x9aa4b8, snow: 0xf0f2f4, // the shallow stream; the far ridge cards; their white caps (far only)
});
export const HIMALAYANTRAIL_POIS = freeze(/** @type {{ x: number, z: number }[]} */ ([
  [-34, 28], // the spawn, at the gateway
  [-20, 8], // the marked gap on leg 3, with its ground path around it
  [-8, -8], // the west rim and the lookout bench
  [7, -8], // the rope bridge, mid-span (a walked deck)
  [20, -18], // the tea house
  [32, -4], // the grazing pen
  [36, 4], // the far lookout
].map(([x, z]) => freeze({ x, z }))));
