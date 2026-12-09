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
export const SHADE_DEPTH = 0.2; // how much the darkest shadow takes off the colour
export const SHADE_DEPTH_STILL = 0.1; // the same, standing still under reduced motion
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
  diffuseColor.rgb *= 1.0 - uShade.z * cloud;
}
`;

/**
 * Patch the moor's ground material and, when it moves, hang the clock on the
 * lake's update (walk.js drives it with the area's other water).
 * @param {import('three').Mesh} mesh the ground plane
 * @param {{ update(dt?: number): void } | undefined} clock a createWater handle
 * @param {{ quality?: string | { name?: string }, reducedMotion?: boolean }} opts
 */
export function addCloudShade(mesh, clock, { quality = 'high', reducedMotion = false } = {}) {
  const low = (typeof quality === 'string' ? quality : quality?.name) === 'low';
  if (low) return;
  // x travelled downwind, y where the field starts (seeded), z depth
  const shade = { value: new THREE.Vector3(0, hash01(SHADE_SALT, 1, 1) * 40, reducedMotion ? SHADE_DEPTH_STILL : SHADE_DEPTH) };
  const base = /** @type {import('three').MeshStandardMaterial} */ (mesh.material);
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
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShadeAt = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;');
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
  mesh.userData.cloudShade = shade.value;
  if (reducedMotion || !clock) return;
  const update = clock.update.bind(clock);
  let elapsed = 0;
  clock.update = (dt = 0) => {
    update(dt);
    elapsed += dt;
    shade.value.x = elapsed * SHADE_SPEED;
  };
}
