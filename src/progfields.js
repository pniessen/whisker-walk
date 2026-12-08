/** @typedef {import('./types/save.js').Untrusted} Untrusted */
/** @typedef {import('./types/save.js').State} State */
/** @typedef {import('./types/save.js').Equipped} Equipped */
/** @typedef {import('./types/save.js').TutorialFirst} TutorialFirst */
/** @typedef {import('./types/save.js').CustomCat} CustomCat */
/** @typedef {import('./types/save.js').CatLook} CatLook */
/** @typedef {import('./types/save.js').Friend} Friend */
/** @typedef {import('./types/save.js').Streak} Streak */
/** @typedef {import('./types/save.js').Race} Race */
/** @typedef {import('./types/save.js').MoonState} MoonState */
/** @typedef {import('./types/save.js').ReefState} ReefState */
/** @typedef {import('./types/save.js').CrystalState} CrystalState */
/** @typedef {import('./types/save.js').SnowvilleState} SnowvilleState */
/** @typedef {import('./types/save.js').TreehouseState} TreehouseState */
/** @typedef {import('./types/save.js').JungleState} JungleState */
/** @typedef {import('./types/save.js').DenState} DenState */
/** @typedef {import('./types/save.js').Gift} Gift */
/** @typedef {import('./types/save.js').ClanName} ClanName */
/** @typedef {import('./types/save.js').ClanPick} ClanPick */
/** @typedef {import('./types/save.js').ClanRoles} ClanRoles */
/** @typedef {import('./types/save.js').Tutorial} Tutorial */
/** @typedef {import('./types/save.js').TutorialFacts} TutorialFacts */
/** @typedef {import('./types/save.js').Rank} Rank */
/** @typedef {import('./types/save.js').RankInfo} RankInfo */
/** @typedef {import('./types/save.js').SavePreview} SavePreview */
/** @typedef {import('./types/save.js').LoadedState} LoadedState */
/** @typedef {import('./types/save.js').SaveBackup} SaveBackup */
/** @typedef {import('./types/save.js').BackupInfo} BackupInfo */
/** @typedef {import('./types/save.js').SaveStorage} SaveStorage */
/** @typedef {import('./types/save.js').WalkOpts} WalkOpts */
/** @typedef {import('./types/save.js').CustomCatInput} CustomCatInput */
/** @typedef {import('./types/save.js').RedeemReward} RedeemReward */
/** @typedef {import('./types/save.js').RedeemResult} RedeemResult */
/** @typedef {import('./types/save.js').VisitResult} VisitResult */
/** @typedef {import('./types/save.js').FriendLevel} FriendLevel */
/** @typedef {import('./types/save.js').HolidayFindResult} HolidayFindResult */
/** @typedef {import('./types/save.js').FairWinResult} FairWinResult */
/** @typedef {import('./types/save.js').ColonyFeedResult} ColonyFeedResult */
/** @typedef {import('./types/save.js').ColonyShown} ColonyShown */
/** @typedef {import('./types/save.js').Colony} Colony */
/** @typedef {import('./types/save.js').Mark} Mark */
/** @typedef {import('./types/save.js').Scar} Scar */
/** @typedef {import('./types/save.js').FedCat} FedCat */
/** @typedef {import('./types/save.js').ColonyLink} ColonyLink */
/** @typedef {import('./types/save.js').ScarSite} ScarSite */
/** @typedef {import('./types/save.js').RenderedScar} RenderedScar */
import { isPlainObject } from './plainobject.js';
import { withRank } from './catranks.js'; import { withRoles } from './catroles.js';
import { sanitizeCustomCats } from './customcats.js';
import { sanitizeRecord, isBlank } from './catstats/save.js';
import { isGrudgeName } from './enemies.js';
import { FIGHT_MOVE_IDS, earnedMoves } from './fightmoves.js';
import { sanitizeScarList } from './scars.js';
import { JOURNAL_TYPES, GOLD_ID_PATTERN, YMD_PATTERN, GOLD_MAX_COUNT, STREAK_COUNT_MAX, RACE_MS_MAX, DEN_OWNED_MAX, DEN_ITEM_IDS, DEN_SPOT_IDS, KNOWN_SKILL_IDS, FEAT_TYPES, FEAT_COUNT_MAX, GIFTS_MAX, GRUDGES_MAX, CATALOG, KNOWN_AREA_IDS } from './progcatalogue.js';

