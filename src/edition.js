// Edition rules: pure functions, no DOM, no THREE, no colony.js import.
//
// There is one edition now. Legacy Edition (the older plain game that HID the clan layer) was retired on
// 2026-11-28 (docs/superpowers/specs/2026-11-28-legacy-retirement-design.md); the save field `edition` stays
// (older builds read it) but always loads as 'canon'. The ids are 'canon' and 'legacy' (not 'clan') because the
// borrowed-word scan in test/serieswords.test.js flags 'clan' and every PLACE_WORDS value in any src/ string
// literal. Player-facing words come from clanwords.js.

import { words } from './wordset.js';
import { phrase } from './clanphrases.js';
import { teleOn } from './teleflag.js';
import { treehouseOn } from './treehouseflag.js';
import { jungleOn } from './jungleflag.js';
import { veniceOn } from './venflag.js';
import { savannaOn } from './savannaflag.js';
import { hollowOn } from './hollowflag.js';
import { lakefenOn } from './lakefenflag.js';
import { skyreachOn } from './skyreachflag.js';
import { graniteOn } from './graniteflag.js';
import { bonebrookOn } from './bonebrookflag.js';
import { clockbendOn } from './clockbendflag.js';
import { terracesOn } from './terracesflag.js';
import { dunesOn } from './dunesflag.js';
import { greatwallOn } from './greatwallflag.js';
import { floatingmarketOn } from './floatingmarketflag.js';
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
import { RESERVED_PLACE_IDS } from './reservedplaces.js';

export const DEFAULT_EDITION = 'canon';

// Legacy Edition is retired (docs/superpowers/specs/2026-11-28-legacy-retirement-design.md): every input,
// the old 'legacy' included, loads as the one edition. Nothing is lost, Legacy only ever hid things.
export function sanitizeEdition() {
  return DEFAULT_EDITION;
}

// Stage 1 of the two-stage write (design 2.2): a save that said 'legacy' is read as the one edition in memory but
// is written back as it came, so a family device still on an older build keeps its own Legacy look until it
// updates. `parsed` is a stored save or a live state (which carries it as a hidden `editionStored`).
export function legacyCarry(parsed) {
  return !!parsed && (parsed.edition === 'legacy' || parsed.editionStored === 'legacy');
}

/** @type {(...a: any[]) => string} */
export function editionTitle() {
  return phrase('edition.title.canon');
}

// The page's title.
/** @type {(...a: any[]) => string} */
export function gameTitle() {
  return phrase('edition.game', editionTitle());
}

