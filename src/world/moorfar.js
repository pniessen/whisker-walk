// THE MOOR: THE FAR VIEW AND THE AIR (a beauty pass). Beyond the horizon hills the real moor goes on: three long, soft ridges of upland (the Dartmoor and North York kind: rounded heather swells, a grey tor or two on
// the crest), each paler and bluer than the one in front, every one fading at its foot into the same haze the ground fades into, so the layers read as distance. The ring's colour follows the Moor's own
// design (design doc "bigger areas: the Moor"): heather mauve to the north, grey rock to the east (the Gorge), the Woods' soft green to the south, the Pines' dark blue-green to the west. Low on the crest
// toward the lake's island so the island keeps its sky. Cloud shadows (soft, slow, the wind's way, like the ones on the ground in moorshade.js) slide over the upper slopes. Look only: ONE merged non-casting
// mesh, no collider, no light, no texture, no words; every piece lies more than 130 m from the middle of the 100 m walk, so none sits on a path, a job spot or a story point. Seeded by hash01 only.
// Reduced motion holds one pleasant frame. LOW draws half the segments and no moving shade, LITE (rung 5 or more) none of it. The dusk look tints it with the ground (userData.duskTint).
// Part of the Moor's own lazy chunk (moor.js calls addFarView); nothing here runs at start-up and no geometry is built when the file is imported.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { withLocalUuids } from './localuuids.js';

/** @typedef {string | { name?: string, rung?: number } | undefined | null} Quality */

/** The three ridges, nearest first: ring radius (m, from the middle of the walk), crest range above the ground (m), how far toward the haze each is painted, and its seed. */
export const RIDGES = Object.freeze([
  Object.freeze({ r: 135, lo: 9, hi: 16, haze: 0.12, seed: 51 }),
  Object.freeze({ r: 170, lo: 13, hi: 22, haze: 0.26, seed: 53 }),
  Object.freeze({ r: 205, lo: 17, hi: 29, haze: 0.4, seed: 59 }),
]);
export const SEGS = 72; // 5 degrees a step round the ring, on the high tier
export const BASE_DROP = 14; // each ridge's foot is sunk this far below the ground
export const STILL_T = 40; // the held moment under reduced motion (seconds on the shade's clock)
export const SHADE = Object.freeze({ drift: [1.6, 0.9], dark: 0.8, lit: 1.05 }); // metres a second, along the wind the clouds blow; the shadow's and the sunlit patch's factors
const TAU = Math.PI * 2;
/** The ring's four tints by compass: [angle from north (-z), colour]. Heather mauve, Gorge grey, Woods green, Pines blue-green. */
const TINTS = Object.freeze([[0, 0x8d6ca3], [Math.PI / 2, 0x82868e], [Math.PI, 0x68a07a], [Math.PI * 1.5, 0x52808c]]);
/** Where the lake's island lies seen from the middle (moor.js: the Woods' island at (-72, -72) is (-72, 28) here), as an angle from north: its sky is kept clear. */
export const ISLAND_AT = Math.atan2(-72, -28) + TAU;

/** How much of the far view a tier gets: 'high', 'low' (half the segments, no moving shade) or 'lite' (none). `quality` is a name or a tier object. */
export function farLevel(/** @type {Quality} */ quality) {
  const q = typeof quality === 'object' && quality ? quality : { name: quality ?? 'high' };
  const rung = q.rung ?? (q.name === 'low' ? 3 : q.name === 'lite' ? 5 : 0);
  return rung >= 5 ? 'lite' : rung >= 3 || q.name === 'low' ? 'low' : 'high';
}

/** A ridge's ring point at an angle (0 = north, -z): x east, z south. */
export const ringAt = (/** @type {{ r: number }} */ h, /** @type {number} */ a) => ({ x: Math.sin(a) * h.r, z: -Math.cos(a) * h.r });

