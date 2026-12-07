// The den cats' wishes and feasts: the rules that spend paws, offer the next wish and merge two saves (lazy: the den shop's
// chunk and the catch-up read it; start-up holds only the save's key, src/denwishes.js).
import { WISH_KINDS, FEAST_AT, WISH_AT_MAX, emptyDenWishes, whole, own } from './denwishes.js';

/** @typedef {import('./denwishes.js').DenWishes} DenWishes */

export const WISH_PRICES = Object.freeze([100, 200, 300]);
export const FEAST_PRICES = Object.freeze([300, 600, 1000, 1500]);
const isObj = (/** @type {unknown} */ v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Wishes given to a cat (0 to 3). @param {DenWishes} w @param {string} name @returns {number} */
export const wishesGranted = (w, name) => whole(own(w?.granted, name), WISH_KINDS.length);

/** 'done' (all three given), 'wait' (the next appears after a walk) or 'ready'. @param {DenWishes} w @param {string} name @param {number} walks the child's total walks */
export function wishState(w, name, walks) {
  const n = wishesGranted(w, name);
  if (n >= WISH_KINDS.length) return 'done';
  return n === 0 || walks > whole(own(w.at, name), WISH_AT_MAX) ? 'ready' : 'wait';
}

/** What a cat's thought bubble shows: the next wish ('bowl', 'toy' or 'cushion') when it is ready, else null (waiting or all given). @param {DenWishes} w @param {string} name @param {number} walks @returns {'bowl' | 'toy' | 'cushion' | null} */
export function bubbleKind(w, name, walks) {
  if (wishState(w, name, walks) !== 'ready') return null;
  return /** @type {const} */ (['bowl', 'toy', 'cushion'])[wishesGranted(w, name)] ?? null;
}

/** Give the cat's next wish: pays from state.points. False (nothing changes) when it is not ready or not affordable. @param {{ points: number, denWishes: DenWishes }} state @param {string} name @param {number} walks @returns {boolean} */
export function grantWish(state, name, walks) {
  const w = state.denWishes;
  if (wishState(w, name, walks) !== 'ready') return false;
  const n = wishesGranted(w, name);
  if (!(state.points >= WISH_PRICES[n])) return false;
  state.points -= WISH_PRICES[n];
  w.granted[name] = n + 1;
  w.at[name] = Math.min(Math.max(0, Math.floor(walks)), WISH_AT_MAX);
  return true;
}

/** The feast on offer now: the lowest one not held that `tamed` cats have earned, as an index into FEAST_AT, else -1. @param {DenWishes} w @param {number} tamed */
export const feastOffer = (w, tamed) => FEAST_AT.findIndex((n) => tamed >= n && !w.feasts.includes(n));

/** Hold feast `i` (an index into FEAST_AT) for `tamed` cats. @param {{ points: number, denWishes: DenWishes }} state @param {number} i @param {number} tamed @returns {boolean} */
export function holdFeast(state, i, tamed) {
  if (i < 0 || i >= FEAST_AT.length || tamed < FEAST_AT[i] || state.denWishes.feasts.includes(FEAST_AT[i]) || !(state.points >= FEAST_PRICES[i])) return false;
  state.points -= FEAST_PRICES[i];
  state.denWishes.feasts = FEAST_AT.filter((n) => n === FEAST_AT[i] || state.denWishes.feasts.includes(n));
  return true;
}

// ---- the catch-up (src/catmerge.js) ----------------------------------------------------------

/** Two devices' wishes in one: per cat the larger count (a granted wish is never lost; `at` follows the side that went further, the earlier on a tie), feasts a union. @param {DenWishes} l @param {DenWishes} c @returns {DenWishes} */
export function mergeDenWishes(l, c) {
  const out = emptyDenWishes();
  for (const name of new Set([...Object.keys(l.granted), ...Object.keys(c.granted)])) {
    const a = wishesGranted(l, name); const b = wishesGranted(c, name);
    out.granted[name] = Math.max(a, b);
    const x = whole(own(l.at, name), WISH_AT_MAX); const y = whole(own(c.at, name), WISH_AT_MAX);
    out.at[name] = a === b ? Math.min(x, y) : (a > b ? x : y);
  }
  out.feasts = FEAST_AT.filter((n) => l.feasts.includes(n) || c.feasts.includes(n));
  return out;
}

/** Paws to give back after a merge: a wish or a feast BOTH sides paid for since the base is charged once (the paws merge as base + both changes). @param {DenWishes | undefined} b the base @param {DenWishes} l @param {DenWishes} c */
export function wishRefund(b, l, c) {
  const base = isObj(b) ? /** @type {DenWishes} */ (b) : emptyDenWishes();
  let p = 0;
  for (const name of Object.keys(l.granted)) {
    const from = wishesGranted(base, name);
    for (let i = from; i < Math.min(wishesGranted(l, name), wishesGranted(c, name)); i++) p += WISH_PRICES[i];
  }
  const had = Array.isArray(base.feasts) ? base.feasts : [];
  FEAST_AT.forEach((n, i) => { if (l.feasts.includes(n) && c.feasts.includes(n) && !had.includes(n)) p += FEAST_PRICES[i]; });
  return p;
}
