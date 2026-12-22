// FLOATING MARKET: NATURE CORNERS (beauty pass). Five small natural scenes close beside the walk, each one composed group (a big thing, some middle things, a few tiny finds), the kind a canal bank in warm wet country really has:
//   1. a drift log lodged against the near bank at the arrival (grey weathered wood, green waterline, bracket fungi, two empty apple-snail shells),
//   2. a mat of water-hyacinth rosettes (leaves only, each rosette from one root) with a snail shell, in the water beside it,
//   3. a fallen palm trunk on the lawn (ringed bark with moss painted into its upper skin, bracket fungi on the path side, a splintered end, a sawn end, ink-cap toadstools and river stones at its foot, a fern at each end),
//   4. a rotted palm stump (moss painted up its shaded side, shelf fungi, a ring of toadstools, a fern),
//   5. a coconut hollow at a palm's foot (fallen nuts, one sprouting, stones, a fern).
// Look only: ONE merged non-casting mesh (the logs, stump, shelves, toadstools, rosettes, nuts, stones) plus the nature kit's ferns (one more draw): two new draws, no collider (every piece lies off the walks, clear of every collider, the steps and the boats), no light, no words,
// no random draw (hash01 of the place), nothing but the ferns moves (the kit's own wind; reduced motion holds their still frame). LOW keeps a plainer shape (fewer sides, every other small piece and fern), LITE (bare, rung 7 or more) none.
// Lazy: part of the stage (floatingmarketstageb.js wraps the life slot with addNature); nothing here runs at start-up.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './floatingmarketplan.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {[number, number, number]} V3 */
export const NATURE_LIMITS = Object.freeze({ triangles: 2500, draws: 2, x: 36 });
const PI = Math.PI, TAU = PI * 2;
const WATER_Y = 0.045;

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function natureLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** The five corners: where each stands (x, z), which way its length runs (yaw; its local -z is the side facing the walk), and a radius that holds all of it. */
export const CORNERS = Object.freeze([
  Object.freeze({ id: 'driftlog', kind: 'driftlog', x: -27.5, z: 6.5, yaw: PI + 0.08, r: 1.7, zone: 'water' }),
  Object.freeze({ id: 'hyacinth', kind: 'hyacinth', x: -20.3, z: 8.15, yaw: 0, r: 1.1, zone: 'water' }),
  Object.freeze({ id: 'palmlog', kind: 'palmlog', x: -22.8, z: 13.7, yaw: -0.08, r: 2.4, zone: 'lawn' }),
  Object.freeze({ id: 'stump', kind: 'stump', x: -16.6, z: 13.75, yaw: 0.4, r: 1.1, zone: 'lawn' }),
  Object.freeze({ id: 'coconuts', kind: 'coconuts', x: -10.7, z: 14.5, yaw: 0.2, r: 1.1, zone: 'lawn' }),
]);

/** Ferns at the ends of the logs and at the stump and the palm, as kit placements. */
export function fernSpots(level = 'high') {
  if (level === 'lite') return [];
  const all = [{ x: -23.6, z: 13.55, yaw: 0.6, scale: 0.8 }, { x: -18.5, z: 14.2, yaw: 2.2, scale: 0.75 }, { x: -15.9, z: 14.45, yaw: 1.1, scale: 0.7 }, { x: -9.45, z: 15.0, yaw: 3.1, scale: 0.75 }];
  return level === 'low' ? all.filter((_, i) => i % 2 === 0) : all;
}

