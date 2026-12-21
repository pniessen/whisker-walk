// The Canal Lock story's lines: every one the story says. Lazy: the story brings it. The same in both word sets (none names the series: a boat, a crank, a lock, a lantern, a cat), so the word sets carry no entry of their own
// (Burdock's way, src/placestory/hollow/words.js). Nobody here talks: Tansy purrs, points and nods; these are the world's lines, in words. No foreign words, no real names: Tansy and Wren are the design's own made-up names.
import { addPhrases } from '../../clanphrases.js';

export const CANALLOCK_LINES = Object.freeze({
  'canallock.story.look': 'The boat Wren is stuck below the lock, with lanterns for the evening party at the top. Tansy purrs and points at the reeds.',
  'canallock.story.crank': 'A red crank, lying in the reeds. Tansy nods at the lock.',
  'canallock.story.fit': 'The crank fits the windlass. Clank, clank. The gate stays shut: a lock is a staircase for boats, and it takes two to turn.',
  'canallock.story.wind': 'The windlass winds round, and the paddle opens. Water starts to gurgle.',
  'canallock.story.beam': 'The beam swings, slow and heavy. Now the windlass can turn.',
  'canallock.story.notyet': 'Not yet. It takes two: the windlass and the beam.',
  'canallock.story.water': 'Listen to the water! It climbs the lock wall, and the boat climbs with it. Tansy points up the steps.',
  'canallock.story.top': 'The water has carried the boat up. You walk up the steps beside it, to the top.',
  'canallock.story.lamp': 'A lantern glows. Wren\'s lanterns light the towpath, one by one.',
  'canallock.story.lamps': 'All the lanterns glow along the towpath. Tansy trots off to the cottage, and looks back at you.',
  'canallock.story.supper': 'Tansy\'s supper bowl is full. She purrs, and the evening party can begin.',
  'canallock.story.told': 'Boat and lanterns, up the staircase of water. A good day at the lock.',
  'canallock.prompt.fit': 'E — fit the crank on the windlass',
  'canallock.prompt.wind': 'E — wind the windlass',
  'canallock.prompt.beam': 'E — push the beam',
  'canallock.prompt.lamp': 'E — light the lantern',
  'canallock.prompt.bowl': 'E — fill Tansy\'s supper bowl',
  'canallock.item.crank': 'a red crank',
});
addPhrases(CANALLOCK_LINES);
