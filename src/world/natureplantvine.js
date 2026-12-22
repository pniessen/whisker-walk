// NATURE KIT, PLANTS: THE CLIMBER. makeVine is a climber lying flat ON a wall (bougainvillea, and with other colours a wisteria-like or a rambling rose): two or three thin woody stems from one foot that wander
// up and sideways and fork, every stem carrying leaves and clusters of three small papery bracts (each cluster its own little cup), sparse low down and thicker toward the top, with loose ends trailing off
// the upper stems. No lumps: every leaf and every cluster sits ON a stem. The bracts take the instance colour (the palette, or the placement's `colour`); the wood and the leaves do not.
// One instanced draw, like the other builders (natureplantbase.js). Pure: the mesher and a seeded stream, no clock, no random number. Docs: docs/nature-kit/plants.md.
import { createMesher, rgb, lerp3, stream, clamp, unit, cross, madd, along } from './natureplantgeo.js';
import { assemble, tierName } from './natureplantbase.js';
import { shadowShape } from './natureplantfar.js';
import { softLeaf } from './natureplantwoody.js';

/** @typedef {import('./natureplantbase.js').PlantOptions} PlantOptions */
/** @typedef {import('./natureplantgeo.js').V3} V3 */
/** @typedef {{ pts: V3[], w: [number, number], kind: 'stem' | 'branch' | 'trail' }} VineStem */
const TAU = Math.PI * 2;
const SHADE = /** @type {V3} */ ([0.72, 0.68, 0.7]), WHITE = /** @type {V3} */ ([1, 1, 1]), OUT = /** @type {V3} */ ([0, 0, 1]);
const Z = 0.04; // how far the stems lie off the wall

