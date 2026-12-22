// =============================================================================
// GULL CRATER ISLE: WATER AND WEATHER (a beauty pass). The sea is the biggest thing a child looks at from this island's paths, and it was one flat blue sheet with no edge. This pass gives it a real shore:
//   - the SEA'S SURF (this file's own ribbon, the one thing the nature kit cannot make: the kit dresses a circle or a rectangle of water, and the sea is the open water OUTSIDE an oval): a pale shelf of
//     shallow, sandy-bottomed water (turquoise, fading out over 7 m), a swash of foam that washes up against the coast rocks and back, and two broken lines of breaking wave that rolls in from the open sea
//     and dissolves on the shelf, as the real thing does on a rocky, wind-swept island coast. Nothing at the cove's mouth (the jetty and the boat are there);
//   - the CRATER LAKE and the COVE get the kit's shoreline (docs/nature-kit/water.md): a soft damp darkening of the bank and a few short wisps of foam, the real shore of the plan's own `waters`.
// Two draw calls (the sea's ribbon, the kit's shoreline), no light, no collider, no Points. Seeded (a hash of the arc, no random number), motion is a pure function of the life's clock, reduced motion holds one still
// frame, LOW draws about half, LITE nothing. Part of the lazy stage (windislestageb.js).
// =============================================================================

import * as THREE from 'three';
import { makeShoreline } from './naturewater.js';
import { tierOf, nothing, bin, paintMaterial, liveMesh, noise1, smooth, rgbOf } from './naturewatercore.js';
import * as P from './windisleplan.js';
import { rockBarkLevel } from './windislerock.js';
/** @import { Built } from './naturewatercore.js' */

export const SEA_Y = 0.045; // the sea sheet's height (windisle.js)
const SEED = 0x6c1;
const HOLE = 1.045; // the sea's oval hole, as a multiple of the island's oval (windisle.js)
const STILL_T = 3.4; // the still frame's moment
const SHELF = 0x7fd2d0, FOAM = 0xf2f8f6, WET = 0x3b3a2c, CAT = 0xdcecf2;

/** The lake and the cove as `waters` records (windisle.js's own, redrawn here so this file never imports the landing). */
export const windisleWaters = () => [
  { id: P.LAKE.id, kind: /** @type {const} */ ('circle'), x: P.LAKE.x, z: P.LAKE.z, r: P.LAKE.r, shallow: P.LAKE.shallow },
  { id: P.COVE_WATER.id, kind: /** @type {const} */ ('circle'), x: P.COVE_WATER.cx, z: P.COVE_WATER.cz, r: P.COVE_WATER.rx + 0.1, decks: P.COVE_WATER.decks.map((d) => ({ ...d })) },
];

/** Equal steps (about `step` m) round the sea's edge: { x, z, nx, nz (outward), s (arc length), cove (0 at the cove's mouth, 1 elsewhere) }. Pure. */
export function seaEdge(step = 2.4) {
  const o = P.ISLAND.oval, rx = o.rx * HOLE, rz = o.rz * HOLE, N = 2000;
  const at = (/** @type {number} */ a) => [o.cx + Math.cos(a) * rx, o.cz + Math.sin(a) * rz];
  /** @type {number[]} */ const arc = [0];
  for (let i = 1; i <= N; i++) { const [x0, z0] = at(((i - 1) / N) * Math.PI * 2), [x1, z1] = at((i / N) * Math.PI * 2); arc.push(arc[i - 1] + Math.hypot(x1 - x0, z1 - z0)); }
  const total = arc[N], n = Math.max(8, Math.round(total / step));
  /** @type {{ x: number, z: number, nx: number, nz: number, s: number, u: number, cove: number }[]} */ const out = [];
  let j = 0;
  for (let i = 0; i < n; i++) {
    const target = (i / n) * total;
    while (j < N - 1 && arc[j + 1] < target) j++;
    const a = ((j + (target - arc[j]) / ((arc[j + 1] - arc[j]) || 1)) / N) * Math.PI * 2, [x, z] = at(a);
    const nx0 = Math.cos(a) / rx, nz0 = Math.sin(a) / rz, nl = Math.hypot(nx0, nz0);
    out.push({ x, z, nx: nx0 / nl, nz: nz0 / nl, s: target, u: i / n, cove: smooth(5.5, 10.5, Math.hypot(x - P.COVE_WATER.cx, z - 31)) });
  }
  return out;
}

