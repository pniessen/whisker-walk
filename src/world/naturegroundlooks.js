// NATURE KIT, GROUND: THE LOOKS. What each kind of ground is made of: its palette (sRGB bytes), how much fine texture it shows (its `mode`), and the small repeating tile that carries its
// look at the cat's feet. The tile is RGBA bytes, periodic in both directions (no seam):
//   R  the ground's own pattern at mid scale: wind ripples in sand (Rock Canyon's soil, src/world/canyonsoil.js on its branch), turf clumps, clods and cracks, leaf litter, snow scallops, slab joints;
//   G  bedded stones and pebbles, lit from one side with dark gaps (Fjord Harbour's shingle, src/world/fjordgroundtex.js on its branch), shown where a zone's mode is "stony";
//   B  the fine grain (blades, grit, sparkle), read at two scales by the shader and faded out with distance, so it never shimmers far off;
//   A  a warm/cool shift that rides with R (yellow-green and blue-green turf, warm and cool grains).
// Every channel is centred on 0.5 so the shader's (v - 0.5) modulation averages to nothing in the mipmaps. Pure: no THREE, no clock, no random number (an integer hash of the texel and a salt).

/** @typedef {'turf' | 'meadow' | 'sand' | 'redEarth' | 'packedEarth' | 'litter' | 'snow' | 'shingle' | 'slabs' | 'scree' | 'moss' | 'mud' | 'straw' | 'dampSand' | 'packedSnow'} GroundName */
/** @typedef {'clumps' | 'ripples' | 'clods' | 'litter' | 'drifts' | 'pebbles' | 'slabs'} PatternName */
/** @typedef {'blades' | 'grit' | 'needles' | 'sparkle'} GrainName */
/** @typedef {{ colours: readonly number[], mode: number, warmth: number, pattern: PatternName, grain: GrainName, tile: number, stone: number, contrast: number, path: GroundName, verge: GroundName | null, suits: string }} GroundLook */

const f = Object.freeze;
/**
 * The kinds of ground. `colours`: the main colour, a second it drifts into, then two patch colours (all by seeded noise). `mode`: 0 calm (a path), 0.5 the ground's own pattern in full, 1 stones.
 * `tile`: metres one pattern tile covers. `stone`: pebbles across a tile (more is smaller). `contrast`: how loud the pattern is (0..1). `warmth`: how far the tile's warm/cool channel shifts the colour. `path` and `verge`: what a path through it, and the strip beside it, are made of.
 * @type {Readonly<Record<GroundName, GroundLook>>}
 */
