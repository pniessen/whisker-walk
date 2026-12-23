// Lands on the bigger world map (docs/superpowers/specs/2026-12-10-world-map-expansion-design.md, M0).
// Each land holds a shape (bounds), its slot coordinates, and the place ids in it.
// New worlds' map steps add their id to their land's list and take the next free slot.
// LAYOUT keeps its 22 entries; worldMapModel reads new places from maplands.js.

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
import { templegardenOn } from './templegardenflag.js';
import { railwayhaltOn } from './railwayhaltflag.js';
import { piratecoveOn } from './piratecoveflag.js';
import { parisOn } from './parisflag.js';
import { hillpathOn } from './hillpathflag.js';
import { tinytownOn } from './tinytownflag.js';
import { tidepoolcoveOn } from './tidepoolcoveflag.js';
import { tumblefordOn } from './tumblefordflag.js';
import { steppeOn } from './steppeflag.js';
import { scentmeadowOn } from './scentmeadowflag.js';
import { scottishhighlandsOn } from './scottishhighlandsflag.js';
import { himalayantrailOn } from './himalayantrailflag.js';
import { mangroveboardwalkOn } from './mangroveboardwalkflag.js';
import { starobservatoryOn } from './starobservatoryflag.js';
import { redwoodfogOn } from './redwoodfogflag.js';
import { redrockdesertOn } from './redrockdesertflag.js';

