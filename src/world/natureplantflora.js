// NATURE KIT, PLANTS: THE SOFT ONES. makeGrassClump, makeFlowers (tulip, daisy, bell, spike heads), makeReeds, makeFern. Each takes { placements, colours, seed, tier, reducedMotion } and returns
// { object, update(t, cat), dispose() } (natureplantbase.js); each is ONE instanced draw. The prototype plant is built once from the seed; every placement is that plant moved, turned and scaled.
// How to call them, the triangle cost and the species each suits: docs/nature-kit/plants.md.
import { createMesher, rgb, lerp3, stream, byHeight, arc } from './natureplantgeo.js';
import { assemble, tierName } from './natureplantbase.js';

/** @typedef {import('./natureplantbase.js').PlantOptions} PlantOptions */
/** @typedef {import('./natureplantgeo.js').V3} V3 */
const TAU = Math.PI * 2;
/** A horizontal unit vector at angle a, as [x, z]. @param {number} a @returns {[number, number]} */
const dir = (a) => [Math.cos(a), Math.sin(a)];
/** Across-the-blade direction for a blade leaning along angle a. @param {number} a @returns {[number, number]} */
const across = (a) => [-Math.sin(a), Math.cos(a)];

/** A ground-cover tuft of grass blades fanned from one root (a lawn tuft, a meadow clump). Scale 1 is about 0.35 m tall. @param {PlantOptions & { blade?: number, dry?: number }} o */
export function makeGrassClump(o) {
  const hi = tierName(o.tier) === 'high', rnd = stream((o.seed ?? 1) * 7 + 1), m = createMesher();
  const blades = hi ? 15 : 9, green = o.blade ?? 0x5f9f48, dry = o.dry ?? 0;
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * TAU * 1.618 + rnd() * 0.5, h = 0.22 + rnd() * 0.2, lean = h * (0.25 + rnd() * 0.5), r = 0.02 + rnd() * 0.05, [dx, dz] = dir(a);
    const base = rgb(green, 0.62 + rnd() * 0.12), tip = lerp3(rgb(green, 1.15), rgb(0xd8c878, 1), dry * rnd());
    m.ribbon(arc(h, lean, dx, dz, 4, dx * r, dz * r), (t) => 0.034 * (1 - t * t * 0.98) + 0.002, across(a), base, tip, byHeight(h * 0.95), 0.25);
  }
  return assemble({ ...o, kind: 'grass', geometry: m.build(), amp: 0.16, push: 0.14, reach: 0.7 });
}

/** A ring of arching leaves at the root (`segs` bends each, `fold` creases it). @param {ReturnType<typeof createMesher>} m @param {number} h @param {unknown} _stem @param {number} rootLeaves @param {V3} green @param {() => number} rnd @param {number} [len] @param {number} [segs] @param {number} [fold] */
function leaves(m, h, _stem, rootLeaves, green, rnd, len = 0.42, segs = 4, fold = 0.3) {
  for (let i = 0; i < rootLeaves; i++) {
    const a = (i / rootLeaves) * TAU + rnd() * 0.6, [dx, dz] = dir(a), l = h * (len + rnd() * 0.15);
    m.ribbon(arc(l, l * 0.7, dx, dz, segs, dx * 0.012, dz * 0.012, 0.01), (t) => 0.1 * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.1)) * (1 - 0.2 * t) + 0.004, across(a), lerp3(green, rgb(0x000000), 0.25), green, byHeight(h), fold);
  }
}

/** One petal: a cupped ribbon from the flower's centre, leaning out and up. @param {ReturnType<typeof createMesher>} m @param {V3} c @param {number} a @param {number} len @param {number} wid @param {number} out @param {number} tilt @param {V3} base @param {V3} tip @param {number} h @param {number} [segs] */
function petal(m, c, a, len, wid, out, tilt, base, tip, h, segs = 3) {
  const [dx, dz] = dir(a), pts = /** @type {V3[]} */ ([]);
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, r = len * t * Math.cos(tilt) * out * (1 + 0.2 * t), up = len * t * Math.sin(tilt) - len * 0.35 * t * t * (1 - out);
    pts.push([c[0] + dx * r, c[1] + up, c[2] + dz * r]);
  }
  m.ribbon(pts, (t) => wid * Math.sin(Math.PI * Math.min(1, 0.18 + t * 0.9)) + 0.002, across(a), base, tip, byHeight(h), segs > 2 ? 0.18 : 0);
}

