// THE GREAT WALL: ROCK AND BARK (a beauty pass: the texture of what stands there). The wall's faces, the towers' masonry and the deck were each one flat colour; here they get laid courses of cut stone:
// blocks of their own tone (a running bond, mortar joints showing the body's darker colour through), chipped corners, a few hairline cracks, lichen, moss on the lower courses, stained blocks under the
// parapet, paving slabs on the deck, a talus of fallen boulders along the wall's foot, and furrowed bark on the shoulder's pines. True to the place: a weathered limestone/granite ridge wall on a
// pine hillside, where grey-green lichen and moss do gather on the damp, lower and shaded stone.
// Look only: ONE merged non-casting mesh (one draw), laid 1.5 cm proud of the existing faces (nothing grows a collider, a perch, a door or a path), no light, no words, no random number (hash01 of the place),
// nothing moves, so reduced motion shows the same frame. LOW lays courses twice as tall (about half the blocks, half the boulders), LITE (bare, rung 7 or more) lays nothing. Part of the lazy life stage
// (greatwallstagelife.js); nothing here runs at start-up.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './greatwallplan.js'; import { isBigSpot } from './greatwallplantspots.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {[number, number, number]} V3 */
/** @typedef {{ pts: V3[], top: number, bottom: number, kind: string }} Poly one flat piece: its corners (in order), the colour at its top edge and at its bottom edge (hex). */
export const SKIN = Object.freeze({ lift: 0.015, gap: 0.035, rowWall: 1.3, rowTower: 1.5, rowParapet: 0.65, slabCols: 3 });
const COOL = [0xa59880, 0x9c9078, 0xaa9d84, 0x988b72, 0xa8a086, 0x9a9680], WARM = [0xb0a07e, 0xa89677, 0xb4a584], DECK = [0xc2b79d, 0xcabfa5, 0xbfb398, 0xc7bca2, 0xb8ad94];
const MOSS = 0x77885a, LICHEN = [0xc8a850, 0xb4b88a, 0x9fb0a0], CRACK = 0x4a4236, STAIN = 0x6f6552, BOULDER = [0x8f8a7c, 0x7f7b6f, 0x9a9484, 0x867f6e];

/** 'lite' (bare or rung 7+): nothing; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function stoneLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
const shade = (/** @type {number} */ hex, /** @type {number} */ k) => new THREE.Color(hex).multiplyScalar(k).getHex();
const tilt = Math.atan(P.RIDGE.slope), cosT = Math.cos(tilt), sinT = Math.sin(tilt), MOD = 4 / cosT, N_MOD = Math.round((P.RIDGE.x1 - P.RIDGE.x0) / 4);
/** A point on the wall's tilted top: `u` along the ridge from its west end, `v` up from the slab's top, `z` across. */
const ridge = (/** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ z) => /** @type {V3} */ ([P.RIDGE.x0 + u * cosT - v * sinT, P.deckY(P.RIDGE.x0) + u * sinT + v * cosT, z]);

/** One block of cut stone from four corners, inset by the mortar gap; a few have a corner knocked off (a chip shows the mortar's tone behind it). */
function block(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {V3} */ d, /** @type {string} */ kind, /** @type {number} */ top, /** @type {number} */ bottom, /** @type {number} */ seed) {
  const lerp = (/** @type {V3} */ p, /** @type {V3} */ q, /** @type {number} */ t) => /** @type {V3} */ ([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]);
  const w = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]), iu = SKIN.gap / Math.max(0.2, w), iv = SKIN.gap / Math.max(0.2, h);
  const at = (/** @type {number} */ s, /** @type {number} */ t) => lerp(lerp(a, b, s), lerp(d, c, s), t);
  const pts = [at(iu, iv), at(1 - iu, iv), at(1 - iu, 1 - iv), at(iu, 1 - iv)];
  if (hash01(seed, w, 71) > 0.84) { // a chipped corner: one corner cut back across the diagonal
    const k = Math.floor(hash01(seed, h, 72) * 4), cut = 0.16 + 0.14 * hash01(seed, w + h, 73);
    const [p, nx, pv] = [pts[k], pts[(k + 1) % 4], pts[(k + 3) % 4]];
    pts.splice(k, 1, lerp(p, pv, cut), lerp(p, nx, cut));
  }
  return /** @type {Poly} */ ({ pts, top, bottom, kind });
}

