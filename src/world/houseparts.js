// THE OLD HOUSE, THE PIECES (Old House step 1). One atlas, one material, and the
// builders house.js draws the shell with: a wall section, a window pane, a floor,
// a stair, the brick skirt under a raised room, and the lamps. Every position
// comes from houseplan.js; variation comes from hash01, never Math.random.
//
// THE ATLAS. One 256 x 256 DataTexture in 64 px cells (HOUSE_ATLAS_CELLS):
// a wallpaper per room, outside brick, oak, pine and stone floors, light and dark
// wood, two rugs and plaster. A cell's pattern repeats every 48 px and the cell
// carries 8 px of that same pattern round it, so a tile drawn from its middle 48
// px sits seamlessly beside the next one, and the coarser mip levels read the
// cell's own pixels, not its neighbour's. Walls, floors and stairs are cut into
// world-aligned tiles (face below), so the pattern runs on across sections and
// pieces without a seam.
//
// THE WALLS. A section is one mesh. Its geometry's base is at local y 0 and the
// mesh stands at the section's base, so house life (Task 6) sinks it by scale.y.
// Corners: a wall running along x reaches half a wall past a corner, a wall
// running along z stops half a wall short of it, so two walls never share a face
// (no shimmer where they meet), and either can sink alone and leave a clean end.
// Inside faces are the room's wallpaper with a skirting board and a dado rail;
// outside faces are brick. A window is a hole with a white frame and glazing bars;
// its pane is its own top-level mesh (paneMesh), because the tree fade takes any
// group holding a window for a building and dusk swaps a pane's material.
// The front door (HOUSE_FRONT_DOOR, ruling R7) is a double door: its x lies on
// the boundary of two sections, so each holds one leaf and sinks with it. For a
// walk with the door home (step 4, `openDoor`) each leaf is its own mesh on a
// pivot at its hinge, the section mesh's child, so house life can swing it.

// The furniture is drawn in housefurniture.js (on the Piece of housepiece.js) and the finds' moving parts in
// housefindparts.js; both draw with this file's kit, and this file imports neither (no import cycle).

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
/** @typedef {{ openDoor: boolean, deco: Kit, doorLeaf?: unknown, leafKit?: Kit, hingeU: number }} DoorMeta */ /** @typedef {{ kind: string, sign: number, room?: string, cell: number }} Side */ /** @typedef {import('../types/houseparts.js').Section} Section */ /** @typedef {import('../types/houseparts.js').Room} Room */ /** @typedef {import('../types/houseparts.js').Stair} Stair */ /** @typedef {import('../types/houseparts.js').Hole} Hole */ /** @typedef {import('../types/houseparts.js').Fixture} Fixture */ /** @typedef {import('../types/houseparts.js').WallFrame} WallFrame */ import { hash01 } from './builder.js';
import { litMaterial } from '../render/materials.js';
import {
  WALL_T, WALL_H, LAWN_Y, DOOR_H,
  houseSections, roomAt, stairAt, activePlan,
} from './houseplan.js';
import { STACK_GAP, STACK_SLAB } from './houseplanextras.js';

const freeze = Object.freeze;
const EPS = 1e-9;
// The plan being built (houseplan.js withPlan): the Old House unless a build says otherwise.
export const levelY = (/** @type {string} */ id) => activePlan().levels.find((/** @type {{ id: string, y: number }} */ l) => l.id === id).y;
const roomById = (/** @type {string} */ id) => activePlan().rooms.find((/** @type {Room} */ r) => r.id === id);
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// The atlas: houseatlas.js (the painter, the shared material, cellUV); re-exported here.
export * from './houseatlas.js';
import { HOUSE_ATLAS_CELLS, INNER_PX, TAU, cellUV } from './houseatlas.js';
const C = HOUSE_ATLAS_CELLS;
export { FLOOR_CELL as HOUSE_FLOOR_CELL, WAIN as HOUSE_WAIN, DADO_Y as HOUSE_DADO_Y, WAIN_TILE as HOUSE_WAIN_TILE, WAIN_TILES as HOUSE_WAIN_TILES, tileOf as houseCellTile };

// World tile sizes (m) per cell: [along, up] for a wall, [x, z] for a floor.
const PAPER_TILE = freeze([0.8, 0.8]);
const BRICK_TILE = freeze([0.9, 0.6]);
const BRICK_TILE_BIG = freeze([1.8, 1.2]);
const WOOD_TILE = freeze([1.0, 1.0]);
const STONE_TILE = freeze([1.2, 1.2]);
const PLASTER_TILE = freeze([1.0, 1.0]);
const tileOf = (/** @type {number} */ cell) => (activePlan().look?.tile?.(cell) ?? (cell === C.brick ? BRICK_TILE : cell === C.stone || cell === C.slate ? STONE_TILE
  : cell === C.oak || cell === C.pine || cell === C.atticBoards ? WOOD_TILE : cell === C.plaster ? PLASTER_TILE : PAPER_TILE));

// ---------------------------------------------------------------------------
// The kit: convex polygons into one indexed geometry, wound to their normals.
// ---------------------------------------------------------------------------

class Kit {
  constructor() {
    this.pos = /** @type {number[]} */ ([]);
    this.nor = /** @type {number[]} */ ([]);
    this.uv = /** @type {number[]} */ ([]);
    this.index = /** @type {number[]} */ ([]);
  }

  // pts: convex polygon of [x, y, z]; uvs: [u, v] per point; n: the outward normal
  // (null: the polygon's own, turned to face up).
  fan(/** @type {number[][]} */ pts, /** @type {number[][]} */ uvs, n = /** @type {readonly number[] | null} */ (null)) {
    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      nx += (a[1] - b[1]) * (a[2] + b[2]);
      ny += (a[2] - b[2]) * (a[0] + b[0]);
      nz += (a[0] - b[0]) * (a[1] + b[1]);
    }
    const len = Math.hypot(nx, ny, nz);
    if (len < 1e-8) return;
    let want = n;
    if (!want) want = ny >= 0 ? [nx / len, ny / len, nz / len] : [-nx / len, -ny / len, -nz / len];
    const order = pts.map((/** @type {unknown} */ _, /** @type {number} */ i) => i);
    if (nx * want[0] + ny * want[1] + nz * want[2] < 0) order.reverse();
    const base = this.pos.length / 3;
    for (const i of order) {
      this.pos.push(pts[i][0], pts[i][1], pts[i][2]);
      this.nor.push(want[0], want[1], want[2]);
      this.uv.push(uvs[i][0], uvs[i][1]);
    }
    for (let i = 1; i + 1 < order.length; i++) this.index.push(base, base + i, base + i + 1);
  }

  get empty() { return this.index.length === 0; }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.index);
    g.computeBoundingSphere();
    return g;
  }
}

export function partsKit() {
  return new Kit();
}

// Sutherland-Hodgman against one line of a 2D polygon: keep coordinate k >= v (above) or <= v.
function clip(/** @type {number[][]} */ poly, /** @type {number} */ k, /** @type {number} */ v, /** @type {boolean} */ above) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const ain = above ? a[k] >= v - 1e-12 : a[k] <= v + 1e-12;
    const bin = above ? b[k] >= v - 1e-12 : b[k] <= v + 1e-12;
    if (ain) out.push(a);
    if (ain !== bin) {
      const t = (v - a[k]) / (b[k] - a[k]);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}
const area2 = (/** @type {number[][]} */ p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };

// An axis-aligned plane: axis 'x' (S = z, T = y), 'z' (S = x, T = y) or 'y' (S = x, T = z).
export const toWorld = (/** @type {string} */ axis, /** @type {number} */ at, /** @type {number} */ S, /** @type {number} */ T) => (axis === 'x' ? [at, T, S] : axis === 'z' ? [S, T, at] : [S, at, T]);
export const AXIS_N = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };

// A convex polygon (in S, T) on an axis plane, facing `sign`. With `tile` ([s, t]
// in metres) it is cut on a world-aligned grid and each piece shows its share of
// the cell, so patterns run on across faces; without it the cell is stretched once
// over the polygon's bounds.
export function kitFace(/** @type {Kit} */ kit, /** @type {string} */ axis, /** @type {number} */ at, /** @type {number} */ sign, /** @type {number[][]} */ poly, /** @type {number} */ cell, tile = /** @type {readonly number[] | null} */ (null)) {
  const n = AXIS_N[/** @type {"x" | "y" | "z"} */ (axis)].map((/** @type {number} */ v) => v * sign);
  let s0 = Infinity, s1 = -Infinity, t0 = Infinity, t1 = -Infinity;
  for (const [s, t] of poly) { s0 = Math.min(s0, s); s1 = Math.max(s1, s); t0 = Math.min(t0, t); t1 = Math.max(t1, t); }
  if (s1 - s0 < 1e-7 || t1 - t0 < 1e-7) return;
  if (!tile) {
    kit.fan(poly.map(([s, t]) => toWorld(axis, at, s, t)), poly.map(([s, t]) => cellUV(cell, (s - s0) / (s1 - s0), (t - t0) / (t1 - t0))), n);
    return;
  }
  const [tu, tv] = tile;
  const i0 = Math.floor(s0 / tu + 1e-7), i1 = Math.ceil(s1 / tu - 1e-7);
  const j0 = Math.floor(t0 / tv + 1e-7), j1 = Math.ceil(t1 / tv - 1e-7);
  for (let i = i0; i < i1; i++) {
    const col = clip(clip(poly, 0, i * tu, true), 0, (i + 1) * tu, false);
    if (col.length < 3) continue;
    for (let j = j0; j < j1; j++) {
      const piece = clip(clip(col, 1, j * tv, true), 1, (j + 1) * tv, false);
      if (piece.length < 3 || area2(piece) < 1e-8) continue;
      kit.fan(piece.map(([s, t]) => toWorld(axis, at, s, t)), piece.map(([s, t]) => cellUV(cell, (s - i * tu) / tu, (t - j * tv) / tv)), n);
    }
  }
}

export const rect = (/** @type {number} */ s0, /** @type {number} */ s1, /** @type {number} */ t0, /** @type {number} */ t1) => [[s0, t0], [s1, t0], [s1, t1], [s0, t1]];

// An axis-aligned box; `skip` names faces left out ('x-', 'x+', 'y-', 'y+', 'z-', 'z+').
export function kitBox(/** @type {Kit} */ kit, /** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {number} */ cell, { tile = null, skip = null } = /** @type {any} */ ({})) {
  const no = (/** @type {string} */ f) => skip && skip.includes(f);
  if (!no('x-')) kitFace(kit, 'x', x0, -1, rect(z0, z1, y0, y1), cell, tile);
  if (!no('x+')) kitFace(kit, 'x', x1, 1, rect(z0, z1, y0, y1), cell, tile);
  if (!no('z-')) kitFace(kit, 'z', z0, -1, rect(x0, x1, y0, y1), cell, tile);
  if (!no('z+')) kitFace(kit, 'z', z1, 1, rect(x0, x1, y0, y1), cell, tile);
  if (!no('y-')) kitFace(kit, 'y', y0, -1, rect(x0, x1, z0, z1), cell, tile);
  if (!no('y+')) kitFace(kit, 'y', y1, 1, rect(x0, x1, z0, z1), cell, tile);
}

function finish(/** @type {THREE.Mesh} */ mesh, /** @type {{ cast?: boolean }} */ { cast = true } = {}) {
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  if (!cast) mesh.userData.noCast = true;
  return mesh;
}

