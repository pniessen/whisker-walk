import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { waterGap } from './water.js';
import { withLocalUuids } from './localuuids.js';
import { fireflyCount } from './woodsfireflies.js';
import { treesOf } from './holidaytrees.js';

// Woods beauty pass: WIND AND MOTION. A soft breeze from the west crosses the wood in slow gusts, and moves what already
// stands there, in the vertex shader (each vertex carries `aSway`: 0 where it is fixed, up to 1 at a free tip; no new
// plant, no new triangle, no collider, perch or hint moved):
//   * the oak crowns lean and settle, each by its own phase, so a gust is seen walking from tree to tree; the crown's
//     middle over the trunk holds, its outer leaves move most, so the crown never parts from its trunk;
//   * the reeds nod with their stalks, the ferns' fronds bob, the bramble tops stir (all grow from the ground: y 0 holds).
// And a few oak leaves (15 cm, unlit, folded on their midrib) let go of crowns in front of the camera, drift down the wind
// and lie on the ground off the paths: one mesh, 10 triangles a leaf, 20 leaves (10 on LOW). Each leaf's cycle is
// (walk second x rate + phase); when a cycle begins its start (a crown) and landing (bare ground, clear of colliders, water,
// decks and paths) come from hash01 of (leaf, cycle) and the camera's cell, so there is no random number.
// Reduced motion: nothing is patched and no leaf exists, so every frame is the still one. LITE: none. Clock: performance.now.

const SALT = 0x71d3;
const TAU = Math.PI * 2;
export const WIND = Object.freeze({ x: 0.95, z: 0.3 });
export const LEAVES = 20;
export const LEAVES_LOW = 10;
export const LEAF_TRIS = 10;
const ZONE = 46; // leaves start and land inside this square
const CLEAR = 0.35; // from a collider's edge
const PATH_CLEAR = 2.0; // a landed leaf lies this far from a path's centre line (the path is 3 m wide)
const DECK_CLEAR = 2.5;

/** The leaves for a quality (the water.quality option: a name or a resolveQuality() tier), and none under reduced motion. */
export function leafCount(/** @type {unknown} */ q, reducedMotion = false) {
  if (reducedMotion) return 0;
  const n = fireflyCount(q);
  return n === 0 ? 0 : n < 16 ? LEAVES_LOW : LEAVES;
}

/** @typedef {{ x: number, z: number, r: number }} Disc */
/** @typedef {{ colliders: Disc[], paths: readonly (readonly number[])[], waters: readonly unknown[], decks: readonly { minX: number, maxX: number, minZ: number, maxZ: number }[], trees: readonly { x: number, z: number, scale: number }[] }} Ctx */

const segDistance = (/** @type {number} */ x, /** @type {number} */ z, /** @type {readonly number[]} */ s) => {
  const dx = s[2] - s[0]; const dz = s[3] - s[1]; const l2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / l2));
  return Math.hypot(x - (s[0] + t * dx), z - (s[1] + t * dz));
};

/** Whether a leaf may lie at (x, z): inside the zone, off every collider, off water, decks and paths. Pure. */
export function leafLands(/** @type {number} */ x, /** @type {number} */ z, /** @type {Ctx} */ c) {
  if (Math.abs(x) > ZONE || Math.abs(z) > ZONE) return false;
  if (c.colliders.some((o) => Math.hypot(x - o.x, z - o.z) < o.r + CLEAR)) return false;
  if (c.waters.some((w) => waterGap(w, x, z) < 1.5)) return false;
  if (c.decks.some((d) => x > d.minX - DECK_CLEAR && x < d.maxX + DECK_CLEAR && z > d.minZ - DECK_CLEAR && z < d.maxZ + DECK_CLEAR)) return false;
  return !c.paths.some((s) => segDistance(x, z, s) < PATH_CLEAR);
}

/**
 * Where leaf `slot`'s cycle `n` begins and ends, for a camera at (cx, cz) looking along (dx, dz) (unit), or null if no crown
 * is in front. It lets go of a crown 3 to 9 m ahead of the camera and lands 2.5 to 6 m down the wind. Pure.
 * @returns {{ x0: number, y0: number, z0: number, x1: number, z1: number, yaw: number } | null}
 */
