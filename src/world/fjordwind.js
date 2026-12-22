// Fjord Harbour beauty pass: WIND AND MOTION. The spruce already sway (fjordtrees.js, the nature kit); the rest of the place stood dead still. This adds ONE merged mesh (one draw, about 450 triangles) whose own small vertex shader moves it
// with the same gust that the spruce feel (render/grass.js's WIND_DIR, a wave that travels across the meadow, tips leading, roots fixed):
//   tall grass: ten big clumps of reed canary grass and sea lyme grass (blades 1 to 1.7 m, bowed, dark at the root and pale at the tip) beside the paths, where a fjord's open meadow and shingle bank really grow them;
//   cloth: six pieces of washing and sailcloth hung from the three drying racks' crossbars, swinging and rippling; a red pennant at the jetty's lamp post, flying down the wind;
//   a little clinker dinghy moored off the jetty, rocking on the water; and six birch leaves (13 cm) drifting down past the paths, one after another.
// Nothing here is solid and nothing is a job, a perch, a hint or a collider: it is drawn only, and every standing piece is placed by the ground pass's own standOk (off paths, colliders, water, story and life spots).
// Seeded (an integer hash and mulberry32), no random number and no clock of its own: the walk's time comes in through update. Reduced motion holds one pleasant still frame (the gust frozen mid-breeze) and draws nothing that
// would hang in the air (no leaves). LOW draws about half of what it adds, LITE none. Lazy: the fjord's stage (fjordstageb.js) draws it; nothing runs at start-up.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { WIND_DIR } from '../render/grass.js';
import { mulberry32 } from '../rng.js';
import { hash01 } from './hashmath.js';
import * as P from './fjordharbourplan.js';
import { standOk, groundScale } from './fjordground.js';

/** @typedef {import('./fjordground.js').Tier} Tier */
/** @typedef {number[]} V3 */

export const WIND_CAPS = Object.freeze({ grass: 10, cloth: 6, leaves: 6, triangles: 500 });
const STILL_T = 7.3; // the frozen frame under reduced motion: a mid-breeze lean, held
const KIND = Object.freeze({ sway: 0, boat: 1, leaf: 2 });

// ---- the plan: pure data ------------------------------------------------------------------------------------------------------------------------------------------------------------
const GRASS_TIPS = [0xb6bf7c, 0xc9c68a, 0x9dbb86, 0xa8b89a];
const CLOTHS = [0xe6e8e4, 0x8fb0d4, 0xd6a54a, 0xa94a3c, 0xe9dcbf, 0x9cc08a]; // linen, faded blue, ochre, barn red, oat, pale green: the village's paints
/** Where the walk's first views start (the jetty, the shelf path's foot, the lane, the racks' side, the east bank): no clump grows within 4 m of the cat's camera there. */
const VIEW_STARTS = [[0, 46.5], [-18, 41], [-6, 53.4], [10, 53.5], [18, 36]];
const BOAT = Object.freeze({ x: -3.7, z: 37.6, yaw: -0.15, len: 3.4, wide: 1.4 }); // moored off the jetty's end, on the water (the shore chain keeps her out of it)

