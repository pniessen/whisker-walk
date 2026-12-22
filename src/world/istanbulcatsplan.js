// =============================================================================
// KETTLE QUAY: THE PLAN (slice 1: the place). A made-up harbour city on a wide strait (96 x 84 m): the strait itself (96 x 16 m,
// south) behind a continuous railing (never entered), the ferry quay (96 x 12 m) with its bollard line, the fish corner, the crates
// and the benches, the gangway to the tied-up ferry (28 x 7 m, white hull, a red band, no name, no flag) and its 10 x 8 m open deck
// (static ground); the covered spice lane (8 x 26 m, centre-west) with its five doors and hanging lamps; the washing steps
// (14 x 22 m, west) climbing to the rooftop terraces (96 x 28 m, north, three steps up) with their laundry lines, flowerpots,
// water tanks and chimneys; and the tea garden (32 x 24 m, east, mid-height) with its cat walls, low tables and plane trees.
// Pure data and pure functions (no THREE, no clock, no Math.random; the scatters use seeded streams). North is -z, east is +x,
// metres. Nothing real is named: no real place, street, person or building; the skyline in the haze is hills, rooftops, apartment
// towers and a plain lighthouse tower only. The life, the people and the story are later slices.
//
//   THE STRAIT (water, never entered; the far shore is a card) ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
//   ==== railing, continuous, 1.1 m ==== B B B B B B B B B B B B B B (bollards) ==============
//   THE FERRY QUAY: crates, the fish corner, benches; the gangway out to > TIED FERRY (28 x 7) >
//   ==== quay east end ============================ the LANE's foot (doors 1, 2) =============
//   |  covered spice lane (8 x 26): sacks at the walls, doors 1 2 5; the WASHING STEPS (14 x 22)
//   |  climb west to the terraces; door 5 at their top; laundry lines over the roofs
//   THE ROOFTOP TERRACES (96 x 28, north): three steps up, parapets, water tanks, chimneys
//   THE TEA GARDEN (32 x 24, east, mid-height): cat walls, low tables, plane trees; door 4
//   SPAWN (20, 34) on the quay in front of the fish corner, looking west along the promenade
// =============================================================================

import { mulberry32 } from '../rng.js';

export const ISTANBULCATS_NAME = 'Kettle Quay'; // the in-game place name: the real name lives on the postcard line only, never in the world
export const ISTANBULCATS_BOUNDS = Object.freeze({ minX: -48, maxX: 48, minZ: -42, maxZ: 42 }); // the Reef's box, 96 x 84 m, as the spec's layout section says
export const ISTANBULCATS_SPAWN = Object.freeze({ x: 20, z: 33 }); // on the quay in front of the fish corner, on the promenade, looking west along it

const freeze = Object.freeze;
const deck = (/** @type {number} */ minX, /** @type {number} */ maxX, /** @type {number} */ minZ, /** @type {number} */ maxZ) => freeze({ minX, maxX, minZ, maxZ });

// ---- the strait: a water plane the whole south edge, never entered; the railing is a continuous collider ------------------------------
export const STRAIT = freeze({ id: 'strait', kind: /** @type {const} */ ('rect'), minX: -48, maxX: 48, minZ: 36, maxZ: 42, decks: freeze([deck(-36, -24, 29, 37), deck(-24, -14.5, 31.5, 34.5)]) }); // the strait, 96 x 6 m at the south edge (the spec says 96 x 16 m; the quay needs its 12 m, flagged in the result); its far shore is a flat card in haze; the decks are the ferry and its gangway
export const RAIL = freeze({ z: 36, fromX: -48, toX: 48, h: 1.1, gap: null }); // the railing round the quay's south edge: 1.1 m, continuous, no gap (the spec: no way into the water)
/** True where the cat would be in the water: inside the strait, but never on a deck (there are none). */
export function inWater(/** @type {number} */ x, /** @type {number} */ z) {
  return x > STRAIT.minX && x < STRAIT.maxX && z > STRAIT.minZ && z < STRAIT.maxZ;
}

