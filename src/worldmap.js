// The world map: every place in one picture, as data, and the model Change
// place draws. Pure: no DOM, no THREE, nothing written to the save.
//
// The world is 3600 x 2340 board units, spanning six lands (Home Land, Wilds,
// Cold North, Sky, Sunlands, East Sea) plus the World Tour atlas, with the sea
// and sky around and between them (docs/superpowers/specs/2026-12-10-world-map-expansion-design.md, M0). Her territory
// board's river, lake, island, paths and bridge (src/territories.js) are read
// from there as she drew them; her six places keep to her order and stand
// about where she drew them, at the same size as every other place.
//
// GATEWAYS are the roads between places draft 2 joins. Step 2 draws them as
// small marks only; they are ready for step 3, which gives them gates and
// states.
//
// Not on the map: the den (home, a Menu tile), and today's border posts.
// The Rooftops is on it, inside the town (TOWN_PLACES), a place like the
// others since its catalog row went in; so is the Market Square, on the
// town's south-east rim (Market step 4), and the Old House, on its south-west
// rim (Old House step 4, W4). Those of Clan Edition only are not in a Legacy
// save's model (W2).
//
// One thing moves on the world map only: the Moor's camp (WORLD_CAMP_AT).
// The world map's bigger words leave no room for it on the Moor's north edge
// beside the name, so it sits in the bend of her river instead. Her board's
// CAMP_AT is kept.
import { placeName, areaShown } from './edition.js';
import { words } from './wordset.js';
import { IS_FAMILY } from './familyflag.js';
import { dunesOn } from './dunesflag.js';
import { bonebrookOn } from './bonebrookflag.js';
const BONEBROOK = bonebrookOn(); // Bonebrook Valley's map step: its spot, place, land and road exist unless ?bonebrook=0 is in the address
import { clockbendOn } from './clockbendflag.js';
const CLOCKBEND = clockbendOn(); // Clockbend's map step: its spot, place, land and road exist unless ?clockbend=0 is in the address (on for everyone)
const DUNES = dunesOn(); // Dune Oasis's map step: its spot, place, land and road exist only while ?dunes=0 is not in the address
import { graniteOn } from './graniteflag.js';
import { greatwallOn } from './greatwallflag.js';
import { floatingmarketOn } from './floatingmarketflag.js';
const FLOATINGMARKET = floatingmarketOn(); // The Floating Market's map step: its spot, place, land and road exist only while ?floatingmarket=1 is in the address
import { canyonOn } from './canyonflag.js';
const CANYON = canyonOn(); // Rock Canyon's map step: its spot, place, land and road exist unless ?canyon=0 is in the address (on for everyone)
import { silverleafOn } from './silverleafflag.js';
import { castlehillOn } from './castlehillflag.js';
import { archesOn } from './archesflag.js';
const ARCHES = archesOn(); // Arches' map step: its spot, place, land and road exist only while ?arches=1 is in the address (a road from the Pines: not a World Tour stop)
const CASTLEHILL = castlehillOn(); // Castle Hill's map step: its spot, place and land exist unless ?castlehill=0 is in the address (on for everyone) (a World Tour stop: no road)
import { polderOn } from './polderflag.js';
import { canallockOn } from './canallockflag.js';
const CANALLOCK = canallockOn(); // Canal Lock's map step: its spot, place and land exist only while ?canallock=1 is in the address (a World Tour stop: no road)
import { alpineOn } from './alpineflag.js';
import { bambooOn } from './bambooflag.js';
import { wattleOn } from './wattleflag.js';
const WATTLE = wattleOn(); // Wattle Creek's map step: its spot, place, land and road exist only while ?wattle=1 is in the address
import { soukOn } from './soukflag.js';
const SOUK = soukOn(); // The Lantern Souk's map step: its spot, place, land and road exist only while ?souk=1 is in the address
const BAMBOO = bambooOn(); // Bamboo Mist's map step: its spot, place, land and road exist only while ?bamboo=1 is in the address
import { auroraOn } from './auroraflag.js';
import { chimneyvaleOn } from './chimneyvaleflag.js';
const CHIMNEYVALE = chimneyvaleOn(); // Chimney Valley's map step: its spot, place, land and road exist only while ?chimneyvale=1 is in the address (its own slot in the Sunlands, src/maplands.js)
import { fjordOn } from './fjordflag.js';
import { kettlequayOn } from './kettlequayflag.js';
const KETTLEQUAY = kettlequayOn(); // Kettle Quay's map step: its spot, place, land and road exist only while ?kettlequay=1 is in the address (its own slot in the Sunlands, src/maplands.js)
import { kettleOn } from './kettleflag.js';
const KETTLE = kettleOn(); // Geyser Basin's map step: its spot, place, land and road exist only while ?kettle=1 is in the address (its own slot in the Cold North, src/maplands.js)
import { cenoteOn } from './cenoteflag.js';
const FJORD = fjordOn(); // Fjord Harbour's map step: its spot, place, land and road exist only while ?fjord=1 is in the address (its own slot in the Cold North, src/maplands.js)
const CENOTE = cenoteOn(); // Cenote Pueblo's map step: its spot, place, land and road exist only while ?cenote=1 is in the address (its own slot in the Sunlands, src/maplands.js)
const AURORA = auroraOn(); // Aurora Ice Bay's map step: its spot, place, land and road exist unless ?aurora=0 is in the address (its own slot in the Cold North, src/maplands.js)
import { sunreedOn } from './sunreedflag.js';
const SUNREED = sunreedOn(); // Sunreed's map step: its spot, place, land and road exist only while ?sunreed=1 is in the address (its own sea slot in the Sunlands, src/maplands.js)
import { nightmarketOn } from './nightmarketflag.js';
const NIGHTMARKET = nightmarketOn(); // Night Market's map step: its spot, place, land and road exist only while ?nightmarket=1 is in the address (its own island slot in the East Sea, src/maplands.js)
import { windisleOn } from './windisleflag.js';
import { parisOn } from './parisflag.js';
const PARIS = parisOn(); // The Zinc Quays (Paris) map step: its spot, place and land exist only while ?paris=1 is in the address (its own island slot in the East Sea, src/maplands.js; a World Tour stop: no road)
const WINDISLE = windisleOn(); // Gull Crater Isle's map step: its spot, place, land and road exist only while ?windisle=1 is in the address (its own sea slot in the East Sea, src/maplands.js)
import { lavenderOn } from './lavenderflag.js';
import { tinytownOn } from './tinytownflag.js';
const TINYTOWN = tinytownOn(); // Tiny Town's map step: its spot, place, land and road exist only while ?tinytown=1 is in the address (its own sea slot in the East Sea, src/maplands.js)
import { templegardenOn } from './templegardenflag.js';
const LAVENDER = lavenderOn(); // Lavender Valley's map step: its spot, place, land and road exist only while ?lavender=1 is in the address (its spare Wilds slot, src/maplands.js)
const TEMPLEGARDEN = templegardenOn(); // Stillwater Garden's (Temple Garden) map step: its spot, place, land and road exist only while ?templegarden=1 is in the address (its own free position in the Wilds, src/maplands.js)
import { railwayhaltOn } from './railwayhaltflag.js';
const RAILWAYHALT = railwayhaltOn(); // Hazel Halt's (Railway Halt) map step: its spot, place, land and road exist only while ?railwayhalt=1 is in the address (its own free position in the Wilds' south-west sea, src/maplands.js)
import { piratecoveOn } from './piratecoveflag.js';
import { redrockdesertOn } from './redrockdesertflag.js';
const REDROCKDESERT = redrockdesertOn(); // Long Shadow Flats's map step: its spot, place, land and road exist only while ?redrockdesert=1 is in the address (the Sunlands' south-east, across the water from Cenote Pueblo, src/maplands.js)
import { redwoodfogOn } from './redwoodfogflag.js';
const REDWOODFOG = redwoodfogOn(); // The Redwood Hollow's map step: its spot, place, land and road exist only while ?redwoodfog=1 is in the address (the Wilds' north-west sea, west of Harvest Hollow, src/maplands.js)
import { starobservatoryOn } from './starobservatoryflag.js';
const STAROBSERVATORY = starobservatoryOn(); // The Star Observatory's map step: its spot, place, land and road exist only while ?starobservatory=1 is in the address (The Sky's north-east, north of Bamboo Mist, src/maplands.js)
import { mangroveboardwalkOn } from './mangroveboardwalkflag.js';
const MANGROVEBOARDWALK = mangroveboardwalkOn(); // Mangrove Boardwalk's map step: its spot, place, land and road exist only while ?mangroveboardwalk=1 is in the address (the Sunlands' south sea, south of Kettle Quay, src/maplands.js)
import { tidepoolcoveOn } from './tidepoolcoveflag.js';
import { tumblefordOn } from './tumblefordflag.js';
const TUMBLEFORD = tumblefordOn(); // Tumbleford's map step: its spot, place, land and road exist only while ?tumbleford=1 is in the address (the Sunlands' south edge, south-west of Cenote Pueblo, src/maplands.js)
import { steppeOn } from './steppeflag.js';
import { scentmeadowOn } from './scentmeadowflag.js';
const SCENTMEADOW = scentmeadowOn(); // Scent Meadow's map step: its spot, place, land and road exist only while ?scentmeadow=1 is in the address (the Sunlands' south edge, between Scottish Highlands and The Steppe, src/maplands.js)
const STEPPE = steppeOn(); // The Steppe's map step: its spot, place, land and road exist only while ?steppe=1 is in the address (the Sunlands' south edge, south-east of Sunreed, src/maplands.js)
import { scottishhighlandsOn } from './scottishhighlandsflag.js';
const SCOTTISHHIGHLANDS = scottishhighlandsOn(); // Scottish Highlands's map step: its spot, place, land and road exist only while ?scottishhighlands=1 is in the address (the Sunlands' south-west sea, south-west of Sunreed, src/maplands.js)
import { himalayantrailOn } from './himalayantrailflag.js';
const HIMALAYANTRAIL = himalayantrailOn(); // Himalayan Trail's map step: its spot, place, land and road exist only while ?himalayantrail=1 is in the address (the Cold North, west of Aurora Ice Bay, src/maplands.js)
const TIDEPOOLCOVE = tidepoolcoveOn(); // Tidepool Cove's map step: its spot, place, land and road exist only while ?tidepoolcove=1 is in the address (the Sunlands' south-east sea, south of Chimney Valley, src/maplands.js)
const PIRATECOVE = piratecoveOn(); // Pirate Cove's map step: its spot, place, land and road exist only while ?piratecove=1 is in the address (its own free position in the Sunlands' far-west sea, src/maplands.js)
import { hillpathOn } from './hillpathflag.js';
const HILLPATH = hillpathOn(); // The Long Hill's map step: its spot, place, land and road exist only while ?hillpath=1 is in the address (its reserved Wilds slot, src/maplands.js)
const ALPINE = alpineOn(); // Alpine Village's map step: its spot, place, land and road exist unless ?alpine=0 is in the address (on for everyone)
const POLDER = polderOn(); // Tulip Polder's map step: its spot, place and land exist unless ?polder=0 is in the address (a World Tour stop: no road)
const SILVERLEAF = silverleafOn(); // Greece's map step: its spot, place and land exist only while ?silverleaf=1 is in the address (a World Tour stop: no road)
const GREATWALL = greatwallOn(); // The Great Wall's map step: the same, only while ?greatwall=0 is NOT in the address (a World Tour stop: no road; on for everyone since 2026-12-19)
import { markNext } from './nextplace.js';
import { STAR, territoryMapModel, placeState } from './territories.js';
import { mochiNext } from './placestory/mochi/next.js';
import { mochiOn } from './placestory/hook.js';
import { areaOffer } from './areaoffer.js';
import { FLAG_PLACES } from './flagplaces.js';

