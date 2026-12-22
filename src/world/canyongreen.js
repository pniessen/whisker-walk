// Rock Canyon: the green of the first view. What a sandstone wadi with a spring really has, and what grows together there (the Levant's wadis: oleander, common reed, wormwood; the oleanders are canyonplants.js's):
//   - common reed stands in clumps round the spring and along the first of the channel (tall blades leaning out; no loose seed heads, which read as thorns in the air),
//   - grey-green wormwood mounds (a hub of fine upright stems) sit along the walk's verges and the wall feet, so the middle distance has something between the cat and the bend.
// One merged mesh (one draw call), double-sided, coloured per vertex, seeded (a stream and hash01, never a random number); nothing is higher than 2 m and nothing is solid (blades only), so there is no
// collider; clear of the paths, the water, the colliders and the story's spots (stoneRoom). Wind: every vertex carries its plant's root and a weight by its height (root 0, tip 1, times the plant's lean in metres), and a small vertex shader leans it downwind in a gust that travels up the canyon, so a blade moves by as much as the part of the plant it is, and the two sides of a blade move together. Still: it holds one pleasant mid-breeze frame. LOW draws about half, a LITE tier none.
// Part of the lazy stage (canyonlife.js owns it).
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { WIND_DIR } from '../render/winddir.js';
import { mulberry32 } from '../rng.js';
import * as P from './canyonplan.js';
import { hash01 } from './hashmath.js';
import { stoneRoom, stoneShare } from './canyonstones.js';

export const GREEN = Object.freeze({ reeds: 14, brush: 32, maxTris: 1500, maxHeight: 2.0, reedLean: 0.42, brushLean: 0.22 });
const STILL_T = 7.3, SWAY_FREQ = 1.9; // the frozen frame under reduced motion, and the kit's own pace (rad/s)
const SWAY_GLSL = `#include <begin_vertex>
{
  float ph = dot(aRoot, uWind) * 0.23 - uTime * ${SWAY_FREQ.toFixed(2)};
  float gust = 0.62 + 0.38 * sin(ph) + 0.16 * sin(ph * 2.3 + 1.7);
  float flutter = sin(uTime * 3.4 + aRoot.x * 1.9 + aRoot.y * 1.3);
  vec2 off = uWind * (gust * aSway) + vec2(-uWind.y, uWind.x) * (flutter * aSway * 0.16);
  transformed.xz += off;
  transformed.y -= length(off) * 0.4;
}`;
const REED = Object.freeze([0x9aa356, 0xa8ae62, 0x8a9650]);
const WORM = Object.freeze([0x9aa388, 0x8e9a7c, 0xa4a98f]);

/** @typedef {{ g: number, kind: 'reed' | 'brush', x: number, z: number, s: number, yaw: number, salt: number }} Plant */

/** Every plant of the pass as plain data: the same list every time. `g` is its group, so LOW can keep every other plant whole. */
export function greenPlan() {
  const rnd = mulberry32(0x9ee17), out = /** @type {Plant[]} */ ([]);
  let g = 0;
  const add = (/** @type {Plant['kind']} */ kind, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s) => out.push({ g: g++, kind, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, s: Math.round(s * 100) / 100, yaw: rnd() * 6.283, salt: out.length * 5 + 1 });
  const ch = P.CHANNEL.pts, S = P.SPRING;
  for (let k = 0, tries = 0; k < GREEN.reeds && tries < 600; tries++) { // reed: on the damp ground round the spring first, then along the head of the channel
    const near = k < 7, at = near ? [S.x, S.z] : ch[1 + Math.floor(rnd() * 4)], a = rnd() * 6.283, d = (near ? S.r + 0.9 : 0.9) + rnd() * (near ? 1.9 : 1.1);
    const x = at[0] + Math.cos(a) * d, z = at[1] + Math.sin(a) * d, s = 0.75 + rnd() * 0.5;
    if (!stoneRoom(x, z, 0.4 * s + 0.15, 0.5)) continue;
    add('reed', x, z, s); k++;
  }
  for (let k = 0, tries = 0; k < GREEN.brush && tries < 900; tries++) { // wormwood: the verges of the first bends, a little off the walk, never on it
    const s0 = P.PATHS[0].segs[Math.floor(rnd() * 3)], t = rnd(), len = Math.hypot(s0[2] - s0[0], s0[3] - s0[1]), side = rnd() < 0.5 ? -1 : 1, off = P.PATHS[0].w / 2 + 1.0 + rnd() * 3.6;
    const x = s0[0] + (s0[2] - s0[0]) * t - ((s0[3] - s0[1]) / len) * off * side, z = s0[1] + (s0[3] - s0[1]) * t + ((s0[2] - s0[0]) / len) * off * side, s = 1.0 + rnd() * 0.5;
    if (!stoneRoom(x, z, 0.5 * s + 0.1, 0.7)) continue;
    add('brush', x, z, s); k++;
  }
  return out;
}

