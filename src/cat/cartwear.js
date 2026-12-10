// The Travelling Cart's wear (src/cart.js): looks for builders that already exist, so no new shapes and no new triangles.
// Pure data (no THREE): hats.js reads the cap, brim and beanie looks, foundneck.js the scarf looks.
// Beanies are the knit cap (hats.js beanie), caps the peaked cap (peakedCap, CAP_LOOKS), brim hats brimHat (BRIM_HATS).
export const CART_BEANIES = Object.freeze({
  mossbeanie: Object.freeze({ body: 0x5f9a54, cuff: 0xe8e2c8, pom: 0xf6f1de }),
  plumbeanie: Object.freeze({ body: 0x7a4a8c, cuff: 0xd9c4e6, pom: 0xf3e9f8 }),
});
export const CART_CAPS = Object.freeze({
  postcap: { panel: [0x9a2f3c, 0x7e2531], peak: 0x3a1a1e, stitch: 0xf0d8a0, button: 0xe8c46a },
  ferrycap: { panel: [0x2f8a8a, 0x246e72], peak: 0x16373c, stitch: 0xf2f2e6, button: 0xf2f2e6 },
});
const bands = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ top) => /** @type {[number, number][]} */ ([[0, a], [0.4, a], [0.46, b], [0.54, b], [0.6, top], [1, top]]);
/** @type {Readonly<Record<string, import('../types/catwear.js').BrimSpec>>} */ export const CART_BRIMS = Object.freeze({
  sunhat: { at: [0, 0.02], crownR: 0.115, taper: 0.9, crownH: 0.05, crownTop: 'round', brimW: 0.075, brimDroop: 0.004, segs: 20, domeRows: 2,
    crown: 0xf2d04e, brim: 0xf2d04e, edge: 0xd9ae2e, wall: bands(0xe0782e, 0xf8f0d0, 0xf2d04e), wallSimple: [[0, 0xe0782e], [0.5, 0xe0782e], [0.56, 0xf2d04e], [1, 0xf2d04e]] },
  explorerhat: { at: [0, 0.02], crownR: 0.11, taper: 0.95, crownH: 0.058, crownTop: 'round', brimW: 0.06, brimDroop: 0.006, segs: 20, domeRows: 2,
    crown: 0xb89a62, brim: 0xb89a62, edge: 0x8a6e3e, wall: bands(0x3f6a3a, 0x8a6e3e, 0xb89a62), wallSimple: [[0, 0x3f6a3a], [0.5, 0x3f6a3a], [0.56, 0xb89a62], [1, 0xb89a62]] },
});
export const CART_HAT_IDS = Object.freeze([...Object.keys(CART_BEANIES), ...Object.keys(CART_CAPS), ...Object.keys(CART_BRIMS)]);
/** The BUILD entries, made from hats.js's own builders (passed in, so this file imports nothing). */
export const cartHatBuild = (/** @type {{ beanie: Function, brimHat: Function, peakedCap: Function }} */ b) => Object.fromEntries([
  ...Object.entries(CART_BEANIES).map(([id, L]) => [id, (/** @type {boolean} */ s) => b.beanie(s, id, L)]),
  ...Object.keys(CART_CAPS).map((id) => [id, (/** @type {boolean} */ s) => b.peakedCap(id, s)]),
  ...Object.entries(CART_BRIMS).map(([id, spec]) => [id, (/** @type {boolean} */ s) => b.brimHat(id, spec, s)]),
]);
// Scarves: KERCHIEFS looks (cloth is the gingham's three tones, or the stripes' first and last).
export const CART_KERCHIEFS = Object.freeze({
  meadowscarf: { cloth: [0xf4f6e4, 0xa8d08a, 0x4f9a4a], band: [0x3f7a3c, 0x5f9a54], knot: [0x7ab868, 0xf4f6e4] },
  sunsetscarf: { cloth: [0xfdf0d8, 0xf6a46a, 0xe2563c], band: [0xc8442e, 0xe2783c], knot: [0xf6a46a, 0xfdf0d8] },
  berryscarf: { cloth: [0xf0e4f4, 0xc08ad0, 0x7a3f9a], band: [0x5a2f78, 0x7a4a98], knot: [0xc08ad0, 0xf0e4f4] },
  oceanscarf: { cloth: [0xeaf6f6, 0x7ac8cc, 0x2a8a98], stripe: 1, band: [0x1f6a78, 0x2a8a98], knot: [0x7ac8cc, 0xeaf6f6] },
  rainscarf: { cloth: [0xe4e8ee, 0x98a4b8, 0x4a5670], stripe: 1, band: [0x3a4560, 0x56637e], knot: [0x98a4b8, 0xe4e8ee] },
  honeyscarf: { cloth: [0xfff6d8, 0xf2d060, 0xd89a1e], band: [0xb87a14, 0xd89a1e], knot: [0xf2d060, 0xfff6d8] },
});