// Is this place in front of a child at all? A row marked `gate: 'tele'` (the Greenhouse: reached only through a
// teleport gate) only while the gates switch is on (src/teleflag.js); with it off its card, map circle, purchase and hint are hidden.
// One row per world below. Whether a world is on by default is said in its flag file only: a row never changes at a switch-on.
export function areaShown(entry) {
  if (entry && entry.gate === 'tele' && !teleOn()) return false;
  if (entry && entry.flag === 'treehouse' && !treehouseOn()) return false; // the Treehouse village: behind its own switch until its release pass
  if (entry && entry.flag === 'jungle' && !jungleOn()) return false; // the Jungle lodge: behind its own switch until its release pass
  if (entry && entry.flag === 'venice' && !veniceOn()) return false; // Venice: on for everyone; ?venice=0 turns it off (src/venflag.js)
  if (entry && entry.flag === 'hollow' && !hollowOn()) return false; // Harvest Hollow: on for everyone; ?hollow=0 turns it off (src/hollowflag.js)
  if (entry && entry.flag === 'savanna' && !savannaOn()) return false; // Sunset Savanna: on for everyone; ?savanna=0 turns it off (src/savannaflag.js)
  if (entry && entry.flag === 'lakefen' && !lakefenOn()) return false; // Lake and Fen at Dusk: on for everyone; ?lakefen=0 turns it off (src/lakefenflag.js)
  if (entry && entry.flag === 'skyreach' && !skyreachOn()) return false; // Skyreach: on for everyone; ?skyreach=0 turns it off (src/skyreachflag.js)
  if (entry && entry.flag === 'dunes' && !dunesOn()) return false; // Dune Oasis: on for everyone; ?dunes=0 turns it off (src/dunesflag.js)
  if (entry && entry.flag === 'granite' && !graniteOn()) return false; // Granite Valley: on for everyone; ?granite=0 turns it off (src/graniteflag.js)
  if (entry && entry.flag === 'clockbend' && !clockbendOn()) return false; // Clockbend: on for everyone, ?clockbend=0 turns it off (src/clockbendflag.js)
  if (entry && entry.flag === 'bonebrook' && !bonebrookOn()) return false; // Bonebrook Valley: on for everyone; ?bonebrook=0 turns it off (src/bonebrookflag.js)
  if (entry && entry.flag === 'terraces' && !terracesOn()) return false; // Andean Terraces: on for everyone; ?terraces=0 turns it off (src/terracesflag.js)
  if (entry && entry.flag === 'greatwall' && !greatwallOn()) return false; // The Great Wall: on for everyone; ?greatwall=0 turns it off (src/greatwallflag.js)
  if (entry && entry.flag === 'floatingmarket' && !floatingmarketOn()) return false; // The Floating Market: on for everyone; ?floatingmarket=0 turns it off (src/floatingmarketflag.js)
  if (entry && entry.flag === 'canyon' && !canyonOn()) return false; // Rock Canyon: on for everyone; ?canyon=0 turns it off (src/canyonflag.js)
  if (entry && entry.flag === 'silverleaf' && !silverleafOn()) return false; // Greece: on for everyone; ?silverleaf=0 turns it off (src/silverleafflag.js)
  if (entry && entry.flag === 'arches' && !archesOn()) return false; // Arches: on for everyone; ?arches=0 turns it off (src/archesflag.js)
  if (entry && entry.flag === 'castlehill' && !castlehillOn()) return false; // Castle Hill: on for everyone; ?castlehill=0 turns it off (src/castlehillflag.js)
  if (entry && entry.flag === 'polder' && !polderOn()) return false; // Tulip Polder: on for everyone; ?polder=0 turns it off (src/polderflag.js)
  if (entry && entry.flag === 'canallock' && !canallockOn()) return false; // Canal Lock: on for everyone; ?canallock=0 turns it off (src/canallockflag.js)
  if (entry && entry.flag === 'bamboo' && !bambooOn()) return false; // Bamboo Mist: on for everyone; ?bamboo=0 turns it off (src/bambooflag.js)
  if (entry && entry.flag === 'wattle' && !wattleOn()) return false; // Wattle Creek (Australia): on for everyone; ?wattle=0 turns it off (src/wattleflag.js)
  if (entry && entry.flag === 'chimneyvale' && !chimneyvaleOn()) return false; // Chimney Valley: on for everyone; ?chimneyvale=0 turns it off (src/chimneyvaleflag.js)
  if (entry && entry.flag === 'aurora' && !auroraOn()) return false; // Aurora Ice Bay: on for everyone; ?aurora=0 turns it off (src/auroraflag.js)
  if (entry && entry.flag === 'nightmarket' && !nightmarketOn()) return false; // Night Market: on for everyone; ?nightmarket=0 turns it off (src/nightmarketflag.js)
  if (entry && entry.flag === 'fjord' && !fjordOn()) return false; // Fjord Harbour: on for everyone; ?fjord=0 turns it off (src/fjordflag.js)
  if (entry && entry.flag === 'kettlequay' && !kettlequayOn()) return false; // Kettle Quay: on for everyone; ?kettlequay=0 turns it off (src/kettlequayflag.js)
  if (entry && entry.flag === 'kettle' && !kettleOn()) return false; // Geyser Basin: on for everyone; ?kettle=0 turns it off (src/kettleflag.js)
  if (entry && entry.flag === 'sunreed' && !sunreedOn()) return false; // Sunreed (Pyramids): on for everyone; ?sunreed=0 turns it off (src/sunreedflag.js)
  if (entry && entry.flag === 'cenote' && !cenoteOn()) return false; // Cenote Pueblo: on for everyone; ?cenote=0 turns it off (src/cenoteflag.js)
  if (entry && entry.flag === 'paris' && !parisOn()) return false; // The Zinc Quays (Paris): on for everyone; ?paris=0 turns it off (src/parisflag.js)
  if (entry && entry.flag === 'windisle' && !windisleOn()) return false; // Gull Crater Isle: on for everyone; ?windisle=0 turns it off (src/windisleflag.js)
  if (entry && entry.flag === 'hillpath' && !hillpathOn()) return false; // The Long Hill: behind ?hillpath=1 (src/hillpathflag.js)
  if (entry && entry.flag === 'lavender' && !lavenderOn()) return false; // Lavender Valley: behind ?lavender=1 (src/lavenderflag.js)
  if (entry && entry.flag === 'tinytown' && !tinytownOn()) return false; // Tiny Town: on for everyone; ?tinytown=0 turns it off (src/tinytownflag.js)
  if (entry && entry.flag === 'templegarden' && !templegardenOn()) return false; // Stillwater Garden (Temple Garden): on for everyone; ?templegarden=0 turns it off (src/templegardenflag.js)
  if (entry && entry.flag === 'railwayhalt' && !railwayhaltOn()) return false; // Hazel Halt (Railway Halt): on for everyone; ?railwayhalt=0 turns it off (src/railwayhaltflag.js)
  if (entry && entry.flag === 'piratecove' && !piratecoveOn()) return false; // Pirate Cove: on for everyone; ?piratecove=0 turns it off (src/piratecoveflag.js)
  if (entry && entry.flag === 'redrockdesert' && !redrockdesertOn()) return false; // Long Shadow Flats: on for everyone; ?redrockdesert=0 turns it off (src/redrockdesertflag.js)
  if (entry && entry.flag === 'redwoodfog' && !redwoodfogOn()) return false; // The Redwood Hollow: on for everyone; ?redwoodfog=0 turns it off (src/redwoodfogflag.js)
  if (entry && entry.flag === 'starobservatory' && !starobservatoryOn()) return false; // The Star Observatory: on for everyone; ?starobservatory=0 turns it off (src/starobservatoryflag.js)
  if (entry && entry.flag === 'mangroveboardwalk' && !mangroveboardwalkOn()) return false; // Mangrove Boardwalk: on for everyone; ?mangroveboardwalk=0 turns it off (src/mangroveboardwalkflag.js)
  if (entry && entry.flag === 'tidepoolcove' && !tidepoolcoveOn()) return false; // Tidepool Cove: on for everyone; ?tidepoolcove=0 turns it off (src/tidepoolcoveflag.js)
  if (entry && entry.flag === 'scentmeadow' && !scentmeadowOn()) return false; // Scent Meadow: on for everyone; ?scentmeadow=0 turns it off (src/scentmeadowflag.js)
  if (entry && entry.flag === 'tumbleford' && !tumblefordOn()) return false; // Tumbleford: on for everyone; ?tumbleford=0 turns it off (src/tumblefordflag.js)
  if (entry && entry.flag === 'steppe' && !steppeOn()) return false; // The Steppe: on for everyone; ?steppe=0 turns it off (src/steppeflag.js)
  if (entry && entry.flag === 'scottishhighlands' && !scottishhighlandsOn()) return false; // Scottish Highlands: on for everyone; ?scottishhighlands=0 turns it off (src/scottishhighlandsflag.js)
  if (entry && entry.flag === 'himalayantrail' && !himalayantrailOn()) return false; // Himalayan Trail: on for everyone; ?himalayantrail=0 turns it off (src/himalayantrailflag.js)
  if (entry && entry.flag === 'souk' && !soukOn()) return false; // The Lantern Souk: on for everyone; ?souk=0 turns it off (src/soukflag.js)
  if (entry && entry.flag === 'alpine' && !alpineOn()) return false; // Alpine Village: on for everyone; ?alpine=0 turns it off (src/alpineflag.js)
  return true;
}

