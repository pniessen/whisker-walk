// Mid-walk resume: pick a walk up where it was left.
//
// iPadOS closes a game left in the background, and a closed game used to
// come back at the home screen with the walk gone. Now the game keeps a small
// note of the walk in progress (this file), and the next launch builds that
// same walk again and puts the cat back on its spot (main.js, walk.js).
//
// The note is one localStorage key of its own, never part of the save: it
// belongs to this device and this walk, and must not travel to the cloud.
//
// What comes back: the place, dusk, the walk's seed (so the weather, the
// goals, the quest on offer, the secrets and the cats are the same ones), the
// cat's spot and heading, the treasures already picked up, the goals'
// progress and the tallies the summary reads. What starts afresh: a fight, a
// race or a quest that was under way, whatever was in the cat's mouth, and
// where the animals had wandered to.
//
// Only a solo walk outdoors is noted. A walk together cannot be picked up
// (its room is gone), and the den has nothing to lose.
//
// Points need none of this: they are saved as they are earned.

import { sanitizeAway } from '../awayfights.js';
import { JOB_ID_RE } from '../jobs/jobid.js';

export const RESUME_KEY = 'whisker-walk-resume';
// A walk waits this long. Past it the walk is settled instead (it counts as a
// finished walk) and the game opens at home as usual.
export const RESUME_MAX_AGE_MS = 12 * 60 * 60 * 1000;
// A note that has failed to open this many times is settled too, so a walk
// that cannot be rebuilt can never keep the game from opening.
export const RESUME_MAX_TRIES = 2;
// A device clock set back a little is fine; further than this the note's age
// means nothing and it is settled.
const CLOCK_SLACK_MS = 5 * 60 * 1000;
const VERSION = 1;
const COUNT_MAX = 100000;
const LIST_MAX = 500;

// A seed for a solo walk's world, in the range the seeded streams take.
export function newWalkSeed(rand = Math.random) {
  return Math.floor(rand() * 2 ** 31) >>> 0;
}

// A seed for the guided first walk: one whose walk is a clear day (the
// design's "clear daylight"). The weather is the first thing a walk rolls off
// its stream (walk.js), so a seed is simply tried until that roll says clear.
// The walk built from it is an ordinary walk in every draw, and a walk picked
// up again from the same seed is clear again with nothing more to remember.
// `clearFor(seed)` is walk.js's own roll; after `tries` it gives up and the
// walk has whatever weather it has.
export function newClearSeed(/** @type {(seed: number) => boolean} */ clearFor, rand = Math.random, tries = 24) {
  let seed = newWalkSeed(rand);
  for (let i = 1; !clearFor(seed) && i < tries; i++) seed = newWalkSeed(rand);
  return seed;
}

// The guided first walk's part of the note: which step it is at, what the
// child has already done, the guide's name, the gift given. null for a walk
// with no guided lesson, or one whose lesson was skipped.
function guideNote(/** @type {import('../types/session.js').WalkSession} */ session) {
  const L = /** @type {import('../types/guidewalk.js').GuideLesson | null | undefined} */ (/** @type {unknown} */ (session.lesson));
  if (!L || L.kind !== 'first' || !L.tutorial || L.skipped) return null;
  const snap = L.tutorial.snapshot();
  return { step: snap.step, did: snap.did, name: L.stray?.name ?? null, gift: L.gift ?? 0 };
}
const GUIDE_DID = ['moved', 'hello', 'fish', 'treasure', 'pounce'];
function sanitizeGuide(/** @type {import('../types/gamewalkparts.js').GuideNote | null | undefined} */ g) {
  if (!g || typeof g !== 'object' || !Number.isInteger(g.step) || g.step < 1 || g.step > 9) return null;
  const did = /** @type {Record<string, boolean>} */ ({});
  for (const k of GUIDE_DID) did[k] = g.did?.[k] === true;
  return {
    step: g.step,
    did,
    name: typeof g.name === 'string' ? g.name.slice(0, 24) : null,
    gift: Number.isInteger(g.gift) && g.gift > 0 && g.gift <= 100 ? g.gift : 0,
  };
}

