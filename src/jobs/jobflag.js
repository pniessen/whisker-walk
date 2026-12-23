// Place jobs, start-up side (tiny): the switch and the rule for which walks get a job.
// SWITCHED ON (2026-12-04, the owner): jobs and errands for everyone. ?jobs=0 turns them off in a browser, ?jobs=1 on; with nothing in the address, or no address bar at all
// (the iOS app has none to type; node tests), JOBS_DEFAULT_ON decides. Read at call time, never at import. A test forces it with setJobsForced.
import { jobsKeyOf } from './jobskey.js';
export const JOBS_DEFAULT_ON = true;
/** @type {boolean | null} */ let forced = null;
export function jobsOn() {
  if (forced !== null) return forced;
  try {
    const q = new URLSearchParams(globalThis.location?.search ?? '').get('jobs');
    return q === '0' ? false : q === '1' ? true : JOBS_DEFAULT_ON;
  } catch {
    return JOBS_DEFAULT_ON;
  }
}
export function setJobsForced(/** @type {number} */ v) { forced = v === null || v === undefined ? null : !!v; }

export const JOB_PLACES = ['docks', 'reef', 'woods', 'park', 'neighborhood', 'farm', 'market', 'fair', 'roofs', 'seaside', 'house', 'lighthouse', 'treehouse', 'greenhouse', 'jungle', 'crystal', 'moon', 'snowville', 'moor', 'river', 'pines', 'gorge', 'venice', 'savanna', 'granite'];
/** Worlds behind a dev switch that have place jobs but are not job places of the save yet: the save's id fingerprint (test/saveids.test.js) reads JOB_PLACES, so a world joins that list with its save step and never before. */
export const DEV_JOB_PLACES = ['terraces', 'redrockdesert', 'tumbleford', 'scottishhighlands', 'piratecove', 'castlehill', 'nightmarket'];
export const isJobPlace = (/** @type {unknown} */ id) => JOB_PLACES.includes(/** @type {string} */ (id)) || DEV_JOB_PLACES.includes(/** @type {string} */ (id));

// Pilot rules: a pilot place, never the den, not during an unfinished guided lesson, a place with a story (STORY_DONE_STEP) only once it is told, and in a room only when every member advertises the jobs capability (roomCaps).
export function jobsApply(/** @type {{ areaId?: string, isDen?: boolean, lesson?: unknown, roomCaps?: boolean, storyDone?: boolean, roomSeed?: number }} */ { areaId, isDen, lesson, roomCaps = false, storyDone: done = true, roomSeed } = {}) {
  if (!jobsOn() || isDen || !done || !isJobPlace(areaId)) return false;
  // (in a room the guided lesson never blocks: whether a member is mid-lesson is not the same on every device, and the job must be there for all or none)
  if (roomSeed === undefined && lesson && !(/** @type {{ finished?: boolean }} */ (lesson)).finished) return false;
  if (roomSeed !== undefined && roomCaps !== true) return false;
  return true;
}

// The jobs capability a member advertises in the room profile: JOBS_KEY plus 'g' when this device has the grow areas on (they change which recipes
// can be picked). A room walk has a job only when every member's value EQUALS this device's, so all devices pick from the same list. An older build
// or a flag-off build sends nothing. JOBS_KEY is worked out from the per-place recipe pins (src/jobs/jobskey.js; test/jobskey.test.js says how to
// re-pin a place whose recipes changed); bump JOBS_RULES only when a shared rule changes, not a recipe.
export const JOBS_RULES = 52;
/** @type {Record<string, unknown>} */ let pins = {};
try { pins = import.meta.glob('./pins/*.json', { eager: true, import: 'default' }); } catch { /* plain node (scripts/buildjson.mjs reads JOB_PLACES only); Vite and Vitest always fill this, and test/jobskey.test.js checks the key against every pin */ }
export const JOBS_KEY = jobsKeyOf(pins, JOBS_RULES);
export const jobsCap = (grow = false) => (jobsOn() ? JOBS_KEY + (grow ? 'g' : '') : null);
// jobsAgreed(roster, selfId, grow, areaId) -> true when this device runs jobs and every other member carries the very same value (her own entry may not
// have come back from presence yet, and her own build is what she plays with). An empty room is just her: true. With an areaId that has a story row, every other member must also have told that story.
export function jobsAgreed(/** @type {({ playerId?: string, jobs?: string, sd?: string[] } | null)[] | null | undefined} */ roster, /** @type {string | undefined} */ selfId, grow = false, /** @type {string} */ areaId) {
  const mine = jobsCap(grow);
  if (!mine) return false;
  const others = Array.isArray(roster) ? roster.filter((m) => m?.playerId !== selfId) : [];
  return others.every((m) => m && m.jobs === mine && (!STORY_DONE_STEP[areaId] || m.sd?.includes(areaId)));
}

// Places whose job waits for their story: area -> step at which the story is done (read from state[area].step: every save key is the area's id). 
// A row only matters once its area is in JOB_PLACES. Sources:
//   reef state.reef.step 7 (Marlo's story)   treehouse state.treehouse.step 7 (the letter story)
//   jungle state.jungle.step 7: src/world/junglemission.js:6,16 (STEP.done)   moon state.moon.step 8: src/world/moonmission.js:6,17,29 (STEP.replied)
//   crystal state.crystal.step 7 (the whole of Lumi's story, STEP.done): src/crystalmission.js:22   snowville state.snowville.step 7: src/world/snowvillemission.js:6,14,22 (STEP.done)
/** @type {Record<string, number>} */
export const STORY_DONE_STEP = { reef: 7, treehouse: 7, jungle: 7, moon: 8, crystal: 7, snowville: 7 };
/** @typedef {Record<string, { step?: number } | undefined>} Save */
export const storyDone = (/** @type {string} */ a, /** @type {Save | undefined} */ st) => !((/** @type {number} */ (st?.[a]?.step) | 0) < STORY_DONE_STEP[a]);
// A room has the job in a gated place only when EVERY member has told its story: each jobs device sends sd, the list of its done areas ,
// so the job is there for all or for none. A member sending no sd (an older build) means no job in a gated place.
export const storyField = (/** @type {object | undefined} */ state, grow = false) => (jobsCap(grow) ? { sd: Object.keys(STORY_DONE_STEP).filter((a) => storyDone(a, /** @type {Save | undefined} */ (state))) } : {});
