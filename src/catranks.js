// Rank by deeds (docs/superpowers/plans/2026-12-05-long-dry.md, M9; save change B1). Every cat she owns has a stored rank:
//
//   state.catRanks      { <catId>: 1 | 2 }  1 apprentice, 2 warrior; absent = kit. A ready-made cat's id or a made cat's.
//   state.catRanksSince the day (YYYY-MM-DD) the one-time conversion ran, null before it
//   sleepingCats[].rank the same 1 | 2, kept on a made cat while she has no slot (src/catmerge.js)
//
// A rank only ever goes up. Deeds give it: the Long Dry's prologue (apprentice) and its ceremony (warrior). The rule is in
// force while the story is switched on (longdryflag.js); with it off a made cat's rank still comes from her walks, as
// before, nothing is converted, and a stored rank is never read as less than it is.
import { longDryOn } from './longdryflag.js';
import { totalWalks, catWalks, walkStep } from './catrole.js';

/** @typedef {import('./types/save.js').State} State */
/** @typedef {import('./types/save.js').CatRank} CatRank */
/** @typedef {import('./types/save.js').CustomCat} CustomCat */

const isObj = (/** @type {unknown} */ v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** @param {unknown} v @returns {CatRank | 0} */
export const cleanRank = (v) => (v === 1 || v === 2 ? v : 0);

/** The rank written for a cat (0: a kit). @param {{ catRanks?: unknown } | null | undefined} state @param {string} id @returns {CatRank | 0} */
export function storedRank(state, id) {
  const all = state?.catRanks;
  return isObj(all) && Object.hasOwn(/** @type {object} */ (all), id) ? cleanRank(/** @type {Record<string, unknown>} */ (all)[id]) : 0;
}

// Kept only for cats that exist: a preset in the catalogue, or a made cat in the save (the cat stats' rule).
/** @param {unknown} raw @param {ReadonlyArray<{ id: string }>} customCats @param {(id: string) => boolean} isPreset @returns {Record<string, CatRank>} */
export function sanitizeCatRanks(raw, customCats, isPreset) {
  /** @type {Record<string, CatRank>} */
  const out = {};
  if (!isObj(raw)) return out;
  const all = /** @type {Record<string, unknown>} */ (raw);
  for (const id of Object.keys(all).slice(0, 64)) {
    const n = cleanRank(all[id]);
    if (n && (isPreset(id) || customCats.some((c) => c.id === id))) out[id] = n;
  }
  return out;
}

/** A sleeping cat with her rank on her. @param {CustomCat} cat @param {unknown} rank @returns {CustomCat} */
export function withRank(cat, rank) {
  const n = Math.max(cleanRank(rank), cleanRank(cat.rank));
  return n ? { ...cat, rank: /** @type {CatRank} */ (n) } : cat;
}

/** A made cat's rank by her own walks (the old rule). @param {State} state @param {CustomCat} cat */
const byWalks = (state, cat) => walkStep(catWalks(totalWalks(state.walks), cat.catRole));

// The rank a cat holds now: 0, 1 or 2. `walks`: a made cat's own walks (they count only while the story is off).
/** @param {{ catRanks?: unknown } | null | undefined} state @param {string} id @param {number} [walks] @returns {number} */
export function rankStep(state, id, walks) {
  const stored = storedRank(state, id);
  return longDryOn() || walks === undefined ? stored : Math.max(stored, walkStep(walks));
}

// The starting ranks (the owner's rule, 2026-12-05), without the marker: every ready-made cat owned is an apprentice, every
// made cat keeps the rank her walks gave her. Only ever raises.
/** @param {State} state @returns {{ catRanks: Record<string, CatRank>, sleepingCats: CustomCat[] }} */
export function startingRanks(state) {
  const catRanks = { ...state.catRanks };
  const give = (/** @type {string} */ id, /** @type {number} */ n) => { if (n > (catRanks[id] ?? 0)) catRanks[id] = /** @type {CatRank} */ (n); };
  for (const id of state.unlocked.cats) give(id, 1);
  for (const cat of state.customCats) give(cat.id, byWalks(state, cat));
  return { catRanks, sleepingCats: state.sleepingCats.map((cat) => withRank(cat, byWalks(state, cat))) };
}

// The one-time conversion, run after a load while the story is on. `fresh`: there was no save to read, so she owns nothing
// from before and every cat starts as a kit. Writes nothing itself: the marker rides along with the next save.
/** @param {State} state @param {boolean} fresh @param {Date} [now] @returns {void} */
export function adoptCatRanks(state, fresh, now = new Date()) {
  if (!longDryOn() || state.catRanksSince) return;
  if (!fresh) Object.assign(state, startingRanks(state));
  state.catRanksSince = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

// A rank earned on this page whose card has not been shown. Only a ready-made cat's card reads it (a made cat's shown step
// is saved in her catRole.seen); it is not saved.
const unseen = new Map();

/** A deed: the cat's rank goes up to `rank`. True when it did (the caller saves). @param {State} state @param {string} id @param {CatRank} rank */
export function raiseRank(state, id, rank) {
  if (!id || storedRank(state, id) >= rank) return false;
  state.catRanks = { ...state.catRanks, [id]: rank };
  unseen.set(id, rank);
  return true;
}

/** @param {{ catRanks?: unknown } | null | undefined} state @param {string} id @returns {number} the step whose card waits, or 0 */
export function unseenRank(state, id) {
  const n = unseen.get(id) ?? 0;
  return n && storedRank(state, id) >= n ? n : 0;
}

/** @param {string} id @param {number} step @returns {boolean} true when a waiting card was put away */
export function seenRank(id, step) {
  return (unseen.get(id) ?? Infinity) <= step && unseen.delete(id);
}
