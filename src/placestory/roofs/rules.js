// The Magpie's Stash: the story's state, pure. What is saved (the shared record, state.placeStories.roofs; no text):
//   step   1 she has seen the theft, 2 the nest is down, 3 done
//   flags  bits 0..2 walks waited without Long Leap (1, 3, 7: they only turn on), then FLAG below
//   slot 0 what she carries (MOUTH's index); slot 1 1 while this walk was counted as a waiting walk
import { hasSkill, trialReady } from '../../skills.js';

export const LEAP_JOB = 'roofs-long-leap'; // the Long Leap job's id (src/jobs/places/roofs.js)
// The Long Leap job done on this save (state.jobs.done, saved already: nothing new is written). Another cat of hers may have the trial ready without the skill.
const jobDone = (/** @type {import('../../types/save.js').State} */ state) => (state.jobs?.done?.[LEAP_JOB] ?? 0) > 0;

export const LEAP = 'long-leap';
export const FLAG = Object.freeze({ WAIT1: 1, WAIT2: 2, WAIT3: 4, LURED: 8, DOWN: 16, BELL: 32, EYE: 64, LOOKED: 128, COCK: 256 });
export const MOUTH = Object.freeze(['', 'foil', 'bell', 'eyepiece', 'cock']);
export const WINDY_WALK = 3; // the walk after the theft, without the skill, on which the nest blows down
const WAITS = Object.freeze([0, 1, 3, 7]);

export const waitsOf = (/** @type {number} */ flags) => (flags & 4 ? 3 : flags & 2 ? 2 : flags & 1 ? 1 : 0);
export const waitBits = (/** @type {number} */ n) => WAITS[Math.min(WINDY_WALK, n)];

// The weathercock is last: the magpie lets it go once the bell is home and the telescope has shown where it belongs.
export const released = (/** @type {{ flags: number }} */ st) => (st.flags & (FLAG.BELL | FLAG.LOOKED)) === (FLAG.BELL | FLAG.LOOKED);

// Whether the story is on a walk (a walk alone: the host sees to that). Long Leap's job is its front door (docs/superpowers/specs/2026-12-09-long-leap-job-design.md):
// the story starts once she HOLDS Long Leap, which the job's trial gives her, or has its trial ready on a save where the job is done (another cat), and no longer merely
// because the trial is ready (the job, offered then, comes first and ends with the leap onto this roof). A save that holds the skill already (the job is never offered to it), or that began the story before, keeps it exactly as it was.
// Once begun it goes on for whichever cat she walks, so nobody is left half way.
/** @param {import('../../types/save.js').State} state @param {{ step: number }} rec */
export const storyDue = (state, rec) => rec.step > 0 || hasSkill(state, LEAP) || (trialReady(state, LEAP) && jobDone(state));

/** @typedef {{ step: number, flags: number, mouth: string }} MagpieState */

// The record as a state, repaired: after two devices merge, the flags are both sides' but the slot is one side's.
/** @param {{ step: number, flags: number, slot: number[] }} rec @returns {MagpieState} */
export function readState(rec) {
  const st = { step: rec.step, flags: rec.flags, mouth: MOUTH[rec.slot[0] ?? 0] ?? '' };
  const has = (/** @type {number} */ bit) => (st.flags & bit) !== 0;
  const gone = {
    '': false,
    foil: has(FLAG.LURED) || has(FLAG.DOWN),
    bell: !has(FLAG.DOWN) || has(FLAG.BELL),
    eyepiece: !has(FLAG.DOWN) || has(FLAG.EYE),
    cock: !has(FLAG.DOWN) || has(FLAG.COCK) || !released(st),
  };
  if (gone[/** @type {keyof typeof gone} */ (st.mouth)]) st.mouth = '';
  return st;
}
