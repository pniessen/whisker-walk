// SUNSET SAVANNA, rock and bark beauty pass: the texture of what stands there. A granite kopje is a rounded, weathered boulder: one colour family,
// soft shading (shared vertices), a few uneven cracks that wander with the shape, small pale lichen on the sunny face and a slightly cooler lee. An acacia trunk is ridged, spiral-grained and
// flared at the root; a dead log is split, grey with weather, its broken end pale. All of it is the SHAPE of the thing (the ledges and ridges move the
// outline) and the colour that follows it (vertex colours), merged into the buckets the place already draws: no new mesh, no collider, no clock,
// no random call (hash01 of the piece's own place). Three rungs: high (full), low (the same stones with fewer facets, about half), lite (the old plain
// shapes: nothing new). A built place is the same every walk and holds perfectly still, so reduced motion needs nothing.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

/** @typedef {'high' | 'low' | 'lite'} Rung */
/** @typedef {object} RockOpts
 * @property {number} x @property {number} z @property {number} r @property {number} h @property {number} salt @property {number} hex
 * @property {number} [y0] @property {number} [w] @property {number} [hs] @property {number} [ledge] @property {number} [cracks] @property {number} [lichen]
 * @property {number} [flat] @property {Rung} [rung] */

/** @type {WeakMap<object, Rung>} */ const RUNGS = new WeakMap();
/** Remembers which rung a kit is drawn on (the quality the place was built for). */
export function setRung(/** @type {object} */ kit, /** @type {string | undefined} */ q) { RUNGS.set(kit, q === 'lite' || q === 'low' ? q : 'high'); }
/** The rung of a kit (high when none was set). */
export function rungOf(/** @type {object} */ kit) { return RUNGS.get(kit) ?? 'high'; }

const sm = (/** @type {number} */ t) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };
/** Smooth value noise in 0..1 (hash01 on a lattice, blended). */
function vnoise(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ s) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = sm(x - ix), fy = sm(y - iy), fz = sm(z - iz);
  const h = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => hash01(a + b * 17.3, c + b * 5.1, s);
  const l = (/** @type {number} */ a, /** @type {number} */ b) => a + (b - a) * fx;
  const f0 = l(h(ix, iy, iz), h(ix + 1, iy, iz)), f1 = l(h(ix, iy + 1, iz), h(ix + 1, iy + 1, iz));
  const g0 = l(h(ix, iy, iz + 1), h(ix + 1, iy, iz + 1)), g1 = l(h(ix, iy + 1, iz + 1), h(ix + 1, iy + 1, iz + 1));
  const a0 = f0 + (f1 - f0) * fy, a1 = g0 + (g1 - g0) * fy;
  return a0 + (a1 - a0) * fz;
}

const DUST = new THREE.Color(0xb89a6a), BLEACH = new THREE.Color(0xe6d2a4), COOL = new THREE.Color(0x6f6c58);
const LICH_PALE = new THREE.Color(0xd8d6b4); // small pale lichen: one soft colour, no orange or green bands

/** Pushes one triangle (positions and colours of three vertices) with the face turned outward from `c`. */
function pushTri(/** @type {number[]} */ P, /** @type {number[]} */ C, /** @type {{ p: number[], c: THREE.Color }[]} */ v, /** @type {number[]} */ c) {
  let [a, b, d] = v;
  const ux = b.p[0] - a.p[0], uy = b.p[1] - a.p[1], uz = b.p[2] - a.p[2], wx = d.p[0] - a.p[0], wy = d.p[1] - a.p[1], wz = d.p[2] - a.p[2];
  const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
  const gx = (a.p[0] + b.p[0] + d.p[0]) / 3 - c[0], gy = (a.p[1] + b.p[1] + d.p[1]) / 3 - c[1], gz = (a.p[2] + b.p[2] + d.p[2]) / 3 - c[2];
  if (nx * gx + ny * gy + nz * gz < 0) [b, d] = [d, b];
  for (const q of [a, b, d]) { P.push(q.p[0], q.p[1], q.p[2]); C.push(q.c.r, q.c.g, q.c.b); }
}

/** Packs positions and colours into a merge-ready geometry (position, normal, uv, colour; flat-shaded facets). */
function pack(/** @type {number[]} */ P, /** @type {number[]} */ C) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}

/**
 * A weathered boulder: a ringed dome whose outline steps at every joint, with cracks, rain streaks, lichen and a lee side, painted in vertex colours.
 * It stands on y0 (the ground) and is `h` tall, `r` wide; the same place and salt always give the same stone.
 */
