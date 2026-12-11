// The skill trials' lazy entry (docs/superpowers/specs/2026-12-03-skill-trials-design.md): game/trialhook.js loads it
// with import() when a walk wants a trial, and hangs the runner on session.trial. Never in start-up
// (scripts/buildjson.mjs TRIAL_ENTRY_MODULES).
//
// The runner is a small state machine on the walk's frame (main.js calls update(dt)):
//   idle -> offer (the pop-up, at a quiet moment) -> running (hoops, clock ring, hazards) -> a pass or a fail.
//   fail -> (a hazard: the tumble) -> the fail card -> Again (back to running) or Stop (idle)
//   pass -> the skill is granted (onPass, once, not on a replay) -> the finale (the cat takes the course's long gap or crossing, or
//           climbs its keyed perch, at once) -> idle
// One runner serves every course of the place (Long Leap's, and the movement skills' from src/trials/courses/<area>.js, passed in
// as opts.extraCourses): each course has its own marker, and the skill, its badge and its clock come from the course.
// Everything it adds (hoops, marker, props, card, ring) is removed in dispose(); the offer stays ready after.

import { phrase } from '../clanphrases.js';
import { hasSkill, trialReady, SKILLS } from '../skills.js';
import { ICONS } from '../ui/skillbadgewords.js';
import { climbArc } from '../climbarc.js';
import { createAttempt } from './core.js';
import { coursesFor } from './courses.js';
import { createHoops, createMarker } from './hoops.js';
import { createHazards } from './hazards.js';
import { createTumble } from './tumble.js';
import { createWants } from './wants.js';
import { createTrialUi } from './ui.js';
import { clockScale } from './clock.js';
import './words.js';
import { track } from '../diagnostics.js';
import { stillMotion } from '../reducedmotion.js';

/** @typedef {import('../types/trials.js').TrialRunnerOpts} TrialRunnerOpts */
/** @typedef {import('../types/trials.js').TrialRunner} TrialRunner */

// What the walk hands the runner, and when a moment is quiet enough for the offer (game/trialhook.js asks for these).
export { runnerOpts, quietMoment, walkQuietFacts } from './hookup.js';
// The courses of a place that its own lazy file holds (game/trialhook.js awaits this before it makes the runner).
export { placeCourses } from './places.js';

const MARKER_R = 1.2; // m: walking this close to the start marker offers the trial again
const LIFT_M = 5; // m across, and LIFT_UP up or down: this near a start, E takes her to it (the owner, 2026-12-10: how to begin is obvious)
const LIFT_UP = 4;
const HAIR = 0.15; // m: feet this near the ground below the course are on it
const FINALE_MAX = 8; // s: the finale leap gives up (and the runner goes idle) if it has not finished by then
const CLIMB_FINALE = 1.2; // s: a perch finale's climb is shown this long before the runner goes idle
const SWIM_FINALE = 7; // s: a swim finale gives up (the runner goes idle, she is wherever she has swum to) after this
const SWIM_GLIDE = 1.6; // m/s: the first swim out, drawn at a gentle pace (the game's own swim is slower still: player.js SWIM_SPEED)
const RUN_GLIDE = 6; // m/s: a burst of zoomies
// Spring Paws opens at Agility 2, which many cats are born with, so its trial waits for the walk after the guided first walk
// (decision D3): the guide's own state is 'done', 'skipped' or 'old', never null (not yet) or 'part' (left half way).
/** @param {unknown} state @param {string} skill @returns {boolean} */
const guideOver = (state, skill) => skill !== 'spring-paws' || ['done', 'skipped', 'old'].includes(String(/** @type {{ tutorial?: { first?: unknown } }} */ (state)?.tutorial?.first));
const NAMES = new Map(SKILLS.map((k) => [k.id, k.name]));

