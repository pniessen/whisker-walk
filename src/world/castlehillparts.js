// CASTLE HILL: THE DRAWN PIECES (slice 1). Painted one colour each (vertex colours) and merged by bucket (hollowkit.js): the hill and its bank as one mesh, the castle as a few stone
// buckets. No canvas, no Math.random: every number is castlehillplan.js's (the same `castlePieces()` the ground is made of, so what she sees is what she stands on); the little
// jitter is hash01 of a piece's own place.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { paint, place, blob } from './hollowkit.js';
import * as P from './castlehillplan.js';
import { drawOldTrees } from './castlehilltrees.js';

const L = P.LOOK;
const C = Object.freeze({ stoneLight: 0xdcd2bc, stoneDark: 0xa89c86, wood: 0x8a6a46, woodDark: 0x6b4f33, bark: 0x6b4a2e, apple: 0xc8352a, tile: 0xb4573c, gold: 0xd9a93a, daisy: 0xf6f2e4, buttercup: 0xf2d44a, wallflower: 0xe58a2f, violet: 0x8f6fb5, water: 0x9cc9d8, cloth: 0xc2503c, hill: [0x93b394, 0xa3bf9f, 0xb2cbae] });
const BASE = 5.5; // the masonry stands on this: under the hill's top (y 6), so no wall hangs in the air
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d) => new THREE.BoxGeometry(w, h, d);
/** @typedef {ReturnType<typeof import('./hollowkit.js').createKit>} Kit */
/** @typedef {{ paint: THREE.Material }} Mats */

/** The hill, its bank and the meadow's near edge as one mesh: the plan's terrainY on a 1.5 m grid, flat meadow cells left out (the lawn is under them). */
export function terrainMesh(/** @type {Mats} */ M) {
  const B = P.CASTLEHILL_BOUNDS, step = 1.5;
  const nx = Math.round((B.maxX - B.minX) / step) + 1, nz = Math.round((B.maxZ - B.minZ) / step) + 1;
  const pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), ys = new Float32Array(nx * nz);
  const c = new THREE.Color(), t = new THREE.Color();
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = B.minX + i * step, z = B.minZ + j * step, y = P.hillY(x, z), k = i * nz + j, wob = hash01(x, z, 3) - 0.5;
    ys[k] = y;
    pos.set([x, y, z], k * 3);
    c.set(L.grass).offsetHSL(0, 0, wob * 0.05);
    const top = y > 5.9 && x > P.HILL.top.minX && x < P.HILL.top.maxX && z > P.HILL.top.minZ && z < P.HILL.top.maxZ;
    if (top) c.lerp(t.set(0x9cc070), 0.35); // the courtyard's lawn, a little lighter and warmer
    if (y > 0.05 && !top) c.lerp(t.set(L.ivy), Math.min(0.8, 0.35 + y * 0.12 + 0.2 * wob)); // the grassy sides
    const g = P.pathGap(x, z); // the worn path
    if (g < 0.5) c.lerp(t.set(L.path), Math.min(0.9, 0.9 * (1 - g / 0.5)));
    col.set([c.r, c.g, c.b], k * 3);
  }
  const idx = /** @type {number[]} */ ([]);
  for (let i = 0; i < nx - 1; i++) for (let j = 0; j < nz - 1; j++) {
    const a = i * nz + j, b = a + 1, d = a + nz, e = d + 1;
    if (Math.max(ys[a], ys[b], ys[d], ys[e]) < 0.02) continue;
    idx.push(a, b, d, b, e, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, M.paint);
  m.name = 'castlehill:hill';
  m.receiveShadow = true;
  Object.assign(m.userData, { noContactShadow: true, noMerge: true, ground: true });
  return m;
}

