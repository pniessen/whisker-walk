// Red Rock Desert, the landmark stone: the two buttes at the Gap, the three arches (the freestanding arch, the Long Span, the Double Arch) and Balanced Rock, drawn as weathered sandstone
// instead of cans and pipes. Part of the lazy stage (redrockdesertstageb.js calls drawStone inside the stage's draw, which runs inside the world's withLocalUuids). No geometry or material is
// built at import. Every shape is a lofted skin of rings (uneven in radius, with ledges where a hard bed overhangs a soft one, a broad foot that grows out of the ground, a pale cap, dark
// varnish streaks, one cleft) painted one colour per face; the arches are one swept band, thick at the feet and thin and worn across the span, with strata that stay level. At each foot a
// few fallen blocks lie half sunk (all of them low, or inside the leg's own collider). No random number: hash01 of the place. No spire, no winged rock, no sacred form: plain weathering.
import * as THREE from 'three';
import * as P from './redrockdesertplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';

const BEDS = [0xa8523a, 0xae5840, 0xb45e44, 0xba6448, 0xc06a4a, 0xc6724e, 0xcc7c54, 0xd28a60]; // the sandstone beds, darkest to palest: a narrow ladder from red-brown to a paler orange
const _c = new THREE.Color();
const rgb = (/** @type {number} */ hex, m = 1) => { _c.setHex(hex); return [_c.r * m, _c.g * m, _c.b * m]; };
/** The colour of bed `k` (0 at the foot): a walk along the ladder, one rung down, level or one or two up, so neighbouring strata differ only a little in lightness and never jump from dark to pale. */
const bed = (/** @type {number} */ k, /** @type {number} */ salt) => {
  let r = 1 + Math.floor(hash01(0, salt, 41) * 4);
  for (let i = 1; i <= k; i++) { const u = hash01(i, salt, 43); r = Math.max(0, Math.min(BEDS.length - 2, r + (u < 0.25 ? -1 : u < 0.55 ? 0 : u < 0.85 ? 1 : 2))); }
  return BEDS[r];
};

/** @typedef {[number, number, number]} V3 */

/** Triangles over strips of rings (each ring an array of points), one colour per quad from `colourOf(strip, i)`; `flip[strip]` turns a strip over, `orient` lets each quad face away from its ring's middle. */
function skin(/** @type {V3[][]} */ rings, /** @type {(k: number, i: number, y: number) => number[]} */ colourOf, { flip = /** @type {boolean[]} */ ([]), orient = false } = {}) {
  /** @type {number[]} */ const pos = [], col = [];
  const tri = (/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {number[]} */ q) => { pos.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) col.push(q[0], q[1], q[2]); };
  for (let k = 0; k + 1 < rings.length; k++) {
    const A = rings[k], B = rings[k + 1], n = A.length;
    const mid = [0, 0, 0];
    for (const p of A) { mid[0] += p[0] / n; mid[1] += p[1] / n; mid[2] += p[2] / n; }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, q = colourOf(k, i, (A[i][1] + B[j][1]) / 2);
      /** @type {V3[][]} */ let t = [[A[i], B[i], A[j]], [A[j], B[i], B[j]]];
      if (flip[k]) t = t.map(([a, b, c]) => [a, c, b]);
      if (orient) {
        t = t.map(([a, b, c]) => {
          const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
          const nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0];
          const out = (a[0] - mid[0]) * nx + (a[1] - mid[1]) * ny + (a[2] - mid[2]) * nz;
          return out < 0 ? [a, c, b] : [a, b, c];
        });
      }
      for (const [a, b, c] of t) tri(a, b, c, q);
    }
  }
  return pos;
}

/** A geometry from `pos`/`col` triangle lists with flat normals, shaped like K.paint's output so it merges with the rest. */
function geoOf(/** @type {number[]} */ pos, /** @type {number[]} */ col) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}

