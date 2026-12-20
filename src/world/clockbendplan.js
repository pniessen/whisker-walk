// =============================================================================
// CLOCKBEND (World Tour stop 2, slice 1: the place). THE PLAN: every coordinate of the walkable river-and-parks town: the two banks, the wide river with its stone wall and
// railing, the foreshore strip low tide will open later (dry data for now), the two iron footbridges, the paths, the park lawns with their seeded trees and benches, and the
// two landmarks: pure data and pure functions (no THREE, no clock, no Math.random; the scatters use seeded streams). North is -z, east is +x, metres. Nothing real is
// named or drawn: no real place, street or building; the tower is our own plain square shaft. The bus, the tide, the birds and the story come in later slices.
//
//                 north bank (the park and the keep lawn)
//      ~SWAN POND~   pond loop path    KEEP LAWN (lawn path)         CLOCK COURT [TOWER]
//   ===== north riverside path =============[westfoot]================[footbridge]=====
//   ~~~~~~~~~~~~~~~~~~ THE RIVER, 88 x 18 m, gently bending, never entered ~~~~~~~~~~~~~
//   [FORESHORE 40 x 4, dry for now] ...... [LANDING steps] [BUS STOP + 2 boxes] ~~~~~~~
//   ===== EMBANKMENT path (the long spine) ================== SPAWN here, looking north ===
// =============================================================================

import { mulberry32 } from '../rng.js';

export const CLOCKBEND_NAME = 'Clockbend';
export const CLOCKBEND_BOUNDS = Object.freeze({ minX: -44, maxX: 44, minZ: -38, maxZ: 38 });
export const CLOCKBEND_SPAWN = Object.freeze({ x: 2, z: 12 }); // on the embankment path at the landing, looking north across the river at the clock tower

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
const deck = (/** @type {number} */ minX, /** @type {number} */ maxX, /** @type {number} */ minZ, /** @type {number} */ maxZ) => freeze({ minX, maxX, minZ, maxZ });

// ---- the water: the river (never entered; the wall and railing keep her out) and the park's pond -------------------------------
export const DECKS = freeze({
  footbridge: deck(24.4, 27.6, -10.8, 8.8), // the iron footbridge near the east end: embankment to Clock Court
  westfoot: deck(-19.6, -16.4, -10.8, 8.8), // the second iron footbridge, mid-river, to the north riverside path
});
export const WATERS = freeze([
  freeze({ id: 'river', kind: /** @type {const} */ ('rect'), minX: -44, maxX: 44, minZ: -10, maxZ: 8, decks: freeze([DECKS.footbridge, DECKS.westfoot]) }),
  freeze({ id: 'pond', kind: /** @type {const} */ ('rect'), minX: -38, maxX: -24, minZ: -28, maxZ: -20, decks: freeze([]) }),
]);

/** True where the cat would be in the river: inside a water rect, but not on a bridge deck, and not on the foreshore strip (dry sand at the south edge). */
export function inWater(/** @type {number} */ x, /** @type {number} */ z) {
  const f = FORESHORE;
  if (x >= f.minX && x <= f.maxX && z >= f.minZ && z <= f.maxZ) return false;
  return WATERS.some((w) => x > w.minX && x < w.maxX && z > w.minZ && z < w.maxZ && !w.decks.some((d) => x > d.minX && x < d.maxX && z > d.minZ && z < d.maxZ));
}

// ---- the stone river wall, with its railing 1.1 m high all along it: one continuous line, broken only where a bridge crosses ----
export const RIVER_WALL = freeze([
  [-44, 8, -19.6, 8], [-16.4, 8, -5.5, 8], [-2.5, 8, 24.4, 8], [27.6, 8, 44, 8], // the south wall (the embankment side), with a 3 m gap at x -5.5 to -2.5 for the foreshore ramp
  [-44, -10, -19.6, -10], [-16.4, -10, 24.4, -10], [27.6, -10, 44, -10], // the north wall (the park side)
].map((e) => freeze(e)));

