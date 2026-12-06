// Stats grow from play (spec 6 and 15.7): every award and traversal tally, and a passed trial, reaches growFeat through
// the one hook (seam.js growSeam; progression.recordFeat), and the tag table says which stats it grows and by how much.
// Diminishing returns are the star curve itself (stats.js). Growth is written into state.catStats[catId].grow only; the
// caller saves. What a walk grew is worked out for its end card (growcard.js). In the walk's lazy chunk.
import { growSeam } from './seam.js';
import { startProfile } from './profiles.js';
import { STAT_IDS, STAR_MAX, GROW_MAX, costTo, starsOf, zeroGrow, total } from './stats.js';
import { TAGS, GROWTH, ERRAND_STATS, growthFor } from './tags.js';
import { MILESTONES } from './milestones.js';

/** @typedef {import('../types/save.js').State} State */
/** @typedef {{ count(key: string): number, mark(key: string): void, entries?(): [string, number][] }} WalkMarks */
/** @typedef {{ id: string, base: Record<string, number>, log: WalkMarks | null, did: Record<string, { top: number, doing: string }> }} Watch */

/** A stat below the cat's average grows this much faster. */
export const CATCH_UP = 1.5;
// Types whose every award or tally has a new key (or none): the same moment all the same, counted once a walk.
const ONCE_A_WALK = new Set(['cross', 'leap', 'rally', 'race']);
// A second and third errand of one kind in a walk (the errands design): a half, a quarter, then nothing.
const ERRAND_FADE = Object.freeze([1, 0.5, 0.25]);
const BASE_MARK = 'catgrow-base:';

/** @type {Watch | null} */
let watch = null;

const round = (/** @type {number} */ n) => Math.round(n * 10000) / 10000;
// The cat she walks (customcats.js), taken off the seam: importing that module from this lazy chunk splits a start-up chunk.
const walkedCatId = (/** @type {State} */ state) => growSeam.walked(state);

/** @param {State} state @param {string} id @returns {Record<string, number>} */
const growNow = (state, id) => ({ ...zeroGrow(), ...state.catStats?.[id]?.grow });

// The base a walk picked up again had marked (`catgrow-base:<id>:<six numbers>`), or null.
/** @param {WalkMarks} log @param {string} id @returns {Record<string, number> | null} */
function markedBase(log, id) {
  const head = `${BASE_MARK}${id}:`;
  const found = log.entries?.()?.find(([key]) => key.startsWith(head)); // (a stand-in log may have no entries)
  if (!found) return null;
  const n = found[0].slice(head.length).split(',').map(Number);
  return n.length === STAT_IDS.length && n.every(Number.isFinite) ? Object.fromEntries(STAT_IDS.map((s, i) => [s, n[i]])) : null;
}

// At each walk start (walk.js, after a resumed walk's log is restored). A walk-on has no end card, so what it grew
// is carried on to the card of the walk that ends; a walk picked up again reads its base back from its log.
/** @param {State} state @param {WalkMarks} log @returns {void} */
export function startGrowthWatch(state, log) {
  const id = walkedCatId(state);
  if (watch?.id !== id) watch = { id, base: markedBase(log, id) ?? growNow(state, id), log, did: {} };
  watch.log = log;
  const base = watch.base;
  log.mark?.(`${BASE_MARK}${id}:${STAT_IDS.map((s) => base[s]).join(',')}`);
}

// How much of this one counts, given what this walk has had: 0 to 1.
/** @param {string} type @param {boolean} again @param {string | null} errand @returns {number} */
function share(type, again, errand) {
  const log = watch?.log;
  if (errand) {
    if (!log) return 1;
    const had = ERRAND_FADE.findIndex((_, i) => log.count(`catgrow-errand-${errand}-${i}`) === 0);
    if (had < 0) return 0;
    log.mark(`catgrow-errand-${errand}-${had}`);
    return ERRAND_FADE[had];
  }
  if (again) return 0; // a repeated moment counts once a walk (the award's own key)
  // A race run as an errand also tallies `race` (Long Zoomies reads it): the errand has grown it already.
  if (type === 'race' && log && log.count('catgrow-errand-race-0') > 0) return 0;
  if (log && ONCE_A_WALK.has(type)) {
    if (log.count(`catgrow-once-${type}`) > 0) return 0;
    log.mark(`catgrow-once-${type}`);
  }
  return 1;
}