/** The tone of a stone block: its own, by place; lower courses go mossy, some are rain-stained and some are pale. @param {number} y height over the ground, @param {number} seed */
function tone(/** @type {number} */ y, /** @type {number} */ seed, /** @type {number[]} */ pal, mossy = 1) {
  let c = pal[Math.floor(hash01(seed, 5, 81) * pal.length)];
  if (hash01(seed, 6, 82) > 0.72) c = mix(c, WARM[Math.floor(hash01(seed, 7, 83) * WARM.length)], 0.5);
  if (hash01(seed, 8, 84) > 0.88) c = shade(c, 1.12);
  else if (hash01(seed, 9, 85) > 0.86) c = mix(c, STAIN, 0.4);
  if (y < 1.1 && hash01(seed, 10, 86) < 0.7 * mossy) c = mix(c, MOSS, 0.3 + 0.35 * hash01(seed, 11, 87));
  return c;
}

/** Running-bond courses over a face. `corner(s, t)` maps a point of the face (s across 0..1 of one bay, t up) to the world; rows are `rows` (top and bottom height of each), bays are cut in `cuts` pieces of varied length. */
function course(/** @type {Poly[]} */ out, /** @type {string} */ kind, /** @type {number[][]} */ rows, /** @type {number} */ s0, /** @type {number} */ s1, /** @type {(s: number, h: number) => V3} */ at, /** @type {number} */ seed, /** @type {number[]} */ pal, /** @type {number} */ ground, /** @type {number} */ pieces, /** @type {((p: V3) => number) | null} */ inside = null) {
  rows.forEach(([hTop, hBot], r) => {
    const cuts = [s0];
    for (let k = 1; k < pieces; k++) cuts.push(s0 + (s1 - s0) * (k + (hash01(seed, r * 7 + k, 91) - 0.5) * 0.7 + (r % 2) * 0.4 - 0.2) / pieces);
    cuts.push(s1);
    for (let k = 0; k < pieces; k++) {
      const sd = seed * 13 + r * 5 + k, ya = at(cuts[k], hTop), yb = at(cuts[k], hBot), ye = at(cuts[k + 1], hBot), yd = at(cuts[k + 1], hTop);
      const base = tone(ya[1] - ground, sd, pal), top = shade(base, 1.07), bottom = shade(mix(base, STAIN, hash01(sd, 1, 92) > 0.8 ? 0.35 : 0), 0.9);
      const q = block(ya, yd, ye, yb, kind, top, bottom, sd);
      if (inside) q.pts = clip(q.pts, inside);
      if (q.pts.length >= 3 && area(q.pts) > 0.05) out.push(q);
    }
  });
}

/** The part of a convex polygon where `f` (a signed distance, positive inside) is not negative. */
function clip(/** @type {V3[]} */ pts, /** @type {(p: V3) => number} */ f) {
  const out = /** @type {V3[]} */ ([]);
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], a = f(p), b = f(q);
    if (a >= 0) out.push(p);
    if ((a >= 0) !== (b >= 0)) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]); }
  });
  return out;
}
const area = (/** @type {V3[]} */ pts) => { let s = 0; for (let i = 1; i < pts.length - 1; i++) { const u = [pts[i][0] - pts[0][0], pts[i][1] - pts[0][1], pts[i][2] - pts[0][2]], v = [pts[i + 1][0] - pts[0][0], pts[i + 1][1] - pts[0][1], pts[i + 1][2] - pts[0][2]]; s += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; } return s; };

/** The two sloping side walls of a flight of stairs (a solid masonry ramp sunk in the hill, greatwallparts.js stairs()): courses cut off along the stair's own slope. */
function rampSides(/** @type {Poly[]} */ out, /** @type {number} */ x, /** @type {number} */ zA, /** @type {number} */ yA, /** @type {number} */ zB, /** @type {number} */ yB, /** @type {number} */ w, /** @type {number} */ rowH, /** @type {number} */ seed) {
  const slope = (yB - yA) / (zB - zA), lineY = (/** @type {number} */ z) => yA + slope * (z - zA), zLo = Math.min(zA, zB), zHi = Math.max(zA, zB), ground = P.shoulderY(x) - 0.3, top = Math.max(yA, yB);
  /** @type {number[][]} */ const rows = [];
  for (let yb = ground; yb < top - 0.1; yb += rowH) rows.push([Math.min(yb + rowH, top + rowH), yb]);
  rows.reverse();
  [-1, 1].forEach((side, k) => {
    const px = x + side * (w / 2 + SKIN.lift);
    course(out, 'ramp', rows, zLo, zHi, (s, y) => [px, y, s], seed + k * 17, COOL, P.shoulderY(x), Math.round((zHi - zLo) / 2.6), (p) => lineY(p[2]) - 0.06 - p[1]);
  });
}

