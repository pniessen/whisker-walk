// =============================================================================
// CHIMNEY VALLEY: THE PLAN (slice 1: the place). A pale, soft-rock valley (96 x 84 m) where wind and rain have left tall cone-shaped rock chimneys standing in the grass and apricot orchards;
// round doors and little windows are cut into the cones, a wall of pigeon-house holes runs down the west side, a winding lane links a tiny bakery, a pottery yard with a kiln and rows of pots,
// a village well and, in the north-east, a broad launch field with six basket rings (unlit): pure data and pure functions (no THREE, no clock, no Math.random; the scatters use seeded streams).
// North is -z, east is +x, metres. No cliff edges anywhere: the highest walkable ground is 1.2 m (the launch field's low rim); the chimneys and the dove wall are scenery you walk around,
// never climb. The doors are shallow cut-in decals about 0.3 m deep, not rooms: nothing is walked into. The people (the keeper, the baker, the potter), the doves, the fleet, the story and the
// jobs are later slices; the ride is slice 3. Nothing real is named: no real region, country, place, street, person or faith; the people are villagers in everyday work clothes, no national
// dress, no flags, no religious symbols, no places of worship, no inscriptions or calligraphy. Words: the dove wall is "the pigeon wall" or "the dove wall", a cave house is "a round house";
// no "cliff", no "underground", no "tomb", no "cave of". The ground is one vertex-coloured heightfield with swells; the grass reads from the area's own hook.
//
//   N: a painted soft-rock horizon behind the box; the fleet hovers along the ridge (slice 2)
//   ================================================================ THE CHIMNEY GROVE (the middle and north-west) =============================================
//        12 cones, base radius 2 to 4 m, height 6 to 14 m, each a shallow arched door (half a window): walk around, never climb
//   THE PIGEON WALL (west edge: a soft rock face about 30 m long, 9 m tall, about 40 dark square holes; a painted horizon past it)
//   THE ORCHARD STRIPS (two bands of apricot and poplar trees between the valley and the desert)     LAUNCH FIELD (north-east: an oval about 26 x 14 m, six basket rings, a keeper's hut, stakes, bunting)
//   THE BAKERY (-26, 16): a round house with a tiny oven chimney, a bench, a basket of loaves, a plume of white smoke (slice 2)
//   THE POTTERY YARD (-8, 20, 10 x 6 m): a low kiln, a wheel, drying shelves, 10 pots        THE WELL (4, 2): a lane bend, a flat rest spot
//   ~ the winding lane (3 m wide, measured 164.8 m): from the arrival up past the wall and the grove, past the bakery and the yard, bending at the well, down to the field's south foot ~
//   SPAWN (-40, 34), the south-west corner: a green strip and a signpost, the valley in view, north
//   ~ pale morning mist; the soft-rock horizon painted behind ~
// =============================================================================

import { mulberry32 } from '../rng.js';

export const CAPPADOCIAVALLEY_NAME = 'Chimney Valley'; // a working name: no real region, country or place is named anywhere a child sees
export const CAPPADOCIAVALLEY_BOUNDS = Object.freeze({ minX: -48, maxX: 48, minZ: -42, maxZ: 42 });
export const CAPPADOCIAVALLEY_SPAWN = Object.freeze({ x: -40, z: 34 }); // the south-west corner, on the lane, the valley in view, north

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the ground: the valley's heights -------------------------------------------------------------------------------------------------------------------------------------------------------
export const GROUND = freeze({ heightfield: true, swells: true, rimY: 1.2 }); // one vertex-coloured heightfield with swells; the launch field's low rim is the highest walkable ground (1.2 m); the ground adds 0 meshes
export const RIM = freeze({ x: 18, z: -24, w: 26, d: 14, y: 1.2 }); // the launch field: a very gently raised flat (1.2 m at the rim, rounded); the oval about 26 x 14 m; no cliff edges anywhere

