// THE LONG HILL, ground texture pass (beauty): the hill's soil, turf and path surface stop being one flat colour. Lazy (the stage's chunk, called from hillpathstageb.js), no texture, no light, no collider, no clock, no motion.
//   1. The grass mesh is re-tinted in place (no new triangles): turf patches, drier and lusher stripes, bare worn soil along the path, needle litter under the cedars, pale grit round the rocks.
//   2. ONE flat merged mesh (soft-edged, vertex colours): a trodden centre band, a ragged worn edge that blends the packed earth into the turf, damp and dusty mottles on the path, fallen needle and bamboo leaves.
//   3. ONE merged mesh of little solids: edging stones set along the path's sides and scattered turf tufts (leaning blades) on the verges and banks.
// What really grows and lies on such a hill (a cedar and bamboo hillside with a packed-earth path): granite and slate edging stones, needle litter under the conifers, bamboo leaf litter, moss on the damp bank, tussocky turf.
// Seeded only (mulberry32 streams), clear of the paths, the colliders and the job spots. LOW draws about half, LITE (rung 5 and up) draws none. About 2,000 triangles, two draw calls.
import * as THREE from 'three';
import { mulberry32 } from '../rng.js';
import { hash01 } from './hashmath.js';
import { smoothstep, lin } from './dressing.js';
import { litMaterial } from '../render/materials.js';
import * as P from './hillpathplan.js';
import { nearShape, terrainY, legY, legBreaks } from './hillpathground.js';

export const GROUNDTEX_CAPS = Object.freeze({ tris: 2500, meshes: 2 });
const LIFT = 0.05; // the earth ribbon (hillpathparts.js) lies 0.045 over the walk's own height

/** The quality tier's rung (a tier object, or a plain name). */
const rungOf = (/** @type {unknown} */ q) => {
  if (typeof q === 'string') return q === 'low' ? 3 : q === 'lite' ? 5 : 0;
  const t = /** @type {{ rung?: number, bare?: boolean, name?: string } | null | undefined} */ (q);
  return t?.bare ? 7 : (t?.rung ?? (t?.name === 'low' ? 3 : 0));
};
/** 1 on HIGH, 0.5 on LOW, 0 on LITE and below. */
export const groundTexScale = (/** @type {unknown} */ q) => { const r = rungOf(q); return r >= 5 ? 0 : r >= 3 ? 0.5 : 1; };

// ---- the legs: the main climb (heights from legY) and the side track (heights from the ground) --------------------------------------------------------------------------------------
/** @typedef {{ i: number, ax: number, az: number, dx: number, dz: number, len: number, w: number, y: (d: number) => number, breaks: number[] }} Leg */
/** @returns {Leg[]} */
function legs() {
  /** @type {Leg[]} */ const out = [];
  P.PATHS.forEach((g, gi) => g.segs.forEach(([ax, az, bx, bz], i) => {
    const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
    out.push({ i, ax, az, dx, dz, len, w: g.w, breaks: gi === 0 ? legBreaks(i) : [], y: gi === 0 ? (d) => legY(i, d) : (d) => terrainY(ax + dx * Math.min(len, Math.max(0, d)), az + dz * Math.min(len, Math.max(0, d))) });
  }));
  return out;
}
/** A point on a leg: d along it, `off` metres across (positive to its right-hand side). */
const at = (/** @type {Leg} */ l, /** @type {number} */ d, /** @type {number} */ off) => [l.ax + l.dx * d + l.dz * off, l.az + l.dz * d - l.dx * off];

