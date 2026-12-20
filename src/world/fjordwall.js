// Fjord Harbour: the rock walls, the three falls, the water and the far ridges. Plain boxes and sheets painted one colour each and merged by bucket (hollowkit.js). The numbers are
// fjordharbourplan.js's (EDGES, WATER, the falls); the only variation is hash01 of a piece's own place, so nothing here draws a random number.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import * as P from './fjordharbourplan.js';
import { hash01 } from './hashmath.js';
import { channelGeometry } from './fjordkit.js';

/** @typedef {ReturnType<typeof import('./fjordkit.js').fjordMaterials>} FjordMats */
const SPRAY = 0xe8eef2, SPRAY_BLUE = 0xc4dcec;

/** The water: the channel from the village's shore to the plunge pool, the cove's inlet, and a pale rim of shallows along the banks (flat, opaque, no reflections). */
export function drawWater(/** @type {K.Kit} */ kit, /** @type {FjordMats} */ M) {
  /** @type {number[][]} */ const edges = [];
  for (let z = P.WATER.toZ; z >= P.WATER.fromZ - 1e-9; z -= 2) edges.push([z, P.halfWidth(z)]);
  kit.put('water', M.paint, K.paint(channelGeometry(edges, 0.05), P.LOOK.water, 0), { noCast: true });
  /** @type {number[][]} */ const mid = [];
  for (let z = P.WATER.toZ; z >= P.WATER.fromZ - 1e-9; z -= 2) mid.push([z, Math.max(0.4, P.halfWidth(z) - 2.2)]);
  kit.put('water', M.paint, K.paint(channelGeometry(mid, 0.058), 0x2f5878, 0), { noCast: true }); // the deep middle, a shade darker
  const C = P.COVE_WATER;
  kit.put('water', M.paint, K.paint(K.place(new THREE.PlaneGeometry(C.maxX - C.minX, C.maxZ - C.minZ), (C.minX + C.maxX) / 2, 0.052, (C.minZ + C.maxZ) / 2, { pitch: -Math.PI / 2 }), 0x4a8aa6, 0), { noCast: true });
  // the sea beyond the drystone wall: a flat far card
  kit.put('water', M.paint, K.paint(K.place(new THREE.PlaneGeometry(420, 260), 0, 0.03, 70.6 + 130, { pitch: -Math.PI / 2 }), 0x2f5878, 0), { noCast: true });
}

/** One wall segment's height, 18 to 24 m (the plan's EDGES), by its own place. */
const wallH = (/** @type {number} */ x, /** @type {number} */ z) => P.EDGES.wallHeightMin + hash01(x, z, 61) * (P.EDGES.wallHeightMax - P.EDGES.wallHeightMin);

/** A rock mass: a dark foot, a body and a pale top, as three boxes (a column of the wall). `front` is the face's coordinate and `dir` the way the wall's body lies from it. */
function column(/** @type {K.Kit} */ kit, /** @type {FjordMats} */ M, /** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ w, /** @type {number} */ d, /** @type {number} */ h, /** @type {number} */ salt) {
  const tone = hash01(cx, cz, salt) - 0.5;
  const bands = [[0, 0.4, P.LOOK.rockShade], [0.4, 0.8, P.LOOK.rock], [0.8, 1, 0x8a92a0]];
  for (const [a, b, col] of bands) kit.put('wall', M.paint, K.paint(K.place(new THREE.BoxGeometry(w, h * (b - a), d), cx, h * (a + b) / 2, cz), col, tone * 1.4 + (a > 0 ? 0.2 : -0.2)), { noCast: true });
}

