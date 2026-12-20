// =============================================================================
// THE REDWOOD HOLLOW: THE PLAN (slice 1: the place). A grove of giant redwoods
// on a fern-carpeted floor under a bright, soft fog that rises and falls (a
// later slice): the trail from the creek landing past the Big Trees (five
// giant trunks, each ringed by its own path), the slug meadow where the trail
// forks, the footbridge over the shallow creek, the four fallen logs (two
// hollow to walk through, two to walk along), the side path back to the door
// tree and the ranger's cabin in its clearing: pure data and pure functions
// (no THREE, no clock, no Math.random; the scatters use seeded streams). North
// is -z, east is +x, metres. Nothing is named for a real place; the cabin is a
// shell with an empty lantern hook (the lantern and the story are later
// slices). No nocturnal animals and no scary things anywhere in the plan.
//
//        the CABIN (5 x 4, porch)  [NE clearing]
//        walk-along logs (flat tops, a ramp of roots up to them)
//        hollow logs (walk through, open at both ends)
//        ===== CREEK (2 m, ankle deep) =====[FOOTBRIDGE plank deck]=====
//        THE SLUG MEADOW (the trail forks here)
//        THE BIG TREES: five giant trunks, each ringed by a path
//        CREEK LANDING (the trail starts here) ...... SPAWN
//        the side path runs back to the DOOR TREE south-west of the meadow
// =============================================================================

import { mulberry32 } from '../rng.js';

export const REDWOODFOG_NAME = 'The Redwood Hollow';
export const REDWOODFOG_BOUNDS = Object.freeze({ minX: -50, maxX: 50, minZ: -40, maxZ: 40 }); // the spec's ~100 x 80 m box
export const REDWOODFOG_SPAWN = Object.freeze({ x: -42, z: 34 }); // at the creek landing in the south-west, on the trail, looking north-east up the grove

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the water: the shallow creek (ankle deep, no swimming; crossed only by the footbridge) --------------------------------------------
export const DECKS = freeze({ footbridge: freeze({ minX: 3.4, maxX: 5.0, minZ: -16.5, maxZ: -8.5 }) }); // the plank deck: 1.6 m wide over the creek
export const CREEK = freeze({ pts: freeze(/** @type {[number, number][]} */ ([[-50, 26], [-34, 18], [-18, 8], [4.2, -12.5], [24, -20], [46, -30]])), w: 2 }); // a shallow creek from the west edge to the south-east
/** The unit vector perpendicular to the segment from a to b. */
function segPerp(/** @type {[number, number]} */ a, /** @type {[number, number]} */ b) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return { px: -(b[1] - a[1]) / len, pz: (b[0] - a[0]) / len };
}
/** How close (x, z) is to the creek's middle line, and the half width there (negative: on the water). */
function creekDist(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (let i = 0; i + 1 < CREEK.pts.length; i++) {
    const [ax, az] = CREEK.pts[i], [bx, bz] = CREEK.pts[i + 1];
    const len = (bx - ax) ** 2 + (bz - az) ** 2;
    if (len === 0) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / len));
    best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) - CREEK.w / 2);
  }
  return best;
}
/** True where the cat would be in the creek: within the shallow band beside the middle line, but not on the footbridge's deck. */
export function inWater(/** @type {number} */ x, /** @type {number} */ z) {
  if (creekDist(x, z) >= 0) return false;
  const d = DECKS.footbridge;
  return !(x > d.minX && x < d.maxX && z > d.minZ && z < d.maxZ);
}