/** A solid of masonry under a piece: its side profile (the plan's two heights) from BASE up, `w` wide, along the piece. */
function wedge(/** @type {P.CHStrip} */ p, /** @type {number} */ base = BASE) {
  const len = Math.hypot(p.x1 - p.x0, p.z1 - p.z0);
  const sh = new THREE.Shape();
  sh.moveTo(0, base); sh.lineTo(len, base); sh.lineTo(len, p.y1); sh.lineTo(0, p.y0); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: p.width, bevelEnabled: false });
  g.translate(0, 0, -p.width / 2);
  g.rotateY(Math.atan2(-(p.z1 - p.z0), p.x1 - p.x0));
  g.translate(p.x0, 0, p.z0);
  return g;
}
/** A slab laid on a piece's slope: `lat` to the side, `up` above the walk, `w` wide and `h` thick. */
function onSlope(/** @type {P.CHStrip} */ p, /** @type {number} */ lat, /** @type {number} */ up, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ t0 = 0, t1 = 1) {
  const dx = p.x1 - p.x0, dz = p.z1 - p.z0, len = Math.hypot(dx, dz), dy = p.y1 - p.y0, a = t0 * len, b = t1 * len, flat = (b - a) || 0.01;
  const g = box(w, h, Math.hypot(flat, (dy * flat) / len));
  g.rotateX(-Math.atan2(dy, len));
  g.rotateY(Math.atan2(dx, dz));
  const t = (t0 + t1) / 2, nx = -dz / len, nz = dx / len;
  return g.translate(p.x0 + dx * t + nx * lat, p.y0 + dy * t + up, p.z0 + dz * t + nz * lat);
}

/** The bank the winding path climbs on: a causeway of grassy earth with straight sides (the plan's strips), the worn path on top, a bend's round cap at each turn. */
export function causeway(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const p of P.bankPieces()) {
    const wide = p.width > P.PATHS[0].w + 0.1;
    if (wide) {
      kit.put('bank', M.paint, paint(wedge(p, -1), 0x7d9a58, hash01(p.x0, p.z0, 4)));
      kit.put('lawn', M.paint, paint(onSlope(p, 0, 0.02, p.width - 0.3, 0.1), L.grass, 0.3), { noCast: true });
    }
    kit.put('path', M.paint, paint(onSlope(p, 0, wide ? 0.07 : 0.03, p.width - 0.2, 0.08), L.path, hash01(p.x1, p.z1, 4)), { noCast: true });
    if (!wide) kit.put('bank', M.paint, paint(wedge(p, -1), 0x7d9a58, 0.2));
  }
  for (const [x, z, y] of P.winding().filter((w) => w[3] === 1)) { // the round caps at the bends
    kit.put('bank', M.paint, paint(place(new THREE.CylinderGeometry(P.VERGE, P.VERGE, y + 1, 14), x, (y - 1) / 2, z), 0x7d9a58, 0.4));
    kit.put('lawn', M.paint, paint(place(new THREE.CylinderGeometry(P.VERGE - 0.15, P.VERGE - 0.15, 0.1, 14), x, y + 0.02, z), L.grass, 0.3), { noCast: true });
    kit.put('path', M.paint, paint(place(new THREE.CylinderGeometry(P.PATHS[0].w / 2 + 0.2, P.PATHS[0].w / 2 + 0.2, 0.08, 12), x, y + 0.07, z), L.path, 0), { noCast: true });
  }
}

