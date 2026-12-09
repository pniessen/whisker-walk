// The words the colony RPCs speak (docs/supabase-colony.sql), shared by colony sync and its parts (colonypush.js, colonyactions.js).
import { CATALOG, isTradeableAccessory } from '../progression.js';

export const KNOWN_ITEMS = new Set(Object.keys(CATALOG.accessories));
// Every status word the colony RPCs return is lower-case letters and dashes.
const STATUS_WORD = /^[a-z-]{1,24}$/;

// A thrown RPC error -> the mode it means. PGRST202 is PostgREST's "function
// not in the schema cache" and 42883 is Postgres's "function does not exist":
// both mean the owner hasn't run docs/supabase-colony.sql yet. Anything else
// (a failed fetch, a timeout, a 5xx) reads as offline.
export function errorMode(/** @type {unknown} */ err) {
  const e = /** @type {{ code?: unknown, message?: unknown } | null} */ (err && typeof err === 'object' ? err : null);
  const code = e ? e.code : undefined;
  const msg = e && typeof e.message === 'string' ? e.message : '';
  if (code === 'PGRST202' || code === '42883') return 'not-set-up';
  if (/could not find the function|function\s+\S+\s+does not exist/i.test(msg)) return 'not-set-up';
  return 'offline';
}

// An RPC result -> its status word: text RPCs return the word itself, jsonb
// ones { status, ... }. Anything else (or a hostile string) is 'bad'.
export function statusWord(/** @type {unknown} */ r) {
  const s = typeof r === 'string' ? r : r && typeof r === 'object' ? /** @type {{ status?: unknown }} */ (r).status : undefined;
  return typeof s === 'string' && STATUS_WORD.test(s) ? s : 'bad';
}

export const isTradeId = (/** @type {unknown} */ v) => Number.isSafeInteger(v) && /** @type {number} */ (v) > 0;
export const isTradeable = (/** @type {unknown} */ v) => typeof v === 'string' && KNOWN_ITEMS.has(v) && isTradeableAccessory(v);
