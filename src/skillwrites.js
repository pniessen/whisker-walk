// The one writer of state.skills, and the trial rule's one-time migration that
// goes through it. Lifted out of progression.js (which owns `state` and calls
// save()): recordSkillUnlocks there and adopt()'s migration both call
// writeSkills, so there is exactly one code path that adds a skill. Pure over
// the state it is handed; its only import is skills.js (zero-import), so the
// edge is cycle-free.
import { SKILL_IDS, grandfatheredTrialSkills, writtenSkills, isTrialSkill } from './skills.js';
import { grantCatSkills, cleanSkills, skillsUnion } from './catstats/save.js';
import { converted, levelReached } from './catstats/held.js';
import { walkedCatId } from './walkedcat.js';
import { zeroGrow } from './catstats/stats.js';

/** @typedef {import('./types/save.js').State} State */

const KNOWN_SKILL_IDS = new Set(SKILL_IDS);

// writeSkills(state, ids) → array of the ids that were NEWLY added to
// state.skills, in catalog order. v18 Task 1.4. Once the save is converted to
// per-cat skills, "newly added" means new to the WALKED cat's record: a skill
// another cat already holds is still new to this one. state.skills stays the
// union of every cat's.
//
// This is the only writer of state.skills. Without it the field
// sanitizes correctly but is never populated, which quietly voids the
// spec's guarantee that "a later threshold change must never revoke an
// ability a child already earned" — hasSkill's union would then rest
// entirely on the live predicate.
//
// The RETURN VALUE is the point of the signature: Task 2.7's in-walk
// unlock celebration needs to know which abilities fired just now, and
// that is exactly "what this call added", not "what the player has".
// Calling it twice with the same ids therefore returns [] the second
// time — the celebration cannot double-fire.
//
// `ids` is normally unlockedSkills(state), but it is treated as
// untrusted anyway (same discipline as sanitizeSkills): non-strings and
// unknown ids are dropped, order is forced to catalog order rather than
// caller order so state.skills is stable regardless of who calls, and
// the result is capped at the catalog length. The caller saves only when
// this returns something, so a per-walk call on a player who has unlocked
// nothing new is not a write.
/** @param {State} state @param {unknown} ids @returns {string[]} */
export function writeSkills(state, ids) {
  if (!Array.isArray(ids)) return [];
  const wanted = new Set(ids.filter((id) => typeof id === 'string' && KNOWN_SKILL_IDS.has(id)));
  const already = new Set(writtenSkills(state));
  const added = SKILL_IDS.filter((id) => wanted.has(id) && !already.has(id));
  if (added.length === 0) return [];
  const listed = new Set(state.skills);
  const merged = SKILL_IDS.filter((id) => listed.has(id) || added.includes(id));
  state.skills = merged.slice(0, KNOWN_SKILL_IDS.size);
  // A skill dropped by the cap was not actually recorded, so it must not
  // be reported as newly unlocked either (unreachable while the cap is
  // the catalog length, but the two must not be able to disagree).
  const kept = new Set(state.skills);
  const done = added.filter((id) => kept.has(id));
  grantCatSkills(state, done); // the walked cat's own record
  return done;
}

// The trial rule's one-time step after load (docs/superpowers/specs/
// 2026-12-03-skill-trials-design.md §6.2). A save from before the rule
// (trialRule not 1) held each trial skill whose counter it met through the
// predicate alone: write those into state.skills, so nobody loses a skill,
// and set the marker, so a counter that fills LATER only makes the trial
// ready. Runs after load, never inside the sanitiser. Returns true when it
// granted a skill, so the caller writes the save at once. When it granted
// nothing the marker rides along with the next write: until then the stored
// save is unchanged, and the counter can only move through a write
// (recordFeat, a merge), so running again first gives the same answer. A
// load that changes nothing stays a load that writes nothing
// (test/savefixture.test.js, test/legacyretire.test.js).
/** @param {State} state @returns {boolean} */
export function adoptTrialRule(state) {
  if (state.trialRule === 1) return false;
  state.trialRule = 1;
  return writeSkills(state, grandfatheredTrialSkills(state)).length > 0;
}

// STEP 0 of the movement-skill trials (docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md §3, §6, decision D4):
// at every load, each cat she owns, awake or asleep, gets the skills her stars already give written into her own record
// (made on the spot for a cat that has none yet). A skill with a trial is skipped (it is earned by passing it). It changes
// nothing anyone can see (hasSkill already says yes to each of these), but it means a skill that later becomes a trial skill
// is already written down for every cat that had reached it, so a sleeping cat never loses it. The shape is unchanged:
// catStats[id] = { grow, skills } and a sleeping cat's own `stats`. (state.skills, the union, is left as it is: hasSkill reads
// the records once a save is converted.) Returns true when it wrote
// something. It does not write the save itself: like the conversion beside it, it rides along with the next write (the next walk's end
// at the latest), so a load alone still writes nothing (test/savefixture.test.js, test/legacyretire.test.js).
// What it wrote for the walked cat, kept in memory until the walk's start has told her about it: the one card a child who played
// before the update sees (src/game/bornskills.js) lists the skills that were new to her record, and step 0 has now written them.
/** @type {WeakMap<object, string[]>} */
const justKept = new WeakMap();

/** The skills step 0 wrote on this cat's record at the load, once. @param {State} state @param {string} cat @returns {string[]} */
export function takeKeptFor(state, cat) {
  const ids = (cat === walkedCatId(state) && justKept.get(state)) || [];
  justKept.delete(state);
  return ids;
}

/** @param {State} state @returns {boolean} */
export function keepEarnedSkills(state) {
  if (!converted(state)) return false;
  const ids = SKILL_IDS.filter((id) => !isTrialSkill(id));
  const walked = walkedCatId(state);
  // her record's skills, grown by the skills her stars give; `view` is a save that holds just this cat
  const give = (/** @type {State} */ view, /** @type {string} */ cat, /** @type {{ grow?: Record<string, number>, skills: string[] } | undefined} */ rec) => {
    const add = ids.filter((id) => !rec?.skills.includes(id) && levelReached(view, cat, id));
    if (add.length === 0) return rec;
    if (cat === walked) justKept.set(state, add);
    return { grow: rec?.grow ?? zeroGrow(), skills: cleanSkills([...(rec?.skills ?? []), ...add]) };
  };
  let wrote = false;
  for (const cat of new Set([...state.unlocked.cats, ...state.customCats.map((c) => c.id), walked])) {
    const rec = give(state, cat, state.catStats[cat]);
    if (rec && rec !== state.catStats[cat]) { state.catStats[cat] = /** @type {import('./types/save.js').CatStatsRecord} */ (rec); wrote = true; }
  }
  for (const sleeper of state.sleepingCats) {
    const rec = give({ ...state, customCats: [sleeper], catStats: sleeper.stats ? { [sleeper.id]: sleeper.stats } : {} }, sleeper.id, sleeper.stats);
    if (rec && rec !== sleeper.stats) { sleeper.stats = /** @type {import('./types/save.js').CatStatsRecord} */ (rec); wrote = true; }
  }
  state.skills = skillsUnion(state.skills, state.catStats); // in memory only: the union a reload would give, so load, write, reload is a no-op
  return wrote;
}
