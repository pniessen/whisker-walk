// ALPINE VILLAGE: THE GROUND'S TEXTURE (beauty pass). What a high meadow floor really looks like close to: a worn, darker track down the middle of every path (the way feet and cart wheels leave it),
// tufts of tall meadow grass and a few dry stalks along the path edges and round the boulders, small grey stones lying at the path's edge, a skirt of scree at the foot of the rock wall, soft patches of
// clover, straw and bare earth across the lawn, and a brown mat of fallen pine needles under every pine. The patches fade into the lawn at their rim (the rim takes the lawn's own tint), so there is no hard edge.
// ONE merged non-casting mesh (one draw), no collider (stones and tufts keep off the paths and off every collider), no light, no words, no random draw (hash01 of the place), nothing moves, so reduced motion
// shows the same frame. LOW keeps every other piece (half the triangles), LITE (bare, rung 7 or more) none. Part of the lazy stage (alpinestageb.js chains addGroundTexture onto the life); nothing runs at start-up.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './alpinevillageplan.js';
import { alpineGroundTint } from './alpinetint.js';
import { woodpileLevel } from './alpinewoodpile.js';
/** @typedef {ReturnType<typeof import('./alpinelife.js').createAlpineLife>} AlpineLife */
/** @typedef {import('./alpinewoodpile.js').Tier} Tier */
/** @typedef {{ x: number, z: number, r: number, c: number }} Patch */
/** @typedef {{ x: number, z: number, h: number, lean: number, yaw: number, c: number }} Tuft */
/** @typedef {{ x: number, z: number, s: number, yaw: number, c: number }} Stone */
/** @typedef {{ ax: number, az: number, bx: number, bz: number, hw: number, k: number, s0: number, fa: boolean, fb: boolean }} Run */

export const GROUND = Object.freeze({ maxTris: 2500, lift: 0.045 });
const SAND = 0xcdbb94;
const WEAR = [0xa8946e, 0xb09d77, 0x9c8a66]; // the trodden middle: darker, a little warmer
const TURF = [0x6f9a4e, 0x86ab5a, 0x5f8a45]; // clover and fresh grass
const STRAW = [0xb4b068, 0xa3a25c, 0xc2b676]; // dry meadow
const EARTH = [0xa38a66, 0x95805f]; // bare trodden earth in the village
const NEEDLES = [0x7a5a3a, 0x6b4e33, 0x84623f]; // pine needles
const MOSS = [0x5d8248, 0x6a8d4e];
const BLADES = [0x5f8f48, 0x76a352, 0x8fb263, 0xb6b46a]; // fresh to straw
const STONES = [0x8d8678, 0x9b9484, 0x7a7367, 0xa49c8a];
const SCREE = [0x857d6f, 0x6f685c, 0x938a78];
const R_WALL = P.ROCK_WALL.z;

/** 'lite' (bare or rung 7+): none; 'low': half; else 'high' (the same ladder as the firewood). */
export const groundLevel = woodpileLevel;

/** @returns {Run[]} The path's pieces, each cut into runs of about 7 m: where its worn middle is laid. */
function runs() {
  /** @type {Run[]} */ const out = [];
  const ends = P.PATHS.flatMap((g) => g.segs.flatMap(([ax, az, bx, bz]) => [[ax, az], [bx, bz]]));
  const free = (/** @type {number} */ x, /** @type {number} */ z) => ends.filter(([ex, ez]) => Math.hypot(ex - x, ez - z) < 0.5).length < 2; // a path's loose end: the worn middle fades out there
  P.PATHS.forEach((g, gi) => g.segs.forEach(([ax, az, bx, bz], si) => {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 7));
    for (let i = 0; i < n; i++) out.push({ ax: ax + ((bx - ax) * i) / n, az: az + ((bz - az) * i) / n, bx: ax + ((bx - ax) * (i + 1)) / n, bz: az + ((bz - az) * (i + 1)) / n, hw: g.w / 2, k: gi * 97 + si * 13 + i, s0: (Math.hypot(bx - ax, bz - az) * i) / n, fa: i === 0 && free(ax, az), fb: i === n - 1 && free(bx, bz) });
  }));
  return out;
}

