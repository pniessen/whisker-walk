// The Great Wall's lines (slice 2): the prompts and what the beacons, the scroll, the portcullis, the magpie and the chimes say. The same plain lines in both word sets; no series word,
// no name (the wall's keeper has none yet: slice 3). The beacons are a greeting, never an alarm. "E — " is dropped on a phone and read as the pad's own button on a game pad (game/hud.js padFix).
// A lazy file, imported by greatwalllive.js, so by the place's life stage, never start-up. Every line is a fixed string or a number put into one: no player text reaches them.
import { addPhrases } from '../clanphrases.js';

export const GREATWALL_LINES = Object.freeze({
  'greatwall.beacon': 'E — Light the beacon',
  'greatwall.scroll': 'E — Take the scroll',
  'greatwall.shelf.put': 'E — Put the scroll on the shelf',
  'greatwall.shelf.up': 'E — Take the scroll on',
  'greatwall.magpie': 'E — Say hello to the magpie',
  'greatwall.chimes': 'E — Ring the wind chimes',
  'greatwall.arrive': 'The old beacons on this wall have gone cold. Climb a tower and light one!',
  'greatwall.lit': (/** @type {number} */ n) => (n <= 1 ? 'The beacon flares! The lamps along the wall begin to answer.' : n === 2 ? 'Another beacon glows! One more tower to go.' : 'The last beacon! The whole wall begins to glow.'),
  'greatwall.finale': 'The lamps run the whole length of the wall, and the far towers glow back. Hello, ridge!',
  'greatwall.gate.down': 'The portcullis is down. One cat stands on the stone plate at the tower\'s foot while the other climbs past.',
  'greatwall.gate.up': 'The portcullis rises! The way up is open.',
  'greatwall.scroll.took': 'You pick up the scroll. Carry it to the shelf in the first tower.',
  'greatwall.scroll.put': 'The scroll rests on the shelf. Pick it up again and take it on to the last tower.',
  'greatwall.scroll.on': 'Off you go, to the last tower!',
  'greatwall.scroll.done': 'The scroll is on its shelf in the last tower. Well carried!',
  'greatwall.magpie.0': 'The magpie bobs her head and chatters hello.',
  'greatwall.magpie.1': 'The magpie tilts her head, then hops along the wall.',
  'greatwall.chimes.0': 'The wind chimes ring softly.',
  'greatwall.chimes.1': 'Ting-a-ling! The chimes sway.',
});

addPhrases(GREATWALL_LINES);
