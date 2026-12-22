// =============================================================================
// TULIP POLDER, WIND AND MOTION (a beauty pass). The things that already stand in the polder and would really move in a spring breeze, now do, each in its own way and time:
//   * the windmill's four sails turn slowly on their hub (a breath of speed up and down, about one turn in twenty seconds);
//   * the poplars' and willows' crowns lean downwind in gusts that travel across the polder along the grass's own wind direction (src/render/grass.js, WIND_DIR), tips first, trunks rigid;
//   * the canal's reeds nod, a little quicker than the crowns, each stand on its own beat.
// Nothing is added: the stage's kit hands these pieces over (take) instead of merging them into its static meshes, so the shapes, colours and triangles are the ones that were there; the cost is
// two draw calls (the sails; the crowns and reeds, one patched material). Nothing moves a collider (the crowns' trunks and the mill's body stay in the static kit), a perch or a hint: the sails
// are 14 m up, the crowns' lean is under a metre at the tips. The clock drives everything (update(t)): no random number, no per-frame allocation. Reduced motion and the lite rung hold one
// pleasant still frame (the sails as drawn, the crowns in a mid-breeze lean). Part of the lazy stage (polderstageb.js); nothing here runs at start-up.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { WIND_DIR } from '../render/grass.js';
import * as P from './polderplan.js';

/** The mill's sail hub, where polderparts.js hangs the sails: 2.3 m out from the body along the sails' axis (yaw toward the arrival corner), 16 m up. */
export const SAIL_HUB = Object.freeze((() => {
  const yaw = Math.atan2(88, 62);
  return { x: P.MILL.x + Math.sin(yaw) * 2.3, y: 16, z: P.MILL.z + Math.cos(yaw) * 2.3, yaw };
})());
/** How far a tip may lean at a gust's peak, metres, per kind of piece (the weight grows with the square of the height up the piece). */
export const LEAN = Object.freeze({ crown: 0.9, reeds: 0.35 });
export const SAIL_SPEED = 0.3; // rad/s: one turn in about twenty seconds
export const STILL_T = 7.3; // the frozen frame under reduced motion: a mid-breeze lean, held

const SWAY_FREQ = 1.5; // rad/s of the crowns' gusts, a little slower than the grass's 1.9
const NOD_FREQ = 2.6; // the reeds' own, quicker beat

/** The pieces the wind takes from the kit, by the part name the drawing uses. */
const PARTS = Object.freeze(['crown', 'reeds', 'sail']);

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
 * The polder's wind: hand it the drawing's pieces with take(); then meshes() are the two meshes to add to the scene, tune() sets the tier and the motion, update(t) moves them.
 * @param {THREE.Material} paintMaterial the stage's own material for the sails (they only turn: no shader)
 */
export function createPolderWind(paintMaterial) {
  const crowns = /** @type {THREE.BufferGeometry[]} */ ([]), sails = /** @type {THREE.BufferGeometry[]} */ ([]);
  const mat = windMaterial(), uniforms = mat.userData.windUniforms;
  const hub = new THREE.Group(), spinner = new THREE.Group();
  hub.name = 'polder:sails';
  hub.position.set(SAIL_HUB.x, SAIL_HUB.y, SAIL_HUB.z);
  hub.rotation.y = SAIL_HUB.yaw;
  hub.add(spinner);
  /** @type {THREE.Mesh | null} */ let swayMesh = null;
  let still = false, tris = 0;
  return {
    /** Takes one piece the kit was about to merge (true), or leaves it (false). @param {string} part @param {THREE.BufferGeometry} geo */
    take(part, geo) {
      if (!PARTS.includes(part)) return false;
      if (part === 'sail') { // back into the hub's own frame, so the mesh can turn about it
        geo.translate(-SAIL_HUB.x, -SAIL_HUB.y, -SAIL_HUB.z);
        geo.rotateY(-SAIL_HUB.yaw);
        sails.push(geo);
      } else crowns.push(addBend(geo, LEAN[/** @type {'crown' | 'reeds'} */ (part)]));
      tris += geo.attributes.position.count / 3;
      return true;
    },
    /** The meshes to add to the scene: the turning sails and the swaying crowns and reeds (built once, here). */
    meshes() {
      const out = /** @type {THREE.Object3D[]} */ ([]);
      if (sails.length) {
        const m = new THREE.Mesh(mergeGeometries(sails), paintMaterial);
        m.name = 'polder:sail-arms';
        m.castShadow = false;
        m.receiveShadow = true;
        Object.assign(m.userData, { noContactShadow: true, noMerge: true });
        spinner.add(m);
        out.push(hub);
      }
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
      spinner.rotation.z = still ? 0 : -(SAIL_SPEED * t + 0.35 * Math.sin(t * 0.31));
    },
    state: () => ({ still, sailAngle: spinner.rotation.z, time: uniforms.uTime.value }),
    get info() { return Object.freeze({ triangles: tris, drawCalls: (sails.length ? 1 : 0) + (crowns.length ? 1 : 0) }); },
    dispose() {
      for (const m of [swayMesh, spinner.children[0]]) if (m) { /** @type {THREE.Mesh} */ (m).geometry.dispose(); m.removeFromParent(); }
      mat.dispose();
      hub.removeFromParent();
    },
  };
}
