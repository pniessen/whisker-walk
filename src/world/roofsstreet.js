import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as b from './builder.js';
import { SUN_POSITION } from '../render/rig.js';
import { hash01 } from './warehouselook.js';
import { markGlowMap } from './roofsparts.js';
import { LEVELS as L, PAVEMENT, STREET_LAMPS, BUS, ROOFS_BOUNDS, BLOCKS } from './roofsplan.js';
import { mixHex } from '../roofslife.js';
import { prep, box, extrudeX, finish, makeKit, faceWindow, TILE } from './roofskit.js';

// The Rooftops seen from above (R3): the street at -4 with its bus, the far
// town, the lamps' halos and the sky glow. roofs.js build() calls these four.

const BLOCK = Object.fromEntries(BLOCKS.map((k) => [k.id, k]));

// --- the street below (R3): the road and its pavements at -4, three lamps,
// the end house over the street's west end, and the bus. Returns the bus.
export function drawStreet(/** @type {THREE.Scene} */ scene, /** @type {THREE.Group<THREE.Object3DEventMap>} */ group, /** @type {Record<string, THREE.MeshStandardMaterial>} */ M, /** @type {(x: number, y: number, z: number, nx: number, nz: number, w: number, h: number, cell?: number) => unknown} */ win, /** @type {{ endHouse: number, endSlates: number }} */ look) {
  const K = makeKit('roofsStreet');
  const wall = (/** @type {THREE.BufferGeometry} */ g) => K.put('wall', M.wall, g, { tile: TILE.brick, color: look.endHouse });
  const stone = (/** @type {THREE.BufferGeometry} */ g) => K.put('stone', M.stone, g);
  const painted = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ color) => K.put('paint', M.paint, g, { color, noCast: true });
  const pave = (/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ z0, /** @type {number} */ z1) => {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
    g.rotateX(-Math.PI / 2);
    g.translate((x0 + x1) / 2, L.STREET + 0.006, (z0 + z1) / 2);
    K.put('pavement', M.pavement, g, { noCast: true, tile: TILE.flagstone });
  };
  const y = L.STREET;
  // the road: each street block's ground, a top-level mesh like the ground at 0
  for (const id of ['street', 'sideStreet']) {
    const s = BLOCK[id];
    const plane = new THREE.PlaneGeometry(s.x1 - s.x0, s.z1 - s.z0);
    plane.rotateX(-Math.PI / 2);
    plane.translate((s.x0 + s.x1) / 2, y, (s.z0 + s.z1) / 2);
    const m = finish(new THREE.Mesh(prep(plane, { tile: TILE.gravel }), M.road), true);
    m.name = `roofsGround:${id}`;
    m.userData.ground = true;
    m.userData.block = id;
    scene.add(m);
  }
  // the pavements along each building's front, with kerbs; the far pavement past the side street
  const [street, side] = [BLOCK.street, BLOCK.sideStreet];
  const kerb = 0.12;
  /** @type {[number, number, number, number][]} */ const slabs = [
    [street.x0, street.x1, street.z1 - PAVEMENT, street.z1], // by the terrace
    [side.x1, street.x1, street.z0, street.z0 + PAVEMENT], // by the warehouse
    [side.x1 - PAVEMENT, side.x1, side.z0, street.z0 + PAVEMENT], // by the warehouse's west face
    [side.x0 - 3.5, side.x0, side.z0 - 8, street.z0 - 1.2], // the far side of the side street
  ];
  // flush with the road (so the lamps' pools lie on them), a raised kerb at each edge
  for (const r of slabs) pave(...r);
  stone(box(street.x0, street.x1, y, y + kerb + 0.01, street.z1 - PAVEMENT - 0.15, street.z1 - PAVEMENT));
  stone(box(side.x1, street.x1, y, y + kerb + 0.01, street.z0 + PAVEMENT, street.z0 + PAVEMENT + 0.15));
  stone(box(side.x1 - PAVEMENT - 0.15, side.x1 - PAVEMENT, y, y + kerb + 0.01, side.z0, street.z0 + PAVEMENT));
  // a dashed white line down the middle of the road
  const mid = (street.z0 + PAVEMENT + street.z1 - PAVEMENT) / 2;
  for (let x = street.x0 + 1; x < street.x1 - 2; x += 4) painted(box(x, x + 2, y, y + 0.012, mid - 0.06, mid + 0.06), 0xe8e4d8);
  roadMarks(K, M, street, side, mid); // round two, Task G
  // the lamps, on the pavements
  for (const p of STREET_LAMPS) {
    const lamp = b.lampPost(p.x, p.z);
    lamp.position.y = y;
    lamp.name = 'roofsStreetLamp';
    scene.add(lamp);
  }
  // the end house: the street runs under its arch at the west end
  const E = { x0: street.x0 - 10, x1: street.x0, z0: street.z0 - 1, z1: street.z1 + 0.2 }; // deep enough to hold the bus
  const eave = 7;
  wall(box(E.x0, E.x1, y, eave, E.z0, E.z1));
  const ridge = [[E.z0 - 0.2, eave], [(E.z0 + E.z1) / 2, eave + 2.6], [E.z1 + 0.2, eave]];
  K.put('slates', M.slates, extrudeX(ridge, E.x0 - 0.2, E.x1 + 0.2), { tile: TILE.shingle, color: look.endSlates });
  const arch = { z0: BUS.z - BUS.width / 2 - 0.95, z1: BUS.z + BUS.width / 2 + 0.95, y1: y + BUS.height + 0.3 };
  painted(box(E.x1, E.x1 + 0.02, y, arch.y1, arch.z0, arch.z1), 0x0e0d10);
  stone(box(E.x1, E.x1 + 0.12, y, arch.y1, arch.z0 - 0.3, arch.z0));
  stone(box(E.x1, E.x1 + 0.12, y, arch.y1, arch.z1, arch.z1 + 0.3));
  stone(box(E.x1, E.x1 + 0.12, arch.y1, arch.y1 + 0.3, arch.z0 - 0.3, arch.z1 + 0.3));
  for (const z of [E.z0 + 1.6, arch.z1 + 1.5, E.z1 - 1.4]) for (const wy of [y + 2.2, 1.6, 4.6]) {
    if (wy === y + 2.2 && z > arch.z0 - 1 && z < arch.z1 + 1) continue;
    faceWindow(win, stone, E.x1, wy, z, 1, 0, 0.9, 1.3);
  }
  for (const m of K.meshes()) group.add(m);

  // the bus: one mesh, one material; its windows and lights glow by an emissive map
  return drawBus(scene);
}

