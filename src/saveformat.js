// The save's format number, the time of its last choice, and what an older build does with a newer save.
// Pure and DOM-free; progression.js, catmerge.js and the cloud catch-up use it.
//
// SAVE_FORMAT: bump it by one WHENEVER the save grows: a new top-level key, a new field inside one, or
// catalogue content (a cat, outfit or area id) an older build would not know. (SAVE_VERSION is the
// other number: it changes only when old saves can no longer be read at all.) A build that sees a
// HIGHER format in the cloud pauses its pushes and says "update the game" (catsync.js): it never
// writes over a save it only half understands. test/saveformat.test.js holds the key list per format
// (test/fixtures/save-keys.json): a new key without a bump fails there. docs/save-format.md has the steps.
export const SAVE_FORMAT = 3; // 3: denWishes (den cats' wishes). Renumber after #257 (garden) and #258 (role quests) land: see docs/save-format.md
export const SAVE_VERSION_LIMIT = 4; // progression.js SAVE_VERSION (test/saveformat.test.js holds them equal): a higher `version` is also "newer"

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** A save from a newer build of the game: a higher format, or a higher version. @param {unknown} save */
export function saveIsNewer(save) {
  if (!isObj(save)) return false;
  const o = /** @type {Record<string, unknown>} */ (save);
  return (typeof o.format === 'number' && o.format > SAVE_FORMAT) || (typeof o.version === 'number' && o.version > SAVE_VERSION_LIMIT);
}

/** The format a save claims: a whole number 0 to 1000, else 0 (none). @param {unknown} v @returns {number} */
export const cleanFormat = (v) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 1000 ? v : 0);

// changedAt: ms since 1970 of the last time a choice changed on a device. Sane range: from 2024 to
// five minutes from now (a device clock that runs ahead is not believed). 0 = never recorded.
export const CHANGED_AT_MIN = 1704067200000;
export const CHANGED_AT_SKEW_MS = 5 * 60 * 1000;
/** @param {unknown} v @param {number} [now] @returns {number} */
export function cleanChangedAt(v, now = Date.now()) {
  return typeof v === 'number' && Number.isInteger(v) && v >= CHANGED_AT_MIN && v <= now + CHANGED_AT_SKEW_MS ? v : 0;
}

// Keys this build does not know are carried through (never read, never trusted for anything), so a
// push from an older build does not drop what a newer one added. Capped: a name of letters and digits,
// at most 16 keys, 4 kB each, 16 kB in all; the rest are dropped.
// Keys the game once wrote and retired: never carried (tests hold that they stay out of a save).
const RETIRED_KEYS = new Set(['clanJoining']);
const KEY_RE = /^[A-Za-z][A-Za-z0-9]{0,31}$/;
export const CARRY_KEYS_MAX = 16;
export const CARRY_VALUE_MAX = 4096;
export const CARRY_TOTAL_MAX = 16384;
/** @param {unknown} parsed @param {object} known the cleaned save: its keys are the ones this build knows @returns {Record<string, unknown>} */
export function carryUnknown(parsed, known) {
  /** @type {Record<string, unknown>} */
  const out = {};
  if (!isObj(parsed)) return out;
  const src = /** @type {Record<string, unknown>} */ (parsed);
  let total = 0;
  for (const k of Object.keys(src)) {
    if (Object.keys(out).length >= CARRY_KEYS_MAX) break;
    if (!KEY_RE.test(k) || RETIRED_KEYS.has(k) || Object.hasOwn(known, k)) continue;
    let text;
    try { text = JSON.stringify(src[k]); } catch { continue; }
    if (typeof text !== 'string' || text.length > CARRY_VALUE_MAX || total + text.length > CARRY_TOTAL_MAX) continue;
    total += text.length;
    out[k] = JSON.parse(text);
  }
  return out;
}

// The fields that are a CHOICE (the merge's `newer` rule picks a side for them): when one changes on
// this device, changedAt moves to now. A catch-up that applies a merge is not a change (reset).
const choiceSig = (s) => JSON.stringify([s.equipped, s.area, s.petName, s.den?.placed, s.mapMode, s.edition, s.wordSet, s.clanPick, s.clan, s.visitPrizePending, s.moon?.stamp]);
export function createChangeStamp(now = Date.now) {
  /** @type {string | null} */
  let last = null;
  return {
    /** The save was loaded or replaced: what it holds is not a change. */
    reset(s) { last = choiceSig(s); },
    /** Before each write: a choice that differs from the last write moves changedAt (never backwards). */
    stamp(s) {
      const sig = choiceSig(s);
      if (last !== null && sig !== last) s.changedAt = Math.max(cleanChangedAt(s.changedAt), now());
      last = sig;
    },
  };
}

/** The line a build says when the cloud holds a newer save than it can read. @param {string | null} [name] */
export const updateLine = (name) => `${name || 'Your cat'} is safe on this device. Update the game, then ${name || 'your cat'} can catch up.`;