export const WORLD = Object.freeze({ x: -900, y: -640, w: 3600, h: 2340 });

// Granite Valley is on the map only with ?granite=1 (read once, at load: the address does not change within a page). Without it nothing below mentions it, so both maps and the walkable map's land and roads stay as they were.
const GRANITE = graniteOn();

const freezeAll = (list) => Object.freeze(list.map((t) => Object.freeze(t)));
const pts = (list) => Object.freeze(list.map((p) => Object.freeze(p)));

// Every place on the map has the same footprint (map rework, 2026-11-28): one radius, so the old Clan areas are no bigger
// than the street places. The land between them is one continent (ui/territorymap.js draws each place as its own patch of it).
export const PLACE_R = 84;

// Where each place stands: [x, y]. Her board's six keep her order and about her places; the rest are laid out on a grid with
// room for each name (the map is one continent, the Moon is up in the sky and the Reef out at sea).
export const LAYOUT = Object.freeze({
  pines: [290, 170], moor: [600, 110], snowville: [870, 110], treehouse: [1130, 95], greenhouse: [1430, 110], jungle: [1700, 170],
  roofs: [600, 330], gorge: [870, 330], fair: [1130, 310], farm: [1430, 330],
  river: [260, 500], woods: [570, 520], town: [860, 540], park: [1130, 530], lighthouse: [1450, 550],
  crystal: [300, 760], house: [590, 740], docks: [860, 780], market: [1130, 770], seaside: [1430, 770],
  reef: [1710, 740], moon: [1280, -135], venice: [100, 320], savanna: [1280, 650], hollow: [90, 86], lakefen: [1640, 360], terraces: [100, 826],
  ...(DUNES ? { dunes: [130, 650] } : {}), // Dune Oasis (?dunes=1 in the address at load: the map step; docs/new-world.md)
  // Bonebrook Valley (on for everyone; ?bonebrook=0 turns it off): moved off the south-west corner, which Andean Terraces and Dune Oasis hold; south-east of the River, clear of every place by 178 (test/bonebrookmap.test.js needs 168).
  ...(BONEBROOK ? { bonebrook: [440, 644] } : {}),
  // The Floating Market (?floatingmarket=1 only): open ground north-east of the River, 189 clear of every place; it moves when the bigger map lands.
  ...(FLOATINGMARKET ? { floatingmarket: [420, 400] } : {}),
  // Clockbend (on for everyone, ?clockbend=0 turns it off): a World Tour stop above the north edge, over the Moor and Snowville, 201 clear of every place (test/clockbendmap.test.js needs 188); Juniper's balloon is its way in, no road; it moves when the bigger map lands (docs/superpowers/specs/2026-12-10-world-map-expansion-design.md)
  ...(CLOCKBEND ? { clockbend: [736, -40] } : {}),
  // Rock Canyon (on for everyone, ?canyon=0 turns it off): the south edge west of the Docks, 178 clear of every place; it moves when the bigger map lands (the design puts it in the Sunlands, ferry from the Docks).
  ...(CANYON ? { canyon: [700, 880] } : {}),
  ...(SILVERLEAF ? { silverleaf: [440, 860] } : {}), // Greece (?silverleaf=1 at load: the map step), in the open ground south of the Bonebrook spot, between the Crystal Cave and the Old House (about 180 from each; the lake in the north-west is full); it moves when the bigger map lands
  ...(ARCHES ? { arches: [240, -20] } : {}), // Arches (?arches=1 at load: the map step), on the north edge between Harvest Hollow, the Pines and Castle Hill (184 or more from each; every gap inland is taken); it moves when the bigger map lands
  ...(CASTLEHILL ? { castlehill: [440, 40] } : {}), // Castle Hill (on for everyone, ?castlehill=0 at load turns it off: the map step), on the north edge between Harvest Hollow, the Pines and the Moor (175 or more from each; every gap inland is taken: the polder holds the north-east one and test/newworld.test.js reserves 370,360); it moves when the bigger map lands
  ...(POLDER ? { polder: [1280, 210] } : {}), // Tulip Polder (on for everyone, ?polder=0 turns it off: the map step), in the open ground between the Treehouse, the Greenhouse, the Fairground and the Farm (180 from each); it moves when the bigger map lands
  ...(CANALLOCK ? { canallock: [1590, 30] } : {}), // Canal Lock (?canallock=1 at load: the map step), on the north edge east of the Greenhouse and north of the Jungle (170 or more from each; the Farm's neighbours are full); it moves when the bigger map lands
  ...(ALPINE ? { alpine: [735, 220] } : {}), // Alpine Village (on for everyone, ?alpine=0 at load turns it off: the map step), in the open ground in the middle of the top grid, 174 from Snowville, the Moor, the Rooftops and the Gorge; it moves when the bigger map lands
  ...(AURORA ? { aurora: [650, -400] } : {}), // Aurora Ice Bay (?aurora=1 at load: the map step), in its own slot in the Cold North, north over the pass from Snowville (src/maplands.js, docs/superpowers/specs/2026-12-10-world-map-expansion-design.md)
  ...(KETTLEQUAY ? { kettlequay: [780, 1340] } : {}), // Kettle Quay (?kettlequay=1 at load: the map step), on its own free position out at sea in the middle of the Sunlands, south of the Docks, east of Sunreed's causeway (src/maplands.js, docs/superpowers/specs/2026-12-10-world-map-expansion-design.md)
  ...(KETTLE ? { kettle: [1500, -450] } : {}), // Geyser Basin (?kettle=1 at load: the map step), in the third slot of the Cold North (geysers are a northern, volcanic-plateau thing), north-east of the Moon (src/maplands.js)
  ...(NIGHTMARKET ? { nightmarket: [2000, 400] } : {}), // Night Market (?nightmarket=1 at load: the map step), on the first East Sea island slot, east of Lake and Fen over a causeway (src/maplands.js, docs/superpowers/specs/2026-12-10-world-map-expansion-design.md)
  ...(FJORD ? { fjord: [1100, -350] } : {}), // Fjord Harbour (?fjord=1 at load: the map step), in the second slot of the Cold North, north of the Treehouse and the Moon's side of Snowville (src/maplands.js)
  ...(SUNREED ? { sunreed: [100, 1250] } : {}), // Sunreed (?sunreed=1 at load: the map step), in the Sunlands' first spare slot out at sea south-west of the Docks, clear of Cenote Pueblo's slot (src/maplands.js, docs/superpowers/specs/2026-12-10-world-map-expansion-design.md)
  ...(CENOTE ? { cenote: [1200, 1280] } : {}), // Cenote Pueblo (?cenote=1 at load: the map step), in the last Sunlands slot across the water south of the Seaside (src/maplands.js, docs/superpowers/specs/2026-12-10-world-map-expansion-design.md)
  ...(WINDISLE ? { windisle: [2500, 300] } : {}), // Gull Crater Isle (?windisle=1 at load: the map step), in the East Sea's second island slot, out over the water past Night Market's island (src/maplands.js, docs/superpowers/specs/2026-12-10-world-map-expansion-design.md)
  ...(TINYTOWN ? { tinytown: [2350, 560] } : {}), // Tiny Town (?tinytown=1 at load: the map step), on its own free sea slot in the East Sea (the spares were taken), south-west of Gull Crater Isle and north-east of the Zinc Quays, reached by a causeway from Lake and Fen (src/maplands.js)
  ...(LAVENDER ? { lavender: [-280, 500] } : {}), // Lavender Valley (?lavender=1 at load: the map step), in the Wilds' first spare slot out west over the water past Granite Valley (src/maplands.js, docs/superpowers/specs/2026-12-10-world-map-expansion-design.md)
  ...(RAILWAYHALT ? { railwayhalt: [-440, 830] } : {}), // Hazel Halt, Railway Halt (?railwayhalt=1 at load: the map step), on a free position in the Wilds' south-west sea (the spares were taken or too near The Long Hill's), a causeway west from Dune Oasis (src/maplands.js, docs/superpowers/specs/2026-12-10-world-map-expansion-design.md)
  ...(PIRATECOVE ? { piratecove: [-560, 1100] } : {}), // Pirate Cove (?piratecove=1 at load: the map step), on a free position in the Sunlands' far-west sea (the Wilds' west is taken), south-west of Hazel Halt's island, a causeway south-west from Dune Oasis (src/maplands.js, docs/superpowers/specs/2026-12-10-world-map-expansion-design.md)
  ...(REDROCKDESERT ? { redrockdesert: [1440, 1480] } : {}), // Long Shadow Flats (?redrockdesert=1 at load: the map step), the Sunlands' south-east, across the water from Cenote Pueblo (src/maplands.js)
  ...(REDWOODFOG ? { redwoodfog: [-300, 30] } : {}), // The Redwood Hollow (?redwoodfog=1 at load: the map step), the Wilds' north-west sea, west of Harvest Hollow (src/maplands.js)
  ...(STAROBSERVATORY ? { starobservatory: [1760, -260] } : {}), // The Star Observatory (?starobservatory=1 at load: the map step), The Sky's north-east, north of Bamboo Mist (src/maplands.js)
  ...(MANGROVEBOARDWALK ? { mangroveboardwalk: [820, 1610] } : {}), // Mangrove Boardwalk (?mangroveboardwalk=1 at load: the map step), the Sunlands' south sea, south of Kettle Quay (src/maplands.js)
  ...(TIDEPOOLCOVE ? { tidepoolcove: [1700, 1600] } : {}), // Tidepool Cove (?tidepoolcove=1 at load: the map step), the Sunlands' south-east sea, south of Chimney Valley (src/maplands.js)
  ...(TUMBLEFORD ? { tumbleford: [1110, 1600] } : {}), // Tumbleford (?tumbleford=1 at load: the map step), the Sunlands' south edge, south-west of Cenote Pueblo (src/maplands.js)
  ...(SCENTMEADOW ? { scentmeadow: [50, 1610] } : {}), // Scent Meadow (?scentmeadow=1 at load: the map step), the Sunlands' south edge, south of Sunreed (src/maplands.js)
  ...(STEPPE ? { steppe: [330, 1610] } : {}), // The Steppe (?steppe=1 at load: the map step), the Sunlands' south edge, south-east of Sunreed (src/maplands.js)
  ...(SCOTTISHHIGHLANDS ? { scottishhighlands: [-230, 1500] } : {}), // Scottish Highlands (?scottishhighlands=1 at load: the map step), the Sunlands' south-west sea, south-west of Sunreed (src/maplands.js)
  ...(HIMALAYANTRAIL ? { himalayantrail: [270, -440] } : {}), // Himalayan Trail (?himalayantrail=1 at load: the map step), the Cold North, west of Aurora Ice Bay (src/maplands.js)
  ...(TEMPLEGARDEN ? { templegarden: [-640, 560] } : {}), // Stillwater Garden (?templegarden=1 at load: the map step), on a free position in the Wilds' west, south of The Long Hill over the water (src/maplands.js, docs/superpowers/specs/2026-12-10-world-map-expansion-design.md)
  ...(PARIS ? { paris: [2150, 760] } : {}), // The Zinc Quays, Paris (?paris=1 at load: the map step), on a free island position in the East Sea south of Night Market's slot (nobody claimed it), out over the water east of the Reef; Juniper's balloon is its way in (src/maplands.js)
  ...(HILLPATH ? { hillpath: [-640, 250] } : {}), // The Long Hill (?hillpath=1 at load: the map step), in the Wilds' reserved Hill Path slot, out west over the water past Harvest Hollow (src/maplands.js, docs/superpowers/specs/2026-12-10-world-map-expansion-design.md)
  ...(SOUK ? { souk: [1000, 650] } : {}), // The Lantern Souk (?souk=1 at load: the map step), in the open ground between the Park, the Town and the Market Square (177 from each); it moves when the bigger map lands
  ...(CHIMNEYVALE ? { chimneyvale: [1650, 1250] } : {}), // Chimney Valley (?chimneyvale=1 at load: the map step), at the Sunlands' east end across the water from the Seaside, beside Cenote Pueblo's slot (src/maplands.js, docs/superpowers/specs/2026-12-10-world-map-expansion-design.md)
  ...(BAMBOO ? { bamboo: [1760, -40] } : {}), // Bamboo Mist (on for everyone, ?bamboo=0 at load turns it off: the map step), on the north-east edge above the Jungle Lodge (218 from it, 184 from Canal Lock, which holds [1590,30]); it moves when the bigger map lands
  ...(WATTLE ? { wattle: [1280, 900] } : {}), // Wattle Creek (?wattle=1 at load: the map step), on the south edge below Sunset Savanna, between the Market Square and the Seaside (198 from each neighbour, 250 from the Savanna); it moves when the bigger map lands
  ...(GREATWALL ? { greatwall: [1640, 560] } : {}), // The Great Wall (at load: the map step; on for everyone, ?greatwall=0 turns it off), on the east shore beside the Lighthouse (the north-west corner went to Harvest Hollow; test/newworld.test.js now uses the gap at 370,360); it moves when the bigger map lands
  ...(IS_FAMILY ? { family: [1280, 410] } : {}), // the family build's own house (docs/family-private.md), between the Fairground, the Park and the Farm; moved from the east side (1690, 345) because Lake and Fen at Dusk is on the map for everyone at (1640, 360)
  ...(GRANITE ? { granite: [66, 490] } : {}), // the west edge past the River (it moves when the bigger map lands, docs/superpowers/specs/2026-12-10-world-map-expansion-design.md)
});
const at = (id) => ({ x: LAYOUT[id][0], y: LAYOUT[id][1], r: PLACE_R });

