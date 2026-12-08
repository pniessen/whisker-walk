// What the Market story draws: its things, the stalls' wants, the boat, the basket, the boards and the balcony. Each is one
// mesh with colours on its corners (one draw), few sides everywhere. Every difference that matters is made big: red against
// black, long and short at least three times apart.
import * as THREE from 'three';

const RED = 0xd8261c, BLACK = 0x161412, WOOD = 0x9a6b3c, PALE = 0xd2a86a, DARK = 0x5a3d24, WHITE = 0xf6f2e8, CREAM = 0xf4e6b8;
const GREEN = 0x3f9a46, BLUE = 0x2f6fd0, PINK = 0xe8508c, YELLOW = 0xf2c53d, BRASS = 0xe8b23a, TERRA = 0xc0662f, IRON = 0x3a3a42, BROWN = 0xa8703a;

const _c = new THREE.Color();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3(1, 1, 1);
// one shape: coloured, turned, moved
function shape(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  _c.setHex(color);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g.applyMatrix4(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s));
}
/** @param {number} w @param {number} h @param {number} d @param {number} c @param {number} [x] @param {number} [y] @param {number} [z] @param {number} [rx] @param {number} [ry] @param {number} [rz] */
const box = (w, h, d, c, x, y, z, rx, ry, rz) => shape(new THREE.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz);
/** @param {number} top @param {number} bottom @param {number} h @param {number} c @param {number} [x] @param {number} [y] @param {number} [z] @param {number} [rx] @param {number} [ry] @param {number} [rz] @param {number} [sides] */
const cyl = (top, bottom, h, c, x, y, z, rx, ry, rz, sides = 8) => shape(new THREE.CylinderGeometry(top, bottom, h, sides), c, x, y, z, rx, ry, rz);
/** @param {number} r @param {number} c @param {number} x @param {number} y @param {number} z @param {number} [wide] @param {number} [high] */
const ball = (r, c, x, y, z, wide = 7, high = 5) => shape(new THREE.SphereGeometry(r, wide, high), c, x, y, z);
/** @param {number} r @param {number} tube @param {number} c @param {number} [x] @param {number} [y] @param {number} [z] @param {number} [rx] @param {number} [ry] @param {number} [rz] @param {number} [round] */
const ring = (r, tube, c, x, y, z, rx, ry, rz, round = 10) => shape(new THREE.TorusGeometry(r, tube, 4, round), c, x, y, z, rx, ry, rz);
// a flat three-cornered piece standing in x-y, seen from both sides
function pennant(/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ color, x = 0, y = 0, z = 0) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, w, h / 2, 0, 0, h, 0, 0, 0, 0, 0, h, 0, w, h / 2, 0], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2));
  g.computeVertexNormals();
  g.setIndex([0, 1, 2, 3, 4, 5]);
  return shape(g, color, x, y, z);
}
/** @param {number} r @param {number} c @param {number} x @param {number} y @param {number} z @param {number} [sides] */
const disc = (r, c, x, y, z, sides = 10) => cyl(r, r, 0.012, c, x, y, z, Math.PI / 2, 0, 0, sides); // facing +z

// The shapes, one after another in one geometry (all are indexed, with these four attributes). Done here, not with three's
// BufferGeometryUtils: a story importing that splits the start-up scripts into many more files (+9 kB).
const SIZES = { position: 3, normal: 3, uv: 2, color: 3 };
function join(/** @type {THREE.BufferGeometry[]} */ shapes) {
  const g = new THREE.BufferGeometry();
  for (const [name, size] of Object.entries(SIZES)) {
    const out = new Float32Array(shapes.reduce((n, s) => n + s.attributes[name].count * size, 0));
    let at = 0;
    for (const s of shapes) { out.set(s.attributes[name].array, at); at += s.attributes[name].count * size; }
    g.setAttribute(name, new THREE.BufferAttribute(out, size));
  }
  const index = [];
  let base = 0;
  for (const s of shapes) {
    for (const i of /** @type {THREE.BufferAttribute} */ (s.index).array) index.push(base + i);
    base += s.attributes.position.count;
    s.dispose();
  }
  g.setIndex(index);
  return g;
}

