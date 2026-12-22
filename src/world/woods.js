import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as b from './builder.js'; import { tread } from './water.js';
import { addTrails } from './pathribbon.js';
import { litMaterial, surfaceProps } from '../render/materials.js';
import { createWater } from '../render/water.js';
import { mulberry32, seedFromCode } from '../rng.js';
import { segDist } from '../segdist.js';
import { GOLD_MICE } from '../goldmice.js';
import { addIslandView, islandKeepLow } from './lake.js';
import { addCamp, campLayout } from './camp.js';
import { withLocalUuids } from './localuuids.js';
import { DISCS } from '../rivalclans.js';
import { tintGround, once } from './dressing.js';
import { forestFloorMesh, woodsFloorTint } from './forestfloor.js';
import { dressWoods } from './woodsgroundkit.js';
import { woodsBeauty } from './woodsbeauty.js'; import { addFireflies } from './woodsfireflies.js'; import { addUndergrowth } from './woodsundergrowth.js'; import { addWoodsLeaves, addWoodsSway } from './woodswind.js'; import { addRockBark } from './woodsrockbark.js';
import { phrase } from '../clanphrases.js';
import { growOn } from '../grow.js';
import { coreStreams, streamTree, streamSmall } from './streamcore.js';
import * as south from './woodssouth.js'; import { dressGreatOak, dressFallenLog } from './woodslandmark.js';

// =============================================================================
// The Woods.
//
// The first map drawn from her own board of the clan lands (spec §3): an oak
// wood with a sunny clearing in the middle, the lake to the north-west, the
// pond on the west edge and the river running along the north. Coordinates
// are metres, x east and z south, so north is -z, as the corner map draws it.
//
// WHERE ITS EDGES FACE. Each edge looks like the place over it:
//   * east is Twolegplace. The cat spawns on the short path where it comes in
//     through the garden fence, and the horizon there carries rooftops;
//   * north is the Moor. The river turns north up the east side of the glade
//     and leaves the map there, and the hills beyond are heather-tinted;
//   * west is the River and Marshes. The pond sits on the edge, shared with
//     them, and the river runs off west out of it;
//   * north-west is the lake, opening out past the map with the island and
//     its big tree out on the water.
//
// WHY THE DECKS EXIST. Water stops a cat (v19), and the river cuts the glade
// in the north off from the rest of the Woods: river-west along its south side,
// river-north along its east, the lake on the rest. So each reach carries one
// dry crossing, the fallen-log bridge and the stepping stones, and those two
// are the ONLY ways in. Sea Legs is a shortcut, never a key: nothing a kid
// must reach is cut off except through a deck. test/woods.test.js floods the
// walkable ground from the spawn and proves it, and that with the decks taken
// away the glade can't be reached.
//
// Each deck record is the part of its crossing the kids can SEE above the
// water, not a wider rectangle around it, so a cat standing on a deck is
// standing on log or stone, never on water beside it.
//
// Nothing here reads which way the game is being played: the Woods builds the
// same for everyone (plan, Global Constraints).
// =============================================================================

// Where a walk places the cat: the short path, just inside the garden fence.
export const SPAWN = Object.freeze({ x: 44, z: 12 });

const BOUNDS = Object.freeze({ minX: -50, maxX: 50, minZ: -50, maxZ: 50 });

// The log bridge over river-west: a great fallen oak, 3 m through, with its
// top hewn flat and 1.9 m wide (builder.logBridge), level at LOG_TOP. The deck
// is the middle 1.8 m of that flat, so a cat on the deck is on the log, and it
// is wide enough that a thumb on the stick doesn't bounce off the bank. The
// trunk runs 1.5 m onto each bank so the crossing starts on dry ground.
// test/woods.test.js raycasts the built log across the whole deck.
const LOG_X = -4.5;
const LOG_W = 3.0;
const LOG_FLAT = 1.9;
const LOG_TOP = 0.16;
const LOG_HALF = 0.9;
const LOG_BRIDGE = Object.freeze({ minX: LOG_X - LOG_HALF, maxX: LOG_X + LOG_HALF, minZ: -15.5, maxZ: -7.5 }); tread(LOG_BRIDGE, LOG_TOP);

// The stepping stones over river-north: fourteen broad flat stones in a
// straight line at z -29, from bank to bank, set close and staggered in height
// so they overlap without a gap of open water anywhere along the strip the
// deck covers (1.5 m wide; test/woods.test.js raycasts it). The deck has to be
// as wide as the stones look, or a cat walking on their visible edge is
// stopped by the water. Rounder stones (16 sides, not 8), set closer and with
// no sideways jitter, keep the dry edge within about 8 cm of where the stones
// leave the water (±0.83), so the deck can reach ±0.75 and never past them.
const STONES_Z = -29;
const STONES = { n: 14, rMin: 0.88, rMax: 0.9, jitter: 0, stagger: 0.03, sides: 16 };
const STONES_HALF = 0.75;
const STEPPING_STONES = Object.freeze({
  minX: 16.5, maxX: 24.5, minZ: STONES_Z - STONES_HALF, maxZ: STONES_Z + STONES_HALF,
}); tread(STEPPING_STONES, 0.115, { minX: 16.2, maxX: 24.8, minZ: STONES_Z - 0.8, maxZ: STONES_Z + 0.8 }); // the drawn stones: she walks on their tops

// The waters. Every footprint runs on past the bounds where its water does,
// so the lake opens out to the horizon and the river leaves the map west and
// north rather than stopping at a wall.
const LAKE = Object.freeze({ id: 'lake', kind: 'rect', minX: -120, maxX: -14, minZ: -120, maxZ: -34, shallow: 1.2 });
const POND = Object.freeze({ id: 'pond', kind: 'circle', x: -44, z: -6, r: 6, shallow: 1.2 });
// It runs past the west bound, so the river (not one tangent point of the
// pond) is what separates the glade from the south along the west edge.
const RIVER_WEST = Object.freeze({
  id: 'river-west', kind: 'rect', minX: -120, maxX: 23, minZ: -14, maxZ: -9, shallow: 1.2,
  decks: Object.freeze([LOG_BRIDGE]),
});
// Turns north to the Moor.
const RIVER_NORTH = Object.freeze({
  id: 'river-north', kind: 'rect', minX: 18, maxX: 23, minZ: -120, maxZ: -9, shallow: 1.2,
  decks: Object.freeze([STEPPING_STONES]),
});

export const WOODS_WATERS = Object.freeze([LAKE, POND, RIVER_WEST, RIVER_NORTH]);

// The horizon band (see the note at its scene.add in build). Polish "edges":
// the strip past the ground's edge is the ground's own colour, and woodland
// scrub lines the edge, keeping off every water (the rivers too, which the
// band's own `avoid` leaves out).
export const WOODS_HORIZON = Object.freeze({
  kind: 'hills', inner: 56, outer: 116, height: 7, wavelength: 34,
  color: 0x5d8a55, salt: 31, avoid: Object.freeze([LAKE]), keepLow: islandKeepLow('woods'),
  sideTints: Object.freeze({ north: 0x9a8a9c, east: 0x7e9a6e, south: 0x4f7a48, west: 0x8fa070 }),
  // Cottages sunk behind the crest (polish-places); `legacyHeight` is the
  // height the skyline blocks they replaced were built at, which the band
  // still uses for its throwaway block pass so the Woods' pinned Math.random
  // draw count does not move (builder.js horizonBand, rooftops).
  rooftops: Object.freeze({ from: 0.1, to: 0.25, count: 14, height: 3.6, style: 'houses', legacyHeight: 6 }),
  // the ground's own base: its tint fades back to 1 at its edge (build)
  nearColor: 0x547f3e,
  edge: Object.freeze({ half: 60, style: 'scrub', avoid: WOODS_WATERS }),
});

