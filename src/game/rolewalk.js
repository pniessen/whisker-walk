// What her made cat's role adds to a walk (milestone 2 of "choose your cat's role"): one extra
// row in the goals box, and one line a clan cat says to her when she greets it. Both read the
// lines in rolelines.js (the everyday words, with the family's overrides), both use only what
// the game already counts, and neither is a punishment: nothing is lost if she never does
// them. A lazy module, loaded by walk.js only for a made cat whose role has lines (not the
// warrior, who hears and does what the game always had).
import { roleSay, roleGoalLine } from '../rolelines.js';
import { ROLE_GOAL, SAY_ROLES } from '../catrole.js';
import { seedFromCode } from '../rng.js';

export const hasRoleWalk = (/** @type {unknown} */ role) => typeof role === 'string' && SAY_ROLES.includes(/** @type {any} */ (role));

// Whether this area can finish what the role's goal counts (the same test goals.js's goalFits
// makes for the walk's own goals), so a place with nothing to find simply offers no row.
function areaCan(/** @type {{ type: string, target: number }} */ want, /** @type {{ goalTypes?: unknown, collectibles?: unknown[], scenics?: unknown[] } | null | undefined} */ areaData) {
  if (!areaData) return true;
  if (Array.isArray(areaData.goalTypes) && !areaData.goalTypes.includes(want.type)) return false;
  if (want.type === 'collectible') return (areaData.collectibles?.length ?? 0) >= want.target;
  if (want.type === 'scenic') return (areaData.scenics?.length ?? 0) >= want.target;
  return true;
}

// The goals-box row for a role, or null (a warrior, an area that cannot finish it).
/** @param {string} role @param {Parameters<typeof areaCan>[1]} areaData */
export function roleGoalFor(role, areaData) {
  if (!hasRoleWalk(role) || !Object.hasOwn(ROLE_GOAL, role)) return null;
  const want = ROLE_GOAL[/** @type {keyof typeof ROLE_GOAL} */ (role)];
  const text = roleGoalLine(role);
  if (!text || !areaCan(want, areaData)) return null;
  return { id: `role-${role}`, text, type: want.type, target: want.target, progress: 0, done: false, role: true };
}

// Puts the row on the walk's goals (goals.js `bonus`). true when there is one.
/** @param {{ bonus?: unknown, goals?: unknown } | null | undefined} goals @param {string} role @param {Parameters<typeof areaCan>[1]} areaData */
export function attachRoleGoal(goals, role, areaData) {
  if (!goals || goals.bonus) return false;
  const g = roleGoalFor(role, areaData);
  if (!g) return false;
  goals.bonus = g;
  return true;
}

// The line a clan cat says to her when she greets it, by a draw seeded from that cat's own id
// (no new random stream: nothing is drawn from the walk's). null for a role with no lines.
export function clanCatSays(/** @type {string} */ role, /** @type {unknown} */ catId, /** @type {string} */ catName) {
  const line = roleSay(role, seedFromCode(`${typeof catId === 'string' ? catId : ''}|say`));
  return line ? `${catName}: ${line}` : null;
}
