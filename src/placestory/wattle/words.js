// The Wattle Creek story's lines: every one the story says. Lazy: the story brings it. The same in both word sets (none names the series: a young kangaroo, a mob, a rock pool, a creek), so the word sets carry no entry of their own
// (Burdock's way, src/placestory/hollow/words.js). Nobody here talks: Dusty hums, points and nods, and the mob follows; these are the world's lines, in words. No foreign word, no real name and no real story is told:
// "kookaburra", "kangaroo" and "billabong" are the plain English words the design itself uses (flagged for a regional reader in the pull request).
import { addPhrases } from '../../clanphrases.js';

export const WATTLE_LINES = Object.freeze({
  'wattle.story.look': 'A kookaburra laughs from a ghost gum. Dusty, a young kangaroo, stands on the creek bank with her ears up, looking far away. Over her head floats a little ear.',
  'wattle.story.heard': 'Dusty tips her ears to the north-west and hums. Something is coming. She sets off up the dry creek, and the mob lifts its heads and follows.',
  'wattle.story.wait': 'Dusty stops and looks back at you, and the mob waits with her.',
  'wattle.story.seep': 'In the cool shade of Leaning Rock everyone stops. Down at the foot of the rock, something gurgles.',
  'wattle.story.thread': 'A thin silver thread slips out of the rock pool and runs down the dry creek, just ahead of you. It waits when you stop, and the mob hops after it.',
  'wattle.story.drink': 'The silver thread reaches the billabong, and the mud fills with water. The mob steps in, one by one, and drinks. Dusty looks back at you.',
  'wattle.story.told': 'You wade in beside Dusty. The water was far away, and your ears heard it first. The creek runs again.',
  'wattle.prompt.listen': 'E — listen with Dusty',
  'wattle.prompt.seep': 'E — listen at the foot of the rock',
  'wattle.prompt.wade': 'E — wade in beside Dusty',
});
addPhrases(WATTLE_LINES);
