// Reading and writing one place's record (save.js has the shape). Lazy: the host imports it.
import { STORY_PLACE_IDS, LIMITS, whole, bits, cleanRecord, cleanPlaceStories, storyWearOwned } from './save.js';
import { PLACE_STORIES } from './list.js';

/** @typedef {import('../types/placestory.js').PlaceStoryChange} PlaceStoryChange */
/** @typedef {import('../types/placestory.js').PlaceStories} PlaceStories */

// A copy of her record for a place (a fresh one where there is none).
/** @param {{ placeStories?: PlaceStories } | null | undefined} state @param {string} place */
export const storyRecord = (state, place) => cleanRecord(state?.placeStories?.[place]);

const faster = (/** @type {number} */ a, /** @type {number} */ b) => (a && b ? Math.min(a, b) : a || b);

// Applies a change to `state`. True when anything changed (the caller saves then). Gives any thing to wear the change earns.
/** @param {{ placeStories: PlaceStories, unlocked?: { accessories: string[] } }} state @param {string} place @param {PlaceStoryChange} change */
export function writePlaceStory(state, place, change, rows = PLACE_STORIES) {
  if (!STORY_PLACE_IDS.includes(place) || !change) return false;
  const was = storyRecord(state, place);
  const next = storyRecord(state, place);
  next.step = Math.max(next.step, whole(change.step, LIMITS.step));
  if (change.done === true) next.done = 1;
  next.flags |= bits(change.flags);
  next.keeps |= bits(change.keeps);
  const seen = (next.seen ?? 0) | bits(change.seen);
  if (seen) next.seen = seen;
  const at = (/** @type {[number, number] | undefined} */ pair, /** @type {number} */ n) => (pair && Number.isInteger(pair[0]) && pair[0] >= 0 && pair[0] < n ? pair[0] : -1);
  const b = at(change.best, LIMITS.bests);
  if (b >= 0) next.best[b] = Math.max(next.best[b], whole(change.best?.[1], LIMITS.best));
  const t = at(change.time, LIMITS.bests);
  if (t >= 0) next.time[t] = faster(next.time[t], whole(change.time?.[1], LIMITS.time));
  const s = at(change.slot, LIMITS.slots);
  if (s >= 0) next.slot[s] = whole(change.slot?.[1], LIMITS.slot);
  if (JSON.stringify(next) === JSON.stringify(was)) return false;
  state.placeStories = cleanPlaceStories({ ...state.placeStories, [place]: next });
  const owned = state.unlocked?.accessories;
  if (owned) for (const id of storyWearOwned(state.placeStories, rows)) if (!owned.includes(id)) owned.push(id);
  return true;
}
