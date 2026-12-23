// HIMALAYAN TRAIL, THE GROUND'S DRESSING (built once, into the kit's rock bucket: no new draw): stone steps on the climbing legs (the level ones have their flagstones in the paint), a low dry wall on
// the arrival shelf's rim and the village's south edge (both on walkable ground, so both give colliders), scree at the foot of every cliff, and rock groups in three sizes on the
// gorge floor. Nothing here stands in the water, on a path's middle or in a landmark's ring.
import * as THREE from 'three';
import * as P from './himalayantrailplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { FALL, SINK } from './himalayantrailbrook.js';
import { wallStones } from './himalayantrailfinds.js'; // where the low walls' stones stand (the finds' perches stand on their caps)

const G = P.HIMALAYANTRAIL_GROUND;
const SLAB = [0x8e8474, 0x7c7366, 0x988d7c], WALL = [0x8d8376, 0x9a9083, 0x7f776c], SCREE = [0xaaa398, 0x9d968c, 0xb6afa2, 0x8e887f];
const STEEP = 0.05; // a leg climbing faster than this gets steps, not flagstones

/** Low open floor, clear of the brook's whole course (fall to choke). @param {number} x @param {number} z @param {number} pad */
function pitFree(x, z, pad) {
  if (G.y(x, z) > P.PIT + 0.01 || P.inWater(x, z)) return false;
  if (x > P.STREAM.minX - 1.4 - pad && x < P.STREAM.maxX + 1.4 + pad && z > FALL.z - 1.2 - pad && z < SINK.z + 2.5 + pad) return false;
  return Math.hypot(x - SINK.x, z - SINK.z) > 3 + pad;
}

/** Steps on the climbing legs (the bridge's span is a deck and gets none). Each stands a few centimetres proud of the strip; the walk's floor is the strip's own. */
function drawSlabs(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  P.trailStrips().forEach((s, si) => {
    if (s.z0 === P.BRIDGE.z && s.z1 === P.BRIDGE.z && s.x0 >= P.BRIDGE.fromX && s.x1 <= P.BRIDGE.toX) return;
    const dx = s.x1 - s.x0, dz = s.z1 - s.z0, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len, slope = (s.y1 - s.y0) / len, yaw = Math.atan2(-dz, dx);
    if (Math.abs(slope) <= STEEP) return; // the level legs' flagstones are set into the ground's paint (himalayantrailgroundkit.js), not laid on it
    for (let t = 0.6, i = 0; t < len - 0.4; t += 1.15 * (0.85 + 0.3 * hash01(si, i, 401)), i++) {
      const h = hash01(si, i, 402), across = 0.18 * (h - 0.5);
      const x = s.x0 + ux * t - uz * across, z = s.z0 + uz * t + ux * across, y = s.y0 + slope * t;
      const geo = new THREE.BoxGeometry(0.36 + 0.14 * hash01(si, i, 403), 0.08, s.width * (0.45 + 0.25 * h));
      kit.put('rock', M.paint, K.paint(K.place(geo, x, y + 0.01, z, { yaw: yaw + 0.22 * (h - 0.5) }), SLAB[i % 3], h - 0.5));
    }
  });
}

/** The low walls: one course of rough blocks with a smaller cap on every other one, dry laid, no mortar. */
function drawWalls(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  [...wallStones(), ...teaWall()].forEach(([x, z, yaw], i) => {
    const h = hash01(i, 1, 411), y = G.y(x, z);
    kit.put('rock', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.58, 0.36 + 0.1 * h, 0.42), x, y + 0.17, z, { yaw: yaw + 0.15 * (h - 0.5), pitch: 0.05 * (h - 0.5) }), WALL[i % 3], h - 0.5));
    if (i % 2 === 0) kit.put('rock', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.4, 0.14, 0.34), x, y + 0.42 + 0.1 * h, z, { yaw: yaw + 0.3 * (h - 0.5) }), WALL[(i + 1) % 3], 0.5 - h));
  });
}

/** The cairns: one at every turn of the way, on the landing's outer rim (the side the way does not go), so the turn reads from up the leg. [x, z, y]. */
export function cairnSpots() {
  const strips = P.trailStrips();
  return P.landings().flatMap((d) => {
    const dirs = strips.flatMap((s) => (s.x0 === d.x && s.z0 === d.z ? [[s.x1 - s.x0, s.z1 - s.z0]] : s.x1 === d.x && s.z1 === d.z ? [[s.x0 - s.x1, s.z0 - s.z1]] : []));
    let ox = 0, oz = 0; for (const [dx, dz] of dirs) { const l = Math.hypot(dx, dz); ox -= dx / l; oz -= dz / l; }
    const l = Math.hypot(ox, oz); if (dirs.length !== 2 || l < 0.3 || d.y >= P.VILLAGE_FLAT.y - 0.1) return []; // (none on the level village: nothing drops there)
    const x = d.x + (ox / l) * (d.r - 0.45), z = d.z + (oz / l) * (d.r - 0.45);
    return P.pathGap(x, z) > 0.35 ? [/** @type {[number, number, number]} */ ([x, z, d.y])] : [];
  });
}
const QUARTZ = 0xe9e4d6; // the pale top stone that catches the light
/** Rim stones: a low ring of rough stones round each turn's landing wherever its edge is a drop, so the way that goes on is the only open one (play-test 2026-12-23: a newcomer walked off the bend's drop again and again). [x, z, y, yaw]. */
export function rimStones() {
  const cairns = cairnSpots();
  const ring = [...P.landings(), P.WEST_RIM_LANDING].flatMap((d) => { // (the west rim too: a newcomer stood on its far edge looking at the crag, out of Tufty's reach: play-test r2)
    const n = Math.round((2 * Math.PI * (d.r - 0.1)) / 0.7), out = /** @type {[number, number, number, number][]} */ ([]);
    for (let i = 0; i < n; i++) {
      const t = (i / n) * 2 * Math.PI, c = Math.cos(t), sn = Math.sin(t), x = d.x + c * (d.r - 0.1), z = d.z + sn * (d.r - 0.1); // on the very edge, so no strip is left outside them to be caught on
      if (G.y(d.x + c * (d.r + 0.6), d.z + sn * (d.r + 0.6)) > d.y - 1 || P.pathGap(x, z) <= 0.05 || cairns.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 0.45)) continue; // up to the trail's edge and close to the cairn: no lip a cat is caught on
      out.push([x, z, d.y, -t]);
    }
    return out;
  });
  return [...ring, ...neckEdges(ring, cairns)];
}

