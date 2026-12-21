// A made cat's ROLE: the pure rules, the numbers and the save field's cleaner.
// Milestone 1 of "choose your cat's role" (docs spec 2026-11-28, owner's
// changes: roles belong to each made cat, thresholds about half the spec's, no
// elder slowdown, name endings only for names from the game's closed list).
//
// A leaf: it imports the ids (wordids.js) and the word door (wordset.js) and
// nothing else. No DOM, no THREE, no word in a string literal: every role is
// a RANK_KEYS id and everything shown goes through rankWord()/phrase().
//
// WHAT IS STORED, per made cat (a customCats record), is `catRole`:
//   born  the walk total when the cat was made (her own walks start from there)
//   pick  always null once loaded: a walk-count pick is folded into catRoles (catroles.js) by the sanitizer
//   stem  null, or a position in the set's PREFIXES list (the closed pool a
//         name ending is built on; never her own typed name)
//   seen  0..2, the highest earned step whose card was shown (milestone 2)
// A cat at the default ({born:0,pick:null,stem:null,seen:0}) carries no field
// at all, so an old save loads byte-for-byte unchanged.
//
// THE EARNED STEP (kit -> apprentice -> warrior) is the cat's stored rank,
// given by deeds (catranks.js). While the Long Dry is switched off it still
// comes from the walks the cat has had, and the conversion that records it
// uses the same numbers (walkStep).
//
// Nothing here is a punishment or a score: a role is a label, a size and a
// few lines. Nothing takes paws, progress or a cat away.
import { RANK_KEYS, SET_SHAPE } from './wordids.js';
import { rankShown, wordRule, words } from './wordset.js';
import { roleQuestsOn } from './rolequestflag.js';
/** @typedef {import('./types/save.js').CatRole} CatRole */

// ---- the ONE table of numbers (change thresholds here and nowhere else) ------
export const ROLE_RULES = Object.freeze({
  // earned steps: this cat's own walks
  apprenticeAt: 3,
  warriorAt: 10,
  // special picks: walks needed, plus facts about her game (data only; the
  // picker, milestone 2, reads these). homeGroup = a home group picked,
  // adopted = her own colony adopted.
  picks: Object.freeze({
    [RANK_KEYS.medicine]: Object.freeze({ walks: 20 }),
    [RANK_KEYS.queen]: Object.freeze({ walks: 20 }),
    [RANK_KEYS.deputy]: Object.freeze({ walks: 25, homeGroup: true }),
    [RANK_KEYS.elder]: Object.freeze({ walks: 30 }),
    [RANK_KEYS.leader]: Object.freeze({ walks: 30, homeGroup: true, adopted: true }),
  }),
  // body scale on top of the cat's own size (a Maine Coon kit is still the bigger kit)
  scale: Object.freeze({
    // a kit stands as big as the game's own kittens (the job kittens 0.6 to 0.62, Mochi, camp kits and the den's little one 0.5);
    // the apprentice sits between her and a warrior, in the clan camps' own ratio (0.72 / 0.85)
    [RANK_KEYS.kit]: 0.6,
    [RANK_KEYS.apprentice]: 0.85,
  }),
  // no role changes walk speed (the elder slowdown was dropped by the owner)
});

// The order the picker lists the special roles in.
export const PICK_ROLES = Object.freeze([RANK_KEYS.medicine, RANK_KEYS.queen, RANK_KEYS.deputy, RANK_KEYS.elder, RANK_KEYS.leader]);

