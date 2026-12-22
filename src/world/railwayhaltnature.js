// Railway Halt, the country round the station (stage b only): the lawn painted by the nature kit (natureground.js) with soft drifts, worn paths and a muddy pond edge; a soft, rounded
// bank over the pond's square corners, with reed clumps; a layered hedgerow with gaps where the line and the paths leave; two ridges of far hills; the station trees as trunks and lumpy
// crowns; and the platform's worn stone (coping, flag joints, a trodden middle). Shapes come from the plant mesher (natureplantgeo.js: three and hash01 only), never from grass.js.
import * as THREE from 'three';
import * as P from './railwayhaltplan.js';
import { hash01 } from './hashmath.js';
import { createMesher, rgb, lerp3, arc } from './natureplantgeo.js';
import { makePaintedGround } from './natureground.js';
import { box } from './railwayhaltparts.js';

/** @typedef {import('./natureplantgeo.js').V3} V3 */
/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
/** @typedef {import('./hollowkit.js').Kit} Kit */
/** @typedef {import('./hollowkit.js').Mats} Mats */
/** @typedef {{ minX: number, maxX: number, minZ: number, maxZ: number }} Rect */

const B = P.RAILWAYHALT_BOUNDS, W = P.POND;
const CX = (W.minX + W.maxX) / 2, CZ = (W.minZ + W.maxZ) / 2, HX = (W.maxX - W.minX) / 2, HZ = (W.maxZ - W.minZ) / 2;
const v3 = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => /** @type {V3} */ ([x, y, z]);
const BIG = 1e6;
const shade = (/** @type {V3} */ c, /** @type {number} */ k) => v3(c[0] * k, c[1] * k, c[2] * k);

/** The distance from the pond's middle to the rectangle's edge along angle a. */
const rectR = (/** @type {number} */ a) => { const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return Math.min(c > 1e-6 ? HX / c : BIG, s > 1e-6 ? HZ / s : BIG); };
/** The pond's drawn shore along angle a: a wobbly rounded oval inside the water's rectangle (its square corners lie under the bank). */
export function shoreR(/** @type {number} */ a) {
  const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), n = 2.6;
  const r = Math.pow(Math.pow(c / (HX - 0.3), n) + Math.pow(s / (HZ - 0.3), n), -1 / n) * (1 + 0.05 * Math.sin(3 * a + 1) + 0.035 * Math.sin(5 * a + 2));
  return Math.min(r, c > 1e-6 ? (HX - 0.15) / c : BIG, s > 1e-6 ? (HZ - 0.15) / s : BIG);
}
/** The distance to the drawn shore (negative in the water). */
export const pondGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - CX, z - CZ) - shoreR(Math.atan2(z - CZ, x - CX));
/** The distance from (x, z) to a rectangle (negative inside). */
const rectGap = (/** @type {Rect} */ r, /** @type {number} */ x, /** @type {number} */ z) => {
  const dx = Math.max(r.minX - x, x - r.maxX), dz = Math.max(r.minZ - z, z - r.maxZ);
  return dx > 0 || dz > 0 ? Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) : Math.max(dx, dz);
};
const platformGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(rectGap(P.PLATFORM, x, z), rectGap(P.FAR_END, x, z));
/** The distance to the gravel lane over the crossing. */
function laneGap(/** @type {number} */ x, /** @type {number} */ z) {
  const { from: a, to: b } = P.LEVEL_CROSSING.lane, dx = b.x - a.x, dz = b.z - a.z;
  const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
}
const ALL_TREES = () => [...P.northTrees(), ...P.meadowTrees(), { ...P.MEADOW.oak, colour: 0x5f8a45, yaw: 0.4 }];

