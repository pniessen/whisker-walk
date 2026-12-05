// The new place stories, the start-up half (docs/story-host.md): whether this walk runs a story, fetching its chunk beside
// the place, hanging it on the session, and which job it quiets. The host (host.js) and each story are lazy chunks reached
// through import() alone.
import { PLACE_STORIES } from './list.js';
import { coop } from '../coopseam.js';
import { longDryOn } from '../longdryflag.js';
import { dueOn } from './longdry/rules.js';

/** @typedef {typeof import('./host.js')} Host */
/** @typedef {{ host: Host, story: import('../types/placestory.js').PlaceStory }} Loaded */

/** @type {Map<string, Loaded>} */
const loaded = new Map();
let here = /** @type {string | null} */ (null);

// A place's row, or null: no story there, or a Long Dry row with its switch off (then the place is as if it had none).
export const storyRow = (/** @type {string} */ place) => (Object.hasOwn(PLACE_STORIES, place) && (PLACE_STORIES[place].record !== 'longdry' || longDryOn()) ? PLACE_STORIES[place] : null);

// Stories run on a walk alone only: never in a room, never with a second cat on this screen. A room walk therefore has no story
// and nothing a story opened.
const alone = (/** @type {number | undefined} */ roomSeed) => roomSeed === undefined && !coop.two;

// The story of this walk's place is under way here (the story card asks, once its chunk has come).
export const placeStoryHere = (/** @type {string} */ place) => here === place;

// Fetches a place's story and the host. Resolves either way; null when there is nothing to fetch.
/** @param {string} areaId @param {boolean} inRoom @param {(where: string, err: unknown) => void} [note] */
export function loadPlaceStory(areaId, inRoom, note = () => {}) {
  const row = storyRow(areaId);
  if (inRoom || coop.two || !row || loaded.has(areaId)) return null;
  return Promise.all([import('./host.js'), row.load()]).then(([host, m]) => { loaded.set(areaId, { host, story: m.story }); }, (err) => note('area', err));
}

// walk.js waits for a place's extras together: `other` (a promise or null) with the story's fetch folded in.
/** @param {string} areaId @param {boolean} inRoom @param {Promise<unknown> | null} other */
export function withPlaceStory(areaId, inRoom, other) {
  const p = loadPlaceStory(areaId, inRoom);
  return p ? Promise.all([p, other]) : other;
}

// At walk start (walk.js): session.story is the running story, or null. A chunk that comes late still joins this walk. A story
// that is done still runs: it puts back what it opened.
/** @param {{ story?: unknown, lesson?: unknown }} session the walk's session @param {{ sessionStore: { isCurrent(s: unknown): boolean }, areaId: string, roomSeed?: number, resumed?: boolean, note: (where: string, err: unknown) => void, walk: Record<string, unknown> }} opts */
export function startPlaceStory(session, { sessionStore, areaId, roomSeed, resumed = false, note, walk }) {
  session.story = null;
  here = null;
  const lesson = /** @type {{ finished?: boolean } | null | undefined} */ (session.lesson);
  if (!storyRow(areaId) || !alone(roomSeed) || (lesson && !lesson.finished)) return;
  here = areaId;
  const go = () => {
    const got = loaded.get(areaId);
    if (!sessionStore.isCurrent(session)) return;
    // (a chunk that did not come, or a story that will not start: the place's usual card, nothing promised)
    if (got) session.story = got.host.createPlaceStory(got.story, { place: areaId, session: /** @type {import('../types/placestory.js').StorySession} */ (/** @type {unknown} */ (session)), resumed, note, walk });
    if (!session.story) here = null;
  };
  const p = loadPlaceStory(areaId, false, note);
  if (p) p.then(go);
  else go();
}

// A part of the Long Dry is played on this walk: no place job and no errand on it (they wait for the next walk; nothing is
// taken from her), so nothing talks over the story.
/** @param {string} areaId @param {{ placeStories?: Record<string, { done?: number, step?: number, flags?: number, slot?: number[] }>, clanPick?: { mine?: string | null } }} state @param {number | undefined} roomSeed */
export const storyHolds = (areaId, state, roomSeed) => storyRow(areaId)?.record === 'longdry' && alone(roomSeed) && !!dueOn(areaId, state.placeStories?.longdry, state.clanPick?.mine);

// A story may quiet a place job that borrows its character or prop, until the story is done. Every other job stays open.
// `pick` is walkjobs.js's: a list of recipes, one recipe, or null.
/** @template {{ id: string }} R @param {string} areaId @param {Parameters<typeof storyHolds>[1]} state @param {number | undefined} roomSeed @param {R | R[] | null} pick @returns {R | R[] | null} */
export function quietStoryJobs(areaId, state, roomSeed, pick) {
  if (storyHolds(areaId, state, roomSeed)) return null;
  const quiet = storyRow(areaId)?.quiet;
  if (!pick || !quiet || !alone(roomSeed) || state.placeStories?.[areaId]?.done) return pick;
  if (!Array.isArray(pick)) return quiet.includes(pick.id) ? null : pick;
  const left = pick.filter((r) => !quiet.includes(r.id));
  return left.length ? left : null; // (none left: no job walk at all, so the place's own missions run as usual)
}