// ---- ids for the lines and goals (the words live in rolelines.js and the sets) ----
// Three lines each; the warrior has none (a warrior hears today's lines).
export const SAY_COUNT = 3;
export const SAY_ROLES = Object.freeze(Object.values(RANK_KEYS).filter((r) => r !== RANK_KEYS.warrior));
/** @type {(role: string, n: number) => string} */
export const sayId = (role, n) => `role.say.${role}.${n}`;
// A small goal flavour per role; the warrior has none.
export const GOAL_ROLES = SAY_ROLES;
/** @type {(role: string) => string} */
export const goalId = (role) => `role.goal.${role}`;
// What a role's small goal counts: an EXISTING discovery type (goals.js) and how many, so the
// goal needs no new mechanic. Shown as one extra row in the goals box; the three walk goals,
// their draws and the jackpot are untouched.
export const ROLE_GOAL = Object.freeze({
  [RANK_KEYS.kit]: Object.freeze({ type: 'collectible', target: 3 }),
  [RANK_KEYS.apprentice]: Object.freeze({ type: 'scenic', target: 2 }),
  [RANK_KEYS.elder]: Object.freeze({ type: 'friend', target: 2 }),
  [RANK_KEYS.queen]: Object.freeze({ type: 'friend', target: 2 }),
  [RANK_KEYS.medicine]: Object.freeze({ type: 'collectible', target: 3 }),
  [RANK_KEYS.deputy]: Object.freeze({ type: 'scenic', target: 2 }),
  [RANK_KEYS.leader]: Object.freeze({ type: 'friend', target: 3 }),
});
// The earned steps in order (the card's "next step" and the once-only celebrations).
export const STEPS = Object.freeze([RANK_KEYS.kit, RANK_KEYS.apprentice, RANK_KEYS.warrior]);

/** @param {unknown} x @returns {x is Record<string, unknown>} */
const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
/** @type {(o: unknown, k: string) => unknown} */
const own = (o, k) => (isObj(o) && Object.hasOwn(o, k) ? o[k] : undefined);
/** @param {unknown} v @returns {v is keyof typeof ROLE_RULES.picks} */
const isPick = (v) => typeof v === 'string' && Object.hasOwn(ROLE_RULES.picks, v);
const WALK_CAP = 1e9;
/** @type {(v: unknown, max: number) => number} */
const nat = (v, max) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? Math.min(v, max) : 0);
const PREFIX_COUNT = SET_SHAPE.PREFIXES.length;

export const DEFAULT_ROLE = Object.freeze({ born: 0, pick: null, stem: null, seen: 0 });

// Any input -> a whole, trusted catRole. Total: junk gives the default.
/** @param {unknown} v @returns {CatRole} */
export function sanitizeCatRole(v) {
  if (!isObj(v)) return DEFAULT_ROLE;
  const stem = own(v, 'stem');
  const pick = own(v, 'pick');
  return {
    born: nat(own(v, 'born'), WALK_CAP),
    pick: isPick(pick) ? pick : null,
    stem: typeof stem === 'number' && Number.isInteger(stem) && stem >= 0 && stem < PREFIX_COUNT ? stem : null,
    seen: Math.min(2, nat(own(v, 'seen'), 2)),
  };
}

/** @param {CatRole} r @returns {boolean} */
export function isDefaultRole(r) {
  return r.born === 0 && r.pick === null && r.stem === null && r.seen === 0;
}

// The walks of a save: every area's count added up (junk counts as 0).
/** @param {unknown} walks @returns {number} */
export function totalWalks(walks) {
  if (!isObj(walks)) return 0;
  let n = 0;
  for (const k of Object.keys(/** @type {object} */ (walks))) {
    const v = /** @type {Record<string, unknown>} */ (walks)[k];
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) n += Math.floor(v);
  }
  return Math.min(n, WALK_CAP);
}

// This cat's own walks: the save's total less the total when she was made.
/** @param {unknown} total @param {unknown} role @returns {number} */
export function catWalks(total, role) {
  const t = typeof total === 'number' && Number.isFinite(total) && total > 0 ? Math.floor(total) : 0;
  return Math.max(0, t - sanitizeCatRole(role).born);
}

// The step this cat's walks reach: 0 kit, 1 apprentice, 2 warrior. Total over junk (a kit).
/** @param {unknown} walks @returns {number} */
export function walkStep(walks) {
  const n = typeof walks === 'number' && Number.isFinite(walks) ? walks : 0;
  return n >= ROLE_RULES.warriorAt ? 2 : n >= ROLE_RULES.apprenticeAt ? 1 : 0;
}

// The rank id of a step (a stored rank: 1 apprentice, 2 warrior). Anything else is a kit.
/** @param {unknown} step @returns {string} */
export function earnedRank(step) {
  return step === 2 ? RANK_KEYS.warrior : step === 1 ? RANK_KEYS.apprentice : RANK_KEYS.kit;
}

