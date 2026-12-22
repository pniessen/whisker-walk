// LAVENDER VALLEY, NATURE CORNERS: the pieces a corner is made of (lavendercorners.js places them). Every piece is flat-shaded triangles with a colour at each corner, painted into its own surface
// (bark furrows, grey-green and ochre lichen, the pale cut of a saw), never a separate lump: a fallen olive limb (a tapering, slightly bent trunk of twelve sides with two cut stubs and a pale sawn end),
// bracket fungi (half-plates stacked on the limb's path side), a snail on the wood, fallen olives and acorns, a tumbled heap of limestone (blocks of seven sides, half sunk, lichen on their tops) and a
// lark's nest in dry grass (a woven ring, a dark cup, four speckled eggs). Pure: the same numbers in, the same triangles out; no clock, no Math.random (hash01 only).
import { hash01 } from './hashmath.js';
import { mix } from './lavenderfirst.js';

/** @typedef {import('./lavenderfirst.js').Soup} Soup */
/** @typedef {[number, number, number]} V3 */
const TAU = Math.PI * 2;
const SALT = 131;

/** Two triangles for a quad a-b-c-d, a colour at each corner. */
function quad(/** @type {Soup} */ s, /** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {V3} */ d, /** @type {number[]} */ k) {
  s.tri(a, b, c, k[0], k[1], k[2]);
  s.tri(a, c, d, k[0], k[2], k[3]);
}
/** The same colour darkened by one factor in red, green and blue alike (a shaded side keeps its own colour). */
const dim = (/** @type {number} */ c, /** @type {number} */ f) => mix(0x000000, c, f);

/**
 * A fallen olive limb: `len` metres long, lying on the ground along `yaw`, thick at the root end (t = 0, torn, flared) and thinner at the sawn end (t = 1, a pale cut face), a little bent, with its underside sunk 6 cm.
 * Returns the surface point at (t, angle) so a bracket or a snail can sit exactly on the wood. @returns {(t: number, ang: number) => V3}
 */
export function limb(/** @type {Soup} */ s, /** @type {{ x: number, z: number, yaw: number, len: number, r: number, sides: number, rings: number, seed: number }} */ o) {
  const ux = Math.cos(o.yaw), uz = Math.sin(o.yaw), vx = -uz, vz = ux;
  const rad = (/** @type {number} */ t) => o.r * (1.25 - 0.5 * t + Math.max(0, 0.14 - t) * 2.2) * (1 + 0.05 * Math.sin(t * 11 + o.seed));
  const spine = (/** @type {number} */ t) => ({ along: (t - 0.5) * o.len, side: 0.16 * Math.sin(t * Math.PI) + 0.04 * Math.sin(t * 7 + o.seed), y: rad(t) * 0.9 - 0.06 + 0.07 * Math.sin(t * Math.PI * 0.8) });
  /** @type {(t: number, ang: number) => V3} */
  const at = (t, ang) => {
    const p = spine(t), r = rad(t) * (1 + 0.06 * (hash01(Math.round(t * o.rings) * 31 + Math.round((ang / TAU) * o.sides), o.seed, SALT) - 0.5));
    const lat = p.side + Math.cos(ang) * r;
    return [o.x + ux * p.along + vx * lat, p.y + Math.sin(ang) * r * 0.9, o.z + uz * p.along + vz * lat];
  };
  const colourAt = (/** @type {number} */ i, /** @type {number} */ k) => {
    const ang = (k / o.sides) * TAU, up = Math.sin(ang) * 0.5 + 0.5, h = hash01(i * 17 + k, o.seed, SALT + 1);
    let c = k % 2 ? mix(0x5e5446, 0x74685a, h) : mix(0x6f6354, 0x857866, h); // furrowed bark: dark grooves between paler ridges
    const patch = hash01(Math.floor(i / 2) * 7 + Math.floor(k / 2), o.seed, SALT + 2);
    if (up > 0.35 && patch > 0.8) c = patch > 0.9 ? mix(c, 0xb9a257, 0.7) : mix(c, 0xaeb596, 0.75); // lichen: ochre and grey-green, painted into the bark of the upper side
    if (i < 2) c = mix(c, 0x4a4036, 0.5); // the torn root end is darker
    return dim(c, 0.8 + 0.2 * up);
  };
  const n = o.sides, ring = (/** @type {number} */ i) => Array.from({ length: n }, (_, k) => at(i / o.rings, (k / n) * TAU));
  let prev = ring(0);
  for (let i = 1; i <= o.rings; i++) {
    const cur = ring(i);
    for (let k = 0; k < n; k++) { const k2 = (k + 1) % n; quad(s, prev[k], prev[k2], cur[k2], cur[k], [colourAt(i - 1, k), colourAt(i - 1, k2), colourAt(i, k2), colourAt(i, k)]); }
    prev = cur;
  }
  const first = ring(0), mid0 = spine(0), mid1 = spine(1);
  const hub = (/** @type {number} */ t, /** @type {{ along: number, side: number, y: number }} */ p) => /** @type {V3} */ ([o.x + ux * p.along + vx * p.side, p.y, o.z + uz * p.along + vz * p.side + 0 * t]);
  for (let k = 0; k < n; k++) { // the torn root end: dark, close; the sawn end: a pale face with a darker rim (the ring of the bark)
    const k2 = (k + 1) % n;
    s.tri(first[k], first[k2], hub(0, mid0), 0x4a4036, 0x4a4036, 0x2f2820);
    s.tri(prev[k], prev[k2], hub(1, mid1), 0xa8935f, 0xa8935f, k % 2 ? 0xe2d3a6 : 0xd6c594);
  }
  return at;
}

