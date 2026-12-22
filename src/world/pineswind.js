// THE PINES, BEAUTY PASS: WIND AND MOTION. A breeze through the trees, never a storm. What already stands there leans in slow gusts that TRAVEL across the forest (a band of stronger air
// crosses it, so the pines do not all move at once): the crowns of the standing pines (the core's stand and the strips' stand, trunk and boughs by the same rule, so a bough never leaves its
// trunk), the reed beds (the stalks nod, quicker than the pines) and the ferns (the frond tips stir). All of that is the vertex shader only: each vertex carries `aSway`, the metres it may
// move at full gust, 0 at the root and growing with height. No new triangle, no new draw, no collider, perch, path or job thing moves (a crown top shifts at most half a metre; a trunk's
// foot, where the colliders are, does not move at all). The dead snags stand still (they are dead). Then ONE small extra mesh (one draw, 8 triangles a leaf, 28 leaves on HIGH): a few dry
// birch leaves (birch grows with pine on a boggy forest edge), 13 to 15 cm, that blow in from up-wind, flutter down and lie on open ground beside the paths, then sink into it; drawn unlit so
// they are never black from below. LOW sways at half strength and keeps half the leaves; LITE (bare or rung 7+) none of it. Reduced motion: one fixed gentle lean, no leaf drawn (nothing in
// mid-air). Seeded (hash01), no random number, no clock of its own (the life's `t`). Lazy: pinesjob.js wraps the life; nothing here runs at start-up.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { PINES_PATHS } from './pinespaths.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {{ fits: (x: number, z: number) => boolean, trunks: () => { x: number, z: number, scale?: number, r?: number }[] }} LeafRules */
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const DIR = Object.freeze({ x: 0.83, z: 0.55 }); // the way the air goes
export const STILL_T = 4, STILL_AMP = 0.5; // reduced motion: one fixed, pleasant lean
export const LEAVES_HIGH = 28, LEAF_TRIS = 8, TRI_CAP = 240;
export const DRIFT_MESH = 'pines:breeze';

/** What sways, by mesh name: how far a vertex may move (metres, at the full gust) and how fast the thing moves (1 = a pine). */
export const WIND_MESHES = Object.freeze({
  standFoliage: { metres: 1.5, speed: 1 }, standTrunks: { metres: 1.5, speed: 1 },
  stripStandFoliage: { metres: 1.5, speed: 1 }, stripStandTrunks: { metres: 1.5, speed: 1 },
  reeds: { metres: 0.32, speed: 1.9 }, stripReeds: { metres: 0.32, speed: 1.9 }, islandReeds: { metres: 0.32, speed: 1.9 }, islandReeds2: { metres: 0.32, speed: 1.9 },
  ferns: { metres: 0.22, speed: 1.5 }, stripFerns: { metres: 0.22, speed: 1.5 },
});

/** 'lite' (bare or rung 7+): none; 'low': half; else 'high'. */
export function windLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}
export const windScale = (/** @type {'high' | 'low' | 'lite'} */ level) => (level === 'lite' ? 0 : level === 'low' ? 0.5 : 1);

/** The gust at walk second t, 0..1: a slow swell with a quicker flutter on it. Pure. (The shader adds the travelling band on top.) */
export function gustAt(/** @type {number} */ t) { return clamp01(0.55 + 0.3 * Math.sin(t * 0.21) + 0.15 * Math.sin(t * 0.73 + 1.1)); }

/** How freely the point at height y of the named mesh moves: 0 fixed .. 1 free. Pure. A pine's trunk and boughs use ONE rule of the height, so where they meet they move together. */
export function swayWeight(/** @type {string} */ mesh, /** @type {number} */ y) {
  if (/^(strip)?stand/i.test(mesh)) return clamp01((y - 1.4) / 8.5) ** 1.5; // the foot stays, the top bends
  if (/reeds/i.test(mesh)) return clamp01(y / 0.95) ** 1.3; // a stalk nods from its root (head and stalk are one box, so they lean as one)
  if (/ferns/i.test(mesh)) return clamp01(y / 0.5) ** 1.4; // the frond tips stir
  return 0;
}

