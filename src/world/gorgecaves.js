import * as THREE from 'three';
import * as b from './builder.js';
import { litMaterial, surfaceProps } from '../render/materials.js';
import { GORGE_CAVES, CAMP_DEN, CAMP_DEN_HEADROOM, gorgeBareGround } from './gorgeshape.js';
import { GOLD_MICE } from '../goldmice.js';
import { mulberry32, seedFromCode } from '../rng.js';
import { segDist } from '../segdist.js';
import { campLayout, campDressing } from './camp.js';
import { withLocalUuids } from './localuuids.js';
import { caveRoom, caveTunnel, crystalClusters, CLUSTER_SPREAD, CORNER_R } from './caveroom.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// The Gorge's deep caves and the camp den's lining, split out of gorge.js (which re-exports
// every name here): the cave colours, where crystals and flecks stand, and the chamber,
// tunnel and den-lining meshes. A pure move, no change in what is drawn.

const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
const inRect = (/** @type {import('../types/gorge.js').Rect} */ r, /** @type {number} */ x, /** @type {number} */ z) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ;
const bareGround = (() => { let g; return () => (g ??= gorgeBareGround()); })(); // the caves' walls are read off this (see gorgeBareGround)
export const MOUTH_TINT_LEN = 3.5; // caveTunnelFor's mouthTint run; mouthTintsFor (gorge.js) reads it too

// Five finds: one at the back of each deep cave, one on the floor and one on
// the clifftop.
export const COLLECTIBLES = [
  { id: 'gorge-find-1', x: -27, z: 33, label: 'a smooth white pebble' }, // the Echo Cave
  { id: 'gorge-find-2', x: 24.5, z: 8, label: 'a tuft of soft grey fur' }, // the Snug Cave
  { id: 'gorge-find-3', x: 43, z: -40, label: 'a gold-flecked stone' }, // the Glitter Cave
  { id: 'gorge-find-4', x: -4, z: 18, label: 'a curly fern frond' },
  { id: 'gorge-find-5', x: 20, z: -34, label: 'a hawk feather' },
];

// --- inside the deep caves (part 3, C5) -----------------------------------------
// Each deep cave's chamber has crystal clusters at the foot of its walls, in
// the cave's own colour (caveroom.js's crystalClusters; the Glitter Cave the
// most and biggest, the Snug Cave a few small ones), and the walls near them
// catch their glow; the Glitter Cave has gold flecks on its walls too.
// They are soft and emissive and never move. Spots are seeded by the cave's
// name, and every candidate draws all its numbers whether it is kept or not.
// A spot is kept only where the wall really is rock (not the opening into the
// bend), with the cave's floor in front of it and rock behind it far enough
// along either way that its whole cluster stays inside the chamber. Every
// crystal keeps CAVE_PATH_CLEAR off the cave's walking line and
// CAVE_FIND_CLEAR off its find and golden mouse.
export const CAVE_COLORS = Object.freeze({ echo: 0x9fc7d8, snug: 0xe8c890, glitter: 0xf2d27a });
const FLECK_COLOR = 0xe8b84a;
export const CAVE_PATH_CLEAR = 0.6;
export const CAVE_FIND_CLEAR = 0.4;
const CRYSTAL_TRIES = 80;
// Each cave its own: the Glitter Cave the most and the biggest, the Snug Cave
// a few small ones (it has the moss and the nest).
const CRYSTAL_CAP = Object.freeze({ glitter: 14, echo: 8, snug: 6 });
const CRYSTAL_GAP = Object.freeze({ glitter: 0.75, echo: 1.0, snug: 1.1 }); // between two spots
export const CRYSTAL_SIZE = Object.freeze({ glitter: 1.3, echo: 1.0, snug: 0.85 });
const CRYSTAL_OFF = [0.1, 0.2]; // a spot's distance out from its wall (then out past the liner)
const CRYSTAL_REACH = CLUSTER_SPREAD + 0.1; // a cluster's reach from its spot
// The liner stands up to 0.07 m in from the wall line beside a spot
// (caveroom.js's WALL_BUMP; spots keep off its corner arcs), and a cluster's
// spot moves out by it: the clear check allows for that.
const LINER_SLACK = 0.08;
const LINER_HS = [0.05, 0.35, 0.7, 1.0]; // heights the liner's depth is read at
const FLECK_TRIES = 120;
const FLECK_CAP = 40;
const FLECK_H = [0.35, 2.4]; // over the cave's floor, under the chamber's 3 m roof
const FLECK_REACH = 0.1;

