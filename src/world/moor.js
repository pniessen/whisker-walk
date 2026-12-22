import * as THREE from 'three';
import * as b from './builder.js'; import { tread } from './water.js';
import { addTrails } from './pathribbon.js';
import { litMaterial, surfaceProps } from '../render/materials.js';
import { createWater, MOOR_STREAM_LOOK } from '../render/water.js';
import { sureClawsTreePerch } from '../climbing.js';
import { mulberry32, seedFromCode } from '../rng.js';
import { segDist } from '../segdist.js';
import { GOLD_MICE } from '../goldmice.js';
import { addIslandView, fromWoodsDisc, islandKeepLow } from './lake.js';
import { addCamp } from './camp.js';
import { tintGround } from './dressing.js';
import { withLocalUuids } from './localuuids.js';
import {
  addMoorDressing, moorGroundTint, moorGrass, moorClitter, moorBoulders, moorShoreStones, fitsMoor, MOOR_RULES, sheepPathLines,
} from './moordress.js';
import { addCloudShade, shadeProps, shadeGrass } from './moorshade.js'; import { addMoorRock } from './moorrock.js'; import { paintMoorGround, dressMoorGround } from './moorground.js'; import { addFarView } from './moorfar.js'; // the far ridges (moorfar.js)
import { growOn } from '../grow.js'; import { addUndergrowth } from './moorundergrowth.js';
import * as north from './moornorth.js';
import { coreStreams, streamTree, streamSmall } from './streamcore.js';

// =============================================================================
// The Moor.
//
// The third clan territory from her territory map: open heather moor north of
// the Woods, with tors, gorse and a rabbit warren, her river crossing it, and
// the lake on its south-west corner. Coordinates are metres, x east and z
// south, so north is -z, as the corner map draws it. The Moor sits directly
// north of the Woods in the same x frame: its south edge (z 50) is the Woods'
// north edge (z -50), so a Woods point (x, z) is the Moor point (x, z + 100).
//
// WHERE ITS EDGES FACE. Each edge looks like the place over it:
//   * south is the Woods. The river, the lake and the north path all carry
//     straight on over the border at the same x, so walking out of one map
//     and into the other looks like one place. The cat spawns on the north
//     path, 6 m in from the Woods, on the Moor's east side;
//   * west is the Pines and Swamp. Their pines reach over the border onto a
//     strip inside the edge, and the hills there are dark and pine-tinted.
//     North of the lake that strip is dry land: the only water past the edge
//     is the lake and its bay round the island;
//   * east is the open moor, and south-east the Gorge's unexplored rock, so
//     the hills that way are grey;
//   * north is more moor: heather hills;
//   * south-west is the lake, opening out past the map with the island and
//     its plank bridge out on the water (the Woods' island, seen from here).
//
// WHY THE DECKS EXIST. Water stops a cat (v19). Her river comes in from the
// Woods up the east side (river-south), turns west across the Moor south of
// the middle (river-west) and pours into the lake (river-mouth), so the land
// between the river and the lake, the lakeshore heath, is cut off from the
// spawn. Each of the two long reaches carries one dry crossing, the
// fallen-log bridge over river-west and the stepping stones over
// river-south, and those two are the ONLY ways in; either one alone is
// enough. Sea Legs is a shortcut, never a key: nothing a kid must reach is cut
// off except through a deck. test/moor.test.js floods the walkable ground from
// the spawn and proves it, and that with the decks taken away the heath can't
// be reached.
//
// Each deck record is the part of its crossing the kids can SEE above the
// water, not a wider rectangle around it, so a cat standing on a deck is
// standing on log or stone, never on water beside it. Both are at least 1.5 m
// wide, enough to steer onto with a thumb.
//
// Nothing here reads which way the game is being played: the Moor builds the
// same for everyone.
// =============================================================================

// Where a walk places the cat: on the north path, 6 m in from the Woods.
export const SPAWN = Object.freeze({ x: 46, z: 44 });

const BOUNDS = Object.freeze({ minX: -50, maxX: 50, minZ: -50, maxZ: 50 });

// The log bridge over river-west: the Woods' fallen trunk, 3 m through, its
// top hewn flat and 1.9 m wide (builder.logBridge), level at LOG_TOP, moved to
// x 4. The deck is the middle 1.8 m of that flat, so a cat on the deck is on
// the log. The trunk runs 1.5 m onto each bank so the crossing starts on dry
// ground. test/moor.test.js raycasts the built log across the whole deck.
const LOG_X = 4;
const LOG_W = 3.0;
const LOG_FLAT = 1.9;
const LOG_TOP = 0.16;
const LOG_HALF = 0.9;
const LOG_BRIDGE = Object.freeze({ minX: LOG_X - LOG_HALF, maxX: LOG_X + LOG_HALF, minZ: -5.5, maxZ: 2.5 }); tread(LOG_BRIDGE, LOG_TOP);

// The stepping stones over river-south: the Woods' shipped ford exactly
// (fourteen broad flat stones, round, close and staggered in height so they
// overlap with no open water between them), moved to z 30. The ±0.75 m deck
// sits inside about ±0.83 m of visible stone, so the deck is never wider than
// what is drawn.
const STONES_Z = 30;
const STONES = { n: 14, rMin: 0.88, rMax: 0.9, jitter: 0, stagger: 0.03, sides: 16 };
const STONES_HALF = 0.75;
const STEPPING_STONES = Object.freeze({
  minX: 16.5, maxX: 24.5, minZ: STONES_Z - STONES_HALF, maxZ: STONES_Z + STONES_HALF,
}); tread(STEPPING_STONES, 0.115, { minX: 16.2, maxX: 24.8, minZ: STONES_Z - 0.8, maxZ: STONES_Z + 0.8 }); // the drawn stones: she walks on their tops

