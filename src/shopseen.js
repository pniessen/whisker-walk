// Which of the bigger shop's collections she has looked at (2026-12-22, ?newshop=1): a collection she has not opened yet
// wears a "New" dot, in the Shop and on its door. One small device key, the cat's own (src/savekeys.js RESET_KEYS), not in
// the save: another device shows the dots again, which costs nothing. Nothing is lost for a missed day: the dots only wait.
import { safeStorage } from './safestorage.js';

export const SHOP_SEEN_KEY = 'whisker-walk-shop-seen';
let store = /** @type {Storage | null} */ (null);
/** @type {ReadonlySet<string> | null} */ let cache = null;
/** For tests: read and write this store instead of the page's (null: the page's again). */
export function useSeenStore(/** @type {Storage | null} */ s) { store = s; cache = null; }
const storage = () => (store ??= safeStorage());
export function seenCollections() {
  if (cache) return cache;
  /** @type {Set<string>} */ const out = new Set();
  try { const raw = JSON.parse(storage().getItem(SHOP_SEEN_KEY) ?? '[]'); if (Array.isArray(raw)) for (const c of raw) if (typeof c === 'string' && /^[a-z]{3,16}$/.test(c)) out.add(c); } catch { /* unreadable: all new again */ }
  return (cache = out);
}
export function markSeen(/** @type {unknown} */ col) {
  if (typeof col !== 'string' || !/^[a-z]{3,16}$/.test(col) || seenCollections().has(col)) return;
  const next = new Set([...seenCollections(), col]);
  try { storage().setItem(SHOP_SEEN_KEY, JSON.stringify([...next])); } catch { /* a full or locked store: seen for this visit */ }
  cache = next;
}
