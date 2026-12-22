// The Zinc Quays beauty pass: rock and bark. The TEXTURE of what stands there, in two merged meshes (bark, stone), under 2,500 triangles, no collider, no light, no motion (reduced motion is the same still frame).
//   Walls: the bakery and the mansard block, and the quay's retaining wall, the boxes' parapet and the garden wall, are faced in whole courses of cut stone: a damp, greenish plinth, rows of blocks of their own tone
//   with staggered joints, a cornice under the roof, sills and lintels at the windows. Zinc roofs: standing seams every 0.6 m, as real zinc is laid. Plane trees: the mottled bark that sheds in plates (cream, olive, grey,
//   dark scars) on every face of the trunk, and moss on the shaded north side at the foot. The booksellers' boxes: plank seams. Real plane trees and Paris stone: the only things here that are not made up.
// Seeded only (hash01), nothing new in the way: every piece sits ON an existing face (walls, roofs, trunks, boxes), so no new collider and nothing for the cat to stand in. Part of the lazy stage: parisstageb.js calls draw(scene)
// and the life hook calls thin() with the tier (LOW keeps about half, LITE none). No random number, no clock.
import * as THREE from 'three';
import * as P from './parisplan.js';
import * as K from './hollowkit.js';
import { parisMaterials } from './pariskit.js';
import { hash01 } from './hashmath.js';

export const RB = Object.freeze({ bark: 'paris-rb:bark', stone: 'paris-rb:stone' });

const QY = P.LEVELS.quayY;
const CREAM = 0xe3d3ae, ZINC = P.LOOK.zinc, STONE = 0xb7a98c, MOSS = 0x6f8548;
/** @typedef {{ ax: 'x' | 'z', c: number, n: 1 | -1, a0: number, a1: number }} Face */
/** @typedef {{ h: number, plinth: number, cornice: number, course: number, seg: [number, number], p: number, base: number, moss: number, sides: boolean, y0: number, first?: number }} Spec */

const tone = (/** @type {number} */ hex, /** @type {number} */ k) => new THREE.Color(hex).multiplyScalar(k).getHex();
const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
const keep = (/** @type {number} */ i, /** @type {number} */ level) => level >= 1 || (i % 2 === 0 && level > 0);

/** A slab with its outward side on +z: front and top always, the two ends when `sides` (the back and the underside sit inside the wall and are never drawn). */
function slabGeo(/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {boolean} */ sides) {
  const g = new THREE.BoxGeometry(w, h, d);
  const ia = Array.from(/** @type {THREE.BufferAttribute} */ (g.index).array);
  g.setIndex([...(sides ? ia.slice(0, 18) : ia.slice(12, 18)), ...ia.slice(24, 30)]); // px, nx, py, then pz
  return g;
}

/** A block on a wall face: along `u0..u1`, up `v0..v1`, standing `p` proud of the face and rooted 0.04 into it. */
function block(/** @type {K.Kit} */ kit, /** @type {ReturnType<typeof parisMaterials>} */ M, /** @type {Face} */ f, /** @type {number} */ u0, /** @type {number} */ u1, /** @type {number} */ v0, /** @type {number} */ v1, /** @type {number} */ p, /** @type {number} */ hex, /** @type {number} */ jit, sides = true) {
  const d = p + 0.04, cp = f.c + f.n * (p / 2 - 0.02), cu = (u0 + u1) / 2;
  const yaw = f.ax === 'x' ? (f.n > 0 ? 0 : Math.PI) : (f.n > 0 ? Math.PI / 2 : -Math.PI / 2);
  kit.put('stone', M.paint, K.paint(K.place(slabGeo(u1 - u0, v1 - v0, d, sides), f.ax === 'x' ? cu : cp, (v0 + v1) / 2, f.ax === 'x' ? cp : cu, { yaw }), hex, jit));
}

