// CITY PARK: THE FAR VIEW AND THE AIR (a beauty pass). Past the park's own rolling horizon band (which fades out at about 116 m) stand three soft, low ridges of the same kind of countryside a town park is cut from:
// pale downland with hedged fields and beech hangers, each paler and bluer than the one in front, every one faded into the park's mint haze at its foot (the colours are painted in: the game's fog is too short to reach them).
// The nearest carries a few field-green and ripe-gold patches on its flank and rounded dark tree clumps on its crest. The crests are low and soft (no spikes, no slabs, no sheets over the sky), and low in the
// north-west where the low sun sits, so the sky's best colour stays. A few flat-bottomed round clouds ride above, and their shadows (a gentle cool patch, about a third of the lawn) drift over the grass with the life's clock.
// Look only: TWO merged non-casting meshes (the ridges, the clouds), no collider, no light, no texture, no words; every ridge lies more than 145 m from the middle of the 90 x 100 m walk, so none sits on a path, a job spot or a
// story point. The shadows are no mesh: the lawn's own material takes one soft moving brightness pattern. Seeded by hash01 only. Reduced motion holds one pleasant frame. LOW keeps the middle ridge and half the clouds, LITE
// (bare, rung 7 or more) none of it. Part of the park's life (park.js wraps it); nothing here runs at start-up.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */

/** The three ridges, nearest first: ring radius (m), crest range above the ground (m), how far toward the haze each is painted, its colour and its seed. */
export const RIDGES = Object.freeze([
  Object.freeze({ r: 150, lo: 5, hi: 10, haze: 0.25, hex: 0x70a66a, seed: 211 }),
  Object.freeze({ r: 195, lo: 8, hi: 15, haze: 0.4, hex: 0x70a890, seed: 223 }),
  Object.freeze({ r: 240, lo: 10, hi: 19, haze: 0.52, hex: 0x78a89e, seed: 227 }),
]);
export const SEGS = 90; // four degrees a step round the ring
export const BASE_DROP = 14; // each ridge's foot is sunk this far below the ground
export const STILL_T = 25; // the held moment under reduced motion
export const HAZE = 0xd8f0e0; // the park's own horizon stop (park.js applySky)
export const SHADE = Object.freeze({ drift: [1.1, -0.6], cool: [0.95, 0.96, 0.98], lit: [1.0, 1.0, 1.0] }); // metres a second; the shadow's and the sunlit patch's colour factors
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

/** A ridge's ring point at an angle (0 = north, -z): x east, z south, centred on the walk's middle (0, 0). */
export const ringAt = (/** @type {{ r: number }} */ h, /** @type {number} */ a) => ({ x: Math.sin(a) * h.r, z: -Math.cos(a) * h.r });

/** The crest's height (m, above the ground) of one ridge at an angle: a slow swell and two quicker, softer ones, lowest toward the sun's side (north-west). */
export function crestAt(/** @type {typeof RIDGES[number]} */ h, /** @type {number} */ a) {
  const p1 = hash01(h.seed, 1, 5) * TAU, p2 = hash01(h.seed, 2, 5) * TAU, p3 = hash01(h.seed, 3, 5) * TAU;
  const w = 0.5 + 0.5 * (0.6 * Math.sin(a * 2 + p1) + 0.28 * Math.sin(a * 4 + p2) + 0.12 * Math.sin(a * 7 + p3));
  const sunA = Math.atan2(SUN.x, -SUN.z); // the sun's bearing from north
  const near = 0.5 + 0.5 * Math.cos(a - sunA); // 1 right under the sun, 0 opposite
  const k = 1 - 0.45 * near * near; // keeps the sun's quarter of the sky open
  return (h.lo + (h.hi - h.lo) * Math.min(1, Math.max(0, w))) * k;
}

const _a = new THREE.Color(), _b = new THREE.Color(), _c = new THREE.Color(), _haze = new THREE.Color(), _warm = new THREE.Color(), _gold = new THREE.Color(), _dark = new THREE.Color();

