// Cenote Pueblo, beauty pass: THE GROUND. Drawn with the lazy stage (cenotestageb.js calls drawGround). A hill village's soil, as it really lies in the dry limestone country of the Yucatan:
// a packed ochre lane with a worn, ragged edge (one textured overlay), paved plaza and apron laid in uneven cream flagstones with dark joints (slabs that bulge a little in the middle),
// small limestone cobbles and pebbles spilled along the lane's edge, tufts of dry bunch grass, fallen fig and tamarind leaves under the trees, and moss cushions in the damp between the apron and the rim.
// Two draw calls: the earth overlay (sand texture, vertex colours) and everything else (vertex colours). Static: nothing moves, so reduced motion is the same frame. Seeded (mulberry32), no clock, no Math.random.
// LOW draws about half of it; LITE draws none (and leaves the ground tint alone).
import * as THREE from 'three';
import * as P from './cenoteplan.js';
import * as Q from './cenotepuebloplan.js';
import { litMaterial } from '../render/materials.js';
import { mulberry32 } from '../rng.js';
import { tintGround } from './dressing.js';

/** The pass's own numbers (the contract test reads them). */
export const GROUND = Object.freeze({
  trisMax: 2500, // the budget: an M1 iPad Air
  tuftsMax: 250, stonesMax: 30, leavesMax: 24, mossMax: 8,
  plazaSlab: Object.freeze({ cols: 8, rows: 6 }), apronSlabs: 34,
  seed: 0x6e07, match: 1, tile: 2.2, // the lane's earth texture covers 2.2 m a tile
});

const EARTH = 0xd8b57e, GRASS_EDGE = 0xaeb264;
/** @typedef {{ x: number, z: number, r: number }} Circle */

/** A flat-shaded triangle pile with a colour at every corner. */
function pile() {
  const p = /** @type {number[]} */ ([]), c = /** @type {number[]} */ ([]), u = /** @type {number[]} */ ([]);
  const col = new THREE.Color();
  return {
    p, c, u,
    /** Adds a triangle (a, b, c are [x, y, z]; ca, cb, cc hex or Color); wound so the face looks up unless `both`. */
    tri(/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ d, /** @type {THREE.Color} */ ca, /** @type {THREE.Color} */ cb, /** @type {THREE.Color} */ cc, both = false) {
      const ny = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]);
      if (!both && ny < 0) { const t = b; b = d; d = t; const q = cb; cb = cc; cc = q; }
      for (const [v, k] of /** @type {[number[], THREE.Color][]} */ ([[a, ca], [b, cb], [d, cc]])) { p.push(v[0], v[1], v[2]); c.push(k.r, k.g, k.b); u.push(v[0] / GROUND.tile, v[2] / GROUND.tile); }
    },
    col(/** @type {number} */ hex, k = 1) { return col.clone().setHex(hex).multiplyScalar(k); },
    geometry(/** @type {boolean} */ withUv) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      if (withUv) g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
      g.computeVertexNormals();
      return g;
    },
  };
}

const gy = (/** @type {number} */ z) => P.hillY(z);
const PLAZA_RECT = Object.freeze({ x0: -10.8, x1: 10.8, z0: -44.8, z1: -32.2 });
/** The things standing on the plaza's paving (the slabs and the leaves keep round them). */
const PLAZA_SOLIDS = Object.freeze([{ x: Q.PLAZA.x - 4, z: Q.PLAZA.z, r: 1.45 }, { x: Q.PLAZA.x + 3, z: Q.PLAZA.z - 2, r: 0.5 }, { x: P.BENCH.x, z: P.BENCH.z, r: 1.15 }, ...P.PLAZA_TREES.map((t) => ({ x: t.x, z: t.z, r: 0.5 }))]);
const inPlaza = (/** @type {number} */ x, /** @type {number} */ z, pad = 0) => x > PLAZA_RECT.x0 - pad && x < PLAZA_RECT.x1 + pad && z > PLAZA_RECT.z0 - pad && z < PLAZA_RECT.z1 + pad;
const inHouse = (/** @type {number} */ x, /** @type {number} */ z, pad = 0.2) => Q.HOUSES.some((h) => Math.abs(x - h.x) < h.w / 2 + pad && Math.abs(z - h.z) < (h.w * 0.9) / 2 + pad);

