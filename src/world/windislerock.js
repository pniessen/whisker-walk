// GULL CRATER ISLE: ROCK AND BARK (a beauty pass on the texture of what stands there). Look only: ONE merged vertex-coloured mesh (one draw), no collider, no light, no words, no random draw
// (hash01 of the place), nothing moves, so reduced motion shows the same frame. It dresses the biggest things in the view and changes their outline, not just their colour:
//  - the crater's rim: the flat green panels get ONE continuous skin of layered volcanic rock from the foot to the turf (dark basalt below, brown tuff, rusty scoria on top) whose hard layers jut and step back,
//    a lip of turf overhanging its top, shading that darkens toward each foot, moss on the faces that look north (the shaded side), orange lichen and white gull droppings on the ledges (a seabird island: Xanthoria lichen and guano are what a real
//    gull rock carries); the lake side gets the same, so no side is plain;
//  - the boat hut: overlapping weatherboards and roof courses that poke out at their lower edge, a stone plinth, corner posts, a door frame and doorstep, a window sill and lintel;
//  - the little trees: bark ridges up each trunk and three roots spreading at the foot.
// Part of the lazy stage (windislestageb.js wraps the life slot with addRockBark); nothing here runs at start-up. LOW keeps the outer faces, the hut courses and the roof, LITE (bare, rung 7+) none.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as P from './windisleplan.js';
import { hash01 } from './hashmath.js';
/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {[number, number, number]} V3 */

const STRATA = [0x4a4745, 0x75695b, 0x84675a]; // basalt, tuff, scoria (bottom to top)
const MOSS = 0x587a40, LICHEN = 0xc08a2c, GUANO = 0xe6e3d8, LEDGE = 0xa49c8c;
const _c = new THREE.Color(), _d = new THREE.Color();

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function rockBarkLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** A growing list of triangles with a colour at every corner; `quad` turns itself to face the `up` hint so every piece is lit from the outside. */
function soup() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  const tri = (/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {number[]} */ ca, /** @type {number[]} */ cb, /** @type {number[]} */ cc, /** @type {V3} */ out) => {
    const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const flip = nx * out[0] + ny * out[1] + nz * out[2] < 0;
    const t = flip ? [a, c, b] : [a, b, c], k = flip ? [ca, cc, cb] : [ca, cb, cc];
    for (let i = 0; i < 3; i++) { pos.push(...t[i]); col.push(...k[i]); }
  };
  return {
    tri,
    quad(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {V3} */ d, /** @type {number[]} */ ca, /** @type {number[]} */ cb, /** @type {number[]} */ cc, /** @type {number[]} */ cd, /** @type {V3} */ out) {
      tri(a, b, c, ca, cb, cc, out); tri(a, c, d, ca, cc, cd, out);
    },
    get count() { return pos.length / 9; },
    done() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
      g.computeVertexNormals();
      return g;
    },
  };
}
/** @typedef {ReturnType<typeof soup>} Soup */

/** A colour as [r, g, b]: `hex`, scaled in lightness by `k`, pulled toward `toward` by `mix`. */
const rgb = (/** @type {number} */ hex, k = 1, toward = 0, mix = 0) => {
  _c.setHex(hex);
  if (mix) _c.lerp(_d.setHex(toward), mix);
  return [Math.min(1, _c.r * k), Math.min(1, _c.g * k), Math.min(1, _c.b * k)];
};

/** The rows of a rim face, bottom to top: height, how far it stands out of the wall, which stratum it belongs to (0 basalt, 1 tuff, 2 scoria), a darkness, and whether it is a hard layer's ledge (it juts, then steps back in just above). */
const ROWS = [
  { y: -0.04, off: 0.06, s: 0, k: 0.6 }, { y: 0.55, off: 0.12, s: 0, k: 0.82 }, { y: 0.98, off: 0.2, s: 0, k: 1, ledge: 1 }, { y: 1.08, off: 0.07, s: 1, k: 0.8, ledge: 2 },
  { y: 1.55, off: 0.13, s: 1, k: 0.96 }, { y: 1.98, off: 0.21, s: 1, k: 1.04, ledge: 1 }, { y: 2.08, off: 0.07, s: 2, k: 0.82, ledge: 2 }, { y: 2.5, off: 0.12, s: 2, k: 1 }, { y: 2.86, off: 0.1, s: 2, k: 0.66 },
];