/** The courses of the wall's south face: absolute rows of RIDGE.rowWall, a bay (one 4 m module) at a time, down from each module's top to the ground. */
function wallFace(/** @type {Poly[]} */ out, /** @type {number} */ rowH) {
  for (let i = 0; i < N_MOD; i++) {
    const xc = P.RIDGE.x0 + 2 + i * 4, x0 = xc - 2, yTop = P.deckY(xc) - 0.5, yLow = P.shoulderY(x0) - 0.3, rows = [];
    for (let yt = yTop, yb = Math.floor(yTop / rowH) * rowH; yt > yLow + 0.05; yt = yb, yb -= rowH) { if (yt - yb < 0.18) { yb -= rowH; if (yb < yLow) yb = yLow; } rows.push([yt, Math.max(yb, yLow)]); }
    course(out, 'wall', rows.map(([a, b]) => [a, b]), 0, 4, (s, y) => [x0 + s, y, -1.3 + SKIN.lift], i + 100, COOL, P.shoulderY(xc), 2);
  }
}

/** The inner face of each parapet (two courses along the tilted top, under the crenels) and the paving of the deck (three columns of slabs). */
function deckSkin(/** @type {Poly[]} */ out, /** @type {number} */ coarse) {
  for (const [side, z, dz] of /** @type {[number, number, number][]} */ ([[-1, -2, -SKIN.lift], [1, -6, SKIN.lift]])) {
    for (let i = 0; i < N_MOD; i++) {
      const rows = coarse > 1 ? [[1.27, 0.03]] : [[1.27, 0.65], [0.65, 0.03]];
      course(out, 'parapet', rows, i * MOD, (i + 1) * MOD, (s, v) => ridge(s, v, z + dz), i * 2 + (side > 0 ? 300 : 200), COOL.map((c) => shade(c, 1.12)), P.deckY(P.RIDGE.x0 + i * 4) - 4 + 3, 2);
    }
  }
  const cols = coarse > 1 ? 2 : SKIN.slabCols, zs = Array.from({ length: cols + 1 }, (_, k) => -6 + 4 * k / cols);
  for (let c = 0; c < cols; c++) {
    let u = 0;
    for (let n = 0; u < N_MOD * MOD - 0.3; n++) {
      const len = (2.2 + 1.2 * hash01(c, n, 61)) * coarse, u1 = Math.min(N_MOD * MOD, u + len), seed = c * 977 + n;
      const base = DECK[Math.floor(hash01(seed, 3, 62) * DECK.length)], worn = c === 1 ? 1.04 : 1, top = shade(base, 1.04 * worn), bottom = shade(base, 0.95);
      const p = (/** @type {number} */ uu, /** @type {number} */ z) => ridge(uu, SKIN.lift, z), g = SKIN.gap;
      out.push({ pts: [p(u + g, zs[c] + g), p(u1 - g, zs[c] + g), p(u1 - g, zs[c + 1] - g), p(u + g, zs[c + 1] - g)].reverse(), top, bottom, kind: 'deck' });
      u = u1;
    }
  }
}

/** The three bastions' masonry: south, west and east faces, in courses from under the floor slab down to the ground. */
function towerFaces(/** @type {Poly[]} */ out, /** @type {number} */ rowH) {
  const T = P.TOWER, z0 = T.platZ0 - 0.2, z1 = T.platZ1 + 0.2, hw = (T.platW + 0.5) / 2;
  P.TOWER_XS.forEach((cx, t) => {
    const top = P.platformY(cx) - 0.32, ground = P.shoulderY(cx), low = P.shoulderY(cx - hw) - 0.3, rows = [];
    for (let yt = top; yt > low + 0.1; yt -= rowH) rows.push([yt, Math.max(yt - rowH, low)]);
    const sd = 500 + t * 40;
    course(out, 'tower', rows, 0, 2 * hw, (s, y) => [cx - hw + s, y, z1 + SKIN.lift], sd, COOL, ground, 2); // south (faces +z)
    course(out, 'tower', rows, 0, z1 - z0, (s, y) => [cx - hw - SKIN.lift, y, z1 - s], sd + 10, COOL, ground, 2); // west (faces -x)
    course(out, 'tower', rows, 0, z1 - z0, (s, y) => [cx + hw + SKIN.lift, y, z0 + s], sd + 20, COOL, ground, 2); // east (faces +x)
  });
}

