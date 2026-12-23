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
import { CART_ACCESSORIES } from './cart.js'; import { SHOP_WEAR } from './shophook.js'; // the Travelling Cart's wear (src/cart.js); the bigger shop's (src/shophook.js)
import { AWARDS } from './discoveries.js';
import { SKILL_IDS } from './skills.js';
import { storyAccessories } from './placestory/save.js';
import { phrase } from './clanphrases.js';
import { FOUND_CATALOG } from './foundwear/index.js';
import { GIFT_CATALOG } from './foundwear/gifts.js';
import { HOLIDAY_CATALOG } from './foundwear/holidaywear.js'; import { MONTHLY_CATALOG } from './monthly.js'; // monthly events (behind ?monthly=1)
import { IS_FAMILY, FAMILY_AREAS } from './familyflag.js';
import { graniteOn } from './graniteflag.js';
import { bonebrookOn } from './bonebrookflag.js';
import { floatingmarketOn } from './floatingmarketflag.js';
import { clockbendOn } from './clockbendflag.js';
import { greatwallOn } from './greatwallflag.js';
import { canyonOn } from './canyonflag.js';
import { silverleafOn } from './silverleafflag.js';
import { castlehillOn } from './castlehillflag.js';
import { archesOn } from './archesflag.js';
import { polderOn } from './polderflag.js';
import { canallockOn } from './canallockflag.js';
import { alpineOn } from './alpineflag.js';
import { bambooOn } from './bambooflag.js';
import { wattleOn } from './wattleflag.js';
import { auroraOn } from './auroraflag.js';
import { chimneyvaleOn } from './chimneyvaleflag.js';
import { nightmarketOn } from './nightmarketflag.js';
import { fjordOn } from './fjordflag.js';
import { kettlequayOn } from './kettlequayflag.js';
import { kettleOn } from './kettleflag.js';
import { sunreedOn } from './sunreedflag.js';
import { cenoteOn } from './cenoteflag.js';
import { windisleOn } from './windisleflag.js';
import { lavenderOn } from './lavenderflag.js';
import { tinytownOn } from './tinytownflag.js';
import { templegardenOn } from './templegardenflag.js';
import { railwayhaltOn } from './railwayhaltflag.js';
import { piratecoveOn } from './piratecoveflag.js';
import { redrockdesertOn } from './redrockdesertflag.js';
import { tumblefordOn } from './tumblefordflag.js';
import { steppeOn } from './steppeflag.js';
import { scentmeadowOn } from './scentmeadowflag.js';
import { scottishhighlandsOn } from './scottishhighlandsflag.js';
import { himalayantrailOn } from './himalayantrailflag.js';
import { redwoodfogOn } from './redwoodfogflag.js';
import { starobservatoryOn } from './starobservatoryflag.js';
import { mangroveboardwalkOn } from './mangroveboardwalkflag.js';
import { tidepoolcoveOn } from './tidepoolcoveflag.js';
import { parisOn } from './parisflag.js';
import { hillpathOn } from './hillpathflag.js';
import { soukOn } from './soukflag.js';
import { RESERVED_PLACE_IDS } from './reservedplaces.js';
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
  // The Crystal Cave's second story (src/crystalpages.js CRYSTAL_DEEP_PAGES; ids reserved in its milestone C0): the wall, the Deep, the prisms, Tink, the chime charms. And the four secret tunnels' pages (src/tunnelfound.js TUNNEL_IDS: trips made through each).
  'ccwall', 'ccdeep', 'ccprism', 'cctink', 'ccchimes', 'tnriverseaside', 'tnpinesfarm', 'tnmoorlight', 'tngorgepark'];
