// SHARED NATURE KIT, drift: makeMist. A FEW soft, LOW patches of mist lying over water or wet ground: each a shallow mound whose alpha fades to nothing at its rim (vertex alpha, no texture, no
// Points, never a glowing dot). The count is strictly capped (MIST_MAX at HIGH, half at LOW, none at LITE) and each patch is small, so the see-through area stays small. A patch drifts a little
// and breathes; reduced motion holds it still. One draw call. Docs: docs/nature-kit/water.md.
import { tierOf, nothing, bin, paintMaterial, liveMesh, rgbOf, noise1, streamOf } from './naturewatercore.js';
/** @import { KitBase, Built, XZ } from './naturewatercore.js' */

export const MIST_MAX = 6; // patches, whatever the caller asks for
const SEG = 16;
const RINGS = [[0.35, 0.7, 0.7], [0.7, 0.22, 0.1], [1, 0.02, 0]]; // [radius share, height share, alpha share] of the three rings round the crown: a flat mound that has all but faded by 0.7 of its radius (no hard dome edge)
const VERTS = 1 + RINGS.length * SEG;

/**
 * makeMist({ patches, y, height, color, alpha, seed, tier, reducedMotion })
 * `patches` { x, z, r } (at most MIST_MAX are used, and an LOW tier half); `y` where the mist lies (the water or ground height); `height` how tall the crown is (default 0.55 m);
 * `alpha` the crown's opacity (default 0.34). 80 triangles a patch, one draw call.
 * @param {KitBase & { patches: { x: number, z: number, r?: number }[], y?: number, height?: number, color?: number, alpha?: number }} o
 * @returns {Built & { count: number }}
 */
export function makeMist(o) {
  const tier = tierOf(o), still = !!o.reducedMotion;
  const want = Math.min(MIST_MAX, o.patches.length), n = tier === 'lite' ? 0 : tier === 'low' ? Math.ceil(want / 2) : want;
  if (!n) return Object.assign(nothing('naturewater:mist'), { count: 0 });
  const patches = Array.from({ length: n }, (_, i) => o.patches[Math.floor((i * want) / n)]);
  const rnd = streamOf(o.seed, 61), y = o.y ?? 0.03, H = o.height ?? 0.55, A = o.alpha ?? 0.34, rgb = rgbOf(o.color ?? 0xe4ecf2);
  const ph = patches.map(() => rnd() * 6.2832), spin = patches.map(() => (rnd() - 0.5) * 0.6);
  const ind = new Uint32Array(n * SEG * (1 + (RINGS.length - 1) * 2) * 3);
  let k = 0;
  for (let p = 0; p < n; p++) {
    const b = p * VERTS;
    for (let i = 0; i < SEG; i++) {
      const j = (i + 1) % SEG;
      ind[k++] = b; ind[k++] = b + 1 + j; ind[k++] = b + 1 + i; // wound to face up: the lit, two-sided material lights it from above (wound down, it was lit from below: grey)
      for (let r = 0; r < RINGS.length - 1; r++) {
        const a0 = b + 1 + r * SEG, a1 = b + 1 + (r + 1) * SEG;
        ind[k++] = a0 + i; ind[k++] = a0 + j; ind[k++] = a1 + i; ind[k++] = a0 + j; ind[k++] = a1 + j; ind[k++] = a1 + i;
      }
    }
  }
  const bins = bin();
  const live = liveMesh(n * VERTS, ind, bins.mat(paintMaterial({ transparent: true, doubleSide: true })), true, 'naturewater:mist');
  bins.geo(live.geometry);
  const P = live.positions, C = live.colors;
  function frame(/** @type {number} */ t) {
    for (let p = 0; p < n; p++) {
      const s = patches[p], R0 = s.r ?? 2.2, breathe = 1 + 0.07 * Math.sin(t * 0.21 + ph[p]), cx = s.x + Math.sin(t * 0.045 + ph[p]) * 0.55, cz = s.z + Math.cos(t * 0.037 + ph[p] * 1.3) * 0.45;
      const rise = 0.88 + 0.12 * Math.sin(t * 0.17 + ph[p] * 2), b = p * VERTS;
      P[b * 3] = cx; P[b * 3 + 1] = y + H * rise; P[b * 3 + 2] = cz;
      C[b * 4] = rgb[0]; C[b * 4 + 1] = rgb[1]; C[b * 4 + 2] = rgb[2]; C[b * 4 + 3] = A * 0.85;
      for (let r = 0; r < RINGS.length; r++) {
        for (let i = 0; i < SEG; i++) {
          const a = (i / SEG) * 6.2832 + spin[p] * 0.2, wob = 1 + 0.2 * noise1(a * 1.6 + ph[p] + t * 0.02, p + 3 + r), rr = R0 * breathe * RINGS[r][0] * wob;
          const v = b + 1 + r * SEG + i;
          P[v * 3] = cx + Math.cos(a) * rr; P[v * 3 + 1] = y + 0.02 + H * RINGS[r][1] * rise; P[v * 3 + 2] = cz + Math.sin(a) * rr * 0.9;
          C[v * 4] = rgb[0]; C[v * 4 + 1] = rgb[1]; C[v * 4 + 2] = rgb[2]; C[v * 4 + 3] = A * RINGS[r][2] * (0.85 + 0.15 * noise1(a * 2 + p, 8 + r));
        }
      }
    }
    live.touch();
  }
  frame(still ? 20 : 0);
  return {
    object: live.mesh, count: n,
    update(/** @type {number} */ t, /** @type {XZ | null | undefined} */ _cat) { if (!still) frame(t); },
    dispose() { live.mesh.removeFromParent(); bins.free(); },
  };
}
