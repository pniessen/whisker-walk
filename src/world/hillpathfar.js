// THE LONG HILL: THE FAR VIEW AND THE AIR (a beauty pass). Four rings of wooded hills stand round the walk (100 to 166 m out to the sides, 30 m farther to the north and south), each one higher, paler and bluer than the one
// in front (the game's own fog does the haze of distance; each hill's foot is painted into the mist), a few clouds ride above the farthest, and cloud shadows (soft cool patches, about a third of the hillside) cross the hill
// and the path. Look only: TWO merged non-casting meshes (the hills, the clouds), no collider, no light, no texture, no words; every hill lies more than 55 m beyond the 60 x 130 m walk, so none sits on a path or a job spot.
// The shadows are no mesh: the ground's own material takes one soft brightness pattern that moves with the life's clock. Seeded by hash01 only. Reduced motion holds one pleasant frame.
// LOW keeps two of the four hills and half the clouds, LITE (bare, rung 7 or more) none of it. Part of the lazy stage (hillpathstageb.js wraps the life slot with addFarView); nothing here runs at start-up.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './hillpathplan.js';
import { meshY } from './hillpathground.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */

/** The four hills, nearest first: ring radius (m), crest range above the ground (m), how far toward the haze each is painted, its wood colour and its seed. */
export const HILLS = Object.freeze([
  Object.freeze({ r: 100, lo: 18, hi: 34, haze: 0.0, hex: 0x4f7a58, seed: 11 }),
  Object.freeze({ r: 122, lo: 26, hi: 46, haze: 0.08, hex: 0x5a8465, seed: 23 }),
  Object.freeze({ r: 144, lo: 36, hi: 58, haze: 0.16, hex: 0x66906f, seed: 37 }),
  Object.freeze({ r: 166, lo: 46, hi: 72, haze: 0.26, hex: 0x729a7c, seed: 41 }),
]);
export const SEGS = 90; // 4 degrees a step round the ring
export const STRETCH = 30; // the rings run this much farther north and south than east and west (the lookout looks out over a valley)
export const BASE_DROP = 14; // each hill's foot is sunk this far below the ground
export const STILL_T = 25; // the held moment under reduced motion
export const SHADE = Object.freeze({ drift: [1.3, -0.8], cool: [0.64, 0.72, 0.84], lit: [1.06, 1.05, 1.0] }); // metres a second; the shadow's and the sunlit patch's colour factors
const SUN = Object.freeze({ x: -36, z: -24 }); // the walk's sun (render/rig.js): the hills toward it catch a warmer rim
const TAU = Math.PI * 2;

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function farLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** The hills the level draws: all four on high, the 2nd and 4th on low, none on lite. */
export const hillsFor = (/** @type {string} */ level) => (level === 'lite' ? [] : level === 'low' ? HILLS.filter((_, i) => i % 2 === 1) : [...HILLS]);

/** A hill's ring point at an angle: x east, z south (the ring is longer north and south). */
export const ringAt = (/** @type {{ r: number }} */ h, /** @type {number} */ a) => ({ x: Math.sin(a) * h.r, z: -Math.cos(a) * (h.r + STRETCH) });

/** The crest's height (m, above the ground) of one hill at an angle: a slow swell and two quicker ones, never the same twice (each hill has its seed). */
export function crestAt(/** @type {typeof HILLS[number]} */ h, /** @type {number} */ a) {
  const p1 = hash01(h.seed, 1, 5) * TAU, p2 = hash01(h.seed, 2, 5) * TAU, p3 = hash01(h.seed, 3, 5) * TAU;
  const w = 0.5 + 0.5 * (0.5 * Math.sin(a * 3 + p1) + 0.3 * Math.sin(a * 7 + p2) + 0.2 * Math.sin(a * 13 + p3));
  const k = Math.round((a / TAU) * SEGS);
  return h.lo + (h.hi - h.lo) * Math.min(1, Math.max(0, w + (hash01(h.seed, k, 6) - 0.5) * 0.2));
}

const _a = new THREE.Color(), _b = new THREE.Color(), _haze = new THREE.Color(), _warm = new THREE.Color();

