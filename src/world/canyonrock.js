// Rock Canyon, rock and bark pass: the weathering of the great walls and the fallen stone at their feet. The sandstone walls are four flat colour bands; this adds what makes stone look old:
// bedding ledges that jut out of the strata (each with a dark undercut and a shadow under it), dark varnish streaks running down from them where the rain drains, hairline cracks, small
// orange and grey lichen patches, damp green moss at the wall foot where the spring and the channel seep, and angular boulders that have fallen and lie against the foot. Sandstone, desert
// varnish, crustose lichen and seep moss really do occur together in a canyon cut in layered sandstone, beside a spring.
// Everything sits ON the drawn wall (the same walkable outline and lean as canyonland.js), never in the walked ground: no collider, no light, no path touched. Placement is a hash of the place
// (hash01), never a random number; nothing here moves, so reduced motion shows the same picture. One merged mesh, one draw call. LOW draws every other item, LITE none.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as P from './canyonplan.js';
import { hash01 } from './hashmath.js';
import { createSoup, add, sub, cross, unit, shade, mixHex } from './canyonsoup.js';
import { houseDetail, chunk, stoneClear } from './canyonrockwork.js';

/** @typedef {import('./canyonsoup.js').V3} V3 */
/** @typedef {import('./canyonsoup.js').Soup} Soup */

export const ROCK = Object.freeze({ cap: 2500, spacing: 8, layers: Object.freeze([0.16, 0.33, 0.52]), wallH: 12 });
const STRATA = [P.LOOK.rockShade, P.LOOK.rock, 0xb98a55, P.LOOK.rock];
const rowCol = (/** @type {number} */ t) => STRATA[Math.max(0, Math.min(3, Math.floor(t * 4)))];
const miter = (/** @type {number[]} */ a, /** @type {number[]} */ b) => { const k = 1 + a[0] * b[0] + a[1] * b[1]; return [(a[0] + b[0]) / k, (a[1] + b[1]) / k]; };
const UP = [0, 1, 0], DOWN = [0, -1, 0];