// The waters. Every footprint runs on past the bounds where its water does, so
// the lake opens out to the horizon and the river comes in from the Woods
// rather than out of a wall.
//
// The lake's north-east shore. Over the south edge it spans the Woods' lake's
// x, and its maxZ is the Woods' lake shore in Moor coordinates, so the shore
// is one line across the border.
const LAKE = Object.freeze({ id: 'lake', kind: 'rect', minX: -120, maxX: -14, minZ: 8, maxZ: 66, shallow: 1.2 });
// The bay round the island, west of the bounds: the open water the island
// bridge crosses toward the Pines' shore. It reaches 3 m north of the lake's
// shore line, so the bridge's north-west end (-89.4, 4.8) lands just north of
// it, on the Pines' shore, and it stops 20 m short of the Moor's west edge, so
// the Pines' dry strip north of the lake stays dry. It is wholly outside the
// Moor's bounds, so no cat walking the Moor reaches it; the same water is the
// Pines' lake-bay, where the bridge and the island are walked.
const LAKE_FAR = Object.freeze({ id: 'lake-far', kind: 'rect', minX: -100, maxX: -70, minZ: 5, maxZ: 44, shallow: 1.2 });
// In from the Woods at the Woods' river-north x.
const RIVER_SOUTH = Object.freeze({
  id: 'river-south', kind: 'rect', minX: 18, maxX: 23, minZ: -4, maxZ: 120, shallow: 1.2,
  decks: Object.freeze([STEPPING_STONES]),
});
// West across the Moor, south of the middle.
const RIVER_WEST = Object.freeze({
  id: 'river-west', kind: 'rect', minX: -40, maxX: 23, minZ: -4, maxZ: 1, shallow: 1.2,
  decks: Object.freeze([LOG_BRIDGE]),
});
// Pours into the lake from the north, 10 m in from the Pines' border. No deck.
const RIVER_MOUTH = Object.freeze({ id: 'river-mouth', kind: 'rect', minX: -40, maxX: -35, minZ: -4, maxZ: 10, shallow: 1.2 });

export const MOOR_WATERS = Object.freeze([LAKE, LAKE_FAR, RIVER_SOUTH, RIVER_WEST, RIVER_MOUTH]);

// The turf: a deeper heath olive (polish-moorlook, Pass 10; it was 0x8a9558,
// the palest lawn of the wild maps). The ground, the strip past its edge and
// the light bounced off it all take this one hex; moordress.js's tint adds the
// roll, the heath mottle and the bracken.
const MOOR_TURF = 0x6f8044;

// How each water is drawn. One peaty green-blue, the Woods' own, because the
// river and the lake are one water across the border. Heights differ wherever
// footprints overlap (the bend, the mouth's corner, the mouth over the lake,
// the lake over its bay) so the planes never fight for a pixel; river-south
// keeps the Woods' river-north height, so the two meet level at the border.
//
// `shores` lists only the edges a cat can see: an edge out past the bounds is
// open water to the horizon, not a bank, and painting foam there would be a
// lie. The bay is all out of bounds, so it has none.
//
// polish-moorlook (Pass 10): the three stream pieces take MOOR_STREAM_LOOK
// (water.js): a darker peaty body that mirrors far less sky. The lake keeps
// the shared hex, being the Woods' and the Pines' water too.
const WATER_COLOR = 0x5f98a8;
const WATER_LOOK = {
  lake: { y: 0.03, shores: ['maxX', 'minZ'], foamStrength: 0.22 },
  'lake-far': { y: 0.025, foamStrength: 0.22 },
  'river-south': { y: 0.02, shores: ['minX', 'maxX'], foamStrength: 0.08, ...MOOR_STREAM_LOOK },
  'river-west': { y: 0.035, shores: ['minZ', 'maxZ', 'maxX'], foamStrength: 0.08, ...MOOR_STREAM_LOOK },
  'river-mouth': { y: 0.045, shores: ['minX', 'maxX'], foamStrength: 0.08, ...MOOR_STREAM_LOOK },
};

// The paths, as [x1, z1, x2, z2] centreline segments, all 3 m wide. The north
// path comes in from the Woods on the east side (lined up with the Woods' own
// north path) and climbs to the river bend; the high path runs on west over
// the moor top toward the High Tor; the bridge path goes from the bend over
// the log bridge down to the lakeshore (the bridge itself is the gap between
// its two segments); the ford path crosses the stepping stones (the gap in it)
// to meet it on the heath.
export const MOOR_PATHS = Object.freeze([
  [46, 50, 46, 22], [46, 22, 34, -8],
  [34, -8, 14, -26], [14, -26, -12, -34],
  [34, -8, 4, -7], [4, 4, -2, 24],
  [46, 30, 26.5, 30], [14.5, 30, -2, 24],
].map((s) => Object.freeze(s)));
const PATH_W = 3;
const PATH_STYLE = { surface: 'sand', color: 0x8c7a5c };

// The island out on the lake: the Woods' island, 100 m on in z (lake.js), so
// both maps show one island. A low grassy mound with one big tree and its
// plank bridge north-west to the Pines' shore. Painted scenery, wholly
// outside the bounds, so it has no collider and no perch.
export const MOOR_ISLAND = fromWoodsDisc('moor');

// The horizon. Hills all round, taller and longer than the Woods' (open moor
// rolls), each side tinted for the neighbour over it: heather to the north
// (the Woods paints the Moor this same colour), grey rock to the east (the
// Gorge's unexplored edge), the Woods' deep green to the south, the dark
// pines to the west. Where the lake and the river leave the map the hills come
// down to the water and rise again further out (builder.horizonBand's
// `shore`), but never over the island or its bridge (`keepLow`). No rooftops:
// Twolegplace is not next to the Moor.
export const MOOR_HORIZON = Object.freeze({
  kind: 'hills', inner: 56, outer: 116, height: 11, wavelength: 48,
  color: 0x8f7f8a, salt: 41,
  avoid: Object.freeze([LAKE, LAKE_FAR, RIVER_SOUTH]),
  keepLow: islandKeepLow('moor'),
  sideTints: Object.freeze({ north: 0x9a8a9c, east: 0x8a8478, south: 0x4f7a48, west: 0x3f5a46 }),
  // Polish "edges": the strip past the ground's edge is the moor's own
  // colour, and a dry-stone wall with gorse runs round it, off the water
  // (all the way round since polish-places, with a few wind-bent hawthorns
  // out on the hills).
  nearColor: MOOR_TURF,
  edge: Object.freeze({ half: 60, style: 'wall', avoid: MOOR_WATERS }),
  // Where the lake runs out west under the hills, a pale peaty beach first,
  // so a cat swimming out sees the water reach a shore before the hills rise
  // (builder.horizonBand's `shoreLip`).
  shoreLip: Object.freeze({ width: 8, color: 0xb8ac80 }),
});

