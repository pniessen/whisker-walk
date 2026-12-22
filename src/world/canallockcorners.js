// Canal Lock, beauty pass "nature corners": three small scenes at the cat's height, close beside the way in, that a child can name.
//   1. THE FALLEN WILLOW LOG (arrival, east of the meadow path): a rotting crack-willow limb, bark ridged and cracked, moss painted into its upper side and its shady foot, turkeytail bracket fungi stacked on the path side,
//      alder cones and a snail on top, a fern at each end (the nature kit's fern).
//   2. THE MOSSY STUMP (arrival, west of the meadow path): a sawn willow stump with a flared foot, moss on its north side and rim, honey fungus at its foot, a bracket shelf, a banded garden snail, a fern.
//   3. THE FAIRY RING (the towpath's south verge, west of the lock): a ring of pale mushrooms in the grass round a fallen, half-sunk block of lock stone with moss painted into its top and a snail on it.
// Real things that occur together on a wet English canal bank in a grey-green morning: crack willow (rots into logs and stumps), turkeytail and honey fungus (on dead willow), male fern in the damp of a log, moss on the shaded side,
// alder cones (alders line canals), garden snails, fairy-ring champignon (in short canal-side grass), a block of canal masonry fallen from the coping. Nothing sacred, nothing named, no words.
// The shapes are round things made round: tubes of many sides with smooth normals (the bark's ridges and the moss are painted into the vertex colours, not stacked on); nothing hovers (every foot is sunk into the ground).
// One merged mesh of its own, 'corners' (one new draw call), plus the kit's ferns (one more); no light, no collider; seeded only (hash01 of the piece's place, no random number, no clock).
// The ferns breathe on the walk's clock; reduced motion rebuilds them as the kit's still frame. LOW draws about half (the log and the stump on fewer sides, fewer fungi, no fairy ring, half the ferns); LITE none. Part of the lazy stage.
import * as THREE from 'three';
import { makeFern } from './natureplantflora.js';
import { tierName } from './natureplantbase.js';
import * as P from './canallockplan.js';
import * as G from './canallockground.js';
import { hash01 } from './hashmath.js';

/** @typedef {import('./canallockkit.js').Mats} Mats */
/** @typedef {import('./natureplantbase.js').PlantResult} PlantResult */
/** @typedef {[number, number, number]} V3 */
const gy = (/** @type {number} */ x, /** @type {number} */ z) => G.CANALLOCK_GROUND.y(x, z);
const TAU = Math.PI * 2;
export const CORNERS_LIMITS = Object.freeze({ maxTris: 1500, lowShare: 0.5 });

/** The corners' places: the heart of each (x, z) and how far from the nearest path edge it is meant to stand. */
export const CORNERS = Object.freeze([
  Object.freeze({ id: 'log', x: -48.9, z: 22.6, r: 1.9 }),
  Object.freeze({ id: 'stump', x: -54.7, z: 22.6, r: 0.9 }),
  Object.freeze({ id: 'ring', x: -36.5, z: 7.9, r: 1.3 }),
]);
const LOG = CORNERS[0], STUMP = CORNERS[1], RING = CORNERS[2];

/** How much of the corners the rung gets: 1 whole, 0.5 about half, 0 none (the lite rungs: no shadows, or rung 5 and below). Same rule as the first view. */
export function cornersAmount(/** @type {unknown} */ tierIn) {
  const t = /** @type {{ shadows?: boolean, name?: string, rung?: number } | string | null | undefined} */ (tierIn);
  if (!t) return 1;
  if (typeof t === 'string') return t === 'low' ? 0.5 : t === 'lite' ? 0 : 1;
  if (t.shadows === false || (t.rung ?? 0) >= 5) return 0;
  return t.name === 'low' || (t.rung ?? 0) >= 3 ? 0.5 : 1;
}

