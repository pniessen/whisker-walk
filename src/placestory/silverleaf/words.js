// The Silverleaf story's lines: every one the story says. Lazy: the story brings it. The same in both word sets (none names the series: a harbour cat, a jar, a thread, a lamp), so the word sets carry no entry of their own
// (Burdock's way, src/placestory/hollow/words.js). Nobody here talks: Saffron points, hums and nods, and the hill rings; these are the world's lines, in words. No foreign word, no real name, no god, hero or monster: a lamp is a lamp.
import { addPhrases } from '../../clanphrases.js';

export const SILVERLEAF_LINES = Object.freeze({
  'silverleaf.story.look': 'Tonight the hill lights its old stone lamp. Saffron, the cream harbour cat, sits by the rope and taps a paw. Over her head floats a little jar.',
  'silverleaf.story.met': 'Saffron nods at the hill. The oil jar rolled through the gate of the Thread Garden, and a cat with a thread could fetch it. Up the grove path, then the stone steps.',
  'silverleaf.story.overlook': 'From the Overlook the whole garden lies open: low walls, round courts, and a little jar glinting in the stone bowl at the heart.',
  'silverleaf.story.thread': 'A blue thread follows her through the gate. It is only a trail home, and a wrong turn costs nothing.',
  'silverleaf.story.jar': 'The jar is warm and round, and smells of olives. Follow the blue thread back out.',
  'silverleaf.story.out': 'The jar has rolled out to the gate all by itself. Take it to Saffron.',
  'silverleaf.story.show': 'Saffron hums and bumps the jar with her nose. She trots off toward the amphitheatre, tail high.',
  'silverleaf.story.stage': 'Saffron waits on the stage by the old stone lamp.',
  'silverleaf.story.pour': 'The golden oil runs into the lamp, and a small flame wakes up. It lights once, and it stays.',
  'silverleaf.story.told': 'Saffron sits down beside it, the stone tiers glow, and the lamp burns on into the evening. Call from the middle of the stage, and the hill may call back.',
  'silverleaf.prompt.greet': 'E — say hello to Saffron',
  'silverleaf.prompt.jar': 'E — hand Saffron the jar',
  'silverleaf.prompt.lamp': 'E — pour the oil into the lamp',
  'silverleaf.item.jar': 'the little oil jar',
});
addPhrases(SILVERLEAF_LINES);
