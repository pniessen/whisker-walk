// =============================================================================
// VENICE, BEAUTY PASS "NATURE CORNERS" (2026-12-22). The town is all stone, brick and water; nothing living sits at the cat's height beside the lanes. Three small natural scenes, each ONE composed group
// (a big thing, some middle things, a few tiny ones), 1.5 to 3 m from a path:
//   (1) the lifted slab: an old Istrian-stone paving slab pushed up by a root, moss painted into its top, orange lichen, a dark crescent of soil under it, kit ferns at its ends, three fallen figs (wild figs really
//       seed themselves in Venetian walls and joints) and a small broken-off piece;
//   (2) the fig stump: a sawn old fig tree's stump with its annual rings, bark ridges, moss painted into the bark, orange-buff bracket fungi on the lane side, kit ferns at its foot, a garden snail on its top;
//   (3) the high-water driftwood: a bleached trunk the acqua alta left on the lagoon promenade against the kerb: grey cracked wood, salt, a root stub, barnacles, blue mussels, a green sea-lettuce tangle, a
//       cuttlefish bone, a scallop shell and a gull's feather (the lagoon's own wrack).
//   WHY THESE: wild fig, ferns (rustyback and maidenhair spleenwort grow on damp Venetian walls), garden snails, bracket fungi on old stumps, and the Adriatic's mussels, barnacles, sea lettuce and
//   cuttlefish bones are all really found in a lagoon town. No sacred site, no brand, no word.
// HOW: ONE merged vertex-painted mesh "venice:corners" (opaque, non-casting) and ONE kit fern draw ("venice:corners-ferns"): two draw calls, no collider, no light. Every number is fixed or hash01 of the
// place; no random draw. Moss, lichen, rings and grain are painted into the surfaces (vertex colour), never separate lumps. The ferns sway with the kit's wind (the walk time passed in); reduced motion holds
// the kit's still frame. LOW builds coarser shapes and leaves out the tiny finds (at most half); LITE (bare, rung 7+) builds none. Lazy stage only (venicestageb.js life).
// =============================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { stoneLevel } from './venicestone.js';

/** @typedef {import('./venicestone.js').Tier} Tier */
/** @typedef {[number, number, number]} V3 */

export const CORNERS = Object.freeze({ maxTriangles: 2500, drawCalls: 2 });
/** Where each group stands (x, z), the way it faces (yaw) and its footprint radius: all on bare paving, 1.5 to 3 m from a path and clear of every wall, lamp, find and job spot. */
export const SPOTS = Object.freeze([
  Object.freeze({ id: 'slab', x: -3.3, z: 19.9, yaw: 0.35, r: 1.2 }),
  Object.freeze({ id: 'stump', x: 3.25, z: 19.7, yaw: 0, r: 1.0 }),
  Object.freeze({ id: 'driftwood', x: -12.2, z: 26.1, yaw: 0.04, r: 1.15 }),
]);
const Y0 = 0.012; // the paving's top, near enough (the old stones are at 0.005 to 0.024)

