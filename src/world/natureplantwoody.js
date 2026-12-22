// NATURE KIT, PLANTS: THE WOODY ONES. makeShrub (a loose dome of leafy sprays from one foot, with optional blossom) and makeTreeCrown (a tapering, branching trunk with leaf clusters that have depth and gaps:
// 'broadleaf', 'poplar', 'conifer' or 'willow'). The trunk and branches are RIGID (aBend 0: what is seen matches the collider, src/render/wind.js's rule); only the leaves and crown tips bend. Same call shape
// as the soft plants: { placements, colours, seed, tier, reducedMotion } -> { object, update(t, cat), dispose() }, one draw each (natureplantbase.js). Docs: docs/nature-kit/plants.md.
import { createMesher, rgb, lerp3, stream, clamp, unit, cross, madd, along } from './natureplantgeo.js';
import { assemble, tierName } from './natureplantbase.js';
import { farTree, shadowShape } from './natureplantfar.js';
import { hash01 } from './hashmath.js';

/** @typedef {import('./natureplantbase.js').PlantOptions} PlantOptions */
/** @typedef {import('./natureplantgeo.js').V3} V3 */
const TAU = Math.PI * 2;

/**
 * A soft shrub leaf from its stalk point `p` along `dir` (its length direction, about unit), `side` across: [stalk, left shoulder, tip, right shoulder]. Widest past the middle (half-width `s`), the tip only a
 * little beyond the shoulders, so it ends blunt and rounded (a wide angle), never in a thorn-like point. @param {V3} p @param {V3} dir @param {V3} side @param {number} s @param {number} l @returns {[V3, V3, V3, V3]}
 */
export function softLeaf(p, dir, side, s, l) {
  const at = (/** @type {number} */ f, /** @type {number} */ w) => /** @type {V3} */ ([p[0] + dir[0] * l * f + side[0] * w, p[1] + dir[1] * l * f + side[1] * w, p[2] + dir[2] * l * f + side[2] * w]);
  return [p, at(0.6, -s), at(0.9, 0), at(0.6, s)];
}

/** @typedef {{ pts: V3[], w: [number, number] }} Stem */
/** @typedef {{ p: V3, dir: V3, side: V3, n: V3, s: number, l: number, c: number }} Leaf */

/** The dome the sprays end on: its centre's height and its radii across and up (scale 1). */
const DOME = Object.freeze({ y: 0.1, r: 0.6, h: 0.84 });

/**
 * The shrub's frame before it is meshed: its sprays (stems that all rise from one foot and arch out to the dome's skin: one at the top, a ring above and a skirt ring low round the ground), the leaves on them
 * (every leaf's stalk ON a stem, most near the spray's end, lying over the skin like shingles), the dark inside and the blossom spots. Pure and seeded; makeShrub meshes it and the tests read it.
 * @param {PlantOptions} o @returns {{ stems: Stem[], leaves: Leaf[], blooms: { p: V3, n: V3 }[], core: { at: V3, r: V3 } }}
 */