/**
 * Flowers on a bending stem with leaves, one head kind per call: 'tulip' (a cupped bloom of six petals), 'daisy' (a yellow eye in a ring of white rays, facing the sky and tilting a little), 'bell' (a nodding stem hung
 * with bells), 'spike' (a tall column of small florets, a lupin, foxglove or lavender). `colours` colour the heads (the placement's own `colour` wins). Scale 1: tulip 0.42 m, daisy 0.32, bell 0.38, spike 0.62.
 * @param {PlantOptions & { head?: 'tulip' | 'daisy' | 'bell' | 'spike', leaf?: number }} o
 */
export function makeFlowers(o) {
  const head = o.head ?? 'tulip', hi = tierName(o.tier) === 'high', rnd = stream((o.seed ?? 1) * 11 + 3), m = createMesher();
  const green = rgb(o.leaf ?? 0x4f8f3e), stemC = rgb(0x5a9444, 0.9), white = /** @type {V3} */ ([1, 1, 1]), shade = /** @type {V3} */ ([0.78, 0.74, 0.74]);
  const H = { tulip: 0.42, daisy: 0.32, bell: 0.38, spike: 0.62 }[head];
  const lean = H * 0.12, la = rnd() * TAU, [lx, lz] = dir(la), top = /** @type {V3} */ ([lx * lean, H, lz * lean]);
  if (head === 'tulip') {
    m.tube(arc(H * 0.82, lean * 0.9, lx, lz, 3), (t) => 0.011 - 0.003 * t, 3, stemC, stemC, byHeight(H));
    leaves(m, H, [], 2, green, rnd, 0.62, 3, 0);
    m.tint = 1;
    const c = /** @type {V3} */ ([top[0], H * 0.82, top[2]]), n = hi ? 5 : 4;
    for (let i = 0; i < n; i++) petal(m, c, (i / n) * TAU + 0.3, 0.21, 0.09, 0.42, 1.25, shade, white, H, 2);
    m.tint = 0;
    m.tri([c[0] - 0.02, c[1] + 0.005, c[2]], [c[0] + 0.02, c[1] + 0.005, c[2]], [c[0], c[1] + 0.02, c[2] + 0.02], rgb(0x3a3a2a));
  } else if (head === 'daisy') {
    m.tube(arc(H * 0.9, lean, lx, lz, 4), (t) => 0.007 - 0.002 * t, 3, stemC, stemC, byHeight(H));
    leaves(m, H, [], hi ? 5 : 3, green, rnd, 0.45);
    const c = /** @type {V3} */ ([lx * lean * 0.9, H * 0.9, lz * lean * 0.9]), n = hi ? 12 : 8;
    m.tint = 1;
    for (let i = 0; i < n; i++) petal(m, c, (i / n) * TAU, 0.1, 0.034, 1, 0.2, shade, white, H);
    m.tint = 0;
    const gold = rgb(0xf0b820), dark = rgb(0xc88a10), s = 0.04;
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, b = ((i + 1) / 6) * TAU; m.tri([c[0], c[1] + 0.022, c[2]], [c[0] + Math.cos(a) * s, c[1] + 0.006, c[2] + Math.sin(a) * s], [c[0] + Math.cos(b) * s, c[1] + 0.006, c[2] + Math.sin(b) * s], gold, dark, dark, byHeight(H)); }
  } else if (head === 'bell') {
    const stem = arc(H, H * 0.55, lx, lz, 6);
    m.tube(stem, (t) => 0.007 - 0.0035 * t, 3, stemC, stemC, byHeight(H));
    leaves(m, H, stem, hi ? 3 : 2, green, rnd, 0.5);
    const bells = hi ? 5 : 3;
    m.tint = 1;
    for (let i = 0; i < bells; i++) {
      const t = 0.5 + (i / bells) * 0.5, p = stem[Math.min(5, Math.round(t * 5))], a = la + (i % 2 ? 0.6 : -0.6) + rnd() * 0.3, [dx, dz] = dir(a), s = 1 - i * 0.1;
      const top0 = /** @type {V3} */ ([p[0] + dx * 0.025, p[1] - 0.02, p[2] + dz * 0.025]);
      m.tube([p, top0], () => 0.003, 3, stemC, stemC, byHeight(H));
      m.tube([top0, [top0[0] + dx * 0.012, top0[1] - 0.03 * s, top0[2] + dz * 0.012], [top0[0] + dx * 0.03, top0[1] - 0.075 * s, top0[2] + dz * 0.03]], (t) => (0.011 + 0.03 * t * t) * s, 6, shade, white, byHeight(H));
    }
    m.tint = 0;
  } else {
    m.tube(arc(H, lean * 0.6, lx, lz, 5), (t) => 0.012 - 0.007 * t, 4, stemC, stemC, byHeight(H));
    leaves(m, H, [], hi ? 4 : 3, green, rnd, 0.32);
    const n = hi ? 16 : 9;
    m.tint = 1;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), y = H * (0.42 + 0.56 * t), s = (1 - t * 0.65) * 0.034, a = i * 2.4 + 0.5, [dx, dz] = dir(a), x = lx * lean * 0.6 * (y / H) ** 2, z = lz * lean * 0.6 * (y / H) ** 2;
      const c = /** @type {V3} */ ([x + dx * 0.012, y, z + dz * 0.012]);
      m.tube([c, [c[0] + dx * s * 0.8, c[1] + s * 0.7, c[2] + dz * s * 0.8], [c[0] + dx * s * 1.1, c[1] + s * 1.9, c[2] + dz * s * 1.1]], (u) => (1 - u) * s * 0.6, 4, shade, white, byHeight(H));
    }
    m.tint = 0;
  }
  return assemble({ ...o, kind: `flowers-${head}`, geometry: m.build(), amp: 0.11 * (H / 0.4), push: 0.24, reach: 0.7 });
}

