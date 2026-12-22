// The ski trails' lines (cat ski area, slices 3 and 4): what to press at each sign at the top, the finish's cheer and the soft tumble's line. The lines for "Take the skis off", every gate, the paws and the goggles are the Bunny Run's (snowvilleskiswords.js). A lazy file, imported by the trails' live (snowvilletrailslive.js, so by the hill's stage chunk, never start-up). The same plain lines in both word sets;
// no series word and no banned word (dark, lost forever, trapped, stuck, collapse, scary, fall, crash, lost) in either; test/catskiarea.contract.test.js checks both.
import { addPhrases } from '../clanphrases.js';

export const TRAIL_LINES = Object.freeze({
  'snowville.trail.meadow': 'Ski the Meadow Way',
  'snowville.trail.fir': 'Ski the Fir Twist',
  'snowville.trail.hop': 'Ski Hop Hill',
  'snowville.trail.land': 'Swish! All the way down!',
  'snowville.trail.soft': 'Oof! Soft snow!',
});

addPhrases(TRAIL_LINES);