/** One mesh of these shapes. */
export function mesh(/** @type {string} */ name, /** @type {THREE.BufferGeometry[]} */ shapes) {
  const g = join(shapes);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
  m.name = `marketStory:${name}`;
  m.castShadow = false;
  m.userData.noCast = true;
  return m;
}

// ---- Her mouth's things (origin where she holds them; long ones lie across). ----
const keyShapes = (/** @type {'square' | 'triangle'} */ end, /** @type {number} */ size) => {
  const len = size * 2.2;
  const tip = end === 'square' ? box(size, size, 0.022, BRASS, len / 2 + size / 2, 0, 0)
    : cyl(size * 0.7, size * 0.7, 0.022, BRASS, len / 2 + size / 3, 0, 0, Math.PI / 2, Math.PI, 0, 3);
  return [ring(size * 0.55, size * 0.16, BRASS, -len / 2 - size * 0.4, 0, 0), cyl(0.012, 0.012, len, BRASS, 0, 0, 0, 0, 0, Math.PI / 2, 6), tip];
};
// the keys' ends, as the picture of them shows them too (view.js)
export const KEY_ENDS = Object.freeze({
  keyright: Object.freeze({ end: 'square', big: 1 }),
  keybig: Object.freeze({ end: 'square', big: 2 }),
  keyother: Object.freeze({ end: 'triangle', big: 1 }),
});
const KEY_SIZE = 0.065;

const ITEM = {
  button: () => [cyl(0.14, 0.14, 0.05, RED, 0, 0, 0, 0, 0, 0, 14), ring(0.115, 0.018, 0x9c1610, 0, 0.027, 0, Math.PI / 2, 0, 0, 14), ...[-1, 1].map((s) => cyl(0.02, 0.02, 0.012, BLACK, s * 0.036, 0.028, 0, 0, 0, 0, 5))],
  ribbon: () => [box(0.2, 0.014, 0.05, PINK, 0, 0, 0), box(0.08, 0.014, 0.035, PINK, 0.03, 0, 0.04, 0, 0.7, 0), ball(0.028, 0xc03a70, -0.02, 0.008, 0)],
  posy: () => [...[-1, 0, 1].map((i) => cyl(0.008, 0.008, 0.14, GREEN, i * 0.02, 0, 0, 0, 0, Math.PI / 2 + i * 0.3, 5)), ball(0.04, PINK, 0.1, 0.04, 0), ball(0.04, YELLOW, 0.11, -0.005, 0.02), ball(0.04, WHITE, 0.1, -0.035, -0.02), ring(0.018, 0.007, PINK, -0.04, 0, 0, 0, Math.PI / 2, 0, 6)],
  string: () => [cyl(0.013, 0.013, 0.9, CREAM, 0, 0, 0, 0, 0, Math.PI / 2, 5), ...[-1, 1].map((s) => cyl(0.013, 0.013, 0.3, CREAM, s * 0.4, 0, 0.12, Math.PI / 2, s * 0.5, 0, 5)), ring(0.07, 0.013, CREAM, 0, 0, 0.05, Math.PI / 2, 0, 0)],
  mint: () => [cyl(0.075, 0.055, 0.11, TERRA, 0, 0, 0), ...[[0, 0.1, 0], [0.045, 0.085, 0.02], [-0.045, 0.085, -0.01], [0.01, 0.13, -0.03], [-0.02, 0.12, 0.04]].map(([x, y, z]) => ball(0.038, GREEN, x, y, z, 6, 4))],
  keyright: () => keyShapes('square', KEY_SIZE),
  keybig: () => keyShapes('square', KEY_SIZE * 2),
  keyother: () => keyShapes('triangle', KEY_SIZE),
  flag: () => [cyl(0.01, 0.01, 0.34, DARK, 0, 0.1, 0, 0, 0, 0, 5), pennant(0.2, 0.13, RED, 0, 0.14, 0)],
  wedge: () => [cyl(0.095, 0.095, 0.24, PALE, 0, 0, 0, 0, 0, Math.PI / 2, 3)],
  slat: () => [box(0.28, 0.022, 0.075, PALE, 0, 0, 0)],
  jug: () => [cyl(0.075, 0.095, 0.15, BLUE, 0, 0, 0, 0, 0, 0, 10), cyl(0.065, 0.05, 0.07, BLUE, 0, 0.11, 0), ring(0.055, 0.015, BLUE, 0.11, 0.02, 0, 0, 0, 0, 8), ring(0.065, 0.01, WHITE, 0, 0.145, 0, Math.PI / 2, 0, 0)],
  brush: () => [box(0.17, 0.035, 0.06, WOOD, 0, 0.02, 0), box(0.15, 0.05, 0.05, BLACK, 0, -0.022, 0)],
  broom: () => [cyl(0.016, 0.016, 0.95, WOOD, -0.1, 0, 0, 0, 0, Math.PI / 2, 6), box(0.1, 0.07, 0.2, DARK, 0.42, 0, 0), box(0.14, 0.045, 0.26, YELLOW, 0.53, 0, 0)],
};
export const itemMesh = (/** @type {string} */ id) => mesh(id, ITEM[/** @type {keyof typeof ITEM} */ (id)]());

