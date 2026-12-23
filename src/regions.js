// Regions: the owner's five groupings of every place (2026-11-27), as data. Pure and a leaf: it imports only the phrase
// table and the word-set door, nothing heavy, and nothing at start-up imports it yet (the passport and a region view will,
// lazily), so it costs the start-up download nothing. No visible change comes from it by itself.
//
// A region's members are real ids: CATALOG.areas ids (src/progression.js) and the teleport places (TELE_ENDS in
// src/teleport.js), the Moon among the latter (its catalog row came with the map circle). test/regions.test.js fails if any of those has no
// region, if a place is in two, or if a region is empty. A planned place (Snowville, the Jungle lodge)
// is added here when its own milestone gives it an id.
//
// The names are literal phrase ids, registered in the phrase table when this file loads (the lazy files' way); they read the
// same in both word sets except the Clan lands, which the everyday set calls the wild lands.
import { addPhrases, phrase } from './clanphrases.js';
import { dunesIconOn } from './dunesflag.js';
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
import { redwoodfogOn } from './redwoodfogflag.js';
import { starobservatoryOn } from './starobservatoryflag.js';
import { mangroveboardwalkOn } from './mangroveboardwalkflag.js';
import { tidepoolcoveOn } from './tidepoolcoveflag.js';
import { tumblefordOn } from './tumblefordflag.js';
import { steppeOn } from './steppeflag.js';
import { scentmeadowOn } from './scentmeadowflag.js';
import { scottishhighlandsOn } from './scottishhighlandsflag.js';
import { himalayantrailOn } from './himalayantrailflag.js';
import { parisOn } from './parisflag.js';
import { hillpathOn } from './hillpathflag.js';
import { soukOn } from './soukflag.js';
import { seriesMode, SERIES_ON, words } from './wordset.js'; // (the borrowed word comes through the word-table seam)

export const REGION_LINES = Object.freeze({
  'region.urban': 'Urban',
  'region.suburban': 'Suburban and rural',
  'region.shore': 'Shore',
  'region.wild': () => (seriesMode() === SERIES_ON ? `${words().CLAN_SUFFIX} lands` : 'Wild lands'),
  'region.other': 'Other worlds',
});
addPhrases(REGION_LINES);

export const REGIONS = Object.freeze([
  { id: 'urban', members: ['neighborhood', 'park', 'roofs', 'market', 'greenhouse', ...(soukOn() ? ['souk'] : [])] },
  { id: 'suburban', members: ['farm', 'fair', 'house', 'treehouse', 'hollow'] },
  { id: 'shore', members: ['docks', 'seaside', 'lighthouse'] },
  { id: 'wild', members: ['woods', 'river', 'moor', 'pines', 'gorge'] },
  { id: 'other', members: [
    'moon',
    'reef',
    'crystal',
    'snowville',
    'jungle',
    'venice',
    'skyreach',
    'savanna',
    'terraces',
    'lakefen',
    'dunes',
    ...(graniteOn() ? ['granite'] : []),
    ...(bonebrookOn() ? ['bonebrook'] : []),
    ...(clockbendOn() ? ['clockbend'] : []),
    ...(greatwallOn() ? ['greatwall'] : []),
    ...(silverleafOn() ? ['silverleaf'] : []),
    ...(polderOn() ? ['polder'] : []),
    ...(castlehillOn() ? ['castlehill'] : []),
    ...(alpineOn() ? ['alpine'] : []),
    ...(canallockOn() ? ['canallock'] : []),
    ...(canyonOn() ? ['canyon'] : []),
    ...(bambooOn() ? ['bamboo'] : []),
    ...(wattleOn() ? ['wattle'] : []),
    ...(archesOn() ? ['arches'] : []),
    ...(floatingmarketOn() ? ['floatingmarket'] : []),
    ...(auroraOn() ? ['aurora'] : []),
    ...(chimneyvaleOn() ? ['chimneyvale'] : []),
    ...(nightmarketOn() ? ['nightmarket'] : []),
    ...(fjordOn() ? ['fjord'] : []),
    ...(kettlequayOn() ? ['kettlequay'] : []),
    ...(kettleOn() ? ['kettle'] : []),
    ...(sunreedOn() ? ['sunreed'] : []),
    ...(cenoteOn() ? ['cenote'] : []),
    ...(windisleOn() ? ['windisle'] : []),
    ...(lavenderOn() ? ['lavender'] : []),
    ...(tinytownOn() ? ['tinytown'] : []),
    ...(templegardenOn() ? ['templegarden'] : []),
    ...(railwayhaltOn() ? ['railwayhalt'] : []),
    ...(piratecoveOn() ? ['piratecove'] : []),
    ...(redrockdesertOn() ? ['redrockdesert'] : []),
    ...(redwoodfogOn() ? ['redwoodfog'] : []),
    ...(starobservatoryOn() ? ['starobservatory'] : []),
    ...(mangroveboardwalkOn() ? ['mangroveboardwalk'] : []),
    ...(tidepoolcoveOn() ? ['tidepoolcove'] : []),
    ...(tumblefordOn() ? ['tumbleford'] : []),
    ...(steppeOn() ? ['steppe'] : []),
    ...(scentmeadowOn() ? ['scentmeadow'] : []),
    ...(scottishhighlandsOn() ? ['scottishhighlands'] : []),
    ...(himalayantrailOn() ? ['himalayantrail'] : []),
    ...(parisOn() ? ['paris'] : []),
    ...(hillpathOn() ? ['hillpath'] : []),
  ] },
].map((r) => Object.freeze({ ...r, members: Object.freeze(r.members) })));

// The region id of a place id, or null for a place in none (own-property read: '__proto__' is nothing).
export function regionOf(/** @type {unknown} */ areaId) {
  if (areaId === 'dunes' && !dunesIconOn()) return null; // Dune Oasis is in no region while ?dunes=0 (src/dunesflag.js)
  const hit = typeof areaId === 'string' ? REGIONS.find((r) => r.members.includes(areaId)) : null;
  return hit ? hit.id : null;
}

// A region's name in the word set in use (every id a literal, as the phrase scan wants).
export function regionName(/** @type {string | null} */ regionId) {
  switch (regionId) {
    case 'urban': return phrase('region.urban');
    case 'suburban': return phrase('region.suburban');
    case 'shore': return phrase('region.shore');
    case 'wild': return phrase('region.wild');
    case 'other': return phrase('region.other');
    default: return '';
  }
}
