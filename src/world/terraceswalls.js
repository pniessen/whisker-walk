// ANDEAN TERRACES: THE STONE AND TIMBER (a beauty pass: the landmark and the walls). The built things a child sees first, rebuilt: pillowed dry-stone blocks (a face that bulges, a bevelled top, no hidden back or underside) in
// battered courses on every terrace face, the maize store (fieldstone rings, a doorway with lintel and sill, four tiers of ragged thatch with a dark underside), the sun-stone as a weathered column, and the plank bridge (planks of uneven width
// on log stringers, sagging ropes). Static, painted in vertex colours (a light top, a stained foot, lichen), merged into the stage's own buckets (hollowkit.js): no new draw call, no light, no collider, no random draw (hash01 only).
// Made-up stone: no real monument is copied. The pieces replace terracesparts.js's boxes, hut, cone, standing stone and bridge.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { place } from './hollowkit.js';
import * as P from './terracesplan.js';

const L = P.LOOK;
/** @typedef {ReturnType<typeof import('./hollowkit.js').createKit>} Kit */
/** @typedef {{ paint: THREE.Material }} Mats */
const _c = new THREE.Color();
const STONES = Object.freeze([L.stone, L.stoneLight, L.stoneDark, 0xa89578, 0xc2a982, 0xb3a58c]);
const LICHEN = 0xaaa968;

/** Paints a non-indexed geometry: each vertex gets `hex` lit by its height (`top` at the highest, `foot` at the lowest), each triangle its own small `jitter`; `tint(tri)` may swap the hex for a triangle (lichen, a stain). */
export function shade(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex, { top = 1.1, foot = 0.82, jitter = 0.05, seed = 0, tint = /** @type {((tri: number) => number | null) | null} */ (null) } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  g.computeVertexNormals();
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  const p = g.attributes.position, n = p.count, col = new Float32Array(n * 3);
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < n; i++) { lo = Math.min(lo, p.getY(i)); hi = Math.max(hi, p.getY(i)); }
  const span = Math.max(hi - lo, 1e-6);
  for (let i = 0; i < n; i++) {
    const tri = Math.floor(i / 3), t = (p.getY(i) - lo) / span;
    _c.setHex(tint?.(tri) ?? hex);
    _c.multiplyScalar((foot + (top - foot) * t) * (1 + (hash01(tri, seed, 7) - 0.5) * jitter * 2));
    col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/**
 * One dry-stone block, 4 to 13 triangles. Local axes: x along the face, y up, z out of it (the back plane is z = 0, the front face reaches z = d). The front is pillowed (its middle stands `bulge` proud of its edges), the top is bevelled
 * back from the front; the underside is left out (it sits on the course below) and so is the back unless `back` (a free-standing stone). Centred on x and y.
 */
export function stoneGeometry(/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, { bulge = 0.04, bevel = 0.05, back = false, mid = 0, flat = false, ends = true } = {}) {
  const x0 = -w / 2, x1 = w / 2, yT = h / 2, yB = -h / 2, xm = mid * w * 0.3, zE = d - bevel, zB = d - bevel * 0.4;
  /** @type {number[][]} */
  const v = [
    [x0, yT, 0], [x1, yT, 0], [x0, yB, 0], [x1, yB, 0], // 0..3 back corners
    [x0, yT - bevel * 0.3, zE], [xm, yT - bevel * 0.2, d], [x1, yT - bevel * 0.3, zE], // 4..6 front, top row
    [x0, yB, zB], [xm, yB + bevel * 0.3, d - bulge * 0.4], [x1, yB, zB], // 7..9 front, bottom row
  ];
  const f = flat
    ? [[4, 7, 9], [4, 9, 6], [0, 4, 6], [0, 6, 1]] // a flat front and top: 4 triangles
    : [[4, 7, 5], [5, 7, 8], [5, 8, 6], [6, 8, 9], [0, 4, 5], [0, 5, 6], [0, 6, 1]]; // the front: two quads through the high middle, and the top
  if (ends) f.push([0, 2, 7], [0, 7, 4], [1, 6, 9], [1, 9, 3]); // the two ends
  if (back) f.push([0, 3, 2], [0, 1, 3]);
  const idx = f.flat();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3));
  g.setIndex(idx);
  return g;
}

/** A block into the kit, standing at (x, y, z) with its front facing the direction `yaw` (0 faces +z, π/2 faces +x), painted by height with a lichen cap on one in nine. */
export function putStone(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {string} */ key, /** @type {THREE.BufferGeometry} */ g, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ hex, /** @type {number} */ seed, { noCast = false, lichen = true } = {}) {
  const topLichen = lichen && hash01(seed, x, 21) > 0.88;
  const sg = place(g, x, y, z, { yaw });
  kit.put(key, M.paint, shade(sg, hex, { top: 1.18, foot: 0.72, seed, tint: topLichen ? (tri) => (tri >= 2 && tri < 7 && hash01(tri, seed, 22) > 0.2 ? LICHEN : null) : null }), { noCast });
}