/** The Gate's two tall posts: four courses on each of the four faces (the posts are 0.9 m square, drawn by greatwallparts.js gate()). */
function gatePosts(/** @type {Poly[]} */ out) {
  const G = P.GATE, y0 = P.shoulderY(G.x), z = G.zFoot + 0.4, h = 0.45 + SKIN.lift, rows = [[y0 + 4.2, y0 + 3.15], [y0 + 3.15, y0 + 2.1], [y0 + 2.1, y0 + 1.05], [y0 + 1.05, y0 - 0.1]];
  [-1, 1].forEach((side, k) => {
    const px = G.x + side * 2.5, sd = 1100 + k * 20;
    course(out, 'gate', rows, 0, 0.9, (s, y) => [px - 0.45 + s, y, z + h], sd, COOL, y0, 1); // south
    course(out, 'gate', rows, 0, 0.9, (s, y) => [px - 0.45 + s, y, z - h], sd + 4, COOL, y0, 1); // north
    course(out, 'gate', rows, 0, 0.9, (s, y) => [px - h, y, z - 0.45 + s], sd + 8, COOL, y0, 1); // west
    course(out, 'gate', rows, 0, 0.9, (s, y) => [px + h, y, z - 0.45 + s], sd + 12, COOL, y0, 1); // east
  });
}

/** The platforms' own stonework: the parapet ring's inner faces (south, west, east, two courses) and the inner faces of the four corner posts (three courses each). */
function platformSkin(/** @type {Poly[]} */ out, /** @type {number} */ coarse) {
  const T = P.TOWER, L = SKIN.lift;
  P.TOWER_XS.forEach((cx, t) => {
    const py = P.platformY(cx), rows = coarse > 1 ? [[py + 1.27, py + 0.03]] : [[py + 1.27, py + 0.65], [py + 0.65, py + 0.03]], far = 9, sd = 900 + t * 30, pal = COOL.map((c) => shade(c, 1.1));
    course(out, 'platform', rows, 0, T.platW - 0.4, (s, y) => [cx - T.platW / 2 + 0.2 + s, y, T.platZ1 - 0.2 - L], sd, pal, py - far, 2); // south ring, inner face (+0.05 from the plan's wall())
    course(out, 'platform', rows, T.platZ0 + 0.2, T.platZ1 - 0.2, (s, y) => [cx - T.platW / 2 + 0.2 + L, y, s], sd + 5, pal, py - far, 2);
    course(out, 'platform', rows, T.platZ0 + 0.2, T.platZ1 - 0.2, (s, y) => [cx + T.platW / 2 - 0.2 - L, y, s], sd + 10, pal, py - far, 2);
    if (coarse > 1) return; // LOW: the ring only
    const postRows = [[py + 2.5, py + 1.67], [py + 1.67, py + 0.83], [py + 0.83, py]];
    for (const sx of [-1, 1]) for (const [sz, dz] of [[T.platZ0 - 0.05, 1], [T.platZ1 + 0.05, -1]]) {
      const px = cx + sx * (T.platW / 2 + 0.05);
      course(out, 'platform', postRows, 0, 0.8, (s, y) => [px - sx * (0.4 + L), y, sz - 0.4 + s], sd + 20 + sx + dz, pal, py - far, 1); // the face toward the platform's middle in x
      course(out, 'platform', postRows, 0, 0.8, (s, y) => [px - 0.4 + s, y, sz + dz * (0.4 + L)], sd + 30 + sx + dz, pal, py - far, 1); // and toward its middle in z
    }
  });
}

