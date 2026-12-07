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
import { DEN_ITEMS, DEN_SPOTS } from './den.js'; import { CART_ACCESSORIES, cartOpen } from './cart.js'; // the Travelling Cart's wear (src/cart.js)
import { isPlainObject } from './plainobject.js';
import { note, crumb } from './diagnostics.js';
import { useCatKeyBackup, dropCatKeyBackup, applyKeyState, forgetSyncBase } from './catkey.js';
import { totalWalks, sanitizeCatRole, isDefaultRole, catWalks, pickableRoles, STEPS } from './catrole.js'; import { sanitizeCatRanks, adoptCatRanks, seenRank, withRank } from './catranks.js'; import { foldCatRoles, withRoles } from './catroles.js';
import { sanitizeCustomCats, sanitizeLook, CUSTOM_IDS, CUSTOM_MAX, CUSTOM_BASE, MORE_SLOTS_PRICE, CUSTOM_PERSONALITIES, roleFacts } from './customcats.js';
import { sanitizeOutfits, wornNow, canSaveOutfit, nextOutfitId, OUTFIT_SLOTS } from './outfits.js';
import { sanitizeUsage, bumpUsage, mergeUsage } from './usage.js';
import { validPetName } from './net.js';
import { AWARDS } from './discoveries.js';
import { sanitizeJobs, freshJobs } from './jobs/jobsave.js';
import { SKILL_IDS, friendRungs, hasSkill } from './skills.js';
import { sanitizeCatStats, sanitizeRecord, isBlank, cleanSince, skillsUnion, adoptCatStats } from './catstats/save.js'; import { growSeam } from './catstats/seam.js'; // per-cat stats (spec 2026-12-03-cat-stats)
import { writeSkills, adoptTrialRule, keepEarnedSkills } from './skillwrites.js'; // the one writer of state.skills, and the trial rule's migration
import { cleanPlaceStories, storyWearOwned, storyAccessories } from './placestory/save.js'; // the new place stories (docs/story-host.md)
// v20 Ruffled Fur. enemies.js owns the RULES half of the enemy system and is
// pure (its only import is skills.js, which is zero-import), so this edge is
// cycle-free — exactly like the SKILL_IDS import above it. Importing rather
// than re-deriving means there is exactly one definition of "is this cat
// cross with me" and one of "is that a name a grudge may be keyed on".
import { bearsGrudge, isGrudgeName } from './enemies.js';
// v21 Stream 2: the shared colony. colony.js is the pure rules half (no THREE,
// no DOM; its imports are straynames/skills/rng/net, none of which imports
// this module), so the edge is cycle-free like the two above. Every colony
// write still happens here — colony.js computes, this module saves.
import { isClanId, pickableClans, clanTitleOfWord, clanWordOfTitle } from './clanhomes.js';
// Fight moves and scars (pure leaves): the move catalogue and the scar rules.
import { FIGHT_MOVE_IDS, moveById, earnedMoves } from './fightmoves.js';
import { SCAR_SITES, addScar, fadeScars, sanitizeScarList, isCastId, sanitizeScarredIntruders,
  renderScars, SCARRED_INTRUDERS_MAX } from './scars.js';
import { isPlayerId, emptyColony, sanitizeColony, mergeColony, feedCat, headStartFor, tradeEffect, rewardsDue,
  feedKey, isColonyId, settleTaming, tamedCats } from './colony.js';
import { isStrayName } from './straynames.js'; import { emptyDenWishes, sanitizeDenWishes } from './denwishes.js'; // den cats' wishes (src/denwishes.js)
// v21 Stream 3a: the two den-role SELECTION verdicts. clanroles.js is a leaf
// (clanwords/rng/straynames only), so this edge is cycle-free. RANK_KEYS is the
// one place the borrowed vocabulary's keys are spelled, so no literal is typed
// here.
import { medicineOrder, deputyOrder } from './clanroles.js';
import { RANK_KEYS } from './wordset.js';
import { clanTitleFor } from './clannames.js';
import { phrase } from './clanphrases.js';
import { DEFAULT_EDITION, sanitizeEdition, legacyCarry, areaShown } from './edition.js';
import { latestMilestoneUpTo, milestoneIndex, styleFor, prizeFor, prizesWonBy } from './visits.js';
import { FAIR_GAME_IDS, FAIR_PRIZES, gameJournalId, fairPrizesWonBy } from './fairprizes.js';
import { FOUND_CATALOG } from './foundwear/index.js';
import { GIFT_CATALOG } from './foundwear/gifts.js';
import { HOLIDAY_CATALOG, sanitizeHolidays, mergeHolidays, holidayPiecesOwned, sanitizeHolidayFinds, mergeHolidayFinds } from './foundwear/holidaywear.js';
import { holidayApi } from './foundwear/holidayapi.js';
import { shelfOpen } from './holidays.js'; import { emptyMonthly, sanitizeMonthly, mergeMonthly } from './monthlysave.js'; import { MONTHLY_CATALOG } from './monthly.js'; // monthly events (behind ?monthly=1)
import { sanitizeEvents, eventWear, eventWearOnOpen, isEventId, eventPresent } from './giftevents.js';
// v21 Stream 3b: private per-area marks. marks.js is the pure rules half (its only
// import is propsets.js, a zero-import leaf), so the edge is cycle-free. Every
// write still happens here: marks.js computes, this module saves.
import { emptyMarks, sanitizeMarks, addMark as addMarkTo, contestMark as contestMarkIn, MARK_AREAS } from './marks.js';

import { HINT_IDS, HINT_COUNT_MAX } from './hints.js';
import { IS_FAMILY, FAMILY_AREAS } from './familyflag.js';
// World map step 1: the offer a place makes this save (a pure leaf; the
// catalog is passed in, so the edge is cycle-free).
import { areaOffer, keptOffersOnLoad } from './areaoffer.js'; import { emptyGarden, sanitizeGarden, createGardenApi } from './gardenseeds.js';
import { SAVE_FORMAT, cleanFormat, cleanChangedAt, carryUnknown, createChangeStamp } from './saveformat.js';
import { nextUnreadable } from './savebackupring.js';
// The family build keeps its own save beside nothing else: another key, so a public save is never read
// by it and the reverse (private edition; src/familyflag.js).
export const SAVE_KEY = IS_FAMILY ? 'whisker-walk-family-save' : 'whisker-walk-save';
// v4: per-slot cosmetic accessories. STILL 4 since: new fields (skills, feats, grudges, colony, format ...) are ADDITIVE,
// sanitized on their own with a default, so an old save loads losslessly. Bumping it would strand every deployed older client.
// What grows is counted by SAVE_FORMAT (src/saveformat.js) instead.
export const SAVE_VERSION = 4;

// v15 Collector's Journal critter types — the fixed vocabulary state.journal
// counts are restricted to (sanitizeState drops anything outside this list).
// v18 Task 2.6 adds 'rat' — the eleventh entry, and The Old Docks' own
// critter, so the fourth area adds a journal PAGE rather than only
// re-showing critters the player already knows. Purely additive: a save
// written before v18 simply has no 'rat' key and sanitizeJournal defaults it
// to 0, exactly as it does for every other unseen type.
export const JOURNAL_TYPES = ['bird', 'squirrel', 'butterfly', 'duck', 'seagull', 'crab', 'dog', 'villager', 'firefly', 'mouse', 'rat', 'rabbit', 'frog', 'goat',
  // Appletree Farm's animals (src/farmsim.js), appended so every older id keeps its place.
  'cow', 'farmgoat', 'hen', 'chick', 'sheepdog', 'duckling',
  // The Farm's four jobs and six finds (src/farmjobs.js FARM_JOURNAL_TYPES;
  // test/farmjobs.test.js holds the two lists equal). A job's count is how
  // many times it has been finished; a find's, on how many walks it was found.
  'jobchicks', 'jobcow', 'jobgoat', 'jobmice',
  'findloftcats', 'findeggs', 'findowl', 'findscarecrow', 'findapples', 'findducklings',
  // The Fairground's five rides (src/fairwords.js RIDE_PAGE): the walks she has ridden each on.
  'ridemgr', 'ridewheel', 'ridecups', 'rideslide', 'ridecoaster',
  // The Fairground's three games and six finds (src/fairprizes.js FAIR_JOURNAL_TYPES;
  // test/fairgames.test.js holds the two lists equal). A game's count is how
  // many times it has been won; a find's, on how many walks it was found.
  'gamecans', 'gameducks', 'gamebell',
  'fairfortune', 'fairmusicbox', 'faircandyfloss', 'fairjuggler', 'fairballoon', 'fairlookout',
  // The Rooftops' six finds (src/roofspages.js; walks each was found on).
  'roofgarden', 'roofloft', 'roofvane', 'roofskylight', 'rooftelescope', 'roofchimney',
  // The Market Square's six finds (src/marketpages.js; walks each was found on).
  'marketfountain', 'marketpigeons', 'marketsacks', 'marketmusician', 'marketbasket', 'marketapples',
  // The Market Square's six missions (src/marketpages.js MARKET_ERRAND_PAGES; walks each was finished on).
  'mkmouse', 'mkglove', 'mkpigeons', 'mkbell', 'mkstray', 'mkfiddle',
  // Lighthouse Point's six finds and two jobs (src/lighthousepages.js; walks each was found or finished on).
  'lhlamproom', 'lhpool', 'lhgull', 'lhecho', 'lhbell', 'lhwindow', 'lhjobkitten', 'lhjoblamp',
  // The Moon's six discoveries and six activity pages (src/moonpages.js; ids reserved in its milestone 0).
  'mnflag', 'mnecho', 'mndust', 'mncheese', 'mndish', 'mngarden', 'mnstory', 'mnrover', 'mnlaunch', 'mnscope', 'mnjump', 'mnjob',
  // The Greenhouse's six finds and two jobs (src/greenhousepages.js; ids reserved in its milestone G2).
  'ghpalm', 'ghkoi', 'ghcatnip', 'ghorchid', 'ghcactus', 'ghbutterfly', 'ghjobseeds', 'ghjobwater',
  // The Reef's six discoveries and six activity pages (src/reefpages.js; ids reserved in its milestone R0).
  'rfboat', 'rfoyster', 'rfseahorse', 'rfcave', 'rfchest', 'rfanchor', 'rfshells', 'rflanterns', 'rfparade', 'rfalbum', 'rferrand', 'rfrings',
  // The Crystal Cave's six discoveries and six activity pages (src/crystalpages.js; ids reserved in its milestone C0).
  'ccrose', 'ccecho', 'ccpool', 'ccgold', 'ccgarden', 'ccheart', 'ccstonerose', 'ccstonesky', 'ccstonegold', 'ccshow', 'ccerrand', 'ccrubbings',
  // The Reef's friendly sea life (src/reefpages.js REEF_LIFE_PAGES): the walks each was spotted on.
  'rfseal', 'rfoctopus', 'rfdolphin',
  // seven more sea creatures (world/reefmore.js)
  'rfjelly', 'rfclown', 'rfhorse', 'rfmanta', 'rfwhale', 'rfmoray', 'rfsquid',
  // The Reef's second wave (src/reefpages.js REEF_WING_PAGES; ids reserved in its milestone R10): Sealab, galleon, two mounts.
  'rflab', 'rffuses', 'rfshow', 'rfshark', 'rfgalleon', 'rfmap', 'rfcaptchest', 'rfscooter', 'rfsaucer',
  // The Crystal Cave's friendly life (src/crystalpages.js CAVE_LIFE_PAGES): cave fish, bat, firefly, moth, salamander, beetle, crab.
  'clfish', 'clbat', 'clfirefly', 'clmoth', 'clsalamander', 'clbeetle', 'clcrab',
  // the Moon's friendly robots and light (src/moonpages.js MOON_LIFE_PAGES): the walks each was spotted on
  'mldrone', 'mlcleaner', 'mlconvoy', 'mlmoth', 'mlpixel', 'mlmoonling',
  // The Reef's divers, research ship and big spotted shark (src/reefpages.js REEF_WING_PAGES; R18). Appended here so the ids before keep their places.
  'rfdivers', 'rfvessel', 'rfwhaleshark',
  // The Crystal Cave's wing C pages (src/crystalpages.js CRYSTAL_WING_PAGES; ids reserved in its milestone X0): boat, grotto, falls, forge, cart, singing chamber.
  'ccboat', 'ccgrotto', 'ccfalls', 'ccforge', 'cccart', 'ccsong',
  // The Moon's Old Relay Station pages (src/moonpages.js MOON_WING_PAGES; ids reserved in its milestone X0): station, signal, relay, sled, lap.
  'mnstation', 'mnsignal', 'mnrelay', 'mnsled', 'mnlap',
  // Milestone N0 (docs/superpowers/plans/2026-11-27-connect-and-areas-decisions.md): 17 empty-ready ids per new area, appended as blocks
  // (sv1..sv9 + sw1..sw8 Snowville, th/tl the Treehouse, jl/jw the Jungle). Nothing shows or earns them yet.
  ...[['sv', 'sw'], ['th', 'tl'], ['jl', 'jw']].flatMap(([a, b]) => [...Array(9)].map((_, i) => a + (i + 1)).concat([...Array(8)].map((_, i) => b + (i + 1)))),
  // The Crystal Cave's second story (src/crystalpages.js CRYSTAL_DEEP_PAGES; ids reserved in its milestone C0): the wall, the Deep, the prisms, Tink, the chime charms. And the four secret tunnels' pages (src/tunnelpairs.js TUNNEL_IDS: trips made through each).
  'ccwall', 'ccdeep', 'ccprism', 'cctink', 'ccchimes', 'tnriverseaside', 'tnpinesfarm', 'tnmoorlight', 'tngorgepark'];
// The animals at the front of the list (everything from the first fair page on is a place's page: a ride, find, job or mission step).
const CRITTER_TYPES = JOURNAL_TYPES.slice(0, Math.max(0, JOURNAL_TYPES.indexOf('gamecans')));

