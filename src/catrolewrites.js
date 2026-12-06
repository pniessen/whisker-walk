// Writing a cat's earned roles (src/catroles.js has the shape and the readers). Lazy: only the My role card and the role quests
// write, so none of it is start-up. Each takes the save's state and says whether it changed; the caller saves (the card goes
// through progression.savePlaceStory(apply), which saves when apply says true).
import { PICK_ROLES } from './catrole.js';
import { cleanRoles, rolesOf, DEFAULT_ROLES } from './catroles.js';
/** @typedef {import('./types/save.js').CatRoles} CatRoles */
/** @typedef {import('./types/save.js').State} State */

/** @type {readonly string[]} */
const ROLES = PICK_ROLES;
const isRole = (/** @type {unknown} */ v) => typeof v === 'string' && ROLES.includes(v);

/** @param {State} state @param {string} id @param {CatRoles} next @returns {void} */
function put(state, id, next) {
  const { [id]: _gone, ...rest } = state.catRoles;
  state.catRoles = next === DEFAULT_ROLES ? rest : { ...rest, [id]: next };
}

// Wear a role she holds, or null for her rank. True when it changed.
/** @param {State} state @param {string} id @param {string | null} on @returns {boolean} */
export function setRoleOn(state, id, on) {
  const cur = rolesOf(state, id);
  if (on !== null && !cur.held.includes(on)) return false;
  if (cur.on === on) return false;
  put(state, id, cleanRoles({ ...cur, on }));
  return true;
}

// She earns a role: it is held, worn at once, and its quest is over. True when it changed.
/** @param {State} state @param {string} id @param {string} role @returns {boolean} */
export function earnRole(state, id, role) {
  const cur = rolesOf(state, id);
  const deeds = { ...cur.deeds }; delete deeds[role];
  const next = cleanRoles({ held: [...cur.held, role], on: role, quest: cur.quest === role ? null : cur.quest, deeds });
  if (!isRole(role) || JSON.stringify(next) === JSON.stringify(cur)) return false;
  put(state, id, next);
  return true;
}

// The card's one call: `role` null puts her back to her rank, a held role switches to it, an OFFERED one is earned (walk-count
// picks, for now). True when it changed; a role that is neither held nor offered changes nothing.
/** @param {State} state @param {string} id @param {unknown} role @param {readonly string[]} offered @returns {boolean} */
export function chooseRole(state, id, role, offered) {
  if (role === null) return setRoleOn(state, id, null);
  const r = /** @type {string} */ (role);
  return isRole(r) && (rolesOf(state, id).held.includes(r) ? setRoleOn(state, id, r) : offered.includes(r) && earnRole(state, id, r));
}

// She starts a role's quest: her one open quest (a role she does not hold). Deeds she did on it before stay. True when it changed.
/** @param {State} state @param {string} id @param {string} role @returns {boolean} */
export function startQuest(state, id, role) {
  const cur = rolesOf(state, id);
  if (!isRole(role) || cur.held.includes(role) || cur.quest === role) return false;
  put(state, id, cleanRoles({ ...cur, quest: role }));
  return true;
}

// A deed of her quest is done (bit 0, 1 or 2 of the role's deeds). Never undone. True when the bit is new.
/** @param {State} state @param {string} id @param {string} role @param {number} bit @returns {boolean} */
export function setDeed(state, id, role, bit) {
  const cur = rolesOf(state, id);
  if (!isRole(role) || cur.held.includes(role) || !Number.isInteger(bit) || bit < 0 || bit > 2) return false;
  const was = cur.deeds[role] ?? 0;
  if (was & (1 << bit)) return false;
  put(state, id, cleanRoles({ ...cur, deeds: { ...cur.deeds, [role]: was | (1 << bit) } }));
  return true;
}