/** A cut stub: a short tapering branch from inside the limb outward and up, ending in a pale sawn face. */
export function stub(/** @type {Soup} */ s, /** @type {V3} */ from, /** @type {V3} */ to, /** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ seed) {
  const sides = 6, dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2], L = Math.hypot(dx, dy, dz);
  const ax = [dx / L, dy / L, dz / L], px = Math.abs(ax[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const e1 = [ax[1] * px[2] - ax[2] * px[1], ax[2] * px[0] - ax[0] * px[2], ax[0] * px[1] - ax[1] * px[0]], l1 = Math.hypot(e1[0], e1[1], e1[2]);
  const u = e1.map((q) => q / l1), w = [ax[1] * u[2] - ax[2] * u[1], ax[2] * u[0] - ax[0] * u[2], ax[0] * u[1] - ax[1] * u[0]];
  const ringAt = (/** @type {number} */ t, /** @type {number} */ r) => Array.from({ length: sides }, (_, k) => {
    const a = (k / sides) * TAU, c = Math.cos(a) * r, d = Math.sin(a) * r;
    return /** @type {V3} */ ([from[0] + dx * t + u[0] * c + w[0] * d, from[1] + dy * t + u[1] * c + w[1] * d, from[2] + dz * t + u[2] * c + w[2] * d]);
  });
  const a = ringAt(0, r0), b = ringAt(0.55, (r0 + r1) / 2), c = ringAt(1, r1);
  const col = (/** @type {number} */ k, /** @type {number} */ t) => mix(k % 2 ? 0x5e5446 : 0x74685a, 0x857866, t * hash01(k, seed, SALT + 3));
  for (let k = 0; k < sides; k++) {
    const k2 = (k + 1) % sides;
    quad(s, a[k], a[k2], b[k2], b[k], [col(k, 0), col(k2, 0), col(k2, 1), col(k, 1)]);
    quad(s, b[k], b[k2], c[k2], c[k], [col(k, 1), col(k2, 1), col(k2, 1), col(k, 1)]);
    s.tri(c[k], c[k2], [from[0] + dx * 1.02, from[1] + dy * 1.02, from[2] + dz * 1.02], 0xb9a574, 0xb9a574, 0xe4d6aa);
  }
}

