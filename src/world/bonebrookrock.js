// =============================================================================
// BONEBROOK VALLEY, beauty pass "rock and bark": the TEXTURE of the great pale cliffs, which fill most of every view from the path. One lazy-stage file (bonebrookstageb.js calls
// withRock), ONE merged mesh = one draw call, no collider, no light, no clock. Real sedimentary rock of the kind that holds dinosaur bones (a Morrison-type valley: cream and buff
// sandstone, ochre and rosy-brown mudstone, a grey-green band, dark iron-and-manganese varnish running down from the ledges): the old stacked prisms keep standing, and over every wall's
// face goes ONE continuous skin: a profile of layers that run level along the whole wall, hard layers standing out a hand's width and soft ones set back, a lit slope on each ledge and
// the shade under it, the faces of the prisms bridged so the column seams disappear, soft varnish streaks, a dusty damp foot. It stops short of the bones' dug face (the skeleton, its
// patches and the bone ends stay as they are), and never reaches further out than the walls' own colliders (the cat cannot stand inside it). Seeded only (hash01): the same cliff every time.
// LOW samples the wall half as often (about half the triangles); LITE (no shadows) draws none. Still: reduced motion has nothing to hold.
// The plan (rockPlan) is pure data; rockGeometry turns it into one flat-shaded, vertex-coloured geometry.
// =============================================================================

import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './bonebrookplan.js';

export const RB = Object.freeze({ maxTris: 2500, lowShare: 0.55, reach: 0.5 });

/** Cream, buff, ochre, rosy mudstone, grey-green, pale chalk, brown: the valley's strata (sRGB). */
const STRATA = Object.freeze([0xe6d3a4, 0xdaae76, 0xc08550, 0xa8654a, 0xb0a981, 0xeadfbd, 0x8a5f42]);
const MIXTURE = Object.freeze([0, 0, 1, 1, 5, 5, 2, 4, 3, 6]); // which STRATA, by how often
const VARNISH = 0x5b4533, DUST = 0x9b7f57, ALGAE = 0x7f8a55, LIT = 0xf0e4c4;

/** @typedef {{ s: number, h: number, rows: { y: number, t: number, c: number[] }[] }} Sample one place along a wall: its profile, bottom to top */
/** @typedef {{ id: string, x1: number, z1: number, ax: number, az: number, nx: number, nz: number, len: number, samples: Sample[] }} WallSkin */

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Smooth 1D noise in [0, 1]. */
const sn = (/** @type {number} */ x, /** @type {number} */ seed) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash01(i, seed, 5) * (1 - u) + hash01(i + 1, seed, 5) * u; };
const lin = (/** @type {number} */ hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const mix = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ t) => a.map((v, i) => v + (b[i] - v) * t);
const STRATA_LIN = STRATA.map(lin), VAR = lin(VARNISH), DST = lin(DUST), ALG = lin(ALGAE), LITC = lin(LIT);

const GRAIN_M = 8, GRAIN_V = 4; // metres along and up that one tile of the grain covers

