// THE PINES AND SWAMP: THE FAR VIEW AND THE AIR (a beauty pass). Past the walk's own low hills stand three soft ridges of the same boreal country (spruce and pine on glacial hills, the kind that really lies round a lake and a swamp
// like this): each paler, bluer and lower in contrast than the one in front, each faded into the sky's haze at its foot (the colours are painted in: the game's fog is too short to reach them). The nearest is dark conifer
// green, the middle blue-green, the far one a pale slate; their crests are long soft swells with a little broken texture, never spikes. A few flat-bottomed round clouds ride above the ridges, and their shadows (a soft cool
// patch, about a third of the ground) drift over the forest floor with the life's clock. Look only: TWO merged non-casting meshes (the ridges, the clouds), no collider, no light, no texture, no words; every ridge lies more than
// 25 m beyond the grown walk's rectangle (and over 80 m beyond its edge on the compass points), so none sits on a path, a job spot or a story point. The shadows are no mesh: the ground's own materials take one soft moving brightness pattern. Seeded by hash01 only.
// Reduced motion holds one pleasant frame. LOW keeps the middle ridge and half the clouds, LITE (bare, rung 7 or more) none of it.
// Not a start-up file: the Pines' own download carries it (pinesjob.js adds it to the area life).
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */

/** The three ridges, nearest first: ring radius (m), crest range above the ground (m), how far toward the haze each is painted, its colour and its seed. */
export const RIDGES = Object.freeze([
  Object.freeze({ r: 150, lo: 12, hi: 24, haze: 0.08, hex: 0x4b7360, seed: 91 }),
  Object.freeze({ r: 192, lo: 17, hi: 30, haze: 0.24, hex: 0x678684, seed: 97 }),
  Object.freeze({ r: 236, lo: 22, hi: 38, haze: 0.42, hex: 0x829cab, seed: 103 }),
]);
export const SEGS = 72; // 5 degrees a step round the ring
export const BASE_DROP = 14; // each ridge's foot is sunk this far below the ground
export const STILL_T = 25; // the held moment under reduced motion
export const SHADE = Object.freeze({ drift: [1.2, -0.7], cool: [0.9, 0.93, 0.97], lit: [1.05, 1.05, 1.03] }); // metres a second; the shadow's and the sunlit patch's colour factors (the two average to about 1, so the day is as bright)
const HAZE = 0xc8d0c4; // the sky's horizon colour (build: applySky)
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
export const ringAt = (/** @type {{ r: number }} */ h, /** @type {number} */ a) => ({ x: Math.sin(a) * h.r, z: -Math.cos(a) * (h.r + 20) });

/** The crest's height (m, above the ground) of one ridge at an angle: a slow swell and two quicker ones, lower over the lake to the east and south-east so the widest open view keeps its sky, never the same twice. */
export function crestAt(/** @type {typeof RIDGES[number]} */ h, /** @type {number} */ a) {
  const p1 = hash01(h.seed, 1, 5) * TAU, p2 = hash01(h.seed, 2, 5) * TAU, p3 = hash01(h.seed, 3, 5) * TAU;
  const w = 0.5 + 0.5 * (0.6 * Math.sin(a * 2 + p1) + 0.28 * Math.sin(a * 4 + p2) + 0.12 * Math.sin(a * 7 + p3)); // soft: no quick spikes
  const lake = 0.5 + 0.5 * Math.cos(a - Math.PI * 0.62); // 1 over the lake (east-south-east), 0 opposite
  const k = 1 - 0.38 * lake * lake;
  return (h.lo + (h.hi - h.lo) * Math.min(1, Math.max(0, w))) * k;
}

const _a = new THREE.Color(), _b = new THREE.Color(), _c = new THREE.Color(), _haze = new THREE.Color().setHex(HAZE);

/** Sets `out` to hex A times `k`, mixed t of the way toward hex B, all in sRGB (a mix in linear light would go pale far too soon). */
function mixS(/** @type {THREE.Color} */ out, /** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t, /** @type {number} */ k) {
  const ch = (/** @type {number} */ s) => Math.min(255, (((a >> s) & 255) * k) * (1 - t) + ((b >> s) & 255) * t) / 255;
  return out.setRGB(ch(16), ch(8), ch(0), THREE.SRGBColorSpace);
}

