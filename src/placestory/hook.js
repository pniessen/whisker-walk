// The new place stories, the start-up half (docs/story-host.md): whether this walk runs a story, fetching its chunk beside
// the place, hanging it on the session, and which job it quiets. The host (host.js) and each story are lazy chunks reached
// through import() alone.
import { PLACE_STORIES } from './list.js';
import { solo } from '../coopsolo.js';
import { cuesOn } from '../cues.js';
import { note as record } from '../diagnostics.js';
import { longDryOn } from '../longdryflag.js';
import { raftOn } from '../raftflag.js';
import { teaselOn } from '../teaselflag.js';
import { roundupOn } from '../roundupflag.js';
import { pocketOn } from '../pocketflag.js';
import { savannaOn } from '../savannaflag.js';
import { lakefenOn } from '../lakefenflag.js';
import { hollowOn } from '../hollowflag.js';
import { bonebrookOn } from '../bonebrookflag.js';
import { terracesOn } from '../terracesflag.js';
import { greatwallOn } from '../greatwallflag.js';
import { dueOn } from './longdry/rules.js';
import { mochiHayloftWaits } from './mochi/next.js';
import { roleQuestsOn, CLAN_TERRITORIES } from '../rolequestflag.js';
import { scenesOn, takeReplay } from '../scenesflag.js';

/** @typedef {typeof import('./host.js')} Host */
/** @typedef {{ host: Host, story: import('../types/placestory.js').PlaceStory, cue?: typeof import('./cuestory.js') | null, scenes?: import('../types/placestory.d.ts').Scene[] | null }} Loaded */

/** @type {Map<string, Loaded>} */
const loaded = new Map();
let here = /** @type {string | null} */ (null);

// A place's row, or null: no story there, or a story with its switch off (the Long Dry, the Seaside's raft, the Greenhouse's Moonflower, the Farm's round-up: then the place is as if it had none).
export const storyRow = (/** @type {string} */ place) => (Object.hasOwn(PLACE_STORIES, place) && (PLACE_STORIES[place].record !== 'longdry' || longDryOn()) && (place !== 'seaside' || raftOn()) && (place !== 'greenhouse' || teaselOn()) && (place !== 'farm' || roundupOn()) && (place !== 'snowville' || pocketOn()) && (place !== 'savanna' || savannaOn()) && (place !== 'hollow' || hollowOn()) && (place !== 'bonebrook' || bonebrookOn()) && (place !== 'lakefen' || lakefenOn()) && (place !== 'terraces' || terracesOn()) && (place !== 'greatwall' || greatwallOn()) ? PLACE_STORIES[place] : null);

// Never in a room; with a second cat on this screen only once cat two can play them too (coopsolo.js). A room walk therefore has no story
// and nothing a story opened.
const alone = (/** @type {number | undefined} */ roomSeed) => roomSeed === undefined && solo();

// Mochi Grows Up (docs/superpowers/specs/2026-12-06-new-arcs-design.md): ON for everyone (owner, 2026-12-06); ?mochi=0 turns it off for one page load, ?mochi=1 is the same as nothing. A test forces it.
/** @type {boolean | null} */ let mochiForced = null;
export const setMochiForced = (/** @type {boolean | null} */ v) => { mochiForced = v; };
export const mochiOn = () => mochiForced ?? new URLSearchParams(globalThis.location?.search ?? '').get('mochi') !== '0';
// the kitten comes along (a lazy chunk, beside the place's own story): solo walks in the Neighbourhood, the Park and the Farm once she is home, and in the den (her corner)
const mochiHere = (/** @type {string} */ place, /** @type {number | undefined} */ roomSeed, /** @type {Record<string, unknown>} */ walk) => mochiOn() && (place === 'neighborhood' || place === 'park' || place === 'farm' || place === 'den') && alone(roomSeed) && (/** @type {{ progression: { state: { kitten?: { stage?: number } } } }} */ (walk).progression.state.kitten?.stage ?? 0) >= 2;

// The story of this walk's place is under way here (the story card asks, once its chunk has come).
export const placeStoryHere = (/** @type {string} */ place) => here === place;