export function strataRock(/** @type {RockOpts} */ o) {
  const { x, z, r, h, salt, hex, y0 = 0, cracks = 2, lichen = 0.6, flat = 0.78, rung = 'high' } = o;
  const k = rung === 'low' ? 0.7 : 1;
  const w = Math.max(7, Math.round((o.w ?? 14) * k)), hs = Math.max(4, Math.round((o.hs ?? 9) * k));
  const phi0 = 0.22, phi1 = Math.PI / 2 + 0.25, top = Math.cos(phi0) + 0.25;
  const yaw = hash01(x, z, salt + 1) * 6.28, sz = 0.82 + 0.32 * hash01(x, z, salt + 2), cy = Math.cos(yaw), sy = Math.sin(yaw);
  const base = new THREE.Color(hex);
  // a crack wanders: its column drifts by one now and then as it climbs, so it follows the stone and is never a straight seam
  /** @type {Set<string>} */ const crackAt = new Set();
  for (let c = 0; c < cracks; c++) {
    let ci = Math.floor(hash01(salt, c, 3) * w);
    const j0 = 1 + Math.floor(hash01(salt, c, 4) * 2), j1 = hs - 1 - Math.floor(hash01(salt, c, 5) * 2);
    for (let j = j0; j <= j1; j++) {
      crackAt.add(`${ci},${j}`);
      const t = hash01(salt + c, j, 6);
      if (t < 0.3) ci = (ci + w - 1) % w; else if (t > 0.7) ci = (ci + 1) % w;
    }
  }
  /** @type {{ p: number[], c: THREE.Color }[][]} */ const V = [];
  for (let j = 0; j <= hs; j++) {
    const phi = phi0 + (phi1 - phi0) * (j / hs), yN = Math.max(0, (Math.cos(phi) + 0.25) / top), yy = Math.pow(yN, flat);
    /** @type {{ p: number[], c: THREE.Color }[]} */ const row = [];
    for (let i = 0; i < w; i++) {
      const az = (i / w) * Math.PI * 2, dx = Math.sin(phi) * Math.cos(az), dz = Math.sin(phi) * Math.sin(az);
      const cr = crackAt.has(`${i},${j}`);
      // the outline: broad soft lobes and a little chipping; no rings (ledge only sets how strongly a lobe swells), cracks as shallow notches
      let m = 1 + 0.24 * (vnoise(dx * 1.5 + 9, yN * 1.5, dz * 1.5, salt) - 0.5) + 0.05 * (hash01(i + salt, j, salt + 7) - 0.5);
      m += 0.06 * (vnoise(dx * 3.1, yN * 2.6, dz * 3.1, salt + 3) - 0.5);
      if (cr) m -= 0.09;
      const px = dx * r * m, pz = dz * r * m * sz;
      const wy = y0 + h * yy * (1 + 0.04 * (vnoise(dx * 3, yN * 3, dz * 3, salt + 5) - 0.5));
      // the colour follows the shape: lip catches light, recess is dark, the crown is bleached, the foot is dusty, rain runs dark below the ledges
      // one colour family: the stone's own colour, a soft mottle, a slightly warmer top and a slightly cooler lee; pale lichen as small soft patches
      const c = base.clone().multiplyScalar(0.94 + 0.12 * (vnoise(dx * 2.2, yN * 2.2, dz * 2.2, salt + 11) - 0.5) * 2);
      c.lerp(BLEACH, 0.16 * sm((yN - 0.6) / 0.4));
      c.lerp(DUST, 0.22 * (1 - sm(yN / 0.25)));
      const ln = vnoise(dx * 5.5 + 4, yN * 5.5, dz * 5.5, salt + 13), lit = Math.max(0, -(dx * 0.83 + dz * 0.55)); // the sun is in the north-west
      if (ln > 0.62 && yN > 0.2) c.lerp(LICH_PALE, Math.min(0.7, sm((ln - 0.6) / 0.12) * lichen * (0.5 + 0.7 * lit)));
      const lee = Math.max(0, dx * 0.83 + dz * 0.55);
      c.lerp(COOL, 0.16 * sm(lee * 1.2));
      if (cr) c.multiplyScalar(0.58);
      row.push({ p: [x + px * cy - pz * sy, wy, z + px * sy + pz * cy], c });
    }
    V.push(row);
  }
  // shared vertices and averaged normals: the stone shades softly, like a rounded rock, not as flat facets
  const ctr = { p: [x, y0 + h * 1.03, z], c: base.clone().lerp(BLEACH, 0.2) };
  const all = [...V.flat(), ctr], ci = all.length - 1, id = (/** @type {number} */ j, /** @type {number} */ i) => j * w + (i % w);
  const mid = [x, y0 + h * 0.45, z];
  /** @type {number[]} */ const idx = [];
  /** @type {(a: number, b: number, c: number) => void} */
  const tri = (a, b, c) => {
    const A = all[a].p, B = all[b].p, D = all[c].p;
    const nx = (B[1] - A[1]) * (D[2] - A[2]) - (B[2] - A[2]) * (D[1] - A[1]), ny = (B[2] - A[2]) * (D[0] - A[0]) - (B[0] - A[0]) * (D[2] - A[2]), nz = (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]);
    const out = nx * ((A[0] + B[0] + D[0]) / 3 - mid[0]) + ny * ((A[1] + B[1] + D[1]) / 3 - mid[1]) + nz * ((A[2] + B[2] + D[2]) / 3 - mid[2]);
    if (out < 0) idx.push(a, c, b); else idx.push(a, b, c);
  };
  for (let j = 0; j < hs; j++) for (let i = 0; i < w; i++) {
    tri(id(j, i), id(j + 1, i), id(j, i + 1));
    tri(id(j, i + 1), id(j + 1, i), id(j + 1, i + 1));
  }
  for (let i = 0; i < w; i++) tri(ci, id(0, i), id(0, i + 1));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(all.flatMap((q) => q.p), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(all.flatMap((q) => [q.c.r, q.c.g, q.c.b]), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(all.length * 2), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g.toNonIndexed();
}

/** @typedef {object} TubeOpts
 * @property {number} len @property {number} r0 @property {number} r1 @property {number} salt @property {number} dark @property {number} light
 * @property {number} [n] @property {number[]} [rings] @property {number} [ridge] @property {number} [flare] @property {number} [twist] @property {number} [broken] @property {number} [heart] */

/**
 * A bark tube along +y from 0 to `len`: ridged (every other column stands proud), spiral-grained, flared at the root, painted with dark fissures and
 * silvery ridges. `broken` splinters the top end and caps it with pale heartwood (a dead log's end).
 */
export function barkTube(/** @type {TubeOpts} */ o) {
  const { len, r0, r1, salt, dark, light, n = 10, rings = [0, 0.12, 1], ridge = 0.16, flare = 0.3, twist = 0.18, broken = 0, heart = 0xcdb184 } = o;
  const cD = new THREE.Color(dark), cL = new THREE.Color(light), cH = new THREE.Color(heart);
  /** @type {{ p: number[], c: THREE.Color }[][]} */ const V = [];
  rings.forEach((t, j) => {
    /** @type {{ p: number[], c: THREE.Color }[]} */ const row = [];
    for (let i = 0; i < n; i++) {
      const az = (i / n) * Math.PI * 2 + t * twist * 6, rid = i % 2 ? -1 : 1;
      let rad = (r0 + (r1 - r0) * t) * (1 + flare * Math.max(0, 1 - t / 0.2) ** 2) * (1 + rid * ridge * (0.7 + 0.6 * hash01(i + salt, j, salt)));
      let y = len * t;
      if (broken && j === rings.length - 1) { rad *= 0.82 + 0.3 * hash01(i, salt, 4); y += len * broken * (hash01(i, salt, 5) - 0.3); }
      const c = cD.clone().lerp(cL, rid > 0 ? 0.65 + 0.3 * hash01(i, j, salt + 2) : 0.12 * hash01(i, j, salt + 3));
      c.multiplyScalar(0.92 + 0.3 * t + 0.1 * hash01(salt, i, 6)); // the root is dark and dusty, the upper bark silvered
      row.push({ p: [Math.cos(az) * rad, y, Math.sin(az) * rad], c });
    }
    V.push(row);
  });
  /** @type {number[]} */ const P = [];
  /** @type {number[]} */ const C = [];
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
    const a = V[j][i], b = V[j][(i + 1) % n], c = V[j + 1][i], d = V[j + 1][(i + 1) % n];
    const m = [0, (a.p[1] + c.p[1]) / 2, 0];
    pushTri(P, C, [a, c, b], m);
    pushTri(P, C, [b, c, d], m);
  }
  if (broken) {
    const top = V[V.length - 1], cy = len * (1 + broken * 0.2);
    for (let i = 0; i < n; i++) {
      const ring = { p: top[i].p, c: cH.clone().multiplyScalar(0.85 + 0.2 * hash01(i, salt, 8)) }, nx = top[(i + 1) % n];
      const ctr = { p: [0, cy, 0], c: cH.clone().multiplyScalar(0.66) };
      pushTri(P, C, [ctr, ring, { p: nx.p, c: cH.clone().multiplyScalar(0.85 + 0.2 * hash01(i + 1, salt, 8)) }], [0, 0, 0]);
    }
  }
  return pack(P, C);
}