/** A dark joint on the wall's own plane, between two blocks of one course (a flat 0.06 m strip). */
function joint(/** @type {K.Kit} */ kit, /** @type {ReturnType<typeof parisMaterials>} */ M, /** @type {Face} */ f, /** @type {number} */ u, /** @type {number} */ v0, /** @type {number} */ v1, /** @type {number} */ hex) {
  const yaw = f.ax === 'x' ? (f.n > 0 ? 0 : Math.PI) : (f.n > 0 ? Math.PI / 2 : -Math.PI / 2);
  kit.put('stone', M.paint, K.paint(K.place(new THREE.PlaneGeometry(0.07, v1 - v0), f.ax === 'x' ? u : f.c + f.n * 0.014, (v0 + v1) / 2, f.ax === 'x' ? f.c + f.n * 0.014 : u, { yaw }), hex, 0));
}

/** One course of blocks across the whole face: widths in `seg`, a different start each course so the joints stagger. */
function course(/** @type {K.Kit} */ kit, /** @type {ReturnType<typeof parisMaterials>} */ M, /** @type {Face} */ f, /** @type {Spec} */ s, /** @type {number} */ v0, /** @type {number} */ v1, /** @type {number} */ k, /** @type {number} */ level, /** @type {number} */ base, /** @type {number} */ p, /** @type {number} */ spread) {
  const salt = Math.round(f.c * 7 + f.a0 * 3);
  let u = f.a0 - hash01(salt, k, 3) * s.seg[0] * 0.9;
  const gap = 0.05, wide = level >= 1 ? 1 : 1.5;
  for (let i = 0; u < f.a1 - 0.2; i++) {
    const w = (s.seg[0] + hash01(u * 3.1 + salt, k * 7, 4) * (s.seg[1] - s.seg[0])) * wide;
    const a = Math.max(u, f.a0), b = Math.min(u + w - gap, f.a1);
    if (b - a > 0.2) {
      block(kit, M, f, a, b, v0, v1, p, mix(base, hash01(salt + i, k, 5) < 0.3 ? 0x8d7f63 : 0xf6ecd0, 0.1 + 0.3 * hash01(salt + i, k, 6) * spread), (hash01(salt + i, k, 7) - 0.5) * 2.2 * spread, s.sides);
      if (level >= 1 && u + w - gap < f.a1 - 0.3) joint(kit, M, f, u + w - gap / 2, v0 + 0.02, v1 - 0.02, tone(base, 0.52));
    }
    u += w;
  }
}

/** A whole face in stone: damp plinth, courses, cornice. */
function faceStone(/** @type {K.Kit} */ kit, /** @type {ReturnType<typeof parisMaterials>} */ M, /** @type {Face} */ f, /** @type {Spec} */ s, /** @type {number} */ level) {
  const y0 = s.y0 - 0.02, top = s.y0 + s.h;
  const salt = Math.round(f.c * 5 + f.a0);
  { // the plinth: darker, damp, greener where the shade stays
    const pf = { ...f }, p2 = s.p + 0.03;
    let u = f.a0 - hash01(salt, 1, 3) * 1.5;
    for (let i = 0; u < f.a1 - 0.2; i++) {
      const w = (s.seg[0] + hash01(u + salt, 2, 4) * (s.seg[1] - s.seg[0])) * (level >= 1 ? 1.15 : 1.6);
      const a = Math.max(u, f.a0), b = Math.min(u + w - 0.05, f.a1);
      if (b - a > 0.2) block(kit, M, pf, a, b, y0, s.y0 + s.plinth, p2, mix(tone(s.base, 0.72), MOSS, s.moss * (0.25 + 0.6 * hash01(salt + i, 8, 9))), (hash01(salt + i, 3, 7) - 0.5) * 2, s.sides);
      u += w;
    }
  }
  const lo = s.y0 + s.plinth, hi = top - s.cornice;
  // `first`: a low first course (under 0.3 m), so the knee-high stone the cat can walk up to reads as litter-low, as test/solidprops.test.js wants
  const fst = s.first ?? 0, lo2 = lo + fst;
  let n = Math.max(1, Math.round((hi - lo2) / s.course));
  if (level < 1) n = Math.max(1, Math.round(n / 2));
  const ch = (hi - lo2) / n;
  if (fst > 0) course(kit, M, f, s, lo + 0.015, lo2 - 0.015, 9, level, s.base, s.p, 1);
  for (let k = 0; k < n; k++) course(kit, M, f, s, lo2 + k * ch + 0.015, lo2 + (k + 1) * ch - 0.015, k, level, s.base, s.p + (k % 2 ? 0.012 : 0), 1);
  if (s.cornice > 0) { // the cornice: a pale band that throws the first shadow under the roof
    let u = f.a0 - hash01(salt, 9, 3) * 2;
    for (let i = 0; u < f.a1 - 0.2; i++) {
      const w = (s.seg[0] + hash01(u + salt, 4, 4) * (s.seg[1] - s.seg[0])) * 1.3;
      const a = Math.max(u, f.a0), b = Math.min(u + w - 0.04, f.a1);
      if (b - a > 0.2) block(kit, M, f, a, b, top - s.cornice, top, 0.1, mix(s.base, 0xfff3d4, 0.4), (hash01(salt + i, 5, 7) - 0.5) * 1.4, true);
      u += w;
    }
  }
}

