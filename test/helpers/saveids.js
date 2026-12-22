// Every set of ids (and id shapes) the save sanitizer accepts, read from the same tables the sanitizer reads, so
// test/saveids.test.js can pin them per SAVE_FORMAT. An older build DROPS an id it does not know and can push the
// smaller save to the cloud, so a new id needs a format step (docs/save-format.md). A new id set in a sanitizer
// needs its line here.
import { createHash } from 'node:crypto';
import { CATALOG, KNOWN_AREA_IDS, HOLIDAY_AREAS, JOURNAL_TYPES, FEAT_TYPES, RETIRED_CATS, GOLD_ID_PATTERN } from '../../src/progcatalogue.js';
import { defaultState, TUTORIAL_FIRST, REDEEM_HASH_RE } from '../../src/progsanitize.js';
import { SKILL_IDS } from '../../src/skills.js';
import { STAT_IDS } from '../../src/catstats/stats.js';
import { FIGHT_MOVE_IDS } from '../../src/fightmoves.js';
import { CUSTOM_IDS, COATS, MARKS, EYES, PATTERNS, FURS, SCARS, CUSTOM_PERSONALITIES } from '../../src/customcats.js';
import { PICK_ROLES, ROLE_RULES } from '../../src/catrole.js';
import { OUTFIT_IDS, OUTFIT_SLOTS } from '../../src/outfits.js';
import { USAGE_IDS } from '../../src/usage.js';
import { STORY_PLACE_IDS } from '../../src/placestory/save.js';
import { JOB_PLACES } from '../../src/jobs/jobflag.js';
import { JOB_ID_RE } from '../../src/jobs/jobid.js';
import { HOMES } from '../../src/clanhomes.js';
import { clanCast } from '../../src/clancast.js';
import { words } from '../../src/wordset.js';
import { CAT_NAMES, KIT_NAMES, LEGENDARY_NAMES } from '../../src/straynames.js';
import { COLONY_AREAS, TERRITORY_AREAS, COLONY_REWARDS } from '../../src/colony.js';
import { DEN_ITEMS } from '../../src/den.js';
import { ALL_DEN_SPOT_IDS } from '../../src/denrecord.js';
import { WISH_KINDS, FEAST_AT } from '../../src/denwishes.js';
import { SEED_KINDS } from '../../src/gardenseeds.js';
import { MARK_AREAS, MARK_KINDS } from '../../src/marks.js';
import { CARRY_KINDS, PROP_ID } from '../../src/propsets.js';
import { SCAR_SITES } from '../../src/scars.js';
import { HINT_IDS } from '../../src/hints.js';
import { KEPT_OFFERS } from '../../src/areaoffer.js';
import { EVENT_IDS, OLD_BIRTHDAY_ID_RE } from '../../src/giftevents.js';
import { SAVE_HOLIDAYS } from '../../src/foundwear/holidaywear.js';
import { MONTHLY_EVENTS } from '../../src/monthly.js';
import { monthlyFindId } from '../../src/monthlysave.js';
import { readSource } from './readsrc.js';

// A few sets are written inline in a sanitizer and not exported: read them from the source text.
const shape = (file, re) => {
  const m = re.exec(readSource(file));
  if (!m) throw new Error(`test/helpers/saveids.js: ${re} no longer matches ${file}; point it at where those values are now`);
  return m[1];
};
const inSource = (file, re) => [...shape(file, re).matchAll(/'([^']*)'|(-?\d+)/g)].map((x) => x[1] ?? x[2]);

