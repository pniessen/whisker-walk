// The play-test judge (pure): which step the job is on, how long since it moved, and when that is a BARRIER. The player never
// sees any of it. Step 0 is "find the job" (walk up to its trouble); steps 1..n are the recipe's own.
export const STUCK_AFTER = 25; // actions without step progress
export const QUICK_STUCK_AFTER = 40; // a find, a quest or a tally has no steps to move between: she gets longer to get there and do it
// A long errand (a race, a hop course, a trail, a hand-built job) is two steps here, "start it" and "finish it", and each is many actions.
export const LONG_START_AFTER = 60;
export const LONG_FINISH_AFTER = 80;

/** Actions without progress before a step is a barrier, for one watch: a number, or by the step she is on. */
export function budgetFor(/** @type {{ type: string, claim?: string }} */ watch, /** @type {boolean} */ wished = false) {
  const long = watch.type === 'errand' || (watch.type === 'award' && !!watch.claim);
  const rest = long ? LONG_FINISH_AFTER : watch.type === 'job' || watch.type === 'save' ? STUCK_AFTER : QUICK_STUCK_AFTER;
  // With a wish she sets off to look for it, which may be across the whole place: starting gets the long allowance, whatever the item.
  const first = long || wished ? LONG_START_AFTER : rest;
  return (/** @type {number} */ step) => (step === 0 ? first : rest);
}
export const CONFUSED_AFTER = 12; // more actions than this on one step reads as "done after confusion"

/** @typedef {{ job: string | null, index: number, steps: string[] | null, done: boolean }} State */
/** @typedef {{ step: number, kind: string, result: 'unaided' | 'confused' | 'blocked', actions: number }} Row */

export function createJudge({ target, stuckAfter = /** @type {number | ((step: number) => number)} */ (STUCK_AFTER), confusedAfter = CONFUSED_AFTER }) {
  const patience = (/** @type {number} */ step) => (typeof stuckAfter === 'function' ? stuckAfter(step) : stuckAfter);
  let reached = 0; // the step she is on now
  let since = 0; // actions since the last progress
  let total = 0;
  let kinds = /** @type {string[]} */ ([]);
  let done = false;
  /** @type {Row[]} */ const rows = [];
  const diversions = new Set();
  const name = (/** @type {number} */ i) => (i === 0 ? 'find' : kinds[i - 1] ?? '?');

  function progressOf(/** @type {State} */ s) {
    if (s.job === target) {
      kinds = s.steps ?? kinds;
      return s.done ? kinds.length + 1 : s.index + 1;
    }
    if (s.job) diversions.add(s.job);
    // the finished job has been put away (no job, "done"), after she was on its last step
    else if (s.done && kinds.length && reached >= kinds.length) return kinds.length + 1;
    return reached;
  }
  function pass(/** @type {number} */ to, /** @type {boolean} */ byJudge) {
    for (let i = reached; i < to; i++) {
      const first = i === reached;
      rows.push({ step: i, kind: name(i), result: first && byJudge ? 'blocked' : first && since > confusedAfter ? 'confused' : 'unaided', actions: first ? since : 0 });
    }
    reached = to;
    since = 0;
    if (kinds.length && reached > kinds.length) done = true;
  }
  return {
    /** After each of the player's actions. -> { barrier: step } when she is stuck, else {}. */
    act(/** @type {State} */ state) {
      if (done) return {};
      total += 1;
      since += 1;
      const p = progressOf(state);
      if (p > reached) pass(p, false);
      else if (since >= patience(reached)) return { barrier: reached };
      return {};
    },
    /** The judge moved her past the step she was stuck on; `state` is read after. -> false when the game did not move (she stays on it). */
    skipped(/** @type {State} */ state) {
      const p = progressOf(state);
      if (p <= reached) { since = 0; return false; }
      pass(p, true);
      return true;
    },
    get step() { return reached; },
    get done() { return done; },
    get actions() { return total; },
    kind: () => name(reached),
    summary: () => ({ target, done, actions: total, steps: rows.slice(), stoppedAt: done ? null : { step: reached, kind: name(reached), actions: since }, otherJobs: [...diversions] }),
  };
}
