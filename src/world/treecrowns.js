// LEAFY CROWNS for the shared trees (tree() in plants.js): a crown is a handful of leaf lumps with sky and dark between them, a fringe of leaf
// cards breaking the outline, lighter on top and darker inside, and a few layouts per kind so neighbours differ. It replaces the smooth two-lobe
// blob (the old one lives on in treesold.js, shown by ?trees=old, src/treesflag.js).
//
// What stays: the crown's size (each kind is fitted to the old crown's average width, bottom and top, FIT below), its centre (the caller hangs it at
// CANOPY_KINDS[kind].y), its occluder (every vertex is held inside the kind's ellipsoid), a body over the trunk top (the underside over the axis stays
// under 1.9 m), no Math.random, and exactly three BufferGeometries (two parts and their merge), so the area builds' uuid draws do not move
// (test/waterlooks.test.js). Pure in (x, z, kind, tier): hash01 only. Non-indexed, with position, normal, color and aBend (the leaf flutter weight, treeflutter.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hash01 } from './hashmath.js';

const TAU = Math.PI * 2;
const PHI = (1 + Math.sqrt(5)) / 2;
const IV = [[-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0], [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI], [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1]]
  .map((v) => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; });
const IF = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];

// the old crown's average widest radius and its lowest and highest point, in the crown's own frame (measured over 60 spots each, from main)
const FIT = { oak: { r: 1.91, y0: -0.99, y1: 1.29 }, birch: { r: 1.09, y0: -1.58, y1: 1.6 }, round: { r: 1.61, y0: -1.44, y1: 1.43 }, old: { r: 2.32, y0: -1.3, y1: 1.56 }, willow: { r: 1.63, y0: -1.04, y1: 1.05 } }; // (willow: the old dome's, measured the same way)
const LEAF_TINT = [1.08, 1.04, 0.78]; // lit tips go a little yellow-green

/** @typedef {{ c: number[], r: number[], shade: number, lowest?: number, leaves: number, bend: number, size?: number }} Lump */
const norm3 = (/** @type {number[]} */ v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a || 1))); return k * k * (3 - 2 * k); };

function part() {
  const pos = /** @type {number[]} */ ([]), nor = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), bnd = /** @type {number[]} */ ([]);
  return {
    pos, col,
    v(/** @type {number[]} */ p, /** @type {number[]} */ n, /** @type {number[]} */ c, /** @type {number} */ b) { pos.push(p[0], p[1], p[2]); nor.push(n[0], n[1], n[2]); col.push(c[0], c[1], c[2]); bnd.push(b); },
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setAttribute('aBend', new THREE.Float32BufferAttribute(bnd, 1));
      return g;
    },
  };
}

/** The lumps of one crown: [core, ring..., top..., low...], each { c: centre, r: radii, shade: 1 = lit leaf, lower = deep inside, leaves: cards on it }. */
function layout(/** @type {string} */ kind, /** @type {() => number} */ R, /** @type {number} */ V, /** @type {boolean} */ low) {
  /** @type {Lump[]} */ const out = [];
  if (kind === 'birch') {
    out.push({ c: [0, 0, 0], r: [0.42, 1.3, 0.42], shade: 0.42, lowest: 1, leaves: 0, bend: 0 }); // the dark inside, a column
    const n = low ? 4 : 5, a0 = R() * TAU;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), rx = 0.62 - 0.24 * t + 0.1 * R(), a = a0 + i * 2.4, d = (i === 0 ? 0.08 : 0.34 + 0.12 * R()) * (V === 1 ? 1.25 : 1);
      out.push({ c: [Math.cos(a) * d, -1.0 + 2.1 * t + (R() - 0.5) * 0.14, Math.sin(a) * d], r: [rx, rx * 1.1, rx], shade: 0.62 + 0.38 * t, leaves: low ? 2 : 4, bend: 0.5 });
    }
    return out;
  }
  const old = kind === 'old' || kind === 'willow', round = kind === 'round', a0 = R() * TAU;
  out.push({ c: [0, round ? -0.6 : -0.55, 0], r: round ? [1.1, 1.15, 1.1] : [1.0, 1.1, 1.0], shade: 0.5, lowest: 0.9, leaves: 0, bend: 0 }); // the dark inside
  const nRing = low ? 4 : old ? 6 : round ? 4 : V === 1 ? 4 : 5;
  for (let i = 0; i < nRing; i++) {
    const a = a0 + (i / nRing) * TAU + (R() - 0.5) * (round ? 0.3 : 0.55);
    let d = (old ? 1.2 : round ? 0.95 : 1.0) + (round ? 0.15 : 0.3) * R();
    const rr = (old ? 0.9 : round ? 0.95 : 0.75) + (round ? 0.1 : 0.2) * R();
    if (V === 1 && i === 1) d *= 1.35; // a lopsided one: a lump pushed out, a gap beside it
    out.push({ c: [Math.cos(a) * d, -0.35 + 0.55 * R(), Math.sin(a) * d], r: [rr, rr * 0.85, rr], shade: 0.78 + 0.22 * R(), leaves: low ? 2 : kind === 'willow' ? 2 : round ? 4 : old ? 6 : 5, bend: 0.45 });
  }
  const nTop = low || round ? 1 : old || V === 2 ? 3 : 2;
  for (let i = 0; i < nTop; i++) {
    const a = R() * TAU, d = round ? 0.2 : 0.15 + 0.4 * R(), rr = round ? 0.9 : 0.65 + 0.15 * R();
    out.push({ c: [Math.cos(a) * d, (round ? 0.65 : 0.5 + 0.3 * R()) + (V === 2 ? -0.15 : 0), Math.sin(a) * d], r: [rr, rr * 0.85, rr], shade: 1, leaves: low ? 2 : 5, bend: 0.6 });
  }
  if (!low) {
    const nLow = round ? 2 : old ? 2 : 1;
    for (let i = 0; i < nLow; i++) {
      const a = a0 + ((i + 0.5) / nLow) * TAU * 0.9 + Math.PI / nRing;
      out.push({ c: [Math.cos(a) * (round ? 0.7 : 0.95), round ? -0.7 : -0.55, Math.sin(a) * (round ? 0.7 : 0.95)], r: [0.55, 0.45, 0.55], shade: 0.6, leaves: 2, bend: 0.3 });
    }
  }
  return out;
}