/** The grass clumps: { x, z, s }. Beside the paths where she walks first (the arrival, the lane, the shelf's foot, the east bank), 0.9 to 2.6 m off a path, never closer than 4.5 m to each other. */
export function windPlan() {
  const rnd = mulberry32(0x71d3);
  /** @type {{ x: number, z: number, s: number }[]} */ const grass = [];
  const anchors = [[3.9, 50.2], [-3.9, 51.4], [-20.6, 33], [-16.2, 36.5], [15.6, 41], [4.4, 57.6], [-10.5, 56.2], [-21, 28], [9, 42.5], [-11, 42]]; // by the arrival, the lane, the shelf path's foot and the east bank: where the first views look
  for (let i = 0; i < 4000 && grass.length < WIND_CAPS.grass; i++) {
    const a = anchors[i] ?? null, s = 1.0 + rnd() * 0.3;
    const x = a ? a[0] : -30 + rnd() * 60, z = a ? a[1] : 22 + rnd() * 40;
    const gap = P.pathGap(x, z);
    if (gap < 0.9 || (!a && gap > 2.8) || VIEW_STARTS.some(([vx, vz]) => Math.hypot(x - vx, z - vz) < 4) || !standOk(x, z, 0.45 * s) || grass.some((g) => Math.hypot(x - g.x, z - g.z) < 4.5)) continue;
    grass.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, s: Math.round(s * 100) / 100 });
  }
  const racks = Array.from({ length: P.RACKS.count }, (_, i) => ({ x: P.RACKS.minX + 2 + i * 4, z: P.RACKS.minZ + 3 }));
  const cloths = racks.flatMap((r, i) => [{ x: r.x - 0.6, z: r.z, w: 1.0, h: 1.15, c: CLOTHS[(i * 2) % 6] }, { x: r.x + 0.65, z: r.z, w: 0.9, h: 0.85, c: CLOTHS[(i * 2 + 1) % 6] }]);
  /** Where the leaves start, up the wind of the paths a child walks (they drift down and along it, 8 m, in 11 to 18 s). */
  const leaves = [[-1.5, 36, 3.2], [-7, 50, 3.0], [-21, 33, 3.4], [12, 33, 2.8], [-14, 44, 3.1], [6, 52, 2.9]].map(([x, z, y], i) => ({ x, z, y, r: hash01(x, z, 77 + i) }));
  return { grass, cloths, leaves, pennant: { x: P.JETTY.x + 1.0, y: 1.78, z: P.JETTY.z + 1.2 }, boat: BOAT };
}

// ---- the geometry: one accumulator --------------------------------------------------------------------------------------------------------------------------------------------------
function accumulator() {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), piv = /** @type {number[]} */ ([]), mov = /** @type {number[]} */ ([]);
  const c = new THREE.Color();
  /** One triangle: three points, three colours, one pivot, and per point the bend weight; `kind` and `amp` (or a random 0..1 for a leaf) are the piece's. */
  function tri(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ d, /** @type {number[]} */ hex, /** @type {V3} */ pivot, /** @type {number[]} */ w, /** @type {number} */ kind, /** @type {number} */ amp) {
    [a, b, d].forEach((p, k) => {
      pos.push(p[0], p[1], p[2]);
      c.setHex(hex[k]); col.push(c.r, c.g, c.b);
      piv.push(pivot[0], pivot[1], pivot[2]);
      mov.push(w[k], kind, amp);
    });
  }
  function geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('aPivot', new THREE.Float32BufferAttribute(piv, 3));
    g.setAttribute('aMove', new THREE.Float32BufferAttribute(mov, 3));
    g.computeVertexNormals(); // flat: three points a face
    return g;
  }
  return { tri, geometry };
}
const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => { const x = new THREE.Color(a).lerp(new THREE.Color(b), t); return x.getHex(); };

/** One clump: leaning blades, a tapering strip of two triangles each (a wide root, a fine tip), dark at the root and pale at the tip. */
function clump(/** @type {ReturnType<typeof accumulator>} */ A, /** @type {{ x: number, z: number, s: number }} */ g, /** @type {number} */ blades) {
  const piv = [g.x, 0, g.z];
  for (let i = 0; i < blades; i++) {
    const a = hash01(g.x, g.z, 100 + i) * 6.283, r0 = (0.04 + hash01(g.x, g.z, 130 + i) * 0.38) * g.s;
    const h = (0.9 + hash01(g.x, g.z, 160 + i) * 0.6) * g.s, bow = (0.2 + r0 / g.s * 0.8 + hash01(g.x, g.z, 190 + i) * 0.25) * h * 0.8;
    const dx = Math.cos(a), dz = Math.sin(a), sx = -dz, sz = dx, w = (0.07 + hash01(g.x, g.z, 205 + i) * 0.04) * g.s;
    const rx = g.x + dx * r0, rz = g.z + dz * r0;
    const root = mix(0x35552d, 0x4a6e36, hash01(g.x, g.z, 220 + i)), tip = GRASS_TIPS[Math.floor(hash01(g.x, g.z, 250 + i) * 4) % 4];
    const t = [rx + dx * bow, 0.96 * h, rz + dz * bow];
    const rl = [rx - sx * w, 0, rz - sz * w], rr = [rx + sx * w, 0, rz + sz * w], tl = [t[0] - sx * w * 0.12, t[1], t[2] - sz * w * 0.12], tr = [t[0] + sx * w * 0.12, t[1], t[2] + sz * w * 0.12];
    A.tri(rl, rr, tl, [root, root, tip], piv, [0, 0, 1], KIND.sway, 0.24);
    A.tri(rr, tr, tl, [root, tip, tip], piv, [0, 1, 1], KIND.sway, 0.24);
  }
}