// The note for the walk in progress, or null when this walk is not one that
// can be picked up. `yaw` is the player's view heading (player.viewYaw());
// `paid` is the discovery log's entries (what this walk has already paid for).
export function snapshotWalk(/** @type {import('../types/session.js').WalkSession | null} */ session, /** @type {{ yaw: number, now: number, paid?: [string, number][] }} */ { yaw, now, paid = /** @type {[string, number][]} */ ([]) }) {
  if (!session || session.net || session.areaId === 'den' || session.soloSeed === undefined) return null;
  const meshes = /** @type {Map<string, unknown>} */ (session.collectibleMeshes);
  // On one of the Fairground's rides (src/fairlive.js) she is over a ride, not
  // on the ground: the note holds where she would be put down beside it, so a
  // walk picked up again starts her on free ground. The same on a crossing or
  // mid-hop (src/traversallive.js): the nearer end, or the hop's landing.
  const down = /** @type {{ groundSpot?(): { x: number, z: number } | null } | undefined} */ (/** @type {unknown} */ (session.fair))?.groundSpot?.() ?? /** @type {{ groundSpot?(): { x: number, z: number } | null } | undefined} */ (/** @type {unknown} */ (session.traversal))?.groundSpot?.() ?? null;
  return {
    v: VERSION,
    at: now,
    tries: session.resumeTries ?? 0,
    areaId: session.areaId,
    seed: session.soloSeed,
    stamp: session.walkStamp,
    dusk: !!session.duskMode,
    // whether the walk counts as dusk (session.js walkDusk): what settleAbandoned credits
    duskActive: !!session.countsDusk,
    x: down ? down.x : session.cat.position.x,
    z: down ? down.z : session.cat.position.z,
    yaw,
    startPoints: session.startPoints,
    discoveries: session.discoveryCount,
    greeted: session.catsGreeted,
    clanPaid: { .../** @type {object} */ (session.clanPaid) },
    carried: /** @type {NonNullable<typeof session.walk>} */ (session.walk).carried,
    collected: /** @type {{ collectibles: { id: string }[] }} */ (/** @type {unknown} */ (session.areaData)).collectibles.filter((/** @type {{ id: string }} */ c) => !meshes.has(c.id)).map((/** @type {{ id: string }} */ c) => c.id),
    scenics: [...(/** @type {Iterable<string> | undefined} */ (session.scenicsVisited) ?? [])],
    // A lesson holds the goals aside until it is over; they are the walk's all the same.
    goals: ((session.goals ?? /** @type {{ heldGoals?: typeof session.goals } | null | undefined} */ (/** @type {unknown} */ (session.lesson))?.heldGoals)?.goals ?? []).map((/** @type {{ id?: string, progress?: number, done?: boolean }} */ g) => ({ id: g.id, progress: g.progress, done: g.done })),
    paid: paid.map(([key, n]) => [key, n]),
    enemies: /** @type {{ snapshot?(): unknown } | undefined} */ (session.enemies)?.snapshot?.() ?? { scuffled: [], forgiven: [] },
    // The guided first walk's step (the key is only there on such a walk).
    ...(guideNote(session) ? { guide: guideNote(session) } : {}),
    // Away fights (awayfights.js): which roaming cats have decided what, and
    // her wins (the key is only there in another clan's territory).
    ...(session.awayFights ? { away: /** @type {{ snapshot(): unknown }} */ (session.awayFights).snapshot() } : {}),
    // The walk's place job (src/jobs/live.js): its id, step and step state while it runs, just { id, done: true } once finished (it was paid
    // at its last step, so the walk picked up again has no job). A walk with no job, or one left unfinished, has no key.
    ...(session.job?.active || session.job?.done ? { job: /** @type {{ snapshot(): unknown }} */ (/** @type {unknown} */ (session.job)).snapshot() } : {}),
  };
}

