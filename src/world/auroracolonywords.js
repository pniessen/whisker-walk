// The colony's lines (Aurora Ice Bay slice 3): the four beats of Fizz's day, the seal pup's hello and the lookout's offer. A lazy file, imported by the colony's stage (never the landing or
// start-up): the lines join the phrase table when the stage arrives. The same plain lines in both word sets; no series word and no banned word (test/aurora.contract.test.js checks both).
import { addPhrases } from '../clanphrases.js';
import { COLONY_KEYS as K } from './auroracolonyplan.js';

export const COLONY_LINES = Object.freeze({
  [K.watch]: 'The colony slides in a line! Little Fizz just watches.',
  [K.lip]: 'Fizz shuffles right up to the edge.',
  [K.tumble]: 'Fizz slides a little way, and tumbles softly!',
  [K.full]: 'Fizz slides all the way, last in line! Hooray!',
  [K.pup]: 'Say hello to the seal pup',
  [K.pupHappy]: 'The seal pup flaps happily.',
  [K.lights]: 'Watch the northern lights',
  [K.lightsGlow]: 'The whole sky glows green and rose.',
});

addPhrases(COLONY_LINES);
