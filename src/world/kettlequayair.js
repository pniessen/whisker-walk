// KETTLE QUAY: THE FAR VIEW AND THE AIR (a beauty pass). Beyond the strait and behind the old town stand four soft, low ridges (150 to 240 m out): the nearest a dusky violet, each one behind it paler and
// closer to the dusk's own gold, every foot painted into that gold so no ridge has an edge at its base (the way a far shore melts into the evening haze over water). They stay low, so the sky's best colour
// stays above them, and each ring is lowered to a gentle rise where the ferry stands, so nothing big stands behind it. Cloud shadows (soft cool patches) drift over the paving, the steps, the roofs and the
// terraces: the lit materials take one soft brightness pattern that moves with the life's clock, no extra mesh. Look only: ONE merged non-casting mesh, no collider, no light, no texture, no words. Seeded by
// hash01 only. Reduced motion holds one pleasant frame. LOW keeps two of the four ridges, LITE (bare, rung 7 or more) none of it (the shadows go too). Part of the lazy stage (kettlequaystageb.js wraps the
// life slot with addAir); nothing here runs at start-up.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as R from './istanbulcatsplan.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */

/** The four ridges, nearest first: ring radius (m), crest range above the ground (m), how far toward the dusk's gold each is painted, its colour and its seed. */
export const RIDGES = Object.freeze([
  Object.freeze({ r: 150, lo: 3, hi: 8, haze: 0.18, hex: 0x463e78, seed: 13 }),
  Object.freeze({ r: 178, lo: 3.5, hi: 9.5, haze: 0.3, hex: 0x58508c, seed: 27 }),
  Object.freeze({ r: 208, lo: 4, hi: 11, haze: 0.42, hex: 0x665692, seed: 31 }),
  Object.freeze({ r: 240, lo: 5, hi: 12.5, haze: 0.58, hex: 0x806aa0, seed: 47 }),
]);
export const SEGS = 128; // 2.8 degrees a step round the ring
export const BASE_DROP = 2; // each ridge's foot is sunk this far below the ground
export const STILL_T = 25; // the held moment under reduced motion
export const SHADE = Object.freeze({ drift: [1.1, -0.6], cool: [0.9, 0.92, 0.96], lit: [1.08, 1.07, 1.04] }); // metres a second; the shadow's and the sunlit patch's colour factors
export const BAND_SHADE = 0.8; // the skyline band's colour factor
const TAU = Math.PI * 2;
/** The ring angles the ferry is seen against (from the plan's centre, and from the quay's east end looking west): the ridge sinks to a gentle rise there (x = sin a, z = -cos a). */
export const WINDOWS = Object.freeze([Math.atan2(R.FERRY.x, -R.FERRY.z), Math.atan2(-1, -0.3)]);

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function airLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** The ridges the level draws: all four on high, the 2nd and 4th on low, none on lite. */
export const ridgesFor = (/** @type {string} */ level) => (level === 'lite' ? [] : level === 'low' ? RIDGES.filter((_, i) => i % 2 === 1) : [...RIDGES]);

/** The crest's height (m) of one ridge at an angle: slow swells and a small soft ripple (never a spike), lowered to a gentle rise where the ferry is seen. */
export function crestAt(/** @type {typeof RIDGES[number]} */ h, /** @type {number} */ a) {
  const p1 = hash01(h.seed, 1, 5) * TAU, p2 = hash01(h.seed, 2, 5) * TAU, p3 = hash01(h.seed, 3, 5) * TAU, p4 = hash01(h.seed, 4, 5) * TAU;
  const w = 0.5 + 0.5 * (0.52 * Math.sin(a * 2 + p1) + 0.3 * Math.sin(a * 4 + p2) + 0.13 * Math.sin(a * 9 + p3) + 0.05 * Math.sin(a * 17 + p4));
  let open = 1;
  for (const win of WINDOWS) { let d = Math.abs(a - win) % TAU; if (d > Math.PI) d = TAU - d; open = Math.min(open, 0.3 + 0.7 * Math.min(1, Math.max(0, (d - 0.12) / 0.3))); }
  return (h.lo + (h.hi - h.lo) * Math.min(1, Math.max(0, w))) * open;
}

const _a = new THREE.Color(), _b = new THREE.Color(), _haze = new THREE.Color(), _lilac = new THREE.Color(0xb48ca8); // the body rows haze toward a dusty lilac (a straight mix of violet and gold goes brown); only the foot melts into the gold

