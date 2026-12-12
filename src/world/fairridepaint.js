// Paint and the ring helper the Fairground rides share (fairrides.js and fairridescoaster.js both import them).
export const PAINT = Object.freeze({
  red: 0xe2433a, cream: 0xfbf1dc, gold: 0xf2c230, sky: 0x4fb2e6, blue: 0x2f6fc0, green: 0x55b85a,
  pink: 0xf59ac0, orange: 0xf58a2e, purple: 0x9a62d0, mint: 0x8fe0c0, white: 0xf7f4ec, wood: 0xd0a060,
  woodDark: 0x8f6a44, steel: 0xcfd6da, dark: 0x3a3440, yellow: 0xf9d648, lilac: 0xc9a8f0, peach: 0xfbc19a,
});
export const RIDE_PAINT = PAINT;
export const ring = (/** @type {number} */ n, /** @type {(a: number, i: number) => void} */ fn, from = 0) => { for (let i = 0; i < n; i++) fn(from + (i / n) * Math.PI * 2, i); };