/** @type {THREE.CanvasTexture | null} */ let grain = null;
/** The rock's grain, painted once (null where there is no canvas): pale sandstone, so it only darkens a little. Fine bedding lines that break and wander, vertical iron stains, pits, bright flecks; it tiles. */
export function rockGrain() {
  if (grain) return grain;
  const cv = globalThis.document?.createElement?.('canvas'), g = cv?.getContext?.('2d');
  if (!cv || !g) return null;
  const N = 256;
  cv.width = cv.height = N;
  g.fillStyle = '#f4f4f4';
  g.fillRect(0, 0, N, N);
  /** @param {(dx: number) => void} draw */ const wrap = (draw) => { for (const dx of [-N, 0, N]) draw(dx); }; // drawn three times so the tile joins itself
  for (let i = 0; i < 46; i++) { // bedding: thin lines that run along, break off and wander
    const y = hash01(i, 1, 91) * N, x0 = hash01(i, 2, 91) * N, len = 30 + hash01(i, 3, 91) * 120, a = 0.05 + hash01(i, 4, 91) * 0.12, light = i % 5 === 0;
    g.strokeStyle = light ? `rgba(255,255,255,${a * 1.3})` : `rgba(70,50,30,${a})`;
    g.lineWidth = 1 + (i % 3 === 0 ? 1 : 0);
    wrap((dx) => { g.beginPath(); g.moveTo(x0 + dx, y); for (let k = 1; k <= 6; k++) g.lineTo(x0 + dx + (len * k) / 6, y + (hash01(i, k, 92) - 0.5) * 3); g.stroke(); });
  }
  for (let i = 0; i < 18; i++) { // iron stains running down
    const x = hash01(i, 5, 91) * N, y = hash01(i, 6, 91) * N, w = 5 + hash01(i, 7, 91) * 14, h = 90 + hash01(i, 8, 91) * 160, a = 0.025 + hash01(i, 9, 91) * 0.06;
    g.fillStyle = `rgba(90,60,40,${a})`;
    wrap((dx) => { g.beginPath(); g.ellipse(x + dx, y, w / 2, h / 2, 0, 0, Math.PI * 2); g.fill(); });
  }
  for (let i = 0; i < 170; i++) { // pits and bright flecks
    const x = hash01(i, 10, 91) * N, y = hash01(i, 11, 91) * N, r = 0.8 + hash01(i, 12, 91) * 2.2, pit = i % 4 !== 0;
    g.fillStyle = pit ? `rgba(60,45,30,${0.07 + hash01(i, 13, 91) * 0.12})` : 'rgba(255,255,255,0.35)';
    wrap((dx) => { g.beginPath(); g.ellipse(x + dx, y, r * 1.4, r, 0, 0, Math.PI * 2); g.fill(); });
  }
  grain = new THREE.CanvasTexture(cv);
  grain.colorSpace = THREE.SRGBColorSpace;
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.anisotropy = 4;
  return grain;
}

/** Low rung: every second sample goes (about half the triangles). */
export const rockRung = (/** @type {{ shadows?: boolean, name?: string, rung?: number } | null | undefined} */ tier) => (tier && tier.shadows === false ? 'lite' : tier && (tier.name === 'low' || (tier.rung ?? 0) >= 3) ? 'low' : 'high');

/** How far (x, y) on the dig wall is from the bones' dug face (the skeleton, its patches, the bone ends): 0 on it, growing out to 1 clear of it. The skin lies flat there. */
export function digFade(/** @type {number} */ x, /** @type {number} */ y) {
  const S = P.SKELETON;
  const dx = Math.max(S.x - 3.3 - x, 0, x - (S.x + 14), 0), dy = Math.max(-1 - y, 0, y - 7.1);
  let d = Math.hypot(dx, dy);
  for (const [px, py] of [[S.x - 8 + 0.4, S.y + 3.4 + 0.2], [S.x - 5.4 + 0.4, S.y + 0.6 + 0.2], [S.x + 15.5 + 0.4, S.y + 2.9 + 0.2], [S.x + 20 + 0.4, S.y + 1.2 + 0.2], [S.x + 24 + 0.4, S.y + 2.8 + 0.2]]) d = Math.min(d, Math.hypot(x - px, y - py) - 0.5);
  return smooth(0.2, 1.9, d);
}

