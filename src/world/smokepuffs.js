// Chimney smoke's shared parts (the Rooftops, roofsair.js; the Farm,
// farmsmoke.js): a puff's fixed shape, the soft material, the one InstancedMesh
// and the per-frame write of one puff into it. Each place says for itself where
// a puff is at a walk second.
import * as THREE from 'three';
import { withLocalUuids } from './localuuids.js';
import { hash01 } from './warehouselook.js';

/** @typedef {{ x: number, y: number, z: number }} Pos3 */ /** @typedef {Pos3 & { s: number, a: number }} Puff */
const TAU = Math.PI * 2;
// Each puff's fixed shape: a turn and a slight squash (x, y, z scale ranges)
const SHAPE = Object.freeze({ x: Object.freeze([0.85, 1.15]), y: Object.freeze([0.75, 0.95]), z: Object.freeze([0.85, 1.15]) });
const SALT = Object.freeze({ turn: 79, squash: 89 });

// Puff `i` of `pot`'s fixed shape, as a column-major 3x3 (its turn times its
// squash) into `out` (9 numbers) from `o`. Pure.
/** @param {Pos3} pot @param {number} i */ export function puffShape(pot, i,out = new Float32Array(9), o = 0) {
  const h = (/** @type {number} */ salt, /** @type {number} */ k) => hash01(pot.x + i + 0.37 * k, pot.z - k, salt);
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(h(SALT.turn, 0) * TAU, h(SALT.turn, 1) * TAU, h(SALT.turn, 2) * TAU));
  const sq = [SHAPE.x, SHAPE.y, SHAPE.z].map(([lo, hi], k) => lo + (hi - lo) * h(SALT.squash, k));
  const e = m.elements;
  for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) out[o + c * 3 + r] = e[c * 4 + r] * sq[c];
  return out;
}

// The puff's material: soft, its normals the sphere's (smooth), its alpha the
// instance's aFade, and the rim fading out so the silhouette's facets vanish.
function smokeMaterial(/** @type {number} */ color, /** @type {number} */ opacity) {
  const material = new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: 0, flatShading: false, transparent: true, opacity, depthWrite: false });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
attribute float aFade;
varying float vFade;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vFade = aFade;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying float vFade;`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
diffuseColor.a *= vFade * smoothstep(0.1, 0.8, abs(dot(normalize(vNormal), normalize(vViewPosition))));`);
  };
  material.customProgramCacheKey = () => 'roofs-smoke-v1';
  return material;
}

// One InstancedMesh of `count` puffs, each an icosahedron (20 triangles) with
// smooth normals, made on the local uuid stream `stream`. `fade` is the array
// behind its aFade.
/** @param {{ name: string, stream: string, count: number, color: number, opacity: number }} look */ export function puffMesh({ name, stream, count, color, opacity }) {
  const fade = new Float32Array(count);
  const mesh = withLocalUuids(stream, () => {
    const geometry = new THREE.IcosahedronGeometry(1, 0);
    // on a unit icosahedron the sphere's normal at a vertex is the vertex
    geometry.setAttribute('normal', new THREE.BufferAttribute(geometry.attributes.position.array.slice(), 3));
    const m = new THREE.InstancedMesh(geometry, smokeMaterial(color, opacity), count);
    geometry.setAttribute('aFade', new THREE.InstancedBufferAttribute(fade, 1).setUsage(THREE.DynamicDrawUsage));
    m.name = name;
    m.castShadow = false;
    m.receiveShadow = false;
    m.userData.noCast = true;
    m.frustumCulled = false; // S12: always one draw
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    return m;
  });
  return { mesh, fade };
}

// Puff `at` (its place and radius), with the fixed shape at `shapes[k * 9]`,
// straight into instance `k` of the matrix array `e` (column-major). Allocates
// nothing.
/** @param {THREE.TypedArray | number[]} e @param {number} k @param {Float32Array} shapes @param {Puff} at */ export function writePuff(e, k, shapes, at) {
  const o = k * 16;
  const q = k * 9;
  for (let c = 0; c < 3; c++) {
    e[o + c * 4] = shapes[q + c * 3] * at.s;
    e[o + c * 4 + 1] = shapes[q + c * 3 + 1] * at.s;
    e[o + c * 4 + 2] = shapes[q + c * 3 + 2] * at.s;
    e[o + c * 4 + 3] = 0;
  }
  e[o + 12] = at.x;
  e[o + 13] = at.y;
  e[o + 14] = at.z;
  e[o + 15] = 1;
}
