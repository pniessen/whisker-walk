// =============================================================================
// BAMBOO MIST (beauty pass: nature corners). Four small scenes close beside the boards, each one big thing, a few middle things and a few tiny ones, the way a damp lowland bamboo grove really lays them out:
//   1. A FALLEN LOG beside the landing (the arrival view): old wood half sunk in the ground, moss painted into its upper side, rust-and-cream bracket fungi on the side the boards are, a broken branch stub, a hollow
//      far end, toadstools at its foot, a snail on top, and the kit's ferns at its ends and behind it.
//   2. A STAND OF OLD CUT CULMS beside the boards just north of it (also in the arrival view): hollow bamboo stumps of four heights with split sides and mossy feet, a bracket on the tallest, toadstools and a snail
//      at their foot, a fern behind.
//   3. A LITTLE GREBE'S NEST on the pond's rim by the south boards: a heap of weed and dead reed stems with three pale eggs, two clumps of reed blades beside it (the grebe paddles on the pond, bamboobirds.js).
//   4. DRIFTWOOD on the stream's bank by the bridge: a bleached trunk with its root splay and two branches, a second piece across it, freshwater mussel shells and pebbles at the water's edge.
// One merged mesh (vertex-painted, not casting) plus the kit's ferns (one instanced draw): two draws, no collider, no light. Nothing moves except the ferns' wind (the kit's, clock-driven; reduced motion
// holds one still frame). LOW keeps about half, LITE none. Seeded only (hash01): no random number, no clock. Part of the lazy stage: bamboomistlife.js builds it and puts it in the scene.
// =============================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as P from './bambooplan.js';
import { hash01 } from './hashmath.js';
import { litMaterial } from '../render/materials.js';
import { makeFern } from './natureplant.js';
import { tierLevel } from './bamboorockbark.js';
import { clumpPlan } from './bamboofirstview.js'; // the first-view pass's fern clumps (kept clear of)
import { col, mix, ss, vh, skin, trim, rod, bracket, toadstool, snail, strand, Soup } from './bamboocornergeo.js';

export const NC = Object.freeze({ name: 'bamboo-nc:corners', fernSeed: 5, maxTriangles: 2500 });

/** The nearest point of the boards to (x, z), as [x, z]. @param {number} x @param {number} z */
export function nearestBoard(x, z) {
  let best = [x, z], bd = Infinity;
  for (const g of P.PATHS) {
    for (const [ax, az, bx, bz] of g.segs) {
      const t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2))), px = ax + (bx - ax) * t, pz = az + (bz - az) * t;
      if (Math.hypot(x - px, z - pz) < bd) { bd = Math.hypot(x - px, z - pz); best = [px, pz]; }
    }
  }
  return best;
}

/** The unit heading from (x, z) toward the nearest boards, [x, z]. @param {number} x @param {number} z */
function toBoards(x, z) {
  const [px, pz] = nearestBoard(x, z), d = Math.hypot(px - x, pz - z) || 1;
  return [(px - x) / d, (pz - z) / d];
}

/** The corners: where each stands (the centre) and how far its parts reach, for the placement tests. */
export const CORNERS = Object.freeze([
  Object.freeze({ id: 'log', x: -37.3, z: 19.6, reach: 2.0 }),
  Object.freeze({ id: 'stumps', x: -33.3, z: 13.5, reach: 1.4 }),
  Object.freeze({ id: 'nest', x: 11.2, z: 22.4, reach: 1.1 }),
  Object.freeze({ id: 'driftwood', x: -17.8, z: 6.5, reach: 1.8 }),
]);
const at = (/** @type {string} */ id) => /** @type {{ id: string, x: number, z: number, reach: number }} */ (CORNERS.find((c) => c.id === id));

const LOG = Object.freeze({ half: 1.3, r0: 0.29, r1: 0.23, theta: -1.0 });
/** The log's frame: centre, unit axis, and the unit side that faces the boards. */
function logFrame() {
  const c = at('log'), ax = [Math.cos(LOG.theta), Math.sin(LOG.theta)], tb = toBoards(c.x, c.z);
  const s = ax[1] * tb[0] - ax[0] * tb[1] >= 0 ? -1 : 1, n = [-ax[1] * s, ax[0] * s]; // n is the perpendicular that looks toward the boards
  return { x: c.x, z: c.z, ax, n };
}