/** The shared shader patch: lean along the wind in a travelling gust, a little across it, a dip as it bends. */
const SWAY_GLSL = `#include <begin_vertex>
{
  float fr = dot(transformed.xz, vec2(0.83, 0.55));
  float band = 0.5 + 0.5 * sin(fr * 0.09 - uWindT * 0.5);
  float ph = uWindT * 1.15 + fr * 0.3;
  float s = aSway * uWindAmp * (0.35 + 0.65 * band);
  float lean = s * (0.55 + 0.45 * sin(ph));
  float side = s * 0.12 * cos(ph * 0.8 + 1.3 + transformed.y * 0.35);
  transformed.x += lean * 0.83 - side * 0.55;
  transformed.z += lean * 0.55 + side * 0.83;
  transformed.y -= s * s * 0.04;
  float rus = sin(uWindT * 2.9 + transformed.x * 1.3 + transformed.z * 1.1 + transformed.y * 0.8); // the boughs rustle on the lean (foliage only: a trunk stays a clean cylinder)
  transformed.x += s * uRustle * 0.07 * rus;
  transformed.z += s * uRustle * 0.07 * cos(uWindT * 2.3 + transformed.x * 1.1 - transformed.z * 0.9);
}`;
const injectSway = (/** @type {{ vertexShader: string }} */ shader) => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute float aSway;\nuniform float uWindT;\nuniform float uWindAmp;\nuniform float uRustle;')
    .replace('#include <begin_vertex>', SWAY_GLSL);
};

/** Gives `mesh` its `aSway` attribute and its own patched copies of the material (and, for a caster, of the shadow's depth material); returns the uniforms the life drives. Once only. */
export function addMeshSway(/** @type {THREE.Mesh} */ mesh, /** @type {{ metres: number, speed: number }} */ rule) {
  if (mesh.userData.wind) return mesh.userData.wind;
  const pos = mesh.geometry.attributes.position, w = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) w[i] = swayWeight(mesh.name, pos.getY(i)) * rule.metres;
  mesh.geometry.setAttribute('aSway', new THREE.BufferAttribute(w, 1));
  const uniforms = { uWindT: { value: STILL_T }, uWindAmp: { value: 0 }, uRustle: { value: /Foliage$/.test(mesh.name) ? 1 : 0 } };
  const patch = (/** @type {THREE.Material} */ m, /** @type {string} */ key) => {
    m.onBeforeCompile = (shader) => { Object.assign(shader.uniforms, uniforms); injectSway(shader); };
    m.customProgramCacheKey = () => key;
    m.needsUpdate = true;
    return m;
  };
  mesh.material = patch(/** @type {THREE.Material} */ (mesh.material).clone(), 'pines-wind');
  if (mesh.castShadow) mesh.customDepthMaterial = /** @type {THREE.MeshDepthMaterial} */ (patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), 'pines-wind-depth'));
  mesh.userData.wind = Object.assign(uniforms, { speed: rule.speed });
  return mesh.userData.wind;
}

// ---- the extra mesh: the leaves -------------------------------------------------------------------------------------------------------------------------------------------------
const LEAF_COLOURS = [0xb89a38, 0xa88a30, 0xc2a444, 0x9c7a2c, 0xb08436].map((h) => new THREE.Color(h));
const FALL_HEIGHT = [5.5, 9];

