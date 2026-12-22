// =============================================================================
// THE NIGHT MARKET'S LANDMARK AND WALLS (beauty pass). The gate the cat arrives under gets a built body: a stone footing of three courses of uneven blocks under each post, a faded red lacquer sleeve on the lower post (worn
// to bare wood above), a capital under the lintel, a round arch of voussoirs with a keystone, planked boards filling the arch with a raised sun boss on both faces. The lantern tree gets a stone base of
// courses, a flared foot, a collar and finial and eight forking limbs (each its own thickness) that carry the ring. The tenement blocks get real tiled hip roofs (one colour per roof, thin dark seams between courses), a wall plate
// a sill girt and a rail of timber along every lane face, faded lime-wash panels (a bay each, each its own tone) between the timber, and a few pilasters. Everything sits on faces that already stand (nothing walkable is raised,
// no collider, no light), in ONE merged mesh of vertex-coloured triangles (one draw call, up to LANDMARK_MAX_TRIS). The seeded stream is the only chance; no clock, so reduced motion is the same still frame.
// `landmarkTier` hides it for LITE and draws the first features that fit in half of it for LOW (whole features, so no half-built gate).
// =============================================================================
import * as THREE from 'three';
import { mulberry32 } from '../rng.js';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './nightmarketplan.js';
import { col, pt, blockFaces, lookedAt } from './nightmarketrock.js';

/** The triangle ceiling for the whole mesh (a test holds it). */
export const LANDMARK_MAX_TRIS = 1500;
const WALL = [0x54464e, 0x4a4256, 0x56463e, 0x424c56]; // the blocks' wall colours (nightmarketstageb.js)
const STONE = [0x8a7c72, 0x74685f, 0x7e7068, 0x6c625c, 0x827468];
const TIMBER = 0x2e2420;
const LACQUER = 0x8e3a2c;
const WOOD = 0x5a3e2c; // the gate posts' and the tree pole's own colour (nightmarketstageb.js)
const ROOFS = [0x3c5260, 0x5e3c34, 0x40505a, 0x58463a];
const WASH = [0x7a5a58, 0x80704e, 0x5c6c5a, 0x586478, 0x7a6e60]; // rose, ochre, sage, dusty blue, cream
const GOLD = 0xd8b050;
const SEAM = 0.7; // the dark foot of every roof course
const FEATURES = ['gate', 'roofs', 'tree', 'frame'];

/** @typedef {number[]} V3 */
/** @typedef {{ feature: number, kind: string, x: number, y: number, z: number, pos: number[], rgb: number[], nor: number[] }} Piece */