/** Is (x, z) free ground for a loose thing of radius r: in the bounds, off paths (by `gap`), off every collider, house, the water and its apron, and the paving. */
export function groundFree(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ gap, /** @type {readonly Circle[]} */ colliders) {
  const B = P.CENOTE_BOUNDS;
  if (x < B.minX + 1 || x > B.maxX - 1 || z < B.minZ + 1 || z > B.maxZ - 1) return false;
  if (P.pathGap(x, z) < gap) return false;
  if (Math.hypot(x - Q.CENOTE.x, z - Q.CENOTE.z) < 10.2 + r) return false; // the water, the apron and the strip of moss before the rim
  if (inPlaza(x, z, 0.6) || inHouse(x, z, 0.15 + r)) return false;
  for (const c of colliders) if (Math.hypot(x - c.x, z - c.z) < c.r + r + 0.1) return false;
  return true;
}

/** The ground's second tint: pale marl, rusty soil, drier grass up the hill, and a fresher green in the cenote's damp; multiplies what is there. Smooth, so the 2 m vertices carry it. */
export function groundTint2(/** @type {number} */ x, /** @type {number} */ z) {
  const a = Math.sin(x * 0.85 + 1.3) * Math.cos(z * 0.72 - 0.4), b = Math.sin((x - z) * 0.61 + 2.1) * Math.sin(z * 0.5 + x * 0.33);
  const damp = Math.max(0, 1 - Math.hypot(x - Q.CENOTE.x, z - Q.CENOTE.z) / 30); // fresher green near the water
  const dry = Math.max(0, Math.min(1, (gy(z) - 1) / 5)); // paler, yellower up the hill
  const r = 1 + 0.17 * a + 0.06 * dry - 0.07 * damp, g = 1 + 0.1 * b + 0.01 * dry + 0.05 * damp, bl = 1 - 0.24 * a - 0.06 * dry - 0.08 * b;
  return [r, g, bl];
}

/** Cream flagstones laid on a paved rectangle or ring: each a quad whose middle bulges, so the four faces catch the sun differently. */
function slab(/** @type {ReturnType<typeof pile>} */ k, /** @type {number[][]} */ corners, /** @type {number} */ y, /** @type {() => number} */ rnd, /** @type {((z: number) => number) | null} */ yAt = null) {
  const cx = corners.reduce((s, q) => s + q[0], 0) / 4, cz = corners.reduce((s, q) => s + q[1], 0) / 4;
  const tone = rnd(), base = tone < 0.3 ? 0xe9e0c8 : tone < 0.6 ? 0xdcd2b8 : tone < 0.85 ? 0xd2c7ac : 0xc9bda2; // limestone: cream to a warm grey
  const lift = 0.018 + rnd() * 0.02;
  const mid = [cx, (yAt ? yAt(cz) : y) + lift, cz], hi = k.col(base, 1.05 + rnd() * 0.04), lo = k.col(base, 0.9);
  const v = corners.map((q) => [q[0], (yAt ? yAt(q[1]) : y) + rnd() * 0.012, q[1]]);
  for (let i = 0; i < 4; i++) k.tri(v[i], v[(i + 1) % 4], mid, lo, lo, hi);
}