// Fetches a place's story and the host. Resolves either way; null when there is nothing to fetch.
/** @param {string} areaId @param {boolean} inRoom @param {(where: string, err: unknown) => void} [note] */
export function loadPlaceStory(areaId, inRoom, note = () => {}) {
  const row = storyRow(areaId);
  const had = loaded.get(areaId); // (a story that came without its cue marks tries for them again on a later visit)
  if (inRoom || !solo() || !row || (had && (had.cue || !cuesOn()))) return null;
  // (the cue marks are only marks: without their chunk the story runs as it did before them. Recorded here: walk.js's first fetch gives no `note`)
  const marks = cuesOn() ? import('./cuestory.js').catch((err) => { record('area', err); return null; }) : null;
  // the place's cut scenes (?scenes=1 only: with the flag off their chunk is never fetched)
  const scenes = scenesOn() && row.scenes ? row.scenes().then((/** @type {{ SCENES: import('../types/placestory.d.ts').Scene[] }} */ m) => m.SCENES, (err) => { record('scene', err); return null; }) : null;
  return Promise.all([import('./host.js'), row.load(), marks, scenes]).then(([host, m, cue, sc]) => { loaded.set(areaId, { host, story: m.story, cue, scenes: sc }); }, (err) => note('area', err));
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
  const replay = takeReplay(areaId); // a 'Watch again' request is one-shot: any walk start takes it (scenesflag.js)
  session.story = null;
  here = null;
  const lesson = /** @type {{ finished?: boolean } | null | undefined} */ (session.lesson);
  const mochi = mochiHere(areaId, roomSeed, walk) && !(lesson && !lesson.finished);
  const rq = roleQuestsOn() && CLAN_TERRITORIES.includes(areaId) && alone(roomSeed) && !(lesson && !lesson.finished); // (the role quests: a lazy chunk beside the place's own story)
  if ((!storyRow(areaId) && !mochi && !rq) || !alone(roomSeed) || (lesson && !lesson.finished)) return;
  here = storyRow(areaId) ? areaId : null;
  const go = (/** @type {typeof import('./mochi/index.js') | null} */ joined) => {
    const got = loaded.get(areaId);
    if (!sessionStore.isCurrent(session)) return;
    // (a chunk that did not come, or a story that will not start: the place's usual card, nothing promised)
    if (got) session.story = got.host.createPlaceStory(got.story, { place: areaId, session: /** @type {import('../types/placestory.js').StorySession} */ (/** @type {unknown} */ (session)), resumed, note, walk, cues: got.cue, scenes: got.scenes, replay });
    if (!session.story) here = null;
    if (joined) session.story = joined.joinMochi(session, /** @type {never} */ (session.story), { place: areaId, resumed, note, walk }); // (Mochi beside the story, if any)
    if (rqm) session.story = rqm.joinRoleQuest(session, /** @type {never} */ (session.story), { place: areaId, resumed, note, walk });
  };
  /** @type {typeof import('../rolequest/index.js') | null} */ let rqm = null;
  const p = loaded.has(areaId) ? null : loadPlaceStory(areaId, false, note); // (a retry for the marks is walk.js's wait, never a late join here)
  const m = mochi ? import('./mochi/index.js').catch((err) => { note('area', err); return null; }) : null;
  if (rq) import('../rolequest/index.js').then((x) => { rqm = x; }, (err) => note('area', err)).then(() => (m ? Promise.all([p, m]).then(([, j]) => go(j)) : p ? p.then(() => go(null)) : go(null)));
  else if (m) Promise.all([p, m]).then(([, joined]) => go(joined));
  else if (p) p.then(() => go(null));
  else go(null);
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
  const quiet = storyRow(areaId)?.quiet ?? (areaId === 'farm' && mochiOn() && mochiHayloftWaits(state) ? ['farm-kitten'] : undefined); // (the Hayloft borrows the barn cats)
  if (!pick || !quiet || !alone(roomSeed) || state.placeStories?.[areaId]?.done) return pick;
  if (!Array.isArray(pick)) return quiet.includes(pick.id) ? null : pick;
  const left = pick.filter((r) => !quiet.includes(r.id));
  return left.length ? left : null; // (none left: no job walk at all, so the place's own missions run as usual)
}