// How each water is drawn. One peaty green-blue for all of it, because the
// pond, the river and the lake are one water. The heights differ where the
// footprints overlap (the pond over the river, river-west over river-north)
// so the overlapping planes never fight for the same pixel; 1 cm apart is far
// more than the depth buffer needs at walk distances.
//
// `shores` lists only the edges a cat can see: an edge 70 m out past the
// bounds is open water to the horizon, not a bank, and painting foam on it
// would be a lie (water.js's createWater note; the Seaside does the same).
// Where two footprints overlap, the lower one's edge inside the upper one is
// hidden under it.
const WATER_COLOR = 0x5f98a8;
const WATER_LOOK = {
  lake: { y: 0.03, shores: ['maxX', 'maxZ'], foamStrength: 0.22 },
  pond: { y: 0.04, foamStrength: 0.22 },
  'river-west': { y: 0.03, shores: ['minZ', 'maxZ', 'maxX'], foamStrength: 0.08 },
  'river-north': { y: 0.02, shores: ['minX', 'maxX', 'maxZ'], foamStrength: 0.08 },
};

// The paths, as [x1, z1, x2, z2] centreline segments, all 3 m wide. The
// short path comes in from Twolegplace to the clearing; the long path runs
// along the south edge toward the River and Marshes; the north path runs up
// the east side to the Moor; the glade path goes from the clearing over the
// log bridge to the lakeshore (the bridge itself is the gap between its two
// segments).
export const WOODS_PATHS = Object.freeze([
  [50, 12, 26, 6], [26, 6, 6, 10],
  [50, 40, 0, 44], [0, 44, -50, 40],
  [46, 12, 46, -50],
  [6, 10, -4.5, -6], [-4.5, -17, -18, -24],
].map((s) => Object.freeze(s)));
const PATH_W = 3;
const PATH_STYLE = { surface: 'sand', color: 0x9c7c58 };

// The sunny clearing: no trees. Exported read-only for the tests.
export const CLEARING = Object.freeze({ x: 4, z: 12, r: 9 });

// The fallen log on the edge of the clearing, a seat and a first hop.
// Exported read-only for the tests.
export const FALLEN_LOG = Object.freeze({ x: -2, z: 16, length: 5, yaw: 0.3 });

// --- the things to find ------------------------------------------------------
// Laid out before the trees and the undergrowth, because KEEP_CLEAR (below) is
// built from these very records: whatever a kid hunts for, nothing grows on it.

// The nine points of interest the race and the quests draw on. Each stands at
// least 2 m from the water and far enough from every trunk and rock that
// spots.js's clearSpot leaves it exactly where it is, so a race ring stands on
// its POI (test/woods.test.js checks both, and floods each one from the spawn).
const POIS = [
  [4, 12], [-30, 2], [-20, -24], [30, -24], [36, 30], [-12, 32], [-36, 22], [16, -2], [40, -40],
].map(([x, z]) => ({ x, z }));

const SCENICS = [
  { id: 'lake-view', x: -26, z: -30, label: 'the lakeshore' },
  { id: 'woods-pond', x: -34, z: -2, label: 'the pond on the border' },
  { id: 'great-oak', x: 6, z: 23, get label() { return phrase('landmark.woods.oak'); } },
];

const COLLECTIBLES = [
  { id: 'woods-find-1', x: -8, z: 26, label: 'a glossy acorn' },
  { id: 'woods-find-2', x: 30, z: -34, label: 'a jay feather' },
  { id: 'woods-find-3', x: -28, z: -20, label: 'a snail shell by the river' },
  { id: 'woods-find-4', x: 32, z: 24, label: 'a dry oak leaf, just right for a nest' },
  // on the Lookout Rocks' first rock, so one hop up
  { id: 'woods-find-5', x: -22, z: -26, y: 0.72, label: 'a ball of moss on the lookout rock' },
];

// The two climb chains, two hops each, the shape the park's oak and the
// seaside's dune use. The Great Oak: a mossy boulder at the foot of the
// biggest tree in the wood, then its low branch, 2.13 m across and 1.38 m up
// from the boulder (inside the 2.6 reach and the 1.6 climb), and at 2.1 too
// high to reach from the grass. Lookout Rocks on the lakeshore: a low rock,
// then a tall one 1.41 m across and 1.18 m up. A golden mouse sits on each top
// (src/goldmice.js). The colliders sit under the perches, so a cat walks round
// the rocks and up onto them.
const GREAT_OAK = { x: 9.6, z: 21.4, scale: 1.6, r: 0.8 };
const CHAIN_ROCKS = [
  { x: 8, z: 20, r: 0.7 },
  { x: -22, z: -26, r: 0.7 },
];
const OAK_ROOT = { x: 8.77, z: 20.67, r: 0.35 };
const LOOKOUT_TOP = { x: -23, z: -27, y: 1.9, r: 0.9, rTop: 0.75, rBottom: 1.0 };
const CHAIN_PERCHES = [
  { x: 8, z: 20, y: 0.72, kind: 'stone' },
  { x: GREAT_OAK.x, z: GREAT_OAK.z, y: 2.1, kind: 'tree', get label() { return phrase('landmark.woods.oakLookout'); }, vantage: true },
  { x: -22, z: -26, y: 0.72, kind: 'stone' },
  { x: LOOKOUT_TOP.x, z: LOOKOUT_TOP.z, y: LOOKOUT_TOP.y, kind: 'stone', label: 'lookout rocks', vantage: true },
];

// The bushes the third golden mouse hides among. A bush has no collider, as
// in the park: a cat pushes through to the mouse.
const GOLD_BUSHES = [[-36, 28], [-40, 28], [-38, 33]];

const PUDDLES = [{ x: 20, z: 34, r: 0.9 }, { x: -16, z: 6, r: 0.8 }];

// Places a tree must keep 4 m from, and every fern and bramble its own
// distance (FERN.clear, BRAMBLE.clear), so nothing the kids look for is
// hidden in a trunk, under a canopy or under a frond: every POI (and so every
// race ring), scenic, collectible, golden mouse, chain perch, the bushes the
// hidden mouse needs, the puddles and the spawn. Built from the records
// themselves, so a find can never move without its clearance moving with it.
// The fallen log is kept clear along its length, below.
const KEEP_CLEAR = [
  ...POIS, ...SCENICS, ...COLLECTIBLES, ...GOLD_MICE.woods, ...CHAIN_PERCHES,
  ...GOLD_BUSHES.map(([x, z]) => ({ x, z })), ...PUDDLES, SPAWN,
].map(({ x, z }) => [x, z]);


