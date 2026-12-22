// Rock Canyon: the green of the first view. What a sandstone wadi with a spring really has, and what grows together there (the Levant's wadis: oleander, common reed, wormwood):
//   - the oleanders by the spring wear their own leaves (long, dark, glossy lance blades fanning out and drooping over the plan's bushes) and flower in trusses of five-petalled florets,
//   - common reed stands in clumps round the spring and along the first of the channel (tall blades leaning out, a feathery brown plume on some),
//   - grey-green wormwood mounds (a hub of fine upright stems, pale seed heads) sit along the walk's verges and the wall feet, so the middle distance has something between the cat and the bend.
// One merged mesh (one draw call), double-sided, coloured per vertex, seeded (a stream and hash01, never a random number); nothing is higher than 2 m and nothing is solid (blades only), so there is no
// collider; clear of the paths, the water, the colliders and the story's spots (stoneRoom). Still: it holds one pleasant frame (the plants do not move). LOW draws about half, a LITE tier none.
// Part of the lazy stage (canyonlife.js owns it).
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { mulberry32 } from '../rng.js';
import * as P from './canyonplan.js';
import { hash01 } from './hashmath.js';
import { stoneRoom, stoneShare } from './canyonstones.js';

export const GREEN = Object.freeze({ reeds: 9, brush: 20, leaves: 20, trusses: 3, maxTris: 1500, maxHeight: 2.0 });
const LEAF = Object.freeze([0x628649, 0x6f9253, 0x587c43]), LEAF_UNDER = 0x8fa56c;
const PINK = Object.freeze([0xe3849f, 0xeb9db3, 0xd9708f]), PINK_HEART = 0xb04a68;
const REED = Object.freeze([0x9aa356, 0xa8ae62, 0x8a9650]), PLUME = 0xb39a6e;
const WORM = Object.freeze([0x9aa388, 0x8e9a7c, 0xa4a98f]), WORM_HEAD = 0xcfc58f;

/** @typedef {{ g: number, kind: 'oleander' | 'reed' | 'brush', x: number, z: number, s: number, yaw: number, salt: number }} Plant */

/** Every plant of the pass as plain data: the same list every time. `g` is its group, so LOW can keep every other plant whole. */
export function greenPlan() {
  const rnd = mulberry32(0x9ee17), out = /** @type {Plant[]} */ ([]);
  let g = 0;
  const add = (/** @type {Plant['kind']} */ kind, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s) => out.push({ g: g++, kind, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, s: Math.round(s * 100) / 100, yaw: rnd() * 6.283, salt: out.length * 5 + 1 });
  for (const o of P.oleanders()) add('oleander', o.x, o.z, o.s);
  const ch = P.CHANNEL.pts, S = P.SPRING;
  for (let k = 0, tries = 0; k < GREEN.reeds && tries < 600; tries++) { // reed: on the damp ground round the spring first, then along the head of the channel
    const near = k < 7, at = near ? [S.x, S.z] : ch[1 + Math.floor(rnd() * 4)], a = rnd() * 6.283, d = (near ? S.r + 0.9 : 0.9) + rnd() * (near ? 1.9 : 1.1);
    const x = at[0] + Math.cos(a) * d, z = at[1] + Math.sin(a) * d, s = 0.75 + rnd() * 0.5;
    if (!stoneRoom(x, z, 0.4 * s + 0.15, 0.5)) continue;
    add('reed', x, z, s); k++;
  }
  for (let k = 0, tries = 0; k < GREEN.brush && tries < 900; tries++) { // wormwood: the verges of the first bends, a little off the walk, never on it
    const s0 = P.PATHS[0].segs[Math.floor(rnd() * 3)], t = rnd(), len = Math.hypot(s0[2] - s0[0], s0[3] - s0[1]), side = rnd() < 0.5 ? -1 : 1, off = P.PATHS[0].w / 2 + 1.0 + rnd() * 3.6;
    const x = s0[0] + (s0[2] - s0[0]) * t - ((s0[3] - s0[1]) / len) * off * side, z = s0[1] + (s0[3] - s0[1]) * t + ((s0[2] - s0[0]) / len) * off * side, s = 1.4 + rnd() * 0.7;
    if (!stoneRoom(x, z, 0.5 * s + 0.1, 0.7)) continue;
    add('brush', x, z, s); k++;
  }
  return out;
}

const _c = new THREE.Color();
/** Accumulates triangles (flat colours per vertex) into plain arrays. */
function sink() {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  const tri = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number} */ ha, hb = ha, hc = ha) => {
    pos.push(...a, ...b, ...c);
    for (const h of [ha, hb, hc]) { _c.setHex(h); col.push(_c.r, _c.g, _c.b); }
  };
  return { pos, col, tri };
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
  k.tri(bl, br, mr, dark, dark, hex); k.tri(bl, mr, ml, dark, hex, hex); k.tri(ml, mr, tip, hex, hex, tipHex);
  return tip;
}

/** A five-petalled floret lying tilted toward (ox, oz): a pentagon fanned from a deeper heart, rim a little raised. */
function floret(/** @type {Sink} */ k, /** @type {number[]} */ c, /** @type {number} */ r, /** @type {number} */ yaw, /** @type {number} */ hex) {
  const ring = [0, 1, 2, 3, 4].map((i) => { const a = yaw + (i / 5) * 6.283; return [c[0] + Math.cos(a) * r, c[1] + r * 0.28, c[2] + Math.sin(a) * r]; });
  for (let i = 0; i < 5; i++) k.tri(c, ring[i], ring[(i + 1) % 5], PINK_HEART, hex, shade(hex, 0.93));
}

