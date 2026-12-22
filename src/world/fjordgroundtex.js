// Fjord Harbour, beauty pass: THE GROUND'S COLOUR MAP. A pure function of (x, z): no THREE, no clock, no random number (an integer hash of the texel and a seeded salt), so the same walk gives the same ground.
// It paints the whole walkable box once, as bytes, at about 22 cm a texel: turf in several greens with straw, deep moss, heath and clover patches and a fine grain; shingle at the water's edge (dark and wet where the
// water touches, loose pebbles a few steps back, breaking up into the turf); scree and damp moss at the foot of the rock walls; trampled bare earth and grit where the paths and the yards are worn.
// The paths' own soft ribbon is drawn above it (src/world/pathribbon.js), so its edge now melts into worn earth and not into a flat green.
import * as P from './fjordharbourplan.js';
import { shadeGround } from './fjordlight.js';

/** The box the map covers (the walkable box and a metre past each edge, under the walls) and its size in texels. */
export const GT = Object.freeze({ minX: -35.6, maxX: 35.6, minZ: -72, maxZ: 71.4, w: 320, h: 640 });

/** The blue hour's lawn tint (fjord.js DUSK_LIGHT.lawnTint), applied to the map because the map is not in the walk's lawn list: darken a little, cool a little. */
const TINT = Object.freeze([0.96 * 0.95, 0.95, 1.06 * 0.95]);

const hex = (/** @type {number} */ h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const PAL = Object.freeze({
  fresh: hex(0x6c9a50), deep: hex(0x517e44), straw: hex(0x9c9d5c), heath: hex(0x7d7b52), moss: hex(0x497a48), clover: hex(0x7ea856), dry: hex(0x92985a),
  earth: hex(0x7d6e55), grit: hex(0x8a8070), bed: hex(0x2d3b46), wet: hex(0x4b525a),
});
const STONES = Object.freeze([hex(0x8d9096), hex(0x9a948a), hex(0x777c86), hex(0xa39a8e), hex(0x6b6f78), hex(0x8a8478), hex(0xb0a898), hex(0x5f636c)]);

/** An integer hash of a lattice point and a salt, 0..1. */
function ih(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ s) {
  let h = (Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Smooth value noise on a lattice of `scale` metres over the map's box, filled once (the lattice is small), so a texel costs four reads and no hashing. */
function field(/** @type {number} */ scale, /** @type {number} */ salt) {
  const nx = Math.ceil((GT.maxX - GT.minX) / scale) + 2, nz = Math.ceil((GT.maxZ - GT.minZ) / scale) + 2, tab = new Float32Array(nx * nz);
  for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) tab[b * nx + a] = ih(a, b, salt);
  return (/** @type {number} */ x, /** @type {number} */ z) => {
    const gx = (x - GT.minX) / scale, gz = (z - GT.minZ) / scale, x0 = Math.floor(gx), z0 = Math.floor(gz), fx = gx - x0, fz = gz - z0;
    const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz), o = z0 * nx + x0;
    const a = tab[o], b = tab[o + 1], c = tab[o + nx], d = tab[o + nx + 1];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}
const sst = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mx = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ t, /** @type {number[]} */ out) => { out[0] = a[0] + (b[0] - a[0]) * t; out[1] = a[1] + (b[1] - a[1]) * t; out[2] = a[2] + (b[2] - a[2]) * t; return out; };

/** The drawn yards where the ground is worn bare: [minX, maxX, minZ, maxZ] round each house, the boathouse and the racks. */
const YARD_RECTS = /** @type {number[][]} */ ([
  ...P.HOUSES.map((h) => [h.x - h.w / 2, h.x + h.w / 2, h.z - h.w / 2, h.z + h.w / 2]),
  [P.BOATHOUSE.x - P.BOATHOUSE.w / 2, P.BOATHOUSE.x + P.BOATHOUSE.w / 2, P.BOATHOUSE.z - P.BOATHOUSE.d / 2, P.BOATHOUSE.z + P.BOATHOUSE.d / 2],
  [P.RACKS.minX + 0.5, P.RACKS.maxX - 0.5, P.RACKS.minZ + 1.5, P.RACKS.maxZ - 3],
]);
const rectDist = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number[]} */ r) => Math.hypot(Math.max(r[0] - x, 0, x - r[1]), Math.max(r[2] - z, 0, z - r[3]));