/** Hairline cracks and lichen on the faces: found on the planned blocks (so they always lie on stone), chosen by hash of the block. */
function weathering(/** @type {Poly[]} */ out, /** @type {Poly[]} */ blocks, /** @type {number} */ coarse) {
  blocks.forEach((b, i) => {
    if (b.kind === 'deck' || b.pts.length < 4) return;
    const [p0, p1, p2, p3] = b.pts, cen = /** @type {V3} */ ([0, 1, 2].map((k) => (p0[k] + p1[k] + p2[k] + p3[k]) / 4)), w = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]), n = /** @type {V3} */ ([p0[0] - p3[0], p0[1] - p3[1], p0[2] - p3[2]]);
    const roll = hash01(i, w, 41);
    if (roll > 0.96 && coarse === 1) { // a crack: one long thin sliver across the block
      const dx = (p1[0] - p0[0]) / Math.max(w, 0.3), dz = (p1[2] - p0[2]) / Math.max(w, 0.3), a = 0.1 + 0.18 * hash01(i, 2, 42), lenY = Math.hypot(n[0], n[1], n[2]) * 0.8;
      const sx = cen[0] + dx * a * 0.5, sz = cen[2] + dz * a * 0.5;
      out.push({ pts: [[cen[0] - dx * 0.02, cen[1] + lenY * 0.5, cen[2] - dz * 0.02], [cen[0] + dx * 0.02, cen[1] + lenY * 0.5, cen[2] + dz * 0.02], [sx, cen[1] - lenY * 0.5, sz]], top: CRACK, bottom: CRACK, kind: 'crack' });
    } else if (roll < 0.03 && b.kind !== 'parapet') { // lichen: a small rosette of grey-green or ochre on the stone
      const r = 0.1 + 0.14 * hash01(i, 3, 43), col = LICHEN[Math.floor(hash01(i, 4, 44) * LICHEN.length)], ring = [];
      const ux = (p1[0] - p0[0]) / Math.max(w, 0.3), uz = (p1[2] - p0[2]) / Math.max(w, 0.3);
      for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2, rr = r * (0.75 + 0.5 * hash01(i, k, 45)); ring.push(/** @type {V3} */ ([cen[0] + ux * Math.cos(a) * rr, cen[1] + Math.sin(a) * rr * 0.8, cen[2] + uz * Math.cos(a) * rr])); }
      out.push({ pts: ring, top: shade(col, 1.05), bottom: shade(col, 0.88), kind: 'lichen' });
    }
  });
}

/** The talus along the wall's foot: boulders fallen from the old work, half sunk, between the stairs' joins (clear of the walk: they stand north of the shoulder's edge, z < 0). */
export function boulderPlan(/** @type {number} */ coarse = 1) {
  const joins = [P.GATE.x, ...P.TOWER_XS], out = [];
  for (let i = 0; i < 26 && out.length < 3 / coarse; i++) {
    const x = P.RIDGE.x0 + 3 + i * 3.9 + hash01(i, 1, 51) * 1.4;
    if (joins.some((j) => Math.abs(x - j) < 3.6) || hash01(i, 2, 52) > 0.62) continue;
    const r = 0.38 + 0.3 * hash01(i, 3, 53);
    out.push({ x: Math.round(x * 100) / 100, z: Math.round((-1.0 + (hash01(i, 4, 54) - 0.5) * 0.3) * 100) / 100, r, i });
  }
  return out;
}

