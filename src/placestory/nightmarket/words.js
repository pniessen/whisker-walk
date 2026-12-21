// The Night Market story's lines: every one the story says. Lazy: the story brings it. The same in both word sets (none names the series: a stall cat, a ribbon, a bell, lanterns), so the word sets carry no entry of their own
// (Burdock's way, src/placestory/hollow/words.js). Nobody here talks: Kumquat points, hums and nods, and the market rings; these are the world's lines, in words. No foreign word, and no name but "Kumquat" (a fruit, the stall cat's own name in the design).
import { addPhrases } from '../../clanphrases.js';

export const NIGHTMARKET_LINES = Object.freeze({
  'nightmarket.story.look': 'The lanterns glow, but the collar of Kumquat, the stall cat, makes no sound. She points a paw at a crate under a noodle stall.',
  'nightmarket.story.crate': 'Only a red ribbon lies in the crate, the one that tied Kumquat\'s bell. A faint chime drifts down from high above.',
  'nightmarket.story.roof': 'Up on the roof a washing basket swings on its rope. A neighbour hauled it up to dry the washing, and nobody minds. The chime is close, behind the middle water tank.',
  'nightmarket.story.nudge': 'The little bell tips out from behind the ladder, rolls across the roof and goes chiming down the drainpipe.',
  'nightmarket.story.grate': 'Ting! The bell lands by the gutter grate in the Lantern Square. Take it to Kumquat.',
  'nightmarket.story.ring': 'Kumquat\'s collar rings again! A wave of light runs from the lantern tree down every lane, and every stall puffs its steam.',
  'nightmarket.story.told': 'Kumquat hums and curls up by her stall. The whole market glows a little warmer.',
  'nightmarket.prompt.crate': 'E — look in the crate',
  'nightmarket.prompt.bell': 'E — nudge the bell out from behind the tank',
  'nightmarket.prompt.ring': 'E — hang the bell on Kumquat\'s collar',
  'nightmarket.item.bell': 'Kumquat\'s little bell',
});
addPhrases(NIGHTMARKET_LINES);