/** The hills as one geometry (vertex colours): per ring a crest row, a mid row (where the valley mist begins) and a foot row sunk in the haze. 4 x SEGS triangles a hill. */
export function hillGeometry(/** @type {readonly typeof HILLS[number][]} */ hills) {
  _haze.setHex(P.LOOK.horizon);
  _warm.setHex(0xfff1de);
  /** @type {number[]} */ const pos = [], col = [], idx = [];
  for (const h of hills) {
    const first = pos.length / 3;
    for (let i = 0; i <= SEGS; i++) {
      const a = (i / SEGS) * TAU, { x, z } = ringAt(h, a), ground = meshY(x, z), crest = ground + crestAt(h, a);
      const wood = 0.88 + hash01(h.seed, i, 7) * 0.24; // patches of darker and lighter wood along the crest
      const sunward = Math.max(0, (x * SUN.x + z * SUN.z) / (Math.hypot(x, z) * Math.hypot(SUN.x, SUN.z))); // 1 toward the sun
      _a.setHex(h.hex).multiplyScalar(wood).lerp(_haze, h.haze).lerp(_warm, sunward * 0.2); // the crest: wood, then haze, then the low sun's rim
      _b.copy(_a).lerp(_haze, 0.5); // the mid row: the valley mist begins
      pos.push(x, crest, z, x, ground + (crest - ground) * 0.4, z, x, ground - BASE_DROP, z);
      col.push(_a.r, _a.g, _a.b, _b.r, _b.g, _b.b, _haze.r, _haze.g, _haze.b);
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
    const a = (i / 4) * TAU + 0.5 + hash01(i, 3, 51) * 0.7, r = 180 + (i % 2) * 12;
    const { x, z } = ringAt({ ...HILLS[3], r }, a);
    const len = 30 + hash01(i, 7, 53) * 22;
    const puffs = [-0.5, 0, 0.5].map((u, k) => ({ u: u * len, rise: [0.8, 1.8, 0.9][k] * (1 + hash01(i, k, 54) * 0.4), s: [7.5, 11, 7][k] * (0.85 + hash01(i, k, 55) * 0.3) }));
    out.push({ a, r, x, z, y: meshY(x, z) + HILLS[3].hi + 9 + hash01(i, 6, 52) * 20, puffs });
  }
  return level === 'low' ? out.filter((_, i) => i % 2 === 0) : out;
}

/** The clouds as one geometry (vertex colours): each a row of low-poly puffs with a flat base, bright on top and a soft blue-grey underneath. */
export function cloudGeometry(/** @type {ReturnType<typeof cloudPlan>} */ plan) {
  /** @type {number[]} */ const pos = [], col = [];
  const top = new THREE.Color(0xffffff), under = new THREE.Color(0xd3dad6);
  for (const c of plan) {
    for (const p of c.puffs) {
      const g = new THREE.IcosahedronGeometry(1, 1).toNonIndexed(), q = g.attributes.position;
      const cos = Math.cos(c.a), sin = Math.sin(c.a);
      for (let i = 0; i < q.count; i++) {
        const lx = q.getX(i) * p.s * 1.25, ly = Math.max(q.getY(i), -0.3) * p.s * 0.8 + p.rise * 3, lz = q.getZ(i) * p.s * 0.8; // wide, with a flat-ish underside
        const t = Math.min(1, Math.max(0, (ly - p.rise * 3 + 0.3 * p.s * 0.8) / (1.3 * p.s * 0.8)));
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
  float a = sin(q.x * 0.17 + sin(q.y * 0.11) * 1.7) * sin(q.y * 0.14 - q.x * 0.05 + 1.3);
  float b = sin(q.x * 0.31 + 2.0) * sin(q.y * 0.27 - 0.7);
  return a * 0.75 + b * 0.25;
}
vec3 cloudShade(vec2 p, float t) {
  float c = smoothstep(-0.12, 0.22, cloudField(p, t));
  return mix(vec3(${SHADE.lit.join(', ')}), vec3(${SHADE.cool.join(', ')}), c);
}`;

/** Lets one lit material take the cloud shadows: its colour is multiplied by a soft moving pattern of the ground's own (x, z). No extra mesh, no texture. */
export function takeCloudShade(/** @type {THREE.Material} */ mat, /** @type {{ value: number }} */ clock) {
  if (mat.userData.cloudShade) return; // one material can ride two meshes (the painted ground and the path ribbons): take the shade once
  mat.userData.cloudShade = true;
  const own = mat.onBeforeCompile.bind(mat); // a painted ground's own patch (the nature kit) runs first
  mat.onBeforeCompile = (sh, r) => {
    own(sh, r);
    sh.uniforms.uCloudT = clock;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCloudXZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCloudXZ = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>${SHADE_GLSL}`).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= cloudShade(vCloudXZ, uCloudT);');
  };
  mat.customProgramCacheKey = () => (/** @type {THREE.Material & { isPaintedGround?: boolean }} */ (mat).isPaintedGround ? 'hillpath-cloudshade-ng' : 'hillpath-cloudshade');
  mat.needsUpdate = true;
}

/** @typedef {{ update: (dt: number, t: number, cat: { x: number, z: number } | undefined) => void, dispose: () => void } & Record<string, any>} Life */
/** Adds the far view to the hill's life: the hills and clouds into the scene, the shadows onto the ground and the path, and their clock into the life's update. Returns the same life, grown. */
export function addFarView(/** @type {Life} */ life, /** @type {{ scene?: THREE.Scene, reducedMotion?: boolean, tier?: Tier }} */ ctx) {
  const scene = ctx?.scene, level = farLevel(ctx?.tier);
  const still = !!ctx?.reducedMotion;
  const clock = { value: STILL_T };
  const state = { level, hills: 0, clouds: 0, triangles: 0, t: clock.value, spin: 0 };
  const made = /** @type {THREE.Mesh[]} */ ([]);
  /** @type {THREE.Mesh | null} */ let clouds = null;
  if (scene && level !== 'lite') {
    const hills = hillsFor(level), plan = cloudPlan(level);
    const mk = (/** @type {string} */ name, /** @type {THREE.BufferGeometry} */ geo, /** @type {boolean} */ fog) => {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog, side: THREE.DoubleSide }));
      m.name = name;
      m.frustumCulled = false; // a ring round the whole walk
      m.castShadow = false; m.receiveShadow = false;
      Object.assign(m.userData, { noCast: true, noContactShadow: true, noMerge: true });
      scene.add(m);
      made.push(m);
      return m;
    };
    mk('hillpath:far-hills', hillGeometry(hills), true);
    clouds = mk('hillpath:far-clouds', cloudGeometry(plan), false);
    state.hills = hills.length; state.clouds = plan.length;
    for (const m of made) state.triangles += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
    for (const name of ['hillpath:ground', 'hillpath:earth']) {
      const o = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName(name));
      if (o?.material) takeCloudShade(/** @type {THREE.Material} */ (o.material), clock);
    }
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
    if (clouds) clouds.rotation.y = state.spin; // the clouds drift slowly round the ring (about half a metre a second)
  }
  const dispose = life.dispose;
  return Object.assign(life, {
    update,
    far: state,
    dispose() { for (const m of made) { scene?.remove(m); m.geometry.dispose(); /** @type {THREE.Material} */ (m.material).dispose(); } made.length = 0; dispose(); },
  });
}