// ---- The wants, each on a shelf on its counter's front (origin the shelf's top, +z out from the counter). ----
const NIGHT = 0x232a3c; // a plain backing, so a want reads against a busy counter
const shelf = (/** @type {number} */ w, tall = 0, back = NIGHT) => [box(w, 0.03, 0.2, WOOD, 0, -0.015, 0), ...[-1, 1].map((s) => box(0.03, 0.12, 0.03, DARK, s * (w / 2 - 0.04), -0.08, -0.07, 0.7, 0, 0)),
  ...(tall ? [box(w, tall, 0.012, back, 0, tall / 2, -0.093)] : [])];
const doll = (/** @type {boolean} */ whole) => [
  ...shelf(0.36, 0.36), box(0.13, 0.13, 0.07, BLUE, 0, 0.07, 0), ...[-1, 1].map((s) => cyl(0.02, 0.02, 0.11, 0xf0c9a0, s * 0.09, 0.08, 0, 0, 0, s * 0.9, 5)),
  ball(0.1, 0xf0c9a0, 0, 0.23, 0, 10, 7), ...[-1, 1].map((s) => ball(0.045, 0xc8662a, s * 0.095, 0.27, -0.02)),
  disc(0.032, RED, -0.04, 0.245, 0.1),
  ...(whole ? [disc(0.032, RED, 0.04, 0.245, 0.1)] : [ring(0.026, 0.004, 0x8a5a48, 0.04, 0.245, 0.098, 0, 0, 0, 8), box(0.04, 0.006, 0.006, 0x8a5a48, 0.04, 0.245, 0.101, 0, 0, 0.7)]),
  box(0.05, 0.01, 0.008, 0x9c2a24, 0, 0.19, 0.098),
];
const bunch = (/** @type {boolean} */ whole) => [
  ...shelf(0.4, 0.25),
  ...[-2, -1, 0, 1, 2].flatMap((i) => {
    const lean = whole ? i * 0.1 : i * 0.62;
    const x = -Math.sin(lean) * 0.16, y = Math.cos(lean) * 0.16;
    return [cyl(0.007, 0.007, 0.17, GREEN, x / 2, y / 2 + 0.005, 0, 0, 0, lean, 5), ball(0.036, [PINK, YELLOW, WHITE][(i + 2) % 3], x, y + (whole || !i ? 0.01 : -0.03), 0.01)];
  }),
  ...(whole ? [ring(0.028, 0.013, PINK, 0, 0.05, 0, Math.PI / 2, 0, 0, 8)] : [box(0.07, 0.008, 0.05, PINK, 0.09, 0.006, 0.05, 0, 0.5, 0)]),
];
const vase = (/** @type {boolean} */ whole) => [
  ...shelf(0.26, 0.3), cyl(0.045, 0.07, 0.12, BLUE, 0, 0.06, 0, 0, 0, 0, 10), cyl(0.06, 0.035, 0.05, BLUE, 0, 0.145, 0, 0, 0, 0, 10),
  ...(whole ? [ball(0.038, PINK, -0.03, 0.22, 0.01), ball(0.038, YELLOW, 0.035, 0.23, 0), ball(0.038, WHITE, 0, 0.26, -0.01)] : []),
];
const stand = (/** @type {boolean} */ whole) => [
  ...shelf(0.28, 0.3, CREAM), ...[0, 1, 2].map((i) => cyl(0.008, 0.008, 0.2, IRON, Math.sin(i * 2.1) * 0.06, 0.1, Math.cos(i * 2.1) * 0.06, 0, 0, 0, 5)), ring(0.085, 0.011, IRON, 0, 0.2, 0, Math.PI / 2, 0, 0, 12),
  ...(whole ? [cyl(0.07, 0.05, 0.1, TERRA, 0, 0.23, 0), ball(0.06, GREEN, 0, 0.32, 0)] : []),
];
const apron = (/** @type {boolean} */ whole) => [ // hangs below its own top edge, so it can flap about it
  box(0.46, 0.5, 0.012, NIGHT, 0, -0.17, -0.1),
  box(0.34, 0.38, 0.014, WHITE, 0, -0.19, 0), box(0.18, 0.1, 0.016, WHITE, 0, 0.04, 0), ...[-1, 1].map((s) => box(0.34, 0.02, 0.02, 0xb8b0a0, 0, s < 0 ? -0.37 : -0.005, 0.004)),
  disc(0.04, RED, -0.07, 0.045, 0.016),
  ...(whole ? [disc(0.04, RED, 0.07, 0.045, 0.016), box(0.3, 0.018, 0.022, 0xc8a46a, 0, -0.09, 0.006)] : [ring(0.012, 0.003, IRON, 0.07, 0.045, 0.012, 0, 0, 0, 6), box(0.004, 0.06, 0.004, IRON, 0.075, 0.015, 0.012, 0, 0, 0.5)]),
];
const tallPlant = (/** @type {boolean} */ whole) => [
  ...shelf(0.4, 0.3, CREAM), cyl(0.085, 0.065, 0.13, TERRA, 0, 0.065, 0),
  ...(whole
    ? [cyl(0.014, 0.014, 0.72, GREEN, 0, 0.47, 0, 0, 0, 0, 6), cyl(0.009, 0.009, 0.7, WOOD, 0.035, 0.46, 0, 0, 0, 0, 5), ring(0.03, 0.008, CREAM, 0.018, 0.55, 0, Math.PI / 2, 0, 0, 8),
      ...[0.35, 0.52, 0.68, 0.83].map((y, i) => ball(0.07, GREEN, (i % 2 ? 0.06 : -0.06), y, 0, 6, 4))]
    : [cyl(0.014, 0.014, 0.2, GREEN, -0.03, 0.22, 0.02, 0, 0, 0.35, 6), cyl(0.014, 0.014, 0.55, GREEN, -0.32, 0.27, 0.05, 0, 0, 1.75, 6),
      ...[[-0.2, 0.29], [-0.36, 0.2], [-0.5, 0.2], [-0.6, 0.13]].map(([x, y]) => ball(0.07, GREEN, x, y, 0.06, 6, 4))]),
];
const bear = () => [
  ...shelf(0.34, 0.34, CREAM), ball(0.095, BROWN, 0, 0.09, 0), ball(0.085, BROWN, 0, 0.23, 0, 9, 6), ...[-1, 1].map((s) => ball(0.035, BROWN, s * 0.065, 0.305, 0)),
  ball(0.035, CREAM, 0, 0.205, 0.075), ball(0.012, BLACK, 0, 0.215, 0.11, 5, 4),
  disc(0.027, BLACK, -0.037, 0.255, 0.082), ring(0.022, 0.004, DARK, 0.037, 0.255, 0.082, 0, 0, 0, 8),
];
const lunch = () => [
  ...shelf(0.5, 0.2), cyl(0.12, 0.11, 0.016, WHITE, -0.08, 0.01, 0, 0, 0, 0, 14), box(0.11, 0.06, 0.08, 0xd8a050, -0.11, 0.048, -0.01, 0, 0.4, 0),
  cyl(0.05, 0.05, 0.07, YELLOW, -0.02, 0.052, 0.04, 0, 0, 0, 3), // bread and a wedge of cheese
  cyl(0.055, 0.045, 0.1, WHITE, 0.15, 0.05, 0), ring(0.03, 0.009, WHITE, 0.215, 0.05, 0, 0, 0, 0, 8),
  cyl(0.046, 0.046, 0.004, IRON, 0.15, 0.101, 0), // an empty mug: nothing to drink
];
const CRUMBS = [[-0.2, 0.02], [-0.16, -0.05], [-0.12, 0.06], [-0.07, -0.02], [-0.02, 0.05], [0.02, -0.06], [0.07, 0.02], [0.11, -0.04], [0.16, 0.06], [0.2, -0.01], [-0.23, -0.04], [0.05, 0.08], [0.22, 0.05], [-0.04, -0.08]];
const crumbs = () => [
  ...shelf(0.5, 0.2), cyl(0.12, 0.11, 0.016, WHITE, -0.08, 0.01, 0, 0, 0, 0, 14),
  ...CRUMBS.map(([x, z], i) => box(0.026 + (i % 3) * 0.006, 0.022, 0.024, i % 2 ? 0xe8b45a : 0xfff0b0, x, 0.026, z, 0, i, 0)),
];
// the butcher's chopping block: one leg much too short (whole: the thick wedge under it)
const block = (/** @type {boolean} */ whole) => [
  box(0.38, 0.09, 0.17, PALE, 0, 0.235, 0), box(0.3, 0.01, 0.13, 0xb88a52, 0, 0.284, 0),
  ...[[-0.15, -0.06], [-0.15, 0.06], [0.15, -0.06]].map(([x, z]) => box(0.04, 0.19, 0.04, DARK, x, 0.095, z)),
  box(0.04, 0.07, 0.04, DARK, 0.15, 0.155, 0.06),
  ...(whole ? [cyl(0.075, 0.075, 0.1, PALE, 0.15, 0.038, 0.06, Math.PI / 2, 0, 0, 3)] : []),
  box(0.14, 0.012, 0.06, 0xc8ccd2, -0.05, 0.296, 0), box(0.07, 0.022, 0.03, DARK, 0.055, 0.3, 0),
];
const keyboard = () => [box(0.86, 0.62, 0.03, 0x2b2420, 0, -0.14, -0.06), box(0.86, 0.035, 0.07, WOOD, 0, 0.17, -0.04)]; // dark, so the keys' shapes stand out
const WANT = { toys: doll, flowers: bunch, vase, stand, apron, plants: tallPlant, bear, lunch, crumbs, block, keyboard };
/** @typedef {keyof typeof WANT} WantKind */
export const wantMesh = (/** @type {WantKind} */ kind, whole = false) => mesh(`want:${kind}${whole ? ':whole' : ''}`, WANT[kind](whole));
export const blockShelf = () => mesh('want:blockshelf', shelf(0.46, 0.33, CREAM));

