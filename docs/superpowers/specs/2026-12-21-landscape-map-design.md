# The landscape map: one believable world, grouped by landscape (design, 2026-12-21)

Status: APPROVED by the owner on 2026-12-21, section 11 included. Plan: `docs/superpowers/plans/2026-12-21-landscape-map.md`. It replaces the placement parts of
`2026-12-10-world-map-expansion-design.md` (its zoom tiers, density rules and World Tour atlas stay).
Tags: **[owner]** he decided it, **[call]** my proposal, **[code]** read in the code on 2026-12-21, **(est.)** not measured.

Picture: `docs/pictures/landscape-map/map.jpg` (a drawing of shape and placement, not the game's renderer;
`tools/verify/landscape-map/draw.py` makes it).

## 1. Why

The map grew one world at a time. Worlds that did not fit were each given a small island and a causeway, so the map has one-world arms
sticking out of its core, and neighbours have nothing in common (a savanna beside a lighthouse). The owner wants worlds grouped logically,
on both the 2-D and the 3-D map.

**Goals.** A player can guess where a world is from what it looks like. The world looks like one real place. New worlds have an obvious home.
**Not goals.** Copying the real world's map. Merging the two maps into one. New worlds. A "show me markets" filter (a later idea).
**It fails if** a player loses a place they had opened, a secret world is given away, or the map is harder to read on a phone than today's.

## 2. Decided by the owner

- Group by **landscape**. [owner]
- The **balloon World Tour stays unchanged**. [owner]
- It must look **realistic and plausibly organised**, with no one-world "tentacles" bolted to the core. [owner]
- The second draft's shape and regions are the base for this design. [owner]
- The slowest device designed for is an **M1 iPad Air**. Limits set for the iPad 7 or 9 no longer apply. [owner]

## 3. The regions

| Region | Where, and why it is believable | In the game now | Being built or planned |
|---|---|---|---|
| Home and clan lands (13) | the mild middle | Peopleville, City Park, Rooftops, Market Square, Old House, Fairground, Greenhouse, Woods, River, Moor, Pines, Gorge | Tiny Town |
| Farm and flower country (6) | plains to the east | Appletree Farm, Harvest Hollow, Lantern Lake and Fen | Lavender Valley, Railway Halt, Steppe |
| Snow and ice (6) | the north coast, behind a range | Alpine Village, Fjord Harbour, Aurora Ice Bay, Snowville (secret) | Geyser Basin, Himalayan Trail |
| Mountains and big forests (9) | the wet west | Granite Valley, Treehouse Village, The Long Hill, Bonebrook Valley, Crystal Cave (secret) | Scottish Highlands, Star Observatory, Redwood Fog, Temple Garden |
| Drylands (10) | the south-west, dry because the mountains stop the rain | Lantern Souk, Rock Canyon, Arches, Sunset Savanna, Wattle Creek, Dune Oasis, Sunreed | Chimney Valley, Red Rock Desert, Tumbleford |
| Jungle and warm rivers (6) | the hot south-east | Bamboo Mist, Floating Market, Cenote Pueblo, Night Market, Jungle Lodge (secret) | Mangrove |
| Coast and islands (9) | the bay and the eastern sea | Old Docks, Seaside, Lighthouse Point, Gull Crater Isle, Venice (secret), the Reef (secret) | Kettle Quay, Pirate Cove, Tidepool Cove |
| The Sky (2) | above the north-east | Skyreach, the Moon (secret) | |

That is 61 places. The other eight are the World Tour's: Andean Terraces, the Great Wall, Silverleaf, Castle Hill, Clockbend, Tulip Polder,
Canal Lock and (coming) the Zinc Quays. Desert Southwest is not placed: its own spec says Red Rock Desert replaced it.

**Rule for the next world [call]:** it joins the region it looks like, at a free spot at least 184 map units from every neighbour. A region
holds at most 13 places (what one phone screen can show). A one-place island is allowed only if the world *is* an island.

## 4. Positions

Map units, north up, frame 4800 x 3280 (today 3600 x 2340). A slice may nudge a place by up to 40 units to clear a name.