/** A field of pebbles: cells of `size` metres, each with one rounded stone of its own colour, lit from the top left; the gaps between are dark. Returns the stone's tone in `out` and how much of the cell is stone (0..1). */
function pebbles(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ size, /** @type {number} */ salt, /** @type {number[]} */ out) {
  const gx = x / size, gz = z / size, cx = Math.floor(gx), cz = Math.floor(gz), sx = gx - cx < 0.5 ? -1 : 1, sz = gz - cz < 0.5 ? -1 : 1;
  let best = 9, bh = 0;
  for (let q = 0; q < 4; q++) {
    const a = cx + (q & 1 ? sx : 0), b = cz + (q & 2 ? sz : 0), h = ih(a, b, salt);
    const px = a + 0.2 + 0.6 * ((h * 7.13) % 1), pz = b + 0.2 + 0.6 * ((h * 13.77) % 1);
    const d = Math.hypot(gx - px, gz - pz) / (0.34 + 0.2 * ((h * 29.3) % 1));
    if (d < best) { best = d; bh = h; }
  }
  const col = STONES[Math.floor(bh * STONES.length) % STONES.length];
  const lit = 1.12 - 0.3 * best + 0.08 * (((bh * 51.7) % 1) - 0.5);
  out[0] = col[0] * lit; out[1] = col[1] * lit; out[2] = col[2] * lit;
  return 1 - sst(0.78, 1.0, best); // the rim of each stone darkens into the gap
}

/** The noise fields, made on first use. */
const F = { big: field(11, 1), mid: field(3.2, 2), fine: field(0.9, 3), straw: field(6.5, 5), heath: field(8, 7), moss: field(4.6, 6), clover: field(2.4, 8) };
/** How far each texel is past the nearest path's edge (negative: on a path), by rasterising each segment over its own box only: the walk's pathGap per texel is far too slow here. */
function rasterPathGaps(/** @type {number} */ w, /** @type {number} */ h) {
  const out = new Float32Array(w * h).fill(99), sx = (GT.maxX - GT.minX) / w, sz = (GT.maxZ - GT.minZ) / h, M = 2.5;
  for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) {
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - M - GT.minX) / sx)), i1 = Math.min(w - 1, Math.ceil((Math.max(ax, bx) + M - GT.minX) / sx));
    const j0 = Math.max(0, Math.floor((GT.maxZ - Math.max(az, bz) - M) / sz)), j1 = Math.min(h - 1, Math.ceil((GT.maxZ - Math.min(az, bz) + M) / sz));
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    for (let j = j0; j <= j1; j++) {
      const z = GT.maxZ - ((j + 0.5) / h) * (GT.maxZ - GT.minZ);
      for (let i = i0; i <= i1; i++) {
        const x = GT.minX + ((i + 0.5) / w) * (GT.maxX - GT.minX), t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
        const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t)) - g.w / 2;
        if (d < out[j * w + i]) out[j * w + i] = d;
      }
    }
  }
  return out;
}
/** The raster the current call of groundMapBytes reads (null: ask the plan per point). */
/** @type {Float32Array | null} */ let pathGaps = null;
let pathW = 0;
const _t = [0, 0, 0], _p = [0, 0, 0], _u = [0, 0, 0];