/** The ridges as one geometry (vertex colours): per ring a crest row, a mid row (a third down) and a foot row sunk in the haze. The first ridge's flank gets field patches (green, ripe gold) and rounded tree clumps on its crest. */
export function ridgeGeometry(/** @type {readonly typeof RIDGES[number][]} */ ridges) {
  _haze.setHex(HAZE);
  _warm.setHex(0xf6f2d2);
  _gold.setHex(0xcdbf7c);
  _dark.setHex(0x58825a);
  /** @type {number[]} */ const pos = [], col = [], idx = [];
  for (const h of ridges) {
    const first = pos.length / 3;
    for (let i = 0; i <= SEGS; i++) {
      const a = (i % SEGS / SEGS) * TAU, { x, z } = ringAt(h, a), crest = crestAt(h, a);
      const patch = 0.95 + hash01(h.seed, Math.floor(i / 3), 7) * 0.1; // soft patches of darker and lighter pasture, three steps wide
      const sunward = Math.max(0, (x * SUN.x + z * SUN.z) / (Math.hypot(x, z) * Math.hypot(SUN.x, SUN.z)));
      _a.setHex(h.hex).multiplyScalar(patch).lerp(_haze, h.haze).lerp(_warm, sunward * 0.16); // the crest: pasture, haze, then the low sun's rim
      _b.copy(_a).lerp(_haze, 0.3); // the mid row: the haze deepens
      _c.copy(_a);
      if (h === RIDGES[0]) {
        const f = hash01(h.seed, Math.floor(i / 4), 9);
        if (f > 0.7) _b.lerp(_gold, 0.35); // a ripe field on the flank
        else if (f < 0.3) _c.lerp(_dark, 0.22); // a beech hanger on the crest
      }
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
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.7 + hash01(i, 3, 91) * 0.6, r = 215 + (i % 2) * 14;
    const { x, z } = ringAt({ r }, a);
    const len = 34 + hash01(i, 7, 93) * 22;
    const puffs = [-0.5, -0.2, 0.15, 0.5].map((u, k) => ({ u: u * len, rise: [0.6, 1.5, 1.7, 0.7][k] * (1 + hash01(i, k, 94) * 0.3), s: [7.5, 11.5, 13, 8] [k] * (0.85 + hash01(i, k, 95) * 0.3) }));
    out.push({ a, r, x, z, y: 55 + hash01(i, 6, 92) * 14, puffs });
  }
  return level === 'low' ? out.filter((_, i) => i % 2 === 0) : out;
}

/** The clouds as one geometry (vertex colours): each a row of round puffs sharing one flat, soft blue-grey base, bright and a little warm on top. */
export function cloudGeometry(/** @type {ReturnType<typeof cloudPlan>} */ plan) {
  /** @type {number[]} */ const pos = [], col = [];
  const top = new THREE.Color(0xfffaf0), under = new THREE.Color(0xf0f4f0);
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
  mat.customProgramCacheKey = () => `${prevKey ? prevKey.call(mat) : ''}|park-cloudshade`;
  mat.needsUpdate = true;
}

/** @typedef {{ update: (dt: number, t: number, cat: { x: number, z: number } | undefined) => void, dispose: () => void } & Record<string, any>} Life */
/** Adds the far view to the park's life: the ridges and clouds into the scene, the shadows onto the lawn, and their clock into the life's update. Returns the same life, grown. */
export function addParkFar(/** @type {Life} */ life, /** @type {{ scene?: THREE.Scene, reducedMotion?: boolean, tier?: Tier }} */ ctx) {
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
    mk('park:far-ridges', ridgeGeometry(ridges));
    clouds = mk('park:far-clouds', cloudGeometry(plan));
    state.ridges = ridges.length; state.clouds = plan.length;
    for (const m of made) state.triangles += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
    /** @type {Set<THREE.Material>} */ const shaded = new Set();
    scene.traverse((o) => {
      const m = /** @type {THREE.Mesh} */ (o);
      if (!m.isMesh || made.includes(m) || Array.isArray(m.material) || m.userData.ground !== true) return;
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