// Golden-mouse id shape, e.g. 'gm-neigh-1'. The brief called for validating
// state.golden against a KNOWN_GOLD set imported from src/goldmice.js, but
// that module doesn't exist yet (it lands in Task 5.3) — importing it here
// would make progression.js depend on a not-yet-existing module and invite
// an import cycle once goldmice.js exists. Validating against this id-shape
// pattern instead needs no cross-module import and still rejects anything
// that isn't a plausible golden-mouse id; Task 5.3 can layer a real
// existence check in the game logic that calls recordGolden.
// Bounded to 24 chars in the middle segment — real area-name segments (e.g.
// 'neigh', 'park', 'seaside') are a handful of characters; the cap just
// forecloses a hostile payload using an unbounded `[a-z]+` to smuggle
// megabytes of 'a's into a single golden id.
const GOLD_ID_PATTERN = /^gm-[a-z]{1,24}-[1-9]$/;
const YMD_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
// Ceiling on how many golden ids sanitizeGolden keeps. There are only 9 real
// golden mice (see Task 5.3 / src/goldmice.js), so 64 is already generous
// headroom for future additions — its real job is capping the array so a
// hostile cloud payload can't pad state.golden with thousands of
// valid-shaped-but-fake ids and bloat the save past the localStorage quota.
const GOLD_MAX_COUNT = 120;
// Ceiling on state.streak.count: a ten-year unbroken daily streak. Matches
// kitten.stage's Math.min clamp just below — asFiniteNonNegInt alone accepts
// any finite non-negative integer (e.g. 1e15), which is a meaningless streak
// and, via 5 * count in recordStreakWalk-adjacent bonus math and repeated
// save() round-trips, an avoidable way to inflate the persisted save.
const STREAK_COUNT_MAX = 3650;
// Ceiling on state.visits and state.visitPrizesSeen: a million opens is "implausible", not a goal.
const VISITS_MAX = 1_000_000;
// Ceiling on state.race.bestMs: 24 hours in ms. No real daily-race best time
// is ever going to approach this — its job, like STREAK_COUNT_MAX above, is
// rejecting a hostile/corrupted cloud payload's implausible number rather
// than persisting (and later displaying) it.
const RACE_MS_MAX = 24 * 60 * 60 * 1000;
// Ceiling on state.den.owned's length. There are 12 real den items (see
// DEN_ITEMS in src/den.js — six from v17, six more from the v20 density pass),
// so 32 is still generous headroom for future additions —
// its real job, same as GOLD_MAX_COUNT above, is capping the array so a
// hostile cloud payload can't pad state.den.owned with thousands of
// known-shaped ids and bloat the save past the localStorage quota.
const DEN_OWNED_MAX = 32;
// Known den item/spot ids, computed once from den.js's own exports rather
// than duplicated here — sanitizeDen and placeDenItem both need these sets.
const DEN_ITEM_IDS = new Set(Object.keys(DEN_ITEMS));
const DEN_SPOT_IDS = new Set(DEN_SPOTS.map((s) => s.id));
// v18 Cat Skills. Both sets are computed from the modules that OWN the
// vocabulary — skills.js's catalog and discoveries.js's AWARDS — rather than
// duplicated here, so adding an ability or an award type can never leave
// sanitizeState silently dropping a legitimate new key.
const KNOWN_SKILL_IDS = new Set(SKILL_IDS);
// v18 Task 1.4 (and Rooftops step 5): four tallies that are NOT award types.
//
// state.feats' key vocabulary is normally exactly AWARDS' keys, because
// recordFeat is driven by discoveries.js's pay(). The first two are counted
// ALONGSIDE an existing award rather than by retyping one, because the
// existing award type is load-bearing somewhere else and retyping it would
// silently change live gameplay (the spec's non-goals forbid rebalancing):
//
//  - 'perch'  reaching a vantage perch already pays awardOnce('scenic', …),
//             and GOAL_POOL's 'scenic-spots' goal ("Visit 2 scenic spots")
//             counts 'scenic' discoveries. Retyping the perch award would
//             quietly make that goal harder. So the perch call site pays the
//             unchanged 'scenic' award AND records this second, dedicated
//             tally, which is what Spring Paws / Fence Runner actually read.
//  - 'race'   finishing the daily race already pays awardOnce('goal',
//             'race-done'); 'goal' is shared with the three ordinary per-walk
//             goal completions, so feats.goal hits 3 in one normal walk.
//             Same treatment: unchanged award + a dedicated tally, which is
//             what lets Long Zoomies mean "finish the race 3 times".
//  - 'cross'  (Rooftops step 5) a crossing walked from end to end (the
//             traversal's 'cross' event), read by Tightrope Tail.
//  - 'leap'   (Rooftops step 5) a leap landed (a 'land' of kind 'leap'),
//             read by Long Leap. Neither of these two pays an award at all:
//             they are tallied straight from the traversal's events
//             (traversallive.js traversalTally).
//
// They live in state.feats (rather than as two more top-level save fields)
// because they are the same KIND of thing — a lifetime count of a player
// action — and so inherit sanitizeFeats' coercion, cap and __proto__
// handling for free. No name collides with an AWARDS key; the
// assertion below makes that a build-time failure rather than a silent
// double-count if a future award type ever takes one of these names.
const EXTRA_FEAT_TYPES = ['perch', 'race', 'cross', 'leap'];
for (const t of EXTRA_FEAT_TYPES) {
  if (Object.prototype.hasOwnProperty.call(AWARDS, t)) {
    throw new Error(`progression: feat tally '${t}' collides with an AWARDS type`);
  }
}
const FEAT_TYPES = new Set([...Object.keys(AWARDS).filter((t) => t !== 'errand'), ...EXTRA_FEAT_TYPES]); // (an errand is per walk: no saved tally)
// Ceiling on state.feats' per-type lifetime tallies. Same job as
// STREAK_COUNT_MAX/RACE_MS_MAX above: asFiniteNonNegInt alone would happily
// persist 1e15 "things tipped over", which is meaningless, renders badly in
// the Skills tab's progress text, and bloats the save on every round-trip.
// A million of any one discovery type is already far beyond a lifetime of
// real play (the highest feat threshold in the catalog is 40).
const FEAT_COUNT_MAX = 1_000_000;
// Ceiling on state.duskWalks (v18 Task 1.4). Same job as STREAK_COUNT_MAX and
// FEAT_COUNT_MAX above: a lifetime of real play is a few thousand walks at
// the very most, so 100k is generous headroom whose only real purpose is
// stopping a hostile cloud payload persisting 1e15 dusk walks.
const DUSK_WALKS_MAX = 100_000;
// Ceiling on state.gifts. Twelve scenic spots ship across the four areas, so
// eight outstanding gifts is already most of the world seeded at once — and
// each one renders a prop, so the cap is a rendering bound as much as a save
// bound. A hostile payload claiming 10,000 stashed gifts must not turn a
// walk into ten thousand meshes.
const GIFTS_MAX = 8;
// Ceiling on state.grudges' length (v20 Ruffled Fur). Same job as
// GOLD_MAX_COUNT and GIFTS_MAX above. A grudge is keyed on a stored name —
// 48 stray names (CAT_NAMES), 12 kits (KIT_NAMES) and 4 legendary cats
// (LEGENDARY_NAMES, v21 3b), 64 in all — so no honest save can exceed 64;
// 96 leaves headroom for future names while stopping a hostile cloud
// payload padding the field with
// thousands of valid-shaped names and bloating the save past the
// localStorage quota. The number is NOT imported from straycats.js — that
// module pulls in THREE and the cat model, which need a DOM canvas, and
// progression.js must stay loadable without one.
const GRUDGES_MAX = 96;

// The prestige ladder, gated purely on lifetimePoints. Ranks confer NOTHING
// mechanical — skills.js is the mechanical axis and this is the prestige one,
// and keeping the two independent is the point (v18 spec §Rank ladder).
//
// Must stay sorted ascending by `at`: rankFor walks the array in order and
// keeps the last entry it clears. The first five entries are the pre-v18
// ladder and are FROZEN — changing a title or a threshold would demote a
// player on update, which is the one thing this table may never do. v18
// appends four tiers past the old 2000 dead end so the HUD's progress bar has
// somewhere to go.
/** @type {Rank[]} */
export const RANKS = [
  { at: 0, title: 'House Cat' },
  { at: 150, title: 'Yard Prowler' },
  { at: 400, title: 'Street Smart' },
  { at: 900, title: 'Neighborhood Legend' },
  { at: 2000, title: 'Mythical Feline' },
  { at: 3500, title: 'Rooftop Royalty' },
  { at: 5500, title: 'Shadow Prowler' },
  { at: 8000, title: 'Nine Lives' },
  { at: 12000, title: 'Whisker Legend' },
];

/** @param {number} lifetimePoints @returns {RankInfo} */
export function rankFor(lifetimePoints) {
  let current = RANKS[0];
  let next = /** @type {Rank | null} */ (null);
  for (const r of RANKS) {
    if (lifetimePoints >= r.at) current = r;
  }
  const idx = RANKS.indexOf(current);
  next = idx + 1 < RANKS.length ? RANKS[idx + 1] : null;
  return { title: current.title, next };
}

// Cats taken out of the shop for good. Rosa was a real family cat who died, so
// she is not for sale any more; anyone who bought her gets her price back once
// (the one-time refund in retireCats below). Her id stays here, not in
// CATALOG, so the refund knows what she cost after the catalog forgot her.
const RETIRED_CATS = { rosa: { name: 'Rosa', price: 40 } };

// DRAFT wording, the owner signs it off. Kept in this one place so the line can
// change without touching the logic; catName is the cat who takes over.
/** @param {string} catName @returns {string} */
export const ROSA_FAREWELL = (catName) =>
  `We'll always love Rosa. 💛 Your 40 points are back, and ${catName} is ready to play today.`;

// The hand-written accessories: the shop's, the visit prizes and the
// Fairground's, in catalog order. Kept as their own object so the found
// outfits (src/foundwear/) can never overwrite one of them.
const BASE_ACCESSORIES = {
  bell: { name: 'Bell Collar', slot: 'collar', price: 20 },
  glow: { name: 'Glow Collar', slot: 'collar', price: 40 },
  bandana: { name: 'Bandana', slot: 'neck', price: 20 },
  booties: { name: 'Rain Booties', slot: 'feet', price: 25 },
  backpack: { name: 'Tiny Backpack', slot: 'back', price: 35 },
  crown: { name: 'Flower Crown', slot: 'head', price: 35 },
  tophat: { name: 'Top Hat', slot: 'head', price: 30 },
  beanie: { name: 'Cozy Beanie', slot: 'head', price: 20 },
  glasses: { name: 'Round Glasses', slot: 'face', price: 25 },
  sunglasses: { name: 'Cool Sunglasses', slot: 'face', price: 25 },
  necktie: { name: 'Necktie', slot: 'neck', price: 25 },
  bowtie: { name: 'Bow Tie', slot: 'neck', price: 25 },
  scarf: { name: 'Cozy Scarf', slot: 'neck', price: 30 },
  hoodie: { name: 'Purple Hoodie', slot: 'body', price: 35 },
  cape: { name: 'Superhero Cape', slot: 'body', price: 40 },
  wings: { name: 'Butterfly Wings', slot: 'back', price: 45 },
  sneakers: { name: 'Sporty Sneakers', slot: 'feet', price: 25 },
  rainboots: { name: 'Rain Boots', slot: 'feet', price: 25 },
  heart: { name: 'Heart Charm Collar', slot: 'collar', price: 25 },
  studded: { name: 'Studded Collar', slot: 'collar', price: 30 },
  wizard: { name: 'Wizard Hat', slot: 'head', price: 35 },
  monocle: { name: 'Fancy Monocle', slot: 'face', price: 30 },
  eyepatch: { name: 'Pirate Eyepatch', slot: 'face', price: 25 },
  raincoat: { name: 'Yellow Raincoat', slot: 'body', price: 35 },
  sweater: { name: 'Striped Sweater', slot: 'body', price: 30 },
  jetpack: { name: 'Toy Jetpack', slot: 'back', price: 45 },
  balloon: { name: 'Party Balloon', slot: 'back', price: 30 },
  socks: { name: 'Mismatched Socks', slot: 'feet', price: 20 },
  // Visit prizes (src/visits.js has the schedule). Won by visiting, never
  // bought: canBuy refuses them and redeemCode skips them. sanitizeState
  // rebuilds the ones visitPrizesSeen has won on every load.
  partycrown: { name: 'Party Crown', slot: 'head', price: 0, prize: true },
  confetticape: { name: 'Confetti Cape', slot: 'body', price: 0, prize: true },
  starshades: { name: 'Star Sunglasses', slot: 'face', price: 0, prize: true },
  leafcrown: { name: 'Leaf Crown', slot: 'head', price: 0, prize: true },
  balloonbunch: { name: 'Balloon Bunch', slot: 'back', price: 0, prize: true },
  sparklecollar: { name: 'Sparkle Collar', slot: 'collar', price: 0, prize: true },
  // "Clan War Paint": the borrowed word comes from clanwords.js, like every other.
  warpaint: { get name() { return phrase('prize.warpaint.canon'); }, slot: 'face', price: 0, prize: true },
  candlehat: { name: 'Birthday-Candle Hat', slot: 'head', price: 0, prize: true },
  streamerscarf: { name: 'Streamer Scarf', slot: 'neck', price: 0, prize: true },
  goldbooties: { name: 'Golden Paw Booties', slot: 'feet', price: 0, prize: true },
  // The Fairground's prizes (src/fairprizes.js): the first win at each of
  // its three games gives one. `prize` keeps them out of the shop, trades
  // and codes exactly as it keeps the visit prizes out; `fair` names the
  // game. sanitizeState rebuilds the ones the journal's game pages have won.
  papercrown: { name: 'Paper Crown', slot: 'head', price: 0, prize: true, fair: 'cans' },
  prizerosette: { name: 'Prize Rosette', slot: 'neck', price: 0, prize: true, fair: 'ducks' },
  tailballoon: { name: 'Tail Balloon', slot: 'back', price: 0, prize: true, fair: 'bell' },
  // The Moon's story prize (a collar, src/cat/foundneck.js FOUND_COLLARS): owned once the story's page has a count (mnstory).
  moonbadge: { name: 'Moon Badge', slot: 'collar', price: 0, prize: true, moon: 'story' },
  // The Reef's Captain's Chest (a neckerchief, src/cat/foundneck.js FOUND_NECKS): owned once the galleon's hunt is done (reef.wreck bit 4); never found on the ground.
  piratebandana: { name: 'Pirate Bandana', slot: 'neck', price: 0, prize: true, reef: 'chest' },
  // The Reef's Treasure Chest on the Sandy Flats (src/world/reefchestlive.js): given once when she opens it, and owning it IS the chest's open state; never found on the ground.
  pearlcrown: { name: 'Pearl Crown', slot: 'head', price: 0, prize: true, reef: 'treasure' },
  // The Crystal Cave's forge (wing C): owned once the circlet is made (crystal.forge bit 3); never found on the ground.
  crystalcirclet: { name: 'Crystal Circlet', slot: 'head', price: 0, prize: true, crystal: 'forge' },
  // The Crystal Cave's second story (the Echo Deep): owned once Tink is home (crystal.deep bit 3); never found on the ground.
  prismcharm: { name: 'Prism Charm', slot: 'neck', price: 0, prize: true, crystal: 'deep' },
  // The Moon's Old Relay Station (wing E): owned once the far station answers (moon.relay bit 4).
  signaltag: { name: 'Signal Tag', slot: 'collar', price: 0, prize: true, moon: 'relay' },
  // Snowville's story prize (a collar, src/cat/foundneck.js FOUND_COLLARS): owned once Lantern Night has been told (snowville.step 7).
  snowclasp: { name: 'Snowflake Clasp', slot: 'collar', price: 0, prize: true, snowville: 'story' },
  // The Treehouse village's story prize (a collar, src/cat/foundneck.js FOUND_COLLARS): owned once the firefly supper has been told (treehouse.step 7). A placeholder name.
  acornlocket: { name: 'Acorn Locket', slot: 'collar', price: 0, prize: true, treehouse: 'story' },
  // The Jungle lodge's story prize (a collar, src/cat/foundneck.js FOUND_COLLARS): owned once the Rain Supper has been told (jungle.step 7). A placeholder name (the one place to rename it, with world/junglewingwords.js's line).
  rainlily: { name: 'Rain Lily Charm', slot: 'collar', price: 0, prize: true, jungle: 'story' },
};
// Their ids: every id a found outfit must not take (test/foundwear.test.js).
export const BASE_ACCESSORY_IDS = Object.freeze(Object.keys(BASE_ACCESSORIES));

// base's entries, then each found entry whose id base does not already
// have. A clashing found record is skipped, never allowed to replace a shop
// or prize item, and never thrown on: a mistake must not stop the game.
// validateFoundWear reports it, so the test fails instead. Shallow: each
// entry object, a getter name and all, is kept as made.
/** @param {Record<string, any>} base @param {Record<string, any>} found @returns {Record<string, any>} */
export function accessoriesWithFound(base, found) {
  const out = { ...base };
  for (const [id, entry] of Object.entries(found)) if (!Object.hasOwn(base, id)) out[id] = entry;
  return out;
}

