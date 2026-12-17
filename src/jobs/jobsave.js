// The job part of the saved game (state.jobs): which job each place did last, how often each job was done, and the docks/woods postcards.
// Kept tiny: the saved game loads it at start-up. Additive: SAVE_VERSION stays 4.
import { JOB_ID_RE } from './jobid.js';
import { JOB_PLACES as ALL_PLACES, jobsOn } from './jobflag.js';
import { bus } from '../events.js';
import { RESERVED_PLACE_IDS } from '../reservedplaces.js';

export const JOB_PLACES = Object.freeze(['docks', 'reef', 'woods']); // the places a fresh save lists in last (the shape of 2026-11); `last` may now name any job place (S1)
const LAST_PLACES = Object.freeze([...new Set([...ALL_PLACES, ...RESERVED_PLACE_IDS])]); // the places `last` is read, written and merged for (reserved ones too)
const ALBUM_PLACES = ['docks', 'woods']; // the Reef's job pays into the Reef's own album (state.reef.album)
const MAX_DONE = 64, MAX_COUNT = 999, ALBUM_MAX = 4095;

/** @typedef {{ last: Record<string, string>, done: Record<string, number>, album: Record<string, number> }} Jobs */
/** @typedef {{ state: { jobs?: Jobs, reef?: { album?: number } }, addPoints?: (n: number) => void }} Progression */
/** @typedef {Record<string, unknown> & { last?: Record<string, string>, done?: Record<string, number>, album?: Record<string, number> }} PartJobs */
export const freshJobs = () => /** @type {Jobs} */ ({ last: { docks: '', reef: '', woods: '' }, done: {}, album: { docks: 0, woods: 0 } });

const int = (/** @type {number} */ x, /** @type {number} */ hi) => (Number.isFinite(x) ? Math.min(hi, Math.max(0, Math.floor(x))) : 0);
const plain = /** @type {(v: unknown) => v is PartJobs} */ ((v) => v !== null && typeof v === 'object' && !Array.isArray(v));

export function sanitizeJobs(/** @type {unknown} */ v) {
  const out = freshJobs();
  if (!plain(v)) return out;
  if (plain(v.last)) for (const p of LAST_PLACES) if (typeof v.last[p] === 'string' && JOB_ID_RE.test(v.last[p])) out.last[p] = v.last[p]; // S1: every job place, additive
  if (plain(v.done)) {
    for (const id of Object.keys(v.done)) {
      if (id === '__proto__' || !JOB_ID_RE.test(id) || Object.keys(out.done).length >= MAX_DONE) continue;
      const c = int(v.done[id], MAX_COUNT);
      if (c > 0) out.done[id] = c;
    }
  }
  if (plain(v.album)) for (const p of ALBUM_PLACES) out.album[p] = int(v.album[p], ALBUM_MAX);
  return out;
}

// The merge of two sanitised job parts: last from local, done max per id, album bits OR-ed.
export function mergeJobs(/** @type {Jobs} */ L, /** @type {Jobs} */ C) {
  const done = { ...C.done };
  for (const id of Object.keys(L.done)) done[id] = Math.max(L.done[id], done[id] ?? 0);
  /** @type {Jobs['last']} */ const last = {};
  for (const p of LAST_PLACES) last[p] = L.last[p] || C.last[p]; // local's if it has one, else the cloud's
  return sanitizeJobs({
    last,
    done,
    album: { docks: L.album.docks | C.album.docks, woods: L.album.woods | C.album.woods },
  });
}

const lowestUnset = (/** @type {number} */ bits) => { for (let i = 0; i < 12; i++) if (!(bits & (1 << i))) return bits | (1 << i); return bits; };

// A job was finished: counts it, remembers it as the place's last, adds the next postcard. Pays nothing itself. -> { first }
export function recordJobDone(/** @type {Progression} */ progression, /** @type {string} */ jobId, /** @type {string} */ place) {
  if (typeof jobId !== 'string' || !JOB_ID_RE.test(jobId)) return { first: false };
  const s = progression.state;
  const jobs = sanitizeJobs(s.jobs);
  const first = !Object.hasOwn(jobs.done, jobId);
  jobs.done[jobId] = Math.min(MAX_COUNT, (jobs.done[jobId] ?? 0) + 1);
  if (LAST_PLACES.includes(place)) jobs.last[place] = jobId; // S1: every place, not just three
  if (place === 'reef') s.reef = { ...(s.reef ?? {}), album: lowestUnset(s.reef?.album ?? 0) };
  else if (ALBUM_PLACES.includes(place)) jobs.album[place] = lowestUnset(jobs.album[place]);
  s.jobs = sanitizeJobs(jobs);
  progression.addPoints?.(0); // the save's own "persist now": it adds nothing
  return { first };
}

// A job that runs from its own code (the farm, market, lighthouse and greenhouse jobs, an errand of the day) was finished: it only becomes the place's `last`
// (the no-repeat rule reads it for every source). Its counts stay in the journal it already has, so nothing is added to `done`. S1.
export function recordFinish(/** @type {Progression['state']} */ state, /** @type {string} */ place, /** @type {string} */ jobId, /** @type {string} */ source) {
  if (!LAST_PLACES.includes(place) || typeof jobId !== 'string' || !JOB_ID_RE.test(jobId) || !source) return;
  const jobs = sanitizeJobs(state.jobs);
  jobs.last[place] = jobId;
  state.jobs = sanitizeJobs(jobs);
}

// What a job's own code calls when it is finished (the farm, market, lighthouse and greenhouse jobs, an errand of the day): recordFinish, and the save's own "persist now".
// With jobs off nothing is written.
export function noteFinish(/** @type {{ state?: object, addPoints?: (n: number) => unknown } | null | undefined} */ progression, /** @type {string} */ place, /** @type {string} */ jobId, /** @type {string} */ source) {
  if (!jobsOn() || !progression?.state) return;
  recordFinish(progression.state, place, jobId, source);
  progression.addPoints?.(0);
}
// The same from a file that may not import this one (the Moon's chunk keeps to its own): { progression, place, id, source } on the bus.
bus.on('job:finished', (/** @type {{ progression?: Parameters<typeof noteFinish>[0], place: string, id: string, source: string }} */ e) => noteFinish(e?.progression, e?.place, e?.id, e?.source));
