// Canal Lock, beauty pass "wind and motion": the place is alive when nothing is happening. One slow breeze (src/render/grass.js's own direction) travels across the place in gusts and moves what stands there:
//   * the far willow crowns and their whips, the hawthorn hedge and its bloom, the garden flowers and the old reed stems sway in the vertex shader (a small push along the wind, tips more than roots; nothing
//     is moved on the CPU, no collider, perch or hint moves);
//   * the two narrowboats rock a little on their water (a slow roll and bob about the waterline, the rope's boat end and the bow pennant with them);
//   * cloth: a washing line east of the cottage with three cloths, and a pennant at each boat's bow, hang from their top edge and billow in the gusts;
//   * the reeds nearest the towpath are the nature kit's (arching blades, cattail heads that nod; natureplantflora.js), one instanced draw; the others keep the old stems, which sway too;
//   * a few willow leaves (12 to 15 cm) come off the nearest crowns and drift downwind, turning as they fall (one instanced draw, the path of each is a function of the clock in the shader).
// Seeded only (the plan's scatters, hash01), no random number, no clock of its own (the walk's time comes in through tickWind), no new collider or light. Reduced motion holds one steady pleasant frame and draws no
// drifting leaf (it would hang in mid-air); LOW draws about half of what this adds, LITE none of the additions (the old pieces stay, they are the same shapes on every setting).
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { WIND_DIR } from '../render/grass.js';
import { makeReeds } from './natureplantflora.js'; // the exact kit module, not the kit's door (which pulls every plant)
import { tierName } from './natureplantbase.js';
import { hash01 } from './hashmath.js';
import * as K from './hollowkit.js';
import * as P from './canallockplan.js';
import * as G from './canallockground.js';

const gy = (/** @type {number} */ x, /** @type {number} */ z) => G.CANALLOCK_GROUND.y(x, z);
export const STILL_T = 7.3; // the held frame under reduced motion: a mid-breeze lean
const REEDS = 6, SEED = 21; // the reed clumps nearest the towpath that get the kit's reeds (on LOW the nearest half of them)
export const LEAF_COUNT = 16, LEAF_ADV = 14, LEAF_DROP = 2.4; // drifting leaves: how many, how far each drifts downwind and how far it falls in one round (metres)

/** @typedef {{ x: number, z: number, y: number, len: number }} BoatSpot */
/** The two moored boats (the scenery's own numbers): where they float. */
export const BOATS = Object.freeze(/** @type {BoatSpot[]} */ ([
  { x: P.WREN.x, z: P.WREN.z, y: 0.04, len: 10 },
  { x: 44, z: -3.4, y: P.POUNDS.upper.waterY + 0.04, len: 9 },
]));

// ---- what sways: the buckets of the scenery, and how much of each piece (0 root .. 1 tip, times the bucket's own reach) ----------------------------------------------------------------------------
/** @type {Record<string, { reach: number, hang?: boolean, floor?: number }>} */
const SWAY = {
  crown: { reach: 0.4 }, whips: { reach: 0.95, hang: true }, hedge: { reach: 0.16, floor: 0.35 },
  flower: { reach: 0.4 }, reed: { reach: 0.9 }, reedhead: { reach: 0.9, floor: 1 }, // (a head moves as its stalk's top does, all of it)
};
const ROCKS = new Set(['boat', 'roof', 'dark', 'wood', 'rope', 'landmark']); // (the landmark pass's bands, window surrounds and hatches ride with the hulls) // the buckets that rock with a boat by place (their uv is no weight: zero)
/** Gives a geometry's own sway weight (uv.x) from its height: 0 at its foot to 1 at its top (a hanging piece the other way round). The uv's y is the cloth's (0 here). @param {THREE.BufferGeometry} geo @param {{ reach: number, hang?: boolean, floor?: number }} r */
function weigh(geo, r) {
  const p = geo.attributes.position, n = p.count;
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < n; i++) { const y = p.getY(i); if (y < lo) lo = y; if (y > hi) hi = y; }
  const uv = new Float32Array(n * 2), span = Math.max(hi - lo, 1e-4), floor = r.floor ?? 0;
  for (let i = 0; i < n; i++) { const f = (p.getY(i) - lo) / span; uv[i * 2] = r.reach * (floor + (1 - floor) * (r.hang ? 1 - f : f)); }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