/** One face of the crater's rim, in the chord's own frame (x outward across the wall, z along it, y up from the ground): ONE continuous skin from the foot to the turf (every row shares its vertices with the row below, and the two chords at a joint agree), strata in bands, hard layers that jut and step back, and a lip of turf that overhangs it. */
function rimFace(/** @type {Soup} */ s, /** @type {{ mx: number, mz: number, am: number, len: number, a0: number, a1: number }} */ c, /** @type {number} */ side) {
  const L = c.len * 1.04, H = 3;
  const shade = Math.max(0, -side * Math.sin(c.am)); // the face looks north when this is above 0: shaded, so mossy
  const surf = (/** @type {number} */ y) => 1.35 - (0.25 * y) / (H - 0.12); // the wall's own half-width at height y (windisle.js drawRim)
  const ang = (/** @type {number} */ i) => (i === 0 ? c.a0 : c.a1) * 10;
  /** @type {V3[][]} */ const pts = [];
  /** @type {number[][][]} */ const cols = [];
  ROWS.forEach((r, ri) => {
    const pair = ri === 3 || ri === 6 ? ri - 1 : ri; // the two rows of a ledge move together, so it keeps its thickness
    pts.push([]); cols.push([]);
    for (let i = 0; i < 2; i++) {
      const j = hash01(ang(i), pair, 61 + side), j2 = hash01(ang(i), pair, 62 + side), j3 = hash01(ang(i), ri, 65 + side);
      const y = ri === 0 ? r.y : r.y + (j2 - 0.5) * (ri === ROWS.length - 1 ? 0.06 : 0.14);
      pts[ri].push([side * (surf(y) + r.off + (j - 0.5) * 0.09), y, -L / 2 + L * i]);
      const base = STRATA[r.s], moss = Math.min(0.85, shade * (r.s === 0 ? 1.15 : r.s === 1 ? 0.5 : 0.18) * (0.45 + j3) * (1.2 - ri * 0.08));
      let col = rgb(base, r.k * (0.88 + j3 * 0.26), MOSS, moss);
      if (r.ledge) { const g = hash01(ang(i), r.s, 64 + side), pale = g > 0.8 ? rgb(GUANO, 0.9) : g > 0.5 ? rgb(LICHEN, 0.9, LEDGE, 0.3) : rgb(LEDGE, 0.8 + j3 * 0.2, MOSS, shade * 0.4); col = col.map((v, q) => v * 0.55 + pale[q] * 0.45); }
      else if (r.s === 2 && j3 > 0.7 && ri === 7) col = rgb(base, 1.05, LICHEN, 0.5);
      cols[ri].push(col);
    }
  });
  const out = /** @type {V3} */ ([side, 0.15, 0]);
  for (let r = 0; r + 1 < ROWS.length; r++) s.quad(pts[r][0], pts[r][1], pts[r + 1][1], pts[r + 1][0], cols[r][0], cols[r][1], cols[r + 1][1], cols[r + 1][0], out);
  // the turf: a lip of grass over the top row that hangs out past the rock and a little down its face, ragged along its lower edge
  const lo = [], hi = [], gl = [], gh = [];
  for (let i = 0; i < 2; i++) {
    const j = hash01(ang(i), 9, 66 + side), y0 = 2.62 + (j - 0.5) * 0.2;
    lo.push(/** @type {V3} */ ([side * (surf(y0) + 0.3 + j * 0.06), y0, -L / 2 + L * i]));
    hi.push(/** @type {V3} */ ([side * 1.05, 3.02, -L / 2 + L * i]));
    gl.push(rgb(0x5d8a42, 0.7 + j * 0.2, 0x3a2a1a, 0.18)); gh.push(rgb(0x86b060, 1 + j * 0.08));
  }
  s.quad(lo[0], lo[1], hi[1], hi[0], gl[0], gl[1], gh[1], gh[0], /** @type {V3} */ ([side, 0.9, 0]));
  return { pts, cols };
}

