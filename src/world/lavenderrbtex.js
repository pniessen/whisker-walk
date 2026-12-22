// Lavender Valley beauty pass (rock and bark): the two small painted maps, made from numbers (no canvas, no random number), tiling, and kept near white so the vertex colours decide the hue.
//   stone: 128 x 128, three courses of dry stone (rows 43, 43, 42 px: one tile is 2.4 m wide and one riser tall, 1.3 m), stones of different lengths with the joints staggered, dark joints, a lit top lip and a shaded
//          foot on each stone, pale lichen blooms, hairline cracks. Row 0 (the bottom) is the foot of the wall.
//   grain: 64 x 128, eight ribs of 8 px with a dark gap between them that breaks and restarts, and a pale lip every 32 px: it is bark's fissures on a trunk and the ribs and overlaps of roof tiles on a roof.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

/** @param {Uint8Array} d @param {number} W @param {number} H */
function finish(d, W, H) {
  const tex = new THREE.DataTexture(d, W, H, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export const STONE_ROWS = Object.freeze([0, 43, 86, 128]);
const STONES_IN_ROW = [3, 2, 3]; // long and short stones alternate up the wall, so the joints stagger

/** Where each row's stones begin (px, round the 128 px circle): sorted, from a seed. */
export function stoneCuts() {
  return STONES_IN_ROW.map((n, r) => {
    const start = Math.floor(hash01(r, 1, 701) * 128);
    return Array.from({ length: n }, (_, i) => (start + Math.round((i / n) * 128 + (hash01(r, i, 702) - 0.5) * 16) + 128) % 128).sort((a, b) => a - b);
  });
}

/** A course line's height at column x: the base row line moved up or down a few px in runs of 16 (stones of different heights); the tile's own top and bottom stay straight so it tiles. */
const jit = (/** @type {number} */ k, /** @type {number} */ x) => (k === 0 || k === 3 ? 0 : Math.round((hash01(k, x >> 4, 716) - 0.5) * 7));
/** Smooth value noise on the texture's pixels, repeating every `period` lattice cells across (so the tile has no seam). */
function vn(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ salt, /** @type {number} */ period) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), h = (/** @type {number} */ a, /** @type {number} */ b) => hash01((((ix + a) % period) + period) % period, iy + b, salt);
  return (h(0, 0) * (1 - sx) + h(1, 0) * sx) * (1 - sy) + (h(0, 1) * (1 - sx) + h(1, 1) * sx) * sy;
}

/** @type {THREE.DataTexture | null} */ let stone = null;
export function stoneTexture() {
  if (stone) return stone;
  const W = 128, H = 128, d = new Uint8Array(W * H * 4), cuts = stoneCuts();
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const lo = [0, 43 + jit(1, x), 86 + jit(2, x), 128], row = y < lo[1] ? 0 : y < lo[2] ? 1 : 2, y0 = lo[row], y1 = lo[row + 1], c = cuts[row];
      let idx = c.length - 1; // the stone this pixel is in: the last cut at or before x (wrapping)
      for (let k = 0; k < c.length; k++) if (c[k] <= x) idx = k;
      const left = (x - c[idx] + W) % W, right = (c[(idx + 1) % c.length] - x + W - 1) % W || W, bot = y - y0, top = y1 - 1 - y;
      const edge = Math.min(left, right, bot, top);
      const tone = hash01(row * 7 + idx, idx, 710); // each stone its own tone, from pale limestone to a dark, stained one
      let v = 0.68 + 0.3 * tone + 0.16 * (vn(x * 0.5, y * 0.5, 711, 64) - 0.5) + 0.09 * (hash01(x, y, 717) - 0.5); // and a rough, pitted face
      let r = 1, g = 1, b = 1;
      v += 0.1 * (top < 6 ? 1 - top / 6 : 0) - 0.14 * (bot < 8 ? 1 - bot / 8 : 0) - 0.08 * (left < 5 ? 1 - left / 5 : 0) + 0.05 * (right < 5 ? 1 - right / 5 : 0); // each stone is a little pillow: lit above, shaded below
      const bloom = vn(x * 0.15625, y * 0.2 + row * 9, 713, 20); // pale lichen: grey-green blooms on some stones, a rusty orange one on a few
      if (bloom > 0.74 && hash01(row * 7 + idx, 1, 703) < 0.5) { const q = Math.min(1, (bloom - 0.74) * 4); const warm = hash01(row * 7 + idx, 2, 707) < 0.12; r = 1 - 0.1 * q; g = 1 - (warm ? 0.12 : 0) * q; b = 1 - (warm ? 0.3 : 0.22) * q; v = v * (1 - 0.7 * q) + 0.9 * 0.7 * q; }
      if (edge < 2) v = 0.24 + 0.08 * hash01(x, y, 712); // the joint: a dark recess
      else if (edge < 4) v *= 0.74 + 0.07 * edge; // a rounded edge
      const crack = hash01(row * 7 + idx, 3, 714) < 0.4 && Math.abs(((x - c[idx] + W) % W) * 0.42 - (y - y0) * 0.9 - hash01(row, idx, 715) * 20) < 0.7 && edge > 3; // a hairline crack in some stones
      if (crack) v *= 0.5;
      v = Math.min(1, Math.max(0.15, v));
      const i4 = (y * W + x) * 4;
      d[i4] = Math.round(255 * v * r); d[i4 + 1] = Math.round(255 * v * g); d[i4 + 2] = Math.round(255 * v * b); d[i4 + 3] = 255;
    }
  }
  return (stone = finish(d, W, H));
}

/** @type {THREE.DataTexture | null} */ let grain = null;
export function grainTexture() {
  if (grain) return grain;
  const W = 64, H = 128, d = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const col = x >> 3, within = x & 7, seg = ((y + Math.floor(hash01(col, 1, 721) * 20)) >> 5) & 3, yIn = (y + Math.floor(hash01(col, 1, 721) * 20)) & 31;
    const live = hash01(col, seg, 722) > 0.18; // the gap between two ribs runs here for this length, then stops
    const wob = Math.round((hash01(col, y >> 3, 723) - 0.5) * 1.2);
    const gap = live && Math.abs(within - 0 - wob) <= (hash01(col, seg, 724) > 0.55 ? 1 : 0) || (within === 7 && live && hash01(col, seg, 725) > 0.5);
    const round = Math.sin(((within + 0.5) / 8) * Math.PI); // a rounded rib: lit in the middle
    let v = 0.6 + 0.34 * round + 0.2 * (hash01(col, seg, 726) - 0.5) + 0.1 * (hash01(x, y, 727) - 0.5);
    if (yIn < 3) v *= 0.55 + 0.15 * yIn; // the overlap: a shadow under the lip of the next tile or plate
    else if (yIn > 28) v += 0.06; // and the pale lip itself
    if (gap) v = 0.22 + 0.08 * hash01(x, y, 728);
    v = Math.min(1, Math.max(0.15, v));
    const i = (y * W + x) * 4;
    d[i] = Math.round(255 * v); d[i + 1] = Math.round(255 * v * 0.96); d[i + 2] = Math.round(255 * v * 0.9); d[i + 3] = 255;
  }
  return (grain = finish(d, W, H));
}