/** The leaf placements, a pure function of the place and its open-ground rule: { x, z } where it lands (2.7 to 6 m beside a path, clear of trunks, water and the camp), { h } the height it comes from, { ph, sp, run, size, col }. */
export function leafPlan(/** @type {LeafRules} */ rules, count = LEAVES_HIGH) {
  const lens = PINES_PATHS.map((s) => Math.hypot(s[2] - s[0], s[3] - s[1]));
  const near = PINES_PATHS.slice(0, 4), nearLens = lens.slice(0, 4); // half of them by the truce path, where the walk begins
  const trunks = rules.trunks();
  const out = /** @type {{ x: number, z: number, h: number, ph: number, sp: number, run: number, size: number, col: number }[]} */ ([]);
  for (let i = 0; i < count * 6 && out.length < count; i++) {
    const pool = out.length < count / 2 ? near : PINES_PATHS, poolLens = out.length < count / 2 ? nearLens : lens;
    let r = hash01(i, 1, 71) * poolLens.reduce((a, b) => a + b, 0), k = 0;
    while (k < pool.length - 1 && r > poolLens[k]) { r -= poolLens[k]; k++; }
    const s = pool[k], len = poolLens[k], f = clamp01(r / len);
    const nx = -(s[3] - s[1]) / len, nz = (s[2] - s[0]) / len, off = (2.7 + hash01(i, 2, 71) * 3.3) * (hash01(i, 3, 71) < 0.5 ? -1 : 1);
    const x = Math.round((s[0] + (s[2] - s[0]) * f + nx * off) * 100) / 100, z = Math.round((s[1] + (s[3] - s[1]) * f + nz * off) * 100) / 100;
    if (!rules.fits(x, z) || trunks.some((t) => Math.hypot(x - t.x, z - t.z) < (t.r ?? 0.4 * (t.scale ?? 1)) + 0.5)) continue;
    out.push({ x, z, h: FALL_HEIGHT[0] + hash01(i, 4, 71) * (FALL_HEIGHT[1] - FALL_HEIGHT[0]), ph: hash01(i, 5, 71), sp: 0.75 + hash01(i, 6, 71) * 0.5, run: 4 + hash01(i, 7, 71) * 4, size: 0.92 + hash01(i, 8, 71) * 0.16, col: Math.floor(hash01(i, 9, 71) * LEAF_COLOURS.length) });
  }
  return out;
}

// One leaf in its own space (x along, y up, z across), 14 cm long and 8 cm wide at size 1: a pointed oval folded along its midrib (8 triangles).
const MID = [[-0.07, 0], [-0.02, -0.008], [0.03, -0.004], [0.07, 0.004]];
const LEFT = [[-0.025, 0.045], [0.03, 0.034]];
const leafTris = () => {
  const m = MID.map(([x, y]) => [x, y, 0]);
  const l = LEFT.map(([x, w]) => [x, 0.007, -w]), r = LEFT.map(([x, w]) => [x, 0.007, w]);
  return [[m[0], l[0], m[1]], [m[0], m[1], r[0]], [m[1], l[0], l[1]], [m[1], l[1], m[2]], [m[1], m[2], r[1]], [m[1], r[1], r[0]], [l[1], m[3], m[2]], [m[2], m[3], r[1]]];
};

