// =============================================================================
// DUNE OASIS beauty pass: nature corners, the drawing. A small painted-mesh builder (round tubes with smooth normals, lumpy ellipsoids) and the three things the corners are made of:
//   - a fallen date palm (a round trunk lying in the sand: the diamond leaf-base scars of a date palm in vertex colour and relief, a flared butt, a ragged broken top, the wind's drift banked on its lee),
//   - a wind-cut slab of layered sandstone with a ground nest (a scrape, a ring of pebbles, three speckled eggs) in the slab's shade,
//   - a dead tamarisk stump, bleached silver, fluted and twisted, forking into two bare limbs, with white desert snail shells on it.
// Everything is painted by vertex colour into ONE geometry (no texture, no canvas). Seeded by hash01 of each piece's own place; no random number, no clock, no collider, no light.
// Nature: Sahara oasis edges. Date palms drop old trunks that lie for years, dry and fibrous (the leaf bases stay as diamonds); desert snails (Sphincterochila) glue themselves white and
// dry to dead stems; sandgrouse and coursers lay two or three speckled eggs in a bare scrape beside a stone; dead tamarisk wood bleaches silver and the wind sculpts it.
// =============================================================================
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { strata } from './dunesrock.js';

const TAU = Math.PI * 2;
const _c = new THREE.Color();

/** The pile of painted triangles: positions, normals and vertex colours, flat arrays. */
export function createMeshBuilder() {
  const pos = /** @type {number[]} */ ([]); const nor = /** @type {number[]} */ ([]); const col = /** @type {number[]} */ ([]);
  /** @param {number[]} p @param {number[]} n @param {number} hex @param {number} k */
  const vert = (p, n, hex, k) => { _c.setHex(hex); _c.multiplyScalar(k); pos.push(p[0], p[1], p[2]); nor.push(n[0], n[1], n[2]); col.push(_c.r, _c.g, _c.b); };
  return {
    vert,
    tris: () => pos.length / 9,
    /** Adds a triangle whose face is turned to look away from `away` (a point inside the solid). */
    tri(/** @type {number[][]} */ P, /** @type {number[][]} */ N, /** @type {number[]} */ hexK, /** @type {number[]} */ away) {
      const u = [P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]]; const v = [P[2][0] - P[0][0], P[2][1] - P[0][1], P[2][2] - P[0][2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const g = [(P[0][0] + P[1][0] + P[2][0]) / 3 - away[0], (P[0][1] + P[1][1] + P[2][1]) / 3 - away[1], (P[0][2] + P[1][2] + P[2][2]) / 3 - away[2]];
      const order = n[0] * g[0] + n[1] * g[1] + n[2] * g[2] >= 0 ? [0, 1, 2] : [0, 2, 1];
      for (const i of order) vert(P[i], N[i], hexK[i * 2], hexK[i * 2 + 1]);
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
      return g;
    },
  };
}
/** @typedef {ReturnType<typeof createMeshBuilder>} MeshBuilder */
/** @typedef {[number, number, number]} V3 */

const sub = (/** @type {V3} */ a, /** @type {V3} */ b) => /** @type {V3} */ ([a[0] - b[0], a[1] - b[1], a[2] - b[2]]);
const norm = (/** @type {V3} */ a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return /** @type {V3} */ ([a[0] / l, a[1] / l, a[2] / l]); };
const cross = (/** @type {V3} */ a, /** @type {V3} */ b) => /** @type {V3} */ ([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
const dot = (/** @type {V3} */ a, /** @type {V3} */ b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * A round tube along `pts` (a polyline of centres): `radius(i, a)` at ring i and angle a, `tint(i, j, dir)` a [hex, shade] for ring i, side j (dir: the outward direction). Smooth normals.
 * Both ends closed by a flat fan, the colour from `tint` of the end ring. Returns the ring centres' frame for placing things on the surface: `at(t, a, lift)`.
 * @param {MeshBuilder} b @param {V3[]} pts @param {(i: number, a: number) => number} radius @param {number} sides @param {(i: number, j: number, dir: V3) => [number, number]} tint
 * @param {{ capEnds?: boolean }} [o]
 */
export function tube(b, pts, radius, sides, tint, o = {}) {
  const n = pts.length;
  /** @type {V3[]} */ const U = [];
  /** @type {V3[]} */ const W = [];
  /** @type {V3[]} */ const T = [];
  let u = /** @type {V3} */ ([0, 0, 0]);
  for (let i = 0; i < n; i++) {
    const t = norm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]));
    if (i === 0) { const ref = /** @type {V3} */ (Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]); u = norm(cross(ref, t)); } else { const d = dot(u, t); u = norm([u[0] - t[0] * d, u[1] - t[1] * d, u[2] - t[2] * d]); }
    T.push(t); U.push(u); W.push(norm(cross(t, u)));
  }
  /** @param {number} i @param {number} j */
  const dirAt = (i, j) => { const a = ((j % sides) / sides) * TAU; return /** @type {V3} */ ([U[i][0] * Math.cos(a) + W[i][0] * Math.sin(a), U[i][1] * Math.cos(a) + W[i][1] * Math.sin(a), U[i][2] * Math.cos(a) + W[i][2] * Math.sin(a)]); };
  /** @param {number} i @param {number} j */
  const vertex = (i, j) => { const a = ((j % sides) / sides) * TAU; const d = dirAt(i, j); const r = radius(i, a); return { p: /** @type {number[]} */ ([pts[i][0] + d[0] * r, pts[i][1] + d[1] * r, pts[i][2] + d[2] * r]), d, tint: tint(i, j % sides, d) }; };
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < sides; j++) {
      const A = vertex(i, j); const B = vertex(i, j + 1); const C = vertex(i + 1, j); const D = vertex(i + 1, j + 1);
      const mid = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2, (pts[i][2] + pts[i + 1][2]) / 2];
      b.tri([A.p, C.p, B.p], [A.d, C.d, B.d], [...A.tint, ...C.tint, ...B.tint], mid);
      b.tri([B.p, C.p, D.p], [B.d, C.d, D.d], [...B.tint, ...C.tint, ...D.tint], mid);
    }
  }
  if (o.capEnds !== false) {
    for (const [i, s] of /** @type {[number, number][]} */ ([[0, -1], [n - 1, 1]])) {
      const c = pts[i]; const nrm = /** @type {V3} */ ([T[i][0] * s, T[i][1] * s, T[i][2] * s]); const ct = tint(i, 0, nrm);
      const inward = [c[0] - nrm[0], c[1] - nrm[1], c[2] - nrm[2]];
      for (let j = 0; j < sides; j++) { const A = vertex(i, j); const B = vertex(i, j + 1); b.tri([c, A.p, B.p], [nrm, nrm, nrm], [...ct, ...A.tint, ...B.tint], inward); }
    }
  }
}

