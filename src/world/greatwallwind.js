// THE GREAT WALL: WIND AND MOTION (a beauty pass). The ridge is breezy: the pines' and the hill oak's crowns lean further in the gusts (the kit's own wind, turned up), the plum tree's crown in the garden court
// leans and flutters with the same travelling gust (its trunk, bench and stones stay still), and a few leaves come off the oak and the plum and tumble down the wind to lie on the shoulder.
// Nothing new grows: every plant already stood there. The plum's crown moves by a weight that grows with height above its own trunk-top (so the crown stays on its trunk), and the leaves fall only from the two
// crowns, land on the shoulder or the court (never in the wall, a stair, a trunk or the pond) and shrink away after lying a while. Leaves are one InstancedMesh of 6-triangle leaves (12 to 15 cm), drawn unlit so none is black
// from below. Seeded (hash01 of the place), clock-driven (the walk's t), no allocation per frame. Reduced motion: the crowns hold the kit's still lean and every leaf lies on the ground (nothing in mid-air).
// LOW draws half of the leaves, LITE (bare, rung 5 or more) none and no sway. Look only: no collider, no light, no words. Part of the lazy life stage (greatwallstagelife.js).
import * as THREE from 'three';
import { WIND_DIR } from '../render/grass.js';
import { tierName } from './natureplantbase.js';
import { hash01 } from './hashmath.js';
import * as P from './greatwallplan.js';

/** @typedef {import('three').Scene} Scene */
/** The kit's crown lean (metres at a gust peak, scale 1) before this pass was 0.2; the pines and the oak lean this much now. */
export const CROWN_AMP = 0.75;
/** The plum's crown lean at its top (metres) in a gust peak. */
export const PLUM_AMP = 0.45;
/** The frozen frame under reduced motion (the kit's own, natureplantbase.js STILL_T). */
const STILL_T = 7.3;
const SWAY_FREQ = 1.9;

/** The two crowns the leaves come off: where, how high the leaves start, how wide, and their colours (plain hexes, dry gold and rust for the oak, yellow-green for the plum). */
export const TREES = Object.freeze([
  Object.freeze({ x: P.FACE_PINES[0].x, z: P.FACE_PINES[0].z, top: 3.6, spread: 1.5, count: 30, colours: Object.freeze([0xd9a93e, 0xb86a34, 0xc9b24a]) }),
  Object.freeze({ x: P.COURT.plum.x, z: P.COURT.plum.z, top: 3.4, spread: 1.5, count: 30, colours: Object.freeze([0xcfc04e, 0xd9a93e, 0xb9a84a]) }),
]);

/** The ground a leaf lies on at (x, z): the hill's own height, or the court's paving (a hand's breadth higher) inside the court. */
export function groundAt(/** @type {number} */ x, /** @type {number} */ z) {
  const C = P.COURT;
  return x >= C.minX && x <= C.maxX && z >= C.minZ && z <= C.maxZ ? P.shoulderY(x) + 0.04 : P.terrainY(x, z);
}

/** True when a leaf must not lie at (x, z): in or near the wall, a tower's stair or platform, the Gate, the pond, a trunk or the bench. */
export function blocked(/** @type {number} */ x, /** @type {number} */ z) {
  if (z < 1.2 || z > 19) return true; // the wall's foot, and the path's own edge (the pines stand from 20.2)
  if (Math.abs(x - P.GATE.x) < 4 && z < P.GATE.zFoot + 1.5) return true;
  if (P.TOWER_XS.some((cx) => Math.abs(x - cx) < 3.4 && z < P.TOWER.platZ1 + 1)) return true;
  const C = P.COURT;
  if (Math.hypot(x - C.pond.x, z - C.pond.z) < C.pond.r + 0.9) return true;
  if (Math.hypot(x - C.bench.x, z - C.bench.z) < 1.4) return true;
  return [...P.PINES, ...P.FACE_PINES].some((p) => Math.hypot(x - p.x, z - p.z) < 0.8 * p.s + 0.35) || Math.hypot(x - C.plum.x, z - C.plum.z) < 0.7;
}

