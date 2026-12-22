import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { Tris, lin, scale3, lerp3, smoothstep, bothSidesLit } from './dressing.js';
import { segDist } from '../segdist.js';
import { makeFern } from './natureplantflora.js';
import { tierName } from './natureplantbase.js';

// The Woods' nature corners (HQ brief 2026-12-22): three small scenes of an oak wood, close beside the first path, each ONE composed group a child can name.
//   * a big fallen oak log, moss painted into its bark, a peeled patch, bracket fungi on the path side, ferns at its ends, acorns;
//   * a mossy stump with a snail on its rim, a few toadstools, and acorns in the litter at its foot;
//   * a small rotten log with sulphur brackets and a fern.
// All of it is ONE merged vertex-coloured mesh (one draw call) plus the plant kit's ferns (one instanced draw). No collider, no light, no Math.random: every place comes
// from hash01 of the anchor, and the same seed gives the same result. LOW draws about half; LITE draws none. Nothing moves, so reduced motion is the same picture.

/** @typedef {{ kind: 'log' | 'stump' | 'rotlog', side: number, x: number, z: number, yaw: number, len: number, rad: number, salt: number }} Corner */
/** @typedef {number[]} V */

const BARK = [0x3c2c1e, 0x75583a, 0x57402c].map(lin);
const MOSS = [0x56802c, 0x7ca238, 0x44702a].map(lin);
const PALE = lin(0xc9ab7a), PALE_DK = lin(0x8a6c46), ROT = lin(0x3a2a1c);
const ACORN = lin(0x9a6a34), CUP = lin(0x5c4630);
const SHELF_UNDER = lin(0xc8a050);
const SULPHUR = lin(0xb4540f), SULPHUR_EDGE = lin(0xd8962a);
const SHELL = [lin(0xc79a4a), lin(0x8a5f2a)], SLUG = lin(0xb7a98e);
const CAP = lin(0xc98a5a), STEM = lin(0xece4d2);

// The first path of the arrival and its next leg, and where on it each corner stands (arc length d from its start, the side, and the offset from its centreline).
const ANCHORS = /** @type {const} */ ([
  { kind: 'log', seg: 0, d: 10, side: 1, off: 2.3, len: 3.8, rad: 0.45 },
  { kind: 'stump', seg: 0, d: 12, side: -1, off: 2.5, len: 0.65, rad: 0.55 },
  { kind: 'rotlog', seg: 1, d: 5.5, side: 1, off: 2.6, len: 1.7, rad: 0.2 },
]);

/** Smooth value noise on the integer lattice. @param {number} x @param {number} y @param {number} salt */
function vn(x, y, salt) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), w = fy * fy * (3 - 2 * fy);
  const a = hash01(ix, iy, salt), b = hash01(ix + 1, iy, salt), c = hash01(ix, iy + 1, salt), d = hash01(ix + 1, iy + 1, salt);
  return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
}

/**
 * Where the corners go: each anchor is tried at a few seeded nudges and kept at the first spot `ok` accepts (off paths, water, spots of play, trunks). A corner with no room is left out.
 * @param {{ paths: readonly (readonly number[])[], ok: (x: number, z: number) => boolean, trees: readonly { x: number, z: number, scale: number }[] }} o
 * @returns {Corner[]}
 */
