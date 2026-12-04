// THE LIVE TRIAL RUNNER (docs/superpowers/specs/2026-12-03-skill-trials-design.md §3.3-3.5, §6.3, §6.5, §6.8; the plan's
// Task 6 and its Amendment). One per walk in a course place (game/trialhook.js hangs it on session.trial), updated once a
// frame while the walk is engaged (main.js), disposed with the walk (game/walkend.js freeWalk). Nothing it does is saved:
// a pass goes through onPass (walk.js celebrateNewSkills: the one writer of state.skills), and that is all.
//
// THE PHASES (TrialRunner.phase):
//   'off'      no course here: an inert runner.
//   'idle'     the start marker glows (bright while the trial is ready, dimmer once the skill is held: a replay). The
//              offer is wanted at the runner's start when it is due (opts.offerDue), and again each time she walks onto
//              the marker (within MARKER_REACH of the start, on its level). It shows at the first quiet moment
//              (opts.quiet(): not mid-hop, on a crossing, in a pounce's air, over any card, in a fight, a job box, photo
//              mode or a chase; solo only, hookup.js).
//   'offer'    the pop-up: Yes! starts an attempt; Not now (or a pause, or OFFER_SECS unanswered) puts it away until she
//              walks onto the marker again. The next walk in either place offers it afresh (a new runner).
//   'running'  the hoops, the clock ring and the hazards are out and she is back at the start. Each frame (dt capped at
//              MAX_STEP, so a long frame cannot skip a hoop or eat the clock): the attempt's own clock moves on, the
//              hazards are posed for it and asked whether one hit her, and core.js judges the frame.
//   'tumble'   a hazard hit: the move under way is cancelled (the traversal's dispose() clears it and stays usable) and
//              the soft tumble (tumble.js) takes her down; the runner holds the player while it plays.
//   'failed'   the card "Whoops! Try again?": Again (the default) puts her back at the start with the attempt and its clock
//              fresh (settled off any perch: opts.settle); Stop ends the trial quietly. A fall to the ground or the clock
//              running out comes here at once.
//   'finale'   a pass: the hoops, hazards and ring go, onPass(skill) is called once (not on a replay: a small cheer
//              instead; one that throws is noted and the finale goes on), and as soon as the move under way has landed she takes the course's long gap (course.finale.gap)
//              at once, by the walk's own jump: a normal Long Leap, allowed now the skill is held. Then 'idle', the
//              marker dimmer.
// busy (the walk pauses goals, prompts and finds) is true from 'running' through 'finale'.
//
// ANSWERS: the card's buttons and keys (card.js), and the pad's A and B (or the touch pounce and meow buttons) through
// answer(name), which main.js's onAction handlers ask before the walk's own actions, as they ask the challenge pill: while
// the card is up, A is Yes! / Again and never also a pounce or a perch climb.
//
// ENDING QUIETLY (spec §3.5, Review Focus #2): Stop, a pause (the pause card, a crossing card: opts.onPause) and the walk
// ending (dispose(): Head home, changing place, a crossing to another area, the walk's end), and cat two joining (opts.solo()
// false: the trial is solo only) take away the hoops, the
// hazards' props, the ring and the card. Nothing is written: the offer stays ready. dispose() takes the marker and every
// listener too, and never calls the traversal (freeWalk has disposed it already).
//
// FRAME ORDER: main.js calls update() after player.update, so whatever the runner places (the tumble's fall, the start)
// is where she is drawn this frame, and player.update takes it from there next frame (perchY tells it her height over the
// ground; halt() stops whatever she was doing).

/** @typedef {import('../types/trials.js').TrialRunnerOpts} TrialRunnerOpts */
/** @typedef {import('../types/trials.js').TrialRunner} TrialRunner */
/** @typedef {import('../types/trials.js').TrialPhase} TrialPhase */
/** @typedef {import('../types/trials.js').TrialVec3} TrialVec3 */
/** @typedef {import('../types/trials.js').AttemptStatus} AttemptStatus */
/** @typedef {import('../types/trialhazards.js').TrialHop} TrialHop */