/**
 * A lumpy ellipsoid (sphere of `lon` x `lat` segments): radii rx, ry, rz, turned by `yaw`, each vertex pushed in or out by up to `bump` from hash01 of its place (so no two stones match).
 * `tint(lat01, lon01) -> [hex, shade]`. Smooth normals (the radial direction).
 * @param {MeshBuilder} b @param {number} cx @param {number} cy @param {number} cz @param {V3} r @param {number} yaw @param {number} lon @param {number} lat @param {number} bump @param {number} salt @param {(t: number, s: number) => [number, number]} tint
 */
export function lump(b, cx, cy, cz, r, yaw, lon, lat, bump, salt, tint) {
  const cs = Math.cos(yaw); const sn = Math.sin(yaw);
  /** @param {number} i @param {number} j */
  const vert = (i, j) => {
    const th = (i / lat) * Math.PI; const ph = ((j % lon) / lon) * TAU;
    const k = i === 0 || i === lat ? 1 : 1 + (hash01(salt + i, j % lon, 17) - 0.5) * 2 * bump;
    const dx = Math.sin(th) * Math.cos(ph); const dy = Math.cos(th); const dz = Math.sin(th) * Math.sin(ph);
    const x = dx * r[0] * k; const y = dy * r[1] * k; const z = dz * r[2] * k;
    const nx = dx / r[0]; const ny = dy / r[1]; const nz = dz / r[2]; const nl = Math.hypot(nx, ny, nz) || 1;
    return { p: [cx + x * cs + z * sn, cy + y, cz - x * sn + z * cs], n: /** @type {number[]} */ ([(nx * cs + nz * sn) / nl, ny / nl, (-nx * sn + nz * cs) / nl]), tint: tint(i / lat, (j % lon) / lon) };
  };
  const mid = [cx, cy, cz];
  for (let i = 0; i < lat; i++) {
    for (let j = 0; j < lon; j++) {
      const A = vert(i, j); const B = vert(i, j + 1); const C = vert(i + 1, j); const D = vert(i + 1, j + 1);
      if (i > 0) b.tri([A.p, C.p, B.p], [A.n, C.n, B.n], [...A.tint, ...C.tint, ...B.tint], mid);
      if (i < lat - 1) b.tri([B.p, C.p, D.p], [B.n, C.n, D.n], [...B.tint, ...C.tint, ...D.tint], mid);
    }
  }
}