/** The end of a wall where a path comes through: the two faces' end rows joined across the wall by a rounded nose of the same rock (the middle of every row pushed out along the wall, most at mid height), and the turf rolled over its top, so no flat cut-off shows. `dir` is -1 at the chord's start, +1 at its end. */
function wallEnd(/** @type {Soup} */ s, /** @type {{ pts: V3[][], cols: number[][][] }} */ pos, /** @type {{ pts: V3[][], cols: number[][][] }} */ neg, /** @type {number} */ dir, /** @type {number} */ seed) {
  const i = dir < 0 ? 0 : 1, out = /** @type {V3} */ ([0, 0.1, dir]);
  /** @type {V3[][]} */ const ring = [];
  /** @type {number[][][]} */ const rc = [];
  for (let r = 0; r < ROWS.length; r++) {
    const a = neg.pts[r][i], b = pos.pts[r][i], y = (a[1] + b[1]) / 2, bulge = 0.3 * Math.sin((Math.PI * Math.min(y, 2.9)) / 3) * (0.8 + 0.4 * hash01(seed, r, 67));
    const c = pos.cols[r][i].map((v, q) => (v + neg.cols[r][i][q]) / 2 * 0.94);
    ring.push([a, /** @type {V3} */ ([(a[0] + b[0]) / 2, y, a[2] + dir * bulge]), b]);
    rc.push([neg.cols[r][i], c, pos.cols[r][i]]);
  }
  const z = pos.pts[0][i][2], gl = rgb(0x5d8a42, 0.8, 0x3a2a1a, 0.18), gh = rgb(0x86b060, 1.04);
  ring.push([[-1.05, 3.02, z], [0, 3.03, z], [1.05, 3.02, z]]);
  rc.push([gh, gh, gh]);
  const top = ROWS.length;
  for (let r = 0; r < top; r++) {
    for (let q = 0; q < 2; q++) s.quad(ring[r][q], ring[r][q + 1], ring[r + 1][q + 1], ring[r + 1][q], r + 1 === top ? gl : rc[r][q], r + 1 === top ? gl : rc[r][q + 1], rc[r + 1][q + 1], rc[r + 1][q], out);
  }
}

/** The crater's rim: a mantle of rock on both faces of every chord that stands (the same chords the ground's wall is made of). `inner` leaves the lake side out (LOW). */
function rimMantle(inner = true) {
  /** @type {THREE.BufferGeometry[]} */ const parts = [];
  const chords = P.rimChords(), N = P.RIM_CHORDS, at = new Set(chords.map((c) => Math.round((c.a0 / (Math.PI * 2)) * N)));
  for (const c of chords) {
    const am = (c.a0 + c.a1) / 2, len = Math.hypot(c.x1 - c.x0, c.z1 - c.z0) * 1.08;
    const mx = (c.x0 + c.x1) / 2, mz = (c.z0 + c.z1) / 2;
    const sub = soup(), k = Math.round((c.a0 / (Math.PI * 2)) * N), f = { mx, mz, am, len, a0: c.a0, a1: c.a1 };
    const pos = rimFace(sub, f, 1), neg = rimFace(inner ? sub : soup(), f, -1); // LOW leaves the lake side out (its rows still shape the ends)
    if (!at.has((k + N - 1) % N)) wallEnd(sub, pos, neg, -1, k);
    if (!at.has((k + 1) % N)) wallEnd(sub, pos, neg, 1, k + 0.5);
    const g = sub.done();
    g.rotateY(-am);
    g.translate(mx, 0, mz);
    parts.push(g);
  }
  return parts;
}

/** The hut's corners at the eaves (the roof is the stage's squashed four-sided cone, yawed a quarter turn): where its four faces really stand. */
function roofCorners() {
  const { x, z, w, d } = P.HUT, sx = (w / Math.SQRT2) * 1.18, sz = (d / Math.SQRT2) * 1.18, yaw = Math.PI / 4;
  return [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([px, pz]) => /** @type {V3} */ ([x + px * sx * Math.cos(yaw) + pz * sz * Math.sin(yaw), 2.1, z - px * sx * Math.sin(yaw) + pz * sz * Math.cos(yaw)]));
}

