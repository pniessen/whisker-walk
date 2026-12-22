// NATURE KIT, PLANTS: TREES NEVER HIDE THE CAT. The kit draws a whole wood as a few merged instanced meshes, so the walk's tree fade (src/treefade.js), which fades whole objects, cannot
// reach them. Instead every kit plant material (natureplantbase.js: plantMaterial) thins itself out with a stable screen-door (dither) pattern where it stands on the line from the camera
// to the cat: alpha-tested (discard), no blending, no sorting, no extra draw call. Two uniforms shared by every kit material, written once a walk frame by the tree fade (and by split screen
// per view): uClearLook (the cat's look point, xyz; w = strength 0..1) and uClearCam (the camera the hole is cut for). A frame drawn from any other camera (a map, a title, a thumbnail)
// is untouched, and strength is 0 with no walk. The rules agree with the tree fade: the same look point (CAT_LOOK_Y over the cat), what lies beyond the cat stays solid, and a soft edge
// (a trunk the camera swings past thins out over a band, not at a hard line). Low plants (under LOW_PLANT metres tall) only clear when the camera stands in them. Shadows are untouched
// (kit meshes never cast; their stand-ins do, and three.js's depth material has no hole). Guide: docs/nature-kit/plants.md, "Trees and the camera".
import * as THREE from 'three';

export const CLEAR_DOWN_S = 0.2; // strength 0 -> 1 as a walk starts (treefade.js FADE_DOWN_S)
export const LOW_PLANT = 0.9; // m: a plant no taller than this (grass, flowers, fern) keeps its cone hole off; only the camera-inside clearing applies
export const CAM_MATCH = 0.75; // m: a camera farther than this from uClearCam (another view) cuts no hole

/** The shared uniforms: one object, put into every kit plant shader. */
export const clearUniforms = {
  uClearLook: { value: new THREE.Vector4(0, 0, 0, 0) },
  uClearCam: { value: new THREE.Vector3(0, -1e5, 0) },
};

/** Aim the hole at one view: its camera's place and its cat's look point. Allocates nothing. @param {{ x: number, y: number, z: number }} cam @param {{ x: number, y: number, z: number }} look */
export function aimClear(cam, look) {
  const l = clearUniforms.uClearLook.value;
  clearUniforms.uClearCam.value.set(cam.x, cam.y, cam.z);
  l.x = look.x; l.y = look.y; l.z = look.z;
}

/** One walk frame (from the tree fade's update, after the camera's final place): aim at this cat and ease the strength in. Allocates nothing.
 * @param {number} dt @param {{ x: number, y: number, z: number }} cam @param {{ x: number, y: number, z: number }} look @param {boolean} [still] reduced motion: no easing */
export function stepClear(dt, cam, look, still = false) {
  aimClear(cam, look);
  const l = clearUniforms.uClearLook.value;
  l.w = still ? 1 : Math.min(1, l.w + Math.max(0, dt) / CLEAR_DOWN_S);
}

/** No walking cat (the walk ended): strength 0 and no camera, at once. */
export function resetClear() {
  clearUniforms.uClearLook.value.set(0, 0, 0, 0);
  clearUniforms.uClearCam.value.set(0, -1e5, 0);
}