/** A window's sill: a pale stone shelf a hand deep, right under the shutters' feet. */
function sill(/** @type {K.Kit} */ kit, /** @type {ReturnType<typeof parisMaterials>} */ M, /** @type {Face} */ f, /** @type {number} */ cu, /** @type {number} */ yFoot, /** @type {number} */ w) {
  block(kit, M, f, cu - w / 2, cu + w / 2, yFoot - 0.1, yFoot + 0.02, 0.15, 0xf0e4c4, 0.4);
}

const FACES = {
  mansardN: () => ({ ax: /** @type {const} */ ('x'), c: P.MANSARD.z - P.MANSARD.d / 2, n: /** @type {const} */ (-1), a0: P.MANSARD.x - P.MANSARD.w / 2, a1: P.MANSARD.x + P.MANSARD.w / 2 }),
  mansardW: () => ({ ax: /** @type {const} */ ('z'), c: P.MANSARD.x - P.MANSARD.w / 2, n: /** @type {const} */ (-1), a0: P.MANSARD.z - P.MANSARD.d / 2, a1: P.MANSARD.z + P.MANSARD.d / 2 }),
  mansardE: () => ({ ax: /** @type {const} */ ('z'), c: P.MANSARD.x + P.MANSARD.w / 2, n: /** @type {const} */ (1), a0: P.MANSARD.z - P.MANSARD.d / 2, a1: P.MANSARD.z + P.MANSARD.d / 2 }),
  bakeryN: () => ({ ax: /** @type {const} */ ('x'), c: P.BAKERY.z - P.BAKERY.d / 2, n: /** @type {const} */ (-1), a0: P.BAKERY.x - P.BAKERY.w / 2, a1: P.BAKERY.x + P.BAKERY.w / 2 }),
  bakeryW: () => ({ ax: /** @type {const} */ ('z'), c: P.BAKERY.x - P.BAKERY.w / 2, n: /** @type {const} */ (-1), a0: P.BAKERY.z - P.BAKERY.d / 2, a1: P.BAKERY.z + P.BAKERY.d / 2 }),
  bakeryE: () => ({ ax: /** @type {const} */ ('z'), c: P.BAKERY.x + P.BAKERY.w / 2, n: /** @type {const} */ (1), a0: P.BAKERY.z - P.BAKERY.d / 2, a1: P.BAKERY.z + P.BAKERY.d / 2 }),
};