export function kitMesh(/** @type {Kit} */ kit, /** @type {THREE.Material} */ material, /** @type {string} */ name, opts = /** @type {{ cast?: boolean } | undefined} */ (undefined)) {
  const m = finish(new THREE.Mesh(kit.geometry(), material), opts);
  m.name = name;
  return m;
}

// ---------------------------------------------------------------------------
// Wall sections
// ---------------------------------------------------------------------------

// A section in its own terms: u runs along it (world x or z), v across it (the
// other one, from its centreline), y is world height.
function wallFrame(/** @type {Section} */ s) {
  const run = Math.abs(s.z1 - s.z0) < EPS ? 'x' : 'z';
  const fixed = run === 'x' ? s.z0 : s.x0;
  const lo = run === 'x' ? Math.min(s.x0, s.x1) : Math.min(s.z0, s.z1);
  const hi = run === 'x' ? Math.max(s.x0, s.x1) : Math.max(s.z0, s.z1);
  const across = run === 'x' ? 'z' : 'x';
  return {
    run, across, fixed, lo, hi,
    pt: (/** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ v) => (run === 'x' ? [u, y, fixed + v] : [fixed + v, y, u]),
    normal: (/** @type {number} */ sign) => (run === 'x' ? [0, 0, sign] : [sign, 0, 0]),
  };
}

// A face of the wall's long side at v = off.
function longFace(/** @type {Kit} */ kit, /** @type {WallFrame} */ W, /** @type {number} */ off, /** @type {number} */ sign, /** @type {number[][]} */ poly, /** @type {number} */ cell, /** @type {readonly number[] | null} */ tile) {
  kitFace(kit, W.across, W.fixed + off, sign, poly, cell, tile);
}
// An end face at u, across [v0, v1], [y0, y1].
function endFace(/** @type {Kit} */ kit, /** @type {WallFrame} */ W, /** @type {number} */ u, /** @type {number} */ sign, /** @type {number} */ v0, /** @type {number} */ v1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ cell, tile = /** @type {readonly number[] | null} */ (null)) {
  kitFace(kit, W.run, u, sign, rect(W.fixed + v0, W.fixed + v1, y0, y1), cell, tile);
}
// A flat (horizontal) face at y over [u0, u1] x [v0, v1].
function flatFace(/** @type {Kit} */ kit, /** @type {WallFrame} */ W, /** @type {number} */ y, /** @type {number} */ sign, /** @type {number} */ u0, /** @type {number} */ u1, /** @type {number} */ v0, /** @type {number} */ v1, /** @type {number} */ cell, tile = /** @type {readonly number[] | null} */ (null)) {
  const poly = W.run === 'x' ? rect(u0, u1, W.fixed + v0, W.fixed + v1) : rect(W.fixed + v0, W.fixed + v1, u0, u1);
  kitFace(kit, 'y', y, sign, poly, cell, tile);
}
// A box in wall terms; skip uses 'u-', 'u+', 'v-', 'v+', 'y-', 'y+'.
function wallBox(/** @type {Kit} */ kit, /** @type {WallFrame} */ W, /** @type {number} */ u0, /** @type {number} */ u1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ v0, /** @type {number} */ v1, /** @type {number} */ cell, { tile = null, skip = [] } = /** @type {any} */ ({})) {
  const map = { 'u-': `${W.run}-`, 'u+': `${W.run}+`, 'v-': `${W.across}-`, 'v+': `${W.across}+`, 'y-': 'y-', 'y+': 'y+' };
  const sk = skip.map((/** @type {string} */ f) => map[/** @type {keyof typeof map} */ (f)]);
  if (W.run === 'x') kitBox(kit, u0, u1, y0, y1, W.fixed + v0, W.fixed + v1, cell, { tile, skip: sk });
  else kitBox(kit, W.fixed + v0, W.fixed + v1, y0, y1, u0, u1, cell, { tile, skip: sk });
}

// How far the section reaches along its run once its ends meet the walls across them.
function wallSpan(/** @type {Section} */ s, /** @type {Section[]} */ sections) {
  const W = wallFrame(s);
  let { lo, hi } = W;
  if (s.kind === 'lintel') return [lo, hi];
  const meet = (/** @type {number} */ u) => {
    const [px, , pz] = W.pt(u, 0, 0);
    let perp = false;
    let coll = false;
    for (const q of sections) {
      if (q === s) continue;
      const Q = wallFrame(q);
      if (Q.run === W.run) {
        if (Math.abs(Q.fixed - W.fixed) < EPS && (Math.abs(Q.lo - u) < EPS || Math.abs(Q.hi - u) < EPS)) coll = true;
      } else if (q.kind !== 'lintel') {
        const qu = Q.run === 'x' ? px : pz;
        const qf = Q.run === 'x' ? pz : px;
        if (Math.abs(qf - Q.fixed) < EPS && qu >= Q.lo - EPS && qu <= Q.hi + EPS) perp = true;
      }
    }
    return { perp, coll };
  };
  const a = meet(lo);
  const b = meet(hi);
  const h = WALL_T / 2;
  if (W.run === 'x') {
    if (a.perp && !a.coll) lo -= h;
    if (b.perp && !b.coll) hi += h;
  } else {
    if (a.perp) lo += h;
    if (b.perp) hi -= h;
  }
  return [lo, hi];
}

// What a side of the section faces: a room (its wallpaper), a stairwell, or outside (brick).
const STAIR_PAPER = freeze({ main: 'hall', back: 'attic', cellar: 'cellar', wing: 'livingroom', wonderstair: 'wonder' });
function sideOf(/** @type {Section} */ s, /** @type {WallFrame} */ W, /** @type {number} */ sign) {
  const look = activePlan().look ?? null; // a plan with its own look (the private edition) names its cells
  const [px, , pz] = W.pt((W.lo + W.hi) / 2, 0, sign * 0.5);
  if (s.kind === 'stair') {
    if (stairAt(px, pz) === s.owner) return { kind: 'stair', cell: look ? look.stairWall(s.owner) : C[STAIR_PAPER[/** @type {keyof typeof STAIR_PAPER} */ (s.owner)] ?? 'plaster'] };
    return { kind: 'out', cell: look ? look.outside : C.brick };
  }
  const r = activePlan().stack ? activePlan().rooms.find((/** @type {Room} */ q) => q.level === s.level && px >= q.minX && px <= q.maxX && pz >= q.minZ && pz <= q.maxZ)?.id ?? null : roomAt(px, pz); // a stacked plan: the room on the section's own level
  if (r && roomById(r).level === s.level) return { kind: 'room', room: r, cell: look ? look.wall(r, s.owner) : C[r] }; // (a plan's look may tell a room's own walls from another's that face it)
  return { kind: 'out', cell: look ? (look.outsideOf?.(s.owner) ?? look.outside) : C.brick }; // a plan may dress a room's own outside (a deck's rail)
}

// Interval arithmetic on [a, b] pairs.
function subtract(/** @type {number[][]} */ spans, /** @type {number[][]} */ cuts) {
  let out = spans.map((/** @type {number[]} */ p) => [p[0], p[1]]);
  for (const [c0, c1] of cuts) {
    const next = [];
    for (const [a, b] of out) {
      if (c1 <= a + EPS || c0 >= b - EPS) { next.push([a, b]); continue; }
      if (c0 > a + EPS) next.push([a, c0]);
      if (c1 < b - EPS) next.push([c1, b]);
    }
    out = next;
  }
  return out.filter(([a, b]) => b - a > 1e-6);
}

export const FRONT_DOOR_W = 1.4; // both leaves
const FRAME_W = 0.05; // a window's frame, white
const ARCH_W = 0.07; // an architrave round a window or the door
const SKIRT_H = 0.14;
const DADO_Y = 0.8;
const DADO_H = 0.05;
const WAIN = freeze({ hall: 'wainSage', library: 'wainWood', parlour: 'wainRose', bedroom: 'wainSky', attic: 'wainPine', kitchen: 'wainTile', livingroom: 'wainWood', kids: 'wainSage', bath: 'wainTile', wonder: 'wainPine' });
const WAIN_TILE = freeze([0.8, 6]);
const WAIN_TILES = freeze({ kitchen: freeze([0.8, 0.8]), bath: freeze([0.8, 0.8]) }); // tiles have rows, so they keep their height phase (the kitchen floor is 0) // the boards run floor to rail, so only their width repeats