/** The lawn's recipe (the box is the lawn's own extent, set where it is used). */
export const RAILWAYHALT_GROUND_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('meadow'),
  size: 512,
  seed: 23,
  colours: Object.freeze([0x8aab5f, 0x7fa35a, 0x96b366, 0x86a75c]), // the Halt's own warm green
  paths: Object.freeze(P.PATHS.map((g) => Object.freeze({ w: g.w * 0.45, segs: g.segs.map(([a, b, c, d]) => { const l = Math.hypot(c - a, d - b), k = Math.min(0.4, 0.8 / l); return [a + (c - a) * k, b + (d - b) * k, c - (c - a) * k, d - (d - b) * k]; }) }))), // only a narrow core of each trail: the trails are drawn over the floor
  water: pondGap,
  trees: ALL_TREES().map((t) => ({ x: t.x, z: t.z, r: Math.round(0.45 * t.s * 100) / 100 })),
  zones: /** @type {Zone[]} */ ([
    { near: 'noise', scale: 16, within: 0.62, ground: 'straw', amount: 0.22, modeAmount: 0, wobble: 3 }, // broad drifts of drier turf
    { near: 'noise', scale: 6, within: 0.66, ground: 'turf', amount: 0.3, modeAmount: 0 }, // lusher patches
    { near: (x, z) => pondGap(x, z), from: 0, within: 1.1, ground: 'mud', amount: 0.6, modeAmount: 0, wobble: 0.6 }, // the wet, trodden bank
    { near: (x, z) => pondGap(x, z), from: 0, within: 5, ground: 'moss', amount: 0.3, modeAmount: 0, wobble: 2 }, // the greener grass by the water
    { near: platformGap, from: 0, within: 0.9, ground: 'straw', amount: 0.35, modeAmount: 0, wobble: 0.5 }, // the dry strip at the platform's foot
    { near: laneGap, from: 1.2, within: 2.4, ground: 'straw', amount: 0.3, modeAmount: 0, wobble: 1 }, // the lane's dusty verges
  ]),
  grain: 0.7,
});

/**
 * Paints the lawn, and the pond's bank with the very same paint (the same box and key, so there is no seam). Returns the handles ([] when there is no lawn).
 * @param {THREE.Scene} scene @param {import('./naturegroundmat.js').TierLike} tier
 */
export function paintRailwayhaltGround(scene, tier) {
  /** @type {THREE.Mesh[]} */ const lawns = [];
  /** @type {THREE.Mesh | null} */ let bank = null;
  scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (!m.isMesh) return; if (m.userData.ground && !m.userData.trail) lawns.push(m); else if (m.name === 'railwayhalt:bank') bank = m; });
  return lawns.flatMap((mesh, i) => {
    mesh.updateWorldMatrix(true, false);
    const bb = new THREE.Box3().setFromObject(mesh), box = { minX: bb.min.x, maxX: bb.max.x, minZ: bb.min.z, maxZ: bb.max.z };
    const key = `railwayhalt:${mesh.name}`, p = makePaintedGround({ ...RAILWAYHALT_GROUND_RECIPE, box, onto: mesh, tier, key });
    const out = [p];
    if (i === 0 && bank) out.push(makePaintedGround({ ...RAILWAYHALT_GROUND_RECIPE, box, onto: bank, tier, key }));
    const old = mesh.geometry;
    if (old.type !== 'PlaneGeometry') return out;
    const { width, height } = /** @type {THREE.PlaneGeometry} */ (old).parameters; // the painted floor is read by world x and z: two triangles hold it (the old cut comes back on dispose)
    mesh.geometry = new THREE.PlaneGeometry(width, height, 1, 1);
    const dispose = p.dispose;
    out[0] = { ...p, dispose() { if (mesh.geometry !== old) { mesh.geometry.dispose(); mesh.geometry = old; } dispose(); } };
    return out;
  });
}

const lambert = () => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
/** One mesh from a mesher, named, lit, casting shadow or not. */
function meshOf(/** @type {ReturnType<typeof createMesher>} */ m, /** @type {string} */ name, /** @type {boolean} */ cast) {
  const mesh = new THREE.Mesh(m.build(), lambert());
  mesh.name = name;
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noCast: !cast, noMerge: true });
  return mesh;
}