/** Turns the triangles of `skin` and their per-triangle colours (read back from `colourOf`) into one geometry. */
function build(/** @type {V3[][]} */ rings, /** @type {(k: number, i: number, y: number) => number[]} */ colourOf, /** @type {{ flip?: boolean[], orient?: boolean, caps?: { top?: number[], bottom?: number[] } }} */ opt = {}) {
  /** @type {number[]} */ const col = [];
  const pos = skin(rings, (k, i, y) => { const q = colourOf(k, i, y); col.push(...q, ...q, ...q, ...q, ...q, ...q); return q; }, opt);
  const cap = (/** @type {V3[]} */ ring, /** @type {number} */ up, /** @type {number[]} */ q, /** @type {number} */ dome) => {
    const n = ring.length, m = [0, 0, 0];
    for (const p of ring) { m[0] += p[0] / n; m[1] += p[1] / n; m[2] += p[2] / n; }
    m[1] += dome;
    for (let i = 0; i < n; i++) {
      const a = ring[i], b = ring[(i + 1) % n];
      if (up > 0) pos.push(...a, ...m, ...b); else pos.push(...a, ...b, ...m);
      col.push(...q, ...q, ...q);
    }
  };
  if (opt.caps?.top) cap(rings[rings.length - 1], 1, opt.caps.top, 0.18);
  if (opt.caps?.bottom) cap(rings[0], -1, opt.caps.bottom, 0);
  return geoOf(pos, col);
}

/** @typedef {{ x: number, z: number, h: number, r: number, salt: number, prof: (t: number) => number, y0?: number, sides?: number, bands?: number, lean?: number, step?: number, bottom?: boolean, sx?: number, sz?: number }} MassSpec */

/** A tall stone (a butte, a pedestal, a boulder): rings from the foot to the cap, `prof(t)` the outline (1 is the radius `r`), the beds alternately proud and recessed, one cleft down one side. */
function mass(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {string} */ key, /** @type {MassSpec} */ o) {
  const { x, z, h, r, salt, prof, y0 = 0, sides = 13, bands = 6, lean = 0, step = 0.07, bottom = false, sx = 1, sz = 1 } = o; // sx, sz: an oval footprint (a broad butte, not a column)
  const la = hash01(x, z, salt) * Math.PI * 2;
  const ang = Array.from({ length: sides }, (_, i) => ((i + (hash01(i, salt, 3) - 0.5) * 0.55) / sides) * Math.PI * 2);
  const flute = Array.from({ length: sides }, (_, i) => 0.9 + 0.16 * hash01(i, salt, 77)); // each column a little proud or deep: vertical fluting
  const cleft = Math.floor(hash01(x, z, salt + 9) * sides);
  const w = Array.from({ length: bands }, (_, k) => 0.65 + hash01(x, z, salt + k * 3));
  const total = w.reduce((a, b) => a + b, 0);
  const fac = Array.from({ length: bands }, (_, k) => 1 + (hash01(x, z, salt + k * 5 + 1) - 0.5) * 2 * step + (k === bands - 1 ? 0.05 : 0)); // the last, the hard cap bed, overhangs
  const ring = (/** @type {number} */ t, /** @type {number} */ f) => {
    const ox = x + Math.cos(la) * lean * t * h, oz = z + Math.sin(la) * lean * t * h, y = y0 + t * h;
    return /** @type {V3[]} */ (ang.map((a, i) => {
      const rr = prof(t) * r * f * flute[i] * (i === cleft ? 0.8 : 1) * (1 + 0.07 * (hash01(i, Math.round(t * 60), salt) - 0.5));
      return [ox + Math.cos(a) * rr * sx, y, oz + Math.sin(a) * rr * sz];
    }));
  };
  /** @type {V3[][]} */ const rings = [];
  /** @type {{ band: number, ledge: boolean }[]} */ const meta = [];
  /** @type {boolean[]} */ const flip = [];
  let t0 = 0;
  for (let k = 0; k < bands; k++) {
    const t1 = k === bands - 1 ? 1 : t0 + w[k] / total;
    const fb = k === bands - 1 ? 0.9 : fac[k]; // the cap bed starts narrower (a neck) and ends wide
    if (k > 0) { // the step from the bed below to this one
      const up = rings[rings.length - 1], dn = ring(t0, fb);
      rings.push(dn); meta.push({ band: k, ledge: true });
      const ra = up.reduce((s, p) => s + Math.hypot((p[0] - x) / sx, (p[2] - z) / sz), 0), rb = dn.reduce((s, p) => s + Math.hypot((p[0] - x) / sx, (p[2] - z) / sz), 0);
      flip[meta.length - 1] = rb < ra; // a ledge you could stand on faces up
    } else rings.push(ring(0, 1.0));
    if (k === 0) { rings.push(ring(0.035, 1.0)); meta.push({ band: 0, ledge: false }); } // the foot, still broad
    rings.push(ring(t1, k === bands - 1 ? 1.0 : fac[k]));
    meta.push({ band: k, ledge: false });
    t0 = t1;
  }
  const colourOf = (/** @type {number} */ s, /** @type {number} */ i) => {
    const { band, ledge } = meta[s];
    let m = (0.9 + 0.2 * hash01(i, s, salt + 5)) * (0.9 + 0.2 * flute[i] * 0.5 - 0.1); // faces vary a little; the column's tone runs the full height: a varnish streak
    if (i === cleft || i === (cleft + sides - 1) % sides) m *= 0.8; // the cleft is in shadow
    if (band === 0) m *= 0.92; // the foot is stained a little darker by the rain run-off
    if (ledge) m *= 1.08;
    return rgb(bed(band, salt), band === bands - 1 ? m * 1.06 : m); // the cap bed only a little paler than the one below
  };
  const top = rgb(bed(bands - 1, salt), 1.08);
  kit.put(key, M.paint, build(rings, colourOf, { flip, caps: { top, ...(bottom ? { bottom: rgb(BEDS[2]) } : {}) } }));
}

