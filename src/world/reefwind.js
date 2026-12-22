// =============================================================================
// THE REEF: WIND AND MOTION (the current). The sea moves everything that already stands in it, each by as much as the thing it sits on:
//   * ONE mesh, 'reef:wind' (a child of 'reef:decor', so it is one draw call), holding
//       - the sea fans (taken out of the still decor, same triangles): the foot is fixed, the rim leans down-current by up to a hand's width and comes back;
//       - the ring buoy on the ladder (taken out of the still arch, same triangles): it swings from its hanging point, the lower the further, so it stays one closed ring;
//       - a few drifting scraps of kelp, 14 cm, leaf-shaped, unlit (never black from below), carried by the current and turning slowly. They fade in and out at the edge
//         of a ring round her, so none pops; they float 0.5 to 2 m over the sand; reduced motion hides them (nothing hangs in mid-air).
//   * ONE GUST (reefGust): a front that travels through the whole Reef every fourteen seconds. The kelp and tufts (reefparts.js) and the fans lean into it together,
//     so the garden visibly breathes with the current. Time is the kelp's own uniform (the life advances it, 0 under reduced motion: still, the fans and kelp in their rest lean).
// Everything is a pure function of the clock and the seeded numbers below: no random draw, no clock read, nothing per frame but one uniform.
// LOW draws half the scraps; LITE and the bare rung none (the fans and the buoy always). No collider, light, perch, job spot or hint is touched.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hash01 } from './reefhash.js';
import { litMaterial } from '../render/materials.js';
import * as P from './reefplan.js';

const SALT = 0x77696e64;
export const WIND = Object.freeze({ dir: Object.freeze([0.878, 0.479]), fan: 0.3, buoy: 0.13, rest: 0.35, gust: 1.3, kelpGust: 1.0, leaves: 12, leaf: 0.14, ring: 9, low: 6 });
/** Kinds in the `aW` attribute (kind, weight, seed, seed): a fan, the buoy, a drifting scrap. */
export const KIND = Object.freeze({ fan: 0, buoy: 1, leaf: 2 });

/** The slow gust, a function of where and when (GLSL, shared by the kelp and by this mesh): 0 most of the time, up to 1 as a front passes; 0 while the clock is 0 (reduced motion). */
export const GUST_FN = `float reefGust(vec2 p, float t) {
  float g = sin(t * 0.45 - dot(p, vec2(0.12, 0.07)));
  return smoothstep(0.2, 0.95, g) * (0.75 + 0.25 * sin(t * 0.13 + dot(p, vec2(0.03, 0.05)))) * smoothstep(0.0, 0.5, t);
}`;

/** Give every vertex of `geo` an `aW` (kind, weight, seed, seed): `weight(x, y, z)` reads the vertex as it is now. */
export function setW(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ kind, /** @type {(x: number, y: number, z: number) => number} */ weight, s1 = 0, s2 = 0) {
  const p = geo.attributes.position; const a = new Float32Array(p.count * 4);
  for (let v = 0; v < p.count; v++) a.set([kind, weight(p.getX(v), p.getY(v), p.getZ(v)), s1, s2], v * 4);
  geo.setAttribute('aW', new THREE.BufferAttribute(a, 4));
  return geo;
}
/** A sea fan drawn about its foot (the origin), before it is set on the sand: the further from the foot, the further it leans (r squared over its size, so the rim moves by about `size`). */
export const swayFan = (/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ size) => setW(geo, KIND.fan, (x, y) => (x * x + y * y) / size);
/** The ring buoy, already in place: it hangs from `top`, and moves in proportion to how far below that point it is. */
export const hangBuoy = (/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ top) => setW(geo, KIND.buoy, (_x, y) => Math.max(0, top - y));

/** One kelp scrap: a leaf with a midrib, 14 cm long, four triangles, olive-green to brown, centred on the origin (the shader carries it). */
function leafGeometry(/** @type {number} */ i) {
  const L = WIND.leaf; const w = L * 0.3;
  const A = [0, 0, L * 0.52]; const M = [0, -L * 0.04, 0]; const B = [0, 0, -L * 0.48]; const R = [w, L * 0.05, L * 0.06]; const Lf = [-w, L * 0.05, L * 0.06];
  const pos = new Float32Array([...A, ...R, ...M, ...M, ...R, ...B, ...A, ...M, ...Lf, ...M, ...B, ...Lf]);
  const tones = [[0.2, 0.26, 0.07], [0.13, 0.24, 0.08], [0.28, 0.2, 0.06], [0.1, 0.2, 0.09]];
  const c = tones[i % tones.length]; const col = new Float32Array(36);
  for (let v = 0; v < 12; v++) { const k = v % 3 === 0 && v < 6 ? 1.15 : 1; col.set([c[0] * k, c[1] * k, c[2] * k], v * 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(24), 2));
  return setW(g, KIND.leaf, () => 0, hash01(i, SALT), hash01(i, SALT + 1));
}
export const leafGeometries = () => Array.from({ length: WIND.leaves }, (_, i) => leafGeometry(i));