/** Mixes two colours. @param {number} a @param {number} c @param {number} t */
export function mix(a, c, t) { _c.setHex(a); const r = _c.r; const g = _c.g; const bl = _c.b; _c.setHex(c); _c.setRGB(r + (_c.r - r) * t, g + (_c.g - g) * t, bl + (_c.b - bl) * t); return _c.getHex(); }

// ---- the colours -----------------------------------------------------------------------------------------------------------
const BARK = Object.freeze({ body: 0x8c6c42, scar: 0x4a331f, sun: 0xa88350, fibre: 0xc7a874, pith: 0xe2cfa0, butt: 0x48351f });
const SAND = 0xdcb274;
const STUMP = Object.freeze({ silver: 0xa08c6e, crack: 0x4d3a26, pale: 0xcdb990 });

/**
 * The fallen date palm: a trunk from its butt to its broken top along `from` -> `to` (x, z) lying on the sand (`ground(x, z)` is the drawn sand's height), a sand drift banked on its lee (east) side,
 * dates spilled near the top and white snail shells on the bark. Returns the trunk's ring centres' count (for the tests) and where the finds are.
 * @param {MeshBuilder} b @param {{ from: [number, number], to: [number, number], ground: (x: number, z: number) => number, salt: number }} o
 */
export function fallenPalm(b, o) {
  const len = Math.hypot(o.to[0] - o.from[0], o.to[1] - o.from[1]); const dx = (o.to[0] - o.from[0]) / len; const dz = (o.to[1] - o.from[1]) / len;
  const rings = 25; const R0 = 0.25; const R1 = 0.2;
  /** @param {number} t */
  const radiusAt = (t) => { const flare = t < 0.1 ? 1 + 0.6 * (1 - t / 0.1) ** 2 : 1; return (R0 + (R1 - R0) * t) * flare; };
  /** @type {V3[]} */ const raw = [];
  for (let i = 0; i < rings; i++) { const t = i / (rings - 1); const x = o.from[0] + dx * len * t; const z = o.from[1] + dz * len * t; raw.push([x, o.ground(x, z) + radiusAt(t) * 0.62, z]); }
  const pts = /** @type {V3[]} */ (raw.map((p, i) => { const a = raw[Math.max(0, i - 1)]; const c = raw[Math.min(rings - 1, i + 1)]; return [p[0], (a[1] + p[1] * 2 + c[1]) / 4, p[2]]; })); // (the spine follows the dunes, smoothed)
  const sides = 9;
  tube(b, pts, (i, a) => {
    const t = i / (rings - 1); const j = Math.round((a / TAU) * sides) % sides; const scar = (i + (j % 2) + (hash01(o.salt, j, 12) > 0.7 ? 1 : 0)) % 3 === 0; // leaf-base scars: staggered and uneven, never a clean thread
    const ragged = i === rings - 1 ? 0.45 + 0.45 * hash01(o.salt, j, 3) : i === rings - 2 ? 0.88 + 0.12 * hash01(o.salt, j, 4) : 1;
    return radiusAt(t) * (scar ? 1.045 : 0.985) * ragged * (1 + 0.04 * (hash01(o.salt, i, j + 30) - 0.5));
  }, sides, (i, j, d) => {
    const scar = (i + (j % 2) + (hash01(o.salt, j, 12) > 0.7 ? 1 : 0)) % 3 === 0; const t = i / (rings - 1);
    if (i === rings - 1) return [j % 2 ? BARK.pith : BARK.fibre, 0.95 + 0.1 * hash01(o.salt, j, 5)];
    if (t < 0.1) return [mix(BARK.butt, SAND, 0.15 + 0.3 * hash01(o.salt, i * 3 + j, 6)), 0.85 + 0.3 * hash01(o.salt, i * 3 + j, 7)];
    const sunny = Math.max(0, d[1]); // the sun-bleached top is paler, the underside darker
    const base = scar ? mix(BARK.body, BARK.scar, 0.55) : mix(BARK.body, BARK.sun, sunny);
    return [base, (0.88 + 0.22 * hash01(o.salt, i * 7 + j, 8)) * (0.78 + 0.3 * (d[1] * 0.5 + 0.5))];
  });
  // the butt: a knot of wiry root fibre and sand-caked soil under the flare, rounded
  const bx = pts[0][0] - dx * 0.12; const bz = pts[0][2] - dz * 0.12;
  lump(b, bx, pts[0][1] - 0.02, bz, [0.26, 0.2, 0.24], Math.atan2(dx, dz), 8, 5, 0.22, o.salt + 20, (t, s) => [t > 0.55 ? mix(BARK.butt, SAND, 0.6) : BARK.butt, 0.8 + 0.4 * hash01(o.salt + 21, Math.round(s * 8), Math.round(t * 5))]);
  // the sand banked on the lee side (east): a long low ridge hugging the trunk, higher by the middle
  const mx = (o.from[0] + o.to[0]) / 2; const mz = (o.from[1] + o.to[1]) / 2;
  const px = dz > 0 ? dz : -dz; const pz = dz > 0 ? -dx : dx; // (the sideways direction that points east, +x)
  lump(b, mx + px * 0.2, o.ground(mx + px * 0.2, mz + pz * 0.2) + 0.01, mz + pz * 0.2, [len * 0.36, 0.15, 0.2], Math.atan2(-dz, dx), 10, 5, 0.06, o.salt + 30, (t) => [mix(SAND, 0xe8c78c, 1 - t), 0.97]);
  // dates spilled round the broken top: ripe, brown and wrinkled, each one resting on the sand (its middle just above it)
  /** @type {[number, number][]} */ const dates = [];
  for (let k = 0; k < 6; k++) {
    const a = hash01(o.salt, k, 40) * TAU; const d = 0.28 + hash01(o.salt, k, 41) * 0.55; const x = o.to[0] + dx * 0.15 + Math.cos(a) * d; const z = o.to[1] + dz * 0.15 + Math.sin(a) * d;
    lump(b, x, o.ground(x, z) + 0.016, z, [0.04, 0.026, 0.026], hash01(o.salt, k, 42) * TAU, 5, 3, 0.1, o.salt + 50 + k, () => [k % 3 === 0 ? 0x7a4220 : 0x4a2414, 0.9 + 0.2 * hash01(o.salt, k, 43)]);
    dates.push([x, z]);
  }
  // white desert snail shells glued to the bark, on the sunny side (each sits in the bark's surface at its ring)
  for (let k = 0; k < 4; k++) {
    const i = 6 + k * 4 + (k % 2); const p = pts[i]; const t = i / (rings - 1); const a = 0.5 + 0.2 * k; // (angles from the top toward the sunny side)
    const x = p[0] + -dz * Math.sin(a) * radiusAt(t) * 0.97; const y = p[1] + Math.cos(a) * radiusAt(t) * 0.97; const z = p[2] + dx * Math.sin(a) * radiusAt(t) * 0.97;
    lump(b, x, y + 0.012, z, [0.026, 0.024, 0.026], hash01(o.salt, k, 60) * TAU, 5, 3, 0.08, o.salt + 70 + k, (tt) => [tt > 0.5 ? 0xe9e1d0 : 0xcfc4ad, 1]);
  }
  return { pts, dates };
}

