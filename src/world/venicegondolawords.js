// The gondola's lines. A lazy file (imported by the ride's live, so by Venice's stage chunk, never start-up). The same plain lines in both word sets.
import { addPhrases } from '../clanphrases.js';

export const GONDOLA_LINES = Object.freeze({
  'venice.gondola.board': 'Ride the gondola',
  'venice.gondola.off': 'Hop off',
  'venice.gondola.bridge': 'Hop off after the bridge',
  'venice.gondola.call': 'Call the gondola',
  'venice.gondola.coming': 'The gondola is on its way',
  'venice.gondola.called': 'Here it comes!',
  'venice.gondola.land': 'What a lovely ride!',
});

addPhrases(GONDOLA_LINES);