/** The kit with the swaying buckets' pieces weighed as they are put (the scenery calls kit.put as before). @param {K.Kit} kit @returns {K.Kit} */
export function windKit(kit) {
  return { ...kit, put(key, mat, geo, opts) { const r = SWAY[key]; if (r) weigh(geo, r); else if (ROCKS.has(key)) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2)); kit.put(key, mat, geo, opts); } };
}

// ---- the shared material: sway, cloth and the boats' rock, all in the vertex shader ----------------------------------------------------------------------------------------------------------------
/** @type {{ uTime: { value: number } }[]} */ const clocks = [];
function windMaterial() {
  const material = litMaterial(0xffffff, { vertexColors: true, roughness: 0.88 });
  const uTime = { value: STILL_T };
  const boats = BOATS.map((b) => new THREE.Vector4(b.x + 0.35, b.z, b.len / 2 + 0.7, b.y));
  clocks.push({ uTime });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uTime, uWind: { value: new THREE.Vector2(WIND_DIR[0], WIND_DIR[1]) }, uBoat: { value: boats } });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
uniform float uTime; uniform vec2 uWind; uniform vec4 uBoat[2];`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  vec3 wp = transformed;
  float ph = dot(wp.xz, uWind) * 0.23 - uTime * 1.9;
  float gust = 0.62 + 0.38 * sin(ph) + 0.16 * sin(ph * 2.3 + 1.7);
  vec2 side = vec2(-uWind.y, uWind.x);
  float sw = uv.x, cl = uv.y;
  transformed.xz += uWind * (gust * sw * 0.2) + side * (sin(uTime * 3.1 + wp.x * 2.3 + wp.z * 1.7 + wp.y * 4.0) * sw * 0.05);
  float billow = sin(uTime * 2.6 + wp.x * 3.1 + wp.y * 2.0 - ph * 0.5);
  transformed.xz += uWind * ((0.07 + 0.2 * gust) * cl) + side * (billow * 0.09 * cl);
  transformed.y -= (0.04 + 0.1 * gust) * cl;
  for (int i = 0; i < 2; i++) {
    vec4 b = uBoat[i];
    vec3 r = vec3(wp.x - b.x, wp.y - b.w, wp.z - b.y);
    if (abs(r.x) < b.z && abs(r.z) < 1.7 && r.y > -1.2 && r.y < 3.4) {
      float k = float(i) * 2.1;
      float roll = 0.017 * sin(uTime * 1.25 + k) + 0.006 * sin(uTime * 2.1 + k * 1.7), pitch = 0.008 * sin(uTime * 0.9 + k + 1.0);
      float cr = cos(roll), sr = sin(roll), cp = cos(pitch), sp = sin(pitch);
      vec3 q = vec3(r.x * cp - r.y * sp, r.x * sp + r.y * cp, r.z);
      q = vec3(q.x, q.y * cr - q.z * sr, q.y * sr + q.z * cr);
      q.y += 0.012 * sin(uTime * 1.7 + k + 0.6);
      transformed = vec3(b.x + q.x, b.w + q.y, b.y + q.z);
    }
  }
}`);
  };
  material.customProgramCacheKey = () => 'canallock-wind-v1';
  return material;
}

/** Adds the kit's meshes to the scene with the wind material on the swaying ones, and on the boats' pieces (which rock by place). Same meshes as `addKit` (canallockkit.js). @param {THREE.Scene} scene @param {K.Kit} kit */
export function addWindKit(scene, kit) {
  clocks.length = 0;
  const wind = windMaterial(), moves = new Set([...Object.keys(SWAY), ...ROCKS]);
  for (const m of kit.meshes()) {
    if (!m.castShadow) m.userData.noCast = true;
    if (moves.has(m.name.slice(m.name.indexOf(':') + 1))) m.material = wind;
    scene.add(m);
  }
}

