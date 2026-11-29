// Place jobs, start-up side (tiny): the switch and the rule for which walks get a job.
// ?jobs=1 on, ?jobs=0 or nothing off. Read at call time, never at import. A test forces it with setJobsForced.
let forced = null;
export function jobsOn() {
  if (forced !== null) return forced;
  try {
    const s = globalThis.location?.search;
    return typeof s === 'string' && new URLSearchParams(s).get('jobs') === '1';
  } catch {
    return false;
  }
}
export function setJobsForced(v) { forced = v === null || v === undefined ? null : !!v; }

export const JOB_PLACES = ['docks', 'reef', 'woods'];

// Pilot rules: a pilot place, never the den, not during an unfinished guided lesson, the Reef only once Marlo's story is done (step 7),
// and in a room only when every member advertises the jobs capability (roomCaps).
export function jobsApply({ areaId, isDen, lesson, roomCaps = false, reefStep = 0, roomSeed } = {}) {
  if (!jobsOn() || isDen || !JOB_PLACES.includes(areaId)) return false;
  if (lesson && !lesson.finished) return false;
  if (areaId === 'reef' && !(reefStep >= 7)) return false;
  if (roomSeed !== undefined && roomCaps !== true) return false;
  return true;
}