const _c = new THREE.Color();
/** A growing triangle soup with a flat colour per triangle (a touch lighter or darker per face), flat normals. */
function soup() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  /** @type {number[]} */ const nor = [];
  /** One triangle, wound to face away from `from` (a point inside the shape) or along `from` as a direction when `dir`. */
  function tri(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {number} */ hex, /** @type {V3} */ from, dir = false, jit = 0.04, /** @type {number[] | undefined} */ vc = undefined, /** @type {V3[] | undefined} */ vn = undefined) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const hx = dir ? from[0] : (a[0] + b[0] + c[0]) / 3 - from[0], hy = dir ? from[1] : (a[1] + b[1] + c[1]) / 3 - from[1], hz = dir ? from[2] : (a[2] + b[2] + c[2]) / 3 - from[2];
    if (nx * hx + ny * hy + nz * hz < 0) { [b, c] = [c, b]; if (vc) vc = [vc[0], vc[2], vc[1]]; if (vn) vn = [vn[0], vn[2], vn[1]]; }
    _c.setHex(hex);
    const j = (hash01(Math.round(a[0] * 97) + Math.round(c[2] * 31), Math.round(a[1] * 89) + Math.round(b[0] * 53), Math.round(b[2] * 71)) - 0.5) * jit;
    _c.offsetHSL(0, 0, j);
    [a, b, c].forEach((v, i) => { pos.push(v[0], v[1], v[2]); if (vc) _c.setHex(vc[i]); col.push(_c.r, _c.g, _c.b); const n = vn?.[i]; nor.push(n ? n[0] : NaN, n ? n[1] : 0, n ? n[2] : 0); });
  }
  return {
    tri,
    triangles: () => pos.length / 9,
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.computeVertexNormals();
      const na = g.getAttribute('normal');
      for (let i = 0; i < nor.length / 3; i++) if (!Number.isNaN(nor[i * 3])) na.setXYZ(i, nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]);
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
      return g;
    },
  };
}
/** @typedef {ReturnType<typeof soup>} Soup */
/** @typedef {(x: number, y: number, z: number) => V3} Tf */

/** A corner's local frame to the world: local x along the corner's length, -z towards the walk. */
const frame = (/** @type {{ x: number, z: number, yaw: number }} */ c) => {
  const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw);
  return /** @type {Tf} */ ((x, y, z) => [c.x + x * cy + z * sy, y, c.z - x * sy + z * cy]);
};
const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => { _c.setHex(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t))); return _c.getHex(); };
const sstep = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const MOSS = [0x7c9c52, 0x6e8e48, 0x84a05a];
const SHELF_TOP = [0xd9bd8c, 0xc99a5c, 0xb9814a, 0xe3d2a8];

/**
 * A rounded trunk: `rings` rings of `sides` points along local x from 0 to `len`, radius `r` (a wobble per point, a taper, a droop), its axis `rise` over the ground.
 * Bark colour comes from `bark`, moss is painted into every face that looks up (more on the shaded, walk-facing side `mossSide` -1 or +1 of z), `ringRows` darkens a ring of leaf scars,
 * `wet` paints a damp dark-green skirt to that height over the lower faces. Returns the ring points (for placing things on it) and the ring centres.
 */
function trunk(/** @type {Soup} */ s, /** @type {Tf} */ T, /** @type {{ len: number, r: number, rise: number, rings: number, sides: number, bark: number, scar: number, taper?: number, moss: number, mossSide: number, wet?: number, wetColour?: number, salt: number, vertical?: boolean }} */ o) {
  const { rings, sides } = o, pts = /** @type {V3[][]} */ ([]), ctr = /** @type {V3[]} */ ([]);
  for (let j = 0; j <= rings; j++) {
    const u = j / rings, along = u * o.len, rr = o.r * (1 - (o.taper ?? 0) * u) * (0.95 + 0.1 * hash01(j, 3, o.salt)), droop = 0.03 * Math.sin(u * PI * 1.3 + o.salt);
    const row = /** @type {V3[]} */ ([]);
    const c = /** @type {V3} */ (o.vertical ? [0, along, 0] : [along, o.rise + droop, 0]);
    for (let k = 0; k < sides; k++) {
      const th = (k / sides) * TAU, rk = rr * (0.9 + 0.2 * hash01(j, k, o.salt + 5)), sn = Math.sin(th), cs = Math.cos(th);
      row.push(o.vertical ? [cs * rk, along, sn * rk] : [along, c[1] + sn * rk, cs * rk]);
    }
    pts.push(row); ctr.push(c);
  }
  // one colour and one outward normal per ring point, so the bark, the damp skirt and the moss blend softly over the faces (no flat patches)
  const vcol = pts.map((row, j) => row.map((p, k) => {
    const mid = ctr[j], ny = o.vertical ? 0 : (p[1] - mid[1]) / o.r, nz = (p[2] - mid[2]) / o.r;
    const up = o.vertical ? 0.95 - 1.3 * (j / rings) : ny, side = o.vertical ? (p[2] / o.r) * -o.mossSide : -nz * o.mossSide, h = hash01(o.vertical ? 0 : j, k, o.salt + 9);
    const band = o.vertical ? 0.3 * h : Math.max(0, Math.cos(((j - 2) * TAU) / 3)) ** 2 * 0.4 + 0.05 * h;
    let hex = mix(o.bark, o.scar, band);
    const wetTop = o.wet ?? 0, wetness = wetTop > 0 ? sstep(wetTop, wetTop * 0.2, p[1] - (o.vertical ? 0 : o.rise - o.r)) : 0;
    if (wetness > 0) hex = mix(hex, o.wetColour ?? 0x5c7a3a, wetness * 0.75);
    const m = sstep(0.1, 1.0, up + 0.3 * side) * (0.8 + 0.2 * h) * o.moss;
    if (m > 0.04) hex = mix(hex, mix(MOSS[0], MOSS[1], h), Math.min(0.85, m));
    return hex;
  }));
  const vnor = pts.map((row, j) => row.map((p) => { const mid = ctr[j], n = /** @type {V3} */ (o.vertical ? [p[0] - mid[0], 0, p[2] - mid[2]] : [0, p[1] - mid[1], p[2] - mid[2]]), l = Math.hypot(n[0], n[1], n[2]) || 1, w0 = T(0, 0, 0), w1 = T(n[0] / l, n[1] / l, n[2] / l); return /** @type {V3} */ ([w1[0] - w0[0], w1[1] - w0[1], w1[2] - w0[2]]); }));
  for (let j = 0; j < rings; j++) for (let k = 0; k < sides; k++) {
    const k2 = (k + 1) % sides, a = pts[j][k], b = pts[j + 1][k], c = pts[j + 1][k2], d = pts[j][k2], out = ctr[j];
    s.tri(T(...a), T(...b), T(...c), vcol[j][k], T(...out), false, 0, [vcol[j][k], vcol[j + 1][k], vcol[j + 1][k2]], [vnor[j][k], vnor[j + 1][k], vnor[j + 1][k2]]);
    s.tri(T(...a), T(...c), T(...d), vcol[j][k], T(...out), false, 0, [vcol[j][k], vcol[j + 1][k2], vcol[j][k2]], [vnor[j][k], vnor[j + 1][k2], vnor[j][k2]]);
  }
  return { pts, ctr };
}