/** The pond's bank: a ring from the rounded shore, over the rectangle's edge (a hair above the water), sloping down to the lawn. Painted with the lawn's paint (paintRailwayhaltGround). */
export function pondBank() {
  const angles = [];
  for (let i = 0; i < 56; i++) angles.push((i / 56) * Math.PI * 2 - Math.PI);
  for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) angles.push(Math.atan2(sz * HZ, sx * HX)); // the four corners exactly, so no tip of the water shows
  angles.sort((a, b) => a - b);
  /** @type {number[]} */ const pos = [];
  for (const a of angles) {
    const c = Math.cos(a), s = Math.sin(a), rows = [[shoreR(a), 0.05], [rectR(a) + 0.08, 0.05], [rectR(a) + 0.55, 0.004]];
    for (const [r, y] of rows) pos.push(CX + c * r, y, CZ + s * r);
  }
  /** @type {number[]} */ const idx = [];
  const n = angles.length;
  const up = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => { // keep every triangle facing the sky
    const ux = pos[b * 3] - pos[a * 3], uz = pos[b * 3 + 2] - pos[a * 3 + 2], vx = pos[c * 3] - pos[a * 3], vz = pos[c * 3 + 2] - pos[a * 3 + 2];
    if (uz * vx - ux * vz >= 0) idx.push(a, b, c); else idx.push(a, c, b);
  };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    for (let r = 0; r < 2; r++) { up(i * 3 + r, j * 3 + r, i * 3 + r + 1); up(j * 3 + r, j * 3 + r + 1, i * 3 + r + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, k) => (k % 3 === 1 ? 1 : 0)), 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0x8a7a58 })); // the paint replaces this when the lawn is painted
  mesh.name = 'railwayhalt:bank';
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noCast: true, noMerge: true });
  return mesh;
}

/** Reed clumps round the shore, thicker at the old corners, a few standing in the shallows. */
export function pondReeds() {
  const m = createMesher(), dark = rgb(0x56743a), light = rgb(0xb3b874), head = rgb(0x5a4530);
  const spots = [];
  for (let i = 0; i < 20; i++) spots.push((i / 20) * Math.PI * 2 + hash01(i, 3, 610) * 0.25);
  for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const a = Math.atan2(sz * HZ, sx * HX); spots.push(a - 0.12, a + 0.1); }
  spots.forEach((a, i) => {
    const k = 0.84 + hash01(i, 5, 611) * 0.22, x = CX + Math.cos(a) * shoreR(a) * k, z = CZ + Math.sin(a) * shoreR(a) * k;
    if (x > B.maxX - 0.6 || hash01(i, 6, 612) < 0.15) return;
    const blades = 5 + Math.floor(hash01(i, 7, 613) * 4);
    for (let b = 0; b < blades; b++) {
      const yaw = hash01(i, b, 614) * 6.283, dx = Math.cos(yaw), dz = Math.sin(yaw), h = 0.7 + hash01(b, i, 615) * 0.7;
      const pts = arc(h, 0.15 + hash01(i, b, 616) * 0.25, dx, dz, 4, x + dx * 0.08, z + dz * 0.08, 0.02);
      m.ribbon(pts, (t) => 0.07 * (1 - t * 0.85), [-dz, dx], dark, lerp3(dark, light, 0.5 + hash01(b, i, 617) * 0.5), 0);
      if (b === 0 && hash01(i, 8, 618) < 0.6) { const top = pts[pts.length - 1]; m.tube([v3(top[0], top[1] - 0.22, top[2]), top], () => 0.035, 4, head, head, 0); }
    }
  });
  return meshOf(m, 'railwayhalt:reeds', false);
}

/** Where a hedge may stand: not across the line, a path or the lane where they leave the edge. */
function hedgeGap(/** @type {number} */ x, /** @type {number} */ z) {
  const ix = Math.max(B.minX + 0.5, Math.min(B.maxX - 0.5, x)), iz = Math.max(B.minZ + 0.5, Math.min(B.maxZ - 0.5, z));
  if ((x < B.minX || x > B.maxX) && Math.abs(z - P.TRACK.z) < 2.6) return true;
  return P.pathGap(ix, iz) < 1.3 || laneGap(ix, iz) < 2.2;
}

