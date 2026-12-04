// THE JOB SET (job sets, Task B1; docs/superpowers/specs/2026-12-03-job-sets-and-errands-design.md sections 2.1, 13, 14): ONE list of every job a place has,
// whoever runs it: a Big Job recipe (src/jobs/places/), a hand-built job (Farm, Market, Lighthouse, Greenhouse), or an errand-of-the-day kind of a story place.
// A lazy file (the jobs chunk), never in the start-up download. Pure: no THREE, no DOM, no clock, no random number.
// Every job in a place's set is available every day, started by noticing its trouble in the world (notice.js), one at a time.
// Story first: while a chapter waits in a place, availableJobs() is [] there and the card names the chapter.
import { JOB_PLACES, storyDone } from './jobflag.js';
import { RANK_KEYS } from '../wordids.js';
import { JOB_SALT } from './pick.js';

/** @typedef {import('./jobflag.js').Save} Save */
/** @typedef {'recipe'|'farm'|'market'|'lighthouse'|'greenhouse'|'errand-of-day'|'errand'} JobSource */
/** @typedef {{ id: string, place: string, source: JobSource, stats: string[], nameKey: string }} JobRow */

export const STATS = Object.freeze(['speed', 'agility', 'stealth', 'senses', 'courage', 'heart']);
// (these tags move to src/catstats/tags.js once Track A's file exists: a one-line follow-up)

// place, short name (the nameKey is job.name.<place>.<short>), id, source, stats
const R = (place, id, short, stats) => ({ id, place, source: /** @type {JobSource} */ ('recipe'), stats, nameKey: `job.name.${place}.${short}` });
const H = (source, place, short, stats) => ({ id: `${place}-${short}`, place, source, stats, nameKey: `job.name.${place}.${short}` });
const E = (place, short, stats) => H('errand-of-day', place, short, stats);
const CYCLE = [['senses', 'heart'], ['agility', 'speed'], ['stealth', 'courage'], ['heart', 'agility'], ['speed', 'senses'], ['courage', 'heart']];
const kinds = (place, shorts) => shorts.map((s, i) => E(place, s, CYCLE[i % CYCLE.length]));