// Round two, Task G (critique finding 10): the road was a flat black void.
// Double yellow lines along both kerbs of the street, a drain grate in the
// gutter here and there (dark, three iron bars across) and two round iron
// covers out in the lanes. All flush quads on the road (ROAD.y up, under the
// pavements' 0.006 and the lamps' pools), in the street's noCast paint.
const ROAD = Object.freeze({
  y: 0.005, barY: 0.0065,
  lines: Object.freeze([0.33, 0.47]), lineW: 0.08, lineColor: 0xd9a92a, // centres, from the kerb's face
  grate: Object.freeze({ l: 0.5, w: 0.24, in: 0.02, bar: 0.05, color: 0x0b0c0e, barColor: 0x5a5d62 }),
  grates: Object.freeze({ terrace: Object.freeze([-36, -9, 22]), warehouse: Object.freeze([-30, 6, 25]) }),
  covers: Object.freeze([Object.freeze({ x: -16, dz: 1.6 }), Object.freeze({ x: 8, dz: -1.7 })]), // dz from the middle line
  coverR: 0.35, coverColor: 0x4a4b50,
});
function roadMarks(/** @type {ReturnType<typeof makeKit>} */ K, /** @type {Record<string, THREE.MeshStandardMaterial>} */ M, /** @type {{ z1: number; x0: number; x1: number; z0: number; }} */ street, /** @type {{ x1: number; }} */ side, /** @type {number} */ mid) {
  const put = (/** @type {THREE.BufferGeometry} */ g, /** @type {number | THREE.Color | ((x: number, y: number) => THREE.Color) | null} */ color, /** @type {object | null | undefined} */ item = undefined) => K.put('paint', M.paint, g, { color, noCast: true, item });
  const flat = (/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {number} */ yy) => {
    const g = new THREE.PlaneGeometry(x1 - x0, Math.abs(z1 - z0));
    g.rotateX(-Math.PI / 2);
    g.translate((x0 + x1) / 2, yy, (z0 + z1) / 2);
    return g;
  };
  const y = L.STREET + ROAD.y;
  const kerbs = [
    { name: 'terrace', z: street.z1 - PAVEMENT - 0.15, dir: -1, x0: street.x0 + 0.2, x1: street.x1 - 0.2 },
    { name: 'warehouse', z: street.z0 + PAVEMENT + 0.15, dir: 1, x0: side.x1 + 0.2, x1: street.x1 - 0.2 },
  ];
  for (const k of kerbs) {
    ROAD.lines.forEach((d, i) => {
      const z = k.z + k.dir * d;
      put(flat(k.x0, k.x1, z - ROAD.lineW / 2, z + ROAD.lineW / 2, y), ROAD.lineColor, { id: `yellowLine:${k.name}:${i}`, kind: 'yellowLine' });
    });
    const G = ROAD.grate;
    /** @type {Record<string, readonly number[]>} */ (ROAD.grates)[k.name].forEach((/** @type {number} */ x, i) => {
      const [za, zb] = [k.z + k.dir * G.in, k.z + k.dir * (G.in + G.w)];
      const bars = [-0.15, 0, 0.15].map((u) => flat(x + u - G.bar / 2, x + u + G.bar / 2, za, zb, L.STREET + ROAD.barY));
      const g = mergeGeometries([flat(x - G.l / 2, x + G.l / 2, za, zb, y), ...bars].map((q) => q.toNonIndexed()));
      const [dark, iron] = [new THREE.Color(G.color), new THREE.Color(G.barColor)];
      put(g, (_x, /** @type {number} */ yy) => (yy > y + 0.0007 ? iron : dark), { id: `grate:${k.name}:${i}`, kind: 'grate' });
    });
  }
  ROAD.covers.forEach((c, i) => {
    const g = new THREE.CircleGeometry(ROAD.coverR, 8);
    g.rotateX(-Math.PI / 2);
    g.translate(c.x, y, mid + c.dz);
    put(g, ROAD.coverColor, { id: `cover:${i}`, kind: 'cover' });
  });
}