// ---- cloth: the washing line and the pennants ----------------------------------------------------------------------------------------------------------------------------------------------------
/** A piece of cloth hanging from its top edge at (x, y, z), `w` along x and `h` down, on a grid, seen from both sides; its flutter grows from 0 at the top edge to 1 at the foot. @param {number} x @param {number} top @param {number} z @param {number} w @param {number} h @param {number} hex */
function cloth(x, top, z, w, h, hex) {
  const cols = 2, rows = 3;
  /** @type {number[][]} */ const verts = []; // [x, y, z, flutter]
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) for (const [dc, dr] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
    const t = (r + dr) / rows, u = (c + dc) / cols;
    verts.push([x + (u - 0.5) * w, top - t * h + Math.sin(u * Math.PI) * 0.02 * t, z, t * t]);
  }
  return twoSided(verts, hex);
}
/** Triangles (a flat list of [x, y, z, flutter], three to a triangle) as one painted geometry seen from both sides; the flutter weight rides in uv.y. @param {number[][]} tris @param {number} hex */
function twoSided(tris, hex) {
  const all = [...tris];
  for (let i = 0; i < tris.length; i += 3) all.push(tris[i], tris[i + 2], tris[i + 1]); // the back: each triangle turned round
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(all.flatMap((v) => v.slice(0, 3)), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(all.flatMap((v) => [0, v[3]]), 2));
  g.computeVertexNormals();
  return K.paint(g, hex, 0);
}
/** A swallow-tailed pennant on a pole at (x, y, z): the pole's top at y + height, the cloth flying downwind from it. @param {number} x @param {number} top @param {number} z @param {number} hex */
function pennant(x, top, z, hex) {
  const dx = WIND_DIR[0] * 0.42, dz = WIND_DIR[1] * 0.42, h = 0.2;
  return twoSided([[x, top, z, 0], [x, top - h, z, 0], [x + dx, top - h * 0.5, z + dz, 1]], hex);
}
const rod = (/** @type {number} */ x0, /** @type {number} */ y0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ y1, /** @type {number} */ z1, /** @type {number} */ r, /** @type {number} */ hex) => {
  const len = Math.hypot(x1 - x0, y1 - y0, z1 - z0), g = new THREE.BoxGeometry(r, len, r);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0).normalize()));
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const p = K.paint(g, hex, 0);
  p.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.attributes.position.count * 2), 2));
  return p;
};

/** The line's own spot: two posts east of the cottage, a line between them and three cloths (a cream sheet, a blue one and a red cloth) on it. */
export const LINE = Object.freeze({ x0: 53.4, x1: 59, z: 10.7, top: 1.95 });
/** The cloth into the kit's 'hedge' bucket (the hedge's bloom is in it too) (it has the wind material already; no new mesh): the washing line, the three cloths and the boats' bow poles with their pennants. @param {K.Kit} kit @param {{ paint: THREE.Material }} M */
export function drawCloth(kit, M) {
  const put = (/** @type {THREE.BufferGeometry} */ g) => kit.put('hedge', M.paint, g);
  const L = LINE, WOOD = 0x7a5a3a, ROPE = 0xb8a47a;
  for (const x of [L.x0, L.x1]) put(rod(x, gy(x, L.z) - 0.05, L.z, x, gy(x, L.z) + L.top + 0.15, L.z, 0.08, WOOD));
  const yTop = (/** @type {number} */ x) => gy(x, L.z) + L.top;
  const sag = (/** @type {number} */ x) => -0.05 * (1 - ((x - (L.x0 + L.x1) / 2) / ((L.x1 - L.x0) / 2)) ** 2) * -1;
  for (let i = 0; i < 2; i++) { const xa = L.x0 + ((L.x1 - L.x0) * i) / 2, xb = L.x0 + ((L.x1 - L.x0) * (i + 1)) / 2; put(rod(xa, yTop(xa) - sag(xa), L.z, xb, yTop(xb) - sag(xb), L.z, 0.018, ROPE)); }
  for (const [x, w, h, hex] of /** @type {[number, number, number, number][]} */ ([[54.3, 1.3, 1.2, 0xe9e2cd], [55.8, 1.0, 1.25, 0x5f86b0], [57.0, 0.5, 0.45, 0xf2f0e6], [57.9, 0.7, 0.85, 0xb8503e]])) put(cloth(x, yTop(x) - sag(x) - 0.01, L.z, w, h, hex));
  for (const b of BOATS) { // a bow pole and a pennant on each boat
    const px = b.x + b.len / 2 + 0.2, py = b.y + 0.55;
    put(rod(px, py, b.z, px, py + 0.95, b.z, 0.035, WOOD));
    put(pennant(px, py + 0.95, b.z, b === BOATS[0] ? 0xb8402c : 0xe8d9a0));
  }
}