// The fallen log's two ends: it lies along its local z, turned to `yaw`.
function fallenLogEnds() {
  const h = FALLEN_LOG.length / 2;
  const sx = Math.sin(FALLEN_LOG.yaw), sz = Math.cos(FALLEN_LOG.yaw);
  return [FALLEN_LOG.x - sx * h, FALLEN_LOG.z - sz * h, FALLEN_LOG.x + sx * h, FALLEN_LOG.z + sz * h];
}

// How far (x, z) is from the nearest water's edge, decks ignored: a deck is
// dry for a cat but it is still a river for a tree.
const waterDist = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(...WOODS_WATERS.map((w) => b.waterGap(w, x, z)));

// Distance from (x, z) to an axis-aligned rectangle (0 inside it).
const rectDist = (/** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ d, /** @type {number} */ x, /** @type {number} */ z) => Math.hypot(
  Math.max(d.minX - x, 0, x - d.maxX), Math.max(d.minZ - z, 0, z - d.maxZ));
const DECKS = [LOG_BRIDGE, STEPPING_STONES];

// A tree's clearance from a path's centreline grows with the tree: the
// path's half-width, then the canopy's reach (builder.tree's 1.6 m blob,
// scaled with the tree, and low enough to be at camera height), then half a
// metre, so the camera following the cat down a path never ends up inside
// a canopy.
const pathClearance = (/** @type {number} */ scale) => PATH_W / 2 + 1.6 * scale + 0.5;

function treeFits(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ scale) {
  if (waterDist(x, z) < 3) return false;
  // the crossings stay open to see from the paths and the banks
  if (DECKS.some((d) => rectDist(d, x, z) < 4)) return false;
  if (WOODS_PATHS.some((s) => segDist(x, z, ...s) < pathClearance(scale))) return false;
  if (KEEP_CLEAR.some(([px, pz]) => Math.hypot(x - px, z - pz) < 4)) return false;
  if (segDist(x, z, ...fallenLogEnds()) < 4) return false;
  return Math.hypot(x - CLEARING.x, z - CLEARING.z) >= CLEARING.r;
}

// Rounded so the spots are clean data (they end up in colliders and perches).
const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// The scenery trees: an 8 m grid, each cell's tree jittered up to 2.5 m, kept
// only where it fits, so the canopies close over the cat between the paths
// and the clearing opens to the sky. Seeded by name rather than drawn from the
// walk's rng, so every walk and both co-walkers get the same wood. Every cell
// draws its three numbers whether or not its tree is kept, so moving one
// clearance never reshuffles the rest of the wood.
//
// The cap is the budget: each tree is two meshes and two shadow casters, and
// 80 of them keeps the Woods inside the Cozy Neighborhood's merged ceiling of
// 205 casters with room to spare (test/budget.test.js).
const TREE_CELL = 8;
const TREE_JITTER = 2.5;
const MAX_TREES = 80;
export function woodsTreeSpots() {
  const rng = mulberry32(seedFromCode('woods-trees'));
  const spots = [];
  for (let gz = BOUNDS.minZ + TREE_CELL / 2; gz < BOUNDS.maxZ; gz += TREE_CELL) {
    for (let gx = BOUNDS.minX + TREE_CELL / 2; gx < BOUNDS.maxX; gx += TREE_CELL) {
      const x = r2(gx + (rng() * 2 - 1) * TREE_JITTER);
      const z = r2(gz + (rng() * 2 - 1) * TREE_JITTER);
      const scale = r2(1.0 + 0.6 * rng());
      if (spots.length < MAX_TREES && treeFits(x, z, scale)) spots.push({ x, z, scale });
    }
  }
  return spots;
}

// A few big old oaks (polish-canopies): up to five of the wood's trees, the
// ones nearest the camp or the trail (within OLD_OAK_CAMP of the camp centre
// or OLD_OAK_PATH of a path), become the wider, darker 'old' canopy, so the
// places the kids pass most have a landmark crown. Ranked by a hash, at least
// OLD_OAK_APART apart, and never inside the camp's own disc (the crown is
// wide). Pure: returns a Set of indices into the spots list.
const OLD_OAK_CAMP = 16;
const OLD_OAK_PATH = 6;
const OLD_OAK_APART = 7;
const OLD_OAK_MAX = 5;
export function woodsOldOaks(/** @type {import('../types/woods.js').Spot[]} */ spots) {
  const L = /** @type {NonNullable<ReturnType<typeof campLayout>>} */ (campLayout('woods'));
  const disc = DISCS.woods;
  const near = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - L.cx, z - L.cz) <= OLD_OAK_CAMP || WOODS_PATHS.some((s) => segDist(x, z, ...s) <= OLD_OAK_PATH);
  const free = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - L.cx, z - L.cz) > disc.r && Math.hypot(x - L.den.x, z - L.den.z) > L.den.r + 1 && Math.hypot(x - L.rock.x, z - L.rock.z) > L.rock.r + 1;
  const ranked = spots
    .map((/** @type {import('../types/woods.js').Spot} */ { x, z }, /** @type {number} */ i) => ({ x, z, i, h: b.hash01(x, z, 77) }))
    .filter((/** @type {import('../types/woods.js').Spot} */ { x, z }) => near(x, z) && free(x, z))
    .sort((/** @type {{ h: number, i: number }} */ p, /** @type {{ h: number, i: number }} */ q) => q.h - p.h || p.i - q.i);
  const taken = /** @type {(import('../types/woods.js').Spot & { i: number })[]} */ ([]);
  for (const c of ranked) {
    if (taken.length >= OLD_OAK_MAX) break;
    if (taken.every((t) => Math.hypot(t.x - c.x, t.z - c.z) >= OLD_OAK_APART)) taken.push(c);
  }
  return new Set(taken.map((t) => t.i));
}

