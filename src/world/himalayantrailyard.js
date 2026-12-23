// HIMALAYAN TRAIL, THE LIVED-IN EDGES (the third look round): the terrace tops lose their ruler edges to a broken line of rim stones, half over the drop, and the odd bigger stone that has
// rolled down to the rock's foot; low moss cushions sit on the rims and the gorge floor; the yard by the house gets clay pots at its door and wall, a stack of cut wood against the byre and two
// heaps of hay by it. All of it is drawn into the kit's existing buckets (no new draw). The alpine flowers and the low junipers are placed here and grown by the living green
// (himalayantrailgreen.js). Nothing stands on the walk's 2 m strips but the rim stones at their very edge; the tall yard things have colliders. Seeded; the same every time.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import * as P from './himalayantrailplan.js';
import { hash01 } from './hashmath.js';
import { trailInside } from './himalayantrailgroundkit.js';

const G = P.HIMALAYANTRAIL_GROUND;
const RIM = [0x8a8276, 0x9c9488, 0x7a736a, 0xa69e90], CUSHION = [0x6e8a4c, 0x5e7a44, 0x7a8e50], CLAY = [0x9a5c3e, 0x8c6448, 0xa46a46], HAY = [0xc8ac62, 0xbea05a];
const S = P.STREAM;
const offWater = (/** @type {number} */ x, /** @type {number} */ z) => x < S.minX - 1.2 || x > S.maxX + 1.2 || z < S.minZ - 1.2 || z > S.maxZ + 1.2;
const offBridge = (/** @type {{ x0: number, z0: number, x1: number, z1: number }} */ k) => !(k.z0 === P.BRIDGE.z && k.z1 === P.BRIDGE.z && k.x0 >= P.BRIDGE.fromX && k.x1 <= P.BRIDGE.toX);

/** Points along both edges of every strip, every `step` m, that lie on the rock's true outer rim (not inside a landing or the next strip), at `depth` m in from it. */
function rimPoints(/** @type {number} */ step, /** @type {number} */ depth, /** @type {number} */ salt) {
  const ins = trailInside();
  /** @type {{ x: number, z: number, nx: number, nz: number, h: number }[]} */ const out = [];
  P.trailStrips().filter(offBridge).forEach((k, si) => {
    const len = Math.hypot(k.x1 - k.x0, k.z1 - k.z0), ux = (k.x1 - k.x0) / len, uz = (k.z1 - k.z0) / len;
    for (const side of [-1, 1]) for (let t = 0.3, i = 0; t < len - 0.3; t += step * (0.7 + 0.6 * hash01(si, i, salt)), i++) {
      const nx = -uz * side, nz = ux * side, off = k.width / 2 - depth, x = k.x0 + ux * t + nx * off, z = k.z0 + uz * t + nz * off;
      if (Math.abs(ins(x, z) - depth) < 0.05) out.push({ x, z, nx, nz, h: hash01(si * 2 + side, i, salt + 1) });
    }
  });
  return out;
}

/** The rim stones: about every 0.7 m along the rims, about one place in three, each half over the drop. */
export function rimStones() {
  return rimPoints(0.7, 0.04, 501).filter((p) => p.h < 0.36).map((p, i) => ({ x: p.x, z: p.z, r: 0.07 + 0.09 * hash01(i, 1, 503), yaw: 6.28 * hash01(i, 2, 503) }));
}

/** Stones that rolled off the rims and lie on the gorge floor 0.6 to 2 m out from the rock's foot. */
export function fallenRocks() {
  const ins = trailInside();
  return rimPoints(2.6, 0.04, 511).filter((p) => p.h < 0.22).map((p, i) => {
    const out = 0.6 + 1.4 * hash01(i, 1, 513);
    return { x: p.x + p.nx * out, z: p.z + p.nz * out, r: 0.22 + 0.2 * hash01(i, 2, 513), yaw: 6.28 * hash01(i, 3, 513) };
  }).filter((k) => ins(k.x, k.z) < -0.4 - k.r && offWater(k.x, k.z));
}

