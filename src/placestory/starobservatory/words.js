// The Star Observatory story's lines: every one the story says. Lazy: the story brings it. The same in both word sets (none names the series: an owl, lamps, stars and the Moon), so the word sets carry no entry of their own
// (Burdock's way, src/placestory/hollow/words.js). The owl never needs real language: he nods, points and hums, and these are the world's lines for it. No foreign word, no real star name, no real person and no fact about astronomy.
import { addPhrases } from '../../clanphrases.js';

export const STAROBSERVATORY_LINES = Object.freeze({
  'starobservatory.story.look': 'An owl keeps the old star house on the hill. The path is dark. He nods at you, and at the first stone.',
  'starobservatory.story.first': 'Your paws wake the first lamp stone. It glows warm, and it stays lit.',
  'starobservatory.story.half': 'Halfway up! The path behind you glows.',
  'starobservatory.story.lamps': 'The last lamp is lit, and the dome glows. The owl hums and points up. A star waits in the sky.',
  'starobservatory.story.star1': 'The star shines, round and white, and it stays lit. The owl hums.',
  'starobservatory.story.star2': 'Another star! The owl hums a little higher, and points to the next stone.',
  'starobservatory.story.star3': 'Three stars shine, and the chart table glows softly. Look: something is blinking on the Moon.',
  'starobservatory.story.moon': 'A small light blinks on the Moon, slow and steady. The owl points at it, then at you.',
  'starobservatory.story.told': 'Every lamp blinks, and the Moon blinks back. The owl nods. Goodnight, little cat. The bench by the pond is a warm place to rest.',
  'starobservatory.prompt.star': 'E — look at the star through the tube',
  'starobservatory.prompt.moon': 'E — blink your lamps back at the Moon',
});
addPhrases(STAROBSERVATORY_LINES);