/** A bracket fungus: a half-disc shelf of radius R growing out of a trunk at (x, y, z) in local space, facing local direction `a` (radians from +z), drooping a little at its rim. 24 triangles. */
function shelf(/** @type {Soup} */ s, /** @type {Tf} */ T, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ a, /** @type {number} */ R, /** @type {number} */ top, /** @type {number} */ tilt = 0.12) {
  const arc = 7, th = 0.03, rim = mix(top, 0x6b4a2a, 0.55), under = 0xefe2c4, dx = Math.sin(a), dz = Math.cos(a), px = dz, pz = -dx, ctr = /** @type {V3} */ ([x - dx * 0.03, y - th / 2, z - dz * 0.03]);
  /** @type {V3[]} */ const hi = [];
  /** @type {V3[]} */ const lo = [];
  for (let i = 0; i < arc; i++) {
    const t = -PI * 0.46 + (i / (arc - 1)) * PI * 0.92, rr = R * (0.88 + 0.12 * Math.cos(t * 1.5)) * (0.94 + 0.12 * hash01(x * 7 + i, z * 7, 17)), w = Math.cos(t) * rr, sd = Math.sin(t) * rr;
    hi.push([x + dx * w + px * sd, y - tilt * (w / R) * 0.5, z + dz * w + pz * sd]);
    lo.push([x + dx * w * 0.9 + px * sd * 0.9, y - th - tilt * (w / R) * 0.5, z + dz * w * 0.9 + pz * sd * 0.9]);
  }
  const root = /** @type {V3} */ ([x - dx * 0.03, y, z - dz * 0.03]), rootLo = /** @type {V3} */ ([x - dx * 0.03, y - th, z - dz * 0.03]);
  for (let i = 0; i < arc - 1; i++) {
    s.tri(T(...root), T(...hi[i]), T(...hi[i + 1]), mix(top, rim, 0.25 * (i % 2)), [0, 1, 0], true, 0.08);
    s.tri(T(...rootLo), T(...lo[i]), T(...lo[i + 1]), under, [0, -1, 0], true, 0.05);
    s.tri(T(...hi[i]), T(...lo[i]), T(...lo[i + 1]), rim, T(...ctr)); s.tri(T(...hi[i]), T(...lo[i + 1]), T(...hi[i + 1]), rim, T(...ctr));
  }
  return 24;
}

