// The Fjord story's lines: every one the story says. Lazy: the story brings it. The same in both word sets (none names the series: an otter, a fish, a float, a rack), so the word sets carry no entry of their own
// (Burdock's way, src/placestory/hollow/words.js). Nobody here talks: Tangle points, hums and nods; these are the world's lines, in words. No foreign word, no real name, no real writing.
import { addPhrases } from '../../clanphrases.js';

export const FJORD_LINES = Object.freeze({
  'fjord.story.look': 'Tangle, the broad otter in the red neckerchief, sits by the boathouse door and hums. Over Tangle\'s head floats a little fish.',
  'fjord.story.met': 'Tangle nods slowly and points a paw at the drying racks. The morning boat\'s fish lie by the crate, and the racks have empty hooks.',
  'fjord.story.hang': 'The fish goes on the hooks, and the rack fills up.',
  'fjord.story.racks': 'All three racks are full. Tangle hums, and the gulls settle on the bars to watch.',
  'fjord.story.floats': 'Tangle points a paw down the west bank. Something round and green glints in the grass.',
  'fjord.story.float': 'A glass float, round and green and cool. It goes on the boathouse rail.',
  'fjord.story.rail': 'Three glass floats shine on the rail. Tangle points up the shelf path, toward the sound of falling water.',
  'fjord.story.ledge': 'Behind the falling water the whole fjord lies below. Splash! A ring spreads on the water, and the far wall hums back. The fjord answers.',
  'fjord.story.told': 'Fish on the racks, floats on the rail, and the walls still humming. The drying day is done, and Tangle is glad.',
  'fjord.prompt.greet': 'E — say hello to Tangle',
  'fjord.prompt.fish': 'E — hang the fish on the rack',
  'fjord.prompt.take': 'E — pick up a silver fish',
  'fjord.prompt.float': 'E — pick up the glass float',
  'fjord.item.fish': 'a silver fish',
});
addPhrases(FJORD_LINES);
