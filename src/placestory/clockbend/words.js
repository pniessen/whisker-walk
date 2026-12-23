// Clockbend's story, "The Quiet Clock": every line it says. Lazy: the story brings it. The same in both word sets (none names the series: a cat, a raven, a key and a clock), so the word sets carry
// no entry of their own (Hollow's way, src/placestory/hollow/words.js). Nobody here talks: Tuppence points and hums, the raven turns its head and flaps; these are the world's lines.
import { addPhrases } from '../../clanphrases.js';

export const CLOCKBEND_LINES = Object.freeze({
  'clockbend.story.look': 'Tuppence sits at the bus stop. Across the river, the clock on the tower has stopped, at five to four.',
  'clockbend.story.hello': 'Tuppence nods, and points her paw at the tower. Its hands are very still.',
  'clockbend.story.raven': 'The oldest raven at the keep turns its head to the river, and flaps away to the pebbles. Follow it.',
  'clockbend.story.landed': 'The raven lands on the pebbles by the river wall, and looks down. Something shines there.',
  'clockbend.story.chip': 'A blue and white china chip. You keep it safe.',
  'clockbend.story.button': 'A round button. You keep it safe.',
  'clockbend.story.key': 'A brass key, with a bit of river on it! Take it over the footbridge, to the court under the tower.',
  'clockbend.story.hook': 'The key goes on the little hook, on its post under the tower.',
  'clockbend.story.chime': 'The hands move! The clock chimes a soft little tune, and the grey sky brightens.',
  'clockbend.story.told': 'A rainbow over the river, and the clock keeps good time. Tuppence sits down, pleased.',
  'clockbend.prompt.hello': 'E — say hello to Tuppence',
  'clockbend.prompt.raven': 'E — ask the oldest raven',
  'clockbend.prompt.hook': 'E — hang the key on the hook',
  'clockbend.prompt.key': 'E — pick up the brass key',
});
addPhrases(CLOCKBEND_LINES);