// The section's holes: its window and its leaf of the front door.
function wallHoles(/** @type {Section} */ s, /** @type {WallFrame} */ W) {
  const out = [];
  const w = s.window;
  if (w) {
    out.push({ u0: w.at - w.width / 2, u1: w.at + w.width / 2, y0: s.base + w.sill, y1: s.base + w.head, kind: w.round ? 'round' : 'window', glass: !!w.glass });
  }
  const d = activePlan().frontDoor;
  if (s.kind === 'wall' && W.run === 'x' && Math.abs(W.fixed - d.z) < EPS) {
    const l0 = Math.max(W.lo, d.x - FRONT_DOOR_W / 2);
    const l1 = Math.min(W.hi, d.x + FRONT_DOOR_W / 2);
    if (l1 - l0 > EPS) out.push({ u0: l0, u1: l1, y0: s.base, y1: s.base + (/** @type {{ doorH?: number }} */ (activePlan()).doorH ?? DOOR_H), kind: 'door' });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Wall dressing (the beauty pass): a cornice, and pictures, mirrors, clocks, sconces,
// curtains, shelves and bunting drawn into the wall section they hang on, so they sink
// with it. [room, wall of the room, along the wall (world x for n and s, z for e and w),
// height over the room's floor, kind, width, height, look]. An item is left out where it
// would stand in a piece of furniture or a lamp, or reach past its section's solid wall.
// ---------------------------------------------------------------------------

const D = (/** @type {string} */ room, /** @type {string} */ side, /** @type {number} */ at, /** @type {number} */ y, /** @type {string} */ kind, w = 0, h = 0, look = /** @type {string | null} */ (null)) => freeze({ room, side, at, y, kind, w, h, look });
const SIDE_LINE = freeze({ n: (/** @type {Room} */ r) => r.minZ, s: (/** @type {Room} */ r) => r.maxZ, w: (/** @type {Room} */ r) => r.minX, e: (/** @type {Room} */ r) => r.maxX });
const SIDE_G = freeze({ n: 1, s: -1, w: 1, e: -1 });
export const HOUSE_DECOR = freeze([
  // the hall
  D('hall', 'w', 4.2, 1.55, 'mirror', 0.7, 0.95), D('hall', 'w', 3.0, 1.75, 'sconce'), D('hall', 'w', 5.4, 1.75, 'sconce'),
  D('hall', 'w', 10.2, 1.6, 'frame', 0.9, 0.65, 'art1'),
  D('hall', 'e', 9.6, 1.5, 'frame', 0.6, 0.75, 'art2'), D('hall', 'e', 4.3, 1.55, 'frame', 0.9, 0.65, 'art4'), D('hall', 'e', 11.0, 1.75, 'sconce'),
  D('hall', 'n', 2.9, 1.6, 'frame', 0.65, 0.8, 'art3'), D('hall', 'n', -1.95, 1.75, 'sconce'),
  D('hall', 's', -2, 0, 'curtains', 0, 0, 'curtainRed'), D('hall', 's', 2, 0, 'curtains', 0, 0, 'curtainRed'), D('hall', 's', 0, 2.5, 'clock', 0.36),
  // the library
  D('library', 's', -9, 1.7, 'frame', 1.1, 0.75, 'art1'), D('library', 's', -12, 1.6, 'frame', 0.9, 0.7, 'art4'), D('library', 's', -5.6, 1.6, 'frame', 0.6, 0.75, 'art3'),
  D('library', 's', -10.9, 1.75, 'sconce'), D('library', 's', -7.1, 1.75, 'sconce'),
  D('library', 'w', 3.7, 0, 'curtains', 0, 0, 'curtainGreen'), D('library', 'w', 10.3, 0, 'curtains', 0, 0, 'curtainGreen'), D('library', 'w', 8.0, 1.6, 'frame', 0.65, 0.8, 'art2'),
  D('library', 'e', 4.5, 1.85, 'clock', 0.4), D('library', 'e', 10.6, 1.6, 'frame', 0.7, 0.8, 'art3'), D('library', 'e', 9.0, 1.75, 'sconce'),
  // the parlour
  D('parlour', 'e', 7.0, 2.15, 'mirror', 1.1, 0.85), D('parlour', 'e', 5.2, 1.9, 'sconce'), D('parlour', 'e', 8.8, 1.9, 'sconce'),
  D('parlour', 'e', 3.4, 1.6, 'frame', 0.8, 0.6, 'art1'), D('parlour', 'e', 10.7, 1.6, 'frame', 0.6, 0.8, 'art2'),
  D('parlour', 's', 5.7, 0, 'curtains', 0, 0, 'curtainBlue'), D('parlour', 's', 12.3, 0, 'curtains', 0, 0, 'curtainBlue'),
  D('parlour', 's', 8.7, 1.8, 'frame', 1.0, 0.7, 'art4'), D('parlour', 's', 7.5, 1.75, 'sconce'), D('parlour', 's', 10.0, 1.75, 'sconce'),
  D('parlour', 'w', 4.0, 1.6, 'frame', 0.7, 0.8, 'art3'), D('parlour', 'w', 10.3, 1.6, 'frame', 0.6, 0.75, 'art2'),
  D('parlour', 'n', 6.2, 1.7, 'frame', 0.9, 0.65, 'art1'), D('parlour', 'n', 12.0, 1.7, 'frame', 0.65, 0.8, 'art3'),
  // the kitchen
  D('kitchen', 'n', 5.7, 1.0, 'curtains', 0, 0, 'gingham'), D('kitchen', 'n', 12.3, 1.0, 'curtains', 0, 0, 'gingham'),
  D('kitchen', 'n', 9.0, 2.3, 'clock', 0.4), D('kitchen', 'n', 9.0, 1.72, 'rack', 1.1), D('kitchen', 'n', 7.5, 1.55, 'shelf', 1.1), D('kitchen', 'n', 10.5, 1.55, 'shelf', 1.1),
  D('kitchen', 's', 6.0, 1.7, 'frame', 0.7, 0.55, 'art4'), D('kitchen', 's', 12.0, 1.7, 'frame', 0.7, 0.55, 'art1'),
  D('kitchen', 'w', -6.0, 1.7, 'frame', 0.6, 0.8, 'art3'), D('kitchen', 'w', -0.8, 1.7, 'frame', 0.6, 0.7, 'art2'),
  D('kitchen', 'e', -7.1, 1.7, 'frame', 0.8, 0.6, 'art1'), D('kitchen', 'e', 0.9, 1.7, 'frame', 0.6, 0.7, 'art2'),
  // the bedroom
  D('bedroom', 'n', -3, 0, 'curtains', 0, 0, 'curtainRed'), D('bedroom', 'n', -0.6, 1.75, 'mirror', 0.6, 0.85), D('bedroom', 'n', 0.9, 1.7, 'sconce'),
  D('bedroom', 'e', -12.0, 1.75, 'frame', 1.0, 0.7, 'art1'), D('bedroom', 'e', -10.6, 1.7, 'sconce'), D('bedroom', 'e', -14.6, 1.7, 'sconce'),
  D('bedroom', 'w', -14.4, 1.6, 'frame', 0.6, 0.8, 'art3'), D('bedroom', 'w', -8.2, 1.6, 'mirror', 0.7, 1.1),
  D('bedroom', 's', -3.2, 1.7, 'frame', 0.7, 0.55, 'art4'),
  // the attic
  D('attic', 'n', -22, 2.3, 'bunting', 6), D('attic', 'n', -19, 1.7, 'frame', 0.6, 0.8, 'art2'),
  D('attic', 's', -20, 1.7, 'frame', 0.8, 0.6, 'art4'), D('attic', 's', -17, 1.5, 'mirror', 0.6, 1.0),
  D('attic', 'e', -14.2, 1.6, 'frame', 0.6, 0.8, 'art3'), D('attic', 'e', -7.9, 1.6, 'frame', 0.8, 0.6, 'art1'),
  D('attic', 'w', -13.6, 1.6, 'frame', 0.5, 0.65, 'art2'),
  // the cellar
  D('cellar', 'n', 27.0, 1.7, 'frame', 0.7, 0.55, 'art4'), D('cellar', 's', 26.7, 1.7, 'frame', 0.6, 0.75, 'art3'),
  D('cellar', 's', 22.0, 1.9, 'sconce'), D('cellar', 'w', -8.0, 1.8, 'sconce'),
  // the east wing: the living room, the kids' room and the bathroom dressed like the old rooms (the
  // solarium is glass: its walls are windows, so it has only a lamp)
  D('livingroom', 'n', 18.0, 1.65, 'frame', 1.4, 0.8, 'art2'), D('livingroom', 'n', 16.0, 1.75, 'sconce'),
  D('livingroom', 's', 16, 0, 'curtains', 0, 0, 'curtainBlue'), D('livingroom', 's', 20, 0, 'curtains', 0, 0, 'curtainBlue'),
  D('livingroom', 's', 18.3, 1.8, 'frame', 1.0, 0.6, 'art4'),
  // (its west wall is the parlour's east wall, always drawn: it carries only the cornice and a mirror, to spare the old ground's budget)
  D('livingroom', 'w', 6.0, 1.9, 'mirror', 0.8, 1.0),
  D('livingroom', 'e', 4.0, 1.7, 'frame', 0.7, 0.8, 'art1'), D('livingroom', 'e', 10.0, 1.7, 'frame', 0.8, 0.6, 'art2'), D('livingroom', 'e', 11.2, 1.8, 'sconce'),
  D('kids', 'w', 3.5, 1.95, 'frame', 0.8, 0.6, 'art1'), D('kids', 'w', 10.4, 1.7, 'frame', 0.7, 0.8, 'art2'),
  D('kids', 'w', 5.0, 1.75, 'sconce'), D('kids', 'w', 9.2, 1.75, 'sconce'),
  D('kids', 'n', 44.6, 1.7, 'frame', 0.9, 0.65, 'art4'), D('kids', 'n', 39.2, 1.75, 'sconce'),
  D('kids', 'e', 3.7, 0, 'curtains', 0, 0, 'curtainRed'), D('kids', 'e', 10.3, 0, 'curtains', 0, 0, 'curtainRed'),
  D('kids', 's', 43.2, 0, 'curtains', 0, 0, 'gingham'), D('kids', 's', 40.4, 1.7, 'frame', 0.9, 0.6, 'art1'), D('kids', 's', 46.2, 1.75, 'sconce'),
  D('bath', 'n', 41.9, 1.65, 'mirror', 0.6, 0.8), D('bath', 'n', 41.0, 1.8, 'sconce'), D('bath', 'n', 42.8, 1.8, 'sconce'),
  D('bath', 'w', -1.4, 1.6, 'frame', 0.8, 0.6, 'art3'), D('bath', 'e', -0.5, 1.7, 'frame', 0.6, 0.8, 'art2'),
  D('bath', 's', 39.2, 1.7, 'frame', 0.6, 0.7, 'art1'), D('bath', 's', 43.0, 1.7, 'frame', 0.6, 0.7, 'art3'),
  // the wonder room: two pictures of cats (its lamp and string lights do the rest)
  D('wonder', 'n', 43.4, 1.8, 'frame', 0.9, 0.65, 'art4'), D('wonder', 'n', 50.4, 1.7, 'frame', 0.6, 0.8, 'art2'),
]);

// Where each sconce hangs, for house.js's warm glow: world x, y, z of its flame, the wall's inward normal.
export function houseSconceSpots() {
  return HOUSE_DECOR.filter((d) => d.kind === 'sconce').map((d) => {
    const r = roomById(d.room);
    const line = SIDE_LINE[/** @type {keyof typeof SIDE_LINE} */ (d.side)](r);
    const g = SIDE_G[/** @type {keyof typeof SIDE_G} */ (d.side)];
    const along = d.side === 'n' || d.side === 's';
    const off = line + g * (WALL_T / 2 + 0.1);
    return { level: r.level, x: along ? d.at : off, y: levelY(r.level) + d.y + 0.12, z: along ? off : d.at, nx: along ? 0 : g, nz: along ? g : 0 };
  });
}

const CLEARS = new WeakMap(); // plan -> its furniture's boxes
function clearBoxes() {
  const plan = activePlan();
  if (CLEARS.has(plan)) return CLEARS.get(plan);
  const CLEAR = /** @type {{ x0: number, x1: number, z0: number, z1: number, y0: number, y1: number }[]} */ ([]);
  CLEARS.set(plan, CLEAR);
  for (const f of activePlan().furniture) {
    if (!(f.r > 0 || f.ledge)) continue;
    const turned = Math.abs(Math.sin(f.rotY)) > 0.5;
    const hx = (turned ? f.d : f.w) / 2;
    const hz = (turned ? f.w : f.d) / 2;
    const y = levelY(f.level);
    CLEAR.push({ x0: f.x - hx, x1: f.x + hx, z0: f.z - hz, z1: f.z + hz, y0: y, y1: y + f.h });
  }
  for (const l of activePlan().lamps) {
    const y = levelY(roomById(l.room).level);
    CLEAR.push({ x0: l.x - 0.35, x1: l.x + 0.35, z0: l.z - 0.35, z1: l.z + 0.35, y0: y, y1: y + 1.9 });
  }
  return CLEAR;
}

// A picture drawn once on a wall face: its top at the top of the cell, right as the viewer sees it.
function artFace(/** @type {Kit} */ kit, /** @type {WallFrame} */ W, /** @type {number} */ g, /** @type {number} */ u0, /** @type {number} */ u1, /** @type {number} */ ya, /** @type {number} */ yb, /** @type {number} */ v, /** @type {number} */ cell) {
  const right = W.run === 'x' ? g : -g;
  const pts = [[u0, ya], [u1, ya], [u1, yb], [u0, yb]];
  kit.fan(pts.map(([u, y]) => W.pt(u, y, v)), pts.map(([u, y]) => cellUV(cell, right > 0 ? (u - u0) / (u1 - u0) : (u1 - u) / (u1 - u0), 1 - (y - ya) / (yb - ya))), W.normal(g));
}

function wallDressing(/** @type {Kit} */ kit, /** @type {WallFrame} */ W, /** @type {Section} */ s, /** @type {Side} */ side, /** @type {number[]} */ [a, b], /** @type {number} */ y0, /** @type {number} */ y1, /** @type {Hole[]} */ holes) {
  const room = roomById(/** @type {string} */ (side.room));
  const g = side.sign;
  const h = WALL_T / 2;
  const back = g > 0 ? 'v-' : 'v+';
  const vs = (/** @type {number} */ d0, /** @type {number} */ d1) => (g > 0 ? [g * h + d0, g * h + d1] : [g * h - d1, g * h - d0]);
  const box = (/** @type {number} */ u0, /** @type {number} */ u1, /** @type {number} */ ya, /** @type {number} */ yb, /** @type {number} */ d0, /** @type {number} */ d1, /** @type {number} */ cell) => { const [va, vb] = vs(d0, d1); wallBox(kit, W, u0, u1, y0 + ya, y0 + yb, va, vb, cell, { skip: [back, 'y-'] }); };
  // the cornice and a fine moulding under it, round the top of every room's wall
  const [ca, cb] = vs(0, 0.045);
  wallBox(kit, W, a, b, y1 - 0.12, y1, ca, cb, C.plaster, { skip: [back] });
  const base = levelY(room.level);
  const free = (/** @type {number} */ u0, /** @type {number} */ u1, /** @type {number} */ ya, /** @type {number} */ yb, /** @type {number} */ depth) => {
    if (u0 < a + 0.02 || u1 > b - 0.02) return false;
    const [va, vb] = vs(0, depth);
    const p = W.pt(u0, 0, va);
    const q = W.pt(u1, 0, vb);
    const x0 = Math.min(p[0], q[0]) - 0.03, x1 = Math.max(p[0], q[0]) + 0.03;
    const z0 = Math.min(p[2], q[2]) - 0.03, z1 = Math.max(p[2], q[2]) + 0.03;
    return !clearBoxes().some((/** @type {{ x0: number, x1: number, z0: number, z1: number, y0: number, y1: number }} */ f) => f.x0 < x1 && f.x1 > x0 && f.z0 < z1 && f.z1 > z0 && f.y0 < base + yb && f.y1 > base + ya);
  };
  for (const d of HOUSE_DECOR) {
    if (d.room !== room.id || SIDE_G[/** @type {keyof typeof SIDE_G} */ (d.side)] !== g || (W.run === 'x') !== (d.side === 'n' || d.side === 's')) continue;
    if (Math.abs(W.fixed - SIDE_LINE[/** @type {keyof typeof SIDE_LINE} */ (d.side)](room)) > EPS || (d.kind !== 'bunting' && (d.at < a || d.at > b))) continue;
    const u = d.at;
    if (d.kind === 'frame' || d.kind === 'mirror') {
      const u0 = u - d.w / 2, u1 = u + d.w / 2, ya = d.y - d.h / 2, yb = d.y + d.h / 2;
      if (!free(u0, u1, ya, yb, 0.05)) continue;
      const rim = d.kind === 'mirror' || d.look === 'art2' || d.look === 'art4' ? C.brass : C.darkWood;
      box(u0, u1, ya, yb, 0, 0.045, rim);
      artFace(kit, W, g, u0 + 0.05, u1 - 0.05, y0 + ya + 0.05, y0 + yb - 0.05, vs(0.047, 0.047)[0], C[d.kind === 'mirror' ? 'mirror' : /** @type {string} */ (d.look)]);
    } else if (d.kind === 'clock') {
      const u0 = u - d.w / 2, u1 = u + d.w / 2, ya = d.y - d.w / 2, yb = d.y + d.w / 2;
      if (!free(u0, u1, ya, yb, 0.05)) continue;
      box(u0, u1, ya, yb, 0, 0.045, C.darkWood);
      artFace(kit, W, g, u0 + 0.01, u1 - 0.01, y0 + ya + 0.01, y0 + yb - 0.01, vs(0.047, 0.047)[0], C.clockface);
    } else if (d.kind === 'sconce') {
      if (!free(u - 0.08, u + 0.08, d.y - 0.14, d.y + 0.25, 0.14)) continue;
      box(u - 0.05, u + 0.05, d.y - 0.12, d.y + 0.1, 0, 0.03, C.brass);
      box(u - 0.015, u + 0.015, d.y - 0.02, d.y + 0.02, 0.03, 0.12, C.brass);
      box(u - 0.025, u + 0.025, d.y + 0.02, d.y + 0.1, 0.07, 0.12, C.plaster);
      box(u - 0.018, u + 0.018, d.y + 0.1, d.y + 0.16, 0.078, 0.112, C.flame);
    } else if (d.kind === 'curtains') {
      const o = holes.find((/** @type {Hole} */ q) => q.kind === 'window' && Math.abs((q.u0 + q.u1) / 2 - u) < 1e-6);
      if (!o) continue;
      const bot = d.y || 0.05;
      const top = o.y1 - y0 + 0.2;
      const cell = C[/** @type {string} */ (d.look)];
      for (const [pa, pb] of [[o.u0 - 0.5, o.u0 - 0.08], [o.u1 + 0.08, o.u1 + 0.5]]) {
        // blocked down to the floor (a shelf below): the curtain hangs short, above the piece
        const lo = free(pa, pb, bot, top, 0.1) ? bot : 1.75;
        if (lo === bot || free(pa, pb, lo, top, 0.1)) box(pa, pb, lo, top, 0.0, 0.08, cell);
      }
      if (free(o.u0 - 0.5, o.u1 + 0.5, top, top + 0.15, 0.12)) box(o.u0 - 0.5, o.u1 + 0.5, top, top + 0.15, 0.0, 0.1, cell);
    } else if (d.kind === 'shelf') {
      const u0 = u - d.w / 2, u1 = u + d.w / 2;
      if (!free(u0, u1, d.y, d.y + 0.3, 0.2)) continue;
      box(u0, u1, d.y, d.y + 0.03, 0, 0.18, C.darkWood);
      box(u0 + 0.1, u0 + 0.14, d.y - 0.12, d.y, 0, 0.04, C.darkWood);
      box(u1 - 0.14, u1 - 0.1, d.y - 0.12, d.y, 0, 0.04, C.darkWood);
      [C.curtainRed, C.plaster, C.brass, C.curtainGreen, C.curtainBlue].forEach((cell, i) => {
        const x = u0 + 0.1 + i * ((d.w - 0.2) / 4);
        const tall = 0.1 + 0.07 * hash01(u + i, d.y, 71);
        box(x - 0.045, x + 0.045, d.y + 0.03, d.y + 0.03 + tall, 0.05, 0.13, cell);
      });
    } else if (d.kind === 'rack') {
      const u0 = u - d.w / 2, u1 = u + d.w / 2;
      if (!free(u0, u1, d.y - 0.3, d.y + 0.03, 0.2)) continue;
      box(u0, u1, d.y, d.y + 0.025, 0.02, 0.1, C.darkWood);
      [C.brick, C.brass, C.brick, C.plaster].forEach((cell, i) => {
        const x = u0 + 0.12 + i * ((d.w - 0.24) / 3);
        const tall = 0.12 + 0.05 * hash01(u + i, d.y, 72);
        box(x - 0.007, x + 0.007, d.y - 0.07, d.y, 0.05, 0.065, C.darkWood);
        box(x - 0.055, x + 0.055, d.y - 0.07 - tall, d.y - 0.07, 0.03, 0.14, cell);
      });
    } else if (d.kind === 'bunting') {
      // a string of flags along the wall, over as many sections as it crosses: each draws its own
      const n = Math.round(d.w / 0.36);
      const flags = [C.curtainRed, C.brass, C.curtainBlue, C.curtainGreen, C.wainRose];
      const v = vs(0.02, 0.02)[0];
      const lo = Math.max(u, a + 0.03);
      const hi = Math.min(u + d.w, b - 0.03);
      if (hi - lo > 0.1 && free(lo, hi, d.y - 0.35, d.y + 0.02, 0.06)) box(lo, hi, d.y, d.y + 0.012, 0, 0.012, C.darkWood);
      for (let i = 0; i < n; i++) {
        const fu = u + 0.1 + i * ((d.w - 0.3) / (n - 1));
        if (fu < a + 0.03 || fu + 0.26 > b - 0.03 || !free(fu, fu + 0.26, d.y - 0.3, d.y, 0.06)) continue;
        const uv0 = cellUV(flags[i % flags.length], 0.5, 0.5);
        const pts = [W.pt(fu, y0 + d.y, v), W.pt(fu + 0.26, y0 + d.y, v), W.pt(fu + 0.13, y0 + d.y - 0.3, v)];
        kit.fan(pts, pts.map(() => uv0), W.normal(g));
      }
    }
  }
}

function flatWall(/** @type {Kit} */ kit, /** @type {Section} */ s, /** @type {Section[]} */ sections, /** @type {DoorMeta} */ meta) {
  const plain = !!activePlan().look; // a plan with its own look has no old-house dado, cornice or pictures
  const W = wallFrame(s);
  const [a, b] = wallSpan(s, sections);
  const h = WALL_T / 2;
  const y0 = s.base;
  const y1 = s.base + s.height;
  const sides = [-1, 1].map((sign) => ({ sign, ...sideOf(s, W, sign) }));
  const holes = wallHoles(s, W);

  // columns between the holes' edges, each with its solid runs of height
  const cuts = [a, b];
  for (const o of holes) for (const u of [o.u0, o.u1]) if (u > a + EPS && u < b - EPS && !cuts.some((c) => Math.abs(c - u) < EPS)) cuts.push(u);
  cuts.sort((p, q) => p - q);
  const cols = /** @type {{ c0: number, c1: number, solid: number[][] }[]} */ ([]);
  for (let i = 0; i + 1 < cuts.length; i++) {
    const c0 = cuts[i];
    const c1 = cuts[i + 1];
    const over = holes.filter((o) => o.u0 <= c0 + EPS && o.u1 >= c1 - EPS);
    cols.push({ c0, c1, solid: subtract([[y0, y1]], over.map((o) => [o.y0, o.y1])) });
  }
  cols.forEach((col, i) => {
    const { c0, c1 } = col;
    for (const [ya, yb] of col.solid) {
      for (const side of sides) {
        const wain = side.kind === 'room' ? (plain ? (activePlan().look?.wain?.(side.room) ?? null) : WAIN[/** @type {keyof typeof WAIN} */ (side.room)]) : null;
        const yd = y0 + DADO_Y;
        if (wain && ya < yd - EPS) { // the wainscot below the dado rail, boards that need no height phase
          longFace(kit, W, side.sign * h, side.sign, rect(c0, c1, ya, Math.min(yb, yd)), C[wain], WAIN_TILES[/** @type {keyof typeof WAIN_TILES} */ (side.room)] ?? WAIN_TILE);
          if (yb > yd + EPS) longFace(kit, W, side.sign * h, side.sign, rect(c0, c1, yd, yb), side.cell, tileOf(side.cell));
        } else longFace(kit, W, side.sign * h, side.sign, rect(c0, c1, ya, yb), side.cell, tileOf(side.cell));
      }
      if (yb >= y1 - EPS) flatFace(kit, W, yb, 1, c0, c1, -h, h, C.darkWood, WOOD_TILE); // the cap, seen when zoomed out
      else flatFace(kit, W, yb, 1, c0, c1, -h, h, C.plaster); // a sill's reveal
      if (ya > y0 + EPS || s.kind === 'lintel') flatFace(kit, W, ya, -1, c0, c1, -h, h, C.plaster); // a head's soffit
      for (const [u, sign, nb] of /** @type {[number, number, typeof cols[number] | undefined][]} */ ([[c0, -1, cols[i - 1]], [c1, 1, cols[i + 1]]])) {
        for (const [ea, eb] of subtract([[ya, yb]], nb ? nb.solid : [])) endFace(kit, W, u, sign, -h, h, ea, eb, C.plaster, PLASTER_TILE);
      }
    }
  });

  // skirting and dado on every side that faces a room (not on lintels)
  if (s.kind === 'wall') {
    for (const side of sides) {
      if (side.kind !== 'room') continue;
      let sa = a;
      let sb = b;
      if (W.run === 'z') { // stopped short of a corner: leave the corner to the wall across
        if (a > W.lo + EPS) sa += 0.03;
        if (b < W.hi - EPS) sb -= 0.03;
      }
      const back = side.sign > 0 ? 'v-' : 'v+';
      const v0 = side.sign * h;
      const vs = (/** @type {number} */ d) => (side.sign > 0 ? [v0, v0 + d] : [v0 - d, v0]);
      const floorHoles = holes.filter((o) => o.y0 <= y0 + EPS).map((o) => [o.u0, o.u1]);
      for (const [u0, u1] of subtract([[sa, sb]], floorHoles)) {
        const [va, vb] = vs(0.02);
        wallBox(kit, W, u0, u1, y0, y0 + SKIRT_H, va, vb, C.darkWood, { skip: [back, 'y-'] });
      }
      const dadoHoles = holes.filter((o) => o.y0 < y0 + DADO_Y + DADO_H && o.y1 > y0 + DADO_Y).map((o) => [o.u0, o.u1]);
      for (const [u0, u1] of plain ? [] : subtract([[sa, sb]], dadoHoles)) {
        const [va, vb] = vs(0.018);
        wallBox(kit, W, u0, u1, y0 + DADO_Y, y0 + DADO_Y + DADO_H, va, vb, C.lightWood, { skip: [back] });
      }
    }
  }

  if (s.kind === 'wall' && !plain) for (const side of sides) if (side.kind === 'room') wallDressing(meta.deco, W, s, side, [a, b], y0, y1, holes);

  for (const o of holes) {
    if (o.kind === 'window') (o.glass ? glassDressing : windowDressing)(kit, W, o, sides);
    else if (o.kind === 'round') roundDressing(kit, W, o, sides);
    else meta.doorLeaf = frontDoor(kit, W, o, sides, meta);
  }
}

// A glass wall's pane: a thin dark frame round it and one mullion down the middle of a wide one, nothing
// else (a floor-to-ceiling pane has no sill, no architrave). Eight boxes at most.
function glassDressing(/** @type {Kit} */ kit, /** @type {WallFrame} */ W, /** @type {Hole} */ o) {
  const { u0, u1, y0, y1 } = o;
  const fw = 0.05;
  const frame = (/** @type {number} */ a0, /** @type {number} */ a1, /** @type {number} */ b0, /** @type {number} */ b1, /** @type {number} */ d) => wallBox(kit, W, a0, a1, b0, b1, -d, d, C.darkWood);
  frame(u0, u0 + fw, y0, y1, 0.06);
  frame(u1 - fw, u1, y0, y1, 0.06);
  frame(u0 + fw, u1 - fw, y1 - fw, y1, 0.06);
  if (u1 - u0 > 2.2) frame((u0 + u1) / 2 - 0.02, (u0 + u1) / 2 + 0.02, y0, y1 - fw, 0.04);
}

// A sash window's white frame and glazing bars, its architrave and sill inside, stone sill outside.
function windowDressing(/** @type {Kit} */ kit, /** @type {WallFrame} */ W, /** @type {Hole} */ o, /** @type {Side[]} */ sides) {
  const h = WALL_T / 2;
  const { u0, u1, y0, y1 } = o;
  const um = (u0 + u1) / 2;
  const ym = (y0 + y1) / 2;
  const fw = FRAME_W;
  const frame = (/** @type {number} */ a0, /** @type {number} */ a1, /** @type {number} */ b0, /** @type {number} */ b1, /** @type {number} */ d) => wallBox(kit, W, a0, a1, b0, b1, -d, d, C.plaster);
  frame(u0, u0 + fw, y0, y1, 0.04);
  frame(u1 - fw, u1, y0, y1, 0.04);
  frame(u0 + fw, u1 - fw, y1 - fw, y1, 0.04);
  frame(u0 + fw, u1 - fw, y0, y0 + fw, 0.04);
  frame(um - 0.015, um + 0.015, y0 + fw, y1 - fw, 0.025);
  frame(u0 + fw, u1 - fw, ym - 0.015, ym + 0.015, 0.025);
  for (const side of sides) {
    const g = side.sign;
    const vv = (/** @type {number} */ d0, /** @type {number} */ d1) => (g > 0 ? [d0, d1] : [-d1, -d0]);
    if (side.kind === 'out') {
      const [va, vb] = vv(0.04, h + 0.06);
      wallBox(kit, W, u0 - 0.08, u1 + 0.08, y0 - 0.07, y0, va, vb, C.stone);
      continue;
    }
    const [aa, ab] = vv(h, h + 0.02);
    const arch = (/** @type {number} */ a0, /** @type {number} */ a1, /** @type {number} */ b0, /** @type {number} */ b1) => wallBox(kit, W, a0, a1, b0, b1, aa, ab, C.lightWood, { skip: [g > 0 ? 'v-' : 'v+'] });
    arch(u0 - ARCH_W, u0, y0 - 0.02, y1 + ARCH_W);
    arch(u1, u1 + ARCH_W, y0 - 0.02, y1 + ARCH_W);
    arch(u0, u1, y1, y1 + ARCH_W);
    const [sa, sb] = vv(0.04, h + 0.1);
    wallBox(kit, W, u0 - 0.06, u1 + 0.06, y0 - 0.02, y0 + 0.03, sa, sb, C.lightWood);
  }
}

// The attic's round window: a square hole behind a white plate with a round opening
// on each face, and a cross of glazing bars.
function roundDressing(/** @type {Kit} */ kit, /** @type {WallFrame} */ W, /** @type {Hole} */ o, /** @type {Side[]} */ sides) {
  const h = WALL_T / 2;
  const um = (o.u0 + o.u1) / 2;
  const cy = (o.y0 + o.y1) / 2;
  const r = (o.u1 - o.u0) / 2;
  const rc = r - 0.07;
  const N = 16;
  const sq = (/** @type {number} */ t) => { const c = Math.cos(t), s = Math.sin(t); const k = r / Math.max(Math.abs(c), Math.abs(s)); return [c * k, s * k]; };
  const uv = (/** @type {number} */ du, /** @type {number} */ dy) => cellUV(C.plaster, (du + r) / (2 * r), (dy + r) / (2 * r));
  for (const side of sides) {
    const g = side.sign;
    const vf = g * (h + 0.012);
    const n = W.normal(g);
    for (let i = 0; i < N; i++) {
      const t0 = (i / N) * TAU;
      const t1 = ((i + 1) / N) * TAU;
      const c0 = [Math.cos(t0) * rc, Math.sin(t0) * rc];
      const c1 = [Math.cos(t1) * rc, Math.sin(t1) * rc];
      const s0 = sq(t0);
      const s1 = sq(t1);
      const ring = [c0, c1, s1, s0];
      kit.fan(ring.map(([du, dy]) => W.pt(um + du, cy + dy, vf)), ring.map(([du, dy]) => uv(du, dy)), n);
      // the opening's edge, from the wall face out to the plate
      const edge = /** @type {any[][]} */ ([[c0, g * h], [c1, g * h], [c1, vf], [c0, vf]]);
      const mid = [-(c0[0] + c1[0]) / 2, -(c0[1] + c1[1]) / 2];
      const ml = Math.hypot(mid[0], mid[1]) || 1;
      const inward = W.run === 'x' ? [mid[0] / ml, mid[1] / ml, 0] : [0, mid[1] / ml, mid[0] / ml];
      kit.fan(edge.map(([[du, dy], v]) => W.pt(um + du, cy + dy, v)), edge.map(([[du, dy]], k) => cellUV(C.plaster, k < 2 ? 0 : 1, (du + dy + 2 * r) / (4 * r))), inward);
    }
    // the plate's outer edge, round the square
    const v0 = g > 0 ? h : -(h + 0.012);
    const v1 = g > 0 ? h + 0.012 : -h;
    endFace(kit, W, um - r, -1, v0, v1, cy - r, cy + r, C.plaster);
    endFace(kit, W, um + r, 1, v0, v1, cy - r, cy + r, C.plaster);
    flatFace(kit, W, cy + r, 1, um - r, um + r, v0, v1, C.plaster);
    flatFace(kit, W, cy - r, -1, um - r, um + r, v0, v1, C.plaster);
  }
  wallBox(kit, W, um - 0.015, um + 0.015, cy - rc, cy + rc, -0.025, 0.025, C.plaster);
  wallBox(kit, W, um - rc, um + rc, cy - 0.015, cy + 0.015, -0.025, 0.025, C.plaster);
}

// One leaf of the shut front door, with its panels, knob, architrave and doorstep.
// With meta.openDoor (step 4: a house-town gateway end) the leaf, its panels and
// its knob go in their own kit (meta.leafKit), hinged at meta.hingeU, the leaf's
// outer edge; the architrave and the doorstep stay in the wall.
function frontDoor(/** @type {Kit} */ kit, /** @type {WallFrame} */ W, /** @type {Hole} */ o, /** @type {Side[]} */ sides, /** @type {DoorMeta} */ meta) {
  const h = WALL_T / 2;
  const d = activePlan().frontDoor;
  const { u0, u1, y0, y1 } = o;
  const meetAtLo = Math.abs(u0 - d.x) < EPS;
  const outerU = meetAtLo ? u1 : u0;
  const t = 0.03;
  const lk = meta.openDoor ? new Kit() : kit;
  if (meta.openDoor) { meta.leafKit = lk; meta.hingeU = outerU; }
  wallBox(lk, W, u0, u1, y0, y1, -t, t, C.darkWood);
  const pa = Math.min(u0, u1) + 0.1;
  const pb = Math.max(u0, u1) - 0.1;
  const knobU = meetAtLo ? u0 + 0.12 : u1 - 0.12;
  for (const side of sides) {
    const g = side.sign;
    const vv = (/** @type {number} */ d0, /** @type {number} */ d1) => (g > 0 ? [d0, d1] : [-d1, -d0]);
    const back = g > 0 ? 'v-' : 'v+';
    const [pv0, pv1] = vv(t, t + 0.015);
    wallBox(lk, W, pa, pb, y0 + 1.15, y0 + 2.0, pv0, pv1, C.darkWood, { skip: [back] });
    wallBox(lk, W, pa, pb, y0 + 0.2, y0 + 1.0, pv0, pv1, C.darkWood, { skip: [back] });
    const [kv0, kv1] = vv(t, t + 0.06);
    wallBox(lk, W, knobU - 0.025, knobU + 0.025, y0 + 0.98, y0 + 1.03, kv0, kv1, C.lightWood, { skip: [back] });
    const [av0, av1] = vv(h, h + 0.025);
    const archLo = meetAtLo ? u0 : outerU - ARCH_W;
    const archHi = meetAtLo ? outerU + ARCH_W : u1;
    wallBox(kit, W, meetAtLo ? outerU : outerU - ARCH_W, meetAtLo ? outerU + ARCH_W : outerU, y0, y1, av0, av1, C.lightWood, { skip: [back, 'y-'] });
    wallBox(kit, W, archLo, archHi, y1, y1 + ARCH_W, av0, av1, C.lightWood, { skip: [back] });
    if (side.kind === 'out') {
      const [sv0, sv1] = vv(h, h + 0.35);
      wallBox(kit, W, Math.min(u0, u1) - (meetAtLo ? 0 : 0.12), Math.max(u0, u1) + (meetAtLo ? 0.12 : 0), y0, y0 + 0.05, sv0, sv1, C.stone, { skip: ['y-', back] });
    }
  }
  return freeze({ x0: Math.min(u0, u1), x1: Math.max(u0, u1), z: d.z, y0, y1 });
}

// A stair's side wall: its top follows the flight, a full wall's height above it.
function stairWall(/** @type {Kit} */ kit, /** @type {Section} */ s, /** @type {Section[]} */ sections, /** @type {Kit} */ deco) {
  const W = wallFrame(s);
  const st = activePlan().stairs.find((/** @type {Stair} */ q) => q.id === s.owner);
  const yFrom = levelY(st.from);
  const yTo = levelY(st.to);
  const sU0 = W.run === 'x' ? st.x0 : st.z0;
  const sU1 = W.run === 'x' ? st.x1 : st.z1;
  const top = (/** @type {number} */ u) => yFrom + (yTo - yFrom) * clamp01((u - sU0) / (sU1 - sU0)) + (st.wallH ?? WALL_H);
  const [a, b] = wallSpan(s, sections);
  const h = WALL_T / 2;
  const y0 = s.base;
  for (const sign of [-1, 1]) {
    const side = sideOf(s, W, sign);
    longFace(kit, W, sign * h, sign, [[a, y0], [b, y0], [b, top(b)], [a, top(a)]], side.cell, tileOf(side.cell));
  }
  const ta = top(a);
  const tb = top(b);
  const cap = [W.pt(a, ta, -h), W.pt(b, tb, -h), W.pt(b, tb, h), W.pt(a, ta, h)];
  kit.fan(cap, [cellUV(C.darkWood, 0, 0), cellUV(C.darkWood, 1, 0), cellUV(C.darkWood, 1, 1), cellUV(C.darkWood, 0, 1)]);
  endFace(kit, W, a, -1, -h, h, y0, ta, C.plaster, PLASTER_TILE);
  endFace(kit, W, b, 1, -h, h, y0, tb, C.plaster, PLASTER_TILE);
  // pictures and sconces up the stairwell, hung level at the flight's height, in the hiding group
  if (activePlan().look) return; // a plan with its own look hangs none of the Old House's
  for (const sign of [-1, 1]) {
    if (sideOf(s, W, sign).kind !== 'stair') continue;
    const vs = (/** @type {number} */ d0, /** @type {number} */ d1) => (sign > 0 ? [sign * h + d0, sign * h + d1] : [sign * h - d1, sign * h - d0]);
    const back = sign > 0 ? 'v-' : 'v+';
    const bx = (/** @type {number} */ u0, /** @type {number} */ u1, /** @type {number} */ ya, /** @type {number} */ yb, /** @type {number} */ d0, /** @type {number} */ d1, /** @type {number} */ cell) => { const [va, vb] = vs(d0, d1); wallBox(deco, W, u0, u1, ya, yb, va, vb, cell, { skip: [back, 'y-'] }); };
    const flight = (/** @type {number} */ u) => yFrom + (yTo - yFrom) * clamp01((u - sU0) / (sU1 - sU0));
    const right = W.run === 'x' ? sign : -sign;
    for (let i = 0, u = a + 0.9; u < b - 0.7; i++, u += 1.5) {
      const yc = flight(u);
      if (i % 2 === 1) {
        if (st.id === 'cellar') continue;
        bx(u - 0.05, u + 0.05, yc + 1.6, yc + 1.82, 0, 0.03, C.brass);
        bx(u - 0.015, u + 0.015, yc + 1.7, yc + 1.74, 0.03, 0.11, C.brass);
        bx(u - 0.025, u + 0.025, yc + 1.74, yc + 1.82, 0.07, 0.12, C.plaster);
        bx(u - 0.018, u + 0.018, yc + 1.82, yc + 1.88, 0.078, 0.112, C.flame);
      } else if (st.id !== 'secret' && st.id !== 'wonderstair') {
        const w = 0.55, hh = 0.7;
        const cell = [C.art1, C.art2, C.art3, C.art4][(i + (st.id === 'back' ? 2 : 0)) % 4];
        bx(u - w / 2, u + w / 2, yc + 1.25, yc + 1.25 + hh, 0, 0.045, C.darkWood);
        const [v] = vs(0.047, 0.047);
        const pts = [[u - w / 2 + 0.05, yc + 1.3], [u + w / 2 - 0.05, yc + 1.3], [u + w / 2 - 0.05, yc + 1.2 + hh], [u - w / 2 + 0.05, yc + 1.2 + hh]];
        deco.fan(pts.map(([uu, yy]) => W.pt(uu, yy, v)), pts.map(([uu, yy]) => cellUV(cell, right > 0 ? (uu - (u - w / 2 + 0.05)) / (w - 0.1) : ((u + w / 2 - 0.05) - uu) / (w - 0.1), 1 - (yy - (yc + 1.3)) / (hh - 0.1))), W.normal(sign));
      }
    }
  }
}

// One wall section as one mesh: its base at local y 0, the mesh at the section's base.
// openDoor: a front-door leaf in it is its own mesh on a pivot at its hinge
// (userData.doorPivot, named houseFrontLeaf), turned about y by house life.
export function sectionMesh(/** @type {Section} */ section, /** @type {THREE.Material} */ material, { sections = houseSections(), openDoor = false } = /** @type {any} */ ({})) {
  const kit = new Kit();
  const meta = /** @type {DoorMeta} */ ({ openDoor, deco: new Kit() }); // deco: the dressing, a second material group the sink hides (houselife)
  if (section.kind === 'stair') stairWall(kit, section, sections, meta.deco);
  else flatWall(kit, section, sections, meta);
  let geo = kit.geometry();
  const dressed = !meta.deco.empty;
  if (dressed) geo = mergeGeometries([geo, meta.deco.geometry()], true);
  geo.translate(0, -section.base, 0);
  geo.computeBoundingBox();
  const decoMat = dressed ? material.clone() : null;
  const mesh = new THREE.Mesh(geo, dressed ? [material, /** @type {THREE.Material} */ (decoMat)] : material);
  if (dressed) mesh.userData.decoMat = decoMat;
  mesh.position.y = section.base;
  if (meta.doorLeaf) mesh.userData.doorLeaf = meta.doorLeaf;
  if (meta.leafKit) {
    const d = activePlan().frontDoor;
    const leafGeo = meta.leafKit.geometry();
    leafGeo.translate(-meta.hingeU, -section.base, -d.z);
    const pivot = new THREE.Object3D();
    pivot.name = 'houseFrontLeaf';
    pivot.position.set(meta.hingeU, 0, d.z);
    pivot.add(finish(new THREE.Mesh(leafGeo, material)));
    mesh.add(pivot);
    mesh.userData.doorPivot = pivot;
  }
  mesh.name = `houseWall:${section.id}`;
  mesh.userData.houseSection = section.id;
  return finish(mesh);
}

// ---------------------------------------------------------------------------
// Panes, floors, stairs, skirts
// ---------------------------------------------------------------------------

const PANE_T = 0.012;
export const PANE_LOOK = freeze({ color: 0xcfe6f0, emissive: 0x587a88, roughness: 0.25 });

// A window's glass: its own top-level mesh with its own material (dusk swaps it).
export function paneMesh(/** @type {Section} */ section, /** @type {NonNullable<Section["window"]>} */ w) {
  const W = wallFrame(section);
  const cy = section.base + (w.sill + w.head) / 2;
  let geo;
  if (w.round) {
    geo = new THREE.CylinderGeometry(w.width / 2 - 0.04, w.width / 2 - 0.04, PANE_T, 20);
    if (W.run === 'x') geo.rotateX(Math.PI / 2);
    else geo.rotateZ(Math.PI / 2);
  } else {
    const along = w.width - 0.01;
    const up = w.head - w.sill - 0.01;
    geo = W.run === 'x' ? new THREE.BoxGeometry(along, up, PANE_T) : new THREE.BoxGeometry(PANE_T, up, along);
  }
  const [x, , z] = W.pt(w.at, 0, 0);
  const L = activePlan().look?.pane ?? PANE_LOOK; // a plan may have its own glass
  const mesh = new THREE.Mesh(geo, litMaterial(L.color, { emissive: L.emissive, roughness: L.roughness, metalness: 'metalness' in L ? L.metalness : 0 }));
  mesh.position.set(x, cy, z);
  mesh.name = `housePane:${section.id}`;
  mesh.userData.window = true;
  mesh.userData.houseSection = section.id;
  return finish(mesh, { cast: false });
}

const FLOOR_CELL = freeze({ hall: 'oak', library: 'oak', parlour: 'oak', kitchen: 'stone', bedroom: 'pine', attic: 'atticBoards', cellar: 'slate', livingroom: 'oak', solarium: 'stone', kids: 'pine', bath: 'bathFloor', wonder: 'atticBoards' });

export function floorMesh(/** @type {Room} */ room, /** @type {THREE.Material} */ material) {
  const kit = new Kit();
  const look = activePlan().look;
  const cell = look ? look.floor(room.id) : C[FLOOR_CELL[/** @type {keyof typeof FLOOR_CELL} */ (room.id)] ?? 'oak'];
  kitFace(kit, 'y', levelY(room.level), 1, rect(room.minX, room.maxX, room.minZ, room.maxZ), cell, tileOf(cell));
  const plan = activePlan();
  // a stacked plan (houseplan.js plan.stack): a room over a lower one has an underside, the lower room's ceiling
  if (plan.stack && plan.rooms.some((/** @type {Room} */ lo) => levelY(room.level) - levelY(lo.level) >= STACK_GAP && lo.minX < room.maxX && room.minX < lo.maxX && lo.minZ < room.maxZ && room.minZ < lo.maxZ)) {
    const under = look?.ceiling ? look.ceiling(room.id) : C.plaster;
    kitFace(kit, 'y', levelY(room.level) - STACK_SLAB, -1, rect(room.minX, room.maxX, room.minZ, room.maxZ), under, tileOf(under));
  }
  return kitMesh(kit, material, `houseFloor:${room.id}`, { cast: false });
}

// The brick under a raised room, from the lawn up to its floor, flush with its
// walls' outside. A sunken room (the cellar) gets the lining of its pit instead,
// from its floor up to the lawn, facing in and open where a stair comes down: its
// walls stand in front of it, and when one sinks the pit still has a side (the
// lawn is a sheet, and seen from below it is not there).
export function skirtMesh(/** @type {Room} */ room, /** @type {THREE.Material} */ material) {
  if (room.skirt === false) return null; // a room standing on the walls of the room under it (a stacked plan)
  const y = levelY(room.level);
  const h = WALL_T / 2;
  const x0 = room.minX - h, x1 = room.maxX + h, z0 = room.minZ - h, z1 = room.maxZ + h;
  const kit = new Kit();
  const look = activePlan().look;
  if (y > LAWN_Y + EPS) {
    const cell = look ? look.outside : C.brick;
    // the wonder room's wide, tall brick (4.2 m up over the lawn) is cut in bricks twice the size: a quarter of the quads
    const tile = look ? tileOf(cell) : room.id === 'wonder' ? BRICK_TILE_BIG : BRICK_TILE;
    const yb = look?.fascia ? Math.max(LAWN_Y, y - look.fascia) : LAWN_Y; // a plan's raised rooms stand on posts under a fascia band
    kitFace(kit, 'z', z0, -1, rect(x0, x1, yb, y), cell, tile);
    kitFace(kit, 'z', z1, 1, rect(x0, x1, yb, y), cell, tile);
    kitFace(kit, 'x', x0, -1, rect(z0, z1, yb, y), cell, tile);
    kitFace(kit, 'x', x1, 1, rect(z0, z1, yb, y), cell, tile);
    return kitMesh(kit, material, `houseSkirt:${room.id}`);
  }
  if (!(y < LAWN_Y - EPS) || look) return null; // (a plan with its own lawn has no pit to line: its basement walks out onto the slope)
  const cell = C[room.id] ?? C.stone;
  // [axis, at, facing (inward), along lo, along hi, the room edge the side lies on]
  const sides = [
    ['z', z0, 1, x0, x1, 'minZ'], ['z', z1, -1, x0, x1, 'maxZ'],
    ['x', x0, 1, z0, z1, 'minX'], ['x', x1, -1, z0, z1, 'maxX'],
  ];
  for (const [axis, at, facing, lo, hi, edge] of sides) {
    const openings = [];
    for (const st of activePlan().stairs) {
      if (st.from !== room.level && st.to !== room.level) continue;
      const r = stairBox(st);
      const line = room[edge];
      const crosses = axis === 'x' ? r.minX <= line + EPS && r.maxX >= line - EPS : r.minZ <= line + EPS && r.maxZ >= line - EPS;
      if (crosses) openings.push(axis === 'x' ? [r.minZ - h, r.maxZ + h] : [r.minX - h, r.maxX + h]);
    }
    for (const [a, b] of subtract([[lo, hi]], openings)) kitFace(kit, axis, at, facing, rect(a, b, y, LAWN_Y), cell, look ? tileOf(cell) : PAPER_TILE);
  }
  return kitMesh(kit, material, `houseSkirt:${room.id}`, { cast: false });
}

// A stair's footprint: its centreline, half its width either side.
function stairBox(/** @type {Stair} */ st) {
  const hw = st.width / 2;
  return Math.abs(st.z1 - st.z0) >= Math.abs(st.x1 - st.x0)
    ? { minX: st.x0 - hw, maxX: st.x0 + hw, minZ: Math.min(st.z0, st.z1), maxZ: Math.max(st.z0, st.z1) }
    : { minX: Math.min(st.x0, st.x1), maxX: Math.max(st.x0, st.x1), minZ: st.z0 - hw, maxZ: st.z0 + hw };
}

export const STEP_RUN = 0.4; // about; each flight takes a whole number of steps
const STAIR_LOOK = freeze({
  main: freeze({ tread: 'oak', riser: 'plaster', side: 'darkWood' }),
  back: freeze({ tread: 'pine', riser: 'pine', side: 'darkWood' }),
  cellar: freeze({ tread: 'stone', riser: 'stone', side: 'cellar' }),
  secret: freeze({ tread: 'pine', riser: 'darkWood', side: 'darkWood' }), // a plain old back stair, behind the bookcase
  wonderstair: freeze({ tread: 'pine', riser: 'darkWood', side: 'darkWood' }), // and its twin behind the kids' wardrobe
});
const STAIR_RUNNER = freeze({ main: 'rugBlue', back: 'rugGreen' });

// A flight as a solid wedge: treads level at the ramp's height at their middles (so
// they straddle the walked slope), risers between, stepped sides inside its walls,
// and brick down to the lawn under a raised flight.
export function stairMesh(/** @type {Stair} */ stair, /** @type {THREE.Material} */ material) {
  const planLook = activePlan().look;
  const look = planLook ? planLook.stair(stair.id) : STAIR_LOOK[/** @type {keyof typeof STAIR_LOOK} */ (stair.id)] ?? STAIR_LOOK.main;
  const cellOf = (/** @type {number | string} */ v) => (typeof v === 'number' ? v : C[v]);
  const tread = cellOf(look.tread);
  const riser = cellOf(look.riser);
  const sideCell = cellOf(look.side);
  const yFrom = levelY(stair.from);
  const yTo = levelY(stair.to);
  const alongZ = Math.abs(stair.z1 - stair.z0) >= Math.abs(stair.x1 - stair.x0);
  const u0 = alongZ ? stair.z0 : stair.x0;
  const u1 = alongZ ? stair.z1 : stair.x1;
  const c = alongZ ? stair.x0 : stair.z0; // the centreline across
  const L = Math.abs(u1 - u0);
  const dir = Math.sign(u1 - u0);
  const n = Math.max(1, Math.round(L / STEP_RUN));
  const d = L / n;
  const hgt = (/** @type {number} */ k) => yFrom + ((yTo - yFrom) * (k + 0.5)) / n;
  const half = stair.width / 2 - WALL_T / 2 - 0.005;
  const bottom = Math.min(yFrom, yTo);
  const uAt = (/** @type {number} */ along) => u0 + dir * along;
  const runAxis = alongZ ? 'z' : 'x';
  const acrossAxis = alongZ ? 'x' : 'z';
  const flat = (/** @type {number} */ ua, /** @type {number} */ ub) => {
    const lo = Math.min(ua, ub), hi = Math.max(ua, ub);
    return alongZ ? rect(c - half, c + half, lo, hi) : rect(lo, hi, c - half, c + half);
  };
  const kit = new Kit();
  for (let k = 0; k < n; k++) kitFace(kit, 'y', hgt(k), 1, flat(uAt(k * d), uAt((k + 1) * d)), tread, tileOf(tread));
  for (let k = 0; k <= n; k++) {
    const before = k === 0 ? yFrom : hgt(k - 1);
    const after = k === n ? yTo : hgt(k);
    if (Math.abs(after - before) < 1e-6) continue;
    const facing = after > before ? -dir : dir; // a riser faces down the flight
    kitFace(kit, runAxis, uAt(k * d), facing, rect(c - half, c + half, Math.min(before, after), Math.max(before, after)), riser, tileOf(riser));
  }
  // a runner down the middle of the flight, on each tread and up each riser, and a handrail on both walls
  const rcell = planLook ? undefined : C[STAIR_RUNNER[/** @type {keyof typeof STAIR_RUNNER} */ (stair.id)]];
  const rw = half * 0.55;
  const flatR = (/** @type {number} */ ua, /** @type {number} */ ub) => {
    const lo = Math.min(ua, ub), hi = Math.max(ua, ub);
    return alongZ ? rect(c - rw, c + rw, lo, hi) : rect(lo, hi, c - rw, c + rw);
  };
  if (rcell !== undefined) {
    for (let k = 0; k < n; k++) kitFace(kit, 'y', hgt(k) + 0.003, 1, flatR(uAt(k * d), uAt((k + 1) * d)), rcell);
    for (let k = 1; k < n; k++) {
      const lo = hgt(k - 1), hi = hgt(k);
      if (Math.abs(hi - lo) < 1e-6) continue;
      kitFace(kit, runAxis, uAt(k * d) + (hi > lo ? -dir : dir) * 0.004, hi > lo ? -dir : dir, rect(c - rw, c + rw, Math.min(lo, hi), Math.max(lo, hi)), rcell);
    }
  }
  if (stair.id !== 'cellar' && !planLook) {
    for (const sign of [-1, 1]) {
      const x = c + sign * (half - 0.03);
      const pt = (/** @type {number} */ u, /** @type {number} */ y) => (alongZ ? [x, y, u] : [u, y, x]);
      const ya = (/** @type {number} */ u) => yFrom + (yTo - yFrom) * clamp01((u - u0) / (u1 - u0));
      const n3 = alongZ ? [-sign, 0, 0] : [0, 0, -sign];
      const rail = [pt(u0, ya(u0) + 0.92), pt(u1, ya(u1) + 0.92), pt(u1, ya(u1) + 0.98), pt(u0, ya(u0) + 0.98)];
      kit.fan(rail, rail.map((_, i) => cellUV(C.darkWood, i % 3 ? 1 : 0, i < 2 ? 0 : 1)), n3);
      const topR = [pt(u0, ya(u0) + 0.98), pt(u1, ya(u1) + 0.98)];
      const out = (/** @type {number[]} */ v) => (alongZ ? [v[0] + sign * 0.03, v[1], v[2]] : [v[0], v[1], v[2] + sign * 0.03]);
      kit.fan([topR[0], topR[1], out(topR[1]), out(topR[0])], [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => cellUV(C.darkWood, a, b)), [0, 1, 0]);
    }
  }
  for (const sign of [-1, 1]) {
    for (let k = 0; k < n; k++) {
      const a = uAt(k * d), b = uAt((k + 1) * d);
      kitFace(kit, acrossAxis, c + sign * half, sign, rect(Math.min(a, b), Math.max(a, b), bottom, hgt(k)), sideCell, WOOD_TILE);
    }
    const outer = stair.width / 2 + WALL_T / 2;
    const ulo = Math.min(u0, u1), uhi = Math.max(u0, u1);
    if (bottom > LAWN_Y + EPS) {
      // a raised flight stands on brick down to the lawn
      kitFace(kit, acrossAxis, c + sign * outer, sign, rect(ulo, uhi, planLook?.fascia ? Math.max(LAWN_Y, bottom - planLook.fascia) : LAWN_Y, bottom), planLook ? planLook.outside : C.brick, planLook ? tileOf(planLook.outside) : BRICK_TILE);
    } else if (bottom < LAWN_Y - EPS && !planLook) {
      // a sunken flight's pit is lined up to the lawn, facing in (as the cellar's: skirtMesh),
      // stopping at the lined pit of the room it goes down into
      const low = yFrom < yTo ? u0 : u1;
      const lo = low === ulo ? ulo + WALL_T / 2 : ulo;
      const hi = low === uhi ? uhi - WALL_T / 2 : uhi;
      kitFace(kit, acrossAxis, c + sign * outer, -sign, rect(lo, hi, bottom, LAWN_Y), sideCell, planLook ? tileOf(sideCell) : PAPER_TILE);
    }
  }
  return kitMesh(kit, material, `houseStair:${stair.id}`);
}

// ---------------------------------------------------------------------------
// Lamps
// ---------------------------------------------------------------------------

// A THREE primitive's uvs moved into a cell, the primitive moved to (x, y, z).
export function part(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ cell, x = 0, y = 0, z = 0) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const [u, v] = cellUV(cell, uv.getX(i), uv.getY(i));
    uv.setXY(i, u, v);
  }
  geo.translate(x, y, z);
  return geo;
}
const cyl = (/** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ h, /** @type {number} */ seg, /** @type {number} */ cell, /** @type {number} */ x, /** @type {number} */ yMid, /** @type {number} */ z) => part(new THREE.CylinderGeometry(r0, r1, h, seg), cell, x, yMid, z);
const blk = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ cell, /** @type {number} */ x, /** @type {number} */ yMid, /** @type {number} */ z) => part(new THREE.BoxGeometry(w, h, d), cell, x, yMid, z);