// GLSL. The vertex part (after project_vertex: after the kit's own wind, so the hole follows the swaying leaf) passes the world place; the fragment part runs first thing in main().
const CLEAR_VERTEX = `#ifdef USE_INSTANCING
vClearW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
#else
vClearW = (modelMatrix * vec4(transformed, 1.0)).xyz;
#endif`;
const CLEAR_FRAGMENT_HEAD = `uniform vec4 uClearLook; uniform vec3 uClearCam; uniform float uClearTall; varying vec3 vClearW;
float clearDither(vec2 p) { vec2 a = mod(floor(p), 4.0); vec2 b = floor(a * 0.5); return fract(b.x * 0.5 + b.y * b.y * 0.75) * 0.25 + fract(a.x * 0.5 + a.y * a.y * 0.75) + 0.03125; }`;
// The hole: a cone from the camera through the cat (cleared within CONE[0] m of the line at the cat, soft out to CONE[1], narrowing toward the camera), ending before the cat (solid again over
// SHY[0] to SHY[1] m short of the look point, so nothing beyond her clears), plus a sphere round the camera (what it stands inside of: cleared within NEAR[0] m, soft to NEAR[1]; the
// same rule ends it before the cat when the camera is close to her).
// On the line at most DOTS of the dots go (a faint trace stays); round the lens all of them (a trace there would be a haze over the whole screen: the tree fade
// takes a close tree's foliage to 0 too, FOLIAGE_NEAR_OPACITY). clearHole below is the same sum in JavaScript (the tests read it).
export const CONE = [0.7, 1.4], SHY = [0.6, 0.15], NEAR = [0.9, 1.9], NEAR_TALL = [1.4, 3.0], DOTS = 0.85; // a tree crown 2 to 3 m from the lens still fills the screen: tall plants clear wider round the camera
const f = (/** @type {number} */ n) => n.toFixed(2);
const CLEAR_FRAGMENT = `if (uClearLook.w > 0.0 && distance(cameraPosition, uClearCam) < ${f(CAM_MATCH)}) {
  vec3 toL = uClearLook.xyz - cameraPosition; float dL = max(length(toL), 0.001); vec3 dir = toL / dL;
  vec3 toP = vClearW - cameraPosition; float s = dot(toP, dir); float k = max(s, 0.0) / dL;
  float cone = (1.0 - smoothstep(${f(CONE[0])} * k, ${f(CONE[1])} * k + 0.05, length(toP - dir * s))) * step(0.0, s) * uClearTall;
  vec2 nr = mix(vec2(${f(NEAR[0])}, ${f(NEAR[1])}), vec2(${f(NEAR_TALL[0])}, ${f(NEAR_TALL[1])}), uClearTall);
  float hole = max(cone * ${f(DOTS)}, 1.0 - smoothstep(nr.x, nr.y, length(toP))) * (1.0 - smoothstep(dL - ${f(SHY[0])}, dL - ${f(SHY[1])}, s)) * uClearLook.w;
  if (hole > clearDither(gl_FragCoord.xy)) discard;
}`;

/** Puts the hole into a shader being compiled (an onBeforeCompile's shader): the shared uniforms, the material's own `uClearTall` ({ value: 1 } a tree, 0 a low plant).
 * @param {{ uniforms: Record<string, { value: unknown }>, vertexShader: string, fragmentShader: string }} shader @param {{ value: number }} tall */
export function clearShader(shader, tall) {
  Object.assign(shader.uniforms, clearUniforms, { uClearTall: tall });
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vClearW;').replace('#include <project_vertex>', `#include <project_vertex>\n${CLEAR_VERTEX}`);
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${CLEAR_FRAGMENT_HEAD}`).replace('#include <clipping_planes_fragment>', `${CLEAR_FRAGMENT}\n#include <clipping_planes_fragment>`);
}

/** A world's own tree material (not the kit's) that should clear the same way: one line, `viewClearMaterial(material)`. Keeps any onBeforeCompile it had. @template {THREE.Material} M @param {M} material @returns {M} */
export function viewClearMaterial(material) {
  const before = material.onBeforeCompile.bind(material), key = material.customProgramCacheKey.bind(material), tall = { value: 1 };
  material.onBeforeCompile = (shader, renderer) => { before(shader, renderer); clearShader(shader, tall); };
  material.customProgramCacheKey = () => `${key()}|viewclear`;
  return material;
}

const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The share of a point's dots that go (0..1) for a camera, the uniforms as they stand, and a point of a tall (1) or low (0) plant: CLEAR_FRAGMENT's sum.
 * @param {{ x: number, y: number, z: number }} cam @param {{ x: number, y: number, z: number }} p @param {number} [tall] */
export function clearHole(cam, p, tall = 1) {
  const l = clearUniforms.uClearLook.value, c = clearUniforms.uClearCam.value;
  if (!(l.w > 0) || Math.hypot(cam.x - c.x, cam.y - c.y, cam.z - c.z) >= CAM_MATCH) return 0;
  const lx = l.x - cam.x, ly = l.y - cam.y, lz = l.z - cam.z, dL = Math.max(Math.hypot(lx, ly, lz), 0.001), px = p.x - cam.x, py = p.y - cam.y, pz = p.z - cam.z;
  const s = (px * lx + py * ly + pz * lz) / dL, k = Math.max(s, 0) / dL, off = Math.hypot(px - (lx / dL) * s, py - (ly / dL) * s, pz - (lz / dL) * s);
  const cone = (1 - smooth(CONE[0] * k, CONE[1] * k + 0.05, off)) * (s >= 0 ? 1 : 0) * tall;
  const n0 = NEAR[0] + (NEAR_TALL[0] - NEAR[0]) * tall, n1 = NEAR[1] + (NEAR_TALL[1] - NEAR[1]) * tall;
  return Math.max(cone * DOTS, 1 - smooth(n0, n1, Math.hypot(px, py, pz))) * (1 - smooth(dL - SHY[0], dL - SHY[1], s)) * l.w;
}
