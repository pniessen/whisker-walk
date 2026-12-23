// HIMALAYAN TRAIL, THE GROUND'S DRESSING (built once, into the kit's rock bucket: no new draw): worn flagstones on the level legs and stone steps on the climbing ones, a low dry wall on
// the arrival shelf's rim and the village's south edge (both on walkable ground, so both give colliders), scree at the foot of every cliff, and rock groups in three sizes on the
// gorge floor. Nothing here stands in the water, on a path's middle or in a landmark's ring.
import * as THREE from 'three';
import * as P from './himalayantrailplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { FALL, SINK } from './himalayantrailbrook.js';

const G = P.HIMALAYANTRAIL_GROUND;
const SLAB = [0xb6ab98, 0xa79c8a, 0xc2b8a4], WALL = [0x8d8376, 0x9a9083, 0x7f776c], SCREE = [0xaaa398, 0x9d968c, 0xb6afa2, 0x8e887f];
const STEEP = 0.05; // a leg climbing faster than this gets steps, not flagstones

/** Low open floor, clear of the brook's whole course (fall to choke). @param {number} x @param {number} z @param {number} pad */
function pitFree(x, z, pad) {
  if (G.y(x, z) > P.PIT + 0.01 || P.inWater(x, z)) return false;
  if (x > P.STREAM.minX - 1.4 - pad && x < P.STREAM.maxX + 1.4 + pad && z > FALL.z - 1.2 - pad && z < SINK.z + 2.5 + pad) return false;
  return Math.hypot(x - SINK.x, z - SINK.z) > 3 + pad;
}

/** Flagstones and steps along every leg's top (the bridge's span is a deck and gets none). Each sits flush or a few cm proud; the walk's floor is the strip's own. */
function drawSlabs(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  P.trailStrips().forEach((s, si) => {
    if (s.z0 === P.BRIDGE.z && s.z1 === P.BRIDGE.z && s.x0 >= P.BRIDGE.fromX && s.x1 <= P.BRIDGE.toX) return;
    const dx = s.x1 - s.x0, dz = s.z1 - s.z0, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len, slope = (s.y1 - s.y0) / len, yaw = Math.atan2(-dz, dx);
    const steep = Math.abs(slope) > STEEP, step = steep ? 1.15 : 1.5;
    for (let t = 0.6, i = 0; t < len - 0.4; t += step * (0.85 + 0.3 * hash01(si, i, 401)), i++) {
      const h = hash01(si, i, 402), across = steep ? 0.12 * (h - 0.5) : (i % 2 ? 0.32 : -0.28) + 0.2 * (h - 0.5);
      const x = s.x0 + ux * t - uz * across, z = s.z0 + uz * t + ux * across, y = s.y0 + slope * t;
      const geo = steep ? new THREE.BoxGeometry(0.46, 0.08, s.width * 0.7 + 0.2 * h) : new THREE.BoxGeometry(0.7 + 0.3 * h, 0.06, 0.5 + 0.22 * hash01(si, i, 403));
      kit.put('rock', M.paint, K.paint(K.place(geo, x, y + (steep ? 0.0 : -0.005), z, { yaw: yaw + 0.12 * (h - 0.5), roll: steep ? 0 : Math.atan(slope) }), SLAB[i % 3], h - 0.5));
    }
  });
}

/** The wall stones: [x, z, yaw] on the shelf's rim and the village's south edge, off every path. */
export function wallStones() {
  /** @type {[number, number, number][]} */ const out = [];
  const Sh = P.SHELF, R = Sh.r - 0.45;
  for (let a = 0; a < Math.PI * 2; a += 0.56 / R) {
    const x = Sh.x + R * Math.cos(a), z = Sh.z + R * Math.sin(a);
    if (P.pathGap(x, z) > 1.7 && Math.hypot(x - P.HIMALAYANTRAIL_SPAWN.x, z - P.HIMALAYANTRAIL_SPAWN.z) > 3.5) out.push([x, z, -a]);
  }
  const V = P.VILLAGE_FLAT, zs = V.z0 - V.width / 2 + 0.4;
  for (let x = V.x0 + 0.6; x < V.x1 - 0.3; x += 0.56) if (P.pathGap(x, zs) > 1.7 && P.propColliders().every((c) => Math.hypot(c.x - x, c.z - zs) > c.r + 0.9)) out.push([x, zs, 0]);
  return out;
}

/** The low walls: one course of rough blocks with a smaller cap on every other one, dry laid, no mortar. */
function drawWalls(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  wallStones().forEach(([x, z, yaw], i) => {
    const h = hash01(i, 1, 411), y = G.y(x, z);
    kit.put('rock', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.58, 0.36 + 0.1 * h, 0.42), x, y + 0.17, z, { yaw: yaw + 0.15 * (h - 0.5), pitch: 0.05 * (h - 0.5) }), WALL[i % 3], h - 0.5));
    if (i % 2 === 0) kit.put('rock', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.4, 0.14, 0.34), x, y + 0.42 + 0.1 * h, z, { yaw: yaw + 0.3 * (h - 0.5) }), WALL[(i + 1) % 3], 0.5 - h));
  });
}