/**
 * The sandstone slab with the nest: a big low layered slab and a smaller one leaning on it, a bare scrape in the slab's shade (south-east) ringed with pebbles, and three speckled eggs in it.
 * @param {MeshBuilder} b @param {{ x: number, z: number, ground: (x: number, z: number) => number, salt: number, yaw: number }} o
 */
export function slabAndNest(b, o) {
  /** @type {import('./dunesrock.js').Ring[]} */
  const L = [[0, 1.1, 0xb98a5a, 0.15], [0.08, 1, 0xb87a4e, 0.5], [0.4, 0.97, 0xc08258, 0.6], [0.4, 0.82, 0xc9955f, 0.6], [0.62, 0.8, 0xb27a4c, 0.6], [0.62, 0.92, 0xd4a46c, 0.5], [0.84, 0.86, 0xc08850, 0.5], [0.92, 0.72, 0xdcb27a, 0.4], [1, 0.45, 0xe2bf8a, 0.2]];
  const local = (/** @type {number} */ lx, /** @type {number} */ lz) => [o.x + lx * Math.cos(o.yaw) + lz * Math.sin(o.yaw), o.z - lx * Math.sin(o.yaw) + lz * Math.cos(o.yaw)];
  let low = o.ground(o.x, o.z); // (the foot goes down to the lowest sand under the slab, so a slope never shows its underside)
  for (let k = 0; k < 8; k++) low = Math.min(low, o.ground(o.x + Math.cos(k * 0.785) * 0.85, o.z + Math.sin(k * 0.785) * 0.85));
  const big = strata(o.x, low - 0.06, o.z, 0.75, 0.55, L, 9, o.salt, { rib: 0.3, yaw: o.yaw, ax: 1.3, az: 0.9 });
  const [sx, sz] = local(-0.7, -0.45);
  const small = strata(sx, Math.min(o.ground(sx, sz), low) - 0.06, sz, 0.3, 0.42, L, 7, o.salt + 3, { rib: 0.45, yaw: o.yaw + 1, ax: 1.2, az: 0.9, tilt: 0.06 });
  // the nest: a scrape in the sand in the slab's shade (its south-east), a ring of pebbles round it and three speckled eggs
  const [nx, nz] = local(0.45, 0.95); const ny = o.ground(nx, nz);
  lump(b, nx, ny + 0.002, nz, [0.17, 0.014, 0.15], 0, 9, 2, 0.04, o.salt + 5, () => [0xa98250, 1]);
  for (let k = 0; k < 7; k++) {
    if (k === 2) continue; // the gap the bird comes in by
    const a = (k / 7) * TAU + 0.3; const x = nx + Math.cos(a) * 0.21; const z = nz + Math.sin(a) * 0.19;
    lump(b, x, o.ground(x, z) + 0.01, z, [0.05 + 0.02 * hash01(o.salt, k, 1), 0.032, 0.045], a, 5, 3, 0.15, o.salt + 10 + k, () => [k % 2 ? 0xc29a68 : 0xad8658, 0.9 + 0.2 * hash01(o.salt, k, 2)]);
  }
  for (let k = 0; k < 3; k++) {
    const a = k * 2.1 + 0.4; const x = nx + Math.cos(a) * 0.05; const z = nz + Math.sin(a) * 0.045;
    lump(b, x, ny + 0.026, z, [0.046, 0.033, 0.033], a + 1, 6, 4, 0.02, o.salt + 30 + k, (t, s) => [hash01(o.salt + k, Math.round(t * 4) * 7 + Math.round(s * 6), 3) > 0.7 ? 0x5e4a2e : 0xded4ae, 1]);
  }
  return { geos: [big.geo, small.geo], tris: big.tris + small.tris, nest: [nx, nz] };
}

