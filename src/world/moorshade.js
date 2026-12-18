import * as THREE from 'three';
import { hash01 } from './builder.js';
import { WIND_DIR } from '../render/clouds.js';

// =============================================================================
// MOR-2 (docs/beauty-backlog.md): the shadows of clouds sliding over the moor.
// A fragment-shader patch on the ground's own material (the pattern of
// seasidesheen.js): 0 meshes, 0 draws, 0 triangles, no textures. The shade is a
// soft, slow noise field in world xz, carried along the wind the clouds already
// use (render/clouds.js WIND_DIR) at SHADE_SPEED m/s, so a shadow crosses the
// ~100 m of playable ground in about a minute. It only DARKENS the ground's
// colour (a multiply), so dusk and rain, which retint the vertex colours and the
// material, carry it along. Its one random-looking number, where the field
// starts, comes from hash01. The field is a function of the clock and that seed
// alone, so every walk and both co-walkers see the same shadows.
//
// Low tier: not patched at all. Reduced motion: the clock never advances, and
// the shade stands still and fainter.
// =============================================================================

export const SHADE_SPEED = 1.7; // metres per second along the wind
export const SHADE_DEPTH = 0.4; // how much the darkest shadow takes off the colour (0.2 showed only when flipping before/after)
export const SHADE_DEPTH_STILL = 0.2; // the same, standing still under reduced motion
export const SHADE_AT_DUSK = 0.25; // the share of the depth left when the sun is low (its light is 0.8 of 3.0)
const SHADE_SALT = 2312;

const HEAD = /* glsl */`
uniform vec3 uShade; // x: metres travelled downwind, y: seed shift, z: depth
varying vec2 vShadeAt;
float shadeHash(vec2 p) { return fract(sin(dot(p, vec2(37.7, 191.3))) * 4291.17); }
float shadeNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(shadeHash(i), shadeHash(i + vec2(1.0, 0.0)), f.x),
             mix(shadeHash(i + vec2(0.0, 1.0)), shadeHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
`;

const FRAG = /* glsl */`
{
  vec2 q = (vShadeAt - vec2(${WIND_DIR[0].toFixed(2)}, ${WIND_DIR[1].toFixed(2)}) * uShade.x) * 0.034 + uShade.y;
  float n = shadeNoise(q) * 0.65 + shadeNoise(q * 2.3 + 7.1) * 0.35;
  float cloud = smoothstep(0.5, 0.74, n);
  // the sun's own light tells day from dusk (3.0 by day, 0.8 at dusk, dimmer in rain)
  float day = 1.0;
#if NUM_DIR_LIGHTS > 0
  day = smoothstep(1.0, 2.2, directionalLights[0].color.g);
#endif
  diffuseColor.rgb *= 1.0 - uShade.z * mix(${SHADE_AT_DUSK.toFixed(2)}, 1.0, day) * cloud;
}
`;

const VERT = /* glsl */`#include <begin_vertex>
vec4 shadeW = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
shadeW = instanceMatrix * shadeW;
#endif
vShadeAt = ( modelMatrix * shadeW ).xz;`;

/** @typedef {{ value: import('three').Vector3 }} ShadeUniform */

/**
 * Give a material the cloud shade, read from one shared uniform. It chains the
 * compile hook and program key the material already has (the grass's sway, the
 * dressing's patch), and survives the clone that dusk and rain make.
 * @param {import('three').MeshStandardMaterial} base
 * @param {ShadeUniform} shade
 */
export function shadeMaterial(base, shade) {
  if (base.userData.cloudShaded) return; // a material shared by two things is patched once
  base.userData.cloudShaded = true;
  const copy = base.clone.bind(base);
  const prevCompile = base.onBeforeCompile;
  const prevKey = base.customProgramCacheKey?.bind(base);
  /** @param {import('three').MeshStandardMaterial} mat */
  const patch = (mat) => {
    mat.onBeforeCompile = (shader, renderer) => {
      prevCompile?.call(mat, shader, renderer);
      shader.uniforms.uShade = shade;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vShadeAt;')
        .replace('#include <begin_vertex>', VERT);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>${HEAD}`)
        .replace('#include <color_fragment>', `#include <color_fragment>${FRAG}`);
    };
    mat.customProgramCacheKey = () => `${prevKey ? prevKey() : ''}|moor-cloud-shade`;
    // Dusk and rain put a clone on the mesh, and a plain clone drops the patch.
    mat.clone = function clone() {
      const c = copy().copy(this);
      patch(c);
      return c;
    };
  };
  patch(base);
}

// The field the last Moor built runs on, for what is made after the build (the
// grass: GRASS_HOOKS.shade). null on the low tier.
/** @type {ShadeUniform | null} */
let current = null;

/**
 * Darken props under the same shadow as the ground (heather, rocks): the same
 * field, so nothing glows inside a shadow. Nothing when the shade is off.
 * @param {import('three').Object3D} root a mesh or a group of them
 * @param {import('three').Mesh} ground the moor's ground plane
 */
export function shadeProps(root, ground) {
  const shade = ground.userData.cloudShadeUniform;
  if (!shade) return;
  root.traverse((o) => {
    const m = /** @type {import('three').Mesh} */ (o).material;
    if (!m || Array.isArray(m)) return;
    shadeMaterial(/** @type {import('three').MeshStandardMaterial} */ (m), shade);
  });
}

/**
 * The grass hook: the blades' material under the Moor's field, if it has one.
 * @param {import('three').Material} material
 */
export function shadeGrass(material) {
  if (current) shadeMaterial(/** @type {import('three').MeshStandardMaterial} */ (material), current);
}

/**
 * Patch the moor's ground material and, when it moves, hang the clock on the
 * lake's update (walk.js drives it with the area's other water).
 * @param {import('three').Mesh} mesh the ground plane
 * @param {{ update(dt?: number): void } | undefined} clock a createWater handle
 * @param {{ quality?: string | { name?: string }, reducedMotion?: boolean, salt?: number }} opts salt: another area's own field seed (the Moor's grass hook is then left alone)
 */
export function addCloudShade(mesh, clock, { quality = 'high', reducedMotion = false, salt = SHADE_SALT } = {}) {
  const low = (typeof quality === 'string' ? quality : quality?.name) === 'low';
  const moor = salt === SHADE_SALT;
  if (moor) current = null;
  if (low) return;
  // x travelled downwind, y where the field starts (seeded), z depth
  const shade = { value: new THREE.Vector3(0, hash01(salt, 1, 1) * 40, reducedMotion ? SHADE_DEPTH_STILL : SHADE_DEPTH) };
  shadeMaterial(/** @type {import('three').MeshStandardMaterial} */ (mesh.material), shade);
  if (moor) current = shade;
  mesh.userData.cloudShade = shade.value;
  mesh.userData.cloudShadeUniform = shade;
  if (reducedMotion || !clock) return;
  const update = clock.update.bind(clock);
  let elapsed = 0;
  clock.update = (dt = 0) => {
    update(dt);
    elapsed += dt;
    shade.value.x = elapsed * SHADE_SPEED;
  };
}