// The job part of a note, checked like any outside data: id like a job id, step 0..4, a state of plain numbers, booleans, short strings
// and short lists of those. Anything else is dropped; junk gives no job (the walk resumes without one, the pick deals fresh).
const JOB_STR_MAX = 32;
const JOB_LIST_MAX = 8;
const jobAtom = (/** @type {unknown} */ v) => (typeof v === 'number' ? Number.isFinite(v) : typeof v === 'boolean' || (typeof v === 'string' && v.length <= JOB_STR_MAX));
function sanitizeJob(/** @type {import('../types/gamewalkparts.js').JobNote | null | undefined} */ j) {
  if (!j || typeof j !== 'object' || Array.isArray(j)) return null;
  if (typeof j.id !== 'string' || j.id.length > 24 || !JOB_ID_RE.test(j.id)) return null;
  if (j.done === true) return { id: j.id, done: true };
  if (!Number.isInteger(j.index) || /** @type {number} */ (j.index) < 0 || /** @type {number} */ (j.index) > 4) return null;
  const state = /** @type {Record<string, unknown>} */ ({});
  if (j.state && typeof j.state === 'object' && !Array.isArray(j.state)) {
    for (const [k, v] of Object.entries(j.state)) {
      if (k === '__proto__' || k.length > JOB_STR_MAX) continue;
      if (jobAtom(v)) state[k] = v;
      else if (Array.isArray(v) && v.length <= JOB_LIST_MAX && v.every(jobAtom)) state[k] = [...v];
    }
  }
  return { id: j.id, index: j.index, state };
}

const count = (/** @type {unknown} */ v) => (Number.isInteger(v) && /** @type {number} */ (v) >= 0 && /** @type {number} */ (v) <= COUNT_MAX ? /** @type {number} */ (v) : 0);
const strings = (/** @type {unknown} */ v) => (Array.isArray(v) ? v.filter((s) => typeof s === 'string').slice(0, LIST_MAX) : []);
const PAID_MAX = 2000; // a long walk pays for a few hundred things at most
const paidEntries = (/** @type {unknown} */ v) => /** @type {[string, number][]} */ ( (Array.isArray(v) ? v : [])
  .filter((e) => Array.isArray(e) && typeof e[0] === 'string' && Number.isInteger(e[1]) && e[1] > 0)
  .slice(0, PAID_MAX)
  .map(([key, n]) => [key, Math.min(n, COUNT_MAX)]));

// A note read back from storage is checked like any other outside data. The
// parts a walk cannot be rebuilt without (place, seed, spot, time) reject the
// whole note; the rest fall back to an empty tally.
/** @returns {import('../types/gamewalkparts.js').ResumeNote | null} */
function sanitize(/** @type {import('../types/gamewalkparts.js').ResumeNote} */ raw, /** @type {string[]} */ areaIds) {
  if (!raw || typeof raw !== 'object' || raw.v !== VERSION) return null;
  if (typeof raw.areaId !== 'string' || raw.areaId === 'den' || !areaIds.includes(raw.areaId)) return null;
  if (!Number.isFinite(raw.x) || !Number.isFinite(raw.z) || !Number.isFinite(raw.at)) return null;
  if (!Number.isInteger(raw.seed) || raw.seed < 0 || raw.seed >= 2 ** 32) return null;
  if (!Number.isInteger(raw.startPoints) || raw.startPoints < 0) return null;
  const paid = raw.clanPaid && typeof raw.clanPaid === 'object' ? raw.clanPaid : /** @type {Partial<import('../types/gamewalkparts.js').ResumeNote['clanPaid']>} */ ({});
  return {
    v: VERSION,
    at: raw.at,
    tries: count(raw.tries),
    areaId: raw.areaId,
    seed: raw.seed,
    stamp: typeof raw.stamp === 'string' ? raw.stamp.slice(0, 40) : 'walk-' + raw.at,
    dusk: raw.dusk === true,
    duskActive: raw.duskActive === true,
    x: raw.x,
    z: raw.z,
    yaw: Number.isFinite(raw.yaw) ? raw.yaw : 0,
    startPoints: raw.startPoints,
    discoveries: count(raw.discoveries),
    greeted: count(raw.greeted),
    clanPaid: { friend: count(paid.friend), boop: count(paid.boop), patrol: count(paid.patrol) },
    carried: count(raw.carried),
    collected: strings(raw.collected),
    scenics: strings(raw.scenics),
    goals: (Array.isArray(raw.goals) ? raw.goals : [])
      .filter((/** @type {import('../types/gamewalkparts.js').ResumeNote['goals'][number]} */ g) => g && typeof g === 'object' && typeof g.id === 'string')
      .slice(0, 10)
      .map((/** @type {import('../types/gamewalkparts.js').ResumeNote['goals'][number]} */ g) => ({ id: g.id, progress: count(g.progress), done: g.done === true })),
    paid: paidEntries(raw.paid),
    enemies: { scuffled: strings(raw.enemies?.scuffled), forgiven: strings(raw.enemies?.forgiven) },
    ...(sanitizeGuide(raw.guide) ? { guide: sanitizeGuide(raw.guide) } : {}),
    ...(sanitizeAway(raw.away) ? { away: sanitizeAway(raw.away) } : {}),
    ...(sanitizeJob(raw.job) ? { job: sanitizeJob(raw.job) } : {}),
  };
}

