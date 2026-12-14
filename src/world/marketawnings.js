// MKT-3: the Market's six bold awnings (atlas cells 44-49) each have a pattern of their own, in the stall's
// colour on cream. A pattern gives, for a pixel (x, y; y up, 0..31 in the cell): 0 cream, 1 the stall's colour,
// 2 a darker stitch or outline of it, 3 a faded tint of it. Pure tables, no canvas, no Math.random.
const dot = (/** @type {number} */ x, /** @type {number} */ y) => (x - 4) ** 2 + (y - 4) ** 2 <= 2.56;
export const AWNING_PATTERNS = Object.freeze([
  (/** @type {number} */ x) => (x % 16 < 8 || x % 16 === 11 || x % 16 === 12 ? 1 : 0), // a wide stripe and a thin one
  (/** @type {number} */ x, /** @type {number} */ y) => (Math.floor(x / 4) + Math.floor(y / 4)) % 2, // checked
  (/** @type {number} */ x, /** @type {number} */ y) => (dot(x % 8, (y + 4 * (Math.floor(x / 8) % 2)) % 8) ? 1 : 0), // staggered dots
  (/** @type {number} */ x, /** @type {number} */ y) => (Math.abs((x % 8) - 4) + Math.abs((y % 8) - 4) < 4 ? 1 : 0), // diamonds
  (/** @type {number} */ x, /** @type {number} */ y) => { // stripes with a faded, stitched patch
    if (x >= 10 && x <= 21 && y >= 8 && y <= 23) {
      if (x === 10 || x === 21 || y === 8 || y === 23) return x % 2 ? 2 : 0;
      return Math.floor((x + 2) / 4) % 2 === 0 ? 3 : 0;
    }
    return Math.floor(x / 4) % 2 === 0 ? 1 : 0;
  },
  (/** @type {number} */ x, /** @type {number} */ y) => { // scallops, each outlined
    const d = Math.hypot(((x + (Math.floor(y / 6) % 2) * 4) % 8) - 4, y % 6);
    return d < 4 ? 1 : d < 5 ? 2 : 0;
  },
]);
const CREAM = [0xf3, 0xea, 0xd2];
// the awning's base colour [r, g, b] at (x, y) for bold awning k (0-5) in stripe colour `hex`
export function boldAwningBase(/** @type {number} */ k, /** @type {number} */ hex, /** @type {number} */ x, /** @type {number} */ y) {
  const v = AWNING_PATTERNS[k](x, y);
  const c = [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
  if (v === 0) return CREAM;
  if (v === 2) return c.map((p) => p * 0.7);
  return v === 3 ? c.map((p, i) => (p + CREAM[i]) / 2) : c;
}
