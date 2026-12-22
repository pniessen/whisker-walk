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
import { createSoup, add, sub, cross, unit, shade } from './canyonsoup.js';
import { houseDetail, chunk, stoneClear } from './canyonrockwork.js';
import { wallSkin } from './canyonwall.js';

/** @typedef {import('./canyonsoup.js').V3} V3 */
/** @typedef {import('./canyonsoup.js').Soup} Soup */

export const ROCK = Object.freeze({ cap: 2500, courses: 5 });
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
export function wallEdges() {
  const loop = P.outline();
  return /** @type {Edge[]} */ (loop.map((a, i) => {
    const b = loop[(i + 1) % loop.length], p = loop[(i + loop.length - 1) % loop.length], n = [a.nx, a.nz];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    return { a, b, n, ma: miter([p.nx, p.nz], n), mb: miter(n, [b.nx, b.nz]), len, tan: [(b.x - a.x) / len, 0, (b.z - a.z) / len], inward: [-a.nx, 0, -a.nz] };
  }));
}
/** The drawn wall's point at u along the edge and t up it (the very formula of canyonland.js: foot, miter, lean). */
export function wallAt(/** @type {Edge} */ e, /** @type {number} */ u, /** @type {number} */ t) {
  const x = e.a.x + (e.b.x - e.a.x) * u, z = e.a.z + (e.b.z - e.a.z) * u;
  const fy = P.canyonY(x - e.n[0] * 0.06, z - e.n[1] * 0.06), y0 = (fy >= P.WALL_Y ? 0 : fy) - 0.5;
  const mx = e.ma[0] + (e.mb[0] - e.ma[0]) * u, mz = e.ma[1] + (e.mb[1] - e.ma[1]) * u, lean = P.WALL_LEAN * t * (0.85 + 0.15 * t);
  return [x + mx * lean, y0 + (P.WALL_TOP - y0) * t, z + mz * lean];
}
/** The wall's face direction at (u, t), toward the floor. */
export function wallNormal(/** @type {Edge} */ e, /** @type {number} */ u, /** @type {number} */ t) {
  const du = sub(wallAt(e, Math.min(1, u + 0.02), t), wallAt(e, Math.max(0, u - 0.02), t)), dt = sub(wallAt(e, u, Math.min(1, t + 0.02)), wallAt(e, u, Math.max(0, t - 0.02)));
  const k = unit(cross(du, dt));
  return k[0] * e.inward[0] + k[2] * e.inward[2] < 0 ? [-k[0], -k[1], -k[2]] : k;
}
const H = (/** @type {Edge} */ e, /** @type {number} */ k, /** @type {number} */ salt) => hash01(e.a.x * 1.7 + k * 3.13, e.a.z * 2.3 - k * 1.1, salt);
const every = (/** @type {number} */ share, /** @type {number} */ k) => share >= 1 || k % 2 === 0;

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
      const lowest = Math.min(...probes.map(([px, pz]) => P.canyonY(px, pz)), P.canyonY(fx - e.n[0] * 0.06, fz - e.n[1] * 0.06)); // the lowest ground under the stone, so it sits in the ground and never over it
      out.push({ x: fx + e.n[0] * (r - 0.25), z: fz + e.n[1] * (r - 0.25), y: lowest, r, e: ei, u, k });
    }
  });
  return out;
}

/** All the weathering as one geometry (and how many triangles); `share` is 1, 0.5 or 0. */
export function rockGeometry(/** @type {number} */ share, /** @type {readonly { x: number, z: number, r: number }[]} */ colliders = P.canyonColliders()) {
  const s = createSoup();
  if (share <= 0) return { geometry: s.geometry(), tris: 0 };
  const edges = wallEdges();
  const spans = P.FACADES.map((f) => ({ f, row: f.row }));
  edges.forEach((e, ei) => {
    if (e.len < 1.5) return;
    const fs = spans.filter(({ f }) => Math.abs((f.x - e.a.x) * e.n[0] + (f.z - e.a.z) * e.n[1]) < 1.3 && (f.x - e.a.x) * e.tan[0] + (f.z - e.a.z) * e.tan[2] > -3 && (f.x - e.a.x) * e.tan[0] + (f.z - e.a.z) * e.tan[2] < e.len + 3)
      .map(({ f }) => { const d = (f.x - e.a.x) * e.tan[0] + (f.z - e.a.z) * e.tan[2]; return [d - 2.7, d + 2.7]; }); // the painted facades' stretch of this wall
    wallSkin(s, e, ei, share >= 1 ? ROCK.courses : 2, (u, t) => wallAt(e, u, t), (u, t) => wallNormal(e, u, t), fs);
  });
  const BASE = [P.LOOK.rock, 0xb98a55, 0xd2ab74, P.LOOK.rockShade], big = new THREE.IcosahedronGeometry(1, 0), small = new THREE.OctahedronGeometry(1, 0);
  boulderSpots(colliders).forEach((b, i) => {
    if (!every(share, i)) return;
    const e = edges[b.e], base = BASE[i % 4], yaw = H(e, b.k, 54) * 6.28;
    chunk(s, big, [b.x, b.y + b.r * 0.18, b.z], b.r, [1.15, 0.72, 0.95], yaw, base, 90 + i);
    const side = H(e, b.k, 55) < 0.5 ? -1 : 1, d = b.r * (1.15 + 0.3 * H(e, b.k, 56)), sr = b.r * 0.38;
    chunk(s, small, [b.x + e.tan[0] * d * side, b.y + sr * 0.12, b.z + e.tan[2] * d * side], sr, [1, 0.7, 1], yaw + 1, shade(base, 1.04), 120 + i);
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