// ---- colours -----------------------------------------------------------------------------------------------------------------------------------------------------------------------------
const _a = new THREE.Color(), _b = new THREE.Color();
/** A colour between two hexes, as [r, g, b]. */
const mix = (/** @type {number} */ h1, /** @type {number} */ h2, /** @type {number} */ t) => { _a.setHex(h1); _b.setHex(h2); _a.lerp(_b, Math.max(0, Math.min(1, t))); return /** @type {V3} */ ([_a.r, _a.g, _a.b]); };
/** A colour between two hexes, as a hex. */
const hexMix = (/** @type {number} */ h1, /** @type {number} */ h2, /** @type {number} */ t) => new THREE.Color(h1).lerp(new THREE.Color(h2), t).getHex();
const BARK_DARK = 0x45382b, BARK = 0x6a5640, BARK_PALE = 0x9a8664, WOOD_ROT = 0x8a7458, MOSS = 0x4e6c2c, MOSS_LIGHT = 0x6a8a38, MOSS_DARK = 0x364f26;
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Value noise on the world's own numbers (a hash of the lattice cell), smooth between cells. */
function vnoise(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ salt) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const h = (/** @type {number} */ a, /** @type {number} */ b) => hash01(ix + a, iy + b, salt);
  return (h(0, 0) * (1 - sx) + h(1, 0) * sx) * (1 - sy) + (h(0, 1) * (1 - sx) + h(1, 1) * sx) * sy;
}

// ---- the heap: everything the corners are, one list of triangles --------------------------------------------------------------------------------------------------------------------
class Heap {
  /** @type {number[]} */ pos = [];
  /** @type {number[]} */ nor = [];
  /** @type {number[]} */ col = [];
  get tris() { return this.pos.length / 9; }
  /** An indexed grid (rings x sides, wrapping) turned into triangles with smooth normals and per-vertex colours: `at(i, j)` the point, `colour(i, j, normal)` its colour. */
  tube(/** @type {number} */ rings, /** @type {number} */ sides, /** @type {(i: number, j: number) => V3} */ at, /** @type {(i: number, j: number, n: V3) => V3} */ colour) {
    const g = new THREE.BufferGeometry(), p = new Float32Array((rings + 1) * sides * 3), idx = [];
    for (let i = 0; i <= rings; i++) for (let j = 0; j < sides; j++) { const v = at(i, j); p.set(v, (i * sides + j) * 3); }
    for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) {
      const a = i * sides + j, b = i * sides + ((j + 1) % sides), c = (i + 1) * sides + j, d = (i + 1) * sides + ((j + 1) % sides);
      idx.push(a, c, b, b, c, d);
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(idx);
    g.computeVertexNormals();
    let n = g.attributes.normal;
    // whichever way round the caller's rings run, the faces must look outward from the shape's own middle: if they look in, wind every triangle the other way
    const cnt = p.length / 3, mid = [0, 0, 0];
    for (let k = 0; k < cnt; k++) for (let c = 0; c < 3; c++) mid[c] += p[k * 3 + c] / cnt;
    let out = 0;
    for (let k = 0; k < cnt; k++) out += n.getX(k) * (p[k * 3] - mid[0]) + n.getY(k) * (p[k * 3 + 1] - mid[1]) + n.getZ(k) * (p[k * 3 + 2] - mid[2]);
    if (out < 0) {
      for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
      g.setIndex(idx); g.computeVertexNormals(); n = g.attributes.normal;
    }
    for (const k of idx) {
      const i = Math.floor(k / sides), j = k % sides, nn = /** @type {V3} */ ([n.getX(k), n.getY(k), n.getZ(k)]), c = colour(i, j, nn);
      this.pos.push(p[k * 3], p[k * 3 + 1], p[k * 3 + 2]); this.nor.push(nn[0], nn[1], nn[2]); this.col.push(c[0], c[1], c[2]);
    }
    g.dispose();
  }
  /** One flat triangle facing `face`, with its own corner colours (its normal is its own, so it shades as a facet). */
  tri(/** @type {V3} */ p, /** @type {V3} */ q, /** @type {V3} */ r, /** @type {V3} */ face, /** @type {V3} */ c0, /** @type {V3} */ c1, /** @type {V3} */ c2, soft = /** @type {V3 | null} */ (null)) {
    const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[0] * face[0] + n[1] * face[1] + n[2] * face[2] < 0) { [q, r, c1, c2] = [r, q, c2, c1]; n = [-n[0], -n[1], -n[2]]; }
    const l = Math.hypot(n[0], n[1], n[2]) || 1, nn = soft ?? [n[0] / l, n[1] / l, n[2] / l];
    for (const [pt, c] of /** @type {[V3, V3][]} */ ([[p, c0], [q, c1], [r, c2]])) { this.pos.push(pt[0], pt[1], pt[2]); this.nor.push(nn[0], nn[1], nn[2]); this.col.push(c[0], c[1], c[2]); }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((this.pos.length / 3) * 2), 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    return g;
  }
}

