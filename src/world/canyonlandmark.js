// Rock Canyon, landmark and walls pass: what the twelve painted facades and the hall's carved front are known for, and the great walls beside the path. A facade was a flat panel with four plain
// posts and a dark rectangle; it gains what a worked sandstone front really has: capitals and bases on the posts, a fluting groove down each, a framed doorway with a lintel, a row of dentil
// blocks under the cornice, a pediment on top (the gable that makes the front read from far up the canyon), and a faded red-ochre dado. The hall gets the same: corner pilasters, dentils under
// its cap and a pediment. The walls gain fluting: tall rock ribs (a ridge between two shaded flanks, tapering into the rock at both ends) standing proud of the drawn wall, which is what weathered
// Navajo-type sandstone does where seep water has cut the soft bed between them. Every piece is solid (a front, a top and its sides), sunk into the wall at its edges, so nothing hangs in the
// air. No collider, no light, no random number, no clock; nothing moves. One merged mesh, one draw call. LOW draws every other piece, LITE none.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as P from './canyonplan.js';
import { hash01 } from './hashmath.js';
import { createSoup, add, sub, cross, unit, shade, mixHex } from './canyonsoup.js';
import { frameOf } from './canyonrockwork.js';
import { wallEdges, wallAt, wallNormal, rockShare } from './canyonrock.js';
import { bandColour } from './canyonwall.js';

/** @typedef {import('./canyonsoup.js').V3} V3 */
/** @typedef {import('./canyonsoup.js').Soup} Soup */
/** @typedef {{ at: (x: number, y: number, z: number) => V3, out: V3 }} Frame */

export const LANDMARK = Object.freeze({ cap: 1500 });
const STONE = 0xd6b27a, PALE = 0xe2c48f, OCHRE = 0xb8794a;
const SUN = unit([-0.8, 0.35, -0.5]); // the walk's low sun (src/render/rig.js), used only to tell a lit flank from a shaded one

/** A solid block in a frame's own axes: its front (z1), top (y1), left and right sides and underside; `faces` picks which. The back faces the wall and is never drawn. */
function slab(/** @type {Soup} */ s, /** @type {Frame} */ F, /** @type {number[]} */ b, /** @type {number} */ col, faces = 'ftlr') {
  const [x0, x1, y0, y1, z0, z1] = b, p = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => F.at(x, y, z);
  const X = unit(sub(p(1, 0, 0), p(0, 0, 0))), Y = unit(sub(p(0, 1, 0), p(0, 0, 0))), nX = X.map((v) => -v), nY = Y.map((v) => -v);
  const q = (/** @type {V3[]} */ pts, /** @type {V3} */ hint, /** @type {number} */ k) => s.quad(pts, [shade(col, k), shade(col, k), shade(col, k), shade(col, k)], hint);
  if (faces.includes('f')) q([p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1)], F.out, 1);
  if (faces.includes('t')) q([p(x0, y1, z1), p(x1, y1, z1), p(x1, y1, z0), p(x0, y1, z0)], Y, 1.1);
  if (faces.includes('l')) q([p(x0, y0, z0), p(x0, y0, z1), p(x0, y1, z1), p(x0, y1, z0)], nX, 0.82);
  if (faces.includes('r')) q([p(x1, y0, z1), p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1)], X, 0.72);
  if (faces.includes('b')) q([p(x0, y0, z0), p(x1, y0, z0), p(x1, y0, z1), p(x0, y0, z1)], nY, 0.6);
}

/** The pediment: a gable over a front, its two sloping roof faces and its front triangle. */
function pediment(/** @type {Soup} */ s, /** @type {Frame} */ F, /** @type {number} */ hw, /** @type {number} */ y0, /** @type {number} */ rise, /** @type {number} */ zf, /** @type {number} */ zb, /** @type {number} */ col) {
  const p = F.at, a = p(-hw, y0, zf), b = p(hw, y0, zf), c = p(0, y0 + rise, zf), ab = p(-hw, y0, zb), bb = p(hw, y0, zb), cb = p(0, y0 + rise, zb);
  s.tri(a, b, c, shade(col, 0.95), shade(col, 0.95), shade(col, 1.08), F.out);
  s.quad([a, c, cb, ab], [shade(col, 0.9), shade(col, 1.05), shade(col, 1.05), shade(col, 0.9)], unit(add(F.out, sub(p(0, 1, 0), p(0, 0, 0)), 0.9)));
  s.quad([c, b, bb, cb], [shade(col, 1.05), shade(col, 0.82), shade(col, 0.82), shade(col, 1.05)], unit(add(F.out, sub(p(0, 1, 0), p(0, 0, 0)), 0.9)));
}