// ---- the reeds nearest the towpath: the nature kit's ----------------------------------------------------------------------------------------------------------------------------------------------------
const reedKey = (/** @type {{ x: number, z: number }} */ r) => `reed:${r.x},${r.z}`;
/** The clumps that get the kit's reeds: the nearest to a path first, with a size and a head each (seeded). */
export function heroReeds() {
  return P.reeds().filter((r) => hash01(r.x, r.z, SEED + 91) < 0.5).map((r) => ({ r, gap: P.pathGap(r.x, r.z) })).sort((a, b) => a.gap - b.gap || a.r.x - b.r.x).slice(0, REEDS).map(({ r }) => r);
}
/** @type {import('./natureplantbase.js').PlantResult[]} */ let live = [];
let drawnTier = /** @type {unknown} */ (null);
/** Builds the kit's reeds into `scene` on this quality and adds their keys to `done` (the scenery leaves the old stems out of exactly those). On LOW the kit keeps about half, on LITE none: those keep the old stems. */
export function drawReeds(/** @type {THREE.Scene} */ scene, /** @type {unknown} */ tier, /** @type {Set<string>} */ done, reducedMotion = false) {
  for (const p of live.splice(0)) { scene.remove(p.object); p.dispose(); }
  drawnTier = tier;
  const name = tierName(/** @type {import('./natureplantbase.js').TierLike} */ (tier));
  if (name === 'lite') return;
  const list = heroReeds().slice(0, name === 'high' ? REEDS : REEDS / 2); // the kit's plainer reed (its LOW shape) on every setting, so a clump is never a hole; LOW draws fewer clumps
  const plant = makeReeds({ placements: list.map((r) => ({ x: r.x, z: r.z, y: gy(r.x, r.z) + 0.04, scale: 0.85 + hash01(r.x, r.z, 23) * 0.3 })), colours: [P.LOOK.reed, 0x6f9a50, 0x86a05c], seed: SEED, tier: 'low', reducedMotion, head: 'cattail', blade: P.LOOK.reed });
  scene.add(plant.object); live.push(plant);
  for (const r of list) done.add(reedKey(r));
}
/** Under reduced motion: the same reeds again as the kit's still frame. */
export const holdReedsStill = (/** @type {THREE.Scene} */ scene) => { drawReeds(scene, drawnTier, new Set(), true); };
/** True where the clump `r` of canallockscenery.js is drawn by the kit now (its old stems are left out). */
export const isReeded = (/** @type {Set<string>} */ done, /** @type {{ x: number, z: number }} */ r) => done.has(reedKey(r));
/** Triangles the live reeds draw now (a test reads it). */
export const reedTriangles = () => live.reduce((n, p) => n + p.stats.count * p.stats.trianglesEach, 0);

// ---- the drifting leaves ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** One willow leaf, 1 unit long and 0.54 wide, folded a little along its midrib: eight triangles. */
function leafGeometry() {
  const V = { B: [0, 0, -0.5], M: [0, 0.04, -0.1], N: [0, 0.04, 0.22], T: [0, 0, 0.5], L: [-0.27, 0, -0.12], R: [0.27, 0, -0.12], L2: [-0.17, 0, 0.18], R2: [0.17, 0, 0.18] };
  const tris = [['B', 'L', 'M'], ['M', 'L', 'L2'], ['M', 'L2', 'N'], ['N', 'L2', 'T'], ['B', 'M', 'R'], ['M', 'R2', 'R'], ['M', 'N', 'R2'], ['N', 'T', 'R2']];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flatMap((t) => t.flatMap((k) => /** @type {number[]} */ (V[/** @type {keyof typeof V} */ (k)]))), 3));
  g.computeVertexNormals();
  return g;
}
/** Where the leaves start: spread along the two long paths (the towpath and the meadow path) and a few metres upwind of them (seeded), so each crosses the way a child walks, from the willows' side; each its own size, colour and round. */
export function leafSpots() {
  const segs = [...P.PATHS[0].segs, ...P.PATHS[1].segs], lens = segs.map(([x0, z0, x1, z1]) => Math.hypot(x1 - x0, z1 - z0)), total = lens.reduce((n, l) => n + l, 0);
  return Array.from({ length: LEAF_COUNT }, (_, i) => {
    let u = ((i + hash01(i, 3, 30) * 0.9) / LEAF_COUNT) * total, k = 0;
    while (k < segs.length - 1 && u > lens[k]) u -= lens[k++];
    const [x0, z0, x1, z1] = segs[k], f = u / lens[k], side = (hash01(i, 5, 31) - 0.5) * 7;
    const x = Math.min(P.CANALLOCK_BOUNDS.maxX - 3, Math.max(P.CANALLOCK_BOUNDS.minX + 3, x0 + (x1 - x0) * f - WIND_DIR[0] * 6 - WIND_DIR[1] * side)), z = Math.min(P.CANALLOCK_BOUNDS.maxZ - 3, Math.max(P.CANALLOCK_BOUNDS.minZ + 3, z0 + (z1 - z0) * f - WIND_DIR[1] * 6 + WIND_DIR[0] * side));
    return { x, z, y: gy(x, z) + 1.9 + hash01(x, z, 33) * 1.3, size: 0.12 + hash01(x, z, 34) * 0.03, phase: hash01(x, z, 35), loop: 14 + hash01(x, z, 36) * 8, spin: 0.6 + hash01(x, z, 37) * 1.2, tilt: 0.3 + hash01(x, z, 38) * 0.5, colour: [0xc8b050, 0xa8b45a, 0xd9a840, 0x8aa66a, 0xb87a38][Math.floor(hash01(x, z, 39) * 5)] };
  });
}
/** @type {{ object: THREE.InstancedMesh, uTime: { value: number }, count: number } | null} */ let leaves = null;
/** The drifting leaves into `scene` (none under reduced motion or on LITE, about half on LOW). Returns what it drew; `dispose` takes it away again. */
export function drawLeaves(/** @type {THREE.Object3D} */ scene, /** @type {unknown} */ tier, reducedMotion = false) {
  disposeLeaves();
  const name = tierName(/** @type {import('./natureplantbase.js').TierLike} */ (tier));
  if (reducedMotion || name === 'lite') return 0;
  const all = leafSpots(), spots = name === 'high' ? all : all.filter((_, i) => i % 2 === 0);
  if (!spots.length) return 0;
  const geo = leafGeometry(), seeds = new Float32Array(spots.length * 4), m = new THREE.Matrix4(), c = new THREE.Color();
  const material = litMaterial(0xffffff, { roughness: 0.85, side: THREE.DoubleSide });
  const uTime = { value: STILL_T };
  material.userData.clock = uTime;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uTime, uWind: { value: new THREE.Vector2(WIND_DIR[0], WIND_DIR[1]) } });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
