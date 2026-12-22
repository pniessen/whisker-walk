// LAKE AND FEN AT DUSK: ROCK AND BARK (beauty pass, 2026-12-21). The texture of what stands there, built into the shapes themselves (no stickers): trunks with a flared foot, ridged
// bark, furrows that run dark and moss on the shaded side; dead snags with their bark half gone and a broken top; fire-ring stones and shore stones that are cleaved granite (flat faces
// and sharp edges, strata that run round the whole stone, a pale lichen crust on top, moss low on the shaded side, dark where the lake wets them); log seats with real end grain; planks with
// rounded edges and grain bands. A boreal lake and fen has exactly these: granite erratics left by the ice at the water's edge, spruce and pine, willow at the margin, weathered grey snags.
// Every piece is painted per face (vertex colours) and goes into a bucket the place already draws, so this adds no mesh and no draw call. No collider, no light, no chance: hash01 and
// the plan's seeded streams only. Still, so reduced motion holds the same picture. Tier: full on high; about half on low and shadow-light; none on lite and bare (the old plain shapes).
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './lakefenplan.js';
import { mulberry32 } from '../rng.js';

/** @typedef {{ pos: number[], col: number[], nor: number[] }} Soup */
/** @typedef {[number, number, number]} V3 */

/** How much of the pass a device draws: 1 on high, 0.5 on low and shadow-light, 0 on lite and bare (and for anything unknown, the plain old shapes). */
export function barkLevel(/** @type {string | undefined} */ tier) {
  if (tier === undefined || tier === 'high') return 1;
  return tier === 'low' || tier === 'shadow-light' ? 0.5 : 0;
}

const _c = new THREE.Color();
const rgb = (/** @type {number} */ hex) => { _c.setHex(hex); return /** @type {V3} */ ([_c.r, _c.g, _c.b]); };
const MOSS = rgb(0x6a8c40), LICHEN = rgb(0xaab494), PALE = rgb(0xb8a994), HEART = rgb(0x8c5c3a), SAP = rgb(0xc8a070);
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const mix = (/** @type {V3} */ a, /** @type {V3} */ b, /** @type {number} */ t) => /** @type {V3} */ ([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);

export const soup = () => /** @type {Soup} */ ({ pos: [], col: [], nor: [] });

/** The soup as a painted geometry (non-indexed, flat faces) with the attributes every kit piece has. */
export function toGeometry(/** @type {Soup} */ s) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(s.col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((s.pos.length / 3) * 2), 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(s.nor, 3)); // each piece's own normals: flat on cut stone and planks, smooth round trunks, logs and roots
  return g;
}

/** One flat triangle, wound to face away from `from` (the middle of its solid), painted `base` then dressed: moss on the side the sun never reaches (it sets in the north-west), low down and in the damp. */
function tri(/** @type {Soup} */ s, /** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {V3} */ from, /** @type {V3} */ base, moss = 0, mossH = 1, dark = 1, /** @type {V3[] | undefined} */ nrm = undefined) {
  let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
  let ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
  let nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const mx = (a[0] + b[0] + c[0]) / 3, my = (a[1] + b[1] + c[1]) / 3, mz = (a[2] + b[2] + c[2]) / 3;
  if (nx * (mx - from[0]) + ny * (my - from[1]) + nz * (mz - from[2]) < 0) { const t = b; b = c; c = t; nx = -nx; ny = -ny; nz = -nz; if (nrm) nrm = [nrm[0], nrm[2], nrm[1]]; }
  const len = Math.hypot(nx, ny, nz) || 1;
  nx /= len; ny /= len; nz /= len;
  let col = base;
  if (moss > 0) {
    const shade = clamp01((nx * 0.55 + nz * 0.83 + 0.12) * 1.5); // faces the shaded side
    const amt = moss * (shade * clamp01(1 - my / mossH) + 0.3 * clamp01(1 - my / 0.22));
    col = mix(col, MOSS, clamp01(amt) * 0.92);
  }
  if (dark !== 1) col = /** @type {V3} */ ([col[0] * dark, col[1] * dark, col[2] * dark]);
  s.pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  for (let i = 0; i < 3; i++) { s.col.push(col[0], col[1], col[2]); if (nrm) s.nor.push(nrm[i][0], nrm[i][1], nrm[i][2]); else s.nor.push(nx, ny, nz); }
}
const quad = (/** @type {Soup} */ s, /** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {V3} */ d, /** @type {V3} */ from, /** @type {V3} */ base, moss = 0, mossH = 1, dark = 1, /** @type {V3[] | undefined} */ nrm = undefined) => {
  tri(s, a, b, c, from, base, moss, mossH, dark, nrm && [nrm[0], nrm[1], nrm[2]]); tri(s, a, c, d, from, base, moss, mossH, dark, nrm && [nrm[0], nrm[2], nrm[3]]);
};
const tone = (/** @type {V3} */ c, /** @type {number} */ k) => /** @type {V3} */ ([c[0] * k, c[1] * k, c[2] * k]);