/** A piece of cloth: three columns by two rows of squares hung from its top edge, a darker hem, the bottom swinging most. */
function cloth(/** @type {ReturnType<typeof accumulator>} */ A, /** @type {{ x: number, z: number, w: number, h: number, c: number }} */ k) {
  const top = 2.14, piv = [k.x, top, k.z], hem = mix(k.c, 0x2a3a4a, 0.28), shade = (/** @type {number} */ i) => mix(k.c, 0x55606a, i % 2 ? 0.12 : 0);
  /** @param {number} i @param {number} j @returns {V3} */
  const at = (i, j) => [k.x - k.w / 2 + (i / 3) * k.w, top - (j / 2) * k.h, k.z + Math.sin(i * 1.7 + k.x) * 0.04 * j];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 2; j++) {
      const col = (/** @type {number} */ ci, /** @type {number} */ cj) => (cj === 2 ? hem : cj === 1 ? mix(shade(ci), hem, 0.4) : shade(ci));
      const a = at(i, j), b = at(i + 1, j), d = at(i, j + 1), e = at(i + 1, j + 1);
      A.tri(a, d, b, [col(i, j), col(i, j + 1), col(i + 1, j)], piv, [j / 2, (j + 1) / 2, j / 2], KIND.sway, 0.34);
      A.tri(b, d, e, [col(i + 1, j), col(i, j + 1), col(i + 1, j + 1)], piv, [j / 2, (j + 1) / 2, (j + 1) / 2], KIND.sway, 0.34);
    }
  }
}

/** The pennant: a tapering strip from the post, flying down the wind. */
function pennant(/** @type {ReturnType<typeof accumulator>} */ A, /** @type {{ x: number, y: number, z: number }} */ p) {
  const L = 0.8, d = [WIND_DIR[0], WIND_DIR[1]], red = 0xc4483a, dark = 0x8e2f28, piv = [p.x, p.y, p.z];
  /** @param {number} s @param {number} half @returns {V3[]} */
  const edge = (s, half) => [[p.x + d[0] * s * L, p.y + half, p.z + d[1] * s * L], [p.x + d[0] * s * L, p.y - half, p.z + d[1] * s * L]];
  const [a0, a1] = edge(0, 0.14), [b0, b1] = edge(0.45, 0.1), [c0, c1] = edge(0.8, 0.05), [e] = edge(1, 0);
  A.tri(a0, a1, b0, [red, red, red], piv, [0, 0, 0.45], KIND.sway, 0.55);
  A.tri(a1, b1, b0, [red, red, red], piv, [0, 0.45, 0.45], KIND.sway, 0.55);
  A.tri(b0, b1, c0, [red, red, dark], piv, [0.45, 0.45, 0.8], KIND.sway, 0.55);
  A.tri(b1, c1, c0, [red, dark, dark], piv, [0.45, 0.8, 0.8], KIND.sway, 0.55);
  A.tri(c0, c1, e, [dark, dark, dark], piv, [0.8, 0.8, 1], KIND.sway, 0.55);
}