export const GROUNDS = f({
  turf: f({ colours: f([0x6c9a50, 0x517e44, 0x9c9d5c, 0x7ea856]), mode: 0.5, warmth: 0.22, pattern: 'clumps', grain: 'blades', tile: 1.6, stone: 14, contrast: 0.36, path: 'packedEarth', verge: 'straw', suits: 'lawns, village greens, coastal turf' }),
  meadow: f({ colours: f([0x7fa35e, 0x6a904c, 0x93ad5c, 0x8fb264]), mode: 0.5, warmth: 0.22, pattern: 'clumps', grain: 'blades', tile: 2.2, stone: 14, contrast: 0.32, path: 'packedEarth', verge: 'straw', suits: 'hay and alpine meadows, pasture, parkland' }),
  sand: f({ colours: f([0xdfb77a, 0xe9c88e, 0xcda06a, 0xf0d6a2]), mode: 0.5, warmth: 0.12, pattern: 'ripples', grain: 'grit', tile: 3, stone: 16, contrast: 0.42, path: 'packedEarth', verge: null, suits: 'desert dunes, beaches above the tide, wadis' }),
  redEarth: f({ colours: f([0xa65a3c, 0xb86c46, 0x8f4b33, 0xc08058]), mode: 0.5, warmth: 0.14, pattern: 'clods', grain: 'grit', tile: 2.4, stone: 18, contrast: 0.4, path: 'packedEarth', verge: null, suits: 'outback, savanna tracks, canyon floors, terracotta country' }),
  packedEarth: f({ colours: f([0x9a8062, 0x8b7256, 0xa58d6e, 0x8e7a60]), mode: 0.14, warmth: 0.12, pattern: 'clods', grain: 'grit', tile: 2.4, stone: 22, contrast: 0.3, path: 'packedEarth', verge: null, suits: 'footpaths, farmyards, trodden yards' }),
  litter: f({ colours: f([0x6b5238, 0x5b4630, 0x8a6a3a, 0x4f4a2c]), mode: 0.5, warmth: 0.55, pattern: 'litter', grain: 'needles', tile: 1.8, stone: 16, contrast: 0.5, path: 'packedEarth', verge: null, suits: 'beech and oak woods, pine needles, tree feet' }),
  snow: f({ colours: f([0xeef2f6, 0xdfe8f2, 0xf8fafc, 0xe6ecf4]), mode: 0.5, warmth: 0.3, pattern: 'drifts', grain: 'sparkle', tile: 3.2, stone: 12, contrast: 0.34, path: 'packedSnow', verge: null, suits: 'snowfields, winter villages, high passes' }),
  shingle: f({ colours: f([0x8d9096, 0x9a948a, 0x777c86, 0xa39a8e]), mode: 1, warmth: 0.3, pattern: 'pebbles', grain: 'grit', tile: 1.4, stone: 9, contrast: 0.5, path: 'packedEarth', verge: null, suits: 'stony shores, river bars, fjord beaches' }),
  slabs: f({ colours: f([0xb8ab96, 0xa89c88, 0xc4b8a2, 0x9e9384]), mode: 0.5, warmth: 0.18, pattern: 'slabs', grain: 'grit', tile: 2.4, stone: 20, contrast: 0.55, path: 'slabs', verge: null, suits: 'paved squares, temple courts, quays (edge-to-edge flagstones)' }),
  // zone-only grounds (they paint a strip or a patch inside another ground)
  scree: f({ colours: f([0x8a857a, 0x6f6b63, 0x9a9488, 0x7b766c]), mode: 1, warmth: 0.25, pattern: 'pebbles', grain: 'grit', tile: 1.6, stone: 7, contrast: 0.5, path: 'packedEarth', verge: null, suits: 'the foot of cliffs and walls' }),
  moss: f({ colours: f([0x4f7a44, 0x456b3c, 0x5e8a4a, 0x3f6238]), mode: 0.45, warmth: 0.2, pattern: 'clumps', grain: 'blades', tile: 1.2, stone: 14, contrast: 0.4, path: 'packedEarth', verge: null, suits: 'damp shade, stream banks, tree feet' }),
  mud: f({ colours: f([0x5e4c3a, 0x4e4032, 0x6a5844, 0x564636]), mode: 0.22, warmth: 0.1, pattern: 'clods', grain: 'grit', tile: 2, stone: 18, contrast: 0.25, path: 'packedEarth', verge: null, suits: 'wet edges, ponds, farm gates' }),
  straw: f({ colours: f([0x9c9d5c, 0xa8a464, 0x8f9454, 0xb2a46a]), mode: 0.42, warmth: 0.2, pattern: 'clumps', grain: 'blades', tile: 1.6, stone: 14, contrast: 0.4, path: 'packedEarth', verge: null, suits: 'the dry, trodden verge beside a path' }),
  packedSnow: f({ colours: f([0xbfc5cc, 0xb2b9c2, 0xcbd0d6, 0xa9aeb2]), mode: 0.16, warmth: 0.2, pattern: 'drifts', grain: 'sparkle', tile: 2, stone: 12, contrast: 0.2, path: 'packedSnow', verge: null, suits: 'trodden snow on a path' }),
  dampSand: f({ colours: f([0xa8885a, 0x9c7c50, 0xb39468, 0x94744c]), mode: 0.3, warmth: 0.1, pattern: 'ripples', grain: 'grit', tile: 3, stone: 16, contrast: 0.3, path: 'packedEarth', verge: null, suits: 'sand at a pool or the tide line' }),
});

