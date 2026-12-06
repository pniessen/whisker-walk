// Special roles a cat has EARNED, kept per cat (docs/superpowers/specs/2026-12-06-role-quests-design.md, section 6).
//
//   state.catRoles        { <catId>: CatRoles }   a cat with nothing has no entry
//   sleepingCats[].roles  the same record, on a made cat while she has no slot (src/catmerge.js)
//   CatRoles = { held, on, quest, deeds }
//     held   the special roles she has earned: PICK_ROLES ids, no repeats, in PICK_ROLES order
//     on     the role she wears now (one of `held`), or null: she wears her rank
//     quest  her one open quest: a PICK_ROLES id she does not hold, or null
//     deeds  deeds done per unfinished quest: role id -> 1..7 (bit 0 deed 1, bit 1 deed 2, bit 2 deed 3)
//
// NOT `clanRoles` (the colony strays' medicine cat and deputy, progression.js) and NOT `customCats[].catRole` (a made cat's
// birth walks, name stem, legacy pick and seen card, catrole.js). Gates (rank, deputy, the Long Dry) decide what is OFFERED,
// never what is kept: nothing here checks one.
//
// THE FOLD: a made cat's walk-count `catRole.pick` is moved into held/on on every load and merge (it is pure, total and
// idempotent), and the pick is set to null. A leader picked by walk count stays a leader.
//
// A leaf (it imports catrole.js, a leaf too): no DOM, no THREE, no word in a string literal.
import { PICK_ROLES as ROLES, sanitizeCatRole, isDefaultRole } from './catrole.js';
/** @typedef {import('./types/save.js').CatRoles} CatRoles */
/** @typedef {import('./types/save.js').CustomCat} CustomCat */
/** @typedef {import('./types/save.js').State} State */

