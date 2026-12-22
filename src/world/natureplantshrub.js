// NATURE KIT, PLANTS: THE SHRUB. makeShrub, a real bush: a loose dome of leafy sprays from one foot, every leaf on a stem, with optional blossom; shrubPlan, its stems and leaves before meshing (the tests
// read it); softLeaf, the blunt oval leaf the shrub and the climber share. Its own module so a world that only grows trees (natureplantwoody.js) never downloads it. Same call shape as every builder:
// { placements, colours, seed, tier, reducedMotion } -> { object, update(t, cat), dispose() }, one draw (natureplantbase.js). Pure: the mesher and a seeded stream. Docs: docs/nature-kit/plants.md.
import { createMesher, rgb, lerp3, stream, clamp, unit, cross, madd, along } from './natureplantgeo.js';
import { assemble, tierName } from './natureplantbase.js';
import { shadowShape } from './natureplantfar.js';

/** @typedef {import('./natureplantbase.js').PlantOptions} PlantOptions */
/** @typedef {import('./natureplantgeo.js').V3} V3 */
const TAU = Math.PI * 2;

/**
 * A soft shrub leaf from its stalk point `p` along `dir` (its length direction, about unit), `side` across: [stalk, left shoulder, tip, right shoulder]. Widest past the middle (half-width `s`), the tip only a
 * little beyond the shoulders, so it ends blunt and rounded (a wide angle), never in a thorn-like point. `sh` is where the shoulders sit (a share of `l`): further out makes a narrow leaf with a long wedge base that still ends
 * blunt. @param {V3} p @param {V3} dir @param {V3} side @param {number} s @param {number} l @param {number} [sh] @returns {[V3, V3, V3, V3]}
 */
export function softLeaf(p, dir, side, s, l, sh = 0.6) {
  const at = (/** @type {number} */ f, /** @type {number} */ w) => /** @type {V3} */ ([p[0] + dir[0] * l * f + side[0] * w, p[1] + dir[1] * l * f + side[1] * w, p[2] + dir[2] * l * f + side[2] * w]);
  return [p, at(sh, -s), at(0.9, 0), at(sh, s)];
}

/** @typedef {{ pts: V3[], w: [number, number] }} Stem */
/** @typedef {{ p: V3, dir: V3, side: V3, n: V3, s: number, l: number, sh: number, c: number, inner?: boolean }} Leaf */

/** The dome the sprays end on: its centre's height and its radii across and up (scale 1). */
const DOME = { y: 0.1, r: 0.6, h: 0.84 };

/**
 * The shrub's frame before it is meshed: its sprays (stems that all rise from one foot and arch out to the dome's skin: one at the top, a ring above and a skirt ring low round the ground), the leaves on them
 * (every leaf's stalk ON a stem: most in rows along the twigs over the skin like shingles, a few big dark ones inside on the sprays' middles) and the blossom spots. Pure and seeded; makeShrub meshes it and the tests read it.
 * @param {PlantOptions} o @returns {{ stems: Stem[], leaves: Leaf[], blooms: { p: V3, n: V3 }[] }}
 */