export function cornerSites({ paths, ok, trees }) {
  /** @type {Corner[]} */ const out = [];
  for (const [k, a] of ANCHORS.entries()) {
    const [x1, z1, x2, z2] = paths[a.seg], len = Math.hypot(x2 - x1, z2 - z1), ux = (x2 - x1) / len, uz = (z2 - z1) / len;
    for (let t = 0; t < 14; t++) {
      const d = a.d + (t ? (hash01(k, t, 301) - 0.5) * 5 : 0), off = a.off + (t ? (hash01(k, t, 302) - 0.3) * 0.7 : 0);
      const x = Math.round((x1 + ux * d - uz * a.side * off) * 100) / 100, z = Math.round((z1 + uz * d + ux * a.side * off) * 100) / 100;
      const reach = a.len / 2 + 0.7, yaw = Math.atan2(uz, ux);
      const cells = a.kind === 'stump' ? [[0, 0]] : [[-reach, 0], [0, 0], [reach, 0]];
      const pts = cells.map(([s, q]) => [x + ux * s - uz * q, z + uz * s + ux * q]);
      if (!pts.every(([px, pz]) => ok(px, pz) && paths.every((p) => segDist(px, pz, p[0], p[1], p[2], p[3]) > 2.0))) continue;
      if (trees.some((tr) => pts.some(([px, pz]) => Math.hypot(tr.x - px, tr.z - pz) < 0.5 * tr.scale + 1.1))) continue;
      out.push({ kind: a.kind, side: a.side, x, z, yaw: a.kind === 'stump' ? hash01(k, 0, 303) * 6.28 : yaw, len: a.len, rad: a.rad, salt: 310 + k * 17 });
      break;
    }
  }
  return out;
}

/** Where the plant kit's ferns stand: at the ends of the logs and a foot of the stump (never in the way of the cat's path). @param {Corner[]} sites */
export function cornerFerns(sites) {
  /** @type {{ x: number, z: number, scale: number }[]} */ const out = [];
  for (const c of sites) {
    const cx = Math.cos(c.yaw), sz = Math.sin(c.yaw);
    if (c.kind === 'stump') out.push({ x: c.x - cx * 0.5 + sz * 0.45, z: c.z - sz * 0.5 - cx * 0.45, scale: 1 });
    else if (c.kind === 'log') for (const e of [-1, 1]) out.push({ x: c.x + cx * (c.len / 2 + 0.28) * e - sz * 0.3 * e, z: c.z + sz * (c.len / 2 + 0.28) * e + cx * 0.3 * e, scale: 1 });
  }
  return out;
}

/** Frame: local x along the axis (yaw), local y up, local z across. @param {number} ox @param {number} oz @param {number} yaw */
const frame = (ox, oz, yaw) => {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return { p: (/** @type {V} */ v) => [ox + v[0] * c - v[2] * s, v[1], oz + v[0] * s + v[2] * c], n: (/** @type {V} */ v) => [v[0] * c - v[2] * s, v[1], v[0] * s + v[2] * c] };
};

/** @typedef {ReturnType<typeof frame>} Frame */

/**
 * A lathe-like grid surface, smooth-shaded: f(i, j) gives the point and an inside reference (to turn the normal outward), col the colour from the local normal and point.
 * @param {Tris} t @param {Frame} F @param {number} nu @param {number} nv @param {boolean} wrap
 * @param {(i: number, j: number) => { p: V, c: V }} f @param {(i: number, j: number, n: V, p: V) => V} col @param {V} [fixed] a normal to use everywhere (flat caps)
 */
function grid(t, F, nu, nv, wrap, f, col, fixed) {
  const w = wrap ? nu : nu + 1;
  const G = Array.from({ length: w }, (_, i) => Array.from({ length: nv + 1 }, (_, j) => f(i, j)));
  const at = (/** @type {number} */ i, /** @type {number} */ j) => G[wrap ? (i + w) % w : Math.max(0, Math.min(w - 1, i))][Math.max(0, Math.min(nv, j))];
  const N = G.map((row, i) => row.map((g, j) => {
    const a = at(i + 1, j).p, b = at(i - 1, j).p, c = at(i, j + 1).p, d = at(i, j - 1).p;
    const u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    n = [n[0] / l, n[1] / l, n[2] / l];
    if (fixed) return fixed;
    if (n[0] * (g.p[0] - g.c[0]) + n[1] * (g.p[1] - g.c[1]) + n[2] * (g.p[2] - g.c[2]) < 0) n = [-n[0], -n[1], -n[2]];
    return n;
  }));
  const C = G.map((row, i) => row.map((g, j) => col(i, j, N[i][j], g.p)));
  const vert = (/** @type {number} */ i, /** @type {number} */ j) => { const q = at(i, j); const ii = wrap ? (i + w) % w : Math.min(i, w - 1); t.v(...F.p(q.p), F.n(N[ii][Math.min(j, nv)]), C[ii][Math.min(j, nv)]); };
  for (let i = 0; i < (wrap ? nu : nu); i++) {
    for (let j = 0; j < nv; j++) {
      vert(i, j); vert(i + 1, j); vert(i + 1, j + 1);
      vert(i, j); vert(i + 1, j + 1); vert(i, j + 1);
    }
  }
}

