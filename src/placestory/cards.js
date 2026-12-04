// The start-of-walk cards of the new place stories (docs/story-host.md), drawn by ui/storycard.js, whose lazy chunk holds
// this file. Plain words, the same in both word sets (no word from the series, so the everyday set needs nothing else); a line
// may be a function, read when it is shown. Never a word about what is still to come.
//
//   market: { title: 'A Button for a Key', preview: 'A toy boat sits still beside the fountain.', soFar: (rec) => [...], done: [...] },
/** @type {Record<string, import('../types/placestory.js').StoryCardDef>} */
export const STORY_CARDS = {
  // (no `done` lines: when the story is told, the square's own card, with its six errands, is back)
  market: {
    title: 'A Button for a Key',
    preview: 'A toy boat sits still beside the fountain. A big red button lies on the cobbles nearby.',
    soFar: (rec) => [
      ...(rec.flags & 1 ? ['The key is in and the boat sails.'] : ['A toy boat sits still beside the fountain.']),
      ...(rec.step === 1 || rec.step === 2 ? ['You have been swapping with the stallholders.'] : []),
      ...(rec.step === 3 ? ['The trinket stall has laid out its keys.'] : []),
      ...(rec.flags & 6 ? ['A board is up over the stalls.'] : []),
      ...(rec.flags & 16 ? ['The flag is back on the boat.'] : rec.flags & 1 ? ['Its little flag blew up to a high balcony.'] : []),
    ],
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
