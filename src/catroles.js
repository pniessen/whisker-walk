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
// A leaf (it imports catrole.js, a leaf too): no DOM, no THREE, no word in a string literal. The writers (wear, earn, choose) are
// in catrolewrites.js, a lazy module, so start-up carries only what a load and a merge need.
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

// The sanitizer for the save's `catRoles` and the fold of legacy picks. Kept only for a cat that exists (a preset in the
// catalogue, or a made cat in the save); the first 64 keys are read. A made cat's legacy pick is folded in: held gains it, `on`
// becomes it when she had no entry before, quest and deeds forget it, and her catRole.pick is emptied (the catRole is gone
// entirely when that leaves the default).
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
    const { catRole, ...rest } = cat;
    const cur = sanitizeCatRole(catRole);
    const pick = cur.pick;
    if (!pick) return cat;
    const r = catRoles[cat.id] ?? DEFAULT_ROLES;
    const deeds = { ...r.deeds }; delete deeds[pick];
    catRoles[cat.id] = cleanRoles({ held: [...r.held, pick], on: r === DEFAULT_ROLES ? pick : r.on, quest: r.quest === pick ? null : r.quest, deeds });
    const next = { ...cur, pick: null };
    return isDefaultRole(next) ? rest : { ...rest, catRole: next };
  });
  return { customCats: out, catRoles };
}

// A sleeping cat with her roles on her (cleaned, her legacy pick folded in; absent when default).
/** @param {CustomCat} cat @param {unknown} roles @returns {CustomCat} */
export function withRoles(cat, roles) {
  const { roles: _old, ...bare } = cat;
  const { customCats: [one], catRoles } = foldCatRoles({ [cat.id]: roles ?? _old }, [bare], () => false);
  return catRoles[cat.id] ? { ...one, roles: catRoles[cat.id] } : one;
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