// --- the things to find ------------------------------------------------------
// Laid out before the scenery (Task 5's thorns, pines, heather, gorse and
// reeds), because MOOR_KEEP_CLEAR (below) is built from these very records:
// whatever a kid hunts for, nothing grows on it.

// The nine points of interest the race and the quests draw on. Each stands at
// least 2 m from the water and far enough from every rock and trunk that
// spots.js's clearSpot leaves it exactly where it is, so a race ring stands on
// its POI (test/moor.test.js checks both, and floods each one from the spawn).
const POIS = [
  [40, 8], [30, 24], [6, -14], [-30, -14], [-24, -40], [20, -40], [-6, 20], [8, 44], [40, -24],
].map(([x, z]) => ({ x, z }));

const SCENICS = [
  { id: 'moor-lake', x: -10, z: 12, label: 'the lake and the island' },
  { id: 'river-bend', x: 28, z: -10, label: 'where the river turns west' },
  { id: 'warren', x: 34, z: -32, label: 'the rabbit warren' },
];

const COLLECTIBLES = [
  { id: 'moor-find-1', x: 30, z: 14, label: 'a tuft of rabbit fur' },
  { id: 'moor-find-2', x: -28, z: -26, label: 'a skylark feather' },
  { id: 'moor-find-3', x: -6, z: 30, label: 'a smooth pebble from the lakeshore' },
  { id: 'moor-find-4', x: 10, z: -20, label: 'a sprig of white heather' },
  // on the High Tor's low rock, so one hop up
  { id: 'moor-find-5', x: -18, z: -34, y: 0.72, label: 'a gorse flower on the low rock' },
];

// The two climb chains, two hops each, the shape the Woods use. The High Tor
// on the moor top: a grey boulder, then a tall granite pillar 1.41 m across
// and 1.18 m up from it (the Woods' Lookout Rocks). The Old Hawthorn on the
// lakeshore heath: a grey boulder at its foot, then its low branch, 2.13 m
// across and 1.38 m up from the boulder (inside the 2.6 reach and the 1.6
// climb), and at 2.1 too high to reach from the heather (the Woods' Great Oak,
// the same offsets exactly). A golden mouse sits on each top
// (src/goldmice.js). The colliders sit under the perches, so a cat walks round
// the rocks and up onto them.
const OLD_HAWTHORN = { x: -2, z: 38, scale: 1.6, r: 0.8 };
const CHAIN_ROCKS = [
  { x: -3.6, z: 36.6, r: 0.7 },
  { x: -18, z: -34, r: 0.7, name: 'highTorRock' },
];
// The boulder sits in the hawthorn's roots. The crevice between their
// colliders is narrower than a cat, so one more collider closes it rather than
// leave a dead-end notch.
const HAWTHORN_ROOT = { x: -2.83, z: 37.27, r: 0.35 };
// The pillar is as wide at its foot as its collider, so a cat walking round it
// never stops short of the stone it sees.
export const HIGH_TOR = { x: -19, z: -35, y: 1.9, r: 0.9, rTop: 0.75, rBottom: 0.9 };
const CHAIN_PERCHES = [
  { x: -3.6, z: 36.6, y: 0.72, kind: 'stone' },
  { x: OLD_HAWTHORN.x, z: OLD_HAWTHORN.z, y: 2.1, kind: 'tree', label: 'old hawthorn lookout', vantage: true },
  { x: -18, z: -34, y: 0.72, kind: 'stone' },
  { x: HIGH_TOR.x, z: HIGH_TOR.z, y: HIGH_TOR.y, kind: 'stone', label: 'high tor', vantage: true },
];

// The scenery tors: granite outcrops about the moor, each a collider the size
// of its foot and one hop up onto its top at h (builder.tor's top is h). Low
// enough to climb from the ground in one go, so they are places to sit and
// look out from, not chains.
export const TORS = Object.freeze([
  { x: 28, z: -44, r: 1.4, h: 1.5 },
  { x: -40, z: -22, r: 1.2, h: 1.2 },
  { x: 42, z: -6, r: 1.3, h: 1.4 },
  { x: 12, z: 18, r: 1.2, h: 1.1 },
].map((t) => Object.freeze(t)));

// The rabbit warren: seven burrows on a 3.5 m ring round the warren scenic, at
// angles 0.3 + k x 2pi/7, rounded to the centimetre. Task 5 draws them; three
// of them are the Moor's hides (src/propsets.js), where a fleeing mouse dives.
export const WARREN_BURROWS = Object.freeze([
  [37.34, -30.97], [35.28, -28.74], [32.25, -28.97], [30.54, -31.48],
  [31.44, -34.38], [34.26, -35.49], [36.89, -33.97],
].map(([x, z]) => Object.freeze({ x, z })));

// The bushes the third golden mouse hides among. A bush has no collider, as
// in the park: a cat pushes through to the mouse.
const GOLD_BUSHES = [[-36, -44], [-40, -44], [-38, -39]];

const PUDDLES = [{ x: 30, z: 40, r: 0.9 }, { x: -20, z: -18, r: 0.8 }];

// Places no scenery may stand on, nor hide: every POI (and so every race
// ring), scenic, collectible, golden mouse, chain perch, the bushes the hidden
// mouse needs, the puddles, the burrows and the spawn. Built from the records
// themselves, so a find can never move without its clearance moving with it.
// Task 5's thorns, pines, heather, gorse and reeds read this. (The tors keep
// their own clearance there, scaled to each tor.)
export const MOOR_KEEP_CLEAR = Object.freeze([
  ...POIS, ...SCENICS, ...COLLECTIBLES, ...GOLD_MICE.moor, ...CHAIN_PERCHES,
  ...GOLD_BUSHES.map(([x, z]) => ({ x, z })), ...PUDDLES, ...WARREN_BURROWS, SPAWN,
].map(({ x, z }) => Object.freeze([x, z])));

