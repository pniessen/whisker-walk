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
import { createGround } from '../ground.js';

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
export const GAP = freeze({ x: -20, z: 2, len: 2.4, note: 'the washed-out step on leg 3: a marked gap between GAP_MIN and GAP_MAX, with a ground path around it (no leap required)' });
export const PLANK_LOG = freeze({ x: -14, z: 14, len: 4, note: 'one optional balance crossing: a plank log over the side stream near leg 3 (a traversal plank; the ground under it stays what it is)' });
export const WEST_RIM = freeze({ y: 5, bench: freeze({ x: -8, z: -8 }) }); // the bridge's start: a lookout bench with the view
export const BRIDGE = freeze({ fromX: 0, toX: 14, z: -8, deck: 1.2, sag: 0.7 }); // the rope bridge: a walked deck, planks on ropes; the sway is drawn, the floor stays put
export const TEA_HOUSE = freeze({ x: 20, z: -18, r: 2.4, y: 6 }); // a single room with an awning of plain unmarked cloth (a tea house is a room, not a toy: no ceremony)
export const YAK_SHED = freeze({ x: 27, z: -12, r: 1.6, y: 6 }); // the yak shed (the calf and its mother are later slices)
export const PEN = freeze({ x: 32, z: -4, w: 8, d: 6, y: 6 }); // the grazing pen: its fence has a gate gap so she is never walled in
export const DRYING_LINE = freeze({ x: 35, z: -10.5, y: 6, note: 'plain washing on a low line: two towels, a shirt, three odd socks, wooden pegs' }); // up by the pen, behind the shed: off the coloured wool line and the way to it (play-test r2: by the firewood a newcomer carrying wool took it for the line)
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
  group(2, [[-28, 6, -26, 2], [-26, 2, -20, 2], [-20, 2, -10, 2], [-10, 2, -10, -2]]), // leg 3 east along z 2 over the marked gap (the build's fix: the first draft ran it 1.2 m from leg 2, so its landing cut leg 2 in two)
  group(1.8, [[-10, -2, -8, -8], [-8, -8, 0, -8]]), // up to the west rim and onto the bridge's west end
  group(1.8, [[0, -8, 14, -8]]), // the rope bridge itself: a walked deck from rim to rim
  // The village (the build's fix of the plan's first draft: its paths ran through the middle of the tea house and the yak shed, and a spur at z 14 led to nothing, so the trunk now passes the shed, the tea house has a spur to its door, and the plank log is a drawn prop):
  group(2, [[14, -8, 20, -8], [20, -8, 25, -8], [25, -8, 28, -4], [28, -4, 32, -4], [32, -4, 36, 4]]), // the village trunk: the bridge's east end, past the shed, in at the pen's open west side, out by its south gate, to the far lookout
  group(2, [[20, -8, 20, -15.1]]), // the spur to the tea house door (it ends 2.9 m from the house's middle)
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
  // the build's fix: the first draft let a juniper stand on the drying line (0.4 m from it), so every landmark keeps a clear ring
  for (const k of [TEA_HOUSE, YAK_SHED, FIREWOOD, DRYING_LINE, FAR_LOOKOUT, WEST_RIM.bench]) if (Math.hypot(x - k.x, z - k.z) < ('r' in k ? k.r : 0) + 3) return false;
  if (x > PEN.x - PEN.w / 2 - 1.5 && x < PEN.x + PEN.w / 2 + 1.5 && z > PEN.z - PEN.d / 2 - 1.5 && z < PEN.z + PEN.d / 2 + 1.5) return false;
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
  [-20, 2], // the marked gap on leg 3, with its ground path around it
  [-8, -8], // the west rim and the lookout bench
  [7, -8], // the rope bridge, mid-span (a walked deck)
  [20, -14.6], // the tea house door (the plan's first draft put it at the house's middle, inside its collider)
  [32, -4], // the grazing pen
  [36, 4], // the far lookout
].map(([x, z]) => freeze({ x, z }))));

