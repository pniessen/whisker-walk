// =============================================================================
// THE SCENT MEADOW: THE PLAN (slice 1: the place). A wide summer hay meadow in warm
// morning light, hemmed by a hedge, with long grass, daisies, poppies and cornflowers:
// pure data and pure functions (no THREE, no clock, no Math.random; the scatters use
// seeded streams). North is -z, east is +x, metres. 80 x 70 m, flat ground.
// Where things are (x east, z south):
//
//        N (-z)
//        +----------------------------------------+
//        |  hawthorn      GREAT OAK               |
//        |  hedge (-30,-22)   (24,-22)            |
//        |  nest gap              rug, basket     |
//        |        CROSSING LOG (-2,0)             |
//        |   mown path loop round the middle      |
//        |  HAYCOCKS (30,18)                      |
//        |  [GATE (0,31)] SPAWN                   |
//        +----------------------------------------+
//                          S (+z)
//
// The three scent trails, their motes, prints and sounds, the endings and all the life
// are later slices; this file is the place only. The mown path is the only path: no
// water anywhere, nothing to cross.
// =============================================================================

import { mulberry32 } from '../rng.js';

export const SCENTMEADOW_NAME = 'Scent Meadow';
export const SCENTMEADOW_BOUNDS = Object.freeze({ minX: -40, maxX: 40, minZ: -35, maxZ: 35 });
export const SCENTMEADOW_SPAWN = Object.freeze({ x: 0, z: 29 }); // on the gateway path a couple of paces inside the south gate, looking north over the meadow

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => Object.freeze({ w, segs: Object.freeze(segs.map((s) => Object.freeze(s))) });
export const PATHS = Object.freeze([
  group(1.8, [ // the mown path loop: from the gate round (-10,8), (4,-14), (14,-4) and home; about 90 m, always visible
    [0, 31, -10, 8], [-10, 8, 4, -14], [4, -14, 14, -4], [14, -4, 0, 31],
  ]),
  group(2.6, [ // the gateway: a wider mown strip from the gate to the loop, so the spawn can stand 1 m inside a path edge
    [0, 34.5, 0, 26], // FIX (slice 1): was [0, 31, 0, 26], which ended at the posts, 2.5 m short of the hedge's gap, so the way out through the gap was bare grass; it now runs on to the lane at the edge
  ]),
]);

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** The distance from (x, z) to the nearest path's middle line, and that path's half width: how far the point is past the path's edge is `dist - half`. */
export function pathGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (const g of PATHS) {
    for (const [ax, az, bx, bz] of g.segs) {
      const t = clamp01(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
      best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) - g.w / 2);
    }
  }
  return best; // negative: on a path
}
export const onPath = (/** @type {number} */ x, /** @type {number} */ z) => pathGap(x, z) <= 0;

// ---- the zones the spec names ---------------------------------------------------------------------------------------------------
export const ZONES = Object.freeze([
  Object.freeze({ id: 'gate', x: 0, z: 31, r: 4 }), // the gate and the stile, the way in
  Object.freeze({ id: 'log', x: -2, z: 0, r: 3 }), // the crossing log: all three trails pass within a few metres
  Object.freeze({ id: 'hawthorn', x: -30, z: -22, r: 7 }), // the hawthorn hedge and the hedgehog nest
  Object.freeze({ id: 'oak', x: 24, z: -22, r: 8 }), // the great oak, the rug and the picnic basket
  Object.freeze({ id: 'haycocks', x: 30, z: 18, r: 5 }), // the three haycocks and the mouse nest
]);
/** Which zone (x, z) is in, by distance to the zone's middle; null on open meadow between them. */
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the landmarks the spec lists as positions ---------------------------------------------------------------------------------
export const GATE = Object.freeze({ x: 0, z: 31, w: 5 }); // the gate and the stile, 5 m wide; the posts leave the 5 m way in open
export const LOG = Object.freeze({ x: -2, z: 0, len: 4 }); // the crossing log, 4 m long; the cat can hop on (a later slice)
export const HAWTHORN = Object.freeze({ x: -30, z: -22, w: 10, h: 6, gap: 2 }); // the hawthorn hedge, 10 x 6 m, with a 2 m gap the cat looks into (the nest)
export const OAK = Object.freeze({ x: 24, z: -22, h: 12 }); // the great oak, 12 m: the one tall landmark, seen from anywhere
export const RUG = Object.freeze({ x: 24, z: -20, w: 2.5, h: 2 }); // the checked rug under the oak
export const BASKET = Object.freeze({ x: 25.5, z: -19 }); // the picnic basket that was left behind, with a kind thing in it (a later slice)
export const HAYCOCKS = Object.freeze([[28, 16], [30, 18], [32, 20]].map(([x, z]) => Object.freeze({ x, z }))); // the three haycocks, each 2.5 m, 1.8 m tall
// FIX (slice 1): was (31, 19), the crevice between two haycocks (1.41 m from both centres), where a cat (radius 0.35) cannot stand beside colliders of r 1.25. It is now the doorway on the middle haycock's
// west side, toward the path, 1.7 m from its middle, a spot she reaches.
export const MOUSE_NEST = Object.freeze({ x: 28.4, z: 18.6 }); // the mouse's doorway at the haycocks (a later slice; the mouse is a friend, never hunted)

