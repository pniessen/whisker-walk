import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as b from './builder.js'; import { tread } from './water.js';
import { litMaterial, surfaceProps } from '../render/materials.js';
import { GOLD_MICE } from '../goldmice.js';
import { mulberry32, seedFromCode } from '../rng.js';
import { segDist } from '../segdist.js';
import { withLocalUuids } from './localuuids.js';
import { BRIDGE_PLANK, ISLAND_WOODS, bridgeEnds, fromWoods } from './lake.js';
import { phrase } from '../clanphrases.js';

// The island in the Pines' lake, and the bridge to it, as ground a cat walks
// on. Everything here is in Pines coordinates (metres, x east, z south) and is
// derived from lake.js, so the island the Pines walks on is the very island
// the Woods, the River and the Moor paint on their horizons.
//
// It is the meeting place, under a truce: no cat stands on it, on the bridge
// or on the lake (owner's decision 4), so ISLAND_KEEP_OUT is here beside the
// ground it guards, and it is exported so a later patrol can keep off it too.

const freeze = (o) => Object.freeze(o);

// The island's ground: a disc of dry land cut out of the lake and its bay.
// No rise: it walks flat (the neighbours' low dome is horizon-only, in fog).
const centre = fromWoods('pines', ISLAND_WOODS.x, ISLAND_WOODS.z);
export const ISLAND_LAND = freeze({ x: centre.x, z: centre.z, r: ISLAND_WOODS.r });

// The bridge deck: a strip down the plank's whole length, from 0.6 m onto the
// island to 1 m past the bridge foot onto the Pines' shore, 0.1 m in from each
// side of the plank. It runs past the foot because the cat is held 0.35 m off
// the water and the foot is only 0.2 m onto land: a deck stopping at the foot
// would leave a band at the shore the cat could not cross. The extra metre is
// over land, so it adds no walkable water, and the plank covers it, so the
// deck is still exactly what the kids see.
const [islandEnd, landEnd] = bridgeEnds('pines');
export const BRIDGE_DECK = freeze({
  x1: islandEnd.x, z1: islandEnd.z, x2: landEnd.x, z2: landEnd.z,
  halfW: BRIDGE_PLANK.w / 2 - 0.1,
}); tread(BRIDGE_DECK, BRIDGE_PLANK.y + BRIDGE_PLANK.thick / 2); // the plank top: she walks on it

// The lake and the bay round the island, as plain boxes. pines.js builds its
// `lake` and `lake-bay` waters from these, and the keep-out below uses the
// same boxes, so the two can never disagree. They live here rather than in
// pines.js because pines.js imports this module: reading them back from it
// would be an import cycle.
export const LAKE_BOX = freeze({ minX: 26, maxX: 86, minZ: 8, maxZ: 66 });
export const BAY_BOX = freeze({ minX: 0, maxX: 30, minZ: 5, maxZ: 44 });

// Where the Pines' strays and ghosts never stand (src/keepout.js): the lake and
// the bay as solid boxes, so the island inside them is covered too, and the
// bridge as a capsule, its deck plus 0.6 m each side. The margin keeps a cat
// 0.6 m back from either box's edge, so none paces the waterline.
const KEEP_OUT_MARGIN = 0.6;
export const ISLAND_KEEP_OUT = freeze({
  rects: freeze([freeze({ ...LAKE_BOX }), freeze({ ...BAY_BOX })]),
  capsules: freeze([freeze({
    x1: BRIDGE_DECK.x1, z1: BRIDGE_DECK.z1, x2: BRIDGE_DECK.x2, z2: BRIDGE_DECK.z2,
    r: BRIDGE_DECK.halfW + KEEP_OUT_MARGIN,
  })]),
  margin: KEEP_OUT_MARGIN,
});

// =============================================================================
// What is on the island: the Meeting Ring, the Old Ash, the Watch Rock, and
// things to find. pines.js builds these into its own area and appends every
// list to its own, so the island is part of the Pines walk, with the Pines'
// sound and the Pines' golden mice (gm-pines-4..6, src/goldmice.js).
//
// No cats here (owner's decision 4): finds, golden mice and wildlife only.
// Every label is in our own words, never a place name from her books.
// =============================================================================

