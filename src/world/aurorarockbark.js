// =============================================================================
// AURORA ICE BAY, beauty pass "rock and bark": the texture of what stands there. One lazy-stage file (aurorastaged.js calls createRockBark), one merged mesh, one draw call, no collider, no light.
// What it adds, biggest first (what fills the picture from the path):
//   * the edge ridge's snow boulders gain an exposed face of dark layered rock (basalt and gneiss, the stone of a polar shore), stepped strata with a snow cap and snow dusting on every
//     ledge, orange and grey-green crust lichen on the sunny faces, and a loose chunk at the foot;
//   * the lamp posts, start posts, flag post and lookout lamp post get a weathered, silvered, knotty wood sleeve with a rope band, a snow cap and a drift at the foot;
//   * the ice cave's arch sits on dark rock footings, with snow on its top blocks and layered shelves of ice round its base;
//   * the colony's ledges get a rim of fallen rock; the lookout's deck gets boards of different weathering and snow lying along its rail.
// Seeded placement only (hash01 of the plan's own numbers; no Math.random, no clock): the same every time. It is still: nothing moves, so reduced motion has nothing to hold.
// Every piece stands on a boulder, ledge, post or the deck that is already there (the colliders stay exactly as they are); none is on a trail.
// The plan (rockBarkPlan) is pure data; the drawing (rockBarkGeometry) turns a plan into one flat-shaded vertex-coloured geometry.
// =============================================================================

import * as THREE from 'three';
import * as P from './auroraplan.js';
import { hash01 } from './hashmath.js';
import { litMaterial } from '../render/materials.js';

export const RB = Object.freeze({ maxTris: 2500, lowShare: 0.55 });
const TRIS = Object.freeze({ slab: 12, chunk: 20, sleeve: 48, ring: 16, rock: 80, drift: 20, ice: 12, shard: 20 });

const ROCK = Object.freeze([0x5a6372, 0x6b7584, 0x7a7d86, 0x655e59, 0x888d94]);
const WOOD = Object.freeze([0x8e8678, 0x7a7063, 0x9a9387, 0x6a5e50]);
const ICE = Object.freeze([0xa3d4ee, 0x8cc4e6, 0xc2e6f8]);
const SNOW = 0xf1f6ff, IRON = 0x2c2a2a;
const LICHEN = Object.freeze([0xc29a45, 0xa9b58a]);

/** @typedef {{ t: 'slab' | 'chunk' | 'sleeve' | 'ring' | 'rock' | 'drift' | 'ice' | 'shard', g: number, x: number, y: number, z: number, a: number, b: number, c: number, yaw: number, tilt: number, hex: number, seed: number, snow?: boolean, lichen?: boolean }} Piece */