// --- the scenery ---------------------------------------------------------------
// Every spot below is seeded by name rather than drawn from the walk's rng, so
// every walk and both co-walkers get the same moor, and every candidate draws
// all its numbers whether or not it is kept, so moving one clearance never
// reshuffles the rest. Spots are rounded to the centimetre so they are clean
// data (they end up in colliders and perches).
const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// Distance from (x, z) to an axis-aligned rectangle (0 inside it).
const rectDist = (/** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ d, /** @type {number} */ x, /** @type {number} */ z) => Math.hypot(
  Math.max(d.minX - x, 0, x - d.maxX), Math.max(d.minZ - z, 0, z - d.maxZ));
const DECKS = [LOG_BRIDGE, STEPPING_STONES];
// For the dressing (moordress.js): the same records, no value changes.
export const MOOR_DECKS = DECKS;
export const MOOR_LAKE = LAKE;
export const MOOR_RIVER_MOUTH = RIVER_MOUTH;
export const MOOR_CHAIN_ROCKS = CHAIN_ROCKS;
// The waters with their decks taken away: a deck is dry for a cat, but it is
// still a river for a tree or a reed.
/** @typedef {{ x: number, z: number, scale: number }} Tree */
/** @typedef {{ seed: string, cell: number, jitter: number, keep: number, cap: number, water: number, deck: number, path: number, clear: number, spawn: number, tor: number, trunk: number }} Rule */
const UNDECKED = MOOR_WATERS.map((w) => ({ ...w, decks: [] }));
// How far (x, z) is from the nearest water's edge, decks ignored.
const waterDist = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(...UNDECKED.map((w) => b.waterGap(w, x, z)));
const inBounds = (/** @type {number} */ x, /** @type {number} */ z) => x >= BOUNDS.minX && x <= BOUNDS.maxX && z >= BOUNDS.minZ && z <= BOUNDS.maxZ;
const pathDist = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(...MOOR_PATHS.map((seg) => segDist(x, z, ...seg)));
// The trail over the Pines border (owner answer 4 of the border-crossings
// plan): a 2 m deer track from the border at (-50, -11), between the two
// border pines, east past the POI at (-30, -14) to the bridge path's west end
// at the log bridge's north foot. It is its own exported constant, not part of
// MOOR_PATHS, on purpose: MOOR_PATHS feeds pathDist, so adding to it would
// reshuffle the seeded trees, heather and reeds this map's tests pin. It has
// no collider, and it is the same for everyone.
export const MOOR_TRAIL = Object.freeze([
  [-50, -11, -47, -9.6], [-47, -9.6, -30, -12], [-30, -12, 4, -7],
].map((s) => Object.freeze(s)));
// The way in to the Gorge (Gorge part 2): a 2 m track from the north path's
// bend at (34, -8) east to the border at (50, -11), where the Gorge's Narrows
// path begins (its (-50, -11): a Moor point (x, z) is the Gorge point
// (x - 100, z)). Its centreline passes 3.41 m from the moor-gorge post at
// (47.5, -14) and it keeps 1 m of edge off the tor at (42, -6). Its own constant, like MOOR_TRAIL and for the
// same reason, and filtered last in the same way.
export const MOOR_GORGE_TRAIL = Object.freeze([
  [34, -8, 50, -11],
].map((s) => Object.freeze(s)));
export const TRAIL_W = 2;
// Whether (x, z) is at least `d` from both trails. It is the last filter in
// each scatter export, applied to the finished lists, so no rng draw, cap or
// spacing check changes: the trees and beds on a trail go, and nothing else
// moves. (A bed after a removed one can be drawn as a different cushion
// shape, as the shapes are dealt down the list; its position stays.)
const TRAILS = [...MOOR_TRAIL, ...MOOR_GORGE_TRAIL];
const trailClear = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ d) => TRAILS.every((seg) => segDist(x, z, ...seg) >= d);
const BED_TRAIL_CLEAR = TRAIL_W / 2 + 0.8; // the paths' 2.3 m rule less 0.5 m
const clearOf = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ d) => MOOR_KEEP_CLEAR.every(([px, pz]) => Math.hypot(x - px, z - pz) >= d);

// Where a tree may stand. Its clearance from a path's centreline grows with
// its canopy: the path's half-width, then the canopy's reach, then half a
// metre, so the camera following the cat down a path never ends up inside a
// canopy. The crossings stay open to see from the paths and the banks, nothing
// a kid looks for stands under a canopy, each tor keeps room to walk round
// and climb, and the old hawthorn stands alone.
function treeFits(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ reach) {
  if (!inBounds(x, z)) return false;
  if (waterDist(x, z) < 3) return false;
  if (DECKS.some((d) => rectDist(d, x, z) < 4)) return false;
  if (pathDist(x, z) < PATH_W / 2 + reach + 0.5) return false;
  if (!clearOf(x, z, 4)) return false;
  if (TORS.some((t) => Math.hypot(x - t.x, z - t.z) < t.r + 3)) return false;
  return Math.hypot(x - OLD_HAWTHORN.x, z - OLD_HAWTHORN.z) >= 6;
}

