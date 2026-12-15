// The skateboard's lines. A lazy file, with the board (never start-up). The same plain words in both word sets.
import { addPhrases } from '../clanphrases.js';

export const SKATE_LINES = Object.freeze({
  'skate.on': 'Hop on the skateboard',
  'skate.off': 'Hop off',
  'skate.edge': 'The board won’t roll on grass.',
  'skate.water': 'The board won’t roll into water.',
  'skate.tricks': 'Try a trick: the jump, kickflip and spin buttons! Pull back to stop.', // on a phone: the buttons say these words (touchui.js)
  'skate.tricks.keys': 'Try a trick: Space or A jumps, V or B flips, C or Y spins. Pull back to stop.', // keys and a pad
  // the three touch buttons while she rides: the word under each (label) and the screen-reader name (name)
  'skate.btn.jump': 'jump', 'skate.btn.kickflip': 'kickflip', 'skate.btn.spin': 'spin',
  'skate.name.jump': 'Jump', 'skate.name.kickflip': 'Kickflip', 'skate.name.spin': 'Spin',
});

addPhrases(SKATE_LINES);