/** A round end of a log or the top of a stump: pale rings round a darker pith. @param {Tris} t @param {Frame} F @param {number} nu @param {(r: number, a: number) => V} at @param {V} out */
function cap(t, F, nu, at, out) {
  const rings = [0, 0.6, 1];
  grid(t, F, nu, 2, true, (i, j) => { const p = at(rings[j], (i / nu) * Math.PI * 2); return { p, c: [p[0] - out[0], p[1] - out[1], p[2] - out[2]] }; },
    (i, j) => scale3(lerp3(PALE_DK, PALE, [0.1, 0.95, 0.35][j]), 0.92 + 0.12 * hash01(i, j, 321)), out);
}

/** @param {number} k a count @param {number} e how much detail (1 or 0.6) */
const dt = (k, e) => Math.max(5, Math.round(k * e));

/** A fallen log lying along local x, a little sunk. @param {Tris} t @param {Corner} c @param {number} e */
function drawLog(t, c, e) {
  const R = c.rad, L = c.len, salt = c.salt, rot = c.kind === 'rotlog';
  const F = frame(c.x, c.z, c.yaw), nu = dt(rot ? 14 : 24, e), nv = dt(rot ? 6 : 9, e), y0 = R * 0.86;
  const sg = -c.side; // local +z points away from the path when side is +1: the path side is -z
  const peel = sg * (hash01(c.x, c.z, salt + 1) * 0.5 + 1.2); // the peeled patch faces the path
  const peelAt = (/** @type {number} */ s, /** @type {number} */ th) => rot ? 0 : smoothstep(0.32, 0.62, smoothstep(0.38, 0.1, Math.abs(Math.atan2(Math.sin(th - peel), Math.cos(th - peel)))) * smoothstep(0.2, 0.3, s) * smoothstep(0.62, 0.5, s) * (0.55 + 0.9 * vn(s * L * 7, th * 5, salt + 9)));
  const R_at = (/** @type {number} */ s, /** @type {number} */ th) => {
    const ridge = Math.abs(Math.sin(th * (rot ? 4 : 9) + 2 * vn(s * L * 1.6, th, salt))) - 0.5;
    const patch = peelAt(s, th);
    return R * (1 + 0.075 * ridge + 0.04 * (vn(s * L * 0.9, th * 1.3, salt + 2) - 0.5) - 0.07 * patch) * (1 - 0.1 * s);
  };
  const pt = (/** @type {number} */ s, /** @type {number} */ th) => {
    const r = R_at(s, th);
    let y = y0 + Math.cos(th) * r, z = Math.sin(th) * r;
    if (s > 0.9) y -= smoothstep(0.9, 1, s) * Math.max(0, Math.cos(th)) * R * 0.45 * (0.5 + hash01(Math.round(th * 4), 0, salt + 3)); // the broken end
    return /** @type {V} */ ([(s - 0.5) * L, y, z]);
  };
  grid(t, F, nu, nv, true,
    (i, j) => { const s = j / nv, th = (i / nu) * Math.PI * 2; return { p: pt(s, th), c: [(s - 0.5) * L, y0, 0] }; },
    (i, j, n, p) => {
      const s = j / nv, th = (i / nu) * Math.PI * 2;
      const furrow = Math.abs(Math.sin(th * (rot ? 4 : 9) + 2 * vn(s * L * 1.6, th, salt)));
      let col = lerp3(BARK[0], BARK[1], 0.02 + 0.98 * furrow * furrow * furrow);
      col = lerp3(col, BARK[2], vn(s * L * 2.5, th * 2, salt + 4));
      const patch = peelAt(s, th);
      col = lerp3(col, lerp3(PALE_DK, PALE, 0.4 + 0.6 * vn(s * L * 6, th * 5, salt + 5)), patch * 0.9);
      const moss = smoothstep(0.5, 0.78, (n[1] * 0.5 + 0.5) * 0.7 + (vn(s * L * 1.3, th * 1.1, salt + 6) - 0.5) * 1.5 + (j <= 1 || j >= nv - 1 ? 0.1 : 0) + 0.5 * smoothstep(0.4, 0.05, p[1])) * (1 - patch);
      col = lerp3(col, lerp3(MOSS[0], MOSS[1], vn(s * L * 5, th * 4, salt + 7)), moss);
      const ground = 0.78 + 0.22 * smoothstep(0.02, 0.3 * R + 0.1, p[1]);
      return scale3(col, ground * (0.93 + 0.14 * hash01(i, j, salt + 8)));
    });
  for (const s of [0, 1]) {
    cap(t, F, nu, (r, a) => { const q = pt(s, a); return [q[0] + (s ? 1 : -1) * 0.005, y0 + (q[1] - y0) * r, q[2] * r]; }, [s ? 1 : -1, 0, 0]);
  }
  if (rot) { shelves(t, F, [[-0.15, 0.95], [0.45, 1.2]].map(([x, a]) => ({ x: x * L * 0.5, a: a * sg, r: 0.075 })), y0, R, SULPHUR, SULPHUR_EDGE, salt); return; }
  // bracket fungi on the path side: three tiers up the side, and a second small cluster
  shelves(t, F, [{ x: -0.55, a: 1.5, r: 0.34 }, { x: -0.5, a: 0.95, r: 0.26 }, { x: -0.25, a: 1.8, r: 0.19 }, { x: 0.6, a: 1.45, r: 0.3 }, { x: 0.66, a: 0.95, r: 0.22 }, { x: 0.38, a: 1.7, r: 0.16 }].map((s) => ({ ...s, x: s.x * L * 0.5, a: s.a * sg })), y0, R, SULPHUR, SULPHUR_EDGE, salt);
  acorns(t, F, [[-L / 2 - 0.35, 0.5], [-L / 2 - 0.5, 0.35], [L / 2 + 0.4, -0.4], [0.3, 0.62]], salt);
}

