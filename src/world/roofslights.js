import * as THREE from 'three';
import { hash01 } from './warehouselook.js';

// =============================================================================
// THE ROOFTOPS' STRING LIGHTS (beauty ROF-4). Two or three strings of small
// bulbs hang between pairs of neighbouring TV aerials, so the skyline is no
// longer a set of separate islands. Each is a sagging catenary of fine dark
// wire (roofs.js hands in the aerials' own mast tops, so every end sits on a
// mast) with 12 to 16 bulbs of 4 cm below it, warm white, amber and soft pink
// in turn (octahedra: never a star). They hang well over the cat's heads: the
// strings' lowest point is at least LIGHTS.clear above any walkable roof, so
// no path, perch or jump changes. By day a bulb is a dull little glass drop;
// as the evening deepens it glows warm (by the same eveningAt the windows
// use, roofslife.js hands it in), each bulb on its own slow phase. Off at full day.
// ONE merged mesh for the wires and the bulbs (wires first, so a low tier can
// draw the wires alone), a MeshBasicMaterial (no light, no caster); a patch
// on it reads a per-vertex (bulb, phase). The module reads no clock and draws
// no random number: the hour is handed in, every pick is hash01's.
// =============================================================================

export const LIGHTS = Object.freeze({
  salt: 577,
  strings: 3, // at most
  span: Object.freeze([3, 12]), // m, a pair of masts this far apart (along x) gets a string
  bulbs: Object.freeze([12, 16]), // per string, by its span
  bulb: 0.04, // m, a bulb's size (octahedron radius)
  hang: 0.035, // m, the bulb's centre below the wire
  wire: 0.007, // m, the wire's radius
  clear: 1.4, // m, at least this over any walkable roof, perch or collectible
  sagPerSpan: 0.07, // the middle's drop as a share of the span,
  sagMax: 0.7, // up to this many m
  stiff: 1.6, // the catenary's k: larger hangs in a deeper curve with steeper ends
  segments: 16, // per string, the wire's straight pieces
  colors: Object.freeze([0xfff0d0, 0xffb347, 0xff9cb8]), // warm white, amber, soft pink
  wireColor: 0x26272b,
  dull: 0.4, // a bulb's brightness by day
  lit: 1.35, // and at full dusk (a little over: it glows)
  shimmer: 0.12, // each way about the lit value
  rate: 0.9, // rad/s: a swell every 7 s
});

// How far below the chord a string hangs, `t` (0..1) along it: a catenary,
// 0 at both ends and `depth` in the middle. Pure.
export function sag(/** @type {number} */ t, /** @type {number} */ depth, k = LIGHTS.stiff) {
  return (depth * (Math.cosh(k) - Math.cosh(k * (2 * t - 1)))) / (Math.cosh(k) - 1);
}

/** @typedef {{ x: number, y: number, z: number }} P3 */
// The middle's drop for a string of this span (m).
export const depthOf = (/** @type {number} */ span) => Math.min(LIGHTS.sagMax, LIGHTS.sagPerSpan * span);

// The strings: neighbouring masts (by x) in pairs, each pair a fit distance
// apart. `masts`: the aerials' mast tops. Returns [{ a, b, n, depth }], a left of b.
export function planStrings(/** @type {P3[]} */ masts) {
  const sorted = [...masts].sort((p, q) => p.x - q.x);
  const out = [];
  for (let i = 0; i + 1 < sorted.length && out.length < LIGHTS.strings; i += 2) {
    const [a, b] = [sorted[i], sorted[i + 1]];
    const span = Math.hypot(b.x - a.x, b.z - a.z);
    if (span < LIGHTS.span[0] || span > LIGHTS.span[1]) continue;
    const [lo, hi] = LIGHTS.bulbs;
    const n = Math.max(lo, Math.min(hi, Math.round(span / 0.65)));
    out.push({ a: { x: a.x, y: a.y, z: a.z }, b: { x: b.x, y: b.y, z: b.z }, n, depth: depthOf(span) });
  }
  return out;
}

// The wire's height at `t` along a string.
export function pointAt(/** @type {{ a: P3, b: P3, depth: number }} */ s, /** @type {number} */ t) {
  return { x: s.a.x + (s.b.x - s.a.x) * t, y: s.a.y + (s.b.y - s.a.y) * t - sag(t, s.depth), z: s.a.z + (s.b.z - s.a.z) * t };
}

// The dusk factor the lights are lit by, 0 (dull, off) .. 1 (full glow): the
// evening's own eveningAt(walk second) (0 at sunset, 1 at dusk), handed in.
export const duskOf = (/** @type {number} */ evening) => Math.max(0, Math.min(1, evening));