/** @template T @param {T[]} list */ const freezeAll = (list) => freeze(list.map((r) => freeze(r)));

// The Old Ash: the big tree every shore shows, at the island's centre, at the
// size the neighbours paint it (lake.js's treeScale).
const OLD_ASH = freeze({ x: ISLAND_LAND.x, z: ISLAND_LAND.z, scale: ISLAND_WOODS.treeScale, r: 1.0 });
// Its mossy boulder, the chain's first step, south of the trunk under the limb.
// 1.5 m of grass between its collider and the trunk's, and the same to the
// south meeting stone's, so a cat walks round it either way.
const ASH_BOULDER = freeze({ x: 28, z: 31.2, r: 0.7 });
// The Watch Rock on the east shore: a low rock, then a tall flat-topped one,
// the shape of the Pines' own pillars. 2.1 m of grass between it and the water.
const WATCH_STEP = freeze({ x: 37, z: 29, r: 0.7 });
const WATCH_ROCK = freeze({ x: 38, z: 28, y: 1.9, r: 0.9, rTop: 0.75, rBottom: 0.9, sides: 7 });

// The Meeting Ring: six flat sitting stones on a ring of 6 m round the Old
// Ash. The bridge comes in through the gap between (22.8, 25) and (28, 22).
export const MEETING_STONES = freezeAll([
  { x: 33.2, z: 31 }, { x: 28, z: 34 }, { x: 22.8, z: 31 }, { x: 22.8, z: 25 }, { x: 28, z: 22 }, { x: 33.2, z: 25 },
]);
const STONE = freeze({ rTop: 0.55, rBottom: 0.65, h: 0.4, sides: 9, r: 0.6, color: 0x9a9488 });

// The two climb chains, two hops each. The limb perch is a 'tree' at 2.1, over
// Sure Claws' 1.6-2.0 band, so the ability never makes it one hop from the
// grass (src/climbing.js); the Watch Rock's top is 'stone'.
export const ISLAND_PERCHES = freezeAll([
  { x: ASH_BOULDER.x, z: ASH_BOULDER.z, y: 0.72, kind: 'stone' },
  { x: 28, z: 29.5, y: 2.1, kind: 'tree', label: 'old ash lookout', vantage: true },
  { x: WATCH_STEP.x, z: WATCH_STEP.z, y: 0.72, kind: 'stone' },
  { x: WATCH_ROCK.x, z: WATCH_ROCK.z, y: WATCH_ROCK.y, kind: 'stone', label: 'watch rock', vantage: true },
]);

// Eight points of interest for the race and the quests, all tagged
// `group: 'island'` so a race or a quest can take at most one of them and the
// bridge stays a choice. Each is 2.5 m inside the rim and 1.6 m clear of
// every collider (clearSpot's margin), so a race ring stands on its POI. The
// last is on the bridge, 8 m from the island end.
export const ISLAND_POIS = freezeAll([
  [34.7, 34.7], [25.5, 38], [18, 28], [19.8, 23.3], [28, 18], [34.7, 21.3], [25.5, 24.2], [15.76, 11.68],
].map(([x, z]) => ({ x, z, group: 'island' })));

// The island takes no gifts: Gift Paws' "leave a gift" is for a cat's own
// territory, and the meeting place belongs to no one.
export const ISLAND_SCENICS = freezeAll([
  { id: 'bridge-landing', x: 22, z: 20.5, label: 'the end of the bridge', gifts: false },
  { id: 'meeting-ring', x: 30.5, z: 25.5, get label() { return phrase('landmark.island.ring'); }, gifts: false },
  { id: 'lake-view', x: 35.5, z: 36, label: 'the lake, looking over to the Woods', gifts: false },
]);