/** A layered hedgerow round the edge: a dark, tall back row and a lighter, lower front row of lumpy masses, with now and then a hedge tree standing out of it. */
export function hedgerow() {
  const m = createMesher(), off = 2.2, step = 1.6;
  /** @type {[number, number, number, number][]} */ const pts = []; // x, z and the outward direction
  for (let x = B.minX - off; x <= B.maxX + off; x += step) pts.push([x, B.minZ - off, 0, -1], [x, B.maxZ + off, 0, 1]);
  for (let z = B.minZ - off + step; z < B.maxZ + off - step / 2; z += step) pts.push([B.minX - off, z, -1, 0], [B.maxX + off, z, 1, 0]);
  const backTop = rgb(0x557f3f), backUnder = rgb(0x2f4a26), frontTop = rgb(0x79a352), frontUnder = rgb(0x3f5f30);
  pts.forEach(([x, z, ox, oz], i) => {
    if (hedgeGap(x, z)) return;
    const h = hash01(x, z, 701), j = hash01(z, x, 702), tone = 0.85 + h * 0.3;
    m.blob(v3(x + ox * 0.6, 0.75 + h * 0.45, z + oz * 0.6), v3(1.15 + j * 0.35, 1.0 + h * 0.6, 1.15 + j * 0.3), 703 + i, shade(backTop, tone), backUnder, 0, { detail: 0 });
    m.blob(v3(x - ox * 0.15 + (j - 0.5) * 0.6, 0.4 + j * 0.2, z - oz * 0.15), v3(0.85 + h * 0.3, 0.55 + j * 0.3, 0.8 + h * 0.25), 704 + i, shade(frontTop, 0.9 + j * 0.25), frontUnder, 0, { detail: 0 });
    if (hash01(x, z, 705) < 0.07) hedgeTree(m, x + ox * 0.8, z + oz * 0.8, 1.1 + h * 0.6, 706 + i);
  });
  return meshOf(m, 'railwayhalt:hedge', true);
}

/** A hedge tree: a tall trunk and three crowns. */
function hedgeTree(/** @type {ReturnType<typeof createMesher>} */ m, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ salt) {
  const bark = rgb(0x5b4a3a), top = rgb(0x6a9447), under = rgb(0x33502a), H = 4.2 * s;
  m.tube([v3(x, 0, z), v3(x + 0.1, H * 0.5, z), v3(x + 0.15, H * 0.75, z)], (t) => 0.14 * s * (1 - t * 0.6), 5, bark, bark, 0);
  m.blob(v3(x + 0.15, H * 0.78, z), v3(1.3 * s, 1.0 * s, 1.3 * s), salt, top, under, 0, { detail: 1 });
  for (let k = 0; k < 2; k++) { const a = hash01(x, k, salt) * 6.283; m.blob(v3(x + Math.cos(a) * 0.9 * s, H * (0.62 + k * 0.1), z + Math.sin(a) * 0.9 * s), v3(0.8 * s, 0.65 * s, 0.8 * s), salt + k + 1, shade(top, 1.08), under, 0, { detail: 0 }); }
}

/** Two rings of far hills: a near, greener roll beyond the hedge, and a taller, hazier ridge (the fog takes them toward the sky's cream). */
export function farHills() {
  const m = createMesher(), N = 96;
  const layers = [
    { rx: 64, rz: 50, h0: 2.5, h1: 5, foot: rgb(0x7c9c5c), crest: rgb(0x93ad74), salt: 731 },
    { rx: 104, rz: 86, h0: 7, h1: 15, foot: rgb(0x8fa98a), crest: rgb(0xa9bca6), salt: 741 },
  ];
  for (const L of layers) {
    /** @type {V3[][]} */ const ring = [];
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const roll = 0.5 + 0.3 * Math.sin(a * 3 + L.salt) + 0.2 * Math.sin(a * 7 + L.salt * 0.3) + (hash01(i % N, 1, L.salt) - 0.5) * 0.3;
      const h = L.h0 + (L.h1 - L.h0) * Math.max(0, Math.min(1, roll));
      const at = (/** @type {number} */ k, /** @type {number} */ y) => v3(c * L.rx * k, y, s * L.rz * k);
      ring.push([at(0.84, -0.4), at(0.93, h * 0.55), at(1, h), at(1.12, h * 0.4)]);
    }
    const cols = [L.foot, lerp3(L.foot, L.crest, 0.5), L.crest, L.crest];
    for (let i = 0; i < N; i++) for (let r = 0; r < 3; r++) {
      const a = ring[i][r], b = ring[i + 1][r], c = ring[i][r + 1], d = ring[i + 1][r + 1];
      m.tri(a, b, c, cols[r], cols[r], cols[r + 1]); m.tri(b, d, c, cols[r], cols[r + 1], cols[r + 1]);
    }
  }
  return meshOf(m, 'railwayhalt:hills', false);
}