// ---- colours ---------------------------------------------------------------------------------------------------------------------------------------
const _c = new THREE.Color();
const mixHex = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => { const k = Math.max(0, Math.min(1, t)); return _c.setHex(a).lerp(new THREE.Color(b), k).getHex(); };
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Smooth value noise, 0 to 1. */
function n2(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ s) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = smooth(0, 1, x - ix), fy = smooth(0, 1, y - iy);
  const a = hash01(ix, iy, s), b = hash01(ix + 1, iy, s), c = hash01(ix, iy + 1, s), d = hash01(ix + 1, iy + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const MOSS = [0x587838, 0x6b8a40, 0x7a9a48, 0x4f6e30];
const mossColour = (/** @type {number} */ n) => mixHex(MOSS[Math.floor(n * 3.99)], MOSS[Math.floor(((n * 7.3) % 1) * 3.99)], 0.5);

// ---- geometry --------------------------------------------------------------------------------------------------------------------------------------
const _tmp = new THREE.Color();
/** An indexed grid of (rows + 1) x (cols + 1) points, each [x, y, z, hex]; `wrap` joins the last column to the first. */
function grid(/** @type {[number, number, number, number][][]} */ rows, wrap = false) {
  const cols = rows[0].length, pos = [], col = [], idx = [];
  for (const row of rows) for (const [x, y, z, hex] of row) { pos.push(x, y, z); _tmp.setHex(hex); col.push(_tmp.r, _tmp.g, _tmp.b); }
  const span = wrap ? cols : cols - 1;
  for (let j = 0; j < rows.length - 1; j++) {
    for (let i = 0; i < span; i++) {
      const a = j * cols + i, b = j * cols + ((i + 1) % cols), c = (j + 1) * cols + i, d = (j + 1) * cols + ((i + 1) % cols);
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}
/** A solid of revolution round a vertical axis at (cx, cz): rows go up; `at(row)` gives { y, r (a function of the angle), hex (a function of the angle) }. */
function lathe(/** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ sides, /** @type {{ y: number, r: (a: number) => number, hex: (a: number) => number }[]} */ rows) {
  return grid(rows.map(({ y, r, hex }) => Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * Math.PI * 2, rr = r(a);
    return /** @type {[number, number, number, number]} */ ([cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr, hex(a)]);
  })), true);
}
/** An ellipsoid (a fruit, a shell, a stone), `hex(nx, ny, nz)` gives its colour by the unit normal; turned by `yaw` and `pitch`. */
function blob(/** @type {V3} */ at, /** @type {V3} */ rad, /** @type {number} */ yaw, /** @type {(nx: number, ny: number, nz: number) => number} */ hex, /** @type {number} */ seg = 6, pitch = 0) {
  const rows = [], rings = Math.max(3, Math.round(seg * 0.7));
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  for (let j = 0; j <= rings; j++) {
    const v = (j / rings) * Math.PI, row = [];
    for (let i = 0; i < seg; i++) {
      const u = (i / seg) * Math.PI * 2, nx = Math.sin(v) * Math.cos(u), ny = Math.cos(v), nz = Math.sin(v) * Math.sin(u);
      let x = nx * rad[0], y = ny * rad[1], z = nz * rad[2];
      const y2 = y * cp - z * sp; z = y * sp + z * cp; y = y2;
      row.push(/** @type {[number, number, number, number]} */ ([at[0] + x * cy + z * sy, at[1] + y, at[2] - x * sy + z * cy, hex(nx, ny, nz)]));
    }
    rows.push(row);
  }
  return grid(rows, true);
}
/** A flat fan (a bracket fungus, a scallop, a feather): `pts` outline from the root point `c`, two-sided. */
function fan(/** @type {V3} */ c, /** @type {V3[]} */ outline, /** @type {number} */ top, /** @type {number} */ edge, /** @type {number} */ under) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  const put = (/** @type {V3} */ p, /** @type {number} */ h) => { pos.push(...p); _tmp.setHex(h); col.push(_tmp.r, _tmp.g, _tmp.b); };
  for (let i = 0; i < outline.length - 1; i++) {
    put(c, top); put(outline[i], edge); put(outline[i + 1], edge); // up side
    put(c, under); put(outline[i + 1], under); put(outline[i], under); // down side
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
/** A grid made flat-shaded: every triangle takes the mean of its three colours, so painted patches (moss, lichen, cracks) have crisp edges instead of a smear. */
function flat(/** @type {THREE.BufferGeometry} */ g) {
  const o = g.toNonIndexed(), c = o.attributes.color;
  for (let i = 0; i + 2 < c.count; i += 3) for (let k = 0; k < 3; k++) {
    const m = (c.getComponent(i, k) + c.getComponent(i + 1, k) + c.getComponent(i + 2, k)) / 3;
    c.setComponent(i, k, m); c.setComponent(i + 1, k, m); c.setComponent(i + 2, k, m);
  }
  return o;
}
/** A grid geometry turned to non-indexed with normals, so a merge of fans and grids is uniform. */
function done(/** @type {THREE.BufferGeometry} */ g) {
  const o = g.index ? g.toNonIndexed() : g;
  o.computeVertexNormals();
  for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'color'].includes(k)) o.deleteAttribute(k);
  return o;
}

