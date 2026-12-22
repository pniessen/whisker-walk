// THE ZINC QUAYS: THE FIRST VIEW (a beauty pass). What a child sees on arrival: the little paved square, the house beside it, the boxes on the river wall. Flat, laid-on detail in ONE merged mesh (one draw call,
// no light, no collider, no texture, no words, no clock): the square gets a kerb of set stones, a round of radial stones and a cobbled runner that leads the path in from the spawn; the house's west wall gets
// three tall windows with sage shutters and window boxes of red and pink geraniums, a plinth, a cornice, a drainpipe and a round attic window; the river wall's face gets courses of cut stone; each box gets two
// brass straps. Seeded by hash01 only; same every build. Reduced motion changes nothing (nothing moves). LOW keeps the core (the square, the window frames) and drops the flowers and the stone courses; LITE draws none.
// Part of the lazy stage (parisstageb.js wraps the life slot with it); nothing here runs at start-up.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as K from './hollowkit.js';
import * as P from './parisplan.js';
import { litMaterial } from '../render/materials.js';
import { airLevel } from './parisair.js';

const QY = P.LEVELS.quayY;
const FLAT = QY + 0.056; // a hair above the square's own disc (top at QY + 0.05)
const WALL_X = P.MANSARD.x - P.MANSARD.w / 2; // the house's west face
const SHUTTER = 0x6f8f7a, GLASS = 0x8494a0, FRAME = 0xeee4cc, CREAM = 0xe3d3ae;
export const WINDOW_ZS = Object.freeze([26.6, 30, 33.4]); // along the west face
export const FLAG_PITCH = 1.8;

/** @typedef {{ x: number, y: number, z: number }} V3 */

/** One flat piece: a rectangle `w` x `d` lying on the ground at height `y` (tinted by `jit`, -1..1). */
function flat(/** @type {THREE.BufferGeometry[]} */ out, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ d, /** @type {number} */ y, /** @type {number} */ hex, jit = 0, yaw = 0) {
  out.push(K.paint(K.place(new THREE.PlaneGeometry(w, d), x, y, z, { pitch: -Math.PI / 2, yaw }), hex, jit));
}
/** A flat wedge of a ring (an annulus piece) from angle a0 to a1 round (cx, cz), between radii r0 and r1. */
function wedge(/** @type {THREE.BufferGeometry[]} */ out, /** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ a0, /** @type {number} */ a1, /** @type {number} */ y, /** @type {number} */ hex, /** @type {number} */ jit) {
  const pts = [[a0, r0], [a0, r1], [a1, r1], [a1, r0]].map(([a, r]) => [cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
  const pos = [pts[0], pts[2], pts[1], pts[0], pts[3], pts[2]].flatMap(([x, z]) => [x, y, z]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: 6 }, () => [0, 1, 0]).flat(), 3));
  out.push(K.paint(g, hex, jit));
}
/** A rectangle on the house's west wall (faces -x), centre (z, y), `w` along z and `h` tall, `off` out from the wall. */
function onWall(/** @type {THREE.BufferGeometry[]} */ out, /** @type {number} */ z, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ off, /** @type {number} */ hex, jit = 0) {
  out.push(K.paint(K.place(new THREE.PlaneGeometry(w, h), WALL_X - off, y, z, { yaw: -Math.PI / 2 }), hex, jit));
}
const solid = (/** @type {THREE.BufferGeometry[]} */ out, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ hex, jit = 0) => out.push(K.paint(K.place(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z), hex, jit));

