// =============================================================================
// TINYTOWN: THE PLAN (slice 1: the place). A toy train table: a 64 x 44 m green
// felt baize with a wooden rim and a toy picket fence, four stations on a loop
// railway, two hills with tunnels (the short chord way and the loop), a toy
// forest with its felt path and hollow log, a pond with a plank bridge, and
// fourteen painted toy houses: pure data and pure functions (no THREE, no
// clock, no Math.random; the scatters use seeded streams). North is -z, east
// is +x, metres, and the box runs x -32..32, z -22..22 as the spec's layout
// gives it. The sky is the room's ceiling with one big round lamp; nothing is
// named after real places or people; the train, the wind-up engine and the
// story come in later slices.
//
//   z=-22 . . . wooden rim and toy picket all round; the room's ceiling above . . .
//          TOWN station (0,-14) with its cluster of painted houses
//   DEPOT (-24,6)  [the felt spine runs east]  ~~~ THE HILL (0,-1.5): the short-way tunnel ~~~  FOREST HALT (24,6)
//   the toy forest (x 10..30): cone-on-a-stick trees, a felt path, a hollow log
//   THE POND (8..20, 9..15) with its plank bridge   MILL HILL (26,16.5): its windmill (south-east, clear of the pond)
//          LAKESIDE station (0,14)      SPAWN at the Depot, on the spine
//   z=22  . . . rim . . .
// =============================================================================

import { mulberry32 } from '../rng.js';

export const TINYTOWN_NAME = 'Tinytown';
export const TINYTOWN_BOUNDS = Object.freeze({ minX: -32, maxX: 32, minZ: -22, maxZ: 22 }); // the spec's 64 x 44 m table
export const TINYTOWN_SPAWN = Object.freeze({ x: -24, z: 6 }); // on the felt spine at the Depot's platform, looking east down the table
export const TINYTOWN_SPAWN_YAW = Math.atan2(-1, -0.36); // that look (the walk's yaw: it faces -sin, -cos): east and a little south, so the first view is Clack, the rails, the hill and the mill, with the Depot hall's painted front at its edge

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the landmarks (positions only; the builders draw them) ------------------------------------------------------------------------------
export const RIM = freeze({ h: 1.6, note: 'a wooden rim wall with a toy picket on top: the builder draws it as the bounds; a test checks it is above the leap reach' });
export const LOOP = freeze({ cx: 0, cz: -0.5, ew: 12, ns: 7, note: 'the train loop: an ellipse 24 m east-west x 14 m north-south (about 121 m round, Ramanujan); gauge 0.9 m; the track is decoration, never a wall or a collider' });
export const STATIONS = freeze(/** @type {{ id: string, x: number, z: number, w: number, d: number, deckY: number, hall: { x: number, z: number, r: number } }[]} */ ([
  freeze({ id: 'depot', x: -24, z: 6, w: 6, d: 3, deckY: 0.5, hall: freeze({ x: -24, z: 9, r: 1.7 }) }), // the Depot, west (the wind-up engine lives here: a later slice)
  freeze({ id: 'town', x: 0, z: -14, w: 6, d: 3, deckY: 0.5, hall: freeze({ x: 0, z: -16.8, r: 1.7 }) }), // the Town station, north (its flat roof at 3.1 m is the photo spot, reached by toy steps)
  freeze({ id: 'forest', x: 24, z: 6, w: 6, d: 3, deckY: 0.5, hall: freeze({ x: 24, z: 9, r: 1.7 }) }), // the Forest Halt, east
  freeze({ id: 'lakeside', x: 0, z: 14, w: 6, d: 3, deckY: 0.5, hall: freeze({ x: 0, z: 16.8, r: 1.7 }) }), // the Lakeside station, south
]));
export const POINTS = freeze({ j1: freeze({ x: -20.8, z: -7 }), j2: freeze({ x: 20.8, z: -7 }), note: 'the two points: J1 splits the line (the long way via Town, the short way via the Hill tunnel chord of about 41.6 m between J1 and J2); the lever and the two polylines are a later slice' });
export const HILL = freeze({ x: 0, z: -1.5, w: 14, d: 9, h: 2.9, tunnelHalfW: 1.5, tunnelH: 2.1, note: 'the Hill, with its tunnel (north-south, carrying the spur path) open at both mouths; the mound either side of the tunnel is solid (hillColliders)' });
export const MILL_HILL = freeze({ x: 26, z: 16.5, w: 10, note: 'the Mill Hill, 10 m wide, with its tunnel mouths drawn (solid: the cat walks round it); moved from (17.4, 9.9), which stood in the pond' });
export const WINDMILL = freeze({ x: MILL_HILL.x, z: MILL_HILL.z, r: 0.5 }); // the toy windmill on Mill Hill (its turning sails are a later slice)
/** How far (x, z) is from the train loop's line (the ellipse, by its radial share: close enough for keeping trees off the rails). */
export const loopGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.abs(Math.hypot((x - LOOP.cx) / LOOP.ew, (z - LOOP.cz) / LOOP.ns) - 1) * Math.min(LOOP.ew, LOOP.ns);
export const POND = freeze({ minX: 8, maxX: 20, minZ: 9, maxZ: 15 }); // the pond south of the hill, about 12 m wide as the spec gives it
export const BRIDGE = freeze({ minX: 13, maxX: 15, minZ: 8.4, maxZ: 15.6 }); // the plank bridge across the pond's west end (bank to bank: it was 9..13, which ended in the water), part of the spur path to the south
export const LOG = freeze({ x: 22, z: -5 }); // the hollow log in the toy forest
export const LAMP = freeze({ x: 20, z: -20, note: 'the ceiling lamp: one emissive disc far above the table north-east, the sun; the sky is the room ceiling, the horizon the table edge' });