// ---- the landmarks (positions only; the builders draw them) ------------------------------------------------------------------------------
export const LANDING = freeze({ x: -42, z: 34, mapPost: freeze({ x: -38.6, z: 30.6 }) }); // the creek landing: a flat spot with a post holding a faded picture map (no words)
export const BIG_TREES = freeze({ spots: freeze(/** @type {{ x: number, z: number, s: number }[]} */ ([
  { x: -30, z: 22, s: 2.4 }, // the five giant trunks (s is the base radius in metres; the spec's 4 to 6 m across)
  { x: -14, z: 16, s: 3.0 },
  { x: -10, z: 4, s: 2.2 },
  { x: -22, z: 12, s: 2.8 },
  { x: 2, z: 12, s: 2.2 },
])) });
export const SLUG_MEADOW = freeze({ x: -8, z: -14, r: 7 }); // the trail forks here, over ferns; the slug trail is later-slice life
export const LOGS = freeze(/** @type {{ id: string, hollow: boolean, from: [number, number], to: [number, number], r: number }[]} */ ([
  freeze({ id: 'hollowA', hollow: true, from: [10, -25], to: [10, -39], r: 1.2 }), // 2.4 m across, about 14 m long, open at both ends, floor 1 m wide
  freeze({ id: 'hollowB', hollow: true, from: [24, -20], to: [34, -28], r: 1.2 }), // the second walk-through log
  freeze({ id: 'walkA', hollow: false, from: [14, -30], to: [28, -30], r: 0.8 }), // walk-along: a flat top about 1.2 m wide, a ramp of roots up to it
  freeze({ id: 'walkB', hollow: false, from: [30, -32], to: [44, -32], r: 0.8 }), // the second walk-along log; its branch-stub rail is draw data
]));
export const LOG_RAMP = freeze({ from: freeze({ x: 12.6, z: -29.4 }), to: freeze({ x: 14, z: -30 }), rise: 1.2 }); // the ramp of roots up to walkA's flat top
export const DOOR_TREE = freeze({ x: -16, z: -20, s: 2.4, door: freeze({ yaw: Math.PI }) }); // the one tree with a door (the reveal is a later slice; the trunk stands here)
export const CABIN = freeze({ x: 38, z: -30, w: 5, d: 4, porch: freeze({ x: 35, z: -29, w: 1.6, d: 2.4 }), lanternHook: freeze({ x: 35.8, z: -29.2 }), walls: freeze([freeze({ x: 36.6, z: -30, r: 1.2 }), freeze({ x: 39.4, z: -30, r: 1.2 })]) }); // the ranger's cabin: a shell, an empty hook, no interior, no ranger
export const STUMPS = freeze(/** @type {{ x: number, z: number, r: number }[]} */ ([
  freeze({ x: -34, z: 6, r: 0.9 }), // old stumps on the fern floor (allowed props)
  freeze({ x: 16, z: -8, r: 1.0 }),
]));