export const LAMP_KINDS = freeze(['standard', 'table', 'lantern']);
export const LAMP_GLOBE = freeze({ color: 0xf6e6c4, emissive: 0x6e5636 });

// A lamp standing on the floor at (x, y, z): its body on the atlas, its globe (the
// shade, or the lantern's glass) its own mesh and material, which dusk lights and
// the lamp pools find (userData.lampGlobeY). Small: nothing casts.
export function lampGroup(/** @type {string} */ kind, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Material} */ material) {
  const parts = [];
  let globe;
  let globeY;
  if (kind === 'table') {
    // a little pedestal table with a lamp on it
    parts.push(cyl(0.18, 0.2, 0.04, 14, C.darkWood, 0, 0.02, 0));
    parts.push(cyl(0.04, 0.05, 0.66, 8, C.darkWood, 0, 0.37, 0));
    parts.push(cyl(0.26, 0.26, 0.04, 16, C.darkWood, 0, 0.72, 0));
    parts.push(cyl(0.05, 0.09, 0.2, 10, C.lightWood, 0, 0.84, 0));
    parts.push(cyl(0.012, 0.012, 0.06, 6, C.lightWood, 0, 0.97, 0));
    globeY = 1.08;
    globe = new THREE.CylinderGeometry(0.1, 0.16, 0.2, 14);
  } else if (kind === 'lantern') {
    // a lantern hung from a crook post
    parts.push(blk(0.3, 0.04, 0.3, C.darkWood, 0, 0.02, 0));
    parts.push(cyl(0.03, 0.035, 1.75, 8, C.darkWood, 0, 0.915, 0));
    parts.push(blk(0.36, 0.04, 0.04, C.darkWood, 0.16, 1.74, 0));
    parts.push(cyl(0.008, 0.008, 0.16, 5, C.darkWood, 0.32, 1.64, 0));
    parts.push(cyl(0.04, 0.1, 0.06, 10, C.darkWood, 0.32, 1.55, 0));
    parts.push(cyl(0.1, 0.1, 0.03, 10, C.darkWood, 0.32, 1.325, 0));
    globeY = 1.43;
    globe = new THREE.CylinderGeometry(0.075, 0.075, 0.18, 12);
    globe.translate(0.32, 0, 0);
  } else {
    // a standard lamp: a weighted foot, a turned pole, a fabric shade
    parts.push(cyl(0.16, 0.19, 0.04, 14, C.darkWood, 0, 0.02, 0));
    parts.push(cyl(0.022, 0.022, 1.36, 8, C.darkWood, 0, 0.72, 0));
    parts.push(cyl(0.04, 0.04, 0.05, 8, C.lightWood, 0, 1.36, 0));
    globeY = 1.5;
    globe = new THREE.CylinderGeometry(0.15, 0.25, 0.32, 16);
  }
  const g = new THREE.Group();
  const body = finish(new THREE.Mesh(mergeGeometries(parts), material), { cast: false });
  body.name = `houseLampBody:${kind}`;
  g.add(body);
  const lit = finish(new THREE.Mesh(globe, litMaterial(LAMP_GLOBE.color, { emissive: LAMP_GLOBE.emissive })), { cast: false });
  lit.name = `houseLampGlobe:${kind}`;
  lit.position.y = globeY;
  lit.userData.lampGlobe = true;
  lit.userData.noMerge = true;
  g.add(lit);
  g.position.set(x, y, z);
  g.userData.lampGlobeY = globeY;
  // a hair of variation, so no two lamps stand quite alike
  g.rotation.y = (hash01(x, z, 61) - 0.5) * 0.6;
  return g;
}