function plazaSlabs(/** @type {ReturnType<typeof pile>} */ k, /** @type {() => number} */ rnd, /** @type {number} */ div) {
  const R = PLAZA_RECT, y = gy(Q.PLAZA.z) + 0.02, cols = Math.round(GROUND.plazaSlab.cols / div), rows = Math.round(GROUND.plazaSlab.rows / div);
  const w = (R.x1 - R.x0) / cols, d = (R.z1 - R.z0) / rows, gap = 0.05 * Math.sqrt(div);
  const dark = k.col(0x8a7e68);
  k.tri([R.x0, y + 0.012, R.z0], [R.x1, y + 0.012, R.z0], [R.x1, y + 0.012, R.z1], dark, dark, dark); // the joints: a dark floor the slabs stand a little above
  k.tri([R.x0, y + 0.012, R.z0], [R.x1, y + 0.012, R.z1], [R.x0, y + 0.012, R.z1], dark, dark, dark);
  for (let j = 0; j < rows; j++) {
    const shift = (j % 2) * 0.5 * w + (rnd() - 0.5) * 0.3; // courses are staggered
    const edge = /** @type {number[]} */ ([]); // one edge shared by two neighbours, so a joint is a joint and not a gap
    for (let i = -1; i <= cols + 1; i++) edge.push(R.x0 + (i + (rnd() - 0.5) * 0.1) * w + shift);
    for (let i = -1; i <= cols; i++) {
      const x0 = Math.max(R.x0, edge[i + 1]), x1 = Math.min(R.x1, edge[i + 2]);
      if (x1 - x0 < 0.5) continue;
      const z0 = R.z0 + j * d, z1 = z0 + d, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      if (PLAZA_SOLIDS.some((s) => Math.hypot(cx - s.x, cz - s.z) < s.r * 0.75)) { rnd(); rnd(); rnd(); continue; }
      const jx = (rnd() - 0.5) * 0.06;
      slab(k, [[x0 + gap, z0 + gap], [x1 - gap + jx, z0 + gap], [x1 - gap, z1 - gap], [x0 + gap + jx, z1 - gap]], y + 0.012, rnd);
    }
  }
}

function apronSlabs(/** @type {ReturnType<typeof pile>} */ k, /** @type {() => number} */ rnd, /** @type {number} */ div) {
  const C = Q.CENOTE, A = Q.APRON, y = 0.04, rows = div > 1 ? 1 : 2, n0 = Math.round(GROUND.apronSlabs / div), dark = k.col(0x8a7e68), seg = 32;
  for (let s = 0; s < seg; s++) { // the joints: a dark ring under the slabs
    const a0 = (s / seg) * Math.PI * 2, a1 = ((s + 1) / seg) * Math.PI * 2;
    const p = (/** @type {number} */ r, /** @type {number} */ a) => [C.x + Math.cos(a) * r, y + 0.003, C.z + Math.sin(a) * r];
    k.tri(p(A.rMin, a0), p(A.rMax, a0), p(A.rMax, a1), dark, dark, dark);
    k.tri(p(A.rMin, a0), p(A.rMax, a1), p(A.rMin, a1), dark, dark, dark);
  }
  const rw = (A.rMax - A.rMin) / rows;
  for (let row = 0; row < rows; row++) {
    const r0 = A.rMin + row * rw + 0.04, r1 = A.rMin + (row + 1) * rw - 0.04, n = n0 + row * 3, off = row * 0.5 + rnd() * 0.2;
    for (let i = 0; i < n; i++) {
      const a0 = ((i + off) / n) * Math.PI * 2 + 0.014, a1 = ((i + 1 + off) / n) * Math.PI * 2 - 0.014;
      const q = (/** @type {number} */ r, /** @type {number} */ a) => [C.x + Math.cos(a) * r, C.z + Math.sin(a) * r];
      slab(k, [q(r0, a0), q(r0, a1), q(r1, a1), q(r1, a0)], y + 0.01, rnd);
    }
  }
}