// The bus, built along +x round its own centre on the road, then put at the
// start of its route (roofslife.js moves it and hides it between runs).
const BUS_GLOW = Object.freeze({ none: 0.125, window: 0.375, lamp: 0.625, tail: 0.875 });
function drawBus(/** @type {THREE.Scene} */ scene) {
  const data = new Uint8Array([0, 0, 0, 255, 255, 196, 120, 255, 255, 246, 220, 255, 255, 52, 30, 255]);
  const glow = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  glow.colorSpace = THREE.SRGBColorSpace;
  glow.magFilter = THREE.NearestFilter;
  glow.minFilter = THREE.NearestFilter;
  glow.generateMipmaps = false;
  glow.needsUpdate = true;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1, emissive: 0xffffff, emissiveMap: glow, emissiveIntensity: 1.2 });
  /** @type {THREE.BufferGeometry[]} */ const parts = [];
  const add = (/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ color, /** @type {number} */ u = BUS_GLOW.none) => {
    const g = prep(geo, { color });
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u, 0.5);
    parts.push(g);
  };
  const hl = BUS.len / 2;
  const hw = BUS.width / 2;
  const red = 0xc4231b;
  add(box(-hl, hl, 0.35, 2.15, -hw, hw), red);
  add(box(-hl, hl, 2.15, 2.3, -hw - 0.02, hw + 0.02), 0xe8dcc0);
  add(box(-hl, hl, 2.3, BUS.height - 0.12, -hw, hw), red);
  add(box(-hl + 0.05, hl - 0.05, BUS.height - 0.12, BUS.height, -hw + 0.05, hw - 0.05), 0xa81d16);
  for (const s of [-1, 1]) {
    const z = s * (hw + 0.015);
    for (let i = 0; i < 6; i++) add(box(-3.6 + i * 1.25, -2.6 + i * 1.25, 1.1, 1.95, z - 0.015, z + 0.015), 0x3a2a18, BUS_GLOW.window);
    for (let i = 0; i < 7; i++) add(box(-4.0 + i * 1.18, -3.1 + i * 1.18, 2.75, 3.6, z - 0.015, z + 0.015), 0x3a2a18, BUS_GLOW.window);
    for (const x of [-3.0, 3.0]) {
      const w = new THREE.CylinderGeometry(0.45, 0.45, 0.3, 12);
      w.rotateX(Math.PI / 2);
      w.translate(x, 0.45, s * (hw - 0.1));
      add(w, 0x1c1c1e);
    }
    add(box(hl, hl + 0.03, 0.6, 0.85, s * 0.85 - 0.15, s * 0.85 + 0.15), 0xfff4d0, BUS_GLOW.lamp);
    add(box(-hl - 0.03, -hl, 0.6, 0.85, s * 0.9 - 0.12, s * 0.9 + 0.12), 0x8a1810, BUS_GLOW.tail);
  }
  add(box(hl, hl + 0.02, 1.1, 2.0, -hw + 0.2, hw - 0.2), 0x3a2a18, BUS_GLOW.window);
  add(box(hl, hl + 0.02, 2.75, 3.6, -hw + 0.2, hw - 0.2), 0x3a2a18, BUS_GLOW.window);
  add(box(hl, hl + 0.025, 2.38, 2.62, -0.7, 0.7), 0xffb040, BUS_GLOW.window); // where it is going
  const bus = finish(new THREE.Mesh(mergeGeometries(parts), mat), true);
  bus.receiveShadow = false;
  bus.name = 'roofsBus';
  bus.userData.bus = true;
  bus.userData.noMerge = true;
  bus.position.set(BUS.x0, L.STREET, BUS.z);
  bus.visible = false;
  scene.add(bus);
  return bus;
}