/**
 * An upright trunk, uncapped (or with a broken top): a flared foot, ridges that alternate round it, a little twist, per-face tone so the furrows read dark, moss low on the shaded side,
 * and for dead wood patches of pale bare timber where the bark has gone.
 */
export function trunk(/** @type {Soup} */ s, /** @type {{ x: number, z: number, r0: number, r1: number, h: number, hex: number, seg?: number, rings?: number, flare?: number, ridge?: number, tilt?: number, leanZ?: number, roots?: number, moss?: number, mossH?: number, pale?: number, seed?: number, y0?: number, broken?: boolean }} */ o) {
  const { x, z, r0, r1, h, hex, seg = 10, rings = 2, flare = 0.45, ridge = 0.16, tilt = 0, leanZ = 0, roots = 0, moss = 0.7, pale = 0, seed = 0, y0 = 0, broken = false } = o;
  const mossH = o.mossH ?? h * 0.6, base = rgb(hex);
  const rad = (/** @type {number} */ t) => (r0 + (r1 - r0) * t) * (1 + flare * (1 - t) ** 3);
  const ang = (/** @type {number} */ ii, /** @type {number} */ t) => (ii / seg) * Math.PI * 2 + t * 0.45;
  const vtx = (/** @type {number} */ i, /** @type {number} */ j) => {
    const t = j / rings, ii = i % seg;
    const rr = rad(t) * (1 + ridge * 0.5 * Math.sin(ii * 2.1 + seed) + ridge * 0.4 * (hash01(seed + ii, j, 5) - 0.5)); // a gentle, smooth swell in the outline: round, not a star
    const top = broken && j === rings ? (hash01(seed, ii, 7) - 0.5) * h * 0.4 : 0; // the broken top: jagged
    const y = y0 + t * h + top, a = ang(ii, t);
    return /** @type {V3} */ ([x + Math.cos(a) * rr + tilt * (y - y0), y, z + Math.sin(a) * rr + leanZ * (y - y0)]);
  };
  const slope = (r0 - r1) / h; // the taper tips the surface up a little
  const nrm = (/** @type {number} */ i, /** @type {number} */ j) => { const a = ang(i % seg, j / rings), l = Math.hypot(1, slope); return /** @type {V3} */ ([Math.cos(a) / l, slope / l, Math.sin(a) / l]); };
  for (let j = 0; j < rings; j++) {
    for (let i = 0; i < seg; i++) {
      const centre = /** @type {V3} */ ([x + tilt * (j + 0.5) * h / rings, y0 + (j + 0.5) * h / rings, z + leanZ * (j + 0.5) * h / rings]);
      const k = 0.78 + 0.22 * Math.sin(i * 2.1 + seed + 1) + (hash01(seed + i, j, 8) - 0.5) * 0.18; // furrows read as darker bands, smoothly
      const bare = pale > 0 && hash01(seed + i * 3, j, 9) < pale;
      quad(s, vtx(i, j), vtx(i + 1, j), vtx(i + 1, j + 1), vtx(i, j + 1), centre, bare ? mix(tone(base, k), PALE, 0.7) : tone(base, k), bare ? moss * 0.25 : moss, mossH, 1, [nrm(i, j), nrm(i + 1, j), nrm(i + 1, j + 1), nrm(i, j + 1)]);
    }
  }
  const SIDES = 5;
  for (let k = 0; k < roots; k++) { // surface roots: thick rounded tubes that leave the swollen foot, tapering, and dive into the ground
    const a = (k / roots) * Math.PI * 2 + hash01(seed, k, 40) * 1.2, ca = Math.cos(a), sa = Math.sin(a), R = rad(0);
    const path = /** @type {[number, number, number, number][]} */ ([[0.6, 0.15, 0.85, 0.14], [1.4, 0.05, 0.6, 0.11], [2.4, -0.05, 0.3, 0.07]]); // [outward x R, height, half-width x r0, half-height]: broad and low, a rounded buttress (under 0.3 m high, as a root is)
    const cs = path.map(([d, hy, rr, rh]) => ({ c: /** @type {V3} */ ([x + ca * R * d, y0 + hy, z + sa * R * d]), r: r0 * rr, rh }));
    const ringAt = (/** @type {number} */ j, /** @type {number} */ m) => {
      const p = cs[Math.max(0, j - 1)].c, q = cs[Math.min(cs.length - 1, j + 1)].c, dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], dl = Math.hypot(dx, dy, dz) || 1;
      const ux = -sa, uz = ca; // sideways, horizontal
      let wx = -(dy / dl) * uz, wy = (dx / dl) * uz - (dz / dl) * ux, wz = (dy / dl) * ux; // d x u: up out of the root's flank
      const wl = Math.hypot(wx, wy, wz) || 1; wx /= wl; wy /= wl; wz /= wl;
      const th = (m / SIDES) * Math.PI * 2, c1 = Math.cos(th), s1 = Math.sin(th);
      const { r: rw, rh } = cs[j], fx = c1 * rw, fy = s1 * rh; // an oval section, wider than high
      const nx = ux * c1 / rw + wx * s1 / rh, ny = wy * s1 / rh, nz = uz * c1 / rw + wz * s1 / rh, nl = Math.hypot(nx, ny, nz) || 1;
      return { p: /** @type {V3} */ ([cs[j].c[0] + ux * fx + wx * fy, cs[j].c[1] + wy * fy, cs[j].c[2] + uz * fx + wz * fy]), n: /** @type {V3} */ ([nx / nl, ny / nl, nz / nl]) };
    };
    const col = tone(base, 0.9);
    for (let j = 0; j < cs.length - 1; j++) {
      for (let m = 0; m < SIDES; m++) {
        const A = ringAt(j, m), B = ringAt(j, m + 1), C = ringAt(j + 1, m + 1), D = ringAt(j + 1, m);
        const mid = /** @type {V3} */ ([(cs[j].c[0] + cs[j + 1].c[0]) / 2, (cs[j].c[1] + cs[j + 1].c[1]) / 2, (cs[j].c[2] + cs[j + 1].c[2]) / 2]);
        quad(s, A.p, B.p, C.p, D.p, mid, tone(col, 0.82 + 0.3 * hash01(seed + k, m + j * 7, 41)), moss, mossH, 1, [A.n, B.n, C.n, D.n]);
      }
    }
  }
  if (broken) {
    const c = /** @type {V3} */ ([x + tilt * h, y0 + h, z + leanZ * h]), mid = /** @type {V3} */ ([c[0], y0 + h * 0.5, c[2]]);
    for (let i = 0; i < seg; i++) tri(s, vtx(i, rings), vtx(i + 1, rings), c, mid, mix(base, PALE, 0.55));
  }
}