const R2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
const sub = (/** @type {V3} */ a, /** @type {V3} */ b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (/** @type {V3} */ a, /** @type {V3} */ b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (/** @type {V3} */ a, /** @type {V3} */ b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (/** @type {V3} */ a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp3 = (/** @type {V3} */ a, /** @type {V3} */ b, /** @type {number} */ t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const UP = [0, 1, 0], DOWN = [0, -1, 0];

/** Collects pieces. Every triangle is turned to face the `hint` direction, so no face is ever wound the wrong way round. */
function createOut() {
  /** @type {Piece[]} */
  const pieces = [];
  /** @type {Piece | null} */
  let cur = null;
  let feature = 0;
  /** @type {(a: V3, b: V3, c: V3, hint: V3, ca: THREE.Color, cb?: THREE.Color, cc?: THREE.Color, ns?: V3[] | null) => void} */
  const tri = (a, b, c, hint, ca, cb = ca, cc = ca, ns = null) => {
    if (!cur) return;
    let n = unit(cross(sub(b, a), sub(c, a)));
    if (dot(n, hint) < 0) { [b, c] = [c, b]; [cb, cc] = [cc, cb]; n = [-n[0], -n[1], -n[2]]; if (ns) ns = [ns[0], ns[2], ns[1]]; }
    cur.pos.push(...a, ...b, ...c);
    cur.nor.push(...(ns ? [...ns[0], ...ns[1], ...ns[2]] : [...n, ...n, ...n]));
    cur.rgb.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cc.r, cc.g, cc.b);
  };
  const out = {
    pieces,
    feature(/** @type {string} */ name) { feature = FEATURES.indexOf(name); },
    begin(/** @type {string} */ kind, /** @type {V3} */ c) { cur = { feature, kind, x: R2(c[0]), y: R2(c[1]), z: R2(c[2]), pos: [], rgb: [], nor: [] }; pieces.push(cur); },
    tri,
    /** A quad a-b-c-d (in order round it), turned to face `hint`; colours at a, b, c, d. */
    quad(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {V3} */ d, /** @type {V3} */ hint, /** @type {THREE.Color} */ ca, cb = ca, cc = ca, cd = ca, /** @type {V3[] | null} */ ns = null) {
      tri(a, b, c, hint, ca, cb, cc, ns ? [ns[0], ns[1], ns[2]] : null);
      tri(a, c, d, hint, ca, cc, cd, ns ? [ns[0], ns[2], ns[3]] : null);
    },
    /** A closed box (all six faces) centred at (cx, cy, cz). */
    box(/** @type {string} */ kind, /** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ cz, /** @type {number} */ sx, /** @type {number} */ sy, /** @type {number} */ sz, /** @type {THREE.Color} */ c, /** @type {THREE.Color} */ top = c) {
      out.begin(kind, [cx, cy, cz]);
      const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
      out.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], c);
      out.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1], c);
      out.quad([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [1, 0, 0], c);
      out.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], c);
      out.quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], UP, top);
      out.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], DOWN, c);
    },
  };
  return out;
}
/** @typedef {ReturnType<typeof createOut>} Out */

/** A frustum of stone blocks round a vertical axis: courses of uneven blocks (each its own width, tone and depth) over a dark bed, and a flat top annulus out to `rIn`. Radius runs from `r0` at `y0` to `r1` at the top. */
function stoneDrum(/** @type {Out} */ out, /** @type {() => number} */ rnd, /** @type {string} */ kind, /** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ y0, /** @type {{ h: number, n: number }[]} */ courses, /** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ rIn, /** @type {number} */ tone) {
  const total = courses.reduce((s, c) => s + c.h, 0), rAt = (/** @type {number} */ y) => r0 + (r1 - r0) * ((y - y0) / total);
  const at = (/** @type {number} */ a, /** @type {number} */ y, /** @type {number} */ r) => [cx + Math.sin(a) * r, y, cz + Math.cos(a) * r];
  const bed = col(0x2c2628), nb = 8;
  out.begin(kind + '-bed', [cx, y0 + total / 2, cz]);
  for (let i = 0; i < nb; i++) { const a = (i / nb) * Math.PI * 2, b = ((i + 1) / nb) * Math.PI * 2, m = (a + b) / 2; out.quad(at(a, y0, r0 - 0.02), at(b, y0, r0 - 0.02), at(b, y0 + total, r1 - 0.02), at(a, y0 + total, r1 - 0.02), [Math.sin(m), 0.2, Math.cos(m)], bed); }
  let y = y0;
  courses.forEach((cs, j) => {
    const off = rnd() * 6, ya = y, yb = y + cs.h;
    let a = off;
    // uneven blocks: the widths wander (0.7..1.3 of the mean) and are then scaled to close the ring
    const w = Array.from({ length: cs.n }, () => 0.7 + rnd() * 0.6), sum = w.reduce((s, v) => s + v, 0);
    for (let i = 0; i < cs.n; i++) {
      const da = (w[i] / sum) * Math.PI * 2, a0 = a + da * 0.02, a1 = a + da * 0.98, m = (a0 + a1) / 2, pop = 0.006 + rnd() * 0.02;
      const c = col(STONE[Math.floor(rnd() * STONE.length)], tone * (0.78 + rnd() * 0.3) * (0.92 + 0.08 * j)), top = c.clone().multiplyScalar(1.1), n = [Math.sin(m), 0.12, Math.cos(m)];
      out.begin(kind, at(m, (ya + yb) / 2, rAt((ya + yb) / 2)));
      out.quad(at(a0, ya + 0.008, rAt(ya) + pop), at(a1, ya + 0.008, rAt(ya) + pop), at(a1, yb - 0.008, rAt(yb) + pop * 0.6), at(a0, yb - 0.008, rAt(yb) + pop * 0.6), n, c.clone().multiplyScalar(0.86), c.clone().multiplyScalar(0.86), top, top);
      a += da;
    }
    y = yb;
  });
  const capc = col(STONE[0], tone * 0.95), capd = col(STONE[2], tone * 0.86);
  out.begin(kind + '-cap', [cx, y, cz]);
  for (let i = 0; i < nb; i++) { const a = (i / nb) * Math.PI * 2, b = ((i + 1) / nb) * Math.PI * 2; out.quad(at(a, y, r1), at(b, y, r1), at(b, y, rIn), at(a, y, rIn), UP, i % 3 ? capc : capd, i % 3 ? capc : capd, capd, capd); }
}

