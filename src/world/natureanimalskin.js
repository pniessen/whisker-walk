// =============================================================================
// THE NATURE KIT, ANIMALS (skin): the one way the kit makes an animal's surface. A SKIN is lofted along a path from a short table of rings (where each ring is,
// how wide, how high above and below its centre), so a belly, chest, neck and head are ONE joined, smooth shape; a leg, an ear or a tail is a smaller loft whose
// first ring lies buried inside the body, weighted to the body's bone, so it grows out of it with no gap and no ball at the joint.
// Every vertex carries two bones and a weight (natureanimalpose.js bends the skin with them) and a colour (soft markings: the colour is mixed per vertex,
// so a pale belly or a dark tip fades over a ring or two). Plain numbers, no THREE: natureanimals.js draws it.
// =============================================================================

/** @typedef {{ pos: number[], hex: number[], index: number[], bone: number[], wt: number[] }} Skin */
/** One ring of a loft: centre `p`, half width `w`, height `h` above the centre and `h * lo` below it, its two bones [a, b] and the weight of b, and `u` (0 .. 1 along its piece, for markings). `n` (optional): the ring's plane normal, when it should not simply face along the path. */
/** @typedef {{ p: number[], w: number, h: number, lo?: number, u: number, a: number, b: number, k: number, n?: number[] | null }} Ring */
/** What a colour function is told about a vertex: u along the piece, `around` 0 on top .. 1 underneath, `side` -1 left / +1 right, and the vertex's place. */
/** @typedef {(u: number, around: number, side: number, x: number, y: number, z: number, ring: number, i: number) => number} Paint */

/** An empty skin. */
export const skin = () => /** @type {Skin} */ ({ pos: [], hex: [], index: [], bone: [], wt: [] });

/** Append skin `b` to skin `a` (indices shifted). */
export function join(/** @type {Skin} */ a, /** @type {Skin} */ b) {
  const at = a.pos.length / 3;
  for (let i = 0; i < b.pos.length; i++) a.pos.push(b.pos[i]);
  for (let i = 0; i < b.hex.length; i++) a.hex.push(b.hex[i]);
  for (let i = 0; i < b.bone.length; i++) a.bone.push(b.bone[i]);
  for (let i = 0; i < b.wt.length; i++) a.wt.push(b.wt[i]);
  for (let i = 0; i < b.index.length; i++) a.index.push(b.index[i] + at);
  return a;
}