export const JOB_SET = Object.freeze(/** @type {readonly JobRow[]} */ ([
  R('neighborhood', 'neighborhood-glasses', 'glasses', ['stealth', 'courage']), R('neighborhood', 'neighborhood-gate', 'gate', ['agility', 'senses']), R('park', 'park-feathers', 'feathers', ['senses', 'heart']), R('park', 'park-butterfly', 'butterfly', ['stealth', 'heart']), // batch A (job sets B2)
  R('docks', 'docks-sardine', 'sardine', ['heart', 'senses']), R('docks', 'docks-key', 'key', ['stealth', 'speed']), R('docks', 'docks-kitten', 'kitten', ['agility', 'heart']),
  R('woods', 'woods-kitten', 'kitten', ['senses', 'heart']), R('woods', 'woods-border', 'border', ['courage', 'senses']), R('woods', 'woods-elders', 'elders', ['stealth', 'heart']),
  R('park', 'park-picnic', 'picnic', ['speed', 'heart']), R('neighborhood', 'neighborhood-seed', 'seed', ['speed', 'heart']), R('seaside', 'seaside-flag', 'flag', ['agility', 'speed']),
  R('river', 'river-duckling', 'duckling', ['senses', 'heart']), R('river', 'river-kingfisher', 'kingfisher', ['senses', 'stealth']), R('river', 'river-dragonfly', 'dragonfly', ['agility', 'senses']),
  R('moor', `moor-${RANK_KEYS.apprentice}`, 'lost', ['courage', 'heart']),
  R('moor', 'moor-skylark', 'skylark', ['speed', 'senses']), R('moor', 'moor-warren', 'warren', ['stealth', 'heart']), R('pines', 'pines-egg', 'egg', ['agility', 'heart']),
  R('pines', 'pines-owl', 'owl', ['courage', 'stealth']), R('pines', 'pines-frog', 'frog', ['speed', 'senses']),
  R('gorge', 'gorge-echo', 'echo', ['agility', 'courage']), R('gorge', 'gorge-glitter', 'glitter', ['courage', 'senses']), R('gorge', 'gorge-toy', 'toy', ['agility', 'heart']),
  R('fair', 'fair-juggler', 'juggler', ['agility', 'speed']), R('roofs', 'roofs-pigeon', 'pigeon', ['agility', 'heart']),
  R('house', 'house-toymouse', 'toymouse', ['stealth', 'senses']),
  R('seaside', 'seaside-lunch', 'lunch', ['courage', 'agility']), R('seaside', 'seaside-ball', 'ball', ['speed', 'heart']), R('house', 'house-robin', 'robin', ['heart', 'agility']), R('house', 'house-cheese', 'cheese', ['courage', 'speed']), // batch-B
  R('farm', 'farm-kitten', 'kitten', ['senses', 'heart']), H('farm', 'farm', 'chicks', ['senses', 'speed']), H('farm', 'farm', 'cow', ['heart', 'agility']), H('farm', 'farm', 'goat', ['speed', 'agility']), H('farm', 'farm', 'mice', ['stealth', 'speed']),
  R('market', 'market-cheese', 'cheese', ['speed', 'agility']), H('market', 'market', 'mouse', ['stealth', 'senses']), H('market', 'market', 'glove', ['heart', 'senses']), H('market', 'market', 'pigeons', ['speed', 'courage']),
  H('market', 'market', 'bell', ['speed', 'agility']), H('market', 'market', 'stray', ['heart', 'courage']), H('market', 'market', 'fiddle', ['senses', 'heart']),
  R('lighthouse', 'lighthouse-glasses', 'glasses', ['senses', 'speed']), H('lighthouse', 'lighthouse', 'kitten', ['heart', 'senses']), H('lighthouse', 'lighthouse', 'lamp', ['courage', 'agility']),
  R('greenhouse', 'greenhouse-hat', 'hat', ['agility', 'speed']), H('greenhouse', 'greenhouse', 'seeds', ['senses', 'agility']), H('greenhouse', 'greenhouse', 'water', ['heart', 'senses']),
  R('moon', 'moon-moonling', 'moonling', ['heart', 'agility']), ...kinds('moon', ['pebbles', 'rounds', 'guest', 'bound', 'rocket', 'glove']),
  R('reef', 'reef-hatchling', 'hatchling', ['senses', 'heart']), R('reef', 'reef-camera', 'camera', ['agility', 'senses']), R('reef', 'reef-lanterns', 'lanterns', ['courage', 'senses']),
  ...kinds('reef', ['glass', 'school', 'shell', 'rings', 'snail', 'glove']),
  R('crystal', 'crystal-bat', 'bat', ['heart', 'courage']), ...kinds('crystal', ['glints', 'relight', 'follow', 'change', 'bug', 'glove', 'tune', 'prisms', 'moss', 'hide']),
  R('treehouse', 'treehouse-kite', 'kite', ['agility', 'speed']), ...kinds('treehouse', ['parcel', 'stamp', 'lanterns', 'postcard', 'acorns']),
  R('jungle', 'jungle-chick', 'chick', ['heart', 'agility']), ...kinds('jungle', ['umbrella', 'frog', 'boat', 'vines', 'rain', 'slipper']),
  R('snowville', 'snowville-ginger', 'ginger', ['senses', 'heart']), ...kinds('snowville', ['cones', 'otter', 'button', 'cup', 'lights']),
  // batch-E
  R('fair', 'fair-fortune', 'fortune', ['speed', 'heart']), R('fair', 'fair-tune', 'tune', ['senses', 'stealth']), R('roofs', 'roofs-kite', 'kite', ['speed', 'courage']), R('roofs', 'roofs-chimneys', 'chimneys', ['senses', 'agility']),
  // batch-E end
].map((r) => Object.freeze(r))));

export const jobsFor = (/** @type {string} */ place) => JOB_SET.filter((r) => r.place === place);

// The single seam for "a chapter is waiting here": today the six story places (STORY_DONE_STEP). Lighthouse and Rooftops get theirs when their stories land
// (a row there today would keep their jobs shut for good: their saves have no step to reach). The Long Dry rows come with that design.
export const storyWaiting = (/** @type {string} */ place, /** @type {Save} */ state) => !storyDone(place, state);

/** All the jobs she may notice in a place now: the whole set, or none while a chapter waits. `can(row)` filters (a recipe's needs). */
export function availableJobs(/** @type {string} */ place, /** @type {Record<string, { step?: number } | undefined>} */ state, /** @type {{ storyDone?: boolean, can?: (row: JobRow) => boolean }} */ ctx = {}) {
  if (!JOB_PLACES.includes(place)) return [];
  const waiting = typeof ctx.storyDone === 'boolean' ? !ctx.storyDone : storyWaiting(place, state);
  if (waiting) return [];
  return jobsFor(place).filter((r) => (ctx.can ? ctx.can(r) : true));
}

const hash01 = (/** @type {number} */ a, /** @type {number} */ b) => { const h = Math.sin(a * 12.9898 + b * 78.233 + JOB_SALT * 37.719) * 43758.5453; return h - Math.floor(h); };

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