/** The dinghy: a half-egg hull, a pale gunwale ring and two thwarts, all rocking about the waterline under the shader's boat rule. */
function boat(/** @type {ReturnType<typeof accumulator>} */ A, /** @type {typeof BOAT} */ B) {
  const piv = [B.x, 0.05, B.z], hull = new THREE.SphereGeometry(1, 8, 3, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).toNonIndexed();
  const cs = Math.cos(B.yaw), sn = Math.sin(B.yaw), pos = hull.attributes.position;
  /** @param {number} x @param {number} y @param {number} z @returns {V3} */
  const world = (x, y, z) => [B.x + x * cs + z * sn, 0.05 + y, B.z - x * sn + z * cs];
  for (let i = 0; i < pos.count; i += 3) {
    const v = [0, 1, 2].map((k) => world(pos.getX(i + k) * B.wide * 0.5, 0.34 + pos.getY(i + k) * 0.5, pos.getZ(i + k) * B.len * 0.5));
    const rim = [0, 1, 2].map((k) => pos.getY(i + k) > -0.1);
    A.tri(v[0], v[1], v[2], rim.map((r) => (r ? 0xe9dcbf : 0xa94a3c)), piv, [0, 0, 0], KIND.boat, 0);
  }
  hull.dispose();
  for (const z of [-0.45, 0.4]) { // two thwarts (seats)
    const y = 0.16, hw = B.wide * 0.34, t = 0.11, q = (/** @type {number} */ x, /** @type {number} */ zz) => world(x, y, zz);
    A.tri(q(-hw, z - t), q(hw, z - t), q(-hw, z + t), [0x9b7a52, 0x9b7a52, 0x9b7a52], piv, [0, 0, 0], KIND.boat, 0);
    A.tri(q(hw, z - t), q(hw, z + t), q(-hw, z + t), [0x9b7a52, 0x9b7a52, 0x9b7a52], piv, [0, 0, 0], KIND.boat, 0);
  }
}

/** A leaf (13 cm, two triangles, a pale mid-rib side): drawn at the origin of its own drift; the shader carries it. */
function leaf(/** @type {ReturnType<typeof accumulator>} */ A, /** @type {{ x: number, z: number, y: number, r: number }} */ l) {
  const piv = [l.x, l.y, l.z], s = 0.065, col = mix(0xd8c060, 0x9aa83e, l.r);
  A.tri([-s, 0, 0], [0, 0, s * 0.55], [0, 0, -s * 0.55], [col, col, col], piv, [0, 0, 0], KIND.leaf, l.r);
  A.tri([s, 0, 0], [0, 0, -s * 0.55], [0, 0, s * 0.55], [col, col, col], piv, [0, 0, 0], KIND.leaf, l.r);
}

