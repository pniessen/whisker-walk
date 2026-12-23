// LAVENDER VALLEY: THE FAR VIEW AND THE AIR (a beauty pass). Beyond the valley's own low horizon hills stand three soft ridges of the dry hill country (the Luberon kind: pale limestone, scrub oak and wild lavender),
// each paler and bluer than the one in front, every one faded into the warm haze at its foot (the colours are painted in: the game's fog is too short to reach them); the nearest carries a few pale lavender
// terraces and dark cypress ticks on its flank. The north, where the painted village hill stands, is kept low so the village keeps the sky. A few flat-bottomed round clouds ride above, and their shadows (soft cool
// patches, about a third of the land) drift over the grass, the terraces and the rows with the life's clock. Look only: TWO merged non-casting meshes (the ridges, the clouds), no collider, no light, no texture,
// no words; every ridge lies more than 70 m beyond the 100 x 90 m walk, so none sits on a path, a job spot or a story point. The shadows are no mesh: the ground's own materials take one soft moving brightness
// pattern. Seeded by hash01 only. Reduced motion holds one pleasant frame. LOW keeps the middle ridge and half the clouds, LITE (bare, rung 7 or more) none of it.
// Part of the lazy stage (lavenderstageb.js wraps the life slot with addFarView); nothing here runs at start-up.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './lavenderplan.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */

/** The three ridges, nearest first: ring radius (m), crest range above the ground (m), how far toward the haze each is painted, its colour and its seed. */
export const RIDGES = Object.freeze([
  Object.freeze({ r: 175, lo: 17, hi: 30, haze: 0.12, hex: 0x6f9474, seed: 61 }),
  Object.freeze({ r: 215, lo: 25, hi: 41, haze: 0.22, hex: 0x6d8fb0, seed: 67 }),
  Object.freeze({ r: 255, lo: 33, hi: 52, haze: 0.36, hex: 0x8c9fd0, seed: 71 }),
]);
export const SEGS = 72; // 5 degrees a step round the ring
export const BASE_DROP = 14; // each ridge's foot is sunk this far below the ground
export const STILL_T = 25; // the held moment under reduced motion
export const SHADE = Object.freeze({ drift: [1.2, -0.7], cool: [0.7, 0.76, 0.86], lit: [1.05, 1.04, 1.0] }); // metres a second; the shadow's and the sunlit patch's colour factors
const SUN = Object.freeze({ x: -36, z: -24 }); // the walk's sun (render/rig.js): ridges toward it catch a warmer rim
const TAU = Math.PI * 2;

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function farLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** The ridges the level draws: all three on high, the middle one on low, none on lite. */
export const ridgesFor = (/** @type {string} */ level) => (level === 'lite' ? [] : level === 'low' ? RIDGES.filter((_, i) => i === 1) : [...RIDGES]);

/** A ridge's ring point at an angle (0 = north, -z): x east, z south. The ring is a little longer north and south. */
export const ringAt = (/** @type {{ r: number }} */ h, /** @type {number} */ a) => ({ x: Math.sin(a) * h.r, z: -Math.cos(a) * (h.r + 25) });

/** How far an angle is from due north (0 at north, 1 at south): the village hill's sky is kept free. */
const awayFromNorth = (/** @type {number} */ a) => 0.5 - 0.5 * Math.cos(a);

/** The crest's height (m, above the ground) of one ridge at an angle: a slow swell and two quicker ones, low to the north (the village hill's sky), never the same twice. */
export function crestAt(/** @type {typeof RIDGES[number]} */ h, /** @type {number} */ a) {
  const p1 = hash01(h.seed, 1, 5) * TAU, p2 = hash01(h.seed, 2, 5) * TAU, p3 = hash01(h.seed, 3, 5) * TAU;
  const w = 0.5 + 0.5 * (0.6 * Math.sin(a * 2 + p1) + 0.28 * Math.sin(a * 5 + p2) + 0.12 * Math.sin(a * 9 + p3)); // soft: no quick spikes
  const free = Math.min(1, awayFromNorth(a) * 2.6); // 0 right at north, 1 beyond about 35 degrees
  const lo = h.lo * (0.35 + 0.65 * free), hi = h.lo + (h.hi - h.lo) * free;
  return lo + (hi - lo) * Math.min(1, Math.max(0, w));
}