// ---- (1) the lifted slab ----------------------------------------------------------------------------------------------------------------------------
const STONE_A = 0xb9ad98, STONE_B = 0xa39784, LICHEN = 0xd9a23a, SOIL = 0x3d2c1f;
/** An old paving slab lifted at one corner by a root, moss painted into its top (thick from the damp edge, none on the rim), lichen spots, a dark crescent of earth under the raised side. */
function slab(/** @type {{ x: number, z: number, yaw: number }} */ s, /** @type {boolean} */ low) {
  const W = 1.55, D = 1.0, nx = low ? 4 : 9, nz = low ? 3 : 6, parts = [];
  const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw);
  const place = (/** @type {number} */ lx, /** @type {number} */ ly, /** @type {number} */ lz) => /** @type {V3} */ ([s.x + lx * cy + lz * sy, Y0 + ly, s.z - lx * sy + lz * cy]);
  /** the slab's height at a local spot: lifted at its far corner, level near the cat's side, soft rounded rim */
  const lift = (/** @type {number} */ lx, /** @type {number} */ lz) => 0.05 + 0.24 * smooth(-0.15, 1, (lx / W + 0.5) * 0.75 + (-lz / D + 0.5) * 0.4) + 0.012 * (n2(lx * 4, lz * 4, 3) - 0.5);
  /** @type {[number, number, number, number][][]} */ const top = [];
  for (let j = 0; j <= nz; j++) {
    const row = [];
    for (let i = 0; i <= nx; i++) {
      const lx = (i / nx - 0.5) * W * (1 + 0.04 * Math.sin(j * 2.1)), lz = (j / nz - 0.5) * D;
      const edge = Math.min(i, nx - i, j, nz - j) === 0, rim = smooth(0, 0.28, Math.min(W / 2 - Math.abs(lx), D / 2 - Math.abs(lz)));
      const patch = n2(lx * 3.2 + 4, lz * 3.2 + 9, 21) * 0.7 + n2(lx * 9, lz * 9, 22) * 0.3;
      const moss = smooth(0.5, 0.56, patch) * smooth(0, 0.12, rim) * (edge ? 0.45 : 1) * 0.96;
      const rock = mixHex(STONE_A, STONE_B, n2(lx * 5, lz * 5, 23));
      const lich = smooth(0.78, 0.86, n2(lx * 11 + 2, lz * 11, 24)) * (1 - moss);
      const hex = mixHex(mixHex(rock, LICHEN, lich * 0.8), mossColour(n2(lx * 6, lz * 6, 25)), moss);
      const [x, y, z] = place(lx, lift(lx, lz) + (edge ? 0 : 0.02 * moss), lz);
      row.push(/** @type {[number, number, number, number]} */ ([x, y, z, hex]));
    }
    top.push(row);
  }
  parts.push(flat(grid(top)));
  // the four edge faces, down into the paving: stone on the sides, damp green low on the lifted side
  const wall = (/** @type {[number, number, number, number][]} */ run, /** @type {boolean} */ flip) => {
    const bottom = run.map(([x, , z]) => /** @type {[number, number, number, number]} */ ([x, Y0 - 0.02, z, 0x2f271e]));
    const topRun = run.map(([x, y, z, h]) => /** @type {[number, number, number, number]} */ ([x, y, z, mixHex(h, STONE_B, 0.4)]));
    return grid(flip ? [bottom, topRun] : [topRun, bottom]);
  };
  const row = (/** @type {number} */ j) => top[j], colAt = (/** @type {number} */ i) => top.map((r) => r[i]);
  parts.push(wall(row(0), true), wall(row(nz), false), wall(colAt(0), false), wall(colAt(nx), true));
  // the soil crescent under the lifted side (dark, flat, outside the slab's edge) and a small broken-off piece
  parts.push(blob(place(W * 0.3, 0.012, -D * 0.55), [0.75, 0.06, 0.26], s.yaw, (_a, ny) => mixHex(SOIL, 0x5d4632, ny * 0.8), 5));
  parts.push(blob(place(-W * 0.58, 0.04, D * 0.58), [0.26, 0.1, 0.18], s.yaw + 0.5, (nx, ny, nz) => mixHex(mixHex(STONE_A, STONE_B, nz * 0.5 + 0.5), 0x6d8c3a, smooth(0.62, 0.74, ny * 0.5 + n2(nx * 3, nz * 3, 26) * 0.6)), 6, 0.08));
  return parts;
}
/** The three fallen figs (purple, a pale bloom, a short stalk) and the pebbles round the slab: the tiny finds. */
function figs(/** @type {{ x: number, z: number }} */ s) {
  /** @type {THREE.BufferGeometry[]} */ const parts = [];
  const fig = (/** @type {number} */ dx, /** @type {number} */ dz, /** @type {number} */ yaw, /** @type {number} */ k) => parts.push(blob([s.x + dx, Y0 + 0.032 * k, s.z + dz], [0.026 * k, 0.034 * k, 0.026 * k], yaw, (_x, ny) => mixHex(0x4a2740, 0x8a5a7a, ny > 0.55 ? 0.7 : Math.max(0, ny) * 0.35), 5, 0.5));
  fig(0.6, 0.78, 0.4, 1.6); fig(0.82, 0.56, 1.9, 1.45); fig(0.36, 0.98, 3.1, 1.5);
  return parts;
}