// The animals at the front of the list (everything from the first fair page on is a place's page: a ride, find, job or mission step).
export const CRITTER_TYPES = JOURNAL_TYPES.slice(0, Math.max(0, JOURNAL_TYPES.indexOf('gamecans')));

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
export const GOLD_ID_PATTERN = /^gm-[a-z]{1,24}-[1-9]$/;
export const YMD_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
// Ceiling on how many golden ids sanitizeGolden keeps. There are only 9 real
// golden mice (see Task 5.3 / src/goldmice.js), so 64 is already generous
// headroom for future additions — its real job is capping the array so a
// hostile cloud payload can't pad state.golden with thousands of
// valid-shaped-but-fake ids and bloat the save past the localStorage quota.
export const GOLD_MAX_COUNT = 120;
// Ceiling on state.streak.count: a ten-year unbroken daily streak. Matches
// kitten.stage's Math.min clamp just below — asFiniteNonNegInt alone accepts
// any finite non-negative integer (e.g. 1e15), which is a meaningless streak
// and, via 5 * count in recordStreakWalk-adjacent bonus math and repeated
// save() round-trips, an avoidable way to inflate the persisted save.
export const STREAK_COUNT_MAX = 3650;
// Ceiling on state.visits and state.visitPrizesSeen: a million opens is "implausible", not a goal.
export const VISITS_MAX = 1_000_000;
// Ceiling on state.race.bestMs: 24 hours in ms. No real daily-race best time
// is ever going to approach this — its job, like STREAK_COUNT_MAX above, is
// rejecting a hostile/corrupted cloud payload's implausible number rather
// than persisting (and later displaying) it.
export const RACE_MS_MAX = 24 * 60 * 60 * 1000;
// The den's item and spot ids (the Upstairs' too), and owned's cap (64): src/denrecord.js, beside its sanitizer.
// v18 Cat Skills. Both sets are computed from the modules that OWN the
// vocabulary — skills.js's catalog and discoveries.js's AWARDS — rather than
// duplicated here, so adding an ability or an award type can never leave
// sanitizeState silently dropping a legitimate new key.
export const KNOWN_SKILL_IDS = new Set(SKILL_IDS);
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
export const EXTRA_FEAT_TYPES = ['perch', 'race', 'cross', 'leap'];
for (const t of EXTRA_FEAT_TYPES) {
  if (Object.prototype.hasOwnProperty.call(AWARDS, t)) {
    throw new Error(`progression: feat tally '${t}' collides with an AWARDS type`);
  }
}
export const FEAT_TYPES = new Set([...Object.keys(AWARDS).filter((t) => t !== 'errand'), ...EXTRA_FEAT_TYPES]); // (an errand is per walk: no saved tally)
// Ceiling on state.feats' per-type lifetime tallies. Same job as
// STREAK_COUNT_MAX/RACE_MS_MAX above: asFiniteNonNegInt alone would happily
// persist 1e15 "things tipped over", which is meaningless, renders badly in
// the Skills tab's progress text, and bloats the save on every round-trip.
// A million of any one discovery type is already far beyond a lifetime of
// real play (the highest feat threshold in the catalog is 40).
export const FEAT_COUNT_MAX = 1_000_000;
// Ceiling on state.duskWalks (v18 Task 1.4). Same job as STREAK_COUNT_MAX and
// FEAT_COUNT_MAX above: a lifetime of real play is a few thousand walks at
// the very most, so 100k is generous headroom whose only real purpose is
// stopping a hostile cloud payload persisting 1e15 dusk walks.
export const DUSK_WALKS_MAX = 100_000;
// Ceiling on state.gifts. Twelve scenic spots ship across the four areas, so
// eight outstanding gifts is already most of the world seeded at once — and
// each one renders a prop, so the cap is a rendering bound as much as a save
// bound. A hostile payload claiming 10,000 stashed gifts must not turn a
// walk into ten thousand meshes.
export const GIFTS_MAX = 8;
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
export const GRUDGES_MAX = 96;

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
export const RETIRED_CATS = { rosa: { name: 'Rosa', price: 40 } };

// DRAFT wording, the owner signs it off. Kept in this one place so the line can
// change without touching the logic; catName is the cat who takes over.
/** @param {string} catName @returns {string} */
export const ROSA_FAREWELL = (catName) =>
  `We'll always love Rosa. 💛 Your 40 points are back, and ${catName} is ready to play today.`;