// ---- the boundary: a hedge and field fence round the box, no invisible wall ------------------------------------------------------------------------------------
// FIX (slice 1): the plan drew the west and east hedge at x = +-33.5 (the south and north line) although the box runs to x = +-40, so 6.5 m of the box lay outside the hedge and the
// walkable field was 67 x 67 m, not the 80 x 70 the spec names (the flowers also scatter to |x| 39). `lineX` puts those two sides 1.5 m inside the box edge, as the north and south sides are.
export const BOUNDARY = Object.freeze({ line: 33.5, lineX: 38.5, hedge: 1.6, fence: 0.25 }); // FIX (slice 1): the hedge was drawn 0.8 m thick as a collider (r 0.4); the hedge drawn is a 2 m thick hedgerow (lumps and shrubs), so the collider is r 0.8 // the hedge and field fence just inside the bounds; the gate's 5 m gap at the south
/** The boundary as hedge circles r 0.4 on a 0.7 m step (they overlap: a continuous hem), split at the south for the gate. */
export function meadowEdge() {
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  const line = BOUNDARY.line, lx = BOUNDARY.lineX, half = GATE.w / 2;
  for (let x = -lx; x <= lx + 0.01; x += 0.7) out.push({ x: +x.toFixed(2), z: -line, r: BOUNDARY.hedge / 2 }); // north
  for (let z = -line + 0.7; z < line; z += 0.7) { out.push({ x: -lx, z: +z.toFixed(2), r: BOUNDARY.hedge / 2 }); out.push({ x: lx, z: +z.toFixed(2), r: BOUNDARY.hedge / 2 }); } // west and east
  for (let x = -lx; x <= -half; x += 0.7) out.push({ x: +x.toFixed(2), z: line, r: BOUNDARY.hedge / 2 }); // south, west of the gate
  for (let x = half; x <= lx + 0.01; x += 0.7) out.push({ x: +x.toFixed(2), z: line, r: BOUNDARY.hedge / 2 }); // south, east of the gate
  return out.map((c) => Object.freeze(c));
}

// ---- the seeded scatter: flowers in the long grass ---------------------------------------------------------------------------------------
export const FLOWERS = Object.freeze({ count: 24, r: 0.2, seed: 0x5c3a1, minGap: 1.8, clear: 1.6 });
/** Where a flower may stand: inside the bounds, in the long grass, clear of every path's edge, the landmarks and the other flowers. */
function flowerRoom(/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number }[]} */ taken) {
  if (Math.abs(x) > 37 || Math.abs(z) > 32) return false; // FIX (slice 1): was 39 / 34, past the hedge (38.5, 33.5) it now stands at
  if (HAYCOCKS.some((h) => Math.hypot(x - h.x, z - h.z) < 3)) return false; // clear of the haycocks
  if (pathGap(x, z) < FLOWERS.r + FLOWERS.clear) return false;
  if (Math.hypot(x - LOG.x, z - LOG.z) < 3) return false; // clear of the log
  if (Math.hypot(x - OAK.x, z - OAK.z) < 3) return false; // clear of the oak
  if (Math.hypot(x - HAWTHORN.x, z - HAWTHORN.z) < 6) return false; // clear of the hedge
  return !taken.some((t) => Math.hypot(x - t.x, z - t.z) < FLOWERS.minGap);
}
/** The flowers: seeded (mulberry32), never Math.random; daisies, poppies and cornflowers in the long grass. */
export function meadowFlowers() {
  const rnd = mulberry32(FLOWERS.seed);
  /** @type {{ x: number, z: number, s: number }[]} */
  const out = [];
  let guard = 0;
  while (out.length < FLOWERS.count && guard++ < 6000) {
    const x = +(-39 + rnd() * 78).toFixed(1), z = +(-34 + rnd() * 68).toFixed(1);
    if (!flowerRoom(x, z, out)) continue;
    out.push(Object.freeze({ x, z, s: 1 }));
  }
  return out;
}

