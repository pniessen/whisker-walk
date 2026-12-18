// THE JOB SET (job sets, Task B1; docs/superpowers/specs/2026-12-03-job-sets-and-errands-design.md sections 2.1, 13, 14): ONE list of every job a place has,
// whoever runs it: a Big Job recipe (src/jobs/places/), a hand-built job (Farm, Market, Lighthouse, Greenhouse), or an errand-of-the-day kind of a story place.
// A lazy file (the jobs chunk), never in the start-up download. Pure: no THREE, no DOM, no clock, no random number.
// Every job in a place's set is available every day, started by noticing its trouble in the world (notice.js), one at a time.
// Story first: while a chapter waits in a place, availableJobs() is [] there and the card names the chapter.
import { JOB_PLACES, storyDone } from './jobflag.js';
import { addJobWords } from './jobwordtable.js';
import { JOB_SALT } from './pick.js';

/** @typedef {import('./jobflag.js').Save} Save */
/** @typedef {'recipe'|'farm'|'market'|'lighthouse'|'greenhouse'|'errand-of-day'|'errand'} JobSource */
/** @typedef {{ id: string, place: string, source: JobSource, stats: string[], nameKey: string }} JobRow */

export const STATS = Object.freeze(['speed', 'agility', 'stealth', 'senses', 'courage', 'heart']);
// (these tags move to src/catstats/tags.js once Track A's file exists: a one-line follow-up)

// The rows are not written here: each place's own file (src/jobs/places/<id>jobs.js, written with rowkit.js) registers its rows and words when it is imported,
// so a new place adds nothing to this shared file. A place's recipes load it with them; the map card and the next-job pointer load every place's (allrows.js).
/** @type {JobRow[]} */
export const JOB_SET = [];
const registered = new Set();

/** A place's jobs file calls this once when it is imported: its rows join the set, its words join the job words (and the phrase table, once the jobs core has one). */
export function registerJobPlace(/** @type {string} */ place, /** @type {readonly JobRow[]} */ rows, /** @type {Record<string, string | (() => string)>} */ words) {
  if (registered.has(place)) return;
  registered.add(place);
  for (const r of rows) JOB_SET.push(Object.freeze(r));
  addJobWords(words);
}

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