/** The castle's raised walk, piece by piece: masonry, a lighter top, a parapet each side (open sides left out), the stairs' treads, and a few merlons. */
export function walls(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const p of P.castlePieces()) {
    const len = Math.hypot(p.x1 - p.x0, p.z1 - p.z0), tone = hash01(p.x0, p.z0, 5);
    if (p.kind === 'stair') {
      const n = Math.max(1, Math.round(len / 0.5));
      for (let i = 0; i < n; i++) { // true steps: the same slope as the ground, in treads of 0.5 m
        const t0 = i / n, t1 = (i + 1) / n, y = p.y0 + (p.y1 - p.y0) * ((t0 + t1) / 2);
        const q = { ...p, x0: p.x0 + (p.x1 - p.x0) * t0, z0: p.z0 + (p.z1 - p.z0) * t0, x1: p.x0 + (p.x1 - p.x0) * t1, z1: p.z0 + (p.z1 - p.z0) * t1, y0: y, y1: y };
        kit.put(i % 2 ? 'stonelight' : 'stone', M.paint, paint(wedge(q), i % 2 ? C.stoneLight : L.stone, tone));
      }
    } else {
      kit.put('stone', M.paint, paint(wedge(p), L.stone, tone * 0.6));
      kit.put('stonelight', M.paint, paint(onSlope(p, 0, 0.04, p.width + 0.2, 0.16), C.stoneLight, 0.3)); // the walk's top slab, a hair wider
    }
    if (p.kind === 'floor') { floorParapets(kit, M, p); continue; }
    for (const s of [-1, 1]) { // the parapets: the wall's own on the walk, a rail on the stairs
      const h = p.kind === 'stair' ? 0.6 : P.WALL.parapetH;
      kit.put('stonelight', M.paint, paint(onSlope(p, s * (p.width / 2 - 0.15), h / 2, 0.3, h), C.stoneLight, 0.4));
      if (p.kind === 'wall') for (let m = 0.6; m < len - 0.3; m += 1.3) if (hash01(p.x0 + m, p.z0 * s, 8) > 0.28) kit.put('stonelight', M.paint, paint(onSlope(p, s * (p.width / 2 - 0.15), h + 0.14, 0.34, 0.28, (m - 0.22) / len, (m + 0.22) / len), C.stoneLight, 0.6)); // the merlons, a few worn away
    }
  }
}
function floorParapets(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {P.CHPiece} */ p) {
  const vertical = p.x0 === p.x1, y = p.y0, h = 0.7;
  const xa = vertical ? p.x0 - p.width / 2 : Math.min(p.x0, p.x1), xb = vertical ? p.x0 + p.width / 2 : Math.max(p.x0, p.x1);
  const za = vertical ? Math.min(p.z0, p.z1) : p.z0 - p.width / 2, zb = vertical ? Math.max(p.z0, p.z1) : p.z0 + p.width / 2;
  const open = p.open ?? '';
  const put = (/** @type {number} */ w, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ z) => kit.put('stonelight', M.paint, paint(place(box(w, h, d), x, y + h / 2 + 0.1, z), C.stoneLight, 0.4));
  if (!open.includes('n')) put(xb - xa, 0.34, (xa + xb) / 2, za + 0.17);
  if (!open.includes('s')) put(xb - xa, 0.34, (xa + xb) / 2, zb - 0.17);
  if (!open.includes('w')) put(0.34, zb - za, xa + 0.17, (za + zb) / 2);
  if (!open.includes('e')) put(0.34, zb - za, xb - 0.17, (za + zb) / 2);
}

/** The gatehouse: two piers, the arch over the passage and a lintel over that (the wall walk does not cross it: the passage is on the courtyard's level). */
export function gate(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const G = P.GATEHOUSE, z = 2, top = P.WALL.y;
  for (const s of [-1, 1]) kit.put('stone', M.paint, paint(place(box(1.0, top + 1 - P.HILL.y, 2.2), s * (G.opening / 2 + 0.5), (top + 1 + P.HILL.y) / 2, z), L.stone, 0.5));
  const arch = new THREE.TorusGeometry(G.opening / 2 + 0.2, 0.28, 6, 14, Math.PI);
  kit.put('stonelight', M.paint, paint(place(arch.clone(), 0, P.HILL.y + 1.5, z + 0.9, { sz: 1 }), C.stoneLight, 0.3));
  kit.put('stonelight', M.paint, paint(place(arch.clone(), 0, P.HILL.y + 1.5, z - 0.9), C.stoneLight, 0.3)); // (place() moves the geometry it is given: each ring is its own copy, or the second one floated 1.5 m up and 1.1 m back)
  kit.put('stone', M.paint, paint(place(box(G.opening + 1.9, 1.0, 2.2), 0, top + 0.1 + 0.4, z), L.stone, 0.4)); // the span over the arch, level with the wall's top
  for (const s of [-1, 1]) kit.put('wood', M.paint, paint(place(box(0.5, 0.15, 2.0), s * 0.75, P.HILL.y + 3.1, z), C.woodDark, 0)); // a hint of the old portcullis, raised for good
}