// ---------------------------------------------------------------------------
// The cellar's lid (owner's fix B)
// ---------------------------------------------------------------------------

// The turf lid over the cellar and its stair (houseplan.js HOUSE_CELLAR_LID), as two
// top-level meshes: the grass top on `grass` (the lawn's look, x/z over `tile` m, so it
// runs on as the lawn does; userData.duskTint, so the dusk tints it as the lawn) and the
// rest on the atlas (dark wood edges, a plaster underside, seen from the kitchen down the
// stair's mouth), each piece cut into 1 m lengths so the cells tile. House life shows and
// hides both (houselife.js). Nothing casts; no footprint.
export function cellarLidMeshes(/** @type {{ pieces: { x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, half: number, thick: number }[] }} */ lid, /** @type {THREE.Material} */ material, /** @type {THREE.Material} */ grass, /** @type {number} */ tile) {
  const top = new Kit();
  const body = new Kit();
  for (const p of lid.pieces) {
    const len = Math.hypot(p.x1 - p.x0, p.z1 - p.z0);
    const ux = (p.x1 - p.x0) / len;
    const uz = (p.z1 - p.z0) / len;
    const k = (p.y1 - p.y0) / len;
    const at = (/** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ h) => [p.x0 + ux * u - uz * v, p.y0 + k * u + h, p.z0 + uz * u + ux * v];
    const nl = Math.hypot(k, 1);
    const up = [(-k * ux) / nl, 1 / nl, (-k * uz) / nl];
    const H = p.half;
    const T = p.thick;
    const tp = [at(0, -H, T), at(len, -H, T), at(len, H, T), at(0, H, T)];
    top.fan(tp, tp.map(([x, , z]) => [x / tile, z / tile]), up);
    const n = Math.max(1, Math.round(len));
    const face = (/** @type {number[][]} */ pts, /** @type {number} */ cell, /** @type {number[] | null} */ nrm) => body.fan(pts, [cellUV(cell, 0, 0), cellUV(cell, 1, 0), cellUV(cell, 1, 1), cellUV(cell, 0, 1)], nrm);
    for (let i = 0; i < n; i++) {
      const a = (len * i) / n;
      const b = (len * (i + 1)) / n;
      face([at(a, -H, 0), at(b, -H, 0), at(b, H, 0), at(a, H, 0)], C.plaster, up.map((c) => -c));
      for (const sv of [-1, 1]) face([at(a, sv * H, 0), at(b, sv * H, 0), at(b, sv * H, T), at(a, sv * H, T)], C.darkWood, [-uz * sv, 0, ux * sv]);
    }
    for (const [u, su] of [[0, -1], [len, 1]]) face([at(u, -H, 0), at(u, H, 0), at(u, H, T), at(u, -H, T)], C.darkWood, [ux * su, 0, uz * su]);
  }
  const grassMesh = kitMesh(top, grass, 'houseCellarLid', { cast: false });
  grassMesh.userData.duskTint = true;
  const bodyMesh = kitMesh(body, material, 'houseCellarLidEdge', { cast: false });
  for (const m of [grassMesh, bodyMesh]) {
    m.userData.noContactShadow = true;
    m.userData.noMerge = true;
    m.userData.cellarLid = true;
  }
  return [grassMesh, bodyMesh];
}