/**
 * The crown of a leafy tree, in its own frame (centre at the origin), non-indexed with position, normal, color and aBend.
 * @param {number} x @param {number} z @param {string} kind 'oak' | 'birch' | 'round' | 'old' @param {{ occluder: readonly { t?: string, y?: number, r?: number, ry?: number }[] }} K @param {boolean} [low] the thinner LOW and LITE crown
 */
export function leafyCrown(x, z, kind, K, low = false) {
  let n = 0;
  const R = () => hash01(x, z, 4100 + n++);
  const V = Math.floor(hash01(x, z, 4090) * 3);
  const lumps = layout(kind, R, V, low), ys = kind === 'birch' ? 0.45 : 0.8; // the crown's own roundness, for the normals
  const A = part(), B = part();
  for (const L of lumps) {
    const jit = L.leaves ? 0.17 : 0.08, v = IV.map((u) => {
      const k = 1 + jit * (R() * 2 - 1), yy = u[1] < 0 ? u[1] * (L.lowest ?? 0.7) : u[1];
      return { u, p: [L.c[0] + u[0] * L.r[0] * k, L.c[1] + yy * L.r[1] * k, L.c[2] + u[2] * L.r[2] * k] };
    });
    for (const f of IF) {
      const [a, b, d] = f.map((i) => v[i]);
      const e1 = [b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]], e2 = [d.p[0] - a.p[0], d.p[1] - a.p[1], d.p[2] - a.p[2]];
      const fn = norm3([e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]);
      const fs = 0.95 + 0.05 * hash01(x + fn[0] * 31.7, z + fn[2] * 31.7, 60 + fn[1] * 17.3);
      for (const w of [a, b, d]) {
        const cr = norm3([w.p[0], w.p[1] * ys, w.p[2]]), nn = norm3([0.15 * fn[0] + 0.5 * w.u[0] + 0.35 * cr[0], 0.15 * fn[1] + 0.5 * w.u[1] + 0.35 * cr[1], 0.15 * fn[2] + 0.5 * w.u[2] + 0.35 * cr[2]]); // light follows the lump, the facet and the whole crown
        const dapple = 0.88 + 0.24 * hash01(w.p[0] * 3.1 + x, w.p[2] * 3.1 + z, 70 + Math.round(w.p[1] * 7)), k = (0.55 + 0.6 * (0.5 + 0.5 * w.u[1])) * L.shade * fs * dapple, top = smooth(0.2, 1, w.u[1]);
        A.v(w.p, nn, [k * (1 + (LEAF_TINT[0] - 1) * top), k * (1 + (LEAF_TINT[1] - 1) * top), k * (1 + (LEAF_TINT[2] - 1) * top)], L.bend * (0.3 + 0.7 * (0.5 + 0.5 * w.u[1])));
      }
    }
    // the fringe: leaf shingles (they lie up along the lump and are tipped out of it at their ends), rooted just inside the skin, tipped out and up, so the outline breaks into leaves
    for (let i = 0; i < L.leaves; i++) {
      const az = R() * TAU, el = -0.3 + 1.4 * R(), ce = Math.cos(el), dir = [Math.cos(az) * ce, Math.sin(el), Math.sin(az) * ce];
      const root = [L.c[0] + dir[0] * L.r[0] * 0.86, L.c[1] + dir[1] * L.r[1] * 0.86, L.c[2] + dir[2] * L.r[2] * 0.86];
      const tup = norm3([-dir[0] * dir[1], 1 - dir[1] * dir[1], -dir[2] * dir[1]]), out = norm3([0.4 * dir[0] + 0.92 * tup[0], 0.4 * dir[1] + 0.92 * tup[1], 0.4 * dir[2] + 0.92 * tup[2]]), len = (L.size ?? 0.38) * (0.8 + 0.5 * R()), w = len * 0.5, sx = -Math.sin(az), sz = Math.cos(az);
      const cr = norm3([root[0], root[1] * ys, root[2]]), nn = norm3([dir[0] * 0.5 + cr[0] * 0.5, dir[1] * 0.5 + cr[1] * 0.5 + 0.2, dir[2] * 0.5 + cr[2] * 0.5]), nt = norm3([dir[0] * 0.4 + cr[0] * 0.4, dir[1] * 0.4 + cr[1] * 0.4 + 0.9, dir[2] * 0.4 + cr[2] * 0.4]), g = L.shade * (0.85 + 0.3 * R());
      const dark = [g * 0.8, g * 0.8, g * 0.66], lit = [g * 1.12 * LEAF_TINT[0], g * 1.12 * LEAF_TINT[1], g * 1.12 * LEAF_TINT[2]], mid = [root[0] + out[0] * len * 0.45, root[1] + out[1] * len * 0.45, root[2] + out[2] * len * 0.45];
      const lf = [mid[0] - sx * w, mid[1], mid[2] - sz * w], rt = [mid[0] + sx * w, mid[1], mid[2] + sz * w], tip = [root[0] + out[0] * len, root[1] + out[1] * len, root[2] + out[2] * len];
      B.v(root, nn, dark, L.bend * 0.3); B.v(rt, nn, g > 1 ? lit : dark, L.bend * 0.7); B.v(tip, nt, lit, 1);
      B.v(root, nn, dark, L.bend * 0.3); B.v(tip, nt, lit, 1); B.v(lf, nn, g > 1 ? lit : dark, L.bend * 0.7);
    }
  }
  // fit to the old crown's size: its average widest radius, lowest and highest point; then the old per-tree drift, +-10% per axis
  const F = /** @type {Record<string, { r: number, y0: number, y1: number }>} */ (FIT)[kind] ?? FIT.round;
  let minY = Infinity, maxY = -Infinity, maxR = 0;
  for (const P of [A, B]) for (let i = 0; i < P.pos.length; i += 3) { minY = Math.min(minY, P.pos[i + 1]); maxY = Math.max(maxY, P.pos[i + 1]); maxR = Math.max(maxR, Math.hypot(P.pos[i], P.pos[i + 2])); }
  const y0 = F.y0 - 0.06, sh = F.r / maxR, sv = (F.y1 - y0) / (maxY - minY); // the underside sits 0.06 lower than the old crown's mean, so the body over the trunk top is sure (2 percent of its height)
  const dx = 1 + (hash01(x, z, 51) - 0.5) * 0.2, dy = 1 + (hash01(x, z, 52) - 0.5) * 0.2, dz = 1 + (hash01(x, z, 53) - 0.5) * 0.2;
  const e = K.occluder[1], ratio = (e.r ?? 1) / (e.ry ?? 1);
  let worst = 0;
  for (const P of [A, B]) {
    for (let i = 0; i < P.pos.length; i += 3) {
      P.pos[i] *= sh * dx; P.pos[i + 2] *= sh * dz; P.pos[i + 1] = (y0 + (P.pos[i + 1] - minY) * sv) * dy;
      worst = Math.max(worst, Math.hypot(Math.hypot(P.pos[i], P.pos[i + 2]), P.pos[i + 1] * ratio) / (e.r ?? 1));
      // lighter on top, darker below and inside
      const k = 0.72 + 0.4 * smooth(y0 * dy, F.y1 * dy, P.pos[i + 1]);
      P.col[i] *= k; P.col[i + 1] *= k; P.col[i + 2] *= k;
    }
  }
  if (worst > 0.985) { // never outside the occluder the fight camera reads
    const s = 0.985 / worst;
    for (const P of [A, B]) for (let i = 0; i < P.pos.length; i++) P.pos[i] *= s;
  }
  let r = 0;
  for (const P of [A, B]) for (let i = 0; i < P.pos.length; i += 3) r = Math.max(r, Math.hypot(P.pos[i], P.pos[i + 2]));
  const ga = A.geo(), gb = B.geo(), geo = mergeGeometries([ga, gb], false);
  ga.dispose(); gb.dispose();
  geo.userData.r = Math.round(r * 100) / 100;
  geo.computeBoundingSphere();
  return geo;
}
