// The Arches story's lines: every one the story says. Lazy: the story brings it. The same in both word sets (none names the series: a bighorn lamb, a wren, a rock, a shower, pools, a setting sun), so the word sets carry
// no entry of their own (Burdock's way, src/placestory/hollow/words.js). Nobody here talks: Rusk points, hums and nods; these are the world's lines, in words. No foreign word, no real name, no writing: "Rusk" is the design's
// own made-up name for the lamb.
import { addPhrases } from '../../clanphrases.js';

export const ARCHES_LINES = Object.freeze({
  'arches.story.look': 'The balloon has set down on the warm red rock. Far off by the fins, a little bighorn lamb called Rusk calls to you, and waits. The pools in the flats are dry.',
  'arches.story.ramp': 'Rusk hums. She points her round little horns at the fins and bounds ahead. The herd has gone up to wait for rain.',
  'arches.story.fins': 'You are over on the far side of the fins, and a soft chime rings. Somewhere a little brown wren begins to sing, a song that falls like water.',
  'arches.story.window': 'Behind the first fin is a window in the stone, just your size. Through it you see the herd, standing far off on the open rock with their heads up, waiting. Rusk nods at the sky.',
  'arches.story.wait': 'Rusk nods at the big rock that stands on a pillar of stone. Its shade is cool. White clouds are drifting in.',
  'arches.story.sat': 'You sit in the shade. The clouds come in, and soft rain begins to fall.',
  'arches.story.rain': 'The shower is gentle and short. The dry dishes in the rock fill with water, and a rainbow stands over the long arch.',
  'arches.story.pools': 'Rusk points at the pools. Tiny shrimp curl in the water, a tadpole wiggles, and a snail creeps by. The herd walks down to drink.',
  'arches.story.pool': 'You sit by a pool and watch the water. Something very small swims past.',
  'arches.story.frame': 'The herd has had a drink. Rusk points to a worn stone on the rim of the bowl, facing the tall arch. The sun is low.',
  'arches.story.told': 'The sun sinks into the arch, and the whole opening glows gold. Rusk steps into the light and nods at you. The herd is by the water. Rain came to the rocks.',
  'arches.prompt.sit': 'E — sit in the shade and wait for rain',
  'arches.prompt.pool': 'E — sit by the pool and look',
  'arches.prompt.frame': 'E — sit on the stone and watch the sun',
  'arches.prompt.window': 'E — look through the little window',
});
addPhrases(ARCHES_LINES);
