// =============================================================================
// THE LANTERN SOUK: THE PLAN (slice 1: the place). A covered market lane in a made-up North-African old town,
// about 40 x 56 m (x -20..20, z -30..26), always bright day: a gate at the south end (spawn), the covered lane
// with slats at 3.6 m and shop recesses on both sides, the open courtyard with an eight-sided tiled fountain
// and an arcade on three sides, the roof terrace 4.2 m up west of the lane with the plank across the lane,
// and the climb (crate 0.9, jar rack 1.8, awning 2.9, roof 4.2). Pure data and pure functions (no THREE, no
// clock, no Math.random; the scatters use seeded streams). North is -z, east is +x, metres. Cultural care (the
// spec's section 11 is binding): no real named market, square, street, building, brand or person and no real
// landmark on the horizon; no mosque, minaret or shrine in the walkable place or on its skyline; no religious
// building of any kind; no Arabic or Amazigh script, no pretend writing and no accented English (signs are
// pictures); no snake charmers, performing monkeys, camels or donkeys, no genies, magic carpets, treasure,
// thieves, daggers, chase, haggling, beggars, pickpockets or dirt as local colour; no fez, veil or robe
// costume; no meat stalls, tanning pits or caged birds (spice, wool, pottery, brass, oranges only); simple
// star-and-square tiles of our own, never a copied tile masterwork; animals only in slice 1 (no people yet);
// no haggling and no fail. The place is our own invention inspired by old-town markets, and never says it is a
// real place.
//
//                    N: the far roofs (positions only, no landmark) and a painted horizon card
//   THE COURTYARD (z -10..-28, 18 x 18): open sky, no stripes; the eight-sided tiled fountain at (0,-19);
//        the arcade on three sides; four orange trees in pots at (+-4,-15) and (+-4,-23)
//   THE LANE (x 0, z 20..-10, 5 m clear): slats at 3.6 m; shop recesses both sides: spice, dyed wool, pots,
//        lamps; THE PLANK across the lane at z -2 (0.9 m wide, low rails)
//   THE ROOF (west of the lane, 4.2 m up, 8 x 22): washing lines of dyed wool, cushions, jars, resting cats
//   THE CLIMB (crate 0.9, jar rack 1.8, awning 2.9, roof 4.2), every rise 0.9..1.3, every climb has a drop
//   THE GATE (spawn, south end, z 24): the arch; the first stripe is where the lead cat sleeps (slice 2)
//   =============================================================================

// BUILT, SLICE 1 (the first draft's numbers were checked by walking them; the defects found are fixed here and listed in the pull request):
// the roof is raised ground (createGround), so the climb is ONE stair of 13.1 m (1 in 3.1) whose crate, jar rack and awning heights are
// stations on it (steps of 0.9 m in 6 m would be a wall for the walk's ground); the stair starts at a side alley off the lane (the old
// courtyard walk ran under the roof, and the ground holds one height a spot); the roof and the plank are one level, 4.2 m up, the plank
// reaching out over the lane's west half through a gap in its wall (a plank all the way across would shut the lane: one height a spot); the walls are circles (the first draft had none, so she could leave the place); the
// fountain's basin is closed all round and its point of interest is beside it, not in the water.

import { mulberry32 } from '../rng.js';
import { createGround } from '../ground.js';

export const MARRAKECHSOUK_NAME = 'The Lantern Souk'; // our own invention's name: no real place, street, person or building is named anywhere a child sees
export const MARRAKECHSOUK_BOUNDS = Object.freeze({ minX: -20, maxX: 20, minZ: -30, maxZ: 26 }); // the walkable box about 40 x 56 m, x -20..20 z -30..26
export const MARRAKECHSOUK_SPAWN = Object.freeze({ x: 0, z: 24 }); // on the lane at the gate's arch: the first stripe is where the lead cat sleeps (slice 2)

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ---------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(5, [[0, 24, 0, -10]]), // the covered lane: from the gate's arch up to the courtyard, 5 m clear
  group(4, [[-9, -10, 9, -10], [-9, -10, -9, -28], [9, -10, 9, -28], [-9, -28, 9, -28]]), // the courtyard's paving ring: the arcade's walk on three sides and the open sky in the middle
  group(2.4, [[0, 11, -15.5, 11]]), // the side alley: through the lane's west wall to the foot of the roof stair
  group(2.4, [[-15.5, 11, -15.5, -2.1]]), // the roof stair: crate (0.9), jar rack (1.8), awning (2.9), roof (4.2): a ramp of 1 in 3.1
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