// The hand-written accessories: the shop's, the visit prizes and the
// Fairground's, in catalog order. Kept as their own object so the found
// outfits (src/foundwear/) can never overwrite one of them.
export const BASE_ACCESSORIES = {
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
    // The birthday kitten: the birthday's present gives her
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
  accessories: accessoriesWithFound(accessoriesWithFound(accessoriesWithFound(accessoriesWithFound({ ...BASE_ACCESSORIES, ...storyAccessories(), ...CART_ACCESSORIES, ...SHOP_WEAR }, GIFT_CATALOG), HOLIDAY_CATALOG), MONTHLY_CATALOG), FOUND_CATALOG),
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
    venice: { name: 'Venice', price: 0, requires: { area: 'docks', walks: 2 }, gate: 'tele', flag: 'venice' },
    // Harvest Hollow (map step, docs/superpowers/specs/2026-12-09-world-build-ladder-design.md): an ordinary street place of the Suburban and rural region, free, after 2 Farm walks, entered by the River's south signpost. `flag: 'hollow'` keeps it out of every card, map circle and signpost when ?hollow=0 (src/hollowflag.js, src/edition.js areaShown).
    hollow: { name: 'Harvest Hollow', price: 0, requires: { area: 'farm', walks: 2 }, flag: 'hollow' },
    // Sunset Savanna (map step): a free street place of the Other worlds region, after 2 River walks, entered by the River's west signpost. `flag: 'savanna'` keeps it out of every card, map circle and signpost when ?savanna=0 (src/savannaflag.js, src/edition.js areaShown).
    savanna: { name: 'Sunset Savanna', price: 0, requires: { area: 'river', walks: 2 }, flag: 'savanna' },
    // Lake and Fen at Dusk (map step): on for everyone; ?lakefen=0 turns it off (src/lakefenflag.js, src/edition.js areaShown).
    lakefen: { name: 'Lantern Lake and Fen', price: 0, requires: { area: 'farm', walks: 2 }, flag: 'lakefen' },
    // Dune Oasis (map step, owner 2026-12-10): a street place at the river's west edge, free, after 2 River walks, entered by the River's west signpost (no gate, no teleport). `flag: 'dunes'` keeps it out of every card, map, signpost and walk when ?dunes=0 (src/edition.js areaShown, src/gateways.js liveEndsFor).
    dunes: { name: 'Dune Oasis', price: 0, requires: { area: 'river', walks: 2 }, flag: 'dunes' },
    // Bonebrook Valley (map step): a free place of the Other region, after 2 River walks, entered by the River's south signpost. `flag: 'bonebrook'` keeps it out of every card, map circle and signpost when ?bonebrook=0 (src/bonebrookflag.js, src/edition.js areaShown).
    ...(bonebrookOn() ? { bonebrook: { name: 'Bonebrook Valley', price: 0, requires: { area: 'river', walks: 2 }, flag: 'bonebrook' } } : {}),
    // The Floating Market (map step, owner 2026-12-10): free, after 2 River walks, entered by the River's north signpost. `flag: 'floatingmarket'` keeps it out of every card, map circle and signpost until ?floatingmarket=1.
    ...(floatingmarketOn() ? { floatingmarket: { name: 'Floating Market', price: 0, requires: { area: 'river', walks: 2 }, flag: 'floatingmarket' } } : {}),
    // Clockbend (map step; a World Tour stop, Juniper's balloon: src/tour/stops.js): free and open from the start, no road. `flag: 'clockbend'` keeps it out of every card, map circle and walk unless ?clockbend=1 (src/clockbendflag.js, src/edition.js areaShown).
    ...(clockbendOn() ? { clockbend: { name: 'Clockbend', price: 0, flag: 'clockbend' } } : {}),
    // The Great Wall (map step, owner 2026-12-10; a World Tour stop, Juniper's balloon: src/tour/stops.js): free and open from the start (the balloon needs no walks), no road, no teleport pair. `flag: 'greatwall'` on for everyone since 2026-12-19; ?greatwall=0 turns it off (src/greatwallflag.js).
    // Rock Canyon (map step, owner 2026-12-10): free, after 2 Docks walks, entered by the Docks' south-west signpost. `flag: 'canyon'` keeps it out of every card, map circle and signpost while ?canyon=0 is in the address (on for everyone; src/canyonflag.js).
    ...(canyonOn() ? { canyon: { name: 'Rock Canyon', price: 0, requires: { area: 'docks', walks: 2 }, flag: 'canyon' } } : {}),
    ...(greatwallOn() ? { greatwall: { name: 'The Great Wall', price: 0, flag: 'greatwall' } } : {}),
    // Greece (map step, owner 2026-12-10; a World Tour stop, Juniper's balloon: src/tour/stops.js): free and open from the start, no road. `flag: 'silverleaf'` keeps it out of every card, map and walk until ?silverleaf=1.
    ...(silverleafOn() ? { silverleaf: { name: 'Silverleaf', price: 0, flag: 'silverleaf' } } : {}),
    // Arches (map step, owner 2026-12-10): a street place on the north edge past the Pines, free after 2 Pines walks, entered by the Pines' north signpost (no gate, no teleport, not a tour stop). `flag: 'arches'` keeps it out of every card, map, signpost and walk until ?arches=1.
    ...(archesOn() ? { arches: { name: 'Arches', price: 0, requires: { area: 'pines', walks: 2 }, flag: 'arches' } } : {}),
    // Castle Hill (map step, owner 2026-12-10; a World Tour stop, Juniper's balloon: src/tour/stops.js): free and open from the start, no road. `flag: 'castlehill'` keeps it out of every card, map and walk while ?castlehill=0 is in the address (on for everyone).
    ...(castlehillOn() ? { castlehill: { name: 'Castle Hill', price: 0, flag: 'castlehill' } } : {}),
    // Tulip Polder (map step, owner 2026-12-10; a World Tour stop, Juniper's balloon: src/tour/stops.js): free and open from the start, no road. `flag: 'polder'` keeps it out of every card, map and walk when ?polder=0 is in the address.
    ...(polderOn() ? { polder: { name: 'Tulip Polder', price: 0, flag: 'polder' } } : {}),
    // Canal Lock (map step, owner 2026-12-10; a World Tour stop, Juniper's balloon: src/tour/stops.js): free and open from the start, no road. `flag: 'canallock'` keeps it out of every card, map and walk until ?canallock=1.
    ...(canallockOn() ? { canallock: { name: 'Canal Lock', price: 0, flag: 'canallock' } } : {}),
    // Alpine Village (map step, owner 2026-12-10): a free place of the Other region, after 2 Snowville walks, entered by Snowville's west signpost (no gate, no teleport). `flag: 'alpine'` keeps it out of every card, map, signpost and walk while ?alpine=0 is in the address (on for everyone).
    ...(alpineOn() ? { alpine: { name: 'Alpine Village', price: 0, requires: { area: 'snowville', walks: 2 }, flag: 'alpine' } } : {}),
    // Bamboo Mist (map step, owner 2026-12-10): a free place of the Other region, after 2 Jungle Lodge walks, entered by the Lodge's north signpost (no gate, no teleport). `flag: 'bamboo'` keeps it out of every card, map, signpost and walk until ?bamboo=1.
    ...(bambooOn() ? { bamboo: { name: 'Bamboo Mist', price: 0, requires: { area: 'jungle', walks: 2 }, flag: 'bamboo' } } : {}),
    // Wattle Creek (Australia; map step, owner 2026-12-10): a free place of the Other region, after 2 Sunset Savanna walks, entered by the Savanna's south signpost (no gate, no teleport). `flag: 'wattle'` keeps it out of every card, map, signpost and walk until ?wattle=1.
    ...(wattleOn() ? { wattle: { name: 'Wattle Creek', price: 0, requires: { area: 'savanna', walks: 2 }, flag: 'wattle' } } : {}),
    // Aurora Ice Bay (map step, owner 2026-12-10; its own spot in the Cold North, 2026-12-21): a free place of the Other region, after 2 Snowville walks, entered by Snowville's north signpost (no gate, no teleport). `flag: 'aurora'` keeps it out of every card, map, signpost and walk until ?aurora=1.
    ...(auroraOn() ? { aurora: { name: 'Aurora Ice Bay', price: 0, requires: { area: 'snowville', walks: 2 }, flag: 'aurora' } } : {}),
    // Chimney Valley (map step, owner 2026-12-10; its own spot in the Sunlands, 2026-12-21): a free place of the Other region, after 2 Seaside walks, entered by the Seaside's second south signpost (no gate, no teleport). `flag: 'chimneyvale'` keeps it out of every card, map, signpost and walk until ?chimneyvale=1.
    ...(chimneyvaleOn() ? { chimneyvale: { name: 'Chimney Valley', price: 0, requires: { area: 'seaside', walks: 2 }, flag: 'chimneyvale' } } : {}),
    // Night Market (map step, owner 2026-12-10; its own island slot in the East Sea, 2026-12-21): a free place of the Urban region, after 2 Lake and Fen walks, entered by Lake and Fen's east signpost (no gate, no teleport). `flag: 'nightmarket'` keeps it out of every card, map, signpost and walk until ?nightmarket=1.
    ...(nightmarketOn() ? { nightmarket: { name: 'Night Market', price: 0, requires: { area: 'lakefen', walks: 2 }, flag: 'nightmarket' } } : {}),
    // Fjord Harbour (map step, owner 2026-12-10; its own spot in the Cold North, 2026-12-21): a free place of the Other region, after 2 Snowville walks, entered by Snowville's north signpost beside Aurora's (no gate, no teleport). `flag: 'fjord'` keeps it out of every card, map, signpost and walk until ?fjord=1.
    // Kettle Quay (map step, owner 2026-12-10; its own spot in the Sunlands, 2026-12-21): a free place of the Other region, after 2 Docks walks, entered by the Docks' south signpost (no gate, no teleport). `flag: 'kettlequay'` keeps it out of every card, map, signpost and walk until ?kettlequay=1.
    ...(kettlequayOn() ? { kettlequay: { name: 'Kettle Quay', price: 0, requires: { area: 'docks', walks: 2 }, flag: 'kettlequay' } } : {}),
    ...(fjordOn() ? { fjord: { name: 'Fjord Harbour', price: 0, requires: { area: 'snowville', walks: 2 }, flag: 'fjord' } } : {}),
    // Geyser Basin (map step, owner 2026-12-10; its own spot in the Cold North, 2026-12-21): a free place of the Other region, after 2 Snowville walks, entered by Snowville's north signpost beside Fjord Harbour's (no gate, no teleport). `flag: 'kettle'` keeps it out of every card, map, signpost and walk until ?kettle=1.
    ...(kettleOn() ? { kettle: { name: 'Geyser Basin', price: 0, requires: { area: 'snowville', walks: 2 }, flag: 'kettle' } } : {}),
    // Sunreed (the Pyramids; map step, owner 2026-12-10; its own spot in the Sunlands, 2026-12-21): a free place of the Other region, after 2 Docks walks, entered by the Docks' west signpost beside Rock Canyon's (no gate, no teleport). `flag: 'sunreed'` keeps it out of every card, map, signpost and walk until ?sunreed=1.
    ...(sunreedOn() ? { sunreed: { name: 'Sunreed', price: 0, requires: { area: 'docks', walks: 2 }, flag: 'sunreed' } } : {}),
    // Cenote Pueblo (map step, owner 2026-12-10; its own spot in the Sunlands, 2026-12-21): a free place of the Other region, after 2 Seaside walks, entered by the Seaside's south signpost (no gate, no teleport). `flag: 'cenote'` keeps it out of every card, map, signpost and walk until ?cenote=1.
    ...(cenoteOn() ? { cenote: { name: 'Cenote Pueblo', price: 0, requires: { area: 'seaside', walks: 2 }, flag: 'cenote' } } : {}),
    // Gull Crater Isle (map step, owner 2026-12-10; its own spot in the East Sea, 2026-12-21): a free place of the Other region, after 2 Lake and Fen walks, entered by the lake's east signpost (no gate, no teleport). `flag: 'windisle'` keeps it out of every card, map, signpost and walk until ?windisle=1.
    // The Zinc Quays (Paris; map step, owner 2026-12-10; its own island slot in the East Sea, 2026-12-21): a World Tour stop (Juniper's balloon: src/tour/stops.js), free and open from the start, no road. `flag: 'paris'` keeps it out of every card, map circle and walk until ?paris=1.
    ...(parisOn() ? { paris: { name: 'Paris', price: 0, flag: 'paris' } } : {}),
    ...(windisleOn() ? { windisle: { name: 'Gull Crater Isle', price: 0, requires: { area: 'lakefen', walks: 2 }, flag: 'windisle' } } : {}),
    // Lavender Valley (map step, owner 2026-12-10; its own spot in the Wilds, 2026-12-21): a free place of the Other region, after 2 Granite Valley walks, entered by Granite Valley's west signpost (no gate, no teleport). `flag: 'lavender'` keeps it out of every card, map, signpost and walk until ?lavender=1.
    // Tiny Town (map step, owner 2026-12-10; its own spot in the East Sea, 2026-12-22): a free place of the Other region, after 2 Lake and Fen walks, entered by the lake's east signpost (no gate, no teleport). `flag: 'tinytown'` keeps it out of every card, map, signpost and walk until ?tinytown=1.
    ...(tinytownOn() ? { tinytown: { name: 'Tiny Town', price: 0, requires: { area: 'lakefen', walks: 2 }, flag: 'tinytown' } } : {}),
    ...(lavenderOn() ? { lavender: { name: 'Lavender Valley', price: 0, requires: { area: 'granite', walks: 2 }, flag: 'lavender' } } : {}),
    // Hazel Halt, Railway Halt (map step, owner 2026-12-10; its own spot in the Wilds, 2026-12-22): a free place of the Other region, after 2 Dune Oasis walks, entered by the dunes' west signpost (no gate, no teleport). `flag: 'railwayhalt'` keeps it out of every card, map, signpost and walk until ?railwayhalt=1.
    ...(railwayhaltOn() ? { railwayhalt: { name: 'Hazel Halt', price: 0, requires: { area: 'dunes', walks: 2 }, flag: 'railwayhalt' } } : {}),
    // Pirate Cove (map step, owner 2026-12-10; its own spot in the Sunlands' far west sea, 2026-12-22): a free place of the Other region, after 2 Dune Oasis walks, entered by the dunes' west signpost (no gate, no teleport). `flag: 'piratecove'` keeps it out of every card, map, signpost and walk until ?piratecove=1.
    ...(piratecoveOn() ? { piratecove: { name: 'Pirate Cove', price: 0, requires: { area: 'dunes', walks: 2 }, flag: 'piratecove' } } : {}),
    // Long Shadow Flats (map step, owner 2026-12-10; the Sunlands' south-east, across the water from Cenote Pueblo, 2026-12-22): a free place of the Other region, after 2 Cenote Pueblo walks, entered by its signpost (no gate, no teleport). `flag: 'redrockdesert'` keeps it out of every card, map, signpost and walk until ?redrockdesert=1.
    ...(redrockdesertOn() ? { redrockdesert: { name: 'Long Shadow Flats', price: 0, requires: { area: 'cenote', walks: 2 }, flag: 'redrockdesert' } } : {}),
    // The Redwood Hollow (map step, owner 2026-12-10; the Wilds' north-west sea, west of Harvest Hollow, 2026-12-22): a free place of the Other region, after 2 Harvest Hollow walks, entered by its signpost (no gate, no teleport). `flag: 'redwoodfog'` keeps it out of every card, map, signpost and walk until ?redwoodfog=1.
    ...(redwoodfogOn() ? { redwoodfog: { name: 'The Redwood Hollow', price: 0, requires: { area: 'hollow', walks: 2 }, flag: 'redwoodfog' } } : {}),
    // The Star Observatory (map step, owner 2026-12-10; The Sky's north-east, north of Bamboo Mist, 2026-12-22): a free place of the Other region, after 2 Bamboo Mist walks, entered by its signpost (no gate, no teleport). `flag: 'starobservatory'` keeps it out of every card, map, signpost and walk until ?starobservatory=1.
    ...(starobservatoryOn() ? { starobservatory: { name: 'The Star Observatory', price: 0, requires: { area: 'bamboo', walks: 2 }, flag: 'starobservatory' } } : {}),
    // Mangrove Boardwalk (map step, owner 2026-12-10; the Sunlands' south sea, south of Kettle Quay, 2026-12-22): a free place of the Other region, after 2 Kettle Quay walks, entered by its signpost (no gate, no teleport). `flag: 'mangroveboardwalk'` keeps it out of every card, map, signpost and walk until ?mangroveboardwalk=1.
    ...(mangroveboardwalkOn() ? { mangroveboardwalk: { name: 'Mangrove Boardwalk', price: 0, requires: { area: 'kettlequay', walks: 2 }, flag: 'mangroveboardwalk' } } : {}),
    // Tidepool Cove (map step, owner 2026-12-10; the Sunlands' south-east sea, south of Chimney Valley, 2026-12-22): a free place of the Other region, after 2 Chimney Valley walks, entered by its signpost (no gate, no teleport). `flag: 'tidepoolcove'` keeps it out of every card, map, signpost and walk until ?tidepoolcove=1.
    ...(tidepoolcoveOn() ? { tidepoolcove: { name: 'Tidepool Cove', price: 0, requires: { area: 'chimneyvale', walks: 2 }, flag: 'tidepoolcove' } } : {}),
    // Tumbleford (map step, owner 2026-12-10; the Sunlands' south edge, south-west of Cenote Pueblo, 2026-12-22): a free place of the Other region, after 2 Cenote Pueblo walks, entered by its signpost (no gate, no teleport). `flag: 'tumbleford'` keeps it out of every card, map, signpost and walk until ?tumbleford=1.
    ...(tumblefordOn() ? { tumbleford: { name: 'Tumbleford', price: 0, requires: { area: 'cenote', walks: 2 }, flag: 'tumbleford' } } : {}),
    // The Steppe (map step, owner 2026-12-10; the Sunlands' south edge, south-east of Sunreed, 2026-12-22): a free place of the Other region, after 2 Sunreed walks, entered by its signpost (no gate, no teleport). `flag: 'steppe'` keeps it out of every card, map, signpost and walk until ?steppe=1.
    // Scent Meadow (map step, 2026-12-23; the Sunlands' south edge, south of Sunreed): a free place of the Other region, after 2 Sunreed walks, entered by the road and signpost from Sunreed, behind ?scentmeadow=1.
    ...(scentmeadowOn() ? { scentmeadow: { name: 'Scent Meadow', price: 0, requires: { area: 'sunreed', walks: 2 }, flag: 'scentmeadow' } } : {}),
    ...(steppeOn() ? { steppe: { name: 'The Steppe', price: 0, requires: { area: 'sunreed', walks: 2 }, flag: 'steppe' } } : {}),
    // Scottish Highlands (map step, owner 2026-12-10; the Sunlands' south-west sea, south-west of Sunreed, 2026-12-22): a free place of the Other region, after 2 Sunreed walks, entered by its signpost (no gate, no teleport). `flag: 'scottishhighlands'` keeps it out of every card, map, signpost and walk until ?scottishhighlands=1.
    ...(scottishhighlandsOn() ? { scottishhighlands: { name: 'Scottish Highlands', price: 0, requires: { area: 'sunreed', walks: 2 }, flag: 'scottishhighlands' } } : {}),
    // Himalayan Trail (map step, owner 2026-12-10; the Cold North, west of Aurora Ice Bay, 2026-12-22): a free place of the Other region, after 2 Aurora Ice Bay walks, entered by its signpost (no gate, no teleport). `flag: 'himalayantrail'` keeps it out of every card, map, signpost and walk until ?himalayantrail=1.
    ...(himalayantrailOn() ? { himalayantrail: { name: 'Himalayan Trail', price: 0, requires: { area: 'aurora', walks: 2 }, flag: 'himalayantrail' } } : {}),
    // The Long Hill (Hill Path; map step, owner 2026-12-10; its own spot in the Wilds, 2026-12-21): a free place of the Other region, after 2 Harvest Hollow walks, entered by the Hollow's west signpost (no gate, no teleport). `flag: 'hillpath'` keeps it out of every card, map, signpost and walk until ?hillpath=1.
    ...(hillpathOn() ? { hillpath: { name: 'The Long Hill', price: 0, requires: { area: 'hollow', walks: 2 }, flag: 'hillpath' } } : {}),
    // Stillwater Garden (Temple Garden; map step, owner 2026-12-10; its own spot in the Wilds, 2026-12-21): a free place of the Other region, after 2 The Long Hill walks, entered by the hill's south signpost (no gate, no teleport; not a World Tour stop). `flag: 'templegarden'` keeps it out of every card, map, signpost and walk until ?templegarden=1.
    ...(templegardenOn() ? { templegarden: { name: 'Stillwater Garden', price: 0, requires: { area: 'hillpath', walks: 2 }, flag: 'templegarden' } } : {}),
    // The Lantern Souk (map step, owner 2026-12-10): a free place of the Urban region, after 2 Market Square walks, entered by the Square's east signpost (no gate, no teleport). `flag: 'souk'` keeps it out of every card, map, signpost and walk until ?souk=1.
    ...(soukOn() ? { souk: { name: 'The Lantern Souk', price: 0, requires: { area: 'market', walks: 2 }, flag: 'souk' } } : {}),
    // Andean Terraces (a World Tour stop, Juniper's balloon: src/tour/stops.js; behind the terraces flag, src/terracesflag.js): on the map and in the place list, free and open from the start (the balloon needs no walks), no teleport pair.
    terraces: { name: 'Andean Terraces', price: 0, flag: 'terraces' },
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
    // Skyreach (map step): two cloud islands in the sky, up a beam of cloud from the Treehouse village; free, after 2 Treehouse walks. `flag: 'skyreach'` follows the switch (src/edition.js areaShown).
    skyreach: { name: 'Skyreach', price: 0, requires: { area: 'treehouse', walks: 2 }, flag: 'skyreach' },
    // Granite Valley: a street place on the west edge past the River, free after 2 River walks; `flag: 'granite'` follows the switch (src/edition.js areaShown, src/graniteflag.js).
    ...(graniteOn() ? { granite: { name: 'Granite Valley', price: 0, requires: { area: 'river', walks: 2 }, flag: 'granite' } } : {}), // (the row exists only with ?granite=0 off, so every table built from CATALOG is byte-for-byte as before when it is off)
    ...FAMILY_AREAS, // the private family build's own house (familyflag.js); empty in every other build
  },
};

