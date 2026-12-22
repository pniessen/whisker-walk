// The play-test judge (pure): which step the job is on, how long since it moved, and when that is a BARRIER. The player never
// sees any of it. Step 0 is "find the job" (walk up to its trouble); steps 1..n are the recipe's own. A story has no "find": it
// starts on its first step (`first: 1`).
export const STUCK_AFTER = 25; // actions without step progress, on a near, plain step
export const CONFUSED_AFTER = 12; // more actions than this on one step reads as "done after confusion"
// Patience by kind of step: a walk to someone, a trail or a hidden find takes more actions than a press at hand.
export const MORE_FOR = Object.freeze({ find: 10, listen: 10, follow: 10, search: 15, sneak: 10, hunt: 10, errand: 15, quick: 15, story: 10 });
export const FAR_FROM = 12; // metres: a goal further than this at the step's start gives one more action for every FAR_EACH metres
export const FAR_EACH = 5;
export const FAR_MOST = 20;

/** The actions a step may take before it is a barrier: by its kind, and by how far its goal was when it opened. */
export function patience(/** @type {string} */ kind, /** @type {number | null} */ metres, base = STUCK_AFTER) {
  const k = String(kind).split('.')[0];
  const more = MORE_FOR[/** @type {keyof typeof MORE_FOR} */ (k)] ?? (/^\d/.test(k) ? MORE_FOR.story : 0);
  const far = metres && metres > FAR_FROM ? Math.min(FAR_MOST, Math.floor((metres - FAR_FROM) / FAR_EACH)) : 0;
  return base + more + far;
}

/** @typedef {{ job: string | null, index: number, steps: string[] | null, done: boolean }} State */
/** @typedef {{ step: number, kind: string, result: 'unaided' | 'confused' | 'blocked' | 'game', actions: number }} Row */

/**
 * @param {{ target: string, stuckAfter?: number, confusedAfter?: number, first?: number, far?: () => number | null, byGame?: (kind: string) => boolean }} o
 *   far: how far the goal is now (read when a step opens); byGame: the game itself took this step (a story's own nudge)
 */
export function createJudge({ target, stuckAfter = STUCK_AFTER, confusedAfter = CONFUSED_AFTER, first = 0, far = () => null, byGame = () => false }) {
  let reached = first; // the step she is on now
  let since = 0; // actions since the last progress
  let total = 0;
  let kinds = /** @type {string[]} */ ([]);
  let done = false;
  let limit = -1; // this step's patience, set on its first action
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
      const one = i === reached;
      const game = byGame(name(i));
      rows.push({ step: i, kind: name(i), result: game ? 'game' : one && byJudge ? 'blocked' : one && since > confusedAfter ? 'confused' : 'unaided', actions: one ? since : 0 });
    }
    reached = to;
    since = 0;
    limit = -1;
    if (kinds.length && reached > kinds.length) done = true;
  }
  return {
    /** After each of the player's actions. -> { barrier: step } when she is stuck, else {}. */
    act(/** @type {State} */ state) {
      if (done) return {};
      total += 1;
      since += 1;
      const p = progressOf(state);
      if (limit < 0) limit = stuckAfter === STUCK_AFTER ? patience(name(reached), far()) : stuckAfter;
      if (p > reached) pass(p, false);
      else if (since >= limit) return { barrier: reached };
      return {};
    },
    /** The judge moved her past the step she was stuck on; `state` is read after. -> false when the game did not move (she stays on it). */
    skipped(/** @type {State} */ state) {
      const p = progressOf(state);
      if (p <= reached) { since = 0; return false; }
      pass(p, true);
      return true;
    },
    /** The player gave up on the step she is on: the count starts again there. */
    reset() { since = 0; },
    get step() { return reached; },
    get done() { return done; },
    get actions() { return total; },
    get limit() { return limit; },
    kind: () => name(reached),
    summary: () => ({ target, done, actions: total, steps: rows.slice(), stoppedAt: done ? null : { step: reached, kind: name(reached), actions: since }, otherJobs: [...diversions] }),
  };
}
