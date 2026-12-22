// LAVENDER VALLEY: LIGHT AND COLOUR (a beauty pass). The valley's one drawing material takes a small shader addition, so the near world reads sunlit and solid and not flat, with no new mesh, light, texture or shadow map:
//   - the sun side of everything is a little warm (the low gold afternoon sun), the side turned from it a little cool and violet (the sky's fill);
//   - the open ground carries slow warm and cool patches (sunlit dry grass, cooler hollows), and the dry stream's bed is deeper and cooler;
//   - every tree, cypress and olive gives the ground under it a soft round pool of shade (the way a crown does), with small sun patches coming through the leaves, so a path under a tree is dappled;
//   - a tree's body is deeper at its foot and lighter and warmer toward its sunlit top;
//   - the dry-stone risers and the stream's banks are deeper and warmer (bounced from the lit ground) at their foot and cooler and lighter higher up.
// Where the shade lies comes from the plan's own trees (the same seeded scatters the drawing and the colliders use), so nothing new stands anywhere; the shade is a colour on the ground, never a thing, and a tree's pool is round with a soft
// edge. Only the dapple moves (slowly, on the life's clock); reduced motion holds one pleasant frame. LOW keeps half of the trees' shade and no dapple, LITE (bare, rung 7 or more) none of it.
// Part of the lazy stage (lavenderstageb.js wraps the life slot with addLight); nothing here runs at start-up. Seeded by the plan only: no random number, no clock read in the drawing.
import * as THREE from 'three';
import * as P from './lavenderplan.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */

export const MAX_SHADE = 32; // the shader's array size: more trees than this are never asked for
export const STILL_T = 12; // the held moment under reduced motion
const SUN = Object.freeze({ x: -36, y: 15, z: -24 }); // the walk's sun (render/rig.js)
export const SHADE_CAP = 32;
const DRAWN = new Set(['earth', 'earthflat', 'rows', 'solid', 'canopy', 'flat', 'hill', 'village', 'hollow'].map((k) => `lavender:${k}`)); // the stage's own buckets (lavenderstageb.js)

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function lightLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** One tree's shade, as plain numbers: where it stands (x, z), the ground it stands on (y), the pool's radius, how deep the pool is, the crown's reach and the tree's height. */
export function shadeOf(/** @type {{ x: number, z: number, s: number }} */ t, /** @type {'cypress' | 'olive' | 'plane' | 'hive'} */ kind, /** @type {{ y: (x: number, z: number) => number }} */ ground) {
  const k = { cypress: { pool: 1.5, deep: 0.55, crown: 0.7, tall: 4.4 }, olive: { pool: 2.1, deep: 0.85, crown: 1.7, tall: 3.2 }, plane: { pool: 3.9, deep: 1, crown: 1.5, tall: 8 }, hive: { pool: 2.3, deep: 1, crown: 3.1, tall: 5.4 } }[kind];
  return { x: t.x, z: t.z, y: ground.y(t.x, t.z), pool: k.pool * t.s * (kind === 'plane' ? 0.7 : 1), deep: k.deep, crown: k.crown * t.s * (kind === 'plane' ? 0.75 : 1), tall: k.tall * t.s * (kind === 'plane' ? 0.9 : 1), kind };
}

/** Every tree's shade for a level: all on high, every second one on low (the plane tree and the old olive always), none on lite. Seeded: the plan's own scatters, in their own order. */
export function shadePlan(/** @type {string} */ level, /** @type {{ y: (x: number, z: number) => number }} */ ground = P.createLavenderGround()) {
  if (level === 'lite') return [];
  const all = [
    shadeOf(P.planeTree(), 'plane', ground),
    shadeOf(P.hiveOlive(), 'hive', ground),
    ...P.oliveTerraces().map((o) => shadeOf(o, 'olive', ground)),
    ...P.cypressRows().map((c) => shadeOf(c, 'cypress', ground)),
  ].slice(0, SHADE_CAP);
  return level === 'low' ? all.filter((_, i) => i < 2 || i % 2 === 0) : all;
}

const L = new THREE.Vector3(SUN.x, SUN.y, SUN.z).normalize();