/** A smooth tapered prism (a limb or a collar): `n` sides, radius `ra` at `a` and `rb` at `b` (both on a line), shaded smooth, optionally closed at `b` with a cap. */
function limb(/** @type {Out} */ out, /** @type {string} */ kind, /** @type {V3} */ a, /** @type {V3} */ b, /** @type {number} */ ra, /** @type {number} */ rb, /** @type {number} */ n, /** @type {THREE.Color} */ ca, /** @type {THREE.Color} */ cb = ca, cap = false) {
  const ax = unit(sub(b, a)), side = Math.abs(ax[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], u = unit(cross(ax, side)), v = cross(ax, u);
  const nrm = (/** @type {number} */ k) => { const c = Math.cos((k / n) * Math.PI * 2), s = Math.sin((k / n) * Math.PI * 2); return [u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s]; };
  const ring = (/** @type {V3} */ c, /** @type {number} */ r, /** @type {number} */ k) => { const m = nrm(k); return [c[0] + m[0] * r, c[1] + m[1] * r, c[2] + m[2] * r]; };
  out.begin(kind, lerp3(a, b, 0.5));
  for (let k = 0; k < n; k++) {
    const k1 = (k + 1) % n, mid = unit([nrm(k)[0] + nrm(k1)[0], nrm(k)[1] + nrm(k1)[1], nrm(k)[2] + nrm(k1)[2]]);
    out.quad(ring(a, ra, k), ring(a, ra, k1), ring(b, rb, k1), ring(b, rb, k), mid, ca, ca, cb, cb, [nrm(k), nrm(k1), nrm(k1), nrm(k)]);
    if (cap) out.tri(b, ring(b, rb, k), ring(b, rb, k1), ax, cb);
  }
}

/** The gate the cat arrives under (GATE: two posts 3.2 m apart, a lintel at 3.7 m and a sun disc on the south face). */
function gate(/** @type {Out} */ out, /** @type {() => number} */ rnd) {
  out.feature('gate');
  const G = P.GATE, rPost = (/** @type {number} */ y) => 0.26 - 0.06 * (y / 3.6), n8 = 8;
  for (const s of [-1, 1]) {
    const px = G.x + s * (G.wide / 2), pz = G.z;
    stoneDrum(out, rnd, 'foot', px, pz, 0, [{ h: 0.22, n: 8 }, { h: 0.2, n: 7 }, { h: 0.18, n: 6 }], 0.5, 0.36, 0.25, 0.95);
    // the faded red lacquer sleeve: flat panels on the post's own eight sides, worn from red at the foot to bare wood at the top
    const sy0 = 0.6, sy1 = 2.5, lac = col(LACQUER, 0.75), bare = col(WOOD, 1.02);
    out.begin('sleeve', [px, 1.5, pz]);
    for (let k = 0; k < n8; k++) {
      const a = (k / n8) * Math.PI * 2, b = ((k + 1) / n8) * Math.PI * 2, e = 0.012, j = 0.9 + rnd() * 0.2;
      const p = (/** @type {number} */ ang, /** @type {number} */ y) => [px + Math.sin(ang) * (rPost(y) + e), y, pz + Math.cos(ang) * (rPost(y) + e)];
      const cb = lac.clone().multiplyScalar(j), mid = lac.clone().lerp(bare, 0.45).multiplyScalar(j);
      const na = [Math.sin(a), 0, Math.cos(a)], nb = [Math.sin(b), 0, Math.cos(b)];
      out.quad(p(a, sy0), p(b, sy0), p(b, sy1), p(a, sy1), unit([na[0] + nb[0], 0, na[2] + nb[2]]), cb.clone().multiplyScalar(0.8), cb.clone().multiplyScalar(0.8), bare, bare, [na, nb, nb, na]);
      void mid;
    }
    // the capital under the lintel and a bracket out each way along it
    out.box('capital', px, 3.46, pz, 0.58, 0.18, 0.58, col(TIMBER, 1.2), col(TIMBER, 1.5));
  }
  // the arch: voussoirs (blocks of the curve) with a larger keystone, standing on the lintel; both faces
  const cy = 3.7, rIn = 1.46, rOut = 1.8, half = 0.17, nv = 15, ang = (/** @type {number} */ i) => (i / nv) * Math.PI;
  for (let i = 0; i < nv; i++) {
    const a0 = ang(i) + 0.012, a1 = ang(i + 1) - 0.012, key = i === (nv - 1) / 2, ro = key ? rOut + 0.07 : rOut, am = (a0 + a1) / 2;
    const c = key ? col(STONE[3], 0.8) : col(STONE[i % STONE.length], 0.85 + rnd() * 0.25), cd = c.clone().multiplyScalar(0.8);
    const q = (/** @type {number} */ a, /** @type {number} */ r, /** @type {number} */ z) => [G.x + Math.cos(a) * r, cy + Math.sin(a) * r, G.z + z];
    out.begin('voussoir', q(am, (rIn + ro) / 2, 0));
    out.quad(q(a0, rIn, half), q(a1, rIn, half), q(a1, ro, half), q(a0, ro, half), [0, 0, 1], cd, cd, c, c);
    out.quad(q(a0, rIn, -half), q(a1, rIn, -half), q(a1, ro, -half), q(a0, ro, -half), [0, 0, -1], cd, cd, c, c);
    out.quad(q(a0, ro, -half), q(a1, ro, -half), q(a1, ro, half), q(a0, ro, half), [Math.cos(am), Math.sin(am), 0], c.clone().multiplyScalar(1.1));
    out.quad(q(a0, rIn, -half), q(a1, rIn, -half), q(a1, rIn, half), q(a0, rIn, half), [-Math.cos(am), -Math.sin(am), 0], cd.clone().multiplyScalar(0.8));
  }
  // the boards that fill the arch (vertical planks of their own tone, both faces), up to the arch's inner face
  const planks = 10, x0 = -1.45, wide = 2.9, ly = 3.85;
  for (let i = 0; i < planks; i++) {
    const xa = x0 + (wide * i) / planks + 0.01, xb = x0 + (wide * (i + 1)) / planks - 0.01, ya = cy + Math.sqrt(Math.max(0, rIn * rIn - xa * xa)) + 0.04, yb = cy + Math.sqrt(Math.max(0, rIn * rIn - xb * xb)) + 0.04;
    const c = col(0x2c3050, 0.8 + rnd() * 0.4), c2 = c.clone().multiplyScalar(1.25);
    for (const f of [1, -1]) { out.begin('plank', [G.x + (xa + xb) / 2, (ly + ya) / 2, G.z + f * 0.02]); out.quad([G.x + xa, ly, G.z + f * 0.02], [G.x + xb, ly, G.z + f * 0.02], [G.x + xb, yb, G.z + f * 0.02], [G.x + xa, ya, G.z + f * 0.02], [0, 0, f], c, c, c2, c2); }
  }
  // the raised sun boss on each face (the stage's own gold disc sits on the south one): a short drum with a gold rim ring, so the disc is fixed on the boards, not hanging in front of them
  for (const f of [1, -1]) {
    const by = 4.5, nb = 14, rb = 0.52, zf = G.z + f * 0.22, drum = col(0x6a4a2c);
    out.begin('boss', [G.x, by, G.z + f * 0.11]);
    for (let i = 0; i < nb; i++) {
      const a = (i / nb) * Math.PI * 2, b = ((i + 1) / nb) * Math.PI * 2, m = (a + b) / 2;
      out.quad([G.x + Math.cos(a) * rb, by + Math.sin(a) * rb, G.z + f * 0.02], [G.x + Math.cos(b) * rb, by + Math.sin(b) * rb, G.z + f * 0.02], [G.x + Math.cos(b) * rb, by + Math.sin(b) * rb, zf - f * 0.004], [G.x + Math.cos(a) * rb, by + Math.sin(a) * rb, zf - f * 0.004], [Math.cos(m), Math.sin(m), 0], drum.clone().multiplyScalar(0.7), drum.clone().multiplyScalar(0.7), drum, drum);
    }
    if (f < 0) { // the north face's own disc (the south one is the stage's)
      const gold = col(GOLD);
      for (let i = 0; i < nb; i++) { const a = (i / nb) * Math.PI * 2, b = ((i + 1) / nb) * Math.PI * 2; out.tri([G.x, by, zf - 0.004], [G.x + Math.cos(a) * rb * 1.06, by + Math.sin(a) * rb * 1.06, zf - 0.004], [G.x + Math.cos(b) * rb * 1.06, by + Math.sin(b) * rb * 1.06, zf - 0.004], [0, 0, -1], gold, gold.clone().multiplyScalar(0.9), gold.clone().multiplyScalar(0.9)); }
    }
  }
}

/** The lantern tree: stone base of courses, a flared foot, a collar and finial, eight forking limbs of different thickness out to the ring. */
function tree(/** @type {Out} */ out, /** @type {() => number} */ rnd) {
  out.feature('tree');
  const T = P.LANTERN_TREE, poleR = (/** @type {number} */ y) => 0.12 - 0.05 * (y / 4.2);
  stoneDrum(out, rnd, 'base', T.x, T.z, 0.12, [{ h: 0.18, n: 8 }, { h: 0.17, n: 7 }, { h: 0.15, n: 7 }], 0.52, 0.38, 0.2, 0.9);
  const lac = col(LACQUER, 0.7), wood = col(WOOD, 1.05);
  limb(out, 'flare', [T.x, 0.62, T.z], [T.x, 1.5, T.z], 0.2, poleR(1.5) + 0.004, 8, lac, wood);
  limb(out, 'collar', [T.x, 3.92, T.z], [T.x, 4.12, T.z], 0.15, 0.15, 8, col(TIMBER, 1.3), col(TIMBER, 1.5), true);
  limb(out, 'finial', [T.x, 4.12, T.z], [T.x, 4.38, T.z], 0.09, 0.01, 8, col(GOLD, 0.85));
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2, cx = Math.cos(a), cz = Math.sin(a), thick = 0.03 + rnd() * 0.025, lift = 0.1 + rnd() * 0.12;
    const at = (/** @type {number} */ r, /** @type {number} */ y) => [T.x + cx * r, y, T.z + cz * r];
    const bez = (/** @type {number} */ t) => { const r = (1 - t) * (1 - t) * 0.1 + 2 * (1 - t) * t * 0.5 + t * t * 0.95, y = (1 - t) * (1 - t) * 3.98 + 2 * (1 - t) * t * (4.1 + lift) + t * t * 3.72; return at(r, y); };
    for (let s = 0; s < 2; s++) limb(out, 'limb', bez(s / 2), bez((s + 1) / 2), thick * (1 - (s / 2) * 0.55), thick * (1 - ((s + 1) / 2) * 0.55), 3, col(WOOD, 1.1), col(WOOD, 0.95));
    // a twig forks off the middle of the limb and curls up, thinner than the limb
    const f0 = bez(0.5), f1 = [f0[0] + cx * 0.12 - cz * 0.06, f0[1] + 0.2, f0[2] + cz * 0.12 + cx * 0.06], f2 = [f1[0] + cx * 0.1, f1[1] + 0.13, f1[2] + cz * 0.1];
    if (k % 4 === 0) limb(out, 'twig', f0, f1, thick * 0.5, thick * 0.34, 3, col(WOOD, 1.05));
    if (k % 4 === 0) limb(out, 'twig', f1, f2, thick * 0.34, thick * 0.18, 3, col(WOOD, 1.1));
  }
}