/**
 * The dead tamarisk stump at (x, z): a fluted, twisted trunk that forks into a tall limb and a broken short one, silver-bleached with dark cracks, sand scoured away from its foot on one side and
 * heaped on the other, and white snail shells stuck to the limbs (each on the limb's top surface).
 * @param {MeshBuilder} b @param {{ x: number, z: number, ground: (x: number, z: number) => number, salt: number, yaw: number }} o
 */
export function deadStump(b, o) {
  const y0 = o.ground(o.x, o.z) - 0.06; const cs = Math.cos(o.yaw); const sn = Math.sin(o.yaw);
  /** @param {number} lx @param {number} lz @returns {[number, number]} */
  const w = (lx, lz) => [o.x + lx * cs + lz * sn, o.z - lx * sn + lz * cs];
  /** @param {number[][]} loc @param {number} y @returns {V3[]} */
  const lift = (loc, y) => loc.map((p) => { const [x, z] = w(p[0], p[2]); return /** @type {V3} */ ([x, y + p[1], z]); });
  const trunk = lift([[0, 0, 0], [0.02, 0.16, 0.01], [0.06, 0.34, 0.04], [0.07, 0.52, 0.08], [0.04, 0.68, 0.1], [0.0, 0.8, 0.1]], y0);
  const sidesT = 10;
  tube(b, trunk, (i, a) => (0.27 - i * 0.026 + (i === 0 ? 0.07 : 0)) * (1 + 0.22 * Math.sin(5 * a + i * 0.8) + 0.08 * Math.sin(3 * a + 1) + 0.1 * (hash01(o.salt, i, Math.round((a / TAU) * sidesT)) - 0.5)), sidesT, (i, j, d) => {
    const crack = hash01(o.salt, j, 1) > 0.45 && hash01(o.salt, i, j + 7) > 0.15; const buried = i === 0;
    return [buried ? mix(STUMP.crack, SAND, 0.4) : crack ? STUMP.crack : mix(STUMP.silver, STUMP.pale, Math.max(0, d[1]) * 0.6), (0.9 + 0.2 * hash01(o.salt, i * 5 + j, 1)) * (0.8 + 0.25 * (d[1] * 0.5 + 0.5))];
  });
  const limbA = lift([[0, 0.8, 0.1], [-0.12, 0.92, 0.12], [-0.3, 1.04, 0.1], [-0.52, 1.12, 0.04], [-0.78, 1.16, -0.04], [-1.0, 1.14, -0.14]], y0); // a long limb reaching out and a little up, like a bleached antler
  const limbB = lift([[0, 0.8, 0.1], [0.14, 0.95, 0.14], [0.3, 1.1, 0.2], [0.5, 1.2, 0.3], [0.62, 1.3, 0.34]], y0);
  const limbC = lift([[0.06, 0.5, 0.08], [-0.06, 0.58, 0.2], [-0.18, 0.66, 0.34], [-0.26, 0.7, 0.46]], y0); // a short snag low on the trunk
  for (const [limb, r0, r1, sd] of /** @type {[V3[], number, number, number][]} */ ([[limbA, 0.14, 0.04, 7], [limbB, 0.12, 0.05, 7], [limbC, 0.07, 0.04, 6]])) {
    tube(b, limb, (i, a) => (r0 + (r1 - r0) * (i / (limb.length - 1))) * (1 + 0.16 * Math.sin(4 * a + i) + 0.05 * (hash01(o.salt + 5, i, Math.round((a / TAU) * sd)) - 0.5)), sd, (i, j, d) => [hash01(o.salt + 3, j, 4) > 0.45 ? STUMP.crack : mix(STUMP.silver, STUMP.pale, 0.2 + Math.max(0, d[1]) * 0.6), (0.92 + 0.16 * hash01(o.salt + 3, i * 5 + j, 2)) * (0.8 + 0.25 * (d[1] * 0.5 + 0.5))]);
  }
  // the sand heaped in the lee of the foot (east) and scoured on the windward side: a low mound, one lump
  lump(b, o.x + 0.28, o.ground(o.x + 0.28, o.z) + 0.005, o.z + 0.02, [0.62, 0.14, 0.38], 0, 9, 4, 0.07, o.salt + 40, (t) => [mix(SAND, 0xe9cb92, 1 - t), 0.97]);
  // desert snail shells on the upper limb's top, clustered toward the broken tip
  for (let k = 0; k < 4; k++) {
    const i = 2 + (k >> 1); const f = 0.2 + 0.6 * ((k % 2) * 0.5 + hash01(o.salt, k, 9) * 0.4); const a = limbA[i]; const c = limbA[i + 1];
    const r = 0.14 + (0.04 - 0.14) * ((i + f) / 5);
    const x = a[0] + (c[0] - a[0]) * f; const y = a[1] + (c[1] - a[1]) * f + r * 0.92; const z = a[2] + (c[2] - a[2]) * f;
    lump(b, x, y, z, [0.026, 0.024, 0.026], hash01(o.salt, k, 60) * TAU, 5, 3, 0.08, o.salt + 70 + k, (t) => [t > 0.5 ? 0xece4d3 : 0xd2c7b0, 1]);
  }
  return { limbTip: limbA[limbA.length - 1] };
}