/** Index for `rows` rows of `across` columns, the last row joined back to the first (a closed ring), starting at vertex `off`. */
function ringIndex(/** @type {number} */ across, /** @type {number} */ rows, /** @type {number} */ off) {
  /** @type {number[]} */ const out = [];
  for (let r = 0; r < rows; r++) {
    const r2 = (r + 1) % rows;
    for (let c = 0; c < across - 1; c++) { const a = off + r * across + c, b = a + 1, d = off + r2 * across + c, e = d + 1; out.push(a, d, b, b, d, e); }
  }
  return out;
}

/**
 * The sea's surf ribbon: one transparent, unlit mesh of vertex colours, rewritten in place. HIGH ~80 samples (18 triangles each), LOW half the samples, LITE nothing.
 * @param {{ seed?: number, tier?: string | { name?: string, bare?: boolean, rung?: number } | null, reducedMotion?: boolean }} o
 * @returns {Built & { info: { samples: number, tris: number } }}
 */
export function makeSurf(o) {
  const tier = tierOf(o), info = { samples: 0, tris: 0 };
  if (tier === 'lite') return Object.assign(nothing('windisle:surf'), { info });
  const pts = seaEdge(tier === 'low' ? 9 : 4.5), n = pts.length, salt = (o.seed ?? SEED) % 97 + 3;
  const still = !!o.reducedMotion, foam = rgbOf(FOAM), shelf = rgbOf(SHELF), mix = foam.map((v, i) => v * 0.4 + shelf[i] * 0.6);
  const bins = bin();
  // grid A: 4 across (the foam's edge on the rocks, the swash's front, the shelf's middle, its fade); grids B and C: 4 across each (a flat-topped band of white water), one breaking wave apiece
  const idx = new Uint32Array([...ringIndex(4, n, 0), ...ringIndex(4, n, 4 * n), ...ringIndex(4, n, 8 * n)]);
  const live = liveMesh(12 * n, idx, bins.mat(paintMaterial({ transparent: true, unlit: true })), true, 'windisle:surf');
  bins.geo(live.geometry);
  info.samples = n; info.tris = idx.length / 3;
  const P3 = live.positions, C = live.colors;
  // per-sample constants: how much foam hugs the rocks here, how long the swash reaches, and where each breaker is broken
  const hug = new Float32Array(n), reach = new Float32Array(n), brk = new Float32Array(n * 2), skew = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const s = pts[i].s;
    hug[i] = smooth(-0.5, 0.1, noise1(s * 0.4, salt)) * (0.6 + 0.4 * smooth(-0.7, 0.1, noise1(s * 1.3, salt + 2))) * pts[i].cove;
    reach[i] = 0.55 + 0.45 * (0.5 + 0.5 * noise1(s * 0.31, salt + 4));
    for (let k = 0; k < 2; k++) brk[i * 2 + k] = smooth(-0.55, 0.2, noise1(s * 0.2 + k * 40, salt + 6 + k)) * (0.55 + 0.45 * smooth(-0.6, 0.3, noise1(s * 0.8, salt + 8 + k))) * pts[i].cove;
    skew[i] = 0.2 * noise1(s * 0.05, salt + 10);
  }
  const fy = SEA_Y + 0.011, set = (/** @type {number} */ v, /** @type {number} */ x, /** @type {number} */ z, /** @type {number[]} */ rgb, /** @type {number} */ a) => {
    P3[v * 3] = x; P3[v * 3 + 1] = fy; P3[v * 3 + 2] = z;
    C[v * 4] = rgb[0]; C[v * 4 + 1] = rgb[1]; C[v * 4 + 2] = rgb[2]; C[v * 4 + 3] = a;
  };
  function frame(/** @type {number} */ t) {
    for (let i = 0; i < n; i++) {
      const p = pts[i], sw = 0.5 + 0.5 * Math.sin((t / 5.6) * 6.2832 + p.s * 0.06 + skew[i] * 9), cv = p.cove, h = hug[i];
      // grid A: foam on the rocks, the swash's front (reaches 0.8 to 2.4 m, in and out), the shelf's pale water (alpha .55 at the coast, 0 at 7 m)
      const w = (0.9 + 2.2 * reach[i]) * (0.55 + 0.45 * sw);
      set(i * 4, p.x - p.nx * 0.06, p.z - p.nz * 0.06, foam, 0);
      set(i * 4 + 1, p.x + p.nx * 0.05, p.z + p.nz * 0.05, foam, Math.min(0.95, (0.5 + 0.5 * h) * h * 1.3));
      set(i * 4 + 2, p.x + p.nx * (0.1 + w), p.z + p.nz * (0.1 + w), mix, Math.max(0.62 * h * (0.6 + 0.4 * sw), 0.6 * cv));
      set(i * 4 + 3, p.x + p.nx * 12, p.z + p.nz * 12, shelf, 0);
      // grids B and C: two breaking waves rolling in from 15 m out, widening as they come, thinning out and gone on the shelf; broken into wisps by `brk`
      for (let k = 0; k < 2; k++) {
        const ph = (((still ? 0.31 : t / 14) + k * 0.5 + 0.16 * Math.sin(p.u * 6.2832 + 1.3 + k) + 0.07 * Math.sin(p.u * 12.566 + salt)) % 1 + 1) % 1; // (periodic round the ring: no seam)
        const d = 1.4 + 14 * Math.pow(1 - ph, 1.3), wd = 1.1 + 3.4 * ph, env = Math.sin(Math.PI * Math.min(1, ph * 1.04)), a = 0.8 * brk[i * 2 + k] * env;
        const b = (4 + 4 * k) * n + i * 4;
        set(b, p.x + p.nx * (d - wd), p.z + p.nz * (d - wd), foam, 0);
        set(b + 1, p.x + p.nx * (d - wd * 0.4), p.z + p.nz * (d - wd * 0.4), foam, a * 0.8);
        set(b + 2, p.x + p.nx * (d + wd * 0.1), p.z + p.nz * (d + wd * 0.1), foam, a);
        set(b + 3, p.x + p.nx * (d + wd * 0.3), p.z + p.nz * (d + wd * 0.3), foam, 0);
      }
    }
    live.touch();
  }
  frame(STILL_T);
  return {
    object: live.mesh, info,
    update(/** @type {number} */ t) { if (!still) frame(t); },
    dispose() { live.mesh.removeFromParent(); bins.free(); },
  };
}