/** Writes the ground's colour at (x, z), 0..255, into `out`. `i`, `j` are the texel (they seed the grain). */
export function groundColour(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ i, /** @type {number} */ j, /** @type {number[]} */ out) {
  const n1 = F.big(x, z), n2 = F.mid(x, z), n3 = F.fine(x, z), grain = ih(i, j, 4);
  // the water: its bed (the water's own sheet covers it); sd is how far out of the water (negative in it)
  const zc = Math.min(P.WATER.toZ, Math.max(P.WATER.fromZ, z)), dx = Math.abs(x) - P.halfWidth(zc), dz = z - zc;
  let sd = dx > 0 || dz !== 0 ? Math.hypot(Math.max(dx, 0), dz) : dx;
  if (x > 8 && x < 19 && z > -43 && z < -34) sd = Math.min(sd, -0.5); // the cove's inlet
  if (sd < 0.05) { mx(PAL.bed, PAL.wet, 0.4 + 0.5 * n3, out); out[3] = 0; return out; }

  // turf: two greens by the large noise, then patches of straw, moss, heath and clover by their own
  mx(PAL.fresh, PAL.deep, sst(0.35, 0.72, n1), _t);
  const wall = Math.max(sst(27.5, 32.5, Math.abs(x) + (n2 - 0.5) * 4.5), sst(-60.5, -66, z + (n2 - 0.5) * 4)); // 1 at the foot of the walls
  const damp = Math.max(wall * 0.8, 1 - sst(0, 9, sd)); // wet ground near the water and the rock: more moss
  mx(_t, PAL.straw, sst(0.6, 0.8, F.straw(x, z)) * (0.9 - 0.5 * damp), _t);
  mx(_t, PAL.heath, sst(0.62, 0.82, F.heath(x, z)) * 0.9, _t);
  mx(_t, PAL.moss, sst(0.5, 0.78, F.moss(x, z)) * (0.25 + 0.75 * damp), _t);
  mx(_t, PAL.clover, sst(0.66, 0.84, F.clover(x, z)) * (1 - damp * 0.7), _t);
  const gr = 0.9 + 0.2 * n3 + 0.14 * (grain - 0.5);
  _t[0] *= gr; _t[1] *= gr; _t[2] *= gr;
  if (grain > 0.93) { _t[0] *= 1.12; _t[1] *= 1.16; _t[2] *= 1.0; } else if (grain < 0.06) { _t[0] *= 0.8; _t[1] *= 0.82; _t[2] *= 0.8; } // single bright and dark blades

  // the water's edge: shingle, dark and wet where the water touches, loose stones a few steps back, breaking into the turf
  const sh = 1 - sst(1.0, 3.4, sd + (n2 - 0.5) * 2.6);
  if (sh > 0) {
    const stone = pebbles(x, z, 0.3, 11, _p);
    const wet = 1 - sst(0.05, 0.9, sd + (n3 - 0.5) * 0.5);
    const k = 1 - 0.5 * wet; _p[0] *= k; _p[1] *= k; _p[2] *= k + 0.04 * wet;
    mx(PAL.wet, _p, stone, _u);
    mx(_t, _u, Math.min(1, sh * 1.25), _t);
  }
  // the foot of the walls: scree, bigger stones in the dark between, and moss where it is damp
  if (wall > 0) {
    const stone = pebbles(x, z, 0.55, 21, _p);
    mx(PAL.wet, _p, 0.25 + 0.75 * stone, _u);
    mx(_u, PAL.moss, 0.3 * damp * (1 - stone), _u);
    mx(_t, _u, sst(0.15, 0.85, wall), _t);
  }
  // worn ground: along the path edges, round the houses and the racks, bare earth with grit, the turf thinning to straw before it
  let wear = 0;
  const pg = pathGaps ? pathGaps[j * pathW + i] : P.pathGap(x, z);
  if (pg < 2.4) wear = 1 - sst(0.05, 0.55 + (n2 - 0.5) * 0.7, pg);
  let yardGap = 99;
  if (z > 40) for (const r of YARD_RECTS) yardGap = Math.min(yardGap, rectDist(x, z, r));
  if (yardGap < 3) wear = Math.max(wear, 1 - sst(0.4, 2.0 + (n2 - 0.5) * 1.4, yardGap));
  if (pg < 2.4 || yardGap < 3) mx(_t, PAL.dry, Math.max(0, 1 - sst(0.4, 2.4, Math.min(pg, yardGap + 0.6))) * 0.55, _t); // the grass dries toward the worn edge
  if (wear > 0) {
    const stone = pebbles(x, z, 0.22, 31, _p);
    mx(PAL.earth, PAL.grit, 0.35 + 0.4 * n3, _u);
    const g = 0.88 + 0.2 * grain; _u[0] *= g; _u[1] *= g; _u[2] *= g;
    mx(_u, _p, stone * 0.3 * (ih(i >> 2, j >> 2, 9) > 0.55 ? 1 : 0.3), _u);
    mx(_t, _u, wear, _t);
  }
  shadeGround(x, z, _t); // the light pass (fjordlight.js): shade, litter and sun flecks under the spruce, the walls' feet
  out[0] = _t[0]; out[1] = _t[1]; out[2] = _t[2]; out[3] = 0.8; // how much of the fine detail layer shows (the alpha byte)
  return out;
}