export function shrubPlan(o) {
  const hi = tierName(o.tier) === 'high', rnd = stream((o.seed ?? 1) * 19 + 11), big = hi ? 1 : 1.3, rot = rnd() * TAU, segs = hi ? 3 : 2;
  /** How far out toward the dome's skin a point is (0 the middle, 1 the skin). @param {V3} p */
  const skin = (p) => Math.hypot(p[0] / DOME.r, (p[1] - DOME.y) / DOME.h, p[2] / DOME.r);
  const rings = hi ? [[1, 1.2], [3, 0.8], [5, 0.2]] : [[1, 1.2], [2, 0.85], [3, 0.2]]; // [sprays, elevation of their ends]
  /** @type {Stem[]} */ const stems = [];
  /** @type {Set<number>} */ const twigs = new Set();
  rings.forEach(([count, e0], ri) => {
    const r0 = rot + ri * 1.1;
    for (let i = 0; i < count; i++) {
      const a = r0 + (i / count) * TAU + (rnd() - 0.5) * 0.5, e = e0 + (rnd() - 0.5) * 0.25, k = ri === 0 ? 0.92 + rnd() * 0.08 : 0.88 + rnd() * 0.24 + (rnd() < 0.2 ? 0.14 : 0); // the odd spray reaches further: an uneven outline
      const T = /** @type {V3} */ ([Math.cos(a) * Math.cos(e) * DOME.r * k, DOME.y + Math.sin(e) * DOME.h * k, Math.sin(a) * Math.cos(e) * DOME.r * k]);
      const F = /** @type {V3} */ ([Math.cos(a) * 0.02, -0.03, Math.sin(a) * 0.02]), C = /** @type {V3} */ ([T[0] * 0.2, ri === 2 ? T[1] + 0.26 : T[1] * 0.9 + 0.06, T[2] * 0.2]);
      /** @type {V3[]} */ const pts = [];
      for (let s = 0; s <= segs; s++) { const t = s / segs, u = 1 - t; pts.push([u * u * F[0] + 2 * u * t * C[0] + t * t * T[0], u * u * F[1] + 2 * u * t * C[1] + t * t * T[1], u * u * F[2] + 2 * u * t * C[2] + t * t * T[2]]); }
      stems.push({ pts, w: [0.032, 0.012] });
      // two twigs from the spray's end, running along the skin to either side: they carry the leaves over the dome between the sprays
      const out = unit([T[0] / DOME.r ** 2 + 1e-3, (T[1] - DOME.y) / DOME.h ** 2, T[2] / DOME.r ** 2]), e1 = ri === 0 ? /** @type {V3} */ ([Math.cos(a + 1.6), 0, Math.sin(a + 1.6)]) : unit(cross([0, 1, 0], out)), e2 = cross(out, e1);
      for (const side of [-1, 1]) {
        const b = (rnd() - 0.5) * 0.9, d = unit(madd(madd([0, 0, 0], e1, side * Math.cos(b)), e2, Math.sin(b))), E = madd(T, d, ((ri === 0 ? 0.24 : 0.3) + rnd() * 0.1) * Math.sqrt(big)), sk = skin(E) / skin(T);
        twigs.add(stems.length);
        stems.push({ pts: [T, [E[0] / sk, DOME.y + (E[1] - DOME.y) / sk, E[2] / sk]], w: [0.02, 0.01] });
      }
    }
  });
  const lines = stems.map((s) => s.pts), n = (hi ? 73 : 46) - stems.length;
  // one leaf at every spray's end, the rest along the outer half of the sprays (none on the bare foot inside)
  const spots = [...lines.map((pts) => ({ p: pts[pts.length - 1], dir: unit(madd(pts[pts.length - 1], pts[pts.length - 2], -1)), tip: true })), ...along(lines, n, (p, i) => (twigs.has(i) ? 1.3 : 0.8 * clamp((skin(p) - 0.55) / 0.4, 0, 1) ** 1.5), rnd).map((s) => ({ ...s, tip: false }))];
  /** @type {Leaf[]} */ const leaves = [];
  spots.forEach(({ p, dir: T, tip }, j) => {
    const out = unit([p[0] / DOME.r ** 2 + 1e-3, (p[1] - DOME.y) / DOME.h ** 2, p[2] / DOME.r ** 2]), h = clamp(p[1], 0, 1);
    const n = unit(madd(out, [0, 1, 0], 0.35 * h)), Tp = unit(madd(T, out, -(T[0] * out[0] + T[1] * out[1] + T[2] * out[2]))), k = cross(out, Tp);
    const f = tip ? (rnd() - 0.5) * 0.4 : (j % 2 ? 1 : -1) * (0.45 + rnd() * 0.9), dir = unit(madd(madd(Tp, k, Math.tan(Math.min(1.3, Math.abs(f))) * Math.sign(f)), out, 0.2 + 0.35 * clamp(p[1], 0, 1) + rnd() * 0.15)); // over the skin, fanned to either side, standing off a little
    leaves.push({ p, dir, side: unit(cross(n, dir)), n, s: (0.105 + rnd() * 0.03) * big, l: (0.27 + rnd() * 0.08) * big, c: j * 5 + 1 });
  });
  const blooms = [];
  for (let j = 0; j < leaves.length && blooms.length < (hi ? 16 : 8); j++) { const L = leaves[(j * 11) % leaves.length]; if (L.p[1] > 0.25 && skin(L.p) > 0.75) blooms.push({ p: madd(L.p, L.n, 0.04), n: L.n }); }
  return { stems, leaves, blooms, core: { at: [0, 0.3, 0], r: [0.34, 0.26, 0.34] } };
}

