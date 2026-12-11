// THE OLD HOUSE'S ATLAS (moved out of houseparts.js, docs/file-splitting.md seam 2): one 512 px texture of 64 px cells,
// each a 48 px repeating pattern (or a picture) inside an 8 px gutter, painted in code; the material the house's parts share,
// and the uv of a spot in a cell. Pure pixel code. houseparts.js re-exports everything here, so its importers are unchanged.
import * as THREE from 'three';
import { hash01 } from './builder.js';
import { litMaterial } from '../render/materials.js';

const freeze = Object.freeze;
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// ---------------------------------------------------------------------------
// The atlas
// ---------------------------------------------------------------------------

export const ATLAS_PX = 512;
const CELL_PX = 64;
const COLS = ATLAS_PX / CELL_PX;
const GUTTER_PX = 8;
export const INNER_PX = 48; // a cell's pattern period

const CELL_ORDER = [
  'hall', 'library', 'parlour', 'kitchen',
  'bedroom', 'attic', 'cellar', 'brick',
  'oak', 'pine', 'stone', 'lightWood',
  'darkWood', 'rugRed', 'rugBlue', 'plaster',
  // the beauty pass: painted and panelled wainscots, pictures, curtains, a green rug, brass
  'wainSage', 'wainWood', 'wainRose', 'wainSky',
  'wainPine', 'art1', 'art2', 'art3',
  'art4', 'mirror', 'clockface', 'curtainRed',
  'curtainGreen', 'curtainBlue', 'gingham', 'rugGreen',
  'brass', 'flame',
  // round 2: kitchen wainscot tiles, cellar slate, attic boards
  'wainTile', 'slate', 'atticBoards',
  // the east wing: a wallpaper for each new room, a bathroom's checked floor
  'livingroom', 'solarium', 'kids', 'bath', 'bathFloor',
  // the secret wonder room: a paper of paw prints
  'wonder',
];
export const HOUSE_ATLAS_CELLS = freeze(Object.fromEntries(CELL_ORDER.map((k, i) => [k, i])));
const C = HOUSE_ATLAS_CELLS;

// Cells drawn once, not tiled (a rug is one picture): their gutter repeats the edge.
const PICTURE = new Set([C.rugRed, C.rugBlue, C.art1, C.art2, C.art3, C.art4, C.mirror, C.clockface, C.rugGreen]);

const hex = (/** @type {number} */ h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mul = (/** @type {number[]} */ c, /** @type {number} */ k) => [c[0] * k, c[1] * k, c[2] * k];
export const TAU = Math.PI * 2;
const wave = (/** @type {number} */ v, /** @type {number} */ period) => Math.sin((v / period) * TAU); // period divides 48
const wrapD = (/** @type {number} */ d) => { const m = ((d % INNER_PX) + INNER_PX) % INNER_PX; return m > INNER_PX / 2 ? m - INNER_PX : m; };
const near = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ cx, /** @type {number} */ cy) => Math.hypot(wrapD(x - cx), wrapD(y - cy));
const grain = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ salt, /** @type {number} */ amt) => 1 + (hash01(x, y, salt) - 0.5) * 2 * amt;

