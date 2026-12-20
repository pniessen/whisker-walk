// Burdock's Long Sleep, the first half: every line the story says. Lazy: the story brings it. The same in both word sets (none names the series: a hedgehog, a cart, apples and acorns), so the
// word sets carry no entry of their own (Zuri's way, src/placestory/savanna/words.js). Burdock never talks: these are the world's lines, her hum and her pointing in words.
import { addPhrases } from '../../clanphrases.js';

export const HOLLOW_LINES = Object.freeze({
  'hollow.story.look': 'Burdock the hedgehog hums under an apple tree. Her cart is empty. She looks up, then at you.',
  'hollow.story.shake': 'The apples tumble down! Three red apples lie in the grass.',
  'hollow.story.gust': 'A little gust shakes the tree, and the apples tumble down.',
  'hollow.story.cart': 'Three apples in the cart, and Burdock hums even louder.',
  'hollow.story.leaf': 'A first red leaf drifts down, and the cart has a little bell. Ting-a-ling!',
  'hollow.story.trail': 'Burdock points at a trail of acorns. It leads under the big old oak, to her door.',
  'hollow.story.acorn': 'Into the pantry it goes.',
  'hollow.story.full': 'The pantry shelf is full of acorns. Burdock hums, and a squirrel watches from the orchard.',
  'hollow.story.nut': 'The squirrel hops down, leaves a nut on the shelf, and scampers back to its tree.',
  'hollow.story.told': 'Burdock has her apples and a full pantry. She hums, round and happy, and the leaves keep falling.',
  'hollow.prompt.shake': 'E — hop and shake the tree',
  'hollow.prompt.cart': 'E — put the apple in the cart',
  'hollow.prompt.shelf': 'E — put the acorn on the shelf',
});
addPhrases(HOLLOW_LINES);