/** One painted facade's added work (frame of canyonprops.js drawFacade: panel front z .05, posts at x -2.1, -0.95, 0.95, 2.1 to z .3, architrave to .36, cornice to .47, door to .14). */
function facadeWork(/** @type {Soup} */ s, /** @type {{ row: string, x: number, z: number }} */ f) {
  const F = /** @type {Frame} */ (frameOf(f));
  for (const c of [-2.1, -0.95, 0.95, 2.1]) {
    slab(s, F, [c - 0.3, c + 0.3, 4.22, 4.45, 0, 0.42], PALE); // the capital
    slab(s, F, [c - 0.27, c + 0.27, 0.35, 0.58, 0, 0.36], shade(PALE, 0.92), 'ft'); // the base
    slab(s, F, [c - 0.04, c + 0.04, 0.6, 4.2, 0.28, 0.31], shade(PALE, 0.62), 'f'); // the fluting groove, dark where the light does not reach
  }
  for (const sx of [-1, 1]) slab(s, F, [Math.min(0.6 * sx, 0.76 * sx), Math.max(0.6 * sx, 0.76 * sx), 0.1, 3.0, 0, 0.22], shade(PALE, 0.97), sx < 0 ? 'fr' : 'fl'); // the door's jambs
  slab(s, F, [-0.78, 0.78, 2.8, 3.05, 0, 0.25], PALE, 'fb'); // its lintel
  for (let i = 0; i < 5; i++) slab(s, F, [-1.7 + i * 0.85, -1.52 + i * 0.85, 4.76, 4.95, 0, 0.45], shade(STONE, 1.04), 'fb'); // dentils under the cornice
  pediment(s, F, 2.55, 5.23, 0.9, 0.45, 0.2, STONE);
  const dado = mixHex(STONE, OCHRE, 0.5);
  s.quad([F.at(-2.4, 0.5, 0.075), F.at(2.4, 0.5, 0.075), F.at(2.4, 1.0, 0.075), F.at(-2.4, 1.0, 0.075)], [shade(dado, 0.9), shade(dado, 0.9), dado, dado], F.out); // faded red-ochre dado: the paint worn to a ragged line by hands and rain
}

/** The hall's front: corner pilasters, dentils under its cap, a pediment on the cap. */
function hallWork(/** @type {Soup} */ s) {
  const H = P.HALL, y0 = P.TERRACE_Y, zf = H.z + H.d / 2, F = /** @type {Frame} */ ({ at: (x, y, z) => [H.x + x, y0 + y, zf + z], out: [0, 0, 1] });
  for (const sx of [-1, 1]) {
    const x = sx * (H.w / 2 - 0.25);
    slab(s, F, [x - 0.25, x + 0.25, 0, 3.4, 0, 0.14], shade(PALE, 0.96), sx < 0 ? 'ftr' : 'ftl'); // a pilaster at each corner
    slab(s, F, [x - 0.33, x + 0.33, 3.05, 3.4, 0, 0.2], PALE, 'ft');
  }
  for (let i = 0; i < 8; i++) slab(s, F, [-1.9 + i * 0.5, -1.74 + i * 0.5, 3.12, 3.37, 0, 0.18], shade(STONE, 1.04), 'fb');
  pediment(s, F, H.w / 2 + 0.2, 3.725, 0.95, 0.2, -0.6, shade(STONE, 1.02));
}