/** @param {K.Kit} kit @param {ReturnType<typeof parisMaterials>} M @param {number} level */
function drawBuildings(kit, M, level) {
  /** @type {Spec} */
  const mansard = { h: P.ZINC_ROOF.terraceY, plinth: 0.5, cornice: 0.16, course: 0.6, seg: [3.4, 5], p: 0.035, base: CREAM, moss: 0.3, sides: false, y0: QY };
  /** @type {Spec} */
  const bakery = { ...mansard, h: 3.6, seg: [3.2, 4.4] };
  faceStone(kit, M, FACES.mansardN(), mansard, level);
  faceStone(kit, M, FACES.mansardW(), mansard, level);
  faceStone(kit, M, FACES.mansardE(), mansard, level);
  faceStone(kit, M, FACES.bakeryN(), bakery, level);
  faceStone(kit, M, FACES.bakeryW(), bakery, level);
  faceStone(kit, M, FACES.bakeryE(), bakery, level);
  if (level < 1) return;
  const mN = FACES.mansardN(), n = 6, w = P.MANSARD.w - 1.6; // the windows (parisstageb.js facade): the shutters' feet are 1.35 m (mansard) and 1.55 m (bakery) above the floor
  for (let i = 0; i < n; i++) sill(kit, M, mN, P.MANSARD.x - w / 2 + ((i + 0.5) * w) / n, QY + 1.35, 2.0);
  for (const cx of [P.BAKERY.x + 2.3, P.BAKERY.x - 2.6]) sill(kit, M, FACES.bakeryN(), cx, QY + 1.55, 2.0);
}

/** @param {K.Kit} kit @param {ReturnType<typeof parisMaterials>} M @param {number} level */
function drawWalls(kit, M, level) {
  const Q = P.LEVELS, G = P.NORTH_WALL.gap;
  /** @type {Spec} */
  const retaining = { h: Q.quayY, plinth: 0.26, first: 0.26, cornice: 0, course: 0.4, seg: [6, 9], p: 0.04, base: STONE, moss: 0.18, sides: false, y0: 0 };
  /** @type {Spec} */
  const parapet = { h: P.SHELF.h, plinth: 0.27, cornice: 0, course: 0.32, seg: [5.5, 8], p: 0.024, base: 0x9a8f78, moss: 0.55, sides: false, y0: 0 };
  /** @type {Spec} */
  const garden = { h: 1, plinth: 0.26, cornice: 0, course: 0.25, seg: [5.5, 8], p: 0.03, base: STONE, moss: 0.45, sides: false, y0: 0 };
  const X = 43.5;
  // the retaining wall under the quay: from one stair to the next, never across a stair
  const stairs = Q.stairs.map((s) => s.x).sort((a, b) => a - b), gap = Q.stairW / 2 + 0.55;
  const edges = [-X, ...stairs.flatMap((x) => [x - gap, x + gap]), X];
  for (let i = 0; i < edges.length; i += 2) faceStone(kit, M, { ax: 'x', c: Q.quayEdgeZ, n: -1, a0: edges[i], a1: edges[i + 1] }, retaining, level);
  // the boxes' parapet, stopping where the footbridge lands; the garden wall likewise
  const stop = [[-X, P.PARAPET.gap[0] - 0.6], [P.PARAPET.gap[1] + 0.6, X]];
  for (const [a0, a1] of stop) faceStone(kit, M, { ax: 'x', c: P.PARAPET.z + 0.35, n: 1, a0, a1 }, parapet, level);
  if (level >= 1) for (const [a0, a1] of [[-X, G[0] - 0.6], [G[1] + 0.6, X]]) faceStone(kit, M, { ax: 'x', c: P.NORTH_WALL.z - 0.4, n: -1, a0, a1 }, garden, level);
}