/**
 * Half-disc bracket fungi stuck to the side of a log: `a` is the angle round the axis (0 up, 1.57 the side facing local +z, the path side), x the place along it.
 * @param {Tris} t @param {Frame} F @param {{ x: number, a: number, r: number }[]} list @param {number} y0 @param {number} R @param {V} top @param {V} edge @param {number} salt
 */
function shelves(t, F, list, y0, R, top, edge, salt) {
  for (const s of list) {
    const th = s.a, rr = R * 0.97, n = 5;
    const base = [s.x, y0 + Math.cos(th) * rr, Math.sin(th) * rr * 1.0], d = [0, Math.cos(th) * 0.35 + Math.cos(th) * 0 + 0, Math.sin(th)];
    const dl = Math.hypot(d[1], d[2]), dy = d[1] / dl, dz = d[2] / dl;
    const sh = (/** @type {number} */ q) => /** @type {V} */ ([base[0] + Math.sin(q) * s.r * 1.15, base[1] + dy * Math.cos(q) * s.r + s.r * (-0.2 * Math.cos(q) - 0.05 * Math.abs(Math.sin(q))), base[2] + dz * Math.cos(q) * s.r]);
    const apex = /** @type {V} */ ([base[0], base[1] - dy * 0.01, base[2] - dz * 0.01]);
    const lo = /** @type {V} */ ([apex[0], apex[1] - 0.2 * s.r, apex[2]]);
    const nUp = F.n([0, 0.55, 0.8 * dz]), nDn = F.n([0, 0.3, dz]);
    // the top: a deep orange middle, a yellow margin only on the outer fifth; the underside a pale pore surface
    const mid = (/** @type {number} */ q) => { const p = sh(q); return /** @type {V} */ ([apex[0] + (p[0] - apex[0]) * 0.8, apex[1] + (p[1] - apex[1]) * 0.8 + 0.01 * s.r / 0.1, apex[2] + (p[2] - apex[2]) * 0.8]); };
    const deep = scale3(top, 0.85);
    for (let i = 0; i < n; i++) {
      const q0 = -1.45 + (i / n) * 2.9, q1 = -1.45 + ((i + 1) / n) * 2.9, p0 = sh(q0), p1 = sh(q1), m0 = mid(q0), m1 = mid(q1);
      t.v(...F.p(apex), nUp, scale3(top, 0.6)); t.v(...F.p(m0), nUp, deep); t.v(...F.p(m1), nUp, deep);
      for (const [a, b, c] of [[m0, p0, p1], [m0, p1, m1]]) { t.v(...F.p(a), nUp, deep); t.v(...F.p(b), nUp, edge); t.v(...F.p(c), nUp, edge); }
      t.v(...F.p(lo), nDn, SHELF_UNDER); t.v(...F.p(p1), nDn, SHELF_UNDER); t.v(...F.p(p0), nDn, SHELF_UNDER);
    }
  }
}

