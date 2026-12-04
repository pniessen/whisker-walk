// An errand's pay: AWARDS.errand the first time in a walk, ERRAND_REPEAT after that (src/discoveries.js). The award's key carries the errand's
// kind ('errand-race', 'errand-lend', ...), so whatever listens on the bus (the cat stats' growth, one day) reads it from there. Per walk, never saved.
import { addPhrases } from '../clanphrases.js';
import { ERRAND_LINES } from './errandwords.js';

addPhrases(ERRAND_LINES);

export const errandKey = (/** @type {string} */ kind) => `errand-${kind}`;

/** @typedef {{ count: (key: string) => number, award: (type: string, key: string, label: string) => number }} PayLog */
/** Pays one finished errand, with the line the caller got from phrase(). -> { points, first: the first of this kind this walk } */
export function payErrand(/** @type {PayLog} */ log, /** @type {string} */ kind, /** @type {string} */ line) {
  const first = log.count(errandKey(kind)) === 0;
  return { points: log.award('errand', errandKey(kind), line), first };
}