const sets = () => {
  const acc = Object.entries(CATALOG.accessories);
  const nonFlaggedAreas = (ids) => ids.filter((id) => id !== 'skyreach'); // skyreach is behind ?skyreach=1 switch, reserved but not part of saved format
  return {
    cats: Object.keys(CATALOG.cats),
    retiredCats: Object.keys(RETIRED_CATS),
    accessories: acc.map(([id]) => id),
    findAccessories: acc.filter(([, a]) => a.find).map(([id]) => id), // foundWear takes only these
    prizeAccessories: acc.filter(([, a]) => a.prize === true).map(([id]) => id), // visitPrizePending takes only these
    areas: nonFlaggedAreas([...KNOWN_AREA_IDS]), // every place id the save keeps: the catalogue's plus the reserved ones (format 18), so a map step's catalogue row adds none
    walkAreas: nonFlaggedAreas(Object.keys(defaultState().walks)),
    holidayAreas: nonFlaggedAreas([...HOLIDAY_AREAS]),
    keptOffers: Object.keys(KEPT_OFFERS),
    equipSlots: OUTFIT_SLOTS,
    outfitIds: OUTFIT_IDS,
    customCatIds: CUSTOM_IDS,
    coats: Object.keys(COATS),
    coatMarks: Object.keys(MARKS),
    eyes: Object.keys(EYES),
    patterns: PATTERNS.map(([id]) => id),
    furs: FURS.map(([id]) => id),
    lookScars: SCARS.map(([id]) => id),
    personalities: Object.keys(CUSTOM_PERSONALITIES),
    catRolePicks: Object.keys(ROLE_RULES.picks),
    pickRoles: PICK_ROLES,
    clanRoleKeys: Object.keys(defaultState().clanRoles),
    skills: SKILL_IDS,
    stats: STAT_IDS,
    fightMoves: FIGHT_MOVE_IDS,
    journalTypes: JOURNAL_TYPES,
    featTypes: [...FEAT_TYPES],
    usageIds: USAGE_IDS,
    hintIds: HINT_IDS,
    tutorialFirst: TUTORIAL_FIRST.map(String),
    storyPlaces: nonFlaggedAreas(STORY_PLACE_IDS),
    jobPlaces: JOB_PLACES,
    clans: Object.keys(HOMES),
    clanCast: Object.keys(HOMES).flatMap((id) => clanCast(id).map((c) => c.id)), // scarredIntruders
    clanNamePositions: words().PREFIXES.map((_, i) => String(i)), // clan.word and catRole.stem
    strayNames: [...CAT_NAMES, ...KIT_NAMES, ...LEGENDARY_NAMES],
    colonyAreas: [...COLONY_AREAS, ...TERRITORY_AREAS],
    colonyRewards: COLONY_REWARDS.map((r) => r.id),
    tradeStatuses: inSource('src/colony.js', /TRADE_STATUSES = new Set\(\[([^\]]*)\]\)/),
    denItems: Object.keys(DEN_ITEMS),
    denSpots: [...ALL_DEN_SPOT_IDS],
    denWishKinds: WISH_KINDS,
    denFeasts: FEAST_AT.map(String),
    seedKinds: SEED_KINDS,
    markAreas: MARK_AREAS,
    markKinds: MARK_KINDS,
    carryKinds: CARRY_KINDS,
    scarSites: SCAR_SITES,
    giftEvents: EVENT_IDS,
    holidays: SAVE_HOLIDAYS,
    monthlyMonths: MONTHLY_EVENTS.map((e) => e.month),
    monthlyFinds: MONTHLY_EVENTS.flatMap((e) => Array.from({ length: e.count }, (_, n) => monthlyFindId(e.month, n))),
    mapModes: ['north', ...inSource('src/progsanitize.js', /mapMode === ('turn') \?/)],
    wordSets: inSource('src/progsanitize.js', /wordSet: (parsed\.wordSet === '[^?]*) \? parsed\.wordSet/),
    moonStamps: inSource('src/progfields.js', /stamp: \[([^\]]*)\]\.includes\(v\?\.stamp\)/),
    // Ids checked by shape, not by list: a change of shape is a change of what is accepted.
    idShapes: [
      `giftEvent ${OLD_BIRTHDAY_ID_RE.source}`,
      `golden ${GOLD_ID_PATTERN.source}`,
      `job ${JOB_ID_RE.source}`,
      `prop ${PROP_ID.source}`,
      `redeemed ${REDEEM_HASH_RE.source}`,
      `holidayKey ${shape('src/foundwear/holidaywear.js', /const KEY_RE = \/(.*)\/;/)}`,
      `snowstarKey ${shape('src/foundwear/holidaywear.js', /const SNOWSTAR_RE = \/(.*)\/;/)}`,
      `moonJump ${shape('src/progfields.js', /\/(\S+)\/\.test\(id\)\) jump\[id\]/)}`,
    ],
  };
};

/** Every accepted set, sorted, so only membership counts (never the order a table is written in). @returns {Record<string, string[]>} */
export const acceptedIdSets = () => Object.fromEntries(Object.entries(sets()).map(([k, v]) => [k, [...new Set(v)].sort()]));

export const fingerprint = (all) => createHash('sha256').update(JSON.stringify(Object.keys(all).sort().map((k) => [k, all[k]]))).digest('hex').slice(0, 16);
