// GULL CRATER ISLE: ROCK AND BARK (a beauty pass on the texture of what stands there). Look only: ONE merged vertex-coloured mesh (one draw), no collider, no light, no words, no random draw
// (hash01 of the place), nothing moves, so reduced motion shows the same frame. It dresses the biggest things in the view and changes their outline, not just their colour:
//  - the crater's rim: the flat green panels get a mantle of layered volcanic rock (dark basalt below, brown tuff, rusty scoria on top) whose strata step out in ledges, with a ragged top, shading that
//    darkens toward each foot, moss on the faces that look north (the shaded side), orange lichen and white gull droppings on the ledges (a seabird island: Xanthoria lichen and guano are what a real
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

/** One face of the crater's rim, in the chord's own frame (x outward across the wall, z along it, y up from the ground): three strata, each a battered face then a ledge, two blocks along. */
function rimFace(/** @type {Soup} */ s, /** @type {{ mx: number, mz: number, am: number, len: number }} */ c, /** @type {number} */ side) {
  const SEG = 2, L = c.len * 1.04;
  const ny = side * Math.sin(c.am); // the face looks north when this is below 0: shaded, so mossy
  const shade = Math.max(0, -ny);
  const H = [-0.04, 0.8, 0.88, 1.62, 1.7, 2.5]; // B0 T0 B1 T1 B2 T2
  const surf = (/** @type {number} */ y) => 1.34 - (0.24 * y) / 2.6;
  /** @type {V3[][]} */ const row = [];
  for (let r = 0; r < 6; r++) {
    row.push([]);
    for (let i = 0; i <= SEG; i++) {
      const j = hash01(c.mx + i * 0.37, c.mz + r * 0.71, 61 + side), j2 = hash01(c.mx - i, c.mz + r, 62 + side);
      const z = -L / 2 + (L * i) / SEG + (i > 0 && i < SEG ? (j - 0.5) * 0.3 : 0);
      const isTop = r % 2 === 1;
      let y = H[r] + (r === 5 ? (j2 - 0.5) * 0.7 : (j2 - 0.5) * 0.2); // the top edge is ragged
      if (r === 0) y = -0.04;
      const off = isTop ? 0.06 + j * 0.05 : 0.15 + j * 0.1; // each stratum is battered in going up and steps out again at its ledge
      row[r].push([side * (surf(y) + off), y, z]);
    }
  }
  const out = /** @type {V3} */ ([side, 0, 0]), up = /** @type {V3} */ ([0, 1, 0]);
  for (let r = 0; r < 6; r++) {
    const stratum = r >> 1, isFace = r % 2 === 0;
    if (!isFace) continue; // r = B (even) with T (r + 1) makes the face; T (odd) with the next B makes the ledge
    for (let i = 0; i < SEG; i++) {
      const k = hash01(c.mx + i, c.mz + stratum, 63 + side);
      const base = STRATA[stratum], tone = 0.86 + k * 0.26;
      const mossy = Math.min(0.85, shade * (stratum === 0 ? 1.1 : stratum === 1 ? 0.45 : 0.15) * (0.4 + k));
      const lo = rgb(base, tone * 0.72, MOSS, mossy), hi = rgb(base, tone * 1.1, MOSS, mossy * 0.6);
      const lichen = k > 0.62 ? rgb(base, 1, LICHEN, 0.45) : hi;
      const a = row[r][i], b = row[r][i + 1], t1 = row[r + 1][i + 1], t0 = row[r + 1][i];
      s.quad(a, b, t1, t0, lo, lo, k > 0.62 && stratum === 2 ? lichen : hi, hi, out);
      if (r + 2 < 6) { // the ledge up to the next stratum's foot: pale, with lichen or droppings on some
        const n0 = row[r + 2][i], n1 = row[r + 2][i + 1];
        const g = hash01(c.mx + i * 2, c.mz + stratum, 64 + side);
        const top = g > 0.7 ? rgb(GUANO, 1) : g > 0.4 ? rgb(LICHEN, 0.9, LEDGE, 0.35) : rgb(LEDGE, 0.9 + k * 0.2, MOSS, shade * 0.4);
        s.quad(t0, t1, n1, n0, hi, hi, top, top, up);
      }
    }
  }
}

/** The crater's rim: a mantle of rock on both faces of every chord that stands (the same chords the ground's wall is made of). `inner` leaves the lake side out (LOW). */
function rimMantle(inner = true) {
  /** @type {THREE.BufferGeometry[]} */ const parts = [];
  for (const c of P.rimChords()) {
    const am = (c.a0 + c.a1) / 2, len = Math.hypot(c.x1 - c.x0, c.z1 - c.z0) * 1.08;
    const mx = (c.x0 + c.x1) / 2, mz = (c.z0 + c.z1) / 2;
    const sub = soup();
    rimFace(sub, { mx, mz, am, len }, 1);
    if (inner) rimFace(sub, { mx, mz, am, len }, -1);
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
    for (let i = 0; i < 3; i++) { // a ridge: a thin tapering strip standing proud of the trunk
      const a = k * 6 + (i * Math.PI * 2) / 3 + hash01(t.x, i, 75) * 0.6, r0 = 0.23 * t.s, r1 = 0.16 * t.s;
      const dark = rgb(0x3f2b1b, 0.9 + hash01(t.z, i, 76) * 0.3), lit = rgb(0x7a5a3a, 1 + hash01(t.z, i, 77) * 0.2, MOSS, i === 0 ? 0.3 : 0);
      const wd = 0.05 * t.s, ca = Math.cos(a), sa = Math.sin(a);
      const at = (/** @type {number} */ y, /** @type {number} */ r, /** @type {number} */ dw) => rot(ca * r - sa * dw, y, sa * r + ca * dw);
      const bot = -0.8 * t.s, top = 0.7 * t.s;
      s.tri(at(bot, r0, -wd), at(bot, r0, wd), at(top, r1 * 0.98, 0), dark, dark, lit, [ca, 0, sa]);
      s.tri(at(bot, r0 + 0.0, -wd), at(bot, r0, wd), at(0.1, r0 * 0.78 + 0.04, 0), dark, dark, lit, [ca, 0, sa]);
    }
    for (let i = 0; i < 3; i++) { // roots
      const a = k * 6 + 0.5 + (i * Math.PI * 2) / 3 + hash01(t.x, i, 78) * 0.5, ca = Math.cos(a), sa = Math.sin(a), rr = 0.5 * t.s, w2 = 0.09 * t.s;
      const c0 = rgb(0x4a3322, 0.8), c1 = rgb(0x6b4a2e, 1.1);
      const tip = /** @type {V3} */ ([t.x + ca * rr, 0.01, t.z + sa * rr]);
      const l = /** @type {V3} */ ([t.x + ca * 0.12 * t.s - sa * w2, 0.38 * t.s, t.z + sa * 0.12 * t.s + ca * w2]);
      const r = /** @type {V3} */ ([t.x + ca * 0.12 * t.s + sa * w2, 0.38 * t.s, t.z + sa * 0.12 * t.s - ca * w2]);
      s.tri(tip, l, r, c0, c1, c1, [ca, 0.6, sa]);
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
