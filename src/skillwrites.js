// The one writer of state.skills, and the trial rule's one-time migration that
// goes through it. Lifted out of progression.js (which owns `state` and calls
// save()): recordSkillUnlocks there and adopt()'s migration both call
// writeSkills, so there is exactly one code path that adds a skill. Pure over
// the state it is handed; its only import is skills.js (zero-import), so the
// edge is cycle-free.
import { SKILL_IDS, grandfatheredTrialSkills, writtenSkills } from './skills.js';
import { grantCatSkills } from './catstats/save.js';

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
