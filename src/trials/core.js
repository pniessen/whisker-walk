// THE PURE CORE OF A SKILL TRIAL (docs/superpowers/specs/2026-12-03-skill-trials-design.md §3.5, §6.4-6.6).
// No three.js, no DOM, no game modules, no randomness, no clock of its own: the runner owns all of those
// and feeds this file positions and seconds. Same inputs, same answers, so the rules can be tested alone.
//
// createAttempt(course) judges one attempt frame by frame. Within one step the order is:
//   1. a finished attempt (passed or failed) never changes again until reset(): a pass is never undone,
//      and a fail keeps its first reason (a hazard hit's tumble later lands on the ground: still 'hazard');
//   2. the clock runs down by dt (never below 0; a negative or NaN dt counts as 0);
//   3. the next hoop is checked against this frame's position (at most one hoop per step, in order);
//   4. if that was the last hoop, the attempt PASSES, even if the clock hit 0, the feet touched the ground
//      or a hazard hit on this same frame. Inside one frame the true order is unknowable, so the child
//      gets the benefit of the doubt;
//   5. otherwise the first failure in this order wins: 'hazard' (the cause she saw), then 'ground'
//      (feet on the ground below the course: belowCourse AND grounded, so mid-tumble is not yet a fail),
//      then 'time' (the clock at 0).
// A course with no hoops never passes (a data slip must not grant a skill): it simply runs out of time.
// "Again" calls attempt.reset(), which puts the same attempt back at the start.

/** @typedef {import('../types/trials.js').Course} Course */
/** @typedef {import('../types/trials.js').Hoop} Hoop */
/** @typedef {import('../types/trials.js').TrialVec3} TrialVec3 */
/** @typedef {import('../types/trials.js').HazardRhythm} HazardRhythm */
/** @typedef {import('../types/trials.js').HazardPhase} HazardPhase */
/** @typedef {import('../types/trials.js').AttemptInput} AttemptInput */
/** @typedef {import('../types/trials.js').AttemptStatus} AttemptStatus */
/** @typedef {import('../types/trials.js').Attempt} Attempt */

/**
 * True when `pos` is inside the hoop's sphere (radius inclusive). Height counts. Bad numbers never pass.
 * @param {Hoop} hoop
 * @param {TrialVec3} pos
 * @returns {boolean}
 */
export function hoopPassed(hoop, pos) {
  const dx = pos.x - hoop.x, dy = pos.y - hoop.y, dz = pos.z - hoop.z;
  const d2 = dx * dx + dy * dy + dz * dz;
  return d2 <= hoop.r * hoop.r; // NaN anywhere compares false
}

/**
 * Where a hazard is in its cycle at time t (seconds): idle, then the tell, then the active window,
 * which ends at the period. A pure function of t: no randomness, so a child can learn it.
 * `offset` is where in its cycle the hazard is at t = 0 (t + offset, wrapped into [0, period)).
 * Broken rhythms never throw: a period that is not a positive number, or a non-finite t, is always 'idle';
 * negative lengths count as 0; if tell + active is longer than the period, the tell is kept (up to the
 * whole period) and the active window is shortened to fit, so a warning is never cut.
 * @param {HazardRhythm} h
 * @param {number} t
 * @returns {HazardPhase}
 */
export function hazardPhase(h, t) {
  const period = h.period;
  if (!(period > 0) || !Number.isFinite(period) || !Number.isFinite(t)) return 'idle';
  const tell = Math.min(Math.max(h.tell, 0) || 0, period);
  const active = Math.min(Math.max(h.active, 0) || 0, period - tell);
  let u = (((t + (Number.isFinite(h.offset) ? h.offset : 0)) % period) + period) % period;
  if (u >= period) u = 0; // a tiny negative remainder can round up onto the period itself
  const idleEnd = period - tell - active;
  if (u < idleEnd) return 'idle';
  if (u < idleEnd + tell) return 'tell';
  return 'active';
}

/**
 * One attempt at a course (see the order of checks at the top of this file).
 * @param {Course} course
 * @returns {Attempt}
 */
export function createAttempt(course) {
  const hoops = Array.isArray(course.hoops) ? course.hoops : [];
  const seconds = course.seconds > 0 ? course.seconds : 0; // NaN or <= 0: no time at all
  /** @type {AttemptStatus} */
  let s = fresh();

  /** @returns {AttemptStatus} */
  function fresh() {
    return { status: 'running', reason: null, hazard: null, nextHoop: 0, timeLeft: seconds, total: hoops.length };
  }

  return {
    step(dt, input) {
      if (s.status !== 'running') return { ...s };
      s.timeLeft = Math.max(0, s.timeLeft - (dt > 0 ? dt : 0));
      if (s.nextHoop < hoops.length && hoopPassed(hoops[s.nextHoop], input.pos)) s.nextHoop++;
      if (hoops.length > 0 && s.nextHoop >= hoops.length) s.status = 'passed';
      else if (input.hazardHit) { s.status = 'failed'; s.reason = 'hazard'; s.hazard = input.hazardHit; }
      else if (input.belowCourse && input.grounded) { s.status = 'failed'; s.reason = 'ground'; }
      else if (s.timeLeft <= 0) { s.status = 'failed'; s.reason = 'time'; }
      return { ...s };
    },
    reset() {
      s = fresh();
      return { ...s };
    },
    snapshot() {
      return { ...s };
    },
  };
}