/**
 * A shrub: a real bush. A loose dome of 6 (LOW) or 9 (HIGH) leafy sprays that all rise from one foot and arch out to uneven heights (a high one in the middle, alternately high and low round it, the low ones
 * skirting the ground), every leaf on a stem; between them the gaps show a soft dark inside, the leaves are lit on top and shaded beneath and inside. `blossom` adds small flowers on the outer leaves. Scale 1:
 * about 1.05 m tall, 1.4 m wide. `colours` are the leaf greens (the placement's `colour` tints the blossom only); `twig` colours the stems (and darkens the hollow at the foot).
 * @param {PlantOptions & { blossom?: boolean, twig?: number }} o
 */
export function makeShrub(o) {
  const m = createMesher(), plan = shrubPlan(o), g = o.colours && o.colours.length ? o.colours : [0x4f8a3e, 0x5d9a48, 0x3f7a35];
  const bendOf = (/** @type {number} */ _x, /** @type {number} */ y) => clamp(y / 1.05, 0, 1) * 0.8, twig = rgb(o.twig ?? 0x5a4632);
  /** Light on top and outside, dark beneath and inside. @param {number} c @param {V3} v @param {number} k */
  const tone = (c, v, k) => rgb(c, (0.3 + 0.92 * clamp(v[1], 0, 1)) * (0.6 + 0.4 * clamp(Math.hypot(v[0], v[2]) / 0.6, 0, 1)) * k);
  m.blob(plan.core.at, plan.core.r, 70, rgb(g[0], 0.62), lerp3(rgb(g[0], 0.36), twig, 0.3), bendOf, { jitter: 0.4, lowest: 0.8, hollow: true });
  for (const { pts, w } of plan.stems) {
    const e = pts[pts.length - 1], s = pts[0], h = unit([e[0] - s[0] + 1e-3, 0, e[2] - s[2]]);
    m.ribbon(pts, (t) => w[0] + (w[1] - w[0]) * t, [-h[2], h[0]], lerp3(twig, rgb(0x000000), 0.35), twig, bendOf);
  }
  plan.leaves.forEach(({ p, dir, side, s, l, c: ci }, i) => {
    const c = g[ci % g.length], k = 0.88 + ((i * 0.618) % 1) * 0.3, [b, lc, tip, rc] = softLeaf(p, dir, side, s, l), ml = tone(c, lc, k * 0.95), mr = tone(c, rc, k * 0.95);
    m.tri(b, lc, rc, tone(c, b, k * 0.7), ml, mr, bendOf);
    m.tri(lc, tip, rc, ml, tone(c, tip, k * 1.12), mr, bendOf);
  });
  if (o.blossom) {
    m.tint = 1;
    const pale = /** @type {V3} */ ([0.82, 0.8, 0.8]), white = /** @type {V3} */ ([1, 1, 1]), s = 0.055;
    for (const { p: c, n } of plan.blooms) {
      const a = Math.atan2(n[2], n[0]), nx = Math.cos(a), nz = Math.sin(a);
      m.tri([c[0] + nz * s, c[1], c[2] - nx * s], [c[0] - nz * s, c[1], c[2] + nx * s], [c[0] + nx * s * 0.8, c[1] + s * 1.2, c[2] + nz * s * 0.8], pale, pale, white, bendOf);
      m.tri([c[0], c[1] - s, c[2]], [c[0], c[1] + s, c[2]], [c[0] + nx * s * 1.1, c[1], c[2] + nz * s * 1.1], pale, white, white, bendOf);
    }
    m.tint = 0;
  }
  return assemble({ ...o, kind: 'shrub', geometry: m.build(), amp: 0.07, push: 0.07, reach: 0.9, shadowGeometry: o.shadow ? shadowShape('shrub') : null });
}

