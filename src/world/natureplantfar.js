// NATURE KIT, PLANTS: THE CHEAP SHAPES. The far tree (about 40 triangles: what LITE draws for a tree kept with `keep: 'all'`) and the shadow stand-ins (one simple low shape per kind that casts for a
// whole group, `shadow: true`). Every far tree stands on a trunk that reaches the ground (a 3-sided post from below the ground into the crown), so nothing floats and nothing is a bare stick.
// Pure: the mesher only (natureplantgeo.js), no clock, no random number. Called by natureplantwoody.js, natureplantshrub.js and natureplantvine.js.
import { createMesher, rgb } from './natureplantgeo.js';

/** @typedef {import('./natureplantgeo.js').V3} V3 */
/** @typedef {ReturnType<typeof createMesher>} Mesher */
const TAU = Math.PI * 2;

/** A 3-sided post from just below the ground to `h` (6 triangles, rigid). @param {Mesher} m @param {number} h @param {number} r @param {V3} bark */
export function post(m, h, r, bark) {
  m.tube([[0, -0.05, 0], [0, h, 0]], (t) => r * (1 - 0.35 * t), 3, bark, bark, 0);
}

/** A cone of `n` sides from a ring at y (radius r) to an apex at y + h, with its underside (2n triangles). @param {Mesher} m @param {number} y @param {number} r @param {number} h @param {number} n @param {number} rot @param {V3} top @param {V3} mid @param {V3} under @param {import('./natureplantgeo.js').Bend} bend */
export function cone(m, y, r, h, n, rot, top, mid, under, bend) {
  for (let j = 0; j < n; j++) {
    const a0 = rot + (j / n) * TAU, a1 = rot + ((j + 1) / n) * TAU;
    /** @type {V3} */ const p0 = [Math.cos(a0) * r, y, Math.sin(a0) * r], p1 = /** @type {V3} */ ([Math.cos(a1) * r, y, Math.sin(a1) * r]);
    m.tri([0, y + h, 0], p0, p1, top, mid, mid, bend);
    m.tri([0, y + 0.08, 0], p1, p0, under, under, under, bend);
  }
}

/**
 * The far tree of one kind into `m`: about 40 triangles, a trunk to the ground. `g` the leaf tones, `bark` the bark colour, `bend` the crown's bend weight.
 * @param {Mesher} m @param {'broadleaf' | 'poplar' | 'conifer' | 'willow'} kind @param {number[]} g @param {V3} bark @param {import('./natureplantgeo.js').Bend} bend
 */
export function farTree(m, kind, g, bark, bend) {
  const c0 = g[0], c1 = g[1 % g.length];
  if (kind === 'conifer') {
    post(m, 2.2, 0.16, bark);
    for (let i = 0; i < 3; i++) { const t = i / 2; cone(m, 0.9 + t * 2.1, 1.25 * (1 - t * 0.55), 1.9 - 0.35 * t, 6, i * 0.5, rgb(g[i % g.length], 1.12), rgb(g[i % g.length], 0.8), rgb(c0, 0.3), bend); }
  } else if (kind === 'poplar') {
    post(m, 1.7, 0.13, bark);
    const sides = 5, rings = [[1.25, 0.5], [2.6, 0.82], [4.6, 0.55]], top = /** @type {V3} */ ([0, 7, 0]), foot = /** @type {V3} */ ([0, 1.05, 0]);
    /** @type {V3[][]} */ const pts = rings.map(([y, r], i) => Array.from({ length: sides }, (_, k) => /** @type {V3} */ ([Math.cos((k + i * 0.5) / sides * TAU) * r, y, Math.sin((k + i * 0.5) / sides * TAU) * r])));
    const shade = [rgb(c0, 0.45), rgb(c1, 0.85), rgb(c0, 1.05), rgb(c1, 1.15)];
    for (let k = 0; k < sides; k++) {
      const k2 = (k + 1) % sides;
      m.tri(foot, pts[0][k2], pts[0][k], rgb(c0, 0.32), shade[0], shade[0], bend);
      for (let i = 0; i < 2; i++) {
        m.tri(pts[i][k], pts[i][k2], pts[i + 1][k], shade[i], shade[i], shade[i + 1], bend);
        m.tri(pts[i][k2], pts[i + 1][k2], pts[i + 1][k], shade[i], shade[i + 1], shade[i + 1], bend);
      }
      m.tri(pts[2][k], pts[2][k2], top, shade[2], shade[2], shade[3], bend);
    }
  } else if (kind === 'willow') {
    post(m, 2.5, 0.24, bark);
    m.blob([0, 2.55, 0], [1.75, 1.55, 1.75], 41, rgb(c1, 0.98), rgb(c0, 0.3), bend, { jitter: 0.1, lowest: 0.75 });
    for (let i = 0; i < 6; i++) { // a few long hanging sheets round the rim: the weeping outline
      const a = i * (TAU / 6) + 0.3, dx = Math.cos(a), dz = Math.sin(a), r = 1.72;
      m.ribbon([[dx * r, 2.45, dz * r], [dx * (r + 0.12), 0.7, dz * (r + 0.12)]], () => 0.9, [-dz, dx], rgb(c1, 0.82), rgb(c0, 0.7), bend);
    }
  } else {
    post(m, 2.5, 0.2, bark);
    m.blob([0, 3.15, 0], [1.55, 1.3, 1.55], 51, rgb(c1, 1.15), rgb(c0, 0.38), bend, { jitter: 0.22, lowest: 0.7 });
    m.blob([0.55, 3.75, -0.2], [0.75, 0.6, 0.75], 52, rgb(c0, 1.25), rgb(c0, 0.6), bend, { jitter: 0.2, lowest: 0.8 }); // a second lump: the outline is not one ball
  }
}

/**
 * The shadow stand-in of one kind: a simple closed low shape the size of the plant (20 to 26 triangles), drawn only into the shadow map. Shrub and vine sizes are their scale-1 sizes.
 * @param {'broadleaf' | 'poplar' | 'conifer' | 'willow' | 'shrub' | 'vine'} kind @returns {import('three').BufferGeometry}
 */
export function shadowShape(kind) {
  const m = createMesher(), k = /** @type {V3} */ ([0, 0, 0]);
  if (kind === 'shrub') m.blob([0, 0.5, 0], [0.72, 0.55, 0.72], 61, k, k, 0, { jitter: 0, lowest: 0.9 });
  else if (kind === 'vine') m.blob([0, 1.6, 0.08], [0.9, 0.95, 0.1], 62, k, k, 0, { jitter: 0, lowest: 1 });
  else if (kind === 'conifer') { post(m, 1.2, 0.16, k); cone(m, 0.9, 1.25, 4.1, 6, 0, k, k, k, 0); }
  else if (kind === 'poplar') { post(m, 1.5, 0.13, k); m.blob([0, 3.6, 0], [0.75, 2.6, 0.75], 63, k, k, 0, { jitter: 0, lowest: 1 }); }
  else if (kind === 'willow') { post(m, 1.6, 0.24, k); m.blob([0, 2.4, 0], [2.0, 1.75, 2.0], 64, k, k, 0, { jitter: 0, lowest: 0.85 }); }
  else { post(m, 2.4, 0.2, k); m.blob([0, 3.25, 0], [1.75, 1.25, 1.75], 65, k, k, 0, { jitter: 0, lowest: 0.8 }); }
  return m.build();
}