// ---- (2) the fig stump ------------------------------------------------------------------------------------------------------------------------------
const STUMP_R = 0.36, STUMP_H = 0.55, BARK = 0x66503c, BARK_HI = 0x907a5e, WOOD = 0xd8c08e, WOOD_RING = 0xa98a58;
/** A sawn fig stump: root flare and buttress ridges, bark in ridges with moss painted into it (thick on the shady, damp side and into the folds), a top with annual rings and a dark heart, a little moss on its rim. */
function stump(/** @type {{ x: number, z: number }} */ s, /** @type {boolean} */ low) {
  const sides = low ? 6 : 10, R = STUMP_R, H = STUMP_H, parts = [];
  const rad = (/** @type {number} */ y, /** @type {number} */ a) => R * (1 + 0.55 * Math.exp(-y * 9) * (0.55 + 0.45 * Math.cos(3 * a + 0.6))) * (1 + 0.07 * (n2(a * 2.1, y * 3, 31) - 0.5) + 0.03 * Math.sin(a * 7));
  const bark = (/** @type {number} */ y, /** @type {number} */ a) => {
    const ridge = smooth(0.35, 0.65, 0.5 + 0.5 * Math.sin(a * 12 + n2(a * 1.5, y * 4, 32) * 4)), base = mixHex(BARK, BARK_HI, ridge * 0.55 + n2(a * 3, y * 7, 33) * 0.25);
    const damp = smooth(-0.1, 0.9, Math.cos(a - 3.4)) * 0.55 + (1 - smooth(0, 0.34, y)) * 0.45 + (1 - ridge) * 0.18; // the shady side (away from the sun, toward the wall), the foot, the folds
    const moss = smooth(0.5, 0.58, damp + (n2(a * 2.4, y * 6, 34) - 0.5) * 0.7);
    return mixHex(base, mossColour(n2(a * 3.1, y * 9, 35)), moss * 0.95);
  };
  const ys = low ? [-0.04, 0.12, H] : [-0.04, 0.05, 0.16, 0.3, 0.45, H];
  const rows = ys.map((y) => ({ y: Y0 + y + (y === H ? 0.03 * 0 : 0), r: (/** @type {number} */ a) => rad(y, a), hex: (/** @type {number} */ a) => bark(y, a) }));
  // the sawn top: the rim, then rings of pale and darker wood, a dish toward a dark heart
  const topY = Y0 + H;
  const ring = (/** @type {number} */ k, /** @type {number} */ dy) => ({
    y: topY - dy,
    r: (/** @type {number} */ a) => rad(H, a) * k,
    hex: (/** @type {number} */ a) => {
      const wood = mixHex(WOOD, WOOD_RING, (Math.floor(k * 6) % 2) * 0.6 + n2(a * 2, k * 5, 36) * 0.25);
      const m = k > 0.62 ? smooth(0.5, 0.8, n2(a * 2.2, 17, 37)) * 0.8 : 0;
      return k < 0.12 ? 0x4a3a2a : mixHex(wood, mossColour(n2(a * 4, 3, 38)), m);
    },
  });
  rows.push(ring(0.97, 0), ring(0.9, 0.006), ring(0.75, 0.012), ring(0.55, 0.018), ring(0.34, 0.022), ring(0.16, 0.026), ring(0, 0.03));
  parts.push(flat(lathe(s.x, s.z, sides, rows)));
  return parts;
}
/** Bracket fungi on the lane side of the stump: three half-discs, stacked and each a little smaller, orange-buff with a cream rim and a pale underside. */
function brackets(/** @type {{ x: number, z: number }} */ s) {
  /** @type {THREE.BufferGeometry[]} */ const parts = [];
  [[0.2, 0.15, 2.45], [0.32, 0.12, 2.85], [0.42, 0.095, 2.1]].forEach(([h, R, face], k) => {
    const r0 = STUMP_R * (1 + 0.55 * Math.exp(-h * 9)) * 0.96, d = [Math.cos(face), Math.sin(face)], t = [-d[1], d[0]], n = 6;
    // a thick shelf: a sloped top, a cream rim band and a pale underside, all grown out of the bark (the root is sunk into it)
    const rowsTop = [], rim = [], under = [];
    for (let i = 0; i <= n; i++) {
      const th = -Math.PI / 2 + (i / n) * Math.PI, w = R * (0.9 + 0.1 * Math.cos(th * 2 + k)), e = [s.x + d[0] * (r0 - 0.02) + d[0] * Math.cos(th) * w + t[0] * Math.sin(th) * w * 1.3, s.z + d[1] * (r0 - 0.02) + d[1] * Math.cos(th) * w + t[1] * Math.sin(th) * w * 1.3];
      const band = Math.floor(Math.hypot(Math.cos(th), Math.sin(th)) * 3) % 2;
      rowsTop.push([/** @type {[number, number, number, number]} */ ([s.x + d[0] * (r0 - 0.03) + t[0] * Math.sin(th) * 0.03, Y0 + h + 0.035, s.z + d[1] * (r0 - 0.03) + t[1] * Math.sin(th) * 0.03, 0xb3743a]),
        /** @type {[number, number, number, number]} */ ([(s.x + d[0] * (r0 - 0.03) + e[0]) / 2, Y0 + h + 0.03, (s.z + d[1] * (r0 - 0.03) + e[1]) / 2, band ? 0xc98846 : 0xa86a34]),
        /** @type {[number, number, number, number]} */ ([e[0], Y0 + h + 0.004, e[1], 0xe3b668])]);
      rim.push([/** @type {[number, number, number, number]} */ ([e[0], Y0 + h + 0.004, e[1], 0xf0dfb4]), /** @type {[number, number, number, number]} */ ([e[0], Y0 + h - 0.016, e[1], 0xe8d8b0])]);
      under.push([/** @type {[number, number, number, number]} */ ([e[0], Y0 + h - 0.016, e[1], 0xe8d8b0]), /** @type {[number, number, number, number]} */ ([s.x + d[0] * (r0 - 0.03), Y0 + h - 0.006, s.z + d[1] * (r0 - 0.03), 0xd9c9a0])]);
    }
    const byRow = (/** @type {[number, number, number, number][][]} */ cols) => cols[0].map((_, r) => cols.map((c) => c[r]));
    parts.push(grid(byRow(rowsTop)), grid(byRow(rim)), grid(byRow(under)));
  });
  return parts;
}
/** A garden snail on the stump's top: a coiled brown banded shell and a pale body with a head up, tiny but plain at two metres. */
function snail(/** @type {V3} */ at, /** @type {number} */ yaw) {
  const body = blob([at[0], at[1] + 0.006, at[2]], [0.045, 0.012, 0.011], yaw, (_x, ny) => mixHex(0xb8a78a, 0xd6c8ad, ny), 5);
  const shell = blob([at[0] - Math.cos(yaw) * 0.006, at[1] + 0.024, at[2] + Math.sin(yaw) * 0.006], [0.021, 0.021, 0.014], yaw + Math.PI / 2, (nx, ny, nz) => mixHex(0x9b6a3a, 0xd2a066, 0.5 + 0.5 * Math.sin((Math.atan2(ny, nx) + nz) * 5)), 8, 0.2);
  return [body, shell];
}