// ---- the water: the pond (crossed only by the plank bridge, which is on a path) ---------------------------------------------------------
export const WATERS = freeze(/** @type {{ id: string, kind: 'rect', minX: number, maxX: number, minZ: number, maxZ: number, decks: { minX: number, maxX: number, minZ: number, maxZ: number }[] }[]} */ ([
  freeze({ id: 'pond', kind: /** @type {const} */ ('rect'), minX: POND.minX, maxX: POND.maxX, minZ: POND.minZ, maxZ: POND.maxZ, decks: freeze([BRIDGE]) }),
]));
/** True where the cat would be in the pond: inside the water rect, but not on the plank bridge (a deck carried by the spur path). */
export function inWater(/** @type {number} */ x, /** @type {number} */ z) {
  const d = BRIDGE;
  if (x > d.minX && x < d.maxX && z > d.minZ && z < d.maxZ) return false;
  return WATERS.some((w) => x > w.minX && x < w.maxX && z > w.minZ && z < w.maxZ);
}

// ---- the zones ---------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze(/** @type {{ id: string, x: number, z: number, r: number, name: string }[]} */ ([
  Z('depot', -24, 6, 7, 'The Depot'),
  Z('town', 0, -14, 9, 'The Town'),
  Z('forest', 22, 2, 9, 'The Toy Forest'),
  Z('lakeside', 0, 14, 7, 'The Lakeside'),
  Z('hill', 0, -1.5, 8, 'The Hill'),
]));
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ----------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(2.5, [[-24, 6, 24, 6]]), // the felt spine: Depot to Forest Halt, north of the Hill
  group(2, [[0, 6, 0, -14]]), // the spur from the spine up to the Town station
  group(2, [[0, 6, 0, 14]]), // the spur down to the Lakeside station
  group(2, [[14, 6, 14, 17]]), // the spur that crosses the pond on the plank bridge and goes on to the south bank
  group(1.5, [[24, 6, 26, 2], [26, 2, 24, -2], [24, -2, 16, 0], [16, 0, 10, 2], [10, 2, 6, 6]]), // the felt path through the toy forest, back to the spine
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

// ---- the seeded scatters: the fourteen painted houses and the forest's cone-on-a-stick trees ------------------------------------------
const HOUSE_SPOTS = freeze(/** @type {[number, number][]} */ ([
  [-8, -20.2], [-12.5, -13.5], [-15, -11], [-12, -5], [-26, -6], // the north and north-west cluster
  [5, -19], [9, -16], [12, -12], [13, -6], [26, -12], // the north-east cluster
  [6, 18], [16, 19], [-8, 18], [-26, 12], // the south, clear of the pond and the stations
]));
const HOUSE_PAINTS = freeze([0xc8503c, 0xf2ead6, 0xe4b23c, 0x7fa8c8, 0x7fa060]); // the four or five flat toy paints of the RIDE_PAINT family
/** Where a house may stand: on the table, clear of the paths, the pond, the stations and the spawn. */
function houseRoom(/** @type {number} */ x, /** @type {number} */ z) {
  if (pathGap(x, z) < 1.6) return false;
  if (x > POND.minX - 1.6 && x < POND.maxX + 1.6 && z > POND.minZ - 1.6 && z < POND.maxZ + 1.6) return false;
  if (STATIONS.some((s) => Math.hypot(x - s.x, z - s.z) < 4.5)) return false;
  if (Math.hypot(x - TINYTOWN_SPAWN.x, z - TINYTOWN_SPAWN.z) < 4) return false;
  return true;
}
export function housesScatter() {
  const rnd = mulberry32(0x71ee7);
  /** @type {{ x: number, z: number, yaw: number, paint: number }[]} */
  const out = [];
  for (const [x, z] of HOUSE_SPOTS) {
    if (!houseRoom(x, z)) continue; // a spot the clearance rules veto is simply left out
    out.push(freeze({ x: round2(x), z: round2(z), yaw: round2(rnd() * Math.PI * 2), paint: HOUSE_PAINTS[Math.floor(rnd() * HOUSE_PAINTS.length)] }));
  }
  return out;
}
/** Where a forest tree may stand: in the east third of the table, clear of the paths and the pond. */
function treeRoom(/** @type {number} */ x, /** @type {number} */ z) {
  if (x < 10 || x > 30 || z < -8 || z > 10) return false;
  if (pathGap(x, z) < 1.2 || loopGap(x, z) < 1) return false;
  if (x > POND.minX - 1.5 && x < POND.maxX + 1.5 && z > POND.minZ - 1.5 && z < POND.maxZ + 1.5) return false;
  return true;
}
export function forestTrees() {
  const rnd = mulberry32(0xc0ffee);
  /** @type {{ x: number, z: number, s: number, yaw: number }[]} */
  const out = [];
  let tries = 0;
  while (out.length < 60 && tries < 1500) {
    tries += 1;
    const x = 10 + rnd() * 20;
    const z = -8 + rnd() * 18;
    if (!treeRoom(x, z)) continue;
    const s = 0.8 + rnd() * 0.7; // 0.8 to 1.5 m: cone-on-a-stick trees
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), yaw: round2(rnd() * Math.PI * 2) }));
  }
  return out;
}

