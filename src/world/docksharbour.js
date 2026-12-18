import * as THREE from 'three';
import { mulberry32 } from '../rng.js';

// =============================================================================
// Harbour things at cat height (docs/beauty-backlog.md DCK-3 and DCK-4). Coils
// of rope, painted shipping boards and crate stencils (pictures only, no
// words), fish crates that drip now and then, and gull feathers drifting down.
// No mesh of its own: dressDocks folds these parts into the docksDressing
// mesh. No collider, perch or record. Boards and stencils lie flat on things
// that are already there; the coils are low heaps off every path and gameplay
// point (test/docksdressing.test.js walks them). Placement variation comes from this
// file's own seeded stream, never Math.random. The drip and the feathers move
// in the dressing's vertex shader (harbourShader), so nothing is done or
// allocated per frame, and under reduced motion (no shader patch) a drop hangs
// at the lip and the feathers lie on the cobbles. The LOW rungs draw fewer.
// No four-point star and no cue gold (src/cues.js).
// =============================================================================

export const HARBOUR_SEED = 0x4a2b07;

const ROPE_HEX = [0xd2ad6e, 0x86663c, 0xb9935a];
const INK = 0x1f2a44, CREAM = 0xf4ead2, RED = 0xc2452f, TEAL = 0x2f7f86, FRAME = 0x4a3626;

// ---- where -------------------------------------------------------------------

// Coils of rope on the cobbles. The first `LOW_COILS` are the ones LOW keeps.
export const COILS = Object.freeze([
  { x: 3.0, z: -29.3 }, { x: -3.0, z: -17.6 }, { x: 8.4, z: 11.8 },
  { x: -8.0, z: 11.4 }, { x: 18.0, z: -18.2 },
].map((c) => Object.freeze(c)));
export const LOW_COILS = 3;
export const COIL_R = 0.55;

// A face to paint on: its middle, the way it looks (yaw 0 is +z), and the
// picture. Boards (a framed panel) hang on the fish shed and the containers.
/** @typedef {{ name?: string, rung?: number } | string | undefined} Quality */
/** @typedef {'fish' | 'anchor' | 'arrows' | 'boat' | 'crab'} Pic */
/** @typedef {{ x: number, y: number, z: number, yaw: number, pic: Pic, ink: number }} Face */
/** @typedef {Face & { w: number, h: number }} Stencil */
/** @typedef {number[][][]} Polys */
/** @typedef {typeof DRIPS[number]} Drip */
const N = Math.PI, E = Math.PI / 2, W = -Math.PI / 2, S = 0;
export const BOARDS = Object.freeze(/** @type {(Face & { ground: number })[]} */ ([
  { x: 6.5, y: 0.66, z: -26.14, yaw: N, pic: 'fish', ground: CREAM, ink: TEAL },       // the fish shed, facing the spawn
  { x: 24, y: 0.8, z: -22.31, yaw: N, pic: 'anchor', ground: CREAM, ink: INK },        // a yard container
  { x: -22.5, y: 0.8, z: -15.31, yaw: N, pic: 'boat', ground: CREAM, ink: RED },       // the container by the crane
  { x: -14, y: 0.8, z: 28.69, yaw: N, pic: 'arrows', ground: CREAM, ink: RED },        // the north container
  { x: 17.69, y: 0.8, z: 24, yaw: W, pic: 'crab', ground: CREAM, ink: RED },           // by the north road
  { x: -28.69, y: 0.8, z: -9, yaw: E, pic: 'anchor', ground: CREAM, ink: TEAL },       // the west yard
]).map((f) => Object.freeze(f)));

// docks.js's market stalls (x, z, rot): a fish painted on each counter's faces.
const STALLS = [[-25.0, -19.0, 0.35], [-13.2, -9.4, 0.3], [-8.6, -13.2, -0.2], [-3.0, -9.0, 0.1],
  [2.6, -12.6, -0.35], [10.2, -9.4, 0.2], [15.0, -13.0, -0.15], [20.4, -9.6, 0.25]];
