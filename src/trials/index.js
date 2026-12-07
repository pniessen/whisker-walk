// The skill trials' lazy entry (docs/superpowers/specs/2026-12-03-skill-trials-design.md): game/trialhook.js loads it
// with import() when a walk wants a trial, and hangs the runner on session.trial. Never in start-up
// (scripts/buildjson.mjs TRIAL_ENTRY_MODULES).
//
// The runner is a small state machine on the walk's frame (main.js calls update(dt)):
//   idle -> offer (the pop-up, at a quiet moment) -> running (hoops, clock ring, hazards) -> a pass or a fail.
//   fail -> (a hazard: the tumble) -> the fail card -> Again (back to running) or Stop (idle)
//   pass -> the skill is granted (onPass, once, not on a replay) -> the finale: the cat takes the course's long gap at once -> idle
// Everything it adds (hoops, marker, props, card, ring) is removed in dispose(); the offer stays ready after.

import { phrase } from '../clanphrases.js';
import { hasSkill } from '../skills.js';
import { createAttempt } from './core.js';
import { coursesFor } from './courses.js';
import { createHoops, createMarker } from './hoops.js';
import { createHazards } from './hazards.js';
import { createTumble } from './tumble.js';
import { createTrialUi } from './ui.js';
import { clockScale } from './clock.js';
import './words.js';
import { track } from '../diagnostics.js';

/** @typedef {import('../types/trials.js').TrialRunnerOpts} TrialRunnerOpts */
/** @typedef {import('../types/trials.js').TrialRunner} TrialRunner */

// What the walk hands the runner, and when a moment is quiet enough for the offer (game/trialhook.js asks for these).
export { runnerOpts, quietMoment, walkQuietFacts } from './hookup.js';

const MARKER_R = 1.2; // m: walking this close to the start marker offers the trial again
const HAIR = 0.15; // m: feet this near the ground below the course are on it
const FINALE_MAX = 8; // s: the finale leap gives up (and the runner goes idle) if it has not finished by then