const _a = new THREE.Color(), _b = new THREE.Color(), _c = new THREE.Color(), _haze = new THREE.Color(), _warm = new THREE.Color(), _field = new THREE.Color(), _dark = new THREE.Color();

/** The ridges as one geometry (vertex colours): per ring a crest row, a mid row (a third down: where the valley haze begins) and a foot row sunk in the haze. The first ridge's flank gets pale lavender terraces and cypress ticks. */
export function ridgeGeometry(/** @type {readonly typeof RIDGES[number][]} */ ridges) {
  _haze.setHex(P.LOOK.horizon);
  _warm.setHex(0xfff0d8);
  _field.setHex(0xb7a6cf);
  _dark.setHex(0x6f8466);
  /** @type {number[]} */ const pos = [], col = [], idx = [];
  for (const h of ridges) {
    const first = pos.length / 3;
    for (let i = 0; i <= SEGS; i++) {
      const a = (i % SEGS / SEGS) * TAU, { x, z } = ringAt(h, a), crest = crestAt(h, a);
      const patch = 0.94 + hash01(h.seed, Math.floor(i / 3), 7) * 0.12; // soft patches of darker and lighter scrub, three steps wide
      const sunward = Math.max(0, (x * SUN.x + z * SUN.z) / (Math.hypot(x, z) * Math.hypot(SUN.x, SUN.z)));
      _a.setHex(h.hex).multiplyScalar(patch).lerp(_haze, h.haze).lerp(_warm, sunward * 0.18); // the crest: scrub, haze, then the low sun's rim
      _b.copy(_a).lerp(_haze, 0.3); // the mid row: the haze deepens
      if (h === RIDGES[0] && hash01(h.seed, Math.floor(i / 4), 9) > 0.55 && awayFromNorth(a) > 0.15) { _b.lerp(_field, 0.4); _c.copy(_a).lerp(_dark, 0.25); } else _c.copy(_a); // a pale lavender band on the flank, a darker scrub crest beside it
      pos.push(x, crest, z, x, crest * 0.55, z, x, -BASE_DROP, z);
      col.push(_c.r, _c.g, _c.b, _b.r, _b.g, _b.b, _haze.r, _haze.g, _haze.b);
    }
    for (let i = 0; i < SEGS; i++) {
      const c = first + i * 3, n = c + 3;
      idx.push(c, n, c + 1, n, n + 1, c + 1, c + 1, n + 1, c + 2, n + 1, n + 2, c + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

/** The clouds, as plain numbers: where each rides (angle round the ring, ring radius, height) and the puffs it is made of (offset along it, rise, size). */
export function cloudPlan(/** @type {string} */ level) {
  if (level === 'lite') return [];
  const out = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.9 + hash01(i, 3, 81) * 0.6, r = 230 + (i % 2) * 14;
    const { x, z } = ringAt({ r }, a);
    const len = 36 + hash01(i, 7, 83) * 24;
    const puffs = [-0.5, -0.2, 0.15, 0.5].map((u, k) => ({ u: u * len, rise: [0.6, 1.5, 1.7, 0.7][k] * (1 + hash01(i, k, 84) * 0.3), s: [8, 12.5, 14, 8.5][k] * (0.85 + hash01(i, k, 85) * 0.3) }));
    out.push({ a, r, x, z, y: 24 + hash01(i, 6, 82) * 12, puffs });
  }
  return level === 'low' ? out.filter((_, i) => i % 2 === 0) : out;
}

/** The clouds as one geometry (vertex colours): each a row of round puffs sharing one flat, soft blue-grey base, bright and a little warm on top. */
export function cloudGeometry(/** @type {ReturnType<typeof cloudPlan>} */ plan) {
  /** @type {number[]} */ const pos = [], col = [];
  const top = new THREE.Color(0xfffaf0), under = new THREE.Color(0xe6e9e8);
  for (const c of plan) {
    const cos = Math.cos(c.a), sin = Math.sin(c.a);
    for (const p of c.puffs) {
      const g = new THREE.SphereGeometry(1, 9, 6).toNonIndexed(), q = g.attributes.position;
      for (let i = 0; i < q.count; i++) {
        const lx = q.getX(i) * p.s * 1.3, ly = Math.max(q.getY(i), -0.22) * p.s * 0.72 + p.rise * 2.2, lz = q.getZ(i) * p.s * 0.9; // wide and round, with one flat underside
        const t = Math.min(1, Math.max(0, (ly - p.rise * 2.2 + 0.16 * p.s) / (0.9 * p.s)));
        _a.copy(under).lerp(top, t * t * (3 - 2 * t));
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
  float c = smoothstep(-0.12, 0.24, cloudField(p, t));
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
  mat.customProgramCacheKey = () => `${prevKey ? prevKey.call(mat) : ''}|lavender-cloudshade`;
  mat.needsUpdate = true;
}

/** @typedef {{ update: (dt: number, t: number, cat: { x: number, z: number } | undefined) => void, dispose: () => void } & Record<string, any>} Life */
/** Adds the far view to the valley's life: the ridges and clouds into the scene, the shadows onto the ground and the rows, and their clock into the life's update. Returns the same life, grown. */
export function addFarView(/** @type {Life} */ life, /** @type {{ scene?: THREE.Scene, reducedMotion?: boolean, tier?: Tier }} */ ctx) {
  const scene = ctx?.scene, level = farLevel(ctx?.tier);
  const still = !!ctx?.reducedMotion;
  const clock = { value: STILL_T };
  const state = { level, ridges: 0, clouds: 0, triangles: 0, t: clock.value, spin: 0 };
  const made = /** @type {THREE.Mesh[]} */ ([]);
  /** @type {THREE.Mesh | null} */ let clouds = null;
  if (scene && level !== 'lite') {
    const ridges = ridgesFor(level), plan = cloudPlan(level);
    const mk = (/** @type {string} */ name, /** @type {THREE.BufferGeometry} */ geo) => {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
      m.name = name;
      m.frustumCulled = false; // a ring round the whole walk
      m.castShadow = false; m.receiveShadow = false;
      Object.assign(m.userData, { noCast: true, noContactShadow: true, noMerge: true });
      scene.add(m);
      made.push(m);
      return m;
    };
    mk('lavender:far-ridges', ridgeGeometry(ridges));
    clouds = mk('lavender:far-clouds', cloudGeometry(plan));
    state.ridges = ridges.length; state.clouds = plan.length;
    for (const m of made) state.triangles += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
    /** @type {Set<THREE.Material>} */ const shaded = new Set();
    scene.traverse((o) => {
      const m = /** @type {THREE.Mesh} */ (o);
      if (!m.isMesh || made.includes(m) || Array.isArray(m.material) || !(m.userData.ground === true || m.name === 'lavender:rows')) return;
      if (!shaded.has(m.material)) { shaded.add(m.material); takeCloudShade(m.material, clock); }
    });
  }
  const base = life.update;
  /** Moves the clouds' ring and the shadows' drift by the life's own clock; held still under reduced motion. */
  function update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    base(dt, t, cat);
    if (!still && level !== 'lite') {
      clock.value += Math.min(dt, 0.1);
      state.spin = (clock.value - STILL_T) * 0.0025;
    }
    state.t = clock.value;
    if (clouds) clouds.rotation.y = state.spin; // the clouds drift slowly round the ring
  }
  const dispose = life.dispose;
  return Object.assign(life, {
    update,
    far: state,
    dispose() { for (const m of made) { scene?.remove(m); m.geometry.dispose(); /** @type {THREE.Material} */ (m.material).dispose(); } made.length = 0; dispose(); },
  });
}
