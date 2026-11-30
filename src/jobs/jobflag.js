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

export const JOB_PLACES = ['docks', 'reef', 'woods', 'park', 'neighborhood', 'farm', 'market', 'fair', 'roofs', 'seaside', 'house', 'lighthouse', 'treehouse', 'greenhouse'];

// Pilot rules: a pilot place, never the den, not during an unfinished guided lesson, the Reef only once Marlo's story is done (step 7),
// the Treehouse only once the letter story is told (step 7), and in a room only when every member advertises the jobs capability (roomCaps).
export function jobsApply(/** @type {{ areaId?: string, isDen?: boolean, lesson?: unknown, roomCaps?: boolean, reefStep?: number, treeStep?: number, roomSeed?: number }} */ { areaId, isDen, lesson, roomCaps = false, reefStep = 0, treeStep = 0, roomSeed } = {}) {
  if (!jobsOn() || isDen || !JOB_PLACES.includes(areaId)) return false;
  // (in a room the guided lesson never blocks: whether a member is mid-lesson is not the same on every device, and the job must be there for all or none)
  if (roomSeed === undefined && lesson && !(/** @type {{ finished?: boolean }} */ (lesson)).finished) return false;
  if (areaId === 'reef' && !(reefStep >= REEF_STEP_DONE)) return false;
  if (areaId === 'treehouse' && !(treeStep >= REEF_STEP_DONE)) return false; // (the letter story ends at step 7 too)
  if (roomSeed !== undefined && roomCaps !== true) return false;
  return true;
}

// The jobs capability a member advertises in the room profile: JOBS_KEY (bump it whenever the recipe list changes; test/jobskey.test.js enforces
// that) plus 'g' when this device has the grow areas on (they change which recipes can be picked). A room walk has a job only when every member's
// value EQUALS this device's, so all devices pick from the same list. An older build or a flag-off build sends nothing.
export const JOBS_KEY = 'j7';
export const jobsCap = (grow = false) => (jobsOn() ? JOBS_KEY + (grow ? 'g' : '') : null);
// jobsAgreed(roster, selfId, grow) -> true when this device runs jobs and every other member carries the very same value (her own entry may not
// have come back from presence yet, and her own build is what she plays with). An empty room is just her: true.
export function jobsAgreed(roster, selfId, grow = false) {
  const mine = jobsCap(grow);
  if (!mine) return false;
  const others = Array.isArray(roster) ? roster.filter((m) => m?.playerId !== selfId) : [];
  return others.every((m) => m && m.jobs === mine);
}

// The Reef's errand is a job only after Marlo's story, and a room has the Reef job only when EVERY member has finished it (each device sends
// reefDone: 1 in its room profile, only on a jobs build with the story done), so the job is there for all of them or for none.
export const REEF_STEP_DONE = 7;
// (the Treehouse's letter story likewise: treeDone, sent when its step is 7)
export const reefDoneField = (reefStep = 0, grow = false, treeStep = 0) => (jobsCap(grow) ? { ...(reefStep >= REEF_STEP_DONE ? { reefDone: 1 } : {}), ...(treeStep >= REEF_STEP_DONE ? { treeDone: 1 } : {}) } : {});
export function reefAgreed(roster, selfId, key = 'reefDone') {
  const others = Array.isArray(roster) ? roster.filter((m) => m?.playerId !== selfId) : [];
  return others.every((m) => m && m[key] === 1);
}
// What a room needs for a job in this place: every member runs the same jobs list, and for the Reef every member has finished its story.
export const roomJobsAgreed = (areaId, roster, selfId, grow = false) => jobsAgreed(roster, selfId, grow) && (areaId !== 'reef' || reefAgreed(roster, selfId)) && (areaId !== 'treehouse' || reefAgreed(roster, selfId, 'treeDone'));