/** @typedef {{ x1: number, z1: number, ax: number, az: number, nx: number, nz: number, len: number }} Frame a line in the world: where it starts, which way it runs, which way it looks, how long */
/** @typedef {ReturnType<typeof P.wallColumns>[number]} Column */
/** Columns as hexagons in (along, out) coordinates of a frame, one per band, so the face envelope can be read at any point along it. */
function envelopes(/** @type {Frame} */ w, /** @type {Column[]} */ cols) {
  const { ax, az, len } = w;
  const R = [0.6, 0.6, 0.6]; // (every band's prism is 0.6 at its foot)
  const polys = cols.map((c) => {
    const turn = (c.tone - 0.5) * 0.18, cs = (c.x - w.x1) * ax + (c.z - w.z1) * az, ct = (c.x - w.x1) * w.nx + (c.z - w.z1) * w.nz;
    const bands = R.map((r, b) => {
      const d = c.d - b * 0.25, pts = [];
      for (let k = 0; k < 6; k++) {
        const th = (k * Math.PI) / 3 + Math.PI / 6 + turn, lx = Math.sin(th) * r * (c.alongX ? c.w * 1.04 : d), lz = Math.cos(th) * r * (c.alongX ? d : c.w * 1.04);
        pts.push([cs + lx * ax + lz * az, ct + lx * w.nx + lz * w.nz]);
      }
      return pts;
    });
    const ext = Math.max(...bands.flat().map((p) => Math.abs(p[0] - cs))) + 0.01; // (how far along the column reaches either side of its middle)
    return { cs, h: c.h, w: ext, bands };
  });
  /** The front of the stone at `s` in band `b` (the furthest any column reaches). */
  const env = (/** @type {number} */ s, /** @type {number} */ b) => {
    let best = -Infinity;
    for (const q of polys) {
      if (Math.abs(q.cs - s) > q.w) continue;
      const p = q.bands[b];
      for (let k = 0; k < 6; k++) {
        const [s0, t0] = p[k], [s1, t1] = p[(k + 1) % 6];
        if ((s0 - s) * (s1 - s) <= 0 && s0 !== s1) best = Math.max(best, t0 + ((t1 - t0) * (s - s0)) / (s1 - s0));
      }
    }
    return best;
  };
  /** The same, bridged: the furthest within `win` either side, so the skin never lets a prism through. */
  const bridge = (/** @type {number} */ s, /** @type {number} */ b, /** @type {number} */ win) => {
    let best = -Infinity;
    for (let u = -win; u <= win + 1e-6; u += win / 4) best = Math.max(best, env(Math.min(len, Math.max(0, s + u)), b));
    return best === -Infinity ? 0 : best;
  };
  /** The top of the column that owns `s`. */
  const top = (/** @type {number} */ s) => polys.reduce((best, q) => (Math.abs(q.cs - s) < Math.abs(best.cs - s) ? q : best), polys[0]).h;
  const span = [Math.min(...polys.map((q) => q.cs - q.w)), Math.max(...polys.map((q) => q.cs + q.w))];
  return { bridge, top, len, span };
}