/** The crest's height (m, above the ground) of one ridge at an angle: broad rounded swells, never the same twice, and dipping where the island stands so it keeps its sky. No quick spikes. */
export function crestAt(/** @type {typeof RIDGES[number]} */ h, /** @type {number} */ a) {
  const p = [1, 2, 3, 4, 5].map((k) => hash01(h.seed, k, 5) * TAU);
  const w = 0.5 + 0.5 * (0.32 * Math.sin(a * 2 + p[0]) + 0.26 * Math.sin(a * 3 + p[1]) + 0.2 * Math.sin(a * 5 + p[2]) + 0.14 * Math.sin(a * 8 + p[3]) + 0.08 * Math.sin(a * 13 + p[4]));
  const d = Math.abs(((a - ISLAND_AT + Math.PI * 3) % TAU) - Math.PI); // radians from the island's bearing
  const dip = 1 - 0.38 * Math.max(0, 1 - d / 0.3); // a little over a third lower right behind the island, back to full at 17 degrees
  return (h.lo + (h.hi - h.lo) * Math.min(1, Math.max(0, w))) * dip;
}

const _t = new THREE.Color();
/** The ring's tint at an angle: the four compass tints blended smoothly. */
function tintAt(/** @type {number} */ a, /** @type {THREE.Color} */ out) {
  let sum = 0;
  out.setRGB(0, 0, 0);
  for (const [t, hex] of TINTS) {
    const w = Math.pow(Math.max(0, Math.cos(a - Number(t))), 2) + 0.02;
    _t.setHex(Number(hex));
    out.r += _t.r * w; out.g += _t.g * w; out.b += _t.b * w;
    sum += w;
  }
  return out.multiplyScalar(1 / sum);
}

/** Smooth value noise in the angle: soft patches of darker and lighter heather, bracken and scree, a few degrees wide. */
const patchAt = (/** @type {number} */ seed, /** @type {number} */ a, /** @type {number} */ per) => {
  const u = (a / TAU) * per, i = Math.floor(u), f = u - i, s = f * f * (3 - 2 * f);
  return hash01(i % per, seed, 7) * (1 - s) + hash01((i + 1) % per, seed, 7) * s;
};

const _a = new THREE.Color(), _b = new THREE.Color(), _c = new THREE.Color(), _haze = new THREE.Color(), _warm = new THREE.Color(0xfff0d8), _bloom = new THREE.Color(0xa4789e), _dark = new THREE.Color(0x5f6a62);