/** A toadstool of a few centimetres: a five-sided tapering stem and a six-sided cap (round top, pale gills). `h` is the stem height. */
function toadstool(/** @type {Soup} */ s, /** @type {Tf} */ T, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ h, /** @type {number} */ cap, /** @type {number} */ gy = 0) {
  const sr = 0.011 + h * 0.06, cr = 0.03 + h * 0.3, top = gy + h, ring = /** @type {V3[]} */ ([]), foot = /** @type {V3[]} */ ([]), rim = /** @type {V3[]} */ ([]);
  for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; foot.push([x + Math.cos(a) * sr * 1.3, gy, z + Math.sin(a) * sr * 1.3]); ring.push([x + Math.cos(a) * sr, top, z + Math.sin(a) * sr]); }
  for (let k = 0; k < 5; k++) { const k2 = (k + 1) % 5; s.tri(T(...foot[k]), T(...foot[k2]), T(...ring[k2]), 0xf0eadc, T(x, gy + h / 2, z)); s.tri(T(...foot[k]), T(...ring[k2]), T(...ring[k]), 0xf0eadc, T(x, gy + h / 2, z)); }
  for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + 0.3; rim.push([x + Math.cos(a) * cr, top - cr * 0.28, z + Math.sin(a) * cr]); }
  const apex = /** @type {V3} */ ([x, top + cr * 0.45, z]), under = /** @type {V3} */ ([x, top - cr * 0.1, z]);
  for (let k = 0; k < 6; k++) { const k2 = (k + 1) % 6; s.tri(T(...apex), T(...rim[k]), T(...rim[k2]), cap, T(x, top - cr, z)); s.tri(T(...under), T(...rim[k]), T(...rim[k2]), 0xe8dcc0, [0, -1, 0], true, 0.03); }
  return 16;
}

/** A small river stone (a squashed twenty-faced pebble, part sunk). */
function pebble(/** @type {Soup} */ s, /** @type {Tf} */ T, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ hex, /** @type {number} */ salt, gy = 0) {
  const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position, cy = gy + r * 0.2;
  const at = (/** @type {number} */ i) => { const k = 0.85 + 0.3 * hash01(Math.round(p.getX(i) * 9), Math.round(p.getZ(i) * 9) + Math.round(p.getY(i) * 9), salt); return /** @type {V3} */ ([x + p.getX(i) * k * r * 1.2, Math.max(gy, cy + p.getY(i) * k * r * 0.7), z + p.getZ(i) * k * r]); };
  for (let f = 0; f < p.count / 3; f++) s.tri(T(...at(f * 3)), T(...at(f * 3 + 1)), T(...at(f * 3 + 2)), hex, T(x, cy - r * 0.2, z));
  g.dispose();
  return 20;
}

/** An empty apple-snail shell: a squat spiral of a few centimetres (a body whorl, a smaller whorl on it, a tilted dark band). 24 triangles. */
function shellSnail(/** @type {Soup} */ s, /** @type {Tf} */ T, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ gy, /** @type {number} */ yaw) {
  let n = 0;
  for (const [rr, cy, dx, hex] of /** @type {[number, number, number, number][]} */ ([[r, gy + r * 0.62, 0, 0xcdb27a], [r * 0.62, gy + r * 1.05, r * 0.35, 0xb3925a]])) {
    const ring = /** @type {V3[]} */ ([]), apex = /** @type {V3} */ ([x + Math.cos(yaw) * dx, cy + rr * 0.8, z + Math.sin(yaw) * dx]);
    for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + yaw; ring.push([x + Math.cos(yaw) * dx + Math.cos(a) * rr, cy - rr * 0.25 * (k % 2 ? 0.2 : 1), z + Math.sin(yaw) * dx + Math.sin(a) * rr]); }
    for (let k = 0; k < 6; k++) { const k2 = (k + 1) % 6; s.tri(T(...apex), T(...ring[k]), T(...ring[k2]), k % 2 ? mix(hex, 0x6a4c2a, 0.35) : hex, T(x, gy, z)); n++; s.tri(T(x + Math.cos(yaw) * dx, gy + 0.004, z + Math.sin(yaw) * dx), T(...ring[k]), T(...ring[k2]), 0x8a6a3e, [0, -1, 0], true); n++; }
  }
  return n;
}