- **Home:** Pines 1700,1120; Moor 2020,1040; Gorge 2320,1104; River 1660,1380; Woods 1970,1360; Peopleville 2270,1520; Rooftops 2380,1310; City Park 2600,1460; Fairground 2620,1230; Old House 1920,1620; Market Square 2200,1720; Tiny Town 2640,1670; Greenhouse 2840,1580
- **Farm:** Harvest Hollow 2880,940; Appletree Farm 3000,1180; Lavender Valley 3240,940; Lantern Lake and Fen 3240,1380; Railway Halt 3380,1170; Steppe 3300,670
- **Snow:** Aurora Ice Bay 1320,530; Fjord Harbour 1900,660; Geyser Basin 2380,470; Alpine Village 2270,780; Snowville 2660,670; Himalayan Trail 3020,630
- **Mountains:** Scottish Highlands 910,840; Star Observatory 1280,960; Granite Valley 980,1220; Redwood Fog 650,1400; Treehouse Village 1360,1400; Long Hill 940,1600; Temple Garden 680,1800; Crystal Cave 1300,1680; Bonebrook Valley 1000,1930
- **Drylands:** Sunset Savanna 960,2260; Wattle Creek 900,2540; Arches 1680,2140; Rock Canyon 2020,2100; Lantern Souk 2360,2100; Red Rock Desert 1780,2400; Tumbleford 2160,2370; Dune Oasis 1320,2460; Chimney Valley 1280,2780; Sunreed 1980,2700
- **Jungle:** Jungle Lodge 3460,2380; Bamboo Mist 3040,2320; Floating Market 3160,2620; Night Market 3810,2470; Cenote Pueblo 3520,2780; Mangrove 3200,2860
- **Coast:** Old Docks 2720,1870; Venice 3090,1650; Seaside 3490,1490; Lighthouse Point 3800,1270; Tidepool Cove 3280,2120; Reef 3580,1850; Kettle Quay 4140,1260; Pirate Cove 4360,1724; Gull Crater Isle 4470,2250
- **Sky:** Skyreach 4060,450; Moon 4420,450
- **Family build only:** its house (`family`) at 2050,1850, by Market Square. It is not counted in the 61.

## 5. Roads, boats and signposts

**What the code does today [code].** A map road (`GATEWAYS`, `src/worldmap.js`) is not only a line. Each of its two ends is a real signpost in a
world (`GATEWAY_ENDS`, `src/gateways.js`), and walking through one takes the cat to the other. So a map road that changes means two signposts change.

