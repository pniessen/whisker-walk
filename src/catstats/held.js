// What a cat holds and how many stars she shows, read off the save (spec 5 and 15.1). Pure and total over any
// input: skills.js's hasSkill asks it for every gate, some of them once a frame. Writes nothing.
import { PRESET_PROFILES, madeCatProfile } from './profiles.js';
import { starsOf } from './stats.js';
import { MILESTONES } from './milestones.js';
import { walkedCatId } from '../walkedcat.js';
import { STAT_NAMES, STAT_EMOJI } from './words.js';

/** @typedef {{ id: string, personality: string, look: import('./profiles.js').LookLike }} MadeCat */
/** @typedef {{ equipped?: { cat?: unknown, custom?: unknown }, customCats?: unknown, catStats?: unknown, catStatsSince?: unknown }} StatsState */

const EPS = 1e-9;
const read = (/** @type {unknown} */ state) => /** @type {StatsState} */ (state && typeof state === 'object' ? state : {});

/** @param {unknown} v @returns {string | null} a YYYY-MM-DD date, or null */
export function cleanSince(v) {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
}

// catStatsSince is the day of the conversion, written a century on (2026-12-04 is "2126-12-04"). Step 1 wrote the
// plain day while every skill still worked for every cat (state.skills and the counters decided), so a plain date
// says: convert again now that the cats' records decide. The shape is still a YYYY-MM-DD date. A re-land after a
// revert needs a new mark (docs/RELEASING.md).
export const CENTURY = 100;
/** @param {unknown} since @returns {boolean} */
export const isConverted = (since) => (cleanSince(since) ?? '') >= '2100';

// True once the save has had the per-cat conversion: skills are then each cat's own.
/** @param {unknown} state @returns {boolean} */
export const converted = (state) => isConverted(read(state).catStatsSince);

/** walkedcat.js's rule over any input ('' when there is none). @param {unknown} state @returns {string} */
export function walkedId(state) {
  const equipped = /** @type {{ cat: string, custom?: string | null } | undefined} */ (read(state).equipped);
  const id = equipped ? walkedCatId({ equipped }) : '';
  return typeof id === 'string' ? id : '';
}

/** @param {unknown} state @param {string} id @returns {{ grow?: Record<string, number>, skills?: unknown } | null} */
function recordOf(state, id) {
  const all = /** @type {Record<string, { grow?: Record<string, number>, skills?: unknown }> | null | undefined} */ (read(state).catStats);
  return all && typeof all === 'object' && Object.hasOwn(all, id) ? all[id] ?? null : null;
}

/** The skills written on a cat's record (never a copy to change). @param {unknown} state @param {string} id @returns {string[]} */
export function recordSkills(state, id) {
  const skills = recordOf(state, id)?.skills;
  return Array.isArray(skills) ? skills : [];
}

// A made cat's profile, kept by her look object (an edit gives her a new one).
/** @type {WeakMap<object, { personality: string, profile: Record<string, number> }>} */
const made = new WeakMap();

/** @param {unknown} state @param {string} id @returns {Readonly<Record<string, number>> | null} */
function startOf(state, id) {
  const cats = read(state).customCats;
  const mine = Array.isArray(cats) ? /** @type {MadeCat[]} */ (cats).find((c) => c?.id === id) : undefined;
  if (!mine) return Object.hasOwn(PRESET_PROFILES, id) ? PRESET_PROFILES[id] : null; // (not a copy: asked every frame)
  const look = mine.look;
  if (!look || typeof look !== 'object') return madeCatProfile(mine.personality, look);
  let hit = made.get(look);
  if (hit?.personality !== mine.personality) made.set(look, hit = { personality: mine.personality, profile: madeCatProfile(mine.personality, look) });
  return hit.profile;
}

/** A cat's starting stars and growth for one stat, or null when the id is not a cat. @param {unknown} state @param {string} id @param {string} stat @returns {{ start: number, grow: number } | null} */
export function statParts(state, id, stat) {
  const start = startOf(state, id);
  if (!start) return null;
  const g = recordOf(state, id)?.grow?.[stat];
  return { start: start[stat], grow: typeof g === 'number' && Number.isFinite(g) ? g : 0 };
}

/** The stars a cat shows for a stat (0 for an id that is not a cat). @param {unknown} state @param {string} id @param {string} stat @returns {number} */
export function catStars(state, id, stat) {
  const p = statParts(state, id, stat);
  return p ? starsOf(p.start, p.grow) : 0;
}

/** True when the cat's stat has reached the skill's star. @param {unknown} state @param {string} id @param {string} skillId @returns {boolean} */
export function levelReached(state, id, skillId) {
  const m = Object.hasOwn(MILESTONES, skillId) ? MILESTONES[skillId] : null;
  return !!m && catStars(state, id, m.stat) >= m.level - EPS;
}

/** What a skill asks for, in the stats' words: "🐾 Agility ★3". @param {string} skillId @returns {string} */
export function milestoneText(skillId) {
  const m = MILESTONES[skillId];
  const stat = /** @type {keyof typeof STAT_NAMES} */ (m.stat);
  return `${STAT_EMOJI[stat]} ${STAT_NAMES[stat]} ★${m.level}`;
}