const sub = (/** @type {number[]} */ a, /** @type {number[]} */ b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (/** @type {number[]} */ a, /** @type {number[]} */ b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (/** @type {number[]} */ a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a || 1e-9))); return k * k * (3 - 2 * k); };
/** Mix two 0xrrggbb colours, k 0 .. 1. */
export function mixHex(/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const ch = (/** @type {number} */ s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

/** One knot of a path before it is sampled: the ring's numbers, and `s` (where it lies along the animal, for its bones). */
/** @typedef {{ p: number[], w: number, h: number, lo?: number, s: number, n?: number[] | null }} Knot */

/**
 * Sample a smooth path through knots (Catmull-Rom for the centre, the widths and heights), `per` rings between each two knots (or `per(i)` for segment i), so
 * a short table of knots gives a rounded shape. `bones(s)` gives each ring its two bones and weight; each ring's knot coordinate `s` is pushed to `ss`.
 * @param {Knot[]} knots @param {number | ((i: number) => number)} per @param {(s: number) => number[]} bones @param {number[]} [ss]
 * @returns {Ring[]}
 */
export function sampleKnots(knots, per, bones, ss) {
  const n = knots.length, out = /** @type {Ring[]} */ ([]);
  const at = (/** @type {number} */ i) => knots[Math.max(0, Math.min(n - 1, i))];
  const cr = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c, /** @type {number} */ d, /** @type {number} */ t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < n - 1; i++) {
    const k0 = at(i - 1), k1 = at(i), k2 = at(i + 1), k3 = at(i + 2);
    const nj = typeof per === 'number' ? per : per(i);
    for (let j = 0; j < nj; j++) {
      const t = j / nj;
      const p = [0, 1, 2].map((c) => cr(k0.p[c], k1.p[c], k2.p[c], k3.p[c], t));
      const lin = (/** @type {number} */ a, /** @type {number} */ b) => a + (b - a) * t;
      const w = Math.max(0.0004, j === 0 ? k1.w : cr(k0.w, k1.w, k2.w, k3.w, t)), h = Math.max(0.0004, j === 0 ? k1.h : cr(k0.h, k1.h, k2.h, k3.h, t));
      const s = lin(k1.s, k2.s), [a, b, k] = bones(s);
      if (ss) ss.push(s);
      const nn = k1.n && k2.n ? unit([lin(k1.n[0], k2.n[0]), lin(k1.n[1], k2.n[1]), lin(k1.n[2], k2.n[2])]) : (j === 0 ? k1.n : null) ?? null;
      out.push({ p, w, h, lo: lin(k1.lo ?? 1, k2.lo ?? 1), u: 0, a, b, k, n: nn });
    }
  }
  const last = knots[n - 1], [a, b, k] = bones(last.s);
  if (ss) ss.push(last.s);
  out.push({ p: last.p.slice(), w: last.w, h: last.h, lo: last.lo ?? 1, u: 0, a, b, k, n: last.n ?? null });
  let len = 0; const acc = [0];
  for (let i = 1; i < out.length; i++) { len += Math.hypot(...sub(out[i].p, out[i - 1].p)); acc.push(len); }
  out.forEach((r, i) => { r.u = len ? acc[i] / len : 0; });
  return out;
}

/**
 * Loft rings into a closed, smooth skin, `sides` vertices round each ring, a pole at each capped end. The ring frame is carried along the path (parallel
 * transport) from `ref`, its first side direction, so a leg that runs sideways or a neck that rises does not twist.
 * @param {Ring[]} rings @param {number} sides @param {Paint} paint
 * @param {{ ref?: number[], capStart?: boolean, capEnd?: boolean, poleOut?: number }} [opts]
 */
export function loft(rings, sides, paint, { ref = [1, 0, 0], capStart = true, capEnd = true, poleOut = 0.25 } = {}) {
  const m = skin(), n = rings.length;
  let X = ref;
  const frames = rings.map((r, i) => {
    const T = r.n ?? unit(sub(rings[Math.min(n - 1, i + 1)].p, rings[Math.max(0, i - 1)].p));
    X = unit(sub(X, T.map((c) => c * dot(X, T))));
    if (!Number.isFinite(X[0]) || Math.hypot(...X) < 0.5) X = unit(cross([0, 1, 0], T));
    return { T, X, Y: cross(T, X) };
  });
  const put = (/** @type {number[]} */ p, /** @type {number} */ hex, /** @type {Ring} */ r) => { m.pos.push(p[0], p[1], p[2]); m.hex.push(hex); m.bone.push(r.a, r.b); m.wt.push(r.k); };
  rings.forEach((r, i) => {
    const { X, Y } = frames[i];
    for (let s = 0; s < sides; s++) {
      const ang = (s / sides) * Math.PI * 2, sn = Math.sin(ang), cs = Math.cos(ang), hh = cs > 0 ? r.h : r.h * (r.lo ?? 1);
      const p = [r.p[0] + X[0] * sn * r.w + Y[0] * cs * hh, r.p[1] + X[1] * sn * r.w + Y[1] * cs * hh, r.p[2] + X[2] * sn * r.w + Y[2] * cs * hh];
      put(p, paint(r.u, Math.acos(Math.max(-1, Math.min(1, cs))) / Math.PI, Math.abs(sn) < 1e-6 ? 0 : Math.sign(sn), p[0], p[1], p[2], i, s), r);
    }
  });
  for (let i = 0; i + 1 < n; i++) {
    for (let s = 0; s < sides; s++) {
      const a = i * sides + s, b = i * sides + ((s + 1) % sides), c = a + sides, d = b + sides;
      m.index.push(a, c, b, b, c, d);
    }
  }
  const cap = (/** @type {number} */ i, /** @type {boolean} */ start) => {
    const r = rings[i], T = frames[i].T, o = Math.min(r.w, r.h) * poleOut * (start ? -1 : 1), at = m.pos.length / 3;
    const p = [r.p[0] + T[0] * o, r.p[1] + T[1] * o, r.p[2] + T[2] * o];
    put(p, paint(r.u, 0.5, 0, p[0], p[1], p[2], i, -1), r);
    for (let s = 0; s < sides; s++) {
      const a = i * sides + s, b = i * sides + ((s + 1) % sides);
      if (start) m.index.push(at, a, b); else m.index.push(at, b, a);
    }
  };
  if (capStart) cap(0, true);
  if (capEnd) cap(n - 1, false);
  return orient(m);
}

/** Make every triangle face away from its piece's middle (a loft can come out inside-out when its path doubles back): tested per triangle against the centroid of the skin. */
export function orient(/** @type {Skin} */ m) {
  const v = m.pos.length / 3;
  if (!v) return m;
  let cx = 0, cy = 0, cz = 0;
  for (let i = 0; i < m.pos.length; i += 3) { cx += m.pos[i]; cy += m.pos[i + 1]; cz += m.pos[i + 2]; }
  cx /= v; cy /= v; cz /= v;
  let out = 0, inn = 0;
  for (let t = 0; t < m.index.length; t += 3) {
    const a = m.index[t] * 3, b = m.index[t + 1] * 3, c = m.index[t + 2] * 3, P = m.pos;
    const nrm = cross([P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]]);
    const d = dot(nrm, [(P[a] + P[b] + P[c]) / 3 - cx, (P[a + 1] + P[b + 1] + P[c + 1]) / 3 - cy, (P[a + 2] + P[b + 2] + P[c + 2]) / 3 - cz]);
    if (d >= 0) out++; else inn++;
  }
  if (inn > out) for (let t = 0; t < m.index.length; t += 3) { const q = m.index[t + 1]; m.index[t + 1] = m.index[t + 2]; m.index[t + 2] = q; }
  return m;
}