// ---- the zones ---------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze(/** @type {{ id: string, x: number, z: number, r: number, name: string }[]} */ ([
  Z('landing', -40, 32, 8, 'The Creek Landing'),
  Z('bigtrees', -14, 14, 20, 'The Big Trees'),
  Z('meadow', -8, -14, 8, 'The Slug Meadow'),
  Z('bridge', 4.2, -12.5, 6, 'The Footbridge'),
  Z('logs', 22, -28, 16, 'The Fallen Logs'),
  Z('doortree', -16, -20, 5, 'The Door Tree'),
  Z('cabin', 37, -30, 7, 'The Ranger Cabin'),
]));
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ----------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
const TRAIL = freeze(/** @type {[number, number][]} */ ([[-42, 34], [-34, 30], [-24, 26], [-14, 20], [-6, 12], [-2, 2], [-2, -8]])); // the trail from the landing to the meadow
/** The nearest point on a polyline to (x, z), with its distance. */
function nearestOn(/** @type {readonly (readonly number[])[]} */ pts, /** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity, bx = pts[0][0], bz = pts[0][1];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i], [cx, cz] = pts[i + 1];
    const len = (cx - ax) ** 2 + (cz - az) ** 2;
    if (len === 0) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * (cx - ax) + (z - az) * (cz - az)) / len));
    const d = Math.hypot(x - (ax + (cx - ax) * t), z - (az + (cz - az) * t));
    if (d < best) { best = d; bx = ax + (cx - ax) * t; bz = az + (cz - az) * t; }
  }
  return { x: bx, z: bz, d: best };
}
/** The eight-sided ring path around one Big Tree: a vertex faces the nearest trail point, and a short spur joins them when the trail runs outside the ring. */
function ringFor(/** @type {{ x: number, z: number, s: number }} */ t) {
  const r = t.s + 1.8;
  const n = nearestOn(TRAIL, t.x, t.z);
  const a = Math.atan2(n.z - t.z, n.x - t.x);
  /** @type {number[][]} */ const segs = [];
  for (let k = 0; k < 8; k++) {
    const a0 = a + (k * Math.PI) / 4, a1 = a + ((k + 1) * Math.PI) / 4;
    segs.push([round2(t.x + Math.cos(a0) * r), round2(t.z + Math.sin(a0) * r), round2(t.x + Math.cos(a1) * r), round2(t.z + Math.sin(a1) * r)]);
  }
  if (n.d > r + 0.5) segs.push([round2(t.x + Math.cos(a) * r), round2(t.z + Math.sin(a) * r), round2(n.x), round2(n.z)]); // the joining spur
  return group(1.6, segs);
}
export const PATHS = freeze([
  group(2.4, TRAIL.slice(0, -1).map((p, i) => [p[0], p[1], TRAIL[i + 1][0], TRAIL[i + 1][1]])), // the trail: from the landing to the meadow
  group(2, [[-2, -8, -9, -13], [-9, -13, -14, -16]]), // the meadow's west fork, round its fern side
  group(2, [[4.2, -8.5, 4.2, -16.5]]), // the footbridge: over the creek's plank deck
  group(2, [[4.2, -16.5, 12, -21], [12, -21, 20, -24], [20, -24, 30, -27], [30, -27, 35, -29]]), // the trail on past the bridge to the cabin's porch
  group(1.6, [[10, -19.8, 10, -24.3]]), // the spur: down to the first hollow log's north opening
  group(1.6, [[24, -25.2, 24, -20.8]]), // the spur: up to the second hollow log's north-west opening
  group(1.6, [[14, -21.6, 14, -29.3]]), // the spur: down to the first walk-along log's ramp end
  group(1.6, [[30, -27, 30, -31.3]]), // the spur: down to the second walk-along log
  group(1.6, [[-9, -13, -13.9, -17.9]]), // the side path: back to the door tree
  ...BIG_TREES.spots.map(ringFor), // the Big Trees' ring paths, each with its joining spur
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

// ---- the seeded fern tufts and far cards: scattered over the grove floor and the fog band ------------------------------------------------------------------
const GREENS = freeze([0x5f7a4a, 0x6a8a52, 0x54704a]); // fern and sorrel tints
/** Where a fern tuft may stand: inside the bounds, clear of the paths, the creek band, every trunk, the logs, the stumps, the cabin and the spawn. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = REDWOODFOG_BOUNDS;
  if (x < B.minX + 1.5 + r || x > B.maxX - 1.5 - r || z < B.minZ + 1.5 + r || z > B.maxZ - 1.5 - r) return false;
  if (pathGap(x, z) < 0.8 + r) return false;
  if (creekDist(x, z) < 1.2 + r) return false; // the creek's shallow bank
  for (const t of BIG_TREES.spots) if (Math.hypot(x - t.x, z - t.z) < t.s + 1 + r) return false;
  for (const l of LOGS) if (nearestOn([[l.from[0], l.from[1]], [l.to[0], l.to[1]]], x, z).d < l.r + 0.8 + r) return false;
  for (const s of STUMPS) if (Math.hypot(x - s.x, z - s.z) < s.r + 1 + r) return false;
  if (Math.hypot(x - DOOR_TREE.x, z - DOOR_TREE.z) < DOOR_TREE.s + 1 + r) return false;
  for (const w of CABIN.walls) if (Math.hypot(x - w.x, z - w.z) < 2.5 + r) return false;
  if (Math.hypot(x - REDWOODFOG_SPAWN.x, z - REDWOODFOG_SPAWN.z) < 4) return false;
  return true;
}
export function fernTufts() {
  const rnd = mulberry32(0x33bb);
  /** @type {{ x: number, z: number, s: number, colour: number, yaw: number }[]} */ const out = [];
  let placed = 0, tries = 0;
  while (placed < 26 && tries < 600) {
    tries += 1;
    const s = 0.4 + rnd() * 0.5;
    const x = REDWOODFOG_BOUNDS.minX + 2 + rnd() * (REDWOODFOG_BOUNDS.maxX - REDWOODFOG_BOUNDS.minX - 4);
    const z = REDWOODFOG_BOUNDS.minZ + 2 + rnd() * (REDWOODFOG_BOUNDS.maxZ - REDWOODFOG_BOUNDS.minZ - 4);
    if (!room(x, z, 0.35 * s)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: GREENS[Math.floor(rnd() * GREENS.length)], yaw: round2(rnd() * Math.PI * 2) }));
    placed += 1;
  }
  return out;
}
/** The far silhouettes: flat tall cards in the fog colour along the north edge (positions only, never solid; the builders instance them). */
export function farCards() {
  const rnd = mulberry32(0x9c4d);
  /** @type {{ x: number, z: number, s: number }[]} */ const out = [];
  let placed = 0, tries = 0;
  while (placed < 30 && tries < 400) {
    tries += 1;
    const x = -46 + rnd() * 92;
    const z = -37 + rnd() * 6;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(2 + rnd() * 2) }));
    placed += 1;
  }
  return out;
}

