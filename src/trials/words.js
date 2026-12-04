// The words of a skill trial (docs/superpowers/specs/2026-12-03-skill-trials-design.md §3.3-3.5): the offer pop-up, the
// fail card, their key and pad hints, the clock ring's label and a replay's cheer. A lazy file in the trial chunk: they join
// the phrase table (src/clanphrases.js, addPhrases) when the chunk arrives (src/trials/runner.js), so the start-up download
// does not carry them. They name no clan, place or series word (a skill's name is its own word, src/skills.js), so they are
// the same in every word set: test/trials.runner.test.js reads them under both. Short, one sentence each, for a child.
export const LINES = Object.freeze({
  // the offer (spec §3.3), and the replay marker's (spec §6.3)
  'trial.offer': (skill) => `🏹 Level up ${skill} now?`,
  'trial.offer.replay': (skill) => `Try the ${skill} trial for fun?`,
  'trial.yes': 'Yes!',
  'trial.notnow': 'Not now',
  // the fail card (spec §3.5)
  'trial.fail': 'Whoops! Try again?',
  'trial.again': 'Again',
  'trial.stop': 'Stop',
  // under the buttons: which key or pad button answers (none on a touch screen)
  'trial.keys': (yes, no) => `Enter: ${yes} · Q: ${no}`, // Q or Escape (Escape is the browser's under pointer lock)
  'trial.pad': (yes, no) => `Ⓐ ${yes} · Ⓑ ${no}`,
  // the clock ring, for a screen reader (it shows no numbers)
  'trial.clock': 'Time left',
  // a replay passed (the skill was held already): a small cheer, nothing new granted
  'trial.again.passed': (skill) => `${skill} trial done again! 🏹`,
});