/** @typedef {{ x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, fall: number, rest: number, gap: number, phase: number, size: number, colour: number, yaw: number, spin: number, flip: number }} Leaf */
/** Every leaf's plan (pure: the same each time). LOW keeps every other one, LITE none. @param {'high' | 'low' | 'lite'} level @returns {Leaf[]} */
export function leafPlan(level) {
  if (level === 'lite') return [];
  /** @type {Leaf[]} */ const out = [];
  let seed = 0;
  for (const tr of TREES) {
    for (let i = 0; i < tr.count; i++) {
      seed++;
      const h = (/** @type {number} */ k) => hash01(tr.x + i * 0.37, tr.z + seed * 0.11, 301 + k);
      const a = h(1) * 6.283, r = Math.sqrt(h(2)) * tr.spread;
      const x0 = tr.x + Math.cos(a) * r, z0 = tr.z + Math.sin(a) * r, y0 = groundAt(tr.x, tr.z) + tr.top * (0.75 + 0.25 * h(3));
      // it lands downwind (the kit's WIND_DIR: east and south), a few metres off, and is moved along that line until it lies where a leaf may
      let d = 3 + 17 * h(4) * h(4);
      let x1 = x0 + WIND_DIR[0] * d + (h(5) - 0.5) * 1.6, z1 = z0 + WIND_DIR[1] * d + (h(6) - 0.5) * 1.6;
      for (let k = 0; k < 8 && blocked(x1, z1); k++) { d = Math.max(0.6, d - 1.2); x1 = x0 + WIND_DIR[0] * d; z1 = z0 + WIND_DIR[1] * d + (k % 2 ? 0.4 : -0.4); }
      if (blocked(x1, z1)) { x1 = tr.x + 1.2; z1 = tr.z + 2.2; } // a last place that is clear (both trees have one)
      if (level === 'low' && i % 2) continue;
      out.push({ x0, y0, z0, x1, y1: groundAt(x1, z1) + 0.05, z1, fall: 4 + 0.3 * d + 1.5 * h(7), rest: 7 + 5 * h(8), gap: 1 + 4 * h(9), phase: h(10), size: 0.12 + 0.03 * h(11), colour: tr.colours[Math.floor(h(12) * tr.colours.length) % tr.colours.length], yaw: h(13) * 6.283, spin: 2 + 3 * h(14), flip: h(15) * 6.283 });
    }
  }
  return out;
}