/** A tiled hip roof on every tall block: a sloped skirt on all four sides (courses with a dark foot each, one colour) up to a flat top. */
function roofs(/** @type {Out} */ out, /** @type {() => number} */ rnd) {
  out.feature('roofs');
  const e = 0.15, courses = 2;
  P.BLOCKS.forEach((b, i) => {
    const h = b.h ?? 4.2;
    if (h < 2 || b.id === 'stair-wall') return; // (the low lane-end walls stay as they are; the stair wall stands beside the walkable roof)
    const w = b.x1 - b.x0, d = b.z1 - b.z0, inset = Math.min(1.3, 0.45 * Math.min(w, d)), y0 = h + 0.3, rise = (inset + e) * 0.6;
    const base = col(ROOFS[i % ROOFS.length], 1, (i % 3) - 1);
    const x0 = b.x0 - e, x1 = b.x1 + e, z0 = b.z0 - e, z1 = b.z1 + e, X0 = b.x0 + inset, X1 = b.x1 - inset, Z0 = b.z0 + inset, Z1 = b.z1 - inset, y1 = y0 + rise;
    const sides = [
      { a: [x0, y0, z1], b: [x1, y0, z1], c: [X1, y1, Z1], d: [X0, y1, Z1], n: [0, 0.8, 0.6] },
      { a: [x1, y0, z0], b: [x0, y0, z0], c: [X0, y1, Z0], d: [X1, y1, Z0], n: [0, 0.8, -0.6] },
      { a: [x1, y0, z1], b: [x1, y0, z0], c: [X1, y1, Z0], d: [X1, y1, Z1], n: [0.6, 0.8, 0] },
      { a: [x0, y0, z0], b: [x0, y0, z1], c: [X0, y1, Z1], d: [X0, y1, Z0], n: [-0.6, 0.8, 0] },
    ];
    for (const s of sides) {
      out.begin('roof', lerp3(lerp3(s.a, s.b, 0.5), lerp3(s.d, s.c, 0.5), 0.5));
      for (let k = 0; k < courses; k++) {
        const t0 = k / courses, t1 = (k + 1) / courses, tone = 0.94 + rnd() * 0.12, dark = base.clone().multiplyScalar(SEAM * tone), lit = base.clone().multiplyScalar(tone);
        const p = (/** @type {V3} */ L, /** @type {V3} */ Rr, /** @type {number} */ u) => lerp3(L, Rr, u);
        out.quad(p(lerp3(s.a, s.d, t0), lerp3(s.b, s.c, t0), 0), p(lerp3(s.a, s.d, t0), lerp3(s.b, s.c, t0), 1), p(lerp3(s.a, s.d, t1), lerp3(s.b, s.c, t1), 1), p(lerp3(s.a, s.d, t1), lerp3(s.b, s.c, t1), 0), s.n, dark, dark, lit, lit);
      }
    }
    out.begin('roof-top', [(X0 + X1) / 2, y1, (Z0 + Z1) / 2]);
    out.quad([X0, y1, Z0], [X1, y1, Z0], [X1, y1, Z1], [X0, y1, Z1], UP, base.clone().multiplyScalar(0.55));
  });
}