/** Two unit vectors across `n`. @param {V3} n @returns {[V3, V3]} */
function basis(n) {
  const u = unit(cross(n, Math.abs(n[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0]));
  return [u, cross(n, u)];
}

/**
 * The climber's frame before it is meshed: its stems (`stem` from the foot, `branch` forked off a stem, `trail` a loose end hanging off a high one), its leaves and its bract clusters, each ON a stem.
 * Pure and seeded; makeVine meshes it and the tests read it. @param {PlantOptions & { width?: number, height?: number }} o
 * @returns {{ stems: VineStem[], leaves: { p: V3, dir: V3, side: V3, s: number, l: number, k: number }[], clusters: { p: V3, n: V3, s: number }[], H: number, W: number }}
 */
export function vinePlan(o) {
  const hi = tierName(o.tier) === 'high', rnd = stream((o.seed ?? 1) * 41 + 3), H = o.height ?? 2.6, W = o.width ?? 1.8, half = W / 2;
  const nStems = hi ? 3 : 2, segs = hi ? 6 : 4, forks = hi ? [2, 2, 2] : [2, 1], trails = hi ? 5 : 3;
  /** @type {VineStem[]} */ const stems = [];
  const xIn = (/** @type {number} */ x) => clamp(x, -half * 0.96, half * 0.96);
  for (let k = 0; k < nStems; k++) { // the stems: from the foot, wandering up and out to their own part of the wall
    const x0 = (k - (nStems - 1) / 2) * 0.05, xt = ((k + 0.5) / nStems - 0.5) * W * 0.85 + (rnd() - 0.5) * 0.15, yt = H * (0.8 + rnd() * 0.12), ph = rnd() * TAU;
    /** @type {V3[]} */ const pts = [];
    for (let i = 0; i <= segs; i++) { const u = i / segs; pts.push([xIn(x0 + (xt - x0) * (1 - (1 - u) ** 2) + Math.sin(u * (6 + k * 1.7) + ph) * 0.15 * Math.sqrt(u)), -0.03 + (yt + 0.03) * u, Z]); }
    stems.push({ pts, w: [0.019, 0.008], kind: 'stem' });
  }
  for (let k = 0; k < nStems; k++) { // the forks: off each stem, sideways and up, wandering
    for (let f = 0; f < forks[k]; f++) {
      const main = stems[k].pts, j = f === 0 ? Math.round(segs * 0.3) : segs - 1, P = main[j], side = (f === 0 || k !== 1 ? 1 : -1) * (Math.sign(main[segs][0]) || 1), // forks run out toward the wall's edges (the middle stem's high one back the other way)
        len = W * (0.36 + rnd() * 0.2), rise = f === 0 ? 0.05 + rnd() * 0.3 : -0.1 + rnd() * 0.25, ph = rnd() * TAU, bs = hi ? 4 : 3;
      /** @type {V3[]} */ const pts = [P];
      for (let i = 1; i <= bs; i++) { const u = i / bs; pts.push([xIn(P[0] + side * len * u), Math.min(H, P[1] + rise * u + Math.sin(u * Math.PI * 1.6 + ph) * 0.1 * u), Z]); }
      stems.push({ pts, w: [0.014, 0.007], kind: 'branch' });
    }
  }
  const ends = stems.map((s) => s.pts[s.pts.length - 1]).map((p, i) => ({ p, i })).sort((a, b) => b.p[1] - a.p[1]).slice(0, trails);
  for (const { p: E, i } of ends) { // loose ends: arching off the highest tips and hanging down, a little out from the wall
    const prev = stems[i].pts[stems[i].pts.length - 2], dx = Math.sign(E[0] - prev[0]) || 1, len = 0.45 + rnd() * 0.4, n = hi ? 3 : 2;
    /** @type {V3[]} */ const pts = [E];
    for (let s = 1; s <= n; s++) { const u = s / n; pts.push([xIn(E[0] + dx * (0.1 + 0.12 * u)), E[1] + 0.08 * Math.sin(u * Math.PI * 0.6) - len * u * u, Z + 0.1 * u]); }
    stems.push({ pts, w: [0.008, 0.005], kind: 'trail' });
  }
  const lines = stems.map((s) => s.pts);
  const woodTris = stems.reduce((n, s) => n + (s.pts.length - 1) * (s.kind === 'stem' ? 6 : 2), 0), budget = (hi ? 662 : 346) - woodTris; // the rest of the triangle budget goes to leaves (2 each) and bract clusters (6 each)
  const nClusters = Math.floor((budget * (hi ? 0.53 : 0.45)) / 6), nLeaves = Math.floor((budget - nClusters * 6) / 2);
  /** @param {V3} p @param {number} i */ const up = (p, i) => (stems[i].kind === 'trail' ? 1.2 : 1) * clamp(p[1] / H, 0, 1);
  // every stem gets a leaf and a cluster near its end; the rest spread along all of them, thicker toward the top
  const tipAt = (/** @type {V3[]} */ pts, /** @type {number} */ u) => { const a = pts[pts.length - 2], b = pts[pts.length - 1]; return { p: /** @type {V3} */ ([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]), dir: unit(madd(b, a, -1)) }; };
  const leafSpots = [...lines.map((pts) => tipAt(pts, 1)), ...along(lines, nLeaves - lines.length, (p, i) => 0.25 + 1.5 * up(p, i) ** 1.4, rnd)];
  const clusterSpots = [...lines.map((pts) => tipAt(pts, 0.6)), ...along(lines, Math.max(0, nClusters - lines.length), (p, i) => (p[1] < 0.35 ? 0 : 0.05 + up(p, i) ** 2.2), rnd)];
  const leaves = leafSpots.map(({ p, dir: T }, j) => {
    const a = (j % 2 ? 1 : -1) * (0.8 + rnd() * 0.6), S = cross(OUT, T), d = unit([T[0] * Math.cos(a) + S[0] * Math.sin(a), T[1] * Math.cos(a) + S[1] * Math.sin(a) - 0.3, 0.45]);
    const n = unit([0, 0.35, 1]), k = 0.72 + 0.4 * clamp(p[1] / H, 0, 1);
    return { p, dir: d, side: unit(cross(n, d)), s: (0.045 + rnd() * 0.02) * k * (hi ? 1 : 1.2), l: (0.13 + rnd() * 0.05) * k * (hi ? 1 : 1.2), k };
  });
  const clusters = clusterSpots.map(({ p }) => { const n = unit([(rnd() - 0.5) * 0.6, -0.1 + (rnd() - 0.5) * 0.5, 0.9]); return { p, n, s: 0.075 + rnd() * 0.03 }; });
  return { stems, leaves, clusters, H, W };
}

/**
 * A climber on a wall. The placement is the stems' foot against the wall; the wall is the plane behind it (local z 0) and the climber lies flat on it, facing local +z, which `yaw` turns (sin yaw, cos yaw).
 * `width` and `height` are the stretch of wall it covers (default 1.8 m wide, 2.6 m high; scale grows both). `colours` are the bracts (default a bougainvillea magenta), `leaf` the leaves, `wood` the stems.
 * About 660 triangles on HIGH, 346 on LOW; LITE draws none (or all, in the LOW shape, with keep: 'all'). `shadow: true` casts from one flat stand-in.
 * @param {PlantOptions & { leaf?: number, wood?: number, width?: number, height?: number }} o
 */
export function makeVine(o) {
  const m = createMesher(), plan = vinePlan(o), wood = rgb(o.wood ?? 0x6b5640), woodDk = rgb(o.wood ?? 0x6b5640, 0.7), leaf = o.leaf ?? 0x3f6e32;
  const sway = (/** @type {number} */ _x, /** @type {number} */ _y, /** @type {number} */ z) => clamp((z - 0.07) / 0.12, 0, 1) * 0.7; // what lies on the wall holds still; what stands off it (leaf tips, loose ends) moves
  for (const { pts, w, kind } of plan.stems) {
    const width = (/** @type {number} */ t) => w[0] + (w[1] - w[0]) * t;
    if (kind === 'stem') { m.tube(pts, width, 3, woodDk, wood, sway); continue; }
    for (let i = 0; i < pts.length - 1; i++) { // a flat strip on the wall (the across direction lies in the wall)
      const a = pts[i], b = pts[i + 1], ac = unit(cross(madd(b, a, -1), OUT)), wa = width(i / (pts.length - 1)) / 2, wb = width((i + 1) / (pts.length - 1)) / 2, c = kind === 'trail' ? rgb(leaf, 0.7) : wood;
      m.tri(madd(a, ac, -wa), madd(a, ac, wa), madd(b, ac, -wb), c, c, c, sway);
      m.tri(madd(a, ac, wa), madd(b, ac, wb), madd(b, ac, -wb), c, c, c, sway);
    }
  }
  plan.leaves.forEach(({ p, dir, side, s, l, k }, i) => {
    const c = rgb(leaf, (0.62 + 0.45 * clamp(p[1] / plan.H, 0, 1)) * (0.85 + ((i * 0.618) % 1) * 0.3)), [b, lc, tip, rc] = softLeaf(p, dir, side, s, l), dk = lerp3(c, rgb(0x000000), 0.3);
    m.tri(b, lc, rc, dk, c, c, sway);
    m.tri(lc, tip, rc, c, lerp3(c, WHITE, 0.08 * k), c, sway);
  });
  m.tint = 1;
  for (const { p, n, s } of plan.clusters) { // three papery bracts, a little open cup turned its own way
    const [u, v] = basis(n), rot = ((p[0] * 7.3 + p[1] * 3.1) % 1) * TAU;
    /** @param {number} x @param {number} y @param {number} h @returns {V3} */ const at = (x, y, h) => [p[0] + u[0] * x + v[0] * y + n[0] * h, p[1] + u[1] * x + v[1] * y + n[1] * h, p[2] + u[2] * x + v[2] * y + n[2] * h];
    for (let j = 0; j < 3; j++) {
      const a = rot + (j / 3) * TAU, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(a + 0.55), sb = Math.sin(a + 0.55), cd = Math.cos(a - 0.55), sd = Math.sin(a - 0.55);
      m.tri(at(0, 0, 0), at(cb * s * 0.8, sb * s * 0.8, s * 0.35), at(cd * s * 0.8, sd * s * 0.8, s * 0.35), SHADE, WHITE, lerp3(SHADE, WHITE, 0.7), sway);
      m.tri(at(cb * s * 0.8, sb * s * 0.8, s * 0.35), at(ca * s * 1.15, sa * s * 1.15, s * 0.5), at(cd * s * 0.8, sd * s * 0.8, s * 0.35), WHITE, WHITE, lerp3(SHADE, WHITE, 0.7), sway);
    }
  }
  m.tint = 0;
  return assemble({ ...o, kind: 'vine', colours: o.colours?.length ? o.colours : [0xd0338c], geometry: m.build(), amp: 0.06, push: 0, reach: 0, shadowGeometry: o.shadow ? shadowShape('vine') : null });
}