/**
 * The one job the welcome card promotes: the one that trains her cat's WEAKEST stat (ties by the seed), never `last` (unless it is the only one).
 * No stats yet (null): a seeded pick. The room's seed makes it the same on every device. -> a row, or null when there is none.
 */
export function promoteJob(/** @type {readonly JobRow[]} */ rows, /** @type {Record<string, number> | null} */ catStats, /** @type {string | undefined} */ last, /** @type {number} */ seed) {
  const all = Array.isArray(rows) ? rows : [];
  if (all.length === 0) return null;
  const pool = all.length > 1 ? all.filter((r) => r.id !== last) : all;
  const s = Number(seed) || 0;
  const score = (/** @type {JobRow} */ r) => (catStats && typeof catStats === 'object' ? Math.min(...r.stats.map((k) => (Number.isFinite(catStats[k]) ? catStats[k] : 0))) : 0);
  const best = catStats ? Math.min(...pool.map(score)) : 0;
  const tied = pool.filter((r) => score(r) === best);
  return tied[Math.min(tied.length - 1, Math.floor(hash01(s % 9973, (s >>> 4) % 7919) * tied.length))];
}

/**
 * What the welcome card says about this place: the chapter while one waits (never a job beside it), else one promoted job, else nothing.
 * -> { kind, key, params }. For a job: key is the stat it trains (the card line), params { name, job: the row's nameKey, id }.
 */
export function cardLine(/** @type {string} */ place, /** @type {Save} */ state, /** @type {{ name: string, seed: number, catStats?: Record<string, number> | null, last?: string, ctx?: { storyDone?: boolean, can?: (row: JobRow) => boolean, more?: readonly JobRow[] } }} */ { name, seed, catStats = null, last, ctx = {} }) {
  if (!JOB_PLACES.includes(place)) return { kind: 'none', key: '', params: {} };
  const waiting = typeof ctx.storyDone === 'boolean' ? !ctx.storyDone : storyWaiting(place, state);
  if (waiting) return { kind: 'chapter', key: place, params: {} }; // one thing, never two: no job and no errand beside a waiting chapter
  const rows = [...availableJobs(place, state, ctx), ...(ctx.more ?? [])]; // more: the walk's errands, which are not rows of the registry
  if (rows.length === 0) return { kind: 'none', key: '', params: {} };
  const pick = promoteJob(rows, catStats, last, seed);
  return pick ? { kind: 'job', key: pick.stats[0], params: { name, job: pick.nameKey, id: pick.id } } : { kind: 'none', key: '', params: {} };
}

// The errands the card may name beside the jobs: Race and Lend a paw (src/errands/, session.errands). They are no rows of JOB_SET (never saved, never a place's `last`);
// their names are in the errands' own words (errands/errandwords.js), which are in whenever session.errands is.
const CARD_ERRANDS = Object.freeze([['race', 'speed'], ['lend', 'heart']]);
export const errandRows = (/** @type {string} */ place, /** @type {Record<string, unknown> | null | undefined} */ errands) => /** @type {JobRow[]} */ (CARD_ERRANDS.filter(([kind]) => errands?.[kind])
  .map(([kind, stat]) => ({ id: `errand-${kind}`, place, source: 'errand', stats: [stat], nameKey: `job.name.errand.${kind}` })));

/**
 * The welcome card's one job line for a walk, or null: a job the walk offers (offeredJobs). Null on a walk with no job set (an older build in the room, the guided lesson), while a
 * job is already running and while a chapter waits. In a room only the room's pick; alone also the world's own jobs and today's errand. -> { stat, job: the row's nameKey, name }
 */
export function cardFor(/** @type {string} */ areaId, /** @type {Save & { walks: Record<string, number>, jobs?: { last?: Record<string, string> } }} */ state, /** @type {number | undefined} */ roomSeed, /** @type {(OfferSession & { job?: { active?: boolean } | null, errands?: Record<string, unknown> | null }) | null | undefined} */ session, /** @type {string | undefined} */ catName) {
  if (!session?.job || session.job.active) return null;
  const offered = offeredJobs(areaId, session, roomSeed !== undefined);
  const more = roomSeed === undefined ? errandRows(areaId, session.errands) : []; // (an errand is hers alone: not on a room's card)
  const line = cardLine(areaId, state, { name: catName || 'Your cat', seed: roomSeed ?? state.walks[areaId] ?? 0, catStats: null, last: state.jobs?.last?.[areaId], ctx: { can: (row) => offered.has(row.id), more } });
  return line.kind === 'job' ? { stat: line.key, job: line.params.job, name: line.params.name } : null;
}