const f = (/** @type {number} */ n) => n.toFixed(3);
const SAND = `float reefSand(vec2 p) {
  float n = 0.55 * sin(p.x * 0.12 + 0.8) * cos(p.y * 0.1 + 0.3) + 0.3 * sin(p.x * 0.27 - p.y * 0.21 + 2.0) + 0.15 * sin(p.y * 0.45 + p.x * 0.2);
  float open = smoothstep(0.0, 1.0, (length(p - vec2(${f(P.REEF_SPAWN.x)}, ${f(P.REEF_SPAWN.z)})) - 4.0) / 8.0);
  float y = ${f(P.DUNE_MAX)} * 0.5 * (1.0 + n) * open;
  float dx = max(max(${f(P.REEF_BOUNDS.minX)} - p.x, 0.0), p.x - ${f(P.REEF_BOUNDS.maxX)}); float dz = max(max(${f(P.REEF_BOUNDS.minZ)} - p.y, 0.0), p.y - ${f(P.REEF_BOUNDS.maxZ)});
  return y + 2.4 * smoothstep(0.0, 1.0, length(vec2(dx, dz)) / 16.0);
}`;

// The vertex work: a fan or the buoy leans down-current (the foot or the hanging point fixed); a scrap is carried round her and turns.
const VERTEX = `
  float kd = aW.x; vLeaf = step(1.5, kd);
  vec2 wdir = vec2(${f(WIND.dir[0])}, ${f(WIND.dir[1])});
  if (kd < 1.5) {
    vec2 pp = position.xz;
    float k = ${f(WIND.rest)} + 0.8 * sin(uReefT * 0.9 + dot(pp, vec2(0.7, 0.5))) + 0.9 * sin(uReefT * 1.35 - dot(pp, vec2(0.22, 0.12))) + ${f(WIND.gust)} * reefGust(pp, uReefT);
    transformed.xz += wdir * aW.y * (kd < 0.5 ? ${f(WIND.fan)} : ${f(WIND.buoy)}) * k;
  } else {
    float R = ${f(WIND.ring)}; float T = uReefT;
    float h1 = aW.z; float h2 = aW.w;
    vec2 rel = mod(wdir * T * (0.5 + 0.35 * h1) + vec2(h1, h2) * 2.0 * R - uCat.xz + R, 2.0 * R) - R; // a ring of the current's own drift, fixed in the world, round her
    vec2 wp = uCat.xz + rel + vec2(-wdir.y, wdir.x) * 0.6 * sin(T * 0.7 + h2 * 6.28);
    float yy = reefSand(wp) + 0.5 + 1.5 * fract(h1 * 7.3 + h2 * 3.1) + 0.2 * sin(T * 0.9 + h1 * 9.0);
    float e = (1.0 - smoothstep(0.62 * R, 0.95 * R, max(abs(rel.x), abs(rel.y)))) * step(0.0001, T); // fades at the ring's edge; none while the clock is still
    float yaw = T * (0.4 + 0.5 * h1) + h2 * 6.28; float tilt = 0.8 * sin(T * 0.8 + h1 * 6.28);
    vec3 lp = position * e;
    lp = vec3(lp.x * cos(yaw) + lp.z * sin(yaw), lp.y, -lp.x * sin(yaw) + lp.z * cos(yaw));
    lp = vec3(lp.x, lp.y * cos(tilt) - lp.z * sin(tilt), lp.y * sin(tilt) + lp.z * cos(tilt));
    transformed = vec3(wp.x, yy, wp.y) + lp;
  }`;

/**
 * The one mesh. `fansA` and `fansB` are the first and second half of the fans (already weighted and set on the sand), `buoy` the buoy's pieces. Draw order: the first
 * fans, the buoy, half the scraps, the second fans, the other scraps, so a low rung draws the first part and the lite rung stops after the buoy (userData.drawTo).
 */
export function drawWind(/** @type {THREE.BufferGeometry[]} */ fansA, /** @type {THREE.BufferGeometry[]} */ fansB, /** @type {THREE.BufferGeometry[]} */ buoy, /** @type {{ value: number, uCat?: { value: THREE.Vector3 } }} */ time) {
  const leaves = leafGeometries(); const half = WIND.low;
  const parts = [...fansA, ...buoy, ...leaves.slice(0, half), ...fansB, ...leaves.slice(half)];
  const count = (/** @type {THREE.BufferGeometry[]} */ l) => l.reduce((n, g) => n + g.attributes.position.count, 0);
  const geo = /** @type {THREE.BufferGeometry} */ (mergeGeometries(parts));
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.75, side: THREE.DoubleSide });
  const cat = (time.uCat ??= { value: new THREE.Vector3(999, 0, 999) });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uReefT = time; sh.uniforms.uCat = cat;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uReefT;\nuniform vec3 uCat;\nattribute vec4 aW;\nvarying float vLeaf;\n${GUST_FN}\n${SAND}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>${VERTEX}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vLeaf;')
      .replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, diffuseColor.rgb * 0.95, vLeaf);\n#include <opaque_fragment>'); // a scrap is drawn unlit
  };
  mat.customProgramCacheKey = () => 'reef-wind';
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'reef:wind';
  mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false; // (the scraps move all round her)
  const aTo = count(fansA) + count(buoy); const lowTo = aTo + count(leaves.slice(0, half));
  Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true, lowTo, liteTo: aTo, total: geo.attributes.position.count });
  return mesh;
}

/** The lower rungs: 'low' draws the first part (half the scraps and the first fans), 'lite' and 'bare' stop after the buoy (no scraps). */
export function tuneWind(/** @type {THREE.Object3D} */ scene, /** @type {string} */ rung, lowTier = false) {
  const m = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('reef:wind'));
  if (!m) return;
  const u = m.userData;
  if (rung === 'lite') m.geometry.setDrawRange(0, u.liteTo);
  else if (rung === 'low' || lowTier) m.geometry.setDrawRange(0, u.lowTo);
}
