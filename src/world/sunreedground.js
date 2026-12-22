// =============================================================================
// SUNREED (beauty pass: the ground). What the riverbank floor is made of, from the cat's eye: wind-ripple crests across the whole sand (asymmetric, broken, fading out at their ends), sand piled along the
// worn edges of the main path, pale sand tails in the lee of the gravel, limestone and flint pebbles on the dark desert pavement and along the path edge, cracked silt plates on the damp bank,
// dry date-palm fronds under the palms, chaff in the grain yard; and a tint that changes across the place (pale wind-swept bands, dark gravel pavement, trodden earth near the paths, dry and lush turf, silt, field soil).
// Nature: a Nile edge where the desert begins: wind-rippled quartz sand, limestone and flint pebbles (the Giza plateau is limestone), alluvial silt that cracks as it dries, the dry fronds a date palm
// drops. Pure plan (hash01 only, no clock, no random draw), two merged non-casting meshes, no light, no collider. Nothing moves: reduced motion is the same still picture.
// The plan is drawn when the life is made (sunreedlife.js), because that is where the tier is known: LOW draws every other piece, the bare rung none. The tint is the build's own (sunreed.js), free.
// =============================================================================

import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { smoothstep, lerp3, lin } from './dressing.js';
import * as P from './sunreedplan.js';
import * as SL from '../placestory/sunreed/layout.js';
import { sunreedGroundTint } from './sunreedparts.js';

export const GROUND = Object.freeze({ maxTris: 2500, lift: 0.018, rows: 24, rowGap: 1.6 });
const LIFT = GROUND.lift;
const B = P.SUNREED_BOUNDS;
const CIRCLES = P.pyramidsColliders();
const KEEP = [...P.SUNREED_POIS, SL.MAT, SL.NEST, SL.REEDS_AT, SL.HOME, SL.BASKET, SL.LOOKOUT, ...SL.TRAIL, ...SL.NEST_MICE, ...SL.HOME_MICE, ...SL.LAMPS];
const PALMS = P.palms();

/** True where a piece of ground detail may lie: inside the bounds, out of the river, clear of every collider, point of interest and story point, and (unless `edge`) off the paths by `m` metres. */
export function groundClear(/** @type {number} */ x, /** @type {number} */ z, m = 0.5, edge = false) {
  if (x < B.minX + 1.5 || x > B.maxX - 1.5 || z < B.minZ + 1.5 || z > B.maxZ - 1.5) return false;
  if (P.inWater(x, z) || x > 21.3) return false;
  if (!edge && P.pathGap(x, z) < m) return false;
  if (edge && P.pathGap(x, z) < 0.02) return false;
  for (const c of CIRCLES) if (Math.hypot(x - c.x, z - c.z) < c.r + 0.3 + (edge ? 0 : m * 0.3)) return false;
  for (const k of KEEP) if (Math.hypot(x - k.x, z - k.z) < 1.1) return false;
  if (Math.hypot(x - P.GRAIN_YARD.x, z - P.GRAIN_YARD.z) < 1.9) return false; // the cats' mat
  if (P.BEAN_FIELDS.some((f) => x > f.minX - 0.3 && x < f.maxX + 0.3 && z > f.minZ - 0.3 && z < f.maxZ + 0.3)) return false;
  return true;
}

// ---- the plan: where each kind of detail lies (pure) --------------------------------------------------------------------------------------------------------------------
/** @typedef {{ x: number, z: number, h: number, wl: number, wr: number }} Pt */
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

/** Splits a list of points into runs of cleared ones (at least `min` long), the first and last of each fading to nothing. */
function runs(/** @type {Pt[]} */ pts, /** @type {(p: Pt) => boolean} */ ok, min = 3) {
  /** @type {Pt[][]} */ const out = [];
  /** @type {Pt[]} */ let cur = [];
  const flush = () => { if (cur.length >= min) { cur[0] = { ...cur[0], h: 0 }; cur[cur.length - 1] = { ...cur[cur.length - 1], h: 0 }; out.push(cur); } cur = []; };
  for (const p of pts) { if (ok(p)) cur.push(p); else flush(); }
  flush();
  return out;
}