export const CATALOG = {
  cats: {
    tabby: { name: 'Tabby', price: 0 },
    siamese: { name: 'Siamese', price: 30 },
    persian: { name: 'Persian', price: 30 },
    black: { name: 'Black Cat', price: 45 },
    calico: { name: 'Calico', price: 45 },
    mainecoon: { name: 'Maine Coon', price: 60 },
    zeetoo: { name: 'Zeetoo', price: 40 },
    robbie: { name: 'Robbie', price: 40 },
    d2: { name: 'D2', price: 40 },
    digit: { name: 'Digit', price: 40 },
    hagrid: { name: 'Hagrid', price: 60 },
    // The birthday kitten (2026-11-21): the birthday's present gives her
    // (openPresent), never the shop: `prize` keeps her out of it, `code` says
    // a gift may give her. Her name is read from the phrase table when shown.
    ribbonkit: { get name() { return phrase('cat.ribbonkit.name'); }, price: 0, prize: true, code: true },
  },
  // The hand-written ones (BASE_ACCESSORIES above), then the found outfits
  // (src/foundwear/): one hidden on every walk, found, never bought. `prize`
  // keeps them out of the shop, trades and codes as it keeps the visit and
  // fair prizes out; `find` names the place it is hidden in. The name is a
  // getter that reads the phrase table when shown.
  // The gift outfits (src/foundwear/gifts.js) sit between the two: a gift
  // code gives them (`code`), nothing sells or hides them.
  // The holiday outfits (src/foundwear/holidaywear.js) come after the gift ones, before the found: earned pieces (`holiday`, prizes) and shop pieces
  // with a `season` (sold only while that holiday's shelf is open, see canBuy).
  accessories: accessoriesWithFound(accessoriesWithFound(accessoriesWithFound(accessoriesWithFound({ ...BASE_ACCESSORIES, ...storyAccessories(), ...CART_ACCESSORIES }, GIFT_CATALOG), HOLIDAY_CATALOG), MONTHLY_CATALOG), FOUND_CATALOG),
  areas: {
    neighborhood: { name: 'Cozy Neighborhood', price: 0 },
    park: { name: 'City Park', price: 50, requires: { area: 'neighborhood', walks: 2 } },
    // Appletree Farm (docs/superpowers/specs/2026-11-18-farm-design.md): the
    // third street area (owner, 2026-11-18: Neighborhood, Park, Farm). It opens
    // after two Park walks, beside the Fairground and the Docks (the world map,
    // docs/superpowers/specs/2026-11-19-world-map-design.md). No `edition`: it
    // is in both editions. The place cards follow this list's order, and the
    // home line for the Park names the places a Park walk opens (nextthing.js,
    // rule 7).
    farm: { name: 'Appletree Farm', price: 75, requires: { area: 'park', walks: 2 } },
    // The Fairground (docs/superpowers/specs/2026-11-18-fairground-design.md):
    // the fourth street area, after the Farm in this list. It opens with the
    // Farm and the Docks after two Park walks, at the Farm's price, in both
    // editions (no `edition`). The Park's home line names all three
    // (nextthing.js, rule 7).
    fair: { name: 'The Fairground', price: 75, requires: { area: 'park', walks: 2 } },
    // The Rooftops (docs/superpowers/plans/2026-11-21-rooftops-step4-into-game.md,
    // ruling T1): held back until co-walkers could see height (R1), now in.
    // ROOFS_REGISTRATION.catalog is the same row; in both editions.
    // `name` here is not what a child sees: the shown name comes from the word
    // tables (PLACE_WORDS.roofs, read by placeName).
    roofs: { name: 'The Rooftops', price: 100, requires: { area: 'fair', walks: 2 } },
    // The Market Square (docs/superpowers/plans/2026-11-21-market-square-steps3-4.md,
    // rulings V15 and V16): after the Rooftops in this list, Clan Edition only.
    // Its gate is the town's, as the world map orders it (it sits on the
    // town's rim). MARKET_REGISTRATION.catalog is the same row; the shown name
    // comes from the word tables (PLACE_WORDS.market).
    market: { name: 'The Market Square', price: 150, requires: { area: 'neighborhood', walks: 2 }, edition: 'canon' },
    // The Old House (docs/superpowers/plans/2026-11-21-old-house-step4-into-the-game.md,
    // rulings W1 and W2, with the owner's change of 2026-11-21: after 2 Market
    // Square walks, not 2 town walks): after the Market in this list, Clan
    // Edition only, not a kept offer. A place on the town's rim on the world
    // map; the shown name comes from the word tables (PLACE_WORDS.house).
    house: { name: 'The Old House', price: 150, requires: { area: 'market', walks: 2 }, edition: 'canon' },
    // The world map (docs/superpowers/specs/2026-11-19-world-map-design.md,
    // decision 5): the Seaside follows the Docks on the map, so it opens after
    // two Docks walks. It keeps its place in this list (the place cards'
    // order); only its gate and price moved.
    seaside: { name: 'Seaside', price: 200, requires: { area: 'docks', walks: 2 } },
    // Lighthouse Point (docs/superpowers/plans/2026-11-22-lighthouse.md, milestone 4; the owner's
    // answers of 2026-11-22): after the Seaside in this list, in both editions (no `edition`), 150
    // paws after 2 Seaside walks, not a kept offer. A place on the coast beyond the Seaside on the
    // world map; its name is the one here (no word set renames it).
    lighthouse: { name: 'Lighthouse Point', price: 150, requires: { area: 'seaside', walks: 2 } },
    // The Treehouse village (docs/superpowers/plans/2026-11-27-new-areas-snowville-treehouse-jungle.md section 2, T1, as 2026-11-27-connect-and-areas-decisions.md changes it): an
    // ordinary map place of the Suburban and rural region, opened after the Farm (in this list after Lighthouse Point, so the older places keep their order), free, after 2 Farm walks, both editions, entered by the Farm's north signpost (no gate, no teleport
    // pair). `flag: 'treehouse'` keeps it out of every card, map and signpost until its release pass (src/edition.js areaShown, src/gateways.js liveEndsFor).
    treehouse: { name: 'Treehouse Village', price: 0, requires: { area: 'farm', walks: 2 }, flag: 'treehouse' },
    // The Greenhouse (docs/superpowers/plans/2026-11-26-greenhouse-remaining.md, G4; advisor answer 1): reached only by the
    // Park's archway gate (src/teleport.js), free, after 2 Park walks, in both editions. `gate: 'tele'` keeps it out of every
    // card, map and purchase while the gates switch (?gates=1) is off (edition.js areaShown); walking through the gate
    // takes it (gatecross.walkOnMove 'take', price 0). It is not a kept offer and has no map road.
    greenhouse: { name: 'The Greenhouse', price: 0, requires: { area: 'park', walks: 2 }, gate: 'tele' },
    // The Reef (docs/superpowers/plans/2026-11-26-reef.md, R6): the same rule. Reached only by the Seaside's rock cleft at the pier foot
    // (src/teleport.js), free, after 2 Seaside walks, in both editions (no `edition` key); hidden while the gates switch is off.
    reef: { name: 'The Reef', price: 0, requires: { area: 'seaside', walks: 2 }, gate: 'tele' },
    // The Moon (docs/superpowers/plans/2026-11-27-connect-and-areas-decisions.md, section 1): the same rule, reached by the Park's stone ring
    // (src/teleport.js), free, after 2 Park walks, both editions; hidden while the gates switch is off.
    moon: { name: 'The Moon', price: 0, requires: { area: 'park', walks: 2 }, gate: 'tele' },
    // The Crystal Cave (docs/superpowers/plans/2026-11-26-crystal-cave.md, C0): the same rule, reached by a Docks gate (milestone C6), free,
    // after 2 Docks walks, both editions; hidden while the gates switch is off.
    crystal: { name: 'The Crystal Cave', price: 0, requires: { area: 'docks', walks: 2 }, gate: 'tele' },
    // Snowville (docs/superpowers/plans/2026-11-27-new-areas-snowville-treehouse-jungle.md, V1): the same rule, reached by the Farm's archway with an icy
    // disc (src/teleport.js), free, after 2 Farm walks, both editions; hidden while the gates switch is off.
    snowville: { name: 'Snowville', price: 0, requires: { area: 'farm', walks: 2 }, gate: 'tele' },
    // The Jungle lodge (docs/superpowers/plans/2026-11-27-new-areas-snowville-treehouse-jungle.md section 3, J1/J6, as 2026-11-27-connect-and-areas-decisions.md changes it): the same rule,
    // reached by the Greenhouse's mossy stone ring (src/teleport.js), free, after 2 Greenhouse walks, both editions; hidden while the gates switch is off. `flag: 'jungle'` keeps it out of
    // every card, map circle and gate until its release pass (src/edition.js areaShown, src/teleport.js liveTeleEnds).
    jungle: { name: 'The Jungle Lodge', price: 0, requires: { area: 'greenhouse', walks: 2 }, gate: 'tele', flag: 'jungle' },
    // v18 Task 2.6 — the fourth walk area. The catalog is the ONLY place an
    // area has to be registered for the home-base picker: homebase.js renders
    // a card per CATALOG.areas entry, canBuy reads price + requires, and
    // setArea equips it. The matching state.walks key is what makes the
    // "2 walks in the Docks" gate the Seaside reads (and this area's own walk
    // count) work — see defaultState below, where forgetting it is a
    // permanent NaN. On the world map the Docks follow the Park, so they open
    // after two Park walks, beside the Farm and the Fairground.
    docks: { name: 'The Old Docks', price: 100, requires: { area: 'park', walks: 2 } },
    woods: { name: 'The Woods', price: 0, requires: { area: 'neighborhood', walks: 2 }, edition: 'canon' },
    river: { name: 'The River and Marshes', price: 0, requires: { area: 'woods', walks: 2 }, edition: 'canon' },
    moor: { name: 'The Moor', price: 0, requires: { area: 'woods', walks: 2 }, edition: 'canon' },
    pines: { name: 'The Pines and Swamp', price: 0, requires: { area: 'river', walks: 2 }, edition: 'canon' },
    gorge: { name: 'The Gorge', price: 0, requires: { area: 'moor', walks: 2 }, edition: 'canon' },
    ...FAMILY_AREAS, // the private family build's own house (familyflag.js); empty in every other build
  },
};

// v18 Task 3.2 Gift Paws. Walk-area ids a gift may name, taken from the area catalog rather than duplicated, so adding a
// fifth area needs no edit here. Note this deliberately excludes 'den': the den is an indoor room reached
// through its own entry point, has no `scenics`, and is not a CATALOG.areas
// entry. Declared after CATALOG rather than up with the other sanitize
// bounds because a `const` is in its temporal dead zone until its own
// initializer runs.
const KNOWN_AREA_IDS = new Set(Object.keys(CATALOG.areas));
const HOLIDAY_AREAS = new Set([...KNOWN_AREA_IDS, 'den']); // the places a Winter Lights thirds record may name (the den is lit too)

// v21 Stream 2. Accessory ids, for the colony sanitizer (a cat's `wear`, the
// partner's wardrobe, a trade's give/want) and for the colony methods below.
const KNOWN_ACCESSORY_IDS = new Set(Object.keys(CATALOG.accessories));

// The accessories every save starts with. They can never be traded away
// (decisions.md, "Trading"): applyColonyTrades refuses to remove one, and the
// wardrobe pushed to the colony leaves them out. defaultState copies this.
export const STARTER_ACCESSORIES = ['bell', 'bandana'];

// A visit prize (CATALOG.accessories entry flagged `prize`). Own-property
// lookup, so '__proto__' or 'toString' is never one.
/** @param {unknown} id @returns {boolean} */
export function isPrizeAccessory(id) {
  return typeof id === 'string' && Object.hasOwn(CATALOG.accessories, id) && CATALOG.accessories[id].prize === true;
}

// What may be offered in a colony trade: a known accessory that is neither a
// starter (never traded away) nor a prize (won by visiting, so never lost).
/** @param {unknown} id @returns {boolean} */
export function isTradeableAccessory(id) {
  return typeof id === 'string' && KNOWN_ACCESSORY_IDS.has(id)
    && !STARTER_ACCESSORIES.includes(id) && !isPrizeAccessory(id);
}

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
function asFiniteNonNegInt(v, fallback) {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : fallback;
}
/** @param {unknown} v @returns {string[]} */
function asStringArray(v) {
  return Array.isArray(v) && v.every((x) => typeof x === 'string') ? v : [];
}

// Redeem-code hashes remembered per save; the oldest are dropped past this.
export const REDEEMED_MAX = 500;
const REDEEM_HASH_RE = /^[0-9a-f]{64}$/;
// Valid, unique hex hashes only, keeping the newest REDEEMED_MAX.
/** @param {Untrusted} v @returns {string[]} */
function sanitizeRedeemed(v) {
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
function sanitizeFoundWear(v) {
  if (!Array.isArray(v)) return [];
  const ok = v.filter((id) => typeof id === 'string' && Object.hasOwn(CATALOG.accessories, id) && !!CATALOG.accessories[id].find);
  return [...new Set(ok)].slice(0, FOUND_WEAR_MAX);
}

/** @returns {State} */
function defaultState() {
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
    den: { owned: [], placed: {} }, placeStories: {}, denWishes: emptyDenWishes(), // placeStories: src/placestory/save.js, denWishes: src/denwishes.js; additive, SAVE_VERSION stays 4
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
    sleepingCats: [], monthly: emptyMonthly(), garden: emptyGarden(), // garden: the Secret Garden's seeds and four beds (src/gardenseeds.js)
    trialRule: 1, // skill trials (spec 2026-12-03 §6.2): a fresh save starts under the trial rule; an older one has none (src/skillwrites.js)
    catStats: {}, catStatsSince: null, catRanks: {}, catRanksSince: null, catRoles: {}, // per cat: growth and skills (src/catstats/save.js), rank (src/catranks.js), each with the day its one-time conversion ran
  };
}

// The top-level keys of a fresh save: the list the merge's completeness test
// (test/catmerge.test.js) holds the merge rules to.
/** @returns {string[]} */
export function freshStateKeys() {
  return Object.keys(defaultState());
}

export const TUTORIAL_FIRST = Object.freeze([null, 'part', 'done', 'skipped', 'old']);
const TOLD_VISITS_MAX = 3;

