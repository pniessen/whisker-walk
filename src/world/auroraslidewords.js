// The slide's lines (Aurora Ice Bay slice 2): the offer at the start mark, "Hop off" while she slides, the cheer at the finish and the gate count. A lazy file, imported by the slide's stage
// (never the landing or start-up): the lines join the phrase table (addPhrases) when the stage arrives. The same plain lines in both word sets; no series word and no banned word
// (test/aurora.contract.test.js checks both sets).
import { addPhrases } from '../clanphrases.js';
import { SLIDE_KEYS as K } from './auroraslideplan.js';

export const SLIDE_LINES = Object.freeze({
  [K.board]: 'Slide down the ice',
  [K.off]: 'Hop off',
  [K.name]: 'the Ice Slide',
  [K.cheer]: 'Wheee!',
  [K.gates]: 'Gold gates',
  [K.all]: 'Every gold gate! Wheee!',
});

addPhrases(SLIDE_LINES);