// ---- the ferry: tied up, never ridden; its deck is static ground -------------------------------------------------------------------
export const FERRY = freeze({ x: -30, z: 33, w: 28, d: 7, decks: freeze([deck(-36, -24, 29, 37)]) }); // the tied-up ferry, 28 x 7 m: white hull, a red band, no name, no flag, no real operator's livery (the spec's section 4); its deck is the walked part
export const FERRY_DECK = freeze({ x: -30, z: 33, w: 10, d: 8, deck: deck(-36, -24, 29, 37) }); // the ferry's open deck, 10 x 8 m: the cat walks on it and sits (the spec's end of the round)
export const GANGWAY = freeze({ fromX: -24, toX: -14.5, z: 33, w: 3, deck: deck(-24, -14.5, 31.5, 34.5) }); // the gangway, 3 m wide, from the quay's promenade out to the ferry's deck

// ---- the quay: the promenade, the bollard line, the fish corner, the crates, the benches ----------------------------------------------
export const QUAY = freeze({ minX: -48, maxX: 48, minZ: 24, maxZ: 36 }); // the ferry quay, 96 x 12 m: a paved promenade (the spec's section 4)
export const BOLLARDS = freeze(Array.from({ length: 25 }, (_, i) => freeze({ x: -48 + i * 4, z: 35 }))); // the plain bollard line every 4 m along the railing: the quay is closed to vehicles (the spec's C9)
export const FISH_CORNER = freeze({ x: 20, z: 34.8 }); // the fish corner (door 3): a first plate near the spawn (the spec's section 4)
export const CRATES = freeze([ // the crates of the fish corner and the lane's foot: drawn, low, never block a path
  freeze({ x: 14, z: 35.2, s: 1 }), freeze({ x: 22.5, z: 35.2, s: 0.8 }), freeze({ x: -12, z: 30, s: 1.1 }), // (were beyond the railing, in the water, and one on the lane's spur path)
]);
export const BENCHES = freeze([ // the benches of the promenade: one under which a stray sleeps (life is a later slice)
  freeze({ x: 6, z: 35.3 }), freeze({ x: -6, z: 35.3 }), freeze({ x: -22, z: 28.6 }), // (were beyond the railing, in the water, and one in the ferry's hull)
]);

// ---- the covered spice lane: 8 x 26 m, centre-west, five doors, a cloth-and-arch roof ------------------------------------------------
export const LANE = freeze({ x: -10, z: 14, w: 8, d: 26 }); // the covered spice lane, 8 x 26 m (the spec's section 4): a vault of cloth strips overhead, warm hanging lamps
export const LANE_DOORS = freeze([ // the five doors and their plates: the round of doors is a later slice; positions only here
  freeze({ id: 'd1', x: -13.4, z: 24, side: 'west' }), // door 1, the baker: the lane's first door (its plate is a prop, a later slice)
  freeze({ id: 'd2', x: -6.6, z: 20, side: 'east' }), // door 2, the spice seller: the sacks are for looking and smelling, never on a plate (the spec's C7)
  freeze({ id: 'd5', x: -13.4, z: 6, side: 'west' }), // door 5, the laundry aunt: reached from the steps; a kitten sleeps near it (life is a later slice)
  freeze({ id: 'd3', x: 20, z: 34.8, side: 'quay' }), // door 3, the fishmonger: the quay's door, at the fish corner
  freeze({ id: 'd4', x: 30, z: 8, side: 'garden' }), // door 4, the tea-garden keeper: the rest door, at the garden's wall
  freeze({ id: 'd6', x: -24, z: 33, side: 'ferry' }), // door 6, the ferry deckhand: the end door, on the ferry's deck (always available last)
]);
export const LANE_SACKS = freeze([ // the sacks of spices at the foot of the walls: look and smell, never on a plate (the spec's C7)
  freeze({ x: -12.6, z: 25.5, r: 0.45 }), freeze({ x: -7.4, z: 18.5, r: 0.45 }), freeze({ x: -12.6, z: 7.5, r: 0.45 }),
]);
export const LANE_LAMPS = freeze(Array.from({ length: 5 }, (_, i) => freeze({ x: -10, z: 24 - i * 5, y: 2.6 }))); // the warm hanging lamps down the lane's middle: the dusk light (the spec's section 6)

// ---- the washing steps: 14 x 22 m, west of the lane; a broad flight, slope under 10 degrees, no climbing ------------------------------
export const STEPS = freeze({ x: -27, z: 12, w: 14, d: 22, slope: 0.17 }); // the washing steps, 14 x 22 m (the spec's section 4): a broad flight climbing from the lane's foot to the terraces; slope under 10 degrees (0.17 rad, est.)
export const STEPS_PATH = freeze({ from: freeze({ x: -16, z: 20 }), to: freeze({ x: -34, z: 4 }) }); // the steps' walk: from the lane's west side up to the terraces' south edge