export const ISLAND_COLLECTIBLES = freezeAll([
  { id: 'pines-find-6', x: 24.5, z: 35.5, label: 'a smooth white pebble' },
  { id: 'pines-find-7', x: 33, z: 18.5, label: 'a grey goose feather' },
  { id: 'pines-find-8', x: 17.5, z: 31, label: "a snail shell at the water's edge" },
  // on the deck, 13 m out from the shore
  { id: 'pines-find-9', x: 12.76, z: 7.68, label: 'a pine cone dropped on the planks' },
  // on the north meeting stone, so one small hop up
  { id: 'pines-find-10', x: 28, z: 22, y: STONE.h, get label() { return phrase('landmark.island.stoneFind'); } },
]);

// The bushes the hidden golden mouse (gm-pines-6) sits among. No colliders:
// a cat pushes through to it.
export const ISLAND_BUSHES = freezeAll([{ x: 22, z: 33.5 }, { x: 20, z: 35 }, { x: 22.5, z: 36.5 }]);

export const ISLAND_PUDDLES = freezeAll([{ x: 19.5, z: 26.5, r: 0.8 }]);

// Wildlife only. Two birds either side of the Old Ash's trunk, outside its
// collider so a cat can get to them; butterflies over the open grass (the
// island is sunny, unlike the pines); a mouse in the long grass by the south
// shore.
export const ISLAND_CRITTERS = freezeAll([
  { type: 'bird', x: 26.5, z: 28 }, { type: 'bird', x: 29.5, z: 28 },
  { type: 'butterfly', x: 31, z: 32 }, { type: 'butterfly', x: 25, z: 32 }, { type: 'butterfly', x: 30, z: 24 },
  { type: 'mouse', x: 24, z: 37.5, x2: 27, z2: 39.5 },
]);

// The Pines' ducks paddle round the island; the cat watches them from the
// island's north shore, on dry ground.
export const ISLAND_MOMENTS = freeze([freeze({
  id: 'duck-ring', type: 'duck', label: 'ducks paddling past the island', x: 31, z: 17.6,
  from: freeze({ x: 38, z: 15 }),
})]);

// The island's golden mice, so the reeds keep off them too: the Pines' mice
// that stand on the island's ground, found from the list rather than typed in
// by id, so they cannot drift from it (Polish 3).
export const ISLAND_GOLD = freeze(GOLD_MICE.pines.filter(
  (m) => Math.hypot(m.x - ISLAND_LAND.x, m.z - ISLAND_LAND.z) <= ISLAND_LAND.r,
));

// Everything on the island a kid looks for, climbs or watches from. pines.js
// adds these to PINES_KEEP_CLEAR; the reeds below keep 3 m off them.
const ISLAND_RECORDS = freeze([
  ...ISLAND_POIS, ...ISLAND_SCENICS, ...ISLAND_COLLECTIBLES, ...ISLAND_GOLD, ...ISLAND_PERCHES,
  ...MEETING_STONES, ...ISLAND_BUSHES, ...ISLAND_PUDDLES, ...ISLAND_MOMENTS,
]);

// Reeds round the island's rim: one clump every 2 m on a ring of 12.6 m,
// each moved in or out by up to 15 cm, so they stand on the island, inside
// its shore. Seeded by name, and every candidate draws its number whether it
// is kept or not, so both co-walkers see the same ring. None within 3 m of a
// find, a perch or a stone (so nothing a kid looks for is hidden), and none
// within 2 m of the bridge's centreline (so the landing stays open).
//
// Every 2 m, the Pines' own reed step, not the plan's 2.5 m: the POIs and
// finds near the rim stand only about 2.1 m from the ring, so at 2.5 m their
// 3 m clearance left 15 clumps, too thin to read as a reedy shore. More
// candidates, rather than a looser clearance, keep every find in the open.
const REED_RING = freeze({ r: 12.6, step: 2, jitter: 0.15 });
const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
const deckDist = (/** @type {number} */ x, /** @type {number} */ z) => segDist(x, z, BRIDGE_DECK.x1, BRIDGE_DECK.z1, BRIDGE_DECK.x2, BRIDGE_DECK.z2);
export function islandReeds() {
  const rng = mulberry32(seedFromCode('island-reeds'));
  const n = Math.round((2 * Math.PI * REED_RING.r) / REED_RING.step);
  const spots = [];
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n;
    const rad = REED_RING.r + (rng() * 2 - 1) * REED_RING.jitter;
    const x = r2(ISLAND_LAND.x + Math.cos(a) * rad);
    const z = r2(ISLAND_LAND.z + Math.sin(a) * rad);
    if (deckDist(x, z) < 2) continue;
    if (ISLAND_RECORDS.some((/** @type {{ x: number, z: number }} */ p) => Math.hypot(x - p.x, z - p.z) < 3)) continue;
    spots.push({ x, z });
  }
  return spots;
}