/** @returns {Tutorial} */
function emptyTutorial() {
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
function sanitizeJournal(v) {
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
function sanitizeGolden(v) {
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
function sanitizeStreak(v) {
  const last = typeof v?.last === 'string' && YMD_PATTERN.test(v.last) ? v.last : null;
  const count = Math.min(STREAK_COUNT_MAX, asFiniteNonNegInt(v?.count, 0));
  return { last, count };
}

/** @param {Untrusted} v @returns {{ stage: number }} */
function sanitizeKitten(v) {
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
function sanitizeRace(v) {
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
function sanitizeMoon(v) {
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
const REEF_SHELLS_AT = [0, 0, 1, 3, 7, 7, 7, 7];
const CRYSTAL_SPARKS_AT = [0, 0, 1, 3, 7, 7, 7, 7];
/** @param {number} b @returns {number} */
const crystalDeep = (b) => (b & 8 ? 15 : b & 4 ? 7 : b & 2 ? 3 : b & 1);
/** @param {Untrusted} v @returns {CrystalState} */
function sanitizeCrystal(v) {
  const n = (x, hi) => Math.min(hi, asFiniteNonNegInt(x, 0));
  const step = n(v?.step, 7);
  // forge: bits 0-2 the three ingredients, bit 3 the circlet made (implies all three); songs: bits 0-2 the three tunes learned.
  // deep (second story): bits 0 wall open, 1 prisms set, 2 Tink found, 3 Tink home and the charm given; each bit implies the ones before it. chimes: the 12-bit charm album.
  return { step, sparks: n(v?.sparks, 7) | CRYSTAL_SPARKS_AT[step], album: n(v?.album, 4095), forge: reefLab(n(v?.forge, 15)), songs: n(v?.songs, 7), deep: crystalDeep(n(v?.deep, 15)), chimes: n(v?.chimes, 4095) };
}
const SNOWVILLE_CANDLES_AT = [0, 0, 1, 3, 7, 7, 7, 7]; // the candles each step implies (src/world/snowvillemission.js pins the same table)
/** @param {Untrusted} v @returns {SnowvilleState} */
function sanitizeSnowville(v) {
  const n = (x, hi) => Math.min(hi, asFiniteNonNegInt(x, 0));
  const step = n(v?.step, 7);
  return { step, candles: n(v?.candles, 7) | SNOWVILLE_CANDLES_AT[step], album: n(v?.album, 4095) };
}
const TREEHOUSE_LETTERS_AT = [0, 0, 1, 3, 7, 7, 7, 7]; // the letters each step implies (src/world/treehousemission.js pins the same table)
/** @param {Untrusted} v @returns {TreehouseState} */
function sanitizeTreehouse(v) {
  const n = (x, hi) => Math.min(hi, asFiniteNonNegInt(x, 0));
  const step = n(v?.step, 7);
  return { step, letters: n(v?.letters, 7) | TREEHOUSE_LETTERS_AT[step], album: n(v?.album, 4095) };
}
const JUNGLE_FRUIT_AT = [0, 0, 1, 3, 7, 7, 7, 7]; // the fruit each step implies (src/world/junglemission.js pins the same table)
/** @param {Untrusted} v @returns {JungleState} */
function sanitizeJungle(v) {
  const n = (x, hi) => Math.min(hi, asFiniteNonNegInt(x, 0));
  const step = n(v?.step, 7);
  return { step, fruit: n(v?.fruit, 7) | JUNGLE_FRUIT_AT[step], album: n(v?.album, 4095) };
}
/** @param {Untrusted} v @returns {ReefState} */
function sanitizeReef(v) {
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
function sanitizeDen(v) {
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
function sanitizeSkills(v) {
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
function sanitizeFeats(v) {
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
function sanitizeGifts(v) {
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
function sanitizeGrudges(v) {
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
function ymdToUTCms(ymd) {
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
function sanitizePetName(v) {
  if (typeof v !== 'string') return null;
  return v.replace(/[<>&"'`/\\]/g, '').slice(0, 16);
}

/** @param {Untrusted} v @returns {Record<string, Friend>} */
function sanitizeFriends(v) {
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

const FIGHTS_WON_MAX = 1e6;

// Moves the sanitiser granted on load (a save from before moves existed, or a
// payload missing some it has earned) wait here, per state object, until
// createProgression queues them for takeNewMoves (R18).
/** @type {WeakMap<object, string[]>} */
const ADDED_MOVES = new WeakMap();

// fightMoves: known ids only, deduped, in catalogue order, plus every move
// fightsWon has earned (R3: moves are never taken away). Returns the list and
// the earned ones the raw list lacked.
/** @param {Untrusted} raw @param {number} fightsWon @returns {{ moves: string[], added: string[] }} */
function sanitizeFightMoves(raw, fightsWon) {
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
function sanitizeScars(raw, customCats) {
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
const SLEEPING_MAX = 8;
/** @param {Untrusted} v @returns {CustomCat[]} */
function sanitizeSleepingCats(v) {
  const out = [];
  if (!Array.isArray(v)) return out;
  for (const c of v.slice(0, 32)) {
    if (out.length >= SLEEPING_MAX) break;
    const one = sanitizeCustomCats([c])[0];
    const rec = sanitizeRecord(c?.stats); // a sleeping cat carries her stats record (src/catmerge.js)
    if (one) out.push(withRoles(withRank(isBlank(rec) ? one : { ...one, stats: rec }, c?.rank), c?.roles)); // (and her rank, src/catranks.js)
  }
  return out;
}

// Cleans any save-shaped object the way a load does (a merge result goes through it).
/** @param {Untrusted} parsed @returns {State} */
export function sanitizeSave(parsed) { return sanitizeState(parsed); }

/** @param {Untrusted} parsed @returns {State} */
function sanitizeState(parsed) {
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
  const rawCats = sanitizeCustomCats(parsed.customCats);
  const isPreset = (id) => Object.hasOwn(CATALOG.cats, id), catStats = sanitizeCatStats(parsed.catStats, rawCats, isPreset), catRanks = sanitizeCatRanks(parsed.catRanks, rawCats, isPreset), { customCats, catRoles } = foldCatRoles(parsed.catRoles, rawCats, isPreset); // (the walk-count picks move into catRoles, src/catroles.js)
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
    den: sanitizeDen(parsed.den), placeStories, denWishes: sanitizeDenWishes(parsed.denWishes, isStrayName),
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
    sleepingCats: sanitizeSleepingCats(parsed.sleepingCats), monthly: sanitizeMonthly(parsed.monthly), garden: sanitizeGarden(parsed.garden),
    trialRule: parsed.trialRule === 1 ? 1 : 0, // only the number 1; adopt() migrates anything else once
    catStats, catStatsSince: cleanSince(parsed.catStatsSince), catRanks, catRanksSince: cleanSince(parsed.catRanksSince), catRoles,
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
function migrateV3ToV4(parsed) {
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
function retireCats(parsed) {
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

// ---- Save backups ---------------------------------------------------------
// Copies of the raw save string, each kind under its own key beside the save:
// never inside the save, so they never reach the cloud payload. At most one
// of each kind. A wrapper { at, raw } says when; `raw` is kept byte for byte
// (it may not even be JSON). Read back, a backup is untrusted outside data:
// its numbers go through summarizeSaveForPreview, and a restore goes through
// loadState like any boot.
export const BACKUP_KEYS = Object.freeze({
  unreadable: `${SAVE_KEY}.bak`, // a save this build could not read
  cloud: `${SAVE_KEY}.before-cloud`, // what the last Load from cloud replaced
  reset: `${SAVE_KEY}.before-reset`, // what the last Start over erased
  restore: `${SAVE_KEY}.before-restore`, // what the last restore replaced
  merge: `${SAVE_KEY}.before-merge`, // what the first catch-up of the day replaced
});

/** @param {string | null} raw @returns {Untrusted} */
function parseOrNull(raw) {
  try { return JSON.parse(/** @type {string} */ (raw)); } catch { return null; }
}
// A save this build's loadState can read (v2 and v3 migrate).
/** @param {Untrusted} parsed @returns {boolean} */
function readableSave(parsed) {
  return isPlainObject(parsed) && [2, 3, SAVE_VERSION].includes(parsed.version);
}
/** @param {Untrusted} parsed @returns {boolean} */
function newerSave(parsed) {
  return isPlainObject(parsed) && typeof parsed.version === 'number' && parsed.version > SAVE_VERSION;
}

/** @param {SaveStorage} storage @param {string} kind @returns {SaveBackup | null} */
function readBackup(storage, kind) {
  try {
    const w = parseOrNull(storage.getItem(BACKUP_KEYS[kind]));
    if (!isPlainObject(w) || typeof w.raw !== 'string' || !w.raw) return null;
    return { at: asFiniteNonNeg(w.at, null), raw: w.raw };
  } catch (err) {
    console.warn('Whisker Walk: could not read save backup', err);
    note('save', err);
    return null;
  }
}
// Never throws: a failed backup must not stop the game loading or playing.
/** @param {SaveStorage} storage @param {string} kind @param {string} raw @returns {boolean} */
function writeBackup(storage, kind, raw) {
  try {
    storage.setItem(BACKUP_KEYS[kind], JSON.stringify({ at: Date.now(), raw }));
    return true;
  } catch (err) {
    console.warn('Whisker Walk: could not write save backup', err);
    note('save', err);
    return false;
  }
}
/** @param {SaveStorage} storage @param {string} kind @returns {void} */
function removeBackup(storage, kind) {
  try { storage.removeItem?.(BACKUP_KEYS[kind]); } catch (err) { console.warn('Whisker Walk: could not clear save backup', err); note('save', err); }
}
// The first unreadable save stays main; later ones wait beside it as `more` (savebackupring.js).
/** @param {SaveStorage} storage @param {string} raw @returns {void} */
function backUpUnreadable(storage, raw) {
  const kept = readBackup(storage, 'unreadable'), w = kept ? parseOrNull(storage.getItem(BACKUP_KEYS.unreadable)) : null, more = (isPlainObject(w) && Array.isArray(w.more) ? w.more : []).filter((m) => isPlainObject(m) && typeof m.raw === 'string' && m.raw).map((m) => ({ at: asFiniteNonNeg(m.at, null), raw: m.raw }));
  const next = nextUnreadable(kept, more, raw, Date.now(), (r) => isPlainObject(parseOrNull(r)));
  if (next) try { storage.setItem(BACKUP_KEYS.unreadable, JSON.stringify(next)); } catch (err) { console.warn('Whisker Walk: could not write save backup', err); note('save', err); }
}
// The current raw save, or null (absent, or storage refused).
/** @param {SaveStorage} storage @returns {string | null} */
function readRaw(storage) {
  try { return storage.getItem(SAVE_KEY); } catch { return null; }
}

// Shared by createProgression's initial load AND replaceFromPayload below —
// a cloud-loaded (or otherwise externally supplied) save must go through
// the exact same parse/version-migration/sanitize path as a normal boot,
// so there's only one place that knows how to read whisker-walk-save.
// Returns { state, changed, farewell }: `changed` means retireCats rewrote the
// save, so the caller must persist it now (the marker only protects against a
// second refund once it is on disk); `farewell` is the retired cat id the
// player had equipped, if any.
//
// A save it cannot read is copied to the unreadable backup before anything
// can write over it, and `failed` is set. One from a newer version of the game
// also sets `keepMain`: this build plays fresh but must not write over it, so
// the newer build finds it untouched (a stale cached build is the likely way
// to get here).
/** @param {SaveStorage} storage @returns {LoadedState} */
function loadState(storage) {
  let raw = /** @type {string | null} */ (null);
  try {
    raw = storage.getItem(SAVE_KEY);
    if (raw) {
      const first = JSON.parse(raw);
      const { parsed, farewell } = retireCats(first);
      const changed = isPlainObject(first) && parsed !== first
        && Object.keys(RETIRED_CATS).some((id) => !asStringArray(first.retired).includes(id));
      if (parsed && parsed.version === SAVE_VERSION) return { state: sanitizeState(parsed), changed, farewell };
      if (parsed && parsed.version === 3) {
        return { state: migrateV3ToV4(parsed), changed, farewell };
      }
      if (parsed && parsed.version === 2) {
        return { state: migrateV3ToV4({ ...parsed, version: 3, lifetimePoints: parsed.points, bestWalk: 0, friends: {}, petName: null }), changed, farewell };
      }
      backUpUnreadable(storage, raw);
      if (newerSave(first)) {
        console.warn('Whisker Walk: save is from a newer version, keeping it and starting fresh');
        note('save', 'save is from a newer version');
        return { state: defaultState(), changed: false, farewell: null, failed: true, keepMain: true };
      }
      console.warn('Whisker Walk: incompatible save, starting fresh');
      note('save', 'incompatible save');
      return { state: defaultState(), changed: false, farewell: null, failed: true };
    }
  } catch (err) {
    if (raw) backUpUnreadable(storage, raw);
    console.warn('Whisker Walk: could not read save, starting fresh', err);
    note('save', err);
    if (raw) return { state: defaultState(), changed: false, farewell: null, failed: true };
  }
  return { state: defaultState(), changed: false, farewell: null };
}

/** @param {SaveStorage} storage */
export function createProgression(storage) {
  /** @type {State} */
  let state;
  // The farewell line waits here until the UI asks for it (takeFarewell).
  let pendingFarewell = /** @type {string | null} */ (null);
  let keyChanged = false; // an Undo changed the cat key: see takeKeyChanged
  // Moves the sanitiser added on load wait here for takeNewMoves (R18).
  /** @type {string[]} */
  let pendingMoves = [];
  // A newer version's save is on the main key: leave it be (see loadState).
  // Only an explicit Start over, cloud load or restore writes over it, and
  // each of those keeps its own copy first.
  let keepMain = false; const changes = createChangeStamp();
  // Whether the last write threw (a full device): Game settings tells a
  // grown-up. A keepMain skip is not a write and leaves it as it was.
  let lastWriteFailed = false;

  /** @returns {void} */
  const save = () => {
    if (keepMain) return; changes.stamp(state); // a choice that changed moves changedAt (src/saveformat.js)
    try {
      storage.setItem(SAVE_KEY, JSON.stringify(state));
      lastWriteFailed = false;
    } catch (err) {
      lastWriteFailed = true;
      console.warn('Whisker Walk: could not write save', err);
      note('save', err);
    }
  }; const garden = createGardenApi(() => state.garden, () => save());

  // One place for every load path: adopt the loaded state, persist at once if
  // retirement or the trial rule rewrote it, and queue the farewell if the equipped cat was retired.
  // One write either way (Polish 3: the farewell path used to write twice).
  /** @param {LoadedState} loaded @returns {void} */
  const adopt = (loaded) => {
    state = loaded.state;
    keepMain = !!loaded.keepMain; changes.reset(state);
    const granted = adoptTrialRule(state); // the trial rule's one-time grant, written at once (src/skillwrites.js)
    adoptCatStats(state); adoptCatRanks(state, !!loaded.failed || !readRaw(storage)); keepEarnedSkills(state); // the one-time per-cat conversions (each marker rides along with the next write); step 0 keeps each cat's star-earned skills, in memory now and on disk with the next write (skillwrites.js)
    for (const id of ADDED_MOVES.get(state) ?? []) if (!pendingMoves.includes(id)) pendingMoves.push(id);
    if (loaded.farewell) {
      // The line names the preset that takes over, so it must be the one walked.
      state.equipped.custom = null;
      pendingFarewell = ROSA_FAREWELL(CATALOG.cats[state.equipped.cat].name);
    }
    if (loaded.changed || loaded.farewell || granted) save();
  };
  {
    const raw = readRaw(storage);
    const loaded = loadState(storage);
    adopt(loaded);
    // The kept unreadable copy is the very save this build just read (a
    // newer version's, now that the game caught up): it is in use again.
    if (raw && !loaded.failed && readBackup(storage, 'unreadable')?.raw === raw) removeBackup(storage, 'unreadable');
  }

  // Settle each verdict from `colony`; true when something was written.
  // A stored verdict is kept unless the new pick is STRICTLY earlier than it,
  // by the same ordering pickMedicineCat / pickDeputy use (taming stamp, or
  // two-feeder completion stamp; ties by name). A newly tamed cat USUALLY
  // sorts later, but not always: when the partner's feeds fill a bar,
  // settleTaming stamps it with this device's last feed on that cat, which can
  // predate the incumbent, so the role can move once at that taming (final
  // review N1, accepted: both devices still agree, so it never diverges).
  // A verdict otherwise moves only when earlier history first arrives,
  // which is the partner's solo history in the window after pairing: the
  // first device to merge has not seen it yet. So both devices end on the same
  // global-earliest cat, and a verdict can only ever move earlier, never back.
  // This also closes R14's deputy race. A stored verdict the colony cannot
  // rank (not in the order) is kept. A null pick writes nothing. The caller
  // saves, so the mutators persist once, with the colony change that
  // triggered this. Where settling happens is R12a′ (see the callers). A
  // deputy verdict may name a cat that is not yet tamed: two feeders is the
  // whole qualification.
  /** @param {Colony} colony @returns {boolean} */
  const settleRoles = (colony) => {
    let changed = false;
    const roles = state.clanRoles;
    for (const [key, order] of /** @type {[keyof ClanRoles, string[]][]} */ ([[RANK_KEYS.medicine, medicineOrder(tamedCats(colony))],
      [RANK_KEYS.deputy, deputyOrder(colony.feeds)]])) {
      if (order.length === 0) continue;
      const stored = roles[key];
      // indexOf > 0: the stored cat is ranked, and order[0] is strictly earlier.
      if (stored === null || order.indexOf(stored) > 0) { roles[key] = order[0]; changed = true; }
    }
    return changed;
  };

  const api = {
    get state() {
      return state;
    },
    get saveWriteFailed() {
      return lastWriteFailed;
    },
    /** @param {number} n @returns {void} */
    addPoints(n) {
      state.points += n;
      state.lifetimePoints += n;
      save();
    },
    // redeemCode(hash, reward): once per hash per save. Pays points and refunds
    // to state.points ONLY (never lifetimePoints, like the Rosa refund). Items
    // are unlocked, not equipped; ones already owned are refunded at price.
    // An area from a code skips its walk and price gates (the owner's way to
    // open an area directly, e.g. the Docks for a performance check).
    /** @param {unknown} hash @param {RedeemReward | null | undefined} reward @returns {RedeemResult} */
    redeemCode(hash, reward) {
      if (typeof hash !== 'string' || !REDEEM_HASH_RE.test(hash)) return { ok: false, reason: 'bad-hash' };
      if (state.redeemed.includes(hash)) return { ok: false, reason: 'used' };
      let points = asFiniteNonNegInt(reward?.points, 0);
      const items = [];
      for (const kind of ['cats', 'accessories', 'areas']) {
        const ids = Array.isArray(reward?.[kind]) ? reward[kind] : [];
        for (const id of new Set(ids)) {
          if (typeof id !== 'string' || !Object.hasOwn(CATALOG[kind], id)) continue;
          // Prizes are won by visiting only: no unlock, and no refund either.
          // A gift outfit (`code`) is the one kind of prize a code may give.
          if (CATALOG[kind][id].prize && !CATALOG[kind][id].code) continue;
          const owned = state.unlocked[kind].includes(id);
          const refund = owned ? CATALOG[kind][id].price : 0;
          if (!owned) state.unlocked[kind].push(id);
          points += refund;
          items.push({ kind, id, name: CATALOG[kind][id].name, owned, refund });
        }
      }
      // Gift events (src/giftevents.js): known ids only, each kept once. An
      // event's own outfits are owned from now (and rebuilt on every load).
      const events = Array.isArray(reward?.events) ? [...new Set(reward.events.filter(isEventId))] : [];
      const opened = events.filter((ev) => !state.events.includes(ev));
      if (events.length) state.events = sanitizeEvents([...state.events, ...events]);
      for (const ev of events) {
        for (const id of eventWear(ev)) {
          if (!Object.hasOwn(CATALOG.accessories, id) || state.unlocked.accessories.includes(id)) continue;
          state.unlocked.accessories.push(id);
          items.push({ kind: 'accessories', id, name: CATALOG.accessories[id].name, owned: false, refund: 0 });
        }
      }
      // An event opened by this code (not one the save already had) dresses
      // the cat in its own outfit at once: her Birthday Hat goes straight on.
      for (const ev of opened) {
        const id = eventWearOnOpen(ev);
        const item = id ? CATALOG.accessories[id] : null;
        if (item && state.unlocked.accessories.includes(id)) state.equipped[item.slot] = id;
      }
      state.points += points;
      state.redeemed = [...state.redeemed, hash].slice(-REDEEMED_MAX);
      save();
      // events (when it switched any on) and confetti (a one-time burst on
      // home, passed back, never kept) are there only when the code has them.
      /** @type {Extract<RedeemResult, { ok: true }>} */
      const out = { ok: true, items, points };
      if (events.length) out.events = events;
      if (reward?.confetti === true) out.confetti = true;
      return out;
    },
    // hasEvent(id) -> true when a gift code has switched event `id` on for
    // this save (the camp gathering reads the birthday through this).
    // Whether its window is still open is giftevents.js eventWindowOpen's.
    /** @param {string} id @returns {boolean} */
    hasEvent(id) {
      return isEventId(id) && state.events.includes(id);
    },
    // openPresent(eventId) -> the cat id it gave, or null. Event `eventId`'s
    // present, once per save: the save must have the event and not own the
    // cat yet. She owns the cat from now; the cat she plays as stays the same
    // (the owner, 2026-11-21: the kitten joins her cats, nothing is swapped).
    /** @param {string} eventId @returns {string | null} */
    openPresent(eventId) {
      const cat = api.hasEvent(eventId) ? eventPresent(eventId) : null;
      if (!cat || !Object.hasOwn(CATALOG.cats, cat) || state.unlocked.cats.includes(cat)) return null;
      state.unlocked.cats.push(cat);
      save();
      return cat;
    },
    // True while event `eventId`'s present is still wrapped for this save.
    /** @param {string} eventId @returns {boolean} */
    presentWaiting(eventId) {
      const cat = api.hasEvent(eventId) ? eventPresent(eventId) : null;
      return !!cat && Object.hasOwn(CATALOG.cats, cat) && !state.unlocked.cats.includes(cat);
    },
    // -------------------------------------------------------------------
    // deductPoints(n) → the number of points ACTUALLY deducted (0 if none).
    //
    // v20 Ruffled Fur, D3, and read this before reusing it: THIS IS THE ONLY
    // PLACE IN THE CODEBASE PERMITTED TO SUBTRACT OUTSIDE buy(). It exists
    // for exactly one caller — the scuffle a cross cat starts when you crowd
    // it (see SCUFFLE_COST in src/enemies.js) — which the user explicitly
    // asked to carry a real point cost, the first negative award in
    // nineteen waves. A second caller is a spec decision, not a refactor.
    //
    // It touches state.points ONLY, floored at zero, and NEVER
    // state.lifetimePoints. That split is the whole reason a negative award
    // can exist here at all:
    //
    //   * state.points is spendable and already goes down — buy() and
    //     buyDenItem() deduct it for cats, hats and den furniture. Taking
    //     some away means fewer hats this week, which is the sting that was
    //     asked for.
    //   * state.lifetimePoints is MONOTONIC and is the sole input to
    //     rankFor. A rank must never go backwards: a title a child earned
    //     cannot be taken away by a bad roll, and a cloud save must never
    //     appear to regress. Three tests pin non-demotion
    //     (progression.test.js:147, :285, :789).
    //
    // Returns the amount actually taken so the caller can gate its toast and
    // its FX on a deduction having really happened — a player already at
    // zero points gets the hiss and the freeze but no phantom "-5" message.
    // `n` is coerced rather than trusted (a NaN would poison state.points
    // permanently, exactly like the state.walks.docks NaN trap), and a
    // negative or zero n is a no-op rather than a sneaky way to ADD points
    // through the one method allowed to subtract.
    // -------------------------------------------------------------------
    /** @param {unknown} n @returns {number} */
    deductPoints(n) {
      const amount = asFiniteNonNegInt(n, 0);
      if (amount <= 0) return 0;
      const before = asFiniteNonNeg(state.points, 0);
      const after = Math.max(0, before - amount);
      if (after === before) return 0;
      state.points = after;
      save();
      return before - after;
    },
    /** @param {'cats' | 'accessories' | 'areas'} kind @param {string} id @returns {boolean} */
    isUnlocked(kind, id) {
      return state.unlocked[kind].includes(id);
    },
    /** @param {'cats' | 'accessories' | 'areas'} kind @param {string} id @returns {boolean} */
    canBuy(kind, id) {
      const item = CATALOG[kind][id];
      if (!item || item.prize || api.isUnlocked(kind, id)) return false;
      // A seasonal shop item is sold only while its shelf is open (its holiday's window and the week before).
      if (kind === 'accessories' && ((item.season && !shelfOpen(item.season, new Date())) || !cartOpen(item.cart))) return false; // (a cart piece: only in its week, with the cart on)
      // A place asks areaOffer, which knows a kept offer; cats and wear their catalog entry.
      const offer = kind === 'areas' ? areaOffer(state, CATALOG, id) : item;
      if (!offer || state.points < offer.price) return false;
      if (offer.requires && state.walks[offer.requires.area] < offer.requires.walks) return false;
      // A place behind a switch (the gates, the Treehouse, the Jungle) is not for sale while it is off.
      if (kind === 'areas' && !areaShown(item)) return false;
      return true;
    },
    /** @param {'cats' | 'accessories' | 'areas'} kind @param {string} id @returns {boolean} */
    buy(kind, id) {
      if (!api.canBuy(kind, id)) return false;
      state.points -= kind === 'areas' ? /** @type {{ price: number }} */ (areaOffer(state, CATALOG, id)).price : CATALOG[kind][id].price;
      state.unlocked[kind].push(id);
      // A bought place needs no kept offer: drop its mark so none goes stale.
      if (kind === 'areas') state.keptOffers = state.keptOffers.filter((k) => k !== id);
      save();
      return true;
    },
    // A won clan fight: count it and add the moves that count has earned.
    // Returns the newly unlocked move ids, catalogue order.
    /** @returns {string[]} */
    recordFightWon() {
      state.fightsWon = Math.min(FIGHTS_WON_MAX, state.fightsWon + 1);
      const earned = earnedMoves(state.fightsWon);
      const fresh = FIGHT_MOVE_IDS.filter((id) => earned.includes(id) && !state.fightMoves.includes(id));
      if (fresh.length > 0) state.fightMoves = FIGHT_MOVE_IDS.filter((id) => state.fightMoves.includes(id) || fresh.includes(id));
      save();
      return fresh;
    },
    /** @returns {string[]} */
    ownedMoves() {
      return FIGHT_MOVE_IDS.filter((id) => state.fightMoves.includes(id));
    },
    // Only the two priced moves can be bought (R16).
    /** @param {unknown} id @returns {boolean} */
    canBuyMove(id) {
      const m = moveById(id);
      if (!m || m.price === null || state.fightMoves.includes(m.id)) return false;
      return state.points >= m.price;
    },
    /** @param {unknown} id @returns {boolean} */
    buyMove(id) {
      if (!api.canBuyMove(id)) return false;
      const m = /** @type {{ id: string, price: number }} */ (moveById(id));
      state.points -= m.price;
      state.fightMoves = FIGHT_MOVE_IDS.filter((x) => state.fightMoves.includes(x) || x === m.id);
      save();
      return true;
    },
    // Moves granted silently on load, returned once (R18). Taking them saves
    // the state that holds them, so the next load adds (and toasts) nothing.
    /** @returns {string[]} */
    takeNewMoves() {
      const out = pendingMoves;
      pendingMoves = [];
      if (out.length > 0) save();
      return out;
    },
    // A cat the player can scar: a preset except hagrid, or an existing custom cat.
    /** @param {unknown} key @param {ScarSite} site @returns {boolean} */
    scarCat(key, site) {
      if (typeof key !== 'string' || !SCAR_SITES.includes(site)) return false;
      const ok = (Object.hasOwn(CATALOG.cats, key) && key !== 'hagrid') || state.customCats.some((c) => c.id === key);
      if (!ok) return false;
      state.scars[key] = addScar(state.scars[key], site);
      save();
      return true;
    },
    /** @param {unknown} key @returns {RenderedScar[]} */
    catScars(key) {
      if (typeof key !== 'string' || !Object.hasOwn(state.scars, key)) return [];
      return renderScars(state.scars[key], key);
    },
    /** @param {string} castId @param {ScarSite} site @returns {boolean} */
    scarIntruder(castId, site) {
      if (!isCastId(castId) || !SCAR_SITES.includes(site)) return false;
      const at = state.scarredIntruders.findIndex((e) => e.id === castId);
      const prev = at >= 0 ? state.scarredIntruders.splice(at, 1)[0].scars : [];
      state.scarredIntruders.push({ id: castId, scars: addScar(prev, site) });
      while (state.scarredIntruders.length > SCARRED_INTRUDERS_MAX) state.scarredIntruders.shift();
      save();
      return true;
    },
    /** @param {string} castId @returns {RenderedScar[]} */
    intruderScars(castId) {
      const e = state.scarredIntruders.find((x) => x.id === castId);
      return e ? renderScars(e.scars, castId) : [];
    },
    // buyDenItem(id) → bool — mirrors buy() above but against DEN_ITEMS/state.den.owned instead of CATALOG/state.unlocked: known id,
    // not already owned, enough points. Kept separate from buy(): den furniture has no `requires` gate and owned is a flat array.
    /** @param {string} id @returns {boolean} */
    buyDenItem(id) {
      const item = DEN_ITEMS[id];
      if (!item || state.den.owned.includes(id) || state.points < item.price || !cartOpen(item.cart)) return false;
      state.points -= item.price;
      state.den.owned.push(id);
      save();
      return true;
    },
    // The den cats' wishes (src/denwishrules.js): applyDenWishes(change) runs the change (grant a wish, hold a feast; it spends the paws) on the state and saves when it says true.
    applyDenWishes(/** @type {(s: typeof state) => boolean} */ change) { const ok = !!change(state); if (ok) save(); return ok; },
    // placeDenItem(spotId, itemId) → bool — itemId may be null to clear the
    // spot. Validates spotId is a known DEN_SPOTS id and (when not clearing)
    // itemId is a known DEN_ITEMS id the player actually owns. DECISION: a
    // single piece of furniture exists once, so placing an owned item at a
    // spot first removes it from any other spot it currently occupies —
    // there's only one Sunbeam Rug, it can't be in two places in the den at
    // the same time.
    /** @param {string} spotId @param {string | null} itemId @returns {boolean} */
    placeDenItem(spotId, itemId) {
      if (!DEN_SPOT_IDS.has(spotId)) return false;
      if (itemId === null) {
        delete state.den.placed[spotId];
        save();
        return true;
      }
      if (typeof itemId !== 'string' || !DEN_ITEMS[itemId] || !state.den.owned.includes(itemId)) return false;
      for (const s of Object.keys(state.den.placed)) {
        if (state.den.placed[s] === itemId) delete state.den.placed[s];
      }
      state.den.placed[spotId] = itemId;
      save();
      return true;
    },
    // true when it equipped (a ready-made pick also ends a custom choice).
    /** @param {string} id @returns {boolean} */
    equipCat(id) {
      if (!api.isUnlocked('cats', id)) return false;
      state.equipped.cat = id;
      state.equipped.custom = null;
      save();
      return true;
    },
    // Cat builder. A custom cat is a name, a personality (one of the six
    // CUSTOM_PERSONALITIES) and a look; ids come from CUSTOM_IDS in order.
    /** @param {CustomCatInput} [input] @returns {string | null} */
    createCustomCat({ name, personality, look } = /** @type {CustomCatInput} */ ({})) {
      if (state.customCats.length >= api.catSlots()) return null;
      if (!validPetName(name) || !Object.hasOwn(CUSTOM_PERSONALITIES, /** @type {string} */ (personality))) return null;
      const id = CUSTOM_IDS.slice(0, api.catSlots()).find((i) => !state.customCats.some((c) => c.id === i));
      if (!id) return null;
      const born = totalWalks(state.walks); // her own walks (catrole.js) count from here
      state.customCats.push({ id, name: /** @type {string} */ (name), personality: /** @type {string} */ (personality), look: sanitizeLook(look), ...(born > 0 && { catRole: { born, pick: null, stem: null, seen: 0 } }) });
      // A new cat on a reused id starts clean (R17); editing keeps scars.
      delete state.scars[id]; delete state.catStats[id]; delete state.catRanks[id]; delete state.catRoles[id];
      save();
      return id;
    },
    // 3 slots, or 5 once slots 4 and 5 are bought (one purchase, both slots).
    /** @returns {number} */
    catSlots() {
      return state.moreCatSlots ? CUSTOM_MAX : CUSTOM_BASE;
    },
    /** @returns {boolean} */
    canBuyMoreSlots() {
      return !state.moreCatSlots && state.points >= MORE_SLOTS_PRICE;
    },
    /** @returns {boolean} */
    buyMoreSlots() {
      if (!api.canBuyMoreSlots()) return false;
      state.points -= MORE_SLOTS_PRICE;
      state.moreCatSlots = true;
      save();
      return true;
    },
    /** @param {string} id @param {CustomCatInput} [input] @returns {boolean} */
    updateCustomCat(id, { name, personality, look } = /** @type {CustomCatInput} */ ({})) {
      const cat = state.customCats.find((c) => c.id === id);
      if (!cat) return false;
      if (!validPetName(name) || !Object.hasOwn(CUSTOM_PERSONALITIES, /** @type {string} */ (personality))) return false;
      cat.name = /** @type {string} */ (name);
      cat.personality = /** @type {string} */ (personality);
      cat.look = sanitizeLook(look);
      save();
      return true;
    },
    // A made cat's name stem (catrole.js): a position in the closed name list, or null to clear it. A key left out stays. The
    // special roles she holds are written by the My role card (src/catrolewrites.js, through savePlaceStory). No walks, no paws.
    // -> true when the cat's stem changed.
    /** @param {string} id @param {{ stem?: number | null }} [change] @returns {boolean} */
    setCatRole(id, change = {}) {
      const cat = state.customCats.find((c) => c.id === id);
      if (!cat || !change || typeof change !== 'object' || !Object.hasOwn(change, 'stem')) return false;
      const cur = sanitizeCatRole(cat.catRole);
      const clean = sanitizeCatRole({ ...cur, stem: change.stem });
      if (clean.stem === cur.stem || clean.stem !== change.stem) return false;
      if (isDefaultRole(clean)) delete cat.catRole; else cat.catRole = clean;
      save();
      return true;
    },
    // The card for a step was shown (1 apprentice, 2 warrior): she does not see it again. Never lowers.
    /** @param {string} id @param {number} step @returns {boolean} */
    markRoleSeen(id, step) {
      const cat = state.customCats.find((c) => c.id === id);
      if (!cat || !Number.isInteger(step) || step < 1 || step >= STEPS.length) return !cat && seenRank(id, step); // (a ready-made cat's card, src/catranks.js)
      const cur = sanitizeCatRole(cat.catRole);
      if (cur.seen >= step) return false;
      cat.catRole = { ...cur, seen: step };
      save();
      return true;
    },
    // Dress up's "Remove other cats": every cat she made goes except the one she
    // is walking as (equipped.custom), so she is never left without one. Walking
    // a ready-made cat, all of hers go (that cat stays; equipped.cat is always a
    // preset). Sleeping cats go too, their scars with them. → how many went.
    // No new save key: the merge reads the base to tell this from a cat the
    // other device has not seen yet (src/catmerge.js).
    /** @returns {number} */
    removeOtherCats() {
      const keep = state.equipped.custom;
      const gone = state.customCats.filter((c) => c.id !== keep);
      const slept = state.sleepingCats.length;
      if (!gone.length && !slept) return 0;
      state.customCats = state.customCats.filter((c) => c.id === keep);
      state.sleepingCats = [];
      for (const c of gone) { delete state.scars[c.id]; delete state.catStats[c.id]; delete state.catRanks[c.id]; delete state.catRoles[c.id]; }
      save();
      return gone.length + slept;
    },
    /** @param {string} id @returns {boolean} */
    equipCustom(id) {
      if (!state.customCats.some((c) => c.id === id)) return false;
      state.equipped.custom = id;
      save();
      return true;
    },
    /** @param {string} id @returns {void} */
    equipAccessory(id) {
      const item = CATALOG.accessories[id];
      if (item && api.isUnlocked('accessories', id)) {
        state.equipped[item.slot] = id;
        save();
      }
    },
    // recordVisit() → { visits, milestone }. Called once per page load. In
    // order, all in one save(): wear a prize left pending by a tab closed
    // before the tap; count the visit; and if the latest milestone at or
    // below it has not been celebrated, mark it seen, grant every prize up to
    // it (a skipped milestone is still granted, but only the latest is
    // celebrated) and either wear the new prize now (style B) or hold it for
    // the tap (A, C). Past prize 10 the milestone shows an owned prize again
    // (isNew false): nothing is granted, worn or held.
    // milestone: null | { visit, index, style, prize: { id, name, slot, isNew } }.
    /** @returns {VisitResult} */
    recordVisit() {
      const wearNow = (id) => {
        const item = CATALOG.accessories[id];
        if (item && state.unlocked.accessories.includes(id)) state.equipped[item.slot] = id;
      };
      if (state.visitPrizePending !== null) {
        wearNow(state.visitPrizePending);
        state.visitPrizePending = null;
      }
      state.visits = Math.min(VISITS_MAX, state.visits + 1);
      const visits = state.visits;
      const m = latestMilestoneUpTo(visits);
      if (m <= state.visitPrizesSeen) {
        save();
        return { visits, milestone: null };
      }
      state.visitPrizesSeen = m;
      for (const id of prizesWonBy(m)) if (!state.unlocked.accessories.includes(id)) state.unlocked.accessories.push(id);
      const index = milestoneIndex(m);
      const style = styleFor(index);
      const { id, isNew } = prizeFor(index);
      if (isNew) {
        if (style === 'B') wearNow(id);
        else state.visitPrizePending = id;
      }
      save();
      const { slot } = CATALOG.accessories[id];
      const name = CATALOG.accessories[id].name;
      return { visits, milestone: { visit: m, index, style, prize: { id, name, slot, isNew } } };
    },
    // wearPendingVisitPrize() → the prize id put on, or null when none was
    // pending. The tap on the present in styles A and C.
    /** @returns {string | null} */
    wearPendingVisitPrize() {
      const id = state.visitPrizePending;
      if (id === null) return null;
      state.visitPrizePending = null;
      api.equipAccessory(id);
      save();
      return id;
    },
    /** @param {string} slot @returns {void} */
    unequip(slot) {
      state.equipped[slot] = null;
      save();
    },
    // Every worn accessory off, in one save (Dress up's Remove all accessories).
    /** @returns {void} */
    unequipAll() {
      for (const slot of OUTFIT_SLOTS) state.equipped[slot] = null;
      save();
    },
    // Saved outfits (src/outfits.js). saveOutfit() keeps what the cat has on
    // now → the new outfit's id, or null when there is nothing on, it is
    // already saved, or all five are used.
    /** @returns {string | null} */
    saveOutfit() {
      const wear = wornNow(state.equipped, CATALOG);
      if (canSaveOutfit(state.outfits, wear) !== 'ok') return null;
      const id = nextOutfitId(state.outfits);
      if (!id) return null;
      state.outfits.push({ id, wear });
      save();
      return id;
    },
    // wearOutfit(id) puts the whole outfit on: every slot becomes the
    // outfit's item, or bare. An item she no longer owns (traded away) is
    // left off; the outfit keeps it for when she has it again. → true when
    // the outfit exists.
    /** @param {string} id @returns {boolean} */
    wearOutfit(id) {
      const outfit = state.outfits.find((o) => o.id === id);
      if (!outfit) return false;
      for (const slot of OUTFIT_SLOTS) {
        const item = outfit.wear[slot];
        state.equipped[slot] = item && state.unlocked.accessories.includes(item) ? item : null;
      }
      save();
      return true;
    },
    // One more open of a home screen (src/usage.js). Unknown ids are ignored.
    /** @param {string} id @returns {boolean} */
    noteUse(id) {
      const next = bumpUsage(state.usage, id, state.visits);
      if (next === state.usage) return false;
      state.usage = next;
      save();
      return true;
    },
    /** @param {string} id @returns {boolean} */
    deleteOutfit(id) {
      const i = state.outfits.findIndex((o) => o.id === id);
      if (i < 0) return false;
      state.outfits.splice(i, 1);
      save();
      return true;
    },
    /** @param {string} mode @returns {void} */
    setMapMode(mode) {
      if (mode === 'north' || mode === 'turn') {
        state.mapMode = mode;
        save();
      }
    },
    // The words this save reads in: 'on' or 'off'. Anything else is refused.
    /** @param {string} id @returns {boolean} */
    setWordSet(id) {
      if (id !== 'on' && id !== 'off') return false;
      if (state.wordSet !== id) {
        state.wordSet = id;
        save();
      }
      return true;
    },
    // Only a pickable clan. Touches clanPick.mine and nothing else.
    /** @param {string} id @returns {boolean} */
    setClanPick(id) {
      if (!pickableClans().includes(id)) return false;
      if (state.clanPick.mine !== id) {
        state.clanPick.mine = id;
        save();
      }
      return true;
    },
    // The pick from the cards (design section 7, owner's answer 2). The FIRST
    // pick also opens that land at once, whatever its gate says, and makes it
    // today's walk; a later change of group does neither. A group's id is its
    // land's area id. 'first' | 'changed' | false (refused, as setClanPick).
    /** @param {string} id @returns {boolean | 'changed' | 'first'} */
    pickHome(id) {
      const first = state.clanPick.mine === null;
      if (!api.setClanPick(id)) return false;
      if (!first) return 'changed';
      if (Object.hasOwn(CATALOG.areas, id) && areaShown(CATALOG.areas[id])) {
        if (!state.unlocked.areas.includes(id)) state.unlocked.areas.push(id);
        state.area = id;
        save();
      }
      return 'first';
    },
    // ---- The guided first walk and the hints (state.tutorial) ---------------
    // A hint went up: one more on its count (never past HINT_COUNT_MAX).
    /** @param {string} id @returns {number} */
    countHint(id) {
      if (!HINT_IDS.includes(id)) return 0;
      const n = Math.min(HINT_COUNT_MAX, (state.tutorial.hints[id] ?? 0) + 1);
      if (state.tutorial.hints[id] !== n) {
        state.tutorial.hints[id] = n;
        save();
      }
      return n;
    },
    // She did the thing without being told: that hint is never needed.
    /** @param {string} id @returns {void} */
    knowHint(id) {
      if (!HINT_IDS.includes(id) || state.tutorial.hints[id] === HINT_COUNT_MAX) return;
      state.tutorial.hints[id] = HINT_COUNT_MAX;
      save();
    },
    // Where the guided first walk stands (TUTORIAL_FIRST). For the guided
    // walk itself (step 3 of the build): 'part' when left half way, 'done' at
    // its finish, 'skipped', and null again for "Play the first walk again".
    /** @param {TutorialFirst} v @returns {boolean} */
    setTutorialFirst(v) {
      if (!TUTORIAL_FIRST.includes(v) || state.tutorial.first === v) return false;
      state.tutorial.first = v;
      save();
      return true;
    },
    // The guide cat of the guided first walk, by name (a stray's): the home
    // line of a walk left half way says who is waiting.
    /** @param {string} name @returns {boolean} */
    setTutorialGuide(name) {
      if (!isStrayName(name) || state.tutorial.guide === name) return false;
      state.tutorial.guide = name;
      save();
      return true;
    },
    // The finish gift: TUTORIAL_GIFT points, once per save. Returns the
    // points given (0 the second time, so a replay gives no second gift).
    /** @returns {number} */
    giveTutorialGift() {
      if (state.tutorial.gift === true) return 0;
      state.tutorial.gift = true;
      state.points += TUTORIAL_GIFT;
      state.lifetimePoints += TUTORIAL_GIFT;
      save();
      return TUTORIAL_GIFT;
    },
    // The first camp walk has been shown (or skipped): never again.
    /** @returns {boolean} */
    setTutorialCamp() {
      if (state.tutorial.camp === true) return false;
      state.tutorial.camp = true;
      save();
      return true;
    },
    // The home line pointed at a thing to wear on this visit (nextthing.js
    // rule 8): counted per thing, so after three visits it stops saying so.
    /** @param {unknown} thing @returns {void} */
    noteTold(thing) {
      if (typeof thing !== 'string' || !Object.hasOwn(CATALOG.accessories, thing)) return;
      const t = state.tutorial.told;
      state.tutorial.told = t.thing === thing
        ? { thing, visits: Math.min(TOLD_VISITS_MAX, t.visits + 1) }
        : { thing, visits: 1 };
      save();
    },
    // The partner's pick, cached. A new partner replaces both fields; the same
    // partner with no valid id (an old build) never erases a known pick.
    /** @param {string} partnerId @param {string} id @returns {boolean} */
    setPartnerClanPick(partnerId, id) {
      if (!isPlayerId(partnerId)) return false;
      const pick = isClanId(id) ? id : null;
      const cur = state.clanPick;
      if (cur.partnerId !== partnerId) {
        state.clanPick = { ...cur, partner: pick, partnerId };
      } else if (pick && cur.partner !== pick) {
        state.clanPick = { ...cur, partner: pick };
      } else {
        return false;
      }
      save();
      return true;
    },
    // A place behind a switch that is off cannot be chosen; refusing leaves state.area alone.
    /** @param {string} id @returns {void} */
    setArea(id) {
      if (api.isUnlocked('areas', id) && areaShown(CATALOG.areas[id])) {
        state.area = id;
        save();
      }
    },
    // pickPlace(id) -> 'set' | 'bought' | false. The map's pick: set an owned
    // place, else take it when open and affordable, then report whether it
    // is now state.area (setArea refuses a place behind a switch that is off).
    /** @param {unknown} id @returns {false | 'set' | 'bought'} */
    pickPlace(id) {
      if (typeof id !== 'string' || !Object.hasOwn(CATALOG.areas, id)) return false;
      /** @type {false | 'set' | 'bought'} */
      let outcome = false;
      if (api.isUnlocked('areas', id)) {
        api.setArea(id);
        outcome = 'set';
      } else if (api.buy('areas', id)) {
        api.setArea(id);
        outcome = 'bought';
      }
      return state.area === id ? outcome : false;
    },
    // completeWalk(areaId = state.area) — defaults to the persisted area so
    // every existing call site (which never passed an area) keeps counting
    // whatever area is currently equipped, same as before. main.js's endWalk
    // now passes session.areaId explicitly (Task 7.2 fix): a den walk never
    // persists state.area (areaOverride semantics), so without this the
    // default would silently credit whatever OTHER area was last set via
    // setArea instead of 'den' — inflating that area's walk count (and thus
    // its walks-gated unlocks, e.g. park's "2 walks in neighborhood") every
    // time the freely-repeatable den is visited.
    // v18 Task 1.4: the optional second argument carries per-walk facts worth
    // a lifetime tally. `dusk` is the walk's own duskActive — NOT the raw
    // duskMode the player ticked — because a solo walk only actually turns
    // dusk when the glow collar is equipped, and Night Eyes ("Complete 5 dusk
    // walks") must count walks that were really dark, not walks that were
    // merely requested dark. Defaulted so every pre-v18 call site
    // (completeWalk() / completeWalk(areaId)) keeps behaving exactly as
    // before, incrementing nothing new.
    // `countArea` false (her birthday visit to a place she has not opened,
    // src/birthday.js) leaves that place's walk count as it was.
    /** @param {string} [areaId] @param {WalkOpts} [opts] @returns {void} */
    completeWalk(areaId = state.area, { dusk = false, countArea = true } = /** @type {WalkOpts} */ ({})) {
      if (countArea !== false && state.walks[areaId] >= 0) state.walks[areaId] += 1; // (a place with no count of its own, the Secret Garden, adds nothing)
      // A walk on her home land: the first camp walk has happened.
      if (areaId === state.clanPick.mine) state.tutorial.camp = true;
      if (dusk && state.duskWalks < DUSK_WALKS_MAX) state.duskWalks += 1;
      // R1: every scar fades one step on any completed walk, den too.
      for (const key of Object.keys(state.scars)) {
        const left = fadeScars(state.scars[key]);
        if (left.length > 0) state.scars[key] = left; else delete state.scars[key];
      }
      if (countArea !== false) garden.found(areaId, state.walks[areaId] ?? 0); // a seed packet found on this walk, about one in three outdoors
      state.scarredIntruders = state.scarredIntruders.map((e) => ({ id: e.id, scars: fadeScars(e.scars) })).filter((e) => e.scars.length > 0);
      save();
    },
    ...garden, // the Secret Garden: found (a packet from a walk), takeSeedFind, gardenAct (gardenseeds.js)
    // recordGreet(name, breed, walkStamp) — the ONLY place a greet count ever
    // moves. The lastWalk guard below is once-per-cat-per-walk and it is
    // load-bearing: this path persists to a backend whose record_friend_greet
    // validates the caller's identity and nothing else, so the client-side
    // cap is what stops greet farming. v18's Charmer moves the RUNGS a count
    // lands on and has no reach in here — the accrual lines are untouched.
    /** @param {string} name @param {string} breed @param {string} walkStamp @returns {'met' | 'friend' | 'best' | null} */
    recordGreet(name, breed, walkStamp) {
      const f = state.friends[name] ?? (state.friends[name] = { breed, greets: 0, lastWalk: null });
      if (f.lastWalk === walkStamp) return null;
      f.lastWalk = walkStamp;
      f.greets += 1;
      save();
      // Named off the shared rung table rather than the literals 1/3/6 this
      // used to carry, so it can never disagree with friendLevel below. Still
      // exact equality, i.e. still "this greet landed exactly on a rung";
      // the in-walk toast does not read this return, it uses straycats.js's
      // friendRungCrossed(before, after), which reports the highest rung a
      // step crossed and so also copes with a mid-ladder Charmer unlock.
      const rungs = friendRungs(hasSkill(state, 'charmer'));
      if (f.greets === rungs.met) return 'met';
      if (f.greets === rungs.friend) return 'friend';
      if (f.greets === rungs.best) return 'best';
      return null;
    },
    // friendLevel(name) → 'none' | 'met' | 'friend' | 'best'. v18 CF-4: this
    // hardcoded the base 1/3/6, so a Charmer player got the "BEST friend 💕"
    // toast at four greets while this — and therefore the home-base roster
    // icon (ui/homebase.js) and the best-friend gift roll (game/walk.js) —
    // still said ♥ for the same cat. It now reads the same rung table the
    // toast does.
    /** @param {string} name @returns {FriendLevel} */
    friendLevel(name) {
      const g = state.friends[name]?.greets ?? 0;
      const rungs = friendRungs(hasSkill(state, 'charmer'));
      return g >= rungs.best ? 'best' : g >= rungs.friend ? 'friend' : g >= rungs.met ? 'met' : 'none';
    },
    /** @param {number} points @returns {boolean} */
    recordWalkScore(points) {
      if (points > state.bestWalk) {
        const hadBest = state.bestWalk > 0; state.bestWalk = points; // the first walk has nothing to beat: recorded, not announced
        save();
        return hadBest;
      }
      return false;
    },
    // Start over keeps a copy of what it erases. A save with no lifetime
    // points (a second Start over in a row) never replaces a kept copy.
    /** @returns {void} */
    reset() {
      const raw = readRaw(storage);
      if (raw && !(readBackup(storage, 'reset') && summarizeSaveForPreview(parseOrNull(raw)).lifetimePoints === 0)) {
        writeBackup(storage, 'reset', raw);
      }
      keepMain = false;
      state = defaultState(); adoptCatStats(state); adoptCatRanks(state, true);
      save();
    },
    /** @param {string | null} name @returns {void} */
    setPetName(name) {
      state.petName = name;
      save();
    },
    // recordSighting(type) — increments the journal count for a known
    // critter type; unrecognized types (typos, future-removed types, or a
    // hostile caller) are silently ignored rather than polluting
    // state.journal with keys sanitizeState would strip on next load.
    /** @param {string} type @returns {void} */
    recordSighting(type) {
      if (!JOURNAL_TYPES.includes(type)) return;
      // A crash breadcrumb for the pages that are missions, rides and finds (the animals come first in the list and would crowd the trail out).
      if (!CRITTER_TYPES.includes(type)) crumb(`see:${type}`);
      state.journal[type] = (state.journal[type] ?? 0) + 1;
      save();
    },
    // A new place story's one write, saved when `apply` says it changed something (the lazy host hands in src/placestory/change.js).
    savePlaceStory(/** @type {(s: State) => boolean} */ apply) { const changed = apply(state); if (changed) save(); return changed; },
    // winFairGame(game) — one of the Fairground's three games won (src/fairgames.js).
    // Its journal page counts one more; the FIRST win ever gives its prize:
    // owned from now on (rebuilt from the page on every load), and put on if
    // she wears nothing in that slot. Returns { first, prize, worn }: `prize`
    // is the accessory id on a first win, else null.
    /** @param {string} game @returns {FairWinResult} */
    winFairGame(game) {
      if (!FAIR_GAME_IDS.includes(game)) return { first: false, prize: null, worn: false };
      const page = gameJournalId(game);
      const before = state.journal[page];
      const first = !(Number.isFinite(before) && before > 0);
      state.journal[page] = (first ? 0 : before) + 1;
      const id = FAIR_PRIZES[game];
      let worn = false;
      if (!state.unlocked.accessories.includes(id)) state.unlocked.accessories.push(id);
      if (first) {
        const { slot } = CATALOG.accessories[id];
        if (state.equipped[slot] == null) { state.equipped[slot] = id; worn = true; }
      }
      save();
      return { first, prize: first ? id : null, worn };
    },
    // recordFoundWear(id) — a found outfit picked up on a walk (src/foundwear/).
    // Owned from now on: kept in foundWear (rebuilt into owned on every load)
    // and in unlocked.accessories, in one save(). Never put on. True when she
    // did not own it before; a shop or prize id, or junk, is false and writes
    // nothing.
    /** @param {unknown} id @returns {boolean} */
    recordFoundWear(id) {
      if (typeof id !== 'string' || !Object.hasOwn(CATALOG.accessories, id) || !CATALOG.accessories[id].find) return false;
      const isNew = !state.unlocked.accessories.includes(id);
      const inRecord = state.foundWear.includes(id);
      if (!isNew && inRecord) return false;
      if (!inRecord) state.foundWear.push(id);
      if (isNew) state.unlocked.accessories.push(id);
      save();
      return isNew;
    },
    ...holidayApi(() => state, () => save(), HOLIDAY_AREAS, CATALOG.accessories), // earnHolidayPiece, recordHolidayFind, recordWinterSparks (src/foundwear/holidayapi.js)
    // recordFeat(type) — v18. Bumps the lifetime tally for one discovery
    // type by one. Its PRIMARY caller is pay() in discoveries.js, the single
    // funnel every award() / awardOnce() in the game already passes through.
    // Deliberately not scattered across the ~45 award call sites — one hook
    // point means a new award type becomes a lifetime counter for free and
    // no call site can forget to tally.
    //
    // Awards routed through pay() inherit the discovery log's per-walk
    // repeat caps (awardOnce is once per key per walk, recordGreet's
    // lastWalk guard is once per cat per walk), so those feats cannot be
    // farmed by holding one key down.
    //
    // Four tallies are NOT inside pay(): the feats.perch tally in
    // game/interactions.js and the feats.race tally in main.js, both of
    // which count something no award type means on its own. Neither gets the
    // cap for free — each must gate itself on its neighbouring awardOnce()
    // returning non-zero, which is exactly the same per-walk dedup. An
    // ungated call here IS farmable: the first version of the perch tally
    // fired on every landing, so re-climbing one perch 100 times bought two
    // traversal abilities (fixed at the v18 final review; test/
    // interactions.test.js' "the perch tally is not farmable" drives the real
    // doPounceOrClimb 100 times to hold that shut). If you add another
    // out-of-band tally that buys something cheap to repeat, gate it the
    // same way.
    //
    // The other two, feats.cross and feats.leap (Rooftops step 5, ruling
    // R11, via traversallive.js traversalTally), are deliberately NOT gated:
    // practice is the point (Tightrope Tail and Long Leap are earned by
    // walking 20 crossings and landing 15 leaps, the same plank twenty times
    // if she likes), nothing is paid for them, and a crossing or a leap takes
    // seconds of the child's own play, so there is nothing to farm.
    //
    // Unknown types are ignored rather than stored: state.feats' key
    // vocabulary is exactly AWARDS' keys, so anything else would just be
    // dropped again by sanitizeFeats on the next load.
    /** @param {unknown} type @param {boolean} [again] @param {string} [key] @returns {void} */
    recordFeat(type, again, key) {
      if (typeof type !== 'string' || !FEAT_TYPES.has(type)) { if (type === 'errand') { growSeam.feat?.(state, type, again, key); save(); } return; } // an errand grows stats, saved tally or not
      const cur = asFiniteNonNegInt(state.feats[type], 0);
      if (cur >= FEAT_COUNT_MAX) return;
      state.feats[type] = cur + 1; growSeam.feat?.(state, type, again, key); // cat stats grow from the same stream (src/catstats/grow.js)
      save();
    },
    // recordSkillUnlocks(ids) → the ids NEWLY added to state.skills, in catalog
    // order (v18 Task 1.4). The one writer is writeSkills (src/skillwrites.js).
    /** @param {unknown} ids @returns {string[]} */
    recordSkillUnlocks(ids) {
      const added = writeSkills(state, ids);
      if (added.length > 0) save();
      return added;
    },
    // ---------------------------------------------------------------------
    // v18 Task 3.2 — Gift Paws. Three tiny methods over state.gifts.
    //
    // They live here rather than in gifts.js for the same reason every other
    // save mutation does: this module owns `state` and is the only thing
    // that calls save(). gifts.js is the world/render half and never writes.
    //
    // The list is the SAVE's list, not the walk's: a gift left in the park
    // is still there next week, and the same gift is visible on every walk
    // in that area until something finds it.
    // ---------------------------------------------------------------------

    // giftsIn(area) → the gifts stashed in one area, as fresh objects the
    // caller may keep. Returns [] for an unknown area (including 'den') and
    // for a state whose gifts field somehow isn't an array.
    /** @param {unknown} area @returns {Gift[]} */
    giftsIn(area) {
      if (typeof area !== 'string' || !Array.isArray(state.gifts)) return [];
      return state.gifts.filter((g) => g?.area === area).map((g) => ({ area: g.area, spot: g.spot }));
    },

    // leaveGift(area, spot) → bool. False (and no write) when the area id is
    // unknown, the spot id is missing/oversized, a gift is already stashed
    // at that spot, or the cap is full — so the caller can gate its toast
    // and its award on "a gift was actually left".
    //
    // The same validation as sanitizeGifts, applied on the way IN as well as
    // on the way out: a field that is only cleaned at load time spends the
    // rest of the session dirty.
    /** @param {unknown} area @param {unknown} spot @returns {boolean} */
    leaveGift(area, spot) {
      if (typeof area !== 'string' || !KNOWN_AREA_IDS.has(area)) return false;
      if (typeof spot !== 'string' || spot.length === 0 || spot.length > 40) return false;
      if (!Array.isArray(state.gifts)) state.gifts = [];
      if (state.gifts.length >= GIFTS_MAX) return false;
      if (state.gifts.some((g) => g?.area === area && g?.spot === spot)) return false;
      state.gifts.push({ area, spot });
      save();
      return true;
    },

    // claimGift(area, spot) → bool — a visitor found it; the gift is gone.
    // False when there was nothing there, so the finder's award can be
    // gated on an actual find and a double call (two frames inside the
    // proximity radius) cannot pay twice.
    /** @param {unknown} area @param {unknown} spot @returns {boolean} */
    claimGift(area, spot) {
      if (!Array.isArray(state.gifts)) return false;
      const i = state.gifts.findIndex((g) => g?.area === area && g?.spot === spot);
      if (i < 0) return false;
      state.gifts.splice(i, 1);
      save();
      return true;
    },
    // ---------------------------------------------------------------------
    // v21 Stream 3b — private marks. Three methods over state.marks, shaped
    // like giftsIn/leaveGift/claimGift: this module owns `state` and is the
    // only thing that calls save(); marks.js is the pure rules half. Each
    // validates on the way IN (marks.js refuses a bad area or mark) and saves
    // only when something changed, returning whether it did.
    //
    // marksIn(area) → the area's marks, oldest to newest, as fresh objects a
    // caller may sort or edit without touching the save.
    /** @param {unknown} area @returns {Mark[]} */
    marksIn(area) {
      if (typeof area !== 'string' || !MARK_AREAS.includes(area)) return [];
      const list = state.marks?.[area];
      return Array.isArray(list) ? list.map((m) => ({ ...m })) : [];
    },

    // addMark(area, mark) → bool. See marks.addMark: a re-mark refreshes, the
    // oldest beyond the cap falls off, nothing else is ever removed.
    /** @param {string} area @param {Mark} mark @returns {boolean} */
    addMark(area, mark) {
      const r = addMarkTo(state.marks, area, mark);
      if (!r.changed) return false;
      state.marks = r.marks;
      save();
      return true;
    },

    // contestMark(area, key) → bool. Flags a mark contested; never deletes one.
    /** @param {string} area @param {string} key @returns {boolean} */
    contestMark(area, key) {
      const r = contestMarkIn(state.marks, area, key);
      if (!r.changed) return false;
      state.marks = r.marks;
      save();
      return true;
    },

    // ---------------------------------------------------------------------
    // v20 Ruffled Fur — the persisted grudge. Three tiny methods over
    // state.grudges, shaped exactly like the giftsIn/leaveGift/claimGift
    // trio above and here for the same reason: this module owns `state` and
    // is the only thing that calls save(). enemies.js is the rules half and
    // never writes.
    //
    // Every one of them returns a boolean that means "the save actually
    // changed", so the call site can gate its toast, its award and its
    // name-tag repaint on a real transition. That is the v18 feats.perch
    // lesson (interactions.test.js:255): a tally sitting NEXT TO an award
    // rather than BEHIND it is farmable. Nothing here pays points, but the
    // reconciliation beat does, and it must gate on forgiveGrudge's return.
    // ---------------------------------------------------------------------

    // hasGrudge(name) → bool. Delegates to enemies.bearsGrudge so the live
    // save and a loose payload answer the same question the same way.
    /** @param {unknown} name @returns {boolean} */
    hasGrudge(name) {
      return bearsGrudge(state, name);
    },

    // grudgeNames() → a fresh array of the names this save is cross with,
    // for the home-base roster. Fresh (like giftsIn) so a caller may sort or
    // splice it without reaching into the save.
    /** @returns {string[]} */
    grudgeNames() {
      return Array.isArray(state.grudges) ? state.grudges.slice() : [];
    },

    // recordGrudge(name) → bool — this cat is now cross with you. False (and
    // no write) for an unusable name, a cat that is ALREADY cross, or a full
    // table, so a second call for the same cat is a no-op and the rupture
    // beat cannot double-fire.
    //
    // The same validation as sanitizeGrudges, applied on the way IN as well
    // as on the way out: a field that is only cleaned at load time spends
    // the rest of the session dirty.
    //
    // No eligibility rules live here. The strays-only rule (never the family
    // pets or ghost visitors) and D5 (a `friend`/`best` cat is immune) are
    // decided by enemies.shouldTurnHostile at the greet site; this method is
    // the writer, not the judge.
    /** @param {unknown} name @returns {boolean} */
    recordGrudge(name) {
      if (!isGrudgeName(name)) return false;
      if (!Array.isArray(state.grudges)) state.grudges = [];
      if (state.grudges.length >= GRUDGES_MAX) return false;
      if (state.grudges.includes(name)) return false;
      state.grudges.push(name);
      save();
      return true;
    },

    // forgiveGrudge(name) → bool — the gift landed; the grudge is gone. False
    // when there was nothing to forgive, so the reconciliation award cannot
    // pay twice (two frames inside the offer radius, or a second gift to a
    // cat that already softened) and the caller knows whether to repaint the
    // name tag.
    /** @param {string} name @returns {boolean} */
    forgiveGrudge(name) {
      if (!Array.isArray(state.grudges)) return false;
      const i = state.grudges.indexOf(name);
      if (i < 0) return false;
      state.grudges.splice(i, 1);
      save();
      return true;
    },
    // recordGolden(id) → bool — records a newly found golden mouse. Returns
    // false (no-op) for an id that doesn't match GOLD_ID_PATTERN or one
    // already recorded, so callers can gate a "new find" toast on the
    // return value.
    /** @param {unknown} id @returns {boolean} */
    recordGolden(id) {
      if (typeof id !== 'string' || !GOLD_ID_PATTERN.test(id) || state.golden.includes(id)) return false;
      state.golden.push(id);
      save();
      return true;
    },
    // recordStreakWalk(todayStr) → { count, bonus } — todayStr is a
    // YYYY-MM-DD string from the caller's local walk-completion clock.
    // Same day as last recorded walk: streak count unchanged, bonus 0 (no
    // double-dipping same-day walks). Exactly one UTC calendar day after
    // the last recorded date: streak continues, count+1. Anything else
    // (first ever walk, or a gap): streak resets to 1. bonus is
    // min(5*count, 25), awarded only when the day actually changed — the
    // caller is responsible for adding bonus to points so it can show the
    // toast itself rather than this module reaching into addPoints.
    /** @param {string} todayStr @returns {{ count: number, bonus: number }} */
    recordStreakWalk(todayStr) {
      const { last, count } = state.streak;
      if (last === todayStr) {
        return { count, bonus: 0 };
      }
      const consecutive = last != null && (ymdToUTCms(todayStr) - ymdToUTCms(last) === 86400000);
      const newCount = consecutive ? count + 1 : 1;
      const bonus = Math.min(5 * newCount, 25);
      state.streak = { last: todayStr, count: newCount };
      save();
      return { count: newCount, bonus };
    },
    // setKittenStage(n) — clamps to 0..3 and is monotonic: a lower/equal
    // stage than the current one is ignored, so a stale or out-of-order
    // call (e.g. two quest branches racing) can never regress growth.
    /** @param {unknown} n @returns {void} */
    setKittenStage(n) {
      const v = asFiniteNonNegInt(n, undefined);
      if (v === undefined) return;
      const bounded = Math.min(3, v);
      if (bounded > state.kitten.stage) {
        state.kitten.stage = bounded;
        save();
      }
    },
    // recordRace(dateStr, areaId, ms) → { isBest } — dateStr/areaId identify
    // TODAY's course (race.js's raceCourse derives the actual 5 waypoints
    // from exactly this date+area pair), so a new date OR a new area means a
    // genuinely different course, not a comparison against an old one — the
    // stored best resets outright. Same date+area: keep whichever ms is
    // smaller (faster), same "is this actually better" logic as
    // recordWalkScore's > check, just inverted (lower is better for a timer).
    /** @param {string} dateStr @param {string} areaId @param {number} ms @returns {{ isBest: boolean }} */
    recordRace(dateStr, areaId, ms) {
      const r = state.race;
      if (r.date === dateStr && r.area === areaId && r.bestMs != null && r.bestMs <= ms) {
        return { isBest: false };
      }
      state.race = { date: dateStr, area: areaId, bestMs: ms };
      save();
      return { isBest: true };
    },
    // ---------------------------------------------------------------------
    // v21 Stream 2 — the shared colony. colony.js holds the rules and the
    // sanitizer; these are its writers, here because this module owns `state`
    // and is the only thing that calls save(). Every one of them leaves
    // state.colony in sanitized shape, and none pays points (spec §4 anti-goal:
    // no whisker points for any colony action).
    // ---------------------------------------------------------------------

    // colonyMembers() → 1 | 2. Two only while linked to a partner (both the
    // colony id and the partner present). It is what switches the shy rule
    // on, so a solo player is never stuck waiting for a second feeder.
    /** @returns {1 | 2} */
    colonyMembers() {
      return state.colony.id !== null && state.colony.partner !== null ? 2 : 1;
    },

    // feedColonyCat({ name, by, walk, area, x, z }) → { result, tamedNow,
    // progress }. The head start counts greets from BEFORE this walk: the
    // greet that made feeding possible on this walk has already been recorded
    // (state.friends[name].lastWalk === walk), so it is taken back out —
    // otherwise meeting a cat for the first time would already be a head
    // start. Saves only when feedCat says 'ok'; any refusal ('bad' for a
    // non-stray name, unknown area, bad id/stamp or spot) writes nothing.
    // `friends` is read with an own-property check, so '__proto__' and other
    // inherited keys read as strangers (and are refused as 'bad' anyway).
    /** @param {FedCat} [fed] @returns {ColonyFeedResult} */
    feedColonyCat({ name, by, walk, area, x, z } = /** @type {FedCat} */ ({})) {
      const f = isStrayName(name) && Object.hasOwn(state.friends, /** @type {string} */ (name)) ? state.friends[/** @type {string} */ (name)] : null;
      const greets = asFiniteNonNegInt(f?.greets, 0);
      const prior = Math.max(0, greets - (f && f.lastWalk === walk ? 1 : 0));
      const r = feedCat(state.colony, { name, by, walk, area, x, z, head: headStartFor(prior) },
        { members: api.colonyMembers(), now: Date.now() });
      if (r.result === 'ok') {
        state.colony = r.colony;
        // Solo, the local data IS the whole truth, so settle now. Paired, this
        // device may hold a feed its partner has not seen, and a verdict
        // written from it could disagree with theirs forever: wait for the
        // next merge instead.
        if (api.colonyMembers() === 1) settleRoles(state.colony);
        save();
      }
      return { result: r.result, tamedNow: r.tamedNow, progress: r.progress };
    },

    // mergeColonySnapshot(remote) — fold the server's snapshot ({ id,
    // partner, cats, feeds, trades }) into the local colony, add-only (see
    // colony.mergeColony for the conflict policy). The remote is sanitized
    // inside the merge, so a hostile snapshot can add only valid things and
    // can remove or un-tame nothing. No write when nothing changed.
    // A remote that isn't a plain object with a valid colony id is ignored
    // outright: mergeColony takes id/partner/trades from the remote, so a
    // failed or garbage response would otherwise clear the colony link.
    /** @param {Untrusted} remote @returns {void} */
    mergeColonySnapshot(remote) {
      if (!remote || typeof remote !== 'object' || Array.isArray(remote) || !isColonyId(remote.id)) return;
      const next = mergeColony(state.colony, remote, { knownItems: KNOWN_ACCESSORY_IDS });
      // A paired device's only trustworthy moment to settle is right after
      // absorbing the partner's data, so settle on EVERY validated merge,
      // even one that changes nothing: a device whose verdicts were just reset
      // at pairing must not wait for an unrelated colony change. A remote that
      // failed validation returned above and settles nothing.
      const unchanged = JSON.stringify(next) === JSON.stringify(state.colony);
      if (!unchanged) state.colony = next;
      const rolesChanged = settleRoles(state.colony);
      if (!unchanged || rolesChanged) save();
    },

    // ensureClanName(playerId): mint the name from the player's own id if none
    // is set. A no-op once a name exists.
    /** @param {unknown} playerId @returns {void} */
    ensureClanName(playerId) {
      if (state.clan.name !== null) return;
      // clanTitleFor falls back to a default title for an unusable seed; here
      // that would mint a name from nothing, so refuse non-string/empty ids.
      if (typeof playerId !== 'string' || playerId === '') return;
      const word = clanWordOfTitle(clanTitleFor(playerId));
      if (word === null) return;
      state.clan = { name: clanTitleOfWord(word), word, adopted: state.clan.adopted };
      save();
    },

    // adoptClanName(name): take the pair's shared name, the one minted from
    // the smaller of the two player ids (R23). Both devices call it on every
    // successful paired sync; the device whose own id is smaller adopts its
    // own name. Invalid names are ignored, and it is a no-op once adopted.
    /** @param {string} name @returns {void} */
    adoptClanName(name) {
      const word = clanWordOfTitle(name);
      if (state.clan.adopted || word === null) return;
      state.clan = { name: clanTitleOfWord(word), word, adopted: true };
      save();
    },

    // setColonyLink({ id, partner }) — record the colony id and partner
    // after pairing or a pull, sanitized like everything else. An OMITTED
    // field (undefined) keeps its current value, so updating just the partner
    // can't drop the id; an explicit null clears it, which is how a pull that
    // finds the owner unpaired us unlinks ({ id: null, partner: null }). The
    // cats and feeds are never touched.
    /** @param {ColonyLink} [link] @returns {void} */
    setColonyLink({ id, partner } = /** @type {ColonyLink} */ ({})) {
      const c = state.colony;
      state.colony = sanitizeColony({ ...c,
        id: id === undefined ? c.id : id,
        partner: partner === undefined ? c.partner : partner,
      }, { knownItems: KNOWN_ACCESSORY_IDS });
      // A NEW pairing (the id becomes a different, real id) forgets the stored
      // verdicts so both devices re-settle from the merged, shared colony at
      // the next merge. settleRoles' strictly-earlier rule is what makes the
      // two devices converge (the first to merge has not seen the partner's
      // solo history yet); the reset just starts both from the shared colony
      // instead of a solo verdict. This mirrors spec §6.6's clan name, which
      // also changes once, visibly, at pairing. It is a separate event from
      // settling: re-linking to the SAME id resets nothing, and an unlink
      // (id -> null) is not a new pairing, so it keeps what was settled.
      if (state.colony.id !== null && state.colony.id !== c.id) {
        state.clanRoles = sanitizeClanRoles(null);
      }
      save();
    },

    // settleColonyTaming(me) → the names tamed by this call. colony.settleTaming
    // under the current member count and clock: a full, untamed bar that no
    // longer waits for a second feeder (after the owner unpaired us, or once
    // the partner has not fed any cat for SHY_PARTNER_DAYS) and that `me` has
    // fed is tamed by `me`, so no cat is ever stuck full. Saves only when
    // something settled.
    /** @param {string} me @returns {string[]} */
    settleColonyTaming(me) {
      const r = settleTaming(state.colony, me, { members: api.colonyMembers(), now: Date.now() });
      if (r.settled.length > 0) state.colony = sanitizeColony(r.colony, { knownItems: KNOWN_ACCESSORY_IDS });
      // Solo only. colonysync calls this on EVERY sync cycle, including after
      // a pull that failed or went offline, and those paths never unlink, so
      // a paired device here may hold feeds its partner has not seen. A paired
      // device settles roles only inside mergeColonySnapshot, right after
      // absorbing the partner's data.
      const rolesChanged = api.colonyMembers() === 1 && settleRoles(state.colony);
      if (r.settled.length > 0 || rolesChanged) save();
      return r.settled.map((s) => s.name);
    },

    // settleClanRoles(colony) — settle the verdicts from `colony` by the same
    // rule as settleRoles: a set verdict moves only to a strictly earlier
    // pick, so adding a cat or a feed later cannot displace the incumbent.
    // Nothing is written while no cat qualifies. Saves only when something
    // was written. TEST-ONLY: no src/ module calls it (src settles inside
    // mergeColonySnapshot and settleColonyTaming, per R12a′); the role tests
    // use it to settle from a hand-built colony.
    /** @param {Colony} colony @returns {void} */
    settleClanRoles(colony) {
      if (settleRoles(colony)) save();
    },

    // dressColonyCat(name, item, me) → bool. Only the cat's FINDER may dress
    // it, and only with an accessory they own; null takes the accessory off.
    // The item stays in the wardrobe (dressing is showing, not giving away).
    /** @param {string} name @param {string | null} item @param {string} me @returns {boolean} */
    dressColonyCat(name, item, me) {
      if (!isStrayName(name)) return false;
      const cat = state.colony.cats.find((c) => c.name === name);
      if (!cat || typeof me !== 'string' || cat.finder !== me) return false;
      if (item !== null && (typeof item !== 'string' || !KNOWN_ACCESSORY_IDS.has(item)
        || !state.unlocked.accessories.includes(item))) return false;
      state.colony = { ...state.colony, cats: state.colony.cats.map((c) => (c.name === name ? { ...c, wear: item } : c)) };
      save();
      return true;
    },

    // applyColonyTrades(me) → the trades applied by THIS call, in id order.
    // An accepted trade naming me is applied exactly once, ever: its id goes
    // into colony.tradesApplied, which is persisted and survives a reload.
    // For each one: the outgoing item leaves unlocked.accessories unless it is
    // a starter or a visit prize (neither can ever be traded away). Any equipped
    // slot holding it is cleared, and so is the `wear` of any colony cat I
    // found. The incoming item is added if it is a known accessory and not a prize. All of it
    // lands in one save(); with nothing to do there is no write.
    /** @param {string} me @returns {Colony['trades']} */
    applyColonyTrades(me) {
      const done = new Set(state.colony.tradesApplied);
      const applied = [];
      let owned = state.unlocked.accessories.slice();
      const equipped = { ...state.equipped };
      // Colony cats of mine dressed in an item I trade away: they take it off
      // (the partner must not see my cat wearing what I no longer own).
      let cats = state.colony.cats;
      for (const t of [...state.colony.trades].sort((a, b) => a.id - b.id)) {
        if (done.has(t.id)) continue;
        const eff = tradeEffect(t, me);
        if (!eff) continue;
        if (isTradeableAccessory(eff.remove) && owned.includes(eff.remove)) {
          owned = owned.filter((id) => id !== eff.remove);
          for (const slot of Object.keys(equipped)) {
            if (slot !== 'cat' && slot !== 'custom' && equipped[slot] === eff.remove) equipped[slot] = null;
          }
          if (cats.some((c) => c.finder === me && c.wear === eff.remove)) {
            cats = cats.map((c) => (c.finder === me && c.wear === eff.remove ? { ...c, wear: null } : c));
          }
        }
        if (KNOWN_ACCESSORY_IDS.has(eff.add) && !isPrizeAccessory(eff.add) && !owned.includes(eff.add)) owned.push(eff.add);
        done.add(t.id);
        applied.push({ ...t });
      }
      if (applied.length === 0) return [];
      state.unlocked.accessories = owned;
      state.equipped = equipped;
      state.colony = sanitizeColony({ ...state.colony, cats,
        tradesApplied: [...state.colony.tradesApplied, ...applied.map((t) => t.id)] },
      { knownItems: KNOWN_ACCESSORY_IDS });
      save();
      return applied;
    },

    // grantColonyRewards() → the accessory ids newly unlocked by this call.
    // Each due milestone (colony.rewardsDue) is recorded in colony.rewarded
    // even when its item is null (all three already owned), so it never
    // fires again — the reward toast cannot repeat.
    /** @returns {string[]} */
    grantColonyRewards() {
      const due = rewardsDue(state.colony, state.unlocked.accessories);
      if (due.length === 0) return [];
      const items = [];
      for (const { item } of due) {
        if (item && KNOWN_ACCESSORY_IDS.has(item) && !state.unlocked.accessories.includes(item)) {
          state.unlocked.accessories.push(item);
          items.push(item);
        }
      }
      state.colony = sanitizeColony({ ...state.colony, rewarded: [...state.colony.rewarded, ...due.map((d) => d.id)] },
        { knownItems: KNOWN_ACCESSORY_IDS });
      save();
      return items;
    },

    // markColonySeen(ymd, shown?) — the "while you were out" card was read.
    // Without `shown`: record every current feed key, tamed cat and trade id,
    // plus the day (a YYYY-MM-DD string; anything else leaves the stored day
    // alone). With `shown` ({ feedKeys, tamed, trades, day }, as colonyNews
    // returns it as `seen`): record ONLY what the card displayed, merged into
    // what was already seen (the sanitizer dedupes and applies the caps), so
    // anything that arrived while the card sat open stays unread.
    /** @param {unknown} ymd @param {ColonyShown} [shown] @returns {void} */
    markColonySeen(ymd, shown) {
      const c = state.colony;
      const okDay = (d) => typeof d === 'string' && YMD_PATTERN.test(d);
      let seen;
      if (shown && typeof shown === 'object' && !Array.isArray(shown)) {
        const list = (v) => (Array.isArray(v) ? v : []);
        seen = {
          feedKeys: [...c.seen.feedKeys, ...list(shown.feedKeys)],
          tamed: [...c.seen.tamed, ...list(shown.tamed)],
          trades: [...c.seen.trades, ...list(shown.trades)],
          day: okDay(shown.day) ? shown.day : c.seen.day,
        };
      } else {
        seen = {
          feedKeys: c.feeds.map(feedKey),
          tamed: c.cats.filter((k) => k.tamedBy !== null).map((k) => k.name),
          trades: c.trades.map((t) => t.id),
          day: okDay(ymd) ? ymd : c.seen.day,
        };
      }
      state.colony = sanitizeColony({ ...c, seen }, { knownItems: KNOWN_ACCESSORY_IDS });
      save();
    },
    // replaceFromPayload(rawSaveObject) — used by cloud "Load from cloud":
    // writes the raw object straight to storage under the save key, then
    // reloads live state through the SAME loadState() the constructor uses,
    // so a v2-format cloud payload migrates exactly like a normal v2 save
    // would on next boot instead of needing its own migration logic here.
    //
    // Visits are the exception to "replace": the count and visitPrizesSeen
    // keep the larger of local and loaded, so an older cloud save never makes
    // the count go down, and every prize the kept visitPrizesSeen has won is
    // owned again (sanitizeState rebuilt only the loaded value's).
    //
    // Found outfits are the same: foundWear keeps every outfit either side
    // found, this device's first, and each is owned again.
    /** @param {Untrusted} rawSaveObject @returns {boolean} */
    replaceFromPayload(rawSaveObject) {
      const localFound = state.foundWear;
      const localEvents = state.events;
      const localHolidays = state.holidays;
      const localHolidayFinds = state.holidayFinds, localMonthly = state.monthly;
      const localVisits = state.visits;
      const localSeen = state.visitPrizesSeen;
      const localCustomCats = state.customCats, localMoreSlots = state.moreCatSlots;
      const localOutfits = state.outfits, localUsage = state.usage, localFights = state.fightsWon, localMoves = state.fightMoves;
      // A save this build cannot read (a newer build's, or not a save) is refused before anything is written.
      if (!readableSave(rawSaveObject)) return false;
      // What this device had is kept first, so the load can be undone: no copy, no load (as restoreBackup).
      const before = readRaw(storage);
      if (before && !writeBackup(storage, 'cloud', before)) return false;
      try {
        storage.setItem(SAVE_KEY, JSON.stringify(rawSaveObject));
      } catch (err) {
        console.warn('Whisker Walk: could not write cloud save', err);
        note('cloud', err);
        return false; // the save on this device is as it was
      }
      const loaded = loadState(storage);
      if (loaded.failed) { try { if (before) storage.setItem(SAVE_KEY, before); else storage.removeItem?.(SAVE_KEY); } catch (err) { note('save', err); } return false; }
      adopt(loaded);
      state.visits = Math.max(localVisits, state.visits);
      state.visitPrizesSeen = Math.max(localSeen, state.visitPrizesSeen);
      // A payload from an older build has no customCats key: keep this phone's.
      if (!(isPlainObject(rawSaveObject) && Object.hasOwn(rawSaveObject, 'customCats'))) {
        state.customCats = localCustomCats;
        state.equipped.custom = null;
      }
      // Slots she paid for stay paid for, whichever side bought them.
      state.moreCatSlots = localMoreSlots || state.moreCatSlots;
      // The same for saved outfits: an older build's payload has none to give.
      if (!(isPlainObject(rawSaveObject) && Object.hasOwn(rawSaveObject, 'outfits'))) state.outfits = localOutfits;
      // Usage counts never go down: the larger of this device's and the save's.
      state.usage = mergeUsage(localUsage, state.usage);
      for (const id of prizesWonBy(state.visitPrizesSeen)) {
        if (!state.unlocked.accessories.includes(id)) state.unlocked.accessories.push(id);
      }
      state.foundWear = sanitizeFoundWear([...localFound, ...state.foundWear]);
      for (const id of state.foundWear) {
        if (!state.unlocked.accessories.includes(id)) state.unlocked.accessories.push(id);
      }
      // Gift events likewise: this device's are kept, and their outfits owned.
      state.events = sanitizeEvents([...localEvents, ...state.events]);
      for (const ev of state.events) {
        for (const id of eventWear(ev)) if (!state.unlocked.accessories.includes(id)) state.unlocked.accessories.push(id);
      }
      // Holiday pieces likewise: either side's earned bits are kept, and their pieces owned.
      state.holidays = mergeHolidays(localHolidays, state.holidays);
      state.holidayFinds = mergeHolidayFinds(localHolidayFinds, state.holidayFinds, HOLIDAY_AREAS); state.monthly = mergeMonthly(localMonthly, state.monthly); // a monthly find kept on either side stays
      for (const id of holidayPiecesOwned(state.holidays)) {
        if (!state.unlocked.accessories.includes(id)) state.unlocked.accessories.push(id);
      }
      // R3: fights won never go down and moves are never taken away.
      state.fightsWon = Math.max(localFights, state.fightsWon);
      const earned = earnedMoves(state.fightsWon);
      state.fightMoves = FIGHT_MOVE_IDS.filter((id) => localMoves.includes(id) || state.fightMoves.includes(id) || earned.includes(id));
      // A move this phone already had is not new to her.
      pendingMoves = pendingMoves.filter((id) => !localMoves.includes(id));
      // A cat that has walked or earned is not a new player, whatever its save says about the guide
      // (cat login M5.3): no guide cat meets a loaded cat on its next walk.
      if (state.tutorial.first === null && (Object.values(state.walks).some((n) => n > 0) || state.lifetimePoints > 0 || state.points > 0)) state.tutorial.first = 'old';
      save();
      return true;
    },
    // applyMerged(mergedSave) — a linked device's catch-up (src/catmerge.js):
    // the merged save replaces this one, through the same loadState a boot
    // uses. What was here is kept first as the 'merge' copy, once a day (the
    // first catch-up of a day keeps the save the day started with). Nothing is
    // applied over a newer version's save. Returns whether the save changed.
    /** @param {Untrusted} merged @returns {boolean} */
    applyMerged(merged) {
      if (keepMain || !isPlainObject(merged)) return false;
      const before = readRaw(storage);
      if (before) {
        const kept = readBackup(storage, 'merge');
        const day = (ms) => new Date(ms).toISOString().slice(0, 10);
        if (!kept || kept.at === null || day(kept.at) !== day(Date.now())) writeBackup(storage, 'merge', before);
      }
      try {
        storage.setItem(SAVE_KEY, JSON.stringify(merged));
      } catch (err) {
        console.warn('Whisker Walk: could not write merged save', err);
        note('cloud', err);
        return false;
      }
      const loaded = loadState(storage);
      if (loaded.failed) {
        try { if (before) storage.setItem(SAVE_KEY, before); } catch (err) { note('save', err); }
        return false;
      }
      adopt(loaded);
      settleRoles(state.colony);
      save();
      return true;
    },
    // The backups that exist, for the Cloud save sheet: [{ kind, at, newer,
    // restorable, points, lifetimePoints }]. `at` is ms or null; the numbers
    // are null when the copy is not a save at all.
    /** @returns {BackupInfo[]} */
    backupInfo() {
      const out = [];
      for (const kind of Object.keys(BACKUP_KEYS)) {
        const b = readBackup(storage, kind);
        if (!b) continue;
        const parsed = parseOrNull(b.raw);
        const s = isPlainObject(parsed) ? summarizeSaveForPreview(parsed) : null;
        out.push({
          kind, at: b.at, newer: newerSave(parsed), restorable: readableSave(parsed),
          points: s ? s.points : null, lifetimePoints: s ? s.lifetimePoints : null,
        });
      }
      return out;
    },
    // Put one backup back as the save, through the same loadState a boot
    // uses. The save it replaces is kept as the 'restore' copy first (so a
    // restore can be undone); if that copy cannot be kept, nothing changes.
    // A used copy is cleared; restoring 'restore' itself swaps the two.
    // Returns whether the save was replaced.
    /** @param {string} kind @returns {boolean} */
    restoreBackup(kind) {
      if (!Object.hasOwn(BACKUP_KEYS, kind)) return false;
      const b = readBackup(storage, kind);
      if (!b || !readableSave(parseOrNull(b.raw))) return false;
      const before = readRaw(storage);
      if (before && before !== b.raw && !writeBackup(storage, 'restore', before)) return false;
      // Undoing a Load from cloud puts the cat key and the cloud link back with
      // the save, or none of them (catkey.js). Other kinds leave the key alone.
      const key = kind === 'cloud' ? useCatKeyBackup(storage) : { ok: true, changed: false, undo: null };
      if (!key.ok) return false;
      const putKeyBack = () => { if (key.undo) applyKeyState(storage, key.undo); };
      try {
        storage.setItem(SAVE_KEY, b.raw);
      } catch (err) {
        console.warn('Whisker Walk: could not restore save backup', err);
        note('save', err);
        putKeyBack();
        return false;
      }
      const loaded = loadState(storage);
      if (loaded.failed) {
        try {
          if (before) storage.setItem(SAVE_KEY, before); else storage.removeItem?.(SAVE_KEY);
        } catch (err) {
          console.warn('Whisker Walk: could not put the save back', err);
          note('save', err);
        }
        putKeyBack();
        return false;
      }
      if (kind !== 'restore') removeBackup(storage, kind);
      if (kind === 'cloud') dropCatKeyBackup(storage);
      if (key.changed) keyChanged = true; forgetSyncBase(storage); // the catch-up's base was this save's, not the restored one's
      adopt(loaded);
      return true;
    },
    standDown() { keepMain = true; }, // another tab saved this cat (src/othertab.js): this one writes nothing more
    // True once after an Undo that changed this device's cat id or secret: the
    // page reads both at boot, so the caller reloads. Then false.
    /** @returns {boolean} */
    takeKeyChanged() {
      const was = keyChanged;
      keyChanged = false;
      return was;
    },
    // The one-time gentle line after a retired cat was equipped, then null.
    /** @returns {string | null} */
    takeFarewell() {
      const line = pendingFarewell;
      pendingFarewell = null;
      return line;
    },
  };
  return api;
}
