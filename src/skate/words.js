// The skateboard's lines. A lazy file, with the board (never start-up). The same plain words in both word sets.
import { addPhrases } from '../clanphrases.js';

export const SKATE_LINES = Object.freeze({
  'skate.on': 'Hop on the skateboard',
  'skate.off': 'Hop off',
  'skate.edge': 'The board won’t roll on grass.',
  'skate.water': 'The board won’t roll into water.',
  'skate.tricks': 'Try a trick: the jump, meow and camera buttons! Pull back to stop.',
});

addPhrases(SKATE_LINES);