// The island's dressing (polish-heather): ferns round the Old Ash's roots and
// the rim, toadstools, one fallen log on the south-east grass, and a second,
// inner reed fringe. A fixed list, picked by hand and checked by
// test/islanddressing.test.js: every spot is 1.6 m clear of each collider's
// edge, 2 m from everything a kid looks for or climbs, 1.5 m from the deck
// and inside the shore. The reeds are the one derived list: hashed jitter
// (hash01, no rng), 2.5 m from the deck and from every record.
const INNER_REEDS = freeze({ r: 11.8, step: 2.4, jitter: 0.15 });
export function islandInnerReeds() {
  const n = Math.round((2 * Math.PI * INNER_REEDS.r) / INNER_REEDS.step);
  const spots = [];
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n;
    const rad = INNER_REEDS.r + (b.hash01(i, 7, 411) * 2 - 1) * INNER_REEDS.jitter;
    const x = r2(ISLAND_LAND.x + Math.cos(a) * rad);
    const z = r2(ISLAND_LAND.z + Math.sin(a) * rad);
    if (deckDist(x, z) < 2.5) continue;
    if (ISLAND_RECORDS.some((/** @type {{ x: number, z: number }} */ p) => Math.hypot(x - p.x, z - p.z) < 2.5)) continue;
    spots.push({ x, z });
  }
  return spots;
}
export const ISLAND_DRESSING = freeze({
  ferns: freezeAll([
    { x: 24.4, z: 27 }, { x: 31.8, z: 27.4 }, { x: 25.5, z: 30.3 }, { x: 27.8, z: 24.8 },
    { x: 37, z: 21.7 }, { x: 33.3, z: 37.1 },
  ]),
  toadstools: freezeAll([{ x: 24.9, z: 26.2 }, { x: 32, z: 35 }, { x: 36.4, z: 31.6 }]),
  log: freeze({ x: 37.5, z: 33, length: 2.2, yaw: -0.49 }),
  reeds: freezeAll(islandInnerReeds()),
});

// ISL-1 beauty pass: wear, damp, leaves. The meeting stones show use (worn top,
// damp foot), the puddle has an edge, and leaves/needles nest on the bridge.
// Every spot hashed from its index (b.hash01).
export const ISLAND_BEAUTY = freeze({
  stoneFoot: freezeAll(MEETING_STONES.map((/** @type {{ x: number, z: number }} */ s, /** @type {number} */ i) => ({ ...s, i }))),  // dark damp skirt
  stoneTop: freezeAll(MEETING_STONES.map((/** @type {{ x: number, z: number }} */ s, /** @type {number} */ i) => ({ ...s, i }))),   // pale worn patch
  puddleEdge: freeze({ ...ISLAND_PUDDLES[0], i: 0 }),                  // faint darkening
  bridgeLeaves: freezeAll([
    { x: 19, z: 15.5, i: 0 }, { x: 16, z: 11.5, i: 1 }, { x: 13, z: 7.5, i: 2 },
  ]),  // caught in deck, on the bridge from island to shore
});

