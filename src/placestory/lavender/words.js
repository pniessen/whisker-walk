// The Lavender story's lines: every one the story says. Lazy: the story brings it. The same in both word sets (none names the series: a picker, bees, a basket, a bench), so the word sets carry no entry of their own
// (Silverleaf's way, src/placestory/silverleaf/words.js). Nobody here talks: the apprentice points and waves, the lead bee hums and the village bell rings; these are the world's lines, in words. No foreign word, no real name.
import { addPhrases } from '../../clanphrases.js';

export const LAVENDER_LINES = Object.freeze({
  'lavender.story.look': 'A warm, slow afternoon. The lavender picker waves a straw hat at a basket of cut lavender, and over the basket floats a little purple bunch.',
  'lavender.story.bunch': 'The bunch smells sweet and sleepy. The picker points to the barn, where the racks are waiting.',
  'lavender.story.hung': 'The bunch hangs on the rack, and the barn smells of summer. Then it goes quiet: the hive is empty. One bee hums over the garden.',
  'lavender.story.bee': 'The bee waits for you at every bend, and then hums on.',
  'lavender.story.found': 'The bee flies into the hollow olive tree by the hive, and a soft hum rises from inside. The bees are home, and they would like a quiet friend.',
  'lavender.story.sit': 'Sit still on the marked row, and the bees will come. Nothing hurries, and you can stand up whenever you like.',
  'lavender.story.sitting': 'You sit very still. The hum comes closer, and closer.',
  'lavender.story.settled': 'The bees settle on the lavender, and one tiny bee lands on your paw. It tickles, and it stays a moment. They will stay in the rows all afternoon.',
  'lavender.story.bench': 'The sun turns gold. Up on the top terrace, the bench looks over the hill village.',
  'lavender.story.told': 'A far-off bell rings from the village. The bees hum off home, the picker waves, and the slow afternoon is told.',
  'lavender.prompt.bunch': 'E — hang the bunch on the rack',
  'lavender.prompt.sit': 'E — sit still and let the bees come',
  'lavender.item.bunch': 'a bunch of cut lavender',
});
addPhrases(LAVENDER_LINES);