export function leafSpot(/** @type {number} */ slot, /** @type {number} */ n, /** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ dx, /** @type {number} */ dz, /** @type {Ctx} */ c) {
  for (let k = 0; k < 6; k++) {
    const seed = slot * 131 + n * 17 + k;
    const ahead = 3 + 6 * hash01(seed, 1, SALT); const side = (hash01(seed, 2, SALT) - 0.5) * 2 * (1.8 + 0.5 * ahead);
    const px = cx + dx * ahead - dz * side; const pz = cz + dz * ahead + dx * side;
    /** @type {Ctx["trees"][number] | null} */ let best = null; let bd = 6;
    for (const t of c.trees) { const d = Math.hypot(t.x - px, t.z - pz); if (d < bd) { bd = d; best = t; } }
    if (!best) continue;
    const a = hash01(seed, 3, SALT) * TAU; const rr = 1.8 * best.scale * Math.sqrt(hash01(seed, 4, SALT));
    const x0 = best.x + Math.cos(a) * rr; const z0 = best.z + Math.sin(a) * rr;
    const drift = 2.5 + 3.5 * hash01(seed, 5, SALT); const bend = (hash01(seed, 6, SALT) - 0.5) * 0.7;
    const x1 = Math.round((x0 + drift * (WIND.x - bend * WIND.z)) * 100) / 100; const z1 = Math.round((z0 + drift * (WIND.z + bend * WIND.x)) * 100) / 100;
    if (Math.abs(x0) > ZONE || Math.abs(z0) > ZONE || !leafLands(x1, z1, c)) continue;
    return { x0, y0: Math.round((3.0 + 0.5 * hash01(seed, 7, SALT)) * best.scale * 100) / 100, z0, x1, z1, yaw: hash01(seed, 8, SALT) * TAU };
  }
  return null;
}

// ---- the leaf: ten triangles, folded along the midrib (15 cm long, 7.8 cm across), tip towards +z ---------------------------------------------------
const OUTLINE = /** @type {const} */ ([
  [0, 0.006, 0.066], [0, 0.011, 0.026], [0, 0.011, -0.02], [0, 0.004, -0.065], // tip, two midrib points, base
  [-0.024, 0.004, 0.03], [-0.034, 0.002, -0.004], [-0.026, 0.003, -0.036], // left: upper, widest, lower
  [0.024, 0.004, 0.03], [0.034, 0.002, -0.004], [0.026, 0.003, -0.036], // right
]);
const LEAF_INDEX = [0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 6, 2, 6, 3, 0, 1, 7, 1, 8, 7, 1, 2, 8, 2, 9, 8, 2, 3, 9];
const PALETTE = [0xd9a233, 0xb9561f, 0xe2b93f, 0xc77a28, 0x8fae3a];