// ---- (3) the high-water driftwood -------------------------------------------------------------------------------------------------------------------
const DRIFT = [0xb39f86, 0xc8b79c, 0x9a8670, 0xd6c9b2];
/** A bleached trunk lying along the kerb: grey cracked wood in long grooves, salt on its upper side, a knot, two broken stubs and a pale sawn-off end, a root end with thick buttresses. */
function trunk(/** @type {{ x: number, z: number, yaw: number }} */ s, /** @type {boolean} */ low) {
  const L = 2.4, Rr = 0.2, sides = low ? 6 : 10, rings = low ? 5 : 8, parts = [];
  const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw);
  const world = (/** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ v) => /** @type {V3} */ ([s.x + u * cy + v * sy, Y0 + y, s.z - u * sy + v * cy]);
  const radius = (/** @type {number} */ t, /** @type {number} */ a) => Rr * (1.28 - 0.5 * t + 0.55 * Math.exp(-t * 14) * Math.max(0, Math.cos(3 * a + 1)) + 0.1 * Math.sin(t * 11)) * (1 + 0.08 * (n2(a * 1.8, t * 6, 41) - 0.5));
  const wood = (/** @type {number} */ t, /** @type {number} */ a) => {
    const col = Math.round((a / (Math.PI * 2)) * 10) % 10, streak = hash01(col, 7, 46), crack = smooth(0.7, 0.78, n2(a * 5 + 1, t * 14, 45)), base = mixHex(mixHex(DRIFT[Math.floor(n2(t * 5, 2, 43) * 3.99)], DRIFT[2], streak * 0.8), 0x3a2f26, crack * 0.85 + (streak > 0.8 ? 0.3 : 0));
    const salt = smooth(0.1, 0.9, Math.sin(a)) * 0.4 * smooth(0.3, 0.7, n2(t * 6, a * 2, 44)); // the upper side whitened (a = pi/2 is up)
    return mixHex(base, 0xf0ece2, salt);
  };
  const yc = (/** @type {number} */ t) => 0.82 * Rr * (1.28 - 0.5 * t) + 0.008 * Math.sin(t * Math.PI); // the axis's height: the wood sinks a little into the paving
  /** a point on the wood's skin at length t (0 to 1) and angle a (pi/2 is the top; cos a is toward the kerb) */
  const surf = (/** @type {number} */ t, /** @type {number} */ a, /** @type {number} */ out = 0) => { const r = radius(t, a) + out; return world((t - 0.5) * L, yc(t) + Math.sin(a) * r, Math.cos(a) * r); };
  const rowsOf = (/** @type {number} */ j) => {
    const t = j / rings;
    return Array.from({ length: sides }, (_, i) => {
      const a = (i / sides) * Math.PI * 2, p = surf(t, a);
      return /** @type {[number, number, number, number]} */ ([p[0], Math.max(p[1], Y0 - 0.03), p[2], wood(t, a)]);
    });
  };
  const topAt = (/** @type {number} */ t, /** @type {number} */ v) => yc(t) + Math.sqrt(Math.max(0, radius(t, Math.PI / 2) ** 2 - v * v));
  const rowsA = Array.from({ length: rings + 1 }, (_, j) => rowsOf(j));
  // the two ends: pale sawn wood with rings at the thin end, a dark broken root face at the thick end
  const capOf = (/** @type {number} */ j, /** @type {boolean} */ sawn) => {
    const ring = rowsA[j], mid = ring.reduce((m, p) => [m[0] + p[0] / sides, m[1] + p[1] / sides, m[2] + p[2] / sides], [0, 0, 0]);
    const mk = (/** @type {number} */ k, /** @type {number} */ hex) => ring.map(([x, y, z]) => /** @type {[number, number, number, number]} */ ([mid[0] + (x - mid[0]) * k, mid[1] + (y - mid[1]) * k, mid[2] + (z - mid[2]) * k, hex]));
    return sawn ? [ring.map(([x, y, z]) => /** @type {[number, number, number, number]} */ ([x, y, z, 0xc9b690])), mk(0.7, 0xa88f66), mk(0.35, 0xc9b690), mk(0, 0x6b563c)] : [ring.map(([x, y, z]) => /** @type {[number, number, number, number]} */ ([x, y, z, 0x5a4a3a])), mk(0.6, 0x4a3b2c), mk(0, 0x2f261d)];
  };
  parts.push(flat(grid(rowsA, true)), flat(grid(capOf(rings, true), true)), flat(grid(capOf(0, false), true)));
  // a broken stub (branch) and a knot, the branch pointing up and out on the lane side
  if (!low) {
    const t = 0.58, base = surf(t, 1.9, -0.03), tip = world((t - 0.5) * L + 0.05, yc(t) + 0.36, -0.12);
    const stub = Array.from({ length: 4 }, (_, j) => Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2, k = j / 3, r = 0.05 * (1 - 0.3 * k);
      return /** @type {[number, number, number, number]} */ ([base[0] + (tip[0] - base[0]) * k + Math.cos(a) * r, base[1] + (tip[1] - base[1]) * k + 0.0, base[2] + (tip[2] - base[2]) * k + Math.sin(a) * r, j === 3 ? 0xc9b690 : wood(0.6, a)]);
    }));
    parts.push(grid(stub, true));
  }
  return { parts, world, surf, topAt, L };
}
/** Barnacles (small white cones) and blue mussels (dark half-shells) on and beside the trunk's thick end, where the water left them. */
function shells(/** @type {ReturnType<typeof trunk>} */ tr, /** @type {boolean} */ low) {
  const { world } = tr, parts = [], rnd = (/** @type {number} */ k, /** @type {number} */ s) => hash01(k, s, 51);
  if (!low) {
    for (let k = 0; k < 4; k++) {
      const t = 0.02 + rnd(k, 1) * 0.28, a = 0.5 + rnd(k, 2) * 2.0 + (k % 3 === 0 ? 2.2 : 0), p = tr.surf(t, a, -0.004);
      parts.push(blob([p[0], p[1], p[2]], [0.022, 0.018, 0.022], 0, (_x, ny) => mixHex(0xcfc9bb, 0xf3efe6, ny), 4));
    }
  }
  const mus = [[-0.62, 0.27, 0.35], [-0.5, -0.27, 2.4], [-0.76, -0.3, 1.1], [-0.3, 0.3, 5.0]];
  for (const [u, v, yaw] of low ? mus.slice(0, 2) : mus) {
    const p = world(u, 0.004, v);
    parts.push(blob([p[0], p[1], p[2]], [0.047, 0.018, 0.025], yaw, (nx, ny) => mixHex(0x232b3d, 0x6a7a96, Math.max(0, ny) * 0.5 + (nx > 0.7 ? 0.2 : 0)), 6, -0.12));
  }
  return parts;
}
/** The wrack: a green sea-lettuce tangle draped over the trunk's thick end and the kerb side (touching the wood), a cuttlefish bone, a scallop and a gull's feather on the paving. */
function wrack(/** @type {ReturnType<typeof trunk>} */ tr) {
  const { world } = tr, parts = [];
  // sea lettuce: four tapering, wavy-edged ribbons lying over the wood's thick end and down to the stone (two toward the kerb, two toward the path), in two greens
  [[-0.95, 0.5, 0.5], [-0.8, -0.38, 0.4], [-0.62, 0.62, 0.55], [-0.5, -0.3, 0.3]].forEach(([u0, reach, hw], k) => {
    const rows = [], tt = (u0 + 1.2) / 2.4;
    for (let j = 0; j <= 7; j++) {
      const t = j / 7, vv = 0.02 + t * reach, wid = hw * 0.3 * (1 - 0.7 * t) * (0.8 + 0.3 * Math.sin(j * 2.3 + k)), cu = u0 + Math.sin(t * 4 + k * 1.7) * 0.05;
      const y = Math.max(0.012, tr.topAt(tt, vv) + 0.014);
      const hex = mixHex(0x2c6e36, 0x86b95a, 0.2 + 0.55 * hash01(k, j, 53));
      rows.push([world(cu - wid, y, vv), world(cu + wid, y + 0.01 * Math.sin(j + k), vv)].map((p) => /** @type {[number, number, number, number]} */ ([p[0], p[1], p[2], hex])));
    }
    parts.push(grid(rows));
  });
  const pb = world(-0.42, 0, -0.34); // the cuttlefish bone: a pale oval lens
  parts.push(blob([pb[0], pb[1] + 0.004, pb[2]], [0.07, 0.008, 0.032], 0.5, (_x, ny, nz) => mixHex(0xe4dcc8, 0xf8f4e8, Math.abs(nz) * 0.5 + ny * 0.3), 6));
  const ps = world(0.22, 0.006, -0.33); // the scallop: a ribbed fan, lying hollow side down
  const out = [], n = 8;
  for (let i = 0; i <= n; i++) { const th = (-0.5 + i / n) * 2.0, r = 0.05 * (0.96 + 0.06 * Math.cos(i * 3)); out.push(/** @type {V3} */ ([ps[0] + Math.sin(th) * r * 1.0, ps[1] - 0.004, ps[2] + Math.cos(th) * r])); }
  parts.push(fan([ps[0], ps[1] + 0.02, ps[2] - 0.004], out, 0xe9b98e, 0xf2d3b4, 0xf1e6d6));
  const bladeL = []; // the gull's feather: a grey-white curved blade with a dark tip, lying on the stone
  for (let j = 0; j <= 4; j++) { const t = j / 4, w = 0.018 * Math.sin(Math.PI * (0.2 + 0.7 * t)); bladeL.push([world(0.5 + t * 0.2, 0.003, -0.3 - t * 0.04 - w), world(0.5 + t * 0.2, 0.003, -0.3 - t * 0.04 + w)]); }
  parts.push(grid(bladeL.map((pair, j) => pair.map((p) => /** @type {[number, number, number, number]} */ ([p[0], p[1], p[2], j === 4 ? 0x4b4f58 : 0xe7e6e2])))));
  return parts;
}

