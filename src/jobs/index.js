// Place jobs, lazy side: fetched beside the place's own chunk only when jobsApply says so (never imported by start-up code).
import { pickJob } from './pick.js';
import { TEST_RECIPE, TEST_RECIPES } from './testrecipes.js';
import './fx.js'; // the shared sight cues (shaft, callring)
import './duckfollow.js'; // the 'duck-follow' step effect: in the core chunk, not the runner's (which is at its 15 kB)
import { RECIPES_BY_PLACE, registerPlace, loadPlace, jobRunner } from './places/registry.js';
// The running job (live.js: steps, help ladder, glimpse, job box, finish) is a later chunk, fetched by loadPlace: no job is dealt before it is in (null otherwise).
export const startJob = (/** @type {Parameters<typeof import('./live.js').startJob>[0]} */ ctx) => jobRunner()?.startJob(ctx) ?? null;
export { runQuietly } from './quiet.js';
export { useJobTools } from './tools.js';
export { registerActor, registerStepFx, atGround } from './kindslive.js';
export { registerEnding } from './shared.js';
export { createStepSay } from './say.js'; // (these two ride in the core chunk: the runner's own is at its 15 kB)
export { liftFor } from './lift.js';
export { createGreeter } from './greet.js'; // (in the core chunk too, for the same reason)
export { createJobSet } from './notice.js';
export { availableJobs, cardLine, promoteJob, jobsFor, JOB_SET } from './jobset.js';
export { jobCardFor as cardFor, loadTwo, jobCueMissing } from './places/registry.js';
export { RECIPES_BY_PLACE, registerPlace, loadPlace }; // each place is its own lazy chunk (places/registry.js); only loaded places deal jobs

// DEV AID: ?jobs=1&jobdev=<recipe-id> (both spelled out: jobs being on by default is not enough) deals that recipe in any pilot place, whatever the place's own list says, so a real walk can be played and
// photographed. The id is a TEST recipe (src/jobs/testrecipes.js: test-ball, test-carry, test-search, ...) or a REAL one (docks-sardine, ...).
// It only works together with ?jobs=1 (jobsApply still decides whether a walk has a job at all), it never changes RECIPES_BY_PLACE and it is not a way to get paid
// twice: the test recipes pay like any job, INTO THE REAL SAVE (dev use only, and single-device only: a room needs every member to run the same
// recipe list, so never use it in a room). Returns null for an id nobody knows.
// (a real id is found once its place is loaded; the test recipes always)
const DEV_TEST_RECIPES = Object.freeze({ 'test-ball': TEST_RECIPE, ...Object.fromEntries(Object.values(TEST_RECIPES).map((r) => [r.id, r])) });
const devRecipes = () => ({ ...Object.fromEntries(Object.values(RECIPES_BY_PLACE).flat().map((r) => [r.id, r])), ...DEV_TEST_RECIPES });
export function devRecipe(/** @type {unknown} */ search) {
  try {
    const q = new URLSearchParams(typeof search === 'string' ? search : '');
    if (q.get('jobs') !== '1') return null;
    const all = devRecipes();
    return Object.hasOwn(all, /** @type {string} */ (q.get('jobdev'))) ? all[/** @type {string} */ (q.get('jobdev'))] : null;
  } catch { return null; }
}

// Which job this walk gets (or null): the pick for a place, filtered by what each recipe needs. `can(need)` says whether a need ('grow', ...) is met.
export function planJob(/** @type {string} */ areaId, /** @type {{ roomSeed?: number, visits?: number, last?: string, resumeId?: string, can?: (need: string) => boolean, search?: string }} */ { roomSeed, visits, last, resumeId, can = () => true, search = globalThis.location?.search } = {}) {
  const dev = devRecipe(search);
  if (dev) return dev;
  const ok = (/** @type {Record<string, unknown>} */ j) => (/** @type {string[]} */ (j.needs) ?? []).every((/** @type {string} */ n) => can(n));
  // A walk picked up again (resumeId: the saved job's id) is dealt THAT recipe, finished or not, so a finished job is not followed by a second, unpaid one.
  const again = resumeId ? (RECIPES_BY_PLACE[areaId] ?? []).find((j) => j.id === resumeId && ok(j)) : null;
  const r = again ?? pickJob(RECIPES_BY_PLACE[areaId], { roomSeed, visits, last, can: ok });
  // A seeded recipe plays differently each solo walk: live.js seeds resolve() with the walk count, carried here (the start-up walk code is not touched).
  return r && typeof r.resolve === 'function' && (roomSeed === undefined || roomSeed === null) ? { ...r, visits } : r;
}

// The recipes a walk may NOTICE (job sets: every job in the place, all day; not one dealt at the start). In a room only the room seed's pick: the room has no way to say
// "I started that one", so every device offers the same single job. ?jobdev= still deals one recipe at once. A walk picked up again keeps its saved job in the list.
export function planJobs(/** @type {string} */ areaId, /** @type {{ roomSeed?: number, visits?: number, last?: string, resumeId?: string, can?: (need: string) => boolean, search?: string }} */ opts = {}) {
  const { roomSeed, can = () => true, search = globalThis.location?.search } = opts;
  const dev = devRecipe(search);
  if (dev) return dev;
  const ok = (/** @type {Record<string, unknown>} */ j) => (/** @type {string[]} */ (j.needs) ?? []).every((/** @type {string} */ n) => can(n));
  if (roomSeed !== undefined && roomSeed !== null) { const one = planJob(areaId, opts); return one ? [one] : null; }
  const only = /** @type {{ __ptOnly?: string }} */ (globalThis).__ptOnly; // (the play-test harness watches one job at a time; no player's page sets it)
  const all = (RECIPES_BY_PLACE[areaId] ?? []).filter((j) => (only ? j.id === only : ok(j)));
  return all.length || only ? all : null; // (an empty set is still a set: the place behaves as on any job walk)
}