// The town's street neighbours, each a walkable area (id = its CATALOG.areas id).
export const STREET_PLACES = freezeAll([
  { id: 'park', areaId: 'park', ...at('park') },
  { id: 'fair', areaId: 'fair', ...at('fair') },
  { id: 'farm', areaId: 'farm', ...at('farm') },
  { id: 'docks', areaId: 'docks', ...at('docks') },
  { id: 'seaside', areaId: 'seaside', ...at('seaside') },
  { id: 'lighthouse', areaId: 'lighthouse', ...at('lighthouse') },
  // The Greenhouse: shown only while the gates switch is on (the row's `gate: 'tele'`).
  { id: 'greenhouse', areaId: 'greenhouse', ...at('greenhouse') },
  // The Treehouse village: shown only while its switch is on (the row's `flag: 'treehouse'`).
  { id: 'treehouse', areaId: 'treehouse', ...at('treehouse') },
  // Harvest Hollow: shown unless ?hollow=0 (the row's `flag: 'hollow'`), in the north-west corner, the one open ground left (the west edge below it is full: Venice, Granite Valley, Dune Oasis and Andean Terraces hold it, 188 clear of every place); its road bends round Venice and the island's name. It moves when the bigger map lands.
  { id: 'hollow', areaId: 'hollow', ...at('hollow') },
  // Sunset Savanna: shown unless ?savanna=0 (the row's `flag: 'savanna'`), in the open ground between the Roofs and the River (the south-west is full: Andean Terraces holds it, 168 clear of every place). It moves when the bigger map lands.
  { id: 'savanna', areaId: 'savanna', ...at('savanna') },
  // Dune Oasis (the map step): shown unless ?dunes=0 (the row's `flag: 'dunes'`), at the River's west edge; it moves when the bigger map lands.
  ...(DUNES ? [{ id: 'dunes', areaId: 'dunes', ...at('dunes') }] : []),
  // Granite Valley: shown only while its switch is on (the row's `flag: 'granite'`).
  ...(GRANITE ? [{ id: 'granite', areaId: 'granite', ...at('granite') }] : []),
  // Lake and Fen at Dusk (the map step): on for everyone; ?lakefen=0 turns it off (the row's `flag: 'lakefen'`), east of the Farm; it moves when the bigger map lands.
  { id: 'lakefen', areaId: 'lakefen', ...at('lakefen') },
  // Andean Terraces: on the map (flag: 'terraces' in src/edition.js); Juniper's balloon is its way in, so no road of its own; it moves when the bigger map lands.
  { id: 'terraces', areaId: 'terraces', ...at('terraces') },
  // Bonebrook Valley: shown unless ?bonebrook=0 (the row's `flag: 'bonebrook'`), south-east of the River, reached by its south-east road.
  ...(BONEBROOK ? [{ id: 'bonebrook', areaId: 'bonebrook', ...at('bonebrook') }] : []),
  // The Floating Market (the map step): only with ?floatingmarket=1 (the row's `flag: 'floatingmarket'`), north-east of the River, reached by its north road; it moves when the bigger map lands.
  ...(FLOATINGMARKET ? [{ id: 'floatingmarket', areaId: 'floatingmarket', ...at('floatingmarket') }] : []),
  // Clockbend: shown unless ?clockbend=0 (the row's `flag: 'clockbend'`), above the north edge; Juniper's balloon is its way in, so no road of its own.
  ...(CLOCKBEND ? [{ id: 'clockbend', areaId: 'clockbend', ...at('clockbend') }] : []),
  // Rock Canyon (the map step): unless ?canyon=0 (the row's `flag: 'canyon'`), at the south edge, reached by the Docks' south-west road; it moves when the bigger map lands.
  ...(CANYON ? [{ id: 'canyon', areaId: 'canyon', ...at('canyon') }] : []),
  // The Great Wall (the map step): on for everyone, ?greatwall=0 turns it off (the row's `flag: 'greatwall'`); Juniper's balloon is its way in, so no road of its own.
  ...(GREATWALL ? [{ id: 'greatwall', areaId: 'greatwall', ...at('greatwall') }] : []),
  // Greece (the map step): only with ?silverleaf=1 (the row's `flag: 'silverleaf'`); Juniper's balloon is its way in, so no road of its own.
  ...(SILVERLEAF ? [{ id: 'silverleaf', areaId: 'silverleaf', ...at('silverleaf') }] : []),
  // Castle Hill (the map step): unless ?castlehill=0 (the row's `flag: 'castlehill'`); Juniper's balloon is its way in, so no road of its own.
  // Arches (the map step): only with ?arches=1 (the row's `flag: 'arches'`); a road from the Pines, its nearest neighbour.
  ...(ARCHES ? [{ id: 'arches', areaId: 'arches', ...at('arches') }] : []),
  ...(CASTLEHILL ? [{ id: 'castlehill', areaId: 'castlehill', ...at('castlehill') }] : []),
  // Tulip Polder (the map step): unless ?polder=0 (the row's `flag: 'polder'`); Juniper's balloon is its way in, so no road of its own.
  ...(POLDER ? [{ id: 'polder', areaId: 'polder', ...at('polder') }] : []),
  // Canal Lock (the map step): only with ?canallock=1 (the row's `flag: 'canallock'`); Juniper's balloon is its way in, so no road of its own.
  ...(CANALLOCK ? [{ id: 'canallock', areaId: 'canallock', ...at('canallock') }] : []),
  // Alpine Village (the map step): unless ?alpine=0 (the row's `flag: 'alpine'`), reached by Snowville's west signpost.
  ...(ALPINE ? [{ id: 'alpine', areaId: 'alpine', ...at('alpine') }] : []),
  // Bamboo Mist (the map step): only with ?bamboo=1 (the row's `flag: 'bamboo'`), reached by the Jungle Lodge's north signpost.
  ...(BAMBOO ? [{ id: 'bamboo', areaId: 'bamboo', ...at('bamboo') }] : []),
  // Wattle Creek (the map step): only with ?wattle=1 (the row's `flag: 'wattle'`), reached by Sunset Savanna's south signpost.
  ...(WATTLE ? [{ id: 'wattle', areaId: 'wattle', ...at('wattle') }] : []),
  // Aurora Ice Bay (the map step): only with ?aurora=1 (the row's `flag: 'aurora'`), in the Cold North, reached by Snowville's north signpost.
  ...(AURORA ? [{ id: 'aurora', areaId: 'aurora', ...at('aurora') }] : []),
  // Chimney Valley (the map step): only with ?chimneyvale=1 (the row's `flag: 'chimneyvale'`), in the Sunlands, reached by the Seaside's second south signpost.
  ...(CHIMNEYVALE ? [{ id: 'chimneyvale', areaId: 'chimneyvale', ...at('chimneyvale') }] : []),
  // Night Market (the map step): only with ?nightmarket=1 (the row's `flag: 'nightmarket'`), in the East Sea, reached by Lake and Fen's east signpost.
  ...(NIGHTMARKET ? [{ id: 'nightmarket', areaId: 'nightmarket', ...at('nightmarket') }] : []),
  // Fjord Harbour (the map step): only with ?fjord=1 (the row's `flag: 'fjord'`), in the Cold North, reached by Snowville's north signpost.
  ...(FJORD ? [{ id: 'fjord', areaId: 'fjord', ...at('fjord') }] : []),
  // Kettle Quay (the map step): only with ?kettlequay=1 (the row's `flag: 'kettlequay'`), in the Sunlands, reached by the Docks' south-west signpost.
  ...(KETTLEQUAY ? [{ id: 'kettlequay', areaId: 'kettlequay', ...at('kettlequay') }] : []),
  // Geyser Basin (the map step): only with ?kettle=1 (the row's `flag: 'kettle'`), in the Cold North, reached by Snowville's north signpost.
  ...(KETTLE ? [{ id: 'kettle', areaId: 'kettle', ...at('kettle') }] : []),
  // Sunreed (the map step): only with ?sunreed=1 (the row's `flag: 'sunreed'`), in the Sunlands, reached by the Docks' west signpost.
  ...(SUNREED ? [{ id: 'sunreed', areaId: 'sunreed', ...at('sunreed') }] : []),
  // Cenote Pueblo (the map step): only with ?cenote=1 (the row's `flag: 'cenote'`), in the Sunlands, reached by the Seaside's south signpost.
  ...(CENOTE ? [{ id: 'cenote', areaId: 'cenote', ...at('cenote') }] : []),
  // The Lantern Souk (the map step): only with ?souk=1 (the row's `flag: 'souk'`), reached by the Market Square's east signpost.
  // Gull Crater Isle (the map step): only with ?windisle=1 (the row's `flag: 'windisle'`), in the East Sea, reached by Lake and Fen's east signpost.
  ...(WINDISLE ? [{ id: 'windisle', areaId: 'windisle', ...at('windisle') }] : []),
  // Lavender Valley (the map step): only with ?lavender=1 (the row's `flag: 'lavender'`), in the Wilds, reached by Granite Valley's west signpost.
  // Tiny Town (the map step): only with ?tinytown=1 (the row's `flag: 'tinytown'`), in the East Sea, reached by Lake and Fen's east signpost.
  ...(TINYTOWN ? [{ id: 'tinytown', areaId: 'tinytown', ...at('tinytown') }] : []),
  ...(LAVENDER ? [{ id: 'lavender', areaId: 'lavender', ...at('lavender') }] : []),
  // Hazel Halt (the map step): only with ?railwayhalt=1 (the row's `flag: 'railwayhalt'`), in the Wilds, reached by Dune Oasis's west signpost.
  ...(RAILWAYHALT ? [{ id: 'railwayhalt', areaId: 'railwayhalt', ...at('railwayhalt') }] : []),
  // Pirate Cove (the map step): only with ?piratecove=1 (the row's `flag: 'piratecove'`), in the Sunlands' far west, reached by Dune Oasis's west signpost.
  ...(PIRATECOVE ? [{ id: 'piratecove', areaId: 'piratecove', ...at('piratecove') }] : []),
  // Long Shadow Flats (the map step): only with ?redrockdesert=1 (the row's `flag: 'redrockdesert'`), reached by Cenote Pueblo's signpost.
  ...(REDROCKDESERT ? [{ id: 'redrockdesert', areaId: 'redrockdesert', ...at('redrockdesert') }] : []),
  // The Redwood Hollow (the map step): only with ?redwoodfog=1 (the row's `flag: 'redwoodfog'`), reached by Harvest Hollow's signpost.
  ...(REDWOODFOG ? [{ id: 'redwoodfog', areaId: 'redwoodfog', ...at('redwoodfog') }] : []),
  // The Star Observatory (the map step): only with ?starobservatory=1 (the row's `flag: 'starobservatory'`), reached by Bamboo Mist's signpost.
  ...(STAROBSERVATORY ? [{ id: 'starobservatory', areaId: 'starobservatory', ...at('starobservatory') }] : []),
  // Mangrove Boardwalk (the map step): only with ?mangroveboardwalk=1 (the row's `flag: 'mangroveboardwalk'`), reached by Kettle Quay's signpost.
  ...(MANGROVEBOARDWALK ? [{ id: 'mangroveboardwalk', areaId: 'mangroveboardwalk', ...at('mangroveboardwalk') }] : []),
  // Tidepool Cove (the map step): only with ?tidepoolcove=1 (the row's `flag: 'tidepoolcove'`), reached by Chimney Valley's signpost.
  ...(TIDEPOOLCOVE ? [{ id: 'tidepoolcove', areaId: 'tidepoolcove', ...at('tidepoolcove') }] : []),
  // Tumbleford (the map step): only with ?tumbleford=1 (the row's `flag: 'tumbleford'`), reached by Cenote Pueblo's signpost.
  ...(TUMBLEFORD ? [{ id: 'tumbleford', areaId: 'tumbleford', ...at('tumbleford') }] : []),
  // The Steppe (the map step): only with ?steppe=1 (the row's `flag: 'steppe'`), reached by Sunreed's signpost.
  ...(SCENTMEADOW ? [{ id: 'scentmeadow', areaId: 'scentmeadow', ...at('scentmeadow') }] : []),
  ...(STEPPE ? [{ id: 'steppe', areaId: 'steppe', ...at('steppe') }] : []),
  // Scottish Highlands (the map step): only with ?scottishhighlands=1 (the row's `flag: 'scottishhighlands'`), reached by Sunreed's signpost.
  ...(SCOTTISHHIGHLANDS ? [{ id: 'scottishhighlands', areaId: 'scottishhighlands', ...at('scottishhighlands') }] : []),
  // Himalayan Trail (the map step): only with ?himalayantrail=1 (the row's `flag: 'himalayantrail'`), reached by Aurora Ice Bay's signpost.
  ...(HIMALAYANTRAIL ? [{ id: 'himalayantrail', areaId: 'himalayantrail', ...at('himalayantrail') }] : []),
  // Stillwater Garden (the map step): only with ?templegarden=1 (the row's `flag: 'templegarden'`), in the Wilds, reached by The Long Hill's south signpost.
  ...(TEMPLEGARDEN ? [{ id: 'templegarden', areaId: 'templegarden', ...at('templegarden') }] : []),
  // The Zinc Quays, Paris (the map step): only with ?paris=1 (the row's `flag: 'paris'`), in the East Sea; Juniper's balloon is its way in, so no road of its own.
  ...(PARIS ? [{ id: 'paris', areaId: 'paris', ...at('paris') }] : []),
  // The Long Hill (the map step): only with ?hillpath=1 (the row's `flag: 'hillpath'`), in the Wilds, reached by Harvest Hollow's west signpost.
  ...(HILLPATH ? [{ id: 'hillpath', areaId: 'hillpath', ...at('hillpath') }] : []),
  ...(SOUK ? [{ id: 'souk', areaId: 'souk', ...at('souk') }] : []),
]);


