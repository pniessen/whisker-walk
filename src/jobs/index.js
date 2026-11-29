// Place jobs, lazy side: fetched beside the place's own chunk only when jobsApply says so (never imported by start-up code).
import { pickJob } from './pick.js';
export { startJob } from './live.js';
export { useJobTools } from './tools.js';
export const RECIPES_BY_PLACE = Object.freeze({}); // Tasks 20-22

// Which job this walk gets (or null): the pick for a place, filtered by what each recipe needs. `can(need)` says whether a need ('grow', ...) is met.
export function planJob(areaId, { roomSeed, visits, last, can = () => true } = {}) {
  return pickJob(RECIPES_BY_PLACE[areaId], { roomSeed, visits, last, can: (j) => (j.needs ?? []).every((n) => can(n)) });
}