/** Dry-stone courses along a straight face: stones of uneven length and height, each course a little proud of the one above (a battered wall) and a little out of line. `axis` x runs the face along x (its normal is z), `out` is the normal's sign. */
export function courses(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {'x' | 'z'} */ axis, /** @type {number} */ at, /** @type {number} */ from, /** @type {number} */ to, /** @type {number} */ yTop, /** @type {number} */ n, /** @type {number} */ out) {
  const slot = 0.4, yaw = axis === 'x' ? (out > 0 ? 0 : Math.PI) : out > 0 ? Math.PI / 2 : -Math.PI / 2;
  for (let c = 0; c < n; c++) {
    const yc = yTop - slot * (c + 0.5), batter = 0.012 * c;
    let u = from + hash01(at, c, 11) * 0.5 - 0.25;
    for (let i = 0; u < to - 0.2; i++) {
      const len = Math.min(0.8 + hash01(u, c + at, 12) * 0.6, to - u), mid = u + len / 2;
      const depth = Math.min(0.2, 0.11 + hash01(u, yc + at, 13) * 0.07 + batter), h = slot * (0.82 + hash01(mid, yc, 16) * 0.12);
      const hex = STONES[Math.floor(hash01(u, yc, 14) * STONES.length)];
      const g = stoneGeometry(len - 0.07, h, depth, { bulge: 0.04 + hash01(mid, at, 17) * 0.05, bevel: 0.04 + hash01(u, c, 18) * 0.04, mid: hash01(mid, yc, 19) - 0.5 });
      const o = at - out * 0.02, yy = yc + (hash01(mid, c, 20) - 0.5) * 0.02;
      putStone(kit, M, 'courses', g, axis === 'x' ? mid : o, yy, axis === 'x' ? o : mid, yaw + (hash01(mid, at, 15) - 0.5) * 0.04, hex, Math.floor(mid * 10 + c + at));
      u += len;
    }
  }
}

/** A free-standing coping block (the low wall along an edge): pillowed on every side but the foot. */
export function copingBlock(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  const hh = 0.4 + hash01(x, z, 32) * 0.1;
  const g = stoneGeometry(0.95, hh, 0.55, { bulge: 0.05, bevel: 0.07, back: true, flat: true }).translate(0, 0, -0.275);
  putStone(kit, M, 'coping', g, x, y + hh / 2, z, (hash01(x, z, 31) - 0.5) * 0.5, STONES[Math.floor(hash01(x, z, 33) * STONES.length)], Math.floor(x * 7 + z));
}

/** A step: a pillowed tread whose riser faces `yaw`. */
export function treadBlock(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ run, /** @type {number} */ yaw, /** @type {number} */ i) {
  const g = stoneGeometry(w, 0.17, run, { bulge: 0.025, bevel: 0.05, back: true, flat: true }).translate(0, 0, -run / 2);
  putStone(kit, M, 'steps', g, x, y, z, yaw, i % 2 ? L.stoneLight : L.stone, 40 + i, { lichen: false });
}

// ---- the maize store ----------------------------------------------------------------------------------------------------------------------------------------------
const HUT_DOOR = Math.PI; // the door faces west (-x), as it always has
const RING_COURSES = 5, RING_SLOT = 0.38;