// ---- shapes ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** A frame along an axis from `a` (foot) to `b` (tip): unit axis and two unit sides. */
function frame(/** @type {V3} */ a, /** @type {V3} */ b) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]), ax = [d[0] / l, d[1] / l, d[2] / l];
  const up = Math.abs(ax[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let u = [ax[1] * up[2] - ax[2] * up[1], ax[2] * up[0] - ax[0] * up[2], ax[0] * up[1] - ax[1] * up[0]];
  const ul = Math.hypot(u[0], u[1], u[2]); u = u.map((v) => v / ul);
  const w = [ax[1] * u[2] - ax[2] * u[1], ax[2] * u[0] - ax[0] * u[2], ax[0] * u[1] - ax[1] * u[0]];
  return { ax, u, w, l };
}

/** A round shaft from `a` to `b` whose radius at (t along 0..1, angle) is `rad(t, ang)`; closed at both ends with a fan of cut-wood rings; `colour(t, ang, normal)` paints its side. */
function shaft(/** @type {Heap} */ h, /** @type {V3} */ a, /** @type {V3} */ b, /** @type {number} */ rings, /** @type {number} */ sides, /** @type {(t: number, ang: number) => number} */ rad, /** @type {(t: number, ang: number, n: V3) => V3} */ colour, /** @type {(r: number) => V3} */ cut, /** @type {{ capA?: boolean, capB?: boolean }} */ caps = {}) {
  const f = frame(a, b);
  const at = (/** @type {number} */ i, /** @type {number} */ j) => {
    const t = i / rings, ang = (j / sides) * TAU, r = rad(t, ang), cu = Math.cos(ang) * r, su = Math.sin(ang) * r;
    return /** @type {V3} */ ([a[0] + f.ax[0] * f.l * t + f.u[0] * cu + f.w[0] * su, a[1] + f.ax[1] * f.l * t + f.u[1] * cu + f.w[1] * su, a[2] + f.ax[2] * f.l * t + f.u[2] * cu + f.w[2] * su]);
  };
  h.tube(rings, sides, at, (i, j, n) => colour(i / rings, (j / sides) * TAU, n));
  for (const [on, t, dir] of /** @type {[boolean | undefined, number, number][]} */ ([[caps.capA, 0, -1], [caps.capB, 1, 1]])) {
    if (on === false) continue;
    const mid = /** @type {V3} */ ([a[0] + f.ax[0] * f.l * t, a[1] + f.ax[1] * f.l * t, a[2] + f.ax[2] * f.l * t]);
    const face = /** @type {V3} */ ([f.ax[0] * dir, f.ax[1] * dir, f.ax[2] * dir]);
    // the cut face in three flat bands (growth rings): a dark heart, paler sapwood, a weathered grey rim; the rim is a hair under the bark's edge so no tan plate shows past it
    const lerp = (/** @type {V3} */ p, /** @type {number} */ k) => /** @type {V3} */ ([mid[0] + (p[0] - mid[0]) * k, mid[1] + (p[1] - mid[1]) * k, mid[2] + (p[2] - mid[2]) * k]);
    const heart = cut(0.05), sap = cut(0.45), rim = cut(0.95);
    for (let j = 0; j < sides; j++) {
      const p0 = at(t * rings, j), p1 = at(t * rings, (j + 1) % sides);
      const m0 = lerp(p0, 0.36), m1 = lerp(p1, 0.36), n0 = lerp(p0, 0.7), n1 = lerp(p1, 0.7);
      h.tri(mid, m0, m1, face, heart, heart, heart);
      h.tri(m0, n0, n1, face, sap, sap, sap); h.tri(m0, n1, m1, face, sap, sap, sap);
      h.tri(n0, p0, p1, face, rim, rim, rim); h.tri(n0, p1, n1, face, rim, rim, rim);
    }
  }
}

/** The bark colour of a log at (t along, angle): ridges run along it, cracks cut across, and moss grows on the up-facing side and in the shade of the foot. */
function barkColour(/** @type {number} */ seed, /** @type {number} */ length, /** @type {number} */ mossShare) {
  return (/** @type {number} */ t, /** @type {number} */ ang, /** @type {V3} */ n) => {
    const ridge = 0.5 + 0.5 * Math.cos(ang * 6 + (vnoise(t * length * 3, ang, seed) - 0.5) * 0.6), crack = vnoise(t * length * 6, ang * 2, seed + 1);
    const base = mix(BARK_DARK, BARK, 0.1 + ridge * 0.85 + (crack > 0.7 ? -0.3 : 0));
    const pale = mix(BARK, BARK_PALE, smooth(0.6, 0.9, vnoise(t * length * 2, ang * 1.5, seed + 2)) * 0.7);
    const bark = /** @type {V3} */ ([base[0] * 0.55 + pale[0] * 0.45, base[1] * 0.55 + pale[1] * 0.45, base[2] * 0.55 + pale[2] * 0.45]);
    // moss: where the surface looks up (and a patch low on the shady side), broken by noise so it lies in drifts, with a ragged edge
    const cover = smooth(0.3, 0.85, n[1] + (vnoise(t * length * 2.2, ang * 1.8, seed + 3) - 0.5) * 0.9 + mossShare - 0.5);
    const m = mix(MOSS_DARK, vnoise(t * length * 7, ang * 3, seed + 4) > 0.5 ? MOSS : MOSS_LIGHT, vnoise(t * length * 5, ang * 2, seed + 5));
    return /** @type {V3} */ ([bark[0] + (m[0] - bark[0]) * cover, bark[1] + (m[1] - bark[1]) * cover, bark[2] + (m[2] - bark[2]) * cover]);
  };
}
/** The cut end of a limb or stump: pale sapwood, a darker heart, age-grey. */
const cutColour = (/** @type {number} */ grey) => (/** @type {number} */ r) => (r < 0.3 ? mix(0x5e4630, 0x7a6244, grey) : r < 0.7 ? mix(0xb99e70, 0x9d8660, grey) : mix(0x8a7458, 0x6f6048, grey));

/** A bracket fungus (turkeytail): a half-disc shelf on a trunk at `p`, its flat back against the wood, facing along `face` (a unit direction away from the trunk), `rad` wide. Layers of rust, grey and cream bands, a cream rim, a pale pored underside. */
function bracket(/** @type {Heap} */ h, /** @type {V3} */ p, /** @type {V3} */ face, /** @type {number} */ rad, /** @type {number} */ salt, steps = 5) {
  const side = /** @type {V3} */ ([-face[2], 0, face[0]]), thick = rad * 0.22;
  const bands = [0x7a4a2c, 0x9a8a78, 0x6e5340, 0xb8a58c, 0xe6dcc6];
  // the upper surface: from the root on the wood outward, band by band; each band is a half-ring; the shelf droops a little toward its rim
  for (let s = 0; s < steps; s++) {
    const r0 = (rad * s) / steps, r1 = (rad * (s + 1)) / steps, drop0 = (s * s * thick) / (steps * steps), drop1 = ((s + 1) * (s + 1) * thick) / (steps * steps);
    const c = mix(bands[s % bands.length], bands[(s + 2) % bands.length], hash01(salt, s, 77) * 0.4), cc = s === steps - 1 ? mix(0xe6dcc6, 0xb8a58c, 0.3) : c;
    const segs = 4;
    for (let k = 0; k < segs; k++) {
      const a0 = (k / segs) * Math.PI - Math.PI / 2, a1 = ((k + 1) / segs) * Math.PI - Math.PI / 2;
      const q = (/** @type {number} */ r, /** @type {number} */ a, /** @type {number} */ drop) => /** @type {V3} */ ([p[0] + face[0] * Math.cos(a) * r + side[0] * Math.sin(a) * r, p[1] + thick * 0.6 - drop, p[2] + face[2] * Math.cos(a) * r + side[2] * Math.sin(a) * r]);
      h.tri(q(r0, a0, drop0), q(r1, a0, drop1), q(r1, a1, drop1), [0, 1, 0.3], c, cc, cc);
      h.tri(q(r0, a0, drop0), q(r1, a1, drop1), q(r0, a1, drop0), [0, 1, 0.3], c, cc, c);
    }
  }
  // the underside: one pale fan from the root to the rim, a little below the top surface's rim
  const segs = 4, under = mix(0xe9dfc8, 0xcdbf9f, 0.5);
  for (let k = 0; k < segs; k++) {
    const a0 = (k / segs) * Math.PI - Math.PI / 2, a1 = ((k + 1) / segs) * Math.PI - Math.PI / 2;
    const q = (/** @type {number} */ a) => /** @type {V3} */ ([p[0] + face[0] * Math.cos(a) * rad + side[0] * Math.sin(a) * rad, p[1] + thick * 0.6 - thick, p[2] + face[2] * Math.cos(a) * rad + side[2] * Math.sin(a) * rad]);
    h.tri([p[0], p[1] + thick * 0.2, p[2]], q(a0), q(a1), [0, -1, 0], under, under, under);
  }
}

/** A toadstool: a stem and a round cap (a few rings of a dome, smooth), standing on `y` at (x, z), leaning a little; `cap` and `stem` colours. */
function mushroom(/** @type {Heap} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ ht, /** @type {number} */ capR, /** @type {number} */ cap, /** @type {number} */ stem, /** @type {number} */ salt, sides = 7, flat = 0.55) {
  const lean = (hash01(x, z, salt) - 0.5) * 0.5, a = hash01(z, x, salt + 1) * TAU, lx = Math.cos(a) * lean * ht, lz = Math.sin(a) * lean * ht;
  const top = /** @type {V3} */ ([x + lx, y + ht, z + lz]), foot = /** @type {V3} */ ([x, y - 0.015, z]);
  const sr = capR * 0.2;
  shaft(h, foot, top, 1, 5, (t) => sr * (1.25 - 0.4 * t), (t, _ang, n) => mix(stem, 0xd8cfb8, 0.25 + 0.3 * n[1] + 0.0 * t), () => [0.8, 0.75, 0.62], { capA: false, capB: false });
  // the cap: a dome of two rings from the stem's top to the rim, rim curled under
  const rings = 2, capC = new THREE.Color(cap), under = mix(0xe8dcc0, 0xc8b898, 0.4);
  const at = (/** @type {number} */ i, /** @type {number} */ j) => {
    const f = i / rings, ang = (j / sides) * TAU, r = capR * Math.sin(f * Math.PI * 0.5 + 0.0001) * (f === 1 ? 1 : 1), hh = Math.cos(f * Math.PI * 0.5) * capR * flat;
    return /** @type {V3} */ ([top[0] + Math.cos(ang) * r, top[1] - 0.01 + hh - (f === 1 ? capR * 0.12 : 0), top[2] + Math.sin(ang) * r]);
  };
  h.tube(rings, sides, at, (i, _j, n) => { const k = 0.9 + 0.2 * n[1]; return /** @type {V3} */ ([capC.r * k * (1 - i * 0.04), capC.g * k * (1 - i * 0.04), capC.b * k * (1 - i * 0.04)]); });
  // the gills: a pale fan under the rim, closing the dome from below
  for (let j = 0; j < sides; j++) { const p0 = at(rings, j), p1 = at(rings, (j + 1) % sides); h.tri([top[0], top[1] - 0.02, top[2]], p1, p0, [0, -1, 0], under, under, under); }
}

/** A garden snail: a banded spiral shell (a flattened ball with stripes) on a grey-cream body that stretches forward with two eye-stalks; on a surface at (x, y, z), heading `a`. */
function snail(/** @type {Heap} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ a, /** @type {number} */ size, /** @type {number} */ salt) {
  const ca = Math.cos(a), sa = Math.sin(a), s = size;
  const body = /** @type {(t: number, ang: number) => number} */ ((t, ang) => s * 0.17 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.95)) * (0.8 + 0.2 * Math.max(0, Math.sin(ang))));
  shaft(h, [x - ca * s * 0.5, y, z - sa * s * 0.5], [x + ca * s * 0.85, y + s * 0.22, z + sa * s * 0.85], 2, 5, body, (t, _a2, n) => mix(0x8d8372, 0xc4b9a2, 0.4 + 0.3 * n[1] + t * 0.1), () => [0.7, 0.66, 0.58], { capA: false, capB: false });
  for (const d of [-1, 1]) shaft(h, [x + ca * s * 0.72 - sa * d * s * 0.08, y + s * 0.34, z + sa * s * 0.72 + ca * d * s * 0.08], [x + ca * s * 0.82 - sa * d * s * 0.1, y + s * 0.58, z + sa * s * 0.82 + ca * d * s * 0.1], 1, 4, () => s * 0.025, () => [0.55, 0.52, 0.46], () => [0.2, 0.2, 0.2], { capA: false });
  // the shell: a squashed ball on the body's back, banded in wedges from its crown (a snail's spiral bands seen from the side)
  const c0 = /** @type {V3} */ ([x - ca * s * 0.12, y + s * 0.4, z - sa * s * 0.12]), rr = s * 0.36, sh = hash01(salt, 1, 5) < 0.5 ? 0 : 1;
  h.tube(3, 8, (i, j) => {
    const f = i / 3, ang = (j / 8) * TAU + a, ring = Math.sin(f * Math.PI) * rr;
    return /** @type {V3} */ ([c0[0] + Math.cos(ang) * ring, c0[1] + Math.cos(f * Math.PI) * rr * 0.9, c0[2] + Math.sin(ang) * ring]);
  }, (i, j) => (((j + i + sh) % 3 === 0) ? mix(0x6e4d2e, 0x8a6238, 0.5) : mix(0xcda46a, 0xe0be88, 0.4)));
}