// → { kind: 'resume', data } to pick the walk up, { kind: 'stale', data } to
// settle it and open at home, or null when there is nothing (a note that
// cannot be trusted is thrown away). `areaIds` are the places that exist.
export function readResume(/** @type {import('../types/gamewalkparts.js').NoteStorage} */ storage, /** @type {{ now: number, areaIds: string[] }} */ { now, areaIds }) {
  let raw;
  try {
    const text = storage.getItem(RESUME_KEY);
    if (text === null || text === undefined) return null;
    raw = JSON.parse(text);
  } catch {
    clearResume(storage);
    return null;
  }
  const data = sanitize(raw, areaIds);
  if (!data) {
    clearResume(storage);
    return null;
  }
  const age = now - data.at;
  const stale = age > RESUME_MAX_AGE_MS || age < -CLOCK_SLACK_MS || data.tries >= RESUME_MAX_TRIES;
  return { kind: stale ? 'stale' : 'resume', data };
}

// A tab that stood down because another tab saved (src/othertab.js) leaves the note
// alone for good: its walk is the older one, and the other tab may have finished it.
const held = new WeakSet();
/** @param {object} storage */
export function holdResume(storage) { held.add(storage); }

// Storage can be full or switched off (a private window): the walk goes on
// either way, it just cannot be picked up later.
export function writeResume(/** @type {import('../types/gamewalkparts.js').NoteStorage} */ storage, /** @type {object | null} */ data) {
  if (!data || held.has(storage)) return;
  try { storage.setItem(RESUME_KEY, JSON.stringify(data)); } catch { /* not fatal */ }
}

export function clearResume(/** @type {import('../types/gamewalkparts.js').NoteStorage} */ storage) {
  if (held.has(storage)) return;
  try { storage.removeItem(RESUME_KEY); } catch { /* not fatal */ }
}

// Written BEFORE the walk is rebuilt. If the rebuild takes the game down,
// the next launch sees the try. The count is cleared only when the game is
// put away while the walk is running well (main.js's noteWalk on hide): a
// walk that keeps ending without that (the page killed mid-play for memory,
// a frame that throws) uses its tries up and is settled, however long each
// try ran.
export function markTried(/** @type {import('../types/gamewalkparts.js').NoteStorage} */ storage, /** @type {import('../types/gamewalkparts.js').ResumeNote} */ data) {
  const tried = { ...data, tries: data.tries + 1 };
  writeResume(storage, tried);
  return tried;
}

// main.js's boot picks the walk up with this. The try is counted BEFORE the
// build (markTried), so a walk that cannot be rebuilt is settled on a later
// launch (RESUME_MAX_TRIES) rather than tried forever. The walk waits for its
// place like any start (walk.js startWalkWhenReady), with home up meanwhile:
//   - a place that does not come ('failed') leaves the note, already counted,
//     for a later launch, and she stays home;
//   - a build that throws, straight away (a place already here builds in the
//     same tick) or once the place has come, is settled now: the walk counts
//     as finished and is forgotten, and if it got as far as a half-built
//     session the page starts again clean (`reload`), which with the note
//     gone opens at home, once.
// Never throws, never rejects: resolves to startWalkWhenReady's answer, or
// 'settled'.
// Every dependency comes in as an argument (`note` is diagnostics.js's), so
// this file pulls nothing new into start-up.
export function pickUpWalk(/** @type {import('../types/gamewalkparts.js').PickUpDeps} */ { storage, data, startWalkWhenReady, progression, getSession, reload, note = /** @type {(tag: string, err: unknown) => void} */ (() => {}) }) {
  const left = markTried(storage, data);
  const giveUp = (/** @type {unknown} */ err) => {
    console.warn('Whisker Walk: could not pick the walk up', err);
    try { note('resume', err); } catch { /* noting must not stop the settle */ }
    clearResume(storage);
    settleAbandoned(progression, left);
    if (getSession()) reload();
    return 'settled';
  };
  let started;
  try {
    started = startWalkWhenReady({ duskMode: left.dusk, areaOverride: left.areaId, resume: left });
  } catch (err) {
    return Promise.resolve(giveUp(err));
  }
  return Promise.resolve(started).catch(giveUp);
}