/** The wind-ripple crests over the sand: rows across the walk's way, each broken into runs, wavering, higher in the middle and gone at the ends. */
export function rippleCrests() {
  /** @type {Pt[][]} */ const out = [];
  for (let i = 0; i < GROUND.rows; i++) {
    const x0 = -40.6 + i * GROUND.rowGap + (hash01(i, 1, 301) - 0.5) * 0.5, ph = hash01(i, 2, 302) * 6.28;
    let z = -27 + hash01(i, 3, 303) * 7;
    while (z < 13) {
      const len = 7 + hash01(i, Math.round(z), 304) * 8;
      /** @type {Pt[]} */ const pts = [];
      for (let t = 0; t <= len + 1e-6; t += 2) {
        const zz = z + t, u = Math.min(1, t / len);
        const h = (0.06 + 0.04 * hash01(i, Math.round(zz * 2), 305)) * Math.pow(Math.sin(Math.PI * u), 0.6);
        pts.push({ x: round2(x0 + 0.32 * Math.sin(zz * 0.42 + ph)), z: round2(zz), h: round2(h), wl: round2(0.42 * (0.3 + 0.7 * Math.sin(Math.PI * u))), wr: round2(0.22 * (0.3 + 0.7 * Math.sin(Math.PI * u))) });
      }
      out.push(...runs(pts, (p) => groundClear(p.x, p.z, 0.9) && groundClear(p.x - 0.5, p.z, 0.9) && groundClear(p.x + 0.3, p.z, 0.9)));
      z += len + 1.5 + hash01(i, Math.round(z), 306) * 3.5;
    }
  }
  return out;
}

/** The sand heaped along both worn edges of the main path across the sand (the two last stretches), low and unevenly high. */
export function pathBerms() {
  /** @type {Pt[][]} */ const out = [];
  const g = P.PATHS[1];
  g.segs.slice(2).forEach((s, k) => {
    const [ax, az, bx, bz] = s, len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
    for (const side of [1, -1]) {
      /** @type {Pt[]} */ const pts = [];
      for (let t = 1; t <= len - 1; t += 1.25) {
        const off = g.w / 2 + 0.34 + (hash01(k, Math.round(t), 311 + side) - 0.5) * 0.18;
        pts.push({ x: round2(ax + dx * t + dz * side * off), z: round2(az + dz * t - dx * side * off), h: round2(0.03 + 0.035 * hash01(k, Math.round(t * 2), 313)), wl: 0.26, wr: 0.26 });
      }
      out.push(...runs(pts, (p) => groundClear(p.x, p.z, 0, true), 4));
    }
  });
  return out;
}

/** Where the dark gravel lies on the sand: a few clusters, clear of everything. */
export const STONE_CLUSTERS = (() => {
  /** @type {{ x: number, z: number }[]} */ const out = [];
  for (let i = 0; i < 60 && out.length < 9; i++) {
    const x = -40 + hash01(i, 1, 321) * 34, z = -28 + hash01(i, 2, 322) * 40;
    if (groundClear(x, z, 1.4) && out.every((c) => Math.hypot(c.x - x, c.z - z) > 6)) out.push({ x: round2(x), z: round2(z) });
  }
  return Object.freeze(out);
})();

/** Where the silt lies bare on the damp bank (centres and radii), clear of the paths and the bean fields. */
export const SILT_PATCHES = (() => {
  /** @type {{ x: number, z: number, r: number }[]} */ const out = [];
  for (let i = 0; i < 80 && out.length < 6; i++) {
    const x = 15.6 + hash01(i, 1, 331) * 1.8, z = -30 + hash01(i, 2, 332) * 56, r = 2.2 + hash01(i, 3, 333) * 1.6;
    if (groundClear(x, z, r * 0.4) && out.every((c) => Math.hypot(c.x - x, c.z - z) > 8)) out.push({ x: round2(x), z: round2(z), r: round2(r) });
  }
  return Object.freeze(out);
})();

