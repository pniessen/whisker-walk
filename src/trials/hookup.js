// What a walk hands the trial runner (src/game/trialhook.js startTrials calls runnerOpts once the chunk has come), and when a
// moment is quiet enough for the offer. In the lazy chunk, so start-up carries none of it.

import { trialOfferDue } from '../game/trialhook.js';
import { growSeam } from '../catstats/seam.js';

/** @typedef {import('../types/trials.js').TrialRunnerOpts} TrialRunnerOpts */
/** @typedef {import('../types/trials.js').TrialWalk} TrialWalk */
/** @typedef {import('../types/trials.js').TrialHookCtx} TrialHookCtx */

// Review Focus #1: the offer waits for a quiet moment. Not mid-hop or on a crossing (the traversal is busy), not in a
// pounce's air, not over the pause card, the story card, another card, a fight or a place job's box.
/** @param {{ traversalBusy?: boolean, grounded?: boolean, cardOpen?: boolean, paused?: boolean, fighting?: boolean, jobBoxOpen?: boolean, storyCardOpen?: boolean }} f @returns {boolean} */
export function quietMoment({ traversalBusy = false, grounded = true, cardOpen = false, paused = false, fighting = false, jobBoxOpen = false, storyCardOpen = false }) {
  return !traversalBusy && grounded && !cardOpen && !paused && !fighting && !jobBoxOpen && !storyCardOpen;
}

// Those facts, read off a live walk: the session's rigs, the player (hopY: a pounce's air; engaged: false while paused),
// main.js's overlay (not hidden while a card is up; the pause card is its #btn-resume) and the skill-unlock card queue
// (game/celebrate.js). A place job's box is up while the job runs and until its finish box has gone (jobs/live.js).
/** @param {Partial<TrialWalk> | null | undefined} s @param {Pick<TrialHookCtx, 'player' | 'overlay' | 'celebration'>} w */
export function walkQuietFacts(s, { player = null, overlay = null, celebration = null }) {
  const job = s?.job;
  // a job whose current step waits on the trial (offerOk: the Rooftops' Long Leap job, step 3) leaves the offer's way clear: its box is not "a job in the way"
  const waitsOnTrial = !!job?.active && job.recipe?.steps?.[job.run?.index ?? -1]?.offerOk === true;
  return {
    traversalBusy: !!s?.traversal?.busy,
    grounded: !((player?.hopY ?? 0) > 1e-6),
    paused: player?.engaged === false || !!overlay?.querySelector?.('#btn-resume'),
    storyCardOpen: !!s?.storyCard?.isOpen?.(),
    fighting: !!s?.fight || !!s?.clanFight?.uiShowing,
    jobBoxOpen: !!job && !waitsOnTrial && (!!job.active || (!!job.done && !job.over)),
    cardOpen: !!s?.findCard || !!s?.crossing || !!s?.walkingOn || (celebration?.pending ?? 0) > 0 || (!!overlay?.classList && !overlay.classList.contains('hidden')),
  };
}

// createTrialRunner's options for this walk. `solo()` is asked again each time: cat two can join a walk under way.
/** @param {TrialWalk} session @param {TrialHookCtx} ctx @param {() => boolean} solo @param {readonly import('../types/trials.js').Course[]} [extraCourses] this place's movement-skill courses (src/trials/places.js) @returns {TrialRunnerOpts} */
export function runnerOpts(session, ctx, solo, extraCourses = []) {
  const { progression, areaId, hud, onPass, player } = ctx;
  return {
    scene: session.scene, hud, cat: session.cat, player, session, hopOf: (id) => /** @type {{ traversal?: { hops?: { id: string; x0: number; z0: number; y0: number; x1: number; z1: number }[] } }} */ (session.areaData ?? {}).traversal?.hops?.find((h) => h.id === id) ?? null, extraCourses, crossingOf: (id) => /** @type {{ traversal?: { crossings?: { id: string; ends: { x: number; y: number; z: number }[] }[] } }} */ (session.areaData ?? {}).traversal?.crossings?.find((c) => c.id === id) ?? null, perches: /** @type {{ perches?: { x: number; z: number; y: number }[] }} */ (session.areaData ?? {}).perches ?? [], traversal: session.traversal, areaId, state: progression.state, ground: session.ground,
    reducedMotion: !!session.reducedMotion, input: { doc: globalThis.document, win: globalThis.window, nav: globalThis.navigator },
    onPass: (id) => { growSeam.feat?.(/** @type {import('../types/save.js').State} */ (progression.state), 'trial', false, id); onPass(id); }, // a passed trial grows its stat, before the skill's save
    holdOffer: () => !!session.trialStory?.holdOffer(), onFail: () => session.trialStory?.failed(), // a place story running here (src/placestory/lighthouse/)
    offerDue: trialOfferDue(progression.state, areaId, { solo: solo() }), now: () => session.walkTime ?? 0,
    quiet: () => solo() && quietMoment(walkQuietFacts(session, ctx)),
  };
}
