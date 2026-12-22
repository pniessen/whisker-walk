// =============================================================================
// AURORA ICE BAY, beauty pass "landmark and walls": the ice cave (the one thing this bay is known for) and the built things beside the path. One lazy-stage file
// (aurorastaged.js calls createWalls), one merged vertex-coloured mesh, one draw call, no collider, no light. It builds on aurorarockbark.js and never over it.
// What it adds, biggest first (what fills the picture from the path):
//   * the ice cave: a frame of cut ice blocks round its mouth that stand out from the painted opening (so the opening has a thick jamb with depth, not a flat disc), and a skin
//     of rough, chipped blocks of glacier ice on the big smooth lumps behind the arch, frost on every upward face;
//   * the colony's five ledges: a ring of broken ice blocks of uneven height all the way round each, so the smooth drum becomes an ice shelf with a calved edge;
//   * the lookout: boards of uneven width in silvered, bleached and brown wood laid over the flat deck, a second rail below the top rail, frost along the edge boards;
//   * the lamp posts (the arrival's two and the lookout's): a snowy hat, an iron collar and four bars round the lantern.
// Seeded placement only (hash01 of the plan's own numbers; no Math.random, no clock): the same every time. Nothing moves, so reduced motion has nothing to hold.
// Every piece stands on something already there (a lump, a ledge, the deck, a post); none is on a trail or in the cave mouth. The plan (wallsPlan) is pure data.
// =============================================================================

import * as THREE from 'three';
import * as P from './auroraplan.js';
import { hash01 } from './hashmath.js';
import { litMaterial } from '../render/materials.js';

export const WALLS = Object.freeze({ maxTris: 1500 });
const TRIS = Object.freeze({ block: 12, cone: 6, tube: 12 });

const FRAME = Object.freeze([0xcfeaf8, 0xaed8f0, 0xe0f2fb]);
const LUMP = Object.freeze([0x9ccbe8, 0x84bbe0, 0xbfe0f4, 0x7db2da]);
const SHELF = Object.freeze([0x7fb8de, 0x96c8e8, 0x6fa9d4, 0xa6d2ee]);
const BOARD = Object.freeze([0x8a6244, 0x9a8670, 0xa89678, 0x6f5038, 0x7d6a58, 0x93785a]);
const RAIL = Object.freeze([0x7a6a58, 0x8a6244, 0x6f5f4e]);
const SNOW = 0xf1f6ff, IRON = 0x2c2a2a;

/** @typedef {{ t: 'block' | 'cone' | 'tube', m: 'ice' | 'plank' | 'rail' | 'iron', g: number, x: number, y: number, z: number, nx: number, ny: number, nz: number, spin: number, a: number, b: number, c: number, hex: number, seed: number, frost: number }} Piece */