// --- the far town: rows of houses round the place, out into the haze. One
// unlit mesh in vertex colours (fogged like everything else), never cast,
// never merged, at the top level (builder.horizonBand's pattern), with the
// town's ground under it.
// Beauty pass, Task A (critique finding 2): dark, cool silhouettes that stand
// against the sky glow, not a lilac fence brighter than the sky; three to five
// lit windows on every front (from the top floor down: the row in front hides
// the ground floors), a roof light on half the roofs, and lines of street
// lights down side streets that run out through the rows, their colours in
// HDR (TOWN_LIGHT.k times a warm colour: the Float32 colour attribute is not
// clamped, so after the fog's mix they still read as lights);
// a skyline with landmarks (two blocks of flats, a mill chimney, a gasholder, a
// second clock tower, the two spires) and dark tree clumps between the rows.
// Round two, Task E (critique finding 9): evenly dark, with its back rows the
// tallest, the town read as near and huge, a wall that hid the glow. Now
// aerial perspective: walls and roofs mixed toward the dusk horizon by how far
// out they stand (TOWN_HAZE: 0 at the front row, 0.22 at the second, 0.4 at the
// third and beyond), and the back rows lower than they were (h 4..10.5 and
// 6..12.5), so the skyline steps down into the haze and the glow shows over
// it. The lights less blown, so they stay amber after the fog: windows
// TOWN_LIGHT.window at k 2.8, roof lights small squares (TOWN_ROOF_LIGHT) at 2.6.
// Round two, Task G (Task E's review): from the warehouse roof at her eye the
// lowered town hid under the parapet, an empty pink band; the back row's
// tallest are 2 m higher again (h up to 11.5, it was 9.5), so a few of its
// roofs and roof lights show over the parapet, still hazed and still lower
// than round one's 12.5.
const TOWN_ROWS = Object.freeze([
  { s: 52.5, depth: 7, h: [2, 7] },
  { s: 66, depth: 9, h: [3.5, 8.5] },
  { s: 84, depth: 12, h: [4.5, 11.5] }, // Task G: 9.5 hid it all under the warehouse's parapet
]);
const TOWN_HAZE = Object.freeze([[52.5, 0], [66, 0.22], [84, 0.4]]); // [s, how far toward the horizon], linear between, held past the ends
const TOWN_KEEP_OUT = Object.freeze([
  { x0: ROOFS_BOUNDS.minX - 0.8, x1: ROOFS_BOUNDS.maxX + 0.8, z0: ROOFS_BOUNDS.minZ - 0.8, z1: ROOFS_BOUNDS.maxZ + 0.8 },
  { x0: BLOCK.street.x0 - 10.5, x1: BLOCK.street.x0, z0: BLOCK.street.z0 - 1.5, z1: BLOCK.street.z1 + 0.7 }, // the end house
]);
const TOWN_WALL = Object.freeze([0x221e2c, 0x342a3a]);
const TOWN_ROOF = Object.freeze([0x15131c, 0x221d29]);
const TOWN_TREE = Object.freeze([0x16211d, 0x1f2a26]);
// the lights: windows warm, street lamps a paler sodium, the chimney's red lamp
const TOWN_LIGHT = Object.freeze({ window: 0xff9c3a, lamp: 0xffc46a, red: 0xff3a24, clock: 0xfff0c8, k: 4, windowK: 2.8 });
const TOWN_ROOF_LIGHT = Object.freeze({ w: 0.45, h: 0.32, at: 0.45, k: 2.6 }); // its width (m) and height (of the slope), centred at `at` up it
// the side streets: running out from the place through every row, at these
// places along each side (u, nudged per side by hash01), each with a line of
// street lights down one kerb, TOWN_LAMP.every apart from TOWN_LAMP.s to the
// town's edge; the gaps between the rows (TOWN_GAPS) hold the tree clumps
const TOWN_STREETS = Object.freeze([-34, 0, 31]);
const TOWN_STREET_HALF = 3.2;
const TOWN_LAMP = Object.freeze({ s: 50, to: 100, every: 7, kerb: 2.3, y: 4.2, size: 0.5 });
const TOWN_GAPS = Object.freeze([58.8, 74.2]);
export function drawTown(/** @type {THREE.Scene} */ scene, /** @type {number} */ horizon) { // horizon: the dusk sky's, which the town hazes toward
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  const c = new THREE.Color();
  const tri = (/** @type {number[]} */ p, /** @type {number[]} */ q, /** @type {number[]} */ r, /** @type {number} */ hex, k = 1) => {
    pos.push(...p, ...q, ...r);
    c.setHex(hex).multiplyScalar(k);
    for (let i = 0; i < 3; i++) col.push(c.r, c.g, c.b);
  };
  const quad = (/** @type {number[]} */ p, /** @type {number[]} */ q, /** @type {number[]} */ r, /** @type {number[]} */ s, /** @type {number} */ hex, /** @type {number | undefined} */ k = undefined) => { tri(p, q, r, hex, k); tri(p, r, s, hex, k); };
  const cx = (ROOFS_BOUNDS.minX + ROOFS_BOUNDS.maxX) / 2;
  const cz = (ROOFS_BOUNDS.minZ + ROOFS_BOUNDS.maxZ) / 2;
  const y0 = L.STREET;
  const dim = (/** @type {number} */ hex, /** @type {number} */ k) => mixHex(0, hex, k);
  const blocked = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ hw, /** @type {number} */ hd) => TOWN_KEEP_OUT.some((r) => x + hw > r.x0 && x - hw < r.x1 && z + hd > r.z0 && z - hd < r.z1);
  // a wall's or a roof's colour at (x, z), mixed toward the dusk horizon by how far out it stands
  const hazed = (/** @type {number} */ hex, /** @type {number} */ x, /** @type {number} */ z) => {
    const s = Math.max(Math.abs(x - cx), Math.abs(z - cz));
    const H = TOWN_HAZE;
    let k = s <= H[0][0] ? H[0][1] : H[H.length - 1][1];
    for (let i = 0; i + 1 < H.length; i++) if (s > H[i][0] && s <= H[i + 1][0]) k = H[i][1] + (H[i + 1][1] - H[i][1]) * (s - H[i][0]) / (H[i + 1][0] - H[i][0]);
    return mixHex(hex, horizon, k);
  };
  // a light: a small square at (x, y, z) facing the place's middle
  function light(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ size, /** @type {number} */ hex, k = TOWN_LIGHT.k) {
    const dx = cx - x;
    const dz = cz - z;
    const n = Math.hypot(dx, dz);
    const [tx, tz] = [-dz / n * size / 2, dx / n * size / 2];
    const h = size / 2;
    quad([x - tx, y - h, z - tz], [x + tx, y - h, z + tz], [x + tx, y + h, z + tz], [x - tx, y + h, z - tz], hex, k);
  }
  // a box of walls (no floor) with a flat top, centre (x, z), t along, n toward the place
  function walls(/** @type {(a: number, e: number, y: number) => number[]} */ P, /** @type {number} */ a, /** @type {number} */ e, /** @type {number} */ ya, /** @type {number} */ yb, /** @type {number} */ wallHex) {
    quad(P(-a, e, ya), P(a, e, ya), P(a, e, yb), P(-a, e, yb), wallHex); // the front, toward the place
    quad(P(a, -e, ya), P(-a, -e, ya), P(-a, -e, yb), P(a, -e, yb), dim(wallHex, 0.7));
    quad(P(-a, -e, ya), P(-a, e, ya), P(-a, e, yb), P(-a, -e, yb), dim(wallHex, 0.82));
    quad(P(a, e, ya), P(a, -e, ya), P(a, -e, yb), P(a, e, yb), dim(wallHex, 0.82));
  }
  // lit windows on a front: `n` of its grid's cells, picked by hash01
  function frontWindows(/** @type {(a: number, e: number, y: number) => number[]} */ P, /** @type {number} */ w, /** @type {number} */ e, /** @type {number} */ h, /** @type {number} */ n, /** @type {number} */ seed, /** @type {number} */ x, /** @type {number} */ z) {
    const floors = Math.max(1, Math.floor((h - y0 - 1.2) / 2.7));
    const cols = Math.max(2, Math.floor((w - 0.8) / 1.8));
    const cells = floors * cols;
    const lit = new Set();
    for (let i = 0; lit.size < Math.min(n, cells) && i < n * 4; i++) lit.add(Math.floor(hash01(x + i, z - i, seed) * cells) % cells);
    for (const cell of lit) {
      const f = Math.floor(cell / cols);
      const j = cell % cols;
      const u = -w / 2 + (j + 0.5) * (w / cols);
      const fy = h - 1.5 - 2.7 * f; // from the top floor down: the row in front hides the ground floors
      quad(P(u - 0.36, e + 0.05, fy), P(u + 0.36, e + 0.05, fy), P(u + 0.36, e + 0.05, fy + 0.9), P(u - 0.36, e + 0.05, fy + 0.9), TOWN_LIGHT.window, TOWN_LIGHT.windowK);
    }
  }
  const frame = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number[]} */ t, /** @type {number[]} */ n) => (/** @type {number} */ a, /** @type {number} */ bb, /** @type {number} */ yy) => [x + t[0] * a + n[0] * bb, yy, z + t[1] * a + n[1] * bb];
  // a house: centre (x, z), t its tangent (along the row), n toward the place
  function house(/** @type {number} */ x, /** @type {number} */ z, /** @type {number[]} */ t, /** @type {number[]} */ n, /** @type {number} */ w, /** @type {number} */ d, /** @type {number} */ h, /** @type {number} */ rise, /** @type {number} */ seed) {
    const P = frame(x, z, t, n);
    const wallHex = hazed(mixHex(TOWN_WALL[0], TOWN_WALL[1], hash01(x, z, seed)), x, z);
    const roofHex = hazed(mixHex(TOWN_ROOF[0], TOWN_ROOF[1], hash01(z, x, seed + 1)), x, z);
    const [a, e] = [w / 2, d / 2];
    walls(P, a, e, y0, h, wallHex);
    if (rise > 0) {
      quad(P(-a, e, h), P(a, e, h), P(a, 0, h + rise), P(-a, 0, h + rise), roofHex);
      // a lit roof light on the front slope of half of them: seen from the tower and the high roofs
      if (hash01(x, z, seed + 11) < 0.5) {
        const k = (hash01(z, x, seed + 12) - 0.5) * (w - 1.4);
        const R = TOWN_ROOF_LIGHT;
        const [s0, s1] = [R.at - R.h / 2, R.at + R.h / 2]; // up the slope, from the eaves
        const at = (/** @type {number} */ u, /** @type {number} */ f) => P(k + u, e * (1 - f) + 0.04, h + rise * f + 0.04);
        quad(at(-R.w / 2, s0), at(R.w / 2, s0), at(R.w / 2, s1), at(-R.w / 2, s1), TOWN_LIGHT.window, R.k);
      }
      quad(P(a, -e, h), P(-a, -e, h), P(-a, 0, h + rise), P(a, 0, h + rise), dim(roofHex, 0.8));
      tri(P(-a, -e, h), P(-a, e, h), P(-a, 0, h + rise), dim(wallHex, 0.82));
      tri(P(a, e, h), P(a, -e, h), P(a, 0, h + rise), dim(wallHex, 0.82));
    } else {
      quad(P(-a, e, h), P(a, e, h), P(a, -e, h), P(-a, -e, h), roofHex);
    }
    // a chimney on half of them
    if (hash01(x, z, seed + 2) < 0.5) {
      const k = (hash01(x, z, seed + 3) - 0.5) * w * 0.6;
      const top = h + rise + 0.7;
      const s = 0.35;
      for (const [u, v, uu, vv] of [[-s, s, s, s], [s, -s, -s, -s], [-s, -s, -s, s], [s, s, s, -s]]) quad(P(k + u, v, h), P(k + uu, vv, h), P(k + uu, vv, top), P(k + u, v, top), dim(wallHex, 0.75));
      quad(P(k - s, s, top), P(k + s, s, top), P(k + s, -s, top), P(k - s, -s, top), dim(roofHex, 0.7));
    }
    // three to five lit windows on the front
    frontWindows(P, w, e, h, 3 + Math.floor(hash01(z, x, seed + 4) * 3), seed + 5, x, z);
  }
  const sides = [
    { t: [1, 0], n: [0, -1], at: (/** @type {number} */ s, /** @type {number} */ u) => [cx + u, cz + s] }, // south, facing north
    { t: [-1, 0], n: [0, 1], at: (/** @type {number} */ s, /** @type {number} */ u) => [cx - u, cz - s] }, // north
    { t: [0, -1], n: [-1, 0], at: (/** @type {number} */ s, /** @type {number} */ u) => [cx + s, cz - u] }, // east
    { t: [0, 1], n: [1, 0], at: (/** @type {number} */ s, /** @type {number} */ u) => [cx - s, cz + u] }, // west
  ];
  const streetsOf = (/** @type {number} */ si) => TOWN_STREETS.map((u, k) => u + 8 * (hash01(si, k, 470) - 0.5));
  TOWN_ROWS.forEach((row, ri) => {
    sides.forEach((side, si) => {
      const streets = streetsOf(si);
      let u = -row.s + row.depth / 2;
      let k = 0;
      while (u < row.s - row.depth / 2) {
        const seed = ri * 97 + si * 31 + k++;
        const w = 5.5 + 3.5 * hash01(u, row.s, seed);
        const cut = streets.find((q) => u < q + TOWN_STREET_HALF && u + w > q - TOWN_STREET_HALF);
        if (cut !== undefined) { // a side street runs through here
          u = cut + TOWN_STREET_HALF + 0.3;
          continue;
        }
        const mid = u + w / 2;
        u += w + 0.6;
        const [x, z] = side.at(row.s, mid);
        const hw = Math.abs(side.t[0]) * w / 2 + Math.abs(side.n[0]) * row.depth / 2;
        const hd = Math.abs(side.t[1]) * w / 2 + Math.abs(side.n[1]) * row.depth / 2;
        if (blocked(x, z, hw, hd)) continue;
        const h = row.h[0] + (row.h[1] - row.h[0]) * hash01(x, z, seed + 7);
        const flatTop = hash01(z, x, seed + 8) < 0.15;
        house(x, z, side.t, side.n, w, row.depth * (0.75 + 0.25 * hash01(x, z, seed + 9)), h, flatTop ? 0 : 1.6 + 1.2 * hash01(x, z, seed + 10), seed);
      }
    });
  });
  // street lights down the side streets: lines of lights running out into the haze
  sides.forEach((side, si) => {
    for (const q of streetsOf(si)) {
      for (let s = TOWN_LAMP.s; s <= TOWN_LAMP.to; s += TOWN_LAMP.every) {
        const [x, z] = side.at(s, q + TOWN_LAMP.kerb);
        if (blocked(x, z, 0.5, 0.5)) continue;
        light(x, y0 + TOWN_LAMP.y, z, TOWN_LAMP.size, TOWN_LIGHT.lamp);
      }
    }
  });
  // dark tree clumps in the gaps between the rows
  const ico = new THREE.IcosahedronGeometry(1, 0); // non-indexed: three vertices a face
  const ip = ico.attributes.position;
  TOWN_GAPS.forEach((s) => {
    sides.forEach((side, si) => {
      for (let k = 0; k < 3; k++) {
        const u = (hash01(s, si, 500 + k) - 0.5) * 1.6 * s;
        const [x, z] = side.at(s, u);
        const r = 2.6 + 1.6 * hash01(x, z, 510 + k);
        if (blocked(x, z, r, r)) continue;
        const hex = mixHex(TOWN_TREE[0], TOWN_TREE[1], hash01(z, x, 520 + k));
        const ty = y0 + r * 1.1;
        for (let f = 0; f < ip.count; f += 3) {
          const v = (/** @type {number} */ i) => [x + ip.getX(i) * r, ty + ip.getY(i) * r * 0.85, z + ip.getZ(i) * r];
          tri(v(f), v(f + 1), v(f + 2), ip.getY(f) + ip.getY(f + 1) + ip.getY(f + 2) > 0 ? hex : dim(hex, 0.75));
        }
      }
    });
  });
  ico.dispose();
  // two church spires, far off
  for (const [x, z] of [[-70, -66], [64, 72]]) {
    house(x, z, [1, 0], [0, 1], 4, 4, 10, 0, 401);
    const top = [x, 16.2, z];
    const r = 2;
    const pts = [[x - r, 10, z - r], [x + r, 10, z - r], [x + r, 10, z + r], [x - r, 10, z + r]];
    for (let i = 0; i < 4; i++) tri(pts[i], pts[(i + 1) % 4], top, hazed(i % 2 ? 0x1a1822 : 0x221e2a, x, z));
  }
  // the landmarks, out past the last row, every one under the tower's top (LEVELS.TOP),
  // in the back row's haze (round two)
  const toward = (/** @type {number} */ x, /** @type {number} */ z) => { const dx = cx - x; const dz = cz - z; const n = Math.hypot(dx, dz); return [[-dz / n, dx / n], [dx / n, dz / n]]; };
  // two blocks of flats, a grid of windows on the side toward the place
  for (const [x, z, w, d, h, seed] of [[cx - 26, cz + 103, 16, 10, y0 + 20, 601], [cx + 104, cz - 34, 14, 10, y0 + 18, 611]]) {
    const [t, n] = toward(x, z);
    const P = frame(x, z, t, n);
    const wallHex = hazed(mixHex(TOWN_WALL[0], TOWN_WALL[1], 0.6), x, z);
    walls(P, w / 2, d / 2, y0, h, wallHex);
    quad(P(-w / 2, d / 2, h), P(w / 2, d / 2, h), P(w / 2, -d / 2, h), P(-w / 2, -d / 2, h), hazed(TOWN_ROOF[0], x, z));
    const floors = Math.floor((h - y0 - 1.6) / 2.8);
    const cols = Math.floor((w - 0.8) / 1.8);
    frontWindows(P, w, d / 2, h, Math.round(floors * cols * 0.45), seed, x, z);
  }
  // the mill chimney: tall, tapering, eight-sided, a red lamp at its top
  {
    const [x, z] = [cx - 99, cz - 44];
    const top = y0 + 20.5;
    const seg = 8;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2;
      const a1 = ((i + 1) / seg) * Math.PI * 2;
      const at = (/** @type {number} */ a, /** @type {number} */ r, /** @type {number} */ y) => [x + Math.cos(a) * r, y, z + Math.sin(a) * r];
      quad(at(a0, 1.7, y0), at(a1, 1.7, y0), at(a1, 1.0, top), at(a0, 1.0, top), dim(hazed(0x3a2a2c, x, z), 0.7 + 0.3 * Math.abs(Math.cos(a0 + 0.4))));
    }
    light(x + 0.6, top - 0.6, z + 0.9, 0.6, TOWN_LIGHT.red);
  }
  // the gasholder: a dark drum inside a ring of posts with a girder round the top
  {
    const [x, z] = [cx + 96, cz + 74];
    const seg = 12;
    const at = (/** @type {number} */ a, /** @type {number} */ r, /** @type {number} */ y) => [x + Math.cos(a) * r, y, z + Math.sin(a) * r];
    const drum = y0 + 9;
    const ring = y0 + 12.5;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2;
      const a1 = ((i + 1) / seg) * Math.PI * 2;
      const shade = 0.75 + 0.25 * Math.abs(Math.cos(a0 + 0.6));
      quad(at(a0, 9, y0), at(a1, 9, y0), at(a1, 9, drum), at(a0, 9, drum), dim(hazed(0x2a3030, x, z), shade));
      tri(at(a0, 9, drum), at(a1, 9, drum), [x, drum + 1.2, z], hazed(0x1c2122, x, z));
      quad(at(a0, 10, ring - 0.7), at(a1, 10, ring - 0.7), at(a1, 10, ring), at(a0, 10, ring), hazed(0x1e2224, x, z));
      if (i % 2 === 0) { // a post: a thin flat upright, its face toward the place
        const [px, , pz] = at(a0, 10, 0);
        const [[tx, tz]] = toward(px, pz);
        quad([px - tx * 0.3, y0, pz - tz * 0.3], [px + tx * 0.3, y0, pz + tz * 0.3], [px + tx * 0.3, ring, pz + tz * 0.3], [px - tx * 0.3, ring, pz - tz * 0.3], hazed(0x1e2224, x, z));
      }
    }
  }
  // a second clock tower over the town, its lit face toward the place
  {
    const [x, z] = [cx - 62, cz + 100];
    const [t, n] = toward(x, z);
    const P = frame(x, z, t, n);
    const h = y0 + 16;
    walls(P, 2.2, 2.2, y0, h, hazed(mixHex(TOWN_WALL[0], TOWN_WALL[1], 0.8), x, z));
    for (const [p, q] of [[P(-2.4, 2.4, h), P(2.4, 2.4, h)], [P(2.4, 2.4, h), P(2.4, -2.4, h)], [P(2.4, -2.4, h), P(-2.4, -2.4, h)], [P(-2.4, -2.4, h), P(-2.4, 2.4, h)]]) {
      tri(p, q, P(0, 0, h + 4), hazed(TOWN_ROOF[1], x, z));
    }
    const f = h - 2.4;
    quad(P(-1.1, 2.25, f - 1.1), P(1.1, 2.25, f - 1.1), P(1.1, 2.25, f + 1.1), P(-1.1, 2.25, f + 1.1), TOWN_LIGHT.clock, TOWN_LIGHT.k * 0.8);
  }
  // the town's ground under it all, outside the place
  const g = 0x1c1a24;
  const R = 112;
  const K = TOWN_KEEP_OUT[0];
  const gy = y0 - 0.02;
  quad([cx - R, gy, cz - R], [cx + R, gy, cz - R], [cx + R, gy, K.z0], [cx - R, gy, K.z0], g);
  quad([cx - R, gy, K.z1], [cx + R, gy, K.z1], [cx + R, gy, cz + R], [cx - R, gy, cz + R], g);
  quad([cx - R, gy, K.z0], [K.x0, gy, K.z0], [K.x0, gy, K.z1], [cx - R, gy, K.z1], g);
  quad([K.x1, gy, K.z0], [cx + R, gy, K.z0], [cx + R, gy, K.z1], [K.x1, gy, K.z1], g);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeBoundingSphere();
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: true });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'roofsTownBand';
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.userData.noCast = true;
  mesh.userData.townBand = true;
  scene.add(mesh);
}