// ---- the rooftop terraces: 96 x 28 m, north, three steps up; parapets, laundry lines, tanks, chimneys --------------------------------
export const TERRACES = freeze({ minX: -48, maxX: 48, minZ: -42, maxZ: -14, steps: 3 }); // the rooftop terraces, 96 x 28 m (the spec's section 4): flat roofs and courtyards, three steps up; no leaps, no fallable edge
export const TERRACE_STEPS = freeze([ // the three steps up, as level bands from south to north
  freeze({ z: -14, topY: 1.2 }), freeze({ z: -24, topY: 2.4 }), freeze({ z: -34, topY: 3.6 }),
]);
export const PARAPETS = freeze({ h: 1.1, round: true }); // a parapet 1.1 m high round every roof (the spec's rule): the only perch is a wall; no edge you can fall from
export const LAUNDRY_LINES = freeze([ // the laundry lines: instanced cloth, scenery; they sway (a later slice)
  freeze({ x1: -40, z1: -18, x2: -16, z2: -18 }), freeze({ x1: -8, z1: -28, x2: 16, z2: -28 }), freeze({ x1: 24, z1: -38, x2: 44, z2: -38 }),
]);
export const WATER_TANKS = freeze([ // the plain water tanks on the roofs: drawn, solid
  freeze({ x: -36, z: -30, r: 1.2 }), freeze({ x: 4, z: -22, r: 1.2 }), freeze({ x: 38, z: -34, r: 1.2 }),
]);
export const CHIMNEYS = freeze([ // a few chimneys on the roofs: drawn, solid
  freeze({ x: -22, z: -22, r: 0.5 }), freeze({ x: -6, z: -37, r: 0.5 }), freeze({ x: 20, z: -22, r: 0.5 }), freeze({ x: 42, z: -26, r: 0.5 }), // (one stood on the terrace path)
]);
export const FLOWER_POTS = freeze(Array.from({ length: 8 }, (_, i) => freeze({ x: -44 + i * 12, z: -15.5 }))); // the flowerpots along the terrace edges: drawn, low

// ---- the tea garden: 32 x 24 m, east, mid-height; terraced stone walls with a cat on each ---------------------------------------------
export const GARDEN = freeze({ x: 30, z: 4, w: 32, d: 24, wallH: 1.1 }); // the tea garden, 32 x 24 m (the spec's section 4): the rest space; terraced stone walls with a cat on each (life is a later slice)
export const GARDEN_WALLS = freeze([ // the terraced stone walls: the cats' beds; drawn, solid, with gaps where the paths meet
  freeze({ x1: 16, z1: -6, x2: 41, z2: -6, h: 1.1 }), freeze({ x1: 16, z1: 14, x2: 41, z2: 14, h: 1.1 }), // (they ran to x 44 and shut the garden's east path)
]);
export const GARDEN_TABLES = freeze([ // a few low tables with tulip-shaped glasses: drawn, never on a plate for the cat (the spec's C7)
  freeze({ x: 22, z: 0 }), freeze({ x: 35, z: 5.5 }), freeze({ x: 38, z: 10 }), // (one stood on the garden's middle path)
]);
export const PLANE_TREES = freeze([ // the plane trees of the tea garden: seeded below, these are their spots
  freeze({ x: 20, z: -2 }), freeze({ x: 35, z: 1 }), freeze({ x: 39.5, z: 12 }),
  freeze({ x: 26.5, z: 28.4 }), freeze({ x: 13.5, z: 28.6 }), freeze({ x: 9, z: 28.5 }), // the quay's three: street trees on its landward side, in view from the arrival (clear of the promenade, the spawn and the garden's entry)
]);