/** The arch as one swept band along a half ellipse and down its two legs: thick, broad and uneven at the feet, thin and worn across the span; strata colours by height, so the beds stay level. */
function sweep(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {string} */ key, /** @type {{ x: number, z: number, r: number }[]} */ legs, /** @type {{ legH: number, rise: number, salt: number, thin: number, dz?: number }} */ o) {
  const [a, c] = legs, { legH, rise, salt, thin, dz = 0 } = o;
  const mx = (a.x + c.x) / 2, mz = a.z + dz, half = Math.abs(c.x - a.x) / 2, leg = a.r * 0.68;
  /** @type {number[][]} */ const path = []; // x, y, and how far from the middle (0 crown, 1 foot)
  for (const y of [-0.2, 0.45, legH * 0.55, legH * 0.85]) path.push([mx - half, y, 1]);
  const n = Math.max(7, Math.min(13, Math.round(half * 1.5)));
  for (let j = 0; j <= n; j++) { const f = Math.PI * (j / n); path.push([mx - half * Math.cos(f), legH + rise * Math.sin(f), Math.abs(Math.cos(f)) ** 1.5]); }
  for (const y of [legH * 0.85, legH * 0.55, 0.45, -0.2]) path.push([mx + half, y, 1]);
  const sec = 6;
  /** @type {V3[][]} */ const rings = path.map(([px, py, w], j) => {
    const p0 = path[Math.max(0, j - 1)], p1 = path[Math.min(path.length - 1, j + 1)];
    const tx = p1[0] - p0[0], ty = p1[1] - p0[1], tl = Math.hypot(tx, ty) || 1, nx = -ty / tl, ny = tx / tl;
    const flare = 1 + 0.25 * Math.exp(-Math.max(py, 0) / 0.7); // the foot grows out of the ground
    const T = (thin + (leg - thin) * w * w) * flare * (0.86 + 0.28 * hash01(j, salt, 13)), D = T * (1.05 + 0.55 * (1 - w)); // thickness in the arch's plane and across it
    return /** @type {V3[]} */ (Array.from({ length: sec }, (_, i) => {
      const th = ((i + (hash01(i, salt, 5) - 0.5) * 0.4) / sec) * Math.PI * 2, e = 1 + 0.11 * (hash01(i, j, salt) - 0.5) * 2 + 0.05 * Math.sin(j * 1.7 + salt);
      return [px + nx * T * Math.cos(th) * e, py + ny * T * Math.cos(th) * e, mz + D * Math.sin(th) * e];
    }));
  });
  const beds = 0.55;
  const colourOf = (/** @type {number} */ k, /** @type {number} */ i, /** @type {number} */ y) => {
    const band = Math.max(0, Math.floor((y + 0.25 + hash01(k >> 1, salt, 9) * 0.2) / beds));
    let m = 0.95 + 0.1 * hash01(i, band, salt + 3);
    if (i === 1 || i === 2) m *= 1.1; // the lit upper flank is a little bleached
    if (i === 5 || i === 6) m *= 0.84; // the soffit, in shade and rain-stained
    return rgb(bed(band, salt), m);
  };
  // three pieces (two legs, one crown, the crown a hair slimmer so it sits inside the leg tops), so each leg stands in its own footprint
  const crown = rings.slice(4, 5 + n).map((r) => { const cx = r.reduce((s, v) => s + v[0], 0) / r.length, cy = r.reduce((s, v) => s + v[1], 0) / r.length, cz = r.reduce((s, v) => s + v[2], 0) / r.length; return /** @type {V3[]} */ (r.map((v) => [cx + (v[0] - cx) * 0.97, cy + (v[1] - cy) * 0.97, cz + (v[2] - cz) * 0.97])); });
  for (const part of [rings.slice(0, 5), crown, rings.slice(4 + n)]) kit.put(key, M.paint, build(part, colourOf, { orient: true, caps: {} }));
}