/** A block of stone half sunk in the ground (a squared, rounded-cornered solid: a fallen piece of coping, not a pebble): moss painted into its top in drifts, lichen freckles, darker joints of weathering. */
function stone(/** @type {Heap} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ rz, /** @type {number} */ yaw, /** @type {number} */ salt, base = 0x9a948a, sides = 12, rings = 6) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), se = (/** @type {number} */ v, /** @type {number} */ e) => Math.sign(v) * Math.abs(v) ** e;
  h.tube(rings, sides, (i, j) => {
    const lat = (i / rings) * Math.PI, ang = (j / sides) * TAU, ring = se(Math.sin(lat), 0.5), hh = se(-Math.cos(lat), 0.5), bump = 0.94 + 0.12 * vnoise(i * 0.9 + 0.3, j * 0.8, salt);
    const lx = se(Math.cos(ang), 0.5) * ring * rx * bump, lz = se(Math.sin(ang), 0.5) * ring * rz * bump;
    return /** @type {V3} */ ([x + lx * cy - lz * sy, y + hh * ry * bump, z + lx * sy + lz * cy]);
  }, (i, j, n) => {
    const grain = vnoise(i * 1.7, j * 0.9, salt + 7), tone = mix(0x726d64, base, 0.3 + grain * 0.7);
    const cover = smooth(0.6, 0.95, n[1] + (vnoise(i * 1.3, j * 0.8, salt + 8) - 0.5) * 0.8), m = mix(MOSS_DARK, MOSS, vnoise(i * 3, j * 2, salt + 9));
    const lichen = vnoise(i * 3.1, j * 2.7, salt + 10) > 0.75 ? 0.5 : 0, lc = mix(0xb7b08a, 0xd8d2a8, 0.5);
    return /** @type {V3} */ ([0, 1, 2].map((k) => (tone[k] + (lc[k] - tone[k]) * lichen) * (1 - cover) + m[k] * cover));
  });
}