export const MAPLANDS = Object.freeze({
  homeLand: Object.freeze({
    name: 'Home Land',
    bounds: { x: 100, y: -60, w: 1760, h: 1010 }, // unchanged, x 100 to 1860, y -60 to 950
    slots: [],
    ids: [],
  }),
  wilds: Object.freeze({
    name: 'The Wilds',
    bounds: { x: -800, y: -60, w: 910, h: 1010 }, // west, x -800 to 110, y -60 to 950
    slots: [
      [-70, 320], // Hollow slot
      [-400, 430], // Bonebrook slot
      [-100, 650], // Lake and Fen slot
      [-640, 250], // Hill Path slot (taken by The Long Hill's map step, ?hillpath=1)
      [-280, 500], // Lavender Valley slot (was spare 1: hill terraces and a stone farm, the Wilds' south-west; checked origin/main and open map-step PRs #2018 #2025 #2026 #2035, none claims it)
      [-580, 150], // spare 2 (too near The Long Hill's slot, 117 away, for another place)
      [-440, 830], // Hazel Halt's (Railway Halt): a free position in the Wilds' south-west sea (inside the bounds with the name's room, 358 from Lavender Valley's slot, 385 from the Lake and Fen slot, 520 from Andean Terraces); checked origin/main and every open map-step PR (gh pr list: only a Dependabot bump matches), none claims it
      [-640, 560], // Stillwater Garden's (Temple Garden): a free position in the Wilds' west (the spares are taken or too near The Long Hill's), south of the hill over the water: 310 from The Long Hill, 273 from Bonebrook, 365 from Lavender Valley, 336 from Hazel Halt's, inside the bounds with the name's room; checked origin/main and every open map-step PR, none claims it
      [-300, 30], // The Redwood Hollow's (Redwood Fog): a free position in the Wilds' north-west sea, west of Harvest Hollow (390 from it, 294 from the spare at [-580, 150], 390 from The Long Hill, 345 from Bonebrook; y 30 keeps the name's room inside the bounds); checked origin/main and every open map-step PR (the only others open are this batch's and Dependabot), none claims it
    ],
    ids: [...(hillpathOn() ? ['hillpath'] : []), ...(lavenderOn() ? ['lavender'] : []), ...(railwayhaltOn() ? ['railwayhalt'] : []), ...(templegardenOn() ? ['templegarden'] : []), ...(redwoodfogOn() ? ['redwoodfog'] : [])], // The Redwood Hollow takes the slot at [-300, 30] (?redwoodfog=1); The Long Hill takes its own reserved slot (Hill Path, its map step, ?hillpath=1), Lavender Valley the first spare (its map step, ?lavender=1)
  }),
  coldNorth: Object.freeze({
    name: 'The Cold North',
    bounds: { x: 100, y: -640, w: 1760, h: 580 }, // north, over pass from Snowville, y -640 to -60
    slots: [
      [650, -400], // Aurora Ice Bay slot
      [1100, -350], // Fjord Harbour slot (was spare 1)
      [1500, -450], // Geyser Basin slot (was spare 2)
      [270, -440], // Himalayan Trail's: a free position in the Cold North's west, 380 west of Aurora Ice Bay's slot (386 from the nearest Home Land place, Arches; x 270 and y -440 keep the name's room inside the bounds); checked origin/main and every open map-step PR (#2243 Wilds, #2297 the first batch, both already in this branch's base), none claims it
    ],
    ids: [...(auroraOn() ? ['aurora'] : []), ...(fjordOn() ? ['fjord'] : []), ...(kettleOn() ? ['kettle'] : []), ...(himalayantrailOn() ? ['himalayantrail'] : [])], // Geyser Basin takes the third (?kettle=1: geysers are a northern volcanic-plateau place, so the Cold North, and the atlas is virtual);  Aurora Ice Bay takes the first slot (its map step, ?aurora=1), Fjord Harbour the second (?fjord=1: a fjord is a northern coast, so the Cold North; the World Tour atlas is virtual)
  }),
  sky: Object.freeze({
    name: 'The Sky',
    bounds: { x: 1240, y: -640, w: 620, h: 580 }, // NE, round the Moon, x 1240 to 1860, y -640 to -60
    slots: [
      [1620, -390], // Skyreach slot
      [1760, -260], // The Star Observatory's: a free position in The Sky's north-east, 220 north of Bamboo Mist (clear of Skyreach's slot by 191, of Bamboo Mist by 220, of Geyser Basin by 270; inside the bounds with the name's room); checked origin/main and every open map-step PR, none claims it
    ],
    ids: [...(starobservatoryOn() ? ['starobservatory'] : [])], // The Star Observatory takes the second slot (?starobservatory=1)
  }),
  sunlands: Object.freeze({
    name: 'The Sunlands',
    bounds: { x: -800, y: 950, w: 2600, h: 750 }, // south sea, x -800 to 1800, y 950 to 1700
    slots: [
      [150, 1440], // Sunset Savanna slot
      [560, 1500], // Dune Oasis slot
      [1010, 1430], // Rock Canyon slot
      [1440, 1480], // red-rock desert slot (taken by Long Shadow Flats, the red rock desert, ?redrockdesert=1)
      [100, 1250], // Sunreed slot (was spare 1: the Pyramids' river land, the west end of the Sunlands, clear of Cenote Pueblo's slot)
      [1200, 1280], // Cenote Pueblo slot (was spare 2: the sun-baked hill village fits the sunlands, and this slot is the nearest to the Seaside)
      [1650, 1250], // Chimney Valley's: a free position at the Sunlands' east end (the spares were taken), across the water from the Seaside, 300 from the red-rock slot and 450 from Cenote Pueblo, inside the bounds with the name's room
      [780, 1340], // Kettle Quay's: a free position out at sea in the middle of the Sunlands (the spares were taken), a harbour city on a strait between Sunreed's island and Cenote Pueblo's: 400 from Cenote Pueblo, 660 from Sunreed, 430 from Rock Canyon, 250 or more from the reserved slots either side, and south-east of Sunreed's causeway, so its own road from the Docks keeps east of it
      [-560, 1100], // Pirate Cove's: a free position in the Sunlands' far-west sea (the Wilds' west is full: Temple Garden's PR #2243 holds [-640, 560], Hazel Halt [-440, 830]; inside the bounds with the name's room, 295 from Hazel Halt's slot, 677 from Sunreed's); checked origin/main and the open map-step PRs #2243 (Wilds [-640, 560]) and #2246 (East Sea [2350, 560]), neither claims it
      [1700, 1600], // Tidepool Cove's: a free position in the Sunlands' south-east corner, 350 south of Chimney Valley (286 from the red-rock slot, 440 from Cenote Pueblo, clear of every claimed slot; y 1600 keeps the name's room inside the bounds); checked origin/main and every open map-step PR, none claims it
      [820, 1610], // Mangrove Boardwalk's: a free position at the Sunlands' south edge, 270 south of Kettle Quay's slot (273 from it, 262 from Rock Canyon's slot, 282 from Dune Oasis's; the name's room inside the bounds); checked origin/main and every open map-step PR, none claims it
      [-230, 1500], // Scottish Highlands': a free position in the Sunlands' south-west sea, 414 from Sunreed's slot, 520 from Pirate Cove's and 380 from the Savanna slot; checked origin/main and every open map-step PR, none claims it
      [330, 1610], // The Steppe's: a free position at the Sunlands' south edge between the Savanna and Dune Oasis slots (248 and 255 from them, 490 from Mangrove Boardwalk's); checked origin/main and every open map-step PR, none claims it
      [1110, 1600], // Tumbleford's: a free position at the Sunlands' south edge, south-west of Cenote Pueblo (290 from Mangrove Boardwalk's, 351 from Long Shadow Flats', 197 from the Rock Canyon slot); checked origin/main and every open map-step PR, none claims it
      [50, 1610], // Scent Meadow's: a free position at the Sunlands' south edge between the Scottish Highlands and Steppe slots (280 from The Steppe's, 287 from Scottish Highlands'; pastoral like both); checked origin/main and every open map-step PR, none claims it
    ],
    ids: [...(sunreedOn() ? ['sunreed'] : []), ...(cenoteOn() ? ['cenote'] : []), ...(chimneyvaleOn() ? ['chimneyvale'] : []), ...(kettlequayOn() ? ['kettlequay'] : []), ...(piratecoveOn() ? ['piratecove'] : []), ...(redrockdesertOn() ? ['redrockdesert'] : []), ...(tidepoolcoveOn() ? ['tidepoolcove'] : []), ...(mangroveboardwalkOn() ? ['mangroveboardwalk'] : []), ...(scottishhighlandsOn() ? ['scottishhighlands'] : []), ...(steppeOn() ? ['steppe'] : []), ...(tumblefordOn() ? ['tumbleford'] : []), ...(scentmeadowOn() ? ['scentmeadow'] : [])], // Scottish Highlands, The Steppe and Tumbleford take the three south-edge slots (?scottishhighlands=1, ?steppe=1, ?tumbleford=1); Himalayan Trail takes the Cold North's fourth (?himalayantrail=1); Long Shadow Flats takes the red-rock slot, Tidepool Cove and Mangrove Boardwalk the two south ones (?redrockdesert=1, ?tidepoolcove=1, ?mangroveboardwalk=1); Pirate Cove takes the far-west slot (?piratecove=1); Sunreed takes the first slot, Cenote Pueblo the last (their map steps, ?sunreed=1, ?cenote=1), Chimney Valley the extra one beside it (?chimneyvale=1), Kettle Quay the one in the middle of the south sea (?kettlequay=1)
  }),
  eastSea: Object.freeze({
    name: 'The East Sea',
    bounds: { x: 1860, y: -60, w: 840, h: 1010 }, // east, x 1860 to 2700, y -60 to 950
    slots: [
      [2000, 400], // Night Market slot (was spare 1, an island slot: an evening market on a lit island, a causeway east from Lake and Fen)
      [2500, 300], // Gull Crater Isle slot (was spare 2, an island slot: a windswept crater isle out in the East Sea)
      [2150, 760], // The Zinc Quays (Paris) slot: a free position in the East Sea (both spares were taken; the atlas land is virtual, so the World Tour stop gets its own sea slot), south of Night Market's, 390 from it and 440 from the Reef, clear of every claimed slot
      [2350, 560], // Tiny Town's: a free position in the East Sea (both spares were taken; a toy train table on its own island fits the quiet sea), 283 from The Zinc Quays' slot, 300 from Gull Crater Isle's, 350 from Night Market's, clear of every claimed slot; checked origin/main and every open map-step PR (#2233 and #2243 claim Wilds slots only), none claims it
    ],
    ids: [...(nightmarketOn() ? ['nightmarket'] : []), ...(windisleOn() ? ['windisle'] : []), ...(parisOn() ? ['paris'] : []), ...(tinytownOn() ? ['tinytown'] : [])], // Tiny Town takes the fourth, its own sea slot (?tinytown=1); Night Market takes the first slot (its map step, ?nightmarket=1), Gull Crater Isle the second (its map step, ?windisle=1; the atlas land is virtual, so the island has its own sea slot)
  }),
  atlas: Object.freeze({
    name: 'World Tour atlas',
    bounds: { x: 0, y: 0, w: 0, h: 0 }, // virtual, opened by the balloon
    slots: [],
    ids: [],
  }),
});

// Badge positions for the world tier (at 0.108 px per unit on a phone, the world tier).
// Each badge is 44 px or more, centred on its land. The spec names and approximate centres.
export const LANDS = Object.freeze([
  { key: 'homeLand', name: 'Home Land', badgePos: [980, 445] },
  { key: 'wilds', name: 'The Wilds', badgePos: [-345, 445] },
  { key: 'coldNorth', name: 'The Cold North', badgePos: [600, -350] },
  { key: 'sky', name: 'The Sky', badgePos: [1550, -350] },
  { key: 'sunlands', name: 'The Sunlands', badgePos: [500, 1150] },
  { key: 'eastSea', name: 'The East Sea', badgePos: [2000, 445] },
  { key: 'atlas', name: 'World Tour', badgePos: [0, 0] }, // virtual, opened by balloon
]);

/** Find which land a point (x, y in world units) belongs to, or null if it's outside all lands. */
export function landAt(/** @type {number} */ x, /** @type {number} */ y) {
  for (const [key, land] of Object.entries(MAPLANDS)) {
    if (key === 'atlas') continue; // virtual land
    const b = land.bounds;
    if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) return key;
  }
  return null;
}
