// The Skills tab's line under a trial skill whose bar is full (src/ui/skillsheet.js, in the lazy kit): where its trial waits.
import { addPhrases } from './clanphrases.js';

export const TRIAL_READY_LINES = Object.freeze({
  'skills.trialready': 'Trial ready: look for 🏹 on the Rooftops or at Lighthouse Point',
});
addPhrases(TRIAL_READY_LINES);