/** Standing seams on a zinc roof: low raised ribs from eave to ridge, every 0.6 m across. */
function seams(/** @type {K.Kit} */ kit, /** @type {ReturnType<typeof parisMaterials>} */ M, /** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ zEave, /** @type {number} */ zRidge, /** @type {number} */ yEave, /** @type {number} */ yRidge, /** @type {number} */ step, /** @type {number} */ level) {
  const dz = zRidge - zEave, dy = yRidge - yEave, len = Math.hypot(dz, dy) - 0.2, a = Math.atan2(dy, dz);
  const cnt = Math.max(1, Math.round((x1 - x0) / step));
  for (let i = 0; i <= cnt; i++) {
    if (!keep(i, level)) continue;
    const x = x0 + ((x1 - x0) * i) / cnt;
    const g = new THREE.CylinderGeometry(0.04, 0.04, len, 3, 1, true).rotateY(Math.PI).rotateX(Math.PI / 2);
    // sits on the slope's surface (a hair into it): the seam's mid-point is the slope's mid-point lifted 0.012 along the slope's normal
    const sg = Math.cos(a) >= 0 ? 1 : -1, mz = (zEave + zRidge) / 2 - sg * Math.sin(a) * 0.012, my = (yEave + yRidge) / 2 + sg * Math.cos(a) * 0.012;
    kit.put('stone', M.paint, K.paint(K.place(g, x, my, mz, { pitch: -a }), i % 2 ? tone(ZINC, 0.82) : mix(ZINC, 0xd6dde3, 0.35), 0));
  }
}

/** @param {K.Kit} kit @param {ReturnType<typeof parisMaterials>} M @param {number} level */
function drawRoofs(kit, M, level) {
  const Mn = P.MANSARD, x0 = Mn.x - Mn.w / 2 - 0.1, x1 = Mn.x + Mn.w / 2 + 0.1, z0 = Mn.z - Mn.d / 2, z1 = Mn.z + Mn.d / 2 + 0.1;
  const zA = z0 + 2.6, zR = (z0 + 2.6 + z1 - 0.1) / 2 - 0.5, yE = QY + P.ZINC_ROOF.terraceY + 0.1, yR = QY + P.ZINC_ROOF.ridgeY;
  seams(kit, M, x0 + 0.3, x1 - 0.3, zA, zR, yE, yR, 0.7, level);
  const Bk = P.BAKERY, hb = 3.6;
  seams(kit, M, Bk.x - Bk.w / 2 - 0.1, Bk.x + Bk.w / 2 + 0.1, Bk.z - Bk.d / 2 - 0.3, Bk.z, QY + hb, QY + hb + 1.6, 0.7, level);
}

const yAtZ = (/** @type {number} */ z) => (z > P.LEVELS.quayEdgeZ ? QY : 0);
const BARK = [0xa3a684, 0xa59f8d, 0xd8d3bb, 0x8a836e]; // olive, grey, a pale flake, a dark scar