const fromPath = (/** @type {number} */ x, /** @type {number} */ z) => P.pathGap(x, z);
const colliders = P.alpineVillageColliders();
/** True when (x, z) is inside the lawn's walkable room, clear of every collider by `pad` and every path by `gap`. */
function clear(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ pad, /** @type {number} */ gap) {
  const B = P.ALPINEVILLAGE_BOUNDS;
  if (x < B.minX + 1.5 || x > B.maxX - 1.5 || z < R_WALL + 0.8 || z > B.maxZ - 1.5) return false;
  if (fromPath(x, z) < gap) return false;
  for (const c of colliders) if (Math.hypot(x - c.x, z - c.z) < c.r + pad) return false;
  return true;
}

/** The ground's plan, as plain numbers: the worn runs, the soft patches, the pine mats, the grass tufts and the stones. */
export function groundPlan(level = 'high') {
  if (level === 'lite') return { runs: /** @type {Run[]} */ ([]), patches: /** @type {Patch[]} */ ([]), tufts: /** @type {Tuft[]} */ ([]), stones: /** @type {Stone[]} */ ([]) };
  const low = level === 'low';
  const inCore = (/** @type {Run} */ r) => { const x = (r.ax + r.bx) / 2, z = (r.az + r.bz) / 2; return x > P.VILLAGE.minX - 2 && x < P.VILLAGE.maxX + 2 && z > P.VILLAGE.minZ - 2 && z < P.VILLAGE.maxZ + 2; }; // the village lanes are trodden flat, with no ruts
  const wear = runs().filter((r) => !inCore(r) && !r.fa && !r.fb).filter((_, i) => !low || i % 2 === 0);
  /** @type {Patch[]} */ const patches = [];
  for (let gx = -46; gx < 46; gx += 4.4) for (let gz = R_WALL + 2; gz < 40; gz += 4.4) {
    const x = gx + hash01(gx, gz, 1) * 5, z = gz + hash01(gx, gz, 2) * 5, r = 1.3 + hash01(gx, gz, 3) * 1.9;
    if (hash01(gx, gz, 4) > 0.56 || fromPath(x, z) < r * 0.8 + 0.2) continue;
    if (colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r * 0.6)) continue;
    if (x < -46 + r || x > 46 - r || z > 40 - r || z < R_WALL + 1.5 + r) continue;
    const village = x > P.VILLAGE.minX - 2 && x < P.VILLAGE.maxX + 2 && z > P.VILLAGE.minZ - 2 && z < P.VILLAGE.maxZ + 4;
    const pick = hash01(x, z, 5);
    const pal = village ? (pick < 0.55 ? EARTH : TURF) : z < R_WALL + 9 ? MOSS : pick < 0.45 ? STRAW : TURF;
    patches.push({ x, z, r: village ? r * 0.7 : r, c: pal[Math.floor(hash01(x, z, 6) * pal.length)] });
  }
  for (const [x, z, r, pal] of [[5.5, 37.2, 2.1, TURF[0]], [-7.5, 38.2, 2.4, STRAW[1]], [9.5, 39, 1.8, EARTH[1]], [-12, 36.5, 1.9, TURF[2]], [2.5, 40, 1.3, STRAW[0]], [-3, 40.4, 1.2, TURF[1]], [13, 36, 1.6, STRAW[2]], [-0.5, 33.6, 1.0, TURF[0]]]) { // the lawn at her feet when she arrives
    if (fromPath(x, z) > r * 0.8 + 0.1 && z < 41.4 - r) patches.push({ x, z, r, c: pal });
  }
  for (let i = 0; i < 6; i++) { // and a few more round the arrival, where the first look is
    const side = i % 2 ? 1 : -1, r = 1.3 + hash01(i, 8, 3) * 1.1, x = side * (4.5 + hash01(i, 9, 3) * 9), z = 30.5 + hash01(i, 10, 3) * 10;
    if (fromPath(x, z) < r * 0.8 + 0.2 || z > 41.4 - r || colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r * 0.6)) continue;
    patches.push({ x, z, r, c: [TURF[0], STRAW[1], EARTH[1], TURF[2]][i % 4] });
  }
  for (const t of P.slopeTrees()) patches.push({ x: t.x, z: t.z, r: 1.5 * t.s + 0.4, c: NEEDLES[Math.floor(hash01(t.x, t.z, 7) * 3)] }); // the needles under a pine
  const keep = (/** @type {number} */ i) => !low || i % 2 === 0;
  /** @type {Tuft[]} */ const tufts = [];
  const tuft = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s) => tufts.push({ x, z, h: 0.24 + hash01(x, z, 8) * 0.25, lean: 0.12 + hash01(x, z, 9) * 0.2, yaw: hash01(x, z, 10) * 6.28, c: s });
  for (const r of runs()) { // along both edges of every path, outside the worn edge
    for (const side of [-1, 1]) {
      const t = hash01(r.k, side, 11);
      if (t > 0.38) continue;
      const u = 0.15 + hash01(r.k, side, 12) * 0.7, dx = r.bx - r.ax, dz = r.bz - r.az, len = Math.hypot(dx, dz) || 1;
      const off = (r.hw + 0.25 + hash01(r.k, side, 13) * 0.5) * side;
      const x = r.ax + dx * u - (dz / len) * off, z = r.az + dz * u + (dx / len) * off;
      if (clear(x, z, 0.3, 0.12) && !(x > P.VILLAGE.minX && x < P.VILLAGE.maxX && z > P.VILLAGE.minZ && z < P.VILLAGE.maxZ)) tuft(x, z, Math.floor(hash01(x, z, 14) * 4));
    }
  }
  for (const k of P.slopeRocks()) for (let j = 0; j < 3; j++) { // grass grows up round a boulder
    const a = hash01(k.x, k.z, 15 + j) * 6.28, d = k.r * 1.15 + 0.3;
    const x = k.x + Math.cos(a) * d, z = k.z + Math.sin(a) * d;
    if (clear(x, z, 0.1, 0.5)) tuft(x, z, Math.floor(hash01(x, z, 14) * 4));
  }
  for (let i = 0; i < 40; i++) { // a handful on the lawn where she arrives, the first thing she sees
    const x = -13 + hash01(i, 3, 16) * 26, z = 33.5 + hash01(i, 4, 16) * 7.5;
    if (clear(x, z, 0.3, 0.7)) tuft(x, z, Math.floor(hash01(x, z, 14) * 4));
  }
  for (let i = 0; tufts.length < 84 && i < 200; i++) { // and loose in the meadows
    const x = -44 + hash01(i, 1, 16) * 88, z = R_WALL + 3 + hash01(i, 2, 16) * (36 - R_WALL - 3);
    if (clear(x, z, 0.3, 0.8) && !(x > P.VILLAGE.minX - 1 && x < P.VILLAGE.maxX + 1 && z > P.VILLAGE.minZ - 1 && z < P.VILLAGE.maxZ + 1)) tuft(x, z, Math.floor(hash01(x, z, 14) * 4));
  }
  /** @type {Stone[]} */ const stones = [];
  const stone = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s, /** @type {number[]} */ pal) => clear(x, z, 0.05, 0.12) && stones.push({ x, z, s, yaw: hash01(x, z, 17) * 6.28, c: pal[Math.floor(hash01(x, z, 18) * pal.length)] });
  const cluster = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s, /** @type {number[]} */ pal) => {
    stone(x, z, s, pal);
    stone(x + 0.3 * s / 0.2, z + 0.12, s * 0.55, pal);
  };
  for (const r of runs()) { // a cluster of stones at the path's edge every so often
    if (hash01(r.k, 3, 19) > 0.45) continue;
    const side = hash01(r.k, 4, 19) < 0.5 ? -1 : 1, dx = r.bx - r.ax, dz = r.bz - r.az, len = Math.hypot(dx, dz) || 1, u = 0.2 + hash01(r.k, 5, 19) * 0.6;
    const off = (r.hw + 0.3) * side;
    const x = r.ax + dx * u - (dz / len) * off, z = r.az + dz * u + (dx / len) * off;
    if (clear(x, z, 0.5, 0.15)) cluster(x, z, 0.2 + hash01(x, z, 20) * 0.14, STONES);
  }
  for (let i = 0; i < 13; i++) { // scree at the wall's foot
    const x = -44 + hash01(i, 6, 21) * 88, z = R_WALL + 1.1 + hash01(i, 7, 21) * 3.2;
    if (clear(x, z, 0.4, 0.2)) stone(x, z, 0.14 + hash01(x, z, 22) * 0.18, SCREE);
  }
  return { runs: wear, patches: patches.filter((_, i) => keep(i)), tufts: tufts.filter((_, i) => keep(i)), stones: stones.filter((_, i) => keep(i)) };
}