// ---- the foreshore: a 40 x 4 m strip of pebbles and sand at the wall's foot, west of the landing ----------------------------------
// Data only for slice 1: always walkable (static colliders), dry in both tide states; the tide (a visual water edge that retreats,
// and the finds that exist only while it is out) is a later slice. The shallow ramp down to it is part of this record.
export const FORESHORE = freeze({
  minX: -42, maxX: -2, minZ: 5, maxZ: 8,
  ramp: freeze({ x: -4, fromZ: 10.4, toZ: 5.4, drop: 0.7 }), // the ramp from the embankment path down to the strip, through the wall gap: 0.7 m over 5 m is about 8 degrees (under 10)
});

// ---- the landing and the bus stop ----------------------------------------------------------------------------------------------------
export const LANDING = freeze({ x: 2, z: 9.2, w: 6, d: 2.4 }); // the wide stone steps down to the water: where the balloon's basket lands (a later slice)
export const BUS_STOP = freeze({ x: 2, z: 14.3, yaw: Math.PI }); // the glass shelter with its bench, a dry spot; yaw faces the river
export const BUS_BOXES = freeze([freeze({ x: 7.4, z: 14.3 }), freeze({ x: 9, z: 14.3 })]); // two red boxes; a cat sits in one (a rest, later slice)

// ---- the clock tower and its court: our own plain square shaft, seen from the court at the foot of the bridge -------------------------
export const CLOCK_COURT = freeze({ minX: 20, maxX: 32, minZ: -28, maxZ: -18 });
export const TOWER = freeze({ x: 26, z: -23, side: 3.6 }); // the base: a square cream stone shaft, four round faces, a plain pyramid roof; nothing to climb

// ---- the park lawns ---------------------------------------------------------------------------------------------------------------
export const LAWNS = freeze([
  freeze({ id: 'pond', minX: -42.5, maxX: -16.5, minZ: -34, maxZ: -12.6 }), // the swan pond's lawn, west
  freeze({ id: 'keep', minX: -8, maxX: 14, minZ: -32, maxZ: -16 }), // the keep lawn, centre (the keep itself is a later slice)
]);

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ----------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(3, [[-40, 12, 40, 12]]), // the embankment: one long east-west spine along the wall
  group(3, [[26, 12, 26, -20]]), // the east crossing: over the footbridge to the foot of the clock tower
  group(3, [[-18, 12, -18, -14]]), // the west crossing: over the westfoot to the riverside path
  group(2.4, [[-39, -14, 38, -14]]), // the north riverside path
  group(1.8, [[-22, -14, -22, -30.5], [-22, -30.5, -40, -30.5]]), // the short path round the pond, past its north side
  group(2, [[3, -14, 3, -24]]), // the lawn path from the riverside path up into the keep lawn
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

