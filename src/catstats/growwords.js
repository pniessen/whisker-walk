// The end-of-walk growth lines (spec 8). Plain words, the same in both word sets; a set that wants others puts them
// in its PHRASES. They come with the walk's lazy chunk (growcard.js).
import { addPhrases } from '../clanphrases.js';

export const GROW_LINES = Object.freeze({
  'catstats.grew': (/** @type {string} */ emoji, /** @type {string} */ stat, /** @type {string} */ doing) => `${emoji} ${stat} grew: ${doing}!`,
  'catstats.star': (/** @type {string} */ stat) => `A new ${stat} star! 🎉`,
  'catstats.did.racing': 'you’ve been racing',
  'catstats.did.dashing': 'you’ve been dashing about',
  'catstats.did.running': 'you’ve been running',
  'catstats.did.balancing': 'you’ve been balancing',
  'catstats.did.leaping': 'you’ve been leaping',
  'catstats.did.climbing': 'you’ve been climbing',
  'catstats.did.hopping': 'you’ve been hopping',
  'catstats.did.playing': 'you’ve been playing',
  'catstats.did.stalking': 'you’ve been stalking',
  'catstats.did.sneaking': 'you’ve been sneaking about',
  'catstats.did.creeping': 'you’ve been creeping',
  'catstats.did.noticing': 'you’ve been noticing things',
  'catstats.did.sniffing': 'you’ve been sniffing things out',
  'catstats.did.brave': 'you’ve been brave',
  'catstats.did.friends': 'you’ve been making friends',
  'catstats.did.kind': 'you’ve been kind',
  'catstats.did.helping': 'you’ve been helping out',
  'catstats.did.story': 'you’ve been part of a story',
  'catstats.did.trial': 'you passed a trial',
});
addPhrases(GROW_LINES);
