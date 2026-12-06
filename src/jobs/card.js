// WHAT A WALK OFFERS, and the welcome card's one line for it. A lazy file: it rides in the second cues chunk (showcues.js re-exports it), which is fetched beside every
// place's recipes (places/registry.js), because the jobs core is at its size ceiling.
import { cardLine } from './jobset.js';
import { catStars } from '../catstats/held.js';
import { walkedCatId } from '../walkedcat.js';
import { STAT_IDS } from '../catstats/stats.js';

/** @typedef {import('./jobflag.js').Save} Save */
/** @typedef {import('./jobset.js').JobRow} JobRow */

/**
 * The ids (jobs/jobset.js rows) a walk offers right now: the troubles laid in the world and, alone, the world's own jobs and today's errand. The farm's four are the walk's
 * own (session.farm, none while area.jobFlags.quiet); the Moon's postcard of the day is read off its life's job (its chunk is at its size ceiling); every other world answers
 * areaLife.jobOffers() with its short ids.
 */
/** @typedef {{ job?: { troubles?: string[] } | null, farm?: { jobs?: { state?: Record<string, string> } | null } | null, areaData?: { jobFlags?: { quiet?: boolean } } | null, areaLife?: { jobOffers?: () => string[], job?: { state?: { kind: string, eligible?: boolean, done?: boolean } } } | null }} OfferSession */
export function offeredJobs(/** @type {string} */ areaId, /** @type {OfferSession | null | undefined} */ session, inRoom = false) {
  const ids = new Set(/** @type {string[]} */ (session?.job?.troubles ?? []));
  if (inRoom) return ids;
  const farm = session?.farm?.jobs?.state;
  const card = session?.areaLife?.job?.state;
  const own = farm ? (session.areaData?.jobFlags?.quiet ? [] : Object.keys(farm).filter((k) => farm[k] === 'offer')) : session?.areaLife?.jobOffers?.() ?? (card?.eligible && !card.done ? [card.kind] : []);
  for (const short of own) ids.add(`${areaId}-${short}`);
  return ids;
}

// The errands the card may name beside the jobs: Race and Lend a paw (src/errands/, session.errands). They are no rows of JOB_SET (never saved, never a place's `last`);
// their names are in the errands' own words (errands/errandwords.js), which are in whenever session.errands is.
const CARD_ERRANDS = Object.freeze([['race', 'speed'], ['lend', 'heart']]);
export const errandRows = (/** @type {string} */ place, /** @type {Record<string, unknown> | null | undefined} */ errands) => /** @type {JobRow[]} */ (CARD_ERRANDS.filter(([kind]) => errands?.[kind])
  .map(([kind, stat]) => ({ id: `errand-${kind}`, place, source: 'errand', stats: [stat], nameKey: `job.name.errand.${kind}` })));

// Her cat's stars, for the weakest-stat pick, or null when there is no such cat (the seed alone then picks).
const starsOfCat = (/** @type {Save & { equipped?: { cat: string, custom?: string | null } }} */ state) => {
  const id = state?.equipped ? walkedCatId(/** @type {{ equipped: { cat: string, custom?: string | null } }} */ (state)) : null;
  if (typeof id !== 'string') return null;
  const stars = Object.fromEntries(STAT_IDS.map((s) => [s, catStars(state, id, s)]));
  return Object.values(stars).some((v) => v > 0) ? stars : null;
};

/**
 * The welcome card's one job line for a walk, or null: a job the walk offers (offeredJobs). Null on a walk with no job set (an older build in the room, the guided lesson), while a
 * job is already running and while a chapter waits. In a room only the room's pick; alone also the world's own jobs and today's errand. -> { stat, job: the row's nameKey, name }
 */
export function cardFor(/** @type {string} */ areaId, /** @type {Save & { walks: Record<string, number>, jobs?: { last?: Record<string, string> } }} */ state, /** @type {number | undefined} */ roomSeed, /** @type {(OfferSession & { job?: { active?: boolean } | null, errands?: Record<string, unknown> | null }) | null | undefined} */ session, /** @type {string | undefined} */ catName) {
  if (!session?.job || session.job.active) return null;
  const offered = offeredJobs(areaId, session, roomSeed !== undefined);
  const more = roomSeed === undefined ? errandRows(areaId, session.errands) : []; // (an errand is hers alone: not on a room's card)
  const line = cardLine(areaId, state, { name: catName || 'Your cat', seed: roomSeed ?? state.walks[areaId] ?? 0, catStats: starsOfCat(state),  last: state.jobs?.last?.[areaId], ctx: { can: (row) => offered.has(row.id), more } });
  return line.kind === 'job' ? { stat: line.key, job: line.params.job, name: line.params.name } : null;
}
