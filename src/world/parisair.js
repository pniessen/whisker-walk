// THE ZINC QUAYS: THE FAR VIEW AND THE AIR (a beauty pass). Four rings of low, wooded hills stand round the walk (150 to 230 m out), each one higher, paler and warmer-grey than the one in front, every foot painted
// into the golden haze so no hill has an edge at its base; a gap is left in each ring in front of the far tower so nothing stands behind the landmark. Cloud shadows (soft cool patches) drift over the lawn, the quay, the
// stone and the river: the lit materials take one soft brightness pattern that moves with the life's clock, no extra mesh. Look only: ONE merged non-casting mesh, no collider, no light, no texture, no words;
// every hill lies more than 100 m beyond the 84 x 72 m walk. Seeded by hash01 only. Reduced motion holds one pleasant frame. LOW keeps two of the four hills, LITE (bare, rung 7 or more) none of it
// (the shadows go too). Part of the lazy stage (parisstageb.js wraps the life slot with addAir); nothing here runs at start-up.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './parisplan.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */

/** The four hills, nearest first: ring radius (m), crest range above the ground (m), how far toward the haze each is painted, its wood colour and its seed. */
export const HILLS = Object.freeze([
  Object.freeze({ r: 150, lo: 14, hi: 24, haze: 0.08, hex: 0x587c46, seed: 11 }),
  Object.freeze({ r: 175, lo: 16, hi: 28, haze: 0.22, hex: 0x6c8e56, seed: 23 }),
  Object.freeze({ r: 202, lo: 18, hi: 32, haze: 0.38, hex: 0x829e68, seed: 37 }),
  Object.freeze({ r: 230, lo: 20, hi: 36, haze: 0.54, hex: 0x9aa880, seed: 41 }),
]);
export const SEGS = 96; // 3.75 degrees a step round the ring
export const BASE_DROP = 10; // each hill's foot is sunk this far below the ground
export const STILL_T = 25; // the held moment under reduced motion
export const SHADE = Object.freeze({ drift: [1.2, -0.7], cool: [0.7, 0.77, 0.9], lit: [1.05, 1.04, 1.0] }); // metres a second; the shadow's and the sunlit patch's colour factors
const SUN = Object.freeze({ x: -36, z: -24 }); // the walk's sun (render/rig.js): the hills toward it catch a warmer rim
const TAU = Math.PI * 2;
const TOWER_A = Math.atan2(P.HORIZON.tower.x, -P.HORIZON.tower.z); // the ring angle the far tower stands at (x = sin a, z = -cos a)

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function airLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** The hills the level draws: all four on high, the 2nd and 4th on low, none on lite. */
export const hillsFor = (/** @type {string} */ level) => (level === 'lite' ? [] : level === 'low' ? HILLS.filter((_, i) => i % 2 === 1) : [...HILLS]);

/** The crest's height (m) of one hill at an angle: two slow swells and a small treeline scallop, lowered to a gentle rise in front of the tower. */
export function crestAt(/** @type {typeof HILLS[number]} */ h, /** @type {number} */ a) {
  const p1 = hash01(h.seed, 1, 5) * TAU, p2 = hash01(h.seed, 2, 5) * TAU, p3 = hash01(h.seed, 3, 5) * TAU;
  const w = 0.5 + 0.5 * (0.55 * Math.sin(a * 3 + p1) + 0.3 * Math.sin(a * 5 + p2) + 0.15 * Math.sin(a * 23 + p3));
  let d = Math.abs(a - TOWER_A) % TAU; if (d > Math.PI) d = TAU - d;
  const open = 0.12 + 0.88 * Math.min(1, Math.max(0, (d - 0.1) / 0.25)); // the tower's window: the ridge sinks to an eighth, so the landmark stands against open haze
  return (h.lo + (h.hi - h.lo) * Math.min(1, Math.max(0, w))) * open;
}

const _a = new THREE.Color(), _b = new THREE.Color(), _haze = new THREE.Color(), _warm = new THREE.Color();