import { createAttempt } from './core.js';
import { coursesFor } from './courses.js';
import { createHazards } from './hazards.js';
import { createTumble } from './tumble.js';
import { createHoops, createStartMarker } from './hoops.js';
import { createTrialCard, createClockRing } from './card.js';
import { LINES } from './words.js';
import { addPhrases, phrase } from '../clanphrases.js';
import { hasSkill, trialReady, SKILLS } from '../skills.js';
import { facingYaw, behindYaw } from '../traversal.js';

addPhrases(LINES);

export const MARKER_REACH = 1.2; // m from the start, on the flat: walking onto the marker offers the trial (spec §3.3)
export const MARKER_LEVEL = 1.0; // m: and within this of its height (not from the yard under it)
export const OFFER_SECS = 30; // an offer left unanswered this long goes away, as Not now
export const MAX_STEP = 0.1; // s: the most one frame may move the attempt on
export const FINALE_WAIT = 4; // s: the longest the finale waits for the move under way to land
const FLOOR_HAIR = 0.05; // m: feet this close over the ground below count as on it (core.js AttemptInput)

/**
 * The live runner (see the top of this file).
 * @param {TrialRunnerOpts} opts
 * @returns {TrialRunner}
 */
export function createTrialRunner(opts) {
  const { scene, hud, cat, traversal, trav, player, camera, audio, ground, reducedMotion, input, onPass } = opts;
  const course = cat?.position ? coursesFor(opts.areaId)[0] ?? null : null; // no course here, or no cat to move: 'off'
  const canDraw = !!scene && typeof scene.add === 'function';
  /** @type {TrialPhase} */
  let phase = course ? 'idle' : 'off';
  let gone = false;
  let want = !!course && opts.offerDue === course.skill;
  let wasOn = false;
  let offerT = 0;
  let finaleT = 0;
  let replay = false;
  let granted = false;
  let attemptT = 0;
  /** @type {ReturnType<typeof createAttempt> | null} */
  let attempt = null;
  /** @type {AttemptStatus | null} */
  let last = null;
  /** @type {ReturnType<typeof createHazards> | null} */
  let hz = null;
  /** @type {ReturnType<typeof createHoops> | null} */
  let hoops = null;
  /** @type {ReturnType<typeof createTumble> | null} */
  let tumble = null;
  const hopArg = /** @type {TrialHop} */ ({ id: '', s: 0 });
  const skillName = () => SKILLS.find((k) => k.id === course?.skill)?.name ?? '';

  const card = course ? createTrialCard({ ...input, onAnswer: (yes) => choose(yes) }) : null;
  const ring = course ? createClockRing(input) : null;
  const marker = course && canDraw ? createStartMarker(/** @type {import('three').Object3D} */ (scene), course.start, { reducedMotion, doc: input.doc }) : null;
  const offPause = course ? opts.onPause(() => paused()) : null;

  /** 'ready' (the bar is full, not held), 'replay' (held) or null (neither: nothing to offer). @returns {'ready' | 'replay' | null} */
  function mode() {
    if (!course) return null;
    const state = opts.state();
    return hasSkill(state, course.skill) ? 'replay' : trialReady(state, course.skill) ? 'ready' : null;
  }
  const onMarker = () => {
    const p = cat.position, s = /** @type {TrialVec3} */ (course?.start);
    return Math.hypot(p.x - s.x, p.z - s.z) <= MARKER_REACH && Math.abs(p.y - s.y) <= MARKER_LEVEL;
  };
  /** @param {number} x @param {number} y @param {number} z */
  function place(x, y, z) {
    if (cat.position.set) cat.position.set(x, y, z);
    else { cat.position.x = x; cat.position.y = y; cat.position.z = z; }
  }

  // Back to the start: whatever move, pounce or perch climb was under way is cancelled (settle: off any perch, its drawn
  // climb ended), and she faces the first hoop with the camera behind her.
  function toStart() {
    if (!course) return;
    traversal.dispose?.();
    opts.settle?.();
    const s = course.start, h = course.hoops[0] ?? s;
    place(s.x, s.y, s.z);
    if (player) { player.perchY = 0; player.halt(); }
    const fx = h.x - s.x, fz = h.z - s.z;
    if (Math.hypot(fx, fz) > 1e-6) {
      cat.rotation.y = facingYaw(fx, fz);
      player?.setViewYaw?.(behindYaw(fx, fz));
    }
  }

  function openOffer() {
    const m = mode();
    if (!m || !card) return;
    want = false;
    offerT = 0;
    phase = 'offer';
    card.show({ kind: 'offer', title: phrase(m === 'replay' ? 'trial.offer.replay' : 'trial.offer', skillName()), yes: phrase('trial.yes'), no: phrase('trial.notnow') });
  }

  function begin() {
    if (!course) return;
    replay = hasSkill(opts.state(), course.skill);
    attempt = createAttempt(course);
    last = attempt.snapshot();
    attemptT = 0;
    if (canDraw) {
      const sc = /** @type {import('three').Object3D} */ (scene);
      hz = createHazards(course, { scene: sc, audio, reducedMotion });
      hoops = createHoops(sc, course);
      hoops.paint(0);
    }
    hz?.update(0);
    ring?.show();
    marker?.setMode(null);
    toStart();
    phase = 'running';
  }

  // The hoops, the hazards, the ring and the card go; a tumble under way lands at once (she is never left in the air).
  function clearAttempt() {
    if (tumble?.active) {
      tumble.update(Infinity);
      if (player) player.perchY = 0;
    }
    hz?.dispose();
    hz = null;
    hoops?.dispose();
    hoops = null;
    ring?.hide();
    card?.hide();
    attempt = null;
    last = null;
  }

  // Stop, a pause: the trial ends quietly. The marker stays and offers it again when she next walks onto it.
  function endQuietly() {
    clearAttempt();
    phase = 'idle';
    want = false;
    wasOn = onMarker();
  }

  function again() {
    if (!attempt || !course) return;
    last = attempt.reset();
    attemptT = 0;
    hz?.update(0); // the clock going back clears any burst still flying (hazards.js)
    hoops?.paint(0);
    ring?.set(1);
    toStart();
    phase = 'running';
  }

  /** @param {boolean} yes */
  function choose(yes) {
    if (gone) return;
    if (card?.open) card.hide(); // an answer that did not come through the card (a test, a browser driver)
    if (phase === 'offer') {
      if (yes) begin();
      else { phase = 'idle'; want = false; wasOn = onMarker(); }
    } else if (phase === 'failed') {
      if (yes) again();
      else endQuietly();
    }
  }

  function paused() {
    if (gone) return;
    if (phase === 'offer') choose(false);
    else if (phase === 'running' || phase === 'tumble' || phase === 'failed') endQuietly();
  }

  function showFail() {
    phase = 'failed';
    card?.show({ kind: 'fail', title: phrase('trial.fail'), yes: phrase('trial.again'), no: phrase('trial.stop') });
  }

  /** @param {AttemptStatus} s */
  function failed(s) {
    if (s.reason !== 'hazard' || !s.hazard) { showFail(); return; }
    traversal.dispose?.(); // the hop or crossing would put her back on its arc or rail next frame
    tumble ??= createTumble(cat, ground, { reducedMotion });
    tumble.start(cat.position, hz?.knock(s.hazard, cat.position) ?? null);
    phase = 'tumble';
  }

  // The finale's phase is set first: an onPass that throws (it is the walk's) is noted, and the leap and the end of busy
  // still come.
  function passed() {
    if (!course) return;
    clearAttempt();
    finaleT = 0;
    phase = 'finale';
    if (!replay && !granted) {
      granted = true;
      try { onPass(course.skill); } catch (err) { opts.note?.('trial', err); }
    } else {
      try { audio?.collectArp?.(); } catch { /* a sound is never worth a crash */ }
      hud?.toast?.(phrase('trial.again.passed', skillName()));
    }
  }

  /** One running frame (see the top of this file). @param {number} dt */
  function run(dt) {
    if (!attempt || !course || !last) return;
    const step = Math.min(dt > 0 ? dt : 0, MAX_STEP);
    attemptT += step;
    hz?.update(attemptT);
    const p = cat.position;
    const h = traversal.hop;
    /** @type {TrialHop | null} */
    let hop = null;
    if (h) {
      Object.assign(hopArg, { kind: h.kind, x0: h.x0, y0: h.y0, z0: h.z0, x1: h.x1, y1: h.y1, z1: h.z1 });
      hopArg.id = h.id;
      hopArg.s = traversal.progress ?? 0;
      hop = hopArg;
    }
    const hit = hz?.hits(p, hop, traversal.crossing?.id ?? null, { speed: traversal.speed ?? 0 }) ?? null;
    const grounded = !(h && traversal.phase === 'air') && !((player?.hopY ?? 0) > 1e-6);
    const floor = course.floors[last.nextHoop] ?? course.floors[course.floors.length - 1] ?? -Infinity;
    const belowCourse = grounded && !traversal.crossing && p.y <= floor + FLOOR_HAIR;
    const s = attempt.step(step, { pos: p, grounded, belowCourse, hazardHit: hit });
    if (s.nextHoop !== last.nextHoop) {
      hoops?.paint(s.nextHoop);
      try { audio?.chime?.(); } catch { /* as above */ }
    }
    last = s;
    ring?.set(course.seconds > 0 ? s.timeLeft / course.seconds : 0);
    if (s.status === 'passed') passed();
    else if (s.status === 'failed') failed(s);
  }

  // The finale's Long Leap: once the move under way has landed, she faces the gap and the walk's jump takes it. If the
  // jump picks another spot (she stands nearer another take-off), that is cancelled and she is put on the gap's take-off.
  function finale(/** @type {number} */ dt) {
    finaleT += dt > 0 ? dt : 0;
    if (traversal.busy && finaleT < FINALE_WAIT) return;
    phase = 'idle';
    want = false;
    wasOn = true; // she is not on the marker, but the finale is no reason to offer
    const gap = trav?.hops?.find((g) => g.id === course?.finale.gap);
    if (!gap || traversal.busy) return;
    opts.settle?.(); // a perch refuses every take-off (traversallive.js spotHere)
    const yaw = facingYaw(gap.x1 - gap.x0, gap.z1 - gap.z0);
    cat.rotation.y = yaw;
    if (opts.jump() && traversal.hop?.id === gap.id) return;
    traversal.dispose?.();
    place(gap.x0, gap.y0, gap.z0);
    if (player) { player.perchY = 0; player.halt(); }
    cat.rotation.y = yaw;
    if (!opts.jump() || traversal.hop?.id !== gap.id) traversal.dispose?.(); // never left looking at it, or on another move
  }

  function idle() {
    const m = mode();
    marker?.setMode(m);
    if (!m) return;
    const on = onMarker();
    if (on && !wasOn) want = true;
    wasOn = on;
    if (want && opts.quiet()) openOffer();
  }

  return {
    get busy() { return phase === 'running' || phase === 'tumble' || phase === 'failed' || phase === 'finale'; },
    get phase() { return phase; },
    choose,
    answer(name) {
      if (gone || !card?.open || (name !== 'pounce' && name !== 'meow')) return false;
      choose(name === 'pounce');
      return true;
    },
    update(dt) {
      if (gone || !course) return;
      if (opts.solo && !opts.solo()) paused(); // cat two has joined: the trial is solo only
      if (phase === 'idle') idle();
      else if (phase === 'offer') {
        offerT += dt > 0 ? dt : 0;
        if (!mode() || offerT >= OFFER_SECS) choose(false);
      } else if (phase === 'running') run(dt);
      else if (phase === 'tumble') {
        const done = /** @type {ReturnType<typeof createTumble>} */ (tumble).update(dt);
        if (player) {
          player.perchY = /** @type {ReturnType<typeof createTumble>} */ (tumble).perchY;
          player.halt(); // the tumble writes her whole position each frame (avatar.js writes speedFactor after this)
        }
        if (done) showFail();
      } else if (phase === 'finale') finale(dt);
      marker?.update(opts.now());
      hoops?.fade(camera);
    },
    dispose() {
      if (gone) return;
      clearAttempt();
      gone = true;
      phase = course ? 'idle' : 'off';
      offPause?.();
      card?.dispose();
      ring?.dispose();
      marker?.dispose();
    },
  };
}