/** One water-hyacinth rosette: `n` broad glossy leaves standing up and cupped outwards from one root a few centimetres wide, each leaf a rounded oval of four triangles. */
function rosette(/** @type {Soup} */ s, /** @type {Tf} */ T, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ sc, /** @type {number} */ n, /** @type {number} */ salt) {
  const y0 = WATER_Y - 0.004;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + hash01(x * 5, z * 5, salt) * 2 + i * 0.35, dx = Math.cos(a), dz = Math.sin(a), px = -dz, pz = dx, lean = 0.55 + 0.4 * hash01(i, salt, 3), L = (0.36 + 0.12 * hash01(i, salt, 4)) * sc, w = 0.15 * sc;
    const at = (/** @type {number} */ out, /** @type {number} */ up, /** @type {number} */ side) => /** @type {V3} */ (T(x + dx * out + px * side, y0 + up, z + dz * out + pz * side));
    const base = at(0.012, 0.004, 0), lo1 = at(L * 0.34 * lean, L * 0.36, -w), lo2 = at(L * 0.34 * lean, L * 0.36, w), hi1 = at(L * 0.72 * lean + 0.02, L * 0.66, -w * 0.82), hi2 = at(L * 0.72 * lean + 0.02, L * 0.66, w * 0.82), tip = at(L * lean + 0.05, L * 0.84, 0);
    const g1 = n % 2 ? 0x5f9a3a : 0x4f8a34, g2 = mix(g1, 0x9fcf5a, 0.3), rib = at(L * 0.5 * lean, L * 0.5, 0);
    s.tri(base, lo1, lo2, mix(g1, 0x2f5a26, 0.35), [0, 1, 0], true); s.tri(lo1, hi1, rib, g1, [0, 1, 0], true); s.tri(lo2, hi2, rib, g1, [0, 1, 0], true);
    s.tri(lo1, rib, lo2, g1, [0, 1, 0], true); s.tri(hi1, hi2, tip, g2, [0, 1, 0], true); s.tri(hi1, tip, rib, g2, [0, 1, 0], true); s.tri(hi2, tip, rib, g2, [0, 1, 0], true);
  }
  return n * 7;
}

/** One coconut: an egg of twenty faces in fibrous brown, part sunk; `young` ones are green. */
function nut(/** @type {Soup} */ s, /** @type {Tf} */ T, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ hex, /** @type {number} */ salt) {
  const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position, cs = Math.cos(yaw), sn = Math.sin(yaw);
  const at = (/** @type {number} */ i) => { const k = 0.9 + 0.2 * hash01(Math.round(p.getX(i) * 9), Math.round(p.getZ(i) * 9), salt), lx = p.getX(i) * k * 0.145, ly = p.getY(i) * k * 0.1, lz = p.getZ(i) * k * 0.1; return /** @type {V3} */ ([x + lx * cs - lz * sn, Math.max(0, 0.075 + ly), z + lx * sn + lz * cs]); };
  for (let f = 0; f < p.count / 3; f++) s.tri(T(...at(f * 3)), T(...at(f * 3 + 1)), T(...at(f * 3 + 2)), mix(hex, 0xb09060, (f % 5) * 0.06), T(x, 0.05, z));
  g.dispose();
  return 20;
}

/** Piece weights: which of a corner's small pieces LOW keeps (every other one). */
const keepSmall = (/** @type {'high' | 'low'} */ level, /** @type {number} */ i) => level === 'high' || i % 2 === 0;

