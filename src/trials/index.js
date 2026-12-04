// The skill trials' lazy entry (docs/superpowers/specs/2026-12-03-skill-trials-design.md): game/trialhook.js loads it
// with import() when a walk wants a trial, and hangs the runner on session.trial. Never in start-up
// (scripts/buildjson.mjs TRIAL_ENTRY_MODULES).
//
// The runner is a stand-in for now: Task 6 of docs/superpowers/plans/2026-12-03-skill-trials.md fills it in (the offer
// pop-up, the start marker, the hoops, the clock ring, the fail card and the pass).

/** @typedef {import('../types/trials.js').TrialRunnerOpts} TrialRunnerOpts */
/** @typedef {import('../types/trials.js').TrialRunner} TrialRunner */

// What the walk hands the runner, and when a moment is quiet enough for the offer (game/trialhook.js asks for these).
export { runnerOpts, quietMoment, walkQuietFacts } from './hookup.js';
// The hazards, their props and the soft tumble (Task 7), for the runner.
export { createHazards } from './hazards.js';
export { createTumble } from './tumble.js';

/** @param {TrialRunnerOpts} _opts @returns {TrialRunner} */
export function createTrialRunner(_opts) {
  return {
    update(_dt) {},
    busy: false,
    dispose() {},
  };
}