// Each pattern takes the pixel (x, y) of its 48 px period and gives [r, g, b].
/** @type {Record<string, (x: number, y: number) => number[]>} */
const PATTERNS = {
  // the hall: cream with broad sage stripes and a fine line between them
  hall(x, y) {
    const m = x % 24;
    let c = m < 7 ? hex(0xb7c4a4) : m === 12 ? hex(0xd4c9a8) : hex(0xece1c6);
    // a tiny rosebud with two leaves, half-dropped between the stripes
    const by = (y + (x >= 24 ? 24 : 0)) % 48;
    if (near(x % 24, by, 15.5, 24) < 1.6) c = hex(0xc9776f);
    else if (near(x % 24, by, 13, 27) < 1.1 || near(x % 24, by, 18, 27) < 1.1) c = hex(0x8aa27a);
    return mul(c, grain(x, y, 1, 0.025));
  },
  // the library: deep green with small gold diamonds
  library(x, y) {
    let c = hex(0x3f5f4a);
    const dA = Math.abs(wrapD(x - 12)) + Math.abs(wrapD(y - 12));
    const dB = Math.abs(wrapD(x - 36)) + Math.abs(wrapD(y - 36));
    if (Math.min(dA, dB) <= 3) c = hex(0xb9a067);
    else if (near(x, y, 36, 12) < 1.3 || near(x, y, 12, 36) < 1.3) c = hex(0x6f8a70);
    return mul(c, grain(x, y, 2, 0.03));
  },
  // the parlour: dusty rose with a paler trellis of waving vines and a bud between
  parlour(x, y) {
    let c = hex(0xb06d69);
    const sway = 5 * wave(y, 48);
    if (Math.abs(wrapD(x - 12 - sway)) < 1.1 || Math.abs(wrapD(x - 36 + sway)) < 1.1) c = hex(0xc98d84);
    else if (near(x, y, 24, 12) < 2.2 || near(x, y, 0, 36) < 2.2) c = hex(0xd29a8e);
    return mul(c, grain(x, y, 3, 0.03));
  },
  // the kitchen: cream and pale blue-green tiles with grout lines
  kitchen(x, y) {
    if (x % 12 === 0 || y % 12 === 0) return mul(hex(0xc8bfae), grain(x, y, 4, 0.02));
    const tx = Math.floor(x / 12);
    const ty = Math.floor(y / 12);
    const c = (tx + ty) % 2 ? hex(0xc9ddd8) : hex(0xeee8d6);
    return mul(c, grain(tx, ty, 41, 0.03) * grain(x, y, 4, 0.015));
  },
  // the bedroom: soft blue with cream sprigs
  bedroom(x, y) {
    let c = hex(0xaac0d3);
    for (const [cx, cy] of [[12, 12], [36, 36]]) {
      const d = near(x, y, cx, cy);
      if (d < 1) c = hex(0xd88c8a);
      else if (d < 2.6) c = hex(0xf0e8d8);
      else if (near(x, y, cx + 4, cy + 3) < 1.5) c = hex(0x8aa888);
    }
    return mul(c, grain(x, y, 5, 0.025));
  },
  // the attic: faded ochre with pinstripes and old soft stains
  attic(x, y) {
    const c = x % 8 === 0 ? hex(0xae9262) : hex(0xc6aa76);
    return mul(c, (1 + 0.07 * wave(x, 48) * wave(y, 24)) * grain(x, y, 6, 0.05));
  },
  // the cellar: whitewashed stone blocks
  cellar(x, y) {
    const row = Math.floor(y / 16);
    const bx = (x + (row % 2) * 12) % 24;
    if (bx === 0 || y % 16 === 0) return mul(hex(0xaaa496), grain(x, y, 7, 0.04));
    const id = Math.floor(((x + (row % 2) * 12) % 48) / 24);
    const moss = row % 3 === 2 && hash01(id, row, 72) > 0.5 ? [0.86, 0.96, 0.82] : [1, 1, 1];
    const c = mul(hex(0xd9d3c5), (0.88 + 0.2 * hash01(id, row, 73)) * grain(x, y, 7, 0.04));
    return [c[0] * moss[0], c[1] * moss[1], c[2] * moss[2]];
  },
  // outside brick: running bond, 4 bricks and 8 courses to the period
  brick(x, y) {
    const course = Math.floor(y / 6);
    const sx = x + (course % 2) * 6;
    if (sx % 12 === 0 || y % 6 === 0) return mul(hex(0xbcae9a), grain(x, y, 8, 0.05));
    const id = Math.floor((sx % 48) / 12);
    const k = 0.8 + 0.32 * hash01(id, course, 81);
    return mul(hex(0x9c4e3a), k * grain(x, y, 8, 0.05));
  },
  // oak boards, four to the period, their ends staggered
  oak(x, y) {
    const board = Math.floor(x / 12);
    if (x % 12 === 0 || y === (board * 17 + 5) % 48) return hex(0x5c3c22);
    const g = 1 + 0.07 * Math.sin((x % 12) * 1.7 + hash01(board, 0, 91) * 6 + 0.8 * wave(y, 48));
    return mul(hex(0xb27c48), (0.88 + 0.22 * hash01(board, 1, 92)) * g * grain(x, y, 9, 0.03));
  },
  // pine boards, wider and paler, with a soft knot in one
  pine(x, y) {
    const board = Math.floor(x / 16);
    if (x % 16 === 0) return hex(0x9a7848);
    if (y === (board * 23 + 9) % 48) return hex(0xa8865a);
    const g = 1 + 0.05 * Math.sin((x % 16) * 1.3 + hash01(board, 0, 93) * 6 + 0.7 * wave(y, 48));
    let k = (0.9 + 0.16 * hash01(board, 1, 94)) * g * grain(x, y, 10, 0.03);
    if (board === 1) {
      const e = (wrapD(x - 24) / 3.2) ** 2 + (wrapD(y - 30) / 2.2) ** 2;
      if (e < 1) k *= 0.8 + 0.2 * e;
    }
    return mul(hex(0xd4ac70), k);
  },
  // flagstones, four to the period
  stone(x, y) {
    if (x % 24 === 0 || y % 24 === 0) return mul(hex(0x7f786c), grain(x, y, 11, 0.04));
    const id = Math.floor(x / 24) + 2 * Math.floor(y / 24);
    const speck = hash01(x, y, 112) > 0.94 ? 0.82 : 1;
    return mul(hex(0xaba393), (0.86 + 0.24 * hash01(id, 0, 111)) * speck * grain(x, y, 11, 0.04));
  },
  lightWood(x, y) {
    return mul(hex(0xc99c66), (1 + 0.08 * Math.sin(x * 0.9 + 2 * wave(y, 48))) * grain(x, y, 12, 0.03));
  },
  darkWood(x, y) {
    return mul(hex(0x6b432a), (1 + 0.1 * Math.sin(x * 0.9 + 2 * wave(y, 48))) * grain(x, y, 13, 0.03));
  },
  // a red rug with a navy border and a medallion (one picture, not tiled)
  rugRed(x, y) {
    const d = Math.min(x, y, 47 - x, 47 - y);
    const m = Math.abs(x - 23.5) + Math.abs(y - 23.5);
    let c;
    if (d < 3) c = hex(0x2f3b5f);
    else if (d === 3) c = hex(0xe0cca0);
    else if (d < 6) c = (x + y) % 4 === 0 ? hex(0xe0cca0) : hex(0x6a2b29);
    else if (m < 3) c = hex(0xc9a151);
    else if (m < 6) c = hex(0xe0cca0);
    else if (m < 10) c = hex(0x2f3b5f);
    else c = hex(0x9b3b35);
    for (const [fx, fy] of [[11, 11], [36, 11], [11, 36], [36, 36]]) {
      if (near(x, y, fx, fy) < 1.4) c = hex(0xc9a151);
      else if (near(x, y, fx, fy) < 3.6 && (x + y) % 2 === 0 && d >= 6 && m >= 10) c = hex(0xd9857a);
    }
    return mul(c, grain(x, y, 14, 0.04));
  },
  // a blue runner with cream bands and a thin red line
  rugBlue(x, y) {
    const d = Math.min(x, 47 - x);
    let c;
    if (d < 3) c = hex(0xe3d7b9);
    else if (y % 12 < 2) c = hex(0xe3d7b9);
    else if (y % 12 === 6) c = hex(0xa84b41);
    else {
      c = hex(0x4b6189);
      if (Math.abs(x - 23.5) + Math.abs((y % 12) - 8.5) < 2.6 && y % 12 > 6) c = hex(0xd9a35a); // a gold diamond in each band
    }
    return mul(c, grain(x, y, 15, 0.04));
  },
  plaster(x, y) {
    return mul(hex(0xe9ddc7), (1 + 0.035 * wave(x, 48) * wave(y, 48)) * grain(x, y, 16, 0.03));
  },
};