/** How much of the detail the tier gets: all, half for LOW, none for LITE / a bare tier. */
export function rockShare(/** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  if (!tier) return 1;
  const rung = tier.rung ?? 0;
  if (tier.bare === true || tier.name === 'lite' || rung >= 7) return 0;
  return tier.name === 'low' || tier.shadows === false || rung >= 3 ? 0.5 : 1;
}

/** @typedef {{ a: { x: number, z: number }, b: { x: number, z: number }, n: number[], ma: number[], mb: number[], len: number, tan: V3, inward: V3 }} Edge */
/** The walkable outline's edges with what the wall needs (the same corner miters as canyonland.js drawWalls). */
function wallEdges() {
  const loop = P.outline();
  return /** @type {Edge[]} */ (loop.map((a, i) => {
    const b = loop[(i + 1) % loop.length], p = loop[(i + loop.length - 1) % loop.length], n = [a.nx, a.nz];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    return { a, b, n, ma: miter([p.nx, p.nz], n), mb: miter(n, [b.nx, b.nz]), len, tan: [(b.x - a.x) / len, 0, (b.z - a.z) / len], inward: [-a.nx, 0, -a.nz] };
  }));
}
/** The drawn wall's point at u along the edge and t up it (the very formula of canyonland.js: foot, miter, lean). */
function wallAt(/** @type {Edge} */ e, /** @type {number} */ u, /** @type {number} */ t) {
  const x = e.a.x + (e.b.x - e.a.x) * u, z = e.a.z + (e.b.z - e.a.z) * u;
  const fy = P.canyonY(x - e.n[0] * 0.06, z - e.n[1] * 0.06), y0 = (fy >= P.WALL_Y ? 0 : fy) - 0.5;
  const mx = e.ma[0] + (e.mb[0] - e.ma[0]) * u, mz = e.ma[1] + (e.mb[1] - e.ma[1]) * u, lean = P.WALL_LEAN * t * (0.85 + 0.15 * t);
  return [x + mx * lean, y0 + (P.WALL_TOP - y0) * t, z + mz * lean];
}
/** The wall's face direction at (u, t), toward the floor. */
function wallNormal(/** @type {Edge} */ e, /** @type {number} */ u, /** @type {number} */ t) {
  const du = sub(wallAt(e, Math.min(1, u + 0.02), t), wallAt(e, Math.max(0, u - 0.02), t)), dt = sub(wallAt(e, u, Math.min(1, t + 0.02)), wallAt(e, u, Math.max(0, t - 0.02)));
  const k = unit(cross(du, dt));
  return k[0] * e.inward[0] + k[2] * e.inward[2] < 0 ? [-k[0], -k[1], -k[2]] : k;
}
/** A point on the wall, `off` metres out of its face (a little proud, so a painted thing never sinks into it). */
const onWall = (/** @type {Edge} */ e, /** @type {number} */ u, /** @type {number} */ t, /** @type {number} */ off) => add(wallAt(e, u, Math.max(0, Math.min(1, t))), wallNormal(e, u, t), off);
const H = (/** @type {Edge} */ e, /** @type {number} */ k, /** @type {number} */ salt) => hash01(e.a.x * 1.7 + k * 3.13, e.a.z * 2.3 - k * 1.1, salt);
const every = (/** @type {number} */ share, /** @type {number} */ k) => share >= 1 || k % 2 === 0;

/** One bedding ledge: a lens of harder stone jutting from the wall, light on top, shaded under its undercut, with a shadow painted on the wall beneath and rain streaks running down. */
function ledge(/** @type {Soup} */ s, /** @type {Edge} */ e, /** @type {number} */ uc, /** @type {number} */ hl, /** @type {number} */ t, /** @type {number} */ D, /** @type {number} */ th, /** @type {number} */ k) {
  const base = rowCol(t), dt = th / ROCK.wallH, us = [uc - hl, uc, uc + hl], dep = [0.1 * D, D, (0.1 + 0.25 * H(e, k, 5)) * D];
  const top = mixHex(base, 0xeacb98, 0.42), front = mixHex(base, 0xeacb98, 0.1), under = shade(base, 0.62);
  const B = us.map((u) => onWall(e, u, t, -0.05)), Bb = us.map((u) => onWall(e, u, t - dt, -0.05));
  const F = B.map((p, i) => add(add(p, e.inward, dep[i]), [0, -0.04, 0])), Fb = F.map((p, i) => add(add(p, [0, -th, 0]), e.inward, -0.15 * dep[i]));
  for (let i = 0; i < 2; i++) {
    s.quad([B[i], F[i], F[i + 1], B[i + 1]], [top, top, top, top], UP);
    s.quad([F[i], Fb[i], Fb[i + 1], F[i + 1]], [front, shade(base, 0.8), shade(base, 0.8), front], e.inward);
    s.quad([Fb[i], Bb[i], Bb[i + 1], Fb[i + 1]], [under, under, under, under], DOWN);
  }
  const hb = [0.18, 0.55, 0.22].map((m) => (m * (0.8 + 0.4 * H(e, k, 6))) / ROCK.wallH), sh = shade(base, 0.7);
  const P0 = us.map((u) => onWall(e, u, t - dt, 0.03)), Q = us.map((u, i) => onWall(e, u, t - dt - hb[i], 0.03));
  for (let i = 0; i < 2; i++) s.quad([P0[i], P0[i + 1], Q[i + 1], Q[i]], [sh, sh, base, base], e.inward);
  const streaks = H(e, k, 7) > 0.92 ? 2 : H(e, k, 7) > 0.4 ? 1 : 0;
  for (let j = 0; j < streaks; j++) { // desert varnish: a dark stain where rain runs off the ledge's lip, fading as it goes down
    const u = uc + (H(e, k * 5 + j, 8) - 0.5) * hl * 2.2, w = (0.9 + 1.1 * H(e, k * 5 + j, 9)) / e.len, len = (2.6 + 3.4 * H(e, k * 5 + j, 10)) / ROCK.wallH;
    const tb = Math.max(0.02, t - dt - len), bot = rowCol(tb), dark = shade(rowCol(t), 0.87);
    const ta = onWall(e, u, t - dt, 0.035), tz = onWall(e, u + (H(e, k, 11) - 0.5) * 0.4 / e.len, tb, 0.035);
    const tw = [w * e.len * 0.5, w * e.len * 0.5 * 0.45], wall = rowCol(t), mid = shade(bot, 0.95); // dark down the middle, the wall's own colour at both edges: no hard-edged wedge
    s.quad([add(ta, e.tan, -tw[0]), ta, tz, add(tz, e.tan, -tw[1])], [wall, dark, mid, bot], e.inward);
    s.quad([ta, add(ta, e.tan, tw[0]), add(tz, e.tan, tw[1]), tz], [dark, wall, bot, mid], e.inward);
  }
}

/** A hairline crack: a thin dark zigzag running down the wall, finer at its end. */
function crack(/** @type {Soup} */ s, /** @type {Edge} */ e, /** @type {number} */ u0, /** @type {number} */ t0, /** @type {number} */ k) {
  const n = 4, len = (2.2 + 2.6 * H(e, k, 21)) / ROCK.wallH / n, pts = /** @type {V3[]} */ ([]), lefts = /** @type {V3[]} */ ([]), rights = /** @type {V3[]} */ ([]), cols = /** @type {number[]} */ ([]);
  let u = u0;
  for (let i = 0; i <= n; i++) {
    const t = Math.max(0.02, t0 - len * i), w = 0.055 * (1 - i / (n + 0.5));
    pts.push(onWall(e, u, t, 0.03)); lefts.push([-e.tan[0] * w, 0, -e.tan[2] * w]); rights.push([e.tan[0] * w, 0, e.tan[2] * w]); cols.push(shade(rowCol(t), 0.34));
    u = Math.max(0.03, Math.min(0.97, u + (H(e, k * 7 + i, 22) - 0.5) * 0.7 / e.len));
  }
  s.strip(pts, lefts, rights, cols, e.inward);
}

/** A bedding seam: a thin dark line (and a pale one just above it) where two layers of sandstone meet, running a few metres along the wall and fading out at both ends. */
function seam(/** @type {Soup} */ s, /** @type {Edge} */ e, /** @type {number} */ uc, /** @type {number} */ hl, /** @type {number} */ t, /** @type {number} */ k) {
  const us = [uc - hl, uc, uc + hl], base = rowCol(t), w = [0, 0.07 + 0.06 * H(e, k, 37), 0.01];
  const pts = us.map((u, i) => onWall(e, u, t + (i === 2 ? 0.01 * (H(e, k, 36) - 0.5) : 0), 0.025)), dark = shade(base, 0.6), pale = mixHex(base, 0xeacb98, 0.32);
  s.strip(pts, w.map((m) => [0, -m, 0]), w.map(() => [0, 0, 0]), [base, dark, base], e.inward);
  s.strip(pts, w.map(() => [0, 0, 0]), w.map((m) => [0, m * 0.9, 0]), [base, pale, base], e.inward);
}

/** A small crustose lichen patch: an irregular three-pointed spot, orange or pale grey-green, on the wall's lower half. */
function lichen(/** @type {Soup} */ s, /** @type {Edge} */ e, /** @type {number} */ u, /** @type {number} */ t, /** @type {number} */ k) {
  const hex = [0xc4965a, 0xaeb08f, 0xa3a88c][k % 3], r = (0.3 + 0.3 * H(e, k, 31)) / e.len;
  const c = [onWall(e, u, t, 0.03), onWall(e, u + r, t + 0.35 * r * e.len / ROCK.wallH, 0.03), onWall(e, u - 0.4 * r, t + 1.2 * r * e.len / ROCK.wallH, 0.03), onWall(e, u - r, t - 0.2 * r * e.len / ROCK.wallH, 0.03)];
  const m = mixHex(rowCol(t), hex, 0.6);
  s.quad(c, [m, m, mixHex(rowCol(t), hex, 0.3), m], e.inward);
}

/** Damp green moss at the wall's foot where the spring and the channel seep: a ragged-topped patch, deep green at the ground, fading into the stone. */
function moss(/** @type {Soup} */ s, /** @type {Edge} */ e, /** @type {number} */ u, /** @type {number} */ k) {
  const w = (0.9 + 0.8 * H(e, k, 41)) / e.len, us = [u - w, u, u + w], hs = [0.5 + 0.9 * H(e, k, 42), 0.9 + 1.0 * H(e, k, 43), 0.4 + 0.8 * H(e, k, 44)].map((m) => 0.045 + m / ROCK.wallH);
  const bot = us.map((x) => onWall(e, x, 0.045, 0.035)), up = us.map((x, i) => onWall(e, x, hs[i], 0.035));
  const lo = mixHex(rowCol(0.05), 0x44582c, 0.62), hi = shade(rowCol(0.1), 0.95), mid = mixHex(rowCol(0.1), 0x56693a, 0.3);
  for (let i = 0; i < 2; i++) s.quad([bot[i], bot[i + 1], up[i + 1], up[i]], [lo, lo, i === 0 ? hi : mid, i === 0 ? mid : hi], e.inward);
}

/** The boulders' places and sizes (pure, so a test can read them): the wall's foot, between 1.5 m from each corner. */
export function boulderSpots(/** @type {readonly { x: number, z: number, r: number }[]} */ colliders) {
  const out = /** @type {{ x: number, z: number, y: number, r: number, e: number, u: number, k: number }[]} */ ([]);
  wallEdges().forEach((e, ei) => {
    if (e.len < 6) return;
    const slots = Math.floor((e.len - 3) / 7);
    for (let k = 0; k < slots; k++) {
      if (H(e, k, 51) < 0.4) continue;
      const u = (1.5 + ((k + 0.25 + 0.5 * H(e, k, 52)) * (e.len - 3)) / slots) / e.len, r = 0.5 + 0.5 * H(e, k, 53);
      const fx = e.a.x + (e.b.x - e.a.x) * u, fz = e.a.z + (e.b.z - e.a.z) * u;
      const probes = [-r, 0, r].map((d) => [fx + e.tan[0] * d - e.n[0] * 0.25, fz + e.tan[2] * d - e.n[1] * 0.25]);
      if (!probes.every(([px, pz]) => stoneClear(px, pz, colliders))) continue;
      out.push({ x: fx + e.n[0] * (r - 0.25), z: fz + e.n[1] * (r - 0.25), y: P.canyonY(fx - e.n[0] * 0.06, fz - e.n[1] * 0.06), r, e: ei, u, k });
    }
  });
  return out;
}

/** All the weathering as one geometry (and how many triangles); `share` is 1, 0.5 or 0. */
export function rockGeometry(/** @type {number} */ share, /** @type {readonly { x: number, z: number, r: number }[]} */ colliders = P.canyonColliders()) {
  const s = createSoup();
  if (share <= 0) return { geometry: s.geometry(), tris: 0 };
  const edges = wallEdges();
  let nLedge = 0, nCrack = 0, nLichen = 0, nMoss = 0, nSeam = 0;
  for (const e of edges) {
    if (e.len < 4) continue;
    const margin = 1.4 / e.len, slots = Math.max(1, Math.floor(e.len / ROCK.spacing));
    ROCK.layers.forEach((tl, L) => {
      for (let k = 0; k < slots; k++) {
        const kk = k * 3 + L;
        if (H(e, kk, 61) < 0.36) continue;
        const half = Math.min(3.2, 2.0 + 1.6 * H(e, kk, 62), (e.len / slots) * 0.46) / e.len;
        const uc = Math.max(margin + half, Math.min(1 - margin - half, (k + 0.5 + (H(e, kk, 63) - 0.5) * 0.35) / slots));
        if (every(share, nLedge++)) ledge(s, e, uc, half, tl + (H(e, kk, 64) - 0.5) * 0.06, 0.16 + 0.16 * H(e, kk, 65), 0.35 + 0.3 * H(e, kk, 66), kk);
      }
    });
    for (let k = 0; k < Math.floor(e.len / 7); k++) { // bedding seams, at heights of their own
      if (H(e, k, 38) < 0.3) continue;
      if (every(share, nSeam++)) seam(s, e, (1.5 + (k + 0.5) * (e.len - 3) / Math.floor(e.len / 7)) / e.len, (1.1 + 1.3 * H(e, k, 39)) / e.len, 0.07 + 0.55 * H(e, k, 40), k);
    }
    for (let k = 0; k < Math.floor(e.len / 14); k++) {
      const u = (1.5 + (k + H(e, k, 71)) * (e.len - 3) / Math.floor(e.len / 14)) / e.len;
      if (every(share, nCrack++)) crack(s, e, u, 0.32 + 0.4 * H(e, k, 72), k);
    }
    for (let k = 0; k < Math.floor(e.len / 6); k++) {
      if (H(e, k, 73) < 0.5) continue;
      if (every(share, nLichen++)) lichen(s, e, (1 + (k + H(e, k, 74)) * (e.len - 2) / Math.floor(e.len / 6)) / e.len, 0.08 + 0.3 * H(e, k, 75), k);
    }
    const water = [...P.CHANNEL.pts, [P.SPRING.x, P.SPRING.z]];
    for (let k = 0; k < Math.floor(e.len / 3); k++) {
      const u = (1.5 + (k + 0.5) * (e.len - 3) / Math.floor(e.len / 3)) / e.len, x = e.a.x + (e.b.x - e.a.x) * u, z = e.a.z + (e.b.z - e.a.z) * u;
      if (!water.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 3.4) || H(e, k, 81) < 0.25) continue;
      if (every(share, nMoss++)) moss(s, e, u, k);
    }
  }
  const BASE = [P.LOOK.rock, 0xb98a55, 0xd2ab74, P.LOOK.rockShade], big = new THREE.IcosahedronGeometry(1, 0), small = new THREE.OctahedronGeometry(1, 0);
  boulderSpots(colliders).forEach((b, i) => {
    if (!every(share, i)) return;
    const e = edges[b.e], base = BASE[i % 4], yaw = H(e, b.k, 54) * 6.28;
    chunk(s, big, [b.x, b.y + b.r * 0.32, b.z], b.r, [1.15, 0.72, 0.95], yaw, base, 90 + i);
    const side = H(e, b.k, 55) < 0.5 ? -1 : 1, d = b.r * (1.15 + 0.3 * H(e, b.k, 56)), sr = b.r * 0.38;
    chunk(s, small, [b.x + e.tan[0] * d * side, b.y + sr * 0.3, b.z + e.tan[2] * d * side], sr, [1, 0.7, 1], yaw + 1, shade(base, 1.04), 120 + i);
  });
  big.dispose(); small.dispose();
  houseDetail(s, share, colliders);
  return { geometry: s.geometry(), tris: s.count() };
}

/** The rock detail: one merged mesh into `ctx.scene`, or null on a LITE tier. */
export function createRockDetail(/** @type {{ scene: THREE.Object3D, tier?: { bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null }} */ ctx) {
  const share = rockShare(ctx.tier);
  if (share === 0) return null;
  const { geometry, tris } = rockGeometry(share);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.93 });
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.name = 'canyon:rock-detail';
  mesh.castShadow = false; mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  ctx.scene.add(mesh);
  let disposed = false;
  return {
    mesh, tris,
    dispose() { if (disposed) return; disposed = true; ctx.scene.remove(mesh); geometry.dispose(); mat.dispose(); },
  };
}