// Cloud-loaded (or otherwise externally supplied) journal counts are
// untrusted: each key must be one of the fixed JOURNAL_TYPES and each value
// a finite non-negative integer, or the whole entry is dropped rather than
// coerced/defaulted — an unknown critter type or a garbage count simply
// never makes it into state.journal.
/** @param {Untrusted} v @returns {Record<string, number>} */
export function sanitizeJournal(v) {
  if (!isPlainObject(v)) return {};
  /** @type {Record<string, number>} */ const out = {};
  for (const type of JOURNAL_TYPES) {
    if (!Object.prototype.hasOwnProperty.call(v, type)) continue;
    const n = asFiniteNonNegInt(v[type], undefined);
    if (n !== undefined) out[type] = n;
  }
  return out;
}

// Golden-mouse ids: string + GOLD_ID_PATTERN shape check (see the comment on
// GOLD_ID_PATTERN above for why this replaces a KNOWN_GOLD import), plus
// dedupe — a hostile or corrupted payload could otherwise list the same id
// twice.
/** @param {Untrusted} v @returns {string[]} */
export function sanitizeGolden(v) {
  if (!Array.isArray(v)) return [];
  const out = [];
  const seen = new Set();
  for (const id of v) {
    if (out.length >= GOLD_MAX_COUNT) break;
    if (typeof id === 'string' && GOLD_ID_PATTERN.test(id) && !seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

/** @param {Untrusted} v @returns {Streak} */
export function sanitizeStreak(v) {
  const last = typeof v?.last === 'string' && YMD_PATTERN.test(v.last) ? v.last : null;
  const count = Math.min(STREAK_COUNT_MAX, asFiniteNonNegInt(v?.count, 0));
  return { last, count };
}

/** @param {Untrusted} v @returns {{ stage: number }} */
export function sanitizeKitten(v) {
  const stage = asFiniteNonNegInt(v?.stage, 0);
  return { stage: Math.min(3, stage) };
}

// Cloud-loaded (or otherwise externally supplied) race field: same untrusted
// threat model as sanitizeStreak. date must be a plain YMD string, area must
// be one of CATALOG.areas' own known ids (a fresh Set here rather than
// reusing sanitizeState's local knownAreas — this function also runs
// standalone from tests), and bestMs must be a finite, POSITIVE (a 0 or
// negative "best time" is meaningless) number no larger than RACE_MS_MAX. A
// bad value in any one field resets just that field to null rather than
// discarding the whole race record — mirrors sanitizeFriends' per-field
// approach, not sanitizeStreak's all-or-nothing one, because date/area/bestMs
// aren't load-bearing on each other the way streak's last+count are.
/** @param {Untrusted} v @returns {Race} */
export function sanitizeRace(v) {
  const date = typeof v?.date === 'string' && YMD_PATTERN.test(v.date) ? v.date : null;
  const knownAreas = new Set(Object.keys(CATALOG.areas));
  const area = typeof v?.area === 'string' && knownAreas.has(v.area) ? v.area : null;
  const bestMs = typeof v?.bestMs === 'number' && Number.isFinite(v.bestMs) && v.bestMs > 0 && v.bestMs <= RACE_MS_MAX
    ? v.bestMs : null;
  return { date, area, bestMs };
}

// The Moon's save key: every number clamped (a step over 9, a cell or scope bit that does not exist, a jump over
// 2000 cm are cut back), the jump record kept for at most six cats whose ids look like a cat's.
// The Relay Station's bits: 0-2 three relay parts, 3 the station awake (implies the parts), 4 the far station answered (implies all).
/** @param {number} b @returns {number} */
export const moonRelay = (b) => (b & 16 ? 31 : b & 8 ? 15 : b & 7);
/** @param {Untrusted} v @returns {MoonState} */
export function sanitizeMoon(v) {
  const n = (/** @type {unknown} */ x, /** @type {number} */ hi) => Math.min(hi, asFiniteNonNegInt(x, 0));
  /** @type {Record<string, number>} */ const jump = {};
  if (isPlainObject(v?.jump)) {
    for (const [id, cm] of Object.entries(v.jump)) {
      if (Object.keys(jump).length < 6 && /^[a-z][a-z0-9]{1,15}$/.test(id)) jump[id] = n(cm, 2000);
    }
  }
  return { step: n(v?.step, 9), cells: n(v?.cells, 7), stamp: [0, 1, 2].includes(v?.stamp) ? v.stamp : -1, scope: n(v?.scope, 31), jump, relay: moonRelay(n(v?.relay, 31)) };
}

// The Reef's save key: step capped at 7, shells at 3 bits, album at 12 bits. The shells are never fewer than the step implies (steps 2, 3
// and 4 each delivered a shell), so a save cannot hold a later step with an earlier shell missing.
export const REEF_SHELLS_AT = [0, 0, 1, 3, 7, 7, 7, 7];
export const CRYSTAL_SPARKS_AT = [0, 0, 1, 3, 7, 7, 7, 7];
/** @param {number} b @returns {number} */
export const crystalDeep = (b) => (b & 8 ? 15 : b & 4 ? 7 : b & 2 ? 3 : b & 1);
/** @param {Untrusted} v @returns {CrystalState} */
export function sanitizeCrystal(v) {
  const n = (/** @type {unknown} */ x, /** @type {number} */ hi) => Math.min(hi, asFiniteNonNegInt(x, 0));
  const step = n(v?.step, 7);
  // forge: bits 0-2 the three ingredients, bit 3 the circlet made (implies all three); songs: bits 0-2 the three tunes learned.
  // deep (second story): bits 0 wall open, 1 prisms set, 2 Tink found, 3 Tink home and the charm given; each bit implies the ones before it. chimes: the 12-bit charm album.
  return { step, sparks: n(v?.sparks, 7) | CRYSTAL_SPARKS_AT[step], album: n(v?.album, 4095), forge: reefLab(n(v?.forge, 15)), songs: n(v?.songs, 7), deep: crystalDeep(n(v?.deep, 15)), chimes: n(v?.chimes, 4095) };
}
export const SNOWVILLE_CANDLES_AT = [0, 0, 1, 3, 7, 7, 7, 7]; // the candles each step implies (src/world/snowvillemission.js pins the same table)
/** @param {Untrusted} v @returns {SnowvilleState} */
export function sanitizeSnowville(v) {
  const n = (/** @type {unknown} */ x, /** @type {number} */ hi) => Math.min(hi, asFiniteNonNegInt(x, 0));
  const step = n(v?.step, 7);
  return { step, candles: n(v?.candles, 7) | SNOWVILLE_CANDLES_AT[step], album: n(v?.album, 4095) };
}
export const TREEHOUSE_LETTERS_AT = [0, 0, 1, 3, 7, 7, 7, 7]; // the letters each step implies (src/world/treehousemission.js pins the same table)
/** @param {Untrusted} v @returns {TreehouseState} */
export function sanitizeTreehouse(v) {
  const n = (/** @type {unknown} */ x, /** @type {number} */ hi) => Math.min(hi, asFiniteNonNegInt(x, 0));
  const step = n(v?.step, 7);
  return { step, letters: n(v?.letters, 7) | TREEHOUSE_LETTERS_AT[step], album: n(v?.album, 4095) };
}
export const JUNGLE_FRUIT_AT = [0, 0, 1, 3, 7, 7, 7, 7]; // the fruit each step implies (src/world/junglemission.js pins the same table)
/** @param {Untrusted} v @returns {JungleState} */
export function sanitizeJungle(v) {
  const n = (/** @type {unknown} */ x, /** @type {number} */ hi) => Math.min(hi, asFiniteNonNegInt(x, 0));
  const step = n(v?.step, 7);
  return { step, fruit: n(v?.fruit, 7) | JUNGLE_FRUIT_AT[step], album: n(v?.album, 4095) };
}
/** @param {Untrusted} v @returns {ReefState} */
export function sanitizeReef(v) {
  const n = (/** @type {unknown} */ x, /** @type {number} */ hi) => Math.min(hi, asFiniteNonNegInt(x, 0));
  const step = n(v?.step, 7);
  return { step, shells: n(v?.shells, 7) | REEF_SHELLS_AT[step], album: n(v?.album, 4095), lab: reefLab(n(v?.lab, 15)), wreck: reefWreck(n(v?.wreck, 31)) };
}
// The Reef's wings (R10 seams): lab = bits 0-2 the three fuses, bit 3 the dome show seen (which implies all three fuses); wreck = bit 0 the torn
// map, bits 1-3 the clues in order, bit 4 the Captain's Chest (any set bit fills every bit below it). Also used by the merge after the OR.
/** @param {number} b @returns {number} */
export const reefLab = (b) => (b & 8 ? 15 : b & 7);
/** @param {number} b @returns {number} */
export const reefWreck = (b) => (b ? (1 << (32 - Math.clz32(b))) - 1 : 0);

// Cloud-loaded (or otherwise externally supplied) den field: same untrusted
// threat model as every other field in sanitizeState. owned is filtered to
// DEN_ITEMS' own keys, deduped, and capped at DEN_OWNED_MAX (mirrors
// sanitizeGolden's dedupe-while-capping walk). placed is a plain object whose
// keys must be a known DEN_SPOTS id AND whose value must be a known DEN_ITEMS
// id that also survived into the sanitized owned list above — an item placed
// in a spot but not actually owned (e.g. a payload edited after the fact, or
// an id that got dropped from owned by the cap) is dropped rather than kept,
// same "don't trust it just because it parses" rule as the rest of this file.
/** @param {Untrusted} v @returns {DenState} */
export function sanitizeDen(v) {
  const ownedRaw = asStringArray(v?.owned).filter((id) => DEN_ITEM_IDS.has(id));
  const owned = [];
  const seen = new Set();
  for (const id of ownedRaw) {
    if (owned.length >= DEN_OWNED_MAX) break;
    if (!seen.has(id)) {
      seen.add(id);
      owned.push(id);
    }
  }
  /** @type {Record<string, string>} */ const placed = {};
  if (isPlainObject(v?.placed)) {
    for (const [spotId, itemId] of Object.entries(v.placed)) {
      if (!DEN_SPOT_IDS.has(spotId)) continue;
      if (typeof itemId !== 'string' || !DEN_ITEM_IDS.has(itemId) || !owned.includes(itemId)) continue;
      placed[spotId] = itemId;
    }
  }
  return { owned, placed };
}

// v18: unlocked ability ids. Same untrusted threat model as every other
// field here, and the Skills tab renders these ids' catalog entries, so an
// unknown id must never survive: strings only, must be a real catalog id
// (KNOWN_SKILL_IDS, computed from skills.js), deduped, and capped at the
// catalog length — there is no legitimate save holding more unlocked skills
// than there are skills. The dedupe+known-id filter already bounds the
// result, but the explicit cap is kept so the bound stays true if the
// filter is ever loosened.
/** @param {Untrusted} v @returns {string[]} */
export function sanitizeSkills(v) {
  if (!Array.isArray(v)) return [];
  const out = [];
  const seen = new Set();
  for (const id of v) {
    if (out.length >= KNOWN_SKILL_IDS.size) break;
    if (typeof id === 'string' && KNOWN_SKILL_IDS.has(id) && !seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

// v18: lifetime per-discovery-type tallies. Structurally identical to
// sanitizeJournal above — iterate the KNOWN key vocabulary and pull each
// key out of the payload with a hasOwnProperty check, rather than iterating
// the payload's own keys. That shape is what makes a '__proto__' (or
// 'constructor', or 'toString') key in a hostile payload inert: it is never
// visited, never assigned, and the output object only ever gains AWARDS
// keys. Values go through the same finite-non-negative-integer coercion as
// journal counts and are clamped at FEAT_COUNT_MAX.
/** @param {Untrusted} v @returns {Record<string, number>} */
export function sanitizeFeats(v) {
  if (!isPlainObject(v)) return {};
  /** @type {Record<string, number>} */ const out = {};
  for (const type of FEAT_TYPES) {
    if (!Object.prototype.hasOwnProperty.call(v, type)) continue;
    const n = asFiniteNonNegInt(v[type], undefined);
    if (n !== undefined) out[type] = Math.min(FEAT_COUNT_MAX, n);
  }
  return out;
}

// v18 Task 3.2: gifts stashed at scenic spots. Same untrusted threat model
// as every other field here — this one is rendered into the world (a prop at
// the spot) AND interpolated into a toast, so a hostile payload gets no
// latitude at all:
//
//   * the entry must be a plain object (not an array, not a string);
//   * `area` must be a real walk-area catalog id, which is what makes an
//     unknown/renamed/'__proto__' area id inert rather than something
//     gifts.js has to defend against later;
//   * `spot` must be a bounded string. It is NOT validated against the
//     area's scenic ids here on purpose: progression.js does not (and must
//     not) import the world builders — those need a DOM canvas. Resolution
//     happens at walk start in gifts.js, where the live `scenics` array is
//     in hand and an unknown id is simply skipped.
//   * duplicates on (area, spot) collapse — one gift per spot, so the list
//     cannot be inflated by repeating one entry;
//   * the whole list is capped at GIFTS_MAX.
//
// Iterating the payload's own entries is safe here (unlike sanitizeFeats,
// which iterates a known key vocabulary) because nothing from the payload is
// ever used as a KEY: the output is a fresh array of fresh objects with two
// literal fields, so a '__proto__' area or spot value can only ever be
// dropped by the area check or stored inertly as a string that matches no
// scenic id.
/** @param {Untrusted} v @returns {Gift[]} */
export function sanitizeGifts(v) {
  if (!Array.isArray(v)) return [];
  const out = [];
  const seen = new Set();
  for (const g of v) {
    if (out.length >= GIFTS_MAX) break;
    if (!isPlainObject(g)) continue;
    const { area, spot } = g;
    if (typeof area !== 'string' || !KNOWN_AREA_IDS.has(area)) continue;
    if (typeof spot !== 'string' || spot.length === 0 || spot.length > 40) continue;
    const key = `${area}/${spot}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ area, spot });
  }
  return out;
}

// v20 Ruffled Fur: the names this save is cross with. Structurally identical
// to sanitizeGolden above — an array of validated strings, deduped while
// capping — because that is the pattern that fits: validate each ENTRY,
// never trust a payload key.
//
// The shape rule is enemies.isGrudgeName (a non-empty string of at most 24
// characters), imported rather than restated so it cannot drift from
// sanitizeFriends' identical key rule; the two tables are keyed on the same
// thing and a name that could live in one but not the other would be a cat
// that can be your friend but never cross with you.
//
// Iterating the payload's own entries is safe here for exactly the reason
// sanitizeGifts records: nothing from the payload is ever used as a KEY. The
// output is a fresh array of plain strings, so a '__proto__' entry can only
// ever be stored inertly as a string that matches no stray name — the same
// treatment a '__proto__' spot id gets.
/** @param {Untrusted} v @returns {string[]} */
export function sanitizeGrudges(v) {
  if (!Array.isArray(v)) return [];
  const out = [];
  const seen = new Set();
  for (const name of v) {
    if (out.length >= GRUDGES_MAX) break;
    if (!isGrudgeName(name) || seen.has(name)) continue;
    seen.add(name);
    out.push(name);
  }
  return out;
}

/** @param {string} ymd @returns {number} */
export function ymdToUTCms(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

// Cloud-loaded (or otherwise externally supplied) friends are untrusted:
// homebase interpolates the name/breed into innerHTML, so every key/value
// is type- and shape-checked here rather than trusted wholesale — a bad
// name/breed is dropped (name) or coerced to a safe default (breed).
// A pet name restored from a save is not trusted to have come through validPetName (net.js). Names typed in are only
// letters, spaces and hyphens, so those pass through unchanged and so does any other harmless legacy name; the
// characters that mean something in HTML are dropped, so a markup string cannot survive a load.
/** @param {unknown} v @returns {string | null} */
export function sanitizePetName(v) {
  if (typeof v !== 'string') return null;
  return v.replace(/[<>&"'`/\\]/g, '').slice(0, 16);
}

/** @param {Untrusted} v @returns {Record<string, Friend>} */
export function sanitizeFriends(v) {
  if (!isPlainObject(v)) return {};
  const knownBreeds = new Set(Object.keys(CATALOG.cats));
  /** @type {Record<string, Friend>} */ const out = {};
  for (const [name, f] of Object.entries(v)) {
    if (typeof name !== 'string' || name.length === 0 || name.length > 24) continue;
    if (!isPlainObject(f)) continue;
    out[name] = {
      breed: typeof f.breed === 'string' && knownBreeds.has(f.breed) ? f.breed : 'tabby',
      greets: asFiniteNonNegInt(f.greets, 0),
      lastWalk: typeof f.lastWalk === 'string' ? f.lastWalk : null,
    };
  }
  return out;
}

export const FIGHTS_WON_MAX = 1e6;

// Moves the sanitiser granted on load (a save from before moves existed, or a
// payload missing some it has earned) wait here, per state object, until
// createProgression queues them for takeNewMoves (R18).
/** @type {WeakMap<object, string[]>} */
export const ADDED_MOVES = new WeakMap();

// fightMoves: known ids only, deduped, in catalogue order, plus every move
// fightsWon has earned (R3: moves are never taken away). Returns the list and
// the earned ones the raw list lacked.
/** @param {Untrusted} raw @param {number} fightsWon @returns {{ moves: string[], added: string[] }} */
export function sanitizeFightMoves(raw, fightsWon) {
  const have = new Set(Array.isArray(raw) ? raw.filter((x) => typeof x === 'string') : []);
  const moves = [];
  const added = [];
  const earned = earnedMoves(fightsWon);
  for (const id of FIGHT_MOVE_IDS) {
    if (have.has(id)) moves.push(id);
    else if (earned.includes(id)) { moves.push(id); added.push(id); }
  }
  return { moves, added };
}

// scars: key -> list. A key survives only for a preset cat (not hagrid) or a
// custom cat that still exists; lists are repaired and empty ones dropped.
/** @param {Untrusted} raw @param {CustomCat[]} customCats @returns {Record<string, Scar[]>} */
export function sanitizeScars(raw, customCats) {
  /** @type {Record<string, Scar[]>} */ const out = {};
  if (!isPlainObject(raw)) return out;
  for (const key of Object.keys(raw)) {
    const ok = (Object.hasOwn(CATALOG.cats, key) && key !== 'hagrid') || customCats.some((c) => c.id === key);
    if (!ok) continue;
    const list = sanitizeScarList(raw[key]);
    if (list.length > 0) out[key] = list;
  }
  return out;
}

// A cloud-loaded (or otherwise externally supplied/corrupted) save is
// untrusted input: version acceptance/migration alone isn't enough — a
// payload can claim version 3 while missing or mistyping any field, which
// would otherwise leave `state` in a shape homebase's render() throws on
// (e.g. missing `equipped`/`friends`), and since it's already persisted by
// the time that happens, every subsequent boot crashes too. Every field is
// therefore individually type-checked here and either kept or defaulted —
// never merged in wholesale.
export const SLEEPING_MAX = 8;
/** @param {Untrusted} v @returns {CustomCat[]} */
export function sanitizeSleepingCats(v) {
  /** @type {CustomCat[]} */ const out = [];
  if (!Array.isArray(v)) return out;
  for (const c of v.slice(0, 32)) {
    if (out.length >= SLEEPING_MAX) break;
    const one = sanitizeCustomCats([c])[0];
    const rec = sanitizeRecord(c?.stats); // a sleeping cat carries her stats record (src/catmerge.js)
    if (one) out.push(withRoles(withRank(isBlank(rec) ? one : { ...one, stats: rec }, c?.rank), c?.roles)); // (and her rank, src/catranks.js)
  }
  return out;
}

// exported so other untrusted-input call sites (e.g. main.js's cloud-preview
// summarize, before Task-1-final-fix-wave a raw pass-through that let a
// hostile cloud payload's non-numeric points/lifetimePoints/bestWalk reach
// homebase's innerHTML) can reuse the exact same coercion instead of
// duplicating (and potentially drifting from) it.
/** @template T @param {unknown} v @param {T} fallback @returns {number | T} */
export function asFiniteNonNeg(v, fallback) {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : fallback;
}
/** @template T @param {unknown} v @param {T} fallback @returns {number | T} */
export function asFiniteNonNegInt(v, fallback) {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : fallback;
}
/** @param {unknown} v @returns {string[]} */
export function asStringArray(v) {
  return Array.isArray(v) && v.every((x) => typeof x === 'string') ? v : [];
}