// ---- the corners ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** The fallen willow log: a tapering limb lying along (cos a, sin a), a snapped stub on its top, ridged bark and painted moss; on the path side, three stacks of brackets; on its back, alder cones and a snail. */
function fallenLog(/** @type {Heap} */ h, /** @type {number} */ amount) {
  const hi = amount >= 1, L = 3.0, rad0 = 0.3, a = 1.28, ca = Math.cos(a), sa = Math.sin(a);
  const x0 = LOG.x - ca * L / 2, z0 = LOG.z - sa * L / 2, x1 = LOG.x + ca * L / 2, z1 = LOG.z + sa * L / 2;
  const y0 = gy(x0, z0) + rad0 * 0.62, y1 = gy(x1, z1) + rad0 * 0.55; // each end sunk a third of its width: it lies in the grass, not on it
  const colour = barkColour(41, L, 0.62);
  shaft(h, [x0, y0, z0], [x1, y1, z1], hi ? 8 : 5, hi ? 12 : 7, (t, ang) => rad0 * (1.12 - 0.3 * t) * (0.93 + 0.1 * vnoise(t * 7, ang * 1.5, 40)) * (1 + 0.035 * Math.cos(ang * 6)) * (1 + (t > 0.55 && t < 0.62 && Math.cos(ang) > 0.7 ? 0.12 : 0)), colour, cutColour(0.6), { capA: true, capB: true });
  const at = (/** @type {number} */ t) => /** @type {V3} */ ([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t]);
  const px = Math.sin(a), pz = -Math.cos(a); // the path side: the log's west flank (the path runs at x -52)
  const west = /** @type {V3} */ ([px < 0 ? px : -px, 0, px < 0 ? pz : -pz]);
  const wn = Math.hypot(west[0], west[2]); west[0] /= wn; west[2] /= wn;
  // the brackets on the path side: shelves stacked up the flank, each one's flat back sunk into the bark
  const stacks = hi ? [[0.3, 0.1], [0.5, 0], [0.7, 0.04]] : [[0.5, 0]];
  stacks.forEach(([t, lift], si) => {
    const base = at(t), r = rad0 * (1.12 - 0.3 * t);
    for (let k = 0; k < (hi ? 2 : 1); k++) {
      const dy = -0.06 + k * 0.065 + lift * 0.2, off = Math.sqrt(Math.max(0, r * r - dy * dy)) * 0.86, rr = 0.1 + 0.06 * hash01(si, k, 90) - k * 0.01; // the root sits just inside the bark at its own height
      bracket(h, [base[0] + west[0] * off, base[1] + dy, base[2] + west[2] * off], west, rr, 100 + si * 7 + k, hi ? 3 : 2);
    }
  });
  // alder cones on the back (three, tiny, dark, scaled like real ones, 2 cm)
  const cones = hi ? 2 : 1;
  for (let k = 0; k < cones; k++) {
    const t = 0.18 + k * 0.17 + hash01(k, 1, 92) * 0.05, p = at(t), r = rad0 * (1.12 - 0.3 * t);
    shaft(h, [p[0] + 0.03 * k, p[1] + r * 0.95, p[2] + 0.04], [p[0] + 0.03 * k + 0.012, p[1] + r * 0.95 + 0.04, p[2] + 0.04 + 0.014], 1, 4, (tt) => 0.017 * (1 - 0.5 * Math.abs(tt - 0.4) * 2) + 0.004, () => mix(0x2f2a22, 0x4a3a2a, hash01(k, 3, 93)), () => [0.2, 0.15, 0.1], { capA: false });
  }
  if (hi) { const p = at(0.62), r = rad0 * (1.12 - 0.3 * 0.62); snail(h, p[0] + 0.01, p[1] + r * 0.93, p[2], 2.2, 0.11, 94); }
  // the stub: a snapped side branch, thick at the foot, broken off short
  const s = at(0.56), sr = rad0 * 0.86;
  shaft(h, [s[0], s[1] + sr * 0.7, s[2]], [s[0] + 0.05, s[1] + sr * 0.7 + 0.2, s[2] + 0.04], 3, hi ? 8 : 6, (t) => 0.062 * (1 - 0.25 * t), barkColour(47, 0.3, 0.55), cutColour(0.7), { capA: false, capB: true });
}