// ---- slice 1's additions: what the hull, the quay and the lanes needed so that every wall is a wall and every edge a rim -----------------------------
export const FERRY_FUNNEL = freeze({ x: -38, z: 33, r: 0.9 }); // the ferry's plain funnel at the stern end of the open deck: drawn and solid
/** The bollards the quay really has: not on the ferry's berth (the hull is there) and not on the fish corner's door. */
export const bollardSpots = () => BOLLARDS.filter((b) => (b.x < -45 || b.x > -15) && Math.abs(b.x - FISH_CORNER.x) >= 2);
const block = (/** @type {string} */ id, /** @type {number} */ minX, /** @type {number} */ maxX, /** @type {number} */ minZ, /** @type {number} */ maxZ, /** @type {number} */ h, /** @type {number} */ colour) => freeze({ id, x: (minX + maxX) / 2, z: (minZ + maxZ) / 2, w: maxX - minX, d: maxZ - minZ, h, colour });
export const BLOCKS = freeze([ // the house blocks round the lanes: plain walls the lane, the steps and the garden's south edge stand against; solid (a ring of circles each)
  block('lane-west', -20, -14.2, 2, 17, 7, 0xd9b48a), // the lane's west wall (door 5), against the steps
  block('lane-east', -6, 2, 2, 22, 7.5, 0xc99a7a), // the lane's east wall (door 2)
  block('row-east', 4, 11, 0, 21, 6.5, 0xd8c29a), // across the alley from the lane
  block('row-north', 4, 11, -12, -4, 6, 0xcfae8c),
  block('row-west', -47, -37, 4, 22, 8, 0xc4a784), // west of the steps
  block('row-northwest', -47, -37, -12, 0, 6, 0xd2b392),
  block('garden-south-a', 15, 26, 18, 23, 5, 0xd8bf94), // the garden's south edge, either side of its quay entry
  block('garden-south-b', 35, 46, 18, 23, 5.5, 0xcaa782),
  block('garden-north', 31.7, 42.3, -13.9, -8.1, 4, 0xd2b392), // fills the pocket between the garden's two ramps, below the terrace (it was a walled-in yard no one could enter)
]);
export const LANE_WALL = freeze({ x: -13.9, z1: 22.5, z2: 27 }); // a thin wall at the lane's foot, west side (door 1's), between the lane and the spur path

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ---------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(3, [[-14.5, 33, 46, 33]]), // the quay promenade: east to west along the quay, past the fish corner to the gangway (it ended at the stern, through the ferry's hull and funnel)
  group(3, [[-16, 26, -46, 26]]), // the quay's west walk: round the ferry's berth on its landward side (the hull fills the promenade's line west of the gangway)
  group(3, [[-17, 27, -17, 20], [-17, 20, -10, 20]]), // the lane's spur: from the quay's west walk north to the lane's foot (it ran from the gangway's mouth, through the hull's corner)
  group(2.4, [[-10, 24, -10, 2]]), // the covered lane: south to north, between the walls of doors 1, 2 and 5
  group(2.4, [[-10, 20, -30, 20], [-30, 20, -30, 4]]), // the steps' walk: west from the lane's foot, then north up the steps (x -30, inside their 14 m: it was -34, on their edge)
  group(2.4, [[-30, 4, -30, -18], [-30, -18, 44, -18]]), // the terraces' path: from the steps' top east along the top to the garden's corner
  group(2.4, [[44, -18, 44, 14]]), // the garden's east path: south from the terrace to the garden's middle
  group(2.4, [[30, 8, 30, -6], [30, -6, 30, -18]]), // the garden's middle path: from door 4's wall north to the terrace path
  group(3, [[0, -18, 0, -35], [-40, -18, -40, -35]]), // the terraces' two ramps up (the plan had no way from the first band to the second and third)
  group(3, [[30, 26, 30, 8]]), // the garden's south entry, up from the quay to door 4 (the garden is a rise of 0.6 m, so it needs one)
  group(3, [[-14, -2, -20, -2]]), // the lane's north exit up onto the steps' landing (closes the loop: lane, landing, steps, spur)
  group(3, [[-24, 33, -14.5, 33]]), // the gangway: from the ferry's deck east to the promenade (3 m wide, as the spec says)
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