/** A log lying on its side, its axis along `yaw` (the way the plain cylinder lay): ridged bark, moss on the shaded side and underneath, and end grain (a heart and a ring of sapwood). */
export function log(/** @type {Soup} */ s, /** @type {{ x: number, y: number, z: number, yaw: number, len: number, r: number, hex: number, seg?: number, rings?: number, seed?: number }} */ o) {
  const { x, y, z, yaw, len, r, hex, seg = 12, rings = 4, seed = 0 } = o;
  const base = rgb(hex), cs = Math.cos(yaw), sn = Math.sin(yaw), centre = /** @type {V3} */ ([x, y, z]);
  const at = (/** @type {number} */ u, /** @type {number} */ ry, /** @type {number} */ rz) => /** @type {V3} */ ([x + u * cs + rz * sn, y + ry, z - u * sn + rz * cs]);
  const ring = (/** @type {number} */ j, /** @type {number} */ k) => {
    const t = j / rings, ii = k % seg, a = (ii / seg) * Math.PI * 2;
    const rr = r * (1 + 0.05 * Math.sin(ii * 2.3 + seed) + 0.04 * (hash01(seed + ii, j, 15) - 0.5) + 0.03 * Math.sin(t * 3 + seed)); // a round trunk with a faint swell, not a polygon
    return at((t - 0.5) * len, Math.sin(a) * rr, Math.cos(a) * rr);
  };
  const rn = (/** @type {number} */ k) => { const a = ((k % seg) / seg) * Math.PI * 2; return /** @type {V3} */ ([Math.cos(a) * sn, Math.sin(a), Math.cos(a) * cs]); }; // the smooth outward normal (the axis runs along u)
  for (let j = 0; j < rings; j++) {
    for (let k = 0; k < seg; k++) {
      const kk = 0.8 + 0.2 * Math.sin(k * 2.3 + seed + 1) + (hash01(seed + k, j, 16) - 0.5) * 0.16;
      quad(s, ring(j, k), ring(j, k + 1), ring(j + 1, k + 1), ring(j + 1, k), at((j + 0.5) / rings * len - len / 2, 0, 0), tone(base, kk), 0.85, 0.5, 1, [rn(k), rn(k + 1), rn(k + 1), rn(k)]);
    }
  }
  for (const [end, dir] of /** @type {[number, number][]} */ ([[0, -1], [rings, 1]])) { // the cut ends: heart, sapwood, then the bark's own edge
    const u = (end / rings - 0.5) * len;
    const mid = (/** @type {number} */ k, /** @type {number} */ f) => { const a = ((k % seg) / seg) * Math.PI * 2; return at(u - dir * 0.012 * f, Math.sin(a) * r * f * 0.88, Math.cos(a) * r * f * 0.88); };
    const c = at(u - dir * 0.03, 0, 0);
    for (let k = 0; k < seg; k++) {
      tri(s, mid(k, 0.42), mid(k + 1, 0.42), c, centre, tone(HEART, 0.85 + hash01(seed, k, 17) * 0.2));
      quad(s, ring(end, k), ring(end, k + 1), mid(k + 1, 0.42), mid(k, 0.42), centre, tone(SAP, 0.9 + hash01(seed, k, 18) * 0.15));
    }
  }
}