// The walk's three goals, put back as they were. The goals are rebuilt from
// the note's own ids (`pool` is goals.js's GOAL_POOL), not trusted to the
// seeded stream: the stream is shared with draws that depend on the save
// (a new best friend, a stashed gift), so it can roll different goals the
// second time, and a goal already finished and paid for must never come back
// as a new one. A note whose goals cannot all be found (an older build, a
// renamed goal) falls back to matching the rolled ones by id.
export function restoreGoals(/** @type {ReturnType<typeof import('../goals.js').createGoals> | null} */ goals, /** @type {import('../types/gamewalkparts.js').ResumeNote['goals']} */ saved, /** @type {typeof import('../goals.js').GOAL_POOL} */ pool = []) {
  if (!goals) return;
  const rebuilt = saved.map((/** @type {{ id: string }} */ s) => pool.find((g) => g.id === s.id));
  if (saved.length === goals.goals.length && new Set(saved.map((/** @type {{ id: string }} */ s) => s.id)).size === saved.length && rebuilt.every(Boolean)) {
    goals.goals.splice(0, goals.goals.length, .../** @type {typeof goals.goals} */ (rebuilt.map((g) => ({ ...g, progress: 0, done: false }))));
  }
  for (const s of saved) {
    const g = goals.goals.find((/** @type {{ id: string }} */ x) => x.id === s.id);
    if (!g) continue;
    g.progress = Math.min(s.progress, g.target);
    g.done = g.progress >= g.target;
  }
}

// The fresh session's tallies carry on from the note. `points` is the save's
// points now: a walk can never have earned less than nothing. `lifetime` (the
// save's lifetimePoints now) sets where the summary's earned count starts: what
// the walk had earned before it was picked up again (its paws gained) still counts.
export function restoreTallies(/** @type {import('../types/session.js').WalkSession} */ session, /** @type {import('../types/gamewalkparts.js').ResumeNote} */ data, /** @type {{ points: number, lifetime?: number }} */ { points, lifetime }) {
  session.startPoints = Math.min(data.startPoints, points);
  if (typeof lifetime === 'number') session.startLifetime = lifetime - (points - session.startPoints);
  else delete session.startLifetime;
  session.discoveryCount = data.discoveries;
  session.catsGreeted = data.greeted;
  session.clanPaid = { ...data.clanPaid };
  /** @type {NonNullable<typeof session.walk>} */ (session.walk).carried = Math.min(data.carried, /** @type {NonNullable<typeof session.walk>} */ (session.walk).carryCap);
  if (session.scenicsVisited) for (const id of data.scenics) /** @type {Set<string>} */ (session.scenicsVisited).add(id);
  session.resumeTries = data.tries;
}

// walkEarned(state, session) -> the paws this walk earned, for the summary and the best walk. lifetimePoints only
// grows when paws are earned, so spending (the den shop on a den walk) is never a minus; a session from before
// startLifetime was kept falls back to the change in points.
/** @param {{ points: number, lifetimePoints: number }} state @param {{ startPoints?: number, startLifetime?: number }} session @returns {number} */
export function walkEarned(state, session) {
  return typeof session.startLifetime === 'number' ? Math.max(0, state.lifetimePoints - session.startLifetime) : state.points - (session.startPoints ?? state.points);
}

// A walk nobody came back to in time still happened: it counts toward the
// place's walks, the streak of the day it was walked (UTC, the streak's day)
// and the best-walk score, the way the summary would have counted it.
export function settleAbandoned(/** @type {import('../types/gamewalkparts.js').Progression} */ progression, /** @type {import('../types/gamewalkparts.js').ResumeNote} */ data) {
  const start = Math.min(data.startPoints, progression.state.points);
  progression.completeWalk(data.areaId, { dusk: data.duskActive });
  const streak = progression.recordStreakWalk(new Date(data.at).toISOString().slice(0, 10));
  if (streak.bonus > 0) progression.addPoints(streak.bonus);
  progression.recordWalkScore(progression.state.points - start);
}

// The line on the Ready card of a walk picked up again.
export function resumeWelcome(/** @type {string} */ place) {
  const where = place ? ` in ${place.replace(/^The /, 'the ')}` : '';
  return `Welcome back! Your trip${where} is right where you left it.`;
}
