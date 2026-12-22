// Skyreach beauty pass "first view": what a young reader sees in the first ten seconds, from the arrival to the pad. Made with the place's life (skyreachlife.js,
// lazy with the world), so a lite phone never builds it.
//   The weakest things on arrival were: a flat green lawn that fills half the picture with nothing in it, a ruler-straight earth path with bare edges, and a pad that was
//   a lone blue disc. So the meadow gets its own growth and the path and pad get their stones:
//   * TUSSOCKS (one merged mesh): clumps of fescue and sedge, a fan of curved, tapering blades, dark at the root and gold at the tip, 0.35 to 0.6 m tall, in loose
//     clumps flanking the path and across the foreground. A high alpine meadow really is tussock grass and stones.
//   * STONES (one merged mesh): weathered grey and buff pebbles half sunk along both edges of the path, and a loose ring of them round the first pad. Round, lumpy, sunk in.
// Only still geometry from fixed numbers (hash01, no stream, no Math.random): the same every walk, and it holds still under reduced motion. No light, no collider
// (the stones are under 0.3 m wide and the cat steps over them; tussocks are soft). Nothing is placed on the path, the pads, the story spots or the rim.
// Budget (the owner's pass): up to 1,500 net new triangles and 2 draw calls; LOW builds about half, LITE none.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as P from './skyreachplan.js';
import { STONES } from './skyreachrock.js';
import { rockDetail } from './skyreachrock.js';
import { hash01 } from './hashmath.js';
import { windyGrass } from './skyreachgrasswind.js';

export const FIRST_CAPS = Object.freeze({ triangles: 1500, drawCalls: 2 });
const SEED = 53;
const BLADES = 9;
const CLUMPS = 14; // clumps of three tussocks
const RING = 8; // stones round the first pad
export const PATH_HALF = 0.8; // the path is 1.6 m wide
export const TUSSOCK_ZONE = Object.freeze({ minX: -12.8, maxX: 10.5, maxK: 0.8 }); // x range, and how far out along the island's oval (1 = the rim) they may grow
const GREEN_ROOT = [0x335c2a, 0x3c6630, 0x2f5a30];
const GREEN_MID = [0x5f9a3a, 0x6aa244, 0x55903c];
const GOLD_TIP = [0xc2b45a, 0xa9b24e, 0xcfbd6a, 0x9fb257];
const STONE_COL = [0x8a8578, 0x9a9082, 0x77746c, 0xa89d86, 0x84807a];

/** @param {number} hex */
const col = (hex) => new THREE.Color(hex);

/** Where the tussocks grow and how big: [{ x, z, h, yaw, n }] (h the height in metres, n an index). Seeded, so the same every walk. Clumps of three, so an even count is kept for LOW. */
export function tussockSpots() {
  const keep = [...P.PADS, ...P.FLOWER_SPOTS, P.WISP_SPOT, P.SKYREACH_SPAWN, P.CUSHION_SPOT];
  // the first three are fixed, in the foreground of the arrival view, so the lawn under the camera is never bare
  /** @type {{ x: number, z: number }[]} */ const centres = [{ x: -11.3, z: 2.1 }, { x: -10.6, z: -2.3 }, { x: -7.6, z: 4.4 }];
  for (let k = 0; k < 600 && centres.length < CLUMPS; k++) {
    const side = hash01(k, 1, SEED) < 0.5 ? -1 : 1;
    const x = TUSSOCK_ZONE.minX + (TUSSOCK_ZONE.maxX - TUSSOCK_ZONE.minX) * hash01(k, 2, SEED);
    const z = side * (2.0 + 6.0 * hash01(k, 3, SEED) ** 1.4); // most of them close beside the path, a few out across the meadow
    if (Math.hypot(x / P.ISLAND_A.rx, z / P.ISLAND_A.rz) > TUSSOCK_ZONE.maxK - 0.06) continue;
    if (keep.some((s) => Math.hypot(s.x - x, s.z - z) < ('r' in s ? /** @type {number} */ (s.r) + 2 : 2.2))) continue;
    if (STONES.some((s) => Math.hypot(/** @type {number} */ (s[1]) - x, /** @type {number} */ (s[2]) - z) < /** @type {number} */ (s[3]) + 1.4)) continue;
    if (centres.some((s) => Math.hypot(s.x - x, s.z - z) < 2.8)) continue;
    centres.push({ x, z });
  }
  /** @type {{ x: number, z: number, h: number, yaw: number, n: number }[]} */ const out = [];
  centres.forEach((c, ci) => {
    for (let j = 0; j < 3; j++) { // the big one in the middle, two smaller beside it
      const a = hash01(ci, j, SEED + 5) * Math.PI * 2;
      const d = j === 0 ? 0 : 0.45 + 0.25 * hash01(ci, j + 3, SEED);
      out.push({ x: c.x + Math.cos(a) * d, z: c.z + Math.sin(a) * d, h: (j === 0 ? 0.62 : 0.42) + 0.2 * hash01(ci, j + 6, SEED), yaw: hash01(ci, j + 9, SEED) * Math.PI * 2, n: out.length });
    }
  });
  return out;
}

