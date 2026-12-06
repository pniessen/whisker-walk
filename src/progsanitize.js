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
import { sanitizeCatRanks, withRank } from './catranks.js';
import { sanitizeCustomCats, CUSTOM_IDS, CUSTOM_BASE } from './customcats.js';
import { sanitizeOutfits } from './outfits.js';
import { sanitizeUsage } from './usage.js';
import { sanitizeJobs, freshJobs } from './jobs/jobsave.js';
import { sanitizeCatStats, sanitizeRecord, isBlank, cleanSince, skillsUnion } from './catstats/save.js';
import { cleanPlaceStories, storyWearOwned } from './placestory/save.js';
import { isGrudgeName } from './enemies.js';
import { isClanId, clanTitleOfWord, clanWordOfTitle } from './clanhomes.js';
import { FIGHT_MOVE_IDS, earnedMoves } from './fightmoves.js';
import { sanitizeScarList, sanitizeScarredIntruders } from './scars.js';
import { isPlayerId, emptyColony, sanitizeColony } from './colony.js';
import { isStrayName } from './straynames.js';
import { RANK_KEYS } from './wordset.js';
import { DEFAULT_EDITION, sanitizeEdition, legacyCarry } from './edition.js';
import { prizesWonBy } from './visits.js';
import { fairPrizesWonBy } from './fairprizes.js';
import { sanitizeHolidays, holidayPiecesOwned, sanitizeHolidayFinds } from './foundwear/holidaywear.js';
import { sanitizeEvents, eventWear } from './giftevents.js';
import { emptyMarks, sanitizeMarks } from './marks.js';
import { HINT_IDS, HINT_COUNT_MAX } from './hints.js';
import { IS_FAMILY } from './familyflag.js';
import { keptOffersOnLoad } from './areaoffer.js';
import { SAVE_FORMAT, cleanFormat, cleanChangedAt, carryUnknown } from './saveformat.js';
import { SAVE_VERSION, JOURNAL_TYPES, GOLD_ID_PATTERN, YMD_PATTERN, GOLD_MAX_COUNT, STREAK_COUNT_MAX, VISITS_MAX, RACE_MS_MAX, DEN_OWNED_MAX, DEN_ITEM_IDS, DEN_SPOT_IDS, KNOWN_SKILL_IDS, FEAT_TYPES, FEAT_COUNT_MAX, DUSK_WALKS_MAX, GIFTS_MAX, GRUDGES_MAX, rankFor, RETIRED_CATS, CATALOG, KNOWN_AREA_IDS, HOLIDAY_AREAS, KNOWN_ACCESSORY_IDS, STARTER_ACCESSORIES, isPrizeAccessory } from './progcatalogue.js';