/** The drawbridge: black beams under, boards across, daisies in the cracks, rails each side. */
export function drawbridge(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const D = P.DRAWBRIDGE, y = D.y;
  kit.put('wood', M.paint, paint(place(box(D.w + 0.3, 0.3, D.d + 0.2), D.x, y - 0.17, D.z), C.woodDark, 0));
  for (let k = 0; k < Math.round(D.d / 0.38); k++) {
    const z = D.z - D.d / 2 + 0.19 + k * 0.38;
    kit.put('wood', M.paint, paint(place(box(D.w, 0.1, 0.33), D.x, y - 0.03, z), C.wood, hash01(z, 1, 2) * 2 - 1));
    if (hash01(z, 7, 3) > 0.55) kit.put('flowers', M.paint, paint(place(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 6), D.x + (hash01(z, 3, 4) - 0.5) * 2.4, y + 0.03, z + 0.19), C.daisy, 0), { noCast: true });
  }
  for (const s of [-1, 1]) {
    kit.put('wood', M.paint, paint(place(box(0.12, 0.12, D.d), D.x + s * (D.w / 2 - 0.06), y + 0.95, D.z), C.wood, 0.4));
    for (let k = 0; k <= 4; k++) kit.put('wood', M.paint, paint(place(box(0.16, 1.0, 0.16), D.x + s * (D.w / 2 - 0.06), y + 0.5, D.z - D.d / 2 + 0.1 + (k * (D.d - 0.2)) / 4), C.woodDark, 0));
  }
}

/** A tree standing at (x, y, z): a trunk and lumpy masses of leaf, `s` the size (1 is about 3.6 m tall). */
export function tree(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ hex) {
  kit.put('bark', M.paint, paint(place(new THREE.CylinderGeometry(0.2 * s, 0.32 * s, 2.4 * s, 7), x, y + 1.2 * s, z, { roll: (hash01(x, z, 7) - 0.5) * 0.12 }), C.bark, hash01(x, z, 2)));
  [[0, 3.1, 0, 1.55], [0.85, 2.55, 0.35, 1.05], [-0.8, 2.7, -0.5, 1.15], [0.2, 2.35, -0.95, 0.95], [-0.45, 2.4, 0.85, 1.0]].forEach(([dx, dy, dz, r], i) => kit.put('leaves', M.paint, paint(blob(x + dx * s, y + dy * s, z + dz * s, r * s, 31 + i), hex, hash01(x, z, 3) * 2 - 1 + [0, 0.7, -0.6, 0.3, -0.3][i])));
}