/** A bracket fungus: a half plate growing out of the wood at `base` (a point on the surface), reaching `w` metres along the horizontal direction (nx, nz); rich brown near the wood, cream at the rim, a pale underside. 28 triangles. */
export function bracket(/** @type {Soup} */ s, /** @type {V3} */ base, /** @type {number} */ nx, /** @type {number} */ nz, /** @type {number} */ w, /** @type {number} */ seed) {
  const segs = 7, tx = -nz, tz = nx, sink = 0.025;
  const rim = (/** @type {number} */ j, /** @type {number} */ y) => {
    const a = (-1 + (2 * j) / segs) * 1.4, wj = w * (0.82 + 0.18 * hash01(j, seed, SALT + 4));
    return /** @type {V3} */ ([base[0] + (nx * Math.cos(a) * wj + tx * Math.sin(a) * wj) - nx * sink, y, base[2] + (nz * Math.cos(a) * wj + tz * Math.sin(a) * wj) - nz * sink]);
  };
  const root = /** @type {V3} */ ([base[0] - nx * sink, base[1], base[2] - nz * sink]), rootLow = /** @type {V3} */ ([root[0], base[1] - 0.02, root[2]]);
  for (let j = 0; j < segs; j++) {
    const t0 = rim(j, base[1] - 0.012), t1 = rim(j + 1, base[1] - 0.012), b0 = rim(j, base[1] - 0.034), b1 = rim(j + 1, base[1] - 0.034);
    const edge = j % 2 ? 0xd6b66c : 0xc9a45c;
    s.tri(root, t0, t1, 0x8a6a3c, edge, edge);
    s.tri(rootLow, b1, b0, 0xd9cfae, 0xefe6c8, 0xefe6c8);
    quad(s, t0, t1, b1, b0, [0xb08c4c, 0xb08c4c, 0xd6c28a, 0xd6c28a]);
  }
}

/** A snail on a surface: a coiled shell (an ovoid of five sides banded in brown on cream, leaning back) on a low grey body with two eyestalks, `size` metres long. About 56 triangles. */
export function snail(/** @type {Soup} */ s, /** @type {V3} */ at, /** @type {number} */ yaw, /** @type {number} */ size, /** @type {number} */ seed) {
  const ux = Math.cos(yaw), uz = Math.sin(yaw), vx = -uz, vz = ux, L = size;
  const P = (/** @type {number} */ a, /** @type {number} */ side, /** @type {number} */ h) => /** @type {V3} */ ([at[0] + ux * a * L + vx * side * L, at[1] + h * L, at[2] + uz * a * L + vz * side * L]);
  const body = [0xb8ab8c, 0xcdc2a4]; // a damp grey-fawn body: a long low foot, a raised head
  for (const sgn of [-1, 1]) {
    s.tri(P(-0.55, 0, 0), P(0.5, 0.2 * sgn, 0), P(0.5, 0, 0.2), body[0], body[0], body[1]);
    s.tri(P(-0.55, 0, 0), P(-0.2, 0.2 * sgn, 0.12), P(-0.55, 0, 0.12), body[0], body[1], body[1]);
    s.tri(P(0.5, 0.2 * sgn, 0), P(0.62, 0.06 * sgn, 0.22), P(0.5, 0, 0.2), body[0], body[1], body[1]);
    s.tri(P(0.62, 0.06 * sgn, 0.22), P(0.66, 0.1 * sgn, 0.5), P(0.58, 0.02 * sgn, 0.3), body[1], 0x8e8470, body[1]); // an eyestalk
  }
  const rings = [[-0.2, 0.0, 0.26, 0.0], [-0.34, 0.14, 0.42, 0.0], [-0.1, 0.0, 0.56, 0.0]], n = 5;
  const R = 0.32 + 0.04 * hash01(seed, 1, SALT + 5);
  const out = [-0.46, -0.06, 0.3].map((a, i) => Array.from({ length: n }, (_, k) => {
    const t = (k / n) * TAU, r = R * (i === 1 ? 1 : 0.62);
    return P(a + Math.cos(t) * r * 0.9, Math.sin(t) * r, rings[i][2] + Math.cos(t + 1.2) * r * 0.72 + 0.2);
  }));
  const apex = P(-0.42, 0.1, 0.78), tail = P(0.36, 0, 0.3);
  for (let k = 0; k < n; k++) {
    const k2 = (k + 1) % n, band = k % 2 ? 0x8a5f3a : 0xeae0c0;
    quad(s, out[0][k], out[0][k2], out[1][k2], out[1][k], [band, band, 0xd9ceaa, 0xd9ceaa]);
    quad(s, out[1][k], out[1][k2], out[2][k2], out[2][k], [0xd9ceaa, 0xd9ceaa, mix(band, 0xeae0c0, 0.4), mix(band, 0xeae0c0, 0.4)]);
    s.tri(out[0][k], out[0][k2], apex, band, band, 0xb89a68);
    s.tri(out[2][k], out[2][k2], tail, 0xd9ceaa, 0xd9ceaa, 0xb8ab8c);
  }
}

