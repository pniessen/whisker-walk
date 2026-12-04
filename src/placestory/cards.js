// The start-of-walk cards of the new place stories (docs/story-host.md), drawn by ui/storycard.js, whose lazy chunk holds
// this file. Plain words, the same in both word sets (no word from the series, so the everyday set needs nothing else); a line
// may be a function, read when it is shown. Never a word about what is still to come.
//
//   market: { title: 'A Button for a Key', preview: 'A toy boat sits still beside the fountain.', soFar: (rec) => [...], done: [...] },
import { phrase } from '../clanphrases.js';
import './lighthouse/words.js';

/** @type {Record<string, import('../types/placestory.js').StoryCardDef>} */
export const STORY_CARDS = {
  // no `done` lines: once Pebble is home the place has its usual card again
  lighthouse: {
    title: () => phrase('pebble.title'),
    preview: () => phrase('pebble.card'),
    soFar: (rec) => (rec.step >= 2 ? [() => phrase('pebble.card.still'), () => phrase('pebble.card.line')] : rec.step ? [() => phrase('pebble.card.still')] : [() => phrase('pebble.card')]),
  },
};

const say = (/** @type {import('../types/placestory.js').StoryText} */ t) => (typeof t === 'function' ? t() : t);

// The card a story puts in place of the place's usual one, or null. `on`: the story runs on this walk (a walk alone).
/** @param {string} place @param {{ placeStories?: import('../types/placestory.js').PlaceStories } | null | undefined} state @param {boolean} on */
export function placeStoryCard(place, state, on, cards = STORY_CARDS) {
  const card = on && Object.hasOwn(cards, place) ? cards[place] : null;
  if (!card) return null;
  const rec = state?.placeStories?.[place];
  const lines = rec?.done ? card.done : rec && (rec.step || rec.flags) ? card.soFar?.(rec) ?? [card.preview] : [card.preview];
  return lines ? { title: say(card.title), lines: lines.slice(0, 4).map(say), finished: !!rec?.done } : null;
}
