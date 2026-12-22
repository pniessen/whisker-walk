// THE PINES: ROCK AND BARK (a beauty pass: the texture of what stands there). The pines' lower trunks were smooth orange prisms, the standing stones, the Frog Stones and the Lightning Stump smooth solids of one
// tone, the fallen pine a plain tube. Here they weather the way boreal bog-forest does: a Scots-pine style fissured grey-brown bark up the lower trunk (the smooth orange upper trunk stays above it), moss on its
// north side; lichen rosettes (grey-green, pale yellow, orange), moss cushions on the tops and the north faces, hairline cracks and, on the lightning-struck stump, silvered plates of burnt bark and black fissures, on the
// glacial boulders that really lie in such a place; moss cushions along the fallen pine's ridged bark and settling round each foot.
// Look only: ONE merged non-casting mesh (one draw), every piece laid on or sunk into an existing face (no collider, perch, path or light is touched), no random number (hash01 of the place),
// nothing moves, so reduced motion shows the same frame. LOW lays half, LITE (bare, rung 7 or more) nothing. Built with the Pines (pines.js build), not at start-up.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { lin } from './dressing.js';
import { segDist } from '../segdist.js';
import { PINES_PATHS } from './pinespaths.js';
import { standingStoneData, lightningStumpData, frogStoneData } from './pineslandmarks.js';

/** @typedef {[number, number, number]} V3 */
/** @typedef {{ x: number, z: number, scale: number }} Tree */
/** @typedef {{ pos: number[], col: number[] }} Buf */
/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */

/** The things the layer dresses, written once here and checked against the built scene in test/pines.contract.test.js. */
export const STONES = Object.freeze({
  truce: Object.freeze([{ x: 9.0, z: 3.6, r: 0.4 }, { x: 12.2, z: 3.6, r: 0.4 }]), truceH: 1.25,
  stump: Object.freeze({ x: 3, z: -29 }), frog: Object.freeze({ x: -38, z: -16 }), pillar: Object.freeze({ rBottom: 0.9, rTop: 0.75, y: 1.9 }),
  boulders: Object.freeze([{ x: 4, z: -28 }, { x: -37, z: -15 }]), boulderR: 0.5, boulderY: 0.3,
  log: Object.freeze({ x: -14, z: 42, length: 5, yaw: 0.4, r: 0.42, y: 0.08 }),
});

/** 'lite' (bare or rung 7+): nothing; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function stoneLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

const TAU = Math.PI * 2, MAX_TREES = 16;
const BARK_FURROW = lin(0x2e2016), BARK_CREST = [0x6a4d38, 0x5f4531, 0x73543c, 0x574030, 0x6d5642].map(lin), TRUNK_ORANGE = lin(0x7a5230), MOSS_HI = lin(0x6f8a3c), MOSS_LO = lin(0x44582a), MOSS_DRY = lin(0x7c8a4e);
const LICHEN = [0xa9b08c, 0xbcba6c, 0xc98f3e, 0xcfcdbd, 0x9fae9a].map(lin), LICHEN_RIM = [0x7f866a, 0x8f8e4c, 0x9a6a2c, 0x9c9a8c, 0x738272].map(lin);
const LOG_CREST = [0x7d5a3a, 0x86633f, 0x70502f, 0x7a6048].map(lin), LOG_FURROW = lin(0x3a2616), CRACK = lin(0x22201c), CHAR_FISSURE = lin(0x0f0d0b);
const mixc = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mulc = (/** @type {number[]} */ a, /** @type {number} */ k) => [a[0] * k, a[1] * k, a[2] * k];
const r3 = (/** @type {number} */ v) => Math.round(v * 1000) / 1000;