// ---- the grass mesh's own surface, so nothing floats ---------------------------------------------------------------------------------------------------------------------------------
/** Reads the drawn ground's grid back (its vertex columns and rows) and answers height and colour at (x, z) the way the triangles will draw it. */
function surface(/** @type {THREE.Mesh} */ mesh) {
  const pos = mesh.geometry.attributes.position, col = mesh.geometry.attributes.color;
  let nx = 1;
  while (nx < pos.count && pos.getZ(nx) === pos.getZ(0)) nx++;
  const nz = pos.count / nx, xs = Array.from({ length: nx }, (_, i) => pos.getX(i)), zs = Array.from({ length: nz }, (_, j) => pos.getZ(j * nx));
  const find = (/** @type {number[]} */ a, /** @type {number} */ v) => { let lo = 0, hi = a.length - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (a[m] <= v) lo = m; else hi = m - 1; } return lo; };
  const out = [0, 0, 0];
  return {
    /** Fills a shared [y, ...] and, when `rgb` is given, the grass colour there. */
    y(/** @type {number} */ x, /** @type {number} */ z, /** @type {number[] | null} */ rgb = null) {
      const i = find(xs, Math.min(xs[nx - 1], Math.max(xs[0], x))), j = find(zs, Math.min(zs[nz - 1], Math.max(zs[0], z)));
      const u = Math.min(1, Math.max(0, (x - xs[i]) / (xs[i + 1] - xs[i]))), v = Math.min(1, Math.max(0, (z - zs[j]) / (zs[j + 1] - zs[j])));
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      const [p, q, r, wp, wq, wr] = u + v <= 1 ? [a, b, c, 1 - u - v, u, v] : [d, c, b, u + v - 1, 1 - u, 1 - v];
      if (rgb) for (let k = 0; k < 3; k++) rgb[k] = col.getComponent(p, k) * wp + col.getComponent(q, k) * wq + col.getComponent(r, k) * wr;
      out[0] = pos.getY(p) * wp + pos.getY(q) * wq + pos.getY(r) * wr;
      return out[0];
    },
  };
}

// ---- 1. the turf's colours ----------------------------------------------------------------------------------------------------------------------------------------------------------------------
const smooth = (/** @type {number} */ t) => t * t * (3 - 2 * t);
/** Value noise in [0, 1] on a lattice of `sx` by `sz` metres. */
function vnoise(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ sx, /** @type {number} */ sz, /** @type {number} */ salt) {
  const fx = x / sx, fz = z / sz, ix = Math.floor(fx), iz = Math.floor(fz), u = smooth(fx - ix), v = smooth(fz - iz);
  const h = (/** @type {number} */ a, /** @type {number} */ b) => hash01(ix + a, iz + b, salt);
  return (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v;
}
const TONE = { dry: lin(0xb0a566), lush: lin(0x3f6e36), soil: lin(0x9a7f55), needles: lin(0x8a7347), grit: lin(0xa7a595), clover: lin(0x6fa056) };
const mix = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Re-tints the grass mesh's vertex colours in place. No triangle is added. */
function retint(/** @type {THREE.Mesh} */ mesh) {
  const pos = mesh.geometry.attributes.position, col = /** @type {THREE.BufferAttribute} */ (mesh.geometry.attributes.color);
  const trees = P.hillTrees(), rocks = P.hillRocks();
  for (let k = 0; k < pos.count; k++) {
    const x = pos.getX(k), z = pos.getZ(k);
    if (Math.abs(x) > 60 || Math.abs(z) > 95) continue; // the far haze keeps its own colour
    let c = [col.getX(k), col.getY(k), col.getZ(k)];
    const patch = vnoise(x, z, 6, 6, 41), streak = vnoise(x, z, 3.2, 11, 43), fine = vnoise(x, z, 1.8, 1.8, 47);
    c = mix(c, TONE.dry, 0.75 * smoothstep(0.48, 0.75, patch)); // sun-dried tussocks
    c = mix(c, TONE.lush, 0.65 * smoothstep(0.5, 0.78, streak)); // damp stripes where water runs down the hill
    c = mix(c, TONE.clover, 0.3 * smoothstep(0.55, 0.85, fine) * (1 - smoothstep(0.5, 0.8, patch)));
    const gap = P.pathGap(x, z);
    c = mix(c, TONE.soil, (1 - smoothstep(0, 1.6, gap)) * (0.35 + 0.5 * fine)); // bare, trodden soil along the path
    for (const t of trees) { const d = Math.hypot(x - t.x, z - t.z) / (2.4 * t.s + 1.2); if (d < 1) c = mix(c, TONE.needles, 0.7 * (1 - d)); } // needle litter under the cedars
    for (const r of rocks) { const d = Math.hypot(x - r.x, z - r.z) / (r.r * 2.2 + 1); if (d < 1) c = mix(c, TONE.grit, 0.5 * (1 - d)); } // pale grit round the rocks
    col.setXYZ(k, c[0], c[1], c[2]);
  }
  col.needsUpdate = true;
}

// ---- 2. the flat layer, and 3. the little solids -------------------------------------------------------------------------------------------------------------------------------------
/** Collects triangles with a colour per vertex; the face normal is kept (flip: turn it up). */
function bag() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  /** @type {number[]} */ const nor = [];
  return {
    tri(/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number[]} */ ca, /** @type {number[]} */ cb = ca, /** @type {number[]} */ cc = ca, /** @type {number[] | null} */ n = null) {
      let [p, q, r, cp, cq, cr] = [a, b, c, ca, cb, cc];
      const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (!n && ny < 0) { [q, r, cq, cr] = [r, q, cr, cq]; nx = -nx; ny = -ny; nz = -nz; }
      const l = Math.hypot(nx, ny, nz) || 1;
      const nn = n ?? [nx / l, ny / l, nz / l];
      for (const [v, cc2] of [[p, cp], [q, cq], [r, cr]]) { pos.push(...v); col.push(...cc2); nor.push(...nn); }
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      return g;
    },
    get tris() { return pos.length / 9; },
  };
}
const shade = (/** @type {number[]} */ c, /** @type {number} */ k) => [c[0] * k, c[1] * k, c[2] * k];

