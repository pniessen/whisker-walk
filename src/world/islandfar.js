// THE ISLAND: THE FAR VIEW AND THE AIR (a beauty pass). From the island in the Pines' lake the near hills (builder.horizonBand, 56 to 116 m) were one flat lilac wall under an empty sky. Beyond them now stand three soft
// ridges of the same lake country (dark conifer slopes to the north and west, the Moor's heather to the east, the River's green to the south: the tints the near hills already carry), each paler and bluer than the one in
// front and every foot faded into the horizon haze (the colours are painted in: the game's fog ends at 130 m and would wipe them to one cream). A few round, flat-bottomed clouds ride above, and their shadows (soft cool
// patches and brighter lit ones, the same average as the open sky) drift over the island's grass. Look only: TWO merged non-casting meshes (the ridges, the clouds), no collider, no light, no texture, no words; every
// ridge lies at least 95 m beyond the walk's edge (50 m), so none sits on a path, a job spot or a story point, and the ridge toward the island's own big tree (the south-east) is kept low so the landmark keeps its sky.
// The shadows are no mesh: the ground's own material takes one soft moving brightness pattern. Seeded by hash01 only. Reduced motion holds one pleasant frame. LOW keeps the middle ridge and half the clouds, LITE
// (bare, rung 7 or more) none of it. At dusk and in rain the ridges follow the fog's brightness, so they never glow. Part of the lazy Pines build (island.js calls addIslandFar); nothing here runs at start-up.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | string | null | undefined} Tier */

/** The three ridges, nearest first: ring radius (m), crest range above the ground (m), how far toward the haze each is painted, and its seed. */
export const RIDGES = Object.freeze([
  Object.freeze({ r: 170, lo: 10, hi: 17, haze: 0.14, seed: 61 }),
  Object.freeze({ r: 215, lo: 13, hi: 22, haze: 0.34, seed: 67 }),
  Object.freeze({ r: 260, lo: 16, hi: 27, haze: 0.54, seed: 71 }),
]);
export const SEGS = 64; // 5.6 degrees a step round the ring
export const BASE_DROP = 14; // each ridge's foot is sunk this far below the ground
export const STILL_T = 25; // the held moment under reduced motion
export const HAZE = 0xc8d0c4; // the Pines' sky horizon (pines.js applySky): the colour every foot fades into
const SHADE = Object.freeze({ drift: [1.2, -0.7], cool: [0.96, 0.965, 0.98], lit: [1.02, 1.016, 1.006] }); // metres a second; the shadow's and the sunlit patch's colour factors (a third cool, and only a few percent: the average of a view stays within 2 percent of the open sky)
const SUN = Object.freeze({ x: -36, z: -24 }); // the walk's sun (render/rig.js): ridges toward it catch a warmer rim
const SIDES = Object.freeze([0x4a6a58, 0x9a8a9c, 0x7f9a66, 0x5a6a52]); // north, east, south, west: the near hills' own tints (pines.js PINES_HORIZON), here the far country's
const TAU = Math.PI * 2;

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. A plain 'low' string is the low tier. */
export function farLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (typeof tier === 'string') return tier === 'low' ? 'low' : 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** The ridges the level draws: all three on high, the middle one on low, none on lite. */
export const ridgesFor = (/** @type {string} */ level) => (level === 'lite' ? [] : level === 'low' ? RIDGES.filter((_, i) => i === 1) : [...RIDGES]);

/** A ridge's ring point at an angle (0 = north, -z; a quarter turn is east): x east, z south, the ring centred on the Pines' middle. */
export const ringAt = (/** @type {{ r: number }} */ h, /** @type {number} */ a) => ({ x: Math.sin(a) * h.r, z: -Math.cos(a) * h.r });

const SE = 2.4; // the bearing of the island's big tree from the bridge landing and the shore (south-east)

/** The crest's height (m, above the ground) of one ridge at an angle: a slow swell and two quicker ones, never the same twice, and lowered toward the south-east so the Old Ash keeps its sky. */
export function crestAt(/** @type {typeof RIDGES[number]} */ h, /** @type {number} */ a) {
  const p1 = hash01(h.seed, 1, 5) * TAU, p2 = hash01(h.seed, 2, 5) * TAU, p3 = hash01(h.seed, 3, 5) * TAU;
  const w = 0.5 + 0.5 * (0.6 * Math.sin(a * 2 + p1) + 0.28 * Math.sin(a * 5 + p2) + 0.12 * Math.sin(a * 9 + p3)); // soft: no quick spikes
  const d = Math.atan2(Math.sin(a - SE), Math.cos(a - SE)); // signed angle from the south-east
  const keep = 1 - 0.5 * Math.exp(-(d * d) / 0.32);
  return (h.lo + (h.hi - h.lo) * Math.min(1, Math.max(0, w))) * keep;
}

