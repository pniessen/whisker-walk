// =============================================================================
// HAZEL HALT: THE PLAN (slice 1: the place). Every coordinate of the little
// country station: the two fence lines with their posts, the one straight
// track and its buffers, the Halt platform with its shelter and the static
// train, the office and the signal box with its steps, the timetable board,
// the level crossing, the Far End platform, the shallow pond and the sheep
// meadow with its gate: pure data and pure functions (no THREE, no clock, no
// Math.random; the scatters use seeded streams). North is -z, east is +x,
// metres. Nothing real is named: no real railway, company, route, loco number
// or station; the engine is a made-up small one. The timetable, the moving
// train, the flags and the story come in later slices.
//
//        north trees . . .   THE OFFICE        THE SIGNAL BOX
//        [footpath: Far End ---------------------------- Halt platform]
//        ~~~~~ THE POND ~~~~   [FAR END platform + bench]   [SHELTER] SPAWN
//  ===== north fence (gaps at the platform and the crossing) ====== track z=+2.4
//        [train, standing] ================================= buffer (east)
//  ===== south fence (gaps at the crossing and the meadow gate) ==============
//        THE MEADOW: the oak, the bench, seeded trees; the lane runs SW to it
// =============================================================================

import { mulberry32 } from '../rng.js';

export const RAILWAYHALT_NAME = 'Hazel Halt';
export const RAILWAYHALT_BOUNDS = Object.freeze({ minX: -40, maxX: 40, minZ: -24, maxZ: 24 }); // the spec's 80 x 48 m box
export const RAILWAYHALT_SPAWN = Object.freeze({ x: 0, z: -2 }); // on the Halt platform, looking east down the line (east of the shelter, so the camera behind her clears its roof)

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the water: the shallow pond beyond the Far End (never entered: no swimming, as in the Temple Garden) ------------------------------
export const POND = freeze({ minX: 32, maxX: 39, minZ: -14, maxZ: -8 });
export const WATERS = freeze(/** @type {{ id: string, kind: 'rect', minX: number, maxX: number, minZ: number, maxZ: number }[]} */ ([
  freeze({ id: 'pond', kind: /** @type {const} */ ('rect'), minX: POND.minX, maxX: POND.maxX, minZ: POND.minZ, maxZ: POND.maxZ }),
]));
/** True where the cat would be in the pond: inside its rect (it has no deck; the path never crosses it). */
export function inWater(/** @type {number} */ x, /** @type {number} */ z) {
  return WATERS.some((w) => x > w.minX && x < w.maxX && z > w.minZ && z < w.maxZ);
}

// ---- the landmarks (positions only; the builders draw them) ------------------------------------------------------------------------------
export const PLATFORM = freeze({ minX: -17, maxX: 13, minZ: -3.7, maxZ: -0.7, y: 0.4 }); // the Halt platform: 30 x 3 m, one step up
export const SHELTER = freeze({ x: -8, z: -3.2, w: 4, d: 1.8, yaw: 0 }); // the timber shelter with its bench, on the platform
export const OFFICE = freeze({ x: -14, z: -9, w: 4, d: 3 }); // the stationmaster's brick-and-timber office (the trolley and cases are props, later slices)
// The red-brick box (x 3..9, z -10..-6); its veranda is a 6 x 1.2 m deck along the south face at 1.8 m, reached by a stair that runs east along the veranda's line: 1.8 m up needs 5.5 m
// at the ground's 1-in-3 limit (the first plan put the stair 0.8 m long inside the box, which no cat can climb). Six treads of 0.3 m are drawn on the ramp. Its window looks down the line.
export const SIGNAL_BOX = freeze({ x: 6, z: -8, w: 6, d: 4, verandaY: 1.8, veranda: freeze({ minX: 3, maxX: 9, z: -5.4, w: 1.2 }), steps: freeze({ fromX: 14.5, toX: 9, z: -5.4, w: 1.2, rises: 6 }) });
export const BOARD = freeze({ x: 16, z: -5, yaw: Math.PI }); // the timetable board, beside the platform's east end (pictures only, no digits)
export const LEVEL_CROSSING = freeze({ x: 23, z: 2.4, lane: freeze({ from: freeze({ x: 30, z: -15 }), to: freeze({ x: 10, z: 23 }) }), barriers: freeze([freeze({ x: 25.2, z: -0.8 }), freeze({ x: 20.6, z: 5.6 })]), lamps: freeze([freeze({ x: 26.4, z: -1.6 }), freeze({ x: 19.4, z: 6.4 })]) }); // the gravel lane crosses NE to SW; the barriers are visual only (the cat is never a hazard)
export const FAR_END = freeze({ minX: 27, maxX: 37, minZ: -2.25, maxZ: 0.25, y: 0.35 }); // the Far End platform: 10 x 2.5 m with a bench
export const STOPPED_TRAIN = freeze({ z: 2.4, minX: -10, maxX: 4, cars: 4 }); // the little train, standing at the Halt in slice 1 (it moves, on the timetable, in slice 2; its row of colliders is trainColliders)
export const MEADOW = freeze({ oak: freeze({ x: 0, z: 15, s: 2.4 }), bench: freeze({ x: 5.5, z: 9 }) }); // the sheep meadow behind the south fence (look only), with its gate in that fence
export const TRACK = freeze({ z: 2.4, minX: -40, maxX: 40, buffers: freeze([freeze({ x: -39.3, z: 2.4 }), freeze({ x: 39.3, z: 2.4 })]) }); // one straight track with a buffer stop at each end