// docks.js's three climbing crates (x, z, size, middle height): a stencil a side.
const CRATES = [[16.2, 9.2, 1.1, 0.58], [4.0, -20.2, 1.0, 0.56], [-19.6, -16.6, 1.0, 0.65]];
/** @type {Pic[]} */
const CRATE_PICS = ['anchor', 'arrows', 'fish', 'boat'];

export function stencilsOf(low = false) {
  const out = /** @type {Stencil[]} */ ([]);
  STALLS.forEach(([x, z, rot], i) => {
    for (const side of low ? [N] : [S, N]) {
      const yaw = rot + side;
      out.push({ x: x + Math.sin(yaw) * 0.508, y: 0.39, z: z + Math.cos(yaw) * 0.508, yaw, pic: i % 3 === 1 ? 'crab' : 'fish', ink: CREAM, w: 0.95, h: 0.56 });
    }
  });
  for (const [x, z, size, y] of CRATES) {
    [S, E, N, W].forEach((yaw, k) => {
      if (low && k % 2) return;
      const o = size / 2 + 0.008;
      out.push({ x: x + Math.sin(yaw) * o, y, z: z + Math.cos(yaw) * o, yaw, pic: CRATE_PICS[k], ink: INK, w: 0.72, h: 0.72 });
    });
  }
  return out;
}

// Fish crates on two market counters, hanging over the front edge: [stall].
export const DRIPS = Object.freeze([3, 5].map((i) => {
  const [x, z, rot] = STALLS[i], yaw = rot + N;
  // local x -0.42 of the counter's front face
  const at = (/** @type {number} */ u, /** @type {number} */ o) => ({ x: x + Math.cos(yaw) * u + Math.sin(yaw) * o, z: z - Math.sin(yaw) * u + Math.cos(yaw) * o });
  return Object.freeze({ yaw, tray: Object.freeze(at(0.42, 0.46)), lip: Object.freeze(at(0.42, 0.68)), y: 0.74 });
}));

// Where the drifting feathers come to rest.
export const FEATHERS = Object.freeze([{ x: 1.9, z: -29.8 }, { x: 5.2, z: -5.3 }, { x: -2.9, z: 10.6 }].map((f) => Object.freeze(f)));
export const FEATHER_FALL = 1.9;

// LOW and the rungs under it draw fewer.
export const harbourLow = (/** @type {Quality} */ quality) => typeof quality === 'object' && (quality.name === 'low' || (quality.rung ?? 0) >= 3);

export function harbourItems() {
  return COILS.map((c) => ({ x: c.x, z: c.z, r: COIL_R, what: 'coil' }));
}

// ---- geometry ----------------------------------------------------------------

// Non-indexed, one colour, position / normal / color: the dressing's attributes.
function tint(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  g.deleteAttribute('uv');
  const c = new THREE.Color(hex);
  const col = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < col.length; i += 3) col.set([c.r, c.g, c.b], i);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// Flat convex polygons ([u, v] counter-clockwise, in a unit square) on a face.
