// What the home screen's "next thing" line and the end-of-walk card point at: the next job or story step (docs/fun-review-2026-12.md,
// ranked change 1). A lazy file, reached through ui/nextthing.js loadPointer() and the world map's invitations (worldwalk/life/invite.js), by import() alone. Pure: a function of the save.
//
// Only places she owns and can walk today count. The first of these that is true wins:
//   1. a story she has begun and not finished: the one furthest along;
//   2. a place where some jobs are done and some are not: the one with the fewest left;
//   3. the next open place with anything left, today's place first, then the order places unlock in.
// Ties go to today's place, then the unlock order. Nothing open: null, and the older lines show.
// Jobs counted are the place recipes (state.jobs.done holds only those); a place's hand-built jobs and errands of the day are not.
import { isJobPlace, STORY_DONE_STEP, jobsOn, storyDone } from '../jobs/jobflag.js';
import { JOB_SET } from '../jobs/jobset.js';
import { LINES } from '../jobs/jobwords.js';
import { mochiOn, storyRow } from '../placestory/hook.js';
import { mochiNext } from '../placestory/mochi/next.js';
import { dueOn, readSaga, TERRITORIES } from '../placestory/longdry/rules.js';
import { longDryNext } from '../placestory/longdry/nextwords.js';
import { storyDue as magpieDue } from '../placestory/roofs/rules.js';
import { dayStamp, roundupDayAlways, stageDue as roundupDue } from '../placestory/farm/rules.js';
import { moonDayAlways, stageDue as moonDue } from '../placestory/greenhouse/rules.js';
import { hasSkill } from '../skills.js';
import { growOn } from '../grow.js';
import { areaShown, placeName } from '../edition.js';
import { STORY_HOOKS } from './nextjobwords.js';
import { note } from '../diagnostics.js';

export { NEXT_TIME } from './nextjobwords.js';

// Every place's job rows and names come in a lazy file of their own (a new place adds nothing here); ui/nextthing.js takes this chunk as ready once they are in.
// (a promise, not a top-level await: the bundler pulls a chunk with one into start-up)
// (a chunk that does not come is noted in the diagnostics, and the pointer then finds no rows: it still resolves)
export const rowsReady = import('../jobs/allrows.js').then((m) => m.loadAllRows(), (err) => { note('area', err); });

/** @typedef {import('../types/save.js').State} State */
/** @typedef {typeof import('../progression.js').CATALOG} Catalog */
/** @typedef {{ place: string, kind: 'job' | 'story', id: string, pic: string, text: string }} Pointer */
/** @typedef {{ place: string, story: { begun: boolean, along: number, gate: boolean } | null, open: string[], done: number }} PlaceNow */

// A place story's number of steps (its rules file), for "furthest along". The old six use STORY_DONE_STEP.
const STEPS = /** @type {Record<string, number>} */ ({ neighborhood: 5, fair: 2, house: 6, lighthouse: 3, docks: 4, roofs: 3, market: 5, seaside: 7, greenhouse: 4, farm: 4, venice: 5 });

// One stage a calendar day: after today's, a walk there has no stage (each story's own rule and its new-day switch).
const DAILY = /** @type {Record<string, (rec: Parameters<typeof roundupDue>[0]) => number>} */ ({ farm: (rec) => roundupDue(rec, dayStamp(), roundupDayAlways()), greenhouse: (rec) => moonDue(rec, dayStamp(), moonDayAlways()) });

/** The story waiting in a place, or null. `gate`: the place's jobs wait until it is told or this part is played. @param {State} s @param {string} place @returns {PlaceNow['story']} */
function storyAt(s, place) {
  if (STORY_DONE_STEP[place]) {
    const step = /** @type {Record<string, { step?: number } | undefined>} */ (/** @type {unknown} */ (s))[place]?.step ?? 0;
    return storyDone(place, /** @type {never} */ (s)) ? null : { begun: step > 0, along: step / STORY_DONE_STEP[place], gate: true };
  }
  const row = storyRow(place);
  if (!row) return null;
  if (row.record === 'longdry') {
    const rec = s.placeStories?.longdry;
    if (!dueOn(place, rec, s.clanPick?.mine)) return null;
    const saga = readSaga(rec);
    return { begun: saga.step > 0, along: saga.trusted.length / TERRITORIES.length, gate: true };
  }
  const rec = s.placeStories?.[place] ?? { step: 0, done: 0, flags: 0, slot: [] };
  if (rec.done) return null;
  if (place === 'seaside' && rec.step >= 2) return null; // (the raft's later parts are not built yet)
  // Two stories need a skill before they come: never promise one that would not be there.
  if (place === 'lighthouse' && !(rec.step > 0 && hasSkill(s, 'long-leap'))) return null;
  if (place === 'roofs' && !magpieDue(s, rec)) return null;
  if (DAILY[place] && DAILY[place](rec) < 0) return null;
  return { begun: rec.step > 0, along: Math.min(1, (rec.step ?? 0) / STEPS[place]), gate: false };
}