// The undergrowth: ferns all through the wood and a few bramble thickets,
// seeded by name like the trees. None has a collider (a cat pushes through),
// and every clump keeps off the paths, the decks, the water's edge, the
// spawn, the clearing and every KEEP_CLEAR place, so nothing the kids walk to
// or look for is hidden. The brambles stand taller (under a metre), so they
// keep further back: from the paths, and well away from the crossings, so the
// log and the stones stay in sight from the path.
const FERN = { cell: 4, jitter: 1.5, keep: 0.55, path: 2.3, water: 1.5, deck: 3, clear: 3, spawn: 4, trunk: 1 };
const BRAMBLE = { cell: 9, jitter: 2.5, keep: 0.6, path: 3.8, water: 2.5, deck: 7, clear: 4.5, spawn: 7, trunk: 1.6 };
function undergrowthFits(/** @type {number} */ x, /** @type {number} */ z, /** @type {typeof FERN} */ rule, /** @type {import('../types/woods.js').TreeSpot[]} */ trees) {
  if (x < BOUNDS.minX || x > BOUNDS.maxX || z < BOUNDS.minZ || z > BOUNDS.maxZ) return false;
  if (waterDist(x, z) < rule.water) return false;
  if (DECKS.some((d) => rectDist(d, x, z) < rule.deck)) return false;
  if (WOODS_PATHS.some((s) => segDist(x, z, ...s) < rule.path)) return false;
  if (KEEP_CLEAR.some(([px, pz]) => Math.hypot(x - px, z - pz) < rule.clear)) return false;
  if (Math.hypot(x - SPAWN.x, z - SPAWN.z) < rule.spawn) return false;
  if (segDist(x, z, ...fallenLogEnds()) < rule.clear) return false;
  if (trees.some((/** @type {import('../types/woods.js').TreeSpot} */ t) => Math.hypot(x - t.x, z - t.z) < rule.trunk * t.scale)) return false;
  return Math.hypot(x - CLEARING.x, z - CLEARING.z) >= CLEARING.r;
}
function scatter(/** @type {() => number} */ rng, /** @type {typeof FERN} */ rule, /** @type {import('../types/woods.js').TreeSpot[]} */ trees) {
  const spots = [];
  for (let gz = BOUNDS.minZ + rule.cell / 2; gz < BOUNDS.maxZ; gz += rule.cell) {
    for (let gx = BOUNDS.minX + rule.cell / 2; gx < BOUNDS.maxX; gx += rule.cell) {
      const x = r2(gx + (rng() * 2 - 1) * rule.jitter);
      const z = r2(gz + (rng() * 2 - 1) * rule.jitter);
      const keep = rng() < rule.keep;
      if (keep && undergrowthFits(x, z, rule, trees)) spots.push({ x, z });
    }
  }
  return spots;
}
export function woodsUndergrowth() {
  const rng = mulberry32(seedFromCode('woods-undergrowth'));
  const trees = woodsTreeSpots();
  const ferns = scatter(rng, FERN, trees);
  const brambles = scatter(rng, BRAMBLE, trees);
  return { ferns, brambles };
}

// The forest floor (forestfloor.js): fallen leaves round every trunk, moss at
// the trees' feet and along the fallen log, mushrooms, bluebell patches and
// foxgloves at the edges of the trees. Seeded by name like the undergrowth,
// and every random number is drawn whether or not its bit is kept, so one
// rule moving never reshuffles the rest. The leaves lie flat, so they only
// keep off the paths, the water's edge and the camp; every standing bit keeps
// the ferns' rules (FERN), bar two: the moss at a tree's foot touches its
// trunk, and the moss and mushrooms by the fallen log sit beside it (the
// ferns keep 3 m off the log, and it lies in the clearing's edge).
const FLOOR_LEAF_PATH = PATH_W / 2 + 0.15;
// Leaves per tree (times its scale), piled near the trunk: three in four
// within 1.6 m (scaled), the rest out to 2.6 m, none hidden inside the trunk.
// FLOOR_LEAVES spots are drawn per tree and every second one is laid, two
// triangles each (forestfloor.js leaf): sized to the Woods' triangle cap
// (58,500), and the rest of the floor draws the same numbers it always did.
const FLOOR_LEAVES = 30;
const FLOOR_LEAF_EVERY = 2;
const CAMP_DISC = (() => {
  const L = /** @type {NonNullable<ReturnType<typeof campLayout>>} */ (campLayout('woods'));
  return { x: L.cx, z: L.cz, r: DISCS.woods.r };
})();
const inCamp = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - CAMP_DISC.x, z - CAMP_DISC.z) < CAMP_DISC.r;
const inBounds = (/** @type {number} */ x, /** @type {number} */ z) => x >= BOUNDS.minX && x <= BOUNDS.maxX && z >= BOUNDS.minZ && z <= BOUNDS.maxZ;
function leafFits(/** @type {number} */ x, /** @type {number} */ z) {
  if (!inBounds(x, z) || inCamp(x, z)) return false;
  if (waterDist(x, z) < 0.6) return false;
  return !WOODS_PATHS.some((s) => segDist(x, z, ...s) < FLOOR_LEAF_PATH);
}
// FERN's rules without the trunk, the log and the clearing.
function besideFits(/** @type {number} */ x, /** @type {number} */ z) {
  if (!inBounds(x, z) || inCamp(x, z)) return false;
  if (waterDist(x, z) < FERN.water) return false;
  if (DECKS.some((d) => rectDist(d, x, z) < FERN.deck)) return false;
  if (WOODS_PATHS.some((s) => segDist(x, z, ...s) < FERN.path)) return false;
  if (KEEP_CLEAR.some(([px, pz]) => Math.hypot(x - px, z - pz) < FERN.clear)) return false;
  return Math.hypot(x - SPAWN.x, z - SPAWN.z) >= FERN.spawn;
}
// Beside a path (beauty round): just off the track, off the water, the decks,
// the camp, every find and the spawn.
function edgeFits(/** @type {number} */ x, /** @type {number} */ z) {
  if (!inBounds(x, z) || inCamp(x, z)) return false;
  if (waterDist(x, z) < 1) return false;
  if (DECKS.some((d) => rectDist(d, x, z) < 1.5)) return false;
  if (KEEP_CLEAR.some(([px, pz]) => Math.hypot(x - px, z - pz) < 1.6)) return false;
  return Math.hypot(x - SPAWN.x, z - SPAWN.z) >= 3;
}
const floorFits = (/** @type {number} */ x, /** @type {number} */ z, /** @type {import('../types/woods.js').TreeSpot[]} */ trees) => !inCamp(x, z) && undergrowthFits(x, z, FERN, trees);
const r3 = (/** @type {number} */ v) => Math.round(v * 1000) / 1000;
export function woodsFloor() {
  const rng = mulberry32(seedFromCode('woods-floor'));
  const trees = woodsTreeSpots();
  const leaves = [];
  const moss = /** @type {import('../types/woods.js').FloorBit[]} */ ([]);
  const mushrooms = /** @type {import('../types/woods.js').FloorBit[]} */ ([]);
  const bluebells = /** @type {import('../types/woods.js').FloorBit[]} */ ([]);
  const foxgloves = /** @type {import('../types/woods.js').FloorBit[]} */ ([]);
  const around = (/** @type {import('../types/woods.js').TreeSpot} */ t, /** @type {number} */ dMin, /** @type {number} */ dMax) => {
    const a = rng() * Math.PI * 2;
    const d = (dMin + (dMax - dMin) * rng()) * t.scale;
    return { x: r2(t.x + Math.cos(a) * d), z: r2(t.z + Math.sin(a) * d), a: r3(a) };
  };

  // leaves, piled round each trunk
  for (const t of trees) {
    const n = Math.round(FLOOR_LEAVES * t.scale);
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2;
      const near = rng() < 0.75;
      const d = (0.4 + (near ? 1.2 : 2.2) * Math.sqrt(rng())) * t.scale;
      const yaw = rng() * Math.PI * 2;
      const s = 0.85 + 0.3 * rng();
      const x = r2(t.x + Math.cos(a) * d);
      const z = r2(t.z + Math.sin(a) * d);
      if (i % FLOOR_LEAF_EVERY === 0 && leafFits(x, z)) leaves.push({ x, z, s: r2(s), a: r3(yaw) });
    }
  }

  // moss at the foot of about half the trees, and a mushroom cluster at
  // every sixth
  trees.forEach((t, i) => {
    const has = rng() < 0.5;
    const two = rng() < 0.5;
    for (let k = 0; k < 2; k++) {
      const p = around(t, 0.6, 0.9);
      const s = r2(0.8 + 0.4 * rng());
      if (has && (k === 0 || two) && besideFits(p.x, p.z)) moss.push({ ...p, s });
    }
    if (i % 6 === 0) {
      let placed = false;
      for (let k = 0; k < 3; k++) {
        const p = around(t, 1.05, 1.35);
        if (!placed && floorFits(p.x, p.z, trees)) {
          mushrooms.push({ ...p, s: 1 });
          placed = true;
        }
      }
    }
  });

  // moss and mushrooms beside the fallen log: along its length, either side
  const [x1, z1, x2, z2] = fallenLogEnds();
  const ux = (x2 - x1) / FALLEN_LOG.length;
  const uz = (z2 - z1) / FALLEN_LOG.length;
  const beside = (/** @type {number} */ along, /** @type {number} */ side, /** @type {number} */ out) => {
    const x = r2(FALLEN_LOG.x + ux * along * FALLEN_LOG.length + uz * side * out);
    const z = r2(FALLEN_LOG.z + uz * along * FALLEN_LOG.length - ux * side * out);
    return { x, z };
  };
  [[-0.32, 1], [0.08, -1], [0.38, 1]].forEach(([along, side]) => {
    const p = beside(along, side, 0.5 + 0.1 * rng());
    const s = r2(0.85 + 0.3 * rng());
    if (besideFits(p.x, p.z)) moss.push({ ...p, s, a: r3(rng() * Math.PI * 2) });
  });
  [[-0.42, -1], [-0.1, 1], [0.22, -1], [0.46, 1]].forEach(([along, side]) => {
    const p = beside(along, side, 0.62 + 0.12 * rng());
    const a = r3(rng() * Math.PI * 2);
    if (besideFits(p.x, p.z)) mushrooms.push({ ...p, s: 1, a });
  });

  // bluebells: six patches of five, the patch centres scattered as the ferns
  // are but kept to the edges of the trees (2-4.5 m out from a trunk)
  const centres = [];
  for (let gz = BOUNDS.minZ + 6; gz < BOUNDS.maxZ; gz += 12) {
    for (let gx = BOUNDS.minX + 6; gx < BOUNDS.maxX; gx += 12) {
      const x = r2(gx + (rng() * 2 - 1) * 4);
      const z = r2(gz + (rng() * 2 - 1) * 4);
      const rank = rng();
      const edge = trees.some((t) => {
        const d = Math.hypot(x - t.x, z - t.z);
        return d >= 2 * t.scale && d <= 4.5 * t.scale;
      });
      if (edge && floorFits(x, z, trees)) centres.push({ x, z, rank });
    }
  }
  centres.sort((p, q) => p.rank - q.rank);
  for (const c of centres.slice(0, 6)) {
    let got = 0;
    for (let k = 0; k < 10; k++) {
      const a = rng() * Math.PI * 2;
      const d = k === 0 ? 0 : 0.35 + 1.1 * rng();
      const x = r2(c.x + Math.cos(a) * d);
      const z = r2(c.z + Math.sin(a) * d);
      const s = r2(0.85 + 0.3 * rng());
      if (got < 5 && floorFits(x, z, trees) && !bluebells.some((b2) => Math.hypot(b2.x - x, b2.z - z) < 0.3)) {
        bluebells.push({ x, z, s, a: r3(a) });
        got++;
      }
    }
  }

  // foxgloves: eight, singly at the edges of the trees, well apart
  const order = trees.map((t) => ({ t, rank: rng() })).sort((p, q) => p.rank - q.rank);
  for (const { t } of order) {
    const p = around(t, 1.6, 2.4);
    const s = r2(0.85 + 0.2 * rng());
    if (foxgloves.length < 8 && floorFits(p.x, p.z, trees)
      && !foxgloves.some((f) => Math.hypot(f.x - p.x, f.z - p.z) < 8)) foxgloves.push({ ...p, s });
  }

  return { leaves, moss, mushrooms, bluebells, foxgloves };
}