/** A fallen olive (or acorn when `acorn`): an ovoid of six sides and two rings lying on the ground; the olive dark green to purple, the acorn tan with a darker scaly cap. About 14 triangles. */
export function fruit(/** @type {Soup} */ s, /** @type {V3} */ at, /** @type {number} */ yaw, /** @type {number} */ r, /** @type {boolean} */ acorn, /** @type {number} */ seed) {
  const n = 6, ux = Math.cos(yaw), uz = Math.sin(yaw), vx = -uz, vz = ux, len = acorn ? 1.55 : 1.35;
  const P = (/** @type {number} */ a, /** @type {number} */ k, /** @type {number} */ q, /** @type {number} */ h) => /** @type {V3} */ ([at[0] + ux * a * r * len + vx * Math.cos(k) * q * r, at[1] + h * r + Math.sin(k) * q * r * 0.9, at[2] + uz * a * r * len + vz * Math.cos(k) * q * r]);
  const ends = [-1, 1], mids = [-0.35, 0.5].map((a) => a * 0.9);
  const dark = acorn ? 0x9a6b3a : mix(0x3f4a2c, 0x4a2f3e, hash01(seed, 3, SALT + 6)), lit = acorn ? 0xc79a58 : mix(0x6a7a3c, 0x5a4660, hash01(seed, 4, SALT + 6));
  const rings = [{ a: ends[0] * 0.9, q: 0.45 }, { a: mids[0], q: 1 }, { a: mids[1], q: 1 }, { a: ends[1] * 0.9, q: acorn ? 0.5 : 0.4 }];
  const pts = rings.map(({ a, q }) => Array.from({ length: n }, (_, k) => P(a, (k / n) * TAU, q, 0.82)));
  for (let i = 0; i < 3; i++) for (let k = 0; k < n; k++) {
    const k2 = (k + 1) % n, cap = acorn && i === 0 ? 0x6a4a2a : null, c0 = cap ?? (k % 2 ? dark : lit), c1 = cap ?? (k % 2 ? lit : dark);
    quad(s, pts[i][k], pts[i][k2], pts[i + 1][k2], pts[i + 1][k], [c0, c1, c1, c0]);
  }
  for (let k = 0; k < n; k++) s.tri(pts[3][k], pts[3][(k + 1) % n], P(1.1, 0, 0, 0.82), dark, dark, acorn ? 0x7a5230 : 0x2e3a22);
}

/** One block of limestone: a bottom ring sunk 8 cm, a wider middle ring and a smaller top ring with a cap, seven sides, jittered; pale warm limestone, the top faces lighter, a patch of ochre or grey-green lichen painted into some top faces. 35 triangles. */
export function block(/** @type {Soup} */ s, /** @type {{ x: number, z: number, w: number, h: number, yaw: number, seed: number, lean?: number }} */ o) {
  const n = 7, lean = o.lean ?? 0;
  const pt = (/** @type {number} */ k, /** @type {number} */ level) => {
    const a = o.yaw + (k / n) * TAU, j = 0.82 + 0.34 * hash01(k, o.seed, SALT + 7 + level), r = o.w * 0.5 * j * [0.9, 1, 0.66][level], y = [-0.08, o.h * 0.5, o.h][level];
    return /** @type {V3} */ ([o.x + Math.cos(a) * r + lean * y * (level / 2), y + 0.012 * hash01(k, o.seed, 21), o.z + Math.sin(a) * r * 0.82]);
  };
  const rows = [0, 1, 2].map((l) => Array.from({ length: n }, (_, k) => pt(k, l))), top = /** @type {V3} */ ([o.x + lean * o.h * 0.5, o.h * 1.04, o.z]);
  const tone = (/** @type {number} */ lv, /** @type {number} */ k) => {
    const h = hash01(k + lv * 9, o.seed, SALT + 8);
    let c = mix([0x6b6454, 0x80775f, 0x938a74][lv], [0x7a715d, 0x91886f, 0xa49b84][lv], h);
    const lich = hash01(Math.floor(k / 2) + lv * 5, o.seed, SALT + 9);
    if (lv > 0 && lich > 0.72) c = mix(c, lich > 0.88 ? 0xc4a74e : 0xa6ae8c, 0.6); // lichen on the upper faces
    return c;
  };
  for (let l = 0; l < 2; l++) for (let k = 0; k < n; k++) {
    const k2 = (k + 1) % n;
    quad(s, rows[l][k], rows[l][k2], rows[l + 1][k2], rows[l + 1][k], [tone(l, k), tone(l, k2), tone(l + 1, k2), tone(l + 1, k)]);
  }
  for (let k = 0; k < n; k++) s.tri(rows[2][k], rows[2][(k + 1) % n], top, tone(2, k), tone(2, k + 1), 0xa89f88);
}