/** The store: a core, five rings of fieldstone with a doorway (jambs, a long lintel, a sill step), four tiers of thatch, a dark underside and a topknot. Same footprint as the collider (r 2). */
export function drawStore(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const S = P.STORE, y0 = 1.2, R0 = S.r - 0.17;
  kit.put('hut', M.paint, shade(place(new THREE.CylinderGeometry(R0 - 0.02, R0 + 0.02, RING_COURSES * RING_SLOT, 14, 1, true), S.x, y0 + (RING_COURSES * RING_SLOT) / 2, S.z), L.stoneDark, { top: 1, foot: 0.8, jitter: 0.02 }));
  const doorHalf = 0.3; // radians each side of the door (about 0.6 m)
  for (let c = 0; c < RING_COURSES; c++) {
    const R = R0 + 0.03 * (RING_COURSES - 1 - c) * 0.5, yc = y0 + RING_SLOT * (c + 0.5);
    const n = 11, weights = Array.from({ length: n }, (_, i) => 0.75 + hash01(i, c, 201) * 0.55), sum = weights.reduce((a, b) => a + b, 0);
    let a = HUT_DOOR + (c % 2 ? 0.5 : 0) * (Math.PI * 2 / n) + hash01(c, 1, 202) * 0.1;
    for (let i = 0; i < n; i++) {
      const arc = (weights[i] / sum) * Math.PI * 2, mid = a + arc / 2;
      a += arc;
      const dd = Math.abs(((mid - HUT_DOOR + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (dd < doorHalf && c < 3) continue; // the doorway: three courses high, the lintel course above
      if (c === 3 && dd < doorHalf + 0.2) continue;
      const len = 2 * R * Math.tan(arc / 2) * 0.97, depth = 0.16 + hash01(i, c, 203) * 0.1;
      const g = stoneGeometry(len, RING_SLOT * (0.88 + hash01(i, c, 204) * 0.1), depth, { bulge: 0.04, bevel: 0.05, mid: hash01(i, c, 205) - 0.5 });
      putStone(kit, M, 'hut', g, S.x + Math.cos(mid) * (R - 0.02), yc, S.z + Math.sin(mid) * (R - 0.02), Math.PI / 2 - mid, STONES[Math.floor(hash01(i, c, 206) * STONES.length)], 300 + i + c * 13);
    }
  }
  // the lintel (one long stone over the door), the sill and the dark doorway
  const Rl = R0 + 0.03, dz = Math.sin(HUT_DOOR), dx = Math.cos(HUT_DOOR);
  putStone(kit, M, 'hut', stoneGeometry(1.5, RING_SLOT * 0.95, 0.3, { bulge: 0.05, bevel: 0.06, back: true }), S.x + dx * (Rl - 0.04), y0 + RING_SLOT * 3.5, S.z + dz * (Rl - 0.04), Math.PI / 2 - HUT_DOOR, L.stoneLight, 330);
  putStone(kit, M, 'hut', stoneGeometry(1.2, 0.13, 0.5, { bulge: 0.03, bevel: 0.04, back: true }), S.x + dx * (Rl - 0.1), y0 + 0.065, S.z + dz * (Rl - 0.1), Math.PI / 2 - HUT_DOOR, L.stone, 331, { lichen: false });
  kit.put('dark', M.paint, shade(place(new THREE.BoxGeometry(0.1, 3 * RING_SLOT - 0.04, 0.95), S.x + dx * (R0 + 0.0), y0 + (3 * RING_SLOT) / 2, S.z), 0x2a1c14, { top: 1, foot: 1, jitter: 0 }));
  // thatch: four tiers, each a ragged skirt a little proud of the cone under it, painted in dark-to-light hanks; the underside is a dark ring
  const eaveY = y0 + RING_COURSES * RING_SLOT - 0.2, Rb = S.r + 0.65, apexY = eaveY + 1.95, segs = 20;
  const cone = (/** @type {number} */ y) => Rb * Math.max(0, 1 - (y - eaveY) / (apexY - eaveY));
  /** @type {number[][]} */
  const tiers = [[0, 0.42], [0.3, 0.68], [0.58, 0.9], [0.8, 1]];
  tiers.forEach(([t0, t1], k) => {
    const yb = eaveY + t0 * (apexY - eaveY), yt = eaveY + t1 * (apexY - eaveY) + 0.04, rb = cone(yb) * 1.07 + 0.05, rt = Math.max(0.05, cone(yt) * 0.97);
    const g = new THREE.CylinderGeometry(rt, rb, yt - yb, segs, 1, true);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { // ragged lower edge: each bundle hangs a different length
      if (p.getY(i) > 0) continue;
      const a = Math.atan2(p.getZ(i), p.getX(i)), r = 1 + (hash01(Math.round(a * 20), k, 211) - 0.5) * 0.12;
      p.setXYZ(i, p.getX(i) * r, p.getY(i) - hash01(Math.round(a * 20), k, 212) * 0.14, p.getZ(i) * r);
    }
    const hank = (/** @type {number} */ tri) => [L.thatch, 0xb99a50, 0xd2b668, 0xa88c48][Math.floor(hash01(Math.floor(tri / 2), k, 213) * 4)];
    kit.put('thatch', M.paint, shade(place(g, S.x, (yb + yt) / 2, S.z, { yaw: k * 0.4 }), L.thatch, { top: 1.15, foot: 0.72, jitter: 0.04, seed: k, tint: hank }));
  });
  kit.put('thatch', M.paint, shade(place(new THREE.RingGeometry(R0 - 0.1, (Rb * 1.07 + 0.05) * 0.93, segs).rotateX(Math.PI / 2), S.x, eaveY + 0.01, S.z), 0x5e4a2a, { top: 1, foot: 1, jitter: 0.03 }));
  kit.put('thatch', M.paint, shade(place(new THREE.ConeGeometry(0.28, 0.6, 6), S.x, apexY + 0.18, S.z, { roll: 0.05 }), 0xb99a50, { top: 1.1, foot: 0.8 }));
}

// ---- the sun-stone ------------------------------------------------------------------------------------------------------------------------------------------------
/** The standing stone: a weathered column, leaning a little, banded by its strata, its top cut on a slant, dark and damp at the foot and lichen-patched half way up; a ring of fallen stones round its foot stays as it was. */
export function drawSunStone(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const T = P.STANDING_STONE, y0 = 2.4, rings = 5;
  const g = new THREE.CylinderGeometry(T.r * 0.62, T.r * 1.05, T.h, 9, rings, false);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = (p.getY(i) + T.h / 2) / T.h, a = Math.atan2(p.getZ(i), p.getX(i));
    const k = 1 + (hash01(Math.round(a * 9), Math.round(t * rings), 221) - 0.5) * 0.3 + Math.sin(t * 3.1) * 0.06;
    let y = p.getY(i);
    if (t > 0.995) y += p.getX(i) * 0.45 + 0.05; // the slanted top
    p.setXYZ(i, p.getX(i) * k + t * T.h * 0.03, y, p.getZ(i) * k);
  }
  const tint = (/** @type {number} */ tri) => { const r = hash01(Math.floor(tri / 2), 5, 222); return r > 0.82 ? LICHEN : r < 0.12 ? L.stoneLight : null; };
  kit.put('rocks', M.paint, shade(place(g, T.x, y0 + T.h / 2, T.z, { roll: 0.03 }), L.stone, { top: 1.12, foot: 0.62, jitter: 0.07, seed: 3, tint }));
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; putStone(kit, M, 'rocks', stoneGeometry(0.5, 0.26, 0.4, { bulge: 0.05, bevel: 0.07, back: true }).translate(0, 0, -0.2), T.x + Math.cos(a) * 1.1, y0 + 0.13, T.z + Math.sin(a) * 1.1, Math.PI / 2 - a + 0.3 * hash01(i, 2, 223), L.stoneDark, 340 + i); }
}

// ---- the plank bridge ---------------------------------------------------------------------------------------------------------------------------------------------
/** The bridge: planks of uneven width a little warped, two log stringers under the deck, four posts and two sagging rope rails on each side. */
export function drawBridgeWork(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const B = P.BRIDGE, len = B.x1 - B.x0, n = 22, woods = [L.wood, 0x7a5a42, 0x5b3f2c, 0x86684c];
  const w = Array.from({ length: n }, (_, i) => 0.78 + hash01(i, 1, 231) * 0.5), sum = w.reduce((a, b) => a + b, 0);
  let x = B.x0;
  for (let i = 0; i < n; i++) {
    const pl = (w[i] / sum) * len;
    const g = stoneGeometry(B.w - 0.1 - hash01(i, 2, 232) * 0.06, 0.07, pl - 0.03, { bulge: 0, bevel: 0.012, back: true }).translate(0, 0, -(pl - 0.03) / 2);
    putStone(kit, M, 'wood', g, x + pl / 2 + (hash01(i, 3, 233) - 0.5) * 0.02, B.y - 0.04 + (hash01(i, 4, 234) - 0.5) * 0.02, B.z, Math.PI / 2 + (hash01(i, 5, 235) - 0.5) * 0.05 - 0.0, woods[Math.floor(hash01(i, 6, 236) * 4)], 400 + i, { lichen: false });
    x += pl;
  }
  for (const s of [-1, 1]) {
    kit.put('wood', M.paint, shade(place(new THREE.CylinderGeometry(0.1, 0.11, len + 0.5, 8).rotateZ(Math.PI / 2), (B.x0 + B.x1) / 2, B.y - 0.17, B.z + s * (B.w / 2 - 0.2)), 0x5b3f2c, { top: 1.1, foot: 0.8, seed: 9 }));
    const z = B.z + s * B.railZ;
    const posts = [B.x0 + 0.2, P.GAP.x0 - 0.2, P.GAP.x1 + 0.2, B.x1 - 0.2];
    for (const px of posts) kit.put('wood', M.paint, shade(place(new THREE.CylinderGeometry(0.07, 0.09, 1.0, 7), px, B.y + 0.5, z, { roll: (hash01(px, s, 237) - 0.5) * 0.06 }), L.wood, { top: 1.15, foot: 0.8, seed: 5 }));
    for (const hgt of [0.9, 0.5]) {
      const pts = [];
      for (let j = 0; j < 3; j++) for (let q = 0; q < 4; q++) pts.push(new THREE.Vector3(posts[j] + (q / 4) * (posts[j + 1] - posts[j]), B.y + hgt - Math.min(0.1, 0.03 * (posts[j + 1] - posts[j])) * Math.sin(Math.PI * (q / 4)) * 1.4, z));
      pts.push(new THREE.Vector3(posts[3], B.y + hgt, z));
      kit.put('rope', M.paint, shade(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.035, 3, false), 0xd8c08a, { top: 1.05, foot: 0.85, jitter: 0.08, seed: 6 }));
    }
  }
}
