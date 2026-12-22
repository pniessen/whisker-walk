// Bonebrook Valley beauty pass: DRAGONFLIES over the brook. Four jewel-blue and green dragonflies hover over the water, hang almost still, then dart a short way along the brook and hang again.
// One InstancedMesh (22 triangles each, one draw), no light, no collider, no words, no sound. They stay over the water's line (the brook's middle, never beyond its banks) and ignore the cat.
// A pure function of one clock (dragonflyAt) and the hash (no Math.random, no clock read). Tiers: high 4, low 2, lite and bare none. Reduced motion: a fixed hover frame, no bob, no darting.
// Part of the lazy stage (bonebrookstageb.js composes it beside the herd's life).
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from '../farmlife.js';
import { BROOK } from './bonebrookplan.js';
import { createBonebrookLife } from './bonebrooklife.js';

/** Where each one hangs about: metres along the brook from its west end, and its own seed. The first two are the LOW pair (spread apart). */
export const FLIES = Object.freeze([{ home: 30, seed: 11 }, { home: 41, seed: 23 }, { home: 35.5, seed: 37 }, { home: 26, seed: 51 }].map((f) => Object.freeze(f)));
export const FLY_SPREAD = 2.2; // each hover is within this many metres (along the brook) of home
export const FLY_SIDE = 0.7; // and within this many metres to either side of the brook's middle (it is 1.9 either side)
export const FLY_SCALE = 2.4;
export const FLY_STILL_T = 31.7;
const DART = 0.32; // seconds a dart takes

const cum = [0];
for (let i = 1; i < BROOK.points.length; i++) cum.push(cum[i - 1] + Math.hypot(BROOK.points[i][0] - BROOK.points[i - 1][0], BROOK.points[i][1] - BROOK.points[i - 1][1]));
/** The brook's middle at s metres from its west end: where, and the way it runs (unit). */
export function brookAt(/** @type {number} */ s, out = { x: 0, z: 0, dx: 1, dz: 0 }) {
  let i = 1;
  while (i < cum.length - 1 && s > cum[i]) i++;
  const [ax, az] = BROOK.points[i - 1], [bx, bz] = BROOK.points[i], len = cum[i] - cum[i - 1], t = Math.max(0, Math.min(1, (s - cum[i - 1]) / len));
  out.x = ax + (bx - ax) * t; out.z = az + (bz - az) * t; out.dx = (bx - ax) / len; out.dz = (bz - az) / len;
  return out;
}
/** How many are drawn on this quality tier: all four, two on low, none on lite or bare. */
export function fliesFor(/** @type {{ rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  const rung = tier?.rung ?? 0;
  if (rung >= 5) return 0;
  return tier && (tier.name === 'low' || tier.shadows === false || rung >= 3) ? 2 : FLIES.length;
}

const smooth = (/** @type {number} */ v) => v * v * (3 - 2 * v);
/** Where hover number k of fly i is: along the brook, to the side, and how high. */
function spot(/** @type {number} */ i, /** @type {number} */ k) {
  const f = FLIES[i], h = (/** @type {number} */ n) => hash01(k * 4 + n, f.seed);
  return { s: f.home + (h(0) * 2 - 1) * FLY_SPREAD, side: (h(1) * 2 - 1) * FLY_SIDE, y: 0.35 + h(2) * 0.25 };
}
/** Fly i at clock T: { x, y, z, yaw, hover } (hover 1 when it hangs, 0 mid-dart). `still` freezes it at a hover. */
export function dragonflyAt(/** @type {number} */ i, /** @type {number} */ T, still = false, out = { x: 0, y: 0, z: 0, yaw: 0, hover: 1 }) {
  const f = FLIES[i], period = 3.2 + hash01(1, f.seed) * 1.8, u = T + hash01(2, f.seed) * period, k = Math.floor(u / period), w = u - k * period;
  const to = spot(i, k), from = spot(i, k - 1), a = still || w >= DART ? 1 : smooth(w / DART);
  const s = from.s + (to.s - from.s) * a, side = from.side + (to.side - from.side) * a, y = from.y + (to.y - from.y) * a;
  const m = brookAt(s), at = brookAt(to.s), p = brookAt(from.s);
  const dir = to.s >= from.s ? 1 : -1; // it faces the way it last darted
  out.x = m.x - m.dz * side; out.z = m.z + m.dx * side;
  out.y = y + (still ? 0 : Math.sin(T * 7 + f.seed) * 0.018 + (1 - a) * 0.05);
  out.yaw = Math.atan2(dir * (at.dx + p.dx) / 2, dir * (at.dz + p.dz) / 2);
  out.hover = a < 1 ? 0 : 1;
  return out;
}