/** @typedef {{ x: number, z: number, r: number, hex: number, yaw: number, flat: number }} Stone */
const STONE_COLOURS = Object.freeze([0xe2d6b6, 0xd2c4a0, 0xb8b09a, 0x8f7e66, 0x7a6a56, 0xc99e62, 0xd8cdb0]);
/** The pebbles: five or six round each gravel cluster, and some along the worn path edges. */
export function pebbles() {
  /** @type {Stone[]} */ const out = [];
  const add = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ s, /** @type {boolean} */ edge) => {
    if (!groundClear(x, z, 0.3, edge)) return;
    out.push({ x: round2(x), z: round2(z), r: round2(r), hex: STONE_COLOURS[Math.floor(hash01(x, z, 341 + s) * STONE_COLOURS.length)], yaw: hash01(x, z, 342) * 6.28, flat: 0.4 + hash01(x, z, 343) * 0.3 });
  };
  STONE_CLUSTERS.forEach((c, i) => {
    for (let k = 0; k < 4; k++) {
      const a = hash01(i, k, 351) * 6.28, d = Math.sqrt(hash01(i, k, 352)) * 1.3;
      add(c.x + Math.cos(a) * d, c.z + Math.sin(a) * d, k === 0 ? 0.17 : 0.06 + hash01(i, k, 353) * 0.08, k, false);
    }
  });
  const g = P.PATHS[1];
  g.segs.slice(2).forEach((s, k) => {
    const [ax, az, bx, bz] = s, len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
    for (let t = 1.5; t < len - 1; t += 8) {
      const side = hash01(k, Math.round(t), 361) > 0.5 ? 1 : -1, off = g.w / 2 + 0.05 + hash01(k, Math.round(t), 362) * 0.2;
      add(ax + dx * t + dz * side * off, az + dz * t - dx * side * off, 0.05 + hash01(k, Math.round(t), 363) * 0.07, k, true);
    }
  });
  return out;
}

/** The pale tails of wind-blown sand in the lee (east) of the biggest stone of each cluster. */
export function sandTails() {
  /** @type {Pt[][]} */ const out = [];
  STONE_CLUSTERS.forEach((c, i) => {
    const len = 1.6 + hash01(i, 1, 371) * 1.4;
    /** @type {Pt[]} */ const pts = [];
    for (let t = 0; t <= len + 1e-6; t += len / 3) { const u = t / len; pts.push({ x: round2(c.x + 0.2 + t), z: round2(c.z + Math.sin(t * 2 + i) * 0.1), h: round2(0.05 * (1 - u) * (0.6 + 0.4 * Math.sin(Math.PI * Math.min(1, u * 3)))), wl: 0.28 * (1 - u * 0.6), wr: 0.28 * (1 - u * 0.6) }); }
    out.push(...runs(pts, (p) => groundClear(p.x, p.z, 0.6), 3));
  });
  return out;
}

/** The cracked silt: plates of dried mud in the bare patches (centre, radius, sides, tilt). */
export function siltPlates() {
  /** @type {{ x: number, z: number, r: number, n: number, yaw: number }[]} */ const out = [];
  SILT_PATCHES.forEach((c, i) => {
    for (let k = 0; k < 8; k++) {
      const a = hash01(i, k, 381) * 6.28, d = Math.sqrt(hash01(i, k, 382)) * c.r * 0.85;
      const x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d;
      if (groundClear(x, z, 0.5)) out.push({ x: round2(x), z: round2(z), r: round2(0.2 + hash01(i, k, 383) * 0.2), n: 5 + Math.floor(hash01(i, k, 384) * 3), yaw: hash01(i, k, 385) * 6.28 });
    }
  });
  return out;
}