// ---- the whole layer --------------------------------------------------------------------------------------------------------------------------------
/** The merged geometry of all three groups for a level ('high' or 'low'). */
export function cornerGeometry(/** @type {'high' | 'low'} */ level) {
  const low = level === 'low', [A, B, C] = SPOTS;
  /** @type {THREE.BufferGeometry[]} */ const parts = [];
  parts.push(...slab(A, low));
  if (!low) parts.push(...figs(A));
  parts.push(...stump(B, low));
  parts.push(...brackets(B));
  if (!low) parts.push(...snail([B.x + 0.04, Y0 + 0.5 - 0.0 + 0.0, B.z - 0.02], 0.8));
  const t = trunk(C, low);
  parts.push(...t.parts, ...shells(t, low));
  if (!low) parts.push(...wrack(t));
  return mergeGeometries(parts.map(done));
}
/** Where the kit's ferns stand: at the slab's two ends and at the stump's foot, on the lane side (the kit's own size, never enlarged). */
export function fernPlacements() {
  const [A, B] = SPOTS;
  return [
    { x: A.x - 0.78, z: A.z + 0.12, scale: 1, yaw: 0.4 }, { x: A.x + 0.76, z: A.z - 0.5, scale: 0.9, yaw: 2.2 },
    { x: B.x - 0.8, z: B.z + 0.25, scale: 1, yaw: 1.1 }, { x: B.x + 0.55, z: B.z + 0.5, scale: 0.85, yaw: 3.0 },
  ];
}
const triCount = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
export { triCount as cornerTriangles };

