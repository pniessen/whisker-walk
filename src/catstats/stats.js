// Cat stats (docs/superpowers/specs/2026-12-03-cat-stats-design.md): the six stats and the star curve.
// Pure, import-free. A stat is shown as 1-5 stars (fractional); growth is stored as points on a curve where each
// star costs 1.5 times the one before (spec 6), so the star shown is `starsOf(start, grow)`.

/** @type {readonly string[]} */
export const STAT_IDS = Object.freeze(['speed', 'agility', 'stealth', 'senses', 'courage', 'heart']);
export const STAR_MIN = 1;
export const STAR_MAX = 5;
export const GROWTH_RATIO = 1.5;

/** @param {number} v @param {number} lo @param {number} hi @returns {number} */
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Growth points it takes to climb from 1 star to `stars` (1 for 1 to 2, 1.5 for 2 to 3, and so on).
/** @param {number} stars @returns {number} */
export function costTo(stars) {
  const s = clamp(Number.isFinite(stars) ? stars : STAR_MIN, STAR_MIN, STAR_MAX);
  let c = 0;
  for (let i = 1; i < STAR_MAX; i++) c += clamp(s - i, 0, 1) * GROWTH_RATIO ** (i - 1);
  return c;
}

/** Most growth a stat can hold: 1 star to 5. */
export const GROW_MAX = costTo(STAR_MAX);

// The stars a point position on the curve is worth (inverse of costTo).
/** @param {number} points @returns {number} */
export function starsAt(points) {
  let left = clamp(Number.isFinite(points) ? points : 0, 0, GROW_MAX);
  for (let i = 1; i < STAR_MAX; i++) {
    const step = GROWTH_RATIO ** (i - 1);
    if (left <= step) return i + left / step;
    left -= step;
  }
  return STAR_MAX;
}

// The stars a stat shows: the starting profile's stars plus what she has grown, never above 5.
/** @param {number} start @param {number} grow @returns {number} */
export function starsOf(start, grow) {
  return starsAt(costTo(start) + (Number.isFinite(grow) ? Math.max(0, grow) : 0));
}

/** @returns {Record<string, number>} */
export function zeroGrow() {
  return Object.fromEntries(STAT_IDS.map((s) => [s, 0]));
}

/** @param {Record<string, number>} p @returns {number} */
export function total(p) {
  return STAT_IDS.reduce((n, s) => n + (p[s] ?? 0), 0);
}