// ---- the beauty pass: wainscot boards, little pictures, curtain folds, a rag rug ----
const bead = (/** @type {number} */ base, /** @type {number} */ salt) => (/** @type {number} */ x, /** @type {number} */ y) => {
  const m = x % 6;
  const k = m === 0 ? 0.7 : m === 1 ? 1.1 : 1;
  return mul(hex(base), k * grain(x, y, salt, 0.025));
};
const inTri = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c) => {
  const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
  const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d;
  const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d;
  return u >= 0 && v >= 0 && u + v <= 1;
};
const ell = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ rx, /** @type {number} */ ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
const lerpC = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const fold = (/** @type {number} */ base, /** @type {number} */ salt) => (/** @type {number} */ x, /** @type {number} */ y) => mul(hex(base), (0.8 + 0.24 * (0.5 + 0.5 * wave(x, 8))) * (y > 44 ? 0.8 : 1) * grain(x, y, salt, 0.02));
Object.assign(PATTERNS, /** @type {typeof PATTERNS} */ ({
  wainSage: bead(0x9fb08e, 21),
  wainWood: bead(0x5f3b25, 22),
  wainRose: bead(0xb98480, 23),
  wainSky: bead(0x93aec4, 24),
  wainPine: bead(0xc99d62, 25),
  // a landscape: pale sky, a low sun, two hills and a small red-roofed house
  art1(x, y) {
    let c = lerpC(hex(0xa4cbe2), hex(0xf2e2bc), clamp01(y / 30));
    if (near(x, y, 34, 13) < 5) c = hex(0xf6d878);
    const far = 27 + 3 * wave(x + 7, 48);
    const fore = 36 + 2 * wave(x * 2 + 5, 48);
    if (y > far) c = hex(0x86ae6a);
    if (y > fore) c = hex(0x4a7640);
    if (x > 11 && x < 18 && y > 27 && y < 33) c = hex(0xf0e4cc);
    if (inTri(x, y, [10, 27], [19, 27], [14.5, 22])) c = hex(0xa8503c);
    if (x > 13 && x < 16 && y > 28 && y < 32) c = hex(0xf2c75c); // a lit window
    if (x === 17 && y > 20 && y < 24) c = hex(0x7a4030); // the chimney
    if (near(x, y, 18, 18) < 2 || near(x, y, 20, 14) < 1.6 || near(x, y, 22, 10.5) < 1.3) c = lerpC(c, hex(0xffffff), 0.55); // smoke
    for (const [bx, by] of [[24, 8], [28, 6]]) if ((x === bx && y === by) || (y === by - 1 && (x === bx - 1 || x === bx + 1))) c = hex(0x3a3a48); // two small birds
    if (y > 36 && y < 45 && x % 5 === 0) c = hex(0xe8dcb4); // fence posts across the foreground
    return mul(c, grain(x, y, 26, 0.03));
  },
  // a ginger cat in a dark frame, ears pricked
  art2(x, y) {
    let c = lerpC(hex(0x23394a), hex(0x3e5a68), 1 - Math.hypot(x - 24, y - 24) / 34);
    if (ell(x, y, 24, 27, 13, 11) || inTri(x, y, [12, 24], [14, 11], [22, 17]) || inTri(x, y, [36, 24], [34, 11], [26, 17])) {
      c = hex(0xd89048);
      if ((x === 24 || x === 20 || x === 28) && y < 20) c = hex(0xa8602c);
      if (ell(x, y, 24, 32, 6, 4)) c = hex(0xf0e4d0);
      if (near(x, y, 18.5, 26) < 2.4) c = hex(0x9cc86a);
      if (near(x, y, 29.5, 26) < 2.4) c = hex(0x9cc86a);
      if (near(x, y, 18.5, 26) < 1 || near(x, y, 29.5, 26) < 1) c = hex(0x20201c);
      if (near(x, y, 24, 30) < 1.5) c = hex(0xd88a86);
      if (y >= 29 && y <= 32 && (Math.abs(x - 24) > 5 && Math.abs(x - 24) < 11) && (Math.abs(x - 24) + y) % 3 === 0) c = hex(0xf0e4d0); // whiskers
    }
    if (near(x, y, 7, 41) < 2.2 || near(x, y, 41, 41) < 2.2) c = hex(0xd89048); // a paw print in each lower corner
    return mul(c, grain(x, y, 27, 0.03));
  },
  // a blue vase of flowers on a table, warm wall behind
  art3(x, y) {
    let c = hex(0xe8d3a4);
    if (y > 35) c = hex(0x8a5a38);
    if (ell(x, y, 24, 29, 6, 8)) c = hex(0x3f5f8f);
    if (x > 22 && x < 26 && y < 22 && y > 14) c = hex(0x5c8a4c);
    for (const [cx, cy, col] of [[24, 13, 0xc4463c], [17, 18, 0xf0c050], [31, 18, 0xe0809a], [20, 10, 0xf0e4d0]]) if (near(x, y, cx, cy) < 3.6) c = hex(col);
    if (ell(x, y, 17, 24, 3.5, 1.6) || ell(x, y, 31, 24, 3.5, 1.6)) c = hex(0x5c8a4c);
    if (y > 35 && ((Math.floor(x / 4) + Math.floor(y / 3)) % 2 === 0)) c = hex(0xb8503f); // a red checked cloth
    if (inTri(x, y, [37, 14], [41, 9], [41, 19]) || inTri(x, y, [45, 14], [41, 9], [41, 19])) c = hex(0xf0a040); // a butterfly
    return mul(c, grain(x, y, 28, 0.03));
  },
  // a sailing boat on a calm sea at sunset
  art4(x, y) {
    let c = lerpC(hex(0xf0c8a8), hex(0xf6e6cc), clamp01(y / 28));
    if (y > 28) c = lerpC(hex(0x5a8aa4), hex(0x3a6a88), clamp01((y - 28) / 20)) ;
    if (y > 28 && (y + Math.floor(x / 6)) % 5 === 0) c = hex(0x8ab0c0);
    if (near(x, y, 36, 27) < 4 && y < 28) c = hex(0xf6c878);
    if (inTri(x, y, [22, 14], [22, 30], [33, 30])) c = hex(0xf2ead8);
    if (inTri(x, y, [20, 18], [20, 30], [13, 30])) c = hex(0xe4d4b4);
    if (y >= 30 && y <= 34 && x >= 13 && x <= 34 - (y - 30)) c = hex(0x5a3a28);
    if (y > 29 && x > 34 && x < 39 && (y + x) % 3 === 0) c = hex(0xf6d070); // the sun's glitter on the water
    if ((y === 8 && (x === 8 || x === 10)) || (y === 9 && x === 9) || (y === 12 && (x === 40 || x === 42)) || (y === 13 && x === 41)) c = hex(0x6a5a60); // two gulls
    if (x === 22 && y > 8 && y < 14) c = hex(0x5a3a28); // the mast's top
    if (inTri(x, y, [22, 8], [22, 12], [27, 11])) c = hex(0xc4463c); // a red pennant
    return mul(c, grain(x, y, 29, 0.03));
  },
  // a mirror: cool glass with two soft glints
  mirror(x, y) {
    let c = lerpC(hex(0xb9d0da), hex(0xe6f0f0), clamp01((x + y) / 90));
    const s = x + y;
    if ((s > 26 && s < 31) || (s > 36 && s < 38)) c = lerpC(c, hex(0xffffff), 0.6);
    return mul(c, grain(x, y, 30, 0.015));
  },
  // a clock face: cream, twelve ticks, ten past ten, in a dark case
  clockface(x, y) {
    const dx = x - 23.5;
    const dy = y - 23.5;
    const r = Math.hypot(dx, dy);
    if (r > 22) return hex(0x6b432a);
    if (r > 20) return hex(0xc9a14a);
    let c = hex(0xf2e8cc);
    const a = Math.atan2(dy, dx);
    if (r > 16 && Math.abs(((a / (TAU / 12)) % 1 + 1) % 1 - 0.5) > 0.44) c = hex(0x3a2a20);
    const hand = (/** @type {number} */ ang, /** @type {number} */ len) => {
      const t = dx * Math.cos(ang) + dy * Math.sin(ang);
      return t > 0 && t < len && Math.abs(-dx * Math.sin(ang) + dy * Math.cos(ang)) < 1.1;
    };
    if (hand(-Math.PI / 2 - 0.9, 10) || hand(-Math.PI / 2 + 0.5, 15) || r < 1.8) c = hex(0x2a1e18);
    return mul(c, grain(x, y, 31, 0.025));
  },
  curtainRed: fold(0xa8483f, 32),
  curtainGreen: fold(0x4f7a5a, 33),
  curtainBlue: fold(0x5f7fa8, 34),
  gingham(x, y) {
    const a = Math.floor(x / 6) % 2;
    const b = Math.floor(y / 6) % 2;
    const c = a && b ? hex(0xc05a50) : a || b ? hex(0xe8b4ac) : hex(0xf6f0e6);
    return mul(c, grain(x, y, 35, 0.02));
  },
  // a rag rug: concentric bands of green, cream, deep green and gold
  rugGreen(x, y) {
    const d = Math.min(x, y, 47 - x, 47 - y);
    const cols = [0xe8dcc0, 0x5f8f6a, 0xe8dcc0, 0x3f6f58, 0xc9a151, 0x3f6f58];
    return mul(hex(cols[Math.floor(d / 4) % cols.length]), grain(x, y, 36, 0.05));
  },
  // a band of deep teal subway tiles, white grout
  wainTile(x, y) {
    if (x % 12 === 0 || y % 6 === 0) return mul(hex(0xe4e8e0), grain(x, y, 39, 0.02));
    const row = Math.floor(y / 6);
    const k = 0.9 + 0.2 * hash01(Math.floor((x + (row % 2) * 6) / 12), row, 391);
    return mul(hex(0x4f8d8a), k * grain(x, y, 39, 0.02));
  },
  // dark slate flags with mossy joints, four to the period, no two alike
  slate(x, y) {
    const id = Math.floor(x / 24) + 2 * Math.floor(y / 24);
    if (x % 24 === 0 || y % 24 === 0) return mul(hex(hash01(id, 3, 401) > 0.5 ? 0x5f6a4c : 0x585248), grain(x, y, 40, 0.05));
    const stain = 0.8 + 0.25 * hash01(id, 0, 402) + 0.1 * wave(x + id * 7, 24) * wave(y, 48);
    return mul(hex(0x8d8f90), stain * (hash01(x, y, 403) > 0.95 ? 0.8 : 1) * grain(x, y, 40, 0.04));
  },
  // old wide attic boards, grey-brown, nail heads and a dark knot
  atticBoards(x, y) {
    const board = Math.floor(x / 24);
    if (x % 24 === 0) return hex(0x5c4a36);
    if (y === (board * 29 + 7) % 48) return hex(0x6e5a42);
    const nail = (x % 24 === 4 || x % 24 === 20) && y % 24 === 6;
    if (nail) return hex(0x3a3028);
    const k = (0.82 + 0.2 * hash01(board, 1, 411)) * (1 + 0.06 * Math.sin((x % 24) * 0.9 + hash01(board, 0, 412) * 6));
    return mul(hex(0xa38a68), k * grain(x, y, 41, 0.035));
  },
  // the living room: warm cream with olive vine stripes and small amber blossoms
  livingroom(x, y) {
    let c = hex(0xe4d6b0);
    const m = x % 24;
    if (m < 3 || m === 4) c = hex(0x8fa06a);
    else if (near(x, y, 12, 12) < 2.6 || near(x, y, 12, 36) < 2.6) c = hex(0xc08a4e);
    return mul(c, grain(x, y, 43, 0.03));
  },
  // the solarium: pale lime-washed plaster in faint horizontal boards
  solarium(x, y) {
    const c = y % 16 === 0 ? hex(0xd2cfb4) : hex(0xeeebd2);
    return mul(c, grain(x, y, 44, 0.025));
  },
  // the kids' room: sunny yellow with blue stars and a few pink dots
  kids(x, y) {
    let c = hex(0xf4dc8a);
    if (near(x, y, 12, 12) < 2.6 || near(x, y, 36, 36) < 2.6) c = hex(0x6fa6d4);
    else if (near(x, y, 36, 12) < 1.6 || near(x, y, 12, 36) < 1.6) c = hex(0xe89aa4);
    return mul(c, grain(x, y, 45, 0.03));
  },
  // the bathroom: white with thin pale-aqua stripes
  bath(x, y) {
    const c = x % 8 === 0 ? hex(0xb8d8d2) : hex(0xf0f6f2);
    return mul(c, grain(x, y, 46, 0.02));
  },
  // the bathroom floor: small teal and white checks, pale grout
  bathFloor(x, y) {
    if (x % 12 === 0 || y % 12 === 0) return mul(hex(0xd6dcd6), grain(x, y, 47, 0.02));
    const c = (Math.floor(x / 12) + Math.floor(y / 12)) % 2 ? hex(0xeef2ec) : hex(0x5f9d9a);
    return mul(c, grain(x, y, 47, 0.02));
  },
  // the wonder room: warm cream with small rose paw prints (a pad and four toes) in a half-drop
  wonder(x, y) {
    let c = hex(0xf0e4cc);
    for (const [cx, cy] of [[12, 12], [36, 36]]) {
      if (near(x, y, cx, cy + 2) < 3.2 || near(x, y, cx - 4.5, cy - 3) < 1.5 || near(x, y, cx - 1.5, cy - 5.5) < 1.5 || near(x, y, cx + 1.5, cy - 5.5) < 1.5 || near(x, y, cx + 4.5, cy - 3) < 1.5) c = hex(0xd9a08c);
    }
    return mul(c, grain(x, y, 48, 0.025));
  },
  brass(x, y) { return mul(hex(0xc9a14a), (1 + 0.1 * wave(x, 24)) * grain(x, y, 37, 0.03)); },
  flame(x, y) { return mul(hex(0xfff0b0), grain(x, y, 38, 0.02)); },
}));