/** A branch from the trunk to a crown point: a tapering tube, rigid. @param {ReturnType<typeof createMesher>} m @param {V3} from @param {V3} to @param {number} r0 @param {V3} bark */
function branch(m, from, to, r0, bark) {
  const mid = /** @type {V3} */ ([(from[0] + to[0]) / 2 + (to[2] - from[2]) * 0.08, (from[1] + to[1]) / 2 + 0.08, (from[2] + to[2]) / 2 - (to[0] - from[0]) * 0.08]);
  m.tube([from, mid, to], (t) => r0 * (1 - t * 0.78), 4, bark, lerp3(bark, rgb(0x000000), 0.1), 0);
}

/**
 * A tree crown on a trunk. kind 'broadleaf' (a trunk forking into branches that each carry a leaf cluster, with sky between), 'poplar' (one tall flame), 'conifer' (drooping star-edged tiers, dark underneath)
 * or 'willow' (a full dome under a curtain of fine fronds falling nearly to the ground). `colours` are the leaf tones, `trunk` the bark. Scale 1: broadleaf 4.2 m, poplar 7 m, conifer 5 m, willow 4 m. Only the leaves and crown tips bend; the trunk is rigid.
 * `keep: 'all'` draws every tree on every tier (a tree with a collider is never invisible): LOW in a shape of at most 160 triangles, LITE in the far shape of about 40 (natureplantfar.js), each on a trunk to the ground.
 * `shadow: true` casts a shadow from one simple low stand-in per tree (HIGH only; `'all'` on every tier).
 * @param {PlantOptions & { kind?: 'broadleaf' | 'poplar' | 'conifer' | 'willow', trunk?: number }} o
 */