const _c = new THREE.Color();
/** Accumulates triangles (flat colours per vertex) into plain arrays. */
function sink() {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), sway = /** @type {number[]} */ ([]), root = /** @type {number[]} */ ([]), cur = { x: 0, z: 0, lean: 0 };
  const tri = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number} */ ha, hb = ha, hc = ha, /** @type {number[]} */ w = [0, 0, 0]) => {
    pos.push(...a, ...b, ...c);
    for (const q of w) { sway.push(q * cur.lean); root.push(cur.x, cur.z); }
    for (const h of [ha, hb, hc]) { _c.setHex(h); col.push(_c.r, _c.g, _c.b); }
  };
  return { pos, col, sway, root, cur, tri };
}
/** @typedef {ReturnType<typeof sink>} Sink */
const add3 = (/** @type {number[]} */ a, /** @type {number[]} */ b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const shade = (/** @type {number} */ hex, /** @type {number} */ k) => { _c.setHex(hex).multiplyScalar(k); return _c.getHex(); };

/** One blade: three triangles, base to a widest middle to a tip, leaning out along (ox, oz) at `rise` radians above flat and drooping by `droop` toward the tip. */
function blade(/** @type {Sink} */ k, /** @type {number[]} */ base, /** @type {number} */ ox, /** @type {number} */ oz, /** @type {number} */ len, /** @type {number} */ wid, /** @type {number} */ rise, /** @type {number} */ droop, /** @type {number} */ hex, /** @type {number} */ tipHex) {
  const half = len / 2, w = [-oz * wid, 0, ox * wid], wb = [-oz * wid * 0.3, 0, ox * wid * 0.3];
  const mid = add3(base, [ox * Math.cos(rise) * half, Math.sin(rise) * half, oz * Math.cos(rise) * half]);
  const r1 = rise - droop, tip = add3(mid, [ox * Math.cos(r1) * half, Math.sin(r1) * half, oz * Math.cos(r1) * half]);
  const bl = add3(base, wb, -1), br = add3(base, wb), ml = add3(mid, w, -1), mr = add3(mid, w);
  const dark = shade(hex, 0.78);
  const wm = 0.2; // the middle leans a fifth as far as the tip
  k.tri(bl, br, mr, dark, dark, hex, [0, 0, wm]); k.tri(bl, mr, ml, dark, hex, hex, [0, wm, wm]); k.tri(ml, mr, tip, hex, hex, tipHex, [wm, wm, 1]);
  return tip;
}

/** One plant, built where it stands. */
function drawPlant(/** @type {Sink} */ k, /** @type {Plant} */ p) {
  Object.assign(k.cur, { x: p.x, z: p.z, lean: (p.kind === 'reed' ? GREEN.reedLean : GREEN.brushLean) * p.s });
  const y0 = P.relief(p.x, p.z), at = (/** @type {number} */ dx, /** @type {number} */ dy, /** @type {number} */ dz) => [p.x + dx, y0 + dy, p.z + dz];
  const h = (/** @type {number} */ i, /** @type {number} */ m = 1) => hash01(p.salt * 3 + i * m, p.x * 7, p.z * 5 + i);
  if (p.kind === 'reed') {
    const n = 8;
    for (let i = 0; i < n; i++) {
      const a = p.yaw + (i / n) * 6.283 + h(i) * 0.6, r0 = 0.05 + 0.1 * h(i + 1), ox = Math.cos(a), oz = Math.sin(a), len = (1.0 + 0.55 * h(i + 2)) * p.s, tall = i < 3;
      blade(k, at(ox * r0, 0, oz * r0), ox, oz, len, 0.022 * p.s + 0.008, tall ? 1.2 : 0.95, 0.55 + 0.3 * h(i + 4), REED[i % 3], shade(REED[i % 3], 1.12));
    }
  } else {
    const n = 7;
    for (let i = 0; i < n; i++) { // a hub of fine stems fanning up and out
      const a = p.yaw + (i / n) * 6.283 + h(i) * 0.5, ox = Math.cos(a), oz = Math.sin(a), len = (0.6 + 0.35 * h(i + 2)) * p.s, r0 = 0.04 + 0.08 * h(i + 7);
      blade(k, at(ox * r0, 0, oz * r0), ox, oz, len, 0.045 * p.s, 1.0 + 0.4 * h(i + 3), 0.45 + 0.4 * h(i + 4), WORM[i % 3], shade(WORM[i % 3], 1.15));
    }
  }
}

/** The plants as one mesh in `scene` (null on a LITE tier). */
export function createCanyonGreen(/** @type {{ scene: THREE.Object3D, tier?: { bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null, reducedMotion?: boolean }} */ ctx) {
  const share = stoneShare(ctx.tier);
  if (share === 0) return null;
  const plan = greenPlan().filter((p) => share === 1 || p.g % 2 === 0);
  const k = sink();
  for (const p of plan) drawPlant(k, p);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(k.pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(k.col, 3));
  geo.setAttribute('aSway', new THREE.Float32BufferAttribute(k.sway, 1));
  geo.setAttribute('aRoot', new THREE.Float32BufferAttribute(k.root, 2));
  geo.computeVertexNormals();
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((k.pos.length / 3) * 2), 2));
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  mat.side = THREE.DoubleSide;
  const uTime = { value: STILL_T }, uWind = { value: new THREE.Vector2(WIND_DIR[0], WIND_DIR[1]) };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uTime; shader.uniforms.uWind = uWind;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime; uniform vec2 uWind; attribute float aSway; attribute vec2 aRoot;')
      .replace('#include <begin_vertex>', SWAY_GLSL);
  };
  mat.customProgramCacheKey = () => 'canyon-green-sway-v1';
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'canyon:green';
  mesh.castShadow = false; mesh.receiveShadow = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  ctx.scene.add(mesh);
  let disposed = false;
  const still = !!ctx.reducedMotion;
  return { mesh, count: plan.length, update(/** @type {number} */ t) { if (!still) uTime.value = t; }, triangles: k.pos.length / 9, dispose() { if (disposed) return; disposed = true; ctx.scene.remove(mesh); geo.dispose(); mat.dispose(); } };
}