/** Rim stones down the filled necks' open sides (between the two landings' rings), 0.7 m apart, none on the trail or by a ring stone or a cairn. @param {[number, number, number, number][]} ring @param {[number, number, number][]} cairns */
function neckEdges(ring, cairns) {
  return P.neckFills().flatMap((k) => {
    const dx = k.x1 - k.x0, dz = k.z1 - k.z0, len = Math.hypot(dx, dz), nx = -dz / len, nz = dx / len, out = /** @type {[number, number, number, number][]} */ ([]);
    for (let t = 0.35; t < len; t += 0.7) for (const side of [-1, 1]) {
      const o = k.width / 2 - 0.1, x = k.x0 + (dx / len) * t + side * nx * o, z = k.z0 + (dz / len) * t + side * nz * o, y = G.y(x, z);
      if (G.y(x + side * nx * 0.7, z + side * nz * 0.7) > y - 1 || P.pathGap(x, z) <= 0.05 || [...ring, ...out].some(([sx, sz]) => Math.hypot(x - sx, z - sz) < 0.5) || cairns.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 0.45)) continue;
      out.push([x, z, y, Math.atan2(dz, dx)]);
    }
    return out;
  });
}

/** A short dry wall across the gap between the tea house's west side and the shelf's edge, just behind the stove, so a cat running for the stove stops at it, not round the back (play-test r2). [x, z, yaw]. */
export function teaWall() {
  const T = P.TEA_HOUSE, z = T.z + 0.7, x0 = P.VILLAGE_FLAT.x0 + 0.3, x1 = T.x - T.r - 0.1, n = Math.ceil((x1 - x0) / 0.5);
  return Array.from({ length: n + 1 }, (_, i) => /** @type {[number, number, number]} */ ([x0 + ((x1 - x0) * i) / n, z, 0]));
}

/** Colliders for the wall stones and the cairns (they stand on walkable ground). */
export function dressColliders() {
  return [...wallStones().map(([x, z]) => ({ x, z, r: 0.34 })), ...teaWall().map(([x, z]) => ({ x, z, r: 0.3 })), ...cairnSpots().map(([x, z]) => ({ x, z, r: 0.32 })), ...rimStones().map(([x, z]) => ({ x, z, r: 0.3 }))];
}

/** A cairn: a pointed pile of stone, and a pale quartz one on top. */
function drawCairns(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  cairnSpots().forEach(([x, z, y], i) => {
    const h = hash01(i, 0, 481); // (an open five-sided cone and a quartz tip: nine triangles, the area's triangle budget is tight)
    kit.put('rock', M.paint, K.paint(K.place(new THREE.ConeGeometry(0.32, 0.5, 5, 1, true), x, y + 0.25, z, { yaw: h * 6.28, roll: 0.06 * (h - 0.5) }), WALL[i % 3], h - 0.5));
    kit.put('rock', M.paint, K.paint(K.place(new THREE.TetrahedronGeometry(0.11, 0), x, y + 0.53, z, { yaw: i }), QUARTZ, 0.4));
  });
}

/** The rim stones: low rough stones, each a little different. */
function drawRim(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const st = rimStones();
  for (let i = 0; i < st.length; i++) { // (a low kerb, one squared block over two stones side by side: play-test r2 read the pointed stones as spikes)
    const [x, z, y] = st[i], nb = st[i + 1], two = !!nb && nb[2] === y && Math.hypot(nb[0] - x, nb[1] - z) < 0.9, h = hash01(i, 2, 491);
    const [ex, ez] = two ? [nb[0], nb[1]] : [x + Math.cos(st[i][3] + Math.PI / 2) * 0.1, z - Math.sin(st[i][3] + Math.PI / 2) * 0.1];
    kit.put('rock', M.paint, K.paint(K.place(kerb(Math.hypot(ex - x, ez - z) + 0.5), (x + ex) / 2, y + 0.06, (z + ez) / 2, { yaw: -Math.atan2(ez - z, ex - x) + 0.08 * (h - 0.5) }), WALL[i % 3], h - 0.5));
    if (two) i++;
  }
}
/** A kerb block: a low squared stone with no underside (ten triangles). @param {number} len */
function kerb(len) {
  const g = new THREE.BoxGeometry(len, 0.24, 0.34), ix = /** @type {THREE.BufferAttribute} */ (g.index);
  g.setIndex([...ix.array.slice(0, 18), ...ix.array.slice(24)]); g.clearGroups();
  return g;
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
  drawCairns(kit, M);
  drawRim(kit, M);
  drawScree(kit, M);
  drawRockGroups(kit, M, rock);
}