/** The drift log against the bank: weathered grey wood, a green waterline, a stub of branch, bracket fungi on the walk side, two empty shells. */
function driftLog(/** @type {Soup} */ s, /** @type {Tf} */ T, /** @type {'high' | 'low'} */ level) {
  const hi = level === 'high', len = 3.5, r = 0.3;
  trunk(s, T, { len, r, rise: WATER_Y + 0.07, rings: hi ? 9 : 5, sides: hi ? 8 : 6, bark: 0x8a6a48, scar: 0x5a4430, taper: 0.18, moss: 0.35, mossSide: 1, wet: 0.14, wetColour: 0x56733a, salt: 41 });
  const out = { n: 0 };
  s.tri(T(len, WATER_Y + 0.07 + 0.01, 0.0), T(len * 0.985, WATER_Y + 0.07 + r * 0.7, 0.05), T(len * 0.985, WATER_Y + 0.07 + r * 0.4, -r * 0.8), 0xb59f78, [1, 0, 0], true);
  for (let k = 0; k < 4; k++) { const a = k * 1.7 + 0.3; s.tri(T(-0.02, WATER_Y + 0.07 + Math.sin(a) * r * 0.9, Math.cos(a) * r * 0.9), T(-0.02, WATER_Y + 0.07 + Math.sin(a + 1.2) * r * 0.9, Math.cos(a + 1.2) * r * 0.9), T(-0.17 - 0.07 * k, WATER_Y + 0.07 + Math.sin(a + 0.6) * r * 0.5, Math.cos(a + 0.6) * r * 0.5), 0xb59f78, [-1, 0, 0], true); out.n++; }
  const yTop = WATER_Y + 0.07;
  [[0.7, -0.17, 0.1], [0.95, -0.2, -0.45], [1.35, -0.15, 0.2], [1.8, -0.19, -0.1]].forEach(([x, z, y], i) => { if (keepSmall(level, i)) shelf(s, T, x, yTop + 0.12 + y * 0.6, z, PI + 0.1 * i, 0.12 + 0.03 * (i % 2), SHELF_TOP[i % 4]); });
  // a stub of branch rising from its top (tapered, sunk into the log, a pale break at the end)
  const bx = 1.55, a0 = [bx, yTop + r * 0.85, 0.02], tip = [bx + 0.18, yTop + r * 0.85 + 0.3, 0.06];
  for (let k = 0; k < 5; k++) { const th = (k / 5) * TAU, th2 = ((k + 1) / 5) * TAU; s.tri(T(a0[0] + Math.cos(th) * 0.065, a0[1] - 0.04, a0[2] + Math.sin(th) * 0.065), T(a0[0] + Math.cos(th2) * 0.065, a0[1] - 0.04, a0[2] + Math.sin(th2) * 0.065), T(tip[0] + Math.cos(th) * 0.035, tip[1], tip[2] + Math.sin(th) * 0.035), 0x7e725c, T(a0[0], a0[1], a0[2])); s.tri(T(a0[0] + Math.cos(th2) * 0.065, a0[1] - 0.04, a0[2] + Math.sin(th2) * 0.065), T(tip[0] + Math.cos(th2) * 0.035, tip[1], tip[2] + Math.sin(th2) * 0.035), T(tip[0] + Math.cos(th) * 0.035, tip[1], tip[2] + Math.sin(th) * 0.035), 0x7e725c, T(a0[0], a0[1], a0[2])); s.tri(T(tip[0] + Math.cos(th) * 0.035, tip[1], tip[2] + Math.sin(th) * 0.035), T(tip[0] + Math.cos(th2) * 0.035, tip[1], tip[2] + Math.sin(th2) * 0.035), T(tip[0], tip[1] + 0.01, tip[2]), 0xc4a674, [0, 1, 0], true); }
  if (hi) { shellSnail(s, T, 0.3, -0.5, 0.045, WATER_Y - 0.01, 0.5); shellSnail(s, T, 2.1, -0.46, 0.04, WATER_Y - 0.01, 2.1); }
}

/** A mat of hyacinth rosettes packed together at the water's edge, each from its own root, a shell among them. */
function hyacinthMat(/** @type {Soup} */ s, /** @type {Tf} */ T, /** @type {'high' | 'low'} */ level) {
  const spots = [[0, 0, 1.2], [0.4, 0.12, 1.05], [-0.38, 0.2, 1], [0.14, -0.3, 1.1], [0.74, -0.18, 0.9], [-0.7, -0.1, 0.95], [0.5, 0.48, 0.85], [-0.12, 0.56, 0.8], [1.05, 0.2, 0.75]];
  spots.forEach(([x, z, sc], i) => { if (keepSmall(level, i)) rosette(s, T, x, z * 0.35, sc, level === 'high' ? 5 : 4, 70 + i); });
}