/** One leaf: six triangles, a pointed oval folded along its middle, lying in the x/z plane (its length along x, 1 long); the fold is darker. */
export function leafGeometry() {
  const v = [[0, 0, 0], [0.3, 0.02, 0.3], [0.68, 0.02, 0.2], [1, 0, 0], [0.68, 0.02, -0.2], [0.3, 0.02, -0.3], [0.45, 0.045, 0]];
  const tris = [[0, 1, 6], [1, 2, 6], [2, 3, 6], [0, 6, 5], [5, 6, 4], [4, 6, 3]];
  const pos = new Float32Array(tris.length * 9), col = new Float32Array(tris.length * 9);
  tris.forEach((t, i) => t.forEach((k, j) => {
    pos.set(v[k], i * 9 + j * 3);
    const shade = k === 6 ? 0.78 : k === 0 ? 0.85 : 1;
    col.set([shade, shade, shade], i * 9 + j * 3);
  }));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** One leaf's place and turn at time `t` into `out` (x, y, z, pitch, yaw, roll, scale); allocation free. `still` puts it on the ground. @param {Leaf} L @param {number} t @param {boolean} still @param {number[]} out */
export function leafAt(L, t, still, out) {
  const cycle = L.fall + L.rest + L.gap;
  const u = still ? L.fall + 0.01 : (((t / cycle + L.phase) % 1) + 1) % 1 * cycle;
  if (u >= L.fall) {
    // lying: flat, a little turned; the last 1.5 s of its rest shrinks it away, and it stays gone through the gap
    const lie = u - L.fall, left = L.rest - lie;
    const s = lie > L.rest ? 0 : left < 1.5 ? Math.max(0, left / 1.5) : 1;
    out[0] = L.x1; out[1] = L.y1; out[2] = L.z1; out[3] = 0; out[4] = L.yaw + 0.5; out[5] = 0; out[6] = L.size * s;
    return out;
  }
  const f = u / L.fall, e = f * f * (3 - 2 * f) * 0.55 + f * 0.45; // eases in a little, then drifts steadily
  const flutter = (1 - f) * 0.55;
  const sx = Math.sin(f * L.spin + L.flip) * flutter, sz = Math.cos(f * L.spin * 0.8 + L.flip) * flutter;
  out[0] = L.x0 + (L.x1 - L.x0) * e + sx;
  out[2] = L.z0 + (L.z1 - L.z0) * e + sz;
  const drop = f + 0.05 * Math.sin(f * L.spin * 2.4 + L.flip) * (1 - f);
  out[1] = L.y0 + (L.y1 - L.y0) * Math.min(1, Math.max(0, drop));
  const tumble = (1 - f) * (1 - f);
  out[3] = Math.sin(f * L.spin * 1.7 + L.flip) * 1.1 * tumble;
  out[4] = L.yaw + f * L.spin * 0.6;
  out[5] = Math.cos(f * L.spin * 1.3 + L.flip) * 1.0 * tumble;
  out[6] = L.size;
  return out;
}

/** The plum crown's sway: the 'blossom' and 'leaf' meshes get a copy of their material whose vertices lean downwind by a weight that is 0 at the trunk's top and 1 high in the crown, in the kit's gust wave. Returns the uniform to step. @param {Scene} scene */
function swayPlum(scene) {
  const meshes = ['blossom', 'leaf'].map((n) => /** @type {import('three').Mesh | undefined} */ (scene.getObjectByName(`greatwall:${n}`))).filter((m) => !!m);
  const C = P.COURT.plum, base = P.shoulderY(C.x) + 0.04 + 1.0;
  const uTime = { value: STILL_T };
  const old = meshes.map((m) => m.material);
  const own = /** @type {import('three').Material[]} */ ([]);
  for (const m of meshes) {
    const mat = /** @type {import('three').Material} */ (/** @type {import('three').Material} */ (m.material).clone());
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWTime = uTime;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>
uniform float uWTime;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  float w = clamp((position.y - ${base.toFixed(3)}) / 3.5, 0.0, 1.0);
  float ph = dot(vec2(${C.x.toFixed(2)}, ${C.z.toFixed(2)}), vec2(${WIND_DIR[0]}, ${WIND_DIR[1]})) * 0.23 - uWTime * ${SWAY_FREQ.toFixed(2)};
  float gust = 0.62 + 0.38 * sin(ph) + 0.16 * sin(ph * 2.3 + 1.7);
  float flutter = sin(uWTime * 3.4 + position.x * 1.9 + position.z * 1.3 + position.y * 2.5);
  vec2 off = vec2(${WIND_DIR[0]}, ${WIND_DIR[1]}) * (gust * ${PLUM_AMP.toFixed(2)} * w) + vec2(-${WIND_DIR[1]}, ${WIND_DIR[0]}) * (flutter * ${PLUM_AMP.toFixed(2)} * 0.18 * w);
  transformed.xz += off;
  transformed.y -= length(off) * 0.42 * w;
}`);
    };
    mat.customProgramCacheKey = () => 'greatwall-plum-sway-v1';
    own.push(mat);
    m.material = mat;
  }
  return { uTime, restore() { meshes.forEach((m, i) => { m.material = old[i]; own[i].dispose(); }); } };
}

/**
 * Adds the layer; returns `{ update(t), dispose() }`, or null when the tier draws nothing (LITE). `reducedMotion` holds the still frame. The crowns the kit already draws (names `natureplant:crown-*`) lean further.
 * @param {Scene} scene @param {Parameters<typeof tierName>[0]} tier @param {boolean} [reducedMotion]
 */
export function addWind(scene, tier, reducedMotion = false) {
  const level = tierName(tier);
  if (level === 'lite') return null;
  const still = !!reducedMotion;
  const sway = swayPlum(scene);
  /** @type {{ value: number }[]} */ const amps = [];
  scene.traverse((o) => {
    const mat = /** @type {{ material?: { userData?: { plantUniforms?: { uAmp: { value: number } } } } }} */ (o).material;
    const u = o.name.startsWith('natureplant:crown-') ? mat?.userData?.plantUniforms : null;
    if (u) { u.uAmp.value = o.name.includes('broadleaf') ? CROWN_AMP : 0.2; amps.push(u.uAmp); } // conifers stay at the kit's 0.2 so the trunks never show through the tops
  });
  const plan = leafPlan(level);
  const geo = leafGeometry();
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const mesh = new THREE.InstancedMesh(geo, material, Math.max(1, plan.length));
  mesh.name = 'greatwall:wind-leaves';
  mesh.count = plan.length;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.frustumCulled = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  const tint = new THREE.Color();
  plan.forEach((l, i) => mesh.setColorAt(i, tint.setHex(l.colour)));
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  scene.add(mesh);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), pos = new THREE.Vector3(), sc = new THREE.Vector3(), out = [0, 0, 0, 0, 0, 0, 0];
  let last = NaN, done = false;
  function place(/** @type {number} */ t) {
    plan.forEach((l, i) => {
      leafAt(l, t, still, out);
      m4.compose(pos.set(out[0], out[1], out[2]), q.setFromEuler(eu.set(out[3], out[4], out[5])), sc.setScalar(out[6]));
      mesh.setMatrixAt(i, m4);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
  place(0);
  sway.uTime.value = STILL_T;
  return {
    update(/** @type {number} */ t) {
      if (still || !Number.isFinite(t)) return;
      sway.uTime.value = t;
      if (t !== last) { last = t; place(t); }
    },
    dispose() {
      if (done) return;
      done = true;
      sway.restore();
      for (const a of amps) a.value = 0.2;
      scene.remove(mesh);
      geo.dispose();
      material.dispose();
    },
  };
}