// The Moor's trees: lone thorns about the moor (builder.tree), and the Pines'
// pines reaching over the west border onto the strip inside it (builder.pine).
// Thorns first, each at least 6 m from every other, because a moor's thorns
// stand alone; then the pines, each 4 m from every tree already kept. The
// caps keep the Moor's shadow casters low: each tree is two meshes that cast.
const THORNS = { seed: 'moor-thorns', cell: 13, from: -43.5, jitter: 3, cap: 12, keep: 0.4, apart: 6 };
const PINES = { seed: 'moor-pines', xs: [-47, -42], zs: [-36, -30, -24, -18, -12, -6], jitter: 1.5, cap: 8, keep: 0.75, apart: 4 };
const THORN_REACH = 1.6; // builder.tree's canopy, per unit of scale
const PINE_REACH = 1.3; // builder.pine's lowest cone, per unit of scale
function placedTrees() {
  const thorns = /** @type {Tree[]} */ ([]);
  const pines = /** @type {Tree[]} */ ([]);
  const apart = (/** @type {Tree[]} */ list, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ d) => list.every((t) => Math.hypot(x - t.x, z - t.z) >= d);

  const T = THORNS;
  let rng = mulberry32(seedFromCode(T.seed));
  for (let gz = T.from; gz < BOUNDS.maxZ; gz += T.cell) {
    for (let gx = T.from; gx < BOUNDS.maxX; gx += T.cell) {
      const x = r2(gx + (rng() * 2 - 1) * T.jitter);
      const z = r2(gz + (rng() * 2 - 1) * T.jitter);
      const scale = r2(0.8 + 0.35 * rng());
      const keep = rng() < T.keep;
      if (keep && thorns.length < T.cap && treeFits(x, z, THORN_REACH * scale) && apart(thorns, x, z, T.apart)) {
        thorns.push({ x, z, scale });
      }
    }
  }

  const P = PINES;
  rng = mulberry32(seedFromCode(P.seed));
  for (const gz of P.zs) {
    for (const gx of P.xs) {
      const x = r2(gx + (rng() * 2 - 1) * P.jitter);
      const z = r2(gz + (rng() * 2 - 1) * P.jitter);
      const scale = r2(1.1 + 0.4 * rng());
      const keep = rng() < P.keep;
      if (keep && pines.length < P.cap && treeFits(x, z, PINE_REACH * scale)
        && apart(thorns, x, z, P.apart) && apart(pines, x, z, P.apart)) {
        pines.push({ x, z, scale });
      }
    }
  }
  return { thorns, pines };
}
// The trail clearing, last: the bare rule of treeFits for the 2 m trail. On
// the finished lists, so no cap or spacing check changes.
export function moorTrees() {
  const { thorns, pines } = placedTrees();
  const open = (/** @type {number} */ reach) => (/** @type {Tree} */ t) => trailClear(t.x, t.z, TRAIL_W / 2 + reach * t.scale + 0.5);
  return { thorns: thorns.filter(open(THORN_REACH)), pines: pines.filter(open(PINE_REACH)) };
}

// Every trunk a bed keeps off, scaled: the thorns, the pines and the old
// hawthorn.
// Uses the trees as placed, before the trail clearing: a felled border pine
// still keeps the beds off its old spot, so no heather appears that was not
// there before (the 12 cushions on the trail itself go in the beds' own
// filter, as measured: R15's "7" counted only those within 1 m).
function trunks() {
  const { thorns, pines } = placedTrees();
  return [...thorns, ...pines, { x: OLD_HAWTHORN.x, z: OLD_HAWTHORN.z, scale: OLD_HAWTHORN.scale }];
}
export const moorTrunks = trunks;

// The low beds: heather all over the moor and a few clumps of gorse, each on
// its own jittered grid. None has a collider (a cat pushes through), and every
// cushion and clump keeps off the water's edge, the paths, the crossings, the
// spawn, every MOOR_KEEP_CLEAR place, the tors and the trunks, so nothing the
// kids walk to or look for is hidden. The gorse stands taller (under a metre),
// so it keeps further back, and well away from the crossings so the log and
// the stones stay in sight from the paths. The heather's cap is the triangle
// budget (test/budget.test.js).
const HEATHER = { seed: 'moor-heather', cell: 2.6, jitter: 0.9, keep: 0.5, cap: 420,
  water: 1.0, deck: 3, path: 2.3, clear: 3, spawn: 4, tor: 0.6, trunk: 1.0 };
const GORSE = { seed: 'moor-gorse', cell: 11, jitter: 3, keep: 0.5, cap: 30,
  water: 2.5, deck: 7, path: 3.8, clear: 4.5, spawn: 7, tor: 1.5, trunk: 1.6 };
function bedFits(/** @type {number} */ x, /** @type {number} */ z, /** @type {Rule} */ rule, /** @type {Tree[]} */ trees) {
  if (!inBounds(x, z)) return false;
  if (waterDist(x, z) < rule.water) return false;
  if (DECKS.some((d) => rectDist(d, x, z) < rule.deck)) return false;
  if (pathDist(x, z) < rule.path) return false;
  if (!clearOf(x, z, rule.clear)) return false;
  if (Math.hypot(x - SPAWN.x, z - SPAWN.z) < rule.spawn) return false;
  if (TORS.some((t) => Math.hypot(x - t.x, z - t.z) < t.r + rule.tor)) return false;
  return trees.every((t) => Math.hypot(x - t.x, z - t.z) >= rule.trunk * t.scale);
}
function scatter(/** @type {Rule} */ rule) {
  const rng = mulberry32(seedFromCode(rule.seed));
  const trees = trunks();
  const spots = [];
  for (let gz = BOUNDS.minZ + rule.cell / 2; gz < BOUNDS.maxZ; gz += rule.cell) {
    for (let gx = BOUNDS.minX + rule.cell / 2; gx < BOUNDS.maxX; gx += rule.cell) {
      const x = r2(gx + (rng() * 2 - 1) * rule.jitter);
      const z = r2(gz + (rng() * 2 - 1) * rule.jitter);
      const keep = rng() < rule.keep;
      if (keep && spots.length < rule.cap && bedFits(x, z, rule, trees)) spots.push({ x, z });
    }
  }
  return spots.filter((s) => trailClear(s.x, s.z, BED_TRAIL_CLEAR)); // the trail clearing, last
}
export const moorHeather = () => scatter(HEATHER);
export const moorGorse = () => scatter(GORSE);