/** Lays the corners (one mesh, plus the kit's ferns when they have loaded) into the scene; null on LITE. Returns { mesh, update(t, cat), dispose() }.
 * @param {THREE.Scene} scene @param {Tier} tier @param {boolean} [reducedMotion] */
export function addCorners(scene, tier, reducedMotion = false) {
  const level = stoneLevel(tier);
  if (level === 'lite') return null;
  const geo = cornerGeometry(level), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.93, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'venice:corners';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  scene.add(mesh);
  /** @type {{ object: THREE.Object3D, update: (t: number, cat?: { x: number, z: number } | null) => void, dispose: () => void } | null} */ let ferns = null;
  let done = false;
  import('./natureplant.js').then(({ makeFern }) => {
    if (done) return;
    ferns = makeFern({ placements: fernPlacements(), colours: [0x4a8a3c], seed: 5, tier: level, reducedMotion });
    ferns.object.name = 'venice:corners-ferns';
    scene.add(ferns.object);
  }).catch(() => {});
  return {
    mesh,
    get ferns() { return ferns; },
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { ferns?.update(t, cat ?? undefined); },
    dispose() {
      if (done) return;
      done = true;
      scene.remove(mesh);
      geo.dispose();
      mat.dispose();
      if (ferns) { scene.remove(ferns.object); ferns.dispose(); }
    },
  };
}