/** An integer hash of a lattice point and a salt, 0..1 (Fjord Harbour's, fjordgroundtex.js). */
export function ih(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ s) {
  let h = (Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** Smoothstep from a to b (either order). */
export const sst = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Value noise that tiles over `n` lattice cells (u, v in 0..1): Rock Canyon's tileNoise, on the integer hash. */
function tn(/** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ n, /** @type {number} */ salt) {
  const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, a = fx * fx * (3 - 2 * fx), b = fy * fy * (3 - 2 * fy);
  const i0 = ((i % n) + n) % n, j0 = ((j % n) + n) % n, i1 = (i0 + 1) % n, j1 = (j0 + 1) % n;
  const p00 = ih(i0, j0, salt), p10 = ih(i1, j0, salt), p01 = ih(i0, j1, salt), p11 = ih(i1, j1, salt);
  return p00 + (p10 - p00) * a + (p01 - p00) * b + (p00 - p10 - p01 + p11) * a * b;
}

/** Periodic cells of jittered points: the distance to the nearest and second nearest point (in cell units) and the nearest one's hash. Pebbles, clods and cracks. */
function cells(/** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ n, /** @type {number} */ salt, /** @type {number[]} */ out) {
  const gx = u * n, gy = v * n, cx = Math.floor(gx), cy = Math.floor(gy);
  let d1 = 9, d2 = 9, hb = 0;
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
    const px = cx + a, py = cy + b, wx = ((px % n) + n) % n, wy = ((py % n) + n) % n, h = ih(wx, wy, salt);
    const qx = px + 0.15 + 0.7 * ih(wx, wy, salt + 1), qy = py + 0.15 + 0.7 * ih(wx, wy, salt + 2);
    const d = Math.hypot(gx - qx, gy - qy);
    if (d < d1) { d2 = d1; d1 = d; hb = h; } else if (d < d2) d2 = d;
  }
  out[0] = d1; out[1] = d2; out[2] = hb;
  return out;
}
const _c = [0, 0, 0];

/** Stones bedded in the ground: an oval stone per cell (its own size, turn and tone), domed and lit from the top left, its rim darkening into a gritty gap (Fjord Harbour's pebble field). 0..1. */
function pebbleTone(/** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ n, /** @type {number} */ salt) {
  const gx = u * n, gy = v * n, cx = Math.floor(gx), cy = Math.floor(gy);
  let best = 9, bh = 0, nx = 0, ny = 0;
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
    const wx = (((cx + a) % n) + n) % n, wy = (((cy + b) % n) + n) % n, h = ih(wx, wy, salt);
    const qx = cx + a + 0.2 + 0.6 * ih(wx, wy, salt + 1), qy = cy + b + 0.2 + 0.6 * ih(wx, wy, salt + 2);
    const ang = h * 6.283, ca = Math.cos(ang), sa = Math.sin(ang), r = 0.26 + 0.4 * ih(wx, wy, salt + 3) ** 1.5, asp = 0.62 + 0.38 * ih(wx, wy, salt + 4);
    const dx = gx - qx, dy = gy - qy, lx = (dx * ca + dy * sa) / r, ly = (-dx * sa + dy * ca) / (r * asp), d = Math.hypot(lx, ly);
    if (d < best) { best = d; bh = h; nx = dx / r; ny = dy / r; }
  }
  const stone = 1 - sst(0.82, 1.0, best), dome = Math.sqrt(Math.max(0, 1 - Math.min(1, best) ** 2));
  const lit = 0.5 + 0.42 * (((bh * 7.31) % 1) - 0.5) + 0.12 * dome - 0.16 * (nx + ny) * 0.7; // top left lit, bottom right in shade
  const gap = 0.24 + 0.12 * ih(Math.floor(gx * 9), Math.floor(gy * 9), salt + 5); // grit between
  return clamp01(gap + (lit - gap) * stone);
}

