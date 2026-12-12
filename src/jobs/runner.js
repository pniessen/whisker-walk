// =============================================================================
// PLACE JOBS: THE STEP RUNNER (pure core, task 4). No THREE, no DOM, no timers.
// Walks a recipe's steps in order using KINDS. Never ticks a finished step.
// =============================================================================
import { KINDS } from './kinds.js';
/** @typedef {import('../types/jobs.js').JobStep} JobStep */

const isPlain = /** @type {<T>(o: T) => o is NonNullable<T>} */ ((o) => !!o && typeof o === 'object' && !Array.isArray(o));

// Layer a saved state over a fresh init (copying it); arrays in the init stay arrays.
function repair(/** @type {Record<string, unknown>} */ init, /** @type {object} */ saved) {
  const out = { ...init, ...JSON.parse(JSON.stringify(saved)) };
  for (const k of Object.keys(init)) if (Array.isArray(init[k]) && !Array.isArray(out[k])) out[k] = init[k];
  return out;
}

export function createJobRun(/** @type {{ id?: string, steps?: JobStep[] } | null | undefined} */ recipe, saved = /** @type {{ id?: string, index: number, state?: object } | null} */ (null)) {
  const steps = (recipe && Array.isArray(recipe.steps)) ? recipe.steps : [];
  const fresh = (/** @type {number} */ i) => /** @type {(step: JobStep) => Record<string, unknown>} */ (KINDS[/** @type {keyof typeof KINDS} */ (steps[i].kind)].init)(steps[i]);

  let index = 0;
  let state = steps.length ? fresh(0) : {};
  if (isPlain(saved) && recipe && saved.id === recipe.id && Number.isInteger(saved.index) && saved.index >= 0 && saved.index < steps.length) {
    index = saved.index;
    state = isPlain(saved.state) ? repair(fresh(index), saved.state) : fresh(index);
  }
  let done = steps.length === 0;

  const finishStep = () => {
    if (index >= steps.length - 1) { done = true; return; }
    index += 1;
    state = fresh(index);
  };

  const run = {
    recipe,
    get index() { return index; },
    get done() { return done; },
    stamps: () => steps.map((/** @type {JobStep} */ s, /** @type {number} */ i) => (done || i < index ? s.stamp : null)),
    current: () => (done ? null : steps[index]),
    tick(/** @type {import('../types/jobs.js').JobFacts} */ facts) {
      if (done) return {};
      const step = steps[index];
      const r = KINDS[/** @type {keyof typeof KINDS} */ (step.kind)].tick(state, facts, step);
      if (r.failed) {
        state = fresh(index);
        return { failed: { retry: step.retry } };
      }
      state = r.state;
      if (!r.done) return {};
      const i = index;
      finishStep();
      return done ? { stepDone: i, jobDone: true } : { stepDone: i };
    },
    // A partner finished step i: a step at or past the current one steps the job on through the gap (a dropped event strands nobody), each
    // skipped step done with its stamp. An earlier step, a step past the end, or a finished job: false.
    credit(/** @type {number} */ i) {
      if (done || !Number.isInteger(i) || i < index || i >= steps.length) return false;
      while (!done && index <= i) finishStep();
      return true;
    },
    snapshot: () => ({ id: recipe ? recipe.id : undefined, index, state: JSON.parse(JSON.stringify(state)) }),
  };
  return run;
}