/** The extra geometry: one tumbling leaf per eight triangles. Attributes: position (where the leaf lands), aLocal (the corner's offset in the leaf's own space), aInfo (phase, speed, height it falls from, run up-wind) and colour. */
export function driftGeometry(/** @type {LeafRules} */ rules, /** @type {'high' | 'low' | 'lite'} */ level) {
  const pos = /** @type {number[]} */ ([]), loc = /** @type {number[]} */ ([]), info = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  if (level !== 'lite') {
    const plan = leafPlan(rules);
    const tris = leafTris();
    for (let i = 0; i < plan.length; i += level === 'low' ? 2 : 1) {
      const L = plan[i], c = LEAF_COLOURS[L.col];
      for (const t of tris) for (const v of t) { pos.push(L.x, 0.02, L.z); loc.push(v[0] * L.size, v[1] * L.size, v[2] * L.size); info.push(L.ph, L.sp, L.h, L.run); const shade = 0.85 + 0.15 * (v[1] > 0.005 ? 1 : 0); col.push(c.r * shade, c.g * shade, c.b * shade); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aLocal', new THREE.Float32BufferAttribute(loc, 3));
  g.setAttribute('aInfo', new THREE.Float32BufferAttribute(info, 4));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

// A leaf's round, tt 0..1: it appears up in the air (growing from nothing in the first 4%), flutters down along the wind for 70% of the round, lies still on the ground, and sinks into it at the end.
const DRIFT_VERT = `#include <begin_vertex>
{
  float tt = fract(uDriftT * aInfo.y * 0.04 + aInfo.x);
  float f = clamp(tt / 0.7, 0.0, 1.0);
  float seen = smoothstep(0.0, 0.04, tt) * (1.0 - smoothstep(0.93, 1.0, tt)) * uDriftOn;
  float air = 1.0 - f;
  vec3 c = position;
  c.xz -= vec2(0.83, 0.55) * aInfo.w * air;
  c.xz += vec2(-0.55, 0.83) * 0.9 * sin(f * 9.0 + aInfo.x * 30.0) * air;
  c.y += aInfo.z * air + 0.12 * sin(f * 17.0 + aInfo.x * 40.0) * air;
  float yaw = aInfo.x * 6.2832 + f * 2.5 * air;
  float roll = sin(f * 21.0 + aInfo.x * 30.0) * 1.1 * air;
  float pitch = sin(f * 13.0 + aInfo.x * 9.0) * 0.7 * air;
  vec3 l = aLocal * seen;
  l = vec3(l.x * cos(pitch) - l.y * sin(pitch), l.x * sin(pitch) + l.y * cos(pitch), l.z);
  l = vec3(l.x, l.y * cos(roll) - l.z * sin(roll), l.y * sin(roll) + l.z * cos(roll));
  l = vec3(l.x * cos(yaw) - l.z * sin(yaw), l.y, l.x * sin(yaw) + l.z * cos(yaw));
  transformed = c + l;
  transformed.y -= smoothstep(0.93, 1.0, tt) * 0.03;
}`;

/** The material: unlit (so a leaf is never black from below), vertex colours, both faces, fog. */
function driftMaterial() {
  const uniforms = { uDriftT: { value: STILL_T }, uDriftOn: { value: 0 } };
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aLocal;\nattribute vec4 aInfo;\nuniform float uDriftT;\nuniform float uDriftOn;')
      .replace('#include <begin_vertex>', DRIFT_VERT);
  };
  mat.customProgramCacheKey = () => 'pines-breeze';
  return { mat, uniforms };
}

/** The life wrapped: the sway on the standing things and the leaves, driven by the life's own clock. @param {{ update?: (...a: unknown[]) => void, dispose?: () => void } & Record<string, unknown>} life @param {{ scene?: THREE.Scene, tier?: Tier, reducedMotion?: boolean } | undefined} ctx @param {LeafRules | undefined} rules */
export function addWind(life, ctx, rules) {
  const level = windLevel(ctx?.tier);
  if (level === 'lite' || !ctx?.scene) return life;
  const still = !!ctx.reducedMotion, scale = windScale(level);
  const winds = /** @type {{ uWindT: { value: number }, uWindAmp: { value: number }, speed: number }[]} */ ([]);
  ctx.scene.traverse((o) => {
    const rule = /** @type {Record<string, { metres: number, speed: number }>} */ (WIND_MESHES)[o.name];
    if (rule && /** @type {THREE.Mesh} */ (o).isMesh) { const w = addMeshSway(/** @type {THREE.Mesh} */ (o), rule); w.uWindT.value = STILL_T * rule.speed; w.uWindAmp.value = STILL_AMP * scale; winds.push(w); }
  });
  /** @type {THREE.Mesh | null} */ let mesh = null;
  /** @type {ReturnType<typeof driftMaterial> | null} */ let drift = null;
  if (rules && !still) {
    drift = driftMaterial();
    mesh = new THREE.Mesh(driftGeometry(rules, level), drift.mat);
    mesh.name = DRIFT_MESH;
    mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = false;
    Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
    ctx.scene.add(mesh);
  }
  let clock = 0, done = false;
  const update = life.update;
  return {
    ...life,
    breeze: mesh,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {unknown[]} */ ...rest) {
      update?.(dt, t, ...rest);
      if (still || done) return;
      clock += Math.min(dt, 0.1);
      const amp = (0.3 + 0.7 * gustAt(clock)) * scale;
      for (const w of winds) { w.uWindT.value = clock * w.speed; w.uWindAmp.value = amp; }
      if (drift) { drift.uniforms.uDriftT.value = clock; drift.uniforms.uDriftOn.value = 1; }
    },
    dispose() {
      life.dispose?.();
      if (done) return;
      done = true;
      for (const w of winds) w.uWindAmp.value = 0;
      if (mesh && drift) { mesh.removeFromParent(); mesh.geometry.dispose(); drift.mat.dispose(); }
    },
    /** What the wind shows now (a test reads it). */
    sway: () => ({ t: winds[0]?.uWindT.value ?? 0, amp: winds[0]?.uWindAmp.value ?? 0, leaves: drift?.uniforms.uDriftOn.value ?? 0, meshes: winds.length }),
  };
}