// Land colours for the street places, as territories.js's LAND is for hers.
export const STREET_LAND = Object.freeze({
  ...(BONEBROOK ? { bonebrook: '#d8c9a0' } : {}),
  ...(CLOCKBEND ? { clockbend: '#b4bcc4' } : {}),
  docks: '#b7b9bf',
  ...(DUNES ? { dunes: '#ecd9a4' } : {}),
  fair: '#e9b7c9',
  farm: '#e3cf7e',
  ...(GRANITE ? { granite: '#b9c4b0' } : {}),
  ...(FLOATINGMARKET ? { floatingmarket: '#b8d6a8' } : {}),
  ...(CANYON ? { canyon: '#d9a07a' } : {}),
  ...(GREATWALL ? { greatwall: '#d3c3a0' } : {}),
  ...(SILVERLEAF ? { silverleaf: '#d6dcc0' } : {}),
  ...(CASTLEHILL ? { castlehill: '#c9d3b4' } : {}),
  ...(ARCHES ? { arches: '#e0b48f' } : {}),
  ...(POLDER ? { polder: '#e8cdd6' } : {}),
  ...(CANALLOCK ? { canallock: '#c3d6cf' } : {}),
  ...(ALPINE ? { alpine: '#c9dfae' } : {}),
  ...(BAMBOO ? { bamboo: '#bfd9c6' } : {}),
  ...(WATTLE ? { wattle: '#e3b48a' } : {}),
  ...(AURORA ? { aurora: '#cfe4f2' } : {}),
  ...(CHIMNEYVALE ? { chimneyvale: '#e6d3b8' } : {}),
  ...(NIGHTMARKET ? { nightmarket: '#e8c47a' } : {}),
  ...(FJORD ? { fjord: '#b9d3d6' } : {}),
  ...(KETTLEQUAY ? { kettlequay: '#c9b5a0' } : {}),
  ...(KETTLE ? { kettle: '#e6d9a8' } : {}),
  ...(SUNREED ? { sunreed: '#ecd29a' } : {}),
  ...(CENOTE ? { cenote: '#e8c9a0' } : {}),
  ...(WINDISLE ? { windisle: '#bcd9a6' } : {}),
  ...(LAVENDER ? { lavender: '#cdbfe0' } : {}),
  ...(TINYTOWN ? { tinytown: '#e9b9a8' } : {}),
  ...(RAILWAYHALT ? { railwayhalt: '#c9d6a8' } : {}),
  ...(PIRATECOVE ? { piratecove: '#e6d5a3' } : {}),
  ...(REDROCKDESERT ? { redrockdesert: '#e0b08e' } : {}),
  ...(REDWOODFOG ? { redwoodfog: '#a7c79c' } : {}),
  ...(STAROBSERVATORY ? { starobservatory: '#bdbde6' } : {}),
  ...(MANGROVEBOARDWALK ? { mangroveboardwalk: '#a9cf9c' } : {}),
  ...(TIDEPOOLCOVE ? { tidepoolcove: '#bcd9d3' } : {}),
  ...(TUMBLEFORD ? { tumbleford: '#e4cba3' } : {}),
  ...(SCENTMEADOW ? { scentmeadow: '#cdb8dc' } : {}),
  ...(STEPPE ? { steppe: '#d9cf90' } : {}),
  ...(SCOTTISHHIGHLANDS ? { scottishhighlands: '#b7c4a6' } : {}),
  ...(HIMALAYANTRAIL ? { himalayantrail: '#dfe8ef' } : {}),
  ...(TEMPLEGARDEN ? { templegarden: '#bcd3b0' } : {}),
  ...(PARIS ? { paris: '#d3c9d9' } : {}),
  ...(HILLPATH ? { hillpath: '#b7cf9a' } : {}),
  ...(SOUK ? { souk: '#e3c08c' } : {}),
  greenhouse: '#bfe3b5',
  hollow: '#d9a35a',
  lakefen: '#9fc9c4',
  lighthouse: '#cfdad2',
  park: '#b9dc8f',
  savanna: '#e0b562',
  seaside: '#ecdca8',
  terraces: '#c9c29a',
  treehouse: '#a6cf86',
});

