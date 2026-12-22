// =============================================================================
// TULIP POLDER, WIND AND MOTION (a beauty pass). The things that already stand in the polder and would really move in a spring breeze, now do, each in its own way and time:
//   * the poplars' and willows' crowns lean downwind in gusts that travel across the polder along the grass's own wind direction (src/render/grass.js, WIND_DIR), tips first, trunks rigid;
//   * the canal's reeds nod, a little quicker than the crowns, each stand on its own beat.
// The mill's sails do NOT turn: the world's story says the mill has stood still all winter (HQ, second round), so they stay in the static kit as drawn.
// Nothing is added: the stage's kit hands these pieces over (take) instead of merging them into its static meshes, so the shapes, colours and triangles are the ones that were there; the cost is
// one draw call (the crowns and reeds, one patched material). Nothing moves a collider (the crowns' trunks stay in the static kit), a perch or a hint: the crowns' lean is under a metre at the
// tips. The clock drives everything (update(t)): no random number, no per-frame allocation. Reduced motion and the lite rung hold one pleasant still frame (the crowns in a mid-breeze lean).
// Part of the lazy stage (polderstageb.js); nothing here runs at start-up.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { WIND_DIR } from '../render/winddir.js';

/** How far a tip may lean at a gust's peak, metres, per kind of piece (the weight grows with the square of the height up the piece). */
export const LEAN = Object.freeze({ crown: 0.9, reeds: 0.35 });
export const STILL_T = 7.3; // the frozen frame under reduced motion: a mid-breeze lean, held

const SWAY_FREQ = 1.5; // rad/s of the crowns' gusts, a little slower than the grass's 1.9
const NOD_FREQ = 2.6; // the reeds' own, quicker beat

/** The pieces the wind takes from the kit, by the part name the drawing uses. */
const PARTS = Object.freeze(['reeds']); // the crowns are the big plants' kit trees now (polderbigplants.js)

/** One patched program: vertices lean downwind by their own aBend (metres at a gust's peak), a gust wave travelling along the wind. */
function windMaterial() {
  const material = litMaterial(0xffffff, { vertexColors: true, roughness: 0.92 });
  const uniforms = { uTime: { value: STILL_T }, uWind: { value: new THREE.Vector2(WIND_DIR[0], WIND_DIR[1]) }, uOn: { value: 1 } };
  material.userData.windUniforms = uniforms;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime; uniform vec2 uWind; uniform float uOn;\nattribute float aBend;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  vec2 at = (modelMatrix * vec4(position, 1.0)).xz;
  float ph = dot(at, uWind) * 0.17 - uTime * ${SWAY_FREQ.toFixed(2)};
  float gust = 0.6 + 0.4 * sin(ph) + 0.14 * sin(ph * 2.3 + 1.7) + 0.12 * sin(uTime * 0.21 + at.x * 0.05);
  float nod = sin(uTime * ${NOD_FREQ.toFixed(2)} + at.x * 2.1 + at.y * 1.7) * 0.3;
  vec2 off = (uWind * (gust + nod * 0.4) + vec2(-uWind.y, uWind.x) * nod * 0.35) * aBend * uOn;
  transformed.xz += off;
  transformed.y -= length(off) * 0.4;
}`);
  };
  material.customProgramCacheKey = () => 'polderwind-v1';
  return material;
}

/** @param {THREE.BufferGeometry} geo @param {number} metres the lean at the top */
function addBend(geo, metres) {
  const p = geo.attributes.position, n = p.count, bend = new Float32Array(n);
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < n; i++) { const y = p.getY(i); if (y < lo) lo = y; if (y > hi) hi = y; }
  for (let i = 0; i < n; i++) { const t = hi > lo ? (p.getY(i) - lo) / (hi - lo) : 0; bend[i] = metres * t * t; }
  geo.setAttribute('aBend', new THREE.BufferAttribute(bend, 1));
  return geo;
}

/**
 * The polder's wind: hand it the drawing's pieces with take(); then meshes() is the one mesh to add to the scene, tune() sets the tier and the motion, update(t) moves it.
 */
export function createPolderWind() {
  const crowns = /** @type {THREE.BufferGeometry[]} */ ([]);
  const mat = windMaterial(), uniforms = mat.userData.windUniforms;
  /** @type {THREE.Mesh | null} */ let swayMesh = null;
  let still = false, tris = 0;
  return {
    /** Takes one piece the kit was about to merge (true), or leaves it (false). @param {string} part @param {THREE.BufferGeometry} geo */
    take(part, geo) {
      if (!PARTS.includes(part)) return false;
      crowns.push(addBend(geo, LEAN[/** @type {'crown' | 'reeds'} */ (part)]));
      tris += geo.attributes.position.count / 3;
      return true;
    },
    /** The meshes to add to the scene: the swaying crowns and reeds (built once, here). */
    meshes() {
      const out = /** @type {THREE.Object3D[]} */ ([]);
      if (crowns.length) {
        swayMesh = new THREE.Mesh(mergeGeometries(crowns), mat);
        swayMesh.name = 'polder:sway';
        swayMesh.castShadow = true;
        swayMesh.receiveShadow = true;
        Object.assign(swayMesh.userData, { noContactShadow: true, noMerge: true });
        out.push(swayMesh);
      }
      return out;
    },
    /** The tier and the motion: reduced motion and the lite rung hold the still frame. @param {{ bare?: boolean, rung?: number } | null | undefined} tier @param {boolean} reduced */
    tune(tier, reduced) {
      still = !!reduced || !!tier?.bare || (tier?.rung ?? 0) >= 5;
      this.update(STILL_T);
    },
    /** The clock moves everything; held still, it moves nothing. @param {number} t seconds */
    update(t) {
      if (still) t = STILL_T;
      uniforms.uTime.value = t;
      uniforms.uOn.value = 1;
    },
    state: () => ({ still, time: uniforms.uTime.value }),
    get info() { return Object.freeze({ triangles: tris, drawCalls: crowns.length ? 1 : 0 }); },
    dispose() {
      if (swayMesh) { swayMesh.geometry.dispose(); swayMesh.removeFromParent(); }
      mat.dispose();
    },
  };
}