export function makeTreeCrown(o) {
  const tier = tierName(o.tier), lod = tier === 'high' ? 'high' : tier === 'low' ? (o.keep === 'all' ? 'cheap' : 'low') : 'far';
  const kind = o.kind ?? 'broadleaf', hi = lod === 'high', cheap = lod === 'cheap', rnd = stream((o.seed ?? 1) * 23 + 13), m = createMesher();
  const g = o.colours && o.colours.length ? o.colours : kind === 'conifer' ? [0x2f6a3e, 0x3b7a47] : kind === 'willow' ? [0x6f9c42, 0x86b052, 0x5c8a38] : [0x4f8a3e, 0x62a04a, 0x3f7a35], bark = rgb(o.trunk ?? (kind === 'willow' ? 0x6a5a44 : 0x6b4f35)), barkTip = rgb(o.trunk ?? 0x6b4f35, 0.75);
  const top = { broadleaf: 4.2, poplar: 7, conifer: 5, willow: 4 }[kind];
  /** @param {number} y0 @param {number} y1 */ const crownBend = (y0, y1) => (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => clamp(((y - y0) / (y1 - y0)) * 0.55 + Math.hypot(x, z) * 0.18, 0, 1);
  const trunk = (/** @type {number} */ h, /** @type {number} */ r) => m.tube([[0, -0.05, 0], [0, 0.2, 0], [0.03, h * 0.35, 0.01], [0.04, h * 0.7, 0.02], [0.02, h, 0]], (t) => r * (1 - 0.55 * t + 0.4 * Math.max(0, 1 - t * 6)), hi ? 6 : cheap ? 4 : 5, bark, barkTip, 0);
  if (lod === 'far') farTree(m, kind, g, bark, crownBend(1, top));
  else if (kind === 'conifer') {
    trunk(top * 0.9, 0.17);
    const tiers = hi ? 7 : 5;
    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1), y = 0.9 + t * (top - 1.7), r = 1.25 * (1 - t * 0.82), h = 1.1 - 0.3 * t, c = g[i % g.length], k = hi ? 8 : 6, rot = rnd() * TAU, bendOf = crownBend(0.9, top);
      const apex = /** @type {V3} */ ([0, y + h, 0]), light = rgb(c, 1.15), mid = rgb(c, 0.8), under = rgb(c, 0.3);
      for (let j = 0; j < k; j++) {
        const a0 = rot + (j / k) * TAU, a1 = rot + ((j + 0.5) / k) * TAU, a2 = rot + ((j + 1) / k) * TAU;
        const tip = /** @type {V3} */ ([Math.cos(a0) * r, y - 0.1 * r, Math.sin(a0) * r]), notch = /** @type {V3} */ ([Math.cos(a1) * r * 0.62, y + 0.08, Math.sin(a1) * r * 0.62]), next = /** @type {V3} */ ([Math.cos(a2) * r, y - 0.1 * r, Math.sin(a2) * r]);
        m.tri(apex, tip, notch, light, mid, mid, bendOf);
        m.tri(apex, notch, next, light, mid, mid, bendOf);
        m.tri([0, y + 0.1, 0], notch, tip, under, under, under, bendOf);
        m.tri([0, y + 0.1, 0], next, notch, under, under, under, bendOf);
      }
    }
  } else if (kind === 'poplar') {
    trunk(1.8, 0.14);
    // ONE tall flame: a ring-by-ring skin, round at the foot, widest a quarter of the way up, tapering to a point; rings turned half a step each and pushed in and out, so it reads as leafy, not a stack.
    const sides = hi ? 8 : 6, rings = hi ? 10 : 8, y0 = 1.3, y1 = top - 0.55, bendOf = crownBend(1.4, top), R = 0.78;
    /** @type {{ p: V3, c: V3 }[][]} */ const ringPts = [];
    for (let i = 0; i < rings; i++) {
      const t = i / (rings - 1), y = y0 + t * (y1 - y0), prof = t < 0.24 ? Math.sin(Math.PI / 2 * (0.42 + 0.58 * t / 0.24)) : Math.pow(1 - (t - 0.24) / 0.76, 0.8) * 0.88 + 0.12 * (1 - t);
      /** @type {{ p: V3, c: V3 }[]} */ const ring = [];
      for (let k = 0; k < sides; k++) {
        const a = ((k + (i % 2) * 0.5) / sides) * TAU, r = R * prof * (0.8 + 0.4 * hash01(i * 3.1, k * 1.7, 31)), c = g[Math.floor(hash01(k * 2.3, i * 1.3, 37) * g.length) % g.length];
        ring.push({ p: [Math.cos(a) * r, y + (hash01(i, k, 41) - 0.5) * 0.25, Math.sin(a) * r], c: rgb(c, 0.5 + 0.55 * Math.sqrt(t) + (hash01(k, i, 43) - 0.5) * 0.2) });
      }
      ringPts.push(ring);
    }
    const foot = rgb(g[0], 0.32), tip = rgb(g[g.length - 1], 1.15);
    for (let i = 0; i < rings - 1; i++) {
      for (let k = 0; k < sides; k++) {
        const k2 = (k + 1) % sides, a = ringPts[i][k], b = ringPts[i][k2], up = i % 2 ? ringPts[i + 1][k2] : ringPts[i + 1][k], up2 = i % 2 ? ringPts[i + 1][(k + 2) % sides] : ringPts[i + 1][k2];
        m.tri(a.p, b.p, up.p, a.c, b.c, up.c, bendOf);
        m.tri(b.p, up2.p, up.p, b.c, up2.c, up.c, bendOf);
      }
    }
    for (let k = 0; k < sides; k++) {
      const k2 = (k + 1) % sides, lo = ringPts[0], hiRing = ringPts[rings - 1];
      m.tri([0, y0 - 0.2, 0], lo[k].p, lo[k2].p, foot, lerp3(lo[k].c, foot, 0.5), lerp3(lo[k2].c, foot, 0.5), bendOf);
      m.tri([0, top, 0], hiRing[k].p, hiRing[k2].p, tip, hiRing[k].c, hiRing[k2].c, bendOf);
    }
  } else if (kind === 'willow') {
    // A closed, rounded dome (dark inside) under fine fronds that all start at the crown's top, run down over the dome to the rim and fall in a soft overlapping curtain nearly to the ground; a few darker ones
    // hang inside. The fronds' top ends meet at the crown's top, so the dome is closed and round from every side (no flat, open lid).
    trunk(2.4, 0.27);
    const bendOf = crownBend(1.5, top), R = 1.9, cy = 2.45, H = 1.62;
    m.blob([0, cy, 0], [R * 0.88, H * 0.97, R * 0.88], 40, rgb(g[1 % g.length], 0.95), rgb(g[0], 0.2), bendOf, { detail: hi ? 1 : 0, jitter: 0.1, lowest: 0.7 });
    const outer = hi ? 40 : cheap ? 18 : 24, inner = hi ? 6 : cheap ? 0 : 8, hang = (/** @type {number} */ _x, /** @type {number} */ y) => clamp((3.6 - y) / 2.8, 0.15, 1);
    /** A point on the fronds' skin at share u of the radius (0 the top, 1 the rim), lifted `lift` metres off it: nearly a half circle (as tall as it is wide), so the outline is round, not a flat lid. @param {number} u @param {number} Rf @param {number} lift */
    const skin = (u, Rf, lift) => { const e = Math.asin(Math.min(1, u)); return [Math.sin(e) * (Rf + lift), cy + Math.cos(e) * (Rf * 0.92 + lift)]; };
    for (let i = 0; i < outer + inner; i++) {
      const a = i * 2.39996 + rnd() * 0.4, dx = Math.cos(a), dz = Math.sin(a), c = g[(i * 7 + 1) % g.length], tipY = 0.25 + rnd() * 0.6, w = 0.17 + rnd() * 0.1;
      /** @param {number} r @param {number} y @returns {V3} */ const at = (r, y) => [dx * r, y, dz * r];
      if (i >= outer) { // inside the curtain: short, darker, from the belly
        const r = R * (0.35 + rnd() * 0.4);
        m.ribbon([at(r, cy - 0.3), at(r + 0.1, (cy + tipY) / 2 + 0.2), at(r + 0.15, tipY + 0.35)], (t) => w * (1 - t), [-dz, dx], rgb(c, 0.3), rgb(c, 0.5), hang);
        continue;
      }
      const Rf = R * (0.9 + rnd() * 0.14), rim = cy - 0.1 - rnd() * 0.4, u0 = 0.03 + rnd() * 0.08;
      const over = hi ? [u0, 0.4, 0.7, 0.9] : cheap ? [0.5] : [u0, 0.55, 0.85]; // points over the dome (more of them on HIGH: the curve, not a polygon)
      /** @type {V3[]} */ const pts = over.map((u, k) => { const [r, y] = skin(u, Rf, k === 0 ? 0.02 : 0.06); return at(r, y); });
      pts.push(at(Rf * 1.04, rim));
      if (!hi) pts.push(at(Rf * 1.1, (rim + tipY) / 2));
      pts.push(at(Rf * 1.12, tipY));
      // narrow at the top (where all the fronds meet), full over the shoulder, tapering to a loose tip
      m.ribbon(pts, (t) => w * Math.min(1, 0.3 + t * 2.4) * (1 - t * t * 0.85), [-dz, dx], rgb(c, 0.95 + ((i * 0.37) % 1) * 0.3), rgb(c, 0.74), hang);
    }
  } else {
    trunk(2.0, 0.21);
    const forks = hi ? 4 : 3, a0 = rnd() * TAU, bendOf = crownBend(1.9, top);
    for (let i = 0; i < forks; i++) {
      const a = a0 + (i / forks) * TAU + (rnd() - 0.5) * 0.4, spread = 0.95 + rnd() * 0.4, h = 2.55 + rnd() * 0.4, from = /** @type {V3} */ ([0.03, 1.5 + i * 0.12, 0.01]), to = /** @type {V3} */ ([Math.cos(a) * spread, h, Math.sin(a) * spread]);
      branch(m, from, to, 0.095, bark);
      for (let k = 0; k < (hi ? 2 : 1); k++) {
        const c = g[(i + k) % g.length], r = 0.9 - k * 0.2 + rnd() * 0.1;
        m.blob([to[0] + Math.cos(a) * 0.15 * (1 - k), to[1] + 0.2 + k * 0.62, to[2] + Math.sin(a) * 0.15 * (1 - k)], [r, r * 0.9, r], 50 + i * 3 + k, rgb(c, 1.18), rgb(c, 0.38), bendOf, { detail: hi ? 1 : 0, jitter: 0.3, lowest: 0.7 });
      }
    }
    m.blob([0, 3.45, 0], [0.85, 0.75, 0.85], 60, rgb(g[0], 1.25), rgb(g[0], 0.45), bendOf, { detail: hi ? 1 : 0, jitter: 0.3, lowest: 0.7 });
  }
  return assemble({ ...o, kind: `crown-${kind}`, geometry: m.build(), amp: 0.2, push: 0, reach: 0, shadowGeometry: o.shadow ? shadowShape(kind) : null });
}
