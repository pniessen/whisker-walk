// The Lantern Walk: every line the story says. Lazy: the story brings it. The same in both word sets (none names the series: a keeper cat, lanterns, fireflies and a boardwalk), so the word sets carry no entry
// of their own (the Hollow's way, src/placestory/hollow/words.js). Brine never talks: she hums, points, nods and rings a little bell, and these are the world's lines. No foreign words.
import { addPhrases } from '../../clanphrases.js';

export const MANGROVEBOARDWALK_LINES = Object.freeze({
  'mangroveboardwalk.story.look': 'Brine the lantern cat hums beside a dark lantern. She points at it, then at you.',
  'mangroveboardwalk.story.first': 'The lantern glows. The sky turns a little warmer.',
  'mangroveboardwalk.story.near': 'Two lanterns glow. Brine points across the broken planks. Hop from root to root, to the next dark lantern.',
  'mangroveboardwalk.story.bend': 'The heron watches from its post. Two fireflies drift in to the new light.',
  'mangroveboardwalk.story.spur': 'The Fork glows. Brine points down the little low path. Its lantern is the next one.',
  'mangroveboardwalk.story.loop': 'The Fork glows. The tide is in today, so Brine points up to the high path, where a lantern waits.',
  'mangroveboardwalk.story.hut': 'One lantern is left, at the hut, at the end of the walk. Brine rings her little bell.',
  'mangroveboardwalk.story.told': 'The last lantern glows. Fireflies fill the roots, and Brine curls up in her hammock. The whole walk is lit.',
  'mangroveboardwalk.prompt.light': 'E — light the lantern',
});
addPhrases(MANGROVEBOARDWALK_LINES);