// A three-sided open prism from p to q (a wire), as flat triangles.
function prism(/** @type {P3} */ p, /** @type {P3} */ q, /** @type {number} */ r, /** @type {number[]} */ out) {
  const d = new THREE.Vector3(q.x - p.x, q.y - p.y, q.z - p.z).normalize();
  const n1 = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize();
  const n2 = new THREE.Vector3().crossVectors(d, n1).normalize();
  const ring = (/** @type {P3} */ c) => [0, 1, 2].map((k) => {
    const a = (k / 3) * 2 * Math.PI;
    return [c.x + (n1.x * Math.cos(a) + n2.x * Math.sin(a)) * r, c.y + (n1.y * Math.cos(a) + n2.y * Math.sin(a)) * r, c.z + (n1.z * Math.cos(a) + n2.z * Math.sin(a)) * r];
  });
  const [A, B] = [ring(p), ring(q)];
  for (let k = 0; k < 3; k++) {
    const j = (k + 1) % 3;
    out.push(...A[k], ...A[j], ...B[k], ...A[j], ...B[j], ...B[k]);
  }
}

const GLSL = `
{
  float lamp = aLamp.x;
  float swell = 1.0 + uLampAmp * ${LIGHTS.shimmer.toFixed(3)} * sin(${LIGHTS.rate.toFixed(3)} * uLampT + aLamp.y);
  vColor.rgb *= mix(1.0, mix(${LIGHTS.dull.toFixed(3)}, ${LIGHTS.lit.toFixed(3)} * swell, uLampDusk), lamp);
}`;

// The one mesh for `strings` (planStrings'), or null where there are none.
// userData.lights: { uLampDusk, uLampT, uLampAmp } (uniform boxes, the life
// sets them) and wireVerts (a low tier draws only the first that many).
export function stringLights(/** @type {ReturnType<typeof planStrings>} */ strings) {
  if (!strings.length) return null;
  const wires = /** @type {number[]} */ ([]);
  const bulbs = /** @type {number[]} */ ([]);
  const bulbColor = /** @type {number[]} */ ([]);
  const bulbPhase = /** @type {number[]} */ ([]);
  const oct = new THREE.OctahedronGeometry(LIGHTS.bulb, 0); // three's octahedron is already flat triangles
  const op = oct.attributes.position;
  strings.forEach((s, si) => {
    for (let k = 0; k < LIGHTS.segments; k++) prism(pointAt(s, k / LIGHTS.segments), pointAt(s, (k + 1) / LIGHTS.segments), LIGHTS.wire, wires);
    const turn = Math.floor(hash01(si, 1, LIGHTS.salt) * LIGHTS.colors.length);
    for (let i = 1; i <= s.n; i++) {
      const c = pointAt(s, i / (s.n + 1));
      const col = new THREE.Color(LIGHTS.colors[(i + turn) % LIGHTS.colors.length]);
      const phase = hash01(si * 31 + i, 2, LIGHTS.salt) * 2 * Math.PI;
      for (let v = 0; v < op.count; v++) {
        bulbs.push(c.x + op.getX(v), c.y - LIGHTS.hang + op.getY(v), c.z + op.getZ(v));
        bulbColor.push(col.r, col.g, col.b);
        bulbPhase.push(1, phase);
      }
    }
  });
  const wireVerts = wires.length / 3;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([...wires, ...bulbs], 3));
  const wc = new THREE.Color(LIGHTS.wireColor);
  const colors = [];
  for (let v = 0; v < wireVerts; v++) colors.push(wc.r, wc.g, wc.b);
  geo.setAttribute('color', new THREE.Float32BufferAttribute([...colors, ...bulbColor], 3));
  geo.setAttribute('aLamp', new THREE.Float32BufferAttribute([...new Array(wireVerts * 2).fill(0), ...bulbPhase], 2));
  const uniforms = { uLampDusk: { value: 0 }, uLampT: { value: 0 }, uLampAmp: { value: 0 } };
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec2 aLamp;
uniform float uLampDusk;
uniform float uLampT;
uniform float uLampAmp;`)
      .replace('#include <color_vertex>', `#include <color_vertex>${GLSL}`);
  };
  mat.customProgramCacheKey = () => 'roofs-string-lights-v1';
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'roofsStringLights';
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.userData.noCast = true;
  mesh.userData.noMerge = true;
  mesh.userData.strings = strings;
  mesh.userData.lights = { ...uniforms, wireVerts, allVerts: geo.attributes.position.count };
  return mesh;
}

// What the life does each frame (and the tests): the dusk factor from
// `evening` (eveningAt), the clock `walk` (s), `still` (reduced motion or a
// low tier: lit and steady) and `wiresOnly` (a low tier: no bulbs drawn).
export function setLights(/** @type {THREE.Mesh} */ mesh, /** @type {{ evening: number, walk: number, still: boolean, wiresOnly: boolean }} */ s) {
  const L = mesh.userData.lights;
  L.uLampDusk.value = duskOf(s.evening);
  L.uLampT.value = s.walk;
  L.uLampAmp.value = s.still ? 0 : 1;
  mesh.geometry.setDrawRange(0, s.wiresOnly ? L.wireVerts : L.allVerts);
}