// A mossy boulder, the first step of each chain: builder.rock's shape and
// height, the Woods' mossy boulder. The two share the material buildIsland
// makes, one per build: walk.js disposes every material at the end of a walk,
// so a module-level one would be handed to the next walk already disposed.
// polish-moorlook (Pass 10): the Highrock's recipe (camp.js), so the two read
// as rocks and not pale grey soap bars. Same dodecahedron, same place and
// height (each is the first step of a chain: its top stays at the 0.72 perch),
// 0 more triangles. Turned about y by a hash of its spot, and a little
// narrower one way, so the two are not twins. Normals mostly round (the
// corner's direction from the centre, with FACET of its face's own kept, so
// it stays low-poly). Coloured per corner, a multiplier on MOSSY (the
// material is vertex-coloured): granite dark at the foot to light at the
// top, mottled by a hash; moss where the round normal faces up, olive at a
// patch's edge into MOSS at its heart; now and then a pale lichen corner.
const MOSSY = 0x8c897e;
const BOULDER = {
  facet: 0.35,
  narrow: 0.9,       // the stretch on one axis, 0.9..1 (never wider than its collider)
  foot: 0.6,         // the grey at the waterline-dark foot ...
  top: 1.04,         // ... and at the top
  speck: 0.1,        // ± half this by a hash of the corner
  mossUp: [0.25, 0.75], // round normal's y: no moss below, full above
  moss: 0x5f6e34,
  olive: 0x77783e,
  lichen: 0xc4c094,
  lichenShare: 0.12,
};
const h4 = (/** @type {number} */ a, /** @type {number} */ y, /** @type {number} */ c, /** @type {number} */ salt) => b.hash01(a + 3.7 * y, c - 1.3 * y, salt);
function boulderGeometry(/** @type {number} */ x, /** @type {number} */ z) {
  const g = new THREE.DodecahedronGeometry(0.5, 0);
  const pos = g.attributes.position;
  const nrm = g.attributes.normal;
  const yaw = h4(x, 0, z, 71) * Math.PI * 2;
  const sq = BOULDER.narrow + (1 - BOULDER.narrow) * h4(x, 1, z, 72);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const base = new THREE.Color(MOSSY);
  const over = (/** @type {number} */ hex) => { const k = new THREE.Color(hex); return [k.r / base.r, k.g / base.g, k.b / base.b]; };
  const moss = over(BOULDER.moss);
  const olive = over(BOULDER.olive);
  const lichen = over(BOULDER.lichen);
  const col = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  const f = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    // turn and narrow (x only, before the turn), so the top stays where it was
    const lx = pos.getX(i) * sq, ly = pos.getY(i), lz = pos.getZ(i);
    pos.setXYZ(i, lx * c - lz * s, ly, lx * s + lz * c);
    const fx = nrm.getX(i), fz = nrm.getZ(i);
    f.set(fx * c - fz * s, nrm.getY(i), fx * s + fz * c);
    v.set(pos.getX(i), pos.getY(i), pos.getZ(i)).normalize();
    const roundY = v.y;
    v.multiplyScalar(1 - BOULDER.facet).addScaledVector(f, BOULDER.facet).normalize();
    nrm.setXYZ(i, v.x, v.y, v.z);
    // every hash takes the corner's world place, so a corner shared by
    // several faces is one colour where they meet
    const wx = pos.getX(i) + x, wy = pos.getY(i), wz = pos.getZ(i) + z;
    const t = Math.max(0, Math.min(1, (wy + 0.3) / 0.8)); // y 0 (the ground) .. the top
    const grey = (BOULDER.foot + (BOULDER.top - BOULDER.foot) * t) * (1 + (h4(wx, wy, wz, 73) - 0.5) * BOULDER.speck);
    let k = [grey, grey, grey];
    const up = Math.max(0, Math.min(1, (roundY - BOULDER.mossUp[0]) / (BOULDER.mossUp[1] - BOULDER.mossUp[0])));
    const m = up * (0.55 + 0.45 * h4(wx, wz, wy, 74));
    if (m > 0) {
      const tone = m < 0.6 ? olive : moss;
      k = k.map((g0, j) => g0 + (tone[j] * 0.9 - g0) * Math.min(1, m * 1.2));
    } else if (h4(wz, wx, wy, 75) < BOULDER.lichenShare) {
      k = k.map((g0, j) => g0 + (lichen[j] * 0.95 - g0) * 0.6);
    }
    col[i * 3] = k[0]; col[i * 3 + 1] = k[1]; col[i * 3 + 2] = k[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
// The same recipe for the flat-topped stones (the Meeting Ring's six and the
// Watch Rock), which were the palest things on the island: an upright
// CylinderGeometry centred on its middle, coloured per corner as a
// multiplier on its material's own hex (kept, the tests read it): dark at the
// foot to light at the rim, mottled, and moss on some of the top's corners
// (the cap's centre always a little mossy, so a patch spreads from it). The
// side's corners share their place with no cap corner, so hard rims stay.
const STONE_TOP = 0.9;
// Wear and damp beauty: pale worn patches at the top where cats sit, darker
// damp ring at the foot. Use beauty salt offset for deterministic enhancement.
const STONE_BEAUTY = { wearLight: 1.15, dampDark: 0.5, wearSpread: 0.3, dampSpread: 0.4 };
/** @param {THREE.CylinderGeometry} g @param {number} x @param {number} z @param {number} base @param {number} salt @param {boolean} [enhance] */ function shadeStone(g, x, z, base, salt, enhance) {
  const pos = g.attributes.position;
  const nrm = g.attributes.normal;
  const h = g.parameters.height;
  const c0 = new THREE.Color(base);
  const over = (/** @type {number} */ hex) => { const k = new THREE.Color(hex); return [k.r / c0.r, k.g / c0.g, k.b / c0.b]; };
  const moss = over(BOULDER.moss);
  const olive = over(BOULDER.olive);
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
    const t = vy / h + 0.5;
    const wx = vx + x, wz = vz + z;
    // a pale stone: its top a little under the boulders' (STONE_TOP)
    let grey = (BOULDER.foot + (STONE_TOP - BOULDER.foot) * t) * (1 + (h4(wx, vy, wz, salt) - 0.5) * BOULDER.speck);
    // ISL-1: enhance with wear (top lighter) and damp (foot darker)
    if (enhance) {
      if (t > 1 - STONE_BEAUTY.wearSpread) {
        const wearT = (t - (1 - STONE_BEAUTY.wearSpread)) / STONE_BEAUTY.wearSpread;
        const wearMask = (0.5 + 0.5 * Math.cos(wearT * Math.PI)) * (0.6 + 0.4 * h4(wx, 1, wz, 92));
        grey = grey * (1 + (STONE_BEAUTY.wearLight - 1) * wearMask * 0.3);
      }
      if (t < STONE_BEAUTY.dampSpread) {
        const dampT = t / STONE_BEAUTY.dampSpread;
        const dampMask = (1 - Math.cos((1 - dampT) * Math.PI) * 0.5) * (0.7 + 0.3 * h4(wx, -1, wz, 93));
        grey = grey * (1 - (1 - STONE_BEAUTY.dampDark) * dampMask * 0.4);
      }
    }
    let k = [grey, grey, grey];
    if (nrm.getY(i) > 0.9) {
      const centre = Math.hypot(vx, vz) < 1e-6;
      const m = centre ? 0.7 : (h4(wx, vy, wz, salt + 1) < 0.6 ? 0.45 + 0.5 * h4(wz, vy, wx, salt + 2) : 0.15);
      const tone = m < 0.6 ? olive : moss;
      k = k.map((g0, j) => g0 + (tone[j] * 0.9 - g0) * m);
    }
    col[i * 3] = k[0]; col[i * 3 + 1] = k[1]; col[i * 3 + 2] = k[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
function mossyBoulder(/** @type {number} */ x, /** @type {number} */ z, /** @type {THREE.Material} */ material) {
  const m = new THREE.Mesh(boulderGeometry(x, z), material);
  m.position.set(x, 0.3, z);
  return m;
}

// ISL-1: fallen leaves and pine needles on the bridge deck, caught between
// planks. A simple sheet per spot, rotated by its hash and scattered slightly.
function bridgeLeaves(/** @type {{ x: number, z: number, i: number }[]} */ spots) {
  const geoms = [];
  const leafMat = litMaterial(0x5a4a2a, surfaceProps('grass'));
  for (const { x, z, i } of spots) {
    const tris = new THREE.BufferGeometry();
    const verts = [];
    const r = 0.1 + 0.08 * b.hash01(i, 1, 101);  // leaf size
    const rot = b.hash01(i, 2, 102) * Math.PI;    // rotation
    const c = Math.cos(rot), s = Math.sin(rot);
    // lean toward the gap: narrow leaf drifted by wind
    const drift = (b.hash01(i, 3, 103) - 0.5) * 0.08;
    verts.push([0, 0.005, 0], [r * c - drift * s, 0.005, r * s + drift * c], [drift * c - r * s, 0.005, drift * s + r * c]);
    const col = [0.6 + 0.2 * b.hash01(i, 4, 104), 0.5 + 0.2 * b.hash01(i, 5, 105), 0.3 + 0.2 * b.hash01(i, 6, 106)];
    tris.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts.flat()), 3));
    tris.setAttribute('color', new THREE.BufferAttribute(new Float32Array([col, col, col].flat()), 3));
    const m = new THREE.Mesh(tris, leafMat);
    m.position.set(x, 0.045, z);
    geoms.push(m);
  }
  const merged = new THREE.Group();
  for (const m of geoms) merged.add(m);
  return merged;
}

// Builds the island's landmarks and bushes into the scene, and returns their
// colliders and perches for pines.js to append to its own. Every mesh a test
// looks for is named.
export function buildIsland(/** @type {THREE.Scene} */ scene, { wind, tier } = /** @type {{ wind?: NonNullable<Parameters<typeof b.bush>[2]>['wind'], tier?: unknown }} */ ({})) {
  const colliders = /** @type {{ x: number, z: number, r: number }[]} */ ([]);
  const perches = ISLAND_PERCHES.map((/** @type {{ x: number, z: number, y: number, kind: string, label?: string, vantage?: boolean }} */ p) => ({ ...p }));

  // The Old Ash, and the limb the golden mouse sits out on. The limb is a
  // child of the tree, in its scaled frame, so it sways with it: it reaches
  // south from the trunk at 2.0 m, from 0.6 to 2.2 m out, its thin end
  // outward, its top just under the mouse.
  // kind 'round' by name: lake.js draws this same tree from the neighbouring
  // areas at other (x, z), so letting each hash its own crown gave it three.
  const ash = b.tree(OLD_ASH.x, OLD_ASH.z, OLD_ASH.scale, { wind, kind: 'round' });
  ash.name = 'oldAsh';
  const s = OLD_ASH.scale;
  const limb = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07 / s, 0.12 / s, 1.6 / s, 6),
    litMaterial(0x7a5230, surfaceProps('bark')),
  );
  limb.rotation.x = Math.PI / 2;
  limb.position.set(0, 2.0 / s, 1.4 / s);
  ash.add(limb);
  scene.add(ash);
  colliders.push({ x: OLD_ASH.x, z: OLD_ASH.z, r: OLD_ASH.r });

  // The two chain boulders, one material between them.
  const mossy = litMaterial(MOSSY, { ...surfaceProps('cobble'), vertexColors: true });
  for (const [rec, name] of [[ASH_BOULDER, 'ashBoulder'], [WATCH_STEP, 'watchRockStep']]) {
    const rock = mossyBoulder(rec.x, rec.z, mossy);
    rock.name = name;
    // The walk tree fade's tag (polish-stagehandoff): a 0.7 m boulder beside
    // the lens fills a phone screen, so it fades like a trunk.
    rock.userData.fadeOccluder = [{ t: 'ell', y: 0, r: 0.5, ry: 0.5 }];
    scene.add(rock);
    colliders.push({ x: rec.x, z: rec.z, r: rec.r });
  }

  // The Watch Rock, as wide at its foot as its collider, so a cat walking
  // round it never stops short of what it sees.
  const watch = new THREE.Mesh(
    shadeStone(new THREE.CylinderGeometry(WATCH_ROCK.rTop, WATCH_ROCK.rBottom, WATCH_ROCK.y, WATCH_ROCK.sides),
      WATCH_ROCK.x, WATCH_ROCK.z, 0x8e8c88, 81),
    litMaterial(0x8e8c88, { ...surfaceProps('cobble'), vertexColors: true }),
  );
  watch.name = 'watchRock';
  watch.position.set(WATCH_ROCK.x, WATCH_ROCK.y / 2, WATCH_ROCK.z);
  watch.userData.fadeOccluder = [{ t: 'cyl', r: WATCH_ROCK.rBottom, y0: -WATCH_ROCK.y / 2, y1: WATCH_ROCK.y / 2 }];
  scene.add(watch);
  colliders.push({ x: WATCH_ROCK.x, z: WATCH_ROCK.z, r: WATCH_ROCK.r });

  // The Meeting Ring: the six stones merged into one mesh, one draw call. It
  // is 0.4 m tall, so it casts shadows. It gets no contact shadow, though:
  // merged, it is 12 m across, over contactshadows.js's MAX_SPAN, and a
  // 0.4 m stone sits fine on the grass without one. ISL-1 beauty: worn and damp.
  const parts = MEETING_STONES.map((/** @type {{ x: number, z: number }} */ { x, z }) => {
    const g = shadeStone(new THREE.CylinderGeometry(STONE.rTop, STONE.rBottom, STONE.h, STONE.sides), x, z, STONE.color, 85, true);
    g.rotateY(h4(x, 0, z, 88) * Math.PI);
    g.translate(x, STONE.h / 2, z);
    return g;
  });
  const ring = new THREE.Mesh(mergeGeometries(parts, false), litMaterial(STONE.color, { ...surfaceProps('cobble'), vertexColors: true }));
  for (const g of parts) g.dispose();
  ring.name = 'meetingRing';
  scene.add(ring);
  for (const { x, z } of MEETING_STONES) {
    colliders.push({ x, z, r: STONE.r });
    perches.push({ x, z, y: STONE.h, kind: 'stone' });
  }

  // The hidden mouse's bushes, and the puddle.
  for (const { x, z } of ISLAND_BUSHES) scene.add(b.bush(x, z, { wind }));
  for (const p of ISLAND_PUDDLES) scene.add(b.puddle(p.x, p.z, p.r));

  // The dressing: low, out of the shadow pass, no colliders. Local uuids keep
  // the Pines' draw count and the flat trace where they were.
  withLocalUuids('island-dressing', () => {
    const { ferns, toadstools, log, reeds } = ISLAND_DRESSING;
    const add = (/** @type {THREE.Object3D} */ obj, /** @type {string} */ name) => {
      obj.name = name;
      obj.traverse((o) => {
        if (o.isMesh) { o.castShadow = false; o.userData.noCast = true; }
      });
      scene.add(obj);
    };
    add(b.fernBed(ferns, seedFromCode('island-ferns')), 'islandFerns');
    add(b.toadstools(toadstools, seedFromCode('island-toadstools')), 'islandToadstools');
    add(b.fallenLog(log.x, log.z, log.length, log.yaw), 'islandLog');
    add(b.reedBed(reeds, seedFromCode('island-reeds2')), 'islandReeds2');
    // ISL-1: bridge leaves and needles caught in the deck
    add(bridgeLeaves(ISLAND_BEAUTY.bridgeLeaves), 'islandBridgeLeaves');
  });

  import('./islandground.js').then((m) => m.paintIslandGround(scene, { land: ISLAND_LAND, deck: BRIDGE_DECK, ring: MEETING_STONES, ash: OLD_ASH, watch: WATCH_ROCK, solid: colliders, records: [...ISLAND_RECORDS, ...ISLAND_DRESSING.ferns, ...ISLAND_DRESSING.toadstools, ISLAND_DRESSING.log, ...ISLAND_DRESSING.reeds] }, tier)).catch(() => {}); /* the ground: its own lazy chunk (islandground.js), like riverwild.js */ return { colliders, perches };
}