/** A tetrahedron of a seed head or a tuft: a little four-sided spike from a base point up and a bit sideways. */
function spike(/** @type {Sink} */ k, /** @type {number[]} */ b, /** @type {number} */ r, /** @type {number} */ h, /** @type {number[]} */ lean, /** @type {number} */ hex) {
  const tip = add3(b, [lean[0], h, lean[1]]), p = [[r, 0], [-r * 0.5, r * 0.87], [-r * 0.5, -r * 0.87]].map(([a, c]) => [b[0] + a, b[1], b[2] + c]);
  k.tri(p[0], p[1], tip, shade(hex, 0.8), shade(hex, 0.8), hex); k.tri(p[1], p[2], tip, shade(hex, 0.8), shade(hex, 0.8), hex); k.tri(p[2], p[0], tip, shade(hex, 0.8), shade(hex, 0.8), hex);
}

/** One plant, built where it stands. */
function drawPlant(/** @type {Sink} */ k, /** @type {Plant} */ p) {
  const y0 = P.relief(p.x, p.z), at = (/** @type {number} */ dx, /** @type {number} */ dy, /** @type {number} */ dz) => [p.x + dx, y0 + dy, p.z + dz];
  const h = (/** @type {number} */ i, /** @type {number} */ m = 1) => hash01(p.salt * 3 + i * m, p.x * 7, p.z * 5 + i);
  if (p.kind === 'oleander') {
    const s = p.s;
    for (let i = 0; i < GREEN.leaves; i++) { // lance leaves fanned out from the bush's two lobes, the lower ones drooping
      const a = p.yaw + (i / GREEN.leaves) * 6.283 * 2.3 + h(i) * 0.5, up = i % 2 === 0, r0 = (up ? 0.3 : 0.42) * s, hy = (up ? 1.0 : 0.3) * s + h(i + 9) * 0.3 * s;
      const ox = Math.cos(a), oz = Math.sin(a);
      blade(k, at(ox * r0, hy, oz * r0), ox, oz, (0.55 + 0.25 * h(i + 3)) * s, 0.06 * s + 0.012, 0.2 + (up ? 0.35 : 0.05) + h(i + 5) * 0.3, 1.15, LEAF[i % 3], LEAF_UNDER);
    }
    for (let t = 0; t < GREEN.trusses; t++) { // a truss: a close bunch of florets at the top of the upper lobe (where the bee and the butterflies go)
      const a = p.yaw + t * 2.1, cx = Math.cos(a) * 0.12 * s, cz = Math.sin(a) * 0.12 * s;
      for (let f = 0; f < 4; f++) { const b = a + f * 1.6; floret(k, at(cx + Math.cos(b) * 0.09 * s, 1.36 * s + 0.05 * (f % 2) * s, cz + Math.sin(b) * 0.09 * s), 0.065 * s, b + t, PINK[(t + f) % 3]); }
    }
  } else if (p.kind === 'reed') {
    const n = 8;
    for (let i = 0; i < n; i++) {
      const a = p.yaw + (i / n) * 6.283 + h(i) * 0.6, r0 = 0.05 + 0.1 * h(i + 1), ox = Math.cos(a), oz = Math.sin(a), len = (1.0 + 0.55 * h(i + 2)) * p.s, tall = i < 3;
      const tip = blade(k, at(ox * r0, 0, oz * r0), ox, oz, len, 0.022 * p.s + 0.008, tall ? 1.2 : 0.95, 0.55 + 0.3 * h(i + 4), REED[i % 3], shade(REED[i % 3], 1.12));
      if (tall && i < 2) spike(k, [tip[0], tip[1] - 0.05, tip[2]], 0.03 * p.s, 0.2 * p.s, [ox * 0.07, oz * 0.07], PLUME); // the plume at the blade's own tip
    }
  } else {
    const n = 7;
    for (let i = 0; i < n; i++) { // a hub of fine stems fanning up and out, a pale seed head on every other one
      const a = p.yaw + (i / n) * 6.283 + h(i) * 0.5, ox = Math.cos(a), oz = Math.sin(a), len = (0.6 + 0.35 * h(i + 2)) * p.s, r0 = 0.04 + 0.08 * h(i + 7);
      const tip = blade(k, at(ox * r0, 0, oz * r0), ox, oz, len, 0.045 * p.s, 1.0 + 0.4 * h(i + 3), 0.45 + 0.4 * h(i + 4), WORM[i % 3], shade(WORM[i % 3], 1.15));
      if (i % 2 === 0) spike(k, [tip[0], tip[1] - 0.03, tip[2]], 0.03 * p.s, 0.14 * p.s, [ox * 0.03, oz * 0.03], WORM_HEAD);
    }
  }
}

/** The plants as one mesh in `scene` (null on a LITE tier). */
export function createCanyonGreen(/** @type {{ scene: THREE.Object3D, tier?: { bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null }} */ ctx) {
  const share = stoneShare(ctx.tier);
  if (share === 0) return null;
  const plan = greenPlan().filter((p) => share === 1 || p.g % 2 === 0);
  const k = sink();
  for (const p of plan) drawPlant(k, p);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(k.pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(k.col, 3));
  geo.computeVertexNormals();
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((k.pos.length / 3) * 2), 2));
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  mat.side = THREE.DoubleSide;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'canyon:green';
  mesh.castShadow = false; mesh.receiveShadow = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  ctx.scene.add(mesh);
  let disposed = false;
  return { mesh, count: plan.length, triangles: k.pos.length / 9, dispose() { if (disposed) return; disposed = true; ctx.scene.remove(mesh); geo.dispose(); mat.dispose(); } };
}
