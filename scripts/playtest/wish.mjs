// The player's wish for the day, as a real player has one: the NAME of the one thing the run is measured on, in words the game
// itself shows for it (a job's name from the welcome card, an errand's row in Today's errands, a story's title). Never where it
// is or how it is done. test/playtestwish.test.js holds every wish to the game's own words.
import { LINES } from '../../src/jobs/jobwords.js';
import { JOB_SET } from '../../src/jobs/jobset.js';
import { ERRAND_LINES } from '../../src/errands/errandwords.js';
import { STORY_TEXT } from '../../src/ui/storycardwords.js';
import { STORY_CARDS } from '../../src/placestory/cards.js';
import { STORY_HOOKS } from '../../src/nextjob/nextjobwords.js';

/** @typedef {import('./items.mjs').Item} Item */

// Stories whose name is not in a table that can be imported: the words as the game has them (a journal page, a card's line).
export const WRITTEN = Object.freeze({
  'story-reef-lab': 'The Sealab',
  'story-reef-wreck': 'old sunken ship',
  'story-moon-relay': 'The Old Relay Station',
  'story-crystal-forge': 'Crystal Circlet',
  'story-crystal-songs': 'three songs',
  'story-crystal-deep': 'The Echo Deep',
  'story-kitten': 'lost kitten',
  'story-raft': 'The Driftwood Raft',
  'story-moonflower': 'The Moonflower',
  'story-roundup': 'Gaffer’s Round-up',
  'story-pocket': 'Pocket and the Snow',
});
const BY_GROUP = Object.freeze({ finds: 'things to find', 'neighbour quest': 'the neighbor', 'daily tallies': 'Today\'s errands' });

const title = (/** @type {unknown} */ t) => String(typeof t === 'function' ? t() : t);

/** -> the game's words for one item. Throws for an item with none, so a new kind of item cannot silently go unwished. */
export function wishFor(/** @type {Item} */ item) {
  const { id, group, place, watch } = item;
  const said = (/** @type {Record<string, string>} */ (WRITTEN))[id] ?? (/** @type {Record<string, string>} */ (BY_GROUP))[group];
  if (said) return said;
  let words;
  if (watch.type === 'errand') words = (/** @type {Record<string, string>} */ (ERRAND_LINES))[`errand.row.${watch.kind}`];
  else if (group === 'job' || group === 'errand of the day') {
    const row = JOB_SET.find((r) => r.id === (group === 'job' ? id : id.replace('-day-', '-')));
    words = row && (/** @type {Record<string, unknown>} */ (LINES))[row.nameKey];
  } else if (id.startsWith('story-mochi-')) words = STORY_HOOKS.mochi;
  else if (id.startsWith('story-longdry-')) words = STORY_CARDS.woods.title;
  else words = (/** @type {Record<string, { title?: string } | undefined>} */ (STORY_TEXT))[place]?.title && id === `story-${place}` && watch.type === 'save' && watch.path[0] === place
    ? (/** @type {Record<string, { title?: string }>} */ (STORY_TEXT))[place].title
    : STORY_CARDS[place]?.title;
  if (!words) throw new Error(`no words in the game for "${id}"`);
  return title(words);
}

const EXTRAS = ' The list of errands is only extras.';

/** The player's instructions: as written (player.md) with no wish; with one, the wish comes first and the errands are not "extras". */
export function playerPrompt(/** @type {string} */ base, wish = /** @type {string | null} */ (null)) {
  if (!wish) return base;
  return `${base.replace(EXTRAS, '').trimEnd()}\n\nToday you want to do: ${wish}. You do not know where it is or how it is done: you have to find that out from the game. It is what you came for, so keep at it. Other things you come across can wait for another day.\n`;
}