const GLSL_COMMON = `
uniform float uLightT;
uniform float uDapple;
uniform int uShadeN;
uniform vec4 uShadeA[${MAX_SHADE}];
uniform vec4 uShadeB[${MAX_SHADE}];
varying vec3 vLightN;
varying vec3 vLightP;
float lightPatch(vec2 p) {
  return sin(p.x * 1.7 + sin(p.y * 1.3) * 1.5) * sin(p.y * 1.9 - p.x * 0.8) * 0.6 + sin(p.x * 3.1 + 1.0) * sin(p.y * 2.7 - 0.4) * 0.4;
}
vec3 lavenderLight(vec3 col, vec3 N, vec3 P) {
  float up = smoothstep(0.55, 0.85, N.y);
  float sunF = dot(N, vec3(${L.x.toFixed(3)}, ${L.y.toFixed(3)}, ${L.z.toFixed(3)}));
  vec3 c = col * mix(vec3(0.91, 0.94, 1.06), vec3(1.07, 1.03, 0.93), smoothstep(-0.35, 0.5, sunF));
  float m = sin(P.x * 0.09 + sin(P.z * 0.07) * 1.6) * sin(P.z * 0.08 - P.x * 0.04 + 0.7);
  c *= mix(vec3(1.0), vec3(1.0 + 0.07 * m, 1.0 + 0.035 * m, 1.0 - 0.07 * m), up);
  float m2 = sin(P.x * 0.31 + P.z * 0.17 + 1.3) * sin(P.z * 0.27 - P.x * 0.11);
  c *= mix(vec3(1.0), vec3(1.0 + 0.045 * m2, 1.0 + 0.02 * m2, 1.0 - 0.045 * m2), up);
  float hollow = up * smoothstep(-0.25, -0.7, P.y);
  c *= mix(vec3(1.0), vec3(0.88, 0.92, 0.98), hollow);
  float vert = 1.0 - smoothstep(0.15, 0.45, abs(N.y));
  float rz = P.z > 0.0 ? step(14.2, P.z) * step(P.z, 15.15) : step(-12.8, P.z) * step(P.z, -11.85);
  float bank = step(1.9, abs(P.x)) * step(abs(P.x), 2.1) * step(P.y, 0.0);
  float hm = rz > 0.5 ? P.y - (P.z > 0.0 ? 0.0 : 1.3) : P.y + 0.8;
  float wall = vert * clamp(rz + bank, 0.0, 1.0);  vec3 wallC = c * mix(vec3(0.66, 0.62, 0.58), vec3(0.96, 0.98, 1.04), smoothstep(0.0, 0.95, hm));
  c = mix(c, wallC * (1.0 + 0.05 * smoothstep(0.6, 1.2, hm)), wall);
  float pool = 0.0, body = 1.0, lift = 0.0;
  for (int i = 0; i < ${MAX_SHADE}; i++) {
    if (i >= uShadeN) break;
    vec4 a = uShadeA[i], b = uShadeB[i];
    vec2 d = P.xz - a.xy;
    float r = length(d);
    float h = P.y - a.z;
    pool = max(pool, (1.0 - smoothstep(0.3, 1.0, r / a.w)) * (1.0 - smoothstep(0.2, 0.5, abs(h))) * b.x);
    float inBody = (1.0 - smoothstep(b.y, b.y + 0.4, r)) * smoothstep(0.12, 0.4, h) * (1.0 - smoothstep(b.z, b.z + 0.3, h));
    lift = max(lift, inBody * smoothstep(0.0, b.z, h));
    body = min(body, 1.0 - inBody * 0.4 * (1.0 - smoothstep(0.0, b.z * 0.7, h)));
  }
  pool *= up;
  float gap = smoothstep(0.3, 0.46, lightPatch(P.xz * 1.15 + vec2(sin(uLightT * 0.35), cos(uLightT * 0.27)) * 0.3)) * uDapple;
  c *= mix(vec3(1.0), vec3(0.52, 0.61, 0.82), pool * (1.0 - gap * 0.85));
  c *= 1.0 + 0.06 * gap * pool;
  c *= body * mix(vec3(1.0), vec3(1.05, 1.02, 0.94), lift * 0.7 * (1.0 - up));
  return c;
}`;

/** The shader addition on one lit material: its colour takes the valley's light. Chains any earlier shader edit (the cloud shade) and keeps its own cache key. */
export function takeLight(/** @type {THREE.Material} */ mat, /** @type {{ uniforms: Record<string, { value: unknown }> }} */ u) {
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey;
  mat.onBeforeCompile = (sh, r) => {
    prev?.call(mat, sh, r);
    Object.assign(sh.uniforms, u.uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLightN;\nvarying vec3 vLightP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLightN = normalize(mat3(modelMatrix) * objectNormal);\nvLightP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>${GLSL_COMMON}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = lavenderLight(diffuseColor.rgb, normalize(vLightN), vLightP);');
  };
  mat.customProgramCacheKey = () => `${prevKey ? prevKey.call(mat) : ''}|lavender-light`;
  mat.needsUpdate = true;
}

/** @typedef {{ update: (dt: number, t: number, cat: { x: number, z: number } | undefined) => void, dispose: () => void } & Record<string, any>} Life */
/** Gives the valley's drawing material its light, and the dapple its clock, in the valley's life. Returns the same life, grown. */
export function addLight(/** @type {Life} */ life, /** @type {{ scene?: THREE.Scene, reducedMotion?: boolean, tier?: Tier }} */ ctx) {
  const scene = ctx?.scene, level = lightLevel(ctx?.tier), still = !!ctx?.reducedMotion;
  const plan = shadePlan(level);
  const A = Array.from({ length: MAX_SHADE }, () => new THREE.Vector4()), B = Array.from({ length: MAX_SHADE }, () => new THREE.Vector4());
  plan.forEach((s, i) => { A[i].set(s.x, s.z, s.y, s.pool); B[i].set(s.deep, s.crown, s.tall, 0); });
  const u = { uniforms: { uLightT: { value: STILL_T }, uDapple: { value: level === 'high' ? 1 : 0 }, uShadeN: { value: plan.length }, uShadeA: { value: A }, uShadeB: { value: B } } };
  const state = { level, shades: plan.length, dapple: level === 'high', t: STILL_T, shaded: 0 };
  if (scene && level !== 'lite') {
    /** @type {Set<THREE.Material>} */ const seen = new Set();
    scene.traverse((o) => {
      const m = /** @type {THREE.Mesh} */ (o);
      if (!m.isMesh || !DRAWN.has(m.name) || Array.isArray(m.material) || seen.has(m.material)) return; // the drawn land only: not the far view, nor the life's bees, birds and pickers
      seen.add(m.material); takeLight(m.material, u); state.shaded += 1;
    });
  }
  const base = life.update;
  /** Moves the dapple by the life's clock; held still under reduced motion. */
  function update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    base(dt, t, cat);
    if (!still && level === 'high') u.uniforms.uLightT.value += Math.min(dt, 0.1);
    state.t = u.uniforms.uLightT.value;
  }
  return Object.assign(life, { update, light: state });
}
