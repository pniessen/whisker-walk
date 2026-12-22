// NATURE KIT, PLANTS: THE WOODY ONES. makeShrub (a bush of leaf lumps on visible twigs, with optional blossom or berries) and makeTreeCrown (a tapering, branching trunk with leaf clusters that have depth and gaps:
// 'broadleaf', 'poplar', 'conifer' or 'willow'). The trunk and branches are RIGID (aBend 0: what is seen matches the collider, src/render/wind.js's rule); only the leaves and crown tips bend. Same call shape
// as the soft plants: { placements, colours, seed, tier, reducedMotion } -> { object, update(t, cat), dispose() }, one draw each (natureplantbase.js). Docs: docs/nature-kit/plants.md.
import { createMesher, rgb, lerp3, stream, clamp } from './natureplantgeo.js';
import { assemble, tierName } from './natureplantbase.js';

/** @typedef {import('./natureplantbase.js').PlantOptions} PlantOptions */
/** @typedef {import('./natureplantgeo.js').V3} V3 */
const TAU = Math.PI * 2;

/**
 * A shrub: five to nine flattened leaf lumps in two or three greens over a few bare twigs (the dark gaps under it read as depth), `blossom` adds small flower clusters on the outside. Scale 1: 1.0 m tall, 1.3 m wide.
 * `colours` are the leaf greens (the placement's `colour` tints the blossom only).
 * @param {PlantOptions & { blossom?: boolean, twig?: number }} o
 */
export function makeShrub(o) {
  const hi = tierName(o.tier) === 'high', rnd = stream((o.seed ?? 1) * 19 + 11), m = createMesher();
  const g = o.colours && o.colours.length ? o.colours : [0x4f8a3e, 0x5d9a48, 0x3f7a35];
  const lumps = hi ? 8 : 5, bendOf = (/** @type {number} */ _x, /** @type {number} */ y) => clamp((y - 0.15) / 0.8, 0, 1) * 0.8;
  const twig = rgb(o.twig ?? 0x5a4632);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + rnd(), x = Math.cos(a) * 0.3, z = Math.sin(a) * 0.3;
    m.tube([[Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05], [x * 0.8, 0.16, z * 0.8], [x * 1.1, 0.32, z * 1.1]], (t) => 0.03 - 0.016 * t, 4, twig, twig, 0);
  }
  for (let i = 0; i < lumps; i++) {
    const a = i * 2.4 + rnd() * 0.5, ring = i === 0 ? 0 : 0.34 + rnd() * 0.2, y = 0.34 + (i === 0 ? 0.3 : rnd() * 0.2), r = (i === 0 ? 0.5 : 0.36 + rnd() * 0.12) * (1 + (i % 3) * 0.06);
    const c = g[i % g.length];
    m.blob([Math.cos(a) * ring, y, Math.sin(a) * ring], [r * 1.1, r * 0.82, r * 1.1], 20 + i, rgb(c, 1.2), rgb(c, 0.42), bendOf, { detail: hi && i === 0 ? 1 : 0, jitter: 0.3, lowest: 0.5 });
  }
  if (o.blossom) {
    m.tint = 1;
    const n = hi ? 16 : 8, pale = /** @type {V3} */ ([0.82, 0.8, 0.8]), white = /** @type {V3} */ ([1, 1, 1]);
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996, u = 0.15 + ((i * 0.618) % 1) * 0.8, ring = 0.52 * (1 - u * 0.6), c = /** @type {V3} */ ([Math.cos(a) * ring, 0.38 + u * 0.55, Math.sin(a) * ring]), s = 0.055;
      const nx = Math.cos(a), nz = Math.sin(a);
      m.tri([c[0] + nz * s, c[1], c[2] - nx * s], [c[0] - nz * s, c[1], c[2] + nx * s], [c[0] + nx * s * 0.8, c[1] + s * 1.2, c[2] + nz * s * 0.8], pale, pale, white, bendOf);
      m.tri([c[0], c[1] - s, c[2]], [c[0], c[1] + s, c[2]], [c[0] + nx * s * 1.1, c[1], c[2] + nz * s * 1.1], pale, white, white, bendOf);
    }
    m.tint = 0;
  }
  return assemble({ ...o, kind: 'shrub', geometry: m.build(), amp: 0.07, push: 0.07, reach: 0.9 });
}

/** A branch from the trunk to a crown point: a tapering tube, rigid. @param {ReturnType<typeof createMesher>} m @param {V3} from @param {V3} to @param {number} r0 @param {V3} bark */
function branch(m, from, to, r0, bark) {
  const mid = /** @type {V3} */ ([(from[0] + to[0]) / 2 + (to[2] - from[2]) * 0.08, (from[1] + to[1]) / 2 + 0.08, (from[2] + to[2]) / 2 - (to[0] - from[0]) * 0.08]);
  m.tube([from, mid, to], (t) => r0 * (1 - t * 0.78), 4, bark, lerp3(bark, rgb(0x000000), 0.1), 0);
}

