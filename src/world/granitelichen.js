// =============================================================================
// GRANITE VALLEY: LICHEN on the bigger boulders and the nap rock. Pale sage blotches, a few with a rust-orange heart, lying flat on the rock's own surface and tilted with it. Look only: one merged,
// non-casting mesh (one draw, at most 800 triangles), no collider, no light, no motion (so reduced motion shows the same frame every time). No random number: hash01 of the rock's own numbers.
// Each blotch is found by dropping rays along its host face's normal onto the very same blob the place draws (hollowkit's blob with the same salt), so nothing floats or sinks. Blotches only, never a shape
// that reads as a mark or a picture.
// =============================================================================
import * as THREE from 'three';
import * as P from './graniteplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';

export const LICHEN_MAX = 27; // blotches in all (LOW draws half); the brief's ceiling is 60
export const LICHEN_TRIS_MAX = 800;
const BIG = 0.9; // boulders from this radius up carry lichen
const LIFT = 0.035; // metres off the rock along its normal (the material also leans towards the camera a little)
const SAGE = [0x93b072, 0xa2bb80, 0x86a468], RIM = 0x6e8c57, RUST = 0xd2692a, RUST_DEEP = 0xb04f1f;
/** @typedef {{ host: string, ring: number[][], inner: number[][], rust: number[][][], pale: number, n: number[], c: number[] }} Blotch */

/** @param {number[][]} tri @param {number[]} o @param {number[]} d the ray's distance to the triangle, or -1 (Moller-Trumbore) */
function hit(tri, o, d) {
  const [a, b, c] = tri;
  const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const p = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]];
  const det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2];
  if (Math.abs(det) < 1e-9) return -1;
  const t = [o[0] - a[0], o[1] - a[1], o[2] - a[2]];
  const u = (t[0] * p[0] + t[1] * p[1] + t[2] * p[2]) / det;
  if (u < 0 || u > 1) return -1;
  const q = [t[1] * e1[2] - t[2] * e1[1], t[2] * e1[0] - t[0] * e1[2], t[0] * e1[1] - t[1] * e1[0]];
  const v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det;
  if (v < 0 || u + v > 1) return -1;
  return (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det;
}
/** @param {number[]} a @param {number[]} b */
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** @param {number[]} a */
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** The rocks that carry lichen: { id, tris: [[a, b, c]...] (world space, as drawn), skip(x, z) }. The bigger boulders (granitestageb.js's drawStones) and the nap rock (drawCamp). */
function hosts() {
  /** @type {{ id: string, r: number, x: number, z: number, tris: number[][][], cen: number[], skip: (x: number, z: number) => boolean }[]} */ const out = [];
  const trisOf = (/** @type {import('three').BufferGeometry} */ g) => {
    const p = g.attributes.position, t = [];
    for (let i = 0; i + 2 < p.count; i += 3) t.push([[p.getX(i), p.getY(i), p.getZ(i)], [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)], [p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)]]);
    return t;
  };
  const N = P.NAP_ROCK;
  out.push({ id: 'nap', r: N.r, x: N.x, z: N.z, tris: trisOf(K.blob(N.x, 0.1, N.z, N.r, 301, { detail: 1, squash: 0.62 })), cen: [N.x, 0.1, N.z], skip: (x, z) => Math.hypot(x - (N.x + 0.2), z - (N.z - 0.1)) < N.r * 0.55 }); // not under the second, smaller stone on top
  P.boulders().forEach((b, i) => { if (b.r >= BIG) out.push({ id: `b${i}`, r: b.r, x: b.x, z: b.z, tris: trisOf(K.blob(b.x, b.r * 0.3, b.z, b.r, 400 + i, { detail: 0, squash: 0.78 })), cen: [b.x, b.r * 0.3, b.z], skip: () => false }); });
  return out;
}

/** Drop a ray along -n from above (x, y, z) onto the host's triangles: the surface point and its face normal, or null. */
function drop(/** @type {number[][][]} */ tris, /** @type {number[]} */ p, /** @type {number[]} */ cen) {
  const dir = unit([p[0] - cen[0], p[1] - cen[1], p[2] - cen[2]]), o = [cen[0] + dir[0] * 12, cen[1] + dir[1] * 12, cen[2] + dir[2] * 12], d = [-dir[0], -dir[1], -dir[2]]; // along the line in from outside towards the rock's middle: one hit, however the faces bend
  let best = Infinity;
  /** @type {number[][] | null} */
  let tri = null;
  for (const t of tris) { const s = hit(t, o, d); if (s > 0 && s < best) { best = s; tri = t; } }
  if (!tri) return null;
  return { p: [o[0] + d[0] * best, o[1] + d[1] * best, o[2] + d[2] * best], n: unit(cross([tri[1][0] - tri[0][0], tri[1][1] - tri[0][1], tri[1][2] - tri[0][2]], [tri[2][0] - tri[0][0], tri[2][1] - tri[0][1], tri[2][2] - tri[0][2]])) };
}

