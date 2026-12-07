// The skill trial's words (the runner's pop-ups and cards). Registered when the lazy trial chunk loads, so start-up carries
// none of them. They read the same in both word sets; a set's own PHRASES would still override any of them.
import { addPhrases } from '../clanphrases.js';

export const TRIAL_LINES = Object.freeze({
  // (icon, name): the skill's badge and name (runner: src/trials/index.js); no arguments reads as the pilot's Long Leap
  'trial.offer': (icon = '🏹', name = 'Long Leap') => `${icon} Level up ${name} now?`,
  'trial.replay': (icon = '🏹', name = 'Long Leap') => `${icon} Try the ${name} trial again?`,
  'trial.yes': 'Yes!',
  'trial.notnow': 'Not now',
  'trial.fail': 'Whoops! Try again?',
  'trial.fail.ground': 'You came down to the ground.',
  'trial.fail.time': 'The clock ran out.',
  'trial.fail.washed': 'A wave washed you back to the sand.',
  'trial.fail.hazard': 'Watch for the warning next time!',
  'trial.again': 'Again',
  'trial.stop': 'Stop',
  'trial.hoop': (/** @type {number} */ n, /** @type {number} */ total) => `Hoop ${n} of ${total}`,
  'trial.cheer': 'Nice leaping! 🎉',
  'trial.footer.keys': 'E or Enter: first button    Esc: second button',
  'trial.footer.pad': 'A: first button    B: second button',
});
addPhrases(TRIAL_LINES);