/** The courtyard: the apple tree with its apples, the lidded well, leaf piles, and the bench at the path's bend. */
export function yard(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const A = P.APPLE_TREE, W = P.WELL, y = P.HILL.y;
  // the apple tree itself is castlehilltrees.js (the kit tree, with the old one under it for LOW and LITE); its apples are here
  for (let a = 0; a < 16; a++) { // apples in the leaves and a few in the grass
    const ang = hash01(A.x, a, 40) * Math.PI * 2, r = (0.7 + hash01(A.x, a, 60) * 1.2) * A.s, h = a < 12 ? (2.4 + hash01(A.x, a, 80)) * A.s : 0.1;
    kit.put('apples', M.paint, paint(place(new THREE.IcosahedronGeometry(0.1, 0), A.x + Math.cos(ang) * r, y + h, A.z + Math.sin(ang) * r), C.apple, 0), { noCast: true });
  }
  kit.put('stone', M.paint, paint(place(new THREE.CylinderGeometry(W.r, W.r + 0.1, 0.95, 12), W.x, y + 0.47, W.z), L.stone, 0.4));
  kit.put('stonelight', M.paint, paint(place(new THREE.TorusGeometry(W.r, 0.1, 5, 14).rotateX(Math.PI / 2), W.x, y + 0.95, W.z), C.stoneLight, 0));
  kit.put('wood', M.paint, paint(place(new THREE.CylinderGeometry(W.r - 0.05, W.r - 0.05, 0.12, 12), W.x, y + 1.0, W.z), C.wood, 0.5)); // the lid: wood, warm in the sun
  kit.put('wood', M.paint, paint(place(box(0.5, 0.1, 0.1), W.x, y + 1.12, W.z), C.woodDark, 0)); // its handle
  for (let i = 0; i < 7; i++) { // leaf piles: low lumps, the autumn kind, kept off the paths
    const x = -17 + hash01(i, 1, 90) * 34, z = -25 + hash01(i, 2, 90) * 22;
    if (P.pathGap(x, z) < 1.5 || Math.hypot(x - W.x, z - W.z) < 2.5 || Math.hypot(x - A.x, z - A.z) < 2) continue;
    kit.put('leafpile', M.paint, paint(blob(x, y + 0.1, z, 0.55 + hash01(i, 3, 90) * 0.3, 90 + i, { squash: 0.55 }), L.leaf, hash01(i, 4, 90) * 2 - 1), { noCast: true });
  }
  const bn = P.BENCH, by = P.createCastleHillGround().y(bn.x, bn.z); // the bench: a seat on two stone ends, a back
  kit.put('wood', M.paint, paint(place(box(1.5, 0.08, 0.45), bn.x, by + 0.5, bn.z, { yaw: 0.35 }), C.wood, 0.3));
  kit.put('wood', M.paint, paint(place(box(1.5, 0.4, 0.07), bn.x - 0.1, by + 0.78, bn.z - 0.2, { yaw: 0.35 }), C.wood, 0.5));
  for (const s of [-1, 1]) kit.put('stone', M.paint, paint(place(box(0.12, 0.5, 0.4), bn.x + s * 0.6 * Math.cos(0.35), by + 0.25, bn.z - s * 0.6 * Math.sin(0.35), { yaw: 0.35 }), L.stone, 0.2));
}

/** The three hop-down spots: hay bales in a heap, and a pile of leaves. */
export function hopDowns(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const h of P.HOP_DOWNS) {
    if (h.onto === 'hay') {
      [[0, 0], [0.9, 0.1], [-0.5, 0.8], [0.3, -0.85]].forEach(([dx, dz], i) => kit.put('hay', M.paint, paint(place(new THREE.CylinderGeometry(0.5, 0.5, 1.0, 10).rotateZ(Math.PI / 2), h.x + dx * 0.6, 0.5, h.z + dz * 0.6, { yaw: i * 1.1 }), L.hay, hash01(h.x, i, 6) * 2 - 1)));
      kit.put('hay', M.paint, paint(place(new THREE.CylinderGeometry(0.5, 0.5, 1.0, 10).rotateZ(Math.PI / 2), h.x + 0.2, 1.4, h.z, { yaw: 0.7 }), L.hay, 0.3));
    } else {
      kit.put('leafpile', M.paint, paint(blob(h.x, 0.25, h.z, 0.85, 120, { squash: 0.5 }), L.leaf, 0.2), { noCast: true });
      kit.put('leafpile', M.paint, paint(blob(h.x + 0.5, 0.2, h.z + 0.3, 0.55, 121, { squash: 0.5 }), L.leaf, -0.4), { noCast: true });
    }
  }
}