/** The ground's own pattern (R) and its warm/cool shift (A) at (u, v) of the tile. */
function pattern(/** @type {PatternName} */ kind, /** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ stones, /** @type {number[]} */ out) {
  let r = 0.5, a = 0.5;
  if (kind === 'ripples') { // wind ripples, bent by noise, a soft crest and a narrow trough (Rock Canyon), on a slow swell
    const bend = tn(u, v, 3, 5) * 0.55 + tn(u, v, 7, 6) * 0.14;
    const rip = 0.5 + 0.5 * Math.sin(Math.PI * 2 * (7 * u + 1 * v + bend));
    const crest = 1 - Math.abs(2 * rip - 1) ** 1.6;
    r = 0.5 + 0.5 * (crest - 0.6) + 0.18 * (tn(u, v, 5, 7) - 0.5);
    a = 0.5 + 0.35 * (crest - 0.6);
  } else if (kind === 'clumps') { // turf: tussocks and the darker hollows between, two sizes
    const big = tn(u, v, 6, 11), mid = tn(u, v, 14, 12), small = tn(u, v, 30, 13);
    r = 0.5 + 0.3 * (big - 0.5) + 0.4 * (mid - 0.5) + 0.4 * (small - 0.5);
    a = 0.5 + 0.8 * (tn(u, v, 4, 14) - 0.5);
  } else if (kind === 'clods') { // earth: clods with fine cracks between them, a little stone
    cells(u, v, 9, 21, _c);
    const crack = sst(0.0, 0.09, _c[1] - _c[0]);
    r = 0.5 + 0.22 * (_c[2] - 0.5) + 0.2 * (tn(u, v, 12, 22) - 0.5) - 0.32 * (1 - crack);
    a = 0.5 + 0.5 * (tn(u, v, 5, 23) - 0.5);
  } else if (kind === 'litter') { // dark humus under the leaves (the leaves are stamped on after, patternBytes)
    r = 0.36 + 0.14 * (tn(u, v, 10, 34) - 0.5) + 0.1 * (tn(u, v, 24, 35) - 0.5);
    a = 0.5 + 0.3 * (tn(u, v, 6, 36) - 0.5);
  } else if (kind === 'drifts') { // snow: soft wind scallops and the faint blue of their hollows
    const s = tn(u, v, 4, 41) * 0.6 + tn(u, v, 9, 42) * 0.4;
    const scal = 0.5 + 0.5 * Math.sin(Math.PI * 2 * (3 * u + 2 * v + s * 1.2));
    r = 0.5 + 0.35 * (scal - 0.5) + 0.25 * (s - 0.5);
    a = 0.5 - 0.4 * (0.5 - scal);
  } else if (kind === 'pebbles') {
    r = pebbleTone(u, v, stones, 51);
    a = 0.5 + 0.6 * (ih(Math.floor(u * stones), Math.floor(v * stones), 52) - 0.5);
  } else if (kind === 'slabs') { // flagstones edge to edge: three courses a tile, each cut in two or three, staggered; thin dark joints, a lighter arris
    const row = Math.floor(v * 3), cut = [2, 3, 2][row], off = [0, 0.33, 0.6][row];
    const su = ((u + off) % 1) * cut, col = Math.floor(su), fu = su - col, fv = v * 3 - row;
    const jw = 0.022 * cut, jh = 0.026 * 3 / 3;
    const joint = Math.min(sst(0, jw, fu), sst(0, jw, 1 - fu), sst(0, jh * 1.2, fv), sst(0, jh * 1.2, 1 - fv));
    const edgeLit = sst(jh * 3, jh, 1 - fv) * 0.08; // the slab's near arris catches the light
    const tone = ih(col + row * 7, row, 61);
    r = 0.4 + (0.12 + 0.2 * tone + 0.1 * (tn(u, v, 10, 62) - 0.5) + edgeLit) * joint + 0.08 * joint;
    a = 0.5 + 0.5 * (ih(col, row, 63) - 0.5);
  }
  out[0] = clamp01(r); out[1] = clamp01(a);
  return out;
}

/** The fine grain (B) at texel (x, y) of an n-texel tile: multi-octave value noise with single bright and dark specks (Fjord Harbour's detail tile), shaped per kind. */
function grainAt(/** @type {GrainName} */ kind, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ n) {
  const u = x / n, v = y / n;
  let g = 0.5 + 0.42 * (0.4 * (tn(u, v, n / 2, 71) - 0.5) + 0.35 * (tn(u, v, n / 4, 72) - 0.5) + 0.3 * (tn(u, v, n / 8, 73) - 0.5) + 0.25 * (tn(u, v, n / 32, 74) - 0.5)) * 2;
  const speck = ih(x, y, 75);
  if (kind === 'blades') { // the shade between the blades (the blades are stamped on after, patternBytes)
    g = 0.5 + (g - 0.5) * 0.8;
  } else if (kind === 'grit') {
    if (speck > 0.965) g += 0.25; else if (speck < 0.05) g -= 0.28;
  } else if (kind === 'needles') {
    if (speck < 0.07) g -= 0.25;
  } else { // sparkle: snow is quiet, a few bright grains
    g = 0.5 + (g - 0.5) * 0.45;
    if (speck > 0.985) g += 0.2;
  }
  return clamp01(g);
}

/**
 * Stamps `count` short strokes into a periodic n x n channel (and, with `warm`, a second): blades of grass, pine needles, fallen leaves. Each stroke has its own place, turn, length and width
 * (in texels, from the seeded ranges) and its own value; the stroke's edge is soft. Strokes are laid in order, so later ones lie over earlier ones.
 * @param {Float32Array} ch @param {Float32Array | null} warm @param {number} n @param {number} count @param {number} salt @param {{ len: number[], wid: number[], val: number[], oval?: boolean }} o
 */