// Places she reaches by a teleport gate and may then go back to by the map: drawn ONLY once she has walked the place
// (state.walks[id] >= 1), so the map never gives away a gate before she finds it. Snowville (the cold north) and the Jungle
// lodge (the warm east) are on the mainland; the Crystal Cave is on land by the Docks; the Moon is up in the sky and the Reef
// is the one place at sea (its patch of deep water is drawn under it).
export const GATE_PLACES = freezeAll([
  { id: 'reef', areaId: 'reef', ...at('reef') },
  { id: 'crystal', areaId: 'crystal', ...at('crystal') },
  { id: 'moon', areaId: 'moon', ...at('moon') },
  { id: 'jungle', areaId: 'jungle', ...at('jungle') },
  { id: 'snowville', areaId: 'snowville', ...at('snowville') },
  { id: 'venice', areaId: 'venice', ...at('venice') },
]);
export const GATE_LAND = Object.freeze({
  crystal: '#d9c4ec',
  jungle: '#72b86c',
  moon: '#cfd3e6',
  reef: '#7fc3cc',
  snowville: '#e4eef6',
  venice: '#a8c8d9',
});
// The places not on the mainland: the Reef's patch of deep water, and the Moon's rock in the sky.
export const AFAR_IDS = Object.freeze(['reef', 'moon']);