/** Dry date-palm fronds fallen on the turf round the palms: a golden spine and two thin sides, about a metre long. */
export function fronds() {
  /** @type {Pt[][]} */ const out = [];
  PALMS.forEach((t, i) => {
    if (i % 6 === 5) return;
    const a = hash01(i, 1, 391) * 6.28, d = 1.3 + hash01(i, 2, 392) * 1.2, yaw = hash01(i, 3, 393) * 6.28, len = 0.9 + hash01(i, 4, 394) * 0.5;
    const x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d;
    /** @type {Pt[]} */ const pts = [];
    for (const [u, hw] of [[0, 0.03], [0.45, 0.16], [1, 0.02]]) pts.push({ x: round2(x + Math.cos(yaw) * len * u), z: round2(z + Math.sin(yaw) * len * u), h: u === 1 ? 0 : 0.02, wl: hw, wr: hw });
    if (pts.every((p) => groundClear(p.x, p.z, 0.4))) out.push(pts);
  });
  return out;
}

/** Chaff and straw trodden into the grain yard: thin gold blades lying every way. */
export function chaff() {
  /** @type {{ x: number, z: number, yaw: number, len: number, hex: number }[]} */ const out = [];
  const G = P.GRAIN_YARD;
  for (let i = 0; i < 120 && out.length < 28; i++) {
    const a = hash01(i, 1, 401) * 6.28, d = Math.sqrt(hash01(i, 2, 402)) * (G.r - 0.3), x = G.x + Math.cos(a) * d, z = G.z + Math.sin(a) * d;
    if (groundClear(x, z, 0.3)) out.push({ x: round2(x), z: round2(z), yaw: hash01(i, 3, 403) * 3.14, len: 0.3 + hash01(i, 4, 404) * 0.35, hex: [0xb89448, 0xa5803a, 0xc4a458][i % 3] });
  }
  return out;
}

// ---- the tint: a multiplier on the grass colour that changes across the place (free: the build's own pass, no triangle) ------------------------------------------------------------------
const GRASS = lin(P.LOOK.grass);
const ratio = (/** @type {number} */ hex) => lin(hex).map((v, i) => v / GRASS[i]);
const SILT = ratio(0x6c5a3c), SOIL = ratio(0x6e5a38), TRODDEN = ratio(0xa8985a), DRY = ratio(0xb4ad62), LUSH = ratio(0x84a456);
const _t = [1, 1, 1];
/** The ground's tint at (x, z): the plan's own (sunreedGroundTint), with the sand's pale bands and dark gravel, the turf's dry and lush patches, trodden earth along the paths, silt and field soil. */
export function groundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const b = sunreedGroundTint(x, z);
  let c = [b[0], b[1], b[2]];
  const wide = 0.5 * Math.sin(z * 0.21 + Math.sin(x * 0.13) * 2.2) + 0.5 * Math.sin(x * 0.52 + z * 0.17 + 1.3); // soft patches, 6 to 12 m
  const sand = 1 - smoothstep(-12, -3, x);
  const gap = P.pathGap(x, z);
  if (sand > 0) {
    let pave = 0;
    for (const s of STONE_CLUSTERS) pave = Math.max(pave, 1 - smoothstep(0.8, 3.4, Math.hypot(x - s.x, z - s.z)));
    const k = 0.075 * wide * sand;
    c = [c[0] * (1 + k) * (1 - 0.14 * pave), c[1] * (1 + k * 0.85) * (1 - 0.18 * pave), c[2] * (1 + k * 1.5) * (1 - 0.24 * pave)];
    const halo = 1 - smoothstep(0.8, 3.6, gap);
    c = [c[0] * (1 - 0.07 * halo * sand), c[1] * (1 - 0.09 * halo * sand), c[2] * (1 - 0.13 * halo * sand)];
  }
  const turf = (1 - sand) * (1 - smoothstep(15, 17, x));
  if (turf > 0) {
    const patch = Math.sin(x * 0.33 + z * 0.19 + Math.sin(z * 0.23) * 1.6);
    const dry = smoothstep(0.15, 0.85, patch), lush = smoothstep(0.15, 0.85, -patch);
    c = lerp3(lerp3(c, [c[0] * DRY[0], c[1] * DRY[1], c[2] * DRY[2]], dry * 0.55 * turf), [c[0] * LUSH[0], c[1] * LUSH[1], c[2] * LUSH[2]], lush * 0.5 * turf);
  }
  const worn = (1 - sand) * (1 - smoothstep(0.6, 3.4, gap));
  if (worn > 0) c = lerp3(c, [c[0] * TRODDEN[0], c[1] * TRODDEN[1], c[2] * TRODDEN[2]], worn * 0.6);
  for (const s of SILT_PATCHES) {
    const t = 1 - smoothstep(s.r * 0.45, s.r * 1.15, Math.hypot(x - s.x, z - s.z));
    if (t > 0) c = lerp3(c, [c[0] * SILT[0], c[1] * SILT[1], c[2] * SILT[2]], t * 0.9);
  }
  for (const f of P.BEAN_FIELDS) if (x > f.minX - 0.6 && x < f.maxX + 0.6 && z > f.minZ - 0.6 && z < f.maxZ + 0.6) c = lerp3(c, [c[0] * SOIL[0], c[1] * SOIL[1], c[2] * SOIL[2]], 0.55);
  _t[0] = c[0]; _t[1] = c[1]; _t[2] = c[2];
  return _t;
}