/** A fallen block: a squashed, jagged lump half sunk in the ground. */
function block(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {{ x: number, z: number, w: number, h: number, yaw: number, hex: number, salt: number }} */ b) {
  const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 0.78 + 0.4 * hash01(Math.round(p.getX(i) * 9), Math.round(p.getZ(i) * 9) + Math.round(p.getY(i) * 5), b.salt); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  g.computeVertexNormals();
  kit.put('rubble', M.paint, K.paint(K.place(g, b.x, b.h * 0.2, b.z, { sx: b.w, sy: b.h, sz: b.w * 0.85, yaw: b.yaw }), b.hex, hash01(b.x, b.z, b.salt) - 0.5));
}

/** The fallen blocks at each foot, as a plain list (deterministic: for the drawing and for the contract): near ones are taller but stay inside the host's footprint, far ones lie flat (under 0.3 m). */
export function rubblePlan() {
  /** @type {{ x: number, z: number, w: number, h: number, yaw: number, hex: number, salt: number }[]} */ const out = [];
  /** @type {[{ x: number, z: number, r: number }, number, number][]} */
  const hosts = [
    ...P.BUTTES.map((t, i) => /** @type {[{ x: number, z: number, r: number }, number, number]} */ ([t, 2, 100 + i])),
    ...P.FREESTANDING_ARCH.legs.map((t, i) => /** @type {[{ x: number, z: number, r: number }, number, number]} */ ([t, 2, 120 + i])),
    ...P.LONG_SPAN.legs.map((t, i) => /** @type {[{ x: number, z: number, r: number }, number, number]} */ ([t, 2, 140 + i])),
    ...P.DOUBLE_ARCH.legs.map((t, i) => /** @type {[{ x: number, z: number, r: number }, number, number]} */ ([t, 1, 160 + i])),
    [P.BALANCED_ROCK, 3, 180],
  ];
  for (const [t, count, salt] of hosts) {
    for (let i = 0; i < count; i++) {
      const near = i % 2 === 0, a = hash01(t.x, t.z, salt + i) * Math.PI * 2;
      const d = near ? t.r * (0.8 + 0.2 * hash01(t.z, t.x, salt + i)) : t.r + 0.35 + 0.6 * hash01(t.x, i, salt);
      const x = Math.round((t.x + Math.cos(a) * d) * 100) / 100, z = Math.round((t.z + Math.sin(a) * d) * 100) / 100;
      if (P.pathGap(x, z) < 0.7) continue; // never on a path
      out.push({ x, z, w: (near ? 0.4 : 0.3) + 0.22 * hash01(x, z, 1), h: 0.13 + 0.07 * hash01(x, z, 3), yaw: hash01(x, z, 5) * 3, hex: bed(i, salt), salt: salt + i });
    }
  }
  return out;
}