/** Small acorns lying on the litter beside a thing: [x, z] in the local frame. @param {Tris} t @param {Frame} F @param {number[][]} list @param {number} salt */
function acorns(t, F, list, salt) {
  for (const [k, [x, z]] of list.entries()) {
    const a = hash01(k, x, salt + 11) * 6.28, tilt = 0.9 + 0.5 * hash01(k, z, salt + 12);
    const ax = [Math.cos(a) * Math.cos(tilt), Math.sin(tilt) * 0.3, Math.sin(a) * Math.cos(tilt)], len = 0.034, rr = 0.014;
    const at = (/** @type {number} */ u, /** @type {number} */ ang) => { const rad = rr * Math.sin(Math.PI * (0.12 + 0.88 * u)) ** 0.7 * (u > 0.85 ? 1 - (u - 0.85) * 4 : 1); const px = Math.cos(ang) * rad, pz = Math.sin(ang) * rad; return /** @type {V} */ ([x + ax[0] * len * u + px * -ax[2] * 0 + px, 0.012 + ax[1] * len * u + pz * 0.9, z + ax[2] * len * u + pz]); };
    grid(t, F, 5, 3, true, (i, j) => ({ p: at(j / 3, (i / 5) * 6.28), c: at(j / 3, 0).map((v, q) => v - (q === 0 ? Math.cos((i / 5) * 6.28) * 0.01 : 0)) }), (i, j) => (j <= 1 ? scale3(CUP, 0.95) : scale3(ACORN, 0.9 + 0.2 * hash01(i, k, salt + 13))));
  }
}