// ---- the water (the fountain only: no swimming here, the basin is a ring collider) ------------------------------------------------
export const FOUNTAIN = freeze({ x: 0, z: -19, r: 2.2 }); // the eight-sided tiled fountain: one circle footprint; the basin is a ring collider (no swimming here)
export function inWater(/** @type {number} */ x, /** @type {number} */ z) {
  if (onPath(x, z)) return false; // the courtyard's paving is dry ground: a point on a path is never "in water"
  return Math.hypot(x - FOUNTAIN.x, z - FOUNTAIN.z) <= FOUNTAIN.r;
}

// ---- the zones the spec names ----------------------------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze([
  Z('gate', 0, 24, 5, 'The Gate'),
  Z('lane', 0, 7, 6, 'The Covered Lane'),
  Z('courtyard', 0, -19, 11, 'The Courtyard'),
  Z('stair', -15.5, 5, 7, 'The Roof Stair'),
  Z('roof', -15.5, -16, 14, 'The Roof'),
  Z('plank', 0, -2, 3, 'The Plank'),
]);
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the landmarks: positions only ----------------------------------------------------------------------------------------------------------------------------------
export const GATE = freeze({ x: 0, z: 24, wide: 3 }); // the gate's arch at the south end: the spawn stands under it
export const ROOF = freeze({ xMin: -19, xMax: -12, zMin: -29, zMax: -2, up: 4.2 }); // the roof terrace west of the lane, 7 x 27 m, 4.2 m up: washing lines of dyed wool, cushions, jars, resting cats
export const PLANK = freeze({ z: -2, wide: 1.2, x0: -12, x1: -1.5, ledge: freeze({ x: -1.5, r: 1.2 }) }); // the plank from the roof out over the lane's west half, 4.2 m up and 1.2 m wide (the cat is 0.7), low rails, ending in a ledge over the lane's middle; her shadow falls into the stripes (it stops short of the east wall: the ground holds one height a spot, so a plank all the way across would shut the lane under it)
export const STAIR = freeze({ x: -15.5, z0: 11, z1: -2.1, w: 2.4, up: 4.2 }); // the roof stair: 13.1 m long for 4.2 m, 1 in 3.1
const stairZ = (/** @type {number} */ up) => round2(STAIR.z0 + (STAIR.z1 - STAIR.z0) * (up / STAIR.up));
export const CLIMB = freeze([ // the stations of the climb: every rise 0.9..1.3 m, and every climb has a drop back down (the same stair, the other way)
  freeze({ id: 'crate', x: STAIR.x, z: stairZ(0.9), up: 0.9 }),
  freeze({ id: 'jar-rack', x: STAIR.x, z: stairZ(1.8), up: 1.8 }),
  freeze({ id: 'awning', x: STAIR.x, z: stairZ(2.9), up: 2.9 }),
  freeze({ id: 'roof', x: STAIR.x, z: STAIR.z1, up: 4.2 }),
]);
export const FAR_ROOFS = freeze([ // the far flat roofs: positions only, no landmark on the horizon
  freeze({ x: -14, z: -34 }),
  freeze({ x: 0, z: -36 }),
  freeze({ x: 14, z: -34 }),
]);

/** The walk's raised ground: the roof stair, the roof terrace, the plank and its ledge (a rim over 0.3 m is a wall, src/ground.js). */
export const MARRAKECHSOUK_GROUND = createGround({
  base: 0,
  strips: [
    { x0: STAIR.x, z0: STAIR.z0, y0: 0, x1: STAIR.x, z1: STAIR.z1, y1: STAIR.up, width: STAIR.w },
    { x0: (ROOF.xMin + ROOF.xMax) / 2, z0: ROOF.zMax, y: ROOF.up, x1: (ROOF.xMin + ROOF.xMax) / 2, z1: ROOF.zMin, width: ROOF.xMax - ROOF.xMin },
    { x0: PLANK.x0, z0: PLANK.z, y: ROOF.up, x1: PLANK.x1, z1: PLANK.z, width: PLANK.wide },
  ],
  discs: [{ x: PLANK.ledge.x, z: PLANK.z, r: PLANK.ledge.r, y: ROOF.up }],
  ceilings: [],
});

// ---- the shop recesses: the lane's stalls, both sides (the spec's section 2) --------------------------------------------------------------------------
export const SHOPS = freeze([ // the recesses are the shop mouths: spice, dyed wool, pots, lamps (no meat, no tanning pits, no caged birds)
  freeze({ id: 'spice', x: -3.4, z: 14, side: 'W', goods: 'spice' }),
  freeze({ id: 'wool', x: 3.4, z: 8, side: 'E', goods: 'dyed wool' }),
  freeze({ id: 'pots', x: -3.4, z: 2, side: 'W', goods: 'pots' }),
  freeze({ id: 'lamps', x: 3.4, z: -6, side: 'E', goods: 'brass lamps' }),
]);