/** A butte's outline: a broad foot, near-upright walls with a soft bench part way up, then a hard shoulder under the flat cap. */
const butteProf = (/** @type {number} */ t) => 0.9 + 0.1 * Math.exp(-t * 18) - 0.1 * t - 0.04 * Math.max(0, Math.sin(t * Math.PI * 2.2)) + 0.03 * Math.sin(t * 9);

/** The two Gap buttes as broad oval bodies (not columns): each keeps its plan spot's gap-side edge and grows away from the Gap along the rim, so the Gap stays as wide as the plan's. */
export function butteBodies() {
  return P.BUTTES.map((b) => { const side = b.x < P.THE_GAP.x ? -1 : 1, hx = b.r * 2.3, hz = b.r * 1.3; return { x: b.x + side * (hx - b.r), z: b.z - 0.4, hx, hz, h: b.h }; });
}

/** The broad buttes' own colliders (on top of the plan's circle at each spot): a row of circles down each oval's long middle, as wide as its short half, so no wall is walked through. */
export function butteColliders() {
  return butteBodies().flatMap((b) => { const n = 5, reach = b.hx - b.hz * 0.92; return Array.from({ length: n }, (_, i) => ({ x: Math.round((b.x - reach + (2 * reach * i) / (n - 1)) * 100) / 100, z: b.z, r: Math.round(b.hz * 1.02 * 100) / 100 })); });
}

/** Draws the buttes, the arches, Balanced Rock and the blocks at their feet into the kit. */
export function drawStone(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  butteBodies().forEach((t, i) => mass(kit, M, 'buttes', { x: t.x, z: t.z, h: t.h, r: t.hz * 0.95, sx: t.hx / t.hz, salt: 10 + i * 7, prof: butteProf, bands: 7, lean: 0.015 * (i ? -1 : 1), sides: 16, step: 0.05 }));
  const F = P.FREESTANDING_ARCH, L = P.LONG_SPAN, D = P.DOUBLE_ARCH;
  sweep(kit, M, 'arches', [...F.legs], { legH: 3.2, rise: F.span / 2 + 0.1, salt: 1, thin: 0.42 });
  sweep(kit, M, 'arches', [...L.legs], { legH: 5.5, rise: 6.5, salt: 2, thin: 0.5 }); // thin and long: the path runs under it
  sweep(kit, M, 'arches', [...D.legs], { legH: 2.2, rise: 1.6, salt: 3, thin: 0.3 });
  sweep(kit, M, 'arches', [...D.legs], { legH: 2.2, rise: 2.3, salt: 4, thin: 0.26, dz: -0.38 }); // its twin, a little behind and taller, sharing the two feet
  const B = P.BALANCED_ROCK;
  mass(kit, M, 'rocks', { x: B.x, z: B.z, h: 2.7, r: 1.0, salt: 31, bands: 4, sides: 9, step: 0.1, prof: (t) => 1.0 + 0.32 * Math.exp(-t * 11) - 0.25 * Math.sin(Math.min(t, 0.75) / 0.75 * Math.PI * 0.5) + 0.2 * Math.max(0, t - 0.75) / 0.25 }); // a broad foot, a narrow neck, a shoulder
  mass(kit, M, 'rocks', { x: B.x + 0.1, z: B.z, y0: 2.55, h: 2.0, r: 1.5, salt: 37, bands: 4, sides: 10, step: 0.02, lean: 0.1, bottom: true, prof: (t) => 0.2 + 0.8 * Math.sin(Math.PI * t) ** 0.55 }); // the boulder: sits on the neck, a rounded body with a flat top
  for (const b of rubblePlan()) block(kit, M, b);
}