/** The hills as one geometry (vertex colours): per ring a crest row, a mid row (where the haze deepens) and a foot row sunk in the haze. 4 x SEGS triangles a hill. */
export function hillGeometry(/** @type {readonly typeof HILLS[number][]} */ hills) {
  _haze.setHex(P.LOOK.horizon);
  _warm.setHex(0xfff1de);
  /** @type {number[]} */ const pos = [], col = [], idx = [];
  for (const h of hills) {
    const first = pos.length / 3;
    for (let i = 0; i <= SEGS; i++) {
      const a = (i / SEGS) * TAU, x = Math.sin(a) * h.r, z = -Math.cos(a) * h.r, crest = crestAt(h, a);
      const wood = 0.94 + hash01(h.seed, i % SEGS, 7) * 0.12; // patches of darker and lighter wood along the crest
      const sunward = Math.max(0, (x * SUN.x + z * SUN.z) / (Math.hypot(x, z) * Math.hypot(SUN.x, SUN.z))); // 1 toward the sun
      _a.setHex(h.hex).multiplyScalar(wood).lerp(_haze, h.haze).lerp(_warm, sunward * 0.18);
      _b.copy(_a).lerp(_haze, 0.55);
      pos.push(x, crest, z, x, crest * 0.4, z, x, -BASE_DROP, z);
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

const SHADE_GLSL = `
uniform float uCloudT;
varying vec2 vCloudXZ;
float cloudField(vec2 p, float t) {
  vec2 q = p - vec2(${SHADE.drift[0].toFixed(2)}, ${SHADE.drift[1].toFixed(2)}) * t;
  float a = sin(q.x * 0.19 + sin(q.y * 0.13) * 1.7) * sin(q.y * 0.17 - q.x * 0.06 + 1.3);
  float b = sin(q.x * 0.37 + 2.0) * sin(q.y * 0.31 - 0.7);
  return a * 0.75 + b * 0.25;
}
vec3 cloudShade(vec2 p, float t) {
  float c = smoothstep(-0.12, 0.22, cloudField(p, t));
  return mix(vec3(${SHADE.lit.join(', ')}), vec3(${SHADE.cool.join(', ')}), c);
}`;

/** Lets one lit material take the cloud shadows: its colour is multiplied by a soft moving pattern of the ground's own (x, z). No extra mesh, no texture. */
export function takeCloudShade(/** @type {THREE.Material} */ mat, /** @type {{ value: number }} */ clock) {
  const before = mat.onBeforeCompile, key = mat.customProgramCacheKey(); // chained, so the painted ground's own patch (parisground.js) stays
  mat.onBeforeCompile = (sh, renderer) => {
    before.call(mat, sh, renderer);
    sh.uniforms.uCloudT = clock;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCloudXZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCloudXZ = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>${SHADE_GLSL}`).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= cloudShade(vCloudXZ, uCloudT);');
  };
  mat.customProgramCacheKey = () => `${key}paris-cloudshade`;
  mat.needsUpdate = true;
}

/** @typedef {{ update: (dt: number, t: number, cat: { x: number, z: number } | undefined) => void, dispose: () => void } & Record<string, any>} Life */
/** Adds the far view to the place's life: the hills into the scene, the shadows onto the lit stone, grass and river, and their clock into the life's update. Returns the same life, grown. */
export function addAir(/** @type {Life} */ life, /** @type {{ scene?: THREE.Scene, reducedMotion?: boolean, tier?: Tier }} */ ctx) {
  const scene = ctx?.scene, level = airLevel(ctx?.tier);
  const still = !!ctx?.reducedMotion;
  const clock = { value: STILL_T };
  const state = { level, hills: 0, triangles: 0, t: clock.value };
  /** @type {THREE.Mesh | null} */ let mesh = null;
  if (scene && level !== 'lite') {
    const hills = hillsFor(level), geo = hillGeometry(hills);
    mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
    mesh.name = 'paris:far-hills';
    mesh.frustumCulled = false; // a ring round the whole walk
    mesh.castShadow = false; mesh.receiveShadow = false;
    Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true });
    scene.add(mesh);
    state.hills = hills.length;
    state.triangles = /** @type {THREE.BufferAttribute} */ (geo.index).count / 3;
    const seen = new Set();
    scene.traverse((o) => { // the lawn, the quay and its stone, the town, the river: every lit mesh of the place
      const m = /** @type {THREE.Mesh} */ (o);
      const lit = m.isMesh && (m.userData.ground === true || /^paris[b]?:/.test(m.name)) && m.name !== 'paris:far-hills';
      if (lit && /** @type {THREE.Material} */ (m.material)?.type === 'MeshStandardMaterial' && !seen.has(m.material)) { seen.add(m.material); takeCloudShade(/** @type {THREE.Material} */ (m.material), clock); }
    });
  }
  const base = life.update;
  /** Moves the shadows' drift by the life's own clock; held still under reduced motion. */
  function update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    base(dt, t, cat);
    if (!still && level !== 'lite') clock.value += Math.min(dt, 0.1);
    state.t = clock.value;
  }
  const dispose = life.dispose;
  return Object.assign(life, {
    update,
    air: state,
    dispose() { if (mesh) { scene?.remove(mesh); mesh.geometry.dispose(); /** @type {THREE.Material} */ (mesh.material).dispose(); mesh = null; } dispose(); },
  });
}