function stamp(ch, warm, n, count, salt, o) {
  for (let k = 0; k < count; k++) {
    const cx = ih(k, 1, salt) * n, cy = ih(k, 2, salt) * n, ang = ih(k, 3, salt) * Math.PI, len = o.len[0] + (o.len[1] - o.len[0]) * ih(k, 4, salt);
    const wid = o.wid[0] + (o.wid[1] - o.wid[0]) * ih(k, 5, salt), val = o.val[0] + (o.val[1] - o.val[0]) * ih(k, 6, salt), hue = 0.45 + 0.55 * ih(k, 7, salt); // leaves run from neutral brown to gold and rust
    const dx = Math.cos(ang), dy = Math.sin(ang), reach = Math.ceil(len / 2 + wid + 1);
    for (let y = Math.floor(cy - reach); y <= cy + reach; y++) for (let x = Math.floor(cx - reach); x <= cx + reach; x++) {
      const px = x + 0.5 - cx, py = y + 0.5 - cy, along = px * dx + py * dy, across = -px * dy + py * dx;
      const t = Math.abs(along) / (len / 2);
      if (t > 1) continue;
      const w = o.oval ? wid * Math.sqrt(1 - t * t) : wid * (1 - 0.6 * t); // a leaf is an oval; a blade tapers to its tip
      const cover = 1 - sst(w * 0.55, w, Math.abs(across));
      if (cover <= 0) continue;
      const i = (((y % n) + n) % n) * n + (((x % n) + n) % n);
      ch[i] += (val * (o.oval ? 1 - 0.18 * (Math.abs(across) / w) : 1) - ch[i]) * cover;
      if (warm) warm[i] += (hue - warm[i]) * cover;
    }
  }
}

/** Shifts a channel so its mean is 0.5 (the shader modulates by v - 0.5, so the grain fading out with distance never brightens or darkens the ground). */
function centre(/** @type {Float32Array} */ ch) {
  let m = 0;
  for (let i = 0; i < ch.length; i++) m += ch[i];
  m = 0.5 - m / ch.length;
  for (let i = 0; i < ch.length; i++) ch[i] = clamp01(ch[i] + m);
}

/** The repeating tile of a ground as RGBA bytes (n x n), periodic. Same bytes every call. */
export function patternBytes(/** @type {GroundName} */ name, n = 256) {
  const L = GROUNDS[name], data = new Uint8Array(n * n * 4), o2 = [0, 0], N = n * n;
  const R = new Float32Array(N), G = new Float32Array(N), Bc = new Float32Array(N), A = new Float32Array(N);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = (x + 0.5) / n, v = (y + 0.5) / n, i = y * n + x;
    pattern(L.pattern, u, v, L.stone, o2);
    R[i] = o2[0]; A[i] = o2[1];
    G[i] = pebbleTone(u, v, L.stone, 81);
    Bc[i] = grainAt(L.grain, x, y, n);
  }
  if (L.pattern === 'litter') stamp(R, A, n, 900, 401, { len: [8, 18], wid: [3, 6], val: [0.4, 0.9], oval: true }); // leaves, 6 to 13 cm on a 1.8 m tile
  if (L.grain === 'blades') { for (let i = 0; i < N; i++) Bc[i] = 0.3 + (Bc[i] - 0.5) * 0.5; stamp(Bc, null, n, 2600, 402, { len: [9, 24], wid: [0.9, 1.8], val: [0.48, 0.95] }); } // blades on dark gaps
  if (L.grain === 'needles') stamp(Bc, null, n, 900, 403, { len: [8, 16], wid: [0.6, 1.1], val: [0.2, 0.8] });
  for (const ch of [R, G, Bc]) centre(ch); // (A is a hue, not a brightness: it does not fade with distance, so it keeps its own balance)
  for (let i = 0; i < N; i++) { const o = i * 4; data[o] = Math.round(255 * R[i]); data[o + 1] = Math.round(255 * G[i]); data[o + 2] = Math.round(255 * Bc[i]); data[o + 3] = Math.round(255 * A[i]); }
  return { n, data };
}

/** A ground's palette as [r, g, b] bytes. */
export function paletteOf(/** @type {GroundName} */ name) {
  return GROUNDS[name].colours.map((h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255]);
}
