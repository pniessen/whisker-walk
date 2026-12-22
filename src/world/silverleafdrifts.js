// SILVERLEAF, UNDERGROWTH: where the drifts lie (pure data). The grass tufts (silverleafundergrowth.js) and the wild flower clumps (silverleafflowers.js) both read this, so the flowers stand IN the grass.
// [centre x, centre z, half width, half depth] of an ellipse of open hill: the two banks of the main path's first stretch (seen from the arrival), and one by the grove's east fork.
export const DRIFTS = Object.freeze([[-4.6, 26.5, 2.9, 3.6], [4.8, 24.5, 2.8, 3.4], [-5.2, 13, 2.8, 2.6]].map((d) => Object.freeze(d)));

/** Is (x, z) inside a drift's ellipse (shrunk to `k` of its size)? Pure. */
export function inDrift(/** @type {number} */ x, /** @type {number} */ z, k = 1) {
  return DRIFTS.some(([cx, cz, a, b]) => ((x - cx) / (a * k)) ** 2 + ((z - cz) / (b * k)) ** 2 <= 1);
}