/** The fallen palm trunk: ringed bark, moss painted on its upper skin, a splintered end and a sawn end, shelf fungi on the walk side, toadstools and river stones at its foot. */
function palmLog(/** @type {Soup} */ s, /** @type {Tf} */ T, /** @type {'high' | 'low'} */ level) {
  const hi = level === 'high', len = 3.6, r = 0.29, rise = r * 0.8;
  trunk(s, T, { len, r, rise, rings: hi ? 11 : 6, sides: hi ? 10 : 6, bark: 0xae9268, scar: 0x76603f, taper: 0.1, moss: 0.8, mossSide: 1, salt: 11 });
  const ex = len, rr = r * 0.9;
  for (let k = 0; k < (hi ? 10 : 6); k++) { const a = (k / (hi ? 10 : 6)) * TAU, a2 = ((k + 1) / (hi ? 10 : 6)) * TAU; s.tri(T(ex, rise, 0), T(ex + 0.012, rise + Math.sin(a) * rr, Math.cos(a) * rr), T(ex + 0.012, rise + Math.sin(a2) * rr, Math.cos(a2) * rr), k % 2 ? 0xc9ac7a : 0xb99a68, [1, 0, 0], true); }
  for (let k = 0; k < (hi ? 6 : 4); k++) { const a = k * 2.1 + 0.3; s.tri(T(0.02, rise + Math.sin(a) * r * 0.95, Math.cos(a) * r * 0.95), T(0.02, rise + Math.sin(a + 0.9) * r * 0.95, Math.cos(a + 0.9) * r * 0.95), T(-0.2 - 0.1 * (k % 3), rise + Math.sin(a + 0.45) * r * 0.45, Math.cos(a + 0.45) * r * 0.45), 0xb59468, [-1, 0, 0], true); }
  [[0.55, 0.12], [0.8, -0.03], [1.55, 0.2], [1.85, 0.0], [2.45, 0.14], [2.7, -0.04]].forEach(([x, y], i) => { if (keepSmall(level, i)) shelf(s, T, x, rise + y * 0.9 + 0.03, -r * 0.93, PI + 0.12 * (i % 3 - 1), 0.13 + 0.035 * (i % 3), SHELF_TOP[(i + 1) % 4]); });
  if (hi) {
    [[0.4, -0.36, 0.1, 0xe8dcc0], [0.5, -0.4, 0.075, 0xd8b088], [0.62, -0.34, 0.06, 0xe8dcc0], [2.2, -0.4, 0.09, 0xd8b088], [2.3, -0.36, 0.07, 0xe8dcc0]].forEach(([x, z, h, c]) => toadstool(s, T, x, z, h, c));
    [[1.25, -0.46, 0.09, 0x6c7168], [1.4, -0.52, 0.06, 0x85775e], [1.15, -0.55, 0.045, 0x767b70]].forEach(([x, z, rr2, c], i) => pebble(s, T, x, z, rr2, c, 20 + i));
    shellSnail(s, T, 3.0, -0.5, 0.045, 0, 1.3);
  } else {
    toadstool(s, T, 0.5, -0.4, 0.075, 0xe8dcc0); pebble(s, T, 1.3, -0.5, 0.08, 0x6c7168, 21);
  }
}

/** The rotted palm stump: a fibrous-topped column with its moss painted up the shaded side, two shelf fungi, a ring of toadstools and an empty shell. */
function stump(/** @type {Soup} */ s, /** @type {Tf} */ T, /** @type {'high' | 'low'} */ level) {
  const hi = level === 'high', h = 0.72, r = 0.36, sides = hi ? 10 : 6;
  const { pts } = trunk(s, T, { len: h, r, rise: 0, rings: hi ? 5 : 3, sides, bark: 0x7a6040, scar: 0x4f3d28, taper: -0.0, moss: 0.6, mossSide: 1, vertical: true, salt: 31 });
  const top = pts[pts.length - 1], cy = h;
  for (let k = 0; k < sides; k++) { // the broken top: jagged fibres, alternating high and low, round a paler heart
    const k2 = (k + 1) % sides, up = k % 2 ? 0.1 + 0.05 * hash01(k, 1, 33) : 0.03;
    s.tri(T(...top[k]), T(...top[k2]), T(0, cy + 0.04, 0), 0x6a4f33, [0, 1, 0], true);
    if (k % 2) s.tri(T(top[k][0], cy, top[k][2]), T(top[k2][0], cy, top[k2][2]), T(top[k][0] * 0.55, cy + up, top[k][2] * 0.55), 0x9a7a52, [0, 1, 0], true);
  }
  s.tri(T(0.07, cy + 0.045, 0.05), T(-0.07, cy + 0.045, 0.06), T(0, cy + 0.05, -0.08), 0xb59468, [0, 1, 0], true);
  shelf(s, T, 0.2, 0.34, -r * 0.93, PI + 0.2, 0.14, SHELF_TOP[1]);
  if (hi) shelf(s, T, -0.12, 0.2, -r * 0.97, PI - 0.15, 0.1, SHELF_TOP[3]);
  const ring = hi ? [[0.5, -0.12], [0.44, -0.3], [0.5, -0.46], [0.05, -0.43]] : [[0.45, -0.2], [0.3, -0.5]];
  ring.forEach(([x, z], i) => toadstool(s, T, x, z - 0.1, 0.06 + 0.035 * hash01(i, 2, 35), i % 2 ? 0xd8b088 : 0xe8dcc0));
  if (hi) shellSnail(s, T, -0.4, -0.5, 0.042, 0, 3.4);
}