// Reeds, a clump every 2.5 m, half a metre out on each bank of the river and
// its mouth, and along the lake's north and east shores. None within 1.5 m of
// a deck (the Woods' rule), so the crossings stay clear to see and to walk
// onto, and none on a path or a place a kid looks for.
const REED_STEP = 2.5;
export function moorReeds() {
  const spots = /** @type {{ x: number, z: number }[]} */ ([]);
  const add = (/** @type {number} */ x, /** @type {number} */ z) => {
    if (!inBounds(x, z)) return;
    if (b.inWater(UNDECKED, x, z)) return;
    if (DECKS.some((d) => x > d.minX - 1.5 && x < d.maxX + 1.5 && z > d.minZ - 1.5 && z < d.maxZ + 1.5)) return;
    if (pathDist(x, z) < 2.3) return;
    if (!clearOf(x, z, 3)) return;
    if (!trailClear(x, z, BED_TRAIL_CLEAR)) return; // the trail clearing, last
    spots.push({ x: r2(x), z: r2(z) });
  };
  // river-south's two banks, in from the Woods
  for (let z = RIVER_SOUTH.minZ; z <= BOUNDS.maxZ; z += REED_STEP) {
    add(RIVER_SOUTH.minX - 0.5, z);
    add(RIVER_SOUTH.maxX + 0.5, z);
  }
  // river-west's two banks
  for (let x = BOUNDS.minX; x <= RIVER_WEST.maxX; x += REED_STEP) {
    add(x, RIVER_WEST.minZ - 0.5);
    add(x, RIVER_WEST.maxZ + 0.5);
  }
  // the mouth's two banks
  for (let z = RIVER_MOUTH.minZ; z <= RIVER_MOUTH.maxZ; z += REED_STEP) {
    add(RIVER_MOUTH.minX - 0.5, z);
    add(RIVER_MOUTH.maxX + 0.5, z);
  }
  // the lake's north shore, then its east shore
  for (let x = -35; x <= -14; x += REED_STEP) add(x, LAKE.minZ - 0.5);
  for (let z = 8; z <= 50; z += REED_STEP) add(LAKE.maxX + 0.5, z);
  return spots;
}

// The Moor's critters: birds in the first four thorns, rabbits at the warren
// and on the heath, butterflies on the heath, ducks on the lake and two mice in
// the heather. No squirrels (no wood for them) and no villagers: no Twolegs
// walk the moor.
function critterSpawns() {
  return [
    ...moorTrees().thorns.slice(0, 4).map(({ x, z }) => ({ type: 'bird', x, z })),
    { type: 'rabbit', x: 32, z: -30, x2: 37, z2: -35 },
    { type: 'rabbit', x: 36, z: -29, x2: 30, z2: -24 },
    { type: 'rabbit', x: 4, z: 40, x2: 10, z2: 34 },
    { type: 'butterfly', x: -4, z: 24 }, { type: 'butterfly', x: 0, z: 26 }, { type: 'butterfly', x: -8, z: 26 },
    { type: 'duck', x: -20, z: 14 }, { type: 'duck', x: -18, z: 16 }, { type: 'duck', x: -22, z: 17 },
    { type: 'mouse', x: -26, z: -20, x2: -22, z2: -26 },
    { type: 'mouse', x: 10, z: -36, x2: 14, z2: -30 },
  ];
}

// A grey boulder, the first step of each chain: builder.rock's shape and
// height (its top is just over the 0.72 perch). build() makes one material per
// scene and hands it to both boulders: walk.js disposes every material at the
// end of a walk, so a module-level cache would hand the next walk a disposed
// one.
const BOULDER_GREY = 0x9a9aa2;
function greyBoulder(/** @type {number} */ x, /** @type {number} */ z, /** @type {THREE.Material} */ material) {
  const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5, 0), material);
  m.position.set(x, 0.3, z);
  return m;
}

// Bigger areas (src/grow.js; off by default). With the switch on the Moor
// gains its north strip (moornorth.js): the walkable bounds become z -90..50,
// the hills and the ground's edge move 40 m north, and the strip's own things
// are added after everything here. Nothing of the core changes: the lists
// below are the core's with the strip's put after them. Worked out on first
// use, never at import (moornorth.js reads moordress.js, which reads this
// file, so their bindings may not be ready when this module is read).
let grown = /** @type {Readonly<{ bounds: Readonly<typeof north.GROWN>, waters: readonly ((typeof MOOR_WATERS)[number] | typeof north.TARN)[], horizon: Readonly<typeof MOOR_HORIZON & { rect: typeof north.NORTH_BAND_RECT, around: number }> }> | null} */ (null);
function grownMoor() {
  if (!grown) {
    const waters = Object.freeze([...MOOR_WATERS, north.TARN]);
    grown = Object.freeze({
      bounds: Object.freeze({ ...north.GROWN }),
      waters,
      horizon: Object.freeze({
        ...MOOR_HORIZON,
        rect: north.NORTH_BAND_RECT,
        // the long sides are 40 m longer: as many cells to the metre as before
        around: 184,
      }),
    });
  }
  return grown;
}

// What the moor dressing's scatter stands on, for cutting it per tile
// (render/tilesplit.js): each thing's centre and how far its parts reach. The
// far tors are no scatter (they are the skyline, and with the switch on three
// of them stand in the strip): they stay whole.
export function moorDressItems() {
  return [
    ...moorGrass().map((/** @type {{ x: number, z: number }} */ g) => ({ x: g.x, z: g.z, r: 0.35 })),
    ...moorClitter().map((/** @type {{ x: number, z: number, r: number }} */ c) => ({ x: c.x, z: c.z, r: c.r })),
    ...moorBoulders().map((/** @type {{ x: number, z: number, r: number }} */ o) => ({ x: o.x, z: o.z, r: o.r })),
    ...moorShoreStones().map((/** @type {{ x: number, z: number, r: number }} */ o) => ({ x: o.x, z: o.z, r: o.r })),
  ];
}