// Places that sit inside the town on the old map are now ordinary places of their own, joined to the town by a road.
export const TOWN_PLACES = freezeAll([
  { id: 'roofs', areaId: 'roofs', ...at('roofs') },
  { id: 'market', areaId: 'market', ...at('market') },
  { id: 'house', areaId: 'house', ...at('house') },
  ...(IS_FAMILY ? [{ id: 'family', areaId: 'family', ...at('family') }] : []),
]);

// Their land colours: roof slate, warm cobble, old timber.
export const TOWN_LAND = Object.freeze({ roofs: '#8e9bb0', market: '#d8b48a', house: '#a3876a', ...(IS_FAMILY ? { family: '#c49a6c' } : {}) });

// Her board's six places on the world map: the same radius as every other place.
export const BOARD_AT = Object.freeze({ town: LAYOUT.town, woods: LAYOUT.woods, moor: LAYOUT.moor, river: LAYOUT.river, pines: LAYOUT.pines, gorge: LAYOUT.gorge });

// The coast, west edge of the sea: the points of a cubic chain,
// M p0 C p1 p2 p3 C p4 p5 p6 ..., from the top of the world down the east side and round the south-east to the
// south shore (the sea carries on west under the land along y 925).
export const COAST = pts([[1850, -60], [1850, 150], [1850, 300], [1780, 380], [1720, 440], [1600, 440], [1585, 520], [1575, 600], [1575, 680], [1565, 760], [1555, 850], [1450, 925], [1300, 925]]);