/** The wall ribs' places (pure, so a test can read them): [edge index, u along the edge, half-width in metres, height 0..1 of its top]. */
export function ribSpots(/** @type {readonly { len: number, a: { x: number, z: number }, tan: V3 }[]} */ edges = wallEdges()) {
  const out = /** @type {{ e: number, u: number, w: number, top: number, k: number }[]} */ ([]);
  const fac = P.FACADES;
  edges.forEach((e, ei) => {
    if (e.len < 8) return;
    const slots = Math.floor((e.len - 2) / 5.5);
    for (let k = 0; k < slots; k++) {
      const h = (/** @type {number} */ salt) => hash01(e.a.x * 1.9 + k * 2.71, e.a.z * 2.1 - k * 1.3, 300 + salt + ei);
      if (h(1) < 0.2) continue;
      const m = 1.4 + ((k + 0.2 + 0.6 * h(2)) * (e.len - 2.8)) / slots;
      const wx = e.a.x + e.tan[0] * m, wz = e.a.z + e.tan[2] * m;
      if (fac.some((f) => Math.hypot(f.x - wx, f.z - wz) < 3.6)) continue; // never over a painted front
      out.push({ e: ei, u: m / e.len, w: 0.4 + 0.3 * h(3), top: 0.55 + 0.4 * h(4), k });
    }
  });
  return out;
}

/** One rib: a ridge between two flanks, in three steps up the wall, sunk into the rock at the foot, the top and both sides. */
function rib(/** @type {Soup} */ s, /** @type {ReturnType<typeof wallEdges>[number]} */ e, /** @type {ReturnType<typeof ribSpots>[number]} */ r, /** @type {number} */ ph) {
  const T = [0.0, r.top * 0.4, r.top * 0.75, r.top], A = [0.22, 0.42, 0.48, -0.06], W = [1, 0.9, 0.75, 0.3]; // height up the wall, how far the ridge stands out, how wide
  const rows = T.map((t, i) => {
    const w = (r.w * W[i]) / e.len, skew = 0.1 * Math.sin(r.k * 2 + i) / e.len;
    const nrm = wallNormal(e, r.u, t), ridge = add(wallAt(e, r.u + skew, t), nrm, A[i]);
    return { L: add(wallAt(e, r.u - w, t), wallNormal(e, r.u - w, t), -0.08), R: add(wallAt(e, r.u + w, t), wallNormal(e, r.u + w, t), -0.08), M: ridge, t };
  });
  for (let i = 0; i < 3; i++) {
    const a = rows[i], b = rows[i + 1];
    const col = (/** @type {number} */ t, /** @type {number} */ k) => shade(bandColour(r.u * e.len + e.a.x * 0.6 + e.a.z * 0.4, t, ph), k);
    for (const [P0, P1, Q0, Q1] of [[a.L, b.L, a.M, b.M], [a.M, b.M, a.R, b.R]]) {
      const n = unit(cross(sub(P1, P0), sub(Q0, P0)));
      const face = n[0] * e.inward[0] + n[2] * e.inward[2] < 0 ? n.map((v) => -v) : n, lit = Math.max(0, face[0] * SUN[0] + face[1] * SUN[1] + face[2] * SUN[2]);
      const k = 0.8 + 0.45 * lit, c0 = col(a.t, k), c1 = col(b.t, k * (i === 2 ? 1.04 : 1));
      s.quad([P0, P1, Q1, Q0], [c0, c1, c1, c0], face);
    }
  }
}

/** All of it as one geometry (and its triangles); `share` is 1, 0.5 or 0. */
export function landmarkGeometry(/** @type {number} */ share) {
  const s = createSoup();
  if (share <= 0) return { geometry: s.geometry(), tris: 0 };
  const every = (/** @type {number} */ k) => share >= 1 || k % 2 === 0;
  P.FACADES.forEach((f, i) => { if (every(i)) facadeWork(s, f); });
  hallWork(s);
  const edges = wallEdges();
  ribSpots(edges).forEach((r, i) => { if (every(i)) rib(s, edges[r.e], r, r.e * 1.37 + edges[r.e].a.x * 0.11); });
  return { geometry: s.geometry(), tris: s.count() };
}

/** The landmark and wall work: one merged mesh into `ctx.scene`, or null on a LITE tier. */
export function createLandmarkDetail(/** @type {{ scene: THREE.Object3D, tier?: { bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null }} */ ctx) {
  const share = rockShare(ctx.tier);
  if (share === 0) return null;
  const { geometry, tris } = landmarkGeometry(share);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.93 });
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.name = 'canyon:landmark-detail';
  mesh.castShadow = false; mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  ctx.scene.add(mesh);
  let disposed = false;
  return {
    mesh, tris,
    dispose() { if (disposed) return; disposed = true; ctx.scene.remove(mesh); geometry.dispose(); mat.dispose(); },
  };
}
