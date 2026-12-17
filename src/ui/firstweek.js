// The first week of a new player on the everyday words (fun review 2026-12-03, ranked change 8): five nudges on the
// home screen's "next thing" line, in this order: the Park, a first job, the Market, a first story, a first found outfit.
// DEFAULT: OFF. ?firstweek=1 turns it on for one page load.
//
// Nothing is saved for it. Each step is done when the save already says so (walks, jobs, placeStories, foundWear), and
// those only ever grow, so a nudge steps aside once and never comes back. A step done early is skipped. A step whose
// place is not open yet WAITS: the line falls back to the ordinary rules, and no later step jumps the queue.
// Pure: a function of the save, the catalog and the switches. The words are tutorialwords.js (home.week.*).
import { areaShown } from '../edition.js';
import { areaOffer } from '../areaoffer.js';
import { seriesMode, SERIES_OFF } from '../wordset.js';
import { jobsOn, storyDone, JOB_PLACES } from '../jobs/jobflag.js';
import { PLACE_STORIES } from '../placestory/list.js';
import { storyBegun } from '../placestory/save.js';

/** @type {boolean | null} */ let forced = null;
export const setFirstWeekForced = (/** @type {boolean | null} */ v) => { forced = v; };
export function firstWeekOn() {
  if (forced !== null) return forced;
  try { return new URLSearchParams(globalThis.location?.search ?? '').get('firstweek') === '1'; } catch { return false; }
}

/** @typedef {Partial<import('../types/save.js').State>} Save */

// The older stories keep their own record: place -> the step at which it is told (jobflag.js STORY_DONE_STEP has the sources).
const toldAStory = (/** @type {Save} */ s) => Object.values(s.placeStories ?? {}).some((r) => r?.done === 1)
  || ['reef', 'treehouse', 'jungle', 'moon', 'crystal', 'snowville'].some((a) => (/** @type {import('../jobs/jobflag.js').Save} */ (s)[a]?.step ?? 0) > 0 && storyDone(a, /** @type {import('../jobs/jobflag.js').Save} */ (s)));
const didAJob = (/** @type {Save} */ s) => Object.keys(s.jobs?.done ?? {}).length > 0 || Object.values(s.jobs?.last ?? {}).some(Boolean);

/**
 * The nudge to show now, or null. `here` is where Explore goes today.
 * @param {Save} s the save @param {typeof import('../progression.js').CATALOG} catalog @param {string | null} here
 * @returns {{ id: string, pic: string, place?: string, price?: number, action: string } | null}
 */
export function firstWeekNudge(s, catalog, here) {
  // 'old' is a save from before the guided walk: that player knows the game already.
  if (!firstWeekOn() || seriesMode() !== SERIES_OFF || s.tutorial?.first === 'old') return null;
  const areas = catalog.areas;
  const owned = Array.isArray(s.unlocked?.areas) ? s.unlocked.areas : [];
  const shown = (/** @type {string} */ id) => Object.hasOwn(areas, id) && areaShown(/** @type {Record<string, typeof areas.neighborhood>} */ (areas)[id]);
  const walked = (/** @type {string} */ id) => (s.walks?.[id] ?? 0) > 0;
  // A nudge to walk at `place`: Explore when it is today's place already, else the tap picks it. A place not yet hers
  // says its price, because the tap buys it; one she cannot open yet gives null.
  const go = (/** @type {string} */ id, /** @type {string} */ pic, /** @type {string} */ place) => {
    let price = 0;
    if (!owned.includes(place)) {
      const offer = areaOffer(s, catalog, place);
      const req = offer?.requires;
      if (!offer || (req && (s.walks?.[req.area] ?? 0) < req.walks) || (s.points ?? 0) < offer.price) return null;
      price = offer.price;
    }
    return { id: price ? `${id}-buy` : id, pic, place, price, action: place === here ? 'start' : 'place' };
  };
  if (shown('park') && !walked('park')) return go('home.week.park', '🌳', 'park');
  if (jobsOn() && !didAJob(s)) {
    // Today's place when it has a job for her, else the Park or the town.
    const place = [here, 'park', 'neighborhood'].find((p) => !!p && JOB_PLACES.includes(p) && owned.includes(p) && shown(p) && storyDone(p, /** @type {import('../jobs/jobflag.js').Save} */ (s)));
    return place ? go('home.week.job', '🧺', place) : null;
  }
  if (shown('market') && !walked('market')) return go('home.week.market', '🧀', 'market');
  if (!toldAStory(s)) {
    // A story she has begun, else the town's own (hers from the start).
    const begun = Object.keys(s.placeStories ?? {}).find((p) => Object.hasOwn(PLACE_STORIES, p) && storyBegun(s.placeStories?.[p]) && !PLACE_STORIES[p].record && owned.includes(p) && shown(p));
    return go('home.week.story', '📖', begun ?? 'neighborhood');
  }
  if (!s.foundWear?.length) return { id: 'home.week.find', pic: '✨', action: 'start' };
  return null;
}