const NV = OUTLINE.length;
/** @param {number} n leaves */
function leafGeometry(n) {
  const pos = new Float32Array(n * NV * 3); const col = new Float32Array(n * NV * 3); const idx = new Uint16Array(n * LEAF_INDEX.length);
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    c.set(PALETTE[Math.floor(hash01(i, 90, SALT) * PALETTE.length) % PALETTE.length]);
    OUTLINE.forEach((p, j) => {
      const o = (i * NV + j) * 3; const shade = j === 3 ? 0.7 : j === 0 ? 1.08 : j < 4 ? 0.95 : 1;
      pos.set([p[0] * 1.15, p[1] * 1.15, p[2] * 1.15], o); col[o] = c.r * shade; col[o + 1] = c.g * shade; col[o + 2] = c.b * shade;
    });
    LEAF_INDEX.forEach((v, j) => { idx[i * LEAF_INDEX.length + j] = i * NV + v; });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aP0', new THREE.BufferAttribute(new Float32Array(n * NV * 4), 4)); // start x, y, z and the cycle's phase
  g.setAttribute('aP1', new THREE.BufferAttribute(new Float32Array(n * NV * 4), 4)); // landing x, z, rate (cycles a second), yaw
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

const LEAF_VERT = `
uniform float uTime;
attribute vec4 aP0;
attribute vec4 aP1;
vec3 spinY(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(c * v.x + s * v.z, v.y, -s * v.x + c * v.z); }
vec3 spinX(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(v.x, c * v.y - s * v.z, s * v.y + c * v.z); }
vec3 spinZ(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(c * v.x - s * v.y, s * v.x + c * v.y, v.z); }`;
const LEAF_BEGIN = `#include <begin_vertex>
{
  float f = fract(uTime * aP1.z + aP0.w);
  float s = clamp(f / 0.72, 0.0, 1.0);
  float rest = 1.0 - s * s;
  vec2 dir = normalize(aP1.xy - aP0.xz + vec2(0.0001, 0.0));
  vec3 c;
  c.xz = mix(aP0.xz, aP1.xy, s) + vec2(-dir.y, dir.x) * sin(s * 17.0 + aP0.w * 6.0) * 0.4 * rest;
  c.y = mix(aP0.y, 0.022, pow(s, 0.85)) + 0.12 * sin(s * 13.0 + aP0.w * 3.0) * rest;
  float sc = smoothstep(0.0, 0.03, f) * (1.0 - smoothstep(0.9, 0.98, f)) * step(-50.0, aP0.y) * smoothstep(1.8, 3.6, distance(c, cameraPosition));
  vec3 v = transformed;
  v = spinZ(v, cos(s * 7.0 + aP0.w * 5.0) * 0.9 * rest);
  v = spinX(v, sin(s * 11.0 + aP0.w * 4.0) * 1.0 * rest);
  v = spinY(v, aP1.w + s * 5.0 * rest);
  transformed = c + v * sc;
}`;

/**
 * Patches `mat` in place so its mesh's vertices sway. `uniforms` is { uWindT (shared), uAmp, uDir, uOrg }.
 * @param {THREE.Material} mat @param {Record<string, { value: unknown }>} uniforms
 */
function patchSway(mat, uniforms) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, r) => {
    if (prev) prev(shader, r);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSway;\nuniform float uWindT;\nuniform float uAmp;\nuniform vec2 uDir;\nuniform vec2 uOrg;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  float along = (uOrg.x + transformed.x) * ${WIND.x.toFixed(2)} + (uOrg.y + transformed.z) * ${WIND.z.toFixed(2)};
  float gust = 0.5 + 0.5 * sin(along * 0.16 - uWindT * 0.55);
  float ph = uWindT * 1.45 + uOrg.x * 0.7 + uOrg.y * 0.5 + transformed.x * 0.5 + transformed.z * 0.4;
  float s = aSway * uAmp * (0.3 + 0.7 * gust);
  float d = s * (0.6 + 0.4 * sin(ph));
  transformed.xz += uDir * d + vec2(-uDir.y, uDir.x) * s * 0.25 * sin(ph * 0.8 + 1.3);
  transformed.y -= d * 0.1;
}`);
  };
  mat.customProgramCacheKey = () => `woods-sway-${mat.type}`;
  mat.needsUpdate = true;
}

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** @param {THREE.BufferGeometry} geo @param {(x: number, y: number, z: number) => number} weight @returns {boolean} whether any vertex moves */
function giveSway(geo, weight) {
  const p = geo.attributes.position; const w = new Float32Array(p.count); let any = false;
  for (let i = 0; i < p.count; i++) { w[i] = weight(p.getX(i), p.getY(i), p.getZ(i)); if (w[i] > 0) any = true; }
  if (any) geo.setAttribute('aSway', new THREE.BufferAttribute(w, 1));
  return any;
}

/** A crown's weight: the higher and the farther from the trunk's axis, the freer. The middle low over the trunk holds. */
export function crownWeight(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {{ minY: number, maxY: number, maxR: number }} */ b) {
  const t = clamp01((y - b.minY) / (b.maxY - b.minY || 1)); const rn = clamp01(Math.hypot(x, z) / (b.maxR || 1));
  return clamp01(t ** 1.1 * (0.3 + 0.7 * rn) * 1.15);
}

/** Whether a crown standing at (x, z) carries Winter Lights bulbs (a TREE_LIGHTS.woods tree within 1 m of its trunk). Pure. */
export function isLitCrown(/** @type {number} */ x, /** @type {number} */ z, /** @type {readonly { x: number, z: number }[]} */ lit) {
  return lit.some((t) => Math.hypot(t.x - x, t.z - z) < 1);
}

/**
 * Gives the oak crowns, the reeds, the ferns and the brambles their sway (called last, so the south strip's trees sway too).
 * @param {THREE.Object3D} scene
 * @param {{ quality?: unknown, reducedMotion?: boolean, beds?: { mesh: THREE.Mesh, amp: number, top: number }[] }} o
 */
export function addWoodsSway(scene, { quality = 'high', reducedMotion = false, beds = [] }) {
  if (reducedMotion || fireflyCount(quality) === 0) return { crowns: 0, beds: 0 };
  const shared = { value: 0 };
  const tick = () => { shared.value = performance.now() / 1000; };
  // the wind in a frame turned about y by `yaw` (three's own turn: x' = x cos + z sin, z' = -x sin + z cos)
  const dirOf = (/** @type {number} */ yaw) => ({ value: new THREE.Vector2(WIND.x * Math.cos(yaw) - WIND.z * Math.sin(yaw), WIND.x * Math.sin(yaw) + WIND.z * Math.cos(yaw)).normalize() });
  let crowns = 0;
  const lit = treesOf('woods'); // the Winter Lights bulbs hang on these crowns and do not move, so the crowns stay still
  scene.traverse?.((o) => {
    if (!o.userData?.canopy || !(o instanceof THREE.Group)) return;
    if (isLitCrown(o.position.x, o.position.z, lit)) return;
    const crown = /** @type {THREE.Mesh | undefined} */ (o.children.find((m) => /** @type {THREE.Mesh} */ (m).isMesh && m.position.y > 1.5));
    if (!crown) return;
    const geo = crown.geometry; geo.computeBoundingBox();
    const bb = /** @type {THREE.Box3} */ (geo.boundingBox);
    const b = { minY: bb.min.y, maxY: bb.max.y, maxR: Math.max(Math.hypot(bb.max.x, bb.max.z), Math.hypot(bb.min.x, bb.min.z)) };
    if (!giveSway(geo, (x, y, z) => crownWeight(x, y, z, b))) return;
    const s = o.scale.x || 1;
    // the crown is turned about y by its own fixed yaw: turn the wind back, so every crown leans down the same wind
    patchSway(/** @type {THREE.Material} */ (crown.material), { uWindT: shared, uAmp: { value: 0.9 / s }, uDir: dirOf(crown.rotation.y), uOrg: { value: new THREE.Vector2(o.position.x, o.position.z) } });
    crown.onBeforeRender = tick; crowns++;
  });
  for (const { mesh, amp, top } of beds) {
    const geo = mesh.geometry;
    if (!geo.attributes.position || geo.attributes.position.count === 0) continue;
    if (!giveSway(geo, (_x, y) => (y < 0.03 ? 0 : clamp01(y / top) ** 1.3))) continue;
    patchSway(/** @type {THREE.Material} */ (mesh.material), { uWindT: shared, uAmp: { value: amp }, uDir: { value: new THREE.Vector2(WIND.x, WIND.z).normalize() }, uOrg: { value: new THREE.Vector2(0, 0) } });
    mesh.onBeforeRender = tick;
  }
  return { crowns, beds: beds.length };
}

/** The falling leaves: one mesh, or null on LITE and under reduced motion. @param {THREE.Object3D} scene @param {Ctx} ctx @param {unknown} quality */
export function addWoodsLeaves(scene, ctx, quality = 'high', reducedMotion = false) {
  const n = leafCount(quality, reducedMotion);
  if (!n) return null;
  return withLocalUuids('woods-leaves', () => {
    const geo = leafGeometry(n);
    const a0 = /** @type {Float32Array} */ (geo.attributes.aP0.array); const a1 = /** @type {Float32Array} */ (geo.attributes.aP1.array);
    const rate = new Float32Array(n); const phase = new Float32Array(n); const cycle = new Int32Array(n).fill(-1);
    for (let i = 0; i < n; i++) { rate[i] = 1 / (13 + 6 * hash01(i, 91, SALT)); phase[i] = hash01(i, 92, SALT); }
    const uniforms = { uTime: { value: 0 } };
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: true });
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${LEAF_VERT}`).replace('#include <begin_vertex>', LEAF_BEGIN);
    };
    mat.customProgramCacheKey = () => 'woods-leaves';
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'woods:leaves'; mesh.frustumCulled = false;
    mesh.castShadow = false; mesh.receiveShadow = false;
    Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true });
    const dir = new THREE.Vector3();
    const put = (/** @type {number} */ i, /** @type {ReturnType<typeof leafSpot>} */ sp, /** @type {number} */ ph) => {
      for (let j = 0; j < NV; j++) {
        const o = (i * NV + j) * 4;
        a0[o] = sp ? sp.x0 : 0; a0[o + 1] = sp ? sp.y0 : -100; a0[o + 2] = sp ? sp.z0 : 0; a0[o + 3] = ph;
        a1[o] = sp ? sp.x1 : 0; a1[o + 1] = sp ? sp.z1 : 0; a1[o + 2] = rate[i]; a1[o + 3] = sp ? sp.yaw : 0;
      }
    };
    /** Starts every leaf's cycle that has come round, for the camera. */
    const update = (/** @type {number} */ t, /** @type {THREE.Camera} */ cam) => {
      uniforms.uTime.value = t;
      cam.getWorldDirection(dir); const l = Math.hypot(dir.x, dir.z) || 1;
      let dirty = false;
      for (let i = 0; i < n; i++) {
        const u = t * rate[i] + phase[i]; const k = Math.floor(u);
        if (k === cycle[i]) continue;
        cycle[i] = k; dirty = true;
        put(i, leafSpot(i, k, cam.position.x, cam.position.z, dir.x / l, dir.z / l, ctx), phase[i]);
      }
      if (dirty) { geo.attributes.aP0.needsUpdate = true; geo.attributes.aP1.needsUpdate = true; }
    };
    for (let i = 0; i < n; i++) put(i, null, phase[i]);
    mesh.onBeforeRender = (_r, _s, cam) => update(performance.now() / 1000, cam);
    Object.assign(mesh.userData, { woodsLeaves: { count: n, update, trianglesEach: LEAF_TRIS, reset: () => cycle.fill(-1) } });
    scene.add(mesh);
    return mesh;
  });
}