/** The coconut hollow at a palm's foot: fallen nuts (one sprouting a green shoot), a few river stones. */
function coconuts(/** @type {Soup} */ s, /** @type {Tf} */ T, /** @type {'high' | 'low'} */ level) {
  const spots = [[0.0, 0.0, 0.5, 0x7b5f3c], [0.34, 0.22, 2.1, 0x8c6d45], [-0.3, 0.3, 1.2, 0x7b5f3c], [0.18, -0.3, 0.1, 0x8aa040], [0.62, -0.1, 2.8, 0x8c6d45], [-0.55, 0.05, 0.9, 0x7b5f3c]];
  spots.forEach(([x, z, yaw, c], i) => { if (keepSmall(level, i)) nut(s, T, x, z, yaw, c, 50 + i); });
  const sx = 0.0, sz = 0.0; // the sprout: two green blades from the first nut's eye
  for (const [dx, dz, hh] of [[0.05, 0.02, 0.2], [-0.04, 0.05, 0.16]]) s.tri(T(sx + 0.0, 0.15, sz), T(sx + 0.035, 0.14, sz + 0.02), T(sx + dx * 2.2, 0.15 + hh, sz + dz * 2.2), 0x8cc04a, [0, 1, 0], true, 0.1);
  if (level === 'high') [[0.75, 0.45, 0.07, 0x6c7168], [-0.7, -0.25, 0.055, 0x85775e], [0.5, 0.62, 0.045, 0x767b70]].forEach(([x, z, rr, c], i) => pebble(s, T, x, z, rr, c, 60 + i));
}

/** The pieces (and their count) for one level. */
export function natureGeometry(/** @type {'high' | 'low'} */ level) {
  const s = soup(), fn = { driftlog: driftLog, hyacinth: hyacinthMat, palmlog: palmLog, stump, coconuts };
  for (const c of CORNERS) fn[/** @type {keyof typeof fn} */ (c.kind)](s, frame(c), level);
  return { geometry: s.geometry(), triangles: s.triangles() };
}

/** The ferns' triangles per placement (HIGH 210, LOW 76: the kit's own table). */
export const FERN_TRIS = Object.freeze({ high: 210, low: 76 });

/** @typedef {ReturnType<typeof import('./floatingmarketlife.js').createFloatingMarketLife>} FmLife */
/** Adds the corners (one merged mesh and the kit's ferns) and returns the life with their update and dispose chained on. */
export function addNature(/** @type {FmLife} */ life, /** @type {{ scene?: THREE.Scene, tier?: Tier, reducedMotion?: boolean } | undefined} */ ctx) {
  const level = natureLevel(ctx?.tier), scene = ctx?.scene;
  if (!scene || level === 'lite') return life;
  const { geometry, triangles } = natureGeometry(level);
  const mesh = new THREE.Mesh(geometry, litMaterial(0xffffff, { vertexColors: true, roughness: 0.92, side: THREE.DoubleSide }));
  mesh.name = 'floatingmarket:nature';
  mesh.castShadow = false; mesh.receiveShadow = true; Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  scene.add(mesh);
  /** @type {{ object: THREE.Object3D, update(t: number, at?: { x: number, z: number }): void, dispose(): void } | null} */ let ferns = null;
  let gone = false;
  import('./natureplantflora.js').then(({ makeFern }) => { // the kit's ferns come in a lazy chunk of their own (the stage stays under its size ceiling)
    if (gone) return;
    ferns = makeFern({ placements: fernSpots(level), seed: 5, tier: level, keep: 'all', reducedMotion: !!ctx?.reducedMotion });
    ferns.object.name = 'floatingmarket:ferns';
    scene.add(ferns.object);
  });
  const still = !!ctx?.reducedMotion;
  let done = false;
  return {
    ...life,
    nature: mesh,
    natureStats: Object.freeze({ triangles: triangles + fernSpots(level).length * FERN_TRIS[level], drawCalls: 2 }),
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ at) {
      life.update(dt, t, at);
      if (!still) ferns?.update(t, at);
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      gone = true; scene.remove(mesh); geometry.dispose(); /** @type {THREE.Material} */ (mesh.material).dispose();
      if (ferns) { scene.remove(ferns.object); ferns.dispose(); }
    },
  };
}
