// The Quiet Chimes: every line the story says. Lazy: the story brings it. The same in both word sets (none names the series: a grove, a frog, a heron, a basket, three wind-chimes), so the word sets carry no entry of their own
// (Burdock's way, src/placestory/hollow/words.js). Nobody talks: the frog hops, the heron lifts, the tabby stretches and the chimes ring; these are the world's lines, in words. No foreign word and no name is used.
import { addPhrases } from '../../clanphrases.js';

export const BAMBOO_LINES = Object.freeze({
  'bamboo.story.look': 'The grove is very quiet. Three posts hold three empty hooks, and the wind has nothing to play.',
  'bamboo.story.frog': 'The frog blinks, hops onto a lily pad, and points its nose at the reeds. A little bamboo chime lies there.',
  'bamboo.story.heron': 'The heron lifts off its post, glides to the pond, and wades in. A chime hangs where it stood.',
  'bamboo.story.tabby': 'The tabby stirs and stretches, walks out of her basket, and curls up by the rail. A chime was under her all along.',
  'bamboo.story.hang1': 'The first chime goes on its hook. Tock-ring. A little gust makes it sway.',
  'bamboo.story.hang2': 'The second chime joins the first. Two soft notes, in a pair.',
  'bamboo.story.hang3': 'The third chime! The wind picks up and plays three notes, slow and soft.',
  'bamboo.story.told': 'The heron is back on its post, the frogs sing, and the tabby purrs. The grove is quiet no more.',
  'bamboo.prompt.hang': 'E — hang the chime on the hook',
  'bamboo.prompt.sit': 'E — sit by the basket',
  'bamboo.item.chime': 'a bamboo chime',
});
addPhrases(BAMBOO_LINES);