/** Where the stones lie: along both edges of the path (gaps between, never a fence) and a loose ring round the first pad: [{ x, z, r, n }]. Even count. */
export function stoneSpots() {
  /** @type {{ x: number, z: number, r: number, n: number }[]} */ const out = [];
  let n = 0;
  for (const side of [-1, 1]) {
    let x = P.SKYREACH_SPAWN.x + 1.2;
    while (x < P.PAD_A.x - P.PAD_R - 0.9) {
      const r = 0.08 + 0.07 * hash01(n, 6, SEED);
      out.push({ x, z: side * (PATH_HALF + 0.12 + 0.3 * hash01(n, 7, SEED)), r, n: n++ });
      x += 4 + 3 * hash01(n, 8, SEED); // sparse: an odd stone fallen from the verge, not a kerb
    }
  }
  for (let i = 0; i < RING; i++) {
    const a = (i / RING) * Math.PI * 2 + 0.4 + 0.3 * hash01(i, 9, SEED);
    const d = P.PAD_R + 0.45 + 0.3 * hash01(i, 10, SEED);
    const x = P.PAD_A.x + Math.cos(a) * d;
    const z = P.PAD_A.z + Math.sin(a) * d;
    if (Math.abs(z) < PATH_HALF + 0.25 && x < P.PAD_A.x) continue; // the path arrives here: leave it open
    out.push({ x, z, r: 0.14 + 0.1 * hash01(i, 11, SEED), n: n++ });
  }
  if (out.length % 2) out.pop();
  return out;
}