// ---- the ramps: how she gets up the deck edges (a rim of 0.3 m or more is a wall, src/ground.js): [x0, z0, x1, z1, width, y0, y1], never steeper than 1 in 3 -------------------
// The first plan had no way up onto either platform; each ramp is drawn as the one step up (its tread is the slope).
export const RAMPS = freeze(/** @type {number[][]} */ ([
  [14.5, -2, 13, -2, 2.4, 0, PLATFORM.y], // the Halt platform, east end
  [-18.5, -2, -17, -2, 2.4, 0, PLATFORM.y], // the Halt platform, west end
  [-1, -5.2, -1, -3.7, 2.4, 0, PLATFORM.y], // the Halt platform, from the north (the spawn's side)
  [32, -3.75, 32, -2.25, 2, 0, FAR_END.y], // the Far End platform, from the footpath
  [SIGNAL_BOX.steps.fromX, SIGNAL_BOX.steps.z, SIGNAL_BOX.steps.toX, SIGNAL_BOX.steps.z, SIGNAL_BOX.steps.w, 0, SIGNAL_BOX.verandaY], // the signal box stair
]).map((r) => freeze(r)));

// ---- the zones ---------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze(/** @type {{ id: string, x: number, z: number, r: number, name: string }[]} */ ([
  Z('platform', -2, -2.2, 8, 'The Platform'),
  Z('office', -14, -9, 4, 'The Office'),
  Z('signalbox', 6, -8, 5, 'The Signal Box'),
  Z('crossing', 23, 2.4, 4, 'The Crossing'),
  Z('farend', 32, -1, 6, 'The Far End'),
  Z('pond', 35.5, -11, 4.5, 'The Pond'),
  Z('meadow', 4, 14, 12, 'The Meadow'),
]));
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ----------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(2.4, [[-15, -2, 11, -2]]), // the platform walk: along the Halt platform, past the shelter
  group(2, [[12, -4, 30, -4]]), // the footpath: the way back from the Far End along the north fence, so the ride is never the only way
  group(2.4, [[30, -15, 23, 2.4], [23, 2.4, 10, 23]]), // the gravel lane: over the crossing, north-east to south-west
  group(2, [[14, 3, 14, 7], [14, 7, 4, 13], [4, 13, 2, 14.2]]), // the meadow path: through the fence gate to the bench and up to the oak (it ended at (-1, 16), right under the oak's trunk; it now stops 2.15 m short of it)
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

