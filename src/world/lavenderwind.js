// LAVENDER VALLEY beauty pass "wind and motion": the valley is alive when nothing is happening.
//   1. the rows' own crowns sway (swayRows): a vertex shader on the rows' mesh, in a slow gust that travels across the valley along the grass's own wind direction (WIND_DIR). Foot and leaf strip stay put. No new triangle.
//   2. a few plane leaves (13 cm) let go of the courtyard's plane tree, tumble and drift down the wind to the grass and fade out where they land. Drawn UNLIT (a basic material): golden from every side, never black from below.
// The walk's time comes in through tickWind (lavenderlife.js). Reduced motion holds the rows at one mid-breeze lean and draws no leaves (nothing hangs in mid-air). LOW keeps half the leaves; LITE draws none and leaves the rows alone.
// Seeded placement only (hash01), no random number. Part of the lazy stage (lavenderstageb.js).
import * as THREE from 'three';
import { WIND_DIR } from '../render/winddir.js';
import { hash01 } from './hashmath.js';
import * as P from './lavenderplan.js';

export const LEAF_MAX = 12, STILL_T = 7.3;
const SALT = 131;
const LEAF_A = new THREE.Color(0xd9b13a), LEAF_B = new THREE.Color(0xb8862c);

/** The leaves as one non-indexed geometry: a leaf is a folded quad (2 triangles), 13 cm long, centred on the origin; aLeaf carries where its fall starts (x, z, height) and its own phase. @param {{ x: number, z: number }} tree */
export function leafGeometry(tree, count = LEAF_MAX) {
  const gy = P.createLavenderGround().y(tree.x, tree.z);
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), info = /** @type {number[]} */ ([]);
  for (let i = 0; i < count; i++) {
    const seed = (i + hash01(i, 3, SALT + 7) * 0.8) / count, c = LEAF_A.clone().lerp(LEAF_B, hash01(i, 5, SALT + 8));
    const ox = tree.x + (hash01(i, 6, SALT + 9) - 0.5) * 3.6, oz = tree.z + (hash01(i, 7, SALT + 10) - 0.5) * 3.6, oy = gy + 3.4 + hash01(i, 8, SALT + 11) * 2.2;
    const L = 0.065, W = 0.058, fold = 0.012; // half length, half width, how far the two halves rise along the midrib
    const v = [[-L, 0, 0], [0, fold, -W], [0, fold, W], [L, 0, 0]];
    for (const tr of [[0, 1, 2], [1, 3, 2]]) for (const j of tr) { pos.push(...v[j]); col.push(c.r, c.g, c.b); info.push(ox, oz, oy, seed); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aLeaf', new THREE.Float32BufferAttribute(info, 4));
  return g;
}

const GUST = `float ph = dot(POS.xz, uWind) * 0.23 - uTime * 1.9;
  float gust = 0.62 + 0.38 * sin(ph) + 0.16 * sin(ph * 2.3 + 1.7);`;

function leafMaterial() {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const uniforms = { uTime: { value: 0 }, uWind: { value: new THREE.Vector2(WIND_DIR[0], WIND_DIR[1]) } };
  m.userData.windUniforms = uniforms;
  m.customProgramCacheKey = () => 'lavender-leaves';
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime; uniform vec2 uWind; attribute vec4 aLeaf;')
      .replace('#include <begin_vertex>', `
float period = 15.0 + 7.0 * fract(aLeaf.w * 7.3);
float u = fract(uTime / period + aLeaf.w);
float fall = aLeaf.z - 0.1;
float sz = smoothstep(0.0, 0.03, u) * (1.0 - smoothstep(0.94, 1.0, u));
float spin = u * 9.0 + aLeaf.w * 6.28;
float tilt = sin(u * 17.0 + aLeaf.w * 11.0) * 0.5;
vec3 p = position * sz;
p = vec3(p.x, p.y * cos(tilt) - p.z * sin(tilt), p.y * sin(tilt) + p.z * cos(tilt));
p = vec3(p.x * cos(spin) + p.z * sin(spin), p.y, -p.x * sin(spin) + p.z * cos(spin));
vec2 along = uWind * (u * period * 0.8);
vec2 across = vec2(-uWind.y, uWind.x) * (sin(u * 13.0 + aLeaf.w * 30.0) * 0.6);
vec3 transformed = vec3(aLeaf.x + along.x + across.x + p.x, aLeaf.z - fall * u + p.y, aLeaf.y + along.y + across.y + p.z);`);
  };
  return m;
}