/** Area-weighted vertex normals of a skin. */
export function normalsOf(/** @type {number[]} */ p, /** @type {number[]} */ index) {
  const n = new Float32Array(p.length);
  for (let t = 0; t < index.length; t += 3) {
    const a = index[t] * 3, b = index[t + 1] * 3, c = index[t + 2] * 3;
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const i of [a, b, c]) { n[i] += x; n[i + 1] += y; n[i + 2] += z; }
  }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
  return n;
}

/**
 * A small smooth egg (an eye, a nose, a pebble), centre `c`, radii `r` [x, y, z], along `axis` (unit), all on bone `bone`.
 * @param {number[]} c @param {number[]} r @param {number} hex @param {number} bone @param {number} [sides] @param {number[]} [axis] @param {number} [steps] how many bands from end to end
 */
export function egg(c, r, hex, bone, sides = 6, axis = [0, 0, 1], steps = 4) {
  const A = unit(axis), rings = /** @type {Ring[]} */ ([]);
  const side = Math.abs(A[1]) > 0.9 ? [1, 0, 0] : unit(cross([0, 1, 0], A));
  for (let i = 1; i < steps; i++) {
    const a = (i / steps) * Math.PI, along = -Math.cos(a) * r[2];
    rings.push({ p: [c[0] + A[0] * along, c[1] + A[1] * along, c[2] + A[2] * along], w: Math.sin(a) * r[0], h: Math.sin(a) * r[1], u: i / steps, a: bone, b: bone, k: 0, n: A });
  }
  const e = Math.PI / steps;
  return loft(rings, sides, () => hex, { ref: side, poleOut: ((1 - Math.cos(e)) * r[2]) / Math.max(1e-6, Math.sin(e) * Math.min(r[0], r[1])) });
}

/** How many triangles a skin has. */
export const trianglesOf = (/** @type {Skin} */ m) => m.index.length / 3;