/** A lark's nest in the grass: a woven ring of dry stems (eight segments, four sides), a dark cup and four speckled eggs. About 160 triangles. */
export function nest(/** @type {Soup} */ s, /** @type {{ x: number, z: number, r: number, seed: number }} */ o) {
  const n = 9, m = 5, R = o.r, tube = R * 0.28, y0 = 0.045;
  const at = (/** @type {number} */ k, /** @type {number} */ q) => {
    const a = (k / n) * TAU, ta = (q / m) * TAU, rr = R + Math.cos(ta) * tube * (1 + 0.15 * hash01(k * 5 + q, o.seed, SALT + 10));
    return /** @type {V3} */ ([o.x + Math.cos(a) * rr, y0 + Math.sin(ta) * tube * 0.9, o.z + Math.sin(a) * rr]);
  };
  const straw = (/** @type {number} */ k, /** @type {number} */ q) => mix([0xb9a35e, 0x9a8346, 0xd0bd7c][(k * 3 + q) % 3], 0xe0d08c, hash01(k, q, SALT + 11) * 0.5);
  for (let k = 0; k < n; k++) for (let q = 0; q < m; q++) {
    const k2 = (k + 1) % n, q2 = (q + 1) % m;
    quad(s, at(k, q), at(k2, q), at(k2, q2), at(k, q2), [straw(k, q), straw(k2, q), straw(k2, q2), straw(k, q2)]);
  }
  const cup = /** @type {V3} */ ([o.x, y0 - 0.012, o.z]);
  for (let k = 0; k < n; k++) s.tri(at(k, 3), at((k + 1) % n, 3), cup, 0x8f7a43, 0x8f7a43, 0x5b4a2a); // the dark cup inside the ring
  for (let e = 0; e < 4; e++) { // the eggs: pale, speckled with brown, a hand's breadth across the nest
    const a = o.seed + (e / 4) * TAU, d = R * 0.38, ex = o.x + Math.cos(a) * d, ez = o.z + Math.sin(a) * d, er = R * 0.2;
    const lo = Array.from({ length: 6 }, (_, k) => /** @type {V3} */ ([ex + Math.cos((k / 6) * TAU) * er * (0.85 + 0.25 * (k % 2 === 0 ? 1 : 0)), y0 + 0.01, ez + Math.sin((k / 6) * TAU) * er * 0.78]));
    const hi = Array.from({ length: 6 }, (_, k) => /** @type {V3} */ ([ex + Math.cos((k / 6) * TAU) * er * 0.5, y0 + er * 1.0, ez + Math.sin((k / 6) * TAU) * er * 0.42])), apex = /** @type {V3} */ ([ex, y0 + er * 1.25, ez]);
    for (let k = 0; k < 6; k++) {
      const k2 = (k + 1) % 6, speck = hash01(e * 6 + k, o.seed, SALT + 12) > 0.6;
      const base = speck ? 0xb59a74 : 0xe7dfc8, tint = speck ? 0xcdb68e : 0xf1ead6;
      quad(s, lo[k], lo[k2], hi[k2], hi[k], [base, base, tint, tint]);
      s.tri(hi[k], hi[k2], apex, tint, tint, 0xf5efdf);
    }
  }
}
