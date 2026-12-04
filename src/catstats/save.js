// The saved side of cat stats (spec 9 and 15): state.catStats[catId] = { grow, skills } and catStatsSince.
// `grow` is growth earned above the starting profile (points on the star curve), never the start itself, so a
// re-derived start loses nothing. Pure over the state it is handed.
import { SKILL_IDS, skillsHeldByOldRule, grandfatheredTrialSkills } from '../skills.js';
import { walkedCatId } from '../customcats.js';
import { STAT_IDS, GROW_MAX, zeroGrow, costTo } from './stats.js';
import { startProfile } from './profiles.js';
import { MILESTONES } from './milestones.js';
import { cleanSince, isConverted, CENTURY } from './held.js';
import { growSeam } from './seam.js';

/** @typedef {import('../types/save.js').CatStatsRecord} CatStatsRecord */
/** @typedef {import('../types/save.js').State} State */

const KNOWN = new Set(SKILL_IDS);
const isObj = (/** @type {unknown} */ v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const round = (/** @type {number} */ n) => Math.round(n * 10000) / 10000;
growSeam.walked = walkedCatId; // for grow.js (seam.js)

/** @param {unknown} v @returns {number} */
function growOf(v) {
  return typeof v === 'number' && Number.isFinite(v) ? round(Math.min(GROW_MAX, Math.max(0, v))) : 0;
}

/** @param {unknown} v @returns {string[]} skill ids, known and unique, in catalog order */
export function cleanSkills(v) {
  const have = new Set(Array.isArray(v) ? v.filter((x) => typeof x === 'string' && KNOWN.has(x)) : []);
  return SKILL_IDS.filter((id) => have.has(id));
}

/** @param {unknown} raw @returns {CatStatsRecord} */
export function sanitizeRecord(raw) {
  const o = isObj(raw) ? /** @type {Record<string, unknown>} */ (raw) : {};
  const g = isObj(o.grow) ? /** @type {Record<string, unknown>} */ (o.grow) : {};
  return { grow: Object.fromEntries(STAT_IDS.map((s) => [s, growOf(Object.hasOwn(g, s) ? g[s] : 0)])), skills: cleanSkills(o.skills) };
}

// A cat that has nothing yet (no growth, no skills) needs no record.
/** @param {CatStatsRecord} r @returns {boolean} */
export const isBlank = (r) => r.skills.length === 0 && STAT_IDS.every((s) => r.grow[s] === 0);

// Records are kept only for cats that exist: a preset in the catalogue, or a made cat in the save (the scars rule).
/** @param {unknown} raw @param {ReadonlyArray<{ id: string }>} customCats @param {(id: string) => boolean} isPreset @returns {Record<string, CatStatsRecord>} */
export function sanitizeCatStats(raw, customCats, isPreset) {
  /** @type {Record<string, CatStatsRecord>} */
  const out = {};
  if (!isObj(raw)) return out;
  const all = /** @type {Record<string, unknown>} */ (raw);
  for (const id of Object.keys(all).slice(0, 64)) {
    if (!(isPreset(id) || customCats.some((c) => c.id === id))) continue;
    const r = sanitizeRecord(all[id]);
    if (!isBlank(r)) out[id] = r;
  }
  return out;
}

// state.skills is kept as the union of every cat's skills (old clients read it; a converted client's gates do not).
/** @param {unknown} skills @param {Record<string, CatStatsRecord>} stats @returns {string[]} */
export function skillsUnion(skills, stats) {
  return cleanSkills([...(Array.isArray(skills) ? skills : []), ...Object.values(stats).flatMap((r) => r.skills)]);
}

/** @param {Date} [now] @returns {string} */
const dayOf = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

export { cleanSince, isConverted, CENTURY }; // the mark's own rules (held.js, which hasSkill reads)

// A trial she could try before the conversion stays open: grow the cat's stat up to the star that opens it. Growth
// only goes up. The record comes back unchanged (the same object) when her stars are there already.
/** @param {CatStatsRecord} rec @param {Readonly<Record<string, number>> | null} start @param {string} skillId @returns {CatStatsRecord} */
function reaching(rec, start, skillId) {
  const { stat, level } = MILESTONES[skillId];
  const need = start ? round(costTo(level) - costTo(start[stat])) : 0;
  return need > (rec.grow[stat] ?? 0) ? { ...rec, grow: { ...rec.grow, [stat]: need } } : rec;
}

// The per-cat conversion (spec 15.5), run once after load (like the trial rule's). Every skill the child holds at
// that moment (listed, on any cat's record, or by an old counter) goes on every cat she owns, awake or asleep; a cat
// she gets later starts with none. A trial that is ready at that moment (its old counter full, not passed) stays
// ready for each of those cats. A save with neither needs no records, so it only gets the marker. Writes nothing
// itself: the marker rides along with the next save.
/** @param {State} state @param {Date} [now] @returns {void} */
export function adoptCatStats(state, now = new Date()) {
  if (isConverted(state.catStatsSince)) return;
  const held = skillsUnion(skillsHeldByOldRule(state), state.catStats);
  const ready = grandfatheredTrialSkills(state).filter((id) => !held.includes(id)); // "Trial ready!" before this
  state.catStatsSince = `${now.getFullYear() + CENTURY}${dayOf(now).slice(4)}`;
  if (held.length === 0 && ready.length === 0) return;
  if (held.length > 0) state.skills = held;
  const blank = () => ({ grow: zeroGrow(), skills: /** @type {string[]} */ ([]) });
  const give = (/** @type {CatStatsRecord | undefined} */ r, /** @type {Readonly<Record<string, number>> | null} */ start) => {
    const had = r ?? blank();
    const next = held.length > 0 ? { grow: had.grow, skills: cleanSkills([...had.skills, ...held]) } : had;
    const grown = ready.reduce((rec, id) => reaching(rec, start, id), next);
    return isBlank(grown) ? r : grown;
  };
  const owned = [...state.unlocked.cats, ...state.customCats.map((c) => c.id), walkedCatId(state)];
  for (const id of new Set(owned)) {
    const rec = give(state.catStats[id], startProfile(id, state.customCats));
    if (rec) state.catStats[id] = rec;
  }
  for (const sleeper of state.sleepingCats) {
    const rec = give(sleeper.stats, startProfile(sleeper.id, [sleeper]));
    if (rec) sleeper.stats = rec;
  }
}

// A skill earned now goes on the walked cat's record (and state.skills keeps the union). Only after the
// conversion has run: before it, adoptCatStats copies state.skills onto every cat.
/** @param {State} state @param {readonly string[]} ids @returns {void} */
export function grantCatSkills(state, ids) {
  if (!isConverted(state.catStatsSince) || ids.length === 0) return;
  const id = walkedCatId(state);
  const rec = state.catStats[id] ?? (state.catStats[id] = { grow: zeroGrow(), skills: [] });
  rec.skills = cleanSkills([...rec.skills, ...ids]);
}

// ---- the merge (src/catmerge.js): the larger of each growth number, the union of skills ----
/** @param {unknown} a @param {unknown} b @returns {CatStatsRecord} */
export function mergeRecords(a, b) {
  const x = sanitizeRecord(a); const y = sanitizeRecord(b);
  return { grow: Object.fromEntries(STAT_IDS.map((s) => [s, Math.max(x.grow[s], y.grow[s])])), skills: cleanSkills([...x.skills, ...y.skills]) };
}

// The earlier date wins; a side that has not converted keeps the merge unconverted, so the conversion runs again
// on load and fills only the records that are missing.
/** @param {unknown} a @param {unknown} b @returns {string | null} */
export function mergeSince(a, b) {
  const x = cleanSince(a); const y = cleanSince(b);
  return x && y ? (x <= y ? x : y) : null;
}