// ---- the seeded scatters: orange trees in pots, jars, cushions, washing lines, spice cones -----------------------------------------------------------------
/** Where a courtyard scatter may stand: in the courtyard, clear of the ring's paving, the fountain and the walls. */
function courtyardRoom(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  if (Math.abs(x) > 9 || z > -10 || z < -28) return false;
  if (pathGap(x, z) < 0.8 + r) return false; // nothing crowds the courtyard's ring
  if (Math.hypot(x - FOUNTAIN.x, z - FOUNTAIN.z) < FOUNTAIN.r + 1 + r) return false; // the fountain's rim stays clear
  return true;
}
/** Where a roof scatter may stand: on the terrace, off its edge, clear of the stair's head and the plank (the terrace is 4.2 m up). */
function roofRoom(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  return x > ROOF.xMin + 0.8 + r && x < ROOF.xMax - 1.2 - r && z > ROOF.zMin + 0.8 + r && z < -6;
}
const ORANGE = freeze([0xe8a13c, 0xdb9430]); // the oranges in their pots
const JAR = freeze([0xb8763c, 0xa8683a, 0xc48a4c]); // the jars on the roof and in the courtyard
const WOOL = freeze([0x4a6a9c, 0xc45a5a, 0xe8c14a, 0x6f8f56]); // the dyed wool on the washing lines: blue, red, yellow, green
export function orangeTrees() {
  const rnd = mulberry32(0x50a1);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 500 && out.length < 4; i++) { // the four orange trees in pots, in the courtyard's open middle
    const x = -9 + rnd() * 18, z = -28 + rnd() * 18;
    const s = 0.9 + rnd() * 0.4;
    if (!courtyardRoom(x, z, 0.8 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 0.8 * s + 0.8 * p.s + 1.5)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: ORANGE[Math.floor(rnd() * ORANGE.length)] }));
  }
  return out;
}
export function jars() {
  const rnd = mulberry32(0x5b22);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 1200 && out.length < 10; i++) { // the jars: five in the courtyard, then five on the roof
    const roof = out.length >= 5;
    const x = roof ? ROOF.xMin + rnd() * (ROOF.xMax - ROOF.xMin) : -9 + rnd() * 18, z = roof ? ROOF.zMin + rnd() * (-6 - ROOF.zMin) : -28 + rnd() * 18;
    const s = 0.3 + rnd() * 0.25;
    if (!(roof ? roofRoom : courtyardRoom)(x, z, 0.5 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 0.5 * s + 0.5 * p.s + 1)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: JAR[Math.floor(rnd() * JAR.length)] }));
  }
  return out;
}
export function woolLines() {
  const rnd = mulberry32(0x6c33);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 600 && out.length < 8; i++) { // the washing lines of dyed wool on the roof: small skeins, never at the stair's head
    const x = ROOF.xMin + rnd() * (ROOF.xMax - ROOF.xMin), z = ROOF.zMin + rnd() * (-6 - ROOF.zMin);
    const s = 0.2 + rnd() * 0.15;
    if (!roofRoom(x, z, 0.4 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 0.4 * s + 0.4 * p.s + 0.8)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: WOOL[Math.floor(rnd() * WOOL.length)] }));
  }
  return out;
}

// ---- the walls: the lane's, the alley's, the stair's and the courtyard's, as rows of circles (the ground makes walls of the roof's own edges) -----------------------------------
export const WALL_R = 0.4;
const WALLS = freeze([
  [-3.2, 25.8, -3.2, -7.6], // the lane's west wall (a doorway at the alley and one for the plank)
  [3.2, 25.8, 3.2, -7.6], // the lane's east wall
  [-3.2, 25.8, 3.2, 25.8], // the gate's end
  [-3.2, 9.4, -13.9, 9.4], // the alley's north wall
  [-3.2, 12.6, -17.1, 12.6], // the alley's south wall
  [-17.1, 12.6, -17.1, -0.9], // the stair's west wall, up to the roof (the ground's rim holds her higher up; the colliders keep the 2-D rules honest)
  [-13.9, 9.4, -13.9, -0.9], // the stair's east wall
  [-17.1, -0.9, -19.4, -0.9], // the roof's south edge, west of the stair's head
  [-19.4, -0.9, -19.4, -29.4], // the roof's west edge
  [-19.4, -29.4, -12.1, -29.4], // its north edge
  [-12.1, -3.1, -12.1, -7.6], // its east edge, between the plank and the courtyard wall
  [-13.9, -0.9, -3.2, -0.9], // the plank's south rail, from the roof to the lane
  [-12.1, -3.1, -3.2, -3.1], // and its north rail
  [-11.7, -7.6, -3.2, -7.6], // the courtyard's south wall, west of the lane's mouth
  [3.2, -7.6, 11.7, -7.6], // and east of it
  [-11.7, -7.6, -11.7, -29.5], // the arcade's west wall
  [11.7, -7.6, 11.7, -29.5], // the arcade's east wall
  [-11.7, -29.5, 11.7, -29.5], // the courtyard's north wall
]);
/** The wall circles. Doorways: the lane's west wall at the alley (z 11 +-1.6) and at the plank (z -2 +-0.7). */
export function wallCircles() {
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  for (const [x1, z1, x2, z2] of WALLS) {
    const n = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 0.6);
    for (let i = 0; i <= n; i++) {
      const x = round2(x1 + ((x2 - x1) * i) / n), z = round2(z1 + ((z2 - z1) * i) / n);
      if (x === -3.2 && Math.abs(z + 2) <= 0.7) continue; // the plank's doorway (the plank is 4.2 m up; its own rim is the wall at the ground)
      if (x === -3.2 && Math.abs(z - 11) <= 1.6) continue; // the side alley's mouth
      out.push({ x, z, r: WALL_R });
    }
  }
  return out;
}