/** One irregular blotch on a face: the rim ring (10 points, uneven radii) and an inner ring (5 points) projected onto the rock. */
function blotch(/** @type {ReturnType<typeof hosts>[number]} */ h, /** @type {number[][]} */ face, /** @type {number[]} */ n, /** @type {number} */ k, /** @type {number} */ big) {
  const cx = (face[0][0] + face[1][0] + face[2][0]) / 3, cy = (face[0][1] + face[1][1] + face[2][1]) / 3, cz = (face[0][2] + face[1][2] + face[2][2]) / 3;
  if (h.skip(cx, cz)) return null; // not under the stone on top of the nap rock
  const s = h.id === 'nap' ? 1.35 : 1.15; // the nap rock's faces are small: the blotch spills over a crease there, the rays follow the rock
  const e1 = unit([face[1][0] - face[0][0], face[1][1] - face[0][1], face[1][2] - face[0][2]]), e2 = cross(n, e1);
  const jx = (hash01(cx, cz, 61 + k) - 0.5) * 0.35, jz = (hash01(cx, cz, 71 + k) - 0.5) * 0.35;
  const R = (0.3 + 0.2 * hash01(cx, cz, 81 + k)) * Math.min(1.5, 0.7 + h.r * 0.45) * big * s;
  const a0 = hash01(cx, cz, 91 + k) * 6.28;
  const wob = [hash01(cx, cz, 101 + k), hash01(cx, cz, 103 + k)];
  const ringAt = (/** @type {number} */ count, /** @type {number} */ rad, /** @type {number} */ salt, ox = 0, oz = 0, lift = LIFT) => {
    /** @type {number[][]} */ const pts = [];
    for (let i = 0; i < count; i++) {
      const a = a0 + (i / count) * Math.PI * 2;
      const rr = rad * (0.86 + 0.16 * hash01(cx + i * 0.37, cz - i * 0.21, salt + k) + 0.18 * Math.sin(a * 2 + wob[0] * 6) + 0.12 * Math.sin(a * 3 + wob[1] * 6));
      const q = [cx + (e1[0] * Math.cos(a) + e2[0] * Math.sin(a)) * rr + e1[0] * (jx + ox) + e2[0] * (jz + oz), cy + (e1[1] * Math.cos(a) + e2[1] * Math.sin(a)) * rr + e1[1] * (jx + ox) + e2[1] * (jz + oz), cz + (e1[2] * Math.cos(a) + e2[2] * Math.sin(a)) * rr + e1[2] * (jx + ox) + e2[2] * (jz + oz)];
      const d = drop(h.tris, q, h.cen);
      if (!d || d.p[1] < 0.2 || d.n[1] < 0.15) return null; // off the rock, down in the grass, or on a face turned away
      pts.push([d.p[0] + d.n[0] * lift, d.p[1] + d.n[1] * lift, d.p[2] + d.n[2] * lift]);
    }
    return pts;
  };
  const ring = ringAt(10, R, 111), inner = ringAt(5, R * 0.5, 121);
  if (!ring || !inner) return null;
  const heart = hash01(cx, cz, 131 + k) < 0.55, aa = a0 + 2;
  /** @type {number[][][]} */ const rust = [];
  if (heart) { // an uneven rust blot off the middle and a small dot beside it (never a neat mark)
    const big6 = ringAt(6, R * 0.3, 141, Math.cos(aa) * R * 0.12, Math.sin(aa) * R * 0.12, LIFT + 0.012), dot = ringAt(3, R * 0.1, 143, Math.cos(aa + 2.3) * R * 0.5, Math.sin(aa + 2.3) * R * 0.5, LIFT + 0.012);
    if (big6) rust.push(big6);
    if (dot) rust.push(dot);
  }
  const c = drop(h.tris, [cx + e1[0] * jx + e2[0] * jz, cy + e1[1] * jx + e2[1] * jz, cz + e1[2] * jx + e2[2] * jz], h.cen);
  if (!c) return null;
  return /** @type {Blotch} */ ({ host: h.id, ring, inner, rust, pale: Math.floor(hash01(cx, cz, 151 + k) * SAGE.length), n: c.n, c: [c.p[0] + c.n[0] * LIFT, c.p[1] + c.n[1] * LIFT, c.p[2] + c.n[2] * LIFT] });
}