/** A mossy oak stump with a snail on its rim, toadstools and acorns at its foot. @param {Tris} t @param {Corner} c @param {number} e */
function drawStump(t, c, e) {
  const R = c.rad, H = c.len, salt = c.salt, F = frame(c.x, c.z, c.yaw), nu = dt(18, e), nv = dt(5, e);
  const top = (/** @type {number} */ th) => H * (0.82 + 0.34 * vn(th * 1.2, 0, salt + 1));
  const rad = (/** @type {number} */ h, /** @type {number} */ th) => R * (1 + 0.55 * Math.exp(-h / 0.11) * (0.35 + 0.65 * Math.cos(th * 3 + salt) ** 2)) * (1 + 0.05 * (vn(th * 2, h * 4, salt + 2) - 0.5));
  const pt = (/** @type {number} */ s, /** @type {number} */ th) => { const h = s * top(th); const r = rad(h, th); return /** @type {V} */ ([Math.cos(th) * r, h - 0.05, Math.sin(th) * r]); };
  grid(t, F, nu, nv, true, (i, j) => ({ p: pt(j / nv, (i / nu) * 6.283), c: [0, j / nv * H, 0] }), (i, j, n, p) => {
    const th = (i / nu) * 6.283, hh = (p[1] + 0.05) / H;
    let col = lerp3(BARK[0], BARK[1], 0.3 + 0.7 * Math.abs(Math.sin(th * 6 + 3 * vn(th, hh * 3, salt + 3))));
    const moss = smoothstep(0.4, 0.75, (n[1] * 0.5 + 0.5) * 0.55 + (vn(th * 2.2, hh * 3, salt + 4) - 0.5) * 1.1 + 0.45 * smoothstep(0.55, 1, hh) - 0.1);
    col = lerp3(col, lerp3(MOSS[0], MOSS[1], vn(th * 3, hh * 5, salt + 5)), moss);
    return scale3(col, (0.78 + 0.22 * smoothstep(0, 0.2, hh)) * (0.93 + 0.14 * hash01(i, j, salt + 6)));
  });
  // the top: pale wood, a dark rotten pith, a mossy rim
  grid(t, F, nu, 3, true, (i, j) => { const th = (i / nu) * 6.283, r = [1, 0.7, 0.3, 0][j]; const q = pt(1, th); const y = q[1] * r + (H - 0.05) * (1 - r) - (1 - r) * 0.05; return { p: [q[0] * r, y, q[2] * r], c: [q[0] * r, y - 1, q[2] * r] }; },
    (i, j) => scale3(j === 0 ? lerp3(MOSS[0], MOSS[1], 0.5) : j === 1 ? lerp3(PALE, PALE_DK, 0.3) : j === 2 ? PALE_DK : ROT, 0.95 + 0.1 * hash01(i, j, salt + 7)), [0, 1, 0]);
  const rim = pt(1, 0.7);
  const k = 1.7, sx = rim[0] * 0.62, sz = rim[2] * 0.62, sy = rim[1] * 0.62 + (H - 0.05) * 0.38 - 0.38 * 0.05; // on the cap's surface; drawn 1.7 times its plan size round its own spot: a hand-sized garden snail
  snail(t, { p: (/** @type {V} */ v) => F.p([sx + (v[0] - sx) * k, sy + (v[1] - sy) * k, sz + (v[2] - sz) * k]), n: F.n }, sx, sy, sz, salt);
  for (const [k, a, rr, h] of [[0, 3.3, 1.05, 0.07], [1, 3.8, 1.0, 0.05], [2, 3.55, 1.12, 0.04]]) toadstool(t, F, Math.cos(a) * R * rr, Math.sin(a) * R * rr, h, k);
  acorns(t, F, [[0.75, 0.2], [0.82, -0.05], [0.7, -0.3], [0.5, 0.75]], salt);
}

/** A little toadstool: a rounded cap on a stem. @param {Tris} t @param {Frame} F @param {number} x @param {number} z @param {number} h @param {number} k */
function toadstool(t, F, x, z, h, k) {
  const r = h * 0.75, n = 6;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * 6.283, a1 = ((i + 1) / n) * 6.283;
    const tp = /** @type {V} */ ([x, h * 1.7, z]), b0 = /** @type {V} */ ([x + Math.cos(a0) * r, h * 1.1, z + Math.sin(a0) * r]), b1 = /** @type {V} */ ([x + Math.cos(a1) * r, h * 1.1, z + Math.sin(a1) * r]);
    t.v(...F.p(tp), F.n([0, 1, 0]), scale3(CAP, 1 - 0.1 * k)); t.v(...F.p(b0), F.n([Math.cos(a0), 0.3, Math.sin(a0)]), CAP); t.v(...F.p(b1), F.n([Math.cos(a1), 0.3, Math.sin(a1)]), CAP);
    t.v(...F.p([x, h * 1.0, z]), F.n([0, -1, 0]), STEM); t.v(...F.p(b1), F.n([0, -1, 0]), STEM); t.v(...F.p(b0), F.n([0, -1, 0]), STEM);
    const s0 = /** @type {V} */ ([x + Math.cos(a0) * h * 0.14, 0, z + Math.sin(a0) * h * 0.14]), s1 = /** @type {V} */ ([x + Math.cos(a1) * h * 0.14, 0, z + Math.sin(a1) * h * 0.14]);
    if (i % 2 === 0) { t.v(...F.p(s0), F.n([Math.cos(a0), 0, Math.sin(a0)]), STEM); t.v(...F.p(s1), F.n([Math.cos(a1), 0, Math.sin(a1)]), STEM); t.v(...F.p([x, h * 1.05, z]), F.n([Math.cos(a0), 0, Math.sin(a0)]), STEM); }
  }
}