const rect = (/** @type {number} */ u0, /** @type {number} */ v0, /** @type {number} */ u1, /** @type {number} */ v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
/** @type {Record<Pic, Polys>} */
const PICTURES = {
  fish: [
    [[-0.28, 0], [-0.14, -0.22], [0.14, -0.27], [0.4, -0.1], [0.46, 0], [0.4, 0.1], [0.14, 0.27], [-0.14, 0.22]],
    [[-0.5, -0.27], [-0.24, 0], [-0.5, 0.27]],
  ],
  anchor: [
    rect(-0.055, -0.34, 0.055, 0.24), rect(-0.25, 0.1, 0.25, 0.2),
    [[0, 0.22], [0.13, 0.35], [0, 0.48], [-0.13, 0.35]],
    [[0, -0.48], [0, -0.3], [-0.34, -0.08], [-0.38, -0.2]],
    [[0, -0.48], [0.38, -0.2], [0.34, -0.08], [0, -0.3]],
    [[-0.46, -0.2], [-0.28, -0.14], [-0.38, 0.06]],
    [[0.28, -0.14], [0.46, -0.2], [0.38, 0.06]],
  ],
  arrows: [-0.22, 0.22].flatMap((u) => [
    rect(u - 0.07, -0.34, u + 0.07, 0.08), [[u - 0.18, 0.08], [u + 0.18, 0.08], [u, 0.4]],
  ]).concat([rect(-0.44, -0.46, 0.44, -0.38)]),
  boat: [
    [[-0.3, -0.38], [0.3, -0.38], [0.46, -0.14], [-0.46, -0.14]],
    rect(-0.02, -0.14, 0.04, 0.42),
    [[0.08, -0.06], [0.4, -0.06], [0.08, 0.38]],
    [[-0.34, -0.06], [-0.06, -0.06], [-0.06, 0.28]],
  ],
  crab: [
    [[-0.24, -0.16], [0.24, -0.16], [0.3, 0], [0.18, 0.14], [-0.18, 0.14], [-0.3, 0]],
    ...[-1, 1].flatMap((s) => [
      [[s * 0.34, 0.14], [s * 0.48, 0.26], [s * 0.38, 0.42], [s * 0.26, 0.28]],
      rect(s * 0.28 - 0.04, 0.02, s * 0.28 + 0.04, 0.2),
      rect(s * 0.36 - 0.09, -0.12, s * 0.36 + 0.09, -0.05),
      rect(s * 0.32 - 0.09, -0.27, s * 0.32 + 0.09, -0.2),
      rect(s * 0.1 - 0.035, 0.14, s * 0.1 + 0.035, 0.27),
    ]),
  ],
};

// `polys` as triangles on the face f (w x h metres, `out` proud of it). A
// mirrored polygon (the crab's left half) is wound back to face outward.
function onFace(/** @type {Face} */ f, /** @type {Polys} */ polys, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ out, /** @type {number} */ hex) {
  const cos = Math.cos(f.yaw), sin = Math.sin(f.yaw);
  const pos = /** @type {number[]} */ ([]);
  const put = (/** @type {number[]} */ [u, v]) => pos.push(f.x + cos * u * w + sin * out, f.y + v * h, f.z - sin * u * w + cos * out);
  for (const p of polys) {
    let area = 0;
    for (let i = 0; i < p.length; i++) {
      const [a, b] = p[i], [c, d] = p[(i + 1) % p.length];
      area += a * d - c * b;
    }
    const q = area < 0 ? [...p].reverse() : p;
    for (let i = 1; i < q.length - 1; i++) { put(q[0]); put(q[i]); put(q[i + 1]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return tint(g, hex);
}

// A fish's eye, a hair proud of its body, in the colour of what is behind it.
const EYE = [[[0.3, -0.005], [0.34, 0.045], [0.3, 0.095], [0.26, 0.045]]];

function boardParts(/** @type {THREE.BufferGeometry[]} */ parts, /** @type {typeof BOARDS[number]} */ f) {
  const w = 1.5, h = 0.98;
  const slab = (/** @type {number} */ sw, /** @type {number} */ sh, /** @type {number} */ d, /** @type {number} */ o, /** @type {number} */ hex) => tint(new THREE.BoxGeometry(sw, sh, d), hex)
    .rotateY(f.yaw).translate(f.x + Math.sin(f.yaw) * o, f.y, f.z + Math.cos(f.yaw) * o);
  parts.push(slab(w, h, 0.05, 0, FRAME), slab(w - 0.14, h - 0.14, 0.02, 0.025, f.ground));
  parts.push(onFace(f, PICTURES[f.pic], 1.05, 0.74, 0.04, f.ink));
  if (f.pic === 'fish') parts.push(onFace(f, EYE, 1.05, 0.74, 0.044, f.ground));
}

function stencilParts(/** @type {THREE.BufferGeometry[]} */ parts, /** @type {Stencil} */ f) {
  parts.push(onFace(f, PICTURES[f.pic], f.w, f.h, 0, f.ink));
  if (f.pic === 'fish') parts.push(onFace(f, EYE, f.w, f.h, 0.004, f.ink === INK ? CREAM : FRAME));
}

// Three turns of hemp laid on one another and the loose end trailing off.
function coilParts(/** @type {THREE.BufferGeometry[]} */ parts, /** @type {typeof COILS[number]} */ c, /** @type {() => number} */ rand) {
  const turn = rand() * Math.PI * 2;
  [[0.37, 0.058, 0.045, 0], [0.245, 0.058, 0.05, 1], [0.29, 0.056, 0.145, 2]].forEach(([R, t, y, k]) => {
    parts.push(tint(new THREE.TorusGeometry(R, t, 4, 11), ROPE_HEX[k])
      .rotateX(Math.PI / 2).rotateY(turn + k).translate(c.x + (rand() - 0.5) * 0.04, y, c.z + (rand() - 0.5) * 0.04));
  });
  const cos = Math.cos(turn), sin = Math.sin(turn);
  const piece = (/** @type {number} */ len, /** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ yaw, /** @type {number} */ hex) => parts.push(tint(new THREE.BoxGeometry(len, 0.07, 0.1), hex)
    .rotateY(turn + yaw).translate(c.x + cos * u + sin * v, 0.04, c.z - sin * u + cos * v));
  piece(0.3, 0.06, 0.39, 0.18, ROPE_HEX[0]);
  piece(0.1, 0.25, 0.35, 0.18, RED); // the whipping on the end
}

// ---- what moves ----------------------------------------------------------------
// aLife per vertex: xyz is the pivot, w is kind + phase. Kind 1 the drop, 2 the
// ring it makes, 3 a feather. 0 holds still. dressDocks calls holdStill on
// every part it merges, its own and these.
export const holdStill = (/** @type {THREE.BufferGeometry} */ geo) => { if (!geo.attributes.aLife) living(geo, 0, 0, 0, 0); };
function living(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ w) {
  const n = geo.attributes.position.count;
  const a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) a.set([x, y, z, w], i * 4);
  geo.setAttribute('aLife', new THREE.BufferAttribute(a, 4));
  return geo;
}

const FISH_TRAY = 0x2f6fb4, RIM = 0x1d3f66, ICE = 0xe4eef4, SCALE = 0xa9bccb;
function dripParts(/** @type {THREE.BufferGeometry[]} */ parts, /** @type {Drip} */ d, /** @type {number} */ phase) {
  const put = (/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ y, u = 0, o = 0) => parts.push(geo.rotateY(d.yaw)
    .translate(d.tray.x + Math.cos(d.yaw) * u + Math.sin(d.yaw) * o, y, d.tray.z - Math.sin(d.yaw) * u + Math.cos(d.yaw) * o));
  put(tint(new THREE.BoxGeometry(0.62, 0.17, 0.44), FISH_TRAY), 0.84);
  put(tint(new THREE.BoxGeometry(0.66, 0.045, 0.48), RIM), 0.915);
  put(tint(new THREE.BoxGeometry(0.56, 0.02, 0.38), ICE), 0.945);
  for (let i = 0; i < 3; i++) {
    put(tint(new THREE.OctahedronGeometry(1), SCALE).scale(0.055, 0.04, 0.17).rotateY(0.25 * (i - 1)), 0.975, (i - 1) * 0.17, 0.02);
    put(tint(new THREE.TetrahedronGeometry(0.055), SCALE), 0.975, (i - 1) * 0.19, -0.16);
  }
  const { x, z } = d.lip;
  const drop = tint(new THREE.OctahedronGeometry(1), 0xbfe6ff).scale(0.055, 0.1, 0.055).translate(x, d.y - 0.07, z);
  parts.push(living(drop, x, d.y - 0.07, z, 1 + phase));
  // the wet stone under it, and the ring a drop makes
  parts.push(tint(new THREE.CircleGeometry(0.3, 9), 0x31485c).rotateX(-Math.PI / 2).translate(x, 0.02, z));
  const ring = tint(new THREE.RingGeometry(0.13, 0.17, 10), 0xcfe8f6).rotateX(-Math.PI / 2).translate(x, 0.028, z);
  parts.push(living(ring, x, 0.028, z, 2 + phase));
}

function featherParts(/** @type {THREE.BufferGeometry[]} */ parts, /** @type {typeof FEATHERS[number]} */ f, /** @type {number} */ phase, /** @type {number} */ yaw) {
  const flat = (/** @type {number[][]} */ pts, /** @type {number} */ hex, /** @type {number} */ y) => {
    const pos = /** @type {number[]} */ ([]);
    for (let i = 1; i < pts.length - 1; i++) for (const [u, v] of [pts[0], pts[i], pts[i + 1]]) pos.push(u, y, -v);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    parts.push(living(tint(g, hex).scale(1.35, 1, 1.35).rotateY(yaw).translate(f.x, 0, f.z), f.x, 0.05, f.z, 3 + phase));
  };
  flat([[-0.17, 0], [-0.08, -0.075], [0.08, -0.07], [0.19, 0], [0.08, 0.07], [-0.08, 0.075]], 0xf8f8f4, 0.045);
  flat([[0.09, -0.067], [0.24, 0.005], [0.09, 0.067]], 0x59616e, 0.049);   // the dark tip
  flat([[-0.27, -0.008], [0.1, -0.012], [0.1, 0.012], [-0.27, 0.008]], 0x8a8f98, 0.053); // the quill
}

// Every part, ready to merge into the dressing: position, normal, color, and
// aLife on the ones that move (holdStill gives the rest theirs).
export function harbourParts(low = false) {
  const rand = mulberry32(HARBOUR_SEED);
  const parts = /** @type {THREE.BufferGeometry[]} */ ([]);
  (low ? COILS.slice(0, LOW_COILS) : COILS).forEach((c) => coilParts(parts, c, rand));
  for (const f of BOARDS) boardParts(parts, f);
  for (const f of stencilsOf(low)) stencilParts(parts, f);
  (low ? DRIPS.slice(0, 1) : DRIPS).forEach((d, i) => dripParts(parts, d, 0.1 + 0.47 * i));
  (low ? FEATHERS.slice(0, 1) : FEATHERS).forEach((f, i) => featherParts(parts, f, 0.1 + 0.31 * i, rand() * Math.PI * 2));
  return parts;
}

// The motion, chained onto the gulls' vertex patch (same clock, uGullTime). A
// drop swells at the lip, falls and leaves a ring, every 3.2 s; a feather
// sways down from 1.9 m in about 8 s, lies a while, and comes again.
export function harbourShader(/** @type {{ vertexShader: string }} */ shader) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>
attribute vec4 aLife;
vec3 harbourMove(vec3 p, vec4 l, float time) {
  float kind = floor(l.w);
  vec3 d = p - l.xyz;
  if (kind < 1.5) {
    float t = fract(time / 3.2 + fract(l.w));
    float fall = clamp((t - 0.7) / 0.16, 0.0, 1.0);
    float size = t < 0.7 ? 0.35 + 0.65 * t / 0.7 : (t < 0.86 ? 1.0 : 0.0);
    return l.xyz + d * size - vec3(0.0, fall * fall * (l.y - 0.07), 0.0);
  }
  if (kind < 2.5) {
    float t = fract(time / 3.2 + fract(l.w));
    float k = clamp((t - 0.86) / 0.14, 0.0, 1.0);
    return l.xyz + d * (t < 0.86 ? 0.0 : 0.4 + 1.3 * k);
  }
  float t = fract(time / 11.0 + fract(l.w));
  float left = max(0.0, 1.0 - t / 0.72);
  float sway = sin(left * 17.0);
  float roll = cos(left * 17.0) * 0.7 * step(0.001, left);
  d.y += d.x * sin(roll);
  return l.xyz + d * smoothstep(0.0, 0.04, t) + vec3(sway * 0.35 * min(1.0, left * 4.0), left * ${FEATHER_FALL.toFixed(2)}, 0.0);
}`)
    .replace('#include <project_vertex>', `if (aLife.w > 0.5) transformed = harbourMove(transformed, aLife, uGullTime);
#include <project_vertex>`);
}