// Own-property read so '__proto__' and friends are not areas. A place whose
// name is in the word tables by its own id (the Rooftops) takes it from there,
// as the world map does, so a word set's name shows wherever the place is named.
// (`edition` is kept as the middle argument so the many callers stay as they are; it is not read.)
export function placeName(areaId, edition, catalog) {
  if (areaId === 'neighborhood') return words().PLACE_WORDS.town;
  const areas = catalog && catalog.areas;
  if (!areas || !Object.hasOwn(areas, areaId)) return '';
  if (Object.hasOwn(words().PLACE_WORDS, areaId)) return words().PLACE_WORDS[areaId];
  const name = areas[areaId].name;
  return typeof name === 'string' ? name : '';
}

// Where a walk actually happens: a gate-only place with the gates off (or a place behind its own switch) walks the town,
// state.area itself is left alone. A reserved place with no catalog row yet (a newer build's world, src/reservedplaces.js) walks the town too.
export function effectiveArea(state, catalog) {
  const area = state.area;
  const areas = catalog && catalog.areas;
  if (areas && !Object.hasOwn(areas, area) && RESERVED_PLACE_IDS.includes(area)) return 'neighborhood';
  if (areas && Object.hasOwn(areas, area) && !areaShown(areas[area])) return 'neighborhood';
  return area;
}