/** One tussock: BLADES narrow curved blades from one tight root, each a tapering ribbon (3 triangles), dark at the root and gold at the tip. @param {{ x: number, z: number, h: number, yaw: number, n: number }} s */
export function tussock(s) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const rgb = [];
  const root = col(GREEN_ROOT[s.n % GREEN_ROOT.length]);
  const mid = col(GREEN_MID[(s.n * 7) % GREEN_MID.length]);
  const tip = col(GOLD_TIP[(s.n * 3) % GOLD_TIP.length]);
  const colourAt = (/** @type {number} */ t) => (t < 0.5 ? root.clone().lerp(mid, t / 0.5) : mid.clone().lerp(tip, (t - 0.5) / 0.5));
  for (let b = 0; b < BLADES; b++) {
    const a = s.yaw + (b / BLADES) * Math.PI * 2 * 1.618 + 0.4 * hash01(s.n, b, SEED + 1); // spread round one root, no two alike
    const dx = Math.cos(a);
    const dz = Math.sin(a);
    const up = (b % 3 === 0 ? 0.35 : b % 3 === 1 ? 0.7 : 1) * (0.8 + 0.4 * hash01(s.n, b + 40, SEED)); // 0 stands straight, 1 arches far out
    const len = s.h * (0.6 + 0.4 * hash01(s.n, b + 20, SEED)) * (1.15 - 0.3 * up); // the upright blades stand tallest
    const w0 = 0.017; // narrow blades
    const px = -dz;
    const pz = dx;
    const ring = (/** @type {number} */ t) => {
      const out = 0.015 + up * 0.55 * len * t * t; // all start within 1.5 cm of the root
      return { x: s.x + dx * out, y: len * t * (1 - 0.3 * up * t), z: s.z + dz * out, w: w0 * (1 - t) ** 0.7, t };
    };
    const rs = [ring(0), ring(0.5)];
    const tp = ring(1);
    /** @param {{ x: number, y: number, z: number }} p @param {number} t */
    const push = (p, t) => { pos.push(p.x, p.y, p.z); const c = colourAt(t); rgb.push(c.r, c.g, c.b); };
    const L = (/** @type {{ x: number, y: number, z: number, w: number }} */ r) => ({ x: r.x - px * r.w, y: r.y, z: r.z - pz * r.w });
    const R = (/** @type {{ x: number, y: number, z: number, w: number }} */ r) => ({ x: r.x + px * r.w, y: r.y, z: r.z + pz * r.w });
    { // one quad, then the tip
      const a0 = rs[0], a1 = rs[1];
      push(L(a0), a0.t); push(R(a0), a0.t); push(R(a1), a1.t);
      push(L(a0), a0.t); push(R(a1), a1.t); push(L(a1), a1.t);
    }
    const last = rs[1];
    push(L(last), last.t); push(R(last), last.t); push(tp, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
  return g;
}

/** One stone: a lumpy, flattened, rounded pebble sunk about a third into the ground (20 triangles). @param {{ x: number, z: number, r: number, n: number }} s */
export function pebble(s) {
  const g = new THREE.IcosahedronGeometry(1, 0);
  const p = g.getAttribute('position');
  const c = col(STONE_COL[s.n % STONE_COL.length]).multiplyScalar(0.9 + 0.2 * hash01(s.n, 12, SEED));
  const rgb = [];
  for (let v = 0; v < p.count; v++) {
    const m = 0.92 + 0.16 * hash01(Math.round(p.getX(v) * 50) + s.n, Math.round(p.getZ(v) * 50) + Math.round(p.getY(v) * 50), SEED + 2); // by place: a shared corner stays one vertex
    p.setXYZ(v, p.getX(v) * s.r * 1.2 * m, p.getY(v) * s.r * 0.6 * m, p.getZ(v) * s.r * m);
    rgb.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
  g.deleteAttribute('uv');
  g.rotateY(hash01(s.n, 13, SEED) * 6.28);
  g.translate(s.x, s.r * 0.22, s.z);
  return g;
}

/** Both meshes' geometries for a detail (1 full, 0.5 low): [tussocks, stones]. @param {number} detail */
export function firstViewGeometry(detail) {
  const half = detail < 1;
  const tus = tussockSpots().filter((_, i) => !half || i % 2 === 0).map(tussock);
  const sto = stoneSpots().filter((_, i) => !half || i % 2 === 0).map(pebble);
  return /** @type {const} */ ([mergeGeometries(tus, false), mergeGeometries(sto, false)]);
}

/**
 * Build the tussocks and the stones into the scene. `detail` comes from rockDetail(tier): 0 builds nothing.
 * @param {THREE.Object3D} scene @param {number} detail
 */
export function createFirstView(scene, detail, still = false) {
  /** @type {THREE.Mesh[]} */ const meshes = [];
  if (detail <= 0) return { meshes, triangles: 0, wind: null, dispose() {} };
  /** @type {ReturnType<typeof windyGrass> | null} */ let wind = null;
  const [tus, sto] = firstViewGeometry(detail);
  for (const [geo, name, flat, side] of /** @type {[THREE.BufferGeometry, string, boolean, THREE.Side][]} */ ([[tus, 'skyreach:tussocks', false, THREE.DoubleSide], [sto, 'skyreach:pebbles', true, THREE.FrontSide]])) {
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, litMaterial(0xffffff, { roughness: 1, vertexColors: true, flatShading: flat, side }));
    m.name = name;
    if (!flat) wind = windyGrass(m.material, still); // the tussocks sway in the kit's gusts (skyreachgrasswind.js); the pebbles stay still
    m.userData.noCast = true;
    scene.add(m);
    meshes.push(m);
  }
  const triangles = meshes.reduce((n, m) => n + m.geometry.getAttribute('position').count / 3, 0);
  return { meshes, triangles, wind, dispose() { for (const m of meshes) { scene.remove(m); m.geometry.dispose(); /** @type {THREE.Material} */ (m.material).dispose(); } } };
}

/** Make the first view, add it to the scene, and ride the life's own dispose. @param {{ scene: import('three').Scene, tier?: Parameters<typeof rockDetail>[0], reducedMotion?: boolean }} ctx @param {{ update: Function, dispose(): void }} life */
export function addFirstView(ctx, life) {
  const view = createFirstView(ctx.scene, rockDetail(ctx.tier), !!ctx.reducedMotion);
  const dispose = life.dispose;
  const update = life.update;
  if (view.wind) life.update = (/** @type {number} */ dt, /** @type {number} */ t, /** @type {unknown[]} */ ...rest) => { /** @type {NonNullable<typeof view.wind>} */ (view.wind).set(t); return update.call(life, dt, t, ...rest); };
  life.dispose = () => { view.dispose(); dispose.call(life); };
  return Object.assign(life, { firstView: view });
}
