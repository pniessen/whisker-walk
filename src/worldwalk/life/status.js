// How one place stands for this save, as the living map's marks, flags and invitations read it. Pure: a function of the save,
// the catalog and the map's stop; nothing is written, no DOM, no THREE.
import { progressMarks } from '../model.js';
import { STORY_DONE_STEP, storyDone } from '../../jobs/jobflag.js';
import { JOB_SET } from '../../jobs/jobset.js';
import { PLACE_STORIES } from '../../placestory/list.js';
import { storyRow } from '../../placestory/hook.js';
import { readSaga } from '../../placestory/longdry/rules.js';
import { growOn } from '../../grow.js';
import { raftOn } from '../../raftflag.js';

/**
 * @typedef {{
 *   open: boolean, walked: boolean, story: 'new' | 'begun' | 'done' | null,
 *   jobsDone: number, jobsLeft: number, finds: number | null, complete: boolean }} PlaceStatus
 */

const stepWord = (/** @type {boolean} */ done, /** @type {number} */ step) => (done ? 'done' : step > 0 ? 'begun' : 'new');

/** A new place story's word, or null when it has none on offer. @param {import('../../types/save.js').State} state @param {string} place @returns {PlaceStatus['story']} */
function placeStoryStatus(state, place) {
  if (!Object.hasOwn(PLACE_STORIES, place)) return null;
  // A story behind a switch that is off is not on offer, so it is never 'new'. One already begun or finished (a saved record) still shows.
  const offered = (/** @type {PlaceStatus['story']} */ word) => (word === 'new' && !storyRow(place) ? null : word);
  if (PLACE_STORIES[place].record === 'longdry') { // (one story across the five clan territories)
    const saga = readSaga(state?.placeStories?.longdry);
    return offered(stepWord(saga.done, saga.step));
  }
  const rec = state?.placeStories?.[place];
  if (place === 'seaside' && !rec?.step && !raftOn()) return null; // (the raft's switch is off and she never began it: no story here)
  // (the Seaside raft's later parts are not built yet: nothing waits there after the second step, as nextjob/pointer.js has it)
  return offered(stepWord(!!rec?.done || (place === 'seaside' && (rec?.step ?? 0) >= 2), rec?.step ?? 0));
}

/** The place's story, or null when it has none. @param {import('../../types/save.js').State} state @param {string} place @returns {PlaceStatus['story']} */
function storyStatus(state, place) {
  if (!STORY_DONE_STEP[place]) return placeStoryStatus(state, place);
  const saved = /** @type {Record<string, { step?: number } | undefined>} */ (/** @type {unknown} */ (state));
  const own = stepWord(storyDone(place, saved), saved?.[place]?.step ?? 0);
  // (Snowville has a bonus story after its own: it counts once her own is told)
  return own === 'done' ? placeStoryStatus(state, place) ?? own : own;
}

/**
 * `complete`: it is open, there was something to do there, its story is told and every one of its recipe jobs is done.
 * @param {import('../../types/save.js').State} state
 * @param {{ areas?: Record<string, unknown> }} catalog
 * @param {{ id: string, open: boolean }} stop a stop of walkMapModel
 * @param {{ grow?: boolean }} [o] the Woods' kitten job is only there with the bigger areas on
 * @returns {PlaceStatus}
 */
export function placeStatus(state, catalog, stop, { grow = growOn() } = {}) {
  const known = Object.hasOwn(catalog?.areas ?? {}, stop.id);
  const marks = progressMarks(state, stop.id);
  const done = state?.jobs?.done ?? {};
  const all = known ? JOB_SET.filter((r) => r.place === stop.id && r.source === 'recipe') : [];
  const jobsDone = all.filter((r) => done[r.id]).length;
  const jobsLeft = all.filter((r) => !done[r.id] && (r.id !== 'woods-kitten' || grow)).length;
  const story = known ? storyStatus(state, stop.id) : null;
  return {
    open: !!stop.open,
    walked: marks.walks > 0,
    story,
    jobsDone,
    jobsLeft,
    finds: marks.finds,
    complete: !!stop.open && (story === null || story === 'done') && jobsLeft === 0 && (story === 'done' || jobsDone > 0),
  };
}
