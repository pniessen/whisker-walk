// LEAF FLUTTER for the shared trees: a crown's leaves and tips move a little in the wind, the trunk and limbs never do. Each crown vertex carries `aBend`
// (0 on the trunk side, up to 1 at a leaf tip) and this patches the tree's foliage material to push it a few centimetres along the wind, out of step
// from tree to tree. One shared program (customProgramCacheKey), one shared clock: wind.js's WIND_CLOCK, which only advances when motion is allowed
// (reduced motion holds it at 0, so nothing moves). Build-time only, nothing per frame here.
import * as THREE from 'three';
import { WIND_CLOCK } from '../render/wind.js';

const NO_FLIP = THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''); // leaf cards are seen from both sides and lit by the normals they were built with

const REACH = 0.05; // metres a leaf tip travels at full bend

/** Patch a lit material so `aBend` vertices flutter, and its back faces light like its front ones. @param {import('three').Material} material */
export function flutterMaterial(material) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTreeT = WIND_CLOCK;
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', NO_FLIP);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aBend; uniform float uTreeT;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz;
  float a = sin(uTreeT * 2.3 + wp.x * 0.9 + wp.z * 0.7 + position.y * 1.6);
  float b = sin(uTreeT * 3.1 + wp.z * 1.3 - wp.x * 0.8 + position.x * 2.0);
  transformed.x += a * ${REACH} * aBend;
  transformed.z += b * ${REACH} * aBend;
  transformed.y += a * b * ${REACH * 0.4} * aBend;
}`);
  };
  material.customProgramCacheKey = () => 'treeflutter-v1';
}