uniform float uTime; uniform vec2 uWind; attribute vec4 aLeaf;
mat3 lRotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
mat3 lRotX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
float lS = fract(uTime / aLeaf.y + aLeaf.x);
mat3 lR = lRotY(aLeaf.x * 6.283 + uTime * aLeaf.z) * lRotX(aLeaf.w * sin(uTime * 1.3 + aLeaf.x * 9.0));
objectNormal = lR * objectNormal;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  float sc = length(instanceMatrix[0].xyz);
  float vis = smoothstep(0.0, 0.08, lS) * (1.0 - smoothstep(0.8, 0.94, lS));
  vec2 side = vec2(-uWind.y, uWind.x);
  vec2 drift = uWind * (lS * ${LEAF_ADV.toFixed(1)}) + side * (sin(lS * 9.4 + aLeaf.x * 7.0) * 0.9);
  vec3 d = vec3(drift.x, -lS * ${LEAF_DROP.toFixed(1)} + 0.1 * sin(uTime * 1.9 + aLeaf.x * 11.0), drift.y);
  transformed = (lR * transformed) * vis + d / sc;
}`);
  };
  material.customProgramCacheKey = () => 'canallock-leaf-v1';
  spots.forEach((s, i) => { seeds.set([s.phase, s.loop, s.spin, s.tilt], i * 4); });
  geo.setAttribute('aLeaf', new THREE.InstancedBufferAttribute(seeds, 4));
  const mesh = new THREE.InstancedMesh(geo, material, spots.length);
  mesh.name = 'natureplant:leaves'; // the life's group holds it, under the kit's own name for a drawn plant
  spots.forEach((s, i) => { m.makeScale(s.size, s.size, s.size).setPosition(s.x, s.y, s.z); mesh.setMatrixAt(i, m); mesh.setColorAt(i, c.setHex(s.colour)); });
  mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  scene.add(mesh);
  leaves = { object: mesh, uTime, count: spots.length };
  return spots.length;
}
/** Takes the leaves away again. */
export function disposeLeaves() {
  if (!leaves) return;
  leaves.object.removeFromParent(); leaves.object.geometry.dispose(); /** @type {THREE.Material} */ (leaves.object.material).dispose();
  leaves = null;
}
/** Triangles the drifting leaves draw now (a test reads it). */
export const leafTriangles = () => (leaves ? leaves.count * 8 : 0);

/** The walk's clock and the cat's spot, once a frame (the life calls it; not under reduced motion): the breeze, the boats and the cloth, the kit's reeds, the leaves. */
export function tickWind(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
  const w = t % 3000;
  for (const c of clocks) c.uTime.value = w;
  if (leaves) leaves.uTime.value = w;
  for (const p of live) p.update(t, cat);
}