/**
 * Adds the sea's surf, and the kit's shoreline for the lake and the cove, to a life object (windislelife.js's, or a wrapper of it). Nothing at LITE.
 * @param {{ group?: THREE.Object3D, update?: Function, dispose(): void }} life
 * @param {{ tier?: Parameters<typeof rockBarkLevel>[0], reducedMotion?: boolean } | undefined} ctx
 */
export function addWater(life, ctx) {
  const level = rockBarkLevel(ctx?.tier), scene = life?.group?.parent;
  if (level === 'lite' || !scene) return life;
  const still = !!ctx?.reducedMotion, base = { seed: SEED, tier: level, reducedMotion: still };
  const surf = makeSurf(base);
  const shore = makeShoreline({ ...base, waters: windisleWaters(), y: 0.03, ground: 0.012, strength: 0.65, water: P.LOOK.lake, light: CAT, wet: WET });
  /** @type {Built[]} */ const parts = [surf, shore];
  for (const p of parts) { if ((/** @type {THREE.Mesh} */ (p.object)).isMesh) scene.add(p.object); }
  let clock = 0, done = false;
  return {
    ...life,
    water: { surf, shore },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {unknown[]} */ ...rest) {
      life.update?.(dt, t, cat, ...rest);
      if (!still) clock += Math.min(dt, 0.1);
      for (const p of parts) p.update(clock, cat ?? null);
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      for (const p of parts) p.dispose();
    },
  };
}
