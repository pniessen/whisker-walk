// The Alpine story's lines: every one the story says. Lazy: the story brings it. The same in both word sets (none names the series: a cow, a goat, a bell, a cheese), so the word sets carry no entry of their own
// (Burdock's way, src/placestory/hollow/words.js). Nobody speaks: the cheesemakers wave and point, the animals ring; these are the world's lines, in words. The only names are the spec's own (Bruna, Heidi), flagged in the PR for a native-speaker check.
import { addPhrases } from '../../clanphrases.js';

export const ALPINE_LINES = Object.freeze({
  'alpine.story.look': 'The cheesemaker waves and points up the slope. A bell rings far away. Follow the sound.',
  'alpine.story.found1': 'Bruna the cow wandered up here. Her bell clinks in the grass.',
  'alpine.story.found2': 'Heidi the goat wandered up here, bell and all.',
  'alpine.story.found3': 'The tan cow is here, and her bell goes clank, clank.',
  'alpine.story.call1': 'Bruna looks up and follows you. Walk her to the pasture gate.',
  'alpine.story.call2': 'Heidi trots along behind you. Back to the pasture gate.',
  'alpine.story.call3': 'The tan cow ambles after you. Home to the pasture gate.',
  'alpine.story.home1': 'Bruna is home in the pasture. The cheesemaker turns a new cheese.',
  'alpine.story.home2': 'Heidi is home. The fountain begins to sparkle, and the second cheesemaker waves hello.',
  'alpine.story.home3': 'All three are home. The village bell rings out across the meadows.',
  'alpine.story.next2': 'Another bell rings, higher up, from the mid meadow.',
  'alpine.story.next3': 'One more bell, from the far east meadow.',
  'alpine.story.thanks': 'The cheesemakers wave. The village thanks you.',
  'alpine.prompt.call1': 'E — call Bruna',
  'alpine.prompt.call2': 'E — call Heidi',
  'alpine.prompt.call3': 'E — call the tan cow',
});
addPhrases(ALPINE_LINES);