/** The ridges as one geometry (vertex colours): per ring a crest row, a body row (about two thirds of the way up), a haze row low on the flank and a foot row sunk in the haze, so the fade into the sky sits low and the crest keeps its colour. */
export function ridgeGeometry(/** @type {readonly typeof RIDGES[number][]} */ ridges) {
  /** @type {number[]} */ const pos = [], col = [], idx = [];
  const ROWS = 4;
  for (const h of ridges) {
    const first = pos.length / 3;
    for (let i = 0; i <= SEGS; i++) {
      const j = i % SEGS, a = (j / SEGS) * TAU, { x, z } = ringAt(h, a);
      const crest = crestAt(h, a) + (hash01(h.seed, j, 11) - 0.5) * 1.2; // the broken, tree-topped edge: a little, never a spike
      const patch = 0.93 + hash01(h.seed, Math.floor(j / 3), 7) * 0.14; // soft patches of darker spruce and lighter birch and bog, three steps wide
      const sunward = Math.max(0, (x * SUN.x + z * SUN.z) / (Math.hypot(x, z) * Math.hypot(SUN.x, SUN.z)));
      mixS(_a, h.hex, HAZE, h.haze, patch); mixS(_a, _a.getHex(), 0xfff0d8, sunward * 0.14, 1); // the crest: conifer, haze, then the low sun's rim (mixed as the eye sees it: in sRGB)
      mixS(_b, _a.getHex(), HAZE, 0.1 + 0.08 * hash01(h.seed, Math.floor(j / 2), 13), 0.97); // the body: a little hazier, in drifts
      mixS(_c, _a.getHex(), HAZE, 0.55, 1); // low on the flank the haze takes over
      pos.push(x, crest, z, x, crest * 0.62, z, x, crest * 0.2, z, x, -BASE_DROP, z);
      col.push(_a.r, _a.g, _a.b, _b.r, _b.g, _b.b, _c.r, _c.g, _c.b, _haze.r, _haze.g, _haze.b);
    }
    for (let i = 0; i < SEGS; i++) {
      for (let r = 0; r < ROWS - 1; r++) {
        const c = first + i * ROWS + r, n = c + ROWS;
        idx.push(c, n, c + 1, n, n + 1, c + 1);
      }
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
    const a = (i / 4) * TAU + 0.5 + hash01(i, 3, 181) * 0.7, r = 215 + (i % 2) * 16;
    const { x, z } = ringAt({ r }, a);
    const len = 34 + hash01(i, 7, 183) * 22;
    const puffs = [-0.4, 0, 0.4].map((u, k) => ({ u: u * len, rise: [0.7, 1.7, 0.8][k] * (1 + hash01(i, k, 184) * 0.3), s: [11, 17.5, 12][k] * (0.85 + hash01(i, k, 185) * 0.3) }));
    out.push({ a, r, x, z, y: 27 + hash01(i, 6, 182) * 9, puffs });
  }
  return level === 'low' ? out.filter((_, i) => i % 2 === 0) : out;
}

/** The clouds as one geometry (vertex colours): each a row of round puffs sharing one flat, soft blue-grey base, bright and a little warm on top. */
export function cloudGeometry(/** @type {ReturnType<typeof cloudPlan>} */ plan) {
  /** @type {number[]} */ const pos = [], col = [];
  const top = new THREE.Color(0xfffaf0), under = new THREE.Color(0xe2e6e8);
  for (const c of plan) {
    const cos = Math.cos(c.a), sin = Math.sin(c.a);
    for (const p of c.puffs) {
      const g = new THREE.SphereGeometry(1, 10, 5).toNonIndexed(), q = g.attributes.position;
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
  float a = sin(q.x * 0.11 + sin(q.y * 0.08) * 1.7) * sin(q.y * 0.1 - q.x * 0.04 + 1.3);
  float b = sin(q.x * 0.23 + 2.0) * sin(q.y * 0.19 - 0.7);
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
  mat.customProgramCacheKey = () => `${prevKey ? prevKey.call(mat) : ''}|pines-cloudshade`;
  mat.needsUpdate = true;
}

/** Adds the far view to the Pines' life: the ridges and clouds into the scene, the shadows onto the ground, and their clock into the life's update. Returns a life part ({ update, dispose, far }). */
export function createFarView(/** @type {{ scene?: THREE.Scene, reducedMotion?: boolean, tier?: Tier }} */ ctx) {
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
    mk('pines:far-ridges', ridgeGeometry(ridges));
    clouds = mk('pines:far-clouds', cloudGeometry(plan));
    state.ridges = ridges.length; state.clouds = plan.length;
    for (const m of made) state.triangles += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
    /** @type {Set<THREE.Material>} */ const shaded = new Set();
    scene.traverse((o) => {
      const m = /** @type {THREE.Mesh} */ (o);
      if (!m.isMesh || made.includes(m) || Array.isArray(m.material) || m.userData.ground !== true) return;
      if (!shaded.has(m.material)) { shaded.add(m.material); takeCloudShade(m.material, clock); }
    });
  }
  return {
    far: state,
    /** Moves the clouds' ring and the shadows' drift by the life's own clock; held still under reduced motion. */
    update(/** @type {number} */ dt) {
      if (!still && level !== 'lite') {
        clock.value += Math.min(dt, 0.1);
        state.spin = (clock.value - STILL_T) * 0.0025;
      }
      state.t = clock.value;
      if (clouds) clouds.rotation.y = state.spin; // the clouds drift slowly round the ring
    },
    dispose() { for (const m of made) { scene?.remove(m); m.geometry.dispose(); /** @type {THREE.Material} */ (m.material).dispose(); } made.length = 0; },
  };
}
