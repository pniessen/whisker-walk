import { hash01 } from './hashmath.js';
import { lin, smoothstep, clamp01 } from './dressing.js';

/** @typedef {import('./dressing.js').Tris} Tris */
/** @typedef {number[]} V3 */

// Shapes for the River's nature corners (rivercorners.js): round things made as one smooth grid each, painted by vertex colour. Moss is not a lump on top:
// it is a green that takes over the upper, damper skin of the wood or stone, with the surface itself swelling a centimetre or two where it grows thick.
// Every shape sits a little into the ground. Seeded only (hash01), no Math.random.

/** Soft value noise, 0..1, smooth in x and z (a few hash corners blended). @param {number} x @param {number} z @param {number} salt */
export function vnoise(x, z, salt) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = hash01(xi, zi, salt), b = hash01(xi + 1, zi, salt), c = hash01(xi, zi + 1, salt), d = hash01(xi + 1, zi + 1, salt);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}

/** @param {V3} a @param {V3} b @param {number} t */
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** @param {V3} c @param {number} k */
export const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

export const COL = {
  bark: lin(0x74583e), barkDark: lin(0x3d2f24), barkPale: lin(0x7a6450), wood: lin(0xd8c398), ring: lin(0xa98a58), heart: lin(0x8a6a44), rot: lin(0x4a3a2c),
  moss: lin(0x5d8a35), mossDeep: lin(0x46702e), mossBright: lin(0x78a042),
  stone: lin(0x8f8b82), stoneDark: lin(0x6c6a64), stonePale: lin(0xa9a59a), stoneWarm: lin(0x9a8f7e),
  shelfTop: lin(0xc8924a), shelfBand: lin(0x8c5a2c), shelfRim: lin(0xeadfc2), shelfUnder: lin(0xeee4cb),
  cap: lin(0xb48a58), capDark: lin(0x8a6038), capOrange: lin(0xd47a30), stem: lin(0xe8dfc8), gill: lin(0xcdb592),
  twig: lin(0x7b6244), twigDark: lin(0x4e3c2a), lining: lin(0xb9a97d),
  egg: lin(0xb7d1c0), eggSpot: lin(0x7e8a6a),
  shell: lin(0xcdb98e), shellBand: lin(0x7a5a38),
};

/** @param {Tris} t @param {V3} p @param {V3} n @param {V3} c */
const put = (t, p, n, c) => t.v(p[0], p[1], p[2], n, c);

/**
 * A grid surface: `nu` columns round (closed) or across, `nv + 1` rows, smooth normals, colours per vertex.
 * P(u, v) gives the point, C(point, normal, u, v) the colour. The faces look away from the shape's own middle
 * (or, with `dir`, along that direction: for a flat end).
 * @param {Tris} t @param {number} nu @param {number} nv @param {(u: number, v: number) => V3} P
 * @param {(p: V3, n: V3, u: number, v: number) => V3} C @param {{ closed?: boolean, dir?: V3 }} [o]
 */
export function surface(t, nu, nv, P, C, { closed = true, dir } = {}) {
  const cols = closed ? nu : nu + 1;
  const pts = /** @type {V3[]} */ ([]);
  for (let j = 0; j <= nv; j++) for (let i = 0; i < cols; i++) pts.push(P(i / nu, j / nv));
  const at = (/** @type {number} */ i, /** @type {number} */ j) => pts[Math.max(0, Math.min(nv, j)) * cols + (closed ? (i + cols) % cols : Math.max(0, Math.min(cols - 1, i)))];
  const nrm = pts.map((p, k) => {
    const i = k % cols, j = Math.floor(k / cols);
    const du = [0, 1, 2].map((a) => at(i + 1, j)[a] - at(i - 1, j)[a]);
    const dv = [0, 1, 2].map((a) => at(i, j + 1)[a] - at(i, j - 1)[a]);
    const n = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]];
    let l = Math.hypot(n[0], n[1], n[2]);
    if (l < 1e-9) { // a pole: the row beside it is a ring; point away from that ring's middle
      const jn = j === 0 ? 1 : nv - 1, c = [0, 0, 0];
      for (let ii = 0; ii < cols; ii++) for (let a = 0; a < 3; a++) c[a] += pts[jn * cols + ii][a] / cols;
      const d = [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
      l = Math.hypot(d[0], d[1], d[2]) || 1;
      return [d[0] / l, d[1] / l, d[2] / l];
    }
    return [n[0] / l, n[1] / l, n[2] / l];
  });
  // face outward: away from the middle of the shape, or along `dir`
  const mid = [0, 0, 0];
  for (const p of pts) for (let a = 0; a < 3; a++) mid[a] += p[a] / pts.length;
  let score = 0;
  pts.forEach((p, k) => { score += dir ? nrm[k][0] * dir[0] + nrm[k][1] * dir[1] + nrm[k][2] * dir[2] : nrm[k][0] * (p[0] - mid[0]) + nrm[k][1] * (p[1] - mid[1]) + nrm[k][2] * (p[2] - mid[2]); });
  const flip = score < 0;
  if (flip) for (const n of nrm) { n[0] = -n[0]; n[1] = -n[1]; n[2] = -n[2]; }
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const i1 = closed ? (i + 1) % cols : i + 1;
      const a = j * cols + i, b = j * cols + i1, c = (j + 1) * cols + i1, d = (j + 1) * cols + i;
      const quad = flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d];
      for (const k of quad) put(t, pts[k], nrm[k], C(pts[k], nrm[k], (k % cols) / nu, Math.floor(k / cols) / nv));
    }
  }
}

