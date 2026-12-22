// Skyreach beauty pass "wind and motion" (round two): the meadow tussocks that already stand on the arrival island (skyreachfirst.js) lean and ripple in slow gusts travelling across
// the island, with the nature kit's wind (the same direction and pace as natureplantbase.js and src/render/grass.js). No new plant and no new geometry: this is only a small vertex
// sway in the tussock material's shader. A blade's root stays in the ground and its tip leads (weight = height squared), so every blade moves exactly as much as the part of it that
// is there; the stones are a different material and stay still. Moved by the walk's clock (update), so it costs nothing per frame beyond one uniform. Under reduced motion the clock is
// never advanced: the tussocks hold one gentle mid-breeze lean and nothing is in mid-air. No light, no collider, nothing a cat could bump moves (the grass is soft).
import * as THREE from 'three';
import { WIND_DIR } from '../render/winddir.js';

const SWAY_FREQ = 1.9; // the kit's pace (rad/s)
const STILL_T = 7.3; // the frozen frame under reduced motion
export const GRASS_WIND = Object.freeze({ amp: 0.42, reach: 0.5 }); // tip lean in metres at a gust peak, and the height (m) at which a blade is fully free

/**
 * Patch a vertex-coloured material so its geometry sways with the kit's gusts. Returns the clock: `set(t)` moves the grass to walk time t (a no-op when `still`).
 * @param {THREE.Material} material @param {boolean} still
 */
export function windyGrass(material, still) {
  const uni = { uTime: { value: still ? STILL_T : 0 }, uWind: { value: new THREE.Vector2(WIND_DIR[0], WIND_DIR[1]) }, uAmp: { value: GRASS_WIND.amp } };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uni);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
uniform float uTime; uniform vec2 uWind; uniform float uAmp;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz;
  float w = clamp(position.y / ${GRASS_WIND.reach.toFixed(2)}, 0.0, 1.0);
  w *= w;
  float ph = dot(wp.xz, uWind) * 0.23 - uTime * ${SWAY_FREQ.toFixed(2)};
  float gust = 0.62 + 0.38 * sin(ph) + 0.16 * sin(ph * 2.3 + 1.7);
  float flutter = sin(uTime * 3.4 + wp.x * 1.9 + wp.z * 1.3 + position.y * 5.0);
  vec2 off = uWind * (gust * uAmp * w) + vec2(-uWind.y, uWind.x) * (flutter * uAmp * 0.2 * w);
  transformed.xz += off;
  transformed.y -= length(off) * 0.4 * w;
}`);
  };
  material.customProgramCacheKey = () => 'skyreach-grasswind-v1';
  return { uniforms: uni, set(/** @type {number} */ t) { if (!still) uni.uTime.value = t; } };
}