// ---- the ground: strips and discs the walk reads (src/ground.js) ---------------------------------------------------------------------------------
// The plan gives every spot one height; every edge is a rim (a step of 0.3 m or more is a wall, both ways), so nothing here can drop her. PIT is the ground nobody stands on: the gorge floor
// far below the trail (a painted floor in fog, never reachable), the stream bed and the air beside the bridge. The legs climb the plan's LEGS heights by their own length (0 to 1, 1 to 3, 3 to 5 m,
// never steeper than 1 in 3), the west rim and the village are level, the bridge climbs 5 to 6 m along its deck.
export const PIT = -3;
export const SHELF = freeze({ x: -34, z: 28, r: 7, y: 0 }); // the foot shelf: the flat the walk starts on
export const WEST_RIM_LANDING = freeze({ x: -6, z: -8, r: 3.4, y: 5 }); // the west rim: the bench's landing at the bridge's start
export const VILLAGE_FLAT = freeze({ x0: 15, z0: -12, x1: 38, z1: -12, width: 22, y: 6 }); // the village shelf: tea house, shed, drying line, firewood and the pen's west half
export const FAR_LOOKOUT_DISC = freeze({ x: FAR_LOOKOUT.x, z: FAR_LOOKOUT.z, r: 2.5, y: 6 });
/** Where the strays may stand (keepOut.onlyOn): the foot shelf's middle and the village flat, never the pit floor below the hairpins (play-test 2026-12-23: cats roaming the basin were taken for the hello errand and pulled newcomers off the climb to Tufty). */
export const STRAY_STAND_ON = freeze([freeze({ minX: SHELF.x - 4.5, maxX: SHELF.x + 4.5, minZ: SHELF.z - 4.5, maxZ: SHELF.z + 4.5 }), freeze({ minX: VILLAGE_FLAT.x0 + 1, maxX: VILLAGE_FLAT.x1 - 1, minZ: VILLAGE_FLAT.z0 - VILLAGE_FLAT.width / 2 + 1, maxZ: VILLAGE_FLAT.z0 + VILLAGE_FLAT.width / 2 - 1 })]);
export const CORNER_FILL = freeze({ x0: -23.5, z0: 7.9, y0: 2.43, x1: -25.2, z1: 2.8, y1: 3.4, width: 3 }); // the hairpin's inside corner filled, its end on leg 3 itself (play-test r2e: a cat stood on a sliver at -25,3.9 with leg 3 a 0.4 m step above) (play-test r2: a cat cutting from leg 2 to leg 3 met a notch of gorge there): its ends sit at the legs' own heights, a 1-in-7 slope
const RUNS = freeze([
  freeze({ groups: [0, 1], y0: 0, y1: LEGS[0].y }), freeze({ groups: [2], y0: LEGS[0].y, y1: LEGS[1].y }), freeze({ groups: [3], y0: LEGS[1].y, y1: LEGS[2].y }),
  freeze({ groups: [4], y0: LEGS[2].y, y1: WEST_RIM.y }), freeze({ groups: [5], y0: WEST_RIM.y, y1: 6 }), freeze({ groups: [6, 7], y0: 6, y1: 6 }),
]);
/** Every path segment as a strip of ground, { x0, z0, y0, x1, z1, y1, width }: a run's height climbs evenly with the length walked along it. */
/** The necks between two landings of one hairpin whose rings all but touch (4 m apart, the strip narrower than they are): filled their full width, so no notch of gorge is left either side for a cat cutting the turn to be caught on (play-test r2: two of three newcomers stood stuck at those lips, at -8.9,0.2 and -6.9,14.2). Strips at the legs' own heights. */
export function neckFills() {
  const L = landings(), at = (/** @type {number} */ x, /** @type {number} */ z) => L.find((d) => d.x === x && d.z === z);
  return trailStrips().flatMap((k) => { const a = at(k.x0, k.z0), b = at(k.x1, k.z1), len = Math.hypot(k.x1 - k.x0, k.z1 - k.z0); return a && b && len > 3 && len <= a.r + b.r - 0.1 && k.y1 < VILLAGE_FLAT.y ? [freeze({ ...k, width: round2(2 * Math.min(a.r, b.r)) })] : []; });
}
export const CORNER_FILL_EAST = freeze({ x0: -14.5, z0: 1.5, y0: 4.3, x1: -10.3, z1: -1.2, y1: 5, width: 3 }); // the third bend's inside corner filled (play-test r2e: cats turning north off leg 3 at x -12 met gorge and a rim stone there): ends at the legs' heights, a 1-in-8 slope
/** Every filled corner and neck: the corner fills and neckFills(). */
export const bendFills = () => [CORNER_FILL, CORNER_FILL_EAST, ...neckFills()];
export function trailStrips() {
  /** @type {{ x0: number, z0: number, y0: number, x1: number, z1: number, y1: number, width: number }[]} */
  const out = [];
  for (const run of RUNS) {
    const segs = run.groups.flatMap((gi) => PATHS[gi].segs.map((s) => ({ s, w: PATHS[gi].w })));
    const total = segs.reduce((m, { s }) => m + Math.hypot(s[2] - s[0], s[3] - s[1]), 0);
    let at = 0;
    for (const { s, w } of segs) {
      const len = Math.hypot(s[2] - s[0], s[3] - s[1]);
      const ya = run.y0 + ((run.y1 - run.y0) * at) / total, yb = run.y0 + ((run.y1 - run.y0) * (at + len)) / total;
      out.push({ x0: s[0], z0: s[1], y0: round2(ya), x1: s[2], z1: s[3], y1: round2(yb), width: w });
      at += len;
    }
  }
  return out;
}
/** The hairpin landings: a round flat wider than the trail at every bend and junction (at least 1.5 m wide each side of the middle), at the height the strips meet there. */
export function landings() {
  const strips = trailStrips();
  /** @type {Map<string, { x: number, z: number, y: number, w: number, dirs: number[] }>} */
  const at = new Map();
  for (const k of strips) {
    const ang = Math.atan2(k.z1 - k.z0, k.x1 - k.x0);
    for (const [x, z, y, a] of [[k.x0, k.z0, k.y0, ang], [k.x1, k.z1, k.y1, ang + Math.PI]]) {
      const key = x + ',' + z, e = at.get(key) ?? { x, z, y, w: 0, dirs: [] };
      e.w = Math.max(e.w, k.width); e.dirs.push(a); at.set(key, e);
    }
  }
  const turn = (/** @type {number} */ a, /** @type {number} */ b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  return [...at.values()].filter((e) => e.dirs.length > 1 && e.dirs.some((a) => e.dirs.some((b) => turn(a, b) < Math.PI - 0.17 && turn(a, b) > 0.17))).map((e) => freeze({ x: e.x, z: e.z, r: round2(e.w / 2 + 1.1), y: e.y })); // (play-test 2026-12-23: a wide worn landing at every turn, so the way on reads plainly)
}
export function himalayantrailGroundSpec() {
  const V = VILLAGE_FLAT;
  return {
    base: PIT,
    strips: [...trailStrips().map((k) => ({ ...k })), { x0: V.x0, z0: V.z0, x1: V.x1, z1: V.z1, width: V.width, y: V.y }, ...bendFills().map((k) => ({ ...k }))],
    discs: [{ ...SHELF }, { ...WEST_RIM_LANDING }, { ...FAR_LOOKOUT_DISC }, ...landings().map((d) => ({ ...d }))],
  };
}
export const createHimalayantrailGround = () => createGround(himalayantrailGroundSpec());
export const HIMALAYANTRAIL_GROUND = createHimalayantrailGround(); // the one the walk and the stage read

// ---- the pen's fence: posts round three sides (the west side is the open gate, where the trunk comes in; the south has the trunk's gap) -----------------------------------------------
/** Fence posts as { x, z }: 1 m apart along the north, east and south sides of the pen, none within 1.4 m of where the trunk crosses the south side. */
export function penPosts() {
  const x0 = PEN.x - PEN.w / 2, x1 = PEN.x + PEN.w / 2, z0 = PEN.z - PEN.d / 2, z1 = PEN.z + PEN.d / 2;
  const gateX = 32 + ((z1 + 4) / 8) * 4; // where the trunk's last segment (32,-4 to 36,4) crosses the south side
  /** @type {{ x: number, z: number }[]} */
  const out = [];
  for (let x = x0; x <= x1 + 1e-9; x += 1) { out.push({ x, z: z0 }); if (Math.abs(x - gateX) >= 1.4) out.push({ x, z: z1 }); }
  for (let z = z0 + 1; z < z1 - 0.5; z += 1) out.push({ x: x1, z });
  return out.map((p) => freeze({ x: round2(p.x), z: round2(p.z) }));
}
export const BENCH = freeze({ x: -8, z: -9.7, r: 0.7 }); // the lookout bench, a step north of the plan's spot at the path's turn, so the rim's view has a seat that is not on the trail

export const DRYING_POSTS = freeze([freeze({ x: DRYING_LINE.x - 1.6, z: DRYING_LINE.z }), freeze({ x: DRYING_LINE.x + 1.6, z: DRYING_LINE.z })]); // the line's two posts
/** What the builder draws that she cannot walk through: the pen's fence posts, the lookout bench and the drying line's posts, as { x, z, r } circles (on top of himalayantrailColliders()). */
export function propColliders() {
  return [...penPosts().map((p) => ({ x: p.x, z: p.z, r: 0.2 })), { x: BENCH.x, z: BENCH.z, r: BENCH.r }, ...DRYING_POSTS.map((p) => ({ x: p.x, z: p.z, r: 0.15 }))];
}

// ---- the proof: where can she walk? ------------------------------------------------------------------------------------------------------------
const CAT_R = 0.35; // src/player.js CAT_RADIUS (copied: this file imports no player code)
/** @typedef {{ x: number, z: number, r: number }} Circle */
/** The cells a cat WALKING can stand on from `spawn`: 0.25 m grid, eight neighbours, each step asked of the ground's own canStep and of the colliders. [{ x, z, y }]. */
export function walkFlood({ colliders = /** @type {Circle[]} */ ([...himalayantrailColliders(), ...propColliders()]), ground = HIMALAYANTRAIL_GROUND, step = 0.25 } = {}) {
  const B = HIMALAYANTRAIL_BOUNDS;
  const nx = Math.round((B.maxX - B.minX) / step) + 1, nz = Math.round((B.maxZ - B.minZ) / step) + 1;
  const seen = new Uint8Array(nx * nz);
  const at = (/** @type {number} */ i, /** @type {number} */ j) => [B.minX + i * step, B.minZ + j * step];
  const ok = (/** @type {number} */ i, /** @type {number} */ j) => { const [x, z] = at(i, j); return colliders.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + CAT_R); };
  const si = Math.round((HIMALAYANTRAIL_SPAWN.x - B.minX) / step), sj = Math.round((HIMALAYANTRAIL_SPAWN.z - B.minZ) / step);
  if (!ok(si, sj)) return [];
  const stack = [[si, sj]];
  seen[si * nz + sj] = 1;
  /** @type {{ x: number, z: number, y: number }[]} */ const out = [];
  while (stack.length) {
    const [i, j] = /** @type {number[]} */ (stack.pop());
    const [x, z] = at(i, j);
    out.push({ x, z, y: ground.y(x, z) });
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const p = i + di, q = j + dj;
      if (p < 0 || q < 0 || p >= nx || q >= nz || seen[p * nz + q] || !ok(p, q)) continue;
      const [x2, z2] = at(p, q);
      if (!ground.canStep(x, z, x2, z2)) continue;
      seen[p * nz + q] = 1;
      stack.push([p, q]);
    }
  }
  return out;
}