// The points each stat is due for one award, before the catch-up. `key` is an errand's award key (its kind is a word
// in it) or the skill whose trial she passed.
/** @param {string} type @param {string | null} errand @param {string} [key] @returns {Record<string, number>} */
function dueFor(type, errand, key) {
  if (type === 'errand') return errand ? { [ERRAND_STATS[errand]]: GROWTH.errand } : {};
  if (type === 'trial') return key && Object.hasOwn(MILESTONES, key) ? { [MILESTONES[key].stat]: GROWTH.trial } : {};
  if (type === 'placejob') { // the stats the job's own card names, in its key (jobs/finish.js: place-job:<id>:<stat>-<stat>)
    const stats = String(key ?? '').split(':')[2]?.split('-').filter((s) => STAT_IDS.includes(s)) ?? [];
    if (stats.length > 0) return Object.fromEntries(stats.map((s) => [s, GROWTH.job / stats.length]));
  }
  return Object.hasOwn(TAGS, type) ? growthFor(type) : {};
}

// One award's growth for the walked cat. Changes state.catStats only; saving is the caller's.
/** @param {State} state @param {string} type @param {boolean} [again] @param {string} [key] @returns {void} */
export function growFeat(state, type, again = false, key) {
  const errand = type === 'errand' ? String(key ?? '').split(/[^a-z]+/).find((w) => Object.hasOwn(ERRAND_STATS, w)) ?? null : null;
  const due = dueFor(type, errand, key);
  if (Object.keys(due).length === 0) return;
  const id = walkedCatId(state);
  const start = startProfile(id, state.customCats);
  if (!start || !state.catStats) return;
  const part = share(type, again, errand);
  if (part === 0) return;
  const grow = growNow(state, id);
  const stars = Object.fromEntries(STAT_IDS.map((s) => [s, starsOf(start[s], grow[s])]));
  const average = total(stars) / STAT_IDS.length;
  let changed = false;
  for (const [stat, points] of Object.entries(due)) {
    const add = points * part * (stars[stat] < average - 1e-9 ? CATCH_UP : 1);
    const room = Math.max(0, GROW_MAX - costTo(start[stat])); // start plus growth stops at 5 stars
    const next = round(Math.min(room, grow[stat] + add));
    if (next <= grow[stat]) continue;
    grow[stat] = next;
    changed = true;
    if (watch?.id !== id) continue;
    // What the end card says she was doing: the biggest single thing that grew this stat.
    if (!watch.did[stat] || points * part > watch.did[stat].top) watch.did[stat] = { top: points * part, doing: errand ?? type };
  }
  if (!changed) return;
  const record = state.catStats[id] ?? (state.catStats[id] = { grow: zeroGrow(), skills: [] });
  record.grow = grow;
}

/** The most "grew" lines an end card carries. */
export const MAX_LINES = 3;

// What grew since the watch began, for the end-of-walk card, once: the stats grown (the biggest things done first)
// and each stat that reached a new whole star.
/** @param {State} state @returns {{ grew: { stat: string, doing: string | null }[], stars: { stat: string, stars: number }[] }} */
export function takeGrowth(state) {
  const w = watch;
  watch = null;
  /** @type {{ grew: { stat: string, doing: string | null }[], stars: { stat: string, stars: number }[] }} */
  const out = { grew: [], stars: [] };
  if (!w || w.id !== walkedCatId(state)) return out;
  const start = startProfile(w.id, state.customCats);
  if (!start) return out;
  const now = growNow(state, w.id);
  const up = STAT_IDS.filter((s) => now[s] - w.base[s] > 1e-9);
  const top = (/** @type {string} */ s) => w.did[s]?.top ?? 0;
  up.sort((a, b) => top(b) - top(a) || (now[b] - w.base[b]) - (now[a] - w.base[a]));
  out.grew = up.slice(0, MAX_LINES).map((stat) => ({ stat, doing: w.did[stat]?.doing ?? null }));
  for (const stat of up) {
    const whole = Math.floor(Math.min(STAR_MAX, starsOf(start[stat], now[stat])) + 1e-3);
    if (whole > Math.floor(starsOf(start[stat], w.base[stat]) + 1e-3)) out.stars.push({ stat, stars: whole });
  }
  return out;
}

growSeam.feat = growFeat;