/** A cleaved stone: an icosahedron pushed about, then cut by a few flat planes (the broken faces of real granite), flattened, strata running round it, a lichen crust on its top, moss low on the shaded side and dark where the water wets it. */
export function rock(/** @type {Soup} */ s, /** @type {{ x: number, y: number, z: number, r: number, hex: number, sy?: number, seed?: number, cut?: number, floor?: number, lichen?: number, moss?: number, wetH?: number, coarse?: boolean }} */ o) {
  const { x, y, z, r, hex, sy = 0.72, seed = 0, cut = 3, floor = -Infinity, lichen = 0.55, moss = 0.6, wetH = 0 } = o;
  const g = new THREE.IcosahedronGeometry(1, o.coarse ? 0 : 1), pa = g.attributes.position, base = rgb(hex);
  const planes = [];
  for (let k = 0; k < cut; k++) {
    const a = hash01(seed, k, 21) * Math.PI * 2, e = 0.15 + hash01(seed, k, 22) * 0.85, nx = Math.cos(a) * (1 - e * 0.5), nz = Math.sin(a) * (1 - e * 0.5), l = Math.hypot(nx, e, nz);
    planes.push({ n: /** @type {V3} */ ([nx / l, e / l, nz / l]), d: 0.6 + hash01(seed, k, 23) * 0.2 });
  }
  const yawS = hash01(seed, 0, 24) * Math.PI * 2, cy = Math.cos(yawS), sy2 = Math.sin(yawS), tilt = (hash01(seed, 1, 25) - 0.5) * 0.5;
  const pts = /** @type {V3[]} */ ([]);
  for (let i = 0; i < pa.count; i++) {
    let px = pa.getX(i), py = pa.getY(i), pz = pa.getZ(i);
    const k = 0.8 + 0.34 * hash01(Math.round(px * 40) + seed, Math.round(py * 40), Math.round(pz * 40)); // the same for every face that shares the corner
    px *= k; py *= k; pz *= k;
    for (const p of planes) { const ex = Math.max(0, px * p.n[0] + py * p.n[1] + pz * p.n[2] - p.d); px -= p.n[0] * ex; py -= p.n[1] * ex; pz -= p.n[2] * ex; }
    pts.push([x + (px * cy + pz * sy2) * r * 1.12, y + py * r * sy, z + (-px * sy2 + pz * cy) * r]);
  }
  g.dispose();
  const centre = /** @type {V3} */ ([x, y, z]), bands = 3 + Math.round(hash01(seed, 2, 26) * 2), bandTone = [0, 1, 2, 3, 4, 5].map((b) => 0.86 + 0.28 * hash01(seed, b, 27));
  for (let f = 0; f < pts.length; f += 3) {
    const a = pts[f], b = pts[f + 1], c = pts[f + 2];
    if (Math.max(a[1], b[1], c[1]) < floor) continue;
    const my = (a[1] + b[1] + c[1]) / 3, mx = (a[0] + b[0] + c[0]) / 3;
    const v = ((my - y) / (r * sy)) * bands * 0.5 + tilt * (mx - x) / r + 3; // strata: layers that run all the way round, tipped a little
    const k = bandTone[Math.max(0, Math.floor(v)) % 6] * (0.94 + 0.12 * hash01(seed, f, 28));
    let col = tone(base, k);
    const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    const area = Math.hypot((b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny, (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) || 1;
    const up = Math.abs(ny) / area; // 1 on a flat top
    if (up > 0.5 && hash01(seed, f, 29) < lichen) col = mix(col, LICHEN, 0.5 + 0.3 * hash01(seed, f, 30)); // the pale crust lichen grows on a sunny top
    tri(s, a, b, c, centre, col, moss, r * sy * 1.2 + y, wetH && my < y + wetH ? 0.55 : 1);
  }
}

/** A plank with rounded edges and grain bands across its face, laid along z: `w` across, `len` long, `t` thick, its top at `y + t`. */
export function plank(/** @type {Soup} */ s, /** @type {{ x: number, y: number, z: number, w: number, len: number, t: number, yaw?: number, hex: number, k?: number, seed?: number }} */ o) {
  const { x, y, z, w, len, t, yaw = 0, hex, seed = 0 } = o;
  const base = tone(rgb(hex), o.k ?? 1), cs = Math.cos(yaw), sn = Math.sin(yaw), b = Math.min(0.05, w * 0.12), hw = w / 2, hl = len / 2;
  const prof = /** @type {[number, number][]} */ ([[-hw, 0], [-hw, t - b], [-hw + b, t], [-hw / 3, t], [hw / 3, t], [hw - b, t], [hw, t - b], [hw, 0]]);
  const at = (/** @type {number} */ px, /** @type {number} */ py, /** @type {number} */ u) => /** @type {V3} */ ([x + px * cs + u * sn, y + py, z - px * sn + u * cs]);
  const centre = at(0, t / 2, 0);
  for (let i = 0; i < prof.length - 1; i++) {
    const [ax, ay] = prof[i], [bx, by] = prof[i + 1];
    const grain = 0.86 + 0.26 * hash01(seed, i, 31) + (i >= 2 && i <= 4 ? 0.06 : -0.08); // each strip of the face its own grain tone; the rounded edges darker
    quad(s, at(ax, ay, -hl), at(bx, by, -hl), at(bx, by, hl), at(ax, ay, hl), centre, tone(base, grain));
  }
  for (const u of [-hl, hl]) { // the end grain, silvered
    quad(s, at(-hw, 0, u), at(-hw, t - b, u), at(hw, t - b, u), at(hw, 0, u), centre, tone(base, 0.62));
  }
}

/** The stones the lake keeps at its edge: clusters of granite half under the water, hard against the shore, never on a path, the jetty, the canoe or dry land. Seeded: the same every time. */
export function shoreStones() {
  const rnd = mulberry32(0x57a1);
  const L = P.LAKE;
  /** @type {{ x: number, z: number, r: number, seed: number }[]} */ const out = [];
  const okWater = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => {
    if (x < L.minX + r * 0.9 || x > L.maxX - r * 0.9 || z < L.minZ + r * 0.9 || z > L.maxZ - r * 0.9) return false;
    if (L.islands.some((d) => Math.hypot(x - d.x, z - d.z) < d.r + r + 0.12)) return false; // not on land
    if (x > P.JETTY.minX - 1.4 && x < P.JETTY.maxX + 1.4 && z > P.JETTY.minZ - 1.4 && z < P.JETTY.maxZ + 1.4) return false;
    if (Math.hypot(x - P.CANOE.x, z - P.CANOE.z) < 3) return false;
    if (out.some((o) => Math.hypot(x - o.x, z - o.z) < o.r + r * 0.8)) return false;
    return P.pathGap(x, z) > 0.5;
  };
  const rims = [...[0, 1, 2, 3].map((e) => ({ edge: e })), ...L.islands.map((d) => ({ x: d.x, z: d.z, r: d.r }))];
  let id = 0;
  for (const rim of rims) {
    const tries = 'edge' in rim ? 5 : 4;
    for (let n = 0; n < tries && out.length < 11; n++) {
      const big = 0.42 + rnd() * 0.3;
      if (rnd() < 0.35) continue;
      let cx, cz;
      if ('edge' in rim) {
        const u = rnd();
        cx = rim.edge < 2 ? L.minX + u * (L.maxX - L.minX) : (rim.edge === 2 ? L.minX + big : L.maxX - big);
        cz = rim.edge < 2 ? (rim.edge === 0 ? L.maxZ - big : L.minZ + big) : L.minZ + u * (L.maxZ - L.minZ);
      } else {
        const a = rnd() * Math.PI * 2;
        cx = rim.x + Math.cos(a) * (rim.r + big + 0.12); cz = rim.z + Math.sin(a) * (rim.r + big + 0.12);
      }
      if (!okWater(cx, cz, big)) continue;
      out.push({ x: Math.round(cx * 100) / 100, z: Math.round(cz * 100) / 100, r: Math.round(big * 100) / 100, seed: id++ });
      for (let k = 0; k < 2; k++) { // its small ones beside it
        const a = rnd() * Math.PI * 2, d = big + 0.2 + rnd() * 0.25, sx = cx + Math.cos(a) * d, sz = cz + Math.sin(a) * d, sr = 0.18 + rnd() * 0.12;
        if (out.length < 11 && rnd() < 0.7 && okWater(sx, sz, sr)) out.push({ x: Math.round(sx * 100) / 100, z: Math.round(sz * 100) / 100, r: Math.round(sr * 100) / 100, seed: id++ });
      }
    }
  }
  return out;
}

/** The stage's bark and stone pieces (the logs, the fire ring, the snags, the shore stones) as ONE painted geometry per bucket, or none at lite. */
export function stageBark(/** @type {number} */ lvl) {
  const out = { stone: soup(), wood: soup(), snags: soup() };
  if (lvl <= 0) return null;
  const F = P.FIRE, rings = lvl >= 1 ? 3 : 2;
  for (let i = 0; i < 10; i++) { // the fire ring: ten stones, as before
    const a = (i / 10) * Math.PI * 2;
    rock(out.stone, { x: F.x + Math.cos(a) * 0.85, y: 0.1, z: F.z + Math.sin(a) * 0.85, r: 0.25 + hash01(i, 4, 41) * 0.06, hex: [0x8c8a94, 0x938c88, 0x7f8088][i % 3], seed: 100 + i, cut: lvl >= 1 ? 3 : 2, floor: -0.02, moss: 0.35, coarse: true });
  }
  const logHex = [0x6a4c36, 0x74563c, 0x5e4430];
  P.LOGS.forEach((l, i) => log(out.wood, { x: l.x, y: 0.27, z: l.z, yaw: l.yaw, len: 1.9, r: 0.27, hex: logHex[i % 3], seg: lvl >= 1 ? 10 : 9, rings, seed: 200 + i }));
  P.LOGS.forEach((l, i) => trunk(out.wood, { x: l.x + Math.cos(l.yaw) * (0.3 - i * 0.25), z: l.z - Math.sin(l.yaw) * (0.3 - i * 0.25), y0: 0.5, r0: 0.06, r1: 0.04, h: 0.2, hex: 0x6a4c36, seg: 8, rings: 1, flare: 0.2, ridge: 0.2, moss: 0.3, pale: 0, seed: 250 + i, broken: true })); // a broken branch stub on each
  P.SNAGS.forEach((t, i) => {
    trunk(out.snags, { x: t.x, z: t.z, r0: 0.1 * t.s, r1: 0.26 * t.s, h: 3.4 * t.s, hex: 0x756c76, seg: 10, rings: lvl >= 1 ? 3 : 2, flare: 0.6, ridge: 0.2, moss: 0.5, mossH: 1.1, pale: 0.12, seed: 300 + i, broken: true });
    for (let k = 0; k < 4; k++) { // its limbs, as the plain ones were, but bark-split
      const a = (k / 4) * Math.PI * 2 + t.x, len = (1.1 + hash01(t.x, t.z, k) * 0.6) * t.s;
      const vh = len * 0.66, lean = 0.75 / 0.66, cy = (1.9 + k * 0.42) * t.s;
      trunk(out.snags, { x: t.x + Math.cos(a) * len * 0.36 - Math.cos(a) * lean * vh / 2, z: t.z + Math.sin(a) * len * 0.36 - Math.sin(a) * lean * vh / 2, r0: 0.03, r1: 0.07 * t.s, h: vh, hex: 0x7a7480, seg: 7, rings: 1, flare: 0, ridge: 0.2, moss: 0, pale: 0.4, seed: 320 + i * 4 + k, y0: cy - vh / 2, tilt: Math.cos(a) * lean, leanZ: Math.sin(a) * lean });
    }
  });
  const stones = shoreStones();
  stones.forEach((st, i) => {
    if (lvl < 1 && i % 2) return; // low: half of them
    rock(out.stone, { x: st.x, y: 0.02 + st.r * 0.1, z: st.z, r: st.r, hex: [0x8c8a94, 0x9a948c, 0x7d7a84, 0x88847c][i % 4], seed: 400 + st.seed, cut: 3, floor: -0.12, moss: 0.5, wetH: 0.14, lichen: 0.6, coarse: st.r < 0.3 || lvl < 1 });
  });
  return out;
}

// ---- what the kit and the stage call: each answers null at lite (the plain old shape stays) -----------------------------------------
const BARK = 0x5c493c, PLANK = 0x8a6a4a, POST = 0x5c4433;
const one = (/** @type {(s: Soup) => void} */ f) => { const s = soup(); f(s); return toGeometry(s); };

/** A pine's trunk: a flared foot and ridged bark under the crown. */
export function pineTrunk(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ lvl) {
  if (lvl <= 0) return null;
  return one((o) => trunk(o, { x, z, r0: 0.25 * s, r1: 0.16 * s, h: 1.6 * s, hex: BARK, seg: 10, rings: 1, flare: 0.5, ridge: 0.2, moss: 0.8, mossH: 1.3 * s, seed: Math.round(x * 7 + z * 3) }));
}
/** A willow's trunk: bigger, leaning a little, buttressed at the foot. */
export function willowTrunk(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ hue, /** @type {number} */ lvl) {
  if (lvl <= 0) return null;
  return one((o) => trunk(o, { x, z, r0: 0.32 * s, r1: 0.2 * s, h: 2.2 * s, hex: BARK, seg: 10, rings: 2, flare: 0.7, roots: lvl >= 1 ? 3 : 2, ridge: 0.22, tilt: -(hue - 0.5) * 0.16, moss: 0.6, mossH: 1.5 * s, seed: Math.round(x * 5 + z * 11) }));
}
/** A jetty or boardwalk plank (`across` metres in x before `yaw`, `thick` thick, its base at `y`), rounded at the edges with grain bands; null below high. */
export function plankGeo(/** @type {number} */ lvl, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ across, /** @type {number} */ wide, /** @type {number} */ thick, /** @type {number} */ yaw, /** @type {number} */ k, /** @type {number} */ seed) {
  if (lvl < 1) return null;
  return one((o) => plank(o, { x, y, z, w: wide, len: across, t: thick, yaw: Math.PI / 2 + yaw, hex: PLANK, k, seed }));
}
/** A jetty post, rough-barked, dark where the lake wets it. */
export function postGeo(/** @type {number} */ lvl, /** @type {number} */ x, /** @type {number} */ z) {
  if (lvl <= 0) return null;
  return one((o) => trunk(o, { x, z, r0: 0.1, r1: 0.085, h: 0.55, y0: -0.1, hex: POST, seg: 9, rings: 2, flare: 0.1, ridge: 0.14, moss: 0.7, mossH: 0.5, seed: Math.round(x * 3 + z) }));
}