/** The map as RGBA bytes (w x h, row 0 at the south edge, the way a flat texture lies under a plane turned onto the ground), the lawn's blue-hour tint included. */
export function groundMapBytes(/** @type {number} */ scale = 1) {
  const w = Math.round(GT.w * scale), h = Math.round(GT.h * scale), data = new Uint8Array(w * h * 4), c = [0, 0, 0, 0];
  pathGaps = rasterPathGaps(w, h); pathW = w;
  for (let j = 0; j < h; j++) {
    const z = GT.maxZ - ((j + 0.5) / h) * (GT.maxZ - GT.minZ);
    for (let i = 0; i < w; i++) {
      const x = GT.minX + ((i + 0.5) / w) * (GT.maxX - GT.minX);
      groundColour(x, z, i, j, c);
      const o = (j * w + i) * 4;
      data[o] = Math.min(255, Math.max(0, c[0] * TINT[0]));
      data[o + 1] = Math.min(255, Math.max(0, c[1] * TINT[1]));
      data[o + 2] = Math.min(255, Math.max(0, c[2] * TINT[2]));
      data[o + 3] = Math.round(c[3] * 255);
    }
  }
  pathGaps = null;
  return { w, h, data };
}

/** The fine detail tile (n x n RGBA, repeats): grain, blade flecks and stone speckle at 1 to 3 cm, centred on 0.5 so the shader's double of it averages 1. Periodic, so the repeat has no seam. */
export function detailBytes(/** @type {number} */ n = 128) {
  const data = new Uint8Array(n * n * 4);
  const layer = (/** @type {number} */ cell, /** @type {number} */ salt, /** @type {number} */ x, /** @type {number} */ y) => {
    const m = n / cell, gx = (x / cell), gy = (y / cell), x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const at = (/** @type {number} */ a, /** @type {number} */ b) => ih(((a % m) + m) % m, ((b % m) + m) % m, salt);
    const p = at(x0, y0), q = at(x0 + 1, y0), r = at(x0, y0 + 1), t = at(x0 + 1, y0 + 1);
    return p + (q - p) * u + (r - p) * v + (p - q - r + t) * u * v;
  };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = 0.5 + 0.42 * (0.4 * (layer(2, 41, x, y) - 0.5) + 0.35 * (layer(4, 42, x, y) - 0.5) + 0.3 * (layer(8, 43, x, y) - 0.5) + 0.25 * (layer(32, 44, x, y) - 0.5)) * 2;
    const o = (y * n + x) * 4, warm = layer(6, 45, x, y) - 0.5;
    data[o] = Math.min(255, Math.max(0, (v + 0.05 * warm) * 255));
    data[o + 1] = Math.min(255, Math.max(0, (v + 0.02) * 255));
    data[o + 2] = Math.min(255, Math.max(0, (v - 0.05 * warm) * 255));
    data[o + 3] = 255;
  }
  return { n, data };
}