// --- the lamps' halo (round two, Task G; critique finding 12). The globes
// were flat white discs with nothing round them. One additive mesh: a soft
// warm quad HALO.size across on every lamp globe in the scene (the alley's and
// the three in the street), on the take-off glow's ringless texture
// (roofsparts.js markGlowMap), writing no depth, so the globe in front of its
// middle stays the bright part and the halo shows round it. Each quad turns to
// face the camera before it is drawn (onBeforeRender rewrites its 16 vertices;
// nothing is allocated): fixed crossed quads would show as bright streaks
// through the globe wherever one stands edge-on. Its bounds are set once to
// hold every globe and its quad, so it is drawn whenever one could show.
// Top-level, noCast, noMerge; never a lamp to render/ambient.js or dusk.js
// (no lampGlobeY on it).
// size and opacity: the critique's 0.9 m at 0.5 showed only a thin rim, the
// texture's tight falloff (FALLOFF 0.42 of its radius) being mostly inside the
// 0.44 m globe; at 1.6 m and 0.55 the glow reaches about 0.4 m past it.
const HALO = Object.freeze({ size: 1.6, color: 0xffb060, opacity: 0.55 });
const HALO_CORNERS = Object.freeze([-1, -1, 1, -1, 1, 1, -1, 1]); // (right, up) of each corner, counter-clockwise from the camera
export function drawLampHalos(/** @type {THREE.Scene} */ scene) {
  /** @type {THREE.Vector3[]} */ const globes = [];
  scene.traverse((o) => {
    if (!(o.userData?.lampGlobeY > 0)) return;
    const p = o.getWorldPosition(new THREE.Vector3());
    p.y += o.userData.lampGlobeY;
    globes.push(p);
  });
  if (!globes.length) return null;
  const n = globes.length;
  const pos = new Float32Array(n * 12);
  const uv = new Float32Array(n * 8);
  const index = [];
  for (let i = 0; i < n; i++) {
    uv.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8);
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  }
  const geo = new THREE.BufferGeometry();
  const attr = new THREE.BufferAttribute(pos, 3);
  geo.setAttribute('position', attr);
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(index);
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();
  const toCam = new THREE.Vector3();
  const half = HALO.size / 2;
  // each quad square to the line from its globe to the eye at (ex, ey, ez)
  const face = (/** @type {number} */ ex, /** @type {number} */ ey, /** @type {number} */ ez) => {
    for (let i = 0; i < n; i++) {
      const g = globes[i];
      toCam.set(ex - g.x, ey - g.y, ez - g.z);
      if (toCam.lengthSq() < 1e-8) toCam.set(0, 0, 1);
      toCam.normalize();
      right.set(toCam.z, 0, -toCam.x); // world up x toCam
      if (right.lengthSq() < 1e-8) right.set(1, 0, 0);
      right.normalize().multiplyScalar(half);
      up.crossVectors(toCam, right); // |up| = half
      for (let k = 0; k < 4; k++) {
        const sr = HALO_CORNERS[k * 2];
        const su = HALO_CORNERS[k * 2 + 1];
        const o = (i * 4 + k) * 3;
        pos[o] = g.x + sr * right.x + su * up.x;
        pos[o + 1] = g.y + sr * right.y + su * up.y;
        pos[o + 2] = g.z + sr * right.z + su * up.z;
      }
    }
    attr.needsUpdate = true;
  };
  face(globes[0].x, globes[0].y, globes[0].z + 1);
  geo.computeBoundingSphere();
  /** @type {THREE.Sphere} */ (geo.boundingSphere).radius += HALO.size; // whichever way the quads turn
  const mat = new THREE.MeshBasicMaterial({
    color: HALO.color, map: markGlowMap(), transparent: true, opacity: HALO.opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'roofsLampHalo';
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    const e = camera.matrixWorld.elements;
    face(e[12], e[13], e[14]);
  };
  mesh.renderOrder = 2;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.userData.noCast = true;
  mesh.userData.noMerge = true;
  mesh.userData.lampHalo = true;
  scene.add(mesh);
  return mesh;
}