/** Moss cushions: on the rims a hand's width in from the edge, and on the gorge floor near the rock. */
export function cushions() {
  const ins = trailInside();
  const top = rimPoints(2, 0.22, 521).filter((p) => p.h < 0.4).map((p, i) => ({ x: p.x, z: p.z, y: G.y(p.x, p.z), r: 0.1 + 0.08 * hash01(i, 1, 523) }));
  const low = rimPoints(3.6, 0.04, 525).filter((p) => p.h < 0.45).map((p, i) => { const o = 0.5 + 1.6 * hash01(i, 1, 527); return { x: p.x + p.nx * o, z: p.z + p.nz * o, y: P.PIT, r: 0.16 + 0.14 * hash01(i, 2, 527) }; })
    .filter((k) => ins(k.x, k.z) < -0.3 - k.r && offWater(k.x, k.z));
  return [...top, ...low];
}

/** Where the alpine flowers stand: in pairs on the rims (just off the worn middle, never past the edge) and on the gorge floor near the rock. Colours come from the green. */
export function alpineSpots() {
  const ins = trailInside();
  /** @type {{ x: number, z: number, y: number, yaw: number, scale: number, k: number }[]} */ const out = [];
  rimPoints(1.9, 0.3, 531).filter((p) => p.h < 0.4).forEach((p, i) => { for (let j = 0; j < 2; j++) { const a = hash01(i, j, 533) * 6.28, d = 0.08 + 0.12 * hash01(j, i, 533), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; out.push({ x, z, y: G.y(x, z), yaw: a, scale: 0.35 + 0.15 * hash01(i, j, 535), k: i + j }); } });
  rimPoints(3.4, 0.04, 537).filter((p) => p.h < 0.5).forEach((p, i) => { const o = 1 + 2 * hash01(i, 1, 539), x = p.x + p.nx * o, z = p.z + p.nz * o; if (ins(x, z) < -0.6 && offWater(x, z)) for (let j = 0; j < 3; j++) out.push({ x: x + 0.2 * Math.cos(j * 2.1), z: z + 0.2 * Math.sin(j * 2.1), y: P.PIT, yaw: j + i, scale: 0.45 + 0.2 * hash01(i, j, 541), k: i * 3 + j }); });
  return out;
}

/** Low junipers on the gorge floor, near the rock's foot. */
export function lowJunipers() {
  const ins = trailInside();
  return rimPoints(6, 0.04, 551).filter((p) => p.h < 0.5).map((p, i) => { const o = 1.4 + 1.6 * hash01(i, 1, 553); return { x: p.x + p.nx * o, z: p.z + p.nz * o, y: P.PIT, yaw: 6.28 * hash01(i, 2, 553), scale: 0.32 + 0.18 * hash01(i, 3, 553) }; })
    .filter((k) => ins(k.x, k.z) < -1 && offWater(k.x, k.z));
}

const T = P.TEA_HOUSE, Y = P.YAK_SHED;
/** The yard's things, with their footprints: pots by the tea house door and its east wall, the wood stacked against the byre's north wall, hay heaped on its east side. */
export const YARD = Object.freeze({
  pots: Object.freeze([[T.x - 1.3, T.z + 2.25], [T.x + 1.3, T.z + 2.3], [T.x + 2.25, T.z + 0.9], [T.x + 2.3, T.z + 0.45], [T.x + 2.25, T.z - 1.1]].map(([x, z]) => Object.freeze({ x, z }))),
  wood: Object.freeze({ x: Y.x, z: Y.z - Y.r - 0.32, len: 1.9 }),
  hay: Object.freeze([Object.freeze({ x: Y.x + Y.r + 0.75, z: Y.z - 0.6, r: 0.62 }), Object.freeze({ x: Y.x + Y.r + 0.55, z: Y.z + 0.55, r: 0.4 })]),
});