/**
 * Moss amount 0..1 for a spot on a round thing: damp upper skin, in patches (never a flat stripe).
 * @param {V3} p @param {V3} n @param {number} salt @param {number} [bias]
 */
export function mossAt(p, n, salt, bias = 0) {
  const patch = vnoise(p[0] * 3.1 + p[1] * 1.7, p[2] * 3.1, salt) * 0.65 + vnoise(p[0] * 9, p[2] * 9 + p[1] * 5, salt + 5) * 0.35;
  const up = n[1] * 0.75 + 0.25; // upper skin holds it, the sides a little, the underside none
  return clamp01(smoothstep(0.38, 0.7, patch + up * 0.55 + bias - 0.4));
}

/** The painted colour of a mossy surface: base colour, moss over it by amount m (deep and bright moss varied by noise). @param {V3} base @param {number} m @param {V3} p @param {number} salt */
export function paintMoss(base, m, p, salt) {
  if (m <= 0.01) return base;
  const tone = vnoise(p[0] * 14 + p[2] * 3, p[1] * 11 + p[2] * 14, salt + 9);
  const moss = mix(mix(COL.mossDeep, COL.moss, tone), COL.mossBright, smoothstep(0.62, 0.95, tone) * 0.5);
  return mix(base, moss, m);
}

/**
 * A fallen log: a rounded trunk lying along the ground from `a` to `b` (x, z), tapering from `r0` to `r1`, sunk 6 cm into the earth, bark
 * ridged and mossy on the upper skin, the thick end a sawn-and-weathered face with growth rings, the thin end broken and rotten.
 * Returns the surface points' helper `at(v, u)` so brackets and finds can sit on the bark.
 * @param {Tris} t @param {number[]} a @param {number[]} b @param {number} r0 @param {number} r1 @param {number} salt @param {number} nu @param {number} nv
 */