// The roads between places: from and to are area ids, road is one cubic
// (M p0 C p1 p2 p3) from the edge of `from` to the edge of `to`.
export const GATEWAYS = Object.freeze([
  { id: 'town-park', from: 'neighborhood', to: 'park', road: [[968, 560], [978, 560], [986, 560], [995, 560]] },
  { id: 'park-fair', from: 'park', to: 'fair', road: [[1130, 446], [1130, 420], [1130, 400], [1130, 394]] },
  { id: 'park-farm', from: 'park', to: 'farm', road: [[1214, 520], [1330, 510], [1430, 490], [1430, 414]] },
  { id: 'town-docks', from: 'neighborhood', to: 'docks', road: [[860, 624], [860, 660], [860, 690], [860, 696]] },
  { id: 'docks-seaside', from: 'docks', to: 'seaside', road: [[940, 810], [980, 935], [1400, 935], [1430, 854]] },
  { id: 'town-roofs', from: 'neighborhood', to: 'roofs', road: [[790, 490], [740, 430], [690, 400], [668, 380]] },
  { id: 'town-market', from: 'neighborhood', to: 'market', road: [[920, 600], [950, 640], [985, 670], [1005, 690]] },
  { id: 'seaside-lighthouse', from: 'seaside', to: 'lighthouse', road: [[1440, 686], [1445, 650], [1450, 640], [1450, 634]] },
  { id: 'town-house', from: 'neighborhood', to: 'house', road: [[800, 590], [770, 640], [740, 670], [712, 690]] },
  { id: 'farm-treehouse', from: 'farm', to: 'treehouse', road: [[1360, 290], [1300, 240], [1230, 150], [1200, 120]] },
  // River to Harvest Hollow (on for everyone, ?hollow=0 turns it off: the model and the walkable map keep only the roads whose two places are shown).
  { id: 'river-hollow', from: 'river', to: 'hollow', road: [[226, 421], [225, 340], [175, 255], [130, 162]] },
  // River to Sunset Savanna (on for everyone, ?savanna=0 turns it off: the model and the walkable map keep only the roads whose two places are shown).
  { id: 'river-savanna', from: 'river', to: 'savanna', road: [[343, 512], [440, 690], [900, 630], [1197, 638]] },
  { id: 'farm-lakefen', from: 'farm', to: 'lakefen', road: [[1514, 336], [1528, 342], [1542, 350], [1556, 358]] },
  // Docks to Rock Canyon (on for everyone): out of the Docks' south-west corner to the red rock.
  ...(CANYON ? [{ id: 'docks-canyon', from: 'docks', to: 'canyon', road: [[789, 825], [783, 829], [777, 832], [771, 836]] }] : []),
  ...(DUNES ? [{ id: 'river-dunes', from: 'river', to: 'dunes', road: [[205, 563], [198, 571], [192, 579], [185, 587]] }] : []),
  // River to the Floating Market (behind ?floatingmarket=1): up from the River's north edge to the canal market.
  ...(FLOATINGMARKET ? [{ id: 'river-floatingmarket', from: 'river', to: 'floatingmarket', road: [[331, 456], [337, 452], [343, 448], [349, 444]] }] : []),
  ...(GRANITE ? [{ id: 'river-granite', from: 'river', to: 'granite', road: [[176, 496], [169, 495], [160, 495], [150, 494]] }] : []),
  // River to Bonebrook Valley (on for everyone, ?bonebrook=0 turns it off: the model and the walkable map keep only the roads whose two places are shown).
  ...(ARCHES ? [{ id: 'pines-arches', from: 'pines', to: 'arches', road: [[269, 89], [267, 82], [264, 72], [261, 61]] }] : []),
  ...(BONEBROOK ? [{ id: 'river-bonebrook', from: 'river', to: 'bonebrook', road: [[326, 553], [345, 568], [358, 580], [374, 592]] }] : []),
  // Snowville to Alpine Village (on for everyone, ?alpine=0 turns it off: the model and the walkable map keep only the roads whose two places are shown).
  ...(ALPINE ? [{ id: 'snowville-alpine', from: 'snowville', to: 'alpine', road: [[805, 163], [803, 165], [802, 166], [800, 167]] }] : []),
  // Jungle Lodge to Bamboo Mist (behind ?bamboo=1: the model and the walkable map keep only the roads whose two places are shown).
  ...(BAMBOO ? [{ id: 'jungle-bamboo', from: 'jungle', to: 'bamboo', road: [[1648, 104], [1646, 101], [1644, 99], [1642, 96]] }] : []),
  // Sunset Savanna to Wattle Creek (behind ?wattle=1: the model and the walkable map keep only the roads whose two places are shown).
  ...(WATTLE ? [{ id: 'savanna-wattle', from: 'savanna', to: 'wattle', road: [[1280, 736], [1280, 765], [1280, 790], [1280, 814]] }] : []),
  // Snowville to Aurora Ice Bay (behind ?aurora=1): north over the pass, through the gap between Clockbend and the cloud island, into the Cold North.
  ...(AURORA ? [{ id: 'snowville-aurora', from: 'snowville', to: 'aurora', road: [[870, 26], [845, -60], [790, -250], [670, -318]] }] : []),
  // Lake and Fen at Dusk to Night Market (behind ?nightmarket=1): east off the lake's shore, over a causeway to the island in the East Sea.
  ...(NIGHTMARKET ? [{ id: 'lakefen-nightmarket', from: 'lakefen', to: 'nightmarket', road: [[1724, 368], [1790, 375], [1860, 385], [1916, 394]] }] : []),
  // Snowville to Fjord Harbour (behind ?fjord=1): up between the cloud island and the Moon, into the Cold North.
  // Docks to Kettle Quay (behind ?kettlequay=1): south-east off the Docks' rim, east of Sunreed's causeway (which it never meets), then south-west over the sea to the Sunlands' harbour city.
  ...(KETTLEQUAY ? [{ id: 'docks-kettlequay', from: 'docks', to: 'kettlequay', road: [[895, 856], [960, 1060], [930, 1200], [840, 1282]] }] : []),
  ...(FJORD ? [{ id: 'snowville-fjord', from: 'snowville', to: 'fjord', road: [[915, 40], [1040, -20], [1100, -170], [1100, -285]] }] : []),
  // Snowville to Geyser Basin (behind ?kettle=1): east through the lane between the Treehouse village and the Moon, then north into the Cold North (it crosses Fjord Harbour's road once, on open ground).
  ...(KETTLE ? [{ id: 'snowville-kettle', from: 'snowville', to: 'kettle', road: [[915, 25], [1200, -5], [1500, 0], [1500, -365]] }] : []),
  // The Docks to Sunreed (behind ?sunreed=1): south off the shore then south-west over the sea, past Rock Canyon's spot (134 clear), to the island in the Sunlands.
  ...(SUNREED ? [{ id: 'docks-sunreed', from: 'docks', to: 'sunreed', road: [[850, 865], [850, 1020], [480, 1190], [184, 1248]] }] : []),
  // Seaside to Cenote Pueblo (behind ?cenote=1): south over the water, east of Wattle Creek's spot, to the Sunlands.
  ...(CENOTE ? [{ id: 'seaside-cenote', from: 'seaside', to: 'cenote', road: [[1396, 847], [1440, 960], [1380, 1120], [1234, 1203]] }] : []),
  // Lake and Fen to Gull Crater Isle (behind ?windisle=1): east over the water by a causeway round the north of Night Market's island.
  ...(WINDISLE ? [{ id: 'lakefen-windisle', from: 'lakefen', to: 'windisle', road: [[1730, 372], [1780, 120], [2150, 40], [2460, 295]] }] : []),
  // Granite Valley to Lavender Valley (behind ?lavender=1): west from the valley's edge over the water to the Wilds' island.
  // Lake and Fen to Tiny Town (behind ?tinytown=1): east off the lake's shore, south of Night Market's island, over a causeway to the toy table in the East Sea.
  ...(TINYTOWN ? [{ id: 'lakefen-tinytown', from: 'lakefen', to: 'tinytown', road: [[1724, 380], [1880, 560], [2080, 640], [2266, 570]] }] : []),
  ...(LAVENDER ? [{ id: 'granite-lavender', from: 'granite', to: 'lavender', road: [[-10, 491], [-90, 488], [-170, 505], [-244, 500]] }] : []),
  // Dune Oasis to Hazel Halt (behind ?railwayhalt=1): west from the dunes' edge over the water to the Wilds' south-west island.
  ...(RAILWAYHALT ? [{ id: 'dunes-railwayhalt', from: 'dunes', to: 'railwayhalt', road: [[46, 662], [-60, 720], [-190, 790], [-356, 828]] }] : []),
  // Dune Oasis to Pirate Cove (behind ?piratecove=1): south-west from the dunes' edge over the water to the far-west island.
  ...(PIRATECOVE ? [{ id: 'dunes-piratecove', from: 'dunes', to: 'piratecove', road: [[60, 705], [-90, 880], [-300, 1040], [-476, 1090]] }] : []),
  // Cenote Pueblo to Long Shadow Flats (behind ?redrockdesert=1): over the water from the host's rim to the island.
  ...(REDROCKDESERT && CENOTE ? [{ id: 'cenote-redrockdesert', from: 'cenote', to: 'redrockdesert', road: [[1265, 1334], [1310, 1372], [1340, 1400], [1375, 1426]] }] : []),
  // Harvest Hollow to The Redwood Hollow (behind ?redwoodfog=1): over the water from the host's rim to the island.
  ...(REDWOODFOG ? [{ id: 'hollow-redwoodfog', from: 'hollow', to: 'redwoodfog', road: [[6, 74], [-60, 65], [-150, 55], [-216, 42]] }] : []),
  // Bamboo Mist to The Star Observatory (behind ?starobservatory=1): over the water from the host's rim to the island.
  ...(STAROBSERVATORY && BAMBOO ? [{ id: 'bamboo-starobservatory', from: 'bamboo', to: 'starobservatory', road: [[1760, -125], [1763, -145], [1760, -160], [1760, -176]] }] : []),
  // Kettle Quay to Mangrove Boardwalk (behind ?mangroveboardwalk=1): over the water from the host's rim to the island.
  ...(MANGROVEBOARDWALK && KETTLEQUAY ? [{ id: 'kettlequay-mangroveboardwalk', from: 'kettlequay', to: 'mangroveboardwalk', road: [[792, 1424], [798, 1460], [802, 1495], [807, 1526]] }] : []),
  // Chimney Valley to Tidepool Cove (behind ?tidepoolcove=1): over the water from the host's rim to the island.
  ...(TIDEPOOLCOVE && CHIMNEYVALE ? [{ id: 'chimneyvale-tidepoolcove', from: 'chimneyvale', to: 'tidepoolcove', road: [[1662, 1334], [1670, 1390], [1680, 1450], [1688, 1516]] }] : []),
  // Cenote Pueblo to Tumbleford (behind ?tumbleford=1): over the water from the host's rim to the island.
  ...(TUMBLEFORD && CENOTE ? [{ id: 'cenote-tumbleford', from: 'cenote', to: 'tumbleford', road: [[1190, 1366], [1170, 1420], [1135, 1470], [1115, 1515]] }] : []),
  // Sunreed to The Steppe (behind ?steppe=1): over the water from the host's rim to the island.
  ...(SCENTMEADOW && SUNREED ? [{ id: 'sunreed-scentmeadow', from: 'sunreed', to: 'scentmeadow', road: [[85, 1340], [76, 1452], [60, 1540], [52, 1590]] }] : []),
  ...(STEPPE && SUNREED ? [{ id: 'sunreed-steppe', from: 'sunreed', to: 'steppe', road: [[120, 1335], [150, 1430], [250, 1500], [318, 1527]] }] : []),
  // Sunreed to Scottish Highlands (behind ?scottishhighlands=1): over the water from the host's rim to the island.
  ...(SCOTTISHHIGHLANDS && SUNREED ? [{ id: 'sunreed-scottishhighlands', from: 'sunreed', to: 'scottishhighlands', road: [[38, 1322], [-20, 1380], [-100, 1440], [-158, 1470]] }] : []),
  // Aurora Ice Bay to Himalayan Trail (behind ?himalayantrail=1): over the water from the host's rim to the island.
  ...(HIMALAYANTRAIL && AURORA ? [{ id: 'aurora-himalayantrail', from: 'aurora', to: 'himalayantrail', road: [[566, -406], [500, -415], [430, -425], [354, -433]] }] : []),
  // The Long Hill to Stillwater Garden (behind ?templegarden=1): south from the hill's foot along the Wilds' west water to the garden's island.
  ...(TEMPLEGARDEN && HILLPATH ? [{ id: 'hillpath-templegarden', from: 'hillpath', to: 'templegarden', road: [[-612, 296], [-604, 380], [-616, 470], [-628, 522]] }] : []),
  // Harvest Hollow to The Long Hill (behind ?hillpath=1): west from the Hollow's edge over the water to the Wilds' island.
  ...(HILLPATH ? [{ id: 'hollow-hillpath', from: 'hollow', to: 'hillpath', road: [[40, 100], [-120, 150], [-400, 215], [-600, 245]] }] : []),
  // Market Square to The Lantern Souk (behind ?souk=1: the model and the walkable map keep only the roads whose two places are shown).
  ...(SOUK ? [{ id: 'market-souk', from: 'market', to: 'souk', road: [[1068, 713], [1066, 711], [1064, 709], [1062, 707]] }] : []),
  // Seaside to Chimney Valley (behind ?chimneyvale=1): south over the water, east of Cenote Pueblo's road, to the Sunlands' east end.
  ...(CHIMNEYVALE ? [{ id: 'seaside-chimneyvale', from: 'seaside', to: 'chimneyvale', road: [[1476, 846], [1560, 980], [1650, 1100], [1650, 1166]] }] : []),
].map((g) => Object.freeze({ ...g, road: pts(g.road) })));