// ---- the chimneys and the walls -------------------------------------------------------------------------------------------------------------------------------------------------------
export const CHIMNEYS = freeze({ count: 12, minBaseR: 2, maxBaseR: 4, minHeight: 6, maxHeight: 14, doors: 'shallow decal about 0.3 m deep, not rooms', windows: 'on half' }); // the chimney grove: the middle and north-west; scenery you walk around, never climb; the two nearest warm windows are slice 2
export const PIGEON_WALL = freeze({ x: -44, z: 0, len: 30, h: 9, holes: 40 }); // the dove wall (the pigeon wall): a soft rock face on the west edge, about 40 dark square holes (merged dark quads, no meshes); a painted horizon past the wall; a boundary, never a cliff to look down

// ---- the village pieces: positions only -------------------------------------------------------------------------------------------------------------------------------------------------
export const BAKERY = freeze({ x: -26, z: 16, bench: freeze({ x: -23.5, z: 13.5 }), ovenChimney: true }); // a round house with a tiny oven chimney (the plume and the loaves are slice 2)
export const POTTERY = freeze({ x: -8, z: 20, w: 10, d: 6, kiln: true, wheel: true, shelves: true, pots: 10 }); // the pottery yard: a low kiln, a wheel, drying shelves, 10 pots (colour only; a plain mark, no writing)
export const WELL = freeze({ x: 4, z: 2, r: 1 }); // the village well at the lane bend: a flat rest spot (the story prompt is slice 3)
export const LAUNCH_FIELD = freeze({ x: 18, z: -24, ovalW: 26, ovalD: 14, rings: 6, hut: freeze({ x: 26, z: -20 }), stakes: true, bunting: true }); // the launch field: six basket rings (unlit in slice 1), the keeper's hut, stakes and bunting
export const CAVE_HOUSES = freeze(6); // 6 low rounded houses at the feet of the cones: a door, a window, two or three steps (0.15 m risers) and a plant pot (positions: seeded scatter, below)

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ----------------------------------------------------------------------------------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(3, [[-40, 34, -42, 22], [-42, 22, -41, 8], [-41, 8, -34, -10], [-34, -10, -24, -16], [-24, -16, -14, -13], [-14, -13, -16, -2], [-16, -2, -18, 8], [-18, 8, -20, 14], [-20, 14, -18, 22], [-18, 22, -16, 25], [-16, 25, -6, 25], [-6, 25, -2, 18], [-2, 18, 3, 8], [3, 8, 7, 3], [7, 3, 6, -4], [6, -4, 11, -10], [11, -10, 16, -15]]), // the winding lane: the spine from the arrival up past the wall, the grove, the bakery and the yard, bending at the well, down to the field's south foot (measured 164.8 m; spec about 160 m)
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

/** There is no water here (the valley is dry): true nowhere. Kept for the other plans' shape. */
export function inWater(/** @type {number} */ _x, /** @type {number} */ _z) {
  return false;
}