// ---- the moves (step 2): the plank, and the paw prints at the take-offs ----

// A crossing's plank (housemoves.js), a board along its rail, its upper face the rail
// she walks, reaching PLANK_OVER past each end onto the tops it lies on. In world space.
const PLANK_T = 0.03;
const PLANK_OVER = 0.1;
export function plankMesh(/** @type {{ id: string, segs: { len: number, grade: number, dx: number, dz: number, dy: number, x0: number, y0: number, z0: number }[], width: number }} */ crossing, /** @type {THREE.Material} */ material) {
  const geos = crossing.segs.map((/** @type {{ len: number, grade: number, dx: number, dz: number, dy: number, x0: number, y0: number, z0: number }} */ sg) => {
    const len = sg.len + 2 * PLANK_OVER;
    const g = new THREE.BoxGeometry(len, PLANK_T, crossing.width);
    part(g, C.lightWood);
    g.rotateZ(Math.atan(sg.grade));
    g.rotateY(-Math.atan2(sg.dz, sg.dx));
    g.translate(sg.x0 + sg.dx / 2, sg.y0 + sg.dy / 2 - PLANK_T / 2, sg.z0 + sg.dz / 2);
    return g;
  });
  return kitMeshFrom(geos.length === 1 ? geos[0] : mergeGeometries(geos), material, `housePlank:${crossing.id}`, { cast: true });
}