/** The kit ferns' places, [{ x, z, scale }]: at the log's two ends and behind it, one behind the stumps. Scale about 1: the kit's own size. */
export function fernPlan() {
  const f = logFrame(), st = at('stumps'), tb = toBoards(st.x, st.z);
  const first = clumpPlan(); // the first-view pass's fern clumps: ours keep a clump's width away from them
  return [
    { x: f.x - f.ax[0] * 1.4 - f.n[0] * 0.3, z: f.z - f.ax[1] * 1.4 - f.n[1] * 0.3, scale: 1 },
    { x: f.x + f.ax[0] * 1.4 - f.n[0] * 0.25, z: f.z + f.ax[1] * 1.4 - f.n[1] * 0.25, scale: 1 },
    { x: st.x - tb[0] * 0.8 + 0.2, z: st.z - tb[1] * 0.8 - 0.15, scale: 1 },
  ].map((p) => ({ x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100, scale: p.scale })).filter((p) => !first.some((c) => Math.hypot(p.x - c.x, p.z - c.z) < 1.5));
}

const keep = (/** @type {number} */ i, /** @type {number} */ level) => level >= 1 || (i % 2 === 0 && level > 0);
const GREY = [col(0x646c68), col(0x706f66), col(0x5a6460), col(0x756e60)];

/** Corner 1: the fallen log. @param {THREE.BufferGeometry[]} out @param {number} level */
function drawLog(out, level) {
  const f = logFrame(), { half, r0, r1 } = LOG, phi = Math.atan2(f.n[1], f.n[0]);
  const a = [f.x - f.ax[0] * half, 0, f.z - f.ax[1] * half], b = [f.x + f.ax[0] * half, 0, f.z + f.ax[1] * half];
  const wood = { bark: col(0x4a3b2e), bark2: col(0x806a52), moss: 1, wet: 0.5, cut: col(0xcdb98e), heart: col(0x9c7c52), hollow: true };
  out.push(rod(a, b, r0, r1, 11, wood, 10, 10)); // the log: moss painted into its upper side
  const sa = [f.x + f.ax[0] * 0.1 - f.n[0] * 0.14, 0.12, f.z + f.ax[1] * 0.1 - f.n[1] * 0.14]; // a broken branch stub standing up on the far side
  out.push(rod(sa, [sa[0] - f.n[0] * 0.2, 0.46, sa[2] - f.n[1] * 0.2], 0.055, 0.035, 12, { ...wood, hollow: false, moss: 0.7 }, 6, 2));
  const shelf = [[-0.62, 0.16, 0.13], [-0.55, 0.06, 0.1], [-0.7, 0.07, 0.085], [0.5, 0.14, 0.12], [0.58, 0.04, 0.09]]; // [along, height, radius]: two stacks on the side the boards are
  shelf.forEach(([s, y, rad], i) => {
    if (!keep(i, level)) return;
    const r = r0 + (r1 - r0) * (s / (2 * half) + 0.5), side = Math.sqrt(Math.max(0.01, r * r - y * y)) - 0.025;
    out.push(bracket(f.x + f.ax[0] * s + f.n[0] * side, y, f.z + f.ax[1] * s + f.n[1] * side, phi, rad, 20 + i));
  });
  if (level < 1) return;
  [[-0.1, 0.34, 0.034], [0.06, 0.42, 0.028], [-0.02, 0.5, 0.036]].forEach(([s, d, r], i) => out.push(...toadstool(f.x + f.ax[0] * s + f.n[0] * (r0 + d), f.z + f.ax[1] * s + f.n[1] * (r0 + d), 0, r, 30 + i)));
  const u = 0.62, rt = r0 + (r1 - r0) * u; // a snail on the top, a hair into the moss
  out.push(...snail(f.x + f.ax[0] * (u - 0.5) * 2 * half * 0.8 + f.n[0] * 0.04, rt * 0.93, f.z + f.ax[1] * (u - 0.5) * 2 * half * 0.8 + f.n[1] * 0.04, phi + 0.9, 0.03));
}

