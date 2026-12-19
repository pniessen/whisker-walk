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

import { mulberry32 } from '../rng.js';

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
  group(2.4, [[-9, -19, -13, -19]]), // the roof stair's foot: from the courtyard's west walk to the crate
  group(2.4, [[-13, -19, -13, -13]]), // the climb: the crate (0.9), the jar rack (1.8), the awning (2.9), the roof (4.2)
  group(1.6, [[-13, -13, -9, -13]]), // the roof's own walk: from the awning top across the terrace
  group(1.6, [[-9, -2, -3.5, -2]]), // the plank's west half: from the lane's east shop recess to the plank
  group(1.6, [[3.5, -2, 9, -2]]), // the plank's east half: from the plank to the lane's west shop recess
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
  Z('roof', -11, -19, 7, 'The Roof'),
  Z('plank', 0, -2, 3, 'The Plank'),
]);
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the landmarks: positions only ----------------------------------------------------------------------------------------------------------------------------------
export const GATE = freeze({ x: 0, z: 24, wide: 3 }); // the gate's arch at the south end: the spawn stands under it
export const ROOF = freeze({ xMin: -15, xMax: -7, zMin: -30, zMax: -8, up: 4.2 }); // the roof terrace west of the lane: washing lines of dyed wool, cushions, jars, resting cats
export const PLANK = freeze({ z: -2, wide: 0.9, rails: true }); // the plank across the lane at z -2: 0.9 m wide, low rails, the way to look down; her shadow falls into the stripes
export const CLIMB = freeze([ // the climb from the courtyard's west walk to the roof: every rise 0.9..1.3 m, every climb has a drop back down
  freeze({ id: 'crate', x: -13, z: -19, up: 0.9 }),
  freeze({ id: 'jar-rack', x: -13, z: -16, up: 1.8 }),
  freeze({ id: 'awning', x: -13, z: -13, up: 2.9 }),
  freeze({ id: 'roof', x: -11, z: -13, up: 4.2 }),
]);
export const FAR_ROOFS = freeze([ // the far flat roofs: positions only, no landmark on the horizon
  freeze({ x: -14, z: -34 }),
  freeze({ x: 0, z: -36 }),
  freeze({ x: 14, z: -34 }),
]);

// ---- the shop recesses: the lane's stalls, both sides (the spec's section 2) --------------------------------------------------------------------------
export const SHOPS = freeze([ // the recesses are the shop mouths: spice, dyed wool, pots, lamps (no meat, no tanning pits, no caged birds)
  freeze({ id: 'spice', x: -3.4, z: 14, side: 'W', goods: 'spice' }),
  freeze({ id: 'wool', x: 3.4, z: 8, side: 'E', goods: 'dyed wool' }),
  freeze({ id: 'pots', x: -3.4, z: 2, side: 'W', goods: 'pots' }),
  freeze({ id: 'lamps', x: 3.4, z: -6, side: 'E', goods: 'brass lamps' }),
]);