export function logBody(t, a, b, r0, r1, salt, nu, nv) {
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
  const ax = dx / len, az = dz / len; // along
  const sx = -az, sz = ax; // sideways
  const SINK = 0.06;
  const radius = (/** @type {number} */ v, /** @type {number} */ u) => {
    const r = r0 + (r1 - r0) * v;
    const ridge = Math.sin(u * Math.PI * 2 * 9 + vnoise(v * 6, u * 4, salt) * 5) * 0.011 + (vnoise(v * 14, u * 9, salt + 3) - 0.5) * 0.02;
    return r + ridge;
  };
  const centre = (/** @type {number} */ v) => /** @type {V3} */ ([a[0] + dx * v, r0 + (r1 - r0) * v - SINK, a[1] + dz * v]);
  /** the surface point at v along, u round (u 0.25 = straight up) @param {number} v @param {number} u */
  const at = (v, u) => {
    const c = centre(v), ang = u * Math.PI * 2;
    const up = Math.sin(ang), side = Math.cos(ang);
    const base = radius(v, u);
    // moss swells where it grows thick
    const p0 = /** @type {V3} */ ([c[0] + sx * side * base, c[1] + up * base, c[2] + sz * side * base]);
    const m = mossAt(p0, [side * sx, up, side * sz], salt, 0.05);
    const r = base + m * 0.016 * vnoise(v * 20, u * 12, salt + 1);
    return /** @type {V3} */ ([c[0] + sx * side * r, c[1] + up * r, c[2] + sz * side * r]);
  };
  const along = [ax, 0, az];
  surface(t, nu, nv, (u, v) => at(v, u), (p, n, u, v) => {
    const m = mossAt(p, n, salt, 0.05);
    const worn = vnoise(p[0] * 7 + p[2] * 7, p[1] * 11, salt + 2);
    let base = mix(COL.bark, COL.barkPale, smoothstep(0.55, 0.9, worn) * 0.6);
    base = mix(base, COL.barkDark, smoothstep(0.1, 0.4, 0.5 - worn) * 0.5 + (1 - clamp01(n[1] * 0.5 + 0.5)) * 0.35);
    return paintMoss(base, m, p, salt);
  });
  // the two ends
  for (const [v, thick] of /** @type {[number, boolean][]} */ ([[0, true], [1, false]])) {
    const c = centre(v), face = thick ? -1 : 1;
    const rows = 3;
    surface(t, nu, rows, (u, w) => {
      const ang = u * Math.PI * 2;
      const rr = radius(v, u) * (1 - w) * 0.98;
      const bulge = thick ? 0 : Math.sin(u * 17 + salt) * 0.02 * (1 - w) + (vnoise(u * 5, 1, salt + 4) - 0.5) * 0.06 * (1 - w) * (1 - w);
      return /** @type {V3} */ ([c[0] + sx * Math.cos(ang) * rr + along[0] * face * (-bulge * 1.3 + (thick ? 0 : 0) + (w > 0 ? 0 : 0)), c[1] + Math.sin(ang) * rr, c[2] + sz * Math.cos(ang) * rr + along[2] * face * (-bulge * 1.3)]);
    }, (p, n, u, w) => {
      if (!thick) return mix(mix(COL.rot, COL.heart, 0.3 + 0.4 * vnoise(p[0] * 20, p[2] * 20, salt + 6)), COL.barkDark, w < 0.34 ? 0 : 0.0);
      const ringBand = Math.floor(w * 9 + vnoise(u * 6, 2, salt) * 0.6) % 2; // growth rings, a pale and a darker band in turn
      const col = w < 0.25 ? COL.bark : mix(ringBand ? COL.wood : COL.ring, COL.heart, smoothstep(0.7, 1, w) * 0.6);
      return paintMoss(col, mossAt(p, n, salt + 7, -0.1) * 0.5 * (1 - w), p, salt);
    }, { closed: true, dir: [along[0] * face, 0, along[2] * face] });
  }
  return { at, len, ax, az, sx, sz, centre, radius };
}

/**
 * A bracket fungus (a shelf) growing out of a surface: a half-fan of cream-and-ochre flesh, banded towards its edge, its underside pale.
 * `p` is a spot on the bark, `n` the way it faces out (horizontal), `tangent` the way its edge runs; `R` how far it sticks out.
 * @param {Tris} t @param {V3} p @param {V3} n @param {V3} tangent @param {number} R @param {number} salt
 */
