// The Jammed Windmill: every line the story says, one for every step (so a young reader is told what to do next in words as well as pictures). Lazy: the story brings it. The same in both word sets (none names the
// series: a milk bar cat, a pony, a windmill), so the word sets carry no entry of their own (the Hollow's way, src/placestory/hollow/words.js). The animals never talk: they point, hum, nod and purr, and these are
// the world's lines. No foreign words and no names but the design's (Saffron, Chaparral).
import { addPhrases } from '../../clanphrases.js';

export const TUMBLEFORD_LINES = Object.freeze({
  'tumbleford.story.quiet': 'The street is very quiet. Saffron, the Milk Bar cat, calls from the porch. Walk over to her.',
  'tumbleford.story.point': 'Saffron points at the far windmill. Its wheel is still! Go to Chaparral, the old pony, at the corral gate.',
  'tumbleford.story.walk': 'Chaparral nods and sets off for the windmill. Walk along with the old pony.',
  'tumbleford.story.jam': 'A big tumbleweed is stuck in the windmill! Jump up close and pounce on it.',
  'tumbleford.story.free': 'Away it rolls! The wheel turns and the water runs. Walk back to Saffron on the porch.',
  'tumbleford.story.sit': 'Saffron purrs and pats the boards beside her. Sit and watch the street.',
  'tumbleford.story.told': 'The herd walks home to drink, and the sunset turns the town gold. Saffron purrs beside you.',
  'tumbleford.prompt.hello': 'E — say hello to Saffron',
  'tumbleford.prompt.pony': 'E — walk with Chaparral',
  'tumbleford.prompt.pounce': 'E — pounce on the stuck tumbleweed',
  'tumbleford.prompt.sit': 'E — sit beside Saffron',
});
addPhrases(TUMBLEFORD_LINES);