/** The timber on every lane-facing wall: a wall plate under the eave, a sill girt, pilasters at every second window bay; open shutters at the lit windows. */
function walls(/** @type {Out} */ out, /** @type {() => number} */ rnd) {
  const wood = (/** @type {number} */ k = 1) => col(TIMBER, k * (0.9 + rnd() * 0.3));
  blockFaces().forEach((fc) => {
    const b = P.BLOCKS[fc.bi], f = fc.f, h = fc.h;
    if (h < 2 || b.id === 'stair-wall') return;
    const hidden = b.id === 'temple-back' && fc.side === 's';
    const ok = (/** @type {number} */ u) => u > 0.1 && u < fc.L - 0.1 && !(hidden && f.sx + f.tx * u > P.TEMPLE.xMin - 0.3) && !P.onPath(f.sx + f.tx * u, f.sz + f.tz * u) && lookedAt(f.sx + f.tx * u + f.nx * 1.2, f.sz + f.tz * u + f.nz * 1.2);
    const n = [f.nx, 0, f.nz], t = [f.tx, 0, f.tz], nt = [-f.tx, 0, -f.tz];
    // stretches of face a lane looks at, in 0.5 m steps
    /** @type {number[][]} */
    const runs = [];
    for (let u = 0.1; u < fc.L - 0.1; u += 0.5) { const last = runs[runs.length - 1]; if (ok(u) && ok(Math.min(u + 0.5, fc.L - 0.11))) { if (last && Math.abs(last[1] - u) < 0.01) last[1] = Math.min(u + 0.5, fc.L - 0.1); else runs.push([u, Math.min(u + 0.5, fc.L - 0.1)]); } }
    out.feature('frame');
    for (const [u0, u1] of runs) {
      const beam = (/** @type {number} */ v0, /** @type {number} */ v1, /** @type {number} */ off, /** @type {boolean} */ topToo, /** @type {number} */ k) => {
        const c = wood(k), cl = c.clone().multiplyScalar(1.35);
        out.begin('beam', pt(f, (u0 + u1) / 2, (v0 + v1) / 2, off));
        out.quad(pt(f, u0, v0, off), pt(f, u1, v0, off), pt(f, u1, v1, off), pt(f, u0, v1, off), n, c, c, cl, cl);
        out.quad(pt(f, u0, v0, 0), pt(f, u1, v0, 0), pt(f, u1, v0, off), pt(f, u0, v0, off), DOWN, c);
        if (topToo) out.quad(pt(f, u0, v1, 0), pt(f, u1, v1, 0), pt(f, u1, v1, off), pt(f, u0, v1, off), UP, cl);
      };
      // faded lime-wash panels of a bay each between the timber, every one its own tone and graded from damp at the foot to sun-bleached at the top; the dark wall shows between them as the framing
      for (let a = 0.3 + Math.floor((u0 - 0.3) / 2.4) * 2.4; a < u1; a += 2.4) {
        const pa = Math.max(u0, a) + 0.07, pb = Math.min(u1, a + 2.4) - 0.07;
        if (pb - pa < 0.6) continue;
        const hh = hash01(f.sx + a, f.sz + fc.bi, 31), c = col(WASH[Math.floor(hh * WASH.length) % WASH.length], 0.8 + hash01(a, f.sz, 32) * 0.22), jit = (/** @type {number} */ k, /** @type {number} */ m) => c.clone().multiplyScalar(m * (0.86 + hash01(a + k, f.sz + fc.bi, 33 + k) * 0.26)), lo = jit(0, 0.6), lo2 = jit(1, 0.6), hi = jit(2, 0.92), hi2 = jit(3, 0.78); // (four corners of their own: stained and uneven, never one flat colour)
        out.begin('panel', pt(f, (pa + pb) / 2, (1.25 + h - 0.45) / 2, 0.008));
        out.quad(pt(f, pa, 1.25, 0.008), pt(f, pb, 1.25, 0.008), pt(f, pb, h - 0.45, 0.008), pt(f, pa, h - 0.45, 0.008), n, lo, lo2, hi2, hi);
      }
      beam(h - 0.44, h, 0.12, false, 1); // the wall plate, tucked under the eave
      beam(1.05, 1.2, 0.07, true, 1.1); // the sill girt
      beam(3.05, 3.2, 0.06, false, 1.05); // the rail above the windows
    }
    // pilasters on every second bay boundary, and one at each corner, from the ground to the plate (a stone-grey damp foot grading into timber)
    const marks = [0.18, fc.L - 0.18];
    for (let a = 0.3 + 9.6; a < fc.L - 0.4; a += 9.6) marks.push(a);
    for (const um of marks) {
      if (!(ok(um - 0.2) && ok(um + 0.2))) continue;
      const hw = 0.12, d = 0.1, v1 = h - 0.44, foot = col(STONE[1], 0.55), c = wood(1.05), cl = c.clone().multiplyScalar(1.3);
      out.begin('pilaster', pt(f, um, v1 / 2, d));
      out.quad(pt(f, um - hw, 0, d), pt(f, um + hw, 0, d), pt(f, um + hw, v1, d), pt(f, um - hw, v1, d), n, foot, foot, cl, cl);
      out.quad(pt(f, um - hw, 0, 0), pt(f, um - hw, 0, d), pt(f, um - hw, v1, d), pt(f, um - hw, v1, 0), nt, foot, foot, c, c);
      out.quad(pt(f, um + hw, 0, 0), pt(f, um + hw, 0, d), pt(f, um + hw, v1, d), pt(f, um + hw, v1, 0), t, foot, foot, c, c);
    }
  });
}