/** The square: a kerb of set stones, a round of radial stones, flagstones, and a cobbled runner from the spawn to the quay's path. */
export function squarePieces() {
  /** @type {THREE.BufferGeometry[]} */ const out = [];
  const S = P.SQUARE, cx = S.x, cz = S.z;
  for (let i = 0; i < 56; i++) { const a = (i / 56) * Math.PI * 2; wedge(out, cx, cz, 7.4, 8.02, a, a + (Math.PI * 2) / 56 - 0.012, FLAT, 0xc6b28c, hash01(i, 3, 11) * 1.2 - 0.6); } // the kerb: the square's own stone, a tenth darker (never grey)
  for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; wedge(out, cx, cz, 3.5, 4.3, a, a + (Math.PI * 2) / 36 - 0.02, FLAT + 0.002, 0xcdbb95, hash01(i, 5, 11) * 1.2 - 0.6); } // the round
  for (let iz = -4; iz <= 4; iz++) for (let ix = -4; ix <= 4; ix++) { // flagstones, clear of the runner, the round and the kerb
    const x = cx + ix * FLAG_PITCH, z = cz + iz * FLAG_PITCH, far = Math.hypot(x - cx, z - cz) + FLAG_PITCH * 0.71;
    if (Math.abs(x - cx) < 2.5 || far > 7.4 || Math.hypot(x - cx, z - cz) - FLAG_PITCH * 0.71 < 4.3) continue;
    flat(out, x, z, FLAG_PITCH - 0.07, FLAG_PITCH - 0.07, FLAT, 0xd3c19c, hash01(ix, iz, 13) * 1.0 - 0.5);
  }
  flat(out, 0, 25.7, 3.1, 15.4, FLAT + 0.004, 0xc9b588); // the runner's bedding: the joints between its cobbles
  for (let row = 0; row < 23; row++) for (let c = -1; c <= 1; c++) flat(out, c * 0.99, 18.3 + row * 0.66 + 0.33, 0.93, 0.6, FLAT + 0.008, 0xddc189, hash01(row, c, 17) * 1.2 - 0.6);
  return out;
}

/** One window on the west wall at z: dark glass in a pale frame, sage shutters, a sill and a window box of geraniums (the flowers only when `rich`). */
export function windowPieces(/** @type {number} */ z, /** @type {boolean} */ rich) {
  /** @type {THREE.BufferGeometry[]} */ const out = [];
  const y = QY + 1.62;
  onWall(out, z, y, 1.16, 1.7, 0.012, FRAME);
  onWall(out, z, y + 0.1, 0.9, 1.4, 0.02, GLASS);
  onWall(out, z, y + 0.1, 0.05, 1.4, 0.026, FRAME); // the mullion
  for (const s of [-1, 1]) { onWall(out, z + s * 0.78, y, 0.4, 1.66, 0.03, SHUTTER, s * 0.25); onWall(out, z + s * 0.78, y, 0.3, 1.5, 0.036, SHUTTER, -0.9); }
  solid(out, WALL_X - 0.09, y - 0.95, z, 0.18, 0.07, 1.3, FRAME); // the sill
  solid(out, WALL_X - 0.12, y - 0.88, z, 0.2, 0.26, 1.15, 0x7a5a3a); // the window box
  if (rich) {
    for (let i = 0; i < 3; i++) out.push(K.paint(K.place(new THREE.IcosahedronGeometry(1, 0), WALL_X - 0.17, y - 0.62 + 0.04, z + (i - 1) * 0.36, { sx: 0.17, sy: 0.12, sz: 0.2, yaw: i }), 0x4f7a3f, i - 1));
    for (let i = 0; i < 6; i++) out.push(K.paint(K.place(new THREE.IcosahedronGeometry(1, 0), WALL_X - 0.15 - hash01(z, i, 3) * 0.06, y - 0.5 + hash01(z, i, 4) * 0.07, z + (i - 2.5) * 0.19, { sx: 0.07, sy: 0.065, sz: 0.07 }), i % 2 ? 0xe58a9a : 0xcf4a45, hash01(z, i, 5) - 0.5));
  }
  return out;
}

