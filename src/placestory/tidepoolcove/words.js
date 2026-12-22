// Button's New House: every line the story says. Lazy: the story brings it. The same in both word sets (none names the series: a hermit crab, shells and a pool), so the word sets carry no entry of their own
// (Burdock's way, src/placestory/hollow/words.js). Nobody talks: Button squeaks, hums and hops, and these are the world's lines, in words. No foreign word and no name but Button's (the owner's pick, 2026-12-21).
import { addPhrases } from '../../clanphrases.js';

export const TIDEPOOLCOVE_LINES = Object.freeze({
  'tidepoolcove.story.look': 'Button the hermit crab waits by his rock pool. He looks at you, and at his shell.',
  'tidepoolcove.story.peek': 'You peer into the pool. Squeeze, squeak! Button’s shell is far too tight.',
  'tidepoolcove.story.shells': 'Three shells lie on the dry sand today. Bring them to Button, one at a time.',
  'tidepoolcove.story.big': 'Too big! Button vanishes inside the shell, then peeks out.',
  'tidepoolcove.story.wobbly': 'Too wobbly! Button rocks about, and the shell slides off.',
  'tidepoolcove.story.right': 'Just right! Button hums and does a little hop.',
  'tidepoolcove.story.fit': 'Button steps into his new house. His old shell stays in the pool, and a tiny young crab moves in.',
  'tidepoolcove.story.told': 'Two crabs with two good homes. The tide goes in and out, and Button hums.',
  'tidepoolcove.prompt.peek': 'E — peek into Button’s pool',
  'tidepoolcove.prompt.show': 'E — show Button the shell',
});
addPhrases(TIDEPOOLCOVE_LINES);