// ---- everything solid -----------------------------------------------------------------------------------------------------------------
/** The five giant trunks, the door tree, the cabin's two wall rows, the two stumps, the map post, the hollow logs' wall rows and the walk-along logs' bodies, as { x, z, r } circles (the walk's colliders). The hollow logs' passages are open between their wall rows; the logs' flat tops are ground at height (builder data, not colliders here). */
export function redwoodfogColliders() {
  /** @type {{ x: number, z: number, r: number }[]} */ const out = [];
  const add = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => out.push(freeze({ x: round2(x), z: round2(z), r: round2(r) }));
  for (const t of BIG_TREES.spots) add(t.x, t.z, t.s);
  add(DOOR_TREE.x, DOOR_TREE.z, DOOR_TREE.s);
  for (const w of CABIN.walls) add(w.x, w.z, w.r);
  for (const s of STUMPS) add(s.x, s.z, s.r);
  add(LANDING.mapPost.x, LANDING.mapPost.z, 0.18);
  for (const l of LOGS) {
    const a = l.from, b = l.to;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const { px, pz } = segPerp(a, b);
    if (l.hollow) {
      const off = 0.85, n = Math.max(2, Math.round(len / 0.85)); // two wall rows, the passage 1 m wide between them
      for (let i = 0; i <= n; i++) {
        const cx = a[0] + ((b[0] - a[0]) * i) / n, cz = a[1] + ((b[1] - a[1]) * i) / n;
        add(cx + px * off, cz + pz * off, 0.25);
        add(cx - px * off, cz - pz * off, 0.25);
      }
    } else {
      const n = Math.max(2, Math.round(len / 0.7)); // a solid row standing in for the walk-along log's body
      for (let i = 0; i <= n; i++) add(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, 0.55);
    }
  }
  for (const t of fernTufts()) add(t.x, t.z, 0.12);
  return out;
}

// ---- the look (start: a bright, soft morning; pale warm fog; fern green) ------------------------------------------------------------------------
export const LOOK = freeze({
  top: 0xdfe8dc, horizon: 0xeef0e0, // pale warm fog, never dark (the fog's own rule)
  fern: 0x5f7a4a, moss: 0x6a8a52, sorrel: 0x7f9a5a, // the grove floor
  trunk: 0x8a5a3a, heart: 0xc08a5a, // the redwood trunks; their heartwood
  water: 0x9ab8b0, deck: 0x9a7a4a, // the shallow creek; the plank deck
  path: 0xa89a72, // the packed-earth trail
});
export const REDWOODFOG_POIS = freeze(/** @type {{ x: number, z: number }[]} */ ([
  [-42, 34], // the spawn, at the creek landing
  [-38.6, 30.6], // the landing's picture-map post
  [-30, 22], [-14, 16], [-10, 4], [-22, 12], [2, 12], // the five Big Trees, at their trunks
  [-9, -13], // the slug meadow's fork
  [4.2, -8.5], [4.2, -16.5], // the footbridge's two ends
  [10, -32], // the first hollow log, in its passage
  [29, -24], // the second hollow log, in its passage
  [21, -30], [37, -32], // the walk-along logs, at their middles
  [-16, -20], // the door tree
  [35, -29], // the cabin's porch
].map(([x, z]) => freeze({ x, z }))));