// ---- The boy's boat (its keyhole in the side), the basket, the boards, the balcony. ----
export const boatMesh = () => mesh('boat', [
  box(0.5, 0.13, 0.22, RED, 0, 0.065, 0), cyl(0.11, 0.11, 0.13, RED, 0.25, 0.065, 0, 0, Math.PI / 2, 0, 3),
  box(0.44, 0.02, 0.18, PALE, 0, 0.14, 0), cyl(0.011, 0.011, 0.46, DARK, 0.02, 0.37, 0, 0, 0, 0, 5),
  pennant(0.22, 0.34, WHITE, 0.035, 0.2, 0),
  disc(0.05, BRASS, -0.08, 0.07, 0.115), box(0.03, 0.03, 0.006, BLACK, -0.08, 0.07, 0.124),
]);
export const boatKey = () => mesh('boatkey', [cyl(0.01, 0.01, 0.07, BRASS, -0.08, 0.07, 0.155, Math.PI / 2, 0, 0, 5), ring(0.035, 0.012, BRASS, -0.08, 0.07, 0.215, Math.PI / 2, 0, 0, 8)]);
export const mastFlag = () => mesh('mastflag', [pennant(0.17, 0.11, RED, 0.02, 0.5, 0), cyl(0.01, 0.01, 0.14, DARK, 0.02, 0.55, 0, 0, 0, 0, 5)]);
export const basketMesh = () => mesh('basket', [
  shape(new THREE.CylinderGeometry(0.34, 0.27, 0.2, 14, 1, true), 0xb98b4a, 0, 0.1, 0), shape(new THREE.CylinderGeometry(0.265, 0.33, 0.2, 14, 1, true).scale(-1, 1, 1), 0x8a6432, 0, 0.1, 0),
  cyl(0.27, 0.27, 0.02, 0x8a6432, 0, 0.012, 0, 0, 0, 0, 14), ring(0.34, 0.026, 0x8a5a2a, 0, 0.2, 0, Math.PI / 2, 0, 0, 16), ring(0.31, 0.015, 0x6a4420, 0, 0.1, 0, Math.PI / 2, 0, 0, 16),
  ball(0.05, 0x6a8ac0, -0.16, 0.05, -0.08), box(0.09, 0.03, 0.06, 0x9a4a8a, 0.13, 0.04, -0.12, 0, 0.6, 0),
]);