// ---- the drawing: two merged meshes ----------------------------------------------------------------------------------------------------------------------------------------
const col = new THREE.Color();
/** A ridge laid along the points (left edge, crest, right edge for each), smooth-shaded, the edges on the ground and the crest `h` above it; `lo` and `hi` are the edge and crest colours. */
function ridge(/** @type {Pt[]} */ pts, /** @type {number} */ lo, /** @type {number} */ hi, /** @type {number} */ lee = lo, /** @type {number} */ jitter = 0) {
  const n = pts.length, pos = new Float32Array(n * 9), cols = new Float32Array(n * 9);
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], p = pts[i];
    const tl = Math.hypot(b.x - a.x, b.z - a.z) || 1, tx = (b.x - a.x) / tl, tz = (b.z - a.z) / tl, lx = tz, lz = -tx; // the left of the way along
    const xs = [p.x + lx * p.wl, p.x, p.x - lx * p.wr], zs = [p.z + lz * p.wl, p.z, p.z - lz * p.wr], hs = [0, p.h, 0];
    for (let k = 0; k < 3; k++) {
      pos.set([xs[k], P.sandY(xs[k]) + LIFT + hs[k], zs[k]], (i * 3 + k) * 3);
      col.setHex(k === 1 ? hi : k === 2 ? lee : lo);
      if (jitter) col.offsetHSL(0, 0, jitter * 0.04);
      cols.set([col.r, col.g, col.b], (i * 3 + k) * 3);
    }
  }
  const idx = [];
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 2; k++) { const a = i * 3 + k, b = i * 3 + k + 1, c = (i + 1) * 3 + k, d = (i + 1) * 3 + k + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (g.attributes.normal.getY(1) < 0) { // wound the other way round: flip so they face up
    const ix = /** @type {THREE.BufferAttribute} */ (g.index);
    for (let i = 0; i < ix.count; i += 3) { const s = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, s); }
    g.computeVertexNormals();
  }
  const out = g.toNonIndexed();
  g.dispose();
  out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(out.attributes.position.count * 2), 2));
  return out;
}

/** A dried-mud plate: a ragged polygon with its rim curled up and its middle lower and darker. */
function plate(/** @type {{ x: number, z: number, r: number, n: number, yaw: number }} */ s) {
  const pos = [], cols = [];
  const rim = col.clone().setHex(0x93805a), mid = col.clone().setHex(0x6f5f40), ctr = [s.x, P.sandY(s.x) + LIFT + 0.004, s.z];
  for (let i = 0; i < s.n; i++) {
    const v = (/** @type {number} */ k) => { const a = s.yaw + (k / s.n) * 6.283, r = s.r * (0.75 + 0.5 * hash01(s.x + k, s.z, 391)); return [s.x + Math.cos(a) * r, P.sandY(s.x) + LIFT + 0.03, s.z + Math.sin(a) * r]; };
    pos.push(...ctr, ...v(i + 1), ...v(i)); // counter-clockwise from above
    cols.push(mid.r, mid.g, mid.b, rim.r, rim.g, rim.b, rim.r, rim.g, rim.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(cols), 3));
  g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) { const p = g.attributes.position; for (let i = 0; i < p.count; i += 3) { const x = p.getX(i + 1), y = p.getY(i + 1), z = p.getZ(i + 1); p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, x, y, z); } g.computeVertexNormals(); }
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  return g;
}