// --- the sky glow (beauty pass, Task A; critique finding 1). render/sky.js's
// gradient is shared by every area and packs its whole change into the few
// degrees over the horizon, so a shot that sees more sky shows a flat slab and
// a seam, and the sunset has no glow. The Rooftops add their own: one open
// band at SKY_GLOW.r, behind the far town and well inside the camera's 300 m
// far plane, from under the horizon up to about 25 degrees, added onto the sky
// (AdditiveBlending, unfogged, writing no depth, so the town and the roofs
// hide it). It is built round the place's middle and, like the sky it
// brightens, moves with the camera across the ground (onBeforeRender sets its
// x and z to the camera's; nothing is allocated): from a spot near the edge
// of the place a fixed band would rise higher on the near side than the far
// one, and the card, taken from the alley's south end, showed it as a dome.
// Its vertex colours are the shape: faint at its foot, brightest over
// sky.js's seam (so the sky climbs smoothly past it) and black at its top,
// with a warm lobe
// toward the sun's azimuth (render/rig.js SUN_POSITION, the north-west) and a
// violet belt opposite. roofslife.js colours its material every frame, from
// userData.skyGlow.sunset to .dusk (linear RGB). Top-level, noCast, noMerge.
const SKY_GLOW = Object.freeze({
  r: 200,
  seg: 24,
  rings: Object.freeze([-2, 16, 40, 66, 93]), // y: under the horizon, ~2, ~9, ~16 and ~25 degrees up (from 8 m)
  // Task A: brightest over sky.js's seam (~5 degrees), so the sky rises smoothly past it.
  // Round two, Task E (critique finding 8): sky.js lifts its horizon toward white in a strip
  // a few degrees up (its haze stop), so from a high roof the sky fell again under the glow's
  // peak: a salmon line, not a glow. The band is now strongest at the horizon (its second
  // ring) and still strong above the seam (0.3, 0.55, 0.7, 0.4 before), so the sky climbs
  // over a wider span and does not fall again before the roofline.
  ringK: Object.freeze([0.9, 1.3, 0.8, 0.45, 0]),
  base: Object.freeze([0.42, 0.26, 0.34]), // rose, all round
  warm: Object.freeze([0.95, 0.5, 0.1]), // toward the sun
  belt: Object.freeze([0.14, 0.08, 0.3]), // violet, opposite
  // the material's colour at sunset: warm and strong (round two, Task E: redder and weaker than
  // 0.4, 0.29, 0.13, which with the stronger foot washed the horizon near white over the roofline)
  sunset: Object.freeze([0.22, 0.1, 0.045]),
  dusk: Object.freeze([0.13, 0.08, 0.085]), // and at dusk: rose and weaker (round two, Task E: less magenta than 0.14, 0.08, 0.11, now the band is strongest at the horizon)
});
export function drawSkyGlow(/** @type {THREE.Scene} */ scene) {
  const { r, seg, rings, ringK, base, warm, belt } = SKY_GLOW;
  const cx = (ROOFS_BOUNDS.minX + ROOFS_BOUNDS.maxX) / 2;
  const cz = (ROOFS_BOUNDS.minZ + ROOFS_BOUNDS.maxZ) / 2;
  const sn = Math.hypot(SUN_POSITION[0], SUN_POSITION[2]);
  const [sx, sz] = [SUN_POSITION[0] / sn, SUN_POSITION[2] / sn];
  const pos = [];
  const col = [];
  for (let j = 0; j < rings.length; j++) {
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const [ux, uz] = [Math.cos(a), Math.sin(a)];
      const s = 0.5 + 0.5 * (ux * sx + uz * sz); // 1 toward the sun, 0 away
      const w = s ** 2.5;
      const v = (1 - s) ** 3;
      pos.push(ux * r, rings[j], uz * r);
      for (let k = 0; k < 3; k++) col.push((base[k] + warm[k] * w + belt[k] * v) * ringK[j]);
    }
  }
  const index = [];
  for (let j = 0; j + 1 < rings.length; j++) {
    for (let i = 0; i < seg; i++) {
      const p = j * (seg + 1) + i;
      const q = p + seg + 1;
      index.push(p, p + 1, q + 1, p, q + 1, q);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(index);
  geo.computeBoundingSphere();
  const mat = new THREE.MeshBasicMaterial({
    vertexColors: true, side: THREE.DoubleSide, fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  mat.forceSinglePass = true; // one draw, not three's two for a transparent double-sided material
  mat.color.setRGB(.../** @type {[number, number, number]} */ (SKY_GLOW.sunset));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'roofsSkyGlow';
  mesh.position.set(cx, 0, cz);
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    const e = camera.matrixWorld.elements;
    mesh.position.x = e[12];
    mesh.position.z = e[14];
    mesh.updateMatrixWorld();
  };
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.userData.noCast = true;
  mesh.userData.noMerge = true;
  mesh.userData.skyGlow = { sunset: SKY_GLOW.sunset, dusk: SKY_GLOW.dusk };
  scene.add(mesh);
  return mesh;
}