/** The mossy stump: a flared foot, a sawn top with its rings, moss on its north side and rim, honey fungus clustered at its foot, a bracket shelf and a snail. */
function mossyStump(/** @type {Heap} */ h, /** @type {number} */ amount) {
  const hi = amount >= 1, ht = 0.6, r0 = 0.3, y = gy(STUMP.x, STUMP.z) - 0.04;
  const colour = barkColour(52, 1.3, 0.55);
  shaft(h, [STUMP.x, y, STUMP.z], [STUMP.x + 0.01, y + ht, STUMP.z - 0.01], hi ? 7 : 4, hi ? 12 : 7, (t, ang) => r0 * (1 + 0.5 * Math.pow(1 - t, 4) * (0.7 + 0.6 * Math.abs(Math.sin(ang * 2.5 + 0.7)))) * (0.94 + 0.12 * vnoise(t * 6, ang * 1.5, 50)) * (1 + 0.04 * Math.cos(ang * 6)) * (1 - 0.08 * t), colour, cutColour(0.4), { capA: false, capB: true });
  // honey fungus at the foot: a tuft of tan caps on slim stems
  const caps = hi ? 3 : 2;
  for (let k = 0; k < caps; k++) {
    const ang = 0.5 + k * 1.05 + hash01(k, 2, 95) * 0.5, d = r0 * 1.35 + hash01(k, 3, 96) * 0.08, mx = STUMP.x + Math.cos(ang) * d, mz = STUMP.z + Math.sin(ang) * d;
    mushroom(h, mx, gy(mx, mz), mz, 0.07 + 0.05 * hash01(k, 4, 97), 0.034 + 0.014 * hash01(k, 5, 98), hexMix(0xb08a4a, 0xc9a35e, hash01(k, 6, 99)), 0xd9cfae, 100 + k, 6, 0.5);
  }
  // a bracket shelf on the west flank, a little above the foot (towards the path)
  bracket(h, [STUMP.x + r0 * 0.88, y + 0.27, STUMP.z + 0.04], [1, 0, 0], 0.085, 120, hi ? 3 : 2);
  if (hi) snail(h, STUMP.x - 0.06, y + ht - 0.005, STUMP.z + 0.11, 0.7, 0.1, 121);
  // the sawn top's moss is painted already on the rim's colours (the cap's cut face is pale with a mossy edge below); nothing floats: every foot is under the ground's line
}