/** The plan: every piece, grouped (g) so that the lower rung can keep every other group. */
export function rockBarkPlan() {
  /** @type {Piece[]} */ const out = [];
  let tris = 0, g = 0;
  const put = (/** @type {Omit<Piece, 'g'>} */ p, /** @type {number} */ group) => { out.push({ ...p, g: group }); tris += TRIS[p.t]; };
  const room = (/** @type {number} */ n) => tris + n <= RB.maxTris;
  const pick = (/** @type {readonly number[]} */ list, /** @type {number} */ k) => list[Math.floor(k * list.length) % list.length];

  // ---- the big posts: lamps, start posts, flag, lookout lamp -------------------------------------------------------------------------
  /** @type {[number, number, number, number, number][]} */ const posts = [];
  for (const k of P.LAMPS) posts.push([k.x, k.z, 0.08, 0.12, 2.6]);
  const S = P.SLIDE, half = P.SLIDE_WIDTH / 2;
  {
    const [sx, sz] = S[0], [tx, tz] = S[1], d = Math.hypot(tx - sx, tz - sz), nx = -(tz - sz) / d, nz = (tx - sx) / d;
    for (const s of [1, -1]) posts.push([sx + nx * s * (half + 0.35), sz + nz * s * (half + 0.35), 0.1, 0.13, 3]);
  }
  { const [fx, fz] = S[S.length - 1]; posts.push([fx - 2.4, fz, 0.07, 0.09, 3.2]); }
  posts.push([P.LOOKOUT.x - 2.8, P.LOOKOUT.z + 2.2, 0.08, 0.1, 2.4]);
  posts.forEach(([x, z, rt, rb, h], i) => {
    const seed = i + 11;
    put({ t: 'sleeve', x, y: h * 0.5, z, a: rt * 1.22, b: rb * 1.22, c: h * 0.96, yaw: 0, tilt: 0, hex: pick(WOOD, hash01(x, z, 5)), seed }, g);
    put({ t: 'ring', x, y: h * 0.55, z, a: (rt + (rb - rt) * 0.45) * 1.3, b: 0, c: 0.07, yaw: 0, tilt: 0, hex: IRON, seed }, g);
    put({ t: 'chunk', x, y: h + 0.02, z, a: rt * 2.6, b: 0.07, c: rt * 2.6, yaw: hash01(x, z, 6) * 6, tilt: 0, hex: SNOW, seed }, g);
    g++;
  });

  // ---- the ice cave: dark footings, snow on the top blocks, layered shelves of ice round the base --------------------------------------
  {
    const C = P.CAVE;
    // broken blue-white ice at the arch's feet: a few big tilted blocks and a shard or two each side, a snow drift against each heap (the cave's own ice, not grey stone)
    for (let side = -1; side <= 1; side += 2) {
      const si = side < 0 ? 0 : 1, bx = C.x + side * (C.r + 0.9), bz = C.z + 0.7;
      const blocks = [[0, 0, 1.25, 1.0, 1.1, 0.3], [side * 1.25, 0.55, 0.85, 0.6, 0.8, -0.5], [side * 0.5, 1.0, 0.7, 0.8, 0.6, 0.9], [side * 2.3, 0.1, 0.55, 0.4, 0.5, 0.2]];
      blocks.forEach(([dx, dz, w, h, d, lean], n) => {
        const s = si * 8 + n;
        put({ t: 'ice', x: bx + dx, y: -0.05, z: bz + dz, a: w, b: h, c: d, yaw: hash01(s, 1, 21) * 3, tilt: lean * 0.35, hex: pick(ICE, hash01(s, 2, 22)), seed: 30 + s }, g);
      });
      put({ t: 'shard', x: bx - side * 0.3, y: 0.3, z: bz + 0.35, a: 0.34, b: 1.7, c: 0.34, yaw: si, tilt: side * 0.22, hex: ICE[2], seed: 50 + si }, g);
      put({ t: 'shard', x: bx + side * 1.7, y: 0.2, z: bz + 0.85, a: 0.26, b: 1.1, c: 0.26, yaw: si + 2, tilt: -side * 0.3, hex: ICE[0], seed: 52 + si }, g);
      put({ t: 'drift', x: bx + side * 0.6, y: -0.05, z: bz + 1.05, a: 2.1, b: 0.5, c: 1.0, yaw: 0.2 * side, tilt: 0, hex: SNOW, seed: 54 + si }, g);
      g++;
    }
    for (let i = 0; i < 9; i += 2) { // the arch's own blocks: snow lying on the upper ones
      const a = ((i + 1) / 10) * Math.PI, r = 1.1 + hash01(i + 1, 7, 2) * 0.35;
      put({ t: 'chunk', x: C.x - Math.cos(a) * C.r, y: 0.4 + Math.sin(a) * C.r * 0.95 + r * 0.66, z: C.z, a: r * 0.55, b: 0.17, c: r * 0.55, yaw: i * 1.7, tilt: 0, hex: SNOW, seed: 40 + i }, g);
    }
    g++;
  }

  // ---- the lookout: boards of different weathering, snow along the rail ------------------------------------------------------------------
  {
    const L = P.LOOKOUT;
    const post = (/** @type {number} */ i) => [L.x + Math.cos(Math.PI + (i / 10) * Math.PI) * L.r, L.z + Math.sin(Math.PI + (i / 10) * Math.PI) * L.r];
    for (let i = 0; i < 10; i++) {
      const [x, z] = post(i), [qx, qz] = post(i + 1);
      put({ t: 'slab', x: (x + qx) / 2, y: 1.03, z: (z + qz) / 2, a: 0.12, b: 0.07, c: Math.hypot(qx - x, qz - z) * 0.92, yaw: Math.atan2(qx - x, qz - z), tilt: 0, hex: SNOW, seed: 80 + i }, g);
      if (i % 2) g++;
    }
    g++;
  }

  // ---- the edge ridge: an exposed face of layered dark rock on the inward flank of about every second snow boulder, spread along the whole edge ------------
  // Few and large, in uneven groups with long plain stretches between: each group is [a big outcrop, then smaller ones] on the listed boulders (indices of P.ridge()).
  const ridge = P.ridge();
  const GROUPS = [[8, 10], [18], [26, 28], [40], [5, 7], [17, 15], [29], [51, 53]];
  const g0 = g;
  GROUPS.forEach((grp, gi) => {
    grp.forEach((i, n) => {
      const k = ridge[i];
      const west = k.x < -29.5, east = k.x > 29.5, ix = west ? 1 : east ? -1 : 0, iz = west || east ? 0 : -1;
      const tx = -iz, tz = ix; // along the face
      const big = n === 0, s = k.r, sc = big ? 1 : 0.62 - n * 0.05;
      const cost = TRIS.rock + (big ? 2 : 1) * TRIS.drift;
      if (!room(cost)) return;
      const along = n * (s * 1.3) * (hash01(k.x, k.z, 150) < 0.5 ? 1 : -1);
      const x = k.x + ix * s * 0.45 + tx * along, z = k.z + iz * s * 0.45 + tz * along, sd = 200 + i;
      const w = s * 1.15 * sc * (0.85 + 0.3 * hash01(k.x, k.z, 120)), h = (1.5 + 0.9 * hash01(k.x, k.z, 121)) * sc * (big ? 1.15 : 1);
      put({ t: 'rock', x, y: -0.12, z, a: w, b: h, c: w * (0.8 + 0.4 * hash01(k.x, k.z, 122)), yaw: hash01(k.x, k.z, 112) * 6, tilt: (hash01(k.x, k.z, 113) - 0.5) * 0.14, hex: pick(ROCK, hash01(k.x, k.z, 135)), seed: sd }, g0 + gi);
      // snow drifted against the foot, on the open side, and a second lower lap along the face
      put({ t: 'drift', x: x + ix * w * 0.6, y: -0.1, z: z + iz * w * 0.6, a: w * 0.8, b: 0.28 * sc + 0.08, c: w * 0.7, yaw: Math.atan2(ix, iz), tilt: 0, hex: SNOW, seed: sd + 1000 }, g0 + gi);
      if (big) put({ t: 'drift', x: x + tx * w * 0.7, y: -0.1, z: z + tz * w * 0.7, a: w * 0.6, b: 0.22 * sc + 0.06, c: w * 0.5, yaw: 1 + n, tilt: 0, hex: SNOW, seed: sd + 2000 }, g0 + gi);
    });
    g = g0 + gi + 1;
  });
  return Object.freeze(out.map((p) => Object.freeze(p)));
}

