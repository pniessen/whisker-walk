// NATURE KIT, PLANTS: THE SHARED BASE. One patched material (wind, the cat's push, the near-fade, the view hole of natureplantclear.js) and one assembler every plant builder calls: a list of placements becomes ONE InstancedMesh (one draw call),
// returned as { object, update(t, cat), dispose() }. The wind is src/render/grass.js's own direction (WIND_DIR) and roughly its pace; a gust wave travels across the field along it, roots stay put and tips lead
// (the per-vertex aBend weight, squared). Rigid parts (trunks, anything the cat can bump) carry aBend 0, so what is seen matches the colliders (src/render/wind.js's rule). Soft low plants part a little where
// the cat walks and spring back (the cat's position is eased, so a teleport never snaps them). LITE draws nothing, LOW draws about half (keep: 'all' draws every one), reduced motion holds one pleasant still frame. A shadow stand-in (shadow: true) casts for a group.
// Seeded only (hash01 of the position), no random number, no clock of its own (the walk's time comes in through update). The mesh must stay at the world origin (the shader reads the instance's own place).
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { WIND_DIR } from '../render/grass.js';
import { hash01 } from './hashmath.js';
import { clearShader, LOW_PLANT } from './natureplantclear.js';

/** @typedef {{ x: number, z: number, y?: number, yaw?: number, scale?: number, colour?: number }} Placement */
/** @typedef {{ x: number, z: number } | null | undefined} CatSpot */
/** @typedef {{ name?: string, rung?: number, bare?: boolean } | string | null | undefined} TierLike */
/** @typedef {{ placements: Placement[], colours?: number[], seed?: number, tier?: TierLike, reducedMotion?: boolean, near?: number, keep?: 'all', shadow?: boolean | 'all' }} PlantOptions */
/** @typedef {{ object: THREE.Group, update: (t: number, cat?: CatSpot) => void, dispose: () => void, stats: { count: number, trianglesEach: number, draws: number, shadowTriangles: number } }} PlantResult */