// The chamber's four walls, each as a start, a direction along it, a length
// and the normal into the cave, walked as one perimeter.
function chamberWalls(/** @type {import('../types/gorge.js').Rect} */ r) {
  return [
    { x: r.minX, z: r.minZ, dx: 1, dz: 0, len: r.maxX - r.minX, nx: 0, nz: 1 }, // north
    { x: r.maxX, z: r.minZ, dx: 0, dz: 1, len: r.maxZ - r.minZ, nx: -1, nz: 0 }, // east
    { x: r.maxX, z: r.maxZ, dx: -1, dz: 0, len: r.maxX - r.minX, nx: 0, nz: -1 }, // south
    { x: r.minX, z: r.maxZ, dx: 0, dz: -1, len: r.maxZ - r.minZ, nx: 1, nz: 0 }, // west
  ];
}
function wallPoint(/** @type {import('../types/gorge.js').Wall[]} */ walls, /** @type {number} */ t) {
  let rest = t;
  for (const w of walls) {
    if (rest <= w.len) return { x: w.x + w.dx * rest, z: w.z + w.dz * rest, nx: w.nx, nz: w.nz, tx: w.dx, tz: w.dz };
    rest -= w.len;
  }
  return null;
}
// Whether the wall at p is rock for `reach` either way along it, with the
// cave's floor in front of it all the way.
function wallHolds(/** @type {import('../types/gorge.js').Cave} */ cave, /** @type {import('../types/gorge.js').WallPt} */ p, /** @type {number} */ reach) {
  const g = bareGround();
  for (const s of [-reach, 0, reach]) {
    const x = p.x + p.tx * s;
    const z = p.z + p.tz * s;
    if (g.y(x - p.nx * 0.1, z - p.nz * 0.1) < cave.y + 1) return false;
    if (g.y(x + p.nx * 0.3, z + p.nz * 0.3) !== cave.y) return false;
  }
  return true;
}
export const caveFinds = (/** @type {import('../types/gorge.js').Cave} */ cave) => [...COLLECTIBLES, ...GOLD_MICE.gorge]
  .filter((f) => cave.rects.some((r) => inRect(r, f.x, f.z)));