// summarizeSaveForPreview(s) — reduces a save object down to the four fields
// the cloud-sync "Load from cloud" preview card displays (main.js's
// previewLoad, rendered by ui/homebase.js's renderSync). `s` may be a
// hostile/malformed payload smuggled in via the cloud `saves` table (it's
// read back with no server-side shape validation — see docs/supabase-setup.sql's
// load_save) — every numeric field is coerced through asFiniteNonNeg so
// nothing but a plain finite non-negative number ever reaches the preview
// card, and rank is always one of RANKS' own fixed titles. `s` itself may be
// any type (string, null, array) since a hostile payload could replace the
// whole `save` object — optional chaining below means that never throws.
/** @param {Untrusted} s @returns {SavePreview} */
export function summarizeSaveForPreview(s) {
  const points = asFiniteNonNeg(s?.points, 0);
  const lifetimePoints = asFiniteNonNeg(s?.lifetimePoints, 0);
  const bestWalk = asFiniteNonNeg(s?.bestWalk, 0);
  return { rank: rankFor(lifetimePoints).title, points, lifetimePoints, bestWalk };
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

// Redeem-code hashes remembered per save; the oldest are dropped past this.
export const REDEEMED_MAX = 500;
export const REDEEM_HASH_RE = /^[0-9a-f]{64}$/;
// Valid, unique hex hashes only, keeping the newest REDEEMED_MAX.
/** @param {Untrusted} v @returns {string[]} */
export function sanitizeRedeemed(v) {
  if (!Array.isArray(v)) return [];
  const ok = [...new Set(v.filter((h) => typeof h === 'string' && REDEEM_HASH_RE.test(h)))];
  return ok.slice(-REDEEMED_MAX);
}

// Found outfits (src/foundwear/): a ceiling on state.foundWear for a hostile
// payload. There are 48 outfits at most once the Rooftops has its four.
export const FOUND_WEAR_MAX = 96;
// Strings that name a find-only accessory (an own CATALOG key with `find`),
// once each, oldest first, the first FOUND_WEAR_MAX.
/** @param {Untrusted} v @returns {string[]} */
export function sanitizeFoundWear(v) {
  if (!Array.isArray(v)) return [];
  const ok = v.filter((id) => typeof id === 'string' && Object.hasOwn(CATALOG.accessories, id) && !!CATALOG.accessories[id].find);
  return [...new Set(ok)].slice(0, FOUND_WEAR_MAX);
}

/** @returns {State} */
export function defaultState() {
  return {
    version: SAVE_VERSION, format: SAVE_FORMAT, changedAt: 0, // changedAt: ms of this device's last choice change (0 none), compared by the merge; additive
    points: 0,
    // v17: 'den' added alongside the walk areas. It's not a CATALOG.areas
    // entry (the den isn't unlocked/bought like neighborhood/park/seaside —
    // see Task 7.2), but completeWalk() increments state.walks[state.area]
    // unconditionally, so state.walks needs a 'den' key present from the
    // start — otherwise a den walk would do `undefined + 1` and leave
    // state.walks.den as NaN forever (NaN + 1 is still NaN, so it would
    // never self-heal on a later walk either).
    // v18 Task 2.6: 'docks' joins them for exactly the same reason spelled
    // out above for 'den'. completeWalk does `state.walks[areaId] += 1` with
    // no guard, so the first Docks walk on a save with no 'docks' key would
    // compute `undefined + 1` and pin state.walks.docks at NaN forever —
    // NaN + 1 is still NaN, so it never self-heals on a later walk, and the
    // walk count would be permanently broken for that save. sanitizeState's
    // walks loop iterates the keys of THIS object, so a loaded save that
    // predates v18 picks the key up here with a 0 default.
    // The Woods joins them for the same reason: the first Woods walk on a save
    // with no 'woods' key would pin state.walks.woods at NaN forever. So does
    // the River: a save with no 'river' key would pin state.walks.river at NaN. And the Moor, the Pines and the Gorge: no 'moor', 'pines' or 'gorge' key, same NaN.
    // And the Farm: a save from before it loads with farm: 0. And the Fairground: fair: 0. And the Rooftops (in CATALOG.areas since Rooftops step 4): roofs: 0. And the Market Square (in CATALOG.areas since Market step 4): market: 0. And the Old House (in CATALOG.areas since its step 4): house: 0.
    // And Lighthouse Point (in CATALOG.areas since Lighthouse milestone 4): lighthouse: 0. And the Greenhouse (in CATALOG.areas since its G4, behind the gates switch): greenhouse: 0.
    walks: { neighborhood: 0, park: 0, seaside: 0, den: 0, docks: 0, woods: 0, river: 0, moor: 0, pines: 0, gorge: 0, farm: 0, fair: 0, roofs: 0, market: 0, house: 0, lighthouse: 0, greenhouse: 0, moon: 0, reef: 0, crystal: 0, snowville: 0, treehouse: 0, jungle: 0, ...(IS_FAMILY ? { family: 0 } : {}) },
    // A COPY of STARTER_ACCESSORIES: buy() pushes into this array.
    unlocked: { cats: ['tabby', 'siamese', 'persian'], accessories: [...STARTER_ACCESSORIES], areas: ['neighborhood', ...(IS_FAMILY ? ['family'] : [])] }, // the family build's own house is open from the start
    equipped: { cat: 'tabby', collar: null, head: null, face: null, neck: null, body: null, back: null, feet: null, custom: null },
    // Cat builder: up to three cats she made herself. Additive, so SAVE_VERSION
    // stays 4 (equipped.custom is the same). equipped.cat always stays a preset.
    customCats: [],
    // Slots 4 and 5 for her own cats, bought together once (30 paw points).
    // Additive; an older save has no key and loads false.
    moreCatSlots: false,
    // Saved outfits (src/outfits.js): up to five accessory combinations she
    // can put back on. Additive, so SAVE_VERSION stays 4.
    outfits: [],
    // Usage counts (src/usage.js): how often each home screen is opened, for
    // the grown-ups' readout in Game settings. Additive; SAVE_VERSION stays.
    usage: {},
    area: 'neighborhood',
    lifetimePoints: 0,
    bestWalk: 0,
    friends: {},
    petName: null,
    journal: {},
    golden: [],
    streak: { last: null, count: 0 },
    kitten: { stage: 0 },
    race: { date: null, area: null, bestMs: null },
    // The Moon (docs/superpowers/plans/2026-11-23-moon.md, milestone 0): the story's step, the power cells carried home (bits),
    // the postcard's stamp (-1 none), the star pictures traced (bits) and each cat's long-jump record in cm. Additive: SAVE_VERSION stays 4.
    moon: { step: 0, cells: 0, stamp: -1, scope: 0, jump: {}, relay: 0 },
    // The Reef (docs/superpowers/plans/2026-11-26-reef.md, milestone R0): the story's step (0 to 7), the shells carried to Marlo (3 bits) and
    // the postcard album (12 bits). No errand: the day's errand is derived from the room seed. Additive: SAVE_VERSION stays 4.
    reef: { step: 0, shells: 0, album: 0, lab: 0, wreck: 0 }, jobs: freshJobs(), // jobs: place jobs' last-done, counts, postcards (2026-11-29 plan, task 5); additive, SAVE_VERSION stays 4
    // The Crystal Cave (docs/superpowers/plans/2026-11-26-crystal-cave.md, C0): the story's step (0 to 7), the spark stones carried (3 bits) and the
    // rubbings album (12 bits). Additive: SAVE_VERSION stays 4.
    crystal: { step: 0, sparks: 0, album: 0, forge: 0, songs: 0, deep: 0, chimes: 0 },
    // Snowville, the Treehouse and the Jungle (milestone N0): each a story step and an album bitmask, nothing earns them yet.
    snowville: { step: 0, candles: 0, album: 0 }, treehouse: { step: 0, letters: 0, album: 0 }, jungle: { step: 0, fruit: 0, album: 0 },
    den: { owned: [], placed: {} }, placeStories: {}, // placeStories: src/placestory/save.js; additive, SAVE_VERSION stays 4
    // v18 Cat Skills. `skills` is the list of ability ids already earned —
    // stored rather than derived so a later threshold change can never
    // revoke an ability a child has already unlocked. `feats` is the
    // lifetime per-discovery-type tally the feat predicates read; it is fed
    // from exactly one place (recordFeat, called by discoveries.js's pay).
    // DECISION (locked in the spec): no back-fill. Existing saves start
    // these tallies at zero — feats reading pre-existing fields (golden,
    // journal, walks, race, friends) are naturally retroactive, the new
    // tallies are not, and a fabricated back-fill from lifetimePoints would
    // be a lie about what the player actually did.
    skills: [],
    feats: {},
    // v18 Task 1.4: lifetime count of COMPLETED dusk walks — what Night Eyes
    // ("Complete 5 dusk walks") reads. It cannot be derived from anything
    // already persisted: state.walks[area] counts every walk regardless of
    // time of day, and dusk is a per-walk option that was never recorded.
    // Additive, so SAVE_VERSION stays 4 (see the note on SAVE_VERSION).
    // Incremented only by completeWalk({ dusk: true }), and the caller passes
    // the walk's `duskActive` — not the raw duskMode — because a solo walk
    // only actually goes dusk when the glow collar is equipped.
    duskWalks: 0,
    // Fight actions, special moves and scars. All four are additive, so
    // SAVE_VERSION stays 4 like skills/feats/duskWalks before them.
    // fightsWon counts clan fights she has won; fightMoves lists the special
    // moves she owns (earned by winning or bought), never taken away; scars is
    // key -> [{ site, left }] per cat that can scar (preset ids except hagrid,
    // or a custom id in customCats); scarredIntruders is the clan cats she has
    // scratched, oldest first, at most 24.
    fightsWon: 0,
    fightMoves: [],
    scars: {},
    scarredIntruders: [],
    // v18 Task 3.2 Gift Paws: gifts this cat has tucked away at scenic
    // spots, waiting to be found on a later walk. Each entry is
    // { area, spot } — the walk area's catalog id and the scenic spot's own
    // id out of that area's `scenics` array. Additive, so SAVE_VERSION stays
    // 4 like `skills`/`feats`/`duskWalks` before it.
    //
    // Deliberately NOT a position: a scenic id survives a world builder
    // moving the fountain three metres, and it is what src/gifts.js resolves
    // against the live area data at walk start (an id that no longer exists
    // simply renders nothing, rather than dropping a present in a wall).
    gifts: [],
    // v20 Ruffled Fur: the cats that are cross with you. An array of stray
    // NAMES (D1 — the only identity a stray has across walks; state.friends
    // is keyed the same way and straycats.js derives breed from the name, so
    // a given name is always the same cat when it is redrawn into a later
    // walk's 22-of-48 shuffle). Additive, so SAVE_VERSION stays 4 like
    // skills/feats/duskWalks/gifts before it.
    //
    // A PARALLEL TABLE, not a fourth field on state.friends[name], for two
    // reasons. The narrow one: progression.test.js:480 asserts the friends
    // entry shape with toEqual, so widening it is a breaking change. The
    // real one: a grudge is not a friendship. state.friends is the greet
    // ledger the ♡→♥→💕 ladder, Charmer and Far Call all read; hanging an
    // unrelated boolean off it would mean every one of those readers has to
    // start caring about a field none of them use, and a cat you have never
    // greeted could not be cross with you without first being given a
    // zero-greet friends entry.
    //
    // An ARRAY of names rather than an object keyed by name, following
    // sanitizeGolden/sanitizeGifts rather than sanitizeFeats: the key
    // vocabulary here is cat names, which is not a fixed vocabulary this
    // module can iterate (importing CAT_NAMES would drag THREE and the cat
    // model in — see GRUDGES_MAX). An array validated per entry never uses a
    // payload value as an object KEY at all, which is what makes a
    // '__proto__' entry inert by construction rather than by filtering.
    grudges: [],
    // v21 Stream 2: the shared colony of tamed strays (colony.js has the
    // model and the shape). Additive, so SAVE_VERSION stays 4: a v20 save
    // loads unchanged plus an empty colony. Solo play keeps a local
    // single-player colony here; when paired, mergeColonySnapshot folds the
    // server's snapshot in add-only.
    colony: emptyColony(),
    // v21 Stream 3a: the two den-role SELECTION verdicts, each a stray name or
    // null. Additive, so SAVE_VERSION stays 4 like duskWalks/gifts/grudges/
    // colony before it: a save from before this change has no field, and
    // sanitize-with-default gives it { medicine: null, deputy: null }.
    //
    // STORED, unlike every other role, because a selection is not derivable
    // twice: "the first eligible tamed cat" and "the earliest cat fed by two
    // players" can change as the colony grows, and a role that moved would be
    // a demotion. So each is stored, and moves only to a STRICTLY earlier pick
    // (settleRoles explains why that is not a demotion). A TOP-
    // LEVEL field, never a property on a colony cat: mergeColony keeps the
    // remote cat object for a cat both devices hold, so anything hung on a cat
    // would be discarded at the next sync. Display only: never a score, a
    // goal, an AWARDS entry or a permission.
    clanRoles: { [RANK_KEYS.medicine]: null, [RANK_KEYS.deputy]: null },
    // The player's clan name (spec 6.6). It is minted from the player's OWN
    // id, never from state.colony.id: that id is null when solo, is minted by
    // the server, is deliberately never displayed, and changes at pairing, so
    // it cannot give a solo player a name or keep one stable. `adopted` is set
    // once, at the first successful paired sync, when both devices take the
    // name minted from the smaller of the two player ids (R23; colonysync
    // explains why it is not the inviter's); after that the name never
    // changes again. Additive, so SAVE_VERSION stays 4.
    clan: { name: null, adopted: false },
    // v21 Stream 3b: this player's PRIVATE marks, per area, newest eight each
    // (marks.js). Never on a wire. Additive, so SAVE_VERSION stays 4.
    marks: emptyMarks(),
    // Ids of retired cats whose one-time refund has been settled (see
    // RETIRED_CATS). Additive, so SAVE_VERSION stays 4: a save without it is
    // simply one that has not been through retireCats yet. A new save starts
    // with every id marked, so nobody is refunded for a cat they never owned.
    retired: Object.keys(RETIRED_CATS),
    // Hashes of redeem codes already used on this save (never the codes
    // themselves). Additive, so SAVE_VERSION stays 4.
    redeemed: [],
    // Visit milestones (src/visits.js). `visits` counts every open of the game
    // (recordVisit, once per page load). `visitPrizesSeen` is the highest
    // milestone visit already celebrated: it stops a celebration replaying
    // after a reload, and every prize it has won is rebuilt into owned on load.
    // `visitPrizePending` is a won prize waiting to be put on (styles A and C
    // wear it on the tap; the next recordVisit wears it if the tab closed
    // first). Additive, so SAVE_VERSION stays 4: an older save starts at 0.
    visits: 0,
    visitPrizesSeen: 0,
    visitPrizePending: null,
    // Which way the corner map faces: 'north' keeps north up, 'turn' rotates
    // the map with the cat. Additive, so SAVE_VERSION stays 4: an older save
    // starts north.
    mapMode: 'north',
    // Additive: SAVE_VERSION stays 4. Missing or junk loads as Clan Edition.
    edition: DEFAULT_EDITION,
    // Which words this save reads in: 'on' (the family's), 'off' (everyday) or
    // null (never chosen: the family's where the device can show them, else
    // everyday; src/serieslock.js wordSetFor). Always written, and synced like
    // any choice. Additive: SAVE_VERSION stays 4.
    wordSet: null,
    // Each kid's clan pick (mine) and the partner's cached pick, with the
    // partner's player id so a new partner resets it. Additive, so
    // SAVE_VERSION stays 4: an older save starts with no pick.
    clanPick: { mine: null, partner: null, partnerId: null },
    // Old offers this save keeps (src/areaoffer.js KEPT_OFFERS): a save whose
    // Seaside was open-to-buy before the world map keeps it after the Park,
    // for 100. A new save keeps none. Additive, so SAVE_VERSION stays 4.
    keptOffers: [],
    // The guided first walk and the hints (design: .claude/plans/
    // guided-first-walk-design.md, section 8). Additive, so SAVE_VERSION stays
    // 4: a save without the field is read by sanitizeTutorial below.
    //   first  null (never guided) | 'part' | 'done' | 'skipped' | 'old'
    //   camp   the first walk on home land has happened
    //   hints  hint id -> times shown, each 0..HINT_COUNT_MAX (src/hints.js)
    //   told   the thing to wear the home line last pointed at, and on how
    //          many visits (ui/nextthing.js rule 8)
    tutorial: emptyTutorial(),
    // Found outfits: every find-only outfit ever found, oldest first. The
    // durable record: each one is rebuilt into unlocked.accessories on every
    // load, so a found outfit is never lost. Additive, so SAVE_VERSION stays
    // 4: an older save starts with none.
    foundWear: [],
    // Gift events (src/giftevents.js): the ids of the parties a gift code has
    // switched on, oldest first, kept as the accessories are. Each event's
    // outfits are rebuilt into owned on every load. Additive, so SAVE_VERSION
    // stays 4: an older save starts with none.
    events: [],
    // Holiday pieces earned (src/foundwear/holidaywear.js): { winter2026: bitmask }, one key per holiday and window
    // year, a bit per earned piece. Rebuilt into owned on every load; a merge ORs the masks. Additive, so SAVE_VERSION
    // stays 4: an older save starts with none.
    holidays: {},
    // The holiday errand's counter (src/world/holidayfinds.js): { christmas2026: 2 }, the finds kept this window, one a walk, up to 3
    // (snowstar2026: up to 12; winter2026: the lit places' map). A merge keeps the larger. Additive: SAVE_VERSION stays 4.
    holidayFinds: {},
    // Her own cats that a cat-login merge had no free slot for (src/catmerge.js).
    // Never deleted: one wakes into a slot when a slot is free. Additive, so
    // SAVE_VERSION stays 4: an older save has none.
    sleepingCats: [],
    trialRule: 1, // skill trials (spec 2026-12-03 §6.2): a fresh save starts under the trial rule; an older one has none (src/skillwrites.js)
    catStats: {}, catStatsSince: null, catRanks: {}, catRanksSince: null, // per cat: growth and skills (src/catstats/save.js), rank (src/catranks.js), each with the day its one-time conversion ran
  };
}

// The top-level keys of a fresh save: the list the merge's completeness test
// (test/catmerge.test.js) holds the merge rules to.
/** @returns {string[]} */
export function freshStateKeys() {
  return Object.keys(defaultState());
}

export const TUTORIAL_FIRST = Object.freeze([null, 'part', 'done', 'skipped', 'old']);
export const TOLD_VISITS_MAX = 3;

/** @returns {Tutorial} */
export function emptyTutorial() {
  return { first: null, camp: false, hints: {}, told: { thing: null, visits: 0 } };
}

// The `tutorial` field, cleaned like every other: unknown keys dropped,
// numbers clamped to 0..3, anything else reset. `facts` is what the rest of
// the (already cleaned) save says, for the two values a save from before the
// field existed has to be given:
//   first  'old' when it has finished any walk or ever earned a point (that
//          player already knows the game, so the guided walk never starts by
//          itself), else null;
//   camp   true when she has ever walked on her home land.
// A cloud save comes through here too (replaceFromPayload -> loadState), so
// the same rules hold for it.
/** @param {Untrusted} v @param {TutorialFacts} [facts] @returns {Tutorial} */
export function sanitizeTutorial(v, { walked = false, earned = false, homeWalked = false } = /** @type {TutorialFacts} */ ({})) {
  /** @type {() => TutorialFirst} */
  const firstFor = () => (walked || earned ? 'old' : null);
  if (!isPlainObject(v)) return { ...emptyTutorial(), first: firstFor(), camp: !!homeWalked };
  const hints = {};
  if (isPlainObject(v.hints)) {
    for (const id of HINT_IDS) {
      if (!Object.hasOwn(v.hints, id)) continue;
      const n = Math.min(HINT_COUNT_MAX, asFiniteNonNegInt(v.hints[id], 0));
      if (n > 0) hints[id] = n;
    }
  }
  const thing = isPlainObject(v.told) && typeof v.told.thing === 'string'
    && Object.hasOwn(CATALOG.accessories, v.told.thing) && !CATALOG.accessories[v.told.thing].prize ? v.told.thing : null;
  const out = {
    first: Object.hasOwn(v, 'first') && TUTORIAL_FIRST.includes(v.first) ? v.first : firstFor(),
    camp: typeof v.camp === 'boolean' ? v.camp : !!homeWalked,
    hints,
    told: { thing, visits: thing ? Math.min(TOLD_VISITS_MAX, asFiniteNonNegInt(v.told.visits, 0)) : 0 },
  };
  // Two more, kept only once the guided walk has set them (so a save that
  // never met a guide has exactly the four fields above):
  //   guide  the guide cat's name, for the home line of a walk left half way
  //   gift   the finish gift has been given (a replay gives no second one)
  if (isStrayName(v.guide)) out.guide = v.guide;
  if (v.gift === true) out.gift = true;
  return out;
}

// The guided first walk's finish gift (design section 3, owner's answer 5).
export const TUTORIAL_GIFT = 20;

// Total over any payload; ids are checked as own keys of HOMES, so a newer
// build's clan survives and '__proto__' never does. A partner pick without a
// valid partnerId is meaningless, so it is dropped.
/** @param {Untrusted} v @returns {ClanPick} */
export function sanitizeClanPick(v) {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const mine = isClanId(o.mine) ? o.mine : null;
  const partnerId = isPlayerId(o.partnerId) ? o.partnerId : null;
  const partner = partnerId && isClanId(o.partner) ? o.partner : null;
  return { mine, partner, partnerId };
}

// A clan name is acceptable only if it is a title clanTitleFor could have
// produced (a PREFIXES entry + CLAN_SUFFIX), so no cloud payload can inject
// an arbitrary string into a displayed name.
// clanWordOfTitle (clanhomes.js) is that check. It works the titles out when
// it is asked, from the words in use and any other set this build holds,
// never once at start-up.

// Total over any payload; own-property reads only, so a prototype cannot leak
// a name in.
//
// WARNING: this accepts only titles built from the CURRENT PREFIXES. Editing or
// removing a PREFIXES entry in clanwords.js after ship renames every saved
// clan built from that word AND un-adopts it: the stored "<Word>Clan" fails
// here, loads as { name: null, adopted: false }, and ensureClanName re-mints
// from the player's own id. Only append to PREFIXES once names have shipped.
/** @param {Untrusted} v @returns {ClanName} */
export function sanitizeClan(v) {
  const out = { name: null, adopted: false };
  if (!isPlainObject(v)) return out;
  const has = (k) => Object.prototype.hasOwnProperty.call(v, k);
  // The position of the title's word (clan.word, see clanhomes.js) is what a
  // save keeps since 2026-11-17; the finished text is read where there is no
  // position (every older save). Either way the title is then said in the
  // words in use, and a save with no usable title keeps the old two-key shape.
  let word = has('word') && clanTitleOfWord(v.word) !== null ? v.word : null;
  if (word === null && has('name')) word = clanWordOfTitle(v.name);
  if (word !== null) {
    out.name = clanTitleOfWord(word);
    out.word = word;
  }
  // adopted only means something next to a real name.
  if (out.name !== null && has('adopted') && v.adopted === true) out.adopted = true;
  return out;
}

// Cloud-loaded clanRoles are untrusted: each verdict must be a KNOWN stray
// name (isStrayName), read with an OWN-property check so an object whose
// prototype carries a name (Object.create({ medicine: 'Pickles' })) cannot
// leak one in — the idiom greetsFor in enemies.js explains. Anything else is
// null; the result always has exactly the two keys, so the field is total over
// any payload.
/** @param {Untrusted} v @returns {ClanRoles} */
export function sanitizeClanRoles(v) {
  const out = { [RANK_KEYS.medicine]: null, [RANK_KEYS.deputy]: null };
  if (!isPlainObject(v)) return out;
  for (const key of [RANK_KEYS.medicine, RANK_KEYS.deputy]) {
    if (Object.prototype.hasOwnProperty.call(v, key) && isStrayName(v[key])) out[key] = v[key];
  }
  return out;
}

// Cloud-loaded (or otherwise externally supplied) journal counts are
// untrusted: each key must be one of the fixed JOURNAL_TYPES and each value
// a finite non-negative integer, or the whole entry is dropped rather than
// coerced/defaulted — an unknown critter type or a garbage count simply
// never makes it into state.journal.
/** @param {Untrusted} v @returns {Record<string, number>} */
export function sanitizeJournal(v) {
  if (!isPlainObject(v)) return {};
  const out = {};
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
  const n = (x, hi) => Math.min(hi, asFiniteNonNegInt(x, 0));
  const jump = {};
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
  const n = (x, hi) => Math.min(hi, asFiniteNonNegInt(x, 0));
  const step = n(v?.step, 7);
  // forge: bits 0-2 the three ingredients, bit 3 the circlet made (implies all three); songs: bits 0-2 the three tunes learned.
  // deep (second story): bits 0 wall open, 1 prisms set, 2 Tink found, 3 Tink home and the charm given; each bit implies the ones before it. chimes: the 12-bit charm album.
  return { step, sparks: n(v?.sparks, 7) | CRYSTAL_SPARKS_AT[step], album: n(v?.album, 4095), forge: reefLab(n(v?.forge, 15)), songs: n(v?.songs, 7), deep: crystalDeep(n(v?.deep, 15)), chimes: n(v?.chimes, 4095) };
}
export const SNOWVILLE_CANDLES_AT = [0, 0, 1, 3, 7, 7, 7, 7]; // the candles each step implies (src/world/snowvillemission.js pins the same table)
/** @param {Untrusted} v @returns {SnowvilleState} */
export function sanitizeSnowville(v) {
  const n = (x, hi) => Math.min(hi, asFiniteNonNegInt(x, 0));
  const step = n(v?.step, 7);
  return { step, candles: n(v?.candles, 7) | SNOWVILLE_CANDLES_AT[step], album: n(v?.album, 4095) };
}
export const TREEHOUSE_LETTERS_AT = [0, 0, 1, 3, 7, 7, 7, 7]; // the letters each step implies (src/world/treehousemission.js pins the same table)
/** @param {Untrusted} v @returns {TreehouseState} */
export function sanitizeTreehouse(v) {
  const n = (x, hi) => Math.min(hi, asFiniteNonNegInt(x, 0));
  const step = n(v?.step, 7);
  return { step, letters: n(v?.letters, 7) | TREEHOUSE_LETTERS_AT[step], album: n(v?.album, 4095) };
}
export const JUNGLE_FRUIT_AT = [0, 0, 1, 3, 7, 7, 7, 7]; // the fruit each step implies (src/world/junglemission.js pins the same table)
/** @param {Untrusted} v @returns {JungleState} */
export function sanitizeJungle(v) {
  const n = (x, hi) => Math.min(hi, asFiniteNonNegInt(x, 0));
  const step = n(v?.step, 7);
  return { step, fruit: n(v?.fruit, 7) | JUNGLE_FRUIT_AT[step], album: n(v?.album, 4095) };
}
/** @param {Untrusted} v @returns {ReefState} */
export function sanitizeReef(v) {
  const n = (x, hi) => Math.min(hi, asFiniteNonNegInt(x, 0));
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
  const placed = {};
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
  const out = {};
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
  const out = {};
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
  const out = {};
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
  const out = [];
  if (!Array.isArray(v)) return out;
  for (const c of v.slice(0, 32)) {
    if (out.length >= SLEEPING_MAX) break;
    const one = sanitizeCustomCats([c])[0];
    const rec = sanitizeRecord(c?.stats); // a sleeping cat carries her stats record (src/catmerge.js)
    if (one) out.push(withRank(isBlank(rec) ? one : { ...one, stats: rec }, c?.rank)); // (and her rank, src/catranks.js)
  }
  return out;
}

// Cleans any save-shaped object the way a load does (a merge result goes through it).
/** @param {Untrusted} parsed @returns {State} */
export function sanitizeSave(parsed) { return sanitizeState(parsed); }

/** @param {Untrusted} parsed @returns {State} */
export function sanitizeState(parsed) {
  const d = defaultState();
  if (!isPlainObject(parsed)) return d;

  const knownCats = new Set(Object.keys(CATALOG.cats));
  const knownAcc = new Set(Object.keys(CATALOG.accessories));
  const knownAreas = new Set(Object.keys(CATALOG.areas));

  const unlockedCats = asStringArray(parsed.unlocked?.cats).filter((id) => knownCats.has(id));
  const unlockedAcc = asStringArray(parsed.unlocked?.accessories).filter((id) => knownAcc.has(id));
  const unlockedAreas = asStringArray(parsed.unlocked?.areas).filter((id) => knownAreas.has(id));
  // starter unlocks are guaranteed on every fresh save (defaultState) —
  // guarantee them here too so a malformed/truncated payload never leaves
  // the player with zero cats/areas to actually play with.
  for (const id of d.unlocked.cats) if (!unlockedCats.includes(id)) unlockedCats.push(id);
  for (const id of d.unlocked.accessories) if (!unlockedAcc.includes(id)) unlockedAcc.push(id);
  for (const id of d.unlocked.areas) if (!unlockedAreas.includes(id)) unlockedAreas.push(id);
  // Visit prizes are add-only: every prize visitPrizesSeen has won is owned,
  // whatever the payload's unlocked list says. Before the equipped checks
  // below, so a worn prize the list had lost stays worn.
  const visits = Math.min(VISITS_MAX, asFiniteNonNegInt(parsed.visits, 0));
  const visitPrizesSeen = Math.min(VISITS_MAX, asFiniteNonNegInt(parsed.visitPrizesSeen, 0));
  for (const id of prizesWonBy(visitPrizesSeen)) if (!unlockedAcc.includes(id)) unlockedAcc.push(id);
  // The Fairground's prizes likewise: every game the journal says was won has its prize owned.
  const journalNow = sanitizeJournal(parsed.journal);
  for (const id of fairPrizesWonBy(journalNow)) if (!unlockedAcc.includes(id)) unlockedAcc.push(id);
  if (journalNow.mnstory > 0 && !unlockedAcc.includes('moonbadge')) unlockedAcc.push('moonbadge');
  // The Captain's Chest likewise: the hunt's last bit (a merge ORs the devices' bits first) is the record, so the bandana is owned.
  if ((sanitizeReef(parsed.reef).wreck & 16) !== 0 && !unlockedAcc.includes('piratebandana')) unlockedAcc.push('piratebandana');
  if ((sanitizeCrystal(parsed.crystal).forge & 8) !== 0 && !unlockedAcc.includes('crystalcirclet')) unlockedAcc.push('crystalcirclet');
  if ((sanitizeCrystal(parsed.crystal).deep & 8) !== 0 && !unlockedAcc.includes('prismcharm')) unlockedAcc.push('prismcharm');
  if ((sanitizeMoon(parsed.moon).relay & 16) !== 0 && !unlockedAcc.includes('signaltag')) unlockedAcc.push('signaltag');
  if (sanitizeSnowville(parsed.snowville).step >= 7 && !unlockedAcc.includes('snowclasp')) unlockedAcc.push('snowclasp');
  if (sanitizeTreehouse(parsed.treehouse).step >= 7 && !unlockedAcc.includes('acornlocket')) unlockedAcc.push('acornlocket');
  if (sanitizeJungle(parsed.jungle).step >= 7 && !unlockedAcc.includes('rainlily')) unlockedAcc.push('rainlily');
  // And every found outfit: foundWear is the record, so it is owned.
  const foundWear = sanitizeFoundWear(parsed.foundWear);
  for (const id of foundWear) if (!unlockedAcc.includes(id)) unlockedAcc.push(id);
  // And every gift event's outfits: the event is the record, so they are owned.
  const events = sanitizeEvents(parsed.events);
  for (const ev of events) for (const id of eventWear(ev)) if (knownAcc.has(id) && !unlockedAcc.includes(id)) unlockedAcc.push(id);
  // And every holiday piece earned: the `holidays` record is the truth, so each is owned.
  const holidays = sanitizeHolidays(parsed.holidays);
  for (const id of holidayPiecesOwned(holidays)) if (knownAcc.has(id) && !unlockedAcc.includes(id)) unlockedAcc.push(id);

  const placeStories = cleanPlaceStories(parsed.placeStories); // their keepsakes to wear are owned: the record is the truth
  for (const id of storyWearOwned(placeStories)) if (!unlockedAcc.includes(id)) unlockedAcc.push(id);

  const equippedCat = typeof parsed.equipped?.cat === 'string' && unlockedCats.includes(parsed.equipped.cat)
    ? parsed.equipped.cat : d.equipped.cat;
  const collar = parsed.equipped?.collar;
  const equippedCollar = typeof collar === 'string' && unlockedAcc.includes(collar) && CATALOG.accessories[collar]?.slot === 'collar'
    ? collar : null;
  // Cat Couture v4: the single `outfit` slot became six cosmetic slots
  // (head/face/neck/body/back/feet) — each is validated the same way collar
  // is above: a value survives only if it's a string, actually unlocked, and
  // its catalog entry's slot matches the slot key it's sitting in.
  const equippedSlots = {};
  for (const slotKey of ['head', 'face', 'neck', 'body', 'back', 'feet']) {
    const v = parsed.equipped?.[slotKey];
    equippedSlots[slotKey] = typeof v === 'string' && unlockedAcc.includes(v) && CATALOG.accessories[v]?.slot === slotKey
      ? v : null;
  }

  // Cat builder: additive, so SAVE_VERSION stays 4. equipped.custom survives only
  // if it names a custom cat that survived sanitising.
  const customCats = sanitizeCustomCats(parsed.customCats);
  const isPreset = (id) => Object.hasOwn(CATALOG.cats, id), catStats = sanitizeCatStats(parsed.catStats, customCats, isPreset), catRanks = sanitizeCatRanks(parsed.catRanks, customCats, isPreset);
  // Cats in slot 4 or 5 could only come from the purchase, so they imply it.
  const moreCatSlots = parsed.moreCatSlots === true || customCats.some((c) => CUSTOM_IDS.indexOf(c.id) >= CUSTOM_BASE);
  const wantCustom = parsed.equipped?.custom;
  const equippedCustom = typeof wantCustom === 'string' && customCats.some((c) => c.id === wantCustom) ? wantCustom : null;

  const area = typeof parsed.area === 'string' && unlockedAreas.includes(parsed.area) ? parsed.area : d.area;

  const walks = {};
  for (const key of Object.keys(d.walks)) walks[key] = asFiniteNonNegInt(parsed.walks?.[key], 0);

  // Fight keys are additive (SAVE_VERSION stays 4). R2: a save without a valid
  // fightsWon starts at the fights she already won (feats.intruder).
  const feats = sanitizeFeats(parsed.feats);
  const fightsWon = Math.min(FIGHTS_WON_MAX, asFiniteNonNegInt(parsed.fightsWon, feats.intruder ?? 0));
  const fm = sanitizeFightMoves(parsed.fightMoves, fightsWon);
  const clanPick = sanitizeClanPick(parsed.clanPick);

  const result = {
    version: SAVE_VERSION, format: Math.max(SAVE_FORMAT, cleanFormat(parsed.format)), changedAt: cleanChangedAt(parsed.changedAt),
    points: asFiniteNonNeg(parsed.points, 0),
    walks,
    unlocked: { cats: unlockedCats, accessories: unlockedAcc, areas: unlockedAreas },
    equipped: /** @type {Equipped} */ ({ cat: equippedCat, collar: equippedCollar, ...equippedSlots, custom: equippedCustom }),
    customCats,
    moreCatSlots,
    outfits: sanitizeOutfits(parsed.outfits, CATALOG),
    usage: sanitizeUsage(parsed.usage),
    area,
    lifetimePoints: asFiniteNonNeg(parsed.lifetimePoints, 0),
    bestWalk: asFiniteNonNeg(parsed.bestWalk, 0),
    friends: sanitizeFriends(parsed.friends),
    petName: sanitizePetName(parsed.petName),
    journal: sanitizeJournal(parsed.journal),
    golden: sanitizeGolden(parsed.golden),
    streak: sanitizeStreak(parsed.streak),
    kitten: sanitizeKitten(parsed.kitten), race: sanitizeRace(parsed.race),
    moon: sanitizeMoon(parsed.moon),
    reef: sanitizeReef(parsed.reef), jobs: sanitizeJobs(parsed.jobs),
    crystal: sanitizeCrystal(parsed.crystal),
    snowville: sanitizeSnowville(parsed.snowville),
    treehouse: sanitizeTreehouse(parsed.treehouse),
    jungle: sanitizeJungle(parsed.jungle),
    den: sanitizeDen(parsed.den), placeStories,
    skills: skillsUnion(sanitizeSkills(parsed.skills), catStats), // (the union of every cat's skills too)
    feats,
    duskWalks: Math.min(DUSK_WALKS_MAX, asFiniteNonNegInt(parsed.duskWalks, 0)),
    gifts: sanitizeGifts(parsed.gifts),
    grudges: sanitizeGrudges(parsed.grudges),
    colony: sanitizeColony(parsed.colony, { knownItems: KNOWN_ACCESSORY_IDS }),
    clanRoles: sanitizeClanRoles(parsed.clanRoles),
    clan: sanitizeClan(parsed.clan),
    marks: sanitizeMarks(parsed.marks),
    // Only ids we retired, once each; anything else in a cloud payload is junk.
    retired: [...new Set(asStringArray(parsed.retired).filter((id) => Object.hasOwn(RETIRED_CATS, id)))],
    redeemed: sanitizeRedeemed(parsed.redeemed),
    visits,
    visitPrizesSeen,
    visitPrizePending: isPrizeAccessory(parsed.visitPrizePending) ? parsed.visitPrizePending : null,
    mapMode: /** @type {State['mapMode']} */ (parsed.mapMode === 'turn' ? 'turn' : 'north'),
    edition: /** @type {(v: unknown) => string} */ (sanitizeEdition)(parsed.edition),
    wordSet: parsed.wordSet === 'on' || parsed.wordSet === 'off' ? parsed.wordSet : null,
    clanPick,
    keptOffers: keptOffersOnLoad(parsed.keptOffers, { walks, owned: unlockedAreas }),
    tutorial: sanitizeTutorial(parsed.tutorial, {
      walked: Object.values(walks).some((n) => n > 0),
      earned: asFiniteNonNeg(parsed.lifetimePoints, 0) > 0 || asFiniteNonNeg(parsed.points, 0) > 0,
      homeWalked: !!clanPick.mine && Object.hasOwn(walks, clanPick.mine) && walks[clanPick.mine] > 0,
    }),
    fightsWon,
    fightMoves: fm.moves,
    scars: sanitizeScars(parsed.scars, customCats),
    scarredIntruders: sanitizeScarredIntruders(parsed.scarredIntruders),
    foundWear,
    events,
    holidays,
    holidayFinds: sanitizeHolidayFinds(parsed.holidayFinds, HOLIDAY_AREAS),
    sleepingCats: sanitizeSleepingCats(parsed.sleepingCats),
    trialRule: parsed.trialRule === 1 ? 1 : 0, // only the number 1; adopt() migrates anything else once
    catStats, catStatsSince: cleanSince(parsed.catStatsSince), catRanks, catRanksSince: cleanSince(parsed.catRanksSince),
  };
  if (fm.added.length > 0) ADDED_MOVES.set(result, fm.added);
  Object.assign(result, carryUnknown(parsed, result)); // keys a newer build added ride along untouched (size-capped)
  // A save that said 'legacy' (retired edition, design 2.2): the hidden flag tells the moved notice, the hidden
  // editionStored makes JSON.stringify write the old value back (stage 1), so older family builds keep their look.
  // Neither is enumerable, so no copy, merge key list or deep-equal ever sees them.
  const moved = legacyCarry(parsed);
  Object.defineProperty(result, 'movedFromLegacy', { value: moved, writable: true, configurable: true, enumerable: false });
  if (moved) {
    Object.defineProperty(result, 'editionStored', { value: 'legacy', writable: true, configurable: true, enumerable: false });
    Object.defineProperty(result, 'toJSON', { value() { return { ...this, edition: this.editionStored ?? this.edition }; }, writable: true, configurable: true, enumerable: false });
  }
  return result;
}

// v3 → v4: the single `outfit` slot became six cosmetic slots. Re-home the
// equipped outfit item into whatever slot its catalog entry now uses, so
// nobody loses the accessory they were wearing. Shared by both the v3 and
// v2 branches below (a v2 save is migrated 2 → 3 → 4 by building the v3
// shape and routing it through this same function, rather than duplicating
// the re-homing logic).
/** @param {Record<string, any>} parsed @returns {State} */
export function migrateV3ToV4(parsed) {
  // AUDIT CARVE-OUT: the only permitted live 'outfit' reads in src/ — this
  // migration must read the legacy field by name to re-home old saves.
  const worn = parsed.equipped?.outfit;
  const slot = typeof worn === 'string' ? CATALOG.accessories[worn]?.slot : null;
  const { outfit, ...rest } = parsed.equipped ?? {};
  return sanitizeState({
    ...parsed,
    version: 4,
    equipped: { ...rest, ...(slot ? { [slot]: worn } : {}) },
  });
}

// Pure, runs on the RAW parsed save before any version branch, so a v2/v3 save
// is refunded too. For each retired cat not yet marked in `retired`: if the save
// owns it, its price goes back into `points` (never `lifetimePoints`, which is
// a record of points earned, not of points held), and if it was the equipped
// cat, `farewell` names it. Every retired id is marked afterwards, so this
// happens once; sanitizeState then drops the id from `unlocked.cats` (it is no
// longer in CATALOG) and falls the equipped cat back to Tabby.
/** @param {Untrusted} parsed @returns {{ parsed: Untrusted, farewell: string | null }} */
export function retireCats(parsed) {
  if (!isPlainObject(parsed)) return { parsed, farewell: null };
  const done = asStringArray(parsed.retired);
  let points = asFiniteNonNeg(parsed.points, 0);
  let farewell = /** @type {string | null} */ (null);
  const retired = [...done];
  for (const [id, { price }] of Object.entries(RETIRED_CATS)) {
    if (done.includes(id)) continue;
    if (asStringArray(parsed.unlocked?.cats).includes(id)) points += price;
    if (parsed.equipped?.cat === id) farewell = id;
    retired.push(id);
  }
  return { parsed: { ...parsed, points, retired }, farewell };
}