/** The house's wall: a plinth, a cornice, a drainpipe, and the round attic window in the gable. */
export function housePieces() {
  /** @type {THREE.BufferGeometry[]} */ const out = [];
  const M = P.MANSARD, z0 = M.z - M.d / 2, z1 = M.z + M.d / 2, top = QY + P.ZINC_ROOF.terraceY;
  solid(out, WALL_X - 0.04, QY, M.z, 0.08, 0.5, M.d, 0xbfae8c); // the plinth
  solid(out, WALL_X - 0.07, top - 0.22, M.z, 0.14, 0.22, M.d + 0.1, 0xeadfc4); // the cornice
  out.push(K.paint(K.place(new THREE.CylinderGeometry(0.05, 0.05, top - QY - 0.2, 6), WALL_X - 0.08, QY + (top - QY - 0.2) / 2, z1 - 0.5), P.LOOK.zinc, 0)); // the drainpipe
  void z0; // (the north face has its own windows: parisstageb.js facade)
  const gz = 30.85, gy = QY + 4.0; // the gable's round window: the zinc end is a triangle from (27.1, 4.6) to (35.6, 4.6) up to (30.85, 6.9)
  out.push(K.paint(K.place(new THREE.RingGeometry(0.4, 0.55, 14), WALL_X - 0.115, gy, gz, { yaw: -Math.PI / 2 }), FRAME, 0));
  out.push(K.paint(K.place(new THREE.CircleGeometry(0.4, 14), WALL_X - 0.12, gy, gz, { yaw: -Math.PI / 2 }), GLASS, 0));
  return out;
}

/** Courses of cut stone on the river wall's face (the side the quay looks down on): a block each 1.3 m, the rows offset, the mortar the wall's own colour between. */
export function wallPieces() {
  /** @type {THREE.BufferGeometry[]} */ const out = [];
  const zf = P.PARAPET.z + 0.352, bw = 1.3;
  for (let c = 0; c < 3; c++) for (let x = -36 + (c % 2 ? bw / 2 : 0); x < P.PARAPET.gap[0] - 0.6 - bw; x += bw) {
    out.push(K.paint(K.place(new THREE.PlaneGeometry(bw - 0.05, 0.27), x + bw / 2, 0.15 + c * 0.3, zf), 0x9d927c, hash01(x, c, 19) * 1.6 - 0.8));
  }
  return out;
}

/** Two brass straps across each box's face (the face she sees from the towpath). */
export function strapPieces() {
  /** @type {THREE.BufferGeometry[]} */ const out = [];
  for (const o of P.BOXES) for (const s of [-1, 1]) out.push(K.paint(K.place(new THREE.PlaneGeometry(0.1, 0.78), o.x + s * 0.62, P.SHELF.h + 0.39, o.z + 0.433), 0xb58f3e, 0));
  return out;
}

/** The pieces for a level: 'high' all, 'low' the core (square, window frames, house), 'lite' none. */
export function firstViewPieces(/** @type {string} */ level) {
  if (level === 'lite') return [];
  const rich = level === 'high';
  return [...squarePieces(), ...WINDOW_ZS.flatMap((z) => windowPieces(z, rich)), ...housePieces(), ...(rich ? [...wallPieces(), ...strapPieces()] : [])];
}

/** Adds the first view to the place's life: ONE merged mesh into the scene (none on LITE). Returns the same life, grown. */
/** @template {{ dispose: () => void }} T */
export function addFirstView(/** @type {T} */ life, /** @type {{ scene?: THREE.Scene, tier?: Parameters<typeof airLevel>[0] }} */ ctx) {
  const scene = ctx?.scene, level = airLevel(ctx?.tier);
  const state = { level, triangles: 0 };
  /** @type {THREE.Mesh | null} */ let mesh = null;
  if (scene && level !== 'lite') {
    const kit = K.createKit('paris');
    const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.92 });
    mat.polygonOffset = true; mat.polygonOffsetFactor = -2; mat.polygonOffsetUnits = -2; // laid on a surface, never fighting it
    for (const g of firstViewPieces(level)) kit.put('first-view', mat, g, { noCast: true });
    mesh = kit.meshes()[0];
    state.triangles = mesh.geometry.attributes.position.count / 3;
    mesh.userData.noCast = true;
    scene.add(mesh);
  }
  const dispose = life.dispose;
  return Object.assign(life, {
    first: state,
    dispose() { if (mesh) { scene?.remove(mesh); mesh.geometry.dispose(); /** @type {THREE.Material} */ (mesh.material).dispose(); mesh = null; } dispose(); },
  });
}