export function shrubPlan(o) {
  const hi = tierName(o.tier) === 'high', rnd = stream((o.seed ?? 1) * 19 + 11), big = hi ? 1 : 1.3, rot = rnd() * TAU, segs = hi ? 2 : 1;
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
        const b = (rnd() - 0.5) * 1.6, d = unit(madd(madd([0, 0, 0], e1, side * Math.cos(b)), e2, Math.sin(b))), E = madd(T, d, ((ri === 0 ? 0.24 : ri === 2 ? 0.24 : 0.3) + rnd() * 0.08) * Math.sqrt(big)), sk = skin(E) / skin(T);
        twigs.add(stems.length);
        stems.push({ pts: [T, [E[0] / sk, Math.max(0.07, DOME.y + (E[1] - DOME.y) / sk), E[2] / sk]], w: [0.013, 0.006] }); // a skirt twig ends above the ground
      }
    }
  });
  // each stem cut into short pieces (the same line) so the spots below are weighed where they land, not at a long segment's middle
  const lines = stems.map((s) => s.pts.slice(1).flatMap((b, q) => [0, 0.25, 0.5, 0.75].map((t) => /** @type {V3} */ (lerp3(s.pts[q], b, t)))).concat([s.pts[s.pts.length - 1]])), nIn = hi ? 32 : 16, n = (hi ? 130 : 62) - stems.length - nIn;
  // one leaf at every spray's end, most of the rest in close rows along the twigs over the skin (the outline), and a few big ones inside on the sprays' middles (none on the bare foot)
  const spots = [...lines.map((pts) => ({ p: pts[pts.length - 1], dir: unit(madd(pts[pts.length - 1], pts[pts.length - 2], -1)), tip: true, inner: false })),
    ...along(lines, n, (p, i) => (twigs.has(i) ? 1.7 : 0.7 * clamp((skin(p) - 0.6) / 0.35, 0, 1) ** 1.5), rnd).map((s) => ({ ...s, tip: false, inner: false })),
    ...along(lines, nIn, (p, i) => (twigs.has(i) || p[1] < 0.15 ? 0 : clamp(1 - Math.abs(skin(p) - 0.5) / 0.25, 0, 1)), rnd).map((s) => ({ ...s, tip: false, inner: true }))];
  /** @type {Leaf[]} */ const leaves = [];
  spots.forEach(({ p, dir: T, tip, inner }, j) => {
    const out = unit([p[0] / DOME.r ** 2 + 1e-3, (p[1] - DOME.y) / DOME.h ** 2, p[2] / DOME.r ** 2]), h = clamp(p[1], 0, 1);
    let n = unit(madd(out, [0, 1, 0], 0.35 * h));
    const Tp = unit(madd(T, out, -(T[0] * out[0] + T[1] * out[1] + T[2] * out[2]))), k = cross(out, Tp);
    const f = tip ? (rnd() - 0.5) * 0.4 : (j % 2 ? 1 : -1) * (0.35 + rnd() * 0.6); // shingled close along the stem, alternately to either side
    let dir = unit(madd(madd(Tp, k, Math.tan(Math.min(1.25, Math.abs(f))) * Math.sign(f)), out, (inner ? 0 : 0.08 + 0.18 * h + rnd() * 0.1))); // over the skin, fanned to either side, standing off a little
    const l = inner ? (0.3 + rnd() * 0.06 + 0.25 * (0.75 - skin(p))) * (hi ? 1 : 1.3) : hi ? 0.19 + rnd() * 0.05 : (0.27 + rnd() * 0.08) * big, s = l * (inner ? 0.45 : hi ? 0.25 + rnd() * 0.04 : 0.36 + rnd() * 0.04), sh = inner || !hi ? 0.6 : 0.68;
    let side = unit(cross(n, dir));
    // a skirt leaf whose tip or shoulder would dip under the ground lies down ON it instead: flat, drooping only as far as the ground
    if (Math.min(...softLeaf(p, dir, side, s, l, sh).map((q) => q[1])) < 0.015) {
      const hd = unit([dir[0] + out[0] * 0.3 + 1e-4, 0, dir[2] + out[2] * 0.3]);
      dir = unit([hd[0], -Math.min(0.3, Math.max(0, p[1] - 0.015) / (0.9 * l)), hd[2]]); side = unit(cross([0, 1, 0], dir)); n = unit(cross(dir, side));
    }
    leaves.push({ p, dir, side, n, s, l, sh, c: j * 5 + 1, inner });
  });
  const blooms = [];
  for (let j = 0; j < leaves.length && blooms.length < (hi ? 16 : 8); j++) { const L = leaves[(j * 11) % leaves.length]; if (L.p[1] > 0.25 && skin(L.p) > 0.75) blooms.push({ p: madd(L.p, L.n, 0.04), n: L.n }); }
  return { stems, leaves, blooms };
}

/**
 * A shrub: a real bush. A loose dome of 6 (LOW) or 9 (HIGH) leafy sprays that all rise from one foot and arch out to uneven heights (a high one in the middle, alternately high and low round it, the low ones
 * skirting the ground), every leaf on a stem: small narrow ones shingled along the twigs at the outline, a few big darker ones inside (no solid core), lit on top and shaded beneath. `blossom` adds small flowers on the outer leaves. Scale 1:
 * about 1.05 m tall, 1.4 m wide, each bush varied by its place. `colours` are the leaf greens (the placement's `colour` tints the blossom only); `twig` colours the stems.
 * @param {PlantOptions & { blossom?: boolean, twig?: number }} o
 */
export function makeShrub(o) {
  const m = createMesher(), plan = shrubPlan(o), g = o.colours && o.colours.length ? o.colours : [0x4f8a3e, 0x5d9a48, 0x3f7a35];
  const bendOf = (/** @type {number} */ _x, /** @type {number} */ y) => clamp(y / 1.05, 0, 1) * 0.8, twig = rgb(o.twig ?? 0x5a4632);
  /** Light on top and outside, dark beneath and inside. @param {number} c @param {V3} v @param {number} k */
  const tone = (c, v, k) => rgb(c, (0.3 + 0.92 * clamp(v[1], 0, 1)) * (0.6 + 0.4 * clamp(Math.hypot(v[0], v[2]) / 0.6, 0, 1)) * k);
  for (const { pts, w } of plan.stems) {
    const e = pts[pts.length - 1], s = pts[0], h = unit([e[0] - s[0] + 1e-3, 0, e[2] - s[2]]), fine = w[0] < 0.02; // the fine twigs over the skin go green-brown, never wire-dark
    m.ribbon(pts, (t) => w[0] + (w[1] - w[0]) * t, [-h[2], h[0]], fine ? lerp3(twig, rgb(g[0], 0.7), 0.4) : lerp3(twig, rgb(0x000000), 0.35), fine ? lerp3(twig, rgb(g[0], 0.9), 0.55) : twig, bendOf);
  }
  plan.leaves.forEach(({ p, dir, side, s, l, sh, c: ci, inner }, i) => {
    const c = g[ci % g.length], k = (0.88 + ((i * 0.618) % 1) * 0.3) * (inner ? 0.72 : 1), [b, lc, tip, rc] = softLeaf(p, dir, side, s, l, sh), ml = tone(c, lc, k * 0.95), mr = tone(c, rc, k * 0.95);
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
  // no two alike: each bush, seeded by its place, is a little taller or lower, wider or narrower, and leans a little its own way
  return assemble({ ...o, kind: 'shrub', geometry: m.build(), amp: 0.07, push: 0.07, reach: 0.9, shadowGeometry: o.shadow ? shadowShape('shrub') : null, vary: { w: 0.18, h: 0.28, lean: 0.18 } });
}