const EARTH = lin(P.LOOK.earth), EDGE = lin(0x87744f);
const MOTTLE = [lin(0x8e7a55), lin(0xc9b98e), lin(0xa09a86), lin(0x7a6a4a), lin(0xb59f72)]; // damp, dust, gritty, dark earth, warm clay
const LEAVES = [lin(0x7d6a3b), lin(0x9a8744), lin(0x6b5a35), lin(0xa8985a)];
const STONES = [lin(0xa9a79c), lin(0x84827a), lin(0x9a8a73), lin(0x6a6c66)]; // granite, slate, weathered brown, dark slate
const BLADES = [lin(0x86ac62), lin(0x6c9a4f), lin(0x9bb56b), lin(0xb9ae6e), lin(0x578a45)];

/** Every placement the pass makes, as data (the tests read this). `scale` 1 is HIGH, 0.5 LOW. */
export function groundTexPlan(/** @type {number} */ scale = 1) {
  const L = legs(), main = L.filter((l) => l.w > 2), total = L.reduce((a, l) => a + l.len, 0);
  const cols = P.hillPathColliders();
  const pick = (/** @type {() => number} */ rnd, foot = 0) => { if (rnd() < foot) { const l = L[Math.floor(rnd() * 2)]; return { l, d: rnd() * l.len }; } let s = rnd() * total; for (const l of L) { if (s <= l.len) return { l, d: s }; s -= l.len; } return { l: L[0], d: 0 }; };
  const spots = [P.TEAHOUSE, P.WORKBELL, P.BENCH, P.HILLPATH_SPAWN];
  const free = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => {
    const B = P.HILLPATH_BOUNDS;
    if (x < B.minX + 1 || x > B.maxX - 1 || z < B.minZ + 1 || z > B.maxZ - 1) return false;
    if (Math.hypot(x - P.TEAHOUSE.x, z - P.TEAHOUSE.z) < 5 + r || Math.hypot(x - P.WORKBELL.x, z - P.WORKBELL.z) < 1.2 + r || Math.hypot(x - P.BENCH.x, z - P.BENCH.z) < 1.4 + r) return false;
    if (Math.hypot(x - spots[3].x, z - spots[3].z) < 1.2) return false;
    return !cols.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.12);
  };
  const n = (/** @type {number} */ k) => Math.round(k * scale);

  /** Edging stones: set a hand beyond the path's edge, mostly in little runs of two or three. */
  const stones = [];
  { const rnd = mulberry32(0x5707e), want = n(56);
    for (let tries = 0; stones.length < want && tries < 3000; tries++) {
      const { l, d } = pick(rnd), side = rnd() < 0.5 ? -1 : 1, run = rnd() < 0.4 ? 3 : 1;
      for (let k = 0; k < run && stones.length < want; k++) {
        const dd = d + k * (0.35 + rnd() * 0.3), r = 0.14 + rnd() * rnd() * 0.3, off = side * (l.w / 2 + r * 0.55 + 0.06 + rnd() * 0.5);
        if (dd < 0 || dd > l.len) continue;
        const [x, z] = at(l, dd, off);
        if (P.pathGap(x, z) < r * 0.7 || !free(x, z, r)) continue;
        stones.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, r, h: r * (0.5 + rnd() * 0.35), tone: Math.floor(rnd() * STONES.length), yaw: rnd() * 6.283 });
      }
    } }
  /** Pebbles: a few loose ones on the path itself. */
  const pebbles = [];
  { const rnd = mulberry32(0xbeb1e), want = n(56);
    for (let tries = 0; pebbles.length < want && tries < 800; tries++) {
      const { l, d } = pick(rnd, 0.35), r = 0.04 + rnd() * 0.07, off = (rnd() - 0.5) * (l.w - 0.5);
      const [x, z] = at(l, d, off);
      if (!free(x, z, r) || P.pathGap(x, z) > -0.2) continue;
      pebbles.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, r, tone: Math.floor(rnd() * STONES.length), yaw: rnd() * 6.283 });
    } }
  /** Turf tufts: leaning blades, thickest along the path's sides and thinning up the bank. */
  const tufts = [];
  { const rnd = mulberry32(0x7af7), want = n(112);
    for (let tries = 0; tufts.length < want && tries < 4000; tries++) {
      const { l, d } = pick(rnd), side = rnd() < 0.5 ? -1 : 1, off = side * (l.w / 2 + 0.22 + rnd() * rnd() * 10), [x, z] = at(l, d, off);
      if (P.pathGap(x, z) < 0.2 || !free(x, z, 0.1)) continue;
      tufts.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, h: 0.32 + rnd() * 0.4, tone: Math.floor(rnd() * BLADES.length), yaw: rnd() * 6.283 });
    } }
  /** Fallen leaves: small fans of needles and bamboo leaves near the cedars and the bamboo, and a few elsewhere. */
  const litter = [];
  { const rnd = mulberry32(0x1eaf5), want = n(26), trees = P.hillTrees(), bam = P.VISIBLE_GROVE;
    for (let tries = 0; litter.length < want && tries < 2000; tries++) {
      const { l, d } = pick(rnd), off = (rnd() < 0.5 ? -1 : 1) * (l.w / 2 + 0.1 + rnd() * 2.5), [x, z] = at(l, d, off);
      const near = trees.some((t) => Math.hypot(x - t.x, z - t.z) < 7) || (x > bam.minX - 4 && x < bam.maxX + 4 && z > bam.minZ - 4 && z < bam.maxZ + 4);
      if (!near && rnd() < 0.7) continue;
      if (P.pathGap(x, z) < -0.5 || !free(x, z, 0.2)) continue;
      litter.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, s: 0.7 + rnd() * 0.6, yaw: rnd() * 6.283, tone: Math.floor(rnd() * LEAVES.length) });
    } }
  /** Mottles on the path: damp, dusty, gritty or clay-coloured patches that fade into the packed earth. */
  /** @type {{ x: number, z: number, leg: number, d: number, off: number, rl: number, rw: number, tone: number, lift: number }[]} */ const mottles = [];
  { const rnd = mulberry32(0x30771e), want = n(84);
    for (let tries = 0; mottles.length < want && tries < 3000; tries++) {
      const { l, d } = pick(rnd, 0.35), rl = 0.6 + rnd() * rnd() * 1.1, rw = Math.min(1.1, rl * (0.5 + rnd() * 0.4)), off = (rnd() - 0.5) * (l.w - rw * 1.4);
      if (d < rl || d > l.len - rl) continue;
      const [x, z] = at(l, d, off);
      if (mottles.some((o) => Math.hypot(o.x - x, o.z - z) < (o.rl + rl) * 0.85)) continue; // patches never lie over each other: a rim over a patch would show as a hard edge
      mottles.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, leg: L.indexOf(l), d, off, rl, rw, tone: Math.floor(rnd() * MOTTLE.length), lift: 0.004 * (mottles.length % 7) });
    } }
  return { stones, pebbles, tufts, litter, mottles, legs: L, main };
}