/** A low pebble, cobble or moss cushion: a worn dome of `n` sides, its rim sunk in the ground and darkened (a touch of contact shadow), its top a little off centre. */
function dome(/** @type {ReturnType<typeof pile>} */ k, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ n, /** @type {number} */ hex, /** @type {() => number} */ rnd) {
  const yaw = rnd() * 6.283, sq = 0.65 + rnd() * 0.35, apex = [x + (rnd() - 0.5) * r * 0.5, y + h, z + (rnd() - 0.5) * r * 0.5];
  const top = k.col(hex, 1.1 + rnd() * 0.08), rim = k.col(hex, 0.62 + rnd() * 0.08);
  const ring = /** @type {number[][]} */ ([]);
  for (let i = 0; i < n; i++) { const a = yaw + (i / n) * 6.283, rr = r * (0.8 + rnd() * 0.4); ring.push([x + Math.cos(a) * rr, y - 0.01, z + Math.sin(a) * rr * sq]); }
  for (let i = 0; i < n; i++) k.tri(apex, ring[i], ring[(i + 1) % n], top, rim, rim);
}

/** A tuft of dry bunch grass: blades that lean outward and tip over, dark at the root and straw at the tip. */
function tuft(/** @type {ReturnType<typeof pile>} */ k, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ s, /** @type {() => number} */ rnd) {
  const kind = rnd(), root = k.col(kind < 0.55 ? 0x66702f : 0x7a6a38), tip = k.col(kind < 0.3 ? 0xd9cc86 : kind < 0.7 ? 0xc3c26e : 0x9db05a);
  const n = 4;
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.283 + i * 1.6, lean = 0.07 + rnd() * 0.11, hh = (0.3 + rnd() * 0.3) * s, bx = x + Math.cos(a) * 0.06 * s, bz = z + Math.sin(a) * 0.06 * s, wd = 0.06 * s;
    const tx = bx + Math.cos(a) * lean * s, tz = bz + Math.sin(a) * lean * s, px = -Math.sin(a) * wd, pz = Math.cos(a) * wd;
    k.tri([bx - px, y, bz - pz], [bx + px, y, bz + pz], [tx, y + hh, tz], root, root, tip, true);
  }
}

/** A fallen leaf: a flat diamond with one edge lifted, lying where it fell. */
function leaf(/** @type {ReturnType<typeof pile>} */ k, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {() => number} */ rnd) {
  const a = rnd() * 6.283, L = 0.13 + rnd() * 0.09, W = L * 0.36, ca = Math.cos(a), sa = Math.sin(a), lift = 0.012 + rnd() * 0.02;
  const t = rnd(), hex = t < 0.35 ? 0xb98a46 : t < 0.65 ? 0x9b7a3c : t < 0.85 ? 0x8a9448 : 0xc7a15a;
  const c = k.col(hex, 0.95 + rnd() * 0.12), c2 = k.col(hex, 0.72);
  const at = (/** @type {number} */ f, /** @type {number} */ w, /** @type {number} */ h) => [x + ca * f * L - sa * w, y + h, z + sa * f * L + ca * w];
  k.tri(at(-0.5, 0, 0.004), at(0, -W, lift), at(0, W, 0.004), c2, c, c);
  k.tri(at(0, -W, lift), at(0.5, 0, 0.004 + lift * 0.4), at(0, W, 0.004), c, c, c);
}