/** The yard's colliders: the wood stack as two rounds, the bigger hay heap, and each pot. */
export function yardColliders() {
  const W = YARD.wood;
  return [{ x: W.x - 0.5, z: W.z, r: 0.5 }, { x: W.x + 0.5, z: W.z, r: 0.5 }, { x: YARD.hay[0].x, z: YARD.hay[0].z, r: 0.55 }, ...YARD.pots.map((p) => ({ x: p.x, z: p.z, r: 0.22 }))];
}

function lump(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {string} */ key, /** @type {number[]} */ [x, y, z, r, sy, yaw], /** @type {number} */ hex, /** @type {number} */ jitter, detail = 0) {
  kit.put(key, M.paint, K.paint(K.place(new THREE.IcosahedronGeometry(r, detail), x, y, z, { sy, yaw }), hex, jitter));
}

/** Draws the rim stones, the fallen rocks, the moss cushions and the yard's pots, wood and hay into the kit. */
export function drawYard(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  rimStones().forEach((s, i) => kit.put('rock', M.paint, K.paint(K.place(new THREE.IcosahedronGeometry(s.r, 0), s.x, G.y(s.x, s.z) + s.r * 0.15, s.z, { sy: 0.55, yaw: s.yaw }), RIM[i % 4], hash01(i, 3, 505) - 0.5)));
  fallenRocks().forEach((s, i) => kit.put('rock', M.paint, K.paint(K.place(new THREE.IcosahedronGeometry(s.r, 0), s.x, P.PIT + s.r * 0.3, s.z, { sy: 0.7, yaw: s.yaw, roll: 0.3 * (hash01(i, 4, 515) - 0.5) }), RIM[(i + 1) % 4], hash01(i, 5, 515) - 0.5)));
  cushions().forEach((c, i) => lump(kit, M, 'rock', [c.x, c.y + c.r * 0.05, c.z, c.r, 0.42, i], CUSHION[i % 3], hash01(i, 6, 529) - 0.5));
  YARD.pots.forEach((p, i) => {
    const y = T.y, h = 0.26 + 0.08 * hash01(i, 1, 561);
    kit.put('wood', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.16, 0.11, h, 8), p.x, y + h / 2, p.z), CLAY[i % 3], hash01(i, 2, 561) - 0.5));
    lump(kit, M, 'wood', [p.x, y + h + 0.06, p.z, 0.17, 0.7, i], i % 2 ? 0x4e7a3a : 0x5a8240, 0.3); // a low herb in each
    if (i % 2 === 0) lump(kit, M, 'wood', [p.x + 0.05, y + h + 0.15, p.z + 0.04, 0.06, 1, i], 0xc84a3c, 0.2); // and a red flower on every other one
  });
  const W = YARD.wood;
  [5, 4, 3].forEach((n, row) => { for (let i = 0; i < n; i++) kit.put('wood', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 6), W.x + (i - (n - 1) / 2) * 0.38, T.y + 0.11 + row * 0.2, W.z, { pitch: Math.PI / 2, yaw: 0.06 * (hash01(i, row, 563) - 0.5) }), [0x8a6a4a, 0x9a7a58, 0x7c5e42][(i + row) % 3], hash01(i, row, 565) - 0.5)); }); // cut ends out
  YARD.hay.forEach((k, i) => lump(kit, M, 'light', [k.x, T.y + k.r * 0.18, k.z, k.r, 0.55, i * 1.3], HAY[i % 2], 0.4, i ? 0 : 1));
  for (let i = 0; i < 7; i++) { const a = hash01(i, 1, 567) * 6.28, d = 0.6 + 0.7 * hash01(i, 2, 567), k = YARD.hay[0]; kit.put('light', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.42, 0.015, 0.03), k.x + Math.cos(a) * d, T.y + 0.02, k.z + Math.sin(a) * d, { yaw: a * 1.7 }), HAY[i % 2], 0.3)); } // loose straw blown about
}