// ---- the zones the spec names ------------------------------------------------------------------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze([
  Z('grove', -20, -10, 16, 'The Chimney Grove'),
  Z('pigeonwall', PIGEON_WALL.x, PIGEON_WALL.z, 6, 'The Pigeon Wall'),
  Z('bakery', BAKERY.x, BAKERY.z, 5, 'The Bakery'),
  Z('pottery', POTTERY.x, POTTERY.z, 6, 'The Pottery Yard'),
  Z('well', WELL.x, WELL.z, 4, 'The Well'),
  Z('field', LAUNCH_FIELD.x, LAUNCH_FIELD.z, 10, 'The Launch Field'),
  Z('orchard', -36, -2, 10, 'The Orchard Strips'),
]);
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the seeded cones, houses, trees and pots -------------------------------------------------------------------------------------------------------------------------------------------------------
const ROCK = freeze([0xd8c9b4, 0xe0d2be, 0xcdbda6]); // the pale soft rock
const GREEN = freeze([0x7fa05f, 0x8fb26c, 0x6e9152]); // the apricot and poplar greens
const POT = freeze([0xc47a4a, 0xb86a3e, 0xd08a55, 0xba7048]); // the pots' colours (colour only; a plain mark, no writing)
/** Where a scatter may stand: inside the bounds, clear of the rim, the paths, the wall, the buildings, the field and the spawn. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = CAPPADOCIAVALLEY_BOUNDS;
  if (x < B.minX + 1.5 + r || x > B.maxX - 1.5 - r || z < B.minZ + 1.5 + r || z > B.maxZ - 1.5 - r) return false;
  if (pathGap(x, z) < 0.8 + r) return false; // nothing crowds the lane
  if (Math.abs(x - PIGEON_WALL.x) < 1.5 + r && Math.abs(z - PIGEON_WALL.z) < PIGEON_WALL.len / 2 + r) return false; // the wall itself
  if (Math.hypot(x - BAKERY.x, z - BAKERY.z) < 3 + r) return false;
  if (Math.hypot(x - POTTERY.x, z - POTTERY.z) < 5 + r) return false;
  if (Math.hypot(x - WELL.x, z - WELL.z) < 2 + r) return false;
  if (Math.abs(x - LAUNCH_FIELD.x) < LAUNCH_FIELD.ovalW / 2 + r && Math.abs(z - LAUNCH_FIELD.z) < LAUNCH_FIELD.ovalD / 2 + r) return false; // the field's oval (the rings stand on it)
  if (Math.hypot(x - CAPPADOCIAVALLEY_SPAWN.x, z - CAPPADOCIAVALLEY_SPAWN.z) < 3) return false;
  return true;
}
export function cones() {
  const rnd = mulberry32(0xc1c1);
  /** @type {{ x: number, z: number, baseR: number, h: number, colour: number, door: boolean, window: boolean }[]} */
  const out = [];
  for (let i = 0; i < 600 && out.length < CHIMNEYS.count; i++) {
    const x = -30 + rnd() * 40, z = -38 + rnd() * 34; // the middle and north-west
    const baseR = CHIMNEYS.minBaseR + rnd() * (CHIMNEYS.maxBaseR - CHIMNEYS.minBaseR);
    const h = CHIMNEYS.minHeight + rnd() * (CHIMNEYS.maxHeight - CHIMNEYS.minHeight);
    if (!room(x, z, baseR)) continue;
    if (out.some((c) => Math.hypot(x - c.x, z - c.z) < baseR + c.baseR + 1)) continue; // a gap between the cones
    out.push(freeze({ x: round2(x), z: round2(z), baseR: round2(baseR), h: round2(h), colour: ROCK[Math.floor(rnd() * ROCK.length)], door: true, window: rnd() < 0.5 }));
  }
  return out;
}
export function houses() {
  const rnd = mulberry32(0x5e37);
  /** @type {{ x: number, z: number, s: number }[]} */
  const out = [];
  const cs = cones();
  for (let i = 0; i < 400 && out.length < CAVE_HOUSES; i++) {
    const c = cs[Math.floor(rnd() * cs.length)];
    if (!c) break;
    const x = c.x + (rnd() * 2 - 1) * (c.baseR + 1.5), z = c.z + (rnd() * 2 - 1) * (c.baseR + 1.5);
    const s = 0.8 + rnd() * 0.4;
    if (!room(x, z, 1.2 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 1.2 * s + 1.2 * p.s + 1)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s) }));
  }
  return out;
}
export function orchardTrees() {
  const rnd = mulberry32(0x0a9e);
  /** @type {{ x: number, z: number, s: number, kind: string, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 300 && out.length < 20; i++) { // two bands of apricot and poplar trees: the green that separates the valley from a desert
    const x = -42 + rnd() * 22, z = -36 + rnd() * 34;
    const s = 0.8 + rnd() * 0.5;
    if (!room(x, z, 0.6 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 0.6 * s + 0.6 * p.s + 1.4)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), kind: rnd() < 0.5 ? 'apricot' : 'poplar', colour: GREEN[Math.floor(rnd() * GREEN.length)] }));
  }
  return out;
}
export function pots() {
  const rnd = mulberry32(0x7071);
  /** @type {{ x: number, z: number, r: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 200 && out.length < POTTERY.pots; i++) { // the drying shelves and the yard's rows: colour only, a plain mark, no writing
    const x = POTTERY.x - POTTERY.w / 2 + rnd() * POTTERY.w, z = POTTERY.z - POTTERY.d / 2 + rnd() * POTTERY.d;
    const r = 0.3 + rnd() * 0.2;
    if (Math.hypot(x - (POTTERY.x - POTTERY.w / 2 + 1.2), z - POTTERY.z) < 1.2 + r) continue; // keep the kiln's corner clear
    if (pathGap(x, z) < r + 0.3) continue; // the lane cuts the yard's east end: no pot stands on it
    if (Math.hypot(x - POTTERY.x, z - (POTTERY.z + 0.4)) < r + 0.5 + 0.5) continue; // nor on the wheel
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < r + p.r + 0.5)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), r: round2(r), colour: POT[Math.floor(rnd() * POT.length)] }));
  }
  return out;
}

// ---- everything solid ------------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** The pigeon wall's solid circles: radius 1.3 every 2.2 m along its 30 m, leaving out any that would touch the lane (it passes the wall's south end). */
const WALL_R = 1.3;
export const WALL_ZS = freeze(Array.from({ length: Math.floor((PIGEON_WALL.len - 2 * WALL_R) / 2.2) + 1 }, (_, i) => round2(PIGEON_WALL.z - PIGEON_WALL.len / 2 + WALL_R + i * 2.2)).filter((z) => pathGap(PIGEON_WALL.x, z) >= WALL_R));

/** The chimneys, the houses, the pigeon wall (a row of circles), the bakery, the pottery kiln, the well, the keeper's hut and the orchard trunks as { x, z, r } circles; the lane, the field, the stakes and the bunting are not solid; nothing solid stands on a path. */
export function cappadociaValleyColliders() {
  const out = [];
  for (const c of cones()) out.push({ x: c.x, z: c.z, r: c.baseR });
  for (const h of houses()) out.push({ x: h.x, z: h.z, r: 1.2 * h.s });
  for (const z of WALL_ZS) out.push({ x: PIGEON_WALL.x, z, r: WALL_R }); // the wall's face is a boundary, not climbable (one circle of 1 m left a 30 m gap)
  out.push({ x: BAKERY.x, z: BAKERY.z, r: 2.4 }); // the round house itself
  out.push({ x: POTTERY.x - POTTERY.w / 2 + 1.2, z: POTTERY.z, r: 1 }); // the low kiln
  out.push({ x: BAKERY.bench.x, z: BAKERY.bench.z, r: 0.85 }); // the bench with its basket of loaves (a cat stood inside it)
  out.push({ x: POTTERY.x, z: POTTERY.z + 0.4, r: 0.5 }); // the wheel and its stool
  for (const p of pots()) out.push({ x: p.x, z: p.z, r: p.r }); // the ten pots
  out.push({ x: WELL.x, z: WELL.z, r: 0.8 }); // the well's low stone ring
  out.push({ x: LAUNCH_FIELD.hut.x, z: LAUNCH_FIELD.hut.z, r: 1.5 }); // the keeper's hut
  for (const t of orchardTrees()) out.push({ x: t.x, z: t.z, r: round2(0.3 * t.s) }); // the trunks
  return out;
}

// ---- the look (a pale, soft-rock valley at first light) ------------------------------------------------------------------------------------------------------------------------------
export const LOOK = freeze({
  top: 0xd9cfc0, horizon: 0xe6dcc9, // a pale cream sky and a painted soft-rock horizon
  rock: 0xd8c9b4, grass: 0x8fb26c, // the soft rock, the green strips
  wall: 0xc9bda8, hole: 0x4a4640, // the pigeon wall, its dark holes
  pot: 0xc47a4a, smoke: 0xf2efe8, // the pots, the bakery's plume
});
export const CAPPADOCIAVALLEY_POIS = freeze([
  [-40, 34], // the spawn, on the lane
  [-23.5, 11.8], // beside the bakery's bench (the round house and the bench are solid)
  [-7.5, 22.5], // the pottery yard, in the open at its lane side (its middle holds the wheel and the pots)
  [5.6, 2.2], // the well, at the lane bend (beside its stone ring)
  [18, -24], // the launch field
  [-40.5, 0], // the pigeon wall (in front of it, clear of the lane)
  [-16, -14], // the chimney grove
  [-36, -14], // the orchard strips (was (-32, -19), inside a chimney's foot)
].map(([x, z]) => freeze({ x, z })));
