// The chairlift's lines (cat ski area, slice 2): what to press at the red mat, on the chair and at the top, and the one warm line each answers with. A lazy file, imported by the lift's live
// (snowvilleliftlive.js, so by the hill's stage chunk, never start-up). The same plain lines in both word sets; no series word and no banned word (dark, lost forever, trapped, stuck, collapse,
// scary, fall, crash, lost) in either; test/catskiarea.contract.test.js checks both.
import { addPhrases } from '../clanphrases.js';

export const LIFT_LINES = Object.freeze({
  'snowville.lift.board': 'Ride the lift',
  'snowville.lift.coming': 'Your chair is coming round',
  'snowville.lift.coming.said': 'Here it comes! Stand on the red mat and the chair will wait for you.',
  'snowville.lift.off': 'Back to the lodge',
  'snowville.lift.top': 'Hop! You rode all the way up. Look at the whole village!',
  'snowville.lift.home': 'Back at the lodge. Cosy toes!',
});

addPhrases(LIFT_LINES);