/** @type {readonly string[]} */
const PICK_ROLES = ROLES;
const isObj = (/** @type {unknown} */ v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isRole = (/** @type {unknown} */ v) => typeof v === 'string' && PICK_ROLES.includes(v);

/** @type {Readonly<CatRoles>} */
export const DEFAULT_ROLES = Object.freeze({ held: [], on: null, quest: null, deeds: {} });

/** @param {CatRoles} r @returns {boolean} */
export const isDefaultRoles = (r) => r.held.length === 0 && r.on === null && r.quest === null && Object.keys(r.deeds).length === 0;

// Any input -> a whole, trusted record. Total: junk gives the default.
/** @param {unknown} v @returns {CatRoles} */
export function cleanRoles(v) {
  if (!isObj(v)) return DEFAULT_ROLES;
  const o = /** @type {Record<string, unknown>} */ (v);
  const heldIn = Array.isArray(o.held) ? o.held : [];
  const held = PICK_ROLES.filter((id) => heldIn.includes(id));
  const on = typeof o.on === 'string' && held.includes(o.on) ? o.on : null;
  const quest = isRole(o.quest) && !held.includes(/** @type {string} */ (o.quest)) ? /** @type {string} */ (o.quest) : null;
  /** @type {Record<string, number>} */
  const deeds = {};
  const d = isObj(o.deeds) ? /** @type {Record<string, unknown>} */ (o.deeds) : {};
  for (const id of PICK_ROLES) {
    const n = Object.hasOwn(d, id) ? d[id] : 0;
    if (!held.includes(id) && typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 7) deeds[id] = n;
  }
  const out = { held, on, quest, deeds };
  return isDefaultRoles(out) ? DEFAULT_ROLES : out;
}

// A legacy walk-count pick folded in: held gains it, `on` becomes it when she had no entry before, quest and deeds forget it.
/** @param {CatRoles} r @param {string | null} pick @returns {CatRoles} */
function foldPick(r, pick) {
  if (!pick) return r;
  const deeds = { ...r.deeds }; delete deeds[pick];
  return cleanRoles({ held: [...r.held, pick], on: isDefaultRoles(r) ? pick : r.on, quest: r.quest === pick ? null : r.quest, deeds });
}

// `catRole` with its pick emptied (and gone entirely when it is then the default).
/** @param {CustomCat} cat @returns {CustomCat} */
function withoutPick(cat) {
  const { catRole, ...rest } = cat;
  const cur = sanitizeCatRole(catRole);
  const next = { ...cur, pick: null };
  return isDefaultRole(next) ? rest : { ...rest, catRole: next };
}

// The sanitizer for the save's `catRoles` and the fold of legacy picks. Kept only for a cat that exists (a preset in the
// catalogue, or a made cat in the save); the first 64 keys are read. Returns the made cats with their picks emptied too.
/** @param {unknown} raw @param {CustomCat[]} customCats @param {(id: string) => boolean} isPreset @returns {{ customCats: CustomCat[], catRoles: Record<string, CatRoles> }} */
export function foldCatRoles(raw, customCats, isPreset) {
  /** @type {Record<string, CatRoles>} */
  const catRoles = {};
  const all = isObj(raw) ? /** @type {Record<string, unknown>} */ (raw) : {};
  for (const id of Object.keys(all).slice(0, 64)) {
    const r = cleanRoles(all[id]);
    if (r !== DEFAULT_ROLES && (isPreset(id) || customCats.some((c) => c.id === id))) catRoles[id] = r;
  }
  const out = customCats.map((cat) => {
    const pick = sanitizeCatRole(cat.catRole).pick;
    if (!pick) return cat;
    const r = foldPick(catRoles[cat.id] ?? DEFAULT_ROLES, pick);
    if (r !== DEFAULT_ROLES) catRoles[cat.id] = r;
    return withoutPick(cat);
  });
  return { customCats: out, catRoles };
}

// A sleeping cat with her roles on her (cleaned, her legacy pick folded in; absent when default).
/** @param {CustomCat} cat @param {unknown} roles @returns {CustomCat} */
export function withRoles(cat, roles) {
  const pick = sanitizeCatRole(cat.catRole).pick;
  const r = foldPick(cleanRoles(roles ?? cat.roles), pick);
  const { roles: _old, ...rest } = pick ? withoutPick(cat) : cat;
  return r === DEFAULT_ROLES ? rest : { ...rest, roles: r };
}

// ---- reading ------------------------------------------------------------------

/** A cat's record (the default when she has none). @param {{ catRoles?: unknown } | null | undefined} state @param {string} id @returns {CatRoles} */
export function rolesOf(state, id) {
  const all = state?.catRoles;
  return isObj(all) && Object.hasOwn(/** @type {object} */ (all), id) ? cleanRoles(/** @type {Record<string, unknown>} */ (all)[id]) : DEFAULT_ROLES;
}
/** @param {{ catRoles?: unknown } | null | undefined} state @param {string} id @returns {readonly string[]} */
export const heldRoles = (state, id) => rolesOf(state, id).held;
/** The role she wears now, or null (her rank). @param {{ catRoles?: unknown } | null | undefined} state @param {string} id @returns {string | null} */
export const roleOn = (state, id) => rolesOf(state, id).on;
/** @param {{ catRoles?: unknown } | null | undefined} state @param {string} id @returns {string | null} */
export const openQuest = (state, id) => rolesOf(state, id).quest;
/** Deeds done on a role's quest, as bits 0..7. @param {{ catRoles?: unknown } | null | undefined} state @param {string} id @param {string} role @returns {number} */
export const deedsDone = (state, id, role) => rolesOf(state, id).deeds[role] ?? 0;
/** The open quest has all three deeds done, so its ceremony waits. @param {{ catRoles?: unknown } | null | undefined} state @param {string} id @returns {boolean} */
export function ceremonyWaits(state, id) {
  const r = rolesOf(state, id);
  return r.quest !== null && (r.deeds[r.quest] ?? 0) === 7;
}

// ---- writing (the caller saves) ------------------------------------------------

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
  if (!isRole(role)) return false;
  const cur = rolesOf(state, id);
  const deeds = { ...cur.deeds }; delete deeds[role];
  const next = cleanRoles({ held: [...cur.held, role], on: role, quest: cur.quest === role ? null : cur.quest, deeds });
  if (JSON.stringify(next) === JSON.stringify(cur)) return false;
  put(state, id, next);
  return true;
}

// The card's one call: `role` null puts her back to her rank, a held role switches to it, an OFFERED one is earned (walk-count
// picks, for now). True when it changed; a role that is neither held nor offered changes nothing.
/** @param {State} state @param {string} id @param {unknown} role @param {readonly string[]} offered @returns {boolean} */
export function chooseRole(state, id, role, offered) {
  if (role === null) return setRoleOn(state, id, null);
  if (!isRole(role)) return false;
  return rolesOf(state, id).held.includes(/** @type {string} */ (role)) ? setRoleOn(state, id, /** @type {string} */ (role)) : offered.includes(/** @type {string} */ (role)) && earnRole(state, id, /** @type {string} */ (role));
}