/** The station trees: a trunk and a crown of lumpy masses in two or three greens, the meadow oak the biggest. */
export function stationTrees() {
  const m = createMesher(), bark = rgb(0x5e4b3b);
  for (const t of ALL_TREES()) {
    const oak = t.x === P.MEADOW.oak.x && t.z === P.MEADOW.oak.z, s = t.s, H = (oak ? 3.0 : 3.4) * s, yaw = t.yaw ?? 0;
    const mid = rgb(t.colour), top = shade(mid, 1.2), under = shade(mid, 0.5);
    m.tube([v3(t.x, 0, t.z), v3(t.x + 0.08 * s, H * 0.4, t.z), v3(t.x + 0.12 * s, H * 0.62, t.z - 0.05 * s)], (u) => (oak ? 0.2 : 0.13) * s * (1 - u * 0.55), 6, bark, shade(bark, 1.15), 0);
    const R = (oak ? 1.35 : 1.0) * s;
    m.blob(v3(t.x, H * 0.72, t.z), v3(R, R * 0.8, R), 800 + Math.round(t.x * 7 + t.z), top, under, 0, { detail: 1 });
    const n = oak ? 7 : 4;
    for (let k = 0; k < n; k++) {
      const a = yaw + (k / n) * 6.283 + hash01(t.x, k, 801) * 0.5, d = R * (0.6 + hash01(t.z, k, 802) * 0.25), y = H * (0.55 + hash01(k, t.x, 803) * 0.3);
      const tone = 0.85 + hash01(k, t.z, 804) * 0.35;
      m.blob(v3(t.x + Math.cos(a) * d, y, t.z + Math.sin(a) * d), v3(R * 0.62, R * 0.5, R * 0.62), 810 + k, shade(top, tone), under, 0, { detail: k % 2 });
    }
  }
  return meshOf(m, 'railwayhalt:trees', true);
}

/** The platforms' worn stone: pale coping slabs along the track edge, flag joints across, and a darker trodden strip down the middle (all in the kit's 'platform' mesh). */
export function drawPlatformWear(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const A of [P.PLATFORM, P.FAR_END]) {
    const len = A.maxX - A.minX, slabs = Math.round(len / 0.9), sw = len / slabs;
    for (let i = 0; i < slabs; i++) box(kit, M, 'platform', i % 2 ? 0xcfc8b8 : 0xc3bba9, A.minX + sw * (i + 0.5), A.y - 0.02, A.maxZ - 0.205, sw - 0.02, 0.026, 0.53, { jit: 0.25, noCast: true });
    for (let x = A.minX + 1.2; x < A.maxX - 0.3; x += 1.2) box(kit, M, 'platform', 0x8e877b, x, A.y - 0.01, (A.minZ + A.maxZ - 0.47) / 2, 0.025, 0.012, A.maxZ - A.minZ - 0.5, { noCast: true });
    const zMid = (A.minZ + A.maxZ - 0.5) / 2;
    for (let x = A.minX + 0.6, k = 0; x < A.maxX - 1; k++) {
      const l = 1 + hash01(k, A.minX, 820) * 2.2, w = 0.7 + hash01(A.minX, k, 821) * 0.4;
      if (hash01(k, 3, 822) > 0.2) box(kit, M, 'platform', 0xa39b8d, Math.min(x + l / 2, A.maxX - 0.6), A.y - 0.01, zMid + (hash01(k, 4, 823) - 0.5) * 0.2, l, 0.013, w, { jit: 0.3, noCast: true });
      x += l + 0.3 + hash01(k, 5, 824) * 1.2;
    }
  }
}
