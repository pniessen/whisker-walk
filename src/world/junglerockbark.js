// =============================================================================
// THE JUNGLE LODGE: ROCK AND BARK (a beauty pass on the TEXTURE of what stands there). Nothing here is new ground, a new collider or a new light: it is worn skin laid on what is already drawn.
//   TREES: the straight and leaning trunks get bark ridges (long tapering plates, darker and lighter than the trunk, each its own length and a little off true) and moss on the shaded (south-east) side near the foot.
//   STONES: the five ring stones and the big mossy stones get chipped bulges, cracks along their facet edges, lichen crusts (pale grey-green and orange), moss that spills down the shaded side, and a few fallen pebbles at the foot.
//   THE LODGE: weathered boards (each board its own tone and length), rain streaks and moss at the foot of the walls; the thatch gets a ragged straw fringe along the front eave, bundles of straw down the slope and patches of moss.
// Real jungle: the stone is granite-like and weathers grey with lichen; bark furrows lengthen on old straight trunks; moss and algae live on the damp, shaded south-east side; straw thatch greys, mosses and frays at the eaves.
// Drawn at build into two merged buckets of the area's kit ('rba' always, 'rbb' not on the low rung: two draw calls, soft, no collider, no light, nothing moves, so reduced motion is the same still frame). The tree's pieces carry the tree's own
// fade id, so they step out of the camera's way with their trunk; the lodge's stand where the walls' and the roof's fade finds them. The life hides 'rbb' on the low rung and both on the lite rung (applyRockBark).
// Seeded only (hash01 and the plan's own scatters): the same bark and stones every walk. No random number at run time, no clock, nothing per frame.
// =============================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as P from './jungleplan.js';
import { paint, stand } from './jungleparts.js';
import { hash01 } from './hashmath.js';

export const RB = Object.freeze({ a: 'rba', b: 'rbb', meshA: 'jungle:rbaSoft', meshB: 'jungle:rbbSoft', triangles: 2500, ridges: 2, furrows: 6 });

const BARK = Object.freeze({ dark: 0x3a2818, mid: 0x69492e, light: 0xb0905f, ash: 0xa59a86 });
const MOSS = Object.freeze({ deep: 0x5a8636, mid: 0x6a9a40, lit: 0x7aa447 });
const LICHEN = Object.freeze({ pale: 0xc3cba2, grey: 0xaeb99e, gold: 0xd2a448 });
const ROCK = Object.freeze({ dark: 0x727a6c, light: 0xa0a595, crack: 0x2d322c, scree: 0x7a8274 });
const UP = new THREE.Vector3(0, 1, 0);
const _q = new THREE.Quaternion();

/** @typedef {import('./jungleparts.js').Kit} Kit */
/** @typedef {import('./jungleparts.js').Mats} Mats */
/** @typedef {{ a: THREE.BufferGeometry[], b: THREE.BufferGeometry[] }} Pieces */