// Reeds, a clump every 2.5 m: round the pond's east half, along the
// lakeshore, and along both banks of the river. Each clump stands just on the
// bank, and none within 1.5 m of a deck, so the crossings stay clear to see
// and to walk onto.
const REED_STEP = 2.5;
function reedSpots() {
  const spots = /** @type {import('../types/woods.js').Spot[]} */ ([]);
  const add = (/** @type {number} */ x, /** @type {number} */ z) => {
    if (x < BOUNDS.minX || x > BOUNDS.maxX || z < BOUNDS.minZ || z > BOUNDS.maxZ) return;
    if (b.inWater(WOODS_WATERS.map((w) => ({ ...w, decks: [] })), x, z)) return;
    const nearDeck = [LOG_BRIDGE, STEPPING_STONES].some((d) => x > d.minX - 1.5 && x < d.maxX + 1.5
      && z > d.minZ - 1.5 && z < d.maxZ + 1.5);
    if (!nearDeck) spots.push({ x: r2(x), z: r2(z) });
  };
  // the pond's east half, half a metre out from the water
  const pr = POND.r + 0.5;
  const n = Math.round((Math.PI * pr) / REED_STEP);
  for (let i = 0; i <= n; i++) {
    const a = -Math.PI / 2 + (Math.PI * i) / n;
    add(POND.x + Math.cos(a) * pr, POND.z + Math.sin(a) * pr);
  }
  // the lakeshore
  for (let x = -45; x <= -16; x += REED_STEP) add(x, LAKE.maxZ + 1);
  // river-west's two banks
  for (let x = BOUNDS.minX; x <= RIVER_WEST.maxX; x += REED_STEP) {
    add(x, RIVER_WEST.minZ - 0.5);
    add(x, RIVER_WEST.maxZ + 0.5);
  }
  // river-north's two banks
  for (let z = BOUNDS.minZ; z <= RIVER_NORTH.maxZ; z += REED_STEP) {
    add(RIVER_NORTH.minX - 0.5, z);
    add(RIVER_NORTH.maxX + 0.5, z);
  }
  return spots;
}

// The wood's critters: birds in the first four trees, a squirrel on each
// side of the river, butterflies in the clearing, ducks on the pond and two
// mice in the leaf litter. No villagers: no Twolegs walk in the Woods.
function critterSpawns() {
  return [
    ...woodsTreeSpots().slice(0, 4).map(({ x, z }) => ({ type: 'bird', x, z })),
    { type: 'squirrel', x: -24, z: 30, x2: -30, z2: 10 },
    { type: 'squirrel', x: 28, z: -10, x2: 36, z2: -30 },
    { type: 'butterfly', x: 2, z: 8 }, { type: 'butterfly', x: 8, z: 14 }, { type: 'butterfly', x: -2, z: 12 },
    { type: 'duck', x: -44, z: -6 }, { type: 'duck', x: -42, z: -4 }, { type: 'duck', x: -46, z: -8 },
    { type: 'mouse', x: -9, z: 25, x2: -4, z2: 30 },
    { type: 'mouse', x: 30, z: 26, x2: 34, z2: 20 },
  ];
}

