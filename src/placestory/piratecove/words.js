// Old Marrow's Map: every line the story says. Lazy: the story brings it. The same in both word sets (none names the series: gulls, a ship, a map, a shell, a button, a coin), so the word sets carry no
// entry of their own (Burdock's way, src/placestory/hollow/words.js). Nobody here talks and nobody is seen: the gulls look and point, Old Marrow left his things, and these are the world's lines, in
// words for a young reader. No foreign word, no real name, no real writing: the map and the picture board are drawn in pictures, never in words.
import { addPhrases } from '../../clanphrases.js';

export const PIRATECOVE_LINES = Object.freeze({
  'piratecove.story.look': 'The gulls in their paper hats all look up at the old ship. Something is waiting on its deck.',
  'piratecove.story.map': 'An old map! It is Old Marrow\'s. It shows the ship, two rocks, a rope bridge and three red crosses. Cross number one glints by the tide pools.',
  'piratecove.story.x1': 'Cross number one! A pretty shell lies in the sand. It goes on Old Marrow\'s bench. The gulls look back at the ship, where cross number two glows by the hatch.',
  'piratecove.story.x2': 'Cross number two! A shiny brass button. It goes on the bench too. The last cross is on the far rock. Climb the boardwalk by the tall red pole, then walk over the rope bridge!',
  'piratecove.story.bridge': 'A gull on the rope rail shuffles over to make room. The bridge is steady. Walk on!',
  'piratecove.story.x3': 'Cross number three! A gold coin, and a little picture board of a gull and a paw. It is for whoever follows the gulls.',
  'piratecove.story.told': 'A wooden cat turns in the wind on the lookout mast, and three finds shine on Old Marrow\'s bench. The map stays on the table, and the gulls are glad.',
  'piratecove.prompt.map': 'E — open the old map',
  'piratecove.prompt.x1': 'E — look at the glinting sand',
  'piratecove.prompt.x2': 'E — look at the scratched plank',
  'piratecove.prompt.x3': 'E — look at the last red cross',
});
addPhrases(PIRATECOVE_LINES);
