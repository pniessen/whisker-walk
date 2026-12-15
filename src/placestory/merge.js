// Two devices' records, merged (save.js has the shape). Lazy: only catmerge.js imports it.
import { STORY_PLACE_IDS, cleanRecord, cleanPlaceStories } from './save.js';

/** @typedef {import('../types/placestory.js').PlaceStoryRecord} PlaceStoryRecord */
/** @typedef {import('../types/placestory.js').PlaceStories} PlaceStories */

const faster = (/** @type {number} */ a, /** @type {number} */ b) => (a && b ? Math.min(a, b) : a || b);
const popcount = (/** @type {number} */ n) => n.toString(2).split('1').length - 1;
// Which record is further along: > 0 the first, < 0 the second, 0 level.
const ahead = (/** @type {PlaceStoryRecord} */ a, /** @type {PlaceStoryRecord} */ b) => a.done - b.done || a.step - b.step || popcount(a.flags) - popcount(b.flags);
const same = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a.join() === b.join();

// Two devices' records. Nothing earned is lost: step and done the larger, flags and keeps either side's, scores the higher,
// times the faster. The slot (one place-marker, so it cannot be mixed) is the further side's; level, the side that changed it
// since the last sync, else the one saved later.
/** @param {PlaceStories} local @param {PlaceStories} cloud @param {PlaceStories | undefined} base @param {boolean} cloudNewer */
export function mergePlaceStories(local, cloud, base, cloudNewer) {
  const out = /** @type {PlaceStories} */ ({});
  for (const id of STORY_PLACE_IDS) {
    const l = cleanRecord(local[id]); const c = cleanRecord(cloud[id]);
    const was = base ? cleanRecord(base[id]) : null;
    const d = ahead(l, c);
    const slot = d > 0 ? l.slot : d < 0 ? c.slot : was && same(l.slot, was.slot) ? c.slot : was && same(c.slot, was.slot) ? l.slot : cloudNewer ? c.slot : l.slot;
    out[id] = {
      step: Math.max(l.step, c.step), done: Math.max(l.done, c.done), flags: l.flags | c.flags, keeps: l.keeps | c.keeps,
      best: l.best.map((n, i) => Math.max(n, c.best[i])), time: l.time.map((n, i) => faster(n, c.time[i])), slot, seen: (l.seen ?? 0) | (c.seen ?? 0),
    };
  }
  return cleanPlaceStories(out);
}