/** The lawn's own colour at (x, z) as it is drawn (vertex colour times the material colour, read off its 2 m grid), so the earth's outer nodes can match what they lie on. */
function lawnSampler(/** @type {THREE.Object3D | undefined} */ lawn) {
  const mesh = /** @type {THREE.Mesh | undefined} */ (lawn), at = mesh?.geometry?.attributes?.color, base = /** @type {THREE.MeshStandardMaterial | undefined} */ (mesh?.material)?.color;
  const out = new THREE.Color(GRASS_EDGE);
  if (!at || !base) return () => out;
  const n = Math.round(Math.sqrt(at.count)), cell = 120 / (n - 1), t0 = new THREE.Color(), t1 = new THREE.Color(), t2 = new THREE.Color(), t3 = new THREE.Color();
  const px = (/** @type {THREE.Color} */ c, /** @type {number} */ i, /** @type {number} */ j) => c.setRGB(at.getX(j * n + i), at.getY(j * n + i), at.getZ(j * n + i));
  return (/** @type {number} */ x, /** @type {number} */ z) => { // plane vertex (i, j) lies at world x = i cell - 60, z = j cell - 60
    const fx = Math.min(n - 1.001, Math.max(0, (x + 60) / cell)), fz = Math.min(n - 1.001, Math.max(0, (z + 60) / cell)), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
    px(t0, i, j).lerp(px(t1, i + 1, j), u);
    px(t2, i, j + 1).lerp(px(t3, i + 1, j + 1), u);
    return out.copy(t0).lerp(t2, v).multiply(base).multiplyScalar(GROUND.match);
  };
}

/**
 * The earth: rows of nodes (z, xs) on the hill. It is a skin on the ground, not a patch: the outermost nodes take the lawn's own colour (and sit at a ragged, wandering edge) and the next ones
 * are half grass, so the lane melts into the turf; the middle shows two worn tracks and a dusty crown.
 */
function earth(/** @type {ReturnType<typeof pile>} */ k, /** @type {{ z: number, xs: number[] }[]} */ rows, /** @type {() => number} */ rnd, /** @type {(x: number, z: number) => THREE.Color} */ turf, lane = false, join = false, lift = 0.025) {
  const base = k.col(EARTH), last = rows.length - 1;
  const pos = /** @type {number[][][]} */ ([]);
  const nodes = rows.map((r, j) => r.xs.map((x, i) => {
    const m = r.xs.length - 1, side = i === 0 || i === m, near = i === 1 || i === m - 1, end = !join && (j === 0 || j === last) && Math.abs(x) > 1.8, u = Math.abs((i / m) * 2 - 1);
    const z = r.z + (side || end ? (rnd() - 0.5) * 0.6 : 0), px = x + (side ? (rnd() - 0.5) * 0.9 : near ? (rnd() - 0.5) * 0.35 : 0);
    (pos[j] ??= [])[i] = [px, gy(z) + lift, z];
    const track = lane && u > 0.2 && u < 0.45, kk = 0.92 + rnd() * 0.16 + (lane && u < 0.2 ? 0.06 : 0) - (track ? 0.08 : 0);
    const mixGrass = side || end ? 1 : near ? 0.5 + rnd() * 0.3 : lane && u > 0.5 ? 0.12 + rnd() * 0.2 : 0;
    return base.clone().multiplyScalar(kk).lerp(turf(px, z), mixGrass);
  }));
  const at = (/** @type {number} */ j, /** @type {number} */ i) => pos[j][i];
  for (let j = 0; j < last; j++) {
    for (let i = 0; i + 1 < rows[j].xs.length; i++) {
      k.tri(at(j, i), at(j, i + 1), at(j + 1, i + 1), nodes[j][i], nodes[j][i + 1], nodes[j + 1][i + 1]);
      k.tri(at(j, i), at(j + 1, i + 1), at(j + 1, i), nodes[j][i], nodes[j + 1][i + 1], nodes[j + 1][i]);
    }
  }
}

/** The lane's rows from the apron to the plaza: about every 2.2 m (4.4 m on LOW), a ragged edge that wanders about 1.5 m out from the middle and fades out over another metre. */
function laneRows(/** @type {() => number} */ rnd, /** @type {number} */ step) {
  const zs = [28.8], breaks = [-4, -14, -18, -28, -32]; // rows at the hill's own corners (the ground is straight between corners, so the skin lies on it)
  for (let z = 28.8, b = 0; z > -32;) { const next = Math.max(z - 2.2 * step, breaks[b]); zs.push(next); if (next === breaks[b]) b++; z = next; }
  return zs.map((z, j) => {
    const w = 1.45 + 0.35 * Math.sin(j * 0.9 + 1) + rnd() * 0.3, l = w + (rnd() - 0.5) * 0.4, r = w + (rnd() - 0.5) * 0.4;
    return { z, xs: [-l - 1.1, -l - 0.35, -l * 0.62, -l * 0.3, 0, r * 0.3, r * 0.62, r + 0.35, r + 1.1] };
  });
}

