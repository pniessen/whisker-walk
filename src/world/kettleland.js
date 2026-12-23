// GEYSER BASIN: THE LAND AROUND IT (kettlestageb.js calls drawLand). Everything here stands OUTSIDE the walkable bounds (the dark pine edge, the dead silver trunks,
// the white and rust terraces on the east slope, the green and blue hills behind) or lies flat on the ground inside (the orange runoff channels; the rim grass is real tufts in kettlelife.js, planted where rimGrassOk says),
// so nothing here is solid and the plan's colliders are unchanged. Merged into the stage's two buckets (no new draw). No random number: the jitter is hash01 of each piece's place.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as P from './kettleplan.js';

/** @typedef {import('./kettledraw.js').Kit} Kit */
/** @typedef {ReturnType<typeof K.hollowMaterials>} Mats */

const PINE = [0x2f4a33, 0x36553a, 0x29402e], TRUNK = 0x5a4232, SILVER = 0xc9c6bd;
const SINTER = 0xf3efe2, RUSTY = 0xc0643a, ORANGE = 0xe0893a, AMBER = 0xd9a441;

/** How far (x, z) lies outside the walkable box, in metres (0 inside it). */
export function outside(/** @type {number} */ x, /** @type {number} */ z) {
  const B = P.KETTLE_BOUNDS;
  return Math.max(B.minX - x, x - B.maxX, B.minZ - z, z - B.maxZ, 0);
}

/** One pine: a short trunk and three stacked cones, painted dark green. */
function pine(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ salt) {
  const hex = PINE[Math.floor(hash01(x, z, salt) * PINE.length)];
  kit.put('b', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.16 * s, 0.22 * s, 1.6 * s, 5, 1, true), x, 0.8 * s, z), TRUNK, 0));
  for (let i = 0; i < 3; i++) {
    const r = (1.5 - i * 0.38) * s, h = (2.4 - i * 0.35) * s;
    kit.put('b', M.paint, K.paint(K.place(new THREE.ConeGeometry(r, h, 7, 1, true), x, (1.3 + i * 1.35) * s + h / 2, z, { yaw: hash01(x, z, salt + i) * 3 }), hex, (hash01(z, x, i) - 0.5) * 0.12));
  }
}

/** One dead tree: a pale silver trunk, leaning a little, with one or two bare branches. */
function deadTrunk(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s) {
  const lean = (hash01(x, z, 31) - 0.5) * 0.25, yaw = hash01(x, z, 32) * 6.28;
  kit.put('b', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.07 * s, 0.16 * s, 4.2 * s, 5), x, 2.1 * s, z, { yaw, roll: lean }), SILVER, 0.05));
  kit.put('b', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.03 * s, 0.07 * s, 1.4 * s, 4), x + 0.35 * s, 2.9 * s, z, { yaw, roll: -0.9 }), SILVER, 0.05));
  if (hash01(x, z, 33) > 0.5) kit.put('b', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.03 * s, 0.06 * s, 1.1 * s, 4), x - 0.3 * s, 2.3 * s, z, { yaw: yaw + 1.2, roll: 0.8 }), SILVER, 0.05));
}

/** The pine edge: a band of dark pines all round the basin, from just outside the bounds back to the hills, with dead silver trunks along its inner side. */
export function drawPines(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const B = P.KETTLE_BOUNDS;
  let n = 0;
  for (let x = B.minX - 26; x <= B.maxX + 26; x += 4.2) {
    for (let z = B.minZ - 26; z <= B.maxZ + 26; z += 4.2) {
      const jx = x + (hash01(x, z, 1) - 0.5) * 3.4, jz = z + (hash01(x, z, 2) - 0.5) * 3.4, out = outside(jx, jz);
      if (out < 3 || out > 25) continue;
      if (jx > B.maxX && jz > -30 && jz < 6) continue; // the terraces' slope east of the deck stays open: the view from the deck and the spur
      const keep = out < 8 ? 0.55 : 0.8; // thinner at the front, so the dead trunks and the meadow show between
      if (hash01(jx, jz, 3) > keep) continue;
      if (out < 7 && hash01(jx, jz, 4) < 0.22) { deadTrunk(kit, M, jx, jz, 0.9 + hash01(jx, jz, 5) * 0.4); n++; continue; }
      pine(kit, M, jx, jz, 1.1 + hash01(jx, jz, 6) * 0.9 + Math.min(out, 20) * 0.03, 7);
      n++;
    }
  }
  return n;
}

/** The hills behind: two rings of low, wide mounds past the pines, green near and blue-grey far, sunk so their feet hide the ground's edge. */
export function drawHills(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const rings = [{ r: 88, n: 16, size: 26, hex: 0x5d7a4c, squash: 0.32 }, { r: 130, n: 14, size: 44, hex: 0x8fa3b2, squash: 0.36 }];
  for (const g of rings) {
    for (let i = 0; i < g.n; i++) {
      const a = (i / g.n) * Math.PI * 2 + hash01(i, g.r, 8) * 0.2, k = g.size * (0.8 + hash01(i, g.r, 9) * 0.5);
      const x = Math.cos(a) * g.r * 1.05, z = Math.sin(a) * g.r * 0.95;
      kit.put('b', M.paint, K.paint(K.place(new THREE.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), x, -2, z, { sx: k, sy: k * g.squash, sz: k * 0.8, yaw: a }), g.hex, (hash01(i, g.r, 10) - 0.5) * 0.14), { noCast: true });
    }
  }
}