// ---- the fences: posts 1 m apart (radius 0.2 m) along two lines, with gaps only where a path meets them ------------------------------
// North line gaps: the Halt platform front (x -17.4 to 13.4) and the crossing lane (x 21.9 to 25.9).
// South line gaps: the meadow gate (x 12.4 to 15.6) and the crossing lane (x 20.4 to 23.6).
export const FENCES = freeze({ postR: 0.2, step: 1, lines: freeze(/** @type {{ from: [number, number], to: [number, number] }[]} */ ([
  freeze({ from: freeze([-40, 0.7]), to: freeze([-17.4, 0.7]) }), // the north line, west of the platform
  freeze({ from: freeze([13.4, 0.7]), to: freeze([21.9, 0.7]) }), // the north line, between the platform and the crossing
  freeze({ from: freeze([25.9, 0.7]), to: freeze([40, 0.7]) }), // the north line, east of the crossing
  freeze({ from: freeze([-40, 4.1]), to: freeze([12.4, 4.1]) }), // the south line, west of the gate
  freeze({ from: freeze([15.6, 4.1]), to: freeze([20.4, 4.1]) }), // the south line, between the gate and the crossing
  freeze({ from: freeze([23.6, 4.1]), to: freeze([40, 4.1]) }), // the south line, east of the crossing
])) });
/** The fence posts along every line, 1 m apart: { x, z, r } circles (the walk's colliders). */
export function fencePosts() {
  /** @type {{ x: number, z: number, r: number }[]} */ const out = [];
  for (const { from, to } of FENCES.lines) {
    const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const n = Math.max(1, Math.round(len / FENCES.step));
    for (let i = 0; i <= n; i++) {
      out.push(freeze({ x: round2(from[0] + ((to[0] - from[0]) * i) / n), z: round2(from[1] + ((to[1] - from[1]) * i) / n), r: FENCES.postR }));
    }
  }
  return out;
}

// ---- the seeded trees: a belt north of the buildings and scattered trees in the meadow -------------------------------------------------------------------
const GREENS = freeze([0x6f8f56, 0x7a9a5e, 0x678551]);
/** Where a tree may stand: inside the bounds, clear of the paths, the pond, every landmark, the fences and the spawn. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = RAILWAYHALT_BOUNDS;
  if (x < B.minX + 1.2 + r || x > B.maxX - 1.2 - r || z < B.minZ + 1.2 + r || z > B.maxZ - 1.2 - r) return false;
  if (pathGap(x, z) < 1.2 + r) return false;
  if (x > POND.minX - 1 - r && x < POND.maxX + 1 + r && z > POND.minZ - 1 - r && z < POND.maxZ + 1 + r) return false; // the pond
  if (Math.hypot(x - OFFICE.x, z - OFFICE.z) < 3.5 + r) return false;
  if (Math.hypot(x - SIGNAL_BOX.x, z - SIGNAL_BOX.z) < 4.5 + r) return false;
  if (Math.hypot(x - BOARD.x, z - BOARD.z) < 2.5 + r) return false;
  if (Math.hypot(x - MEADOW.oak.x, z - MEADOW.oak.z) < 3.5 + r) return false;
  if (Math.hypot(x - MEADOW.bench.x, z - MEADOW.bench.z) < 2 + r) return false;
  if (x > FAR_END.minX - 1.5 - r && x < FAR_END.maxX + 1.5 + r && z > FAR_END.minZ - 1.5 - r && z < FAR_END.maxZ + 1.5 + r) return false; // the Far End platform
  if (Math.hypot(x - RAILWAYHALT_SPAWN.x, z - RAILWAYHALT_SPAWN.z) < 4) return false;
  for (const b of TRACK.buffers) if (Math.hypot(x - b.x, z - b.z) < 2.5 + r) return false;
  return true;
}
function scatter(/** @type {number} */ seed, /** @type {number} */ want, /** @type {number} */ minZ, /** @type {number} */ maxZ, /** @type {number} */ sMin, /** @type {number} */ sMax) {
  const rnd = mulberry32(seed);
  /** @type {{ x: number, z: number, s: number, colour: number, yaw: number }[]} */ const out = [];
  let placed = 0, tries = 0;
  while (placed < want && tries < 500) {
    tries += 1;
    const s = sMin + rnd() * (sMax - sMin);
    const x = RAILWAYHALT_BOUNDS.minX + 1.5 + rnd() * (RAILWAYHALT_BOUNDS.maxX - RAILWAYHALT_BOUNDS.minX - 3);
    const z = minZ + rnd() * (maxZ - minZ);
    if (!room(x, z, 0.45 * s)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: GREENS[Math.floor(rnd() * GREENS.length)], yaw: round2(rnd() * Math.PI * 2) }));
    placed += 1;
  }
  return out;
}
export function northTrees() { return scatter(0x4a17, 10, -23, -12.5, 1.3, 2.0); }
export function meadowTrees() { return scatter(0xb35f2, 7, 6.5, 22.5, 1.2, 1.9); }