/** The ridges as one geometry (vertex colours): per ring a crest row, a mid row (heather slope, a little darker and hazier) and a foot row sunk in the haze. `steps` is the segments round the ring. */
export function ridgeGeometry(/** @type {readonly typeof RIDGES[number][]} */ ridges, /** @type {number} */ steps, /** @type {number} */ hazeHex) {
  _haze.setHex(hazeHex);
  /** @type {number[]} */ const pos = [], col = [], idx = [];
  for (const h of ridges) {
    const first = pos.length / 3;
    for (let i = 0; i <= steps; i++) {
      const a = ((i % steps) / steps) * TAU, { x, z } = ringAt(h, a), crest = crestAt(h, a);
      const p = patchAt(h.seed, a, 14), q = patchAt(h.seed + 9, a, 40);
      tintAt(a, _a).multiplyScalar(0.97 + p * 0.24).lerp(_dark, q > 0.7 ? 0.22 : 0); // lighter and darker swells, a darker scrub stripe here and there
      _a.lerp(_warm, 0.1 * Math.max(0, Math.cos(a - 5.6))); // the low sun's warm side (north-west)
      _a.lerp(_haze, h.haze); // distance: the further ridge is more haze than hill
      _b.copy(tintAt(a, _c)).lerp(_bloom, 0.12 + 0.22 * q).multiplyScalar(0.96).lerp(_haze, h.haze); // the shoulder: heather bloom in the swells, a little darker than the crest
      _c.copy(_b).lerp(_haze, 0.5); // the low slope: the valley haze closes in
      pos.push(x, crest, z, x, crest * 0.62, z, x, crest * 0.24, z, x, -BASE_DROP, z);
      col.push(_a.r, _a.g, _a.b, _b.r, _b.g, _b.b, _c.r, _c.g, _c.b, _haze.r, _haze.g, _haze.b);
    }
    for (let i = 0; i < steps; i++) {
      const c = first + i * 4, n = c + 4;
      for (let r = 0; r < 3; r++) idx.push(c + r, n + r, c + r + 1, n + r, n + r + 1, c + r + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

const SHADE_GLSL = `
uniform float uFarT;
varying vec3 vFarW;
float farField(vec2 p, float t) {
  vec2 q = p - vec2(${SHADE.drift[0].toFixed(2)}, ${SHADE.drift[1].toFixed(2)}) * t;
  float a = sin(q.x * 0.045 + sin(q.y * 0.03) * 1.6) * sin(q.y * 0.04 - q.x * 0.02 + 1.3);
  float b = sin(q.x * 0.09 + 2.0) * sin(q.y * 0.08 - 0.7);
  return a * 0.75 + b * 0.25;
}
vec3 farShade(vec3 w, float t) {
  float c = smoothstep(-0.1, 0.3, farField(w.xz, t));
  float k = smoothstep(1.0, 9.0, w.y); // none at the foot, where the haze must match the sky
  return vec3(mix(1.0, mix(${SHADE.lit.toFixed(2)}, ${SHADE.dark.toFixed(2)}, c), k));
}`;

/** Lets the ridge material take the cloud shadows: its colour times a soft moving pattern of its own world position, felt on the upper slopes only. No extra mesh, no texture. */
export function takeFarShade(/** @type {THREE.Material} */ mat, /** @type {{ value: number }} */ clock) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uFarT = clock;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFarW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFarW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>${SHADE_GLSL}`).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= farShade(vFarW, uFarT);');
  };
  mat.customProgramCacheKey = () => 'moor-far-shade';
  mat.needsUpdate = true;
}

/**
 * Adds the far ridges to the scene (one mesh, 'moor:far-ridges') and hangs the shade's clock on the lake's update. Returns what was made, for the tests and the pictures.
 * @param {THREE.Scene} scene
 * @param {{ update(dt?: number): void } | undefined} clock a createWater handle (the area's other water clock), or nothing
 * @param {{ quality?: Quality, reducedMotion?: boolean }} [opts]
 */
function farViewIn(scene, clock, { quality = 'high', reducedMotion = false } = {}) {
  const level = farLevel(quality);
  const state = { level, ridges: 0, triangles: 0, mesh: /** @type {THREE.Mesh | null} */ (null), t: STILL_T };
  if (level === 'lite') return state;
  const haze = scene.userData?.daySky?.horizon ?? scene.fog?.color?.getHex() ?? 0xe4e6d8;
  const geo = ridgeGeometry(RIDGES, level === 'low' ? SEGS / 2 : SEGS, haze);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'moor:far-ridges';
  mesh.frustumCulled = false; // a ring round the whole walk
  mesh.castShadow = false; mesh.receiveShadow = false;
  Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true, duskTint: true });
  scene.add(mesh);
  state.mesh = mesh; state.ridges = RIDGES.length; state.triangles = (geo.index?.count ?? 0) / 3;
  if (level === 'high') {
    const shade = { value: STILL_T };
    takeFarShade(mat, shade);
    if (!reducedMotion && clock) {
      const update = clock.update.bind(clock);
      let elapsed = 0;
      clock.update = (dt = 0) => { update(dt); elapsed += Math.min(dt, 0.1); shade.value = STILL_T + elapsed; state.t = shade.value; };
    }
  }
  return state;
}

/** The far view, built under local uuids so the build's Math.random draw count does not move (test/waterlooks.test.js). Same arguments as farViewIn. */
export const addFarView = (/** @type {Parameters<typeof farViewIn>[0]} */ scene, /** @type {Parameters<typeof farViewIn>[1]} */ clock, /** @type {Parameters<typeof farViewIn>[2]} */ opts) => withLocalUuids('moor-far', () => farViewIn(scene, clock, opts));