// ---- the seeded trees and benches: plane trees in the two lawns, benches along the two riverside paths ------------------------------
const GREENS = freeze([0x6f8f56, 0x7a9a5e, 0x678551]);
/** Where a tree may stand: inside the bounds, in its lawn, clear of the paths, the pond, the tower, the bus stop and the spawn. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ l) {
  const B = CLOCKBEND_BOUNDS;
  if (x < Math.max(B.minX, l.minX) + 1 + r || x > Math.min(B.maxX, l.maxX) - 1 - r) return false;
  if (z < Math.max(B.minZ, l.minZ) + 1 + r || z > Math.min(B.maxZ, l.maxZ) - 1 - r) return false;
  if (pathGap(x, z) < 1 + r) return false;
  if (x > -38 - 0.8 - r && x < -24 + 0.8 + r && z > -28 - 0.8 - r && z < -20 + 0.8 + r) return false; // the pond
  if (Math.hypot(x - TOWER.x, z - TOWER.z) < 3.5 + r) return false;
  if (Math.hypot(x - CLOCKBEND_SPAWN.x, z - CLOCKBEND_SPAWN.z) < 4) return false;
  return true;
}
export function parkTrees() {
  const rnd = mulberry32(0xc10cb);
  /** @type {{ x: number, z: number, s: number, colour: number, yaw: number }[]} */
  const out = [];
  for (const l of LAWNS) {
    const want = l.id === 'pond' ? 7 : 6;
    let placed = 0, tries = 0;
    while (placed < want && tries < 400) {
      tries += 1;
      const s = 1.4 + rnd() * 0.7;
      const x = l.minX + 1 + rnd() * (l.maxX - l.minX - 2);
      const z = l.minZ + 1 + rnd() * (l.maxZ - l.minZ - 2);
      if (!room(x, z, 0.45 * s, l)) continue;
      out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: GREENS[Math.floor(rnd() * GREENS.length)], yaw: round2(rnd() * Math.PI * 2) }));
      placed += 1;
    }
  }
  return out;
}
/** Benches along the two riverside paths (the bus stop's own bench is part of BUS_STOP): all face the water. */
export function parkBenches() {
  const rnd = mulberry32(0xb3c22);
  const spots = [[-24, 14.3], [32, 14.3], [-30, -11.3], [12, -11.3]];
  /** @type {{ x: number, z: number, yaw: number }[]} */
  const out = [];
  for (const [x, z] of spots) {
    out.push(freeze({ x: round2(x + (rnd() - 0.5) * 0.7), z: round2(z + (rnd() - 0.5) * 0.5), yaw: z > 0 ? Math.PI : 0 }));
  }
  return out;
}

// ---- everything solid ---------------------------------------------------------------------------------------------------------------
/** Tree trunks, the tower base and the two boxes, as { x, z, r } circles (the walk's colliders). The wall and the railing are one continuous line, drawn by the builder. */
/** Hedges round the south, west and east edges, standing just past the bounds as [minX, maxX, minZ, maxZ] (the river's two ends are left to its walls and the haze). */
export const HEDGES = freeze([
  [CLOCKBEND_BOUNDS.minX + 0.1, CLOCKBEND_BOUNDS.maxX - 0.1, CLOCKBEND_BOUNDS.maxZ, CLOCKBEND_BOUNDS.maxZ + 1.2], // (a hand short of the side hedges, so no two share a corner: the walk reads each as its own piece)
  [CLOCKBEND_BOUNDS.minX - 1.2, CLOCKBEND_BOUNDS.minX, CLOCKBEND_BOUNDS.minZ, -10], [CLOCKBEND_BOUNDS.minX - 1.2, CLOCKBEND_BOUNDS.minX, 8, CLOCKBEND_BOUNDS.maxZ + 1.2],
  [CLOCKBEND_BOUNDS.maxX, CLOCKBEND_BOUNDS.maxX + 1.2, CLOCKBEND_BOUNDS.minZ, -10], [CLOCKBEND_BOUNDS.maxX, CLOCKBEND_BOUNDS.maxX + 1.2, 8, CLOCKBEND_BOUNDS.maxZ + 1.2],
].map((h) => freeze(h)));