/** The ridges as one geometry (vertex colours): per ring a crest row, a mid row (where the gold deepens) and a foot row sunk in the gold. 4 x SEGS triangles a ridge. */
export function ridgeGeometry(/** @type {readonly typeof RIDGES[number][]} */ ridges) {
  _haze.setHex(R.LOOK.horizon);
  /** @type {number[]} */ const pos = [], col = [], idx = [];
  for (const h of ridges) {
    const first = pos.length / 3;
    for (let i = 0; i <= SEGS; i++) {
      const a = (i / SEGS) * TAU, x = Math.sin(a) * h.r, z = -Math.cos(a) * h.r, crest = crestAt(h, a);
      const tone = 0.95 + hash01(h.seed, i % SEGS, 7) * 0.1; // patches of darker and lighter wood along the crest
      _a.setHex(h.hex).multiplyScalar(tone).lerp(_lilac, h.haze);
      _b.copy(_a).lerp(_lilac, 0.35).lerp(_haze, 0.25);
      pos.push(x, crest, z, x, crest * 0.3, z, x, -BASE_DROP, z);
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
  float a = sin(q.x * 0.17 + sin(q.y * 0.12) * 1.7) * sin(q.y * 0.15 - q.x * 0.06 + 1.3);
  float b = sin(q.x * 0.33 + 2.0) * sin(q.y * 0.29 - 0.7);
  return a * 0.75 + b * 0.25;
}
vec3 cloudShade(vec2 p, float t) {
  float c = smoothstep(-0.12, 0.22, cloudField(p, t));
  return mix(vec3(${SHADE.lit.join(', ')}), vec3(${SHADE.cool.join(', ')}), c);
}`;

/** Lets one lit material take the cloud shadows: its colour is multiplied by a soft moving pattern of the ground's own (x, z). No extra mesh, no texture. */
export function takeCloudShade(/** @type {THREE.Material} */ mat, /** @type {{ value: number }} */ clock) {
  const before = mat.onBeforeCompile, key = mat.customProgramCacheKey(); // chained, so the material's own patch stays
  mat.onBeforeCompile = (sh, renderer) => {
    before.call(mat, sh, renderer);
    sh.uniforms.uCloudT = clock;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCloudXZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCloudXZ = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>${SHADE_GLSL}`).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= cloudShade(vCloudXZ, uCloudT);');
  };
  mat.customProgramCacheKey = () => `${key}kettlequay-cloudshade`;
  mat.needsUpdate = true;
}

/** @typedef {{ update: (dt: number, t: number, cat: { x: number, z: number } | undefined) => void, dispose: () => void } & Record<string, unknown>} Life */
/** Adds the far view to the place's life: the ridges into the scene, the shadows onto the lit stone and ground, and their clock into the life's update. Returns the same life, grown. */
export function addAir(/** @type {Life} */ life, /** @type {{ scene?: THREE.Scene, reducedMotion?: boolean, tier?: Tier }} */ ctx) {
  const scene = ctx?.scene, level = airLevel(ctx?.tier);
  const still = !!ctx?.reducedMotion;
  const clock = { value: STILL_T };
  const state = { level, ridges: 0, triangles: 0, t: clock.value };
  /** @type {THREE.Mesh | null} */ let mesh = null;
  /** @type {THREE.MeshStandardMaterial | null} */ let bandMat = null;
  if (scene && level !== 'lite') {
    const ridges = ridgesFor(level), geo = ridgeGeometry(ridges);
    mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
    mesh.name = 'kettlequay:far-ridges';
    mesh.frustumCulled = false; // a ring round the whole walk
    mesh.castShadow = false; mesh.receiveShadow = false;
    Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true });
    scene.add(mesh);
    state.ridges = ridges.length;
    state.triangles = /** @type {THREE.BufferAttribute} */ (geo.index).count / 3;
    const band = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('horizonBand')); // the town's far roofline: darkened a shade toward the ridges' violet, so it stands in front of them as one more soft layer and not as a gold cut-out against them
    if (band?.isMesh) { /** @type {THREE.MeshStandardMaterial} */ (band.material).color.multiplyScalar(BAND_SHADE); bandMat = /** @type {THREE.MeshStandardMaterial} */ (band.material); }
    const seen = new Set();
    scene.traverse((o) => { // the paving, the levels, the steps, the roofs and walls: every lit mesh of the place
      const m = /** @type {THREE.Mesh} */ (o);
      const lit = m.isMesh && (m.userData.ground === true || /^kettlequay:/.test(m.name)) && m !== mesh;
      const mat = /** @type {THREE.Material} */ (m.material);
      if (lit && mat?.type === 'MeshStandardMaterial' && !seen.has(mat)) { seen.add(mat); takeCloudShade(mat, clock); }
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
    dispose() { if (bandMat) { bandMat.color.multiplyScalar(1 / BAND_SHADE); bandMat = null; } if (mesh) { scene?.remove(mesh); mesh.geometry.dispose(); /** @type {THREE.Material} */ (mesh.material).dispose(); mesh = null; } dispose(); },
  });
}