/** The boat hut: weatherboards, roof courses, plinth, corner posts, door frame and step, window sill and lintel. */
function hut(/** @type {Soup} */ s, /** @type {boolean} */ full) {
  const { x, z, w, d } = P.HUT, hw = w / 2, hd = d / 2, wallH = 2.1;
  const up = /** @type {V3} */ ([0, 1, 0]);
  // roof courses on the four faces: each a strip that stands a little off the face at its lower edge, so the courses overlap and cast a line of shade
  const C = roofCorners(), apex = /** @type {V3} */ ([x, 3.2, z]);
  for (let k = 0; k < 4; k++) {
    const A = C[k], B = C[(k + 1) % 4];
    const out = /** @type {V3} */ ([(A[0] + B[0]) / 2 - x, 0.5, (A[2] + B[2]) / 2 - z]);
    const mid = (/** @type {number} */ t) => /** @type {V3} */ ([0, 1, 2].map((i) => A[i] + (apex[i] - A[i]) * t));
    const midB = (/** @type {number} */ t) => /** @type {V3} */ ([0, 1, 2].map((i) => B[i] + (apex[i] - B[i]) * t));
    // the face normal, for the poke
    const e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [apex[0] - A[0], apex[1] - A[1], apex[2] - A[2]];
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const nl = Math.hypot(n[0], n[1], n[2]); n = n.map((v) => v / nl);
    if (n[0] * out[0] + n[2] * out[2] < 0) n = n.map((v) => -v);
    const COURSES = 7, last = 0.93;
    for (let j = 0; j < COURSES; j++) {
      const t0 = (j / COURSES) * last, t1 = ((j + 1) / COURSES) * last, kk = hash01(x + k, z + j, 71);
      const tone = 0.82 + kk * 0.3, stain = j < 2 ? 0.88 : 1;
      const lo = rgb(0x4d6f86, tone * 0.62 * stain, 0xd8d4c4, 0.06 + kk * 0.1), hi = rgb(0x4d6f86, tone * 1.05 * stain, 0xd8d4c4, 0.12 + kk * 0.1);
      const p = (/** @type {V3} */ v, /** @type {number} */ o) => /** @type {V3} */ ([v[0] + n[0] * o, v[1] + n[1] * o, v[2] + n[2] * o]);
      const a0 = p(mid(t0), 0.07), b0 = p(midB(t0), 0.07), b1 = p(midB(t1), 0.012), a1 = p(mid(t1), 0.012);
      s.quad(a0, b0, b1, a1, lo, lo, hi, hi, [n[0], n[1], n[2]]);
    }
  }
  // weatherboards: every wall in courses from the plinth's top up to the eaves
  const walls = /** @type {[V3, V3, V3][]} */ ([ // [origin on the wall's left, along, outward]
    [[x - hw, 0, z + hd], [1, 0, 0], [0, 0, 1]], [[x + hw, 0, z + hd], [0, 0, -1], [1, 0, 0]], [[x + hw, 0, z - hd], [-1, 0, 0], [0, 0, -1]], [[x - hw, 0, z - hd], [0, 0, 1], [-1, 0, 0]],
  ]);
  const len = [w, d, w, d];
  walls.forEach(([o, al, ou], wi) => {
    const N = 8, y0 = 0.4, hgt = (wallH - y0) / N;
    for (let j = 0; j < N; j++) {
      const kk = hash01(x + wi, z + j, 72), damp = Math.max(0, 1 - j / 4) * 0.5;
      const lo = rgb(0xc9b48a, 0.62 + kk * 0.12, 0x5c5a4c, damp * 0.6), hi = rgb(0xc9b48a, 0.98 + kk * 0.1, 0x6e6a58, damp * 0.35);
      const pt = (/** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ po) => /** @type {V3} */ ([o[0] + al[0] * u + ou[0] * po, y, o[2] + al[2] * u + ou[2] * po]);
      const y1 = y0 + j * hgt, y2 = y1 + hgt;
      s.quad(pt(0, y1, 0.05), pt(len[wi], y1, 0.05), pt(len[wi], y2, 0.008), pt(0, y2, 0.008), lo, lo, hi, hi, ou);
    }
    // the stone plinth: blocks along the foot, each a little different
    if (full) {
      const nb = Math.round(len[wi] / 0.66);
      for (let i = 0; i < nb; i++) {
        const u0 = (len[wi] * i) / nb, u1 = (len[wi] * (i + 1)) / nb, kk = hash01(x + wi * 3 + i, z, 73), h = 0.3 + kk * 0.14, po = 0.1 + kk * 0.04;
        const c = rgb(0x8a8279, 0.8 + kk * 0.4, MOSS, 0.12);
        const c2 = rgb(0x8a8279, 0.6 + kk * 0.3, 0x333333, 0.1);
        const tp = rgb(0x9a9284, 1.05 + kk * 0.2, LICHEN, kk > 0.7 ? 0.35 : 0);
        s.quad([o[0] + al[0] * u0 + ou[0] * po, 0, o[2] + al[2] * u0 + ou[2] * po], [o[0] + al[0] * u1 + ou[0] * po, 0, o[2] + al[2] * u1 + ou[2] * po], [o[0] + al[0] * u1 + ou[0] * po, h, o[2] + al[2] * u1 + ou[2] * po], [o[0] + al[0] * u0 + ou[0] * po, h, o[2] + al[2] * u0 + ou[2] * po], c2, c2, c, c, ou);
        s.quad([o[0] + al[0] * u0 + ou[0] * po, h, o[2] + al[2] * u0 + ou[2] * po], [o[0] + al[0] * u1 + ou[0] * po, h, o[2] + al[2] * u1 + ou[2] * po], [o[0] + al[0] * u1 + ou[0] * 0.04, h - 0.03, o[2] + al[2] * u1 + ou[2] * 0.04], [o[0] + al[0] * u0 + ou[0] * 0.04, h - 0.03, o[2] + al[2] * u0 + ou[2] * 0.04], tp, tp, tp, tp, up);
      }
    }
  });
  if (!full) return;
  // corner posts, a door frame and step on the cove side (+z), a sill and lintel under and over the west window
  const post = (/** @type {number} */ px, /** @type {number} */ pz, /** @type {number} */ sx, /** @type {number} */ sz) => {
    const c0 = rgb(0x6b4a2e, 0.8), c1 = rgb(0x6b4a2e, 1.1), r = 0.09;
    s.quad([px, 0, pz + sz * r], [px + sx * r, 0, pz + sz * r], [px + sx * r, wallH, pz + sz * r], [px, wallH, pz + sz * r], c0, c0, c1, c1, [0, 0, sz]);
    s.quad([px + sx * r, 0, pz], [px + sx * r, 0, pz + sz * r], [px + sx * r, wallH, pz + sz * r], [px + sx * r, wallH, pz], c0, c0, c1, c1, [sx, 0, 0]);
  };
  post(x - hw, z + hd, -1, 1); post(x + hw, z + hd, 1, 1); post(x + hw, z - hd, 1, -1); post(x - hw, z - hd, -1, -1);
  const box = (/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ cz, /** @type {number} */ bx, /** @type {number} */ by, /** @type {number} */ bz, /** @type {number} */ hex, /** @type {number} */ k, /** @type {V3} */ fwd) => {
    const lo = rgb(hex, 0.7 * k), hi = rgb(hex, 1.05 * k), x0 = cx - bx / 2, x1 = cx + bx / 2, y0 = cy - by / 2, y1 = cy + by / 2, z0 = cz - bz / 2, z1 = cz + bz / 2;
    if (fwd[2] > 0) s.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], lo, lo, hi, hi, [0, 0, 1]); else s.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], lo, lo, hi, hi, [-1, 0, 0]);
    s.quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], hi, hi, hi, hi, up);
    if (fwd[2] > 0) { s.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], lo, lo, hi, hi, [-1, 0, 0]); s.quad([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], lo, lo, hi, hi, [1, 0, 0]); } else s.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], lo, lo, hi, hi, [0, 0, -1]);
  };
  const dz = z + hd + 0.045;
  box(x - 0.55, 0.78, dz, 0.12, 1.56, 0.1, 0x6b4a2e, 1, [0, 0, 1]);
  box(x + 0.55, 0.78, dz, 0.12, 1.56, 0.1, 0x6b4a2e, 0.95, [0, 0, 1]);
  box(x, 1.6, dz, 1.3, 0.14, 0.1, 0x6b4a2e, 1.05, [0, 0, 1]);
  box(x, 0.06, z + hd + 0.2, 1.3, 0.12, 0.34, 0x8a8279, 1, [0, 0, 1]);
  box(x - hw - 0.04, 0.99, z, 0.1, 0.07, 1.0, 0x6b4a2e, 1, [-1, 0, 0]);
  box(x - hw - 0.04, 1.7, z, 0.1, 0.09, 1.0, 0x6b4a2e, 1, [-1, 0, 0]);
}