/** Small circles along the river wall (the walk's rule for a solid-looking prop: a collider under it; the whole-cat boxes in clockbendSolids keep her nose and tail out too). */
function wallCircles() {
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  for (const [ax, az, bx, bz] of RIVER_WALL) {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.9));
    for (let i = 0; i <= n; i++) out.push({ x: round2(ax + ((bx - ax) * i) / n), z: round2(az + ((bz - az) * i) / n), r: 0.2 });
  }
  return out;
}
export function clockbendColliders() {
  return [
    ...parkTrees().map((t) => ({ x: t.x, z: t.z, r: round2(0.4 * t.s) })),
    { x: TOWER.x, z: TOWER.z, r: round2(TOWER.side * 0.62) },
    ...BUS_BOXES.map((b) => ({ x: b.x, z: b.z, r: 0.55 })),
    { x: BUS_STOP.x - 1.7, z: BUS_STOP.z + 0.4, r: 0.25 }, // the shelter's two posts
    { x: BUS_STOP.x + 1.7, z: BUS_STOP.z + 0.4, r: 0.25 },
    ...LAMPS.map((l) => ({ x: l.x, z: l.z, r: 0.2 })), // the lamp posts
    ...wallCircles(), // the river wall
    { x: KEEP.x, z: KEEP.z, r: KEEP.r }, // the raven keep
    ...[-3.15, -1.05, 1.05, 3.15].map((dx) => ({ x: round2(BUS.x + dx), z: BUS.z, r: 1.3 })), // the parked bus
  ];
}

// ---- the look (start: grey stone, green lawn, silver water; red only as an accent) --------------------------------------------------
export const LOOK = freeze({
  top: 0x9aa6ad, horizon: 0xd7dbd8, // a low, grey, drizzled sky
  stone: 0xb6b1a4, wall: 0xa8a396, path: 0xb3ad9f, lawn: 0x7f9c63,
  water: 0x8fa2ab, // silver water
  accent: 0xb8362a, // red as an accent only: the bus, the boxes (both later slices)
});
export const CLOCKBEND_POIS = freeze([
  [2, 12], // the landing and the bus stop
  [26, 14.5], // the bus stop and the landing
  [26, 9.5], // the bridge foot
  [-18, 9.5], // the westfoot
  [-33, -30.5], // the pond loop
  [3, -22], // the keep lawn
  [26, -19], // the clock court, at the foot of the tower
].map(([x, z]) => freeze({ x, z })));

// ---- the scenery the builder draws that the plan above does not place (slice 1: dressing, clear of every path, tree and point of interest) ----------
export const KEEP = freeze({ x: -4.2, z: -23.5, r: 2.6 }); // the raven keep: a round stone drum on the keep lawn's west side, its ravens a later slice
export const ROAD = freeze({ minX: -44, maxX: 44, minZ: 15.2, maxZ: 19.4 }); // the street behind the embankment path: the bus's parking
export const BUS = freeze({ x: 13, z: 17.3, len: 8.4, wid: 2.5 }); // the red bus, parked along the street east of the shelter (not behind the arrival, where the follow camera starts; no ride yet)
export const MARKET_HALL = freeze({ minX: 12, maxX: 36, minZ: 21, maxZ: 31 }); // the Iron Market: a 24 x 10 m glass-roofed hall on iron posts, empty for now
export const TERRACE = freeze({ minX: -44, maxX: 44, minZ: -41.3, maxZ: -38.3, houses: 12 }); // the wall of narrow house fronts closing the north edge, standing just past the bounds (never entered)
export const LAMPS = freeze([[-30, 10.2], [-12, 10.2], [14, 10.2], [36, 10.2], [-34, -11.4], [8, -11.4], [34, -11.4]].map(([x, z]) => freeze({ x, z }))); // lamp posts along the two riverside paths

// ---- the solid shapes the whole cat keeps out of (solidwalls.js): the drawn walls, rails, kerbs and buildings, as boxes and one drum -------------------
/** @typedef {{ x0: number, x1: number, z0: number, z1: number }} SolidBox */
/** @typedef {{ x: number, z: number, r0: number, r1: number }} SolidRing */
export const WALL_T = 0.25; // half the thickness of the river wall and its railing
const RAIL_T = 0.15; // a bridge's side rail
/** Posts of the market hall (the cat walks between them). */
export const HALL_POSTS = freeze(
  [0, 6, 12, 18, 23.5].flatMap((o) => [[MARKET_HALL.minX + 0.25 + o, MARKET_HALL.minZ + 0.25], [MARKET_HALL.minX + 0.25 + o, MARKET_HALL.maxZ - 0.25]]).map(([x, z]) => freeze({ x, z })),
);
/**
 * The side rails of the two footbridges, as boxes. PLAN FIX (slice 1): the westfoot deck (x -19.6 to -16.4) crosses the foreshore strip (x -42 to -2), so a rail all along its sides
 * cut the strip in two and left its west 22 m (x -42 to -19.6) with no way in. Where a deck crosses the strip its rails stop at the strip's rope rail and start again past the wall:
 * the cat walks under the bridge along the sand, and the water on both sides stays railed.
 */