// ---- everything solid ----------------------------------------------------------------------------------------------------------------------------------
/** The gate's arch posts, the shop recesses' mouths, the fountain's basin ring (closed all round), the orange trees in their pots, the crate, the jar rack and the awning's post beside the stair, and the courtyard's jars and the walls; the lane, the courtyard's ring, the stair, the roof and the plank are not solid, so nothing solid stands on a path. */
export function marrakechSoukColliders() {
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  out.push({ x: GATE.x - GATE.wide / 2, z: GATE.z, r: 0.5 }); // the gate's arch: the west post
  out.push({ x: GATE.x + GATE.wide / 2, z: GATE.z, r: 0.5 }); // the gate's arch: the east post
  for (const s of SHOPS) out.push({ x: s.x, z: s.z, r: 0.9 }); // the shop recesses: one mouth each, the recesses stay open
  for (let i = 0; i < 12; i++) { // the fountain's basin: a ring of twelve (the first draft's eight left gaps of 0.98 m, wide enough for a 0.7 m cat); no swimming here, so no gap
    const a = (i / 12) * Math.PI * 2;
    out.push({ x: round2(FOUNTAIN.x + Math.cos(a) * FOUNTAIN.r), z: round2(FOUNTAIN.z + Math.sin(a) * FOUNTAIN.r), r: 0.4 });
  }
  for (const t of orangeTrees()) out.push({ x: t.x, z: t.z, r: round2(0.45 * t.s) }); // the pots
  out.push({ x: -12.6, z: CLIMB[0].z, r: 0.5 }); // the crate beside the stair's first station (outside its wall)
  out.push({ x: -12.6, z: CLIMB[1].z, r: 0.5 }); // the jar rack beside the second
  out.push({ x: -12.6, z: CLIMB[2].z, r: 0.5 }); // the awning's post beside the third
  for (const j of jars().slice(0, 5)) out.push({ x: j.x, z: j.z, r: round2(j.s) }); // the courtyard's jars (the roof's stand on the roof)
  for (let x = -3.6; x <= 3.61; x += 1.2) out.push({ x: round2(x), z: 26.4, r: 0.5 }); // the gate's end, now drawn behind the camera (soukwalls.js END_Z): a row of posts keeps her on the lane
  out.push(...wallCircles());
  return out;
}

export const MARRAKECHSOUK_POIS = freeze([
  [MARRAKECHSOUK_SPAWN.x, MARRAKECHSOUK_SPAWN.z], // the spawn: under the gate's arch, the first stripe ahead
  [FOUNTAIN.x, FOUNTAIN.z + FOUNTAIN.r + 1.2], // the eight-sided tiled fountain: the courtyard side of its basin (the basin itself is closed)
  [-2.1, 14], // the spice shop's recess: the spice cones glow when a band crosses them
  [2.1, 8], // the dyed wool shop's recess: the wool hangs in bands
  [-2.1, 2], // the pots shop's recess: the pots in the shade
  [2.1, -6], // the brass lamps shop's recess: the lamps at the shop mouths
  [0, -2], // under the plank: the way to look down; her shadow falls into the stripes
  [-15.5, -16], // the roof: the washing lines, the cushions, the jars, the resting cats
  [CLIMB[0].x, CLIMB[0].z], // the crate: the first station of the stair, a drop back down
].map(([x, z]) => freeze({ x, z })));