/** @param {TrialRunnerOpts} opts @returns {TrialRunner} */
export function createTrialRunner(opts) {
  const { scene, cat, traversal, ground, player = null, reducedMotion, onPass, quiet } = opts;
  const skill = 'long-leap';
  const plain = coursesFor(opts.areaId)[0];
  if (!plain) return { update() {}, busy: false, dispose() {} };
  const course = { ...plain, seconds: plain.seconds * clockScale(opts.state) }; // a higher Agility gives a longer clock
  const ui = createTrialUi(opts.input, { touch: !!opts.input.win?.matchMedia?.('(pointer: coarse)')?.matches });
  const marker = createMarker(scene, course.start);
  const attempt = createAttempt(course);
  const tumble = createTumble(cat, ground, { reducedMotion, player });
  const held = () => passed || hasSkill(opts.state, skill);
  let passed = false; // this walk's pass (the save may be replaced under us)
  let granted = false;

  /** @type {'idle' | 'offer' | 'running' | 'tumble' | 'failcard' | 'finale'} */
  let mode = 'idle';
  let clock = 0; // the trial's seconds (hazards run on it)
  let walkT = 0;
  let declined = opts.offerDue === null; // nothing due: no automatic offer, only the marker's
  let away = false; // the cat has been outside the marker's radius since the last offer (set below: not at a walk's start on it)
  let finaleT = 0;
  /** @type {ReturnType<typeof createHoops> | null} */
  let hoops = null;
  /** @type {ReturnType<typeof createHazards> | null} */
  let hazards = null;
  let disposed = false;
  let failReason = 'ground';

  const nearMarker = () => Math.hypot(cat.position.x - course.start.x, cat.position.z - course.start.z) <= MARKER_R && Math.abs(cat.position.y - course.start.y) < 2;

  away = !nearMarker();

  function teardown() {
    hoops?.dispose(); hoops = null;
    hazards?.dispose(); hazards = null;
    ui.setRing(null);
    ui.hideCard();
  }
  function goIdle() {
    teardown();
    mode = 'idle';
    declined = true;
    away = !nearMarker();
  }
  function toStart() {
    cat.position.set(course.start.x, course.start.y, course.start.z);
    cat.rotation.set(0, cat.rotation.y, 0);
    if (player) { player.halt(); player.perchY = Math.max(0, course.start.y - ground.y(course.start.x, course.start.z)); }
  }
  function begin() {
    ui.hideCard();
    toStart();
    attempt.reset();
    clock = 0;
    teardown();
    hoops = createHoops(scene, course.hoops);
    hazards = createHazards(course, { scene, reducedMotion, traversalOf: (id) => opts.hopOf?.(id) ?? null });
    hazards.update(0);
    ui.setRing(1, phrase('trial.hoop', 1, course.hoops.length));
    mode = 'running';
  }
  function offer() {
    mode = 'offer';
    ui.showCard({
      title: phrase(held() ? 'trial.replay' : 'trial.offer'), first: phrase('trial.yes'), second: phrase('trial.notnow'),
      onFirst: begin,
      onSecond: () => { ui.hideCard(); mode = 'idle'; declined = true; away = !nearMarker(); },
    });
  }
  function failCard(/** @type {string} */ reason) {
    mode = 'failcard';
    opts.onFail?.(); // a place story may be counting (session.trialStory, trials/hookup.js)
    ui.setRing(null);
    ui.showCard({
      title: phrase('trial.fail'), line: reason === 'time' ? phrase('trial.fail.time') : reason === 'hazard' ? phrase('trial.fail.hazard') : phrase('trial.fail.ground'), first: phrase('trial.again'), second: phrase('trial.stop'),
      onFirst: begin,
      onSecond: goIdle,
    });
  }
  function finale() {
    const hop = opts.hopOf?.(course.finale.gap);
    teardown();
    mode = 'idle';
    declined = true;
    away = false;
    if (!hop || !traversal.jump) return;
    cat.position.set(hop.x0, hop.y0, hop.z0);
    cat.rotation.set(0, Math.atan2(-(hop.x1 - hop.x0), -(hop.z1 - hop.z0)), 0);
    if (player) { player.halt(); player.perchY = 0; }
    if (traversal.jump({ cat, player, session: opts.session }) && traversal.busy) { mode = 'finale'; finaleT = 0; }
  }
  function judge(/** @type {number} */ dt) {
    clock += dt;
    hazards?.update(clock);
    const p = cat.position;
    const hop = traversal.hop ? { id: traversal.hop.id, s: traversal.progress ?? 0 } : null;
    const hit = hazards?.hits(p, hop, traversal.crossing?.id ?? null, traversal.speed ?? 0) ?? null;
    const st = attempt.snapshot();
    const floor = course.floors[Math.min(st.nextHoop, course.floors.length - 1)] ?? 0;
    const r = attempt.step(dt, {
      pos: p,
      grounded: !traversal.busy && mode === 'running',
      belowCourse: p.y <= floor + HAIR && !traversal.crossing,
      hazardHit: hit,
    });
    hoops?.setNext(r.nextHoop);
    ui.setRing(r.timeLeft / course.seconds, phrase('trial.hoop', Math.min(r.nextHoop + 1, r.total), r.total));
    if (r.status === 'passed' || r.status === 'failed') track('trial', { id: course.id, out: r.status === 'passed' ? 'pass' : r.reason ?? 'ground', secs: Math.round(clock) });
    if (r.status === 'passed') {
      if (!granted && !hasSkill(opts.state, skill)) { granted = true; onPass(skill); } // a replay pass calls nothing
      passed = true;
      finale();
    } else if (r.status === 'failed') {
      failReason = r.reason ?? 'ground';
      if (r.reason === 'hazard') { tumble.start(p); mode = 'tumble'; ui.setRing(null); } else failCard(r.reason ?? 'ground');
    }
  }

  return {
    get busy() { return mode === 'running' || mode === 'tumble' || mode === 'failcard' || mode === 'finale'; },
    update(dt) {
      if (disposed) return;
      walkT += dt > 0 ? dt : 0;
      marker.look(held(), walkT);
      ui.update();
      if (mode === 'idle') {
        const near = nearMarker();
        if (!near) away = true;
        if (quiet() && ((!declined && opts.offerDue !== null && !held() && !opts.holdOffer?.()) || (near && away))) offer();
      } else if (mode === 'running') judge(dt);
      else if (mode === 'tumble') { hazards?.update(clock += dt); if (tumble.update(dt)) failCard(failReason); } // the props keep their rhythm while she tumbles
      else if (mode === 'finale') {
        finaleT += dt;
        if (!traversal.busy || finaleT > FINALE_MAX) { mode = 'idle'; ui.setRing(null); }
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      teardown();
      marker.dispose();
      ui.dispose();
    },
  };
}