/** The little trees: three bark ridges up each trunk and three roots spreading at its foot (the trunk is the stage's tilted six-sided cylinder). */
function bark(/** @type {Soup} */ s) {
  for (const t of P.trees()) {
    const lean = 0.1 + hash01(t.x, t.z, 2) * 0.1, k = hash01(t.x, t.z, 74);
    const rot = (/** @type {number} */ lx, /** @type {number} */ ly, /** @type {number} */ lz) => /** @type {V3} */ ([t.x + lx * Math.cos(-lean) - ly * Math.sin(-lean), 0.85 * t.s + lx * Math.sin(-lean) + ly * Math.cos(-lean), t.z + lz]);
    for (let i = 0; i < 3; i++) { // a ridge: a strip up the trunk that flares at the foot and fades into the bark near the top (it follows the trunk, never sticks out)
      const a = k * 6 + (i * Math.PI * 2) / 3 + hash01(t.x, i, 75) * 0.6, ca = Math.cos(a), sa = Math.sin(a);
      const dark = rgb(0x3f2b1b, 0.9 + hash01(t.z, i, 76) * 0.3), lit = rgb(0x7a5a3a, 1 + hash01(t.z, i, 77) * 0.2, MOSS, i === 0 ? 0.3 : 0), foot = rgb(0x2e2014, 1);
      const R = (/** @type {number} */ y) => t.s * (0.22 - (0.09 * (y / t.s + 0.85)) / 1.7) + 0.02; // the trunk's radius at height y, a little proud
      const at = (/** @type {number} */ y, /** @type {number} */ r, /** @type {number} */ dw) => rot(ca * r - sa * dw, y, sa * r + ca * dw);
      const y0 = -0.84 * t.s, y1 = -0.4 * t.s, y2 = 0.62 * t.s, w0 = 0.09 * t.s, w1 = 0.05 * t.s, w2 = 0.03 * t.s, nrm = /** @type {V3} */ ([ca, 0, sa]);
      s.quad(at(y0, R(y0) + 0.07 * t.s, -w0), at(y0, R(y0) + 0.07 * t.s, w0), at(y1, R(y1), w1), at(y1, R(y1), -w1), foot, foot, dark, dark, nrm);
      s.quad(at(y1, R(y1), -w1), at(y1, R(y1), w1), at(y2, R(y2), w2), at(y2, R(y2), -w2), dark, dark, lit, lit, nrm);
    }
  }
}

/** The merged geometry for a level ('high' or 'low'). */
export function rockBarkGeometry(/** @type {string} */ level) {
  if (level === 'lite') return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
  const full = level === 'high';
  const parts = rimMantle(full);
  const s = soup();
  hut(s, full);
  if (full) bark(s);
  const rest = s.done();
  const g = mergeGeometries([...parts, rest]) ?? new THREE.BufferGeometry();
  for (const q of parts) q.dispose();
  rest.dispose();
  return g;
}

/** Adds the rock and bark to a life object (windislelife.js's) by chaining dispose onto it and keeping every other member. LITE adds nothing. */
export function addRockBark(/** @type {{ group?: THREE.Object3D, dispose(): void }} */ life, /** @type {{ tier?: Tier } | undefined} */ ctx) {
  const level = rockBarkLevel(ctx?.tier);
  const scene = life?.group?.parent;
  if (level === 'lite' || !scene) return life; // it joins the scene beside the life's group (not inside it: the life holds animals only)
  const geo = rockBarkGeometry(level), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.94 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'windisle:rockbark';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  scene.add(mesh);
  let done = false;
  return {
    ...life,
    rockbark: mesh,
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      scene.remove(mesh);
      geo.dispose();
      mat.dispose();
    },
  };
}