// ---- the seeded scatters: orange trees in pots, jars, cushions, washing lines, spice cones -----------------------------------------------------------------
/** Where a scatter may stand: inside the bounds, clear of the paths, the fountain, the shops, the roof, the courtyard's arcade and the spawn. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = MARRAKECHSOUK_BOUNDS;
  if (x < B.minX + 1.5 + r || x > B.maxX - 1.5 - r || z < B.minZ + 1.5 + r || z > B.maxZ - 1.5 - r) return false; // the walls
  if (pathGap(x, z) < 0.8 + r) return false; // nothing crowds the lane, the courtyard's ring or the roof's walk
  if (inWater(x, z)) return false; // nothing stands in the fountain
  if (Math.hypot(x - FOUNTAIN.x, z - FOUNTAIN.z) < FOUNTAIN.r + 1 + r) return false; // the fountain's rim stays clear
  for (const s of SHOPS) if (Math.abs(x - s.x) < 1.6 + r && Math.abs(z - s.z) < 1.6 + r) return false; // the shop recesses stay clear
  if (x > ROOF.xMin - r && x < ROOF.xMax + r && z > ROOF.zMin - r && z < ROOF.zMax + r) return false; // the roof's terrace stays clear
  if (Math.hypot(x - MARRAKECHSOUK_SPAWN.x, z - MARRAKECHSOUK_SPAWN.z) < 3) return false;
  return true;
}
const ORANGE = freeze([0xe8a13c, 0xdb9430]); // the oranges in their pots
const JAR = freeze([0xb8763c, 0xa8683a, 0xc48a4c]); // the jars on the roof and by the shops
const WOOL = freeze([0x4a6a9c, 0xc45a5a, 0xe8c14a, 0x6f8f56]); // the dyed wool on the washing lines: blue, red, yellow, green
export function orangeTrees() {
  const rnd = mulberry32(0x50a1);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 500 && out.length < 4; i++) { // the four orange trees in pots, the courtyard's corners
    const x = -9 + rnd() * 18, z = -28 + rnd() * 18;
    const s = 0.9 + rnd() * 0.4;
    if (!room(x, z, 0.8 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 0.8 * s + 0.8 * p.s + 1.5)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: ORANGE[Math.floor(rnd() * ORANGE.length)] }));
  }
  return out;
}
export function jars() {
  const rnd = mulberry32(0x5b22);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 600 && out.length < 10; i++) { // the jars: a few by the shops and a few on the roof
    const x = -18 + rnd() * 36, z = -28 + rnd() * 52;
    const s = 0.3 + rnd() * 0.25;
    if (!room(x, z, 0.5 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 0.5 * s + 0.5 * p.s + 1)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: JAR[Math.floor(rnd() * JAR.length)] }));
  }
  return out;
}
export function woolLines() {
  const rnd = mulberry32(0x6c33);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 400 && out.length < 8; i++) { // the washing lines of dyed wool on the roof: small skeins, never a path
    const x = -14 + rnd() * 6, z = -28 + rnd() * 18;
    const s = 0.2 + rnd() * 0.15;
    if (!room(x, z, 0.4 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 0.4 * s + 0.4 * p.s + 0.8)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: WOOL[Math.floor(rnd() * WOOL.length)] }));
  }
  return out;
}

// ---- everything solid ----------------------------------------------------------------------------------------------------------------------------------
/** The gate's arch posts, the shop recesses' mouths, the fountain's basin ring, the roof's parapet and the climb's crate, jar rack and awning as circles; the lane, the courtyard's ring, the roof's walk, the plank and the paths are not solid, so these are the only solid structures; nothing solid stands on a path, and every wall or railing has a gap wherever a path, ramp or stair meets it. */
export function marrakechSoukColliders() {
  const out = [];
  out.push({ x: GATE.x - GATE.wide / 2, z: GATE.z, r: 0.5 }); // the gate's arch: the west post
  out.push({ x: GATE.x + GATE.wide / 2, z: GATE.z, r: 0.5 }); // the gate's arch: the east post
  for (const s of SHOPS) out.push({ x: s.x, z: s.z, r: 0.9 }); // the shop recesses: one mouth each, the recesses stay open
  for (let i = 0; i < 8; i++) { // the fountain's basin: a ring of eight-sided tiles, a gap on the north where the courtyard's ring meets it
    const a = (i / 8) * Math.PI * 2;
    if (i === 2) continue; // the gap on the north (the spec's doorway): the cat can step into the basin
    out.push({ x: FOUNTAIN.x + Math.cos(a) * FOUNTAIN.r, z: FOUNTAIN.z + Math.sin(a) * FOUNTAIN.r, r: 0.35 });
  }
  out.push({ x: -13, z: -19, r: 0.6 }); // the crate (0.9 m): the first step of the climb
  out.push({ x: -13, z: -16, r: 0.6 }); // the jar rack (1.8 m): the second step
  out.push({ x: -13, z: -13, r: 0.6 }); // the awning (2.9 m): the third step
  out.push({ x: -11, z: -13, r: 0.5 }); // the roof's parapet: the low wall at the roof's south edge, a gap where the awning meets it
  out.push({ x: -15, z: -30, r: 0.5 }); // the roof's parapet: the low wall at the roof's west edge
  return out;
}

export const MARRAKECHSOUK_POIS = freeze([
  [MARRAKECHSOUK_SPAWN.x, MARRAKECHSOUK_SPAWN.z], // the spawn: under the gate's arch, the first stripe ahead
  [FOUNTAIN.x, FOUNTAIN.z], // the eight-sided tiled fountain: its basin's centre (the cat can stand at the gap)
  [-3.4, 14], // the spice shop's recess: the spice cones glow when a band crosses them
  [3.4, 8], // the dyed wool shop's recess: the wool hangs in bands
  [-3.4, 2], // the pots shop's recess: the pots in the shade
  [3.4, -6], // the brass lamps shop's recess: the lamps at the shop mouths
  [0, -2], // the plank: the way to look down; her shadow falls into the stripes
  [-11, -13], // the roof: the washing lines, the cushions, the jars, the resting cats
  [-13, -19], // the crate: the first step of the climb, a drop back down
].map(([x, z]) => freeze({ x, z })));