// A faint pair of paw prints at each take-off (`spots`: { x, y, z, yaw }, the yaw the
// hop's heading, atan2(dx, dz)), a hair over the ground she springs from: one mesh for a
// level, on its own see-through material, cast-free and kept out of the prop merge. A
// ledge-level detail for the level drawing. Pads: [x, z, rx, rz] of one print, toes ahead.
export const PAW_LOOK = freeze({ color: 0x4a3426, opacity: 0.3, lift: 0.006 });
export const PAW_PADS = freeze([[0, -0.02, 0.042, 0.036], [-0.042, 0.035, 0.016, 0.018], [-0.015, 0.056, 0.016, 0.018], [0.015, 0.056, 0.016, 0.018], [0.042, 0.035, 0.016, 0.018]]);
export const PAW_APART = 0.065;
export function pawMarksMesh(/** @type {string} */ level, /** @type {{ x: number, y: number, z: number, nx: number, nz: number, yaw: number }[]} */ spots) {
  const geos = [];
  for (const sp of spots) {
    for (const side of [-1, 1]) {
      for (const [px, pz, rx, rz] of PAW_PADS) {
        const g = new THREE.CircleGeometry(1, 7);
        g.rotateX(-Math.PI / 2);
        g.scale(rx, 1, rz);
        g.translate(px + side * PAW_APART, 0, pz);
        g.rotateY(sp.yaw);
        g.translate(sp.x, sp.y + PAW_LOOK.lift, sp.z);
        geos.push(g);
      }
    }
  }
  const material = new THREE.MeshStandardMaterial({
    color: PAW_LOOK.color, roughness: 1, metalness: 0, transparent: true, opacity: PAW_LOOK.opacity,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const m = kitMeshFrom(mergeGeometries(geos), material, `houseMarks:${level}`, { cast: false });
  m.receiveShadow = false;
  m.userData.noMerge = true;
  m.userData.noContactShadow = true;
  m.userData.houseMarks = true;
  m.userData.houseDetail = true;
  m.userData.houseLevel = level;
  return m;
}

// A far level's furniture drawn simply (ruling H6): a box per solid piece at its
// footprint and 0.9 of its height, one flat colour per room, one mesh, cast-free.
const STAND_IN_COLORS = freeze({
  hall: 0x8a6a4a, library: 0x5e4a36, parlour: 0x8a5a4e, kitchen: 0xa89676,
  bedroom: 0x7a6a5a, attic: 0x9a8460, cellar: 0x7a6e5e,
});
export function standInMesh(/** @type {string} */ level, /** @type {Fixture[]} */ list, /** @type {number} */ y) {
  const c = new THREE.Color();
  const geos = list.map((/** @type {Fixture} */ f) => {
    const hh = 0.9 * f.h;
    const g = new THREE.BoxGeometry(f.w, hh, f.d);
    g.rotateY(f.rotY);
    g.translate(f.x, y + hh / 2, f.z);
    c.setHex(STAND_IN_COLORS[/** @type {keyof typeof STAND_IN_COLORS} */ (f.room)] ?? 0x8a7a6a);
    const col = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < col.length; i += 3) { col[i] = c.r; col[i + 1] = c.g; col[i + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  });
  const m = finish(new THREE.Mesh(mergeGeometries(geos), litMaterial(0xffffff, { vertexColors: true })), { cast: false });
  m.name = `houseStandIn:${level}`;
  m.userData.houseSimple = level;
  return m;
}

export function kitMeshFrom(/** @type {THREE.BufferGeometry} */ geometry, /** @type {THREE.Material} */ material, /** @type {string} */ name, /** @type {{ cast?: boolean }=} */ opts) {
  const m = finish(new THREE.Mesh(geometry, material), opts);
  m.name = name;
  return m;
}