export const planTris = (/** @type {readonly Piece[]} */ plan) => plan.reduce((n, p) => n + TRIS[p.t], 0);
/** The pieces a tier draws: all, every other group on the low rung (about half the triangles), none on the bare one. */
export function piecesFor(/** @type {readonly Piece[]} */ plan, /** @type {{ bare?: boolean, rung?: number, name?: string } | null | undefined} */ tier) {
  if (tier && (tier.bare === true || (tier.rung ?? 0) >= 7)) return [];
  if (tier && (tier.name === 'low' || (tier.rung ?? 0) >= 3)) return plan.filter((p) => p.g % 2 === 0);
  return plan;
}

const _a = new THREE.Color(), _b = new THREE.Color();
/** Turns pieces into one flat-shaded, vertex-coloured geometry (non-indexed). */
export function rockBarkGeometry(/** @type {readonly Piece[]} */ pieces) {
  /** @type {number[]} */ const pos = [], col = [];
  const m4 = new THREE.Matrix4(), e = new THREE.Euler();
  for (const p of pieces) {
    /** @type {THREE.BufferGeometry} */ let geo;
    if (p.t === 'slab') geo = new THREE.BoxGeometry(p.a, p.b, p.c).translate(0, p.b / 2, 0);
    else if (p.t === 'chunk') geo = new THREE.IcosahedronGeometry(1, 0).scale(p.a, p.b, p.c);
    else if (p.t === 'sleeve') geo = new THREE.CylinderGeometry(p.a, p.b, p.c, 8, 3, true);
    else if (p.t === 'rock') geo = new THREE.IcosahedronGeometry(1, 1);
    else if (p.t === 'drift') geo = new THREE.IcosahedronGeometry(1, 0);
    else if (p.t === 'ice') geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    else if (p.t === 'shard') geo = new THREE.CylinderGeometry(0.06, 1, 1, 5, 1).translate(0, 0.5, 0);
    else geo = new THREE.CylinderGeometry(p.a, p.a, p.c, 8, 1, true);
    geo = geo.index ? geo.toNonIndexed() : geo;
    const P0 = geo.attributes.position;
    for (let i = 0; i < P0.count; i++) { // chip and knot: every shared corner moves the same way
      const x = P0.getX(i), y = P0.getY(i), z = P0.getZ(i), k = (/** @type {number} */ n) => hash01(Math.round(x * 97) + n, Math.round(y * 89) + Math.round(z * 83) * 7, p.seed);
      if (p.t === 'slab') {
        const top = y > p.b * 0.5 ? 0.82 : 1;
        P0.setXYZ(i, x * top + (k(1) - 0.5) * p.a * 0.16, y + (k(2) - 0.5) * p.b * 0.28, z * top + (k(3) - 0.5) * p.c * 0.16);
      } else if (p.t === 'chunk') {
        const r = 0.78 + 0.44 * k(4);
        P0.setXYZ(i, x * r, y * (0.8 + 0.4 * k(5)), z * r);
      } else if (p.t === 'sleeve') {
        const r = 0.86 + 0.28 * k(6);
        P0.setXYZ(i, x * r, y, z * r);
      } else if (p.t === 'rock') { // a broken outcrop: uneven faceted radius, flat buried base, wide at the foot and narrowing to a ragged top
        const yy = Math.min(y, 0.78 + 0.18 * k(7)), r = 0.6 + 0.65 * k(4), yl = yy < 0 ? yy * 0.9 : yy;
        const taper = 1.15 - 0.7 * Math.min(1, Math.max(0, yl)) - 0.12 * k(8);
        P0.setXYZ(i, x * r * taper * p.a, (yl * (0.82 + 0.3 * k(5)) + 0.04) * p.b, z * r * taper * p.c);
      } else if (p.t === 'drift') { // snow heaped against a foot: low, wide, uneven, buried below
        const r = 0.8 + 0.4 * k(4);
        P0.setXYZ(i, x * r * p.a, Math.max(0, y * (0.7 + 0.5 * k(5))) * p.b, z * r * p.c);
      } else if (p.t === 'ice') { // a broken block: narrower above than at the foot, corners knocked about
        const top = y > 0.5 ? 0.62 + 0.2 * k(9) : 1;
        P0.setXYZ(i, (x * top + (k(1) - 0.5) * 0.3) * p.a, (y + (y > 0.5 ? (k(2) - 0.5) * 0.45 : 0)) * p.b, (z * top + (k(3) - 0.5) * 0.3) * p.c);
      } else if (p.t === 'shard') { // an ice spike, a little bent
        P0.setXYZ(i, (x + (y > 0.5 ? (k(1) - 0.5) * 0.1 : 0)) * p.a, y * p.b, (z + (k(3) - 0.5) * 0.1) * p.c);
      }
    }
    e.set(p.tilt, p.yaw, 0);
    geo.applyMatrix4(m4.makeRotationFromEuler(e));
    geo.translate(p.x, p.y, p.z);
    geo.computeVertexNormals();
    const N = geo.attributes.normal, Q = geo.attributes.position;
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < Q.count; i++) { lo = Math.min(lo, Q.getY(i)); hi = Math.max(hi, Q.getY(i)); }
    for (let f = 0; f < Q.count / 3; f++) {
      const v = f * 3, ny = (N.getY(v) + N.getY(v + 1) + N.getY(v + 2)) / 3;
      const my = (Q.getY(v) + Q.getY(v + 1) + Q.getY(v + 2)) / 3, up = hi > lo ? (my - lo) / (hi - lo) : 0.5;
      const face = p.t === 'sleeve' ? Math.floor(f / 2) % 8 : f;
      const wobble = p.t === 'sleeve' ? 0.68 + 0.5 * hash01(face, p.seed, 4) : 0.88 + 0.24 * hash01(f, p.seed, 3);
      _a.setHex(p.hex).multiplyScalar(wobble * (p.t === 'sleeve' ? 0.82 + 0.26 * up : 0.78 + 0.3 * up));
      if (p.t === 'rock') { // strata that run round the whole face, snow lying on every upward face, the foot wet and dark
        const band = Math.floor(my * 4.5);
        _a.setHex(p.hex).multiplyScalar((0.4 + 0.16 * up) * (0.8 + 0.4 * hash01(band, p.seed, 6)) * (0.94 + 0.12 * hash01(f, p.seed, 3)));
        const lie = Math.min(1, Math.max(0, (ny - 0.8) / 0.1)) * (hash01(f, p.seed, 11) < 0.12 ? 0.35 : 0.96);
        if (lie > 0) _a.lerp(_b.setHex(SNOW), lie);
        else if (up < 0.22) _a.multiplyScalar(0.8);
      } else if (p.t === 'drift') _a.setHex(SNOW).multiplyScalar(0.9 + 0.1 * up).lerp(_b.setHex(0xb9cde8), 0.18 * (1 - up));
      else if (p.t === 'ice' || p.t === 'shard') { // blue-white, brighter on the upper faces, deep blue low and on the shaded sides
        _a.setHex(p.hex).multiplyScalar(0.86 + 0.22 * up + 0.1 * hash01(f, p.seed, 3));
        if (ny > 0.45) _a.lerp(_b.setHex(0xf4fbff), 0.5);
        else if (ny < 0.1) _a.lerp(_b.setHex(0x5f9fd0), 0.25);
      } else if (p.snow && ny > 0.5) _a.lerp(_b.setHex(SNOW), 0.62); // snow dusting every ledge
      else if (p.lichen && Math.abs(ny) < 0.6 && hash01(face, p.seed, 8) < 0.22) _a.lerp(_b.setHex(LICHEN[hash01(face, p.seed, 9) < 0.5 ? 0 : 1]), 0.3); // crust lichen on the sunny faces
      else if (p.t === 'sleeve' && up < 0.12) _a.multiplyScalar(0.7); // wet and stained where the snow melts at the foot
      for (let j = 0; j < 3; j++) { pos.push(Q.getX(v + j), Q.getY(v + j), Q.getZ(v + j)); col.push(_a.r, _a.g, _a.b); }
    }
    geo.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** Adds the mesh to the scene (none at all on the bare rung) and returns { mesh, dispose }. */
export function createRockBark(/** @type {{ scene: THREE.Scene, tier?: { bare?: boolean, rung?: number, name?: string } | null }} */ ctx) {
  const pieces = piecesFor(rockBarkPlan(), ctx.tier);
  if (!pieces.length) return { mesh: null, dispose() {} };
  const mesh = new THREE.Mesh(rockBarkGeometry(pieces), litMaterial(0xffffff, { vertexColors: true, roughness: 0.85 }));
  mesh.name = 'aurorarb:rock';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true });
  ctx.scene.add(mesh);
  return {
    mesh,
    dispose() { ctx.scene.remove(mesh); mesh.geometry.dispose(); /** @type {THREE.Material} */ (mesh.material).dispose(); },
  };
}