/** Draws the pass into `scene`. `quality` is the walk's tier. Returns the two meshes' names and the triangle count (nothing at all on LITE). */
export function drawGroundTexture(/** @type {THREE.Scene} */ scene, /** @type {unknown} */ quality = undefined) {
  const scale = groundTexScale(quality);
  const ground = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('hillpath:ground'));
  if (!scale || !ground) return { meshes: [], tris: 0 };
  retint(ground);
  const S = surface(ground), plan = groundTexPlan(scale);
  const flat = bag(), solid = bag();
  const step = scale < 1 ? 6 : 3.2, wob = (/** @type {number} */ a, /** @type {number} */ b) => hash01(a, b, 91);

  // the worn centre band and the ragged edge of each leg
  plan.legs.forEach((l, li) => {
    const ds = [0, l.len, ...l.breaks];
    for (let d = step; d < l.len - 0.5; d += step) ds.push(d + (wob(li, d) - 0.5) * step * 0.4);
    ds.sort((a, b) => a - b);
    const bw = (/** @type {number} */ d) => (l.w > 2 ? 0.55 : 0.4) + 0.2 * wob(li, d * 1.3), tone = (/** @type {number} */ d) => 0.95 + 0.08 * wob(li, d * 0.7 + 3);
    for (let k = 0; k + 1 < ds.length; k++) {
      const d0 = ds[k], d1 = ds[k + 1];
      if (d1 - d0 < 0.3) continue;
      const row = (/** @type {number} */ d) => { // three across: the band fades out at both sides
        const w = bw(d), y = l.y(d) + LIFT + 0.012, c = shade(EARTH, tone(d));
        return [[at(l, d, -w), EARTH], [at(l, d, 0), c], [at(l, d, w), EARTH]].map(([p, cc]) => ({ p: [p[0], y, p[1]], c: /** @type {number[]} */ (cc) }));
      };
      const A = row(d0), B = row(d1);
      for (let j = 0; j < 2; j++) {
        flat.tri(A[j].p, B[j].p, A[j + 1].p, A[j].c, B[j].c, A[j + 1].c);
        flat.tri(A[j + 1].p, B[j].p, B[j + 1].p, A[j + 1].c, B[j].c, B[j + 1].c);
      }
    }
    if (l.w < 2) return; // the side track keeps its band and mottles only
    for (const side of [-1, 1]) { // the worn edge: soil at the path's side, turf colour a little way out
      for (let k = 0; k + 1 < ds.length; k++) {
        const pts = [ds[k], ds[k + 1]].map((d) => {
          const out = 0.28 + 0.5 * wob(li * 3 + side, d * 0.9), inner = at(l, d, side * (l.w / 2 - 0.12)), outer = at(l, d, side * (l.w / 2 + out));
          return { d, inner, outer, ok: P.pathGap(outer[0], outer[1]) > 0.18 && P.pathGap(inner[0], inner[1]) > -0.4 };
        });
        if (!pts[0].ok || !pts[1].ok || pts[1].d - pts[0].d < 0.3) continue;
        const v = pts.map((p) => {
          const rgb = [0, 0, 0], yo = S.y(p.outer[0], p.outer[1], rgb) + 0.035;
          return { a: [p.inner[0], l.y(p.d) + LIFT + 0.008, p.inner[1]], b: [p.outer[0], yo, p.outer[1]], cb: shade(rgb, 0.93) };
        });
        const cin = shade(EDGE, 0.96 + 0.08 * wob(li, ds[k]));
        flat.tri(v[0].a, v[1].a, v[0].b, cin, cin, v[0].cb);
        flat.tri(v[0].b, v[1].a, v[1].b, v[0].cb, cin, v[1].cb);
      }
    }
  });

  // the mottles: a centre colour that fades to the earth at a ragged rim (six points each)
  for (const m of plan.mottles) {
    const l = plan.legs[m.leg], ca = mix(EARTH, MOTTLE[m.tone], 0.88), ys = l.y(m.d) + LIFT + 0.016 + m.lift;
    const rim = [0, 1, 2, 3, 4].map((q) => {
      const a = (q / 5) * 6.283 + wob(m.x, q) * 0.6, k = 0.75 + 0.5 * wob(m.z, q + 7), ox = Math.cos(a) * m.rw * k, oz = Math.sin(a) * m.rl * k;
      return [m.x + l.dx * oz + l.dz * ox, l.y(Math.min(l.len, Math.max(0, m.d + oz))) + LIFT + 0.016 + m.lift * 0.5, m.z + l.dz * oz - l.dx * ox];
    });
    for (let q = 0; q < 5; q++) flat.tri([m.x, ys, m.z], rim[q], rim[(q + 1) % 5], ca, EARTH, EARTH);
  }

  // fallen leaves: each a narrow pointed blade lying on the ground, in little fans
  for (const f of plan.litter) {
    const nLeaf = 6;
    for (let q = 0; q < nLeaf; q++) {
      const a = wob(f.x * 3 + f.yaw, q + 30) * 6.283, len = (0.2 + 0.14 * wob(f.z, q + 3)) * f.s, ex = f.x + Math.cos(a) * len, ez = f.z + Math.sin(a) * len;
      const wx = -Math.sin(a) * 0.04 * f.s, wz = Math.cos(a) * 0.04 * f.s, c = shade(LEAVES[(f.tone + q) % LEAVES.length], 0.9 + 0.2 * wob(f.x, q + 9));
      const ox = f.x + (wob(f.x, q + 20) - 0.5) * 0.7, oz = f.z + (wob(f.z, q + 21) - 0.5) * 0.7, yy = S.y(ox, oz) + 0.032 + q * 0.0015;
      flat.tri([ox + wx, yy, oz + wz], [ox - wx, yy, oz - wz], [ox + (ex - f.x), yy + 0.004, oz + (ez - f.z)], c, c, shade(c, 0.8));
    }
  }

  // edging stones and pebbles: a low faceted dome, sunk a little into the ground
  const dome = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ yaw, /** @type {number[]} */ c, /** @type {number} */ sides) => {
    const base = S.y(x, z);
    const rim = [];
    for (let q = 0; q < sides; q++) {
      const a = yaw + (q / sides) * 6.283, k = 0.8 + 0.4 * wob(x + q, z), px = x + Math.cos(a) * r * k, pz = z + Math.sin(a) * r * 0.82 * k;
      rim.push([px, S.y(px, pz) - 0.025, pz]);
    }
    const top = [x + (wob(x, z + 1) - 0.5) * r * 0.4, base + h, z + (wob(x + 2, z) - 0.5) * r * 0.4];
    for (let q = 0; q < sides; q++) solid.tri(rim[q], rim[(q + 1) % sides], top, shade(c, 0.86), shade(c, 0.86), c);
  };
  for (const s of plan.stones) dome(s.x, s.z, s.r, s.h, s.yaw, STONES[s.tone], 6);
  for (const p of plan.pebbles) {
    const l = plan.legs.reduce((b, k) => { const t = Math.min(k.len, Math.max(0, (p.x - k.ax) * k.dx + (p.z - k.az) * k.dz)); const dd = Math.hypot(p.x - (k.ax + k.dx * t), p.z - (k.az + k.dz * t)); return dd < b.dd ? { k, t, dd } : b; }, { k: plan.legs[0], t: 0, dd: 1e9 });
    const base = l.k.y(l.t) + LIFT, rim = [0, 1, 2, 3].map((q) => [p.x + Math.cos(p.yaw + q * 1.57) * p.r, base - 0.005, p.z + Math.sin(p.yaw + q * 1.57) * p.r * 0.8]);
    const top = [p.x, base + p.r * 0.7, p.z], c = STONES[p.tone];
    for (let q = 0; q < 4; q++) solid.tri(rim[q], rim[(q + 1) % 4], top, shade(c, 0.88), shade(c, 0.88), c);
  }
  // turf tufts: five blades leaning out from the root, dark at the foot and light at the tip
  const UP = [0, 1, 0];
  for (const t of plan.tufts) {
    const y0 = S.y(t.x, t.z) - 0.02, c = BLADES[t.tone];
    for (let q = 0; q < 4; q++) {
      const a = t.yaw + q * 1.57 + wob(t.x, q) * 0.5, lean = 0.1 + 0.09 * wob(t.z, q + 5), hh = t.h * (0.7 + 0.5 * wob(t.x + q, t.z)), wx = -Math.sin(a) * 0.04, wz = Math.cos(a) * 0.04;
      solid.tri([t.x + wx, y0, t.z + wz], [t.x - wx, y0, t.z - wz], [t.x + Math.cos(a) * lean * hh * 2, y0 + hh, t.z + Math.sin(a) * lean * hh * 2], shade(c, 0.62), shade(c, 0.62), shade(c, 1.12), UP);
    }
  }

  /** @type {string[]} */ const meshes = [];
  const mk = (/** @type {ReturnType<typeof bag>} */ b, /** @type {string} */ name, /** @type {THREE.Material} */ mat) => {
    const m = new THREE.Mesh(b.geometry(), mat);
    m.name = name; m.castShadow = false; m.receiveShadow = true;
    Object.assign(m.userData, { ground: true, noCast: true, noContactShadow: true, noMerge: true });
    scene.add(m);
    meshes.push(m.name);
  };
  mk(flat, 'hillpath:groundtex', litMaterial(0xffffff, { vertexColors: true, roughness: 0.97, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  mk(solid, 'hillpath:groundsolids', litMaterial(0xffffff, { vertexColors: true, roughness: 0.93, side: THREE.DoubleSide }));
  return { meshes, tris: flat.tris + solid.tris };
}