/** Every piece of the pass, in draw order (by feature, then as made). Pure: the same every time. */
export function landmarkPieces() {
  const rnd = mulberry32(0x1a77c3), out = createOut();
  gate(out, rnd); roofs(out, rnd); tree(out, rnd);
  walls(out, rnd);
  return out.pieces.sort((a, c) => a.feature - c.feature);
}

/** The triangles in a list of pieces. */
export const triCount = (/** @type {Piece[]} */ pieces) => pieces.reduce((n, p) => n + p.pos.length / 9, 0);

/** The one mesh: merged, vertex-coloured, non-casting. `userData.landmark` holds the vertex counts of all of it and of the whole features that fit in half. */
export function addLandmark(/** @type {THREE.Scene} */ scene) {
  const pieces = landmarkPieces(), pos = [], rgb = [], nor = [];
  let all = 0;
  const perFeature = FEATURES.map(() => 0);
  for (const p of pieces) { pos.push(...p.pos); rgb.push(...p.rgb); nor.push(...p.nor); all += p.pos.length / 3; perFeature[p.feature] += p.pos.length / 3; }
  let half = 0;
  for (const v of perFeature) { if ((half + v) * 2 > all) break; half += v; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.92, emissive: 0x3a2a30 });
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = 'nightmarket:landmark';
  mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = false;
  Object.assign(mesh.userData, { noCast: true, noMerge: true, noContactShadow: true, landmark: { all, half } });
  scene.add(mesh);
  return mesh;
}

/** How much of it the device draws: LITE (bare or rung 7 and up) none, LOW (name 'low' or rung 3 and up) the first whole features that fit in half, else all. Returns the fraction asked for. */
export function landmarkTier(/** @type {THREE.Scene} */ scene, /** @type {{ bare?: boolean, rung?: number, name?: string } | null | undefined} */ tier) {
  const mesh = scene.getObjectByName('nightmarket:landmark');
  const k = !tier ? 1 : tier.bare === true || (tier.rung ?? 0) >= 7 ? 0 : tier.name === 'low' || (tier.rung ?? 0) >= 3 ? 0.5 : 1;
  if (!(mesh instanceof THREE.Mesh)) return k;
  const info = mesh.userData.landmark;
  mesh.visible = k > 0;
  mesh.geometry.setDrawRange(0, k === 0.5 ? info.half : info.all);
  return k;
}