/** A stand of reeds: tall folded blades arching downwind, and either cattail sausages, feathery plumes or nothing on the tallest. Scale 1 is about 1.5 m. @param {PlantOptions & { head?: 'cattail' | 'plume' | 'none', blade?: number }} o */
export function makeReeds(o) {
  const head = o.head ?? 'cattail', hi = tierName(o.tier) === 'high', rnd = stream((o.seed ?? 1) * 13 + 5), m = createMesher();
  const green = o.blade ?? 0x6f9a50, blades = hi ? 9 : 6;
  for (let i = 0; i < blades; i++) {
    const a = rnd() * TAU, h = 1.0 + rnd() * 0.65, lean = h * (0.12 + rnd() * 0.3), r = 0.03 + rnd() * 0.1, [dx, dz] = dir(a);
    m.ribbon(arc(h, lean, dx, dz, 5, dx * r, dz * r), (t) => 0.05 * (1 - t * t * 0.96) + 0.003, across(a), rgb(green, 0.55 + rnd() * 0.12), rgb(green, 1.1), byHeight(1.5), 0.3);
  }
  const heads = head === 'none' ? 0 : hi ? 3 : 2;
  for (let i = 0; i < heads; i++) {
    const a = rnd() * TAU, h = 1.45 + rnd() * 0.25, lean = 0.1 + rnd() * 0.12, [dx, dz] = dir(a), r = (rnd() - 0.5) * 0.12, stem = arc(h, lean, dx, dz, 5, dx * r, dz * r);
    m.tube(stem, (t) => 0.009 - 0.003 * t, 3, rgb(green, 0.7), rgb(green, 0.9), byHeight(1.5));
    const t0 = stem[4];
    if (head === 'cattail') {
      const brown = rgb(0x6a4228), dk = rgb(0x4a2c18);
      m.tube([[t0[0], t0[1] - 0.26, t0[2]], [t0[0], t0[1] - 0.17, t0[2]], [t0[0], t0[1] - 0.04, t0[2]], [t0[0], t0[1] + 0.02, t0[2]]], (u) => 0.021 * Math.min(1, Math.sin(Math.min(1, u * 1.15 + 0.1) * Math.PI * 0.95) + 0.05), 5, dk, brown, byHeight(1.5));
      m.tube([[t0[0], t0[1] + 0.01, t0[2]], [t0[0], t0[1] + 0.1, t0[2]]], (u) => 0.004 * (1 - u), 3, rgb(0xc8b070), rgb(0xc8b070), byHeight(1.5));
    } else {
      const sand = rgb(0xb8a070), pale = rgb(0xe0d4a8);
      for (let k = 0; k < 5; k++) {
        const b = (k / 5) * TAU, [bx, bz] = dir(b);
        m.ribbon([t0, [t0[0] + bx * 0.04, t0[1] + 0.1, t0[2] + bz * 0.04], [t0[0] + bx * 0.1 + dx * 0.04, t0[1] + 0.17, t0[2] + bz * 0.1 + dz * 0.04]], (u) => 0.05 * (1 - u * 0.8), across(b), sand, pale, byHeight(1.5), 0.2);
      }
    }
  }
  return assemble({ ...o, kind: `reeds-${head}`, geometry: m.build(), amp: 0.3, push: 0.2, reach: 0.9 });
}