// FIX (slice 1): the log was ONE circle of r 2 (half its length) for a trunk 0.9 m thick, an invisible wall 2 m wide to each side; and the hawthorn one circle of r 3 that left the hedge's
// two ends (x -35..-33, -27..-25) walk-through and blocked its nest gap. Both are now short rows of small circles that follow what is drawn: the log along its axis (`yaw`), the hedge as a C
// (a back wall, two side walls), with the 2 m gap and a hollow open on the east side, where the nest is.
export const LOG_YAW = 0; // the log lies east-west across the way (radians about y; its axis points (cos, -sin)); square to the axes so the solid-props check sees its true footprint
export const logColliders = () => [-1.5, -0.5, 0.5, 1.5].map((k) => ({ x: +(LOG.x + Math.cos(LOG_YAW) * k).toFixed(2), z: +(LOG.z - Math.sin(LOG_YAW) * k).toFixed(2), r: 0.55 }));
export const hawthornColliders = () => [
  { x: HAWTHORN.x - 3.4, z: HAWTHORN.z, r: 2.2 }, // the back (west) wall
  { x: HAWTHORN.x - 1.4, z: HAWTHORN.z - 2.3, r: 1.1 }, { x: HAWTHORN.x + 1.2, z: HAWTHORN.z - 2.3, r: 1.1 }, // the north wall
  { x: HAWTHORN.x - 1.4, z: HAWTHORN.z + 2.3, r: 1.1 }, { x: HAWTHORN.x + 1.2, z: HAWTHORN.z + 2.3, r: 1.1 }, // the south wall
];

// ---- the colliders: everything solid (the boundary hedge, the oak, the log, the hedge, the haycocks, the gate posts) -------------------------------------------------
export function scentmeadowcolliders() {
  return [
    ...meadowEdge(),
    { x: OAK.x, z: OAK.z, r: 1 }, // the great oak's trunk
    ...logColliders(), // the crossing log
    ...hawthornColliders(), // the hawthorn hedge (its 2 m nest gap is on its east side, toward the meadow)
    ...HAYCOCKS.map((h) => ({ x: h.x, z: h.z, r: 1.25 })), // the three haycocks
    { x: GATE.x - GATE.w / 2, z: GATE.z, r: 0.3 }, // the gate's two posts
    { x: -(GATE.w / 2 + 0.2), z: BOUNDARY.line + 1.1, r: 0.9 }, { x: GATE.w / 2 + 0.2, z: BOUNDARY.line + 1.1, r: 0.9 }, // FIX (slice 1): the hedge's gap led onto a 1.5 m strip behind the hedge she could walk along to the corners; these two lumps close the lane's two sides
    { x: BASKET.x, z: BASKET.z, r: 0.45 }, // the picnic basket (a later slice: she noses its lid from beside it)
    { x: GATE.x + GATE.w / 2, z: GATE.z, r: 0.3 },
  ];
}

// ---- the look (start: warm morning light, long grass, daisies and poppies; nothing black) ------------------------------------------------
export const LOOK = Object.freeze({
  sky: 0x9cc4e0, grass: 0x8aa858, path: 0xc2b672, // the sky; the long grass; the mown path
  oak: 0x4a6b3f, trunk: 0x5a4632, hedge: 0x51704a, // the oak's crown; its trunk; the hawthorn
  hay: 0xd8b868, rug: 0xb8362a, // the haycocks' gold; the checked rug (red as an accent only)
  flower: 0xf2f0e8, // the daisies; the poppies and cornflowers are accents of their own (a later slice)
});

// ---- the points of interest: the five places of the spec --------------------------------------------------------------------------------
// FIX (slice 1): the log's, the oak's and the haycock's points sat INSIDE their solid things (the log's middle, the trunk, the middle haycock), where she cannot stand (test/solidprops.test.js wants every point
// walkable); each is now the spot beside its thing that she reaches.
export const SCENTMEADOW_POIS = Object.freeze([
  [0, 29], // the gate and the stile
  [-2, 1.4], // the crossing log (beside it)
  [-30, -22], // the hawthorn hedge and the hedgehog nest
  [24, -17.6], // the great oak, the rug and the basket (south of the rug)
  [29.5, 20.7], // the haycocks and the mouse's doorway (east of the middle one)
].map(([x, z]) => Object.freeze({ x, z })));