/** The rows' own sway: the mounds' crowns lean and ripple in the same travelling gust as the leaves (the crown of a row moves, its foot and the leaf strip under it stay), by a vertex shader on the rows' own mesh (no new triangle, no new draw). The weight is the height over the terrace the vertex stands on. */
function rowMaterial(/** @type {THREE.Material} */ from) {
  const m = from.clone();
  const uniforms = { uTime: { value: STILL_T }, uWind: { value: new THREE.Vector2(WIND_DIR[0], WIND_DIR[1]) }, uAmp: { value: 0.1 } };
  m.userData.windUniforms = uniforms;
  m.customProgramCacheKey = () => 'lavender-rows';
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime; uniform vec2 uWind; uniform float uAmp; attribute float aBend;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  ${GUST.replace(/POS/g, 'position')}
  float ripple = sin(dot(position.xz, vec2(0.9, 0.35)) * 1.7 - uTime * 2.6);
  vec2 off = uWind * ((gust + 0.25 * ripple) * uAmp * aBend) + vec2(-uWind.y, uWind.x) * (ripple * uAmp * 0.25 * aBend);
  transformed.xz += off;
}`);
  };
  return m;
}

/** Gives the rows' mesh (the kit's 'lavender:rows') its sway: a weight per vertex and its own copy of the material. Not on LITE. */
export function swayRows(/** @type {THREE.Mesh} */ mesh, /** @type {'high' | 'low' | 'lite'} */ tier, reducedMotion = false) {
  if (tier === 'lite' || mesh.name !== 'lavender:rows') return false;
  const p = mesh.geometry.attributes.position, ys = P.TERRACES.map((t) => t.y), w = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), base = Math.max(...ys.filter((v) => v <= y + 0.02), -Infinity);
    w[i] = Number.isFinite(base) ? Math.min(1, Math.max(0, (y - base - 0.06) / 0.3)) ** 2 : 0;
  }
  mesh.geometry.setAttribute('aBend', new THREE.BufferAttribute(w, 1));
  const material = rowMaterial(/** @type {THREE.Material} */ (mesh.material));
  mesh.material = material;
  live.push({ mesh, material, still: reducedMotion, own: true });
  return true;
}

/** @type {{ mesh: THREE.Mesh, material: THREE.Material, still: boolean, own?: boolean }[]} */ let live = [];
/** Builds the leaves (none under reduced motion) into `scene`. Returns the triangles drawn. @param {import('three').Scene} scene @param {'high' | 'low' | 'lite'} tier */
export function drawWind(scene, tier, reducedMotion = false) {
  for (const w of live.splice(0)) { if (!w.own) { scene.remove(w.mesh); w.mesh.geometry.dispose(); } w.material.dispose(); }
  if (tier === 'lite') return 0;
  const low = tier === 'low';
  const add = (/** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.Material} */ material, /** @type {string} */ name) => {
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = name; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
    Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
    scene.add(mesh); live.push({ mesh, material, still: reducedMotion });
    return geo.attributes.position.count / 3;
  };
  let tris = 0;
  if (!reducedMotion) tris += add(leafGeometry(P.planeTree(), low ? LEAF_MAX >> 1 : LEAF_MAX), leafMaterial(), 'lavender:leaves');
  return tris;
}

/** The walk's clock, once a frame (lavenderlife.js calls it). Reduced motion keeps the rows at the frozen mid-breeze lean. */
export function tickWind(/** @type {number} */ t) {
  for (const w of live) if (!w.still) /** @type {{ uTime: { value: number } }} */ (w.material.userData.windUniforms).uTime.value = t;
}

/** The clock each live wind mesh shows (a test reads it: reduced motion holds one value). */
export const windClocks = () => live.map((w) => /** @type {{ uTime: { value: number } }} */ (w.material.userData.windUniforms).uTime.value);
/** The live wind meshes (a test and the picture sheet read them). */
export const windMeshes = () => live.map((w) => w.mesh);