/** The fairy ring: a loose circle of pale champignons (some tall, some mere buttons) round a fallen block of lock stone half sunk in the grass, a snail on its mossy top. */
function fairyRing(/** @type {Heap} */ h, /** @type {number} */ amount) {
  if (amount < 1) return;
  const cx = RING.x, cz = RING.z, yy = gy(cx, cz);
  stone(h, cx + 0.02, yy - 0.06, cz, 0.5, 0.24, 0.34, 0.5, 60);
  snail(h, cx - 0.06, yy + 0.17, cz + 0.02, 5.0, 0.1, 130);
  const n = 8;
  for (let k = 0; k < n; k++) {
    const ang = (k / n) * TAU + hash01(k, 1, 131) * 0.35, rr = 0.8 + hash01(k, 2, 132) * 0.12, mx = cx + Math.cos(ang) * rr, mz = cz + Math.sin(ang) * rr * 0.85;
    const big = hash01(k, 3, 133) > 0.4;
    mushroom(h, mx, gy(mx, mz), mz, big ? 0.1 + 0.03 * hash01(k, 4, 134) : 0.05, big ? 0.056 + 0.012 * hash01(k, 5, 135) : 0.03, 0xd9c49a, 0xe8dfc8, 140 + k, 6, 0.45);
  }
}