export function build(/** @type {THREE.Scene} */ scene, { water = {}, wind } = /** @type {any} */ ({})) {
  const G = growOn() ? grownMoor() : null;
  const waters = G ? G.waters : MOOR_WATERS;
  const bounds = G ? G.bounds : BOUNDS;
  b.applySky(scene, 0x9cc4e4, 0xe4e6d8);
  // The ground, tinted so the moor rolls: pale crests, darker hollows,
  // bracken patches, greener by the water (moordress.js).
  const groundMesh = b.ground(120, MOOR_TURF, { surface: 'grass' });
  tintGround(groundMesh, moorGroundTint);
  scene.add(groundMesh);
  scene.add(b.horizonBand(G ? G.horizon : MOOR_HORIZON));

  const colliders = /** @type {{ x: number, z: number, r: number }[]} */ ([]);
  const addC = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => colliders.push({ x, z, r });
  const perches = [];
  const shaded = /** @type {THREE.Object3D[]} */ ([]); // what stands on the ground and wears the clouds' shade (moorshade.js)

  // --- the water --------------------------------------------------------------
  // Each mesh is built from its footprint record and added to the scene root
  // directly (test/water.test.js matches against scene.children).
  const waterFx = MOOR_WATERS.map((w) => {
    const fx = createWater(w, {
      color: WATER_COLOR,
      ...WATER_LOOK[w.id],
      quality: water.quality ?? 'high',
      reducedMotion: water.reducedMotion ?? false,
      waters: MOOR_WATERS,
    });
    scene.add(fx.mesh);
    return fx;
  });
  // MOR-2: cloud shadows slide over the ground (a patch on its own material, clocked by the lake)
  addCloudShade(groundMesh, waterFx[0], { quality: water.quality ?? 'high', reducedMotion: water.reducedMotion ?? false }); addFarView(scene, waterFx[0], { quality: water.quality ?? 'high', reducedMotion: water.reducedMotion ?? false }); // far ridges, and their shade on the same clock

  // --- the crossings ----------------------------------------------------------
  const bridge = b.logBridge(LOG_X, LOG_BRIDGE.minZ, LOG_X, LOG_BRIDGE.maxZ, LOG_W, LOG_TOP, LOG_FLAT);
  bridge.name = 'logBridge';
  scene.add(bridge);
  const stones = b.steppingStones(17.0, STONES_Z, 24.0, STONES_Z, STONES.n, STONES);
  stones.name = 'steppingStones';
  scene.add(stones);

  // --- the paths --------------------------------------------------------------
  // one call, three groups in the old order: MOOR_PATHS, then
  //   - the trail over the Pines border, in the same sand, 2 m wide (MOOR_TRAIL)
  //   - and the trail to the Gorge, the same (MOOR_GORGE_TRAIL)
  addTrails(scene, [
    { segs: MOOR_PATHS, w: PATH_W },
    { segs: MOOR_TRAIL, w: TRAIL_W },
    { segs: MOOR_GORGE_TRAIL, w: TRAIL_W },
  ], PATH_STYLE, 'moor', { decks: MOOR_WATERS.flatMap((/** @type {any} */ w) => w.decks ?? []), waters: MOOR_WATERS });

  // --- the climb chains -------------------------------------------------------
  // The Old Hawthorn, with its grey boulder at the foot, and the High Tor on
  // the moor top. The hawthorn is built with no wind, so the limb and the mouse
  // on it never part. Named so test/moor.test.js can find them and see past
  // them.
  const H = OLD_HAWTHORN;
  // The oak crown (canopy kinds): a gnarled spreading thorn, never a pale
  // birch under the brown limb.
  const hawthorn = b.tree(H.x, H.z, H.scale, { kind: 'oak' });
  hawthorn.name = 'oldHawthorn';
  // The low limb the golden mouse sits out on (src/goldmice.js), reaching west
  // from the trunk to just past the mouse, its top under the mouse's belly. A
  // child of the tree, in its scaled frame.
  const s = H.scale;
  const limb = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07 / s, 0.12 / s, 0.75 / s, 6),
    litMaterial(0x7a5230, surfaceProps('bark')),
  );
  limb.rotation.z = Math.PI / 2;
  limb.position.set(-0.6 / s, 1.9 / s, 0);
  hawthorn.add(limb);
  scene.add(hawthorn);
  addC(H.x, H.z, H.r);
  const grey = litMaterial(BOULDER_GREY, surfaceProps('cobble'));
  for (const { x, z, r, name } of CHAIN_ROCKS) {
    const rock = greyBoulder(x, z, grey);
    if (name) rock.name = name;
    scene.add(rock); shaded.push(rock);
    addC(x, z, r);
  }
  addC(HAWTHORN_ROOT.x, HAWTHORN_ROOT.z, HAWTHORN_ROOT.r);
  const T = HIGH_TOR;
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(T.rTop, T.rBottom, T.y, 7),
    litMaterial(0x8e8c88, surfaceProps('cobble')),
  );
  pillar.name = 'highTor';
  pillar.position.set(T.x, T.y / 2, T.z);
  scene.add(pillar); shaded.push(pillar);
  addC(T.x, T.z, T.r);
  perches.push(...CHAIN_PERCHES.map((p) => ({ ...p })));

  // --- the tors ---------------------------------------------------------------
  TORS.forEach(({ x, z, r, h }, i) => {
    const t = b.tor(x, z, { r, h, seed: i });
    t.name = `tor-${i}`;
    scene.add(t); shaded.push(t);
    addC(x, z, r);
    perches.push({ x, z, y: h, kind: 'stone' });
  });
  const rockSkin = withLocalUuids('moor-rock', () => addMoorRock(scene, water.quality ?? 'high')); if (rockSkin) shaded.push(rockSkin); // rock and bark pass (moorrock.js): slabs, moss, lichen over the tors

  // --- the trees ----------------------------------------------------------------
  // A thorn has a low fork (Sure Claws); a pine has none.
  // Bigger areas: with the switch on, each is tagged to be drawn only near
  // the cat (world/streamcore.js); built, placed and collided all the same.
  const { thorns, pines } = moorTrees();
  const scatterTrees = /** @type {THREE.Object3D[]} */ ([]);
  const plantTree = (/** @type {THREE.Object3D} */ g) => { scene.add(g); scatterTrees.push(g); };
  for (const { x, z, scale } of thorns) {
    plantTree(b.tree(x, z, scale, { wind }));
    addC(x, z, r2(0.5 * scale));
    perches.push(sureClawsTreePerch(x, z, scale));
  }
  for (const { x, z, scale } of pines) {
    plantTree(b.pine(x, z, scale, { wind }));
    addC(x, z, r2(0.4 * scale));
  }

  // --- the beds -----------------------------------------------------------------
  // Each one merged mesh (or two, for two colours) out of the shadow pass, and
  // no colliders: a cat pushes through.
  const reedSpots = moorReeds();
  const beds = [
    ['heather', b.heatherBed(moorHeather(), seedFromCode('moor-heather'))],
    ['gorse', b.gorseBed(moorGorse(), seedFromCode('moor-gorse'))],
    ['reeds', b.reedBed(reedSpots, seedFromCode('moor-reeds'))],
    ['burrows', b.burrows(WARREN_BURROWS, seedFromCode('moor-warren'))],
  ];
  for (const [name, bed] of beds) {
    bed.name = name;
    scene.add(bed);
    if (name === 'heather' || name === 'gorse') shaded.push(bed);
  }

  // --- the hidden mouse's bushes, and the puddles -------------------------------
  for (const [x, z] of GOLD_BUSHES) scene.add(b.bush(x, z, { wind }));
  for (const p of PUDDLES) scene.add(b.puddle(p.x, p.z, p.r));

  // --- the island -------------------------------------------------------------
  // The mound, its tree and the plank bridge, drawn by lake.js the same way
  // every shore draws them. Out of reach and out of the colliders.
  addIslandView(scene, 'moor', { wind });

  // --- the camp -------------------------------------------------------------------
  // The clan's den and the leader's rock, in the camp disc (camp.js). Every
  // device draws it, Legacy too, whatever the picks.
  addCamp(scene, { colliders }, 'moor');

  // --- the dressing ---------------------------------------------------------------
  // Looks only, last: the rolling tint's sheep paths and shingle (groundPaint),
  // and the clitter, boulders, shore stones, moor grass and far tors
  // (dressing). Every Three object in it draws its uuid from a local stream.
  const dress = withLocalUuids('moor-dressing', () => addMoorDressing(scene)); withLocalUuids('moor-undergrowth', () => addUndergrowth(scene, waterFx[0], { fits: fitsMoor, heather: moorHeather(), gorse: moorGorse(), tier: water.quality ?? 'high', reducedMotion: water.reducedMotion ?? false })); // the kit's verge drifts (moorundergrowth.js)
  // MOR-2: what stands on the ground wears its shade (heather, gorse, rocks, tors, dressing), so nothing glows inside a shadow
  for (const o of [...shaded, dress.dressing]) shadeProps(o, groundMesh);

  const groundRule = { ...MOOR_RULES.grass, water: 0.5, path: 1.8, trail: 1.3, clear: 1.6, spawn: 6 };
  const groundWorld = { waters: MOOR_WATERS, lake: LAKE, paths: MOOR_PATHS, trails: [...MOOR_TRAIL, ...MOOR_GORGE_TRAIL], trailW: TRAIL_W, sheep: sheepPathLines(), rocks: [...TORS, HIGH_TOR], spawn: SPAWN, fits: (/** @type {number} */ x, /** @type {number} */ z) => fitsMoor(x, z, groundRule), boulders: moorBoulders(), heather: moorHeather(), solid: colliders };
  const groundDress = withLocalUuids('moor-ground-dress', () => dressMoorGround(scene, groundWorld, water.quality)); // the tufts, stones and pebbles come before the strip, so the core's objects keep their order (moorground.js)
  // --- the north strip (bigger areas) -----------------------------------------------
  // After everything of the core, so the core's objects, colliders and
  // perches keep their order; wholly under local uuids, so the build's
  // Math.random draws are the same with the switch on.
  let strip = /** @type {ReturnType<typeof north.addNorthStrip> | null} */ (null);
  if (G) {
    // The core's scatter, tagged to stream (world/streamcore.js): the scatter
    // thorns and pines, the reeds and the dressing's moor grass, clitter,
    // boulders and shore stones (its far tors stay whole). The heather and
    // the gorse are Groups of two meshes, which render/striptiles.js draws
    // whole, so they are not tagged. Tags only: nothing is built, moved or
    // drawn differently here.
    for (const t of scatterTrees) streamTree(t);
    const reeds = /** @type {(typeof beds)[number]} */ (beds.find(([name]) => name === 'reeds'))[1];
    streamSmall(reeds, reedSpots, { layer: 'fine' });
    streamSmall(dress.dressing, moorDressItems()); streamSmall(groundDress.object, groundDress.items); // (the ground's tufts and stones too, moorground.js)
    strip = north.addNorthStrip(scene, { groundMesh, water, waters, waterColor: WATER_COLOR });
    waterFx.push(strip.waterFx);
    for (const c of north.northColliders()) addC(c.x, c.z, c.r);
    perches.push(...north.northTreePerches(), ...north.NORTH_PERCHES);
  }

  withLocalUuids('moor-ground-paint', () => paintMoorGround(groundMesh, scene, groundWorld, water.quality, !!G)); shadeProps(groundMesh, groundMesh); // the painted floor (moorground.js) for the tier the walk builds at; the cloud shade is patched onto it again
  return {
    name: 'The Moor',
    colliders,
    bounds: { ...bounds },
    // Bigger areas: the frozen core, for whatever must not follow the bounds
    // out (the strays' and the clan's homes, the walk's seeded spots), the
    // streams (render/striptiles.js) and the strip's rest spots. The core's
    // streams are cut over the grown Moor, not the core alone: the strip's
    // heather and gorse are merged meshes like the core's reeds, drawn by
    // those streams, and each must fall on a tile of its own (a thing past a
    // stream's rectangle goes to its nearest tile, world/strips.js). The
    // core's own things land on the same 10 m tiles either way.
    ...(G ? {
      core: { ...BOUNDS },
      strips: [...coreStreams({ areaId: 'moor', rect: north.GROWN }), north.NORTH_STRIP],
      rests: north.NORTH_RESTS.map((r) => ({ ...r })),
    } : {}),
    spawn: { x: SPAWN.x, z: SPAWN.z },
    // Nothing Twoleg-made on the Moor.
    boxes: [],
    tippables: [],
    pois: POIS.map((p) => ({ ...p })),
    collectibles: [...COLLECTIBLES.map((c) => ({ ...c })), ...(G ? north.northCollectibles() : [])],
    scenics: [...SCENICS.map((c) => ({ ...c })), ...(G ? north.northScenics() : [])],
    critterSpawns: critterSpawns(),
    moments: [
      { id: 'rabbit-bolt', type: 'rabbit', label: 'a rabbit bolting for its burrow', x: 34, z: -32, from: { x: 26, z: -22 } },
    ],
    puddles: PUDDLES.map((p) => ({ ...p })),
    waters,
    waterFx,
    groundBounce: MOOR_TURF,
    skyDusk: { top: 0x2a3554, horizon: 0x70647a },
    perches,
  };
}

// What the grass asks this area for (render/grass.js grassStyle, createGrass).
export const GRASS_HOOKS = Object.freeze({ tint: moorGroundTint, bare: null, shade: shadeGrass });