// A plan may add cells after the house's own (the private edition's shingle and siding): `extra` is a list of
// { name, pattern(x, y) -> [r, g, b], picture? } and its cells follow the last of ours, in order.
export const HOUSE_ATLAS_COUNT = CELL_ORDER.length;

// The atlas, the same bytes every call.
export function createHouseAtlas(extra = /** @type {{ name: string, pattern: (x: number, y: number) => number[], picture?: boolean }[]} */ ([])) {
  const data = new Uint8Array(ATLAS_PX * ATLAS_PX * 4);
  [...CELL_ORDER, ...extra.map((e) => e.name)].forEach((name, cell) => {
    const added = cell >= HOUSE_ATLAS_COUNT ? extra[cell - HOUSE_ATLAS_COUNT] : null;
    const pattern = added ? added.pattern : PATTERNS[name];
    const ox = (cell % COLS) * CELL_PX;
    const oy = Math.floor(cell / COLS) * CELL_PX;
    const picture = added ? !!added.picture : PICTURE.has(cell);
    for (let py = 0; py < CELL_PX; py++) {
      for (let px = 0; px < CELL_PX; px++) {
        const x = picture ? Math.min(INNER_PX - 1, Math.max(0, px - GUTTER_PX)) : (px - GUTTER_PX + INNER_PX) % INNER_PX;
        const y = picture ? Math.min(INNER_PX - 1, Math.max(0, py - GUTTER_PX)) : (py - GUTTER_PX + INNER_PX) % INNER_PX;
        const rgb = pattern(x, y);
        const i = ((oy + py) * ATLAS_PX + ox + px) * 4;
        data[i] = Math.round(Math.min(255, Math.max(0, rgb[0])));
        data[i + 1] = Math.round(Math.min(255, Math.max(0, rgb[1])));
        data[i + 2] = Math.round(Math.min(255, Math.max(0, rgb[2])));
        data[i + 3] = 255;
      }
    }
  });
  const texture = new THREE.DataTexture(data, ATLAS_PX, ATLAS_PX, THREE.RGBAFormat);
  texture.name = 'houseAtlas';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

// The wing's far look (housewingfar.js) paints its rooms from the atlas's own pixels: one pixel of a cell
// at (x, y) in the cell's 48 px pattern, wrapped (or clamped, for a picture), written to `out`.
/** @param {THREE.DataTexture} atlas @param {number} cell @param {number} x @param {number} y @param {number[]} out */
export function atlasRgb(atlas, cell, x, y, out) {
  const picture = PICTURE.has(cell);
  const fix = (/** @type {number} */ v) => (picture ? Math.min(INNER_PX - 1, Math.max(0, Math.floor(v))) : ((Math.floor(v) % INNER_PX) + INNER_PX) % INNER_PX);
  const i = (((Math.floor(cell / COLS) * CELL_PX + GUTTER_PX + fix(y)) * ATLAS_PX) + (cell % COLS) * CELL_PX + GUTTER_PX + fix(x)) * 4;
  const d = /** @type {Uint8Array} */ (atlas.image.data);
  out[0] = d[i]; out[1] = d[i + 1]; out[2] = d[i + 2];
  return out;
}
export const ATLAS_PATTERN_PX = INNER_PX;

/** @param {THREE.Texture} atlas */
export function houseMaterial(atlas) {
  return litMaterial(0xffffff, { map: atlas });
}

// (fu, fv) in [0, 1] over a cell's middle 48 px -> atlas uv.
/** @param {number} cell @param {number} fu @param {number} fv */
export function cellUV(cell, fu, fv) {
  const col = cell % COLS;
  const row = Math.floor(cell / COLS);
  return [
    (col * CELL_PX + GUTTER_PX + clamp01(fu) * INNER_PX) / ATLAS_PX,
    (row * CELL_PX + GUTTER_PX + clamp01(fv) * INNER_PX) / ATLAS_PX,
  ];
}
