// What a walk hands the trial runner (src/game/trialhook.js startTrials calls runnerOpts once the chunk has come), and when a
// moment is quiet enough for the offer. In the lazy chunk, so start-up carries none of it.

import { trialOfferDue } from '../game/trialhook.js';
import { bus } from '../events.js';

/** @typedef {import('../types/trials.js').TrialRunnerOpts} TrialRunnerOpts */
/** @typedef {import('../types/trials.js').TrialWalk} TrialWalk */
/** @typedef {import('../types/trials.js').TrialHookCtx} TrialHookCtx */

// Review Focus #1: the offer waits for a quiet moment. Not mid-hop or on a crossing (the traversal is busy), not in a
// pounce's air, not over the pause card, the story card, another card, a fight or a place job's box, not in photo mode,
// not while a dog or a rival chases her.
/** @param {{ traversalBusy?: boolean, grounded?: boolean, cardOpen?: boolean, paused?: boolean, fighting?: boolean, jobBoxOpen?: boolean, storyCardOpen?: boolean, photo?: boolean, chased?: boolean }} f @returns {boolean} */
export function quietMoment({ traversalBusy = false, grounded = true, cardOpen = false, paused = false, fighting = false, jobBoxOpen = false, storyCardOpen = false, photo = false, chased = false }) {
  return !traversalBusy && grounded && !cardOpen && !paused && !fighting && !jobBoxOpen && !storyCardOpen && !photo && !chased;
}

// Those facts, read off a live walk: the session's rigs, the player (hopY: a pounce's air; engaged: false while paused),
// main.js's overlay (not hidden while a card is up; the pause card is its #btn-resume) and the skill-unlock card queue
// (game/celebrate.js). A place job's box is up while the job runs and until its finish box has gone (jobs/live.js).
// Photo mode is session.cameraMode; a chase is session.chasing (game/session.js).
/** @param {Partial<TrialWalk> | null | undefined} s @param {Pick<TrialHookCtx, 'player' | 'overlay' | 'celebration'>} w */
export function walkQuietFacts(s, { player = null, overlay = null, celebration = null }) {
  const job = s?.job;
  return {
    traversalBusy: !!s?.traversal?.busy,
    grounded: !((player?.hopY ?? 0) > 1e-6),
    paused: player?.engaged === false || !!overlay?.querySelector?.('#btn-resume'),
    storyCardOpen: !!s?.storyCard?.isOpen?.(),
    fighting: !!s?.fight || !!s?.clanFight?.uiShowing,
    jobBoxOpen: !!job && (!!job.active || (!!job.done && !job.over)),
    cardOpen: !!s?.findCard || !!s?.crossing || !!s?.walkingOn || (celebration?.pending ?? 0) > 0 || (!!overlay?.classList && !overlay.classList.contains('hidden')),
    photo: !!s?.cameraMode,
    chased: !!s?.chasing,
  };
}

// createTrialRunner's options for this walk. `solo()` is asked again each time: cat two can join a walk under way (the
// runner then ends an attempt quietly). settle() takes her off a perch as the game's own hop down does
// (game/interactactions.js: perched, the stick's hold, the drawn climb and its pose time), for the start and the finale's
// leap: a perch would hold her still and refuse every take-off (traversallive.js spotHere). A pause
// (the pause card, a crossing card: main.js and walkevents.js say it on the bus as 'player:lockchange', locked false) ends
// an attempt quietly. The finale's leap is the walk's own jump button (traversallive.js jump), pressed where she stands.
/** @param {TrialWalk} session @param {TrialHookCtx} ctx @param {() => boolean} solo @returns {TrialRunnerOpts} */
export function runnerOpts(session, ctx, solo) {
  const { progression, areaId, hud, onPass, note, player = null, audio = null, camera = null, touch = false } = ctx;
  return {
    scene: session.scene, hud, cat: session.cat, traversal: session.traversal, trav: /** @type {{ traversal?: TrialRunnerOpts['trav'] } | null | undefined} */ (session.areaData)?.traversal ?? null, player, camera, audio,
    areaId, state: () => progression.state, ground: session.ground,
    reducedMotion: !!session.reducedMotion, input: { doc: globalThis.document, win: globalThis.window, nav: globalThis.navigator, touch },
    onPass, offerDue: trialOfferDue(progression.state, areaId, { solo: solo() }), now: () => session.walkTime ?? 0,
    quiet: () => solo() && quietMoment(walkQuietFacts(session, ctx)),
    onPause: (fn) => bus.on('player:lockchange', (/** @type {{ locked?: boolean } | undefined} */ e) => { if (!e?.locked) fn(); }),
    jump: () => !!session.traversal.jump?.({ cat: session.cat, player, session }),
    solo, note,
    settle: () => {
      Object.assign(session, { perched: null, perchHold: null, climbT: 0 });
      if (player) { player.perchY = 0; player.startClimb?.(null); }
    },
  };
}