/** Everything the corners are, as one list of triangles. `amount` is the rung's share (1 whole, 0.5 about half). */
function build(/** @type {number} */ amount) {
  const h = new Heap();
  fallenLog(h, amount); mossyStump(h, amount); fairyRing(h, amount);
  return h;
}

/** Everything the corners draw, into the kit's own bucket (one new draw call). Returns the triangle count. */
export function drawCorners(/** @type {import('./hollowkit.js').Kit} */ kit, /** @type {Mats} */ M, /** @type {unknown} */ tier = null) {
  const amount = cornersAmount(tier);
  if (amount <= 0) return 0;
  const h = build(amount);
  if (h.tris === 0) return 0;
  kit.put('corners', M.paint, h.geometry(), { noCast: true });
  return h.tris;
}
/** The triangle count at a rung (the contract reads it). */
export function cornersTriangles(/** @type {unknown} */ tier = null) {
  const amount = cornersAmount(tier);
  return amount <= 0 ? 0 : build(amount).tris;
}

// ---- the kit's ferns (one more draw call), breathing on the walk's clock ------------------------------------------------------------------------------------------------------------------
/** Where the ferns stand: both ends of the log, the stump's foot, the stone's far side. At the kit's own size (scale 1, never enlarged). */
export function fernPlacements() {
  const a = 1.28, ca = Math.cos(a), sa = Math.sin(a), at = (/** @type {number} */ along, /** @type {number} */ side) => ({ x: LOG.x + ca * along + sa * side, z: LOG.z + sa * along - ca * side }); // along the log's axis, and to its east (away from the path)
  const pts = [at(-1.75, 0.18), at(1.8, 0.1), { x: STUMP.x - 0.62, z: STUMP.z - 0.3 }];
  return pts.map((p, i) => ({ x: p.x, z: p.z, y: gy(p.x, p.z), yaw: 0.6 + i * 1.3 }));
}
const FERN_GREENS = [0x5d7a4a, 0x6b8654, 0x557248];
/** @type {PlantResult | null} */ let ferns = null;
let drawnTier = /** @type {unknown} */ (null);
/** Builds the ferns into `scene` on this quality (a rebuilt set replaces the old one). */
export function drawCornerFerns(/** @type {import('three').Scene} */ scene, /** @type {unknown} */ tier, reducedMotion = false) {
  if (ferns) { scene.remove(ferns.object); ferns.dispose(); ferns = null; }
  drawnTier = tier;
  const name = tierName(/** @type {import('./natureplantbase.js').TierLike} */ (tier));
  if (name === 'lite' || cornersAmount(tier) <= 0) return;
  ferns = makeFern({ placements: fernPlacements(), colours: FERN_GREENS, seed: 21, tier: name, reducedMotion });
  scene.add(ferns.object);
}
/** Under reduced motion: the same ferns again as the kit's still frame. */
export const holdCornerFernsStill = (/** @type {import('three').Scene} */ scene) => { drawCornerFerns(scene, drawnTier, true); };
/** The walk's clock and the cat's spot, once a frame (the life calls it). */
export function tickCornerFerns(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { ferns?.update(t, cat); }
/** Triangles the live ferns draw now. */
export const fernTriangles = () => (ferns ? ferns.stats.count * ferns.stats.trianglesEach : 0);
