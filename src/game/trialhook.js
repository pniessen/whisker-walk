// Skill trials, the start-up half (docs/superpowers/specs/2026-12-03-skill-trials-design.md §3.3, §5, §6.3, §6.8):
// which trial to offer, and when its lazy chunk (src/trials/) is wanted. The rest (what the runner is handed, and when a
// moment is quiet enough for the offer) is in the chunk, src/trials/hookup.js, so start-up carries none of it.
// Kept tiny: it imports only pure start-up modules, and reaches src/trials/ through import() alone
// (test/trialhook.test.js pins that; scripts/buildjson.mjs fails a build that folds the chunk into start-up).

import { trialReady, hasSkill, TRIAL_SKILL_IDS } from '../skills.js';
import { coop } from '../coopseam.js';
import { TRIAL_LIVE } from '../trialswitch.js';

/** @typedef {import('../types/trials.js').TrialWalk} TrialWalk */
/** @typedef {import('../types/trials.js').TrialHookCtx} TrialHookCtx */

// The places that hold a course for each trial skill: a copy of the chunk's COURSE_AREAS_FOR, so start-up need not load
// the courses to ask (test/trialhook.test.js keeps the two equal).
/** @type {Readonly<Record<string, readonly string[]>>} */
export const COURSE_AREAS = Object.freeze({ 'long-leap': ['roofs', 'lighthouse'], 'spring-paws': ['neighborhood'], 'tightrope-tail': ['roofs'], 'sure-claws': ['park'], 'sea-legs': ['seaside'], 'fence-runner': ['farm'], 'long-zoomies': ['park'] });
// The skills whose place shows the want (the badge and the "can't") before her bar is full, so the chunk comes at every walk there (src/trials/wants.js).
const WANTED = new Set(['sea-legs', 'fence-runner', 'long-zoomies']);
// The same for a skill whose place shows the want in one of its two places only (Long Leap's lock is on the Rooftops, not at the lighthouse), as 'skill:place'.
const WANTED_AT = new Set(['long-leap:roofs']);

// The trial skills with a course in this place.
/** @param {string} areaId @returns {string[]} */
const coursedHere = (areaId) => TRIAL_SKILL_IDS.filter((id) => COURSE_AREAS[id]?.includes(areaId));

// The trial skill to offer here (its bar full, not yet held, a course in this place, a solo walk), or null.
/** @param {unknown} state @param {string} areaId @param {{ solo?: boolean }} [ctx] @returns {string | null} */
export function trialOfferDue(state, areaId, { solo = false } = {}) {
  return (solo && coursedHere(areaId).find((id) => trialReady(state, id))) || null;
}

// Whether this walk wants the trial chunk: an offer is due, a skill is held and this place has its course (the replay marker), or a want is to be seen.
/** @param {unknown} state @param {string} areaId @param {{ solo?: boolean }} [ctx] @returns {boolean} */
export function wantsTrialChunk(state, areaId, { solo = false } = {}) {
  return solo && coursedHere(areaId).some((id) => trialReady(state, id) || hasSkill(state, id) || WANTED.has(id) || WANTED_AT.has(`${id}:${areaId}`));
}

/** @returns {Promise<typeof import('../trials/index.js')>} */
export const loadTrials = () => import('../trials/index.js');

// At walk start (walk.js): hang the trial on the session. session.trial is the runner once its chunk has come (null until
// then, and on every walk that wants none); session.trialWake() asks again, and walk.js calls it after each leap tally, so
// a bar that fills mid-walk loads the runner then. Solo only: never with a roomSeed, never with cat two in (couch co-op).
/** @param {TrialWalk} session @param {TrialHookCtx} ctx */
export function startTrials(session, ctx) {
  const { sessionStore, progression, areaId, roomSeed, note, load = loadTrials } = ctx;
  session.trial = null;
  const solo = () => roomSeed === undefined && !coop.two;
  let loading = false; // from the first load on (a failed one may be asked again)
  session.trialWake = () => {
    if (loading || !sessionStore.isCurrent(session) || !wantsTrialChunk(progression.state, areaId, { solo: solo() })) return;
    loading = true;
    load().then((m) => Promise.resolve(m.placeCourses?.(areaId) ?? []).then((extra) => {
      if (sessionStore.isCurrent(session)) session.trial = m.createTrialRunner(m.runnerOpts(session, ctx, solo, extra)); // the place's own courses came with it
    })).catch((err) => { loading = false; note('trial', err); });
  };
  session.trialWake();
  // The want of each live trial skill she does not hold yet, in this place (its badge, its "can't" and its once-a-walk moment): a lazy file of its own.
  if (solo() && TRIAL_LIVE.some((id) => COURSE_AREAS[id]?.includes(areaId) && !hasSkill(progression.state, id))) {
    import('../trials/keywants.js').then((m) => m.startWants(session, ctx)).then((w) => { if (sessionStore.isCurrent(session)) session.wants = w; else w.dispose(); }).catch((err) => note('trial', err));
  }
}
