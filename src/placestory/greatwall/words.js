// Momo and the Cold Beacons: every line the story says. Lazy: the story and the start card bring it. The same in both word sets (none names the series: a wall-keeper's cat, three beacons and a magpie), so the
// word sets carry no entry of their own. No real name, no real writing and no fact about the real wall is in them: the beacons are a greeting, never an alarm (design section 6).
// FLAGGED for a native-speaker check: the name Momo (settled by the owner on 2026-12-19, checked with a native speaker; it is the only word of another language here, in its Latin spelling only).
import { addPhrases } from '../../clanphrases.js';

export const GREATWALL_STORY_LINES = Object.freeze({
  'greatwall.story.hello': 'A small, ink-dark cat sits by the Gate, looking up at the wall. This is Momo, the wall-keeper’s cat.',
  'greatwall.story.meet': 'Momo mews hello. The three beacons on her wall went out last winter, and the towers have so many stairs. Will you light them for her?',
  'greatwall.story.follow': 'All three beacons burn! Momo has trotted off along the shoulder, and a magpie hops on ahead. Follow the magpie.',
  'greatwall.story.hop': 'The magpie bobs her head and hops on, as if to say: this way.',
  'greatwall.story.watch': 'Momo sits at the end of the ridge and watches her whole wall glow. She purrs, and you sit down beside her.',
  'greatwall.story.pat': 'Momo leans against you and purrs.',
  'greatwall.story.mew': 'Momo mews back from the Gate.',
  'greatwall.story.chatter': 'The magpie chatters, and hops a little further.',
  'greatwall.nudge.meet': 'Momo is sitting by the Gate, at the foot of the wall. Walk up and say hello.',
  'greatwall.nudge.light': 'Climb a tower’s stair and press E at its beacon. Momo will wait.',
  'greatwall.nudge.follow': 'Follow the magpie along the shoulder to the end of the ridge. Momo is waiting there.',
  'greatwall.prompt.hello': 'E — Say hello to Momo',
  'greatwall.prompt.pat': 'E — Pat Momo',
});
addPhrases(GREATWALL_STORY_LINES);