// ---- the zones the spec names ----------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze([
  Z('strait', 0, 39, 20, 'The Strait'),
  Z('quay', 0, 30, 24, 'The Ferry Quay'),
  Z('lane', -10, 14, 14, 'The Covered Spice Lane'),
  Z('steps', -27, 12, 12, 'The Washing Steps'),
  Z('terraces', 0, -28, 30, 'The Rooftop Terraces'),
  Z('garden', 30, 4, 16, 'The Tea Garden'),
]);
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the seeded trees and props: plane trees in the garden, gulls' perches; seeded streams ---------------------------------------------
const GREENS = freeze([0x6f8f5e, 0x7fa35e, 0x74975a]);
/** Where a tree may stand: inside the bounds, clear of the paths, the water and the ferry. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = ISTANBULCATS_BOUNDS;
  if (x < B.minX + 1.5 + r || x > B.maxX - 1.5 - r || z < B.minZ + 1.5 + r || z > B.maxZ - 1.5 - r) return false;
  if (pathGap(x, z) < 1 + r) return false;
  if (inWater(x, z)) return false;
  if (x > FERRY.x - FERRY.w / 2 - 1.5 - r && x < FERRY.x + FERRY.w / 2 + 1.5 + r && z > FERRY.z - FERRY.d / 2 - 1.5 - r && z < FERRY.z + FERRY.d / 2 + 1.5 + r) return false;
  if (Math.hypot(x - ISTANBULCATS_SPAWN.x, z - ISTANBULCATS_SPAWN.z) < 4) return false;
  return true;
}
function scatter(/** @type {number} */ seed, /** @type {number} */ count, /** @type {(i: number) => [number, number]} */ spot) {
  const rnd = mulberry32(seed);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < count; i++) {
    const [bx, bz] = spot(i);
    const x = bx + (rnd() - 0.5) * 1.2, z = bz + (rnd() - 0.5) * 1.2;
    const s = 1.5 + rnd() * 0.7;
    if (!room(x, z, 0.45 * s)) continue;
    out.push(freeze({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, s: Math.round(s * 100) / 100, colour: GREENS[Math.floor(rnd() * GREENS.length)] }));
  }
  return out;
}
/** The plane trees of the tea garden: three spots, jittered and filtered by room(). */
export function gardenTrees() {
  return scatter(0x9d3, PLANE_TREES.length, (i) => [PLANE_TREES[i].x, PLANE_TREES[i].z]);
}

// ---- everything solid: the railing, the ferry's hull, the lane's walls, the tanks, the chimneys, the trees ------------------------------
/** A box footprint as a ring of circle colliders round its edge (the walk knows circles only). */
function boxColliders(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ d) {
  const r = 0.9, ax = Math.max(0, w / 2 - r), az = Math.max(0, d / 2 - r);
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  const nx = Math.max(1, Math.ceil((2 * ax) / 1.2)), nz = Math.max(1, Math.ceil((2 * az) / 1.2));
  for (let i = 0; i <= nx; i++) for (const s of [-1, 1]) out.push({ x: Math.round((x - ax + (2 * ax * i) / nx) * 100) / 100, z: Math.round((z + s * az) * 100) / 100, r });
  for (let i = 1; i < nz; i++) for (const s of [-1, 1]) out.push({ x: Math.round((x + s * ax) * 100) / 100, z: Math.round((z - az + (2 * az * i) / nz) * 100) / 100, r });
  for (let ix = 1; ix < nx; ix++) for (let iz = 1; iz < nz; iz++) out.push({ x: Math.round((x - ax + (2 * ax * ix) / nx) * 100) / 100, z: Math.round((z - az + (2 * az * iz) / nz) * 100) / 100, r });
  return out;
}
/** The ferry's hull as a rim of circle colliders round its edge: the open deck inside stays free ground (the cat walks on it and sits). */
function ferryHull() {
  const r = 0.5, ax = FERRY.w / 2 - r, az = FERRY.d / 2 - r;
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  const nx = Math.ceil((2 * ax) / 1.2), nz = Math.ceil((2 * az) / 1.2);
  for (let i = 0; i <= nx; i++) for (const s2 of [-1, 1]) out.push({ x: Math.round((FERRY.x - ax + (2 * ax * i) / nx) * 100) / 100, z: Math.round((FERRY.z + s2 * az) * 100) / 100, r });
  for (let i = 1; i < nz; i++) for (const s2 of [-1, 1]) out.push({ x: Math.round((FERRY.x + s2 * ax) * 100) / 100, z: Math.round((FERRY.z - az + (2 * az * i) / nz) * 100) / 100, r });
  return out.filter((c) => !(c.x > -17.5 && c.x < -15.5 && Math.abs(c.z - 33) < 2)); // the gangway's mouth stays open: the rim never blocks the walk from the promenade onto the deck
}

