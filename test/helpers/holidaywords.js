// The one list of words no holiday string may use (docs/superpowers/specs/2026-11-27-holiday-merch-design.md, D9):
// a holiday is warm for a young reader. test/holidayflair.test.js checks the greetings and the find names against it.
export const HOLIDAY_BANNED_WORDS = Object.freeze(['scary', 'dark', 'lost', 'trapped', 'hurt', 'dead', 'grave', 'haunted', 'fight']);

// A whole word, or one with a common ending ("darkness", "hurts", "fighting", "graveyard"); never a piece of another word.
const RE = new RegExp(`\\b(?:${HOLIDAY_BANNED_WORDS.join('|')})(?:s|er|est|ly|ing|ness|yard)?\\b`, 'i');

// The first banned word in `text`, or null.
export const holidayBannedIn = (/** @type {string} */ text) => text.match(RE)?.[0] ?? null;