// The Moon's beam: a dotted line from the Park (where its gate is) up through the gap between the Fairground and the
// Farm, up past the Treehouse village and the Greenhouse, to the rock in the sky.
export const MOON_BEAM = pts([[1214, 500], [1290, 420], [1280, 200], [1280, -40]]);

// The camp mark is drawn by the renderer in the icon's row of its place's words (ui/territorymap.js campHtml); the model's camp
// keeps her colour and who it belongs to, and this anchor (the corner of its place).
export const WORLD_CAMP_OFF = Object.freeze([36, -72]);

// The island's star is a tap target of its own, 92 across: the smallest on
// the map, and still at least 44 px at the map's least zoom.
export const ISLAND_HIT_R = 46;

// What the world map shows for this save: her board's regions (kind 'board',
// from territoryMapModel), then the street places (kind 'street'), each with
// its name from the word tables and its state from placeState. touch: as
// placeState's (the home screen's getIsTouch).
export function worldMapModel(state, catalog, /** @type {{ touch?: boolean }} */ { touch = false } = {}) {
  const board = territoryMapModel(state, catalog, { touch });
  const edition = state?.edition;
  const regions = [
    ...board.regions.map((r) => {
      const [x, y] = BOARD_AT[r.id];
      return { ...r, kind: 'board', x, y, r: PLACE_R, ...(r.camp ? { camp: { ...r.camp, x: x + WORLD_CAMP_OFF[0], y: y + WORLD_CAMP_OFF[1] } } : {}) };
    }),
    ...STREET_PLACES.filter((p) => areaShown(catalog?.areas?.[p.areaId])).map((p) => ({
      id: p.id, areaId: p.areaId, x: p.x, y: p.y, r: p.r,
      // (a street place the catalog does not have yet is not built)
      kind: 'street', name: placeName(p.areaId, edition, catalog), status: catalog?.areas?.[p.areaId] ? 'built' : 'soon', camp: null,
      ...placeState(state, catalog, p.areaId, { touch }),
    })),
    ...GATE_PLACES.filter((p) => areaShown(catalog?.areas?.[p.areaId]) && Number(state?.walks?.[p.id]) >= 1).map((p) => ({
      id: p.id, areaId: p.areaId, x: p.x, y: p.y, r: p.r,
      kind: 'gate', afar: AFAR_IDS.includes(p.id), name: placeName(p.areaId, edition, catalog), status: 'built', camp: null,
      ...placeState(state, catalog, p.areaId, { touch }),
    })),
    // a place behind its own switch (flagplaces.js): drawn only while its catalog row is shown, afar in the sky like the Moon
    ...FLAG_PLACES.filter((p) => catalog?.areas?.[p.areaId] && areaShown(catalog.areas[p.areaId])).map((p) => ({
      id: p.id, areaId: p.areaId, x: p.x, y: p.y, r: p.r,
      kind: 'street', afar: true, name: placeName(p.areaId, edition, catalog), status: 'built', camp: null,
      ...placeState(state, catalog, p.areaId, { touch }),
    })),
    ...TOWN_PLACES.map((p) => ({
      id: p.id, areaId: p.areaId, x: p.x, y: p.y, r: p.r,
      kind: 'town', name: words().PLACE_WORDS[p.id] ?? placeName(p.areaId, edition, catalog), status: catalog?.areas?.[p.areaId] ? 'built' : 'soon', camp: null,
      ...placeState(state, catalog, p.areaId, { touch }),
    })),
  ];
  // The Savanna's map label says its lock short ("River 2 more"): the full line ("explore the River and Marshes 2 more times") is wide enough to touch the Market's label at its slot. Same requirement; the pop-up card keeps the long line.
  for (const r of regions) if ((r.id === 'savanna' || r.id === 'hollow') && r.locked && typeof r.mapLine === 'string') r.mapLine = r.mapLine.replace(/^explore (?:the )?(\S+)(?: and \S+)?/i, (/** @type {string} */ m, /** @type {string} */ w) => w[0].toUpperCase() + w.slice(1)).replace(/ more times$/, ' more');
  // Far: locked, and the place that opens it is not hers yet either. Unexplored land, no padlock (the next ones keep it).
  const mine = Array.isArray(state?.unlocked?.areas) ? state.unlocked.areas : [];
  for (const r of regions) /** @type {{ far?: boolean }} */ (r).far = r.locked && !mine.includes(areaOffer(state, catalog, r.areaId)?.requires?.area ?? '');
  const mochi = mochiOn() ? mochiNext(state) : null; // her face on the place she wants to go (slice 2)
  if (mochi) for (const r of regions) if (r.areaId === mochi.place) r.mochi = true;
  const next = markNext(state, regions); // the one "where next" cue (src/nextplace.js): at most one place carries it
  return {
    world: WORLD, regions, next, island: board.island, star: board.star, lake: board.lake, pond: board.pond,
    river: board.river, paths: board.paths, bridge: board.bridge, coast: COAST, gateways: GATEWAYS.filter((g) => (g.to !== 'savanna' || areaShown(catalog?.areas?.savanna)) && (g.to !== 'hollow' || areaShown(catalog?.areas?.hollow))),
  };
}

// Every circle a tap can land on, in drawing order: each region's, then the
// island's star (which leads to the Pines).
export function tapTargets(model) {
  return [
    ...model.regions, // (whole: the ring reads `next`, the pan x, y and r)
    { areaId: model.island.areaId, x: STAR.x, y: STAR.y, r: ISLAND_HIT_R },
  ];
}

// Where the map centres when it opens: today's place, else the town.
export function focusOf(model) {
  const at = model.regions.find((r) => r.selected) ?? model.regions.find((r) => r.id === 'town');
  return [at.x, at.y];
}
