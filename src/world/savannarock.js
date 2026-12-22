// SUNSET SAVANNA, rock and bark beauty pass: the texture of what stands there. A granite kopje is not a smooth pebble: it is rounded boulders
// split by sheet joints (ledges that run right round the stone), cracked, streaked dark below every ledge where the rain runs, bleached on top,
// dusty at the foot, with orange and grey-green lichen on the sunny face and a darker, cooler lee. An acacia trunk is ridged, spiral-grained and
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
const LICH_ORANGE = new THREE.Color(0xd09a30), LICH_GREY = new THREE.Color(0xaeb48e), LICH_DARK = new THREE.Color(0x4b4c34);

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
  const { x, z, r, h, salt, hex, y0 = 0, ledge = 0.05, cracks = 2, lichen = 0.6, flat = 0.78, rung = 'high' } = o;
  const k = rung === 'low' ? 0.7 : 1;
  const w = Math.max(7, Math.round((o.w ?? 14) * k)), hs = Math.max(4, Math.round((o.hs ?? 9) * k));
  const phi0 = 0.22, phi1 = Math.PI / 2 + 0.25, top = Math.cos(phi0) + 0.25;
  const yaw = hash01(x, z, salt + 1) * 6.28, sz = 0.82 + 0.32 * hash01(x, z, salt + 2), cy = Math.cos(yaw), sy = Math.sin(yaw);
  const base = new THREE.Color(hex);
  const crack = Array.from({ length: cracks }, (_, c) => ({ i: Math.floor(hash01(salt, c, 3) * w), j0: 1 + Math.floor(hash01(salt, c, 4) * 2), j1: hs - Math.floor(hash01(salt, c, 5) * 2) }));
  /** @type {{ p: number[], c: THREE.Color }[][]} */ const V = [];
  for (let j = 0; j <= hs; j++) {
    const phi = phi0 + (phi1 - phi0) * (j / hs), yN = Math.max(0, (Math.cos(phi) + 0.25) / top), yy = Math.pow(yN, flat);
    /** @type {{ p: number[], c: THREE.Color }[]} */ const row = [];
    for (let i = 0; i < w; i++) {
      const az = (i / w) * Math.PI * 2, dx = Math.sin(phi) * Math.cos(az), dz = Math.sin(phi) * Math.sin(az);
      const cr = crack.some((q) => q.i === i && j >= q.j0 && j <= q.j1);
      // the outline: broad lobes, chipped facets, a ledge that sticks out on even rings and sinks on odd ones (the joints), cracks as real notches
      let m = 1 + 0.26 * (vnoise(dx * 1.7 + 9, yN * 1.7, dz * 1.7, salt) - 0.5) + 0.16 * (hash01(i + salt, j, salt + 7) - 0.5);
      m += (j % 2 ? -1 : 1) * ledge * sm((vnoise(dx * 1.3, j * 0.8, dz * 1.3, salt + 3) - 0.38) / 0.3); // (a joint shows in patches and fades out: not a stack of plates)
      if (cr) m -= 0.13;
      const px = dx * r * m, pz = dz * r * m * sz;
      const wy = y0 + h * yy * (1 + 0.04 * (vnoise(dx * 3, yN * 3, dz * 3, salt + 5) - 0.5));
      // the colour follows the shape: lip catches light, recess is dark, the crown is bleached, the foot is dusty, rain runs dark below the ledges
      const c = base.clone().multiplyScalar((j % 2 ? 0.86 : 1.08) * (0.93 + 0.14 * hash01(salt, j, 9)));
      c.lerp(BLEACH, 0.34 * sm((yN - 0.72) / 0.28));
      c.lerp(DUST, 0.45 * (1 - sm(yN / 0.3)));
      const streak = vnoise(dx * 4.2, 0, dz * 4.2, salt + 11);
      if (streak > 0.56) c.multiplyScalar(1 - 0.26 * sm((streak - 0.56) / 0.2) * (0.45 + 0.55 * (1 - yN)));
      const ln = vnoise(dx * 3.4 + 4, yN * 3.4, dz * 3.4, salt + 13), lit = Math.max(0, -(dx * 0.83 + dz * 0.55)); // the sun is in the north-west
      if (ln > 0.5 && yN > 0.15) c.lerp(vnoise(dx * 2, yN * 2, dz * 2, salt + 15) > 0.48 ? LICH_ORANGE : LICH_GREY, Math.min(0.9, sm((ln - 0.5) / 0.14) * lichen * (0.5 + 0.9 * lit)));
      const lee = Math.max(0, dx * 0.83 + dz * 0.55);
      c.lerp(COOL, 0.32 * sm(lee * 1.2));
      if (lee > 0.4 && ln > 0.5) c.lerp(LICH_DARK, 0.3 * sm((ln - 0.5) / 0.2) * lichen);
      if (cr) c.multiplyScalar(0.55);
      row.push({ p: [x + px * cy - pz * sy, wy, z + px * sy + pz * cy], c });
    }
    V.push(row);
  }
  /** @type {number[]} */ const P = [];
  /** @type {number[]} */ const C = [];
  const mid = [x, y0 + h * 0.45, z];
  for (let j = 0; j < hs; j++) for (let i = 0; i < w; i++) {
    const a = V[j][i], b = V[j][(i + 1) % w], c = V[j + 1][i], d = V[j + 1][(i + 1) % w];
    pushTri(P, C, [a, c, b], mid);
    pushTri(P, C, [b, c, d], mid);
  }
  const ctr = { p: [x, y0 + h * 1.03, z], c: base.clone().lerp(BLEACH, 0.4) };
  for (let i = 0; i < w; i++) pushTri(P, C, [ctr, V[0][i], V[0][(i + 1) % w]], mid);
  return pack(P, C);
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