/** The mineral terraces on the slope east of the deck: stepped white sinter ledges, each lip stained rust and orange, rising away from the basin. */
export function drawTerraces(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const B = P.KETTLE_BOUNDS;
  for (let i = 0; i < 7; i++) {
    const x = B.maxX + 6 + i * 3.4, y = 0.35 + i * 0.9, w = 3.6, d = 30 - i * 1.6, z = -12 + Math.sin(i * 1.3) * 2;
    kit.put('b', M.paint, K.paint(K.place(new THREE.BoxGeometry(w, y * 2, d), x, 0, z), SINTER, 0.03));
    kit.put('f', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.5, 0.25, d + 0.1), x - w / 2 + 0.2, y - 0.05, z), i % 2 ? RUSTY : ORANGE, 0.04), { noCast: true });
    kit.put('f', M.paint, K.paint(K.place(new THREE.PlaneGeometry(w - 0.8, d - 1.2), x + 0.3, y + 0.02, z, { pitch: -Math.PI / 2 }), 0x8ccfd0, 0), { noCast: true }); // a thin sheet of warm water on each step
    for (let k = 0; k < 4; k++) kit.put('f', M.paint, K.paint(K.place(new THREE.PlaneGeometry(0.7, y * 1.6), x - w / 2 - 0.02, y * 0.2, z - d / 2 + 3 + k * (d - 6) / 3, { yaw: -Math.PI / 2 }), RUSTY, 0.05), { noCast: true }); // rust streaks down the face
  }
}

/** Flat paint inside the basin: orange and amber runoff channels winding from the pools, and green grass at the rims. Nothing here is taller than 0.06 m. */
export function drawRunoff(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const flows = /** @type {[number, number, number, number][]} */ ([[0, -16, 18, 8], [13, -18, 40, -4], [2, -28, 24, -40], [28, -36, 44, -20], [-26, 18, -6, 34]]);
  flows.forEach(([ax, az, bx, bz], f) => {
    for (let t = 0; t < 1; t += 0.08) {
      const x = ax + (bx - ax) * t + Math.sin(t * 9 + f) * 1.6, z = az + (bz - az) * t + Math.cos(t * 7 + f) * 1.6;
      if (P.pathGap(x, z) < 1.4) continue;
      const yaw = Math.atan2(bz - az, bx - ax), w = 1.4 + (1 - t) * 1.2;
      kit.put('f', M.paint, K.paint(K.place(new THREE.CircleGeometry(1, 9), x, 0.012, z, { sx: w * 1.5, sy: w * 0.7, pitch: -Math.PI / 2, roll: -yaw }), t < 0.45 ? ORANGE : t < 0.75 ? AMBER : RUSTY, 0.06), { noCast: true });
    }
  });
}

/** Where the rim grass grows (kettlelife.js plants real tufts there): a wavy band inside the bounds, never on a board or close to a pool. */
export function rimGrassOk(/** @type {number} */ x, /** @type {number} */ z) {
  const B = P.KETTLE_BOUNDS, edge = Math.min(x - B.minX, B.maxX - x, z - B.minZ, B.maxZ - z);
  if (edge < 0.3 || edge > 8 + Math.sin(x * 0.31 + z * 0.19) * 3 || P.pathGap(x, z) < 1) return false;
  return !P.POOLS.some((p) => Math.hypot(x - p.x, z - p.z) < p.keep + 2);
}

/** Little hot puddles across the open floor, so the basin between the boards is not empty sand: flat rings, blue in the middle, then yellow, orange and rust. */
export function drawPuddles(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const B = P.KETTLE_BOUNDS, rings = /** @type {[number, number][]} */ ([[1, RUSTY], [0.78, ORANGE], [0.56, AMBER], [0.36, 0x3f8fb8]]);
  let made = 0;
  for (let i = 0; i < 90 && made < 16; i++) {
    const x = B.minX + 10 + hash01(i, 3, 21) * (B.maxX - B.minX - 20), z = B.minZ + 10 + hash01(i, 5, 22) * (B.maxZ - B.minZ - 20), r = 1.1 + hash01(i, 7, 23) * 1.4;
    if (P.pathGap(x, z) < r + 1.5 || P.POOLS.some((p) => Math.hypot(x - p.x, z - p.z) < p.keep + r + 2)) continue;
    made++;
    rings.forEach(([k, hex], j) => kit.put('f', M.paint, K.paint(K.place(new THREE.CircleGeometry(r * k, 12), x, 0.016 + j * 0.004, z, { sy: 0.8 + hash01(i, 9, 24) * 0.3, pitch: -Math.PI / 2 }), hex, 0.05), { noCast: true }));
  }
  return made;
}

/** All of it. */
export function drawLand(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  drawHills(kit, M);
  drawTerraces(kit, M);
  drawRunoff(kit, M);
  drawPuddles(kit, M);
  return drawPines(kit, M);
}