const tri = (/** @type {Buf} */ o, /** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {number[]} */ ca, /** @type {number[]} */ cb = ca, /** @type {number[]} */ cc = ca) => {
  for (const [p, k] of /** @type {[V3, number[]][]} */ ([[a, ca], [b, cb], [c, cc]])) { o.pos.push(r3(p[0]), r3(p[1]), r3(p[2])); o.col.push(k[0], k[1], k[2]); }
};
const sub = (/** @type {V3} */ a, /** @type {V3} */ b) => /** @type {V3} */ ([a[0] - b[0], a[1] - b[1], a[2] - b[2]]);
const cross = (/** @type {V3} */ a, /** @type {V3} */ b) => /** @type {V3} */ ([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
const norm = (/** @type {V3} */ a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return /** @type {V3} */ ([a[0] / l, a[1] / l, a[2] / l]); };
const addv = (/** @type {V3} */ p, /** @type {V3} */ d, /** @type {number} */ k = 1) => /** @type {V3} */ ([p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k]);

// ---- bark on the pines ---------------------------------------------------------------------------------------------------------------------------------------
/** The trunk's radius at height y (scale 1): the root flare, then the slim stem tapering to the top (plants.js pineParts). */
const trunkR = (/** @type {number} */ y) => (y < 0.12 ? 0.26 - (y / 0.12) * 0.04 : y < 0.3 ? 0.22 - ((y - 0.12) / 0.18) * 0.02 : 0.2 - ((y - 0.3) / 1.3) * 0.02);

/** One plate of bark ridge along an axis: a blunt-ended raised crest with a darker furrow either side, its edges sunk into the surface and its crest a little proud. `P(u, angle, f)` gives the world point at `f` times the surface radius, at angle `ang` and along-axis `u`. */
function plate(/** @type {Buf} */ o, /** @type {(u: number, a: number, f: number) => V3} */ P, /** @type {number} */ ang, /** @type {number} */ half, /** @type {number} */ u0, /** @type {number} */ u1, /** @type {number} */ seed, /** @type {number[]} */ crest, /** @type {number[]} */ endTop, /** @type {number[]} */ furrow = BARK_FURROW, f0 = 0.88) {
  const um = u0 + (u1 - u0) * (0.4 + 0.25 * hash01(seed, 3, 902)), ch = 1.08 + 0.05 * hash01(seed, 6, 905), foot = mulc(crest, 0.6);
  const [bl, bc, br] = [P(u0, ang - half * 0.8, f0), P(u0, ang, 0.99), P(u0, ang + half * 0.8, f0)], [L, C, R] = [P(um, ang - half, 0.86), P(um, ang, ch), P(um, ang + half, 0.86)], [tl, tc, tr] = [P(u1, ang - half * 0.8, f0), P(u1, ang, 0.99), P(u1, ang + half * 0.8, f0)];
  tri(o, bl, L, C, furrow, furrow, crest); tri(o, bl, C, bc, furrow, crest, foot); tri(o, bc, C, R, foot, crest, furrow); tri(o, bc, R, br, foot, furrow, furrow);
  tri(o, L, tl, C, furrow, furrow, crest); tri(o, tl, tc, C, furrow, endTop, crest); tri(o, C, tc, R, crest, endTop, furrow); tri(o, tc, tr, R, endTop, furrow, furrow);
}

/** The pines' lower trunks: five fissured plates round each trunk (LOW: every second tree), the grey-brown lower bark that gives way to the smooth orange above; the ridges that face north and sit low go mossy. */
function trunkBark(/** @type {Buf} */ o, /** @type {readonly Tree[]} */ trees, /** @type {number} */ every) {
  for (const t of trees.filter((_, i) => i % every === 0)) {
    const a0 = hash01(t.x, t.z, 910) * TAU, n = 5, slot = TAU / n, sc = t.scale;
    const P = (/** @type {number} */ y, /** @type {number} */ a, /** @type {number} */ f) => /** @type {V3} */ ([t.x + Math.cos(a) * trunkR(y) * f * sc, y * sc, t.z + Math.sin(a) * trunkR(y) * f * sc]);
    for (let k = 0; k < n; k++) {
      const seed = t.x * 7.3 + t.z * 3.1 + k * 17, ang = a0 + k * slot + (hash01(seed, 1, 911) - 0.5) * 0.18, y0 = 0.02 + 0.22 * hash01(seed, 2, 912), y1 = 0.85 + 0.4 * hash01(seed, 3, 913);
      const mossy = -Math.sin(ang) > 0.3 && hash01(seed, 4, 914) < 0.85, base = BARK_CREST[Math.floor(hash01(seed, 4, 903) * BARK_CREST.length) % BARK_CREST.length], crest = mixc(base, BARK_FURROW, 0.05 + 0.2 * hash01(seed, 5, 904));
      plate(o, P, ang, slot * 0.78, y0, y1, seed, mossy ? mixc(crest, MOSS_LO, 0.55) : crest, mixc(crest, TRUNK_ORANGE, 0.75), mossy ? mixc(BARK_FURROW, MOSS_LO, 0.25) : BARK_FURROW);
    }
  }
}

// ---- cushions, lichen, cracks on faces -----------------------------------------------------------------------------------------------------------------------
/** A low cushion (moss, lichen) on a flat face: a fan from a raised, bright centre to a sunk, darker rim of lumpy radius. `n` is the face's outward normal, `lift` how far the middle stands proud, `sides` how many rim points. */
function cushion(/** @type {Buf} */ o, /** @type {V3} */ c, /** @type {V3} */ n, /** @type {number} */ rad, /** @type {number} */ lift, /** @type {number[]} */ hi, /** @type {number[]} */ lo, /** @type {number} */ seed, sides = 6) {
  const u = norm(cross(n, Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross(n, u), apex = addv(c, n, lift), rim = [];
  for (let k = 0; k < sides; k++) { const a = (k / sides) * TAU + hash01(seed, k, 920) * 0.5, q = rad * (0.72 + 0.5 * hash01(seed, k, 921)); rim.push(addv(addv(addv(c, u, Math.cos(a) * q), v, Math.sin(a) * q), n, 0.004)); }
  for (let k = 0; k < sides; k++) tri(o, apex, rim[k], rim[(k + 1) % sides], hi, lo, lo);
}

/** A hairline crack down a face: three points with a kink, drawn as a thin dark ribbon along the face. */
function crack(/** @type {Buf} */ o, /** @type {V3} */ c, /** @type {V3} */ n, /** @type {number} */ len, /** @type {number} */ seed, /** @type {number[]} */ colour = CRACK, w = 0.011) {
  let d = sub([0, -1, 0], [n[0] * -n[1], n[1] * -n[1], n[2] * -n[1]]);
  if (Math.hypot(d[0], d[1], d[2]) < 0.2) d = [Math.cos(seed), 0, Math.sin(seed)];
  d = norm(d);
  const side = norm(cross(n, d)), kink = (hash01(seed, 1, 930) - 0.5) * 0.12 * len, lift = 0.006;
  const pts = [addv(c, d, -len * 0.5), addv(addv(c, side, kink), n, 0.001), addv(c, d, len * 0.5)].map((p) => addv(p, n, lift));
  for (let k = 0; k < 2; k++) {
    const a = pts[k], b = pts[k + 1], wa = k === 0 ? w * 0.3 : w, wb = k === 0 ? w : w * 0.25;
    tri(o, addv(a, side, -wa), addv(a, side, wa), addv(b, side, wb), colour);
    tri(o, addv(a, side, -wa), addv(b, side, wb), addv(b, side, -wb), colour);
  }
}

/** @param {{ position: Float32Array, index: Uint16Array | Uint32Array | null }} data @param {V3} off @returns {{ a: V3, b: V3, c: V3, n: V3, cen: V3, area: number, inr: number }[]} the faces of one solid in world space */
function faces(data, off) {
  const out = [], P = data.position, idx = data.index, count = (idx ? idx.length : P.length / 3) / 3;
  const at = (/** @type {number} */ i) => { const j = idx ? idx[i] : i; return /** @type {V3} */ ([P[j * 3] + off[0], P[j * 3 + 1] + off[1], P[j * 3 + 2] + off[2]]); };
  for (let f = 0; f < count; f++) {
    const a = at(f * 3), b = at(f * 3 + 1), c = at(f * 3 + 2), cr = cross(sub(b, a), sub(c, a)), A = Math.hypot(cr[0], cr[1], cr[2]) / 2;
    if (A < 1e-4) continue;
    const e = [Math.hypot(...sub(b, a)), Math.hypot(...sub(c, b)), Math.hypot(...sub(a, c))];
    out.push({ a, b, c, n: norm(cr), cen: /** @type {V3} */ ([(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3]), area: A, inr: (2 * A) / (e[0] + e[1] + e[2]) });
  }
  return out;
}

/** What a stone gets, per face (chance of each, 0..1). */
const KINDS = {
  standing: { moss: 0.9, lichen: 0.5, crack: 0.2, mossNorth: 0.9, low: 0.6 },
  boulder: { moss: 0.9, lichen: 0.7, crack: 0.15, mossNorth: 0.9, low: 0.6 },
  frog: { moss: 0.9, lichen: 0.9, crack: 0.2, mossNorth: 0.85, low: 0.6 },
  stump: { moss: 0.3, lichen: 0, crack: 0.35, mossNorth: 0.25, low: 0.45 },
};

/** The Lightning Stump's charred bark, plated: tall silvered ridges up its ten walls (a lightning-struck pine's burnt bark weathers grey). */
function stumpRidges(/** @type {Buf} */ o, /** @type {number} */ every) {
  const { stump, pillar } = STONES, R = (/** @type {number} */ y) => (y < 0.28 ? 0.9 - (y / 0.28) * 0.09 : y < 0.75 ? 0.81 - ((y - 0.28) / 0.47) * 0.03 : 0.78 - Math.min(1, (y - 0.75) / 0.45) * 0.023);
  const P = (/** @type {number} */ y, /** @type {number} */ a, /** @type {number} */ f) => /** @type {V3} */ ([stump.x + Math.cos(a) * R(y) * f, y, stump.z + Math.sin(a) * R(y) * f]);
  const n = 8, ash = lin(0x827c72);
  for (let k = 0; k < n; k += every) {
    const a = (k / n) * TAU + (hash01(k, 1, 955) - 0.5) * 0.2, y0 = 0.04 + 0.3 * hash01(k, 2, 956), y1 = Math.min(pillar.y - 0.25, 1.1 + 0.8 * hash01(k, 3, 957));
    const c = mixc(ash, lin(0x4f4a44), hash01(k, 5, 959) * 0.7);
    plate(o, P, a, (TAU / n) * 0.62 * every, y0, y1, k, c, mulc(c, 0.75), lin(0x3a3530), 0.94);
  }
}

/** Dress the faces of one solid. `outward` points the normal away from the solid's middle (the data's winding is not trusted). */
function dressSolid(/** @type {Buf} */ o, /** @type {ReturnType<typeof faces>} */ fs, /** @type {V3} */ mid, /** @type {keyof typeof KINDS} */ kind, /** @type {number} */ every, /** @type {number} */ seed, /** @type {number} */ cap) {
  const K = KINDS[kind], start = o.pos.length;
  fs.forEach((f, i) => {
    if (f.area < 0.035 || (i % every) !== 0 || (o.pos.length - start) / 9 > cap / every) return;
    const out = (f.n[0] * (f.cen[0] - mid[0]) + f.n[1] * (f.cen[1] - mid[1]) + f.n[2] * (f.cen[2] - mid[2])) >= 0, n = out ? f.n : /** @type {V3} */ ([-f.n[0], -f.n[1], -f.n[2]]);
    if (n[1] < -0.2) return; // the underside is in the ground
    const s = seed + i * 13 + f.cen[0] * 3 + f.cen[2] * 5, up = n[1] > 0.55, north = n[2] < -0.3, side = Math.abs(n[1]) < 0.55, low = f.cen[1] < 0.5, room = f.inr * 0.58;
    const jit = (/** @type {number} */ k) => addv(f.cen, norm(sub(i % 2 ? f.a : f.b, f.cen)), room * 0.35 * hash01(s, k, 940));
    const mossy = hash01(s, 1, 941) < (up ? K.moss : north ? K.mossNorth : low ? K.low : 0.05);
    if (mossy && f.inr > 0.06) { const hi = hash01(s, 9, 947) < 0.3 ? MOSS_DRY : MOSS_HI; cushion(o, jit(1), n, Math.min(f.inr * 0.95, 0.28), 0.022, hi, mixc(hi, MOSS_LO, 0.5), s, 8); return; }
    if (side && hash01(s, 3, 943) < K.lichen && room > 0.04) {
      const k = Math.floor(hash01(s, 4, 944) * LICHEN.length) % LICHEN.length;
      cushion(o, jit(2), n, Math.min(room, 0.1 + 0.12 * hash01(s, 5, 945)), 0.012, LICHEN[k], LICHEN_RIM[k], s + 1, 6);
      if (hash01(s, 6, 946) < 0.6) cushion(o, jit(3), n, Math.min(room * 0.6, 0.06), 0.01, LICHEN[(k + 2) % LICHEN.length], LICHEN_RIM[(k + 2) % LICHEN.length], s + 2, 5);
    }
    if (side && f.area > 0.1 && hash01(s, 7, 948) < K.crack) crack(o, jit(4), n, Math.min(0.5, f.inr * 1.8), s, kind === 'stump' ? CHAR_FISSURE : CRACK, kind === 'stump' ? 0.016 : 0.011);
  });
}

/** A few moss cushions settling round a stone's foot, on the ground. */
function foot(/** @type {Buf} */ o, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ count, /** @type {number} */ seed) {
  for (let k = 0; k < count; k++) {
    const a = hash01(x + k, z, seed) * TAU, d = r * (0.9 + 0.2 * hash01(x, z + k, seed + 1)), rad = 0.12 + 0.12 * hash01(x + k, z + k, seed + 2);
    cushion(o, [x + Math.cos(a) * d, 0, z + Math.sin(a) * d], [0, 1, 0], rad, 0.034, hash01(k, x, seed + 3) < 0.3 ? MOSS_DRY : MOSS_HI, MOSS_LO, seed + k, 5);
  }
}

// ---- the fallen pine --------------------------------------------------------------------------------------------------------------------------------------
/** The fallen pine's bark (builder.fallenLog, 5 m, 12 sides, 0.42 m to 0.378 m thick, lying on the ground) ridged lengthwise, with moss cushions along its top. */
function fallenPine(/** @type {Buf} */ o, /** @type {number} */ every) {
  const L = STONES.log, cy = Math.cos(L.yaw), sy = Math.sin(L.yaw);
  const rad = (/** @type {number} */ lz) => L.r * (1 - 0.1 * ((lz + L.length / 2) / L.length));
  /** local (angle phi round the axis, z along it, radius factor) to the world */
  const W = (/** @type {number} */ phi, /** @type {number} */ lz, /** @type {number} */ f) => { const q = rad(lz) * f, lx = Math.cos(phi) * q; return /** @type {V3} */ ([L.x + lx * cy + lz * sy, L.y + Math.sin(phi) * q, L.z - lx * sy + lz * cy]); };
  for (let k = 0; k < 12; k += every) { // three rows of staggered bark ridges (the sides and the top), four along each
    const row = Math.floor(k / 4), col = k % 4, phi = [0.15, Math.PI / 2, Math.PI - 0.15][row] + (hash01(k, 1, 960) - 0.5) * 0.4, zc = -1.9 + col * 1.2 + (row % 2) * 0.5 + (hash01(k, 2, 961) - 0.5) * 0.25, len = 0.5 + 0.4 * hash01(k, 3, 962);
    const crest = mixc(LOG_CREST[k % LOG_CREST.length], LOG_FURROW, 0.1 * hash01(k, 6, 965)), mossy = row === 1 && hash01(k, 5, 964) < 0.4;
    plate(o, (z, a, f) => W(a, z, f), phi, 0.2, zc - len / 2, zc + len / 2, k + 50, mossy ? mixc(crest, MOSS_LO, 0.6) : crest, mulc(crest, 0.85), LOG_FURROW, 0.94);
  }
  for (let k = 0; k < 6; k += every) { // moss cushions along the top, each point projected on to the log's surface
    const phi = Math.PI / 2 + (hash01(k, 6, 965) - 0.5) * 1.1, lz = -L.length / 2 + 0.4 + (L.length - 0.8) * ((k + hash01(k, 7, 966) * 0.8) / 6), rr = 0.1 + 0.08 * hash01(k, 8, 967), sides = 6;
    const rim = Array.from({ length: sides }, (_, j) => { const a = (j / sides) * TAU, q = rr * (0.75 + 0.5 * hash01(k, j, 968)); return W(phi + (Math.sin(a) * q) / L.r, lz + Math.cos(a) * q, 1.008); });
    const apex = W(phi, lz, 1.09), hi = hash01(k, 9, 969) < 0.3 ? MOSS_DRY : MOSS_HI;
    for (let j = 0; j < sides; j++) tri(o, apex, rim[j], rim[(j + 1) % sides], hi, MOSS_LO, MOSS_LO);
  }
}

// ---- the plan and the mesh -----------------------------------------------------------------------------------------------------------------------------------
/** Everything the layer lays, as plain numbers, the same every walk. LITE: nothing. @param {readonly Tree[]} trees the swaying pines @param {string} level */
export function stonePlan(trees, level = 'high') {
  /** @type {Buf} */ const o = { pos: [], col: [] };
  if (level === 'lite') return o;
  const every = level === 'low' ? 2 : 1;
  trunkBark(o, [...trees].map((t) => ({ t, d: Math.min(...PINES_PATHS.map((p) => segDist(t.x, t.z, p[0], p[1], p[2], p[3]))) })).sort((p, q) => p.d - q.d || p.t.x - q.t.x).slice(0, MAX_TREES).map((e) => e.t), every); // the pines nearest the paths first
  const S = STONES;
  S.truce.forEach((t, i) => dressSolid(o, faces(standingStoneData(`truce-${i}`, t.r, S.truceH), [t.x, 0, t.z]), [t.x, S.truceH / 2, t.z], 'standing', every, 100 + i * 31, 80));
  stumpRidges(o, every); dressSolid(o, faces(lightningStumpData(S.pillar.rBottom, S.pillar.y, S.pillar.rTop), [S.stump.x, 0, S.stump.z]), [S.stump.x, S.pillar.y / 2, S.stump.z], 'stump', every, 200, 100);
  dressSolid(o, faces(frogStoneData(S.pillar.rBottom, S.pillar.y), [S.frog.x, 0, S.frog.z]), [S.frog.x, S.pillar.y / 2, S.frog.z], 'frog', every, 300, 200);
  const dodeca = new THREE.DodecahedronGeometry(S.boulderR, 0), dp = dodeca.attributes.position.array;
  S.boulders.forEach((b, i) => dressSolid(o, faces({ position: /** @type {Float32Array} */ (dp), index: null }, [b.x, S.boulderY, b.z]), [b.x, S.boulderY, b.z], 'boulder', every, 400 + i * 37, 70));
  dodeca.dispose();
  for (const [x, z, r, n, sd] of /** @type {[number, number, number, number, number][]} */ ([...S.truce.map((t, i) => [t.x, t.z, t.r, 3, 970 + i]), [S.stump.x, S.stump.z, 0.85, 3, 972], [S.frog.x, S.frog.z, 0.9, 4, 973], ...S.boulders.map((b, i) => [b.x, b.z, 0.5, 2, 974 + i])])) foot(o, x, z, r, Math.floor(n / every), sd);
  fallenPine(o, every);
  return o;
}

/** The layer's one geometry. */
export function stoneGeometry(/** @type {Buf} */ plan) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(plan.pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(plan.col, 3));
  g.computeVertexNormals();
  return g;
}

/** Adds the layer to a scene (null when LITE lays nothing). Called from the Pines' build, which hands it the swaying pines and the walk's tier. */
export function addPinesStone(/** @type {THREE.Scene} */ scene, /** @type {readonly Tree[]} */ trees, /** @type {Tier} */ tier) {
  const plan = stonePlan(trees, stoneLevel(tier));
  if (!plan.pos.length) return null;
  const geo = stoneGeometry(plan), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.96, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'pines:rockbark';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false; // one box round the whole forest is the whole forest anyway
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  scene.add(mesh);
  return mesh;
}
