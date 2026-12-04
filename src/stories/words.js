// The Long Leap stories' words (src/stories/pebble.js, magpie.js, badges.js): prompts, the award lines and the badge's
// one line. A lazy file: they join the phrase table when a story's place chunk arrives. They read the same in both word
// sets (no clan word, no person named); a set that needs its own wording puts the id in its PHRASES and that wins.
// The cats' names live here: "Biscuit" until the owner's daughter picks one (a one-word swap).
import { addPhrases } from '../clanphrases.js';

export const NAMES = Object.freeze({ keeper: 'Biscuit', little: 'Pebble' });

export const STORY_LINES = Object.freeze({
  'stories.pebble.prompt': `E — carry ${NAMES.little}`,
  'stories.pebble.label': NAMES.little,
  'stories.pebble.home': `Gull Rock rescue! ${NAMES.keeper} purrs and ${NAMES.little} is home. 💕`,
  'stories.compass': 'An old brass compass, tucked in the gulls’ nest. 🧭',
  'stories.magpie.prompt': 'E — pick up the little bell',
  'stories.magpie.label': 'little bell',
  'stories.magpie.home': 'The bell is home and the pigeons settle down. The Magpie’s Treasure charm is yours. 🔔',
  'stories.needs': 'Needs 🏹 Long Leap',
});
addPhrases(STORY_LINES);