/** The wall's own plan: the layers (their heights as fractions, their hardness and their stone), then a profile at every sample along the face. */
function wallSkin(/** @type {typeof P.WALLS[number]} */ w, /** @type {number} */ wi, /** @type {number} */ spacing, /** @type {number} */ courseH, /** @type {number} */ perCol, /** @type {boolean} */ low, /** @type {EndFrame | null} */ endOf = null) {
  const len0 = Math.hypot(w.x2 - w.x1, w.z2 - w.z1), ax0 = (w.x2 - w.x1) / len0, az0 = (w.z2 - w.z1) / len0;
  /** The line the skin hangs on: the wall's face, or (round its end) the end face, whose along runs back into the rock; `ns` carries the wall's own noise on round the corner, so the layers meet. */
  const G = endOf ?? { x1: w.x1, z1: w.z1, ax: ax0, az: az0, nx: w.nx, nz: w.nz, len: len0, ns: (/** @type {number} */ s) => s, minWin: 0.9, cap: RB.reach, from: -0.3, to: len0 + 0.3, cols: P.wallColumns().filter((c) => c.wall === w.id) };
  const { ax, az, len } = G;
  const E = envelopes(G, G.cols);
  const n = Math.max(1, Math.round(w.h / courseH));
  const wts = Array.from({ length: n }, (_, k) => 0.6 + hash01(wi, k, 41) * 0.9);
  const sum = wts.reduce((a, b) => a + b, 0);
  /** @type {number[]} */ const L = [0];
  wts.forEach((v) => L.push(L[L.length - 1] + (v / sum) * w.h * 0.9));
  const stone = Array.from({ length: n }, (_, k) => MIXTURE[Math.floor(hash01(wi, k, 43) * MIXTURE.length)]); // (mostly cream, buff and chalk, with the odd red or sage band, as in the real beds)
  const hard = Array.from({ length: n }, (_, k) => 0.02 + 0.2 * hash01(wi, k, 47)); // how far a layer stands out
  const end = G.from, usable = G.to - G.from;
  /** @type {number[]} */ let at = [];
  if (endOf) { const nn = Math.max(2, Math.round(usable / spacing)); for (let i = 0; i <= nn; i++) at.push(end + (usable * i) / nn); } else if (perCol) { // two or three samples to a prism (both ends, and the middle), so the top line steps where the prisms' heights do and nothing shears
    const cs = P.wallColumns().filter((c) => c.wall === w.id).map((c) => (c.x - w.x1) * ax + (c.z - w.z1) * az).sort((a, b) => a - b);
    const bs = [end, ...cs.slice(1).map((v, i) => (v + cs[i]) / 2), G.to];
    bs.slice(1).forEach((b1, j) => { const b0 = bs[j]; at.push(b0 + (j ? 0.07 : 0)); if (perCol > 2) at.push(b0 + (b1 - b0) * (0.45 + 0.2 * hash01(wi, j, 57))); at.push(b1 - (j === bs.length - 2 ? 0 : 0.07)); });
  } else {
    const count = Math.max(2, Math.round(usable / spacing)), step = usable / count;
    for (let i = 0; i <= count; i++) at.push(end + i * step + (i === 0 || i === count ? 0 : (hash01(wi, i, 51) - 0.5) * step * 0.5));
  }
  if (low) at = at.filter((_, i) => i % 2 === 0 || i === at.length - 1);
  /** @type {Sample[]} */ const samples = [];
  for (let i = 0; i < at.length; i++) {
    const edge = i === 0 || i === at.length - 1;
    const s = at[i];
    const ns = G.ns(s), x = G.x1 + ax * s, z = G.z1 + az * s, H = E.top(s) - 0.02;
    const win = Math.max(G.minWin, (at[Math.min(i + 1, at.length - 1)] - at[Math.max(i - 1, 0)]) / 2 + 0.1); // wide enough to reach the next sample on either side: no prism can slip between two
    const bands = [0, 1, 2].map((b) => E.bridge(s, b, win));
    const bandAt = (/** @type {number} */ y) => (y < w.h * 0.34 ? 0 : y < w.h * 0.62 ? 1 : 2);
    /** @type {number[]} */ const Y = [];
    for (let k = 0; k <= n; k++) Y.push(k === 0 ? -0.06 : k === n ? H : Math.min(L[k] + (sn(ns * 0.14, 61 + k + wi * 9) - 0.5) * 0.24, H - (n - k) * 0.28));
    const streak = clamp01((sn(ns * 0.85, 71 + wi) - 0.5) * 3.2) * (0.5 + 0.5 * sn(ns * 0.23, 73));
    /** @type {{ y: number, t: number, c: number[] }[]} */ const rows = [];
    /** @type {number[]} */ const T = [];
    for (let k = 0; k < n; k++) {
      const bmax = Math.max(bandAt(Y[k]), bandAt(Y[k + 1]));
      let reach = bands[bmax];
      for (let b = bandAt(Y[k]); b <= bmax; b++) reach = Math.max(reach, bands[b]);
      const free = Math.max(0.02, G.cap - reach - 0.03);
      const stand = (hard[k] + (sn(ns * 0.5 + k * 5, 81 + wi) - 0.5) * 0.14 + (hash01(wi * 31 + k, i, 53) - 0.5) * 0.08) * (w.id === 'dig' ? digFade(x, (Y[k] + Y[k + 1]) / 2) : 1);
      T.push(reach + 0.03 + Math.min(free, Math.max(0, stand)));
    }
    const tone = (/** @type {number} */ k) => mix(STRATA_LIN[stone[k]], STRATA_LIN[stone[(k + 1) % n]], 0.25 * sn(ns * 0.11 + k * 3, 83)).map((v) => v * (0.94 + 0.12 * sn(ns * 0.9 + k * 7, 85)));
    for (let k = 0; k < n; k++) {
      const thick = Y[k + 1] - Y[k], lip = Math.min(0.14 + 0.08 * hash01(wi * 17 + k, i, 55), thick * 0.35);
      const next = k + 1 < n ? T[k + 1] : T[k] - 0.1;
      const shade = 0.76 - 0.14 * clamp01((next - T[k]) / 0.15); // darker under a ledge that stands out above
      let a = tone(k).map((v) => v * 1.0), b = tone(k).map((v) => v * shade);
      const v = streak * (0.35 + 0.65 * clamp01(Y[k + 1] / (w.h * 0.9)));
      a = mix(a, VAR, v * 0.3); b = mix(b, VAR, v * 0.62);
      if (k === 0) { const damp = 0.45 + 0.4 * sn(ns * 0.6, 87); a = mix(mix(a, DST, 0.55), ALG, 0.18 * damp * sn(ns * 1.3, 89)); b = mix(b, DST, 0.12); }
      if (k > 0) a = mix(a, LITC, 0.3 * smooth(0.0, 0.14, T[k - 1] - T[k])); // the lit lip where a ledge steps back (a smooth amount: no patch where two neighbours disagree)
      rows.push({ y: Y[k], t: T[k], c: a }, { y: Y[k + 1] - lip, t: T[k], c: b });
    }
    const last = rows[rows.length - 1];
    rows.push({ y: H + 0.05, t: endOf ? bands[2] - 0.12 : Math.max(0, bands[2] - 0.12), c: mix(last.c, LITC, 0.35) });
    if (edge) for (const r of rows) r.t = endOf ? Math.min(r.t, bands[bandAt(r.y)]) - 0.1 : Math.max(0, Math.min(r.t, bands[bandAt(r.y)]) - 0.1); // the ends sink into the rock
    samples.push({ s, h: H, rows });
  }
  return { id: endOf ? `${w.id}-end` : w.id, x1: G.x1, z1: G.z1, ax, az, nx: G.nx, nz: G.nz, len, samples };
}