/** One cut culm: an old hollow stump, `h` tall and `r` wide, its top cut at a slant, split down one side, mossy at its foot. Returns its painted parts. @param {number} sx @param {number} sz @param {number} h @param {number} r @param {number} seed */
function stump(sx, sz, h, r, seed) {
  const N = 7, rows = [[-0.04, 1.4], [0.07, 1.12], [h * 0.5, 1.12], [h * 0.5 + 0.03, 1.0], [h, 0.94]], slant = 0.04 + 0.05 * hash01(sx, sz, seed), phi = hash01(sx, sz, seed + 1) * 6.28;
  /** @type {(row: number, k: number, k0?: number) => number[]} */
  const v = (row, k, k0 = 1) => {
    const ang = (k / N) * Math.PI * 2, f = rows[row][1] * k0 * (1 + 0.05 * (hash01(k % N, row, seed) - 0.5)), top = row === rows.length - 1 ? slant * Math.cos(ang - phi) : 0;
    return [sx + Math.cos(ang) * r * f, rows[row][0] + top, sz + Math.sin(ang) * r * f];
  };
  const wall = new Soup(), ring = new Soup(), inner = new Soup(), floor = new Soup();
  for (let j = 0; j < rows.length - 1; j++) for (let k = 0; k < N; k++) wall.quad(v(j, k), v(j, k + 1), v(j + 1, k + 1), v(j + 1, k));
  const top = rows.length - 1;
  for (let k = 0; k < N; k++) {
    ring.quad(v(top, k), v(top, k + 1), v(top, k + 1, 0.64), v(top, k, 0.64));
    const lo = (/** @type {number} */ kk) => { const p = v(top, kk, 0.6); return [p[0], p[1] - 0.14, p[2]]; };
    inner.quad(v(top, k, 0.64), v(top, k + 1, 0.64), lo(k + 1), lo(k));
    floor.tri(lo(k), lo(k + 1), [sx, rows[top][0] - 0.14, sz]);
  }
  const cul = col(0xa7a15e), grey = col(0x8f896a), nodeC = col(0x5e5a3a), mossA = col(0x3d5f2a), mossB = col(0x668a3c), crackC = col(0x3d3a26), cut = col(0xcfbd8e), rim = col(0xa08a5c), dark = col(0x1b2014), deep = col(0x0b0e08);
  const crack = Math.floor(hash01(sx, sz, seed + 2) * N);
  return [
    skin(wall.geo(), (x, y, z, _nx, ny) => {
      const h1 = vh(x, y, z, seed), ki = Math.round(((Math.atan2(z - sz, x - sx) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2 / N)) % N;
      let c = mix(cul, grey, 0.25 + 0.5 * h1 + 0.25 * ss(0.4, h, y));
      c = mix(c, nodeC, 0.6 * ss(0.05, 0, Math.abs(y - h * 0.5 - 0.015)));
      if (ki === crack) c = mix(c, crackC, 0.7 * ss(0.04, 0.2, y));
      return mix(c, mix(mossA, mossB, h1), Math.min(1, 0.95 * ss(0.3, 0.02, y) + 0.4 * ss(0.4, 0.9, ny) * h1));
    }),
    skin(ring.geo(), (x, y, z) => mix(cut, rim, 0.3 + 0.4 * vh(x, y, z, seed + 3))),
    skin(inner.geo(), (_x, y) => mix(dark, col(0x3f4a2a), ss(rows[top][0] - 0.12, rows[top][0] + 0.02, y))),
    skin(floor.geo(), () => deep),
  ];
}

/** Corner 2: the old cut culms. @param {THREE.BufferGeometry[]} out @param {number} level */
function drawStumps(out, level) {
  const c = at('stumps'), tb = toBoards(c.x, c.z), phi = Math.atan2(tb[1], tb[0]);
  const set = [[0, 0, 0.9, 0.11], [0.36, 0.14, 0.62, 0.1], [-0.3, 0.26, 1.05, 0.115], [0.16, -0.38, 0.42, 0.09]];
  set.forEach(([dx, dz, h, r], i) => { if (keep(i, level) || i === 2) out.push(...stump(c.x + dx, c.z + dz, h, r, 40 + i)); });
  out.push(bracket(c.x - 0.3 + tb[0] * 0.1, 0.5, c.z + 0.26 + tb[1] * 0.1, phi, 0.09, 50)); // on the tallest, on the side the boards are
  if (level >= 1) out.push(bracket(c.x - 0.3 + tb[0] * 0.115, 0.3, c.z + 0.26 + tb[1] * 0.115, phi + 0.3, 0.065, 51));
  if (level < 1) return;
  [[0.62, -0.08, 0.03], [0.7, -0.02, 0.022], [0.66, -0.16, 0.026]].forEach(([dx, dz, r], i) => out.push(...toadstool(c.x + dx, c.z + dz, 0, r, 55 + i)));
  out.push(...snail(c.x + 0.1, 0.0, c.z + 0.5, 2.2, 0.03));
}

/** Corner 3: the nest, its eggs and the reeds. @param {THREE.BufferGeometry[]} out @param {number} level */
function drawNest(out, level) {
  const c = at('nest'), y0 = 0.03, N = 10;
  const rings = [[0.0, 0.0], [0.2, 0.0], [0.26, 0.04], [0.23, 0.09], [0.16, 0.105], [0.1, 0.085]]; // [radius, height]: a low heap with a shallow bowl
  const bowl = new Soup();
  /** @type {(row: number, k: number) => number[]} */
  const v = (row, k) => { const a = (k / N) * Math.PI * 2, f = 1 + 0.08 * (hash01(k % N, row, 61) - 0.5); return [c.x + Math.cos(a) * rings[row][0] * f, y0 + rings[row][1], c.z + Math.sin(a) * rings[row][0] * f]; };
  for (let j = 1; j < rings.length - 1; j++) for (let k = 0; k < N; k++) bowl.quad(v(j, k), v(j, k + 1), v(j + 1, k + 1), v(j + 1, k));
  for (let k = 0; k < N; k++) bowl.tri(v(rings.length - 1, k), v(rings.length - 1, k + 1), [c.x, y0 + 0.07, c.z]);
  const straw = col(0x7b7040), reed = col(0x93885a), weed = col(0x4a5a30), mud = col(0x38342a);
  out.push(skin(bowl.geo(), (x, y, z) => { const h = vh(x, y, z, 62), k = Math.round(h * 3); return mix(mix(k === 0 ? straw : k === 1 ? reed : weed, mud, ss(y0 + 0.05, y0, y) * 0.8), straw, 0.1); }));
  const nStrands = level >= 1 ? 12 : 6;
  for (let i = 0; i < nStrands; i++) { // stems and weed laid round the heap
    const a = (i / nStrands) * Math.PI * 2 + hash01(i, 7, 63), d = 0.12 + 0.12 * hash01(i, 8, 63);
    out.push(strand(c.x + Math.cos(a) * d, y0 + 0.07 + 0.02 * hash01(i, 9, 63), c.z + Math.sin(a) * d, a + 1.4 + hash01(i, 10, 63), 0.16 + 0.1 * hash01(i, 11, 63), 0.014, i % 3 === 0 ? weed : i % 3 === 1 ? reed : straw, (hash01(i, 12, 63) - 0.5) * 0.3));
  }
  const egg = col(0xe6e0c6), stain = col(0xb8a574);
  for (let i = 0; i < 3; i++) {
    const a = 0.5 + i * 2.1, g = new THREE.SphereGeometry(1, 6, 4);
    g.scale(0.043, 0.03, 0.031);
    g.rotateY(a * 1.7);
    g.translate(c.x + Math.cos(a) * 0.05, y0 + 0.088, c.z + Math.sin(a) * 0.05);
    out.push(skin(g, (x, y, z, _nx, ny) => mix(egg, stain, 0.55 * ss(0.6, -0.4, ny) + 0.3 * vh(x, y, z, 64))));
  }
  const clumps = level >= 1 ? [[-0.42, 0.18], [0.38, 0.3]] : [[-0.42, 0.18]];
  clumps.forEach(([dx, dz], j) => out.push(reedClump(c.x + dx, c.z + dz, 70 + j)));
}

/** A clump of reed blades from one root a few centimetres wide: seven slim arching strips. @param {number} x @param {number} z @param {number} seed */
function reedClump(x, z, seed) {
  const s = new Soup();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + hash01(x, z, seed + i), lean = 0.12 + 0.2 * hash01(x, z, seed + 10 + i), hh = 0.7 + 0.35 * hash01(x, z, seed + 20 + i), w = 0.016;
    const px = Math.cos(a), pz = Math.sin(a), sx = -pz, sz = px;
    /** @type {number[][]} */ const pts = [0, 1, 2, 3].map((k) => { const t = k / 3; return [x + px * (lean * t * t + 0.02), (hh * t) + 0.035, z + pz * (lean * t * t + 0.02)]; });
    for (let k = 0; k < 3; k++) {
      const w0 = w * (1 - k / 3.4), w1 = w * (1 - (k + 1) / 3.4);
      s.quad([pts[k][0] - sx * w0, pts[k][1], pts[k][2] - sz * w0], [pts[k][0] + sx * w0, pts[k][1], pts[k][2] + sz * w0], [pts[k + 1][0] + sx * w1, pts[k + 1][1], pts[k + 1][2] + sz * w1], [pts[k + 1][0] - sx * w1, pts[k + 1][1], pts[k + 1][2] - sz * w1]);
    }
  }
  const lo = col(0x44602e), hi = col(0x91a95a);
  return skin(s.geo(), (_x, y) => mix(lo, hi, ss(0.03, 1.0, y)));
}