/** A garden snail on a surface: a spiral-banded shell on a pale body with two eye stalks. @param {Tris} t @param {Frame} F @param {number} x @param {number} y @param {number} z @param {number} salt */
function snail(t, F, x, y, z, salt) {
  const a = hash01(x, z, salt + 20) * 6.283, dx = Math.cos(a), dz = Math.sin(a);
  const body = (/** @type {number} */ u, /** @type {number} */ ang) => { const rad = 0.011 * Math.sin(Math.PI * (0.1 + 0.8 * u)) ** 0.6; return /** @type {V} */ ([x + dx * (u - 0.5) * 0.075 - dz * Math.cos(ang) * rad, y + 0.004 + Math.sin(ang) * rad * 0.8 + (u > 0.8 ? (u - 0.8) * 0.05 : 0), z + dz * (u - 0.5) * 0.075 + dx * Math.cos(ang) * rad]); };
  grid(t, F, 6, 3, true, (i, j) => ({ p: body(j / 3, (i / 6) * 6.283), c: body(j / 3, 0).map((v, q) => (q === 1 ? v - 0.01 : v)) }), () => SLUG);
  const cx = x - dx * 0.01, cz = z - dz * 0.01, R = 0.021;
  grid(t, F, 8, 4, true,
    (i, j) => { const ph = (j / 4) * Math.PI, th = (i / 8) * 6.283, r = R * Math.sin(ph) * (1 + 0.1 * Math.sin(th * 2)); return { p: [cx + Math.cos(th) * r * dz * 0.0 + dz * Math.sin(th) * r * 0.75 + dx * Math.cos(th) * r * 0.4, y + 0.016 + R * Math.cos(ph) * 0.95 + 0.004, cz - dx * Math.sin(th) * r * 0.75 + dz * Math.cos(th) * r * 0.4], c: [cx, y + 0.02, cz] }; },
    (i, j) => scale3(SHELL[(i + j) % 2], 1));
  for (const sd of [-1, 1]) { const bx = x + dx * 0.036 - dz * sd * 0.004, bz = z + dz * 0.036 + dx * sd * 0.004; t.v(bx - dz * 0.002, y + 0.008, bz + dx * 0.002, [0, 1, 0], SLUG); t.v(bx + dz * 0.002, y + 0.008, bz - dx * 0.002, [0, 1, 0], SLUG); t.v(bx + dx * 0.005, y + 0.03, bz + dz * 0.005, [0, 1, 0], SLUG); }
}

/**
 * The merged geometry of the corners (one mesh). `detail` is 1 for HIGH and 0.6 for LOW (about half the triangles; the rotten log and the acorns are left off on LOW).
 * @param {Corner[]} sites @param {number} detail
 */
export function cornersGeometry(sites, detail) {
  const t = new Tris();
  for (const c of sites) {
    if (c.kind === 'stump') drawStump(t, c, detail);
    else if (c.kind === 'log' || detail >= 1) drawLog(t, c, detail);
  }
  return t.geometry();
}

/**
 * Adds the corners to a scene: one vertex-coloured mesh and the kit's ferns (one instanced draw). LITE adds nothing.
 * @param {import('three').Scene} scene
 * @param {{ paths: readonly (readonly number[])[], ok: (x: number, z: number) => boolean, trees: readonly { x: number, z: number, scale: number }[], quality?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean }} o
 */
export function addWoodsCorners(scene, { paths, ok, trees, quality, reducedMotion = false }) {
  const tier = tierName(quality), sites = cornerSites({ paths, ok, trees });
  if (tier === 'lite' || !sites.length) return { sites, mesh: null, ferns: null };
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  bothSidesLit(material);
  const mesh = new THREE.Mesh(cornersGeometry(sites, tier === 'high' ? 1 : 0.6), material);
  mesh.name = 'woodsCorners';
  mesh.userData.sites = sites; // where each corner stands (the tests read it)
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.userData.noCast = true;
  scene.add(mesh);
  const ferns = makeFern({ placements: cornerFerns(sites), frond: 0x4a8a3c, seed: 31, tier: quality, reducedMotion });
  ferns.object.name = 'woodsCornerFerns';
  scene.add(ferns.object);
  return { sites, mesh, ferns };
}