/** A pebble: a five-sided lump, narrower on top, with no underside (nobody sees it): 15 triangles. */
function pebbleGeo() {
  const g = new THREE.CylinderGeometry(0.62, 1, 1, 5, 1), ix = /** @type {THREE.BufferAttribute} */ (g.index);
  g.setIndex(Array.from(ix.array).slice(0, ix.count - 15)); // the last 5 triangles are the bottom cap
  return g;
}

/** How much of the ground a tier draws: all, every other piece on the low rung, nothing on the bare one. */
export function groundShare(/** @type {{ bare?: boolean, rung?: number, name?: string } | null | undefined} */ tier) {
  if (tier && (tier.bare === true || (tier.rung ?? 0) >= 7)) return 0;
  if (tier && (tier.name === 'low' || (tier.rung ?? 0) >= 3)) return 0.5;
  return 1;
}
const every = (/** @type {number} */ share) => (/** @type {unknown} */ _, /** @type {number} */ i) => share >= 1 || i % 2 === 0;

/** Draws the ground detail into the scene (two meshes at most); the answer gives them back and disposes them. */
export function createSunreedGround(/** @type {{ scene: THREE.Scene, tier?: { bare?: boolean, rung?: number, name?: string } | null }} */ ctx) {
  const share = groundShare(ctx.tier);
  /** @type {THREE.Mesh[]} */ let meshes = [];
  /** @type {THREE.Material | null} */ let mat = null;
  if (share > 0) {
    const M = K.hollowMaterials();
    mat = M.paint;
    const kit = K.createKit('sunreedg'), keep = every(share);
    for (const r of rippleCrests().filter(keep)) kit.put('ripples', M.paint, ridge(r, 0xc7ae7a, 0xdfc994, 0x9c8453, hash01(r[0].x, r[0].z, 410) * 2 - 1), { noCast: true });
    for (const r of pathBerms().filter(keep)) kit.put('ripples', M.paint, ridge(r, 0xc9b07c, 0xd8c28c, 0xb59a68), { noCast: true });
    for (const s of pebbles().filter(keep)) kit.put('stones', M.paint, K.paint(K.place(pebbleGeo(), s.x, P.sandY(s.x) + LIFT + s.r * s.flat * 0.5, s.z, { sx: s.r * 1.25, sy: s.r * s.flat, sz: s.r * 0.95, yaw: s.yaw }), s.hex, hash01(s.x, s.z, 412) * 2 - 1), { noCast: true });
    for (const s of siltPlates().filter(keep)) kit.put('stones', M.paint, plate(s), { noCast: true });
    for (const f of fronds().filter(keep)) kit.put('stones', M.paint, ridge(f, 0xb0954f, 0x7d6638), { noCast: true });
    for (const c of chaff().filter(keep)) kit.put('stones', M.paint, K.paint(K.place(new THREE.PlaneGeometry(0.03, c.len), c.x, P.sandY(c.x) + LIFT + 0.004, c.z, { pitch: -Math.PI / 2, yaw: c.yaw }), c.hex, hash01(c.x, c.z, 413) * 2 - 1), { noCast: true });
    meshes = kit.meshes();
    for (const m of meshes) { m.userData.noCast = true; m.userData.ground = true; ctx.scene.add(m); }
  }
  return {
    meshes,
    dispose() {
      for (const m of meshes) { ctx.scene.remove(m); m.geometry.dispose(); }
      meshes = [];
      mat?.dispose();
    },
  };
}