// ---- everything solid -----------------------------------------------------------------------------------------------------------------
/** The fence posts, the tree trunks, the oak, the office, the signal box (a circle row standing in for its footprint), the shelter's two posts and the two buffer stops, as { x, z, r } circles (the walk's colliders). The standing train's row of circles. The rails are not solid. */
export function railwayhaltColliders() {
  return [
    ...fencePosts(),
    ...northTrees().map((t) => ({ x: t.x, z: t.z, r: round2(0.4 * t.s) })),
    ...meadowTrees().map((t) => ({ x: t.x, z: t.z, r: round2(0.4 * t.s) })),
    { x: MEADOW.oak.x, z: MEADOW.oak.z, r: round2(0.42 * MEADOW.oak.s) },
    { x: OFFICE.x - 1, z: OFFICE.z, r: 1.4 }, // two circles that fill the office's 4 x 3 m footprint (r 1.2 left its front corners walk-in)
    { x: OFFICE.x + 1, z: OFFICE.z, r: 1.4 },
    { x: SIGNAL_BOX.x - 2.2, z: SIGNAL_BOX.z, r: 1.5 },
    { x: SIGNAL_BOX.x, z: SIGNAL_BOX.z, r: 1.5 },
    { x: SIGNAL_BOX.x + 2.2, z: SIGNAL_BOX.z, r: 1.5 },
    { x: SHELTER.x - 2, z: SHELTER.z, r: 0.25 },
    { x: SHELTER.x + 2, z: SHELTER.z, r: 0.25 },
    ...TRACK.buffers.map((b) => ({ x: b.x, z: b.z, r: 0.55 })),
    { x: MEADOW.bench.x, z: MEADOW.bench.z - 0.5, r: 0.45 }, // the meadow bench (1.8 m long, along z): two circles
    { x: MEADOW.bench.x, z: MEADOW.bench.z + 0.5, r: 0.45 },
    ...trainColliders(),
  ];
}
/** The standing train as a row of circles along the track (the first plan let her walk through it): seven of 1.25 m, so the body fills the track bed and the fences at its sides keep her off it. */
export function trainColliders() {
  const out = [];
  for (let x = STOPPED_TRAIN.minX + 1; x <= STOPPED_TRAIN.maxX; x += 2) out.push({ x, z: STOPPED_TRAIN.z, r: 1.25 });
  return out;
}

// ---- the look (start: a bright afternoon; soft green meadow, warm brick, gravel) ------------------------------------------------------------------------
export const LOOK = freeze({
  top: 0x8fb8de, horizon: 0xf0dfb8, // a clear afternoon sky over a warm haze
  grass: 0x8fae62, gravel: 0xb9a988, ballast: 0x9a938a, // meadow grass; the lane; the track bed
  brick: 0xa4553f, timber: 0x7a5a3a, roof: 0x4f6e5d, // the office and the signal box; the shelter
  path: 0xc0a878, water: 0x7fa3b8, // the worn paths; the pond
  rail: 0x8a8f96, engine: 0x3f7a52, coach: 0xd9b13b, // the rails; the little train (made up, no real loco)
});
export const RAILWAYHALT_POIS = freeze(/** @type {{ x: number, z: number }[]} */ ([
  [0, -2], // the spawn, on the Halt platform
  [-8, -2.6], // the shelter and its bench
  [-14, -6.8], // the stationmaster's office door (it was inside the office's walls)
  [6, -5.4], // the signal box veranda, at the top of its stair (it was inside the box's walls)
  [16, -5], // the timetable board
  [23, 2.4], // the level crossing, on the lane
  [32, -1], // the Far End platform and its bench
  [33.5, -6.5], // the pond's south bank
  [2, 14.2], // the meadow's oak, at the end of the path (it was inside the trunk)
  [4.2, 9], // the meadow's bench, on its west side (the bench was on the meadow path and its POI inside it)
].map(([x, z]) => freeze({ x, z }))));