/** Corner 4: the driftwood, shells and pebbles. @param {THREE.BufferGeometry[]} out @param {number} level */
function drawDriftwood(out, level) {
  const c = at('driftwood'), look = { bark: col(0xb4ae9c), bark2: col(0x8c8776), moss: 0.08, wet: 0.85, cut: col(0xd5ccb2), heart: col(0xa89878) };
  const a = [c.x - 0.95, 0.09, c.z + 0.05], b = [c.x + 0.9, 0.07, c.z - 0.1];
  out.push(rod(a, b, 0.1, 0.06, 81, look, 7, 6)); // the trunk, lying along the bank
  const roots = [[-0.28, 0.2, 0.22], [-0.34, 0.12, -0.2], [-0.2, 0.3, 0.02]];
  roots.forEach(([dx, dy, dz], i) => { if (keep(i, level)) out.push(rod([a[0] + 0.05, a[1], a[2]], [a[0] + dx, a[1] + dy, a[2] + dz], 0.045, 0.012, 82 + i, look, 5, 2)); });
  out.push(rod([c.x + 0.1, 0.1, c.z - 0.02], [c.x + 0.28, 0.46, c.z + 0.2], 0.036, 0.014, 86, look, 5, 3)); // two branches
  if (level >= 1) out.push(rod([c.x - 0.35, 0.1, c.z + 0.03], [c.x - 0.5, 0.3, c.z - 0.22], 0.03, 0.012, 87, look, 5, 2));
  if (level < 1) return;
  out.push(rod([c.x - 0.1, 0.045, c.z + 0.62], [c.x + 0.62, 0.045, c.z + 0.34], 0.05, 0.035, 88, look, 6, 4)); // a shorter piece lying at an angle, its end against the trunk
  const outer = col(0x353c3b), rimC = col(0x8b8d84), nacre = col(0xc9ccc4);
  [[0.3, 0.45, 0, 0], [0.5, 0.5, 1, 1], [0.12, 0.62, 0, 2], [0.62, 0.7, 1, 3], [0.38, 0.8, 0, 4]].forEach(([dx, dz, up, i]) => { // freshwater mussel valves at the water's edge: dark outside, pearly inside
    const g = new THREE.SphereGeometry(0.055, 6, 2, 0, Math.PI * 2, 0, Math.PI / 2);
    g.scale(1, 0.4, 0.62);
    const s = skin(g, (x, y, z, _nx, ny) => (ny < 0.2 ? rimC : mix(outer, rimC, 0.35 * ss(0.0, 0.05, y) + 0.3 * vh(x, y, z, 90 + i))));
    if (up) { s.rotateX(Math.PI); s.translate(0, 0.022, 0); } else s.translate(0, 0.0, 0);
    s.rotateY(i * 1.3);
    s.translate(c.x - 0.7 + dx, 0.0, c.z + dz - 0.1);
    out.push(up ? skin(s, (x, y, z, _nx, ny) => (ny < -0.1 ? mix(nacre, rimC, 0.4 * vh(x, y, z, 95)) : mix(outer, rimC, 0.3))) : s);
  });
  for (let i = 0; i < 5; i++) { // pebbles, half sunk
    const r = 0.035 + 0.03 * hash01(i, 3, 96), g = new THREE.IcosahedronGeometry(r, 0), gc = GREY[i % GREY.length];
    g.scale(1.25, 0.6, 1);
    g.rotateY(i * 1.9);
    g.translate(c.x - 0.8 + 1.5 * hash01(i, 4, 96), r * 0.2, c.z + 0.2 + 0.7 * hash01(i, 5, 96));
    out.push(skin(g, (x, y, z) => mix(gc, col(0x2a2e2b), 0.35 * ss(0.5 * r, 0, y) + 0.2 * vh(x, y, z, 97))));
  }
}

