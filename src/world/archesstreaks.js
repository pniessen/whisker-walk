// ARCHES: the rain stains. Real slickrock carries soft dark streaks where water has run down it: darkest high up, thinning to nothing near the ground.
// A few narrow tapered strips laid 5 cm off each fin's flank (the fin's own half-ellipse, r by h), vertex-coloured, static. No rock art: no two streaks alike, none straight, none ending in a shape.
// Every number is a hash01 of the fin and the streak: no Math.random, no clock. They go into the existing 'fins' bucket, so no new mesh, draw, light or collider.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';

const NODES = 5; // four segments, two columns: 16 triangles a streak (at most 48 streaks: under 800)
const WIDTH = [0.8, 1, 0.85, 0.8, 0.7]; // across, as a share of the streak's widest, jittered per streak: no point and no lens, it simply fades out near the foot
const DARK = [0.35, 1, 0.9, 0.55, 0.12]; // how stained, top to foot
const STAIN = new THREE.Color(0x6e3c29);
const BASE = new THREE.Color(0xa85c3c); // what the fin's strata average to, so the foot melts into the rock
const _c = new THREE.Color();
const _d = new THREE.Color();

/** How many streaks a fin carries: 4 to 8, or about half of that on the LOW tier, none when `lite` (bare). */
export function streakCount(/** @type {number} */ i, tier = 'full') {
  if (tier === 'lite') return 0;
  const n = 4 + Math.floor(hash01(i, 5, 71) * 5);
  return tier === 'low' ? Math.ceil(n / 2) : n;
}

/** Where a fin's streaks stand: side (-1 west, +1 east), z along the fin, the angle the streak starts from, its width, its sway. Pure of (fin index, z range). */
export function streakPlan(/** @type {number} */ i, /** @type {number} */ z0, /** @type {number} */ z1, tier = 'full') {
  const n = streakCount(i, tier), out = [];
  const span = z1 - z0 - 5; // keep 2.5 m from each end cap
  for (let k = 0; k < n; k++) {
    const slot = (k + 0.15 + hash01(i, k, 72) * 0.7) / Math.max(1, n); // one per slot along the fin, so they never pile up
    out.push({
      side: hash01(i, k, 73) < 0.5 ? -1 : 1,
      z: z0 + 2.5 + slot * span,
      top: 0.62 + hash01(i, k, 74) * 0.5, // radians above the ground line where the streak begins (35 to 66 degrees up the flank)
      wide: 0.55 + hash01(i, k, 75) * 0.45,
      sway: 0.05 + hash01(i, k, 76) * 0.1,
      phase: hash01(i, k, 77) * 6.28,
    });
  }
  return out;
}

/** The strips for one fin (x, z0..z1, half-width r, height h, index i) as painted, non-indexed geometries ready for the kit. */
export function finStreaks(/** @type {number} */ x, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ i, tier = 'full') {
  return streakPlan(i, z0, z1, tier).map((s) => {
    const pos = new Float32Array((NODES - 1) * 12 * 3), nor = new Float32Array(pos.length), col = new Float32Array(pos.length);
    /** @type {number[][][]} */ const P3 = [];
    /** @type {number[][]} */ const N = [];
    /** @type {number[][][]} */ const C = []; // [node][0 west edge, 1 middle, 2 east edge]: the edges stay the rock's own colour, so a streak feathers out instead of ending in a line
    const amount = 0.6 + 0.3 * hash01(i, Math.round(s.z), 78);
    for (let j = 0; j < NODES; j++) {
      const u = j / (NODES - 1), a = s.top * (1 - u) + 0.05 * u; // from high on the flank down to the foot
      const cz = s.z + Math.sin(u * 3.2 + s.phase) * s.sway; // water never runs dead straight
      const nx = (s.side * Math.cos(a)) / r, ny = Math.sin(a) / h, nl = Math.hypot(nx, ny);
      const px = x + s.side * r * Math.cos(a) + (nx / nl) * 0.05, py = h * Math.sin(a) + (ny / nl) * 0.05;
      const hw = (s.wide * WIDTH[j] * (0.75 + 0.5 * hash01(i, Math.round(s.z * 10), 80 + j))) / 2;
      P3.push([[px, py, cz - hw], [px, py, cz], [px, py, cz + hw]]); N.push([nx / nl, ny / nl, 0]);
      const mid = _c.copy(BASE).lerp(STAIN, DARK[j] * amount), edge = _d.copy(BASE);
      C.push([[edge.r, edge.g, edge.b], [mid.r, mid.g, mid.b], [edge.r, edge.g, edge.b]]);
    }
    const flip = s.side < 0; // the east flank's winding faces out; the west flank's runs the other way round
    let v = 0;
    const put = (/** @type {number} */ j, /** @type {number} */ c) => { pos.set(P3[j][c], v * 3); nor.set(N[j], v * 3); col.set(C[j][c], v * 3); v++; };
    for (let j = 0; j < NODES - 1; j++) {
      for (let c = 0; c < 2; c++) {
        const q = flip ? [[j, c], [j + 1, c], [j, c + 1], [j, c + 1], [j + 1, c], [j + 1, c + 1]] : [[j, c], [j, c + 1], [j + 1, c], [j, c + 1], [j + 1, c + 1], [j + 1, c]];
        for (const [jj, cc] of q) put(jj, cc);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((v) * 2), 2));
    return g;
  });
}

/** Puts a fin's streaks into the kit's 'fins' bucket (casting no shadow of their own is not possible in a shared bucket; they are flat to the stone). */
export function putFinStreaks(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ x, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ i, tier = 'full') {
  for (const g of finStreaks(x, z0, z1, r, h, i, tier)) kit.put('fins', M.paint, g);
}