/**
 * A fern: a rosette of arching fronds and a few young curled ones (fiddleheads). Each frond is a rib that rises steeply and arches over, with joined leaflets on both sides that grow to the middle and taper to
 * the tip (a saw-toothed blade that reads from the path). Scale 1 is about 0.5 m tall and 0.9 m across. @param {PlantOptions & { frond?: number }} o
 */
export function makeFern(o) {
  const hi = tierName(o.tier) === 'high', rnd = stream((o.seed ?? 1) * 17 + 7), m = createMesher();
  const green = rgb(o.frond ?? 0x4a8a3c), fronds = hi ? 9 : 5, segs = hi ? 10 : 7, dark = lerp3(green, rgb(0x000000), 0.5), light = lerp3(green, rgb(0xc4e27a), 0.3);
  const bend = (/** @type {number} */ x, /** @type {number} */ _y, /** @type {number} */ z) => Math.min(1, Math.hypot(x, z) / 0.5);
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * TAU + rnd() * 0.5, [dx, dz] = dir(a), [sx, sz] = across(a), L = 0.78 + rnd() * 0.2, e0 = 1.42 + rnd() * 0.1, e1 = -0.35 - rnd() * 0.3;
    /** @type {V3[]} */ const rib = [[dx * 0.03, 0.02, dz * 0.03]];
    for (let k = 1; k <= segs; k++) { // the rib: steep at the root, arching over to a drooping tip
      const e = e0 + (e1 - e0) * ((k - 0.5) / segs), p = rib[k - 1], st = L / segs;
      rib.push([p[0] + dx * Math.cos(e) * st, p[1] + Math.sin(e) * st, p[2] + dz * Math.cos(e) * st]);
    }
    for (let k = 1; k < segs; k++) { // joined leaflets: each spans one stretch of rib, the next starts where it ends (no gaps), longest near the middle
      const t = (k + 0.5) / segs, u = (t - 0.1) / 0.9, len = 0.17 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 0.7) * (1 - 0.25 * t) + 0.015, p = rib[k], q = rib[k + 1];
      const fx = q[0] - p[0], fy = q[1] - p[1], fz = q[2] - p[2], fl = Math.hypot(fx, fy, fz) || 1, base = lerp3(dark, green, Math.min(1, t * 1.4)), tip = lerp3(green, light, t);
      for (const side of [-1, 1]) {
        m.tri(p, q, [(p[0] + q[0]) / 2 + sx * side * len + (fx / fl) * len * 0.5, (p[1] + q[1]) / 2 - len * 0.32, (p[2] + q[2]) / 2 + sz * side * len + (fz / fl) * len * 0.5], base, base, tip, bend);
      }
    }
  }
  for (let i = 0; i < (hi ? 3 : 1); i++) { // fiddleheads: a short stalk rolled into a crozier at the top
    const a = i * 2.2 + rnd(), [dx, dz] = dir(a), h = 0.2 + rnd() * 0.1, rc = 0.06, cx = dx * (0.05 + rc), cz = dz * (0.05 + rc), cyy = h;
    /** @type {V3[]} */ const pts = [[dx * 0.02, 0.01, dz * 0.02], [dx * 0.04, h * 0.55, dz * 0.04]];
    for (let k = 0; k <= 6; k++) { const th = (k / 6) * TAU * 0.85, r = rc * (1 - 0.6 * k / 6); pts.push([cx - dx * Math.cos(th) * r, cyy + Math.sin(th) * r, cz - dz * Math.cos(th) * r]); }
    m.ribbon(pts, (t) => 0.034 - 0.014 * t, across(a), lerp3(dark, green, 0.5), light, bend);
  }
  return assemble({ ...o, kind: 'fern', geometry: m.build(), amp: 0.1, push: 0.12, reach: 0.7 });
}
