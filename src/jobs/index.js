// Place jobs, lazy side: fetched beside the place's own chunk only when jobsApply says so (never imported by start-up code).
import { pickJob } from './pick.js';
import { TEST_RECIPE, TEST_RECIPES } from './testrecipes.js';
export { startJob } from './live.js';
export { useJobTools } from './tools.js';
export { registerActor, registerStepFx, atGround } from './kindslive.js';
export { registerEnding } from './live.js';
export const RECIPES_BY_PLACE = Object.freeze({}); // Tasks 20-22

// DEV AID: ?jobs=1&jobdev=<test-recipe-id> (test-ball, test-carry, test-search, ...) deals that TEST recipe (src/jobs/testrecipes.js) in any pilot
// place, whatever the place's own list says, so a real walk can be played and photographed before a place has a job. It only works together
// with ?jobs=1 (jobsApply still decides whether a walk has a job at all), it never touches RECIPES_BY_PLACE and it is not a way to get paid
// twice: the test recipes pay like any job, INTO THE REAL SAVE (dev use only, and single-device only: a room needs every member to run the same
// recipe list, so never use it in a room). Returns null for an id nobody knows.
const DEV_RECIPES = Object.freeze({ 'test-ball': TEST_RECIPE, ...Object.fromEntries(Object.values(TEST_RECIPES).map((r) => [r.id, r])) });
export function devRecipe(search) {
  try {
    const q = new URLSearchParams(typeof search === 'string' ? search : '');
    return q.get('jobs') === '1' ? (Object.hasOwn(DEV_RECIPES, q.get('jobdev')) ? DEV_RECIPES[q.get('jobdev')] : null) : null;
  } catch { return null; }
}

// Which job this walk gets (or null): the pick for a place, filtered by what each recipe needs. `can(need)` says whether a need ('grow', ...) is met.
export function planJob(areaId, { roomSeed, visits, last, can = () => true, search = globalThis.location?.search } = {}) {
  const dev = devRecipe(search);
  if (dev) return dev;
  const r = pickJob(RECIPES_BY_PLACE[areaId], { roomSeed, visits, last, can: (j) => (j.needs ?? []).every((n) => can(n)) });
  // A seeded recipe plays differently each solo walk: live.js seeds resolve() with the walk count, carried here (the start-up walk code is not touched).
  return r && typeof r.resolve === 'function' && (roomSeed === undefined || roomSeed === null) ? { ...r, visits } : r;
}