export function bracket(t, p, n, tangent, R, salt) {
  const K = 6, H = 0.016 + R * 0.12; // sectors, thickness
  const top = [], rim = [];
  const q = (/** @type {number} */ k, /** @type {number} */ f, /** @type {number} */ lift) => {
    const th = -Math.PI / 2 + (Math.PI * k) / K;
    const out = Math.cos(th) * R * f * (1 + 0.08 * Math.sin(k * 2.3 + salt));
    const sideways = Math.sin(th) * R * 1.12 * f;
    const droop = -0.1 * out * out / R; // the edge sags a little
    return /** @type {V3} */ ([p[0] + n[0] * (out - 0.02) + tangent[0] * sideways, p[1] + lift + droop, p[2] + n[2] * (out - 0.02) + tangent[2] * sideways]);
  };
  for (let k = 0; k <= K; k++) { top.push([q(k, 0.62, H * 0.5 + 0.004), q(k, 1, H * 0.5 - 0.004), q(k, 1, -H * 0.5)]); rim.push(q(k, 1, -H * 0.5)); }
  const base = /** @type {V3} */ ([p[0] - n[0] * 0.02, p[1] + H * 0.5, p[2] - n[2] * 0.02]);
  const baseLow = /** @type {V3} */ ([p[0] - n[0] * 0.02, p[1] - H * 0.5, p[2] - n[2] * 0.02]);
  const UPV = [0, 1, 0], DOWN = [0, -1, 0];
  const tone = 0.85 + 0.25 * hash01(p[0], p[2], salt);
  const topCol = shade(COL.shelfTop, tone), bandCol = shade(COL.shelfBand, tone);
  for (let k = 0; k < K; k++) {
    const [i0, o0] = [top[k][0], top[k][1]], [i1, o1] = [top[k + 1][0], top[k + 1][1]];
    put(t, base, UPV, topCol); put(t, i0, UPV, topCol); put(t, i1, UPV, topCol);
    // inner ring to outer: ochre fading to a dark band, then the pale rim
    put(t, i0, UPV, topCol); put(t, o0, UPV, bandCol); put(t, o1, UPV, bandCol);
    put(t, i0, UPV, topCol); put(t, o1, UPV, bandCol); put(t, i1, UPV, topCol);
    // the edge, a thin cream wall
    const e0 = top[k][2], e1 = top[k + 1][2], rn = [(o0[0] - p[0]) * 0.5 + n[0], 0.05, (o0[2] - p[2]) * 0.5 + n[2]];
    const rl = Math.hypot(rn[0], rn[1], rn[2]) || 1, rnn = [rn[0] / rl, rn[1] / rl, rn[2] / rl];
    put(t, o0, rnn, COL.shelfRim); put(t, e0, rnn, COL.shelfRim); put(t, e1, rnn, COL.shelfRim);
    put(t, o0, rnn, COL.shelfRim); put(t, e1, rnn, COL.shelfRim); put(t, o1, rnn, COL.shelfRim);
    // the underside, pale, facing down
    put(t, baseLow, DOWN, COL.shelfUnder); put(t, e1, DOWN, COL.shelfUnder); put(t, e0, DOWN, COL.shelfUnder);
  }
}

/**
 * A toadstool: a stem and a domed cap, built as one lathe. `lean` tips it a little.
 * @param {Tris} t @param {number} x @param {number} y @param {number} z @param {number} h @param {number} R @param {V3} capCol @param {number} lean @param {number} nu
 */
export function toadstool(t, x, y, z, h, R, capCol, lean, nu = 6) {
  const sx = Math.sin(lean), cz = Math.cos(lean);
  // profile: [radius, height] from the foot up, then the cap's dome
  const prof = [[0.2 * R, -0.01], [0.17 * R, h * 0.5], [0.2 * R, h * 0.9], [R, h * 1.04], [0.8 * R, h * 1.28], [0, h * 1.4]];
  const rows = prof.length - 1;
  surface(t, nu, rows, (u, v) => {
    const [rr, hh] = prof[Math.round(v * rows)];
    const ang = u * Math.PI * 2;
    return /** @type {V3} */ ([x + Math.cos(ang) * rr + sx * hh * 0.5, y + hh * cz, z + Math.sin(ang) * rr]);
  }, (p, n, u, v) => {
    const j = Math.round(v * rows);
    if (j <= 2) return COL.stem;
    if (j === 3) return COL.gill;
    return mix(capCol, shade(capCol, 0.78), smoothstep(0.7, 1, v) * 0.5);
  });
}

/**
 * A rounded lump (a stone, an egg, a shell): an ellipsoid with a seeded wobble, sunk by `sink` (its lowest ring clipped to the ground by flattening).
 * `paint(p, n)` gives its colour. @param {Tris} t @param {number} x @param {number} y @param {number} z @param {number} rx @param {number} ry @param {number} rz
 * @param {number} nu @param {number} nv @param {number} salt @param {(p: V3, n: V3) => V3} paint @param {{ wobble?: number, yaw?: number, flat?: number }} [o]
 */
export function lump(t, x, y, z, rx, ry, rz, nu, nv, salt, paint, { wobble = 0.12, yaw = 0, flat = 0 } = {}) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  surface(t, nu, nv, (u, v) => {
    const th = v * Math.PI, ang = u * Math.PI * 2;
    const w = 1 + wobble * (vnoise(Math.cos(ang) * 2 + 5, Math.sin(ang) * 2 + th * 1.5, salt) - 0.5) * 2;
    let ex = Math.sin(th) * Math.cos(ang) * rx * w, ez = Math.sin(th) * Math.sin(ang) * rz * w, ey = -Math.cos(th) * ry * w;
    if (ey < -ry * (1 - flat)) ey = -ry * (1 - flat) + (ey + ry * (1 - flat)) * 0.25; // a flat bed for it to rest on
    return /** @type {V3} */ ([x + ex * cy - ez * sy, y + ey, z + ex * sy + ez * cy]);
  }, (p, n) => paint(p, n));
}