/** The thin wall at the lane's foot: small posts every 0.6 m. */
function laneWall() {
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  for (let z = LANE_WALL.z1; z <= LANE_WALL.z2 + 0.01; z += 0.6) out.push({ x: LANE_WALL.x, z: Math.round(z * 100) / 100, r: 0.3 });
  return out;
}

/** Everything solid, as { x, z, r } circles: the railing (posts every 0.8 m, no gap), the ferry's hull rim, the lane's walls with door gaps, the tanks, the chimneys and the trees. */
export function istanbulCatsColliders() {
  const rail = [];
  for (let x = RAIL.fromX; x <= RAIL.toX + 0.01; x += 0.8) rail.push({ x: Math.round(x * 100) / 100, z: RAIL.z, r: 0.2 }); // the railing: posts every 0.8 m, continuous, never a gap (the spec: no way into the water)
  const walls = [];
  for (const [x1, z1, x2, z2] of GARDEN_WALLS.map((w) => [w.x1, w.z1, w.x2, w.z2])) { // the garden's stone walls: two runs, each with a gap where the middle path crosses (x 30)
    const len = Math.hypot(x2 - x1, z2 - z1), n = Math.ceil(len / 0.8);
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t;
      if (Math.abs(x - 30) < 1.8) continue; // the gap where the garden's middle path meets the wall
      walls.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, r: 0.3 });
    }
  }
  return [
    ...rail,
    ...ferryHull(), // the ferry's hull: a rim of colliders round its edge; its open deck (10 x 8 m) stays walkable ground
    ...LANE_SACKS.map((s) => ({ x: s.x, z: s.z, r: s.r })), // the sacks at the lane's walls: solid, low
    ...WATER_TANKS.map((t) => ({ x: t.x, z: t.z, r: t.r })), // the water tanks: solid
    ...CHIMNEYS.map((c) => ({ x: c.x, z: c.z, r: c.r })), // the chimneys: solid
    ...gardenTrees().map((t) => ({ x: t.x, z: t.z, r: Math.round(0.2 * t.s * 100) / 100 })), // the plane trees' trunks: solid (0.2 m at scale 1: the new trunk's radius, half round one's)
    ...walls,
    { x: FERRY_FUNNEL.x, z: FERRY_FUNNEL.z, r: FERRY_FUNNEL.r }, // the ferry's funnel
    ...bollardSpots().map((b) => ({ x: b.x, z: b.z, r: 0.2 })), // the bollards: hip-high posts, solid
    ...BLOCKS.flatMap((b) => boxColliders(b.x, b.z, b.w, b.d)), // the house blocks: walls the cat cannot walk through
    ...laneWall(),
    ...CRATES.map((c) => ({ x: c.x, z: c.z, r: Math.round(c.s * 0.62 * 100) / 100 })), // the crates: solid
    ...BENCHES.flatMap((b) => [-0.6, 0, 0.6].map((dx) => ({ x: Math.round((b.x + dx) * 100) / 100, z: b.z, r: 0.35 }))), // the benches: solid, a run of three posts each
  ];
}

// ---- the look: always dusk (a gold-to-violet sky), the lamps part of the round ----------------------------------------------------------
export const LOOK = freeze({
  top: 0x6a5a8e, horizon: 0xe8b86a, // a gold-to-violet sky: the world is always dusk (the spec's section 6)
  ground: 0xb8a888, quay: 0xc9b98a, path: 0xd8c9a0,
  water: 0x8a9ab8, // the strait: a wide, calm strait at dusk
  hull: 0xf2ede0, band: 0xc0392b, // the ferry: white hull, a red band, no name, no flag
  lamp: 0xffd9a0, // the warm lamps: the lane's hanging lamps, the door lamps, the deck lamp
});
export const ISTANBULCATS_POIS = freeze([
  [20, 34], // the spawn: on the quay in front of the fish corner
  [20, 34.8], // the fish corner: door 3, the first plate
  [-10, 14], // the covered spice lane: the heart (the lane's path runs through it)
  [30, 4], // the tea garden: the cat wall, door 4 (the garden's middle path runs through it)
  [-30, 33], // the ferry's deck: the end of the round
  [-27, 12], // the washing steps: the climb (the steps' path runs beside it)
  [0, -28], // the rooftop terraces: the place to look from (the terrace path runs beside it)
].map(([x, z]) => freeze({ x, z })));