/** @param {TrialRunnerOpts} opts @returns {TrialRunner} */
export function createTrialRunner(opts) {
  const { scene, cat, traversal, ground, player = null, reducedMotion, onPass, quiet } = opts;
  // The place's courses whose skill is ready or held on this save (a Rooftops walk with Long Leap held and Tightrope Tail
  // not yet reached shows only the Long Leap marker). Each has the clock its own stat gives.
  const list = coursesFor(opts.areaId, opts.extraCourses)
    .filter((c) => hasSkill(opts.state, c.skill) || (trialReady(opts.state, c.skill) && guideOver(opts.state, c.skill)))
    .map((c) => ({ ...c, seconds: c.seconds * clockScale(opts.state, c.skill) }));
  const all = coursesFor(opts.areaId, opts.extraCourses);
  const wanting = all.filter((c) => c.want && !hasSkill(opts.state, c.skill)); // seen before she can do it (needs no trial ready)
  if (list.length === 0 && wanting.length === 0) return { update() {}, busy: false, dispose() {} };
  let course = list.find((c) => c.skill === opts.offerDue) ?? list[0] ?? wanting[0]; // the course in hand: the one on offer, then the one she said Yes to
  const ui = createTrialUi(opts.input, { touch: !!opts.input.win?.matchMedia?.('(pointer: coarse)')?.matches });
  const markers = list.map((c) => ({ course: c, marker: createMarker(scene, c.start, /** @type {Record<string, string>} */ (ICONS)[c.skill] ?? '', stillMotion(reducedMotion)) }));
  let attempt = createAttempt(course);
  const tumble = createTumble(cat, ground, { reducedMotion, player });
  const passedSkills = new Set(); // this walk's passes (the save may be replaced under us)
  const grantedSkills = new Set();
  const held = (c = course) => passedSkills.has(c.skill) || hasSkill(opts.state, c.skill);
  const wants = createWants({ scene, cat, reducedMotion, held: (skill) => passedSkills.has(skill) || hasSkill(opts.state, skill), looking: () => traversal.looking?.id ?? null }, wanting);

  /** @type {'idle' | 'offer' | 'running' | 'tumble' | 'failcard' | 'finale'} */
  let mode = 'idle';
  let clock = 0; // the trial's seconds (hazards run on it)
  let walkT = 0;
  let declined = opts.offerDue === null; // nothing due: no automatic offer, only the marker's
  let away = false; // the cat has been outside every marker's radius since the last offer (set below: not at a walk's start on one)
  let finaleT = 0;
  let finaleFor = FINALE_MAX; // how long this finale may run
  let finaleTimed = false; // a climb has no traversal to wait for: it runs its seconds
  /** @type {ReturnType<typeof createHoops> | null} */
  let hoops = null;
  /** @type {ReturnType<typeof createHazards> | null} */
  let hazards = null;
  let disposed = false;
  /** @type {import('../types/trials.js').FailWords} */
  let failReason = 'ground';
  /** @type {{ x: number, z: number } | null} */
  let swimTo = null; // a swim (or a zoomies burst) finale's goal
  let glideSpeed = SWIM_GLIDE;

  const nearOf = (/** @type {import('../types/trials.js').Course} */ c) => Math.hypot(cat.position.x - c.start.x, cat.position.z - c.start.z) <= MARKER_R && Math.abs(cat.position.y - c.start.y) < 2;
  const nearCourse = () => list.find(nearOf) ?? null; // the course whose marker she stands at, if any
  const nearMarker = () => nearCourse() !== null;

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
  // Back on the ground, she is on no perch: the game's perch state (src/game/interactactions.js) is cleared with her.
  function unperch() {
    const session = /** @type {import('../types/trials.js').TrialWalk | undefined} */ (opts.session);
    if (session && session.perched) session.perched = null;
  }
  function toStart() {
    unperch();
    cat.position.set(course.start.x, course.start.y, course.start.z);
    cat.rotation.set(0, cat.rotation.y, 0);
    if (player) { player.halt(); player.perchY = Math.max(0, course.start.y - ground.y(course.start.x, course.start.z)); }
  }
  function begin() {
    ui.hideCard();
    toStart();
    attempt = createAttempt(course);
    clock = 0;
    teardown();
    hoops = createHoops(scene, course.hoops);
    hazards = createHazards(course, { scene, reducedMotion, traversalOf: (id) => opts.hopOf?.(id) ?? null });
    hazards.update(0);
    ui.setRing(1, phrase('trial.hoop', 1, course.hoops.length));
    mode = 'running';
  }
  function offer(/** @type {import('../types/trials.js').Course} */ c) {
    course = c;
    mode = 'offer';
    ui.showCard({
      title: phrase(held() ? 'trial.replay' : 'trial.offer', /** @type {Record<string, string>} */ (ICONS)[course.skill] ?? '', NAMES.get(course.skill) ?? course.skill), first: phrase('trial.yes'), second: phrase('trial.notnow'),
      onFirst: begin,
      onSecond: () => { ui.hideCard(); mode = 'idle'; declined = true; away = !nearMarker(); },
    });
  }
  function failCard(/** @type {string} */ reason) {
    mode = 'failcard';
    opts.onFail?.(); // a place story may be counting (session.trialStory, trials/hookup.js)
    ui.setRing(null);
    ui.showCard({
      title: phrase('trial.fail'), line: reason === 'time' ? phrase('trial.fail.time') : reason === 'hazard' ? phrase('trial.fail.hazard') : reason === 'washed' ? phrase('trial.fail.washed') : phrase('trial.fail.ground'), first: phrase('trial.again'), second: phrase('trial.stop'),
      onFirst: begin,
      onSecond: goIdle,
    });
  }
  // The new move, at once (spec section 3: "the cat does the new move at once as the finale"): take the long gap, walk onto the
  // keyed crossing, or climb the keyed perch.
  function finale() {
    const fin = course.finale;
    teardown();
    mode = 'idle';
    declined = true;
    away = false;
    if ('gap' in fin) {
      const hop = opts.hopOf?.(fin.gap);
      if (!hop || !traversal.jump) return;
      cat.position.set(hop.x0, hop.y0, hop.z0);
      cat.rotation.set(0, Math.atan2(-(hop.x1 - hop.x0), -(hop.z1 - hop.z0)), 0);
      if (player) { player.halt(); player.perchY = 0; }
      if (traversal.jump({ cat, player, session: opts.session }) && traversal.busy) { mode = 'finale'; finaleT = 0; finaleFor = FINALE_MAX; finaleTimed = false; }
    } else if ('crossing' in fin) {
      const c = opts.crossingOf?.(fin.crossing);
      const [a, z] = c?.ends ?? [];
      if (!a || !z || !traversal.jump) return;
      cat.position.set(a.x, a.y, a.z);
      cat.rotation.set(0, Math.atan2(-(z.x - a.x), -(z.z - a.z)), 0);
      if (player) { player.halt(); player.perchY = Math.max(0, a.y - ground.y(a.x, a.z)); }
      if (traversal.jump({ cat, player, session: opts.session }) && traversal.busy) { mode = 'finale'; finaleT = 0; finaleFor = FINALE_MAX; finaleTimed = false; }
    } else if ('swim' in fin) glideFinale(fin.swim, true);
    else if ('run' in fin) glideFinale(fin.run, false);
    else climbFinale(fin.perch);
  }
  // The keyed perch is the climb the new skill opens: she is put on it (the game's own perch state) and drawn as the climb jump.
  function climbFinale(/** @type {{ x: number, z: number, y: number }} */ at) {
    const perch = (opts.perches ?? []).find((q) => Math.hypot(q.x - at.x, q.z - at.z) < 0.05 && Math.abs(q.y - at.y) < 0.05);
    const session = /** @type {import('../types/trials.js').TrialWalk | undefined} */ (opts.session);
    if (!perch) return;
    const from = cat.position.clone();
    if (session) session.perched = perch;
    if (player) { player.halt(); player.perchY = perch.y; }
    cat.position.set(perch.x, ground.y(perch.x, perch.z) + perch.y, perch.z);
    if (!reducedMotion && player?.startClimb) {
      const arc = climbArc(from, cat.position, { reducedMotion: false });
      player.startClimb(arc);
      if (session) session.climbT = arc.dur;
    }
    mode = 'finale'; finaleT = 0; finaleFor = CLIMB_FINALE; finaleTimed = true;
  }
  // The first swim out: the skill is hers now, so the walk's player may swim (it read the save at the walk's start), and the cat is
  // drawn swimming to the goal (the seal's rock), a gentle glide a child watches. A burst of zoomies is the same glide, quicker, on land.
  function glideFinale(/** @type {{ x: number, z: number }} */ to, /** @type {boolean} */ swimming) {
    if (swimming) player?.setSwim?.(true);
    swimTo = to; glideSpeed = swimming ? SWIM_GLIDE : RUN_GLIDE;
    mode = 'finale'; finaleT = 0; finaleFor = SWIM_FINALE; finaleTimed = true;
  }
  function swim(/** @type {number} */ dt) {
    if (!swimTo) return;
    const dx = swimTo.x - cat.position.x, dz = swimTo.z - cat.position.z, d = Math.hypot(dx, dz);
    if (player) player.halt();
    if (d < 0.05) { cat.position.x = swimTo.x; cat.position.z = swimTo.z; swimTo = null; finaleT = finaleFor; return; }
    const step = Math.min(d, glideSpeed * dt);
    cat.position.x += (dx / d) * step; cat.position.z += (dz / d) * step;
    cat.position.y = ground.y(cat.position.x, cat.position.z);
    cat.rotation.y = Math.atan2(-dx, -dz);
  }
  function judge(/** @type {number} */ dt) {
    clock += dt;
    hazards?.update(clock);
    const p = cat.position;
    const hop = traversal.hop ? { id: traversal.hop.id, s: traversal.progress ?? 0 } : null;
    const rule = course.rule ?? 'ground'; // what fails her besides the clock: the ground below ('ground'), a wave ('washed') or nothing ('clock')
    const hit = rule === 'clock' ? null : hazards?.hits(p, hop, traversal.crossing?.id ?? null, traversal.speed ?? 0) ?? null;
    const st = attempt.snapshot();
    const floor = course.floors[Math.min(st.nextHoop, course.floors.length - 1)] ?? 0;
    const r = attempt.step(dt, {
      pos: p,
      grounded: !traversal.busy && mode === 'running',
      belowCourse: rule === 'ground' && p.y <= floor + HAIR && !traversal.crossing,
      hazardHit: hit,
    });
    hoops?.setNext(r.nextHoop);
    hoops?.aim(dt, p);
    ui.setRing(r.timeLeft / course.seconds, phrase('trial.hoop', Math.min(r.nextHoop + 1, r.total), r.total));
    if (r.status === 'passed' || r.status === 'failed') track('trial', { id: course.id, out: r.status === 'passed' ? 'pass' : r.reason ?? 'ground', secs: Math.round(clock) });
    if (r.status === 'passed') {
      if (!grantedSkills.has(course.skill) && !hasSkill(opts.state, course.skill)) { grantedSkills.add(course.skill); onPass(course.skill); } // a replay pass calls nothing
      passedSkills.add(course.skill);
      finale();
    } else if (r.status === 'failed') {
      failReason = r.reason === 'hazard' && rule === 'washed' ? 'washed' : r.reason ?? 'ground';
      if (r.reason === 'hazard') { tumble.start(p, rule === 'washed' ? course.start : undefined); mode = 'tumble'; ui.setRing(null); } else failCard(failReason);
    }
  }

  return {
    get busy() { return mode === 'running' || mode === 'tumble' || mode === 'failcard' || mode === 'finale'; },
    lift(at) { // beside (or below) a start: the walk's E line (game/interactprompts.js)
      const c = mode === 'idle' && !disposed ? list.find((k) => Math.hypot(at.x - k.start.x, at.z - k.start.z) <= LIFT_M && Math.abs(at.y - k.start.y) <= LIFT_UP) : null;
      return c ? { x: c.start.x, y: c.start.y, z: c.start.z, line: 'E — try the skill course', then: () => offer(c) } : null;
    },
    update(dt) {
      if (disposed) return;
      walkT += dt > 0 ? dt : 0;
      for (const m of markers) m.marker.look(held(m.course), walkT);
      wants.update(walkT, mode !== 'idle');
      ui.update();
      if (mode === 'idle') {
        const near = nearCourse();
        if (!near) away = true;
        const due = list.find((c) => c.skill === opts.offerDue);
        if (quiet()) {
          if (!declined && due && !held(due) && !opts.holdOffer?.()) offer(due);
          else if (near && away) offer(near);
        }
      } else if (mode === 'running') judge(dt);
      else if (mode === 'tumble') { hazards?.update(clock += dt); if (tumble.update(dt)) { unperch(); failCard(failReason); } } // the props keep their rhythm while she tumbles
      else if (mode === 'finale') {
        finaleT += dt;
        if (swimTo) swim(dt);
        if (finaleT > finaleFor || (!finaleTimed && !traversal.busy)) { mode = 'idle'; ui.setRing(null); }
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      teardown();
      for (const m of markers) m.marker.dispose();
      wants.dispose();
      ui.dispose();
    },
  };
}