const _a = new THREE.Color(), _b = new THREE.Color();
const up = (/** @type {number} */ x, /** @type {number} */ z, d = 0) => P.slopeY(x, z) + GROUND.lift + d;
/** Pushes one triangle (positions, colours, normals). Mode 'up': wound to face up, lit like the lawn. 'out': wound away from `c`, lit by its own face. 'blade': as given, lit as the lawn (seen from both sides). */
function tri(/** @type {number[]} */ pos, /** @type {number[]} */ col, /** @type {number[]} */ nor, /** @type {number[][]} */ v, /** @type {THREE.Color[]} */ cs, mode = 'up', /** @type {number[] | null} */ c = null) {
  let [p, q, r] = [0, 1, 2];
  const e1 = [v[1][0] - v[0][0], v[1][1] - v[0][1], v[1][2] - v[0][2]], e2 = [v[2][0] - v[0][0], v[2][1] - v[0][1], v[2][2] - v[0][2]];
  const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  let flip = false;
  if (mode === 'up') flip = n[1] < 0;
  if (mode === 'out' && c) flip = n[0] * (v[0][0] - c[0]) + n[1] * (v[0][1] - c[1]) + n[2] * (v[0][2] - c[2]) < 0;
  if (flip) { q = 2; r = 1; n[0] = -n[0]; n[1] = -n[1]; n[2] = -n[2]; }
  const l = Math.hypot(n[0], n[1], n[2]) || 1;
  for (const i of [p, q, r]) { pos.push(v[i][0], v[i][1], v[i][2]); col.push(cs[i].r, cs[i].g, cs[i].b); if (mode === 'out') nor.push(n[0] / l, n[1] / l, n[2] / l); else nor.push(0, 1, 0); }
}
/** The lawn's own colour at (x, z): the patches' rim is this, so they melt into it. */
function lawn(/** @type {number} */ x, /** @type {number} */ z, /** @type {THREE.Color} */ out) {
  const t = alpineGroundTint(x, z);
  return out.set(P.LOOK.grass).multiply(_b.setRGB(t[0] * 1.07, t[1] * 1.07, t[2] * 1.07));
}