/** Colliders for the wall stones (they stand on walkable ground). */
export function dressColliders() {
  return wallStones().map(([x, z]) => ({ x, z, r: 0.34 }));
}

/** A small scree stone: a squashed octahedron, half in the floor. @param {number} x @param {number} z @param {number} r @param {number} salt */
function scree(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, x, z, r, salt) {
  const h = hash01(x, z, salt);
  kit.put('rock', M.paint, K.paint(K.place(new THREE.OctahedronGeometry(r, 0), x, P.PIT + 0.25 * r, z, { sy: 0.55, yaw: h * 6.28, roll: 0.3 * (h - 0.5) }), SCREE[Math.floor(h * 4) % 4], h - 0.5));
}

/** Scree at the foot of every leg's walls, the shelf's and the village's cliffs: denser and bigger nearer the rock. */
function drawScree(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  /** @type {[number, number, number][]} */ const foot = []; // [x, z, outward offset scale]
  P.trailStrips().forEach((s, si) => {
    const dx = s.x1 - s.x0, dz = s.z1 - s.z0, len = Math.hypot(dx, dz), nx = -dz / len, nz = dx / len;
    for (let t = 0.5, i = 0; t < len; t += 1.4, i++) for (const side of [-1, 1]) {
      const o = s.width / 2 + 0.5 + 1.1 * hash01(si, i * 2 + side, 421);
      foot.push([s.x0 + (dx / len) * t + side * nx * o, s.z0 + (dz / len) * t + side * nz * o, o]);
    }
  });
  const Sh = P.SHELF;
  for (let a = 0; a < Math.PI * 2; a += 0.22) { const o = Sh.r + 0.5 + 1.2 * hash01(a, 1, 422); foot.push([Sh.x + o * Math.cos(a), Sh.z + o * Math.sin(a), o - Sh.r]); }
  const V = P.VILLAGE_FLAT;
  for (let x = V.x0; x < V.x1 + 4; x += 1.3) for (const zz of [V.z0 - V.width / 2 - 0.6, V.z0 + V.width / 2 + 0.6]) foot.push([x, zz - 0.8 * Math.sign(V.z0 - zz) * hash01(x, zz, 423), 0.6]);
  foot.forEach(([x, z, o], i) => {
    if (!pitFree(x, z, 0.2) || P.pathGap(x, z) < 1.3) return;
    scree(kit, M, x, z, 0.16 + 0.2 * hash01(i, 1, 424) * (o < 1.4 ? 1.4 : 0.8), 430 + i);
    if (hash01(i, 2, 424) < 0.6) scree(kit, M, x + 0.35 * (hash01(i, 3, 424) - 0.5), z + 0.35 * (hash01(i, 4, 424) - 0.5), 0.1 + 0.1 * hash01(i, 5, 424), 431 + i);
  });
}

/** Rock groups on the gorge floor: each one big boulder, two middling ones leaning on it and a spill of small stones. */
function drawRockGroups(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ base) {
  let made = 0;
  for (let i = 0; i < 200 && made < 10; i++) {
    const x = -40 + hash01(i, 1, 441) * 80, z = -34 + hash01(i, 2, 441) * 68, R = 1.1 + 0.8 * hash01(i, 3, 441);
    if (!pitFree(x, z, R) || P.pathGap(x, z) < 2.2 + R || (x > -2 && z > -14)) continue;
    made += 1;
    kit.put('rock', M.paint, K.paint(K.blob(x, P.PIT + 0.35 * R, z, R, 450 + i, { detail: 1, squash: 0.68 }), base, hash01(i, 4, 441) - 0.5));
    for (let j = 0; j < 2; j++) {
      const a = hash01(i, 5 + j, 441) * 6.28, r = 0.45 + 0.35 * hash01(i, 7 + j, 441), d = R * 0.9 + r * 0.6;
      kit.put('rock', M.paint, K.paint(K.blob(x + d * Math.cos(a), P.PIT + 0.3 * r, z + d * Math.sin(a), r, 460 + i * 2 + j, { detail: 0, squash: 0.7 }), base, hash01(i, 9 + j, 441) - 0.5));
    }
    for (let j = 0; j < 4; j++) {
      const a = hash01(i, 11 + j, 441) * 6.28, d = R + 0.5 + 0.9 * hash01(i, 15 + j, 441);
      scree(kit, M, x + d * Math.cos(a), z + d * Math.sin(a), 0.14 + 0.14 * hash01(i, 19 + j, 441), 470 + i * 4 + j);
    }
  }
}

/** The whole dressing, into the kit. `rock` is the place's rock colour (the groups match the cliffs). */
export function drawDress(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ rock) {
  drawSlabs(kit, M);
  drawWalls(kit, M);
  drawScree(kit, M);
  drawRockGroups(kit, M, rock);
}