function boulder(/** @type {{ x: number, z: number, r: number, i: number }} */ b) {
  const g = new THREE.IcosahedronGeometry(b.r, 1), p = g.attributes.position, seen = new Map(), col = new Float32Array(p.count * 3), c = new THREE.Color(BOULDER[b.i % BOULDER.length]);
  const y0 = P.shoulderY(b.x);
  for (let k = 0; k < p.count; k++) {
    const key = `${p.getX(k).toFixed(3)},${p.getY(k).toFixed(3)},${p.getZ(k).toFixed(3)}`;
    let m = seen.get(key);
    if (m === undefined) seen.set(key, (m = 0.8 + 0.4 * hash01(b.x + p.getX(k) * 9, b.z + p.getZ(k) * 9, b.i + Math.round(p.getY(k) * 7))));
    p.setXYZ(k, b.x + p.getX(k) * m * 1.25, y0 + Math.max(-0.1, p.getY(k) * m * 0.7) + b.r * 0.2, b.z + p.getZ(k) * m * 0.9);
    const up = Math.max(0, Math.min(1, (p.getY(k) - y0) / (b.r * 0.8))), t = c.clone().multiplyScalar(0.82 + 0.22 * up).lerp(new THREE.Color(MOSS), (1 - up) * 0.18 * hash01(b.i, 1, 55));
    col.set([t.r, t.g, t.b], k * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** Furrowed bark on the shoulder's pines: dark ridges up each of the five flats of the trunk (tapering with it) and a pale scar here and there. Returns the strips as polygons. */
export function barkPlan() {
  const out = /** @type {Poly[]} */ ([]);
  [...P.PINES, ...P.FACE_PINES].forEach((t, n) => {
    if (isBigSpot(t.x, t.z)) return; const y = P.terrainY(t.x, t.z), s = t.s; // a taller tree stands at a big spot (greatwallplants.js)
    for (let j = 0; j < 1; j += 2) {
      const ang = ((j + 0.5) / 5) * Math.PI * 2, ap = Math.cos(Math.PI / 5), at = (/** @type {number} */ h, /** @type {number} */ side) => {
        const r = (0.2 - (0.08 * h) / 1.4) * s * ap + 0.008, tx = Math.cos(ang), tz = -Math.sin(ang), w = (0.03 + 0.025 * hash01(n, j, 31)) * s * (side);
        return /** @type {V3} */ ([t.x + Math.sin(ang) * r + tx * w, y + h * s, t.z + Math.cos(ang) * r + tz * w]);
      };
      const h0 = 0.04 + 0.2 * hash01(n, j, 32), h1 = 1.0 + 0.3 * hash01(n, j, 33);
      out.push({ pts: [at(h0, -1), at(h0, 1), at(h1, 1), at(h1, -1)], top: 0x3a281c, bottom: 0x4d3828, kind: 'bark' });
    }
  });
  return out;
}

/** Everything the layer lays, as plain numbers (pieces and boulders), the same every walk. LITE: nothing. */
export function stonePlan(level = 'high') {
  if (level === 'lite') return { polys: /** @type {Poly[]} */ ([]), boulders: [] };
  const coarse = level === 'low' ? 2 : 1, polys = /** @type {Poly[]} */ ([]);
  wallFace(polys, SKIN.rowWall * coarse);
  towerFaces(polys, SKIN.rowTower * coarse);
  rampSides(polys, P.GATE.x, P.GATE.zFoot, P.shoulderY(P.GATE.x), P.GATE.zHead, P.deckY(P.GATE.x), P.GATE.w, SKIN.rowWall * coarse, 700);
  P.TOWER_XS.forEach((cx, t) => rampSides(polys, cx, P.TOWER.zFoot, P.deckY(cx), P.TOWER.zHead, P.platformY(cx), P.TOWER.stairW, SKIN.rowWall * coarse, 800 + t * 40));
  deckSkin(polys, coarse);
  platformSkin(polys, coarse);
  if (coarse === 1) gatePosts(polys);
  weathering(polys, polys.slice(), coarse);
  if (coarse === 1) polys.push(...barkPlan());
  return { polys, boulders: boulderPlan(coarse) };
}

/** The layer's one geometry: every polygon a fan of triangles in vertex colours (the top edge's colour at its higher points, the bottom's at its lower), and the boulders. */
export function stoneGeometry(/** @type {ReturnType<typeof stonePlan>} */ plan) {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), c = new THREE.Color(), c2 = new THREE.Color();
  for (const q of plan.polys) {
    const ys = q.pts.map((p) => p[1]), hi = Math.max(...ys), lo = Math.min(...ys), span = Math.max(1e-6, hi - lo);
    for (let k = 1; k < q.pts.length - 1; k++) for (const p of [q.pts[0], q.pts[k], q.pts[k + 1]]) {
      pos.push(p[0], p[1], p[2]);
      c.set(q.top).lerp(c2.set(q.bottom), 1 - (p[1] - lo) / span);
      col.push(c.r, c.g, c.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const rocks = plan.boulders.map(boulder);
  if (!rocks.length) { g.computeVertexNormals(); return g; }
  const parts = [g, ...rocks];
  const n = parts.reduce((a, x) => a + x.attributes.position.count, 0), P3 = new Float32Array(n * 3), C3 = new Float32Array(n * 3);
  let o = 0;
  for (const x of parts) { P3.set(x.attributes.position.array, o * 3); C3.set(x.attributes.color.array, o * 3); o += x.attributes.position.count; }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P3, 3));
  out.setAttribute('color', new THREE.BufferAttribute(C3, 3));
  out.computeVertexNormals();
  return out;
}

/** Adds the layer to a scene; returns what to give back (`dispose`) or null when LITE lays nothing. */
export function addStone(/** @type {THREE.Scene} */ scene, /** @type {Tier} */ tier) {
  const plan = stonePlan(stoneLevel(tier));
  if (!plan.polys.length) return null;
  const geo = stoneGeometry(plan), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'greatwall:rockbark';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false; // one box round the whole place is the whole place anyway
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  scene.add(mesh);
  let done = false;
  return { mesh, dispose() { if (done) return; done = true; scene.remove(mesh); geo.dispose(); mat.dispose(); } };
}
export { course, ridge, COOL, MOD, N_MOD, shade, mix }; // the next layer (greatwalllandmark.js) lays courses the same way