/**
 * Draws the ground's second skin into the scene: returns the meshes added ([] on LITE).
 * `water.quality` is the walk's tier: 'high' | 'low' | 'lite'.
 */
export function drawGround(/** @type {THREE.Scene} */ scene, /** @type {{ quality?: string }} */ water = {}) {
  const quality = water.quality ?? 'high';
  if (quality === 'lite') return [];
  const div = quality === 'low' ? 2 : 1, rnd = mulberry32(GROUND.seed), colliders = P.cenoteColliders();
  const lawn = scene.children.find((o) => o.userData.ground);
  if (lawn) { tintGround(/** @type {THREE.Mesh} */ (lawn), groundTint2); }

  const e = pile(), k = pile(), placed = /** @type {{ kind: string, x: number, z: number, r: number }[]} */ ([]); // where the loose things lie (the contract test reads it)
  const turf = lawnSampler(lawn);
  earth(e, laneRows(rnd, div), rnd, turf, true);
  earth(e, [28.8, 30, 31.2].map((z) => ({ z, xs: [-15.2, -11, -7, -3.6, 0, 3.6, 7, 11, 15.2] })), rnd, turf); // the north terrace
  for (const s of [-1, 1]) {
    earth(e, [31.2, 38.8].map((z) => ({ z, xs: [12.8, 14, 15.2].map((x) => s * x).sort((a, b) => a - b) })), rnd, turf, false, true); // down to the root stair
    earth(e, [38.8, 41.2].map((z) => ({ z, xs: [9.2, 12.2, 15.2].map((x) => s * x).sort((a, b) => a - b) })), rnd, turf, false, true);
  }

  // each door's threshold stone (a worn limestone step, level with the door's foot)
  Q.HOUSES.forEach((h, i) => {
    if (i % div) return;
    const face = h.x < 0 ? 1 : -1, x0 = h.x + face * (h.w / 2 + 0.1), x1 = x0 + face * 0.9;
    slab(k, [[x0, h.z - 0.65], [x1, h.z - 0.65 + (rnd() - 0.5) * 0.1], [x1, h.z + 0.65], [x0, h.z + 0.65]], 0, rnd, (z) => Math.max(gy(z), gy(h.z) - 0.03) + 0.01);
  });
  plazaSlabs(k, rnd, div);
  apronSlabs(k, rnd, div);

  // cobbles and pebbles spilled along the lane's edge, and a few across the verges
  let stones = 0;
  const cobbles = [0xcfc3a4, 0xb9aa88, 0xa59373, 0x9a8a70, 0xc4b08a];
  for (let z = 30; z > -31 && stones < GROUND.stonesMax / div; z -= 1.4) {
    for (const s of [-1, 1]) {
      if (rnd() > 0.55) continue;
      const x = s * (1.65 + rnd() * 1.1), zz = z + (rnd() - 0.5) * 1.2, r = 0.1 + rnd() * rnd() * 0.2;
      if (!groundFree(x, zz, r, 0.05, colliders) || stones >= GROUND.stonesMax / div) continue;
      dome(k, x, gy(zz), zz, r, r * (0.45 + rnd() * 0.3), 6 + Math.floor(rnd() * 3), cobbles[Math.floor(rnd() * cobbles.length)], rnd);
      placed.push({ kind: 'stone', x, z: zz, r });
      stones++;
    }
  }

  // moss cushions: the damp between the apron and the rim
  for (let i = 0, m = 0; i < 60 && m < GROUND.mossMax / div; i++) {
    const a = ((P.RIM.from + rnd() * (P.RIM.to - P.RIM.from)) * Math.PI) / 180, r = 9.55 + rnd() * 0.35, x = Q.CENOTE.x + Math.cos(a) * r, z = Q.CENOTE.z + Math.sin(a) * r, sz = 0.14 + rnd() * 0.16;
    if (P.pathGap(x, z) < 0.5 || z > P.CENOTE_BOUNDS.maxZ - 1 || colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + sz + 0.1)) continue;
    dome(k, x, 0, z, sz, sz * 0.5, 7, rnd() < 0.5 ? 0x5f8a3e : 0x76a04c, rnd);
    placed.push({ kind: 'moss', x, z, r: sz });
    m++;
  }

  // dry grass: clumps along the lane's edge, against the walls and scattered on the verges
  const tf = pile();
  let tufts = 0;
  const max = GROUND.tuftsMax / div;
  for (let i = 0; i < 1800 && tufts < max; i++) {
    const near = rnd() < 0.5, side = rnd() < 0.5 ? -1 : 1;
    const x = near ? side * (1.6 + rnd() * rnd() * 3) : (rnd() - 0.5) * 64, z = near ? 31 - rnd() * 62 : (rnd() - 0.5) * 96;
    if (!groundFree(x, z, 0.2, near ? 0.12 : 0.6, colliders)) continue;
    tuft(tf, x, gy(z), z, near ? 0.9 + rnd() * 0.5 : 0.8 + rnd() * 0.5, rnd);
    placed.push({ kind: 'tuft', x, z, r: 0.2 });
    tufts++;
  }

  // leaves under the trees (and on the plaza's paving)
  const trees = [...Q.figTamarindRows(), ...P.PLAZA_TREES.map((t) => ({ x: t.x, z: t.z, s: 1.5 }))];
  let leaves = 0;
  for (let i = 0; i < trees.length * 8 && leaves < GROUND.leavesMax / div; i++) {
    const t = trees[i % trees.length], a = rnd() * 6.283, d = (0.7 + rnd() * 1.9) * t.s, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d;
    const paved = inPlaza(x, z);
    if (paved ? PLAZA_SOLIDS.some((s) => Math.hypot(x - s.x, z - s.z) < s.r + 0.3) : !groundFree(x, z, 0.15, 0.3, colliders)) continue;
    leaf(tf, x, gy(z) + (paved ? 0.055 : 0.02), z, rnd);
    placed.push({ kind: 'leaf', x, z, r: 0.15 });
    leaves++;
  }

  const meshes = /** @type {THREE.Mesh[]} */ ([]);
  const solid = litMaterial(0xffffff, { vertexColors: true, roughness: 0.92, side: THREE.DoubleSide }); // the blades and leaves are seen from both sides
  const sheet = litMaterial(0xffffff, { vertexColors: true, surface: 'sand', repeat: [1, 1], roughness: 0.95 });
  for (const [name, geo, mat] of /** @type {[string, THREE.BufferGeometry, THREE.Material][]} */ ([['earth', e.geometry(true), sheet], ['bits', mergeTwo(k, tf), solid]])) {
    const m = new THREE.Mesh(geo, mat);
    m.name = `cenoteground:${name}`;
    m.castShadow = false;
    m.receiveShadow = name === 'bits'; // the lawn takes no shadow, so the earth skin must not: its shadow edges were the pale bars across the lane
    m.frustumCulled = false;
    Object.assign(m.userData, { noContactShadow: true, noMerge: true, ...(name === 'bits' ? { placed } : {}) });
    scene.add(m);
    meshes.push(m);
  }
  return meshes;
}

/** The two piles as one geometry. */
function mergeTwo(/** @type {ReturnType<typeof pile>} */ a, /** @type {ReturnType<typeof pile>} */ b) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...a.p, ...b.p], 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute([...a.c, ...b.c], 3));
  g.computeVertexNormals();
  return g;
}