// A mossy boulder, the first step of each chain: builder.rock's shape and
// height (its top is just over the 0.72 perch), in a greener stone.
const MOSSY = 0x7f8a6c;
function mossyBoulder(/** @type {number} */ x, /** @type {number} */ z) {
  const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5, 0), litMaterial(MOSSY, surfaceProps('cobble')));
  m.position.set(x, 0.3, z);
  return m;
}

// The lookout rock's geometry, base at y 0 round the origin: two stacked
// lumps and a third leaning on the lower one, each a low-poly icosahedron
// squashed and pushed in and out per vertex by hash01 (keyed on the vertex's
// own position, so the copies of one corner move together and no crack
// opens), flattened at LOOKOUT_TOP.y into the top a cat stands on. Grey
// stone, with moss on the faces that look up from the upper half. Everything
// here is made under withLocalUuids; the caller copies the result out.
const ROCK_GREYS = [0x8e8c88, 0x86847f, 0x96938c];
const ROCK_MOSS = [0x6f8a4a, 0x62803f, 0x7a9152];
function lookoutRockGeometry() {
  return withLocalUuids('woods-lookout', () => {
    const top = LOOKOUT_TOP.y;
    const lumps = [
      // [radius, sx, sy, sz, cx, cy, cz, salt]
      [1, 1.05, 0.95, 0.95, 0, 0.62, 0, 1],
      [0.78, 1.05, 0.55, 0.95, 0.05, 1.6, -0.03, 2],
      [0.5, 1.0, 0.8, 1.0, 0.52, 0.32, -0.5, 3],
    ];
    const parts = lumps.map(([r, sx, sy, sz, cx, cy, cz, salt]) => {
      const g = new THREE.IcosahedronGeometry(r, 1);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const k = 0.9 + 0.2 * b.hash01(Math.round(x * 1000), Math.round(z * 1000) + Math.round(y * 1000) * 7, salt);
        let ny = cy + y * sy * k;
        let nx = cx + x * sx * k;
        let nz = cz + z * sz * k;
        // The standing top: nothing above it, a flat-ish table round the centre.
        if (ny > top) ny = top - 0.03 * b.hash01(Math.round(x * 1000), Math.round(z * 1000), salt + 9);
        // Keep the footprint near the collider.
        const rr = Math.hypot(nx, nz);
        if (rr > 1.15) { nx *= 1.15 / rr; nz *= 1.15 / rr; }
        p.setXYZ(i, nx, ny, nz);
      }
      return g;
    });
    const merged = mergeGeometries(parts, false);
    for (const g of parts) g.dispose();
    merged.computeVertexNormals();
    // One colour a face (the geometry is non-indexed, three vertices a face).
    const pos = merged.attributes.position;
    const nrm = merged.attributes.normal;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let f = 0; f < pos.count / 3; f++) {
      const i = f * 3;
      const cy = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3;
      const ny = (nrm.getY(i) + nrm.getY(i + 1) + nrm.getY(i + 2)) / 3;
      const h = b.hash01(f, 0, 77);
      const moss = cy > 1.15 && ny > 0.5;
      c.setHex((moss ? ROCK_MOSS : ROCK_GREYS)[Math.floor(h * 3)]);
      for (let v = 0; v < 3; v++) c.toArray(colors, (i + v) * 3);
    }
    merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    merged.computeBoundingBox();
    merged.computeBoundingSphere();
    return merged;
  });
}

// The Woods' ground multiplier (forestfloor.js woodsFloorTint), plain at the
// ground's edge. Built once; the ground is tinted with it and grass.js's
// tufts read it (GRASS_HOOKS.tint).
const woodsTint = once(() => woodsFloorTint(woodsTreeSpots(), CLEARING, { edge: 60 }));
// Bigger areas: with the switch on, past the old south edge the ground (and
// the grass, which reads this too) wears the strip's own floor
// (woodssouth.js southGroundTint); inside the old edge it is the core's, bit
// for bit. Set by build(), which runs before the walk's grass reads it.
const southTint = once(() => south.southGroundTint(woodsTreeSpots(), CLEARING, woodsTint()));
let grownTint = /** @type {ReturnType<typeof southTint> | null} */ (null);
export const woodsGroundTint = (/** @type {number} */ x, /** @type {number} */ z) => (grownTint !== null && z > BOUNDS.maxZ ? grownTint(x, z) : woodsTint()(x, z));

// Bigger areas (src/grow.js; off by default). With the switch on the Woods
// gains its south strip (woodssouth.js): the walkable bounds become z
// -50..90, the hills move 40 m south and the spring joins the waters. The
// lists here are the core's with the strip's put after them. Worked out on
// first use, never at import.
let grown = /** @type {Readonly<{ bounds: typeof south.GROWN, waters: ReadonlyArray<(typeof WOODS_WATERS)[number] | typeof south.SPRING>, horizon: NonNullable<Parameters<typeof b.horizonBand>[0]> }> | null} */ (null);
function grownWoods() {
  if (!grown) {
    const waters = Object.freeze([...WOODS_WATERS, south.SPRING]);
    grown = Object.freeze({
      bounds: south.GROWN,
      waters,
      // the hills round the grown rectangle (builder.horizonBand's `rect`,
      // plain hills only: the cottages are carried over from the square band,
      // see grownBand), the long sides 40 m longer, as many cells to the metre
      horizon: Object.freeze({
        ...WOODS_HORIZON, rooftops: null, rect: south.SOUTH_BAND_RECT, around: 184,
        edge: Object.freeze({ ...WOODS_HORIZON.edge, avoid: waters }),
      }),
    });
  }
  return grown;
}

// The grown band, made in the switch-off band's own mesh. The square band is
// built first, exactly as with the switch off (its throwaway skyline blocks
// draw the Woods' pinned Math.random numbers, builder.horizonBand), so the
// build's draws do not move. Its ring is then swapped for the one round the
// grown rectangle and its edge dressing for the grown one, under local
// uuids; its cottages and their lit windows are kept. The cottages stand on
// the east side, where the two rings are one height field (a point's height
// is a function of where it is and how far out past the east bound, which
// the rectangle does not change), so they stand on the new ring as they did.
const SQUARE_RING_VERTS = 152 * (12 + 1); // horizonBand's default around x (outSegs + 1): the ring's, first in the merge
function grownBand(/** @type {import('three').Object3D} */ band, /** @type {NonNullable<ReturnType<typeof grownWoods>>} */ G) {
  withLocalUuids('woods-grown-band', () => {
    const rectBand = b.horizonBand(G.horizon);
    const sq = band.geometry;
    const idx = sq.index.array;
    const houseIdx = [];
    for (let t = 0; t < idx.length; t += 3) {
      if (idx[t] < SQUARE_RING_VERTS && idx[t + 1] < SQUARE_RING_VERTS && idx[t + 2] < SQUARE_RING_VERTS) continue;
      houseIdx.push(idx[t] - SQUARE_RING_VERTS, idx[t + 1] - SQUARE_RING_VERTS, idx[t + 2] - SQUARE_RING_VERTS);
    }
    const houses = new THREE.BufferGeometry();
    for (const [name, attr] of Object.entries(sq.attributes)) {
      houses.setAttribute(name, new THREE.BufferAttribute(attr.array.slice(SQUARE_RING_VERTS * attr.itemSize), attr.itemSize));
    }
    houses.setIndex(houseIdx);
    const merged = mergeGeometries([rectBand.geometry, houses], false);
    merged.computeBoundingSphere();
    houses.dispose();
    rectBand.geometry.dispose();
    rectBand.material.dispose();
    sq.dispose();
    band.geometry = merged;
    const oldEdge = band.children.find((/** @type {import('three').Object3D} */ c) => c.name === 'horizonEdge');
    const newEdge = rectBand.children.find((c) => c.name === 'horizonEdge');
    if (oldEdge) {
      band.remove(oldEdge);
      oldEdge.geometry.dispose();
      oldEdge.material.dispose();
    }
    if (newEdge) band.add(newEdge);
  });
  return band;
}