/** @typedef {Frame & { ns: (s: number) => number, minWin: number, cap: number, from: number, to: number, cols: Column[] }} EndFrame */
/** The plan: every wall's skin (pure data). `low` samples half as often. */
export function rockPlan(low = false) {
  const f = low ? 2 : 1;
  /** @type {Record<string, [number, number, number]>} */ const by = { dig: [1.05, 1.5, 3], north: [1.0, 1.5, 3], west: [2.0, 1.2, 0], east: [2.0, 1.2, 0], southw: [3, 1.6, 0], southe: [3, 1.6, 0] };
  return P.WALLS.map((w, wi) => wallSkin(w, wi, by[w.id][0] * f, by[w.id][1], by[w.id][2], low));
}

/** The two wall ends that face each other across the gap by the ribs path (the dig cliff's east end, the north cliff's west end): the same layers carried round the corner and back along the end face, so no pale prism side shows. */
export function rockEnds(low = false) {
  const f = low ? 2 : 1, gap = 0.4; // (the frame stands `gap` clear of the wall's end line, so the end stone's tip is a hand's width out)
  return [['dig', +1, P.PASS.minX, 'last'], ['north', -1, P.PASS.maxX, 'first']].map(([id, dir, edgeX, which]) => {
    const wi = P.WALLS.findIndex((q) => q.id === id), w = P.WALLS[wi], all = P.wallColumns().filter((c) => c.wall === id);
    const col = which === 'last' ? all[all.length - 1] : all[0], len0 = Math.hypot(w.x2 - w.x1, w.z2 - w.z1);
    const x1 = Number(edgeX) + Number(dir) * gap, z1 = w.z1; // the front corner, going back into the rock (along = -z)
    const frame = { x1, z1, ax: 0, az: -1, nx: Number(dir), nz: 0, len: w.depth + 4 }, cols = [col];
    const [lo, hi] = envelopes(frame, cols).span; // the end stone's reach back into the rock, in this frame
    const at = which === 'last' ? len0 : 0, up = which === 'last' ? 1 : -1; // where on the wall's line this end sits: the wall's noise carries on from there, so the layers meet round the corner
    return wallSkin(w, wi, 0.7 * f, 1.5, 0, low, { ...frame, ns: (s) => at + up * s, minWin: 0.4, cap: 0.3, from: lo + 0.1, to: Math.min(hi - 0.1, w.z1 - P.BONEBROOK_BOUNDS.minZ - 0.05), cols });
  });
}

/** The triangles a plan makes. */
export function planTris(/** @type {WallSkin[]} */ plan) {
  return plan.reduce((n, w) => n + (w.samples.length - 1) * (w.samples[0].rows.length - 1) * 2, 0);
}

/** Every vertex of the plan in the world: [x, y, z]. */
export function planPoints(/** @type {WallSkin[]} */ plan) {
  return plan.flatMap((w) => w.samples.flatMap((q) => q.rows.map((r) => [w.x1 + w.ax * q.s + w.nx * r.t, r.y, w.z1 + w.az * q.s + w.nz * r.t])));
}