export const cavePathDist = (/** @type {import('../types/gorge.js').Cave} */ cave, /** @type {number} */ x, /** @type {number} */ z) => Math.min(...cave.path.slice(1).map((q, i) => segDist(x, z, ...cave.path[i], ...q)));
export function caveClear(/** @type {import('../types/gorge.js').Cave} */ cave, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ reach) {
  if (cavePathDist(cave, x, z) < CAVE_PATH_CLEAR + reach) return false;
  return caveFinds(cave).every((f) => Math.hypot(x - f.x, z - f.z) >= CAVE_FIND_CLEAR + reach);
}
export const chamberOf = (/** @type {import('../types/gorge.js').Cave} */ cave) => /** @type {import('../types/gorge.js').Rect & { tag: string }} */ (cave.rects.find((r) => r.tag.endsWith('-chamber')));
// Whether the chamber's wall at (x, z), a point on its wall line, is rock:
// the ground just outside it stands a metre and more over the cave's floor
// (the opening into the bend does not). Off the wall line, false.
export function chamberRockAt(/** @type {import('../types/gorge.js').Cave} */ cave) {
  const r = chamberOf(cave);
  const g = bareGround();
  const e = 1e-6;
  return (/** @type {number} */ x, /** @type {number} */ z) => {
    const dx = x <= r.minX + e ? -0.1 : x >= r.maxX - e ? 0.1 : 0;
    const dz = z <= r.minZ + e ? -0.1 : z >= r.maxZ - e ? 0.1 : 0;
    if (!dx && !dz) return false;
    return g.y(x + dx, z + dz) >= cave.y + 1;
  };
}
// The chamber's dressing (caveroom.js): the rounded liner with its cove,
// stalactites, moss, and the Snug Cave's nest. Seeded by the cave's name.
// The walls and moss catch the crystals' glow (glow: false leaves it out).
export function caveRoomFor(/** @type {import('../types/gorge.js').CaveId} */ caveId, /** @type {{ glow?: boolean }} */ { glow = true } = {}) {
  const cave = /** @type {(typeof GORGE_CAVES)[number]} */ (GORGE_CAVES.find((c) => c.id === caveId));
  return caveRoom(cave, {
    clear: (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ reach) => caveClear(cave, x, z, reach),
    rockAt: chamberRockAt(cave),
    seed: seedFromCode(`gorge-caveroom-${cave.id}`),
    crystals: glow ? { spots: caveCrystalSpots(cave), color: CAVE_COLORS[cave.id] } : null,
  });
}
// The corridor's and the bend's rounded, rough tunnel (caveroom.js's
// caveTunnel), with its roots, stalactites and moss. Seeded by the cave's name.
// Its walls by the chamber catch the crystals' glow as the chamber's do.
// mouthTint (a hex, mouthTintsFor's): the liner's first metres start in the
// sandstone round the mouth (polish-gorge5); unset, as before.
export function caveTunnelFor(/** @type {import('../types/gorge.js').CaveId} */ caveId, { glow = true, mouthTint } = /** @type {any} */ ({})) {
  const cave = /** @type {(typeof GORGE_CAVES)[number]} */ (GORGE_CAVES.find((c) => c.id === caveId));
  return caveTunnel(cave, {
    clear: (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ reach) => caveClear(cave, x, z, reach),
    seed: seedFromCode('gorge-cavetunnel-' + cave.id),
    crystals: glow ? { spots: caveCrystalSpots(cave), color: CAVE_COLORS[cave.id] } : null,
    mouthTint: mouthTint === undefined ? undefined : { color: mouthTint, len: MOUTH_TINT_LEN },
  });
}
// Where each crystal cluster stands: its spot moved out from the wall by the
// liner's depth there (the deepest of a few heights up the cluster), so the
// liner never swallows a cluster.
export function crystalBases(/** @type {import('../types/gorge.js').Cave} */ cave, /** @type {{ linerDepth: (x: number, y: number, z: number, nx: number, nz: number) => number }} */ room) {
  return caveCrystalSpots(cave).map((s) => {
    const depth = Math.max(...LINER_HS.map((h) => room.linerDepth(s.wx, cave.y + h, s.wz, s.nx, s.nz)));
    return { ...s, x: s.x + s.nx * depth, z: s.z + s.nz * depth };
  });
}

