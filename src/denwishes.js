// The den cats' wishes and feasts (paw-sink design C, docs/superpowers/specs/2026-12-07-paw-sink-design.md).
// A zero-import leaf: progression.js reads it at start-up for the save's key (its sanitiser). The rules that spend paws and
// merge two saves are in denwishrules.js, a lazy file, so start-up carries only what the save needs.
//
//   state.denWishes = { granted: { Biscuit: 2 }, at: { Biscuit: 41 }, feasts: [3, 6] }
//
//   granted  per tamed cat, how many of its three wishes (bowl, toy, cushion) this child has given: 0 to 3, only goes up
//   at       per cat, the child's total walks when its last wish was given (the next wish appears after a LATER walk:
//            paced by play, never by the clock, nothing is lost for missing a day)
//   feasts   the feasts held, by the number of tamed cats that asked for them (3, 6, 12, 24), ascending
//
// Each child's own: it lives in that child's save, nothing is on the colony server. A granted wish is for good.

/** @typedef {{ granted: Record<string, number>, at: Record<string, number>, feasts: number[] }} DenWishes */

export const WISH_KINDS = Object.freeze(['bowl', 'toy', 'cushion']);
export const FEAST_AT = Object.freeze([3, 6, 12, 24]);
export const WISH_CATS_MAX = 24; // the den's homes (DEN_HOMES.length)
export const WISH_AT_MAX = 100000; // walks; a lifetime of play is a few thousand

const isObj = (/** @type {unknown} */ v) => v !== null && typeof v === 'object' && !Array.isArray(v);
export const whole = (/** @type {unknown} */ v, /** @type {number} */ max) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? Math.min(v, max) : 0);
export const own = (/** @type {unknown} */ o, /** @type {string} */ k) => (isObj(o) && Object.hasOwn(/** @type {object} */ (o), k) ? /** @type {Record<string, unknown>} */ (o)[k] : undefined);

/** @returns {DenWishes} */
export const emptyDenWishes = () => ({ granted: {}, at: {}, feasts: [] });

/** The save's value, cleaned: known cat names only (`isName`), at most 24, wishes 0 to 3, feasts from the known four. @param {unknown} raw @param {(n: unknown) => boolean} isName @returns {DenWishes} */
export function sanitizeDenWishes(raw, isName) {
  const out = emptyDenWishes();
  if (!isObj(raw)) return out;
  const r = /** @type {Record<string, unknown>} */ (raw);
  const g = isObj(r.granted) ? /** @type {Record<string, unknown>} */ (r.granted) : {};
  for (const name of Object.keys(g)) {
    if (Object.keys(out.granted).length >= WISH_CATS_MAX) break;
    const n = whole(g[name], WISH_KINDS.length);
    if (!isName(name) || n === 0) continue;
    out.granted[name] = n;
    out.at[name] = whole(own(r.at, name), WISH_AT_MAX);
  }
  const f = Array.isArray(r.feasts) ? r.feasts : [];
  out.feasts = FEAST_AT.filter((n) => f.includes(n));
  return out;
}