/** The quality tier as 'high' | 'low' | 'lite' (a name, or quality.js's tier object). @param {TierLike} tier @returns {'high' | 'low' | 'lite'} */
export function tierName(tier) {
  if (!tier) return 'high';
  if (typeof tier === 'string') return tier === 'lite' || tier === 'low' ? tier : 'high';
  if (tier.bare || (tier.rung ?? 0) >= 5) return 'lite';
  return tier.name === 'low' || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

const STILL_T = 7.3; // the frozen frame under reduced motion: a mid-breeze lean, held
const SWAY_FREQ = 1.9; // grass.js's pace (rad/s)

/** One shared patched program (customProgramCacheKey), one uniform set per material. @param {{ amp: number, push: number }} o */
export function plantMaterial({ amp, push }) {
  const material = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
  const uniforms = {
    uTime: { value: 0 },
    uWind: { value: new THREE.Vector2(WIND_DIR[0], WIND_DIR[1]) },
    uAmp: { value: amp },
    uPush: { value: push },
    uCat: { value: new THREE.Vector3(0, 0, 0) }, // x, z of the cat, then how far her push reaches (0 = off)
    uFocus: { value: new THREE.Vector2(0, 0) }, // the cat's true spot (where the near-fade centres)
    uNear: { value: new THREE.Vector2(0, 0) }, // plants shrink away between these two distances from the cat (0, 0 = no fade)
    uClearTall: { value: 1 }, // 1: clears on the camera-to-cat line (natureplantclear.js); 0: a low plant, clears only round the camera (assemble sets it)
  };
  material.userData.plantUniforms = uniforms;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    clearShader(shader, uniforms.uClearTall); // trees never hide the cat (natureplantclear.js)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
uniform float uTime; uniform vec2 uWind; uniform float uAmp; uniform float uPush; uniform vec3 uCat; uniform vec2 uFocus; uniform vec2 uNear;
attribute float aBend; attribute float aTint;`)
      .replace('#include <color_vertex>', `vColor = vec4(1.0);
vColor.rgb *= color;
vColor.rgb *= mix(vec3(1.0), instanceColor.rgb, aTint);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  vec3 root = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  float sc = length(instanceMatrix[0].xyz);
  float w = aBend * aBend;
  float ph = dot(root.xz, uWind) * 0.23 - uTime * ${SWAY_FREQ.toFixed(2)};
  float gust = 0.62 + 0.38 * sin(ph) + 0.16 * sin(ph * 2.3 + 1.7);
  float flutter = sin(uTime * 3.4 + root.x * 1.9 + root.z * 1.3 + position.y * 5.0);
  vec2 off = uWind * (gust * uAmp * sc * w) + vec2(-uWind.y, uWind.x) * (flutter * uAmp * 0.16 * sc * w);
  vec2 away = root.xz - uCat.xy;
  float d = length(away);
  float push = (1.0 - smoothstep(0.0, max(uCat.z, 0.01), d)) * step(0.01, uCat.z);
  off += away / max(d, 0.04) * (push * uPush * sc * w);
  transformed.xz += (transpose(mat3(instanceMatrix)) * vec3(off.x, 0.0, off.y)).xz / (sc * sc);
  transformed.y -= length(off) * 0.42 * w / sc;
  if (uNear.y > 0.0) transformed *= 1.0 - smoothstep(uNear.x, uNear.y, distance(root.xz, uFocus));
}`);
  };
  material.customProgramCacheKey = () => 'natureplant-v1';
  return material;
}

/**
 * Fills 16 floats of an instance matrix: scale (`w` more across, `h` more up), yaw about y, a lean (x and z shift by `lx`, `lz` per metre up), then the place. Allocates nothing.
 * @param {Float32Array} a @param {number} o @param {number} x @param {number} y @param {number} z @param {number} yaw @param {number} s @param {number[]} [v] [w, h, lx, lz]
 */
function setMatrix(a, o, x, y, z, yaw, s, v = [1, 1, 0, 0]) {
  const c = Math.cos(yaw) * s * v[0], n = Math.sin(yaw) * s * v[0], sh = s * v[1];
  a[o] = c; a[o + 1] = 0; a[o + 2] = -n; a[o + 3] = 0;
  a[o + 4] = v[2] * sh; a[o + 5] = sh; a[o + 6] = v[3] * sh; a[o + 7] = 0;
  a[o + 8] = n; a[o + 9] = 0; a[o + 10] = c; a[o + 11] = 0;
  a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1;
}

const CELL = 6; // metres: the grid the near-ring picks plants from

/** Does a shadow stand-in cast on this tier? `shadow: true` casts on HIGH only, `'all'` on every tier. @param {PlantOptions['shadow']} shadow @param {'high' | 'low' | 'lite'} tier */
export const castsOn = (shadow, tier) => shadow === 'all' || (shadow === true && tier === 'high');

/**
 * Turns placements and one prototype plant into the kit's result. `geometry` is the one plant (a merged BufferGeometry from natureplantgeo.js); `kind` names the mesh; `amp` is the tip's lean in metres at a gust
 * peak for a plant of scale 1; `push` how far the cat parts it (metres at the tip); `reach` the radius of the cat's push. With `near` (metres) only plants within that distance of the cat are drawn, shrinking away
 * at the edge (a whole field costs the draw of its nearest part); without it every plant is drawn. `keep: 'all'` draws every placement on every tier (a tree with a collider is never invisible; the
 * builder picks its cheap shape). `shadowGeometry` (with `shadow`, see castsOn) is a simple low stand-in that casts for the whole group: one more instanced mesh sharing the plants' own instance matrices,
 * writing no colour and no depth on screen, drawn only into the shadow map. `vary` makes no two alike: each plant, seeded by its place, is up to `w` wider or narrower, `h` taller or lower and leans up to `lean` (metres per metre up).
 * @param {PlantOptions & { kind: string, geometry: THREE.BufferGeometry, amp: number, push?: number, reach?: number, shadowGeometry?: THREE.BufferGeometry | null, vary?: { w: number, h: number, lean: number } }} o @returns {PlantResult}
 */
export function assemble(o) {
  const tier = tierName(o.tier), seed = o.seed ?? 1, still = !!o.reducedMotion, vary = o.vary;
  const group = new THREE.Group();
  group.name = `natureplant:${o.kind}`;
  const trianglesEach = o.geometry.attributes.position.count / 3;
  // LOW keeps about half (deterministic: hash01 of the plant's own place), LITE none; keep: 'all' keeps every one on every tier.
  const keep = o.keep === 'all' ? o.placements : tier === 'lite' ? [] : o.placements.filter((p) => tier === 'high' || hash01(p.x, p.z, seed + 91) < 0.5);
  const shadowGeo = o.shadowGeometry && castsOn(o.shadow, tier) ? o.shadowGeometry : null;
  if (o.shadowGeometry && !shadowGeo) o.shadowGeometry.dispose();
  if (!keep.length) {
    o.geometry.dispose();
    shadowGeo?.dispose();
    return { object: group, update() {}, dispose() { group.clear(); }, stats: { count: 0, trianglesEach, draws: 0, shadowTriangles: 0 } };
  }
  const palette = o.colours && o.colours.length ? o.colours : [0xffffff];
  const near = o.near && o.near > 0 ? (tier === 'low' ? o.near * 0.7 : o.near) : 0;
  const n = keep.length;
  // Every plant's matrix and colour once, grouped by grid cell (so the near-ring is a walk over a few cells).
  const mats = new Float32Array(n * 16), cols = new Float32Array(n * 3);
  const tmp = new THREE.Color();
  /** @type {Map<string, number[]>} */ const cells = new Map();
  for (let i = 0; i < n; i++) {
    const p = keep[i], s = p.scale ?? 1;
    const vh = (k = 0) => (hash01(p.x, p.z, seed + 21 + k) - 0.5) * 2, va = vh(5) * Math.PI, vl = vary ? vary.lean * (0.3 + 0.7 * Math.abs(vh(7))) : 0; // a seeded share in -1..1
    setMatrix(mats, i * 16, p.x, p.y ?? 0, p.z, p.yaw ?? hash01(p.x, p.z, seed) * 6.283, s, vary ? [1 + vh(1) * vary.w, 1 + vh(3) * vary.h, Math.cos(va) * vl, Math.sin(va) * vl] : undefined);
    tmp.setHex(p.colour ?? palette[Math.floor(hash01(p.x, p.z, seed + 5) * palette.length) % palette.length]);
    tmp.offsetHSL((hash01(p.x, p.z, seed + 9) - 0.5) * 0.02, 0, (hash01(p.x, p.z, seed + 13) - 0.5) * 0.08);
    cols[i * 3] = tmp.r; cols[i * 3 + 1] = tmp.g; cols[i * 3 + 2] = tmp.b;
    const key = `${Math.floor(p.x / CELL)},${Math.floor(p.z / CELL)}`;
    const list = cells.get(key);
    if (list) list.push(i); else cells.set(key, [i]);
  }
  const cellList = [...cells.entries()].map(([key, items]) => ({ cx: Number(key.split(',')[0]), cz: Number(key.split(',')[1]), items: Uint32Array.from(items) }));
  // The most plants any near-ring can hold: the biggest count within (near + a cell) of any cell centre.
  let capacity = n;
  if (near) {
    capacity = 1;
    for (const a of cellList) {
      let c = 0;
      for (const b of cellList) if (Math.hypot((a.cx - b.cx) * CELL, (a.cz - b.cz) * CELL) <= near + CELL * 1.5) c += b.items.length;
      if (c > capacity) capacity = c;
    }
    capacity = Math.min(n, capacity);
  }
  const material = plantMaterial({ amp: o.amp, push: o.push ?? 0 });
  const uni = material.userData.plantUniforms;
  if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
  uni.uClearTall.value = /** @type {THREE.Box3} */ (o.geometry.boundingBox).max.y * keep.reduce((m, p) => Math.max(m, p.scale ?? 1), 0) > LOW_PLANT ? 1 : 0; // a low plant keeps off the line (natureplantclear.js)
  const mesh = new THREE.InstancedMesh(o.geometry, material, capacity);
  mesh.name = `natureplant:${o.kind}`;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false; // the instances are rewritten as the cat moves
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
  const im = /** @type {Float32Array} */ (mesh.instanceMatrix.array), ic = /** @type {Float32Array} */ (mesh.instanceColor.array);
  // The shadow stand-in: the same instances (it shares the matrix attribute), a material that writes nothing on screen, castShadow on.
  const proxyMat = shadowGeo ? new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }) : null;
  const proxy = shadowGeo && proxyMat ? new THREE.InstancedMesh(shadowGeo, proxyMat, capacity) : null;
  if (proxy) {
    proxy.name = `natureplant:${o.kind}:shadow`;
    proxy.instanceMatrix = mesh.instanceMatrix;
    proxy.castShadow = true;
    proxy.receiveShadow = false;
    proxy.frustumCulled = false;
    Object.assign(proxy.userData, { noMerge: true, noContactShadow: true, plantShadow: true });
  }
  /** @param {number} src @param {number} dst */
  const copy = (src, dst) => {
    for (let k = 0; k < 16; k++) im[dst * 16 + k] = mats[src * 16 + k];
    for (let k = 0; k < 3; k++) ic[dst * 3 + k] = cols[src * 3 + k];
  };
  const reach = o.reach ?? 0.9;
  let lastT = -1, fx = 0, fz = 0, built = false, bx = 1e9, bz = 1e9;
  /** @type {THREE.Vector3} */ const cat = uni.uCat.value;

  /** @param {number} x @param {number} z */
  const rebuild = (x, z) => {
    let m = 0;
    for (let c = 0; c < cellList.length && m < capacity; c++) {
      const cell = cellList[c];
      if (Math.hypot((cell.cx + 0.5) * CELL - x, (cell.cz + 0.5) * CELL - z) > near + CELL * 0.75) continue;
      for (let j = 0; j < cell.items.length && m < capacity; j++) {
        const i = cell.items[j];
        if (Math.hypot(mats[i * 16 + 12] - x, mats[i * 16 + 14] - z) > near) continue;
        copy(i, m++);
      }
    }
    mesh.count = m;
    if (proxy) proxy.count = m;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor && (mesh.instanceColor.needsUpdate = true);
    bx = x; bz = z; built = true;
  };
  if (!near) {
    for (let i = 0; i < n; i++) copy(i, i);
    mesh.count = n;
  } else {
    mesh.count = 0;
    uni.uNear.value.set(near * 0.6, near);
  }
  if (still) uni.uTime.value = STILL_T;
  group.add(mesh);
  if (proxy) { proxy.count = mesh.count; group.add(proxy); }

  /** The walk's time (seconds) and the cat's spot. Reduced motion changes nothing. Allocates nothing. @param {number} t @param {CatSpot} [spot] */
  function update(t, spot) {
    if (!spot) { if (!still) uni.uTime.value = t; return; }
    const first = lastT < 0, dt = first ? 1 : Math.min(0.25, Math.max(0, t - lastT));
    lastT = t;
    if (first || Math.abs(spot.x - fx) + Math.abs(spot.z - fz) > 4) { fx = spot.x; fz = spot.z; } else { const k = 1 - Math.exp(-dt * 7); fx += (spot.x - fx) * k; fz += (spot.z - fz) * k; }
    cat.x = fx; cat.y = fz;
    uni.uFocus.value.set(spot.x, spot.z);
    if (near && (!built || Math.hypot(spot.x - bx, spot.z - bz) > 1.5)) rebuild(spot.x, spot.z);
    if (still) { cat.z = 0; return; }
    cat.z = reach;
    uni.uTime.value = t;
  }
  function dispose() {
    group.remove(mesh);
    mesh.geometry.dispose();
    material.dispose();
    mesh.dispose();
    if (proxy) { group.remove(proxy); proxy.geometry.dispose(); proxyMat?.dispose(); }
  }
  return { object: group, update, dispose, stats: { count: n, trianglesEach, draws: proxy ? 2 : 1, shadowTriangles: shadowGeo ? shadowGeo.attributes.position.count / 3 : 0 } };
}
