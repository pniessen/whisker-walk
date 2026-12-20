// The canyon story's lines: every one the story says. Lazy: the story brings it. The same in both word sets (none names the series: water, stones, a jar, a lamp, a fox cub), so the word sets carry no entry of their own
// (Burdock's way, src/placestory/hollow/words.js). Nobody here talks: the fox cub points and the stones hum; these are the world's lines, in words. The last two are the postcard (a made-up place, no real name).
import { addPhrases } from '../../clanphrases.js';

export const CANYON_LINES = Object.freeze({
  'canyon.story.look': 'The lamp on the wall at the canyon\'s end has gone out. A fox cub points at a glint on the water.',
  'canyon.story.glint': 'A glint of water. The cub trots on along the channel.',
  'canyon.story.rim': 'The channel runs into the cistern. The cub points at its rim stone.',
  'canyon.story.brim': 'Water fills the cistern, and the stones on the terrace begin to hum.',
  'canyon.story.tune': 'The stones hum a tune, one after another. Touch them back in the same order.',
  'canyon.story.stone': 'The stone answers, soft and low.',
  'canyon.story.dim': 'The stones go quiet, then hum their tune again.',
  'canyon.story.door': 'The last stone rings, and a lamp bowl glows by the hall door. The cub points down the canyon, at a jar.',
  'canyon.story.jarDown': 'The jar stands on the terrace. The cub nods at the lamp on the wall.',
  'canyon.story.lamp': 'The lamp glows, and warm light runs down the wall. The canyon is not dark any more.',
  'canyon.story.postcard': 'A postcard: long ago, people carved homes into sandstone and brought water along channels to cisterns.',
  'canyon.story.lookfor': 'Look for the channel along the wall: it still leads the way.',
  'canyon.prompt.rim': 'E — touch the rim stone',
  'canyon.prompt.stone': 'E — touch the stone',
  'canyon.prompt.jar': 'E — set the jar down',
  'canyon.prompt.lamp': 'E — light the lamp',
});
addPhrases(CANYON_LINES);
