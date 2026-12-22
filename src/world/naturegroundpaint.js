// NATURE KIT, GROUND: THE PAINTER. A recipe becomes the colour map of a whole floor, edge to edge, as RGBA bytes: the base ground's colours drifting by seeded noise, then soft zones by
// distance to the walls, the water, the tree feet, the world's own fields and the paths (painted last, so the path stays the calmest, clearest strip). Every edge is a smoothstep whose
// distance is wobbled by noise, so no edge reads as a line. The alpha byte is the texture mode the shader reads: 0 calm (a path), 0.5 the ground's own pattern, 1 bedded stones.
// The way of it is Fjord Harbour's colour map (fjordgroundtex.js on its branch: noise on small lattice tables, paths rasterised per segment) made general. Pure: no THREE, no clock, no random number.
import { GROUNDS, ih, paletteOf } from './naturegroundlooks.js';

/** @typedef {import('./naturegroundlooks.js').GroundName} GroundName */
/** @typedef {{ minX: number, maxX: number, minZ: number, maxZ: number }} Box */
/** @typedef {{ w: number, segs: readonly (readonly number[])[] }} PathGroup */
/** @typedef {{ x: number, z: number, r: number }} Circle */
/** @typedef {(x: number, z: number) => number} Field */
/** @typedef {{ near: 'path' | 'water' | 'wall' | 'tree' | 'noise' | 'slope' | Field | readonly PathGroup[], within?: number, from?: number, ground?: GroundName, colour?: number, amount?: number, modeAmount?: number, wobble?: number, scale?: number, facing?: readonly number[], mode?: number }} Zone */
/** @typedef {{ ground: GroundName, box: Box, size?: number, seed?: number, paths?: readonly PathGroup[], water?: Field, walls?: Field, trees?: readonly Circle[], heightAt?: Field, relief?: number, sun?: readonly number[], zones?: readonly Zone[], colours?: readonly number[], patches?: number, defaults?: boolean }} Recipe */

/** Smoothstep from a to b (either order), kept here so the painter's hot loop inlines it. */
const sst = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { let t = (v - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };

export const MAX_MAP = 1024; // texels on the long side, never more

/** The quality tier as 'high' | 'low' | 'lite' (a name, or quality.js's tier object: rung 3 and below-LOW are 'low', rung 5 and the bare rung 'lite'). */
export function tierName(/** @type {{ name?: string, label?: string, rung?: number, bare?: boolean } | string | null | undefined} */ tier) {
  if (!tier) return 'high';
  if (typeof tier === 'string') return tier === 'lite' || tier === 'low' ? tier : 'high';
  if (tier.bare || tier.label === 'lite' || (tier.rung ?? 0) >= 5) return 'lite';
  return tier.name === 'low' || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** The distance from (x, z) to the segment [x1, z1, x2, z2]. */
function segGap(/** @type {readonly number[]} */ s, /** @type {number} */ x, /** @type {number} */ z) {
  const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz;
  const t = l2 ? Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / l2)) : 0;
  return Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t);
}