/** One flat-shaded, vertex-coloured geometry from a plan; every triangle faces outward (away from the rock). */
export function rockGeometry(/** @type {WallSkin[]} */ plan) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const nor = [];
  /** @type {number[]} */ const col = [];
  /** @type {number[]} */ const uvs = [];
  plan.forEach((w, wi) => {
    const at = (/** @type {Sample} */ q, /** @type {number} */ r) => [w.x1 + w.ax * q.s + w.nx * q.rows[r].t, q.rows[r].y, w.z1 + w.az * q.s + w.nz * q.rows[r].t];
    const tri = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ d, /** @type {number[]} */ ca, /** @type {number[]} */ cb, /** @type {number[]} */ cd, /** @type {number[]} */ hint, /** @type {number[]} */ ua, /** @type {number[]} */ ub, /** @type {number[]} */ ud) => {
      let nx = (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), ny = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), nz = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
      const l = Math.hypot(nx, ny, nz);
      if (l < 1e-9) return;
      nx /= l; ny /= l; nz /= l;
      if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { [b, d] = [d, b]; [cb, cd] = [cd, cb]; [ub, ud] = [ud, ub]; nx = -nx; ny = -ny; nz = -nz; }
      [[a, ca, ua], [b, cb, ub], [d, cd, ud]].forEach(([p, c, u]) => { pos.push(p[0], p[1], p[2]); nor.push(nx, ny, nz); col.push(c[0], c[1], c[2]); uvs.push(u[0], u[1]); });
    };
    for (let i = 0; i + 1 < w.samples.length; i++) {
      const A = w.samples[i], B = w.samples[i + 1];
      for (let r = 0; r + 1 < A.rows.length; r++) {
        const dy = (A.rows[r + 1].y + B.rows[r + 1].y - A.rows[r].y - B.rows[r].y) / 2, dt = (A.rows[r + 1].t + B.rows[r + 1].t - A.rows[r].t - B.rows[r].t) / 2;
        const hint = [w.nx * dy, -dt, w.nz * dy]; // outward: across the profile's step, perpendicular to its direction
        const p0 = at(A, r), p1 = at(B, r), p2 = at(B, r + 1), p3 = at(A, r + 1);
        const c0 = A.rows[r].c, c1 = B.rows[r].c, c2 = B.rows[r + 1].c, c3 = A.rows[r + 1].c;
        const off = hash01(wi, Math.floor(r / 2), 99) * 3, u0 = [A.s / GRAIN_M + off, A.rows[r].y / GRAIN_V], u1 = [B.s / GRAIN_M + off, B.rows[r].y / GRAIN_V], u2 = [B.s / GRAIN_M + off, B.rows[r + 1].y / GRAIN_V], u3 = [A.s / GRAIN_M + off, A.rows[r + 1].y / GRAIN_V]; // (a new offset for each layer, so the grain does not repeat in step)
        tri(p0, p1, p2, c0, c1, c2, hint, u0, u1, u2);
        tri(p0, p2, p3, c0, c2, c3, hint, u0, u2, u3);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
  return g;
}

/** The pass for the world's life(): one mesh (none on LITE). Still, so `update` does nothing. */
export function createRock(/** @type {{ scene: THREE.Scene, parent?: THREE.Object3D | null, tier?: Parameters<typeof rockRung>[0] }} */ ctx) {
  const rung = rockRung(ctx.tier);
  if (rung === 'lite') return { update() {}, dispose() {}, triangles: 0, mesh: null };
  const geo = rockGeometry([...rockPlan(rung === 'low'), ...rockEnds(rung === 'low')]), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.95, map: rockGrain() });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'bonebrook:rock';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true });
  const home = ctx.parent ?? ctx.scene;
  home.add(mesh);
  return { update() {}, dispose() { home.remove(mesh); geo.dispose(); mat.dispose(); }, triangles: geo.attributes.position.count / 3, mesh };
}

/** Adds the rock pass to the world's life object (same object back): its dispose takes the skin away too. */
export function withRock(/** @type {{ dispose: () => void }} */ life, /** @type {{ scene: THREE.Scene, tier?: Parameters<typeof rockRung>[0] }} */ ctx) {
  const rock = createRock({ ...ctx, parent: ctx.scene.getObjectByName('bonebrook:life') }), done = life.dispose; // (it lives in the life's own group, which the world already takes out whole)
  life.dispose = () => { rock.dispose(); done.call(life); };
  return life;
}