// v18 Task 3.2 Gift Paws. Walk-area ids a gift may name, taken from the area catalog rather than duplicated, so adding a
// fifth area needs no edit here. Note this deliberately excludes 'den': the den is an indoor room reached
// through its own entry point, has no `scenics`, and is not a CATALOG.areas
// entry. Declared after CATALOG rather than up with the other sanitize
// bounds because a `const` is in its temporal dead zone until its own
// initializer runs.
export const KNOWN_AREA_IDS = new Set([...Object.keys(CATALOG.areas), ...RESERVED_PLACE_IDS]); // every place id the save keeps
/** A reserved id whose world is not in the catalog yet (src/reservedplaces.js): kept in the save, never shown or walked to. @param {string} id */
export const isDarkPlace = (id) => RESERVED_PLACE_IDS.includes(id) && !Object.hasOwn(CATALOG.areas, id);
export const HOLIDAY_AREAS = new Set([...KNOWN_AREA_IDS, 'den']); // the places a Winter Lights thirds record may name (the den is lit too)

// v21 Stream 2. Accessory ids, for the colony sanitizer (a cat's `wear`, the
// partner's wardrobe, a trade's give/want) and for the colony methods below.
export const KNOWN_ACCESSORY_IDS = new Set(Object.keys(CATALOG.accessories));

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