/** All the painted pieces for `level` (1 all, 0.5 about half, 0 none): the corners' geometry before it is merged. @param {number} level */
export function corners(level) {
  /** @type {THREE.BufferGeometry[]} */ const out = [];
  if (level <= 0) return out;
  drawLog(out, level);
  drawStumps(out, level);
  drawNest(out, level);
  if (level >= 1) drawDriftwood(out, level);
  return out.map((g) => trim(g, -0.02));
}

/** Triangles in a list of geometries. @param {THREE.BufferGeometry[]} list */
export const trianglesOf = (list) => list.reduce((n, g) => n + (g.index ? g.index.count : g.attributes.position.count) / 3, 0);

/** The corners for this walk: the group to add to the scene, `update(t, cat)` for the ferns' wind, and `dispose()`. @param {{ reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null }} ctx */
export function createBambooCorners(ctx) {
  const level = tierLevel(ctx.tier), still = !!ctx.reducedMotion;
  const group = new THREE.Group();
  group.name = NC.name;
  const geos = corners(level);
  let tris = 0, draws = 0;
  /** @type {THREE.Mesh | null} */ let mesh = null;
  if (geos.length) {
    tris = trianglesOf(geos);
    mesh = new THREE.Mesh(mergeGeometries(geos), litMaterial(0xffffff, { vertexColors: true, roughness: 0.88, side: THREE.DoubleSide }));
    for (const g of geos) g.dispose();
    mesh.name = 'bamboo-nc:mesh';
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true });
    group.add(mesh);
    draws++;
  }
  const ferns = makeFern({ placements: level > 0 ? fernPlan() : [], seed: NC.fernSeed, tier: ctx.tier, reducedMotion: still, frond: 0x4d8a3e });
  if (level > 0) group.add(ferns.object);
  draws += ferns.stats.draws;
  tris += ferns.stats.count * ferns.stats.trianglesEach;
  return {
    object: group,
    info: { triangles: tris, drawCalls: draws },
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { if (!still) ferns.update(t, cat); },
    dispose() { mesh?.geometry.dispose(); /** @type {THREE.Material | undefined} */ (mesh?.material)?.dispose(); ferns.dispose(); group.clear(); },
  };
}