/** A flat lump (an octahedron, 8 triangles) lying on a surface: `n` is the surface's normal, `at` a point on it, `lift` how far out its middle sits. */
function lump(/** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ rz, /** @type {THREE.Vector3} */ at, /** @type {THREE.Vector3} */ n, /** @type {number} */ lift, /** @type {number} */ spin) {
  const g = new THREE.OctahedronGeometry(1, 0).scale(rx, ry, rz).rotateY(spin).applyQuaternion(_q.setFromUnitVectors(UP, n));
  return g.translate(at.x + n.x * lift, at.y + n.y * lift, at.z + n.z * lift);
}
/** A flat patch (a hexagon, 6 triangles) lying on a surface. */
function patch(/** @type {number} */ r, /** @type {THREE.Vector3} */ at, /** @type {THREE.Vector3} */ n, /** @type {number} */ lift, /** @type {number} */ spin) {
  const g = new THREE.CircleGeometry(r, 6).rotateZ(spin).applyQuaternion(_q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n));
  return g.translate(at.x + n.x * lift, at.y + n.y * lift, at.z + n.z * lift);
}
/** An irregular flat blob (a seven-sided patch, 7 triangles) lying on a surface: moss and lichen are never round. */
function blob(/** @type {number} */ r, /** @type {THREE.Vector3} */ at, /** @type {THREE.Vector3} */ n, /** @type {number} */ lift, /** @type {number} */ seed) {
  const pos = /** @type {number[]} */ ([]), k = 7, ring = [];
  for (let i = 0; i < k; i++) { const a = (i / k) * Math.PI * 2, d = r * (0.55 + 0.7 * hash01(seed, i, 51)); ring.push(new THREE.Vector3(Math.cos(a) * d, Math.sin(a) * d * 0.8, 0)); }
  for (let i = 0; i < k; i++) { const a = ring[i], b = ring[(i + 1) % k]; pos.push(0, 0, 0, a.x, a.y, 0, b.x, b.y, 0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.applyQuaternion(_q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n));
  return g.translate(at.x + n.x * lift, at.y + n.y * lift, at.z + n.z * lift);
}
/** Triangles from a flat list of corners, each turned to face away from `out(corner)`; non-indexed. */
function tris(/** @type {THREE.Vector3[]} */ v, /** @type {number[][]} */ ix, /** @type {(p: THREE.Vector3) => THREE.Vector3} */ out) {
  const pos = /** @type {number[]} */ ([]);
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  for (const [i, j, k] of ix) {
    let a = v[i], b = v[j], c = v[k];
    const o = out(new THREE.Vector3().add(a).add(b).add(c).multiplyScalar(1 / 3));
    if (e1.subVectors(b, a).cross(e2.subVectors(c, a)).dot(o) < 0) { const t = b; b = c; c = t; }
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}
const add = (/** @type {THREE.BufferGeometry[]} */ list, /** @type {THREE.BufferGeometry} */ g, /** @type {number} */ hex, /** @type {number} */ jit = 0) => { list.push(paint(g, hex, Math.sin(jit * 2.7))); };

// ---- bark ---------------------------------------------------------------------------------------------------------------------------------
/** The trunk's own numbers (jungletrees.js): its height, radius at the foot and at the top, the number of sides, where its top leans to. null where the trunk is not one this pass dresses (palms). */
export function trunkOf(/** @type {{ shape?: string, s: number, tall?: number }} */ k) {
  const s = k.s, T = k.tall ?? 1;
  switch (k.shape) {
    case 'emergent': return { H: 8.2 * T * s, r0: 0.42 * s, r1: 0.24 * s, n: 6, dx: 0, dz: 0 };
    case 'broad': return { H: 5 * T * s, r0: 0.34 * s, r1: 0.2 * s, n: 6, dx: 0, dz: 0 };
    case 'fork': return { H: 3.4 * T * s, r0: 0.36 * s, r1: 0.26 * s, n: 6, dx: 0, dz: 0 };
    case 'snag': return { H: 4.8 * T * s, r0: 0.3 * s, r1: 0.12 * s, n: 6, dx: 0, dz: 0 };
    case 'lean': return { H: 4.4 * T * s, r0: 0.34 * s, r1: 0.2 * s, n: 5, dx: 1.5 * s, dz: 0.5 * s };
    default: return null;
  }
}
/** The distance from a regular polygon's middle to its edge at angle a (a vertex stands at angle 0), for a polygon of circumradius r and n sides. */
export const hull = (/** @type {number} */ r, /** @type {number} */ n, /** @type {number} */ a) => { const w = (Math.PI * 2) / n; const m = ((a % w) + w) % w; return (r * Math.cos(Math.PI / n)) / Math.cos(m - Math.PI / n); };

/** One tree's bark and moss, in the tree's own frame (its foot at the origin). `yaw` is how the drawing turns the tree (k.x * 5). */
export function barkPieces(/** @type {{ x: number, z: number, shape?: string, s: number, tall?: number }} */ k, /** @type {number} */ yaw) {
  const T = trunkOf(k);
  /** @type {Pieces} */ const out = { a: [], b: [] };
  if (!T) return out;
  const { H, r0, r1, n, dx, dz } = T;
  const radius = (/** @type {number} */ y) => r0 + ((r1 - r0) * y) / H;
  const axis = (/** @type {number} */ y) => new THREE.Vector3((dx * y) / H, y, (dz * y) / H);
  const at = (/** @type {number} */ al, /** @type {number} */ y, /** @type {number} */ f) => { const c = axis(y), rr = hull(radius(y), n, al) * f; return new THREE.Vector3(c.x + Math.sin(al) * rr, y, c.z + Math.cos(al) * rr); };
  const R = RB.ridges;
  const seed = Math.round(k.x * 10), seedZ = Math.round(k.z * 10);
  for (let i = 0; i < R; i++) {
    const al = ((i + 0.5 * hash01(seed, i, 3)) / R) * Math.PI * 2;
    const len = Math.min(H * 0.8, (1.3 + 2.4 * hash01(seed, seedZ + i, 4)) * Math.max(0.8, k.s));
    const y0 = i === 0 ? 0.02 : hash01(i, seed, 5) * Math.min(1.2, H * 0.2);
    const list = i % 2 ? out.b : out.a;
    const ys = [y0, y0 + len * 0.5, y0 + len];
    const rr = radius(y0 + len * 0.5);
    const hh = 0.3 * rr, de = Math.min(0.3, (0.3 * rr) / Math.max(0.12, radius(ys[1])));
    const crest = [0.3, 1, 0.25];
    const L = /** @type {THREE.Vector3[]} */ ([]), C = /** @type {THREE.Vector3[]} */ ([]), Rt = /** @type {THREE.Vector3[]} */ ([]);
    ys.forEach((y, j) => {
      const wob = (hash01(seed + j, i, 6) - 0.5) * 0.16;
      L.push(at(al - de + wob, y, 0.985)); Rt.push(at(al + de + wob, y, 0.985));
      const c = at(al + wob, y, 1); const ax = axis(y); const o = new THREE.Vector3(c.x - ax.x, 0, c.z - ax.z).normalize();
      C.push(c.add(o.multiplyScalar(hh * crest[j])));
    });
    const v = [L[0], C[0], Rt[0], L[1], C[1], Rt[1], L[2], C[2], Rt[2]];
    const g = tris(v, [[0, 1, 4], [0, 4, 3], [1, 2, 5], [1, 5, 4], [3, 4, 7], [3, 7, 6], [4, 5, 8], [4, 8, 7]], (p) => { const a = axis(p.y); return new THREE.Vector3(p.x - a.x, 0.15, p.z - a.z); });
    add(list, g, i % 3 === 0 ? BARK.light : i % 3 === 1 ? BARK.dark : BARK.mid, i);
  }
  // furrows: thin dark and pale strips down the trunk, each its own length, narrowing to a point (the grain of the bark)
  for (let i = 0; i < RB.furrows; i++) {
    const al = ((i + hash01(seed, i, 41)) / RB.furrows) * Math.PI * 2, y0 = hash01(seed, i + seedZ, 42) * Math.min(1.5, H * 0.25);
    const len = Math.min(H * 0.85 - y0, (0.9 + 2.2 * hash01(i, seedZ, 43)) * Math.max(0.8, k.s)), dw = (0.1 + 0.08 * hash01(i, seed, 44)) / Math.max(0.2, radius(y0 + len * 0.5)) * 0.5;
    const pale = i % 3 === 2, list = i % 2 ? out.b : out.a, f = 1.012;
    const v = [at(al - dw, y0, f), at(al + dw, y0, f), at(al + dw * 0.35 + (hash01(i, 45, 1) - 0.5) * 0.1, y0 + len, f), at(al - dw * 0.35, y0 + len, f)];
    add(list, tris(v, [[0, 1, 2], [0, 2, 3]], (p) => { const a = axis(p.y); return new THREE.Vector3(p.x - a.x, 0, p.z - a.z); }), pale ? BARK.light : BARK.dark, i);
  }
  // moss on the shaded side (south-east in the world: the sun stands in the north-west), thickest at the foot; some patches crusted pale
  const sh = Math.PI / 4 - yaw;
  const pads = [[0.5, 1.2], [1.0, 0.9]];
  pads.forEach(([y, sz], i) => {
    if (i > 0 && k.s < 1) return;
    if (y > H * 0.5) return;
    const al = sh + (hash01(seed, i, 8) - 0.5) * 0.9;
    const p = at(al, y * Math.max(0.8, k.s), 1); const nrm = new THREE.Vector3(Math.sin(al), 0.15, Math.cos(al)).normalize();
    const w = 0.5 * radius(p.y) * sz;
    add(i === 1 ? out.b : out.a, blob(w * 1.6, p, nrm, 0.014, seed + i), i === 1 ? MOSS.deep : MOSS.mid, i);
  });
  if (k.s >= 1) { // a pale lichen crust on the sunny side, higher up
    const al = sh + 3.1 + hash01(seed, 2, 46), y = Math.min(H * 0.45, 1.6 * Math.max(0.8, k.s)), p = at(al, y, 1.012), nrm = new THREE.Vector3(Math.sin(al), 0, Math.cos(al));
    add(out.b, blob(0.5 * radius(y), p, nrm, 0.01, seed + 9), LICHEN.grey, 2);
  }
  if (k.shape === 'snag') { // a dead trunk greys and flakes: a pale patch where the bark has gone
    const al = sh + 2.4; const p = at(al, H * 0.35, 1); const nrm = new THREE.Vector3(Math.sin(al), 0, Math.cos(al));
    add(out.a, patch(0.22 * Math.max(0.8, k.s), p, nrm, 0.02, 0.4), BARK.ash, 1);
  }
  return out;
}

// ---- stone --------------------------------------------------------------------------------------------------------------------------------
/** @typedef {{ c: THREE.Vector3, n: THREE.Vector3, v: THREE.Vector3[] }} Face */
/** The triangles of a non-indexed stone in world space: middle, outward normal and corners. */
function faces(/** @type {THREE.BufferGeometry} */ g) {
  const pos = g.attributes.position, out = /** @type {Face[]} */ ([]);
  for (let i = 0; i + 2 < pos.count; i += 3) {
    const v = [0, 1, 2].map((j) => new THREE.Vector3().fromBufferAttribute(pos, i + j));
    const n = new THREE.Vector3().subVectors(v[1], v[0]).cross(new THREE.Vector3().subVectors(v[2], v[0])).normalize();
    out.push({ c: new THREE.Vector3().add(v[0]).add(v[1]).add(v[2]).multiplyScalar(1 / 3), n, v });
  }
  return out;
}
/** A thin dark crack along the edge a-b of a stone, lying on the stone (`n` is the surface's normal there). */
function crack(/** @type {THREE.Vector3} */ a, /** @type {THREE.Vector3} */ b, /** @type {THREE.Vector3} */ n, /** @type {number} */ w) {
  const e = new THREE.Vector3().subVectors(b, a).normalize(), s = new THREE.Vector3().crossVectors(e, n).multiplyScalar(w), o = n.clone().multiplyScalar(0.012);
  const m = new THREE.Vector3().subVectors(b, a).multiplyScalar(0.12);
  const a2 = a.clone().add(m), b2 = b.clone().sub(m);
  const v = [a2.clone().add(o).add(s), a2.clone().add(o).sub(s), b2.clone().add(o).sub(s), b2.clone().add(o).add(s)];
  return tris(v, [[0, 1, 2], [0, 2, 3]], () => n);
}

/** One stone's dressing. `g` is the stone's own geometry in world space (non-indexed, as the plan draws it); `size` its rough radius; `ground` the ground's height under it; `seed` its own number. `full` false gives the lighter dressing of a small stone. */
export function stonePieces(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ size, /** @type {number} */ ground, /** @type {number} */ seed, /** @type {boolean} */ full) {
  /** @type {Pieces} */ const out = { a: [], b: [] };
  const all = faces(g).filter((f) => f.c.y - ground > 0.1 * size && f.n.y > -0.15);
  if (!all.length) return out;
  const pick = (/** @type {number} */ salt, /** @type {(f: Face) => boolean} */ ok) => { const c = all.filter(ok); return c.length ? c[Math.floor(hash01(seed, salt, 11) * c.length) % c.length] : null; };
  const shaded = (/** @type {Face} */ f) => f.n.x + f.n.z > 0.15; // the south-east side
  // moss that spills over the shaded shoulder, and a second, drier patch on the sunny side
  const m1 = pick(1, (f) => shaded(f) && f.n.y > 0.1);
  if (m1) add(out.a, blob(0.62 * size, m1.c, m1.n, 0.02 * size + 0.01, seed), MOSS.mid, seed);
  const m2 = !full ? null : pick(2, (f) => shaded(f) && f.n.y < 0.5 && f.c.y - ground < 0.9 * size);
  if (m2) add(out.a, blob(0.5 * size, m2.c, m2.n, 0.022 * size + 0.01, seed + 2), MOSS.deep, seed + 1);
  // lichen crusts: pale and gold, flat on the facets
  for (let i = 0; i < (full ? 2 : 1); i++) {
    const f = pick(3 + i, (q) => q.n.y > -0.1 && q.n.y < 0.8);
    if (f) add(i === 1 ? out.b : out.a, blob((0.2 + 0.1 * hash01(seed, i, 12)) * size, f.c, f.n, 0.008 * size + 0.008, seed + i * 5), i === 2 ? LICHEN.gold : i === 1 ? LICHEN.grey : LICHEN.pale, i);
  }
  if (!full) return out;
  // a chipped bulge that breaks the outline, and a ledge of darker stone (the bedding)
  const c1 = pick(6, (f) => f.n.y > -0.1 && f.n.y < 0.55);
  if (c1) add(out.a, lump(0.34 * size, 0.16 * size, 0.3 * size, c1.c, c1.n, 0.045 * size, seed + 4), ROCK.light, seed + 3);
  const c2 = pick(7, (f) => f.n.y > -0.1 && f.n.y < 0.4 && f.c.y - ground < 0.8 * size);
  if (c2) add(out.b, lump(0.38 * size, 0.14 * size, 0.32 * size, c2.c, c2.n, 0.04 * size, seed + 5), ROCK.dark, seed + 6);
  // cracks along two facet edges
  for (let i = 0; i < 2; i++) {
    const f = pick(8 + i, (q) => q.n.y > -0.05 && q.n.y < 0.75 && q.c.y - ground > 0.25 * size);
    if (f) { const e = Math.floor(hash01(seed, i, 14) * 3); out[i === 1 ? 'b' : 'a'].push(paint(crack(f.v[e], f.v[(e + 1) % 3], f.n, 0.012 * size + 0.006), ROCK.crack, 0)); }
  }
  // two pebbles that have fallen from it, at the foot
  for (let i = 0; i < 1; i++) {
    const al = hash01(seed, i, 15) * 6.28, d = size * (0.95 + 0.25 * i), s = 0.1 * size * (1 + 0.5 * hash01(seed, i, 16));
    const g2 = new THREE.OctahedronGeometry(s, 0).scale(1.2, 0.7, 1).rotateY(al * 3);
    const bb = g.boundingBox ?? new THREE.Box3().setFromBufferAttribute(/** @type {THREE.BufferAttribute} */ (g.attributes.position));
    const cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
    g2.translate(cx + Math.sin(al) * d, ground + s * 0.35, cz + Math.cos(al) * d);
    add(i ? out.b : out.a, g2, ROCK.scree, seed + i);
  }
  return out;
}

// ---- the lodge ----------------------------------------------------------------------------------------------------------------------------
const WOOD = Object.freeze([0xa88f68, 0x8d7550, 0xb5a07a, 0x9a8460, 0x7d6a4c]);
/** The lodge's worn skin: weathered boards on the front and the two ends, rain streaks, moss at the foot of the walls, and the thatch's fringe, bundles and moss. */
export function lodgePieces() {
  /** @type {THREE.BufferGeometry[]} */ const out = [];
  const W = P.LODGE_WALL, R = P.LODGE_ROOF, L = P.LODGE;
  const quad = (/** @type {THREE.Vector3[]} */ v, /** @type {THREE.Vector3} */ n) => tris(v, [[0, 1, 2], [0, 2, 3]], () => n);
  const V = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => new THREE.Vector3(x, y, z);
  const rows = Math.floor((W.top - W.base) / 0.4);
  // boards: a run of boards along every row, each its own length and tone, a hair proud of the wall (front +z, west -x, east +x)
  const faceN = [V(0, 0, 1), V(-1, 0, 0), V(1, 0, 0)];
  /** @type {[number, number, number][]} */ const spans = [[W.x0, W.x1, 0], [W.z0, W.z1, 1], [W.z0, W.z1, 2]];
  for (const [a, b, f] of spans) {
    for (let r = 0; r < rows; r++) {
      let u = a;
      while (u < b - 0.05) {
        const len = Math.min(b - u, 1.3 + 2.4 * hash01(r + f * 9, Math.round(u * 3), 21));
        const y0 = W.base + r * 0.4 + 0.012, y1 = y0 + 0.37, off = 0.028 + 0.008 * hash01(r, Math.round(u * 5), 22);
        const e = u + len - 0.02, s = u + 0.015;
        const v = f === 0 ? [V(s, y0, W.z1 + off), V(e, y0, W.z1 + off), V(e, y1, W.z1 + off), V(s, y1, W.z1 + off)]
          : f === 1 ? [V(W.x0 - off, y0, s), V(W.x0 - off, y0, e), V(W.x0 - off, y1, e), V(W.x0 - off, y1, s)]
            : [V(W.x1 + off, y0, s), V(W.x1 + off, y0, e), V(W.x1 + off, y1, e), V(W.x1 + off, y1, s)];
        const t = Math.floor(hash01(r + f * 3, Math.round(u * 7), 23) * WOOD.length);
        out.push(paint(quad(v, faceN[f]), WOOD[t], 0));
        u += len;
      }
    }
  }
  // rain streaks down the front wall under the eave and the sills, and moss along the foot of every wall
  for (let i = 0; i < 6; i++) {
    const x = W.x0 + 0.4 + hash01(i, 1, 24) * (W.x1 - W.x0 - 0.8), top = W.top - 0.1, len = 0.9 + 1.7 * hash01(i, 2, 25), w = 0.03 + 0.04 * hash01(i, 3, 26), z = W.z1 + 0.04;
    out.push(paint(quad([V(x - w, top - len, z), V(x + w, top - len, z), V(x + w * 1.6, top, z), V(x - w * 1.6, top, z)], faceN[0]), 0x5c4a34, 0));
  }
  for (let i = 0; i < 8; i++) { // moss at the foot of the front wall (a ragged green border)
    const x = W.x0 + (i + 0.5) * ((W.x1 - W.x0) / 8), w = 0.5 + 0.3 * hash01(i, 4, 27), h = 0.1 + 0.2 * hash01(i, 5, 28), z = W.z1 + 0.05;
    out.push(paint(quad([V(x - w, W.base, z), V(x + w, W.base, z), V(x + w * 0.7, W.base + h, z), V(x - w * 0.7, W.base + h, z)], faceN[0]), i % 2 ? MOSS.deep : MOSS.mid, Math.sin(i * 2.7)));
  }
  // thatch: a ragged fringe of straw hanging off the front eave, bundles of straw down the slope, and moss
  const cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2, half = (R.z1 - R.z0) / 2, ang = Math.atan2(R.rise, half), ca = Math.cos(ang), sa = Math.sin(ang);
  const surf = (/** @type {number} */ x, /** @type {number} */ m, /** @type {number} */ lift) => V(x, R.base + m * sa + lift * ca, cz + half - m * ca + lift * sa); // a point on the front slope, m along it from the eave
  const wd = R.x1 - R.x0;
  for (let i = 0; i < 28; i++) {
    const x = R.x0 + 0.15 + ((i + 0.5 * hash01(i, 6, 29)) / 28) * (wd - 0.3), len = 0.22 + 0.34 * hash01(i, 7, 30), w = 0.05 + 0.04 * hash01(i, 8, 31), z = R.z1 + 0.04, y = R.base - 0.07;
    const t = new THREE.ConeGeometry(w, len, 3, 1, true).rotateX(Math.PI).translate(x, y - len / 2, z + 0.02 * hash01(i, 9, 32));
    out.push(paint(t, i % 3 === 0 ? 0xd3bd78 : i % 3 === 1 ? 0x93803f : 0xb9a257, Math.sin(i * 2.7)));
  }
  for (let i = 0; i < 10; i++) { // bundles of straw laid down the slope
    const x = R.x0 + 0.5 + hash01(i, 10, 33) * (wd - 1), m0 = 0.2 + hash01(i, 11, 34) * 2.2, len = 0.7 + 0.9 * hash01(i, 12, 35), w = 0.05 + 0.04 * hash01(i, 13, 36);
    const a = surf(x - w, m0, 0.16), b = surf(x + w, m0, 0.16), c = surf(x + w * 1.4 + 0.05, m0 + len, 0.14), d = surf(x - w * 1.4 + 0.05, m0 + len, 0.14);
    out.push(paint(quad([a, b, c, d], V(0, ca, sa)), i % 2 ? 0xd9c47e : 0x7a6a38, Math.sin(i * 2.7)));
  }
  for (let i = 0; i < 6; i++) { // moss in the damp lows of the thatch
    const x = R.x0 + 1 + hash01(i, 14, 37) * (wd - 2), m0 = 0.3 + hash01(i, 15, 38) * 2, p = surf(x, m0, 0.14), s = 0.35 + 0.35 * hash01(i, 16, 39);
    out.push(paint(lump(s, 0.07, s * 0.8, p, V(0, ca, sa), 0.01, i), i % 2 ? MOSS.deep : MOSS.mid, Math.sin(i * 2.7)));
  }
  void L;
  return out;
}

// ---- putting it together --------------------------------------------------------------------------------------------------------------
/** Everything this pass draws, as a list of { key, geo, fade } (the tree's fade id where it has one); pure and seeded. */
export function rockBarkParts() {
  /** @type {{ key: string, geo: THREE.BufferGeometry, fade?: string, x?: number, z?: number, y?: number, yaw?: number }[]} */ const out = [];
  const merged = (/** @type {THREE.BufferGeometry[]} */ list) => (list.length ? (list.length === 1 ? list[0] : mergeGeometries(list)) : null);
  for (const k of P.scatterTrees()) {
    if (k.rim) continue;
    const yaw = k.x * 5, pc = barkPieces(k, yaw);
    for (const key of /** @type {const} */ (['a', 'b'])) {
      const geo = merged(pc[key]);
      if (!geo) continue;
      stand(geo, k.x, k.z, -0.1, yaw);
      out.push({ key: RB[key], geo, fade: `${k.x},${k.z}` });
    }
  }
  const stones = /** @type {{ x: number, z: number, s: number, yaw: number, h?: number, full: boolean, ring?: boolean }[]} */ ([]);
  P.RING_STONES.forEach((s) => stones.push({ x: s.x, z: s.z, s: s.h * 0.5, yaw: 0, h: s.h, full: true, ring: true }));
  P.scatterStones().forEach((k) => stones.push({ ...k, full: k.s >= 0.9 }));
  stones.forEach((k, i) => {
    let g;
    if (k.ring) {
      const R = P.RING, lean = Math.atan2(R.x - k.x, R.z - k.z), h = /** @type {number} */ (k.h);
      g = stand(new THREE.DodecahedronGeometry(0.62, 0).scale(1, h / 1.24, 0.8).rotateZ(0.08).rotateY(lean).translate(0, h / 2 - 0.05, 0), k.x, k.z);
    } else {
      g = stand(new THREE.DodecahedronGeometry(k.s, 0).scale(1, 0.75, 1).translate(0, k.s * 0.3, 0), k.x, k.z, 0, k.yaw);
    }
    g.computeBoundingBox();
    const pc = stonePieces(g, k.ring ? 0.7 : k.s, P.jungleY(k.x, k.z), 40 + i * 7, k.full);
    g.dispose();
    for (const key of /** @type {const} */ (['a', 'b'])) for (const geo of pc[key]) out.push({ key: k.ring ? RB[key] : RB.b, geo }); // the five ring stones (the first thing seen) stay on the low rung; the scattered ones are the second bucket's
  });
  lodgePieces().forEach((geo, i) => out.push({ key: i % 2 ? RB.b : RB.a, geo })); // every other piece: the low rung keeps half of the lodge's skin, spread all over it
  return out;
}

/** Draws the pass into the kit (stage b's draw, through the story stage's beauty hook): two soft buckets, the tree's pieces carrying the tree's fade id. */
export function drawRockBark(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const p of rockBarkParts()) {
    if (p.fade) p.geo.userData.fadeTree = p.fade;
    kit.put(p.key, M.paint, p.geo, { noCast: true });
  }
}

/** The rung's share: the low rung hides the second bucket (about half of the detail), the lite rung both. `scene` is the built place. Returns what is shown ('high' | 'low' | 'lite'). */
export function applyRockBark(/** @type {THREE.Object3D} */ scene, /** @type {'high' | 'low' | 'lite'} */ rung) {
  const a = scene.getObjectByName(RB.meshA), b = scene.getObjectByName(RB.meshB);
  if (a) a.visible = rung !== 'lite';
  if (b) b.visible = rung === 'high';
  return rung;
}