/** The walls: east and west (18 to 24 m, drawn from the walkable line outward), the head's wall behind the Great Fall, the drystone wall along the south, and the rock at the foot of each. */
export function drawWalls(/** @type {K.Kit} */ kit, /** @type {FjordMats} */ M) {
  const B = P.FJORDHARBOUR_BOUNDS;
  for (const s of [-1, 1]) {
    for (let z = B.minZ - 6; z <= B.maxZ + 6; z += 6) {
      const jut = (hash01(s, z, 62) - 0.5) * 2.4;
      column(kit, M, s * (B.maxX + 4.2 + jut / 2), z, 8.4 + jut, 6.4, wallH(s, z), 63);
      if (hash01(s, z, 64) > 0.5) kit.put('wall', M.paint, K.paint(K.place(new THREE.BoxGeometry(2.2, 3 + hash01(z, s, 65) * 4, 2.6), s * (B.maxX + 1.6), 1.6 + hash01(z, s, 66) * 2, z + 1, { yaw: hash01(z, s, 67) * 0.5 }), P.LOOK.rockShade, 0.3), { noCast: true }); // a broken block at the foot
    }
  }
  for (let x = B.minX - 6; x <= B.maxX + 6; x += 6) column(kit, M, x, B.minZ - 3.8, 6.4, 7, P.EDGES.wallHeightMax + hash01(x, 1, 68) * 3, 69); // the head
  // the drystone wall along the south, low enough to see over, and its capstones
  kit.put('wall', M.paint, K.paint(K.place(new THREE.BoxGeometry(B.maxX - B.minX + 8, 1, 0.7), 0, 0.5, B.maxZ + 0.55), 0x8d8f94, 0), { noCast: true });
  for (let x = B.minX; x < B.maxX; x += 2.5) kit.put('wall', M.paint, K.paint(K.place(new THREE.BoxGeometry(2.1, 0.22, 0.9), x + 1.2, 1.05, B.maxZ + 0.55), 0xa4a6aa, hash01(x, 2, 70) - 0.5), { noCast: true });
}

/** A fall: a sheet of stripes (alternate white and pale blue) hanging from `top` to the pool, `w` wide, on the plane through (x, z) facing `face` ('x+' or 'z+'), with the spray at its foot. */
export function fall(/** @type {K.Kit} */ kit, /** @type {FjordMats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ top, /** @type {'x+' | 'z+'} */ face) {
  const cols = Math.max(3, Math.round(w / 1.6)), cw = w / cols;
  for (let i = 0; i < cols; i++) {
    const t = -w / 2 + cw * (i + 0.5), h = top - Math.abs(i - (cols - 1) / 2) * 0.4;
    const g = new THREE.PlaneGeometry(cw * 1.04, h);
    kit.put('falls', M.falls, K.paint(K.place(g, face === 'z+' ? x + t : x, h / 2, face === 'z+' ? z : z + t, { yaw: face === 'x+' ? Math.PI / 2 : 0 }), i % 2 ? 0xffffff : SPRAY_BLUE, 0), { noCast: true });
  }
  for (let i = 0; i < 3; i++) { // spray: soft plates at the foot, leaning out over the pool
    const ox = face === 'x+' ? 1.4 + i * 0.9 : (i - 1) * 1.6, oz = face === 'z+' ? 1.4 + i * 0.9 : (i - 1) * 1.6;
    kit.put('mist', M.mist, K.paint(K.place(new THREE.CircleGeometry(Math.min(w * 0.45, 3.4) + i * 0.9, 10), x + ox, 1.6 + i * 1.3, z + oz, { sy: 0.8 }), SPRAY, 0), { noCast: true });
  }
}

/** The three falls the plan names: the Great Fall at the head (z -63 is its pool's mouth; the sheet hangs on the head's wall), Curtain Fall across the niche's mouth, Thread Fall down the east bluff. */
export function drawFalls(/** @type {K.Kit} */ kit, /** @type {FjordMats} */ M) {
  const B = P.FJORDHARBOUR_BOUNDS;
  fall(kit, M, 0, B.minZ - 0.15, P.GREAT_FALL.wide, P.EDGES.wallHeightMax, 'z+');
  fall(kit, M, P.NICHE.frontX + 0.5, P.CURTAIN_FALL.z, P.CURTAIN_FALL.wide, 12, 'x+'); // spans z -27 to -21: the sheet the shelf path goes behind
  fall(kit, M, P.BLUFF.faceX - 0.4, P.THREAD_FALL.z, 1.6, P.BLUFF.h, 'x+');
}

/** Two flat blue ridge layers beyond the head, drawn in their own haze (no fog), and one low blue layer far out over the sea to the south. */
export function drawRidges(/** @type {K.Kit} */ kit, /** @type {FjordMats} */ M) {
  for (const [z, col, base, amp, salt] of [[-110, 0x4a5f8c, 20, 26, 71], [-150, 0x3a4d7c, 28, 34, 72]]) {
    const shape = new THREE.Shape();
    shape.moveTo(-190, -4);
    for (let i = 0; i <= 24; i++) shape.lineTo(-190 + i * 15.8, base + hash01(i, salt, 73) * amp * (0.4 + 0.6 * Math.sin((i / 24) * Math.PI)));
    shape.lineTo(190, -4);
    kit.put('far', M.far, K.paint(K.place(new THREE.ShapeGeometry(shape), 0, 0, z), col, 0), { noCast: true });
  }
}