/** The plan: every piece, grouped (g) so that the lower rung can keep every other group. */
export function wallsPlan() {
  /** @type {Piece[]} */ const out = [];
  let tris = 0, g = 0;
  const pick = (/** @type {readonly number[]} */ list, /** @type {number} */ k) => list[Math.floor(k * list.length) % list.length];
  const put = (/** @type {Partial<Piece> & Pick<Piece, 't' | 'm' | 'x' | 'y' | 'z' | 'a' | 'b' | 'c' | 'hex' | 'seed'>} */ p, /** @type {number} */ group) => {
    if (tris + TRIS[p.t] > WALLS.maxTris) return;
    out.push({ nx: 0, ny: 1, nz: 0, spin: 0, frost: 0, ...p, g: group });
    tris += TRIS[p.t];
  };

  // ---- the ice cave: a frame of cut blocks round the mouth, standing proud of the painted opening --------------------------------------
  const C = P.CAVE, mz = C.z + 0.78;
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI, rx = -Math.cos(a), ry = Math.sin(a), lift = i === 0 || i === 10 ? 0 : 0.12 * (hash01(i, 3, 41) - 0.5);
    put({ t: 'block', m: 'ice', x: C.x + rx * (C.mouth - 0.05), y: ry * (C.mouth - 0.05) + 0.02, z: mz + lift, nx: rx, ny: ry, nz: 0, spin: (hash01(i, 5, 42) - 0.5) * 0.3,
      a: 0.78 + 0.2 * hash01(i, 6, 43), b: 0.62 + 0.3 * hash01(i, 7, 44), c: 0.85 + 0.3 * hash01(i, 8, 45), hex: pick(FRAME, hash01(i, 9, 46)), seed: 300 + i, frost: 0.5 }, g + (i % 2));
  }
  g += 2;
  // rough blocks of glacier ice on the big lumps behind the arch: [lump centre x, y, z, radius, direction x, y, z]
  const lumps = /** @type {[number, number, number, number, number, number, number][]} */ ([
    [2.8, 0.7, -2, 2.1, 1, 0.3, 0.1], [2.8, 0.7, -2, 2.1, 0.7, 0.4, 0.6], [2.8, 0.7, -2, 2.1, 0.1, 0.55, 0.85], [2.8, 0.7, -2, 2.1, 0.6, 0.8, 0], [2.8, 0.7, -2, 2.1, 1, 0.05, 0.25], [2.8, 0.7, -2, 2.1, 0.78, 0.12, 0.6],
    [-2.6, 0.6, -1.8, 2, -1, 0.3, 0.1], [-2.6, 0.6, -1.8, 2, -0.7, 0.4, 0.6], [-2.6, 0.6, -1.8, 2, -0.15, 0.55, 0.85], [-2.6, 0.6, -1.8, 2, -0.5, 0.85, 0.1],
    [0, 1.4, -2.4, 3, 0, 1, 0.2], [0, 1.4, -2.4, 3, 0.7, 0.7, 0.1], [0, 1.4, -2.4, 3, -0.7, 0.7, 0.1],
    [0.4, 3.7, -1.8, 1.6, 0, 1, 0.3], [0.4, 3.7, -1.8, 1.6, 1, 0.3, 0.2],
  ]);
  lumps.forEach(([lx, ly, lz, r, dx, dy, dz], i) => {
    const d = Math.hypot(dx, dy, dz), ux = dx / d, uy = dy / d, uz = dz / d, k = 0.84 + 0.1 * hash01(i, 2, 51);
    put({ t: 'block', m: 'ice', x: C.x + lx + ux * r * k, y: ly + uy * r * k, z: C.z + lz + uz * r * k, nx: ux, ny: uy, nz: uz, spin: hash01(i, 3, 52) * 6.28,
      a: 1.0 + 0.5 * hash01(i, 4, 53), b: (1.0 + 0.4 * hash01(i, 5, 54)) * (uy > 0.9 ? 0.55 : 1), c: 0.9 + 0.5 * hash01(i, 6, 55), hex: pick(LUMP, hash01(i, 7, 56)), seed: 350 + i, frost: 0.45 }, g + (i % 2));
  });
  g += 2;

  // ---- the colony's ledges: a ring of broken ice blocks of uneven height all the way round each ---------------------------------------------
  P.LEDGES.forEach((k, li) => {
    const h = 0.45 + hash01(k.x, k.z, 1) * 0.5, n = Math.max(6, Math.round((2 * Math.PI * k.r) / 1.15)), w = ((2 * Math.PI * k.r) / n) * 1.12;
    for (let i = 0; i < n; i++) {
      const f = (i / n) * Math.PI * 2 + li * 0.7, s = 400 + li * 20 + i, rr = k.r * (0.96 + 0.08 * hash01(s, 1, 61));
      put({ t: 'block', m: 'ice', x: k.x + Math.cos(f) * rr, y: -0.05, z: k.z + Math.sin(f) * rr, spin: -f - Math.PI / 2 + (hash01(s, 2, 62) - 0.5) * 0.25,
        a: w, b: (h + 0.08) * (0.72 + 0.34 * hash01(s, 3, 63)), c: 0.5 + 0.2 * hash01(s, 4, 64), hex: pick(SHELF, hash01(s, 5, 65)), seed: s, frost: 0.4 }, g + li);
    }
  });
  g += 5;

  // ---- the lookout: boards of uneven width over the flat deck, a second rail ----------------------------------------------------------------
  {
    const L = P.LOOKOUT;
    let x = -L.r + 0.15, i = 0;
    while (x < L.r - 0.9) {
      const w = Math.min(0.5 + 0.34 * hash01(i, 1, 71), L.r - 0.5 - x), cx = x + w / 2, half = Math.sqrt(Math.max(0.1, (L.r - 0.3) ** 2 - (Math.abs(cx) + w / 2) ** 2)) - 0.1;
      put({ t: 'block', m: 'plank', x: L.x + cx, y: 0.019, z: L.z + (hash01(i, 2, 72) - 0.5) * 0.1, spin: (hash01(i, 3, 73) - 0.5) * 0.03, a: w - 0.045, b: 0.04, c: half * 2,
        hex: pick(BOARD, hash01(i, 4, 74)), seed: 500 + i, frost: Math.abs(cx) > L.r - 1.2 ? 0.2 : 0.03 }, g + (i % 4));
      x += w; i++;
    }
    g += 4;
    const post = (/** @type {number} */ q) => [L.x + Math.cos(Math.PI + (q / 10) * Math.PI) * L.r, L.z + Math.sin(Math.PI + (q / 10) * Math.PI) * L.r];
    for (let q = 0; q < 10; q++) {
      const [px, pz] = post(q), [qx, qz] = post(q + 1);
      put({ t: 'block', m: 'rail', x: (px + qx) / 2, y: 0.52, z: (pz + qz) / 2, spin: Math.atan2(qx - px, qz - pz), a: 0.07, b: 0.07, c: Math.hypot(qx - px, qz - pz), hex: pick(RAIL, hash01(q, 1, 81)), seed: 600 + q, frost: 0.4 }, g + (q % 2));
    }
    g += 2;
  }

  // ---- the lamp posts: a snowy hat, an iron collar and four bars round the lantern -------------------------------------------------------------
  /** @type {[number, number, number, number][]} */
  const lamps = [...P.LAMPS.map((k) => /** @type {[number, number, number, number]} */ ([k.x, k.z, 2.75, 0.22])), [P.LOOKOUT.x - 2.8, P.LOOKOUT.z + 2.2, 2.55, 0.26]];
  lamps.forEach(([x, z, gy, r], i) => {
    put({ t: 'cone', m: 'iron', x, y: gy + r * 0.85, z, a: r * 1.75, b: 0.4, c: r * 1.75, hex: IRON, seed: 700 + i, frost: 0.9 }, g);
    put({ t: 'tube', m: 'iron', x, y: gy - r * 1.05, z, a: r * 0.85, b: 0.1, c: r * 0.85, hex: IRON, seed: 710 + i, frost: 0 }, g);
    for (let q = 0; q < 4; q++) {
      const f = (q / 4) * Math.PI * 2 + Math.PI / 4;
      put({ t: 'block', m: 'iron', x: x + Math.cos(f) * r * 1.05, y: gy - r * 0.95, z: z + Math.sin(f) * r * 1.05, a: 0.035, b: r * 2 + 0.1, c: 0.035, hex: IRON, seed: 720 + i * 4 + q, frost: 0 }, g);
    }
    g++;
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

const _a = new THREE.Color(), _b = new THREE.Color(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0), _n = new THREE.Vector3();
/** Turns pieces into one flat-shaded, vertex-coloured geometry (non-indexed). */
export function wallsGeometry(/** @type {readonly Piece[]} */ pieces) {
  /** @type {number[]} */ const pos = [], col = [];
  const m4 = new THREE.Matrix4();
  for (const p of pieces) {
    /** @type {THREE.BufferGeometry} */ let geo = p.t === 'block' ? new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)
      : p.t === 'cone' ? new THREE.ConeGeometry(1, 1, 6, 1, true).translate(0, 0.5, 0) : new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).translate(0, 0.5, 0);
    geo = geo.index ? geo.toNonIndexed() : geo;
    const P0 = geo.attributes.position, chip = p.m === 'ice' ? 0.3 : p.m === 'rail' ? 0.03 : 0;
    for (let i = 0; i < P0.count; i++) { // chip: every shared corner moves the same way; the top is narrower than the foot
      const x = P0.getX(i), y = P0.getY(i), z = P0.getZ(i), k = (/** @type {number} */ n) => hash01(Math.round(x * 97) + n, Math.round(y * 89) + Math.round(z * 83) * 7, p.seed);
      const top = p.m === 'ice' && p.t === 'block' && y > 0.5 ? 0.66 + 0.2 * k(9) : 1;
      P0.setXYZ(i, (x * top + (k(1) - 0.5) * chip) * p.a, (y + (y > 0.5 ? (k(2) - 0.5) * chip * 1.2 : 0)) * p.b, (z * top + (k(3) - 0.5) * chip) * p.c);
    }
    _n.set(p.nx, p.ny, p.nz).normalize();
    _q.setFromUnitVectors(_up, _n);
    _q2.setFromAxisAngle(_up, p.spin);
    geo.applyMatrix4(m4.makeRotationFromQuaternion(_q.multiply(_q2)));
    geo.translate(p.x, p.y, p.z);
    geo.computeVertexNormals();
    const N = geo.attributes.normal, Q = geo.attributes.position;
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < Q.count; i++) { lo = Math.min(lo, Q.getY(i)); hi = Math.max(hi, Q.getY(i)); }
    for (let f = 0; f < Q.count / 3; f++) {
      const v = f * 3, ny = (N.getY(v) + N.getY(v + 1) + N.getY(v + 2)) / 3;
      const my = (Q.getY(v) + Q.getY(v + 1) + Q.getY(v + 2)) / 3, up = hi > lo ? (my - lo) / (hi - lo) : 0.5;
      _a.setHex(p.hex).multiplyScalar((0.88 + 0.24 * hash01(f, p.seed, 3)) * (0.8 + 0.3 * up));
      if (p.m === 'ice') { // frost on every upward face, deep blue under and low, a faint band of clearer ice across each block
        const band = Math.floor(my * 5);
        if (hash01(band, p.seed, 6) < 0.35) _a.lerp(_b.setHex(0x5f9fd0), 0.18);
        if (ny > 0.5) _a.lerp(_b.setHex(0xf4fbff), p.frost * 1.2);
        else if (ny < -0.2) _a.lerp(_b.setHex(0x3d78a8), 0.35);
        if (my < 0.12) _a.multiplyScalar(0.84);
      } else if (p.m === 'iron') { if (p.t === 'cone') _a.lerp(_b.setHex(SNOW), Math.min(1, Math.max(0, ny + 0.3)) * p.frost); }
      else if (ny > 0.6) _a.lerp(_b.setHex(SNOW), p.frost); // frost gathers on the edge boards and the rail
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
export function createWalls(/** @type {{ scene: THREE.Scene, tier?: { bare?: boolean, rung?: number, name?: string } | null, reducedMotion?: boolean }} */ ctx) {
  const pieces = piecesFor(wallsPlan(), ctx.tier);
  if (!pieces.length) return { mesh: null, dispose() {} };
  const mesh = new THREE.Mesh(wallsGeometry(pieces), litMaterial(0xffffff, { vertexColors: true, roughness: 0.8 }));
  mesh.name = 'aurorawalls:mesh';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true });
  ctx.scene.add(mesh);
  return {
    mesh,
    dispose() { ctx.scene.remove(mesh); mesh.geometry.dispose(); /** @type {THREE.Material} */ (mesh.material).dispose(); },
  };
}