/** The Bell Tower's crown: a little roof on four posts over the bell, and a bell. Plus the plants the walls have taken: ivy, wallflowers, a jackdaws' stump, tumbled blocks in the gap. */
export function crown(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const T = P.BELL_TOWER, y = T.floorY;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.put('wood', M.paint, paint(place(box(0.24, 2.6, 0.24), T.x + sx * 1.2, y + 1.3, T.z + sz * 1.2), C.woodDark, 0.3));
  kit.put('tile', M.paint, paint(place(new THREE.ConeGeometry(2.3, 1.4, 4).rotateY(Math.PI / 4), T.x, y + 3.3, T.z), C.tile, 0.4));
  kit.put('gold', M.paint, paint(place(new THREE.CylinderGeometry(0.22, 0.58, 0.8, 12), T.x, y + 1.7, T.z), C.gold, 0));
  kit.put('gold', M.paint, paint(place(new THREE.SphereGeometry(0.12, 6, 5), T.x, y + 1.2, T.z), C.gold, -0.5));
  kit.put('wood', M.paint, paint(place(box(2.5, 0.14, 0.14), T.x, y + 2.5, T.z), C.woodDark, 0));
  for (const s of [-1, 1]) kit.put('dark', M.paint, paint(place(box(0.7, 1.1, 0.06), T.x + s * 1.3, T.floorY - 2.2, T.z + T.size / 2 + 0.01), 0x4a463e, 0)); // two slit windows on the courtyard face
  for (const n of [P.NOOK_GATE, P.NOOK_LOOKOUT]) { // a pole and a pennant on each of the other two nooks
    const sx = n.x < 0 ? -1 : 1;
    kit.put('wood', M.paint, paint(place(box(0.08, 2.6, 0.08), n.x + sx * 1.15, n.floorY + 1.3, n.z + 1.15), C.woodDark, 0));
    kit.put('cloth', M.paint, paint(place(box(0.7, 0.4, 0.03), n.x + sx * 1.15 - sx * 0.38, n.floorY + 2.3, n.z + 1.15), C.cloth, 0));
  }
  const S = P.BROKEN_CORNER; // the broken corner: a round of fallen stone, nests of twigs, wallflowers
  kit.put('stone', M.paint, paint(place(new THREE.CylinderGeometry(P.STUMP_R + 0.3, P.STUMP_R + 0.6, S.stumpY - BASE, 9), S.x, (S.stumpY + BASE) / 2 - 0.1, S.z), L.stone, 0.5));
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05, r = 1.1 + hash01(i, 5, 11) * 0.7;
    kit.put('stonelight', M.paint, paint(place(box(0.7, 0.5 + hash01(i, 6, 11) * 0.5, 0.6), S.x + Math.cos(a) * r, S.stumpY + 0.2, S.z + Math.sin(a) * r, { yaw: a, roll: (hash01(i, 7, 11) - 0.5) * 0.4 }), C.stoneLight, 0.5));
  }
  for (const [dx, dz] of [[-0.4, 0.3], [0.5, -0.5]]) kit.put('bark', M.paint, paint(blob(S.x + dx, S.stumpY + 0.55, S.z + dz, 0.38, 140, { squash: 0.6 }), 0x7a5a3a, 0)); // the jackdaws' nests
  for (let i = 0; i < 4; i++) kit.put('rubble', M.paint, paint(place(box(0.8, 0.45, 0.6), -4 + i * 1.7 + hash01(i, 2, 15), P.CRUMBLED_GAP.ledgeY + 0.2, P.WALL.ring.minZ + 1 - 0.4 + hash01(i, 1, 15) * 0.8, { yaw: i * 0.9 }), i % 2 ? L.stone : C.stoneDark, 0.5)); // tumbled blocks on the ledge
}

