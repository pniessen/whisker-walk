// The Long Leap stories' lines on the walk's start card (src/ui/storycard.js, whose chunk holds them). One want, said
// plainly, with no directions. The same in both word sets.
import { addPhrases, phrase } from '../clanphrases.js';
import { pebbleDue, storyStep, magpieStarted } from './save.js';
import { NAMES } from './words.js';

export const STORY_CARD_LINES = Object.freeze({
  'stories.card.lighthouse': 'Lighthouse Point',
  'stories.card.pebble': `${NAMES.little} has gone exploring again… but ${NAMES.keeper} looks worried.`,
  'stories.card.pebble.still': `${NAMES.little} is still out on Gull Rock, napping in the sun. ${NAMES.keeper} is watching over her.`,
  'stories.card.roofs': 'The Rooftops',
  'stories.card.magpie': 'A magpie stole the pigeons’ bell!',
});
addPhrases(STORY_CARD_LINES);

/**
 * The start card a Leap story puts in place of a place's usual one, or null. The stories play on solo walks only.
 * @param {string} place @param {any} state @param {{ solo?: boolean }} [opts]
 * @returns {{ title: string, lines: string[], finished: boolean } | null}
 */
export function leapCard(place, state, { solo = true } = {}) {
  if (!solo) return null;
  if (place === 'lighthouse' && pebbleDue(state)) {
    return { title: phrase('stories.card.lighthouse'), lines: [phrase(storyStep(state, 'pebble') === 1 ? 'stories.card.pebble.still' : 'stories.card.pebble')], finished: false };
  }
  if (place === 'roofs' && magpieStarted(state)) return { title: phrase('stories.card.roofs'), lines: [phrase('stories.card.magpie')], finished: false };
  return null;
}