export function bridgeRails() {
  const f = FORESHORE;
  /** @type {SolidBox[]} */
  const out = [];
  for (const d of Object.values(DECKS)) {
    const over = d.minX >= f.minX && d.maxX <= f.maxX;
    const spans = over ? [[d.minZ, f.minZ - 0.15], [f.maxZ + WALL_T, d.maxZ]] : [[d.minZ, d.maxZ]];
    for (const [z0, z1] of spans) for (const x0 of [d.minX, d.maxX - RAIL_T]) out.push({ x0, x1: x0 + RAIL_T, z0, z1 });
  }
  return out;
}
/** The foreshore's rope rail along its water edge (z ${FORESHORE.minZ}), as x spans: it stops where a footbridge deck crosses the strip (the path over the deck must stay open). */
export function foreshoreRope() {
  const f = FORESHORE;
  /** @type {[number, number][]} */
  const out = [];
  /** @type {number} */ let from = f.minX;
  for (const d of Object.values(DECKS).filter((k) => k.minX >= f.minX && k.maxX <= f.maxX).sort((a, b) => a.minX - b.minX)) { out.push([from, d.minX]); from = d.maxX; }
  out.push([from, f.maxX]);
  return out;
}
export function clockbendSolids() {
  /** @type {(SolidBox | SolidRing)[]} */
  const out = [];
  const box = (/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ z0, /** @type {number} */ z1) => out.push({ x0, x1, z0, z1 });
  for (const [ax, az, bx, bz] of RIVER_WALL) box(Math.min(ax, bx), Math.max(ax, bx), az - WALL_T, bz + WALL_T);
  for (const r of bridgeRails()) box(r.x0, r.x1, r.z0, r.z1);
  const f = FORESHORE; // the strip's three open edges (the fourth is the wall): a low rope rail, so the water is never entered
  for (const [x0, x1] of foreshoreRope()) box(x0, x1, f.minZ - 0.15, f.minZ);
  box(f.maxX, f.maxX + 0.15, f.minZ, f.maxZ); box(f.minX - 0.15, f.minX, f.minZ, f.maxZ);
  const pond = WATERS[1]; // the swan pond's stone kerb
  box(pond.minX - 0.3, pond.maxX + 0.3, pond.minZ - 0.3, pond.minZ); box(pond.minX - 0.3, pond.maxX + 0.3, pond.maxZ, pond.maxZ + 0.3);
  box(pond.minX - 0.3, pond.minX, pond.minZ, pond.maxZ); box(pond.maxX, pond.maxX + 0.3, pond.minZ, pond.maxZ);
  const h = TOWER.side / 2 + 0.1;
  box(TOWER.x - h, TOWER.x + h, TOWER.z - h, TOWER.z + h);
  out.push({ x: KEEP.x, z: KEEP.z, r0: 0, r1: KEEP.r });
  box(BUS.x - BUS.len / 2, BUS.x + BUS.len / 2, BUS.z - BUS.wid / 2, BUS.z + BUS.wid / 2);
  for (const p of HALL_POSTS) box(p.x - 0.25, p.x + 0.25, p.z - 0.25, p.z + 0.25);
  box(TERRACE.minX, TERRACE.maxX, TERRACE.minZ, TERRACE.maxZ); // the wall of fronts
  for (const [x0, x1, z0, z1] of HEDGES) box(x0, x1, z0, z1);
  return out;
}