// ---- the material: the kit's gust, one patched program ------------------------------------------------------------------------------------------------------------------------------
function windMaterial() {
  const material = litMaterial(0xffffff, { vertexColors: true, roughness: 0.92, side: THREE.DoubleSide });
  const uniforms = { uTime: { value: STILL_T }, uWind: { value: new THREE.Vector2(WIND_DIR[0], WIND_DIR[1]) } };
  material.userData.windUniforms = uniforms;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
uniform float uTime; uniform vec2 uWind;
attribute vec3 aPivot; attribute vec3 aMove;
vec2 fjRot(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  vec3 pv = aPivot;
  float ph = dot(pv.xz, uWind) * 0.23 - uTime * 1.9;
  float gust = 0.62 + 0.38 * sin(ph) + 0.16 * sin(ph * 2.3 + 1.7);
  vec2 side = vec2(-uWind.y, uWind.x);
  if (aMove.y < 0.5) {
    float w = aMove.x * aMove.x;
    float fl = sin(uTime * 3.4 + pv.x * 1.9 + pv.z * 1.3 + position.y * 5.0 + position.x * 2.0);
    vec2 off = uWind * (gust * aMove.z * w) + side * (fl * aMove.z * 0.2 * w);
    transformed.xz += off;
    transformed.y -= length(off) * 0.42 * w + abs(fl) * aMove.z * 0.06 * w;
  } else if (aMove.y < 1.5) {
    float roll = 0.07 * sin(uTime * 1.3 + pv.x) * (0.6 + 0.4 * gust), pitch = 0.035 * sin(uTime * 0.9 + 1.0);
    vec3 l = position - pv;
    l.xy = fjRot(l.xy, roll); l.yz = fjRot(l.yz, pitch);
    transformed = pv + l + vec3(0.0, 0.02 * sin(uTime * 1.7), 0.0);
  } else {
    float r = aMove.z, u = fract(uTime / (11.0 + 7.0 * r) + r * 3.7);
    vec3 c = pv;
    c.xz += uWind * (u * 8.0) + side * (sin(u * 12.0 + r * 6.28) * 0.9);
    c.y = pv.y * (1.0 - u) + 0.06 + 0.1 * sin(u * 30.0 + r * 9.0) * (1.0 - u);
    float a = uTime * 2.1 + r * 6.28;
    vec3 l = position;
    l.xz = fjRot(l.xz, a); l.yz = fjRot(l.yz, a * 0.7);
    transformed = c + l * (smoothstep(0.0, 0.06, u) * (1.0 - smoothstep(0.9, 1.0, u)));
  }
}`);
  };
  material.customProgramCacheKey = () => 'fjordwind-v1';
  return material;
}

/** What a tier gets: how many of each list (about half on LOW, none on LITE; the dinghy only on the full set, under reduced motion no smoke and no leaves). */
export function windCounts(/** @type {Tier} */ tier, /** @type {boolean} */ still) {
  const k = groundScale(tier), plan = windPlan(), n = (/** @type {number} */ len) => Math.round(len * k);
  return { grass: n(plan.grass.length), cloths: n(plan.cloths.length), leaves: still ? 0 : n(plan.leaves.length), pennant: k > 0 ? 1 : 0, boat: k === 1 ? 1 : 0 };
}

/** The place's one wind mesh, hung on `host`; `update(t)` is the walk's clock; `dispose()` takes it away. On LITE nothing is drawn (the result is still whole, with nothing in it). */
export function drawFjordWind(/** @type {import('three').Scene} */ scene, /** @type {{ water?: { quality?: Tier, reducedMotion?: boolean } } | undefined} */ ctx) {
  const still = !!ctx?.water?.reducedMotion, n = windCounts(ctx?.water?.quality, still), plan = windPlan(), A = accumulator();
  if (!n.grass && !n.cloths && !n.pennant && !n.boat) return { object: null, triangles: 0, update() {}, dispose() {} };
  plan.grass.slice(0, n.grass).forEach((g) => clump(A, g, 14));
  plan.cloths.filter((_, i) => i < n.cloths).forEach((k) => cloth(A, k));
  if (n.pennant) pennant(A, plan.pennant);
  if (n.boat) boat(A, plan.boat);
  plan.leaves.slice(0, n.leaves).forEach((l) => leaf(A, l));
  const geometry = A.geometry(), material = windMaterial(), uni = material.userData.windUniforms;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'fjordw:wind';
  mesh.frustumCulled = false; // the shader carries leaves well off their own spot
  mesh.castShadow = false; mesh.receiveShadow = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  const host = scene.getObjectByName('fjordb:village') ?? scene; // hung on one of the place's own meshes: the scene's child count has a ceiling (fjord.contract.test.js)
  host.add(mesh);
  return {
    object: mesh,
    triangles: geometry.attributes.position.count / 3,
    update(/** @type {number} */ t) { if (!still) uni.uTime.value = t; },
    dispose() { host.remove(mesh); geometry.dispose(); material.dispose(); },
  };
}

/** The fjord's life, moving the wind mesh with the same clock. */
export function withFjordWind(/** @type {ReturnType<typeof import('./fjordlife.js').createFjordLife>} */ life, /** @type {ReturnType<typeof drawFjordWind> | null} */ wind) {
  return {
    ...life,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update(dt, t, cat); wind?.update(t); },
  };
}
