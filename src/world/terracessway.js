// ANDEAN TERRACES: THE ICHU IN THE MOUNTAIN WIND. The tufts on the terrace tops ('terraces:tufts', one merged mesh) lean and ripple in slow gusts, all in the vertex shader: each vertex carries `aSway`, 0 at the
// tuft's root (the height above that tuft's own terrace decides) and up to 1 at the tip, so it costs no new geometry, no draw and no triangle. LOW sways at half strength, LITE not at all (the mesh is left
// alone); reduced motion holds one fixed, gentle lean. No random number and no clock: the gust is a pure function of the walk's second (dunessway.js windAt).
import * as THREE from 'three';
import * as P from './terracesplan.js';
import { windAt } from './dunessway.js';
import { createTerracesMist } from './terracesmist.js';

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const TUFT_MESH = 'terraces:tufts';
const STILL_T = 3, STILL_AMP = 0.45; // reduced motion: one fixed, pleasant lean

/** The top of the terrace a point stands over (the highest slab at or under it that holds its x and z), or null. Pure. */
function floorUnder(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  let best = /** @type {number | null} */ (null);
  for (const k of P.SLABS) if (x >= k.x0 && x <= k.x1 && z >= k.z0 && z <= k.z1 && k.y <= y + 0.05 && (best === null || k.y > best)) best = k.y;
  return best;
}

/** How freely the tuft point (x, y, z) moves: 0 at the root (on its own terrace) .. 1 at a tall tip. Pure. */
export function tuftWeight(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  const base = floorUnder(x, y, z);
  if (base === null) return 0;
  return clamp01((y - base - 0.04) / 0.5) ** 1.4;
}

/** The amount of sway for a tier: 1 full, 0.5 on LOW, 0 on LITE. */
export function swayScale(/** @type {{ name?: string, shadows?: boolean, rung?: number } | null | undefined} */ tier) {
  if (!tier) return 1;
  if (tier.name === 'lite') return 0;
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 0.5 : 1;
}

/** Gives the tuft mesh its `aSway` attribute and its own patched copy of the paint material. Returns the uniforms the life drives. */
export function addTuftSway(/** @type {THREE.Mesh} */ mesh) {
  if (mesh.userData.wind) return mesh.userData.wind;
  const pos = mesh.geometry.attributes.position;
  const w = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) w[i] = tuftWeight(pos.getX(i), pos.getY(i), pos.getZ(i));
  mesh.geometry.setAttribute('aSway', new THREE.BufferAttribute(w, 1));
  const uniforms = { uWindT: { value: STILL_T }, uWindAmp: { value: 0 } };
  const mat = /** @type {THREE.Material} */ (mesh.material).clone();
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSway;\nuniform float uWindT;\nuniform float uWindAmp;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  float ph = uWindT * 1.1 + transformed.x * 0.23 + transformed.z * 0.31;
  float gw = 0.55 + 0.9 * (0.5 + 0.5 * sin(uWindT * 0.45 - (transformed.x * 0.8 + transformed.z * 0.6) * 0.09));
  float rip = sin(ph) + 0.35 * sin(ph * 2.3 + transformed.x * 0.9);
  transformed.x += rip * aSway * uWindAmp * gw * 0.3;
  transformed.z += sin(ph * 0.8 + 1.3) * aSway * uWindAmp * gw * 0.18;
  transformed.y -= abs(rip) * aSway * uWindAmp * gw * 0.05;
}`);
  };
  mat.customProgramCacheKey = () => 'terraces-ichu-sway';
  mat.needsUpdate = true;
  mesh.material = mat;
  mesh.userData.wind = uniforms;
  return uniforms;
}

/** The mist, with the tufts' sway driven beside it (the area's `life` slot). */
export function createTerracesMistSway(/** @type {Parameters<typeof createTerracesMist>[0]} */ opts) {
  const mist = createTerracesMist(opts);
  const scale = swayScale(opts.tier);
  const mesh = scale > 0 ? /** @type {THREE.Mesh | undefined} */ (opts.scene.getObjectByName(TUFT_MESH)) : undefined;
  const wind = mesh ? addTuftSway(mesh) : null;
  if (wind) { wind.uWindT.value = STILL_T; wind.uWindAmp.value = STILL_AMP * scale; }
  const update = mist.update;
  return {
    ...mist,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      update(dt, t, cat);
      if (wind && !opts.reducedMotion) { wind.uWindT.value = t; wind.uWindAmp.value = (0.3 + 0.6 * windAt(t)) * scale; }
    },
    dispose() { mist.dispose(); if (wind) wind.uWindAmp.value = 0; },
    /** What the sway shows now (a test reads it). */
    sway: () => (wind ? { t: wind.uWindT.value, amp: wind.uWindAmp.value } : null),
  };
}