/**
 * A tree crown on a trunk. kind 'broadleaf' (a trunk forking into branches that each carry a leaf cluster, with sky between), 'poplar' (a tall narrow column of lumps), 'conifer' (drooping star-edged tiers, dark underneath)
 * or 'willow' (a dome over long hanging fronds). `colours` are the leaf tones, `trunk` the bark. Scale 1: broadleaf 4.2 m, poplar 7 m, conifer 5 m, willow 4 m. Only the leaves and crown tips bend; the trunk is rigid.
 * @param {PlantOptions & { kind?: 'broadleaf' | 'poplar' | 'conifer' | 'willow', trunk?: number }} o
 */
export function makeTreeCrown(o) {
  const kind = o.kind ?? 'broadleaf', hi = tierName(o.tier) === 'high', rnd = stream((o.seed ?? 1) * 23 + 13), m = createMesher();
  const g = o.colours && o.colours.length ? o.colours : kind === 'conifer' ? [0x2f6a3e, 0x3b7a47] : [0x4f8a3e, 0x62a04a, 0x3f7a35], bark = rgb(o.trunk ?? (kind === 'willow' ? 0x6a5a44 : 0x6b4f35)), barkTip = rgb(o.trunk ?? 0x6b4f35, 0.75);
  const top = { broadleaf: 4.2, poplar: 7, conifer: 5, willow: 4 }[kind];
  /** @param {number} y0 @param {number} y1 */ const crownBend = (y0, y1) => (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => clamp(((y - y0) / (y1 - y0)) * 0.55 + Math.hypot(x, z) * 0.18, 0, 1);
  const trunk = (/** @type {number} */ h, /** @type {number} */ r) => m.tube([[0, -0.05, 0], [0, 0.2, 0], [0.03, h * 0.35, 0.01], [0.04, h * 0.7, 0.02], [0.02, h, 0]], (t) => r * (1 - 0.55 * t + 0.4 * Math.max(0, 1 - t * 6)), hi ? 6 : 5, bark, barkTip, 0);
  if (kind === 'conifer') {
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
    trunk(1.6, 0.14);
    const n = hi ? 9 : 6;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), y = 1.5 + t * (top - 2.6), r = 0.62 * Math.sin(Math.PI * (0.2 + t * 0.78)) + 0.12, a = i * 2.4, c = g[i % g.length], j = 0.1 * (1 - t);
      m.blob([Math.cos(a) * j, y, Math.sin(a) * j], [r, 0.85, r], 30 + i, rgb(c, 1.2), rgb(c, 0.4), crownBend(1.4, top), { detail: 0, jitter: 0.3 });
    }
  } else if (kind === 'willow') {
    trunk(1.9, 0.27);
    const bendOf = crownBend(1.5, top);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + rnd(); branch(m, [0, 1.6, 0], [Math.cos(a) * 0.9, 2.7, Math.sin(a) * 0.9], 0.11, bark); }
    const n = hi ? 7 : 5;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + 0.3, ring = i === 0 ? 0 : 1.0, c = g[i % g.length];
      m.blob([Math.cos(a) * ring, 2.85 + (i === 0 ? 0.4 : 0), Math.sin(a) * ring], [1.25, 0.95, 1.25], 40 + i, rgb(c, 1.15), rgb(c, 0.45), bendOf, { jitter: 0.3, lowest: 0.75 });
    }
    const f = hi ? 26 : 14;
    for (let i = 0; i < f; i++) {
      const a = (i / f) * TAU + rnd() * 0.25, r0 = 1.1 + rnd() * 0.5, len = 2.1 + rnd() * 0.7, [dx, dz] = [Math.cos(a), Math.sin(a)], c = g[i % g.length];
      const pts = /** @type {V3[]} */ ([0, 1, 2, 3].map((k) => { const t = k / 3; return [dx * (r0 + 0.35 * t * t), 3.0 - len * t, dz * (r0 + 0.35 * t * t)]; }));
      m.ribbon(pts, (t) => 0.4 * (1 - t * 0.7), [-dz, dx], rgb(c, 0.8 + (i % 3) * 0.1), rgb(c, 1.35), (/** @type {number} */ _x, /** @type {number} */ y) => clamp((3.1 - y) / 2.4, 0.1, 1), 0.2);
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
  return assemble({ ...o, kind: `crown-${kind}`, geometry: m.build(), amp: 0.2, push: 0, reach: 0 });
}