/** Circles over the two solid sides of the Hill (the tunnel between them stays open) and over the whole of Mill Hill: the mounds are drawn, so they are walls. */
export function hillColliders() {
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  for (const side of [-1, 1]) for (const dx of [3.1, 5.9]) for (const dz of [-3.6, -1.8, 0, 1.8, 3.6]) out.push({ x: round2(HILL.x + side * dx), z: round2(HILL.z + dz), r: 1.4 });
  for (const dx of [-3.4, 0, 3.4]) for (const dz of [-2, 0, 2]) out.push({ x: round2(MILL_HILL.x + dx), z: round2(MILL_HILL.z + dz), r: 2.1 });
  return out;
}
export const TREE_COLLIDER_R = 0.25; // the stick of a cone-on-a-stick tree (the cone is above the cat's head)

// ---- everything solid ---------------------------------------------------------------------------------------------------------------
/** The fourteen house bases, the four station halls, the hollow log, the windmill's post, the two hills' bodies and the sixty trees' sticks, as { x, z, r } circles (the walk's colliders). The track is decoration (no colliders); the rim is drawn at the bounds; the pond is water (the plank bridge is a path over it). */
export function tinytownColliders() {
  return [
    ...housesScatter().map((h) => ({ x: h.x, z: h.z, r: 1.3 })), // each house is 2.2 x 1.7 m at the base
    ...STATIONS.map((s) => ({ x: s.hall.x, z: s.hall.z, r: s.hall.r })),
    { x: LOG.x, z: LOG.z, r: 0.7 },
    { x: WINDMILL.x, z: WINDMILL.z, r: WINDMILL.r },
    ...hillColliders(),
    ...forestTrees().map((t) => ({ x: t.x, z: t.z, r: TREE_COLLIDER_R })),
  ];
}

// ---- the look (start: green felt, warm wood, flat toy paints under a cream ceiling) ----------------------------------------------------------------------------------------
export const LOOK = freeze({
  top: 0xf6efdc, horizon: 0xf2d8bc, // the room's ceiling above, its warm wall at the horizon
  felt: 0x7fa060, rim: 0xa8794e, path: 0xcdbd9a, // the green baize; the wooden rim; the worn felt of the paths
  water: 0x8fb0c0, lamp: 0xfff4d8, // the pond; the ceiling lamp's disc
  paintA: 0xc8503c, paintB: 0xf2ead6, paintC: 0xe4b23c, paintD: 0x7fa8c8, paintE: 0x7fa060, // the houses' five flat paints
});
export const TINYTOWN_POIS = freeze(/** @type {{ x: number, z: number }[]} */ ([
  [-24, 6], // the spawn, at the Depot
  [0, -14], // the Town station
  [24, 6], // the Forest Halt
  [0, 14], // the Lakeside station
  [14, 11], // the plank bridge over the pond
  [19.8, 17.5], // the foot of Mill Hill by its tunnel mouth (the windmill stands on the solid hill, so the point is the grass beside it)
  [22.65, -3.87], // beside the hollow log (the log's own middle is solid)
  [-20.8, -7], // the point J1, where the line splits
  [20.8, -7], // the point J2, where the line joins
].map(([x, z]) => freeze({ x, z }))));
