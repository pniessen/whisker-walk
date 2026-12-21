// The Cenote story's lines: every one the story says. Lazy: the story brings it. The same in both word sets (none names the series: a village cat, a cord, a hook, a handle, a bell), so the word sets carry no entry
// of their own (Burdock's way, src/placestory/hollow/words.js). Nobody here talks: Miel points, hums, nods and rings; these are the world's lines, in words. The one foreign word is Miel's name (Spanish for honey, the
// design's own placeholder, flagged for a native reader); no real person, no saint, no cross, no god: a bell is a village bell on a post.
import { addPhrases } from '../../clanphrases.js';

export const CENOTE_LINES = Object.freeze({
  'cenote.story.look': 'The village bell on its post has no rope, so nobody can call anybody. Miel, the round honey-coloured cat, sits beside it and looks up at the empty post. Over her head floats a little cord.',
  'cenote.story.met': 'Miel hums and nods down the lane. A sleepy dog lies by the blue door, on a coil of cord.',
  'cenote.story.dog': 'The dog sighs, rolls over, and goes back to sleep. The cord is free to take.',
  'cenote.story.cord': 'The cord hangs from the bell, and swings. Miel taps the post, then points at the low garden wall, where something iron glints.',
  'cenote.story.hook': 'The hook is fixed on the end of the cord. Miel hums, and points down the hill at the pool.',
  'cenote.story.floats': 'A wooden handle floats in the shallow water. Wade in, and carry it up the whole lane.',
  'cenote.story.handle': 'The wooden handle is warm from the sun. Miel is waiting at the post.',
  'cenote.story.ring': 'The bell swings and rings, once, plain and clear. A bird calls, swallows rise over the lane, and Miel nods. Now they will come.',
  'cenote.story.told': 'The bell keeps its cord. Press by the post whenever you like, and it rings.',
  'cenote.story.again': 'The bell rings, plain and clear.',
  'cenote.story.out': 'Someone has set it down near the post for you.',
  'cenote.prompt.greet': 'E — say hello to Miel',
  'cenote.prompt.cord': 'E — hang the cord on the bell post',
  'cenote.prompt.hook': 'E — hang the hook on the cord',
  'cenote.prompt.handle': 'E — hang the handle on the cord and ring the bell',
  'cenote.prompt.ring': 'E — ring the bell',
  'cenote.item.cord': 'a coil of cord',
  'cenote.item.hook': 'an iron hook',
  'cenote.item.handle': 'a wooden handle',
});
addPhrases(CENOTE_LINES);
