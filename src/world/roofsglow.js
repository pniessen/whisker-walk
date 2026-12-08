// The Rooftops' warm window flicker (beauty ROF-1; the smoke half is
// roofsair.js's). Some of the warm windows waver as by a fire and the TV
// windows jump with their programme: a patch on the windows' one material,
// driven by a per-vertex `aFlick` (kind, phase). No mesh, draw or texture.
// roofslife.js sets the clock; amplitude 0 (the build's, reduced motion, the
// low tiers) shows every window at its built brightness. Picked by hash01
// with its own salt: no random stream is drawn on. Slow on purpose (nothing
// changes more than twice a second), so it never strobes.
import * as THREE from 'three';
import { hash01 } from './warehouselook.js';
import { WINDOW_CELLS } from './roofsparts.js';

export const FLICKER = Object.freeze({
  salt: 541,
  share: 0.5, // of the warm windows that waver
  fireMid: 0.85, // a fire-lit window swings about this share of its built brightness,
  fire: 0.35, // this far each way (downwards mostly: a brighter pane only clips to white)
  fireRate: Object.freeze([5.2, 8.7]), // rad/s
  tv: Object.freeze([0.45, 1.35]), // a TV's dimmest and brightest
  tvRate: 1.7, // new pictures a second
});
export const FIRE = 1;
export const TV = 2;

// What the window `q` ({ x, y, z, cell }) does: [0 | FIRE | TV, phase].
/** @param {{ x: number, y: number, z: number, cell: number }} q */
export function flickerOf(q) {
  const light = WINDOW_CELLS[q.cell]?.light;
  const h = hash01(q.x + q.y, q.z, FLICKER.salt);
  const kind = light === 'tv' ? TV : light === 'warm' && h < FLICKER.share ? FIRE : 0;
  return [kind, kind ? hash01(q.z + q.y, q.x, FLICKER.salt + 2) * 2 * Math.PI : 0];
}

const f = (/** @type {number} */ x) => x.toFixed(3);

const GLSL = `
{
  float fk = 1.0;
  if (aFlick.x > 1.5) {
    float s = uFlickT * ${f(FLICKER.tvRate)} + aFlick.y;
    float a = fract(sin(floor(s) * 12.9898 + aFlick.y) * 43758.5453);
    float b = fract(sin((floor(s) + 1.0) * 12.9898 + aFlick.y) * 43758.5453);
    fk = mix(${f(FLICKER.tv[0])}, ${f(FLICKER.tv[1])}, mix(a, b, smoothstep(0.7, 1.0, fract(s))));
  } else if (aFlick.x > 0.5) {
    fk = ${f(FLICKER.fireMid)} + ${f(FLICKER.fire)} * (0.65 * sin(${f(FLICKER.fireRate[0])} * uFlickT + aFlick.y) + 0.35 * sin(${f(FLICKER.fireRate[1])} * uFlickT + 2.0 * aFlick.y));
  }
  vFlick = mix(1.0, fk, uFlickAmp);
}`;

// Marks the merged window panes (the first four vertices of the geometry per
// window of `windows`, in order; any after them stay steady) and patches their
// material. The uniforms go on material.userData.flicker. Returns `geometry`.
export function addWindowFlicker(
  /** @type {THREE.BufferGeometry} */ geometry,
  /** @type {{ x: number, y: number, z: number, cell: number }[]} */ windows,
  /** @type {THREE.Material} */ material,
) {
  const a = new Float32Array(geometry.attributes.position.count * 2);
  windows.forEach((q, i) => {
    const [kind, phase] = flickerOf(q);
    for (let c = 0; c < 4; c++) a.set([kind, phase], (i * 4 + c) * 2);
  });
  geometry.setAttribute('aFlick', new THREE.BufferAttribute(a, 2));
  const uniforms = { uFlickT: { value: 0 }, uFlickAmp: { value: 0 } };
  material.userData.flicker = uniforms;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec2 aFlick;
uniform float uFlickT;
uniform float uFlickAmp;
varying float vFlick;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>${GLSL}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying float vFlick;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance *= vFlick;`);
  };
  material.customProgramCacheKey = () => 'roofs-flicker-v1';
  return geometry;
}