/** Ivy on the outside of the walls and flowers at their feet and in the ditch: small lumps and dots, merged. */
export function growth(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const R = P.WALL.ring;
  for (let i = 0; i < 70; i++) { // ivy: lumps on the walls' outer faces and the tower
    const side = i % 4, t = hash01(i, 1, 21);
    const x = side === 0 ? R.minX + t * (R.maxX - R.minX) : side === 1 ? R.maxX : side === 2 ? R.minX + (1 - t) * (R.maxX - R.minX) : R.minX;
    const z = side === 0 ? R.maxZ : side === 1 ? R.minZ + t * (R.maxZ - R.minZ) : side === 2 ? R.minZ : R.minZ + (1 - t) * (R.maxZ - R.minZ);
    if (side === 0 && Math.abs(x) < 3) continue; // clear of the arch
    const o = side % 2 ? (side === 1 ? 0.15 : -0.15) : 0, q = side % 2 ? 0 : (side === 0 ? 0.15 : -0.15);
    kit.put('ivy', M.paint, paint(blob(x + o, P.WALL.y - 1.2 - hash01(i, 2, 21) * 1.6, z + q, 0.35 + hash01(i, 3, 21) * 0.4, 50 + i, { detail: 0, squash: 0.8 }), L.ivy, hash01(i, 4, 21) * 2 - 1), { noCast: true });
    if (hash01(i, 5, 21) > 0.5) kit.put('flowers', M.paint, paint(blob(x + o, P.WALL.y + 0.5, z + q, 0.12, 80 + i, { detail: 0 }), C.wallflower, hash01(i, 6, 21) * 2 - 1), { noCast: true });
  }
  const dit = P.DITCH;
  for (let i = 0; i < 90; i++) { // the ditch: grass and flowers, no water
    const x = dit.minX + 1 + hash01(i, 1, 31) * (dit.maxX - dit.minX - 2), z = dit.minZ + 1 + hash01(i, 2, 31) * 1.7;
    if (Math.abs(x) < 1.8) continue;
    const hex = [C.daisy, C.buttercup, C.violet, C.daisy][i % 4];
    kit.put('flowers', M.paint, paint(blob(x, P.hillY(x, z) + 0.12, z, 0.13, 100 + i, { detail: 0 }), hex, hash01(i, 3, 31) - 0.5), { noCast: true });
    if (i % 3 === 0) kit.put('tuft', M.paint, paint(place(new THREE.ConeGeometry(0.18, 0.5, 5), x + 0.2, P.hillY(x, z) + 0.25, z), L.ivy, 0.3), { noCast: true });
  }
}

/** The meadow's edge: a hedge round all four sides just outside the bounds, tall grass in front, and (far off) a pale stream and low hills. */
export function horizon(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const B = P.CASTLEHILL_BOUNDS, hx = B.maxX + 2.6, hz = B.maxZ + 2.6; // a hedge's lumps are at most 2.1 m across a radius: it stands clear of the bounds, she cannot walk into it
  const hedge = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ i) => kit.put('hedge', M.paint, paint(blob(x, 1.0, z, 1.5 + hash01(x, z, 2) * 0.6, 200 + i), [0x5f8f4c, 0x6a9a52, 0x587f45][i % 3], hash01(x, z, 5) * 2 - 1));
  let n = 0;
  for (let x = -hx; x <= hx; x += 3.4) { hedge(x, -hz, n++); hedge(x, hz, n++); }
  for (let z = -hz + 3.4; z < hz; z += 3.4) { hedge(-hx, z, n++); hedge(hx, z, n++); }
  for (let i = 0; i < 40; i++) { // tall grass along the foot of the hedge
    const side = i % 4, t = hash01(i, 1, 41) * 2 - 1, x = side < 2 ? t * B.maxX : (side === 2 ? -1 : 1) * (B.maxX - 0.4), z = side < 2 ? (side === 0 ? -1 : 1) * (B.maxZ - 0.4) : t * B.maxZ;
    kit.put('tuft', M.paint, paint(place(new THREE.ConeGeometry(0.17, 1.0 + hash01(i, 2, 41) * 0.6, 5), x, 0.5, z), 0xa6c070, hash01(i, 3, 41)), { noCast: true });
  }
  const far = 80; // the stream, seen far off on each side, and the low hills behind
  for (const [w, d, x, z] of [[2 * far, 4, 0, -far], [2 * far, 4, 0, far], [4, 2 * far, -far - 14, 0], [4, 2 * far, far + 14, 0]]) kit.put('water', M.paint, paint(place(box(w, 0.05, d), x, 0.03, z), C.water, 0), { noCast: true });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.2, r = 170 + hash01(i, 1, 51) * 30, s = 30 + hash01(i, 2, 51) * 20;
    kit.put('farhills', M.paint, paint(place(new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), Math.cos(a) * r, -1, Math.sin(a) * r, { sx: s * 1.7, sy: s * 0.3, sz: s }), C.hill[i % 3], 0), { noCast: true });
  }
}

/** The old trees round the meadow (the plan's seeded scatter). */
export function meadowTrees(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  drawOldTrees(kit, M.paint, tree); // every tree the pass owns, the old drawing, in two buckets (castlehilltrees.js hides the ones the kit tree replaces)
}