const crystalsOnce = /** @type {Map<string, readonly import('../types/gorge.js').Spot[]>} */ (new Map());
export function caveCrystalSpots(/** @type {import('../types/gorge.js').Cave} */ cave) {
  if (crystalsOnce.has(cave.id)) return /** @type {readonly import('../types/gorge.js').Spot[]} */ (crystalsOnce.get(cave.id));
  const walls = chamberWalls(chamberOf(cave));
  const perimeter = walls.reduce((s, w) => s + w.len, 0);
  const r = chamberOf(cave);
  const cap = CRYSTAL_CAP[cave.id] ?? 10, gap = CRYSTAL_GAP[cave.id] ?? 1.0;
  const rng = mulberry32(seedFromCode(`gorge-crystals-${cave.id}`));
  const kept = /** @type {import('../types/gorge.js').Spot[]} */ ([]);
  for (let i = 0; i < CRYSTAL_TRIES; i++) {
    const t = perimeter * rng();
    const off = CRYSTAL_OFF[0] + (CRYSTAL_OFF[1] - CRYSTAL_OFF[0]) * rng();
    if (kept.length >= cap) continue;
    const p = wallPoint(walls, t);
    if (!p || !wallHolds(cave, p, CRYSTAL_REACH + 0.05)) continue;
    // off the liner's rounded corners (it stands up to 0.46 m in on an arc)
    const along = p.nz ? Math.min(p.x - r.minX, r.maxX - p.x) : Math.min(p.z - r.minZ, r.maxZ - p.z);
    if (along < CORNER_R) continue;
    const x = r2(p.x + p.nx * off);
    const z = r2(p.z + p.nz * off);
    if (!caveClear(cave, x, z, CRYSTAL_REACH + LINER_SLACK)) continue;
    if (!kept.every((o) => Math.hypot(x - o.x, z - o.z) >= gap)) continue;
    kept.push({ x, z, y: cave.y, nx: p.nx, nz: p.nz, wx: r2(p.x), wz: r2(p.z) });
  }
  const out = Object.freeze(kept.map((o) => Object.freeze(o)));
  crystalsOnce.set(cave.id, out);
  return out;
}

let flecksOnce = /** @type {readonly Readonly<{ x: number, z: number, y: number, nx: number, nz: number }>[] | null} */ (null);
export function glitterFleckSpots() {
  if (flecksOnce) return flecksOnce;
  const cave = /** @type {(typeof GORGE_CAVES)[number]} */ (GORGE_CAVES.find((c) => c.id === 'glitter'));
  const walls = chamberWalls(chamberOf(cave));
  const perimeter = walls.reduce((s, w) => s + w.len, 0);
  const rng = mulberry32(seedFromCode('gorge-flecks-glitter'));
  const kept = [];
  for (let i = 0; i < FLECK_TRIES; i++) {
    const t = perimeter * rng();
    const h = FLECK_H[0] + (FLECK_H[1] - FLECK_H[0]) * rng();
    if (kept.length >= FLECK_CAP) continue;
    const p = wallPoint(walls, t);
    if (!p || !wallHolds(cave, p, FLECK_REACH)) continue;
    if (!caveClear(cave, p.x, p.z, FLECK_REACH)) continue;
    kept.push({ x: r2(p.x), z: r2(p.z), y: r2(cave.y + h), nx: p.nx, nz: p.nz });
  }
  flecksOnce = Object.freeze(kept.map((o) => Object.freeze(o)));
  return flecksOnce;
}

// One group per deep cave, `caveInterior:<id>`, hidden until gorgelife.js
// shows it (only near its cave and on its level, C5).
// The chamber's room and the corridor's tunnel are one mesh, `caveRoom:<id>`.
// The chamber's room and its crystal clusters (caveroom.js) are made on local
// uuids, so they take no Math.random draws from the Gorge build (pinned in
// waterlooks.test.js). The clusters and the Glitter Cave's flecks sit on or in
// front of the room's liner, which stands a little in from the wall line
// they were placed on.
export function caveInterior(/** @type {import('../types/gorge.js').Cave} */ cave, /** @type {number | undefined} */ mouthTint) {
  const g = new THREE.Group();
  g.name = `caveInterior:${cave.id}`;
  g.userData.caveId = cave.id;
  const { room, mesh, crystals } = withLocalUuids(`gorge-uuids-caveroom-${cave.id}`, () => {
    const made = caveRoomFor(cave.id);
    // the corridor's tunnel rides in the same mesh: no new draw
    const tunnel = caveTunnelFor(cave.id, { mouthTint });
    const geometry = mergeGeometries([/** @type {THREE.BufferGeometry} */ (made.geometry), tunnel.geometry]);
    // the merged copy is the one drawn; room.linerDepth (used below for the
    // clusters and flecks) reads the room's own position list, not its geometry
    /** @type {THREE.BufferGeometry} */ (made.geometry).dispose();
    tunnel.geometry.dispose();
    const m = new THREE.Mesh(geometry, litMaterial(0xffffff, { vertexColors: true, ...surfaceProps('cobble') }));
    m.name = `caveRoom:${cave.id}`;
    m.castShadow = false;
    m.userData.noCast = true;
    const c = crystalClusters(crystalBases(cave, made), seedFromCode(`gorge-crystals-${cave.id}`),
      { color: CAVE_COLORS[cave.id], size: CRYSTAL_SIZE[cave.id], id: cave.id });
    return { room: made, mesh: m, crystals: c };
  });
  g.add(crystals);
  if (cave.id === 'glitter') {
    const flecks = glitterFleckSpots().map((f) => {
      const d = room.linerDepth(f.x, f.y, f.z, f.nx, f.nz);
      return { ...f, x: f.x + f.nx * d, z: f.z + f.nz * d };
    });
    g.add(b.caveFlecks(flecks, seedFromCode('gorge-flecks-glitter'), { color: FLECK_COLOR }));
  }
  g.add(mesh);
  g.visible = false;
  return g;
}

