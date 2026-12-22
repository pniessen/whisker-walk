import * as THREE from 'three';
import { mulberry32, seedFromCode } from '../rng.js';
import { litMaterial } from '../render/materials.js';
import { withLocalUuids } from './localuuids.js';
import { squarePoint, smoothstep } from './horizonmath.js';

// Beauty (far view): soft foothills in front of the Gorge's tall horizon band. Seen through the gorge's open ends
// (the south mouth, the Narrows' west end, the clifftop), the band alone was one pale, hard-faceted sheet. Here
// three low rounded ranges stand ahead of it, each one hazier than the one before: sage and juniper slopes
// nearest, dusty rose behind, a pale blue-tan last, as in real canyon country. Each fades into the day haze at
// its foot. One merged smooth-shaded mesh (one draw call), no collider, no light, nothing that moves, so a
// reduced-motion frame is the same frame. Seeded from its own stream (never Math.random). It leaves the stream's
// exit and the Narrows' open west end alone, so those still show what they showed.

// layers: ring half-sizes [s0, s1] (the cat can stand at 50 at most), crest height, crest colour, haze share on the crest
export const FAR = Object.freeze({
  layers: Object.freeze([
    Object.freeze({ s0: 62, s1: 80, h: 15, color: 0x66724a, haze: 0.08 }),
    Object.freeze({ s0: 76, s1: 98, h: 25, color: 0x857c5e, haze: 0.22 }),
    Object.freeze({ s0: 92, s1: 114, h: 34, color: 0x9a8a76, haze: 0.4 }),
  ]),
  around: Object.freeze({ high: 84, low: 40 }),
  radial: 4,
  sink: 0.05,
});
/** Triangles for a rung: every cell is two. */
export const farTriangles = (/** @type {'high' | 'low' | 'lite'} */ rung) => (rung === 'lite' ? 0 : FAR.layers.length * FAR.around[rung] * FAR.radial * 2);

/** The rung from a render tier, as the other Gorge passes read it: no shadows is lite, name 'low' or rung 3+ is low. */
export const farRung = (/** @type {{ shadows?: boolean, name?: string, rung?: number, bare?: boolean } | string | null | undefined} */ tier) => {
  if (!tier || typeof tier === 'string') return tier === 'lite' ? 'lite' : tier === 'low' ? 'low' : 'high';
  return tier.bare || tier.shadows === false || tier.name === 'lite' ? 'lite' : tier.name === 'low' || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
};

/** Distance from (x, z) to the segment (x1, z1)-(x2, z2). */
function segDist(/** @type {number} */ x, /** @type {number} */ z, /** @type {number[]} */ [x1, z1, x2, z2]) {
  const dx = x2 - x1, dz = z2 - z1, len2 = dx * dx + dz * dz;
  const t = len2 > 0 ? Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / len2)) : 0;
  return Math.hypot(x - (x1 + t * dx), z - (z1 + t * dz));
}

/**
 * The ridges' height (m) at (x, z) for layer `k` at radial fraction `t` and perimeter fraction `u`: a soft profile
 * across, two slow waves along, and nothing over an opening (`opens`: [x1, z1, x2, z2, radius] capsules).
 * Pure: the same arguments, the same height.
 */
export function ridgeHeight(/** @type {number} */ k, /** @type {number} */ t, /** @type {number} */ u, /** @type {number} */ x, /** @type {number} */ z, /** @type {number[][]} */ opens = []) {
  const L = FAR.layers[k];
  const rng = mulberry32(seedFromCode(`gorge-far-${k}`));
  const f1 = 5 + Math.floor(rng() * 3), f2 = 13 + Math.floor(rng() * 4), p1 = rng() * 6.283, p2 = rng() * 6.283;
  const along = 0.5 + 0.5 * (0.62 * Math.sin(6.283 * f1 * u + p1) + 0.38 * Math.sin(6.283 * f2 * u + p2));
  const across = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), 0.9);
  let open = 1;
  for (const o of opens) open = Math.min(open, smoothstep(0, 13, segDist(x, z, o) - o[4]));
  return L.h * along * across * open;
}

/** The ridges' merged geometry for a rung, vertex-coloured, smooth-shaded. */
export function farGeometry(/** @type {'high' | 'low'} */ rung, /** @type {{ opens?: number[][], haze?: number }} */ { opens = [], haze = 0xeed8b8 } = {}) {
  const N = FAR.around[rung], R = FAR.radial;
  const hz = new THREE.Color(haze).lerp(new THREE.Color(0xa88868), 0.65), c = new THREE.Color(), foot = new THREE.Color();
  const parts = /** @type {THREE.BufferGeometry[]} */ ([]);
  FAR.layers.forEach((L, k) => {
    const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
    const crest = new THREE.Color(L.color).lerp(hz, L.haze);
    for (let i = 0; i < N; i++) {
      const u = i / N, [px, pz] = squarePoint(u);
      for (let j = 0; j <= R; j++) {
        const t = j / R, s = L.s0 + t * (L.s1 - L.s0), x = px * s, z = pz * s;
        const y = ridgeHeight(k, t, u, x, z, opens);
        pos.push(x, y - FAR.sink, z);
        // the foot fades into the haze, the crest keeps its own colour
        c.copy(foot.copy(hz).lerp(crest, smoothstep(0, 0.5 * L.h, y)));
        col.push(c.r, c.g, c.b);
      }
    }
    const at = (/** @type {number} */ i, /** @type {number} */ j) => (i % N) * (R + 1) + j;
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < R; j++) {
        const hs = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)].map((v) => pos[v * 3 + 1]);
        if (Math.max(...hs) < 0.25) continue; // flat on the ground: nothing to draw
        idx.push(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i, j + 1));
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    parts.push(g);
  });
  const geo = mergeParts(parts);
  geo.computeBoundingSphere();
  return geo;
}

function mergeParts(/** @type {THREE.BufferGeometry[]} */ parts) {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), nor = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  for (const p of parts) {
    const base = pos.length / 3;
    pos.push(...p.attributes.position.array); col.push(...p.attributes.color.array); nor.push(...p.attributes.normal.array);
    for (const v of /** @type {THREE.BufferAttribute} */ (p.index).array) idx.push(v + base);
    p.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

/**
 * Adds the foothills to the scene (none on the lite rung). Returns { mesh, triangles }.
 * ctx: { tier, opens: capsules to leave open, haze }
 */
export function addFarRidges(/** @type {THREE.Scene} */ scene, /** @type {{ tier?: Parameters<typeof farRung>[0], opens?: number[][], haze?: number }} */ { tier, opens = [], haze } = {}) {
  const rung = farRung(tier);
  if (rung === 'lite') return { mesh: null, triangles: 0 };
  const mesh = withLocalUuids('gorge-far', () => {
    const m = new THREE.Mesh(farGeometry(rung, { opens, haze }), litMaterial(0xffffff, { vertexColors: true, roughness: 1 }));
    m.name = 'gorgeFarRidges';
    m.castShadow = false; m.receiveShadow = false; m.userData.noCast = true;
    m.frustumCulled = false;
    return m;
  });
  scene.add(mesh);
  return { mesh, triangles: mesh.geometry.index ? mesh.geometry.index.count / 3 : 0 };
}