/** Plane-tree bark: plates of olive, grey, cream and dark that follow the trunk's six faces (a patch is a whole face or two, sitting 2% proud, so the trunk stays the same round), moss low on the north side. @param {K.Kit} kit @param {ReturnType<typeof parisMaterials>} M @param {number} level */
function drawBark(kit, M, level) {
  P.planeTrees().forEach((t, ti) => {
    if (!keep(ti, level)) return;
    const s = t.s, h = 3.2 * s, lean = (hash01(t.x, t.z, 1) - 0.5) * 0.12, cy = yAtZ(t.z) + h / 2;
    const rAt = (/** @type {number} */ f) => (0.32 - 0.12 * f) * s;
    const trunk = new THREE.Color(0xb9b49c), pc = new THREE.Color();
    // a plate of bark: one hexagon face or two, 2% proud, strong at one edge and fading into the trunk's own colour at the other (so no hard rectangle, and the trunk is the same round)
    const patch = (/** @type {number} */ f0, /** @type {number} */ f1, /** @type {number} */ face, /** @type {number} */ faces, /** @type {number} */ hex, /** @type {number} */ grow, /** @type {boolean} */ fadeUp) => {
      const g = K.paint(new THREE.CylinderGeometry(rAt(f1) * grow, rAt(f0) * grow, (f1 - f0) * h, faces, 1, true, (face % 6) * (Math.PI / 3), faces * (Math.PI / 3)), hex, hash01(t.x, t.z, 20 + face) - 0.5);
      const pos = g.attributes.position, col = /** @type {THREE.BufferAttribute} */ (g.attributes.color);
      for (let i = 0; i < pos.count; i++) {
        const strong = (pos.getY(i) > 0) !== fadeUp;
        pc.setRGB(col.getX(i), col.getY(i), col.getZ(i)).lerp(trunk, strong ? 0 : 0.8);
        col.setXYZ(i, pc.r, pc.g, pc.b);
      }
      g.translate(0, ((f0 + f1) / 2) * h - h / 2, 0);
      kit.put('bark', M.paint, K.place(g, t.x, cy, t.z, { roll: lean }));
    };
    const n = level >= 1 ? 8 : 4;
    for (let i = 0; i < n; i++) {
      const f0 = 0.06 + hash01(t.x, t.z, 30 + i) * 0.78, fh = 0.07 + hash01(t.x, t.z, 40 + i) * 0.12;
      patch(f0, Math.min(0.97, f0 + fh), Math.floor(hash01(t.x, t.z, 50 + i) * 6), 1 + Math.floor(hash01(t.x, t.z, 60 + i) * 1.5), BARK[(i + ti) % 4], 1.018 + 0.004 * i, hash01(t.x, t.z, 70 + i) < 0.5);
    }
    patch(0, 0.24, 2, 2, MOSS, 1.03, true); // moss on the shaded side (north, -z: faces 2 and 3 of the hexagon), low
  });
}

/** Plank seams down the boxes' fronts. @param {K.Kit} kit @param {ReturnType<typeof parisMaterials>} M */
function drawBoxes(kit, M) {
  for (const o of P.BOXES) {
    const z = o.z + 0.43 + 0.008;
    for (let i = 1; i < 5; i++) kit.put('stone', M.paint, K.paint(K.place(new THREE.PlaneGeometry(0.035, 0.6), o.x - 0.95 + (1.9 * i) / 5, P.SHELF.h + 0.4, z), 0x1b4430, 0));
  }
}

/** @param {number} level 1 all, 0.5 about half, 0 none */
function make(level) {
  if (level <= 0) return [];
  const M = parisMaterials(), kit = K.createKit('paris-rb');
  drawBuildings(kit, M, level);
  drawWalls(kit, M, level);
  drawRoofs(kit, M, level);
  drawBark(kit, M, level);
  if (level >= 1) drawBoxes(kit, M);
  return kit.meshes().map((m) => { m.userData.noCast = true; m.castShadow = false; return m; });
}

/** Adds the rock-and-bark meshes to the scene (full detail). */
export function draw(/** @type {THREE.Scene} */ scene) { for (const m of make(1)) scene.add(m); }

/** The tier's share: LITE (bare) none, LOW about half, else all. */
export function tierLevel(/** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  if (!tier) return 1;
  const rung = tier.rung ?? 0;
  if (tier.bare === true || tier.name === 'lite' || rung >= 7) return 0;
  return tier.name === 'low' || tier.shadows === false || rung >= 3 ? 0.5 : 1;
}

/** Re-draws the meshes for the tier (the life hook calls it once, when the walk starts). */
export function thin(/** @type {THREE.Scene} */ scene, /** @type {Parameters<typeof tierLevel>[0]} */ tier) {
  const level = tierLevel(tier);
  if (level >= 1) return;
  for (const o of [...scene.children]) {
    if (o.name === RB.bark || o.name === RB.stone) { scene.remove(o); /** @type {THREE.Mesh} */ (o).geometry.dispose(); }
  }
  for (const m of make(level)) scene.add(m);
}
