// HIMALAYAN TRAIL, THE MIDDLE DISTANCE (built once, into the kit's massif bucket: no new draw): green-brown shoulders rising from the box's edge to the mountains' feet on all four
// sides, their lower slopes cut into terraces (green ledges, brown risers), dark cone pines in loose stands on them, and three far roofs (plain houses with walls and a pitched
// roof, too far to reach, no people). All of it is outside the walk's bounds, so none of it needs a collider.
import * as THREE from 'three';
import * as P from './himalayantrailplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';

const TERRACE = 0x7f9454, RISER = 0x8a7056, SLOPE = 0x8e9262, HIGH = 0x8f8268, PINE = [0x2f4a32, 0x37553a, 0x2a4230];
const WALLS = 0xe6ddcc, ROOF = 0x6e4a3a;
const STEP = 1.7; // the terraces' rise

/** The four shoulders: a frame (origin on the box's edge, `ax` along it, `out` away from the walk), its length and depth, its top height. */
const SIDES = [
  { o: [0, -42], ax: [1, 0], out: [0, -1], len: 140, depth: 22, top: 15 },
  { o: [0, 42], ax: [-1, 0], out: [0, 1], len: 140, depth: 20, top: 10 },
  { o: [46, 0], ax: [0, 1], out: [1, 0], len: 96, depth: 20, top: 13 },
  { o: [-46, 0], ax: [0, -1], out: [-1, 0], len: 96, depth: 20, top: 13 },
];

/** A shoulder's height at (u along, v out): a rolling rise, its lower two thirds stepped into terraces. Returns [height, terraced?]. @param {number} si @param {number} u @param {number} v @returns {[number, boolean]} */
export function shoulderY(si, u, v) {
  const S = SIDES[si], t = Math.min(1, Math.max(0, v / S.depth));
  const roll = 0.62 + 0.24 * Math.sin(u * 0.07 + si * 1.7) + 0.14 * Math.sin(u * 0.19 + si);
  const raw = S.top * roll * t * t * (3 - 2 * t);
  const tier = raw < S.top * roll * 0.68;
  if (!tier) return [P.PIT - 0.6 + raw, false];
  const q = Math.floor(raw / STEP) * STEP;
  return [P.PIT - 0.6 + q + 0.18 * (raw - q), true];
}

/** One shoulder as flat-shaded, vertex-coloured triangles: ledges green, risers brown, the untilled tops olive and dun. @param {number} si */
function shoulder(si) {
  const S = SIDES[si], NU = 30, NV = 11;
  /** @type {number[]} */ const pos = [];
  /** @type {boolean[]} */ const tiered = [];
  const pt = (/** @type {number} */ i, /** @type {number} */ j) => {
    const u = -S.len / 2 + (i / NU) * S.len, v = (j / NV) * S.depth + 0.6 * (hash01(i, j, 500 + si) - 0.5) * (j ? 1 : 0);
    const [y, tier] = shoulderY(si, u, v);
    return { p: [S.o[0] + S.ax[0] * u + S.out[0] * v, y, S.o[1] + S.ax[1] * u + S.out[1] * v], tier };
  };
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
    const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1);
    for (const tri of [[a, b, c], [a, c, d]]) { pos.push(...tri.flatMap((q) => q.p)); tiered.push(tri.some((q) => q.tier)); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const n = g.attributes.normal, nTri = pos.length / 9;
  // face the triangles up (the frame's handedness differs per side)
  for (let f = 0; f < nTri; f++) if (n.getY(f * 3) < 0) {
    for (let k = 0; k < 3; k++) { const t = pos[f * 9 + 3 + k]; pos[f * 9 + 3 + k] = pos[f * 9 + 6 + k]; pos[f * 9 + 6 + k] = t; }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  K.paint(g, 0xffffff);
  const col = g.attributes.color, c = new THREE.Color();
  for (let f = 0; f < nTri; f++) {
    const up = g.attributes.normal.getY(f * 3), h = hash01(f, si, 510) - 0.5;
    c.setHex(tiered[f] ? (up > 0.9 ? TERRACE : RISER) : up > 0.8 ? SLOPE : HIGH).offsetHSL(0.012 * h, 0, 0.06 * h);
    for (let k = 0; k < 3; k++) col.setXYZ(f * 3 + k, c.r, c.g, c.b);
  }
  return g;
}

/** A pine: two stacked open cones, dark, standing on the shoulder. @param {number} x @param {number} y @param {number} z @param {number} s @param {number} salt */
function pine(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, x, y, z, s, salt) {
  const hex = PINE[salt % 3];
  kit.put('massif', M.paint, K.paint(K.place(new THREE.ConeGeometry(1.0 * s, 2.6 * s, 6, 1, true), x, y + 1.6 * s, z, { yaw: salt }), hex, hash01(salt, 1, 520) - 0.5));
  kit.put('massif', M.paint, K.paint(K.place(new THREE.ConeGeometry(0.7 * s, 2.0 * s, 6, 1, true), x, y + 2.9 * s, z, { yaw: salt + 0.5 }), hex, hash01(salt, 2, 520) - 0.5));
}

/** A far house: lime-washed walls and a dark pitched roof, set on a terrace ledge. @param {number} x @param {number} y @param {number} z @param {number} yaw */
function farHouse(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, x, y, z, yaw) {
  kit.put('massif', M.paint, K.paint(K.place(new THREE.BoxGeometry(3.2, 2.0, 2.4), x, y + 0.9, z, { yaw }), WALLS, 0.1));
  const roof = new THREE.CylinderGeometry(1.75, 1.75, 3.6, 3, 1, false, Math.PI / 2); // a three-sided prism, one edge on +x; laid down, that edge is the ridge
  kit.put('massif', M.paint, K.paint(K.place(roof, x, y + 2.3, z, { sx: 0.55, roll: Math.PI / 2, yaw }), ROOF, 0));
}

/** The middle distance, into the kit. */
export function drawShoulders(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  SIDES.forEach((S, si) => {
    kit.put('massif', M.paint, shoulder(si));
    for (let i = 0; i < 10; i++) { // stands of pines along each shoulder, thicker on the upper slopes
      const u = -S.len / 2 + 6 + hash01(i, si, 530) * (S.len - 12), v = S.depth * (0.35 + 0.6 * hash01(i, si, 531));
      for (let k = 0; k < 3; k++) {
        const uu = u + 2.4 * (hash01(i, k, 532 + si) - 0.5) * 2, vv = Math.min(S.depth - 0.5, v + 1.8 * k * hash01(i, k, 533));
        const x = S.o[0] + S.ax[0] * uu + S.out[0] * vv, z = S.o[1] + S.ax[1] * uu + S.out[1] * vv;
        pine(kit, M, x, shoulderY(si, uu, vv)[0] - 0.2, z, 0.8 + 0.6 * hash01(i, k, 534), si * 100 + i * 3 + k);
      }
    }
  });
  /** @type {[number, number, number][]} */ const roofs = [[0, -22, 8], [3, 18, 9], [2, -10, 7]]; // [side, along, out]: two on the flanks, one across the gorge's north
  roofs.forEach(([si, u, v], i) => {
    const S = SIDES[si], x = S.o[0] + S.ax[0] * u + S.out[0] * v, z = S.o[1] + S.ax[1] * u + S.out[1] * v;
    farHouse(kit, M, x, shoulderY(si, u, v)[0], z, Math.atan2(S.out[0], S.out[1]) + 0.2 * i);
  });
}