/** @param {State} s @param {string} place @returns {PlaceNow} */
function placeNow(s, place) {
  const story = storyAt(s, place);
  // (a gating story holds the jobs; a story may also quiet one job that borrows its character, until it is done)
  const quiet = s.placeStories?.[place]?.done ? [] : storyRow(place)?.quiet ?? [];
  const all = isJobPlace(place) ? JOB_SET.filter((r) => r.place === place && r.source === 'recipe') : [];
  const done = s.jobs?.done ?? {};
  const open = story?.gate ? [] : all.filter((r) => !done[r.id] && !quiet.includes(r.id) && (r.id !== 'woods-kitten' || growOn())).map((r) => r.id);
  return { place, story, open, done: all.filter((r) => done[r.id]).length };
}

/** How many places come before this one. @param {Catalog} catalog @param {string} id */
function depth(catalog, id) {
  let n = 0;
  for (let at = id; n < 12; n++) {
    const req = /** @type {{ requires?: { area: string } }} */ (catalog.areas[/** @type {keyof Catalog['areas']} */ (at)]).requires;
    if (!req) break;
    at = req.area;
  }
  return n;
}

const sentence = (/** @type {string} */ t) => t.charAt(0).toUpperCase() + t.slice(1);

/**
 * Every place she owns and what waits there, today's place first, then the order places unlock in.
 * @param {State} s @param {Catalog} catalog @param {string | null} here today's place @returns {PlaceNow[]}
 */
export function placesNow(s, catalog, here) {
  const areas = /** @type {Record<string, { price?: number }>} */ (catalog.areas);
  const order = Object.keys(areas);
  const rank = (/** @type {string} */ id) => [id === here ? 0 : 1, depth(catalog, id), areas[id].price ?? 0, order.indexOf(id)];
  return ownedAreas(s, areas).sort((a, b) => {
    const x = rank(a), y = rank(b), i = x.findIndex((v, k) => v !== y[k]);
    return i < 0 ? 0 : x[i] - y[i];
  }).map((id) => placeNow(s, id));
}

/** @param {State} s @param {Record<string, { price?: number }>} areas */
const ownedAreas = (s, areas) => (Array.isArray(s.unlocked?.areas) ? s.unlocked.areas : []).filter((id) => Object.hasOwn(areas, id) && areaShown(areas[id]));

/** @param {State} s @param {Catalog} catalog @param {string | null} here today's place @returns {Pointer | null} */
export function nextOpen(s, catalog, here) {
  if (!jobsOn()) return null;
  const areas = /** @type {Record<string, { price?: number }>} */ (catalog.areas);
  const owned = ownedAreas(s, areas);
  const stop = longDryNext(s);
  if (stop && owned.includes(stop.place)) return { place: stop.place, kind: 'story', id: `longdry-${stop.kind}`, pic: '💧', text: stop.text };
  // (Mochi's step, as the home screen's own line: it also holds the barn cat's job at the Farm)
  const mochi = mochiOn() ? mochiNext(s) : null;
  if (mochi && owned.includes(mochi.place)) return { place: mochi.place, kind: 'story', id: 'mochi', pic: '🐱', text: `${sentence(placeName(mochi.place, s.edition, catalog))}: ${STORY_HOOKS.mochi}` };
  const places = placesNow(s, catalog, here);
  // (sort() is stable, so ties keep the order above)
  const begun = places.filter((p) => p.story?.begun).sort((a, b) => (b.story?.along ?? 0) - (a.story?.along ?? 0))[0];
  const partly = places.filter((p) => p.done > 0 && p.open.length > 0).sort((a, b) => a.open.length - b.open.length)[0];
  const pick = begun ?? partly ?? places.find((p) => p.story || p.open.length);
  if (!pick) return null;
  const name = sentence(placeName(pick.place, s.edition, catalog));
  // A story that has begun, or that holds the jobs, comes first; else the first job left; else a story not yet begun.
  const story = pick.story && (pick === begun || pick.story.gate || !pick.open.length);
  if (story) {
    const hook = /** @type {Record<string, string>} */ (STORY_HOOKS)[storyRow(pick.place)?.record === 'longdry' ? 'longdry' : pick.place === 'seaside' && pick.story?.begun ? 'raftPlanks' : pick.place];
    return { place: pick.place, kind: 'story', id: pick.place, pic: '📖', text: `${name}: ${hook}` };
  }
  const row = /** @type {typeof JOB_SET[number]} */ (JOB_SET.find((r) => r.id === pick.open[0]));
  const what = /** @type {Record<string, string | (() => string)>} */ (LINES)[row.nameKey];
  return { place: pick.place, kind: 'job', id: row.id, pic: '🧺', text: `${name}: ${typeof what === 'function' ? what() : what}` };
}
