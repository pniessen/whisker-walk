// The unreadable-save backup keeps the first unreadable save as its main copy
// (the one the Cloud save sheet offers to restore) and, beside it, the latest
// few others, so a second unreadable save never writes over the only copy of
// the first. Pure: the caller reads and writes storage, and only on a boot that
// found an unreadable save (never on the normal load path).
export const MORE_KEPT = 2; // extra copies beside the main one
export const MORE_MAX_CHARS = 262144; // an older extra longer than this is not kept (the newest is)

/** @typedef {{ at: number | null, raw: string, code?: string | null }} Copy */
/**
 * @param {Copy | null} kept the main copy, if any
 * @param {Copy[]} more extras, newest first
 * @param {string} raw the unreadable save just found
 * @param {number} now
 * @param {(raw: string) => boolean} isJson whether a copy is a JSON object
 * @param {string | null} [code] the cat linked when this save was found (progbackups.js)
 * @returns {{ at: number | null, raw: string, code: string | null, more: Copy[] } | null} what to store, or null when nothing changes
 */
export function nextUnreadable(kept, more, raw, now, isJson, code = null) {
  if (kept && (kept.raw === raw || more.some((m) => m.raw === raw))) return null;
  /** @type {Copy} */
  const fresh = { at: now, raw, code };
  // The main copy gives way only when it is not JSON and the new one is.
  const swap = !kept || (!isJson(kept.raw) && isJson(raw));
  const main = swap ? fresh : /** @type {Copy} */ (kept);
  const pushed = swap ? (kept ? [kept] : []) : [fresh];
  const extras = [...pushed, ...more].filter((m) => m === fresh || m.raw.length <= MORE_MAX_CHARS).slice(0, MORE_KEPT);
  return { at: main.at, raw: main.raw, code: main.code ?? null, more: extras };
}
