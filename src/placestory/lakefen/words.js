// Glim's Light (Lake and Fen at Dusk, stages 1 and 2): every line the story says. Lazy: the story and the start card bring it. The same in both word sets (none names the series: a firefly, lanterns and lily pads),
// so the word sets carry no entry of their own. Glim herself says nothing: she speaks in blink bubbles (lakefenlife.js), and these lines are what the cat sees.
import { addPhrases } from '../../clanphrases.js';

export const LAKEFEN_LINES = Object.freeze({
  'lakefen.story.call': 'A tiny firefly called Glim sits by a paper lantern that will not light. Meow softly, and see who answers.',
  'lakefen.story.answer': 'Far off across the reeds, one little spark winks back.',
  'lakefen.story.spark': 'The spark settles on a reed. Pick it up gently and carry it to Glim’s big lantern.',
  'lakefen.story.lit': 'The big lantern glows! Glim blinks a spark of thanks. More sparks are resting on the lily pads in the east pool.',
  'lakefen.story.pad': 'Wade out, or hop from pad to pad with the jump button. A splash is only a splash: nothing is lost.',
  'lakefen.story.small': 'The little lantern glows, and the planks ahead light up.',
  'lakefen.story.rest': 'Every lantern along the boardwalk is lit. Glim blinks two dots of thanks beside the big one.',
  'lakefen.nudge.call': 'Try a soft meow. Somebody out in the reeds is listening.',
  'lakefen.nudge.reed': 'Look for the little spark glowing on a reed, near the boardwalk.',
  'lakefen.nudge.bring': 'Carry the spark to the big lantern at the end of the boardwalk.',
  'lakefen.nudge.pad': 'The sparks are sitting on the lily pads in the east pool. Wade or hop out to one.',
  'lakefen.nudge.lantern': 'Take the spark to the next little lantern along the boardwalk.',
  'lakefen.prompt.big': 'E — set the spark in the big lantern',
  'lakefen.prompt.small': 'E — set the spark in the little lantern',
});
addPhrases(LAKEFEN_LINES);