/** How far (x, z) is past the nearest path's edge (negative: on it). Paths are the plans' shape: groups of [x1, z1, x2, z2] segments with a width. */
export function pathGap(/** @type {readonly PathGroup[]} */ paths, /** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (const g of paths) for (const s of g.segs) best = Math.min(best, segGap(s, x, z) - g.w / 2);
  return best;
}

/** Smooth value noise on a lattice of `scale` metres over the box, filled once (Fjord Harbour's field()). */
function field(/** @type {Box} */ B, /** @type {number} */ scale, /** @type {number} */ salt) {
  const nx = Math.ceil((B.maxX - B.minX) / scale) + 2, nz = Math.ceil((B.maxZ - B.minZ) / scale) + 2, tab = new Float32Array(nx * nz);
  for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) tab[b * nx + a] = ih(a, b, salt);
  return (/** @type {number} */ x, /** @type {number} */ z) => {
    const gx = Math.max(0, (x - B.minX) / scale), gz = Math.max(0, (z - B.minZ) / scale), x0 = Math.floor(gx), z0 = Math.floor(gz), fx = gx - x0, fz = gz - z0;
    const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz), o = z0 * nx + x0;
    const a = tab[o], b = tab[o + 1], c = tab[o + nx], d = tab[o + nx + 1];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

/**
 * A world function sampled every `step` texels and read back bilinearly (a distance or a height is smooth, so this is exact enough for soft zones and costs a sixteenth). `near(i, j, limit)` is
 * false when the whole coarse cell round texel (i, j) is further than `limit` (bilinear values never go below the cell's lowest corner), so a far zone costs one byte read.
 */
function coarse(/** @type {Field} */ fn, /** @type {number} */ w, /** @type {number} */ h, /** @type {(i: number) => number} */ xOf, /** @type {(j: number) => number} */ zOf, step = 4) {
  const cw = Math.ceil(w / step) + 1, ch = Math.ceil(h / step) + 1, tab = new Float32Array(cw * ch), low = new Float32Array(cw * ch);
  for (let b = 0; b < ch; b++) for (let a = 0; a < cw; a++) tab[b * cw + a] = fn(xOf(Math.min(a * step, w - 1)), zOf(Math.min(b * step, h - 1)));
  for (let b = 0; b < ch - 1; b++) for (let a = 0; a < cw - 1; a++) { const o = b * cw + a; low[o] = Math.min(tab[o], tab[o + 1], tab[o + cw], tab[o + cw + 1]); }
  const read = (/** @type {number} */ i, /** @type {number} */ j) => {
    const gx = Math.max(0, i / step), gz = Math.max(0, j / step), a = Math.min(cw - 2, Math.floor(gx)), b = Math.min(ch - 2, Math.floor(gz)), u = gx - a, v = gz - b, o = b * cw + a; // (never before the first cell: the first row read NaN and was written black)
    return tab[o] * (1 - u) * (1 - v) + tab[o + 1] * u * (1 - v) + tab[o + cw] * (1 - u) * v + tab[o + cw + 1] * u * v;
  };
  read.near = (/** @type {number} */ i, /** @type {number} */ j, /** @type {number} */ limit) => low[Math.min(ch - 2, Math.floor(j / step)) * cw + Math.min(cw - 2, Math.floor(i / step))] <= limit;
  return read;
}

/** A distance raster: for each shape, only the texels of its own box (plus `margin`) are visited. `dist(x, z, k)` is the distance to shape k. */
function raster(/** @type {number} */ w, /** @type {number} */ h, /** @type {Box} */ B, /** @type {number[][]} */ boxes, /** @type {(x: number, z: number, k: number) => number} */ dist, /** @type {number} */ margin) {
  const out = new Float32Array(w * h).fill(99), sx = (B.maxX - B.minX) / w, sz = (B.maxZ - B.minZ) / h;
  boxes.forEach(([x0, x1, z0, z1], k) => {
    const i0 = Math.max(0, Math.floor((x0 - margin - B.minX) / sx)), i1 = Math.min(w - 1, Math.ceil((x1 + margin - B.minX) / sx));
    const j0 = Math.max(0, Math.floor((z0 - margin - B.minZ) / sz)), j1 = Math.min(h - 1, Math.ceil((z1 + margin - B.minZ) / sz));
    for (let j = j0; j <= j1; j++) {
      const z = B.minZ + (j + 0.5) * sz;
      for (let i = i0; i <= i1; i++) { const d = dist(B.minX + (i + 0.5) * sx, z, k), o = j * w + i; if (d < out[o]) out[o] = d; }
    }
  });
  return out;
}

/** The zones every recipe gets unless `defaults: false`: scree at the walls, damp ground and a wet edge at the water, litter round the tree feet, a worn verge and the path itself. */
function defaultZones(/** @type {Recipe} */ r) {
  const L = GROUNDS[r.ground], sandy = L.pattern === 'ripples';
  /** @type {Zone[]} */ const before = [];
  /** @type {Zone[]} */ const paths = [];
  if (r.walls) before.push({ near: 'wall', within: 2.8, ground: 'scree', amount: 0.85, wobble: 1.4 });
  if (r.water) before.push({ near: 'water', within: 2.6, ground: sandy ? 'dampSand' : 'moss', amount: 0.65, wobble: 1.2 }, { near: 'water', within: 0.8, ground: sandy ? 'dampSand' : 'shingle', amount: 0.9, wobble: 0.5 });
  if (r.trees?.length) before.push({ near: 'tree', within: 1.5, ground: 'litter', amount: 0.7, wobble: 0.6 });
  if (r.paths?.length) {
    if (L.verge) paths.push({ near: 'path', from: 0.2, within: 2.2, ground: L.verge, amount: 0.38, wobble: 0.9 });
    paths.push({ near: 'path', from: -0.25, within: 0.45, ground: L.path, amount: 0.92, wobble: 0.35 });
  }
  return { before, paths };
}

/**
 * Paints the recipe into RGBA bytes: w x h texels over the box, row 0 at minZ, column 0 at minX (the shader reads (xz - min) / size). Returns the bytes, the size and the milliseconds it took.
 * @param {Recipe} r
 */
export function paintBytes(r) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const B = r.box, seed = (r.seed ?? 1) | 0, long = Math.min(MAX_MAP, r.size ?? MAX_MAP);
  const spanX = B.maxX - B.minX, spanZ = B.maxZ - B.minZ;
  const w = spanX >= spanZ ? long : Math.max(8, Math.round((long * spanX) / spanZ)), h = spanZ >= spanX ? long : Math.max(8, Math.round((long * spanZ) / spanX));
  const sx = spanX / w, sz = spanZ / h, xOf = (/** @type {number} */ i) => B.minX + (i + 0.5) * sx, zOf = (/** @type {number} */ j) => B.minZ + (j + 0.5) * sz;
  const L = GROUNDS[r.ground];
  const base = (r.colours?.length ? r.colours.map((c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255]) : paletteOf(r.ground));
  while (base.length < 4) base.push(base[base.length - 1]);
  const big = field(B, 14, seed * 7 + 1), mid = field(B, 3.4, seed * 7 + 2), fine = field(B, 1.1, seed * 7 + 3), p1 = field(B, 7, seed * 7 + 4), p2 = field(B, 5, seed * 7 + 5);
  const patches = r.patches ?? 1;
  const { before, paths: pathZones } = r.defaults === false ? { before: [], paths: [] } : defaultZones(r);
  /** @type {Zone[]} */ const zones = [...before, ...(r.zones ?? []), ...pathZones];
  const margin = (/** @type {string} */ kind) => Math.max(1, ...zones.filter((z) => z.near === kind).map((z) => (z.within ?? 1) + (z.wobble ?? (z.within ?? 1) * 0.4) + 0.5)); // each raster reaches only as far as its own zones
  // the distance rasters and the coarse fields, made once
  const segs = (r.paths ?? []).flatMap((g) => g.segs.map((s) => ({ s, w: g.w })));
  const pathD = segs.length ? raster(w, h, B, segs.map(({ s, w: pw }) => [Math.min(s[0], s[2]) - pw, Math.max(s[0], s[2]) + pw, Math.min(s[1], s[3]) - pw, Math.max(s[1], s[3]) + pw]),
    (x, z, k) => segGap(segs[k].s, x, z) - segs[k].w / 2, margin('path')) : null;
  const trees = r.trees ?? [];
  const treeD = trees.length ? raster(w, h, B, trees.map((t) => [t.x - t.r, t.x + t.r, t.z - t.r, t.z + t.r]), (x, z, k) => Math.hypot(x - trees[k].x, z - trees[k].z) - trees[k].r, margin('tree')) : null;
  const waterD = r.water ? coarse(r.water, w, h, xOf, zOf) : null, wallD = r.walls ? coarse(r.walls, w, h, xOf, zOf) : null;
  const custom = zones.map((z) => (typeof z.near === 'function' ? coarse(z.near, w, h, xOf, zOf) : null));
  const lineD = zones.map((z) => { // a zone's own lines (a river, a slide run, a hedgerow): rasterised like the paths, over their own boxes only
    if (!Array.isArray(z.near)) return null;
    const ls = /** @type {readonly PathGroup[]} */ (z.near).flatMap((g) => g.segs.map((sg) => ({ s: sg, w: g.w })));
    const reach = (z.within ?? 1) + (z.wobble ?? (z.within ?? 1) * 0.4) + 0.5;
    return raster(w, h, B, ls.map(({ s: sg, w: lw }) => [Math.min(sg[0], sg[2]) - lw, Math.max(sg[0], sg[2]) + lw, Math.min(sg[1], sg[3]) - lw, Math.max(sg[1], sg[3]) + lw]), (x, z2, k) => segGap(ls[k].s, x, z2) - ls[k].w / 2, reach);
  });
  const height = r.heightAt ? coarse(r.heightAt, w, h, xOf, zOf, 2) : null;
  const relief = r.relief ?? 0, sun = r.sun ?? [-0.83, -0.55]; // (toward the walk's sun, render/rig.js SUN_POSITION)
  // every zone as one plain record of the same shape (a fast loop): its kind as a number, its numbers, its distance reader, its three colours
  const KIND = { path: 0, tree: 1, water: 2, wall: 3, noise: 5, slope: 6 };
  const ZN = zones.map((Z, k) => {
    const pal = Z.ground ? paletteOf(Z.ground) : Z.colour !== undefined ? [[(Z.colour >> 16) & 255, (Z.colour >> 8) & 255, Z.colour & 255]] : base;
    const within = Z.within ?? 1, fc = Z.facing ?? [1, 0];
    return {
      kind: typeof Z.near === 'function' ? 4 : Array.isArray(Z.near) ? 7 : KIND[/** @type {keyof typeof KIND} */ (Z.near)], within, lines: lineD[k], from: Z.from ?? 0, wob: (Z.wobble ?? within * 0.4) * 2, amount: Z.amount ?? 1, modeAmount: Z.modeAmount ?? 1, fx: fc[0], fz: fc[1],
      read: custom[k] ?? (Z.near === 'water' ? waterD : Z.near === 'wall' ? wallD : null), noise: Z.near === 'noise' ? field(B, Z.scale ?? 6, seed * 7 + 20 + k) : null,
      p0: pal[0], p1: pal[1] ?? pal[0], p2: pal[2] ?? pal[0], two: pal.length > 1 ? 1 : 0, three: pal.length > 2 ? 0.6 : 0,
      mode: Z.mode ?? (Z.ground ? GROUNDS[Z.ground].mode : L.mode),
    };
  });
  const data = new Uint8Array(w * h * 4), c = [0, 0, 0];
  for (let j = 0; j < h; j++) {
    const z = zOf(j);
    for (let i = 0; i < w; i++) {
      const x = xOf(i), o = j * w + i;
      const nB = big(x, z), nM = mid(x, z), nF = fine(x, z);
      // the base: two colours drifting by the large noise, then two kinds of patch
      const k1 = sst(0.3, 0.75, nB) * 0.9, k2 = sst(0.6, 0.8, p1(x, z)) * 0.85 * patches, k3 = sst(0.62, 0.84, p2(x, z)) * 0.75 * patches;
      for (let q = 0; q < 3; q++) { let v = base[0][q] + (base[1][q] - base[0][q]) * k1; v += (base[2][q] - v) * k2; v += (base[3][q] - v) * k3; c[q] = v; }
      let mode = L.mode, gx = 0, gz = 0;
      if (height) { gx = (height(i + 1, j) - height(i - 1, j)) / (2 * sx); gz = (height(i, j + 1) - height(i, j - 1)) / (2 * sz); }
      for (let k = 0; k < ZN.length; k++) {
        const Z = ZN[k], wob = Z.wob * (nM - 0.5);
        let wgt;
        if (Z.kind === 5) wgt = sst(Z.within, Z.within + 0.18, /** @type {(x: number, z: number) => number} */ (Z.noise)(x, z));
        else if (Z.kind === 6) wgt = sst(Z.from, Z.within, -(gx * Z.fx + gz * Z.fz) + wob * 0.05);
        else {
          const lim = Z.within + Z.wob * 0.5 + 0.01;
          if (Z.read && !Z.read.near(i, j, lim)) continue;
          const d = Z.kind === 0 ? (pathD ? pathD[o] : 99) : Z.kind === 7 ? /** @type {Float32Array} */ (Z.lines)[o] : Z.kind === 1 ? (treeD ? treeD[o] : 99) : Z.read ? Z.read(i, j) : 99;
          if (d > lim) continue;
          wgt = 1 - sst(Z.from, Z.within, d + wob);
        }
        if (wgt <= 0.002) continue;
        mode += (Z.mode - mode) * wgt * Z.modeAmount; // the texture follows the zone's reach in full (a packed floor is calm even where its colour is only half laid)
        wgt *= Z.amount;
        const a = Z.two * sst(0.25, 0.8, nM), b = Z.three * sst(0.62, 0.82, nF);
        for (let q = 0; q < 3; q++) { let v = Z.p0[q] + (Z.p1[q] - Z.p0[q]) * a; v += (Z.p2[q] - v) * b; c[q] += (v - c[q]) * wgt; }
      }
      // the light: on rolling ground a face turned to the sun is a little paler, a face turned away a little darker (whatever the lights do)
      let lit = 0.95 + 0.1 * nF;
      if (relief) lit *= 1 + relief * Math.max(-0.35, Math.min(0.35, -(gx * sun[0] + gz * sun[1]) * 1.2));
      const p = o * 4;
      data[p] = Math.min(255, Math.max(0, c[0] * lit)); data[p + 1] = Math.min(255, Math.max(0, c[1] * lit)); data[p + 2] = Math.min(255, Math.max(0, c[2] * lit));
      data[p + 3] = Math.round(255 * Math.min(1, Math.max(0, mode)));
    }
  }
  const ms = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
  return { w, h, data, ms };
}