/** A board hung along its perches, its top at their height (world coordinates). */
export function boardMesh(/** @type {string} */ name, /** @type {{ x: number, z: number }} */ from, /** @type {number} */ fromY, /** @type {readonly { x: number, y: number, z: number }[]} */ perches) {
  const parts = [];
  let a = { x: from.x, y: fromY, z: from.z };
  for (const b of perches) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    const yaw = -Math.atan2(dz, dx), pitch = Math.atan2(dy, len);
    parts.push(box(Math.hypot(len, dy) + 0.06, 0.05, 0.38, PALE, (a.x + b.x) / 2, (a.y + b.y) / 2 - 0.03, (a.z + b.z) / 2, 0, yaw, pitch));
    parts.push(box(0.07, 0.04, 0.46, DARK, b.x, b.y - 0.065, b.z, 0, yaw, 0));
    a = b;
  }
  return mesh(name, parts);
}
// the board before it is up: leaning by its stall
export const leaningBoard = () => mesh('leaning', [box(0.36, 1.7, 0.05, PALE, 0, 0.82, -0.14, -0.32, 0, 0), ...[0.35, 1.3].map((y) => box(0.42, 0.05, 0.07, DARK, 0, y, 0.12 - y * 0.32, -0.32, 0, 0))]);

export function balconyMesh(/** @type {{ x: number, y: number, w: number, front: number, back: number }} */ b) {
  const depth = b.front - b.back, mid = (b.front + b.back) / 2;
  return mesh('balcony', [
    box(b.w, 0.1, depth, 0xcfc4ac, b.x, b.y - 0.05, mid),
    ...[-1, 1].map((s) => box(0.09, 0.09, depth * 0.9, DARK, b.x + s * (b.w / 2 - 0.2), b.y - 0.35, mid - 0.1, -0.35, 0, 0)),
    ...[-1, -0.5, 0.5, 1].map((s) => box(0.045, 0.3, 0.045, IRON, b.x + s * (b.w / 2 - 0.03), b.y + 0.15, b.front - 0.03)),
    ...[-1, 1].map((s) => box(0.05, 0.05, depth, IRON, b.x + s * (b.w / 2 - 0.03), b.y + 0.31, mid)),
  ]);
}
