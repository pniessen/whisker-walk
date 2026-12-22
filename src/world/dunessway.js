// =============================================================================
// DUNE OASIS: THE WIND IN THE PLANTS. The place's soft bucket (fronds, dates, tufts, reeds, the fire's flames, the pennants) leans in a breeze, all in the vertex shader: each vertex carries `aSway`, 0
// where it is fixed (a trunk, the sand) and up to 1 at a free tip, so it costs no draw and no triangle. `swayWeight` is pure (it reads the plan only); `addSway` writes the attribute once when the
// stage draws and patches the mesh's own copy of the paint material; `windAt` is the gust (a pure function of the walk's second). Held still in reduced motion (the amount stays 0).
// No random number, no clock.
// =============================================================================
import * as THREE from 'three';
import * as P from './dunesplan.js';

/** @typedef {{ uWindT: { value: number }, uWindAmp: { value: number } }} Wind */
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const topOf = (/** @type {typeof P.PALMS[number]} */ p) => {
  const off = p.lean * p.h * P.LEAN_K;
  return { x: p.x + Math.cos(p.dir) * off, y: P.duneY(p.x, p.z) - 0.1 + p.h, z: p.z + Math.sin(p.dir) * off };
};
const TOPS = P.PALMS.map(topOf);
const PENNANTS = Object.freeze({ x: 0, z: P.CAIRNS[0].z, half: 4.5 }); // the string of flags between the two arrival cairns
const inWalk = (/** @type {number} */ x, /** @type {number} */ z) => x > P.DUNES_BOUNDS.minX && x < P.DUNES_BOUNDS.maxX && z > P.DUNES_BOUNDS.minZ && z < P.DUNES_BOUNDS.maxZ;

/** How freely the point (x, y, z) of the soft bucket moves: 0 fixed .. 1 free. Fronds by how far they are from their palm's top, low plants and flames by height over the sand, pennants fully; the far buttes and rugs 0. */
export function swayWeight(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  if (!inWalk(x, z)) return 0; // (the far buttes stand outside)
  for (const t of TOPS) {
    const dh = Math.hypot(x - t.x, z - t.z);
    if (dh < 6 && y > t.y - 1.6 && y < t.y + 2) return 0.15 + 0.85 * clamp01(dh / 3.2); // a frond: the crown's middle holds, the tips move
  }
  const h = y - P.duneY(x, z);
  if (Math.abs(x - PENNANTS.x) < PENNANTS.half && Math.abs(z - PENNANTS.z) < 0.4 && h > 1.4 && h < 2.6) return 0.8 * clamp01((Math.abs(P.CAIRNS[1].x - P.CAIRNS[0].x) / 2 - Math.abs(x - PENNANTS.x)) / 0.9); // a pennant flaps; the string is held still at the poles
  if (h < 0.15 || h > 1.5) return 0;
  return 0.55 * clamp01((h - 0.1) / 1.1) ** 1.3; // tufts, reeds and flames lean more the higher the point
}

/** The gust, 0..1, at walk second t: a slow swell and a quicker flutter on it. Pure. */
export function windAt(/** @type {number} */ t) { return clamp01(0.55 + 0.3 * Math.sin(t * 0.21) + 0.15 * Math.sin(t * 0.73 + 1.1)); }

/** Gives `mesh` (the soft bucket) its sway: the `aSway` attribute and its own copy of the material, patched. Returns the uniforms the live drives (`userData.wind`). Given `weights` (and the soft bucket's `uniforms`) it patches another mesh the same way, the cloth in the solid bucket. */
export function addSway(/** @type {THREE.Mesh} */ mesh, /** @type {Float32Array | null} */ weights = null, /** @type {{ uWindT: { value: number }, uWindAmp: { value: number } } | null} */ shared = null) {
  const pos = mesh.geometry.attributes.position;
  const w = weights ?? new Float32Array(pos.count);
  if (!weights) for (let i = 0; i < pos.count; i++) w[i] = swayWeight(pos.getX(i), pos.getY(i), pos.getZ(i));
  mesh.geometry.setAttribute('aSway', new THREE.BufferAttribute(w, 1));
  const uniforms = shared ?? { uWindT: { value: 0 }, uWindAmp: { value: 0 } };
  const mat = /** @type {THREE.Material} */ (mesh.material).clone();
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSway;\nuniform float uWindT;\nuniform float uWindAmp;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  float gust = 0.55 + 0.45 * sin(uWindT * 0.5 - transformed.x * 0.12 - transformed.z * 0.02); // a gust front that travels east across the place, about 50 m between swells
  float ph = uWindT * 1.6 + transformed.x * 0.31 + transformed.z * 0.23;
  float a = aSway * uWindAmp * gust;
  transformed.x += (sin(ph) * 0.5 + 0.3) * a; // (it leans a little downwind, then nods about the lean)
  transformed.z += sin(ph * 0.8 + 1.3) * a * 0.3;
  transformed.y -= (abs(sin(ph)) * 0.06 + 0.04) * a;
}`);
  };
  mat.customProgramCacheKey = () => 'dunes-sway';
  mesh.material = mat;
  mesh.userData.wind = uniforms;
  return uniforms;
}