/** The merged geometry: vertex colours, flat parts lying just over the lawn, the tufts standing, the stones low and faceted. */
export function groundGeometry(/** @type {ReturnType<typeof groundPlan>} */ plan) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  /** @type {number[]} */ const nor = [];
  const rimC = new THREE.Color(), mid = new THREE.Color(), tmp = new THREE.Color();
  const sand = new THREE.Color(0xd8caa6), deep = new THREE.Color(), soft = new THREE.Color();
  for (const r of plan.runs) { // two wheel ruts along every path run: soft bands, darker in the middle, a little wavy, running out to a point at a path's loose end
    const dx = r.bx - r.ax, dz = r.bz - r.az, len = Math.hypot(dx, dz) || 1, nx = -dz / len, nz = dx / len;
    const at = (/** @type {number} */ u, /** @type {number} */ o) => { const o2 = o + Math.sin((r.s0 + u * len) * 0.21 + r.k * 0.0) * 0.09 + Math.sin((r.s0 + u * len) * 0.67) * 0.03; const x = r.ax + dx * u + nx * o2, z = r.az + dz * u + nz * o2; return [x, up(x, z), z]; };
    deep.set(WEAR[Math.floor(hash01(r.ax, r.az, 31) * 3)]).multiplyScalar(0.82 + hash01(r.ax, r.az, 30) * 0.16);
    soft.copy(sand).lerp(deep, 0.45);
    for (const side of [-1, 1]) {
      const o = side * r.hw * 0.36, ha = r.fa ? 0.03 : 0.26, hb = r.fb ? 0.03 : 0.26;
      const c0 = r.fa ? sand : deep, c1 = r.fb ? sand : deep, e0 = r.fa ? sand : soft, e1 = r.fb ? sand : soft;
      tri(pos, col, nor, [at(0, o - ha), at(0, o), at(1, o)], [e0, c0, c1]);
      tri(pos, col, nor, [at(0, o - ha), at(1, o), at(1, o - hb)], [e0, c1, e1]);
      tri(pos, col, nor, [at(0, o), at(0, o + ha), at(1, o + hb)], [c0, e0, e1]);
      tri(pos, col, nor, [at(0, o), at(1, o + hb), at(1, o)], [c0, e1, c1]);
    }
  }
  for (const p of plan.patches) { // a soft patch: an eight-sided fan, its middle the patch's colour, its rim the lawn's
    mid.set(p.c);
    const n = 8, ph = hash01(p.x, p.z, 40) * 6.28;
    /** @type {number[][]} */ const ring = [];
    for (let i = 0; i < n; i++) {
      const a = ph + (i / n) * 6.28, rr = p.r * (0.75 + hash01(p.x + i, p.z, 41) * 0.5);
      const x = p.x + Math.cos(a) * rr, z = p.z + Math.sin(a) * rr * 0.8;
      ring.push([x, up(x, z, -0.012), z]);
    }
    const c = [p.x, up(p.x, p.z, -0.012), p.z];
    for (let i = 0; i < n; i++) {
      const a = ring[i], b = ring[(i + 1) % n];
      tri(pos, col, nor, [c, a, b], [mid, lawn(a[0], a[2], rimC.clone()), lawn(b[0], b[2], tmp.clone())]);
    }
  }
  for (const t of plan.tufts) { // a tuft: five blades fanned from one root, each a thin leaning triangle, dark at the root and light at the tip
    for (let j = 0; j < 5; j++) {
      const a = t.yaw + j * 1.26 + hash01(t.x, t.z, 50 + j) * 0.6, h = t.h * (0.55 + hash01(t.x, t.z, 54 + j) * 0.55), l = t.lean * (0.5 + j * 0.2);
      const rx = t.x + Math.cos(a) * 0.05, rz = t.z + Math.sin(a) * 0.05, y0 = P.slopeY(rx, rz) - 0.01;
      const tx = rx + Math.cos(a) * l * h * 1.6, tz = rz + Math.sin(a) * l * h * 1.6;
      const w = 0.04, sx = -Math.sin(a) * w, sz = Math.cos(a) * w;
      _a.set(BLADES[(t.c + (j & 1)) % 4]);
      tmp.copy(_a).multiplyScalar(0.62);
      tri(pos, col, nor, [[rx - sx, y0, rz - sz], [rx + sx, y0, rz + sz], [tx, y0 + h, tz]], [tmp, tmp, _a], 'blade');
    }
  }
  for (const s of plan.stones) { // a stone: a five-sided bipyramid, its corners moved a little so no two alike; pale on top, dark underneath, half buried
    const ca = Math.cos(s.yaw), sa = Math.sin(s.yaw), gy0 = P.slopeY(s.x, s.z);
    const w = s.s * (0.9 + hash01(s.x, s.z, 60) * 0.4), d = s.s * (0.7 + hash01(s.x, s.z, 61) * 0.4), hgt = s.s * (0.75 + hash01(s.x, s.z, 63) * 0.4);
    const pt = (/** @type {number} */ lx, /** @type {number} */ y, /** @type {number} */ lz) => [s.x + lx * ca - lz * sa, gy0 + y, s.z + lx * sa + lz * ca];
    const ring = [0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * 6.283 + hash01(s.x, i, 64) * 0.4, j = 0.85 + hash01(s.x + i, s.z, 62) * 0.3; return pt(Math.cos(a) * w * j, hgt * 0.35 * (0.8 + 0.4 * hash01(s.x, i, 65)), Math.sin(a) * d * j); });
    const apex = pt((hash01(s.x, s.z, 66) - 0.5) * w * 0.5, hgt, (hash01(s.x, s.z, 67) - 0.5) * d * 0.5), base = pt(0, -hgt * 0.25, 0), cen = pt(0, hgt * 0.3, 0);
    const top = new THREE.Color(s.c).multiplyScalar(1.15), side = new THREE.Color(s.c).multiplyScalar(0.88), low = new THREE.Color(s.c).multiplyScalar(0.5);
    for (let i = 0; i < 5; i++) {
      const a = ring[i], b = ring[(i + 1) % 5];
      tri(pos, col, nor, [a, b, apex], [side, side, top], 'out', cen);
      tri(pos, col, nor, [b, a, base], [side, side, low], 'out', cen);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
  return g;
}

/** Adds the ground's texture to a life object (alpinelife.js's) by chaining dispose onto it and keeping every other member. LITE adds nothing. */
export function addGroundTexture(/** @type {AlpineLife & { groundTexture?: THREE.Mesh }} */ life, /** @type {{ tier?: Tier } | undefined} */ ctx) {
  const plan = groundPlan(groundLevel(ctx?.tier));
  if (!plan.runs.length || !life.group) return life;
  const geo = groundGeometry(plan), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.96, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'alpine:groundtexture';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  life.group.add(mesh);
  let done = false;
  return {
    ...life,
    groundTexture: mesh,
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      life.group.remove(mesh);
      geo.dispose();
      mat.dispose();
    },
  };
}