/** One dragonfly, 22 triangles, nose to +z: a green thorax (8), a blue tapering tail (6), four pale wings (8). Vertex colours; wings are one-sided quads (the material draws both sides). */
export function dragonflyGeometry() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  const tri = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number[]} */ rgb) => { pos.push(...a, ...b, ...c); for (let n = 0; n < 3; n++) col.push(...rgb); };
  const GREEN = [0.1, 0.7, 0.3], DEEP = [0.35, 0.95, 0.5], BLUE = [0.04, 0.25, 0.85], WING = [0.55, 0.88, 1];
  // the thorax and head: a squat double pyramid at z = 0.08
  const c = [0, 0, 0.08], r = 0.05, P = [[r, 0, 0], [0, 0, r * 1.5], [-r, 0, 0], [0, 0, -r * 1.5]].map(([x, y, z]) => [x, y, c[2] + z]);
  const top = [0, r, c[2]], bot = [0, -r * 0.8, c[2]];
  for (let n = 0; n < 4; n++) { tri(P[n], P[(n + 1) % 4], top, n % 2 ? GREEN : DEEP); tri(P[(n + 1) % 4], P[n], bot, GREEN); }
  // the tail: three-sided, from the thorax back to a point
  const ring = (/** @type {number} */ z, /** @type {number} */ rad) => [0, 1, 2].map((n) => [Math.sin((n / 3) * 6.283) * rad, Math.cos((n / 3) * 6.283) * rad * 0.8, z]);
  const A = ring(0.04, 0.04), B = ring(-0.21, 0.014);
  for (let n = 0; n < 3; n++) { const m = (n + 1) % 3; tri(A[n], B[n], A[m], BLUE); tri(A[m], B[n], B[m], n ? BLUE : [0.2, 0.55, 1]); }
  // the wings: fore pair forward, hind pair a little back and wider, held out flat and slightly raised
  for (const [z, span, chord] of [[0.1, 0.16, 0.055], [0.04, 0.17, 0.06]]) for (const sx of [-1, 1]) {
    const root = [sx * 0.02, 0.02, z], tip = [sx * span, 0.06, z - 0.02];
    tri(root, tip, [sx * 0.02, 0.02, z - chord], WING); tri([sx * 0.02, 0.02, z - chord], tip, [sx * span * 0.72, 0.05, z - chord - 0.01], WING);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** @typedef {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: { rung?: number, name?: string, shadows?: boolean } | null }} FlyCtx */
export function createDragonflies(/** @type {FlyCtx} */ ctx) {
  const n = fliesFor(ctx.tier), still = !!ctx.reducedMotion, scene = ctx.scene;
  if (n === 0) return { n: 0, mesh: null, update() {}, positions: () => /** @type {{ x: number, y: number, z: number }[]} */ ([]), triangles: () => 0, dispose() {} };
  const geo = dragonflyGeometry(), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.45, metalness: 0.1, emissive: 0x1a6a80, emissiveIntensity: 0.35, side: THREE.DoubleSide });
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  Object.assign(mesh, { name: 'bonebrook:dragonflies', castShadow: false, receiveShadow: false, frustumCulled: false });
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  scene.add(mesh);
  const p = { x: 0, y: 0, z: 0, yaw: 0, hover: 1 }, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3(), one = new THREE.Vector3();
  let T = FLY_STILL_T;
  function draw() {
    for (let i = 0; i < n; i++) {
      dragonflyAt(i, T, still, p);
      e.set(still || p.hover ? 0 : 0.35, p.yaw, still ? 0 : Math.sin(T * 5 + i) * 0.04); // nose down a little while darting
      q.setFromEuler(e);
      m.compose(v.set(p.x, p.y, p.z), q, one.setScalar(FLY_SCALE));
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  draw();
  return {
    n, mesh,
    update(/** @type {number} */ dt) { if (still) return; T += Math.min(dt, 0.1); draw(); },
    positions: () => Array.from({ length: n }, (_, i) => { const o = dragonflyAt(i, T, still); return { x: o.x, y: o.y, z: o.z }; }),
    triangles: () => geo.attributes.position.count / 3 * n,
    dispose() { scene.remove(mesh); geo.dispose(); mat.dispose(); mesh.dispose(); },
  };
}

/** The herd's life with the dragonflies beside it: every hook of the herd's life stays, update and dispose do both. */
export function createBonebrookLifeWithFlies(/** @type {Parameters<typeof createBonebrookLife>[0] & { tier?: FlyCtx['tier'] }} */ ctx) {
  const base = createBonebrookLife(ctx), flies = createDragonflies(ctx), baseUpdate = base.update, baseDispose = base.dispose;
  // one parent in the scene holds the herd's group and the dragonflies (the herd's own group stays exactly what it was)
  const holder = new THREE.Group();
  holder.name = 'bonebrook:life-and-flies';
  ctx.scene.remove(base.group);
  holder.add(base.group);
  if (flies.mesh) { ctx.scene.remove(flies.mesh); holder.add(flies.mesh); }
  ctx.scene.add(holder);
  return Object.assign(base, {
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { baseUpdate(dt, t, cat); flies.update(dt); },
    dispose() { flies.dispose(); baseDispose(); ctx.scene.remove(holder); },
    flies,
  });
}