/** The blotches, placed once and always the same: up to LICHEN_MAX, spread round the hosts (the nap rock first, then the big boulders), most on the faces that look up. */
export function lichenPlan() {
  const hs = hosts();
  /** @type {Blotch[][]} */ const per = hs.map((h) => {
    const faces = h.tris.map((t) => {
      const n = unit(cross([t[1][0] - t[0][0], t[1][1] - t[0][1], t[1][2] - t[0][2]], [t[2][0] - t[0][0], t[2][1] - t[0][1], t[2][2] - t[0][2]]));
      return { t, n, key: hash01(t[0][0] + t[1][0] + t[2][0], t[0][2] + t[1][2] + t[2][2], 11) - (h.id === 'nap' ? 0.9 * (0.6 * n[0] + 0.8 * n[2]) + 0.8 * n[1] : 0) } // the nap rock: the faces towards the camp's path (south-east) first;
    }).filter((f) => f.n[1] > 0.3 && f.n[1] < 0.97).sort((a, b) => a.key - b.key); // up-turned but not the very top (a flat crown is where the cat sits): the shoulders
    const want = h.id === 'nap' ? 8 : h.r >= 1.1 ? 4 : 2;
    /** @type {Blotch[]} */ const out = [];
    for (const f of faces) { if (out.length >= want) break; const b = blotch(h, f.t, f.n, out.length, 1); if (b) out.push(b); }
    return out;
  });
  /** @type {Blotch[]} */ const all = [];
  for (let r = 0; all.length < LICHEN_MAX && r < 8; r++) for (const list of per) if (list[r] && all.length < LICHEN_MAX) all.push(list[r]); // round-robin, so LOW (every other one) still reaches every rock
  return all;
}

const _c = new THREE.Color();
/** Build the one mesh for these blotches, or null for none. @param {Blotch[]} plan */
export function lichenMesh(plan) {
  if (!plan.length) return null;
  /** @type {number[]} */
  const pos = [];
  /** @type {number[]} */
  const col = [];
  const put = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number[]} */ n, /** @type {number[]} */ ca, /** @type {number[]} */ cb, /** @type {number[]} */ cc) => {
    const f = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
    const flip = f[0] * n[0] + f[1] * n[1] + f[2] * n[2] < 0; // always face out of the rock
    pos.push(...a, ...(flip ? c : b), ...(flip ? b : c));
    col.push(...ca, ...(flip ? cc : cb), ...(flip ? cb : cc));
  };
  const rgb = (/** @type {number} */ hex) => { _c.setHex(hex); return [_c.r, _c.g, _c.b]; };
  for (const b of plan) {
    const mid = rgb(SAGE[b.pale]), rim = rgb(RIM), rimMix = [0, 1, 2].map((i) => (rim[i] + mid[i]) / 2);
    const n = b.n, m = b.ring.length, q = b.inner.length;
    // the rim ring to the inner ring: a band whose outer edge is the darker, greyer sage that fades into the rock
    for (let i = 0; i < m; i++) {
      const j = (i + 1) % m, ia = Math.floor((i * q) / m), ib = Math.floor((j * q) / m) % q;
      put(b.ring[i], b.ring[j], b.inner[ia], n, rimMix, rimMix, mid);
      if (ia !== ib || j === 0) put(b.ring[j], b.inner[ib], b.inner[ia], n, rimMix, mid, mid);
    }
    for (let i = 0; i < q; i++) put(b.c, b.inner[i], b.inner[(i + 1) % q], n, rgb(SAGE[(b.pale + 1) % SAGE.length]), mid, mid);
    for (const ring of b.rust) { // each rust blot fans from its own middle, a deeper orange at the heart
      const r = rgb(RUST), d = rgb(RUST_DEEP), k = ring.length, mid2 = [0, 1, 2].map((a) => ring.reduce((s, p) => s + p[a], 0) / k);
      for (let i = 0; i < k; i++) put(mid2, ring[i], ring[(i + 1) % k], n, d, r, r);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.name = 'granite:lichen';
  m.castShadow = false;
  m.receiveShadow = true;
  m.matrixAutoUpdate = false;
  return m;
}

/** The lichen for a walk: `tier` is the walk's quality tier (LOW = half, LITE or bare = none). Add `.mesh` to a group; `dispose()` frees it. */
export function createLichen(/** @type {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} */ tier) {
  const lite = !!tier && (tier.bare === true || (tier.rung ?? 0) >= 7);
  const low = !!tier && (tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3);
  const plan = lite ? [] : lichenPlan().filter((_, i) => !low || i % 2 === 0);
  const mesh = lichenMesh(plan);
  return { mesh, count: plan.length, dispose() { mesh?.geometry.dispose(); /** @type {import('three').Material} */ (mesh?.material)?.dispose(); } };
}