**Main roads (both worlds in the game now):** Peopleville to City Park, Rooftops, Market Square, Old House and Old Docks; City Park to
Fairground and Appletree Farm, and to the Greenhouse (drawn only: its way in stays the Park's archway, `src/teleport.js`); Rooftops-Gorge; Gorge-Moor; Old House-Woods; Woods-River; River-Pines; River-Treehouse;
Treehouse-Granite; Granite-Long Hill; Long Hill-Bonebrook; Bonebrook-Savanna; Farm-Harvest Hollow; Farm-Lantern Lake; Lantern Lake-Seaside;
Seaside-Lighthouse; Gorge-Alpine; Alpine-Fjord; Fjord-Aurora (round the fjord's head); Market-Souk; Souk-Rock Canyon; Canyon-Arches;
Canyon-Sunreed; Arches-Savanna; Savanna-Wattle; Savanna-Dunes; Docks-Bamboo; Bamboo-Floating Market; Floating Market-Cenote; Cenote-Night Market.

**Boats:** Old Docks to Seaside, Gull Crater Isle and (when built) Pirate Cove; Lighthouse Point to Kettle Quay (when built).

**Joining when built:** Geyser-Alpine; Himalayan and Steppe-Harvest Hollow; Highlands and Star Observatory-Granite; Redwood and Temple
Garden-Long Hill; Tiny Town-City Park; Lavender-Farm; Railway Halt-Lantern Lake; Tidepool-Bamboo; Red Rock-Arches; Tumbleford-Rock Canyon;
Chimney Valley-Dunes; Mangrove-Floating Market.

Rules, each with a test:
1. Every place that is on and not secret can be reached from Peopleville without passing through a secret or an unbuilt place.
2. The town's and the clan lands' border posts (`src/borderposts.js`) stay exactly as they are. The ways they already join, Peopleville to the
   Woods, Moor and River among them, are drawn as paths, not re-made.
3. Secret places (Snowville, Venice, Crystal Cave, Jungle Lodge, Reef, Moon) keep their hidden gates where they are today (`src/teleport.js`),
   even when the gate's world is now far away on the map: they are magic doors. They stay off the map until walked once; then a dotted
   path joins each to the nearest open place. No empty gap or label hints at one. A dotted path never opens a world.
4. The Moon and Skyreach are reached as today (the Park's stone ring; picked on the map after the Treehouse). Each beam is drawn as a short glow
   rising from its host, not a line across the world. Skyreach's beam counts as joined for rule 1.

**Count [code].** 12 of today's 33 map roads stay (one, Docks-Seaside, as a boat) and 21 go. New signpost pairs: 22 between worlds that are on
(Rooftops-Gorge, Old House-Woods, River-Treehouse, Treehouse-Granite, Granite-Long Hill, Long Hill-Bonebrook, Bonebrook-Savanna, Farm-Hollow,
Lantern Lake-Seaside, Gorge-Alpine, Alpine-Fjord, Fjord-Aurora, Souk-Canyon, Canyon-Arches, Canyon-Sunreed, Arches-Savanna, Savanna-Dunes,
Docks-Bamboo, Bamboo-Floating Market, Floating Market-Cenote, Cenote-Night Market, Docks-Gull Crater), and 3 for worlds built but not yet on
(Geyser-Alpine, Lavender-Farm, Chimney Valley-Dunes). This is the largest part of the work.

## 6. Opening worlds

- A **free** world opens after **2 walks in any world it is joined to by a road or boat of section 5**. The hint names the open neighbour nearest home. [call]
- Worlds that cost paws, the town's places and the clan lands keep today's rule only, so no price or first-week step is skipped. [call]
- **Today's rule for that world still counts as well**, so nobody loses progress and nothing gets slower than now. [call] Because it is worked out
  from walk counts already in the save, this needs **no save change**.
- Once switched on, this rule stays on for good: `?landscape=0` brings back the old map and signposts, but never locks a world the new rule opened.
- `areaOffer` (`src/areaoffer.js`) returns one requirement today. It becomes a list, and every reader changes with it: `progshop.js`,
  `territories.js`, `bordercross.js`, `gatecross.js`, `worldmap.js`, `ui/nextthing.js`, `ui/dressingroom.js`, `ui/firstweek.js`,
  `ui/clanpicker.js`, `nextjob/pointer.js`, `worldwalk/model.js`. The hidden gates' own `needWalks` do not change.
- A place already owned stays owned. Prices do not change. `KEPT_OFFERS` stays.
- No hint ever names a secret world the player has not found. (Today Alpine, Aurora and Fjord say "explore Snowville" and Bamboo says "explore the
  Jungle Lodge", to players who may never have found either.)

## 7. The World Tour

Balloon, stops, atlas page and landings do not change. Its places have no road and stand on no region's land, so their pins leave the land; one
balloon badge beside the map opens the atlas. The All places list is built from the map's places
[code], so it gets a "World Tour" group of its own; a tap there opens the atlas at that stop. [call]

## 8. What it looks like

**Both maps.** One continent of about half the frame. Mountain ranges between snow and the green middle, and between forest and drylands; a small
range between drylands and jungle. Four rivers that start in hills and end in the sea. A deep fjord, an eastern bay with the Old Docks at its
head, a long point for the lighthouse, a southern gulf, islands of different shapes. Region colours blend over a wide band, never a hard line.
Peopleville has the home marker and a larger name. The islands and causeways made one per world are deleted.

**2-D map** (`src/ui/territorymap.js`). The land is drawn from the shared coast and region colours instead of one wobbly patch per place. Her
own drawing (lake, island and its star, river, pond, bridge, camps) stays, moved with the Woods, River and Pines as one group so it still
reads as hers.

**3-D map** (`src/worldwalk/terrain.js`). The same coast and rivers, ranges as height, region colours on the ground. **The Board style**
(`src/worldwalk/board.js`) gets the same outline.

**Phone.** Zoomed out: one badge per region plus the balloon (9). Zoomed in: that region's places, at most 13. The world is wider than
today's, so the badge size and the zoomed-out scale in `src/ui/mapframe.js` and `mapbadges.js` are worked out from the frame, not fixed numbers;
every tap target stays 44 px or more. The map still opens round today's place.

## 9. How it is built

One new file, `src/mapregions.js`, holds everything once: regions, places, coast, ranges, rivers, roads, boats. Both maps and the unlock rule
read it. It replaces `MAPLANDS`, the chips in `src/worldwalk/life/regions.js` and, slice by slice, `LAYOUT`, `COAST` and `GATEWAYS`.
Everything sits behind one switch, `?landscape=1`, read at load, until the owner has seen it. With the switch off, both maps are exactly as today.

| Slice | What | Done when |
|---|---|---|
| 1. Data | `src/mapregions.js`, the switch, its `features/editions.json` line, rules as tests | spacing, on-land, near-water, 13-per-region, reachability and no-secret-hint tests pass; nothing visible |
| 2. 2-D map | coast, regions, roads, badges, home marker | pictures on phone, iPad and laptop; the old map unchanged with the switch off |
| 3. 3-D map | terrain, ranges, rivers, roads, boats; then the Board style | the same pictures; smooth on an M1 iPad Air, measured, with the new ceiling written into the test |
| 4. Signposts and unlocks | the new pairs, one region per pull request (home and farm, snow, mountains, drylands, jungle and coast) | every road can be walked both ways; the opening rule and its hints |
| 5. Words and list | region names in both word sets; All places grouped by region | names checked in both word sets |
| 6. Switch on | the owner looks at both maps; then on for everyone with `?landscape=0` to undo; later the old layout is deleted and `docs/new-world.md` updated | his yes |

Slices 2, 3, 4 and 5 can be built at the same time once 1 has merged; within a slice one builder owns each shared file. Map steps for worlds not on the map yet wait for slice 1.

**Risks**
- **Speed.** Today's ceiling for the whole map, 50,000 triangles, was set for the iPad 7 and goes. An M1 iPad Air is not unlimited: test-bot readings on
  2026-12-21 were well under 60 frames a second in the busiest worlds (the bot itself slows the game by an amount not yet measured). So slice 3
  works to 100,000 triangles [call], keeps the map to a few draw calls, measures it on an M1 Air, and records the ceiling that holds 60 with room to
  spare. The land's 2-unit grid can probably stay (about 40,000 triangles over the bigger frame, est.).
- **Download size.** The map chunk has its own ceiling; deleting the per-world islands should pay for the new data (est.). Start-up must not grow.
- **Tests.** Dozens of tests pin today's positions. They stay green with the switch off; slice 6 updates them, never loosens them.
- **Playing together.** Walking on together checks the host's signposts (`src/gatecross.js`), so two players with different switch settings would be
  refused at a new road. Until slice 6 only testers use the switch; after it, both sides update as they do for any release.
- **Also reading positions:** `flagplaces.js`, `maplands.js`, `ui/mapbadges.js`, `ui/mappan.js`, `worldwalk/lands.js`, `LAKE_Y` in `terrain.js`, the
  balloon's `MAP_SPOT`. No job, story or save holds a position or a road id.
- **Collisions.** World map steps and switch-ons edit the same files. Slice 1 lands alone; after it, a new world adds one row in one file.
- **Familiarity.** Players know today's map. Home stays in the middle in roughly the same order, and the map opens where the cat is.

## 10. Approaches considered

1. **Move the places, keep today's roads, signposts and unlocks.** Smallest. But roads would run right across the world (the River to the Savanna,
   the Docks to Sunreed) and the regions would mean nothing when walking.
2. **New land, new roads, new signposts, behind one switch, in slices (recommended).** The most work, mostly signposts. Map, walking and hints agree.
3. **Repaint only: colour today's map by region without moving anything.** Quick, but today's neighbours do not match, so it would be a patchwork.

## 11. For the owner to confirm

1. Approach 2: signposts inside the worlds move so that walking matches the map.
2. Free worlds open from any road neighbour, and the old way still counts.
3. The seven World Tour pins leave the land and are reached from the balloon badge.
4. The passport's five groups (his own, 2026-11-27: Urban, Suburban and rural, Shore, Clan lands, Other worlds) **stay as they are** for now. [call]

## 12. Left to the builder

Curve shapes, noise, exact colours, how names step aside, signpost spots inside each world, file splits under the size limits.