export function build(/** @type {import('three').Scene} */ scene, { water = {}, wind } = /** @type {any} */ ({})) {
  const G = growOn() ? grownWoods() : null;
  grownTint = G ? southTint() : null;
  b.applySky(scene, 0xa8d8c0, 0xd0ead8);
  // The ground, shaded under the trees (forestfloor.js); the clearing stays sunny. Painted by woodsgroundkit.js below.
  const groundMesh = b.ground(120, 0x547f3e, { surface: 'grass' });
  tintGround(groundMesh, woodsGroundTint);
  scene.add(groundMesh);

  // The horizon. Hills all round, as the other green areas have, but each
  // side tinted for the neighbour over it: heather to the north (the Moor),
  // the reedbeds' pale green to the west (the River and Marshes), the wood's
  // own deep green to the south, a garden green to the east, with Twolegplace's
  // rooftops over the fence on the south-east stretch. At the lake the hills
  // come down to the water and rise again further out (builder.horizonBand's
  // `shore`), but never over the island or its bridge (`keepLow`).
  const band = b.horizonBand(WOODS_HORIZON);
  scene.add(G ? grownBand(band, G) : band);

  const colliders = /** @type {import('../types/woods.js').Collider[]} */ ([]);
  const addC = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => colliders.push({ x, z, r });
  const perches = [];

  // --- the water --------------------------------------------------------------
  // Each mesh is built from its footprint record and added to the scene root
  // directly (test/water.test.js matches against scene.children).
  const waterFx = WOODS_WATERS.map((w) => {
    const fx = createWater(w, {
      ...WATER_LOOK[w.id],
      color: WATER_COLOR,
      quality: water.quality ?? 'high',
      reducedMotion: water.reducedMotion ?? false,
      waters: WOODS_WATERS,
    });
    scene.add(fx.mesh);
    return fx;
  });

  // --- the crossings ----------------------------------------------------------
  const bridge = b.logBridge(LOG_X, LOG_BRIDGE.minZ, LOG_X, LOG_BRIDGE.maxZ, LOG_W, LOG_TOP, LOG_FLAT);
  bridge.name = 'logBridge';
  scene.add(bridge);
  const stones = b.steppingStones(17.0, STONES_Z, 24.0, STONES_Z, STONES.n, STONES);
  stones.name = 'steppingStones';
  scene.add(stones);

  // --- the paths --------------------------------------------------------------
  addTrails(scene, [{ segs: WOODS_PATHS, w: PATH_W }], PATH_STYLE, 'woods', { decks: WOODS_WATERS.flatMap((w) => /** @type {{ decks?: unknown[] }} */ (w).decks ?? []), waters: WOODS_WATERS });

  // --- reeds --------------------------------------------------------------------
  const reeds = reedSpots();
  const reedMesh = b.reedBed(reeds, seedFromCode('woods-reeds'));
  scene.add(reedMesh);

  // --- the undergrowth ----------------------------------------------------------
  const { ferns, brambles } = woodsUndergrowth();
  const fernMesh = b.fernBed(ferns, seedFromCode('woods-ferns'));
  fernMesh.name = 'ferns';
  scene.add(fernMesh);
  const brambleMesh = b.brambleBed(brambles, seedFromCode('woods-brambles'));
  brambleMesh.name = 'brambles';
  scene.add(brambleMesh);
  // The forest floor: leaves, moss, mushrooms, bluebells, foxgloves, one
  // non-casting mesh made on its own uuid stream (the pinned draw count).
  const floor = woodsFloor();
  // Beauty round: twigs, roots, fairy rings and path-edge tufts, drawn into
  // this same mesh (woodsbeauty.js), so no new mesh or draw.
  const beautyTrees = woodsTreeSpots();
  const beauty = woodsBeauty({
    trees: beautyTrees,
    ok: leafFits,
    okTall: (/** @type {number} */ x, /** @type {number} */ z) => floorFits(x, z, beautyTrees),
    okEdge: edgeFits,
    paths: WOODS_PATHS,
  });

  const floorMesh = withLocalUuids('woods-floor-uuids', () => forestFloorMesh(floor, { extra: beauty.draw }));
  scene.add(floorMesh);

  // --- the trees ----------------------------------------------------------------
  // A collider a little wider than the trunk, growing with it, and a Sure
  // Claws fork on every one (climbing.js caps the fork at 1.9, so no scenery
  // tree out-tops the Great Oak's branch).
  // Bigger areas: with the switch on, each is tagged to be drawn only near
  // the cat (world/streamcore.js); built, placed and collided all the same.
  const treeSpots = woodsTreeSpots();
  const oldOaks = woodsOldOaks(treeSpots);
  const scatterTrees = [];
  for (const [i, { x, z, scale }] of treeSpots.entries()) {
    const t = b.tree(x, z, scale, oldOaks.has(i) ? { wind, kind: 'old' } : { wind });
    scene.add(t);
    scatterTrees.push(t);
    addC(x, z, r2(0.5 * scale));
  }

  // --- the fallen log -----------------------------------------------------------
  // Three colliders 1.6 m apart along it, so a cat walks round it rather than
  // through it, and a perch on top at its middle.
  scene.add(dressFallenLog(b.fallenLog(FALLEN_LOG.x, FALLEN_LOG.z, FALLEN_LOG.length, FALLEN_LOG.yaw), FALLEN_LOG.length, { quality: water.quality }));
  for (const k of [-1, 0, 1]) {
    addC(r2(FALLEN_LOG.x + k * 1.6 * Math.sin(FALLEN_LOG.yaw)), r2(FALLEN_LOG.z + k * 1.6 * Math.cos(FALLEN_LOG.yaw)), 0.4);
  }
  perches.push({ x: FALLEN_LOG.x, z: FALLEN_LOG.z, y: 0.5, kind: 'tree' });

  // --- the climb chains -----------------------------------------------------------
  // The Great Oak, with its mossy boulder at the foot, and Lookout Rocks on
  // the lakeshore: a low rock and a tall flat-topped one, its top at the 1.9
  // perch. Named so test/woods.test.js can find the oak and see past it.
  const oak = b.tree(GREAT_OAK.x, GREAT_OAK.z, GREAT_OAK.scale, { wind, kind: 'oak' });
  oak.name = 'greatOak';
  // The low branch the golden mouse sits out on (src/goldmice.js), reaching
  // west from the trunk to just past the mouse, its top under the mouse's
  // belly. A child of the oak, in its scaled frame, so it sways with it.
  const s = GREAT_OAK.scale;
  const limb = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07 / s, 0.12 / s, 0.75 / s, 6),
    litMaterial(0x7a5230, surfaceProps('bark')),
  );
  limb.rotation.z = Math.PI / 2;
  limb.position.set(-0.6 / s, 1.9 / s, 0);
  oak.add(limb); dressGreatOak(oak, { quality: water.quality }); // the grown trunk and limb (woodslandmark.js)
  scene.add(oak);
  addC(GREAT_OAK.x, GREAT_OAK.z, GREAT_OAK.r);
  for (const { x, z, r } of CHAIN_ROCKS) {
    scene.add(mossyBoulder(x, z));
    addC(x, z, r);
  }
  // The boulder sits in the oak's roots. The crevice between their colliders
  // is 0.63 m, narrower than a cat, so one more collider closes it rather than
  // leave a dead-end notch (test/water.test.js finds it as a stranded cell).
  addC(OAK_ROOT.x, OAK_ROOT.z, OAK_ROOT.r);
  // The lookout (polish-places): a lumpy stacked boulder with a mossy cap,
  // not the grey 7-sided bin it was. Its parts are made and merged under
  // their own uuid stream; the ONE BufferGeometry it is copied into here, the
  // material and the mesh stand where the cylinder, its material and its mesh
  // stood, so the Woods' pinned Math.random draw count (11344) is unchanged.
  const lookoutSrc = lookoutRockGeometry();
  const lookoutGeo = new THREE.BufferGeometry().copy(lookoutSrc);
  lookoutSrc.dispose();
  const lookout = new THREE.Mesh(
    lookoutGeo,
    litMaterial(0xffffff, { ...surfaceProps('cobble'), vertexColors: true, flatShading: true }),
  );
  lookout.name = 'lookoutRock';
  lookout.position.set(LOOKOUT_TOP.x, 0, LOOKOUT_TOP.z);
  scene.add(lookout);
  addC(LOOKOUT_TOP.x, LOOKOUT_TOP.z, LOOKOUT_TOP.r);
  perches.push(...CHAIN_PERCHES.map((p) => ({ ...p })));

  // --- the hidden mouse's bushes, and the puddles ---------------------------------
  for (const [x, z] of GOLD_BUSHES) scene.add(b.bush(x, z, { wind }));
  for (const p of PUDDLES) scene.add(b.puddle(p.x, p.z, p.r));

  // --- the island -----------------------------------------------------------------
  // The lake's island and its plank bridge, seen across the water from the
  // lakeshore (lake.js). Painted scenery, well outside the bounds, so it has
  // no collider and no perch.
  addIslandView(scene, 'woods', { wind });

  // --- the camp -------------------------------------------------------------------
  // The clan's den and the leader's rock, in the camp disc (camp.js). Every
  // device draws it, Legacy too, whatever the picks.
  addCamp(scene, { colliders }, 'woods');
  addFireflies(scene, { colliders, paths: WOODS_PATHS, clearing: CLEARING, waters: WOODS_WATERS, quality: water.quality, reducedMotion: water.reducedMotion }); addRockBark(scene, { quality: water.quality }); addUndergrowth(scene, { colliders, paths: WOODS_PATHS, keep: KEEP_CLEAR, quality: water.quality, reducedMotion: water.reducedMotion }); addWoodsLeaves(scene, { colliders, paths: WOODS_PATHS, waters: WOODS_WATERS, decks: DECKS, trees: treeSpots }, water.quality, water.reducedMotion); // dusk fireflies (woodsfireflies.js); the undergrowth drifts (woodsundergrowth.js, the kit loads lazily)
  dressWoods(scene, groundMesh, { paths: WOODS_PATHS, trees: beautyTrees, colliders }, water); // the painted floor and its few stones and tufts (woodsgroundkit.js)
  // --- the south strip (bigger areas) -----------------------------------------------
  // After everything of the core, so the core's objects, colliders and
  // perches keep their order; wholly under local uuids, so the build's
  // Math.random draws are the same with the switch on.
  let strip = /** @type {ReturnType<typeof south.addSouthStrip> | null} */ (null);
  if (G) {
    // The core's scatter, tagged to stream (world/streamcore.js): the scatter
    // trees, the reeds (the fine layer, as the River's), the ferns, the
    // brambles and the forest floor. Tags only: nothing is built, moved or
    // drawn differently here.
    for (const t of scatterTrees) streamTree(t);
    streamSmall(reedMesh, reeds, { layer: 'fine' });
    streamSmall(fernMesh, south.fernItems(ferns));
    streamSmall(brambleMesh, south.brambleItems(brambles));
    streamSmall(floorMesh, [...south.floorItems(floor), ...beauty.items]);
    strip = south.addSouthStrip(scene, { groundMesh, groundTint: woodsGroundTint, water, waters: G.waters, waterColor: WATER_COLOR });
    waterFx.push(strip.waterFx);
    for (const c of [...south.southTreeColliders(), ...south.SOUTH_COLLIDERS]) addC(c.x, c.z, c.r);
    perches.push(...south.southTreePerches(), ...south.SOUTH_PERCHES);
  }

  addWoodsSway(scene, { quality: water.quality, reducedMotion: water.reducedMotion, beds: [{ mesh: reedMesh, amp: 0.3, top: 1 }, { mesh: fernMesh, amp: 0.14, top: 0.5 }, { mesh: brambleMesh, amp: 0.07, top: 0.9 }] }); return {
    name: 'The Woods',
    colliders,
    bounds: { ...(G ? G.bounds : BOUNDS) },
    // Bigger areas: the frozen core, for whatever must not follow the bounds
    // out (the strays' and the clan's homes, the walk's seeded spots), the
    // streams (render/striptiles.js) and the strip's rest spots. The core's
    // stream covers the grown rectangle: the strip's own ferns, brambles and
    // forest floor ride it (woodssouth.js).
    ...(G ? {
      core: { ...BOUNDS },
      strips: [...coreStreams({ areaId: 'woods', rect: south.GROWN }), south.SOUTH_STRIP],
      rests: south.SOUTH_RESTS.map((r) => ({ ...r })),
    } : {}),
    spawn: { x: SPAWN.x, z: SPAWN.z },
    // Nothing Twoleg-made in the Woods.
    boxes: [],
    tippables: [],
    pois: POIS.map((p) => ({ ...p })),
    collectibles: [...COLLECTIBLES.map((c) => ({ ...c })), ...(G ? south.southCollectibles() : [])],
    scenics: [...SCENICS.map((c) => ({ ...c })), ...(G ? south.southScenics() : [])],
    critterSpawns: critterSpawns(),
    moments: [
      { id: 'squirrel-dash', label: phrase('landmark.woods.oakSquirrels'), x: 9, z: 24, from: { x: 20, z: 30 } },
    ],
    puddles: PUDDLES.map((p) => ({ ...p })),
    waters: G ? G.waters : WOODS_WATERS,
    waterFx,
    groundBounce: 0x5f9a4a,
    skyDusk: { top: 0x26344f, horizon: 0x5f5a72 },
    perches,
  };
}

// What the grass asks this area for (render/grass.js grassStyle, createGrass).
export const GRASS_HOOKS = Object.freeze({ tint: woodsGroundTint, bare: null });