// The step after this cat's walks: { role, toGo } or null once she is a warrior.
/** @param {unknown} walks @returns {{ role: string, toGo: number } | null} */
export function nextStep(walks) {
  const n = typeof walks === 'number' && Number.isFinite(walks) ? Math.max(0, Math.floor(walks)) : 0;
  if (n < ROLE_RULES.apprenticeAt) return { role: RANK_KEYS.apprentice, toGo: ROLE_RULES.apprenticeAt - n };
  if (n < ROLE_RULES.warriorAt) return { role: RANK_KEYS.warrior, toGo: ROLE_RULES.warriorAt - n };
  return null;
}

// The card not yet shown for this cat: her step when it is above `seen`
// (1 apprentice, 2 warrior), or 0. A veteran sees one card for the step she is on.
/** @param {unknown} role @param {unknown} step @returns {number} */
export function stepDue(role, step) {
  const at = /** @type {readonly string[]} */ (STEPS).indexOf(earnedRank(step));
  return at > sanitizeCatRole(role).seen ? at : 0;
}

// Walks still to go for a pick, 0 when the walks are enough (the card says "N more walks").
/** @param {unknown} role @param {unknown} walks @returns {number} */
export function walksToGo(role, walks) {
  const rule = isPick(role) ? ROLE_RULES.picks[role] : null;
  if (!rule) return 0;
  const n = typeof walks === 'number' && Number.isFinite(walks) ? walks : 0;
  return Math.max(0, rule.walks - Math.floor(n));
}

// The special roles she may be offered now: this set shows the role as itself
// (the everyday set folds the deputy and the queen into the ranger), she has
// the walks, and the group facts hold. `facts` = { walks, homeGroup, adopted }.
// With role quests on (rolequestflag.js) NONE of the five is offered by walk count: each is earned by its quest.
// A role she already holds is never gated here (chooseRole, catroles.js, switches a held role without this list).
/** @param {unknown} facts @returns {string[]} */
export function pickableRoles(facts) {
  const f = isObj(facts) ? facts : {};
  if (roleQuestsOn()) return [];
  return PICK_ROLES.filter((id) => {
    const rule = /** @type {{ walks: number, homeGroup?: boolean, adopted?: boolean }} */ (ROLE_RULES.picks[id]);
    return rankShown(id) === id
      && walksToGo(id, f.walks) === 0
      && (!rule.homeGroup || f.homeGroup === true)
      && (!rule.adopted || f.adopted === true);
  });
}

// The role in force: the one she wears (catroles.js `on`) when this set can show it, else the earned step.
// A role the set cannot show is KEPT in the save, so switching sets restores it, and reads as the earned step now.
// A stored role is trusted: thresholds gate the OFFERING, never the keeping.
/** @param {unknown} on @param {number} step @returns {string} */
export function effectiveRole(on, step) {
  if (typeof on === 'string' && /** @type {readonly string[]} */ (PICK_ROLES).includes(on) && rankShown(on) === on) return on;
  return earnedRank(step);
}

// The body scale multiplier for a role (1 for everything but kit and apprentice).
/** @param {unknown} role @returns {number} */
export function roleScale(role) {
  return typeof role === 'string' && Object.hasOwn(ROLE_RULES.scale, role) ? /** @type {Record<string, number>} */ (ROLE_RULES.scale)[role] : 1;
}

// The name she sees on her cat: the stem's name with the role's ending, ONLY
// for a stem from the closed pool, and never in a set whose cats keep their own
// names. Her typed name is never touched (no stem -> `name` unchanged).
/** @param {string} name @param {string} role @param {unknown} stem @returns {string} */
export function shownName(name, role, stem) {
  if (typeof stem !== 'number' || !Number.isInteger(stem) || stem < 0 || wordRule('storedNames')) return name;
  const { PREFIXES, RANK_SUFFIX, WARRIOR_SUFFIXES } = words();
  if (stem >= PREFIXES.length) return name;
  const end = Object.hasOwn(RANK_SUFFIX, role) ? /** @type {Record<string, string>} */ (RANK_SUFFIX)[role] : WARRIOR_SUFFIXES[stem % WARRIOR_SUFFIXES.length];
  const made = PREFIXES[stem] + end;
  // never a published character's name, whichever ending the role puts on it
  return words().DENIED_NAMES.has(made) ? name : made;
}