const _a = new THREE.Color(), _b = new THREE.Color(), _c = new THREE.Color(), _d = new THREE.Color(), _haze = new THREE.Color(), _warm = new THREE.Color(), _blue = new THREE.Color(), _t = new THREE.Color();
const SIDE_COLORS = SIDES.map((x) => new THREE.Color(x));

/** The far country's own colour at an angle: the four sides' tints, blended smoothly round the ring and cooled toward blue. */
function countryAt(/** @type {number} */ a, /** @type {THREE.Color} */ out) {
  out.setRGB(0, 0, 0);
  let sum = 0;
  for (let k = 0; k < 4; k++) {
    const w = Math.max(0, Math.cos(a - (k * TAU) / 4)) ** 2;
    out.r += SIDE_COLORS[k].r * w; out.g += SIDE_COLORS[k].g * w; out.b += SIDE_COLORS[k].b * w; sum += w;
  }
  out.multiplyScalar(1 / sum);
  return out.lerp(_blue.setHex(0x8199b6), 0.45);
}

/** The ridges as one geometry (vertex colours): per ring a crest row (the lit, paler scrub), an upper row (a third down), a lower row (darker conifer slope, then the haze) and a foot row sunk in the haze. */
export function ridgeGeometry(/** @type {readonly typeof RIDGES[number][]} */ ridges, /** @type {number} */ horizon = HAZE) {
  _haze.setHex(horizon);
  _warm.setHex(0xfff0d8);
  /** @type {number[]} */ const pos = [], col = [], idx = [];
  for (const h of ridges) {
    const first = pos.length / 3;
    for (let i = 0; i <= SEGS; i++) {
      const a = (i % SEGS / SEGS) * TAU, { x, z } = ringAt(h, a), crest = crestAt(h, a);
      const patch = 0.95 + hash01(h.seed, Math.floor(i / 2), 7) * 0.1; // soft patches of darker and lighter cover, two steps wide
      const sunward = Math.max(0, (x * SUN.x + z * SUN.z) / (Math.hypot(x, z) * Math.hypot(SUN.x, SUN.z)));
      countryAt(a, _t);
      _a.copy(_t).multiplyScalar(patch * 1.12).lerp(_haze, h.haze).lerp(_warm, sunward * 0.16); // the crest: the paler top, hazed, then the low sun's rim
      _b.copy(_t).multiplyScalar(patch * 0.98).lerp(_haze, h.haze + 0.2); // the upper slope
      _c.copy(_t).multiplyScalar(patch * 0.82).lerp(_haze, h.haze * 0.6 + 0.5); // the lower slope: conifer, a little darker, the haze coming in
      _d.copy(_haze); // the foot is the haze itself
      pos.push(x, crest, z, x, crest * 0.68, z, x, crest * 0.28, z, x, -BASE_DROP, z);
      col.push(_a.r, _a.g, _a.b, _b.r, _b.g, _b.b, _c.r, _c.g, _c.b, _d.r, _d.g, _d.b);
    }
    for (let i = 0; i < SEGS; i++) {
      const c = first + i * 4, n = c + 4;
      for (let k = 0; k < 3; k++) idx.push(c + k, n + k, c + k + 1, n + k, n + k + 1, c + k + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

/** The clouds, as plain numbers: where each rides (angle round the ring, ring radius, height) and the puffs it is made of (offset along it, size). */
export function cloudPlan(/** @type {string} */ level) {
  if (level === 'lite') return [];
  const out = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.5 + hash01(i, 3, 81) * 0.7, r = 225 + (i % 2) * 14;
    const { x, z } = ringAt({ r }, a);
    const len = 40 + hash01(i, 7, 83) * 24;
    const puffs = [-0.5, -0.17, 0.17, 0.5].map((u, k) => ({ u: u * len, s: [8, 12.5, 14, 9][k] * (0.85 + hash01(i, k, 85) * 0.3) }));
    out.push({ a, r, x, z, y: 17 + hash01(i, 6, 82) * 9, puffs });
  }
  return level === 'low' ? out.filter((_, i) => i % 2 === 0) : out;
}

/** The clouds as one geometry (vertex colours): each a row of round domes sharing one flat, soft blue-grey base, bright and a little warm on top. */
export function cloudGeometry(/** @type {ReturnType<typeof cloudPlan>} */ plan) {
  /** @type {number[]} */ const pos = [], col = [];
  const top = new THREE.Color(0xfffdf4), under = new THREE.Color(0x9fb0be);
  for (const c of plan) {
    const cos = Math.cos(c.a), sin = Math.sin(c.a);
    for (const p of c.puffs) {
      const g = new THREE.SphereGeometry(1, 10, 4, 0, TAU, 0, Math.PI / 2).toNonIndexed(), q = g.attributes.position;
      for (let i = 0; i < q.count; i++) {
        const lx = q.getX(i) * p.s * 1.35, ly = q.getY(i) * p.s * 0.95, lz = q.getZ(i) * p.s * 0.9; // wide and round, a flat underside
        const t = Math.min(1, ly / (0.95 * p.s));
        _a.copy(under).lerp(top, Math.min(1, t * 1.15));
        const ox = lx + p.u; // along the ring's tangent (cos a, sin a)
        pos.push(c.x + ox * cos + lz * sin, c.y + ly, c.z + ox * sin - lz * cos);
        col.push(_a.r, _a.g, _a.b);
      }
      g.dispose();
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}

const SHADE_GLSL = `
uniform float uCloudT;
varying vec2 vCloudXZ;
float cloudField(vec2 p, float t) {
  vec2 q = p - vec2(${SHADE.drift[0].toFixed(2)}, ${SHADE.drift[1].toFixed(2)}) * t;
  float a = sin(q.x * 0.15 + sin(q.y * 0.1) * 1.7) * sin(q.y * 0.13 - q.x * 0.05 + 1.3);
  float b = sin(q.x * 0.29 + 2.0) * sin(q.y * 0.25 - 0.7);
  return a * 0.75 + b * 0.25;
}
vec3 cloudShade(vec2 p, float t) {
  float c = smoothstep(0.05, 0.32, cloudField(p, t));
  return mix(vec3(${SHADE.lit.join(', ')}), vec3(${SHADE.cool.join(', ')}), c);
}`;

/** Lets one lit material take the cloud shadows: its colour is multiplied by a soft moving pattern of the ground's own (x, z). No extra mesh, no texture. Chains any earlier shader edit. */
export function takeCloudShade(/** @type {THREE.Material} */ mat, /** @type {{ value: number }} */ clock) {
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey;
  mat.onBeforeCompile = (sh, r) => {
    prev?.call(mat, sh, r);
    sh.uniforms.uCloudT = clock;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCloudXZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCloudXZ = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>${SHADE_GLSL}`).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= cloudShade(vCloudXZ, uCloudT);');
  };
  mat.customProgramCacheKey = () => `${prevKey ? prevKey.call(mat) : ''}|island-cloudshade`;
  mat.needsUpdate = true;
}

const luma = (/** @type {THREE.Color} */ c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;

/** Adds the far view to the Pines' scene: the ridges and clouds, and the shadows onto the ground. Returns what was drawn (for the tests); the scene owns the meshes. */
export function addIslandFar(/** @type {THREE.Scene} */ scene, /** @type {{ tier?: Tier, still?: boolean }} */ ctx = {}) {
  const level = farLevel(ctx.tier), still = !!ctx.still;
  const clock = { value: STILL_T };
  const state = { level, ridges: 0, clouds: 0, triangles: 0, meshes: /** @type {THREE.Mesh[]} */ ([]), clock };
  if (level === 'lite') return state;
  const horizon = scene.userData?.daySky?.horizon ?? HAZE;
  const ridges = ridgesFor(level), plan = cloudPlan(level);
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
  const base = luma(new THREE.Color(horizon));
  const mk = (/** @type {string} */ name, /** @type {THREE.BufferGeometry} */ geo) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
    m.name = name;
    m.frustumCulled = false; // a ring round the whole walk
    m.castShadow = false; m.receiveShadow = false;
    Object.assign(m.userData, { noCast: true, noContactShadow: true, noMerge: true });
    scene.add(m);
    state.meshes.push(m);
    state.triangles += (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
    return m;
  };
  const dim = (/** @type {THREE.MeshBasicMaterial} */ mat) => { // follow the fog's brightness (dusk, rain): never brighter than the day
    const f = scene.fog;
    const k = f ? Math.min(1, Math.max(0.2, luma(f.color) / base)) : 1;
    mat.color.setRGB(k, k, k);
  };
  const far = mk('island:far-ridges', ridgeGeometry(ridges, horizon));
  far.onBeforeRender = () => dim(/** @type {THREE.MeshBasicMaterial} */ (far.material));
  const sky = mk('island:far-clouds', cloudGeometry(plan));
  sky.onBeforeRender = () => {
    dim(/** @type {THREE.MeshBasicMaterial} */ (sky.material));
    if (still) return;
    clock.value = STILL_T + (performance.now() - t0) / 1000;
    sky.rotation.y = (clock.value - STILL_T) * 0.0025; // the clouds drift slowly round the ring
  };
  state.ridges = ridges.length; state.clouds = plan.length;
  /** @type {Set<THREE.Material>} */ const shaded = new Set();
  scene.traverse((o) => {
    const m = /** @type {THREE.Mesh} */ (o);
    if (!m.isMesh || state.meshes.includes(m) || Array.isArray(m.material) || m.userData.ground !== true) return;
    if (!shaded.has(m.material)) { shaded.add(m.material); takeCloudShade(m.material, clock); }
  });
  return state;
}