// Every camp spot a den stone (and the den's lining) keeps clear of: the
// seats, the leader's rock, the nests and the fresh-kill pile (camp.js's
// records, read only), each { x, z, r }.
export function campSpots() {
  const L = /** @type {NonNullable<ReturnType<typeof campLayout>>} */ (campLayout('gorge'));
  const D = /** @type {NonNullable<ReturnType<typeof campDressing>>} */ (campDressing('gorge'));
  const spots = [L.seats.leader, L.seats.deputy, ...L.seats.elders, ...L.seats.kits, D.kill].map((p) => ({ x: p.x, z: p.z, r: 0 }));
  return [...spots, ...D.nests.map((p) => ({ x: p.x, z: p.z, r: p.r })), { x: L.rock.x, z: L.rock.z, r: L.rock.r }];
}

// --- the camp den's rounded rock lining (polish-gorge5, Task 3) -------------------
// caveroom.js's chamber liner, on a chamber record made from CAMP_DEN: the
// three rock walls rounded at the back corners (square at the open west
// side, where the lining meets the arch's frame at x = 20) and curving in as
// a deep cove under the roof. Below DEN_LOW_H nothing stands more than
// LINER_IN in (the den's floor is all walkable); it keeps DEN_SEAT_CLEAR off
// every camp seat and nest. No stalactites and no moss: it is sandstone,
// coloured from the rock round it (mouthArchesFor) and rock-shaded.
export const DEN_LOW_H = 1.0;
export const DEN_SEAT_CLEAR = 0.3;
const DEN_LOOK = Object.freeze({
  headroom: CAMP_DEN_HEADROOM, colW: 0.55, rowH: 0.55, coveRows: 3, coveFrom: 1.2, coveIn: 0.9,
  cornerR: [0.9, 0.9, 0, 0], stalactites: 0, floorMoss: 0, wallMoss: 0, color: 0xffffff,
  lowH: DEN_LOW_H, standoff: 0.02,
});
export const CAMP_DEN_ROOM = Object.freeze({
  id: 'campDen', y: CAMP_DEN.y0, rects: Object.freeze([Object.freeze({ ...CAMP_DEN, tag: 'campDen-chamber' })]),
});
export function campDenLining() {
  const r = CAMP_DEN;
  const e = 1e-6;
  const spots = campSpots();
  return caveRoom(CAMP_DEN_ROOM, {
    // the open west side's straight run is not rock; its corners are
    rockAt: (/** @type {number} */ x, /** @type {number} */ z) => !(Math.abs(x - r.minX) < e && z > r.minZ + e && z < r.maxZ - e),
    clear: (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ reach) => x - r.minX >= reach + DEN_SEAT_CLEAR
      && spots.every((q) => Math.hypot(x - q.x, z - q.z) >= reach + q.r + DEN_SEAT_CLEAR),
    seed: seedFromCode('gorge-campden-lining'),
    look: DEN_LOOK,
    raw: true,
  });
}

