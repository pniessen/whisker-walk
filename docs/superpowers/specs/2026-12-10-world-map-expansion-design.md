# A bigger world map for 40+ places (design, 2026-12-10)

Design only: no game code changes. The pictures are flat mock-ups, not the game's renderer: the Home Land in them is read from the
real `src/worldmap.js` (`LAYOUT`, `GATEWAYS`), the rest is the proposal. Generator: `tools/verify/world-map-expansion/make-mockups.mjs`
(it also prints the counts quoted below). The sheet is `docs/pictures/world-map-expansion/sheet.png`; the single pictures sit beside it.

## Why

The owner (2026-12-10): "Since we are adding many more areas/worlds (15?), we should also expand the map scope, e.g. more land,
more water, etc, so density doesn't become overwhelming." Today 22 places stand on one 1840 x 920 continent (the Moon above it, the
Reef at sea). The build list adds about 20 more (Hollow, Bonebrook, Lake and Fen, Venice, Aurora Ice Bay, Skyreach, Sunset Savanna,
Dune Oasis, the Great Wall, Andean terraces, Paris, London, Rock Canyon, Hill Path, Tulip Polder, Fjord Harbour, the Pyramids, Easter
Island, Yosemite, one red-rock desert), about 42 in all, and every new world gets a map step.

## What I measured (today's code)

| Fact | Number | Where |
|---|---|---|
| Places on the map, all switches on | 22 (of the grid: 5 columns x 4 rows, 270 x 190 units; every place radius 84) | `src/worldmap.js` |
| The 2-D zoom-out floor | 0.478 px per map unit, because the island's star (92 units across) must stay 44 px; a phone (390 px) then sees 815 x 1765 units | `src/ui/mapframe.js` `floorScale`, `MIN_TARGET_PX` |
| Most places on one screen at that floor | phone **13**, laptop **22**, TV **22** (so a laptop and a TV already show the whole map) | `make-mockups.mjs` |
| The 3-D map's triangles (22 places, all walked) | **32,625**: the land 7,606, the other 25,019 are places, roads and scenery (about 1,140 a place) | measured with `buildTerrain` |
| The test ceiling for that map | 50,000 (iPad 7 budget; the owner raised it to 50,000 on 2026-12-17; the areas themselves run to 75,000 with a shadow pass) | `test/worldwalk.detail.test.js` |
| The 3-D map's land | 184 x 92 scene units; the camera's far end is fitted to it | `terrain.js` `COAST`, `scene.js` `overviewDist` |
| The map's lazy chunk | 34 kB gzip ceiling; the Board style 12 kB, on top | `scripts/buildjson.mjs` |

Three things follow. (1) Calm today means **at most 13 pins on a phone screen and 22 on a laptop or TV**; I keep those as the rules.
(2) Naively adding 20 places to the same map breaks two numbers: the 3-D map goes to about 65,000 triangles (42 places x 1,140, plus
about 2.2 times the land), over its 40,000 ceiling, and a phone at the floor zoom can never see the whole world, because the floor is
set by the smallest tap target, not by the world's size. (3) Players know where the 22 places are (the two children, and everything
in `docs/` that points at them), so they must not move.

## The four options

Pictures: B is `overview-b.png`, A is `overview-a.png`.

**A. One bigger continent.** Grow the land to a grid of 8 x 6 and put all 42 places on it. Simplest to build (one coordinate space,
one set of roads), and nothing is "far". But there is no water and no rest for the eye (the first of the owner's two asks), 42
names are always competing, a phone at the floor sees 17 places at once (over the 13 that read calmly today), the whole map cannot be
seen on a phone at all, and the 3-D map is about 65,000 triangles. The real-place stops (Paris, London, Venice) sit next to a farm.

**B. One world of six lands, one atlas (recommended).** The Home Land stays exactly where it is. The world frame grows around it
and the new worlds are placed **by kind**: the Wilds to the west (by road), the Cold North over the pass from Snowville (by road), the
Sky above (the Moon's beam and the balloon), the Sunlands across the south sea (by ferry), the East Sea (quiet water with the Reef, and
room to grow). The **real named places** (Venice, Paris, London, the Great Wall, Andean terraces, the Pyramids, Easter Island,
Yosemite, Tulip Polder, Fjord Harbour: ten) are not on the map's land at all: they are one **World Tour atlas** page that the balloon
opens. The map's zoom has three tiers (world, land, place) inside the same pan and zoom the map has now, so there is no new screen to
learn on the way in. 32 places on the map, 10 in the atlas.

**C. Three separate maps** (neighbourhood, region, globe), each its own screen. The calmest picture at each level and cheap to draw,
but "Change place" becomes up to three taps and a screen change for a place a child knows, the back-and-forth needs its own
navigation, and three screens are three things to test on a phone, a pad and a TV. Its best idea, a separate globe for real places, is
the atlas of B; the rest of C is what B's zoom tiers do without leaving the map.

**D. An archipelago**: every group an island, everything by boat. The most "water", but it breaks the one rule the map has (every place
is reachable on foot from every other, `graph.js` joins whatever is apart) and makes the common trip (town to the Park) a boat ride.

**Recommendation: B.** It is the only one that keeps today's counts (13 / 22) on every screen, keeps the Home Land untouched, gives
water and quiet space on purpose, keeps the 3-D map under its ceiling (section 5), needs no save change, and lets the world grow by
about 20 more places without another redesign (reserved slots, dashed in the picture).

## 1. Shape and placement

The frame (map units, north up): x from -900 to 2700, y from -640 to 1700, that is 3600 x 2340, about five times the area of today's
map (the Home Land is a fifth of it; sea is about a third). Both maps already allow a negative y (the Moon is at -135); **a negative x
is new**, so step 1 of the build checks both maps for an assumption that x is 0 or more (if there is one, the fix is one offset
constant and the Home Land's numbers stay as they are).

| Land | Kind | Where | Places | Reached by |
|---|---|---|---|---|
| Home Land | the town and its neighbours, today's map | unchanged (x 100 to 1860, y -60 to 950) | 20 (the 22 less the Moon and the Reef) | roads (today's) |
| The Wilds | woodland, fen, hills | west, x -800 to 110 | Hollow, Bonebrook, Lake and Fen, Hill Path | road from the River; mountains close the west edge |
| The Cold North | snow, ice, a bay | north, over the pass from Snowville | Aurora Ice Bay | road over the pass |
| The Sky | clouds | north-east, round the Moon | the Moon, Skyreach | the Moon's beam (today), the balloon |
| The Sunlands | savanna, dunes, red rock | across the south sea, y 1250 to 1700 | Sunset Savanna, Dune Oasis, Rock Canyon, the red-rock desert | ferry from the Docks |
| The East Sea | open water | east, x 1900 to 2700 | the Reef | pier from the Seaside (today); two island slots held |
| World Tour atlas | real places | a page, opened by the balloon | the ten above | the tour balloon |

**The rule for a new world** (so nobody argues about it later): a place that is a *real named place* goes in the atlas; an *invented*
place goes on the land that matches its kind (cold, dry, wet, high, sea, sky). If a land is full (about 8 places), the next one starts
a new land or takes a spare slot; spare slots are drawn as dashed rings and are not places (8 are held in the picture).

Assumptions I could not check (the briefs for those worlds are not in this branch): that Hollow, Bonebrook, Lake and Fen and Hill
Path are woodland or fen or hill places; that "Lake/Fen" is one place; that Skyreach is a sky place; that the tour balloon starts at the
Fairground (the pictures put its pad on the Fairground's north edge, marked B). If the tour job's design chose a different start, only
that marker moves.

## 2. Land and water that are not empty

- **Seas** are the quiet space: wave marks, a ship, a whale are scenery only, never a button. About a third of the frame is sea,
  and no label sits on it.
- **Coasts** are edges you can see and travel across: the sea carries the ferry line (dotted blue) and the sky carries the beam and
  the balloon line (red dots).
- **Mountains** close the west (the Wilds' edge) and are the pass in the north: edges that are also routes.
- **Rivers and lakes** stay as they are in the Home Land; the Wilds get the fen.
- **Space between lands** is deliberate: every land is at least one land-width of sea or pass from the next, so a screen shows one
  land well, and the eye rests between them.
- **Sky** is its own band over the north-east, soft-edged, with cloud puffs: the same device the Moon already uses.

## 3. Density rules

| Rule | Phone upright | Laptop / TV |
|---|---|---|
| Pins on screen at once (a pin is a place button) | at most **13** (today's proven maximum) | at most **22** |
| Names on screen at once | the same as pins, and a name never covers another place's pin (`declutter.js` already ranks: here, next, open, shut) | the same |
| Tap target | 44 px or more, always | 44 px or more |
| What happens above the cap | the pins of the *farthest* lands give way to **one badge per land** (name and count), nearest land stays whole | same |

The three zoom tiers fall out of the cap, not out of fixed numbers, so they adapt to the device:

1. **World tier** (zoomed out): seven badges (six lands and the atlas), each 44 px or more, plus a list under the map on a phone so a
   child can pick a land without hunting. Phone picture 1. On a phone the world is 0.108 px per unit, so no place can be a pin here
   (a pin would be 18 px).
2. **Land tier** (today's floor, 0.478 px per unit on a phone): the pins and names of the land in view; at most 13 / 22. Phone
   picture 2 (the Home Land, 13 pins).
3. **Place tier** (zoomed in): every name, with its line; the island's star appears here (it needs 0.478 or more to be 44 px). Phone
   picture 3.

Counts at each zoom, from the mock-up's data (most places a window can hold; "now" is today's 22, "B" is the 32 on the new map; the
badge rule keeps what is *drawn* under the cap):

| Zoom (px/unit) | Phone now / B | Laptop now / B | TV now / B |
|---|---|---|---|
| 0.478 | 13 / 14 | 22 / 29 | 22 / 32 |
| 0.40 | 13 / 16 | 22 / 30 | 22 / 32 |
| 0.30 | 18 / 22 | 22 / 32 | 22 / 32 |

So the badge rule is what holds the cap on a laptop and a TV at the floor; without it B would show 29 to 32 pins there. The phone at its
old floor shows 14 (one over, at the seam of the Home Land and the Wilds: a land-edge place gives way, as a name does today).

**The camera and the 3-D overview.** `camera.js` keeps its two ends: the close follow view and the Home Land overview (today's `far`,
unchanged, so the picture players know does not change). One end is added beyond it: the **world** distance, which fits the frame. There
the landmarks are not drawn (a 9-unit landmark is about 14 px on a phone, a smudge) and the seven badges are billboard sprites. The
pan clamp (`clampToLand`, one polygon today) takes a list of lands plus 6 units of shore and the sea corridors between, so a pan can
reach the Sunlands but not drift into empty frame.

**The 2-D map** (`mappan.js`) already pans and zooms by viewBox. It gets: the new `WORLD_VIEW`, a lower floor (0.108 on a phone, the frame
fitted), the tier switch (a class on the map, the way `quiet` is toggled now), and the cap rule. Pins are only the visible land's, so DOM
stays at today's count.

## 4. Travel

- **Roads only near home**, by land: Home Land, Wilds, Cold North (three lands on one continent). Nothing else is walked.
- **A ferry** to the Sunlands, from the Docks' pier (a new `ferry` link kind beside the Reef's `pier`, `graph.js:147`). The cat walks to
  the pier, a boat carries her across (at most 4 seconds, as the research doc's speed rule says, and a tap skips it), and she lands at
  the Sunlands' north dock. One long link; the graph treats it as an edge like any other, so "every place reachable" still holds, and a
  shut Sunlands has its gate on the pier as a shut place has on its road today.
- **The balloon** for the Sky and the atlas: the pad is a marker on the Fairground (not a place), the balloon opens the atlas page, a
  tap on a stop flies there. The Moon's beam stays.
- **Keyboard road-picking** (job `worldmap-diagonal-keys`): at a place the arrow keys choose among its exits by angle, diagonals
  included. On the bigger map a node still has at most five exits (a harbour: its road, its ferry); a ferry or balloon exit is listed
  last for ties, so a diagonal never boards a boat by accident, and a long link carries the cat to its far end (she does not stop at
  sea). The Home Land's keys feel the same as today.
- **Zoom, tilt and pan buttons** (job `worldmap-zoom-buttons`): the zoom buttons step one tier, not a fixed amount (world, land,
  place), centred on the land the cat is in; the world tier forces the top-down view (as the Board's table does with `lockTilt`) so the
  badges read, and tilt works again from the land tier down. Pan nudges move by a screen fraction, so they feel the same on every
  size, and the "back to cat" button returns to the cat's land.

## 5. Cost

Measured today: 32,625 triangles for the 22 places (land 7,606), ceiling 40,000. The mock-up's counts give B about 65,000 if every
place were drawn whole, so B draws **one land whole at a time**:

| What | Triangles (estimate) |
|---|---|
| The land the cat is in, whole | up to about 33,000 (the Home Land is today's 32,625) |
| Every other land: land at a coarser grid (step 4, not 2), plaza discs and one small silhouette per place (about 150 each, my guess, to be measured in step 2) | about 6,000 |
| The sea (one plane), the badges (7 sprites) | under 300 |
| **Total** | **about 39,000, under the 40,000 ceiling, which stays where it is** |

The land beyond the Home Land is built lazily: each land's merged mesh and its landmark code are a lazy chunk (the same trick as
`features.js` and `boardstyle.js`), fetched when its badge is first near the middle of the view or the cat is going there. The walk
map's chunk ceiling (34 kB gzip) therefore holds: new landmarks live in per-land chunks of their own, each with a small ceiling in
`scripts/buildjson.mjs`. Start-up size: no change (the map is already lazy, and the badges and tiers live in it). The oldest iPad draws
one land at a time, as it does now.

**The Board** (`?mapstyle=board`) is a fixed table picture (196 x 104 units, framed by `board.js`). Keep it so: the Home Land stays
the first board, and each other land is a **board of its own** of at most 12 spaces, reached by the ferry space or the balloon space
(a "tile that takes you to another board", as in many board games). One board is drawn at a time, so the cost does not change, and the
Board style's 12 kB chunk grows only by the region data.

## 6. The save

**No save change.** The map reads only what the save already holds:

- `walks[id]` and `unlocked.areas`: a land is *discovered* once any of its places has been walked, or the place that opens it (its
  `requires` in the catalog, which already draws the unlock order) is open. An undiscovered land is drawn as mist: its badge, a "?",
  no names and no places. This is what `GATE_PLACES` already does for places that appear only once walked.
- The balloon's tour progress is the tour job's own business (the world ids it adds are part of the one planned save step for all new
  worlds, the owner's decision); the atlas reads it as `walks[id]` like any place.
- The tier, the pan and the zoom are never saved; the map opens centred on today's place, as now (`focusOf`).

If a later wish needs more (for example "remember which land I last left the map on"), that would be a change to the save and waits for
the owner; nothing in B needs it.

## 7. Migration: the queued map steps

The template for a world's map step (`templates/world-map-step.md`) is not in this branch, so I could not read it; here is the change
it needs. **Every world's step places that world in its final land from the start**, from a slot table in the code, never on the old
grid:

1. A new file `src/maplands.js` holds, per land, its shape, its slot coordinates and the ids it holds (one object per land, so two worlds'
   steps do not edit the same line: the conflict `LAYOUT` gets today).
2. A world's step adds its id to its land's list and takes the next free slot, then its road, ferry or atlas entry. The slots for the
   twenty queued worlds are reserved now (table below), so they cannot collide.
3. `LAYOUT` keeps its 22 entries; `worldMapModel` reads new places from `maplands.js`. The tests that pin the Home Land's numbers
   (`test/worldmap.test.js` and the other readers of `worldmap.js`) pass unchanged; `WORLD` and `WORLD_VIEW` change in step M0, which
   is the only edit to them.
4. Tests: the existing label-overlap test (every state, both word sets) covers each new place; a new row in
   `worldmap.test.js` checks that every place is inside its land and 270 units from its neighbours, and that a land never holds more
   than its cap.

| World | Land | Slot (x, y) | Link |
|---|---|---|---|
| Hollow | Wilds | -70, 320 | road to the River |
| Bonebrook | Wilds | -400, 430 | road from Hollow |
| Lake and Fen | Wilds | -100, 650 | road from Hollow |
| Hill Path | Wilds | -640, 250 | road from Bonebrook |
| Aurora Ice Bay | Cold North | 650, -400 | road from Snowville over the pass |
| Skyreach | Sky | 1620, -390 | beam or balloon |
| Sunset Savanna | Sunlands | 150, 1440 | ferry landing, road |
| Dune Oasis | Sunlands | 560, 1500 | road |
| Rock Canyon | Sunlands | 1010, 1430 | road |
| The red-rock desert | Sunlands | 1440, 1480 | road |
| Venice, Paris, London, Great Wall, Andean terraces, Pyramids, Easter Island, Yosemite, Tulip Polder, Fjord Harbour | Atlas | by longitude and latitude on the atlas page | balloon |

Spare slots (8, dashed): two in the Wilds, two in the Cold North, two in the Sunlands, two in the East Sea.
The five European stops sit on top of each other on a true map, so the atlas has a **Europe inset** (picture `atlas.png`).

## Build order (each its own pull request; none is in this one)

- **M0, first: the frame and the slots.** `WORLD`, `WORLD_VIEW`, `maplands.js` with the land shapes and slot table, the sea and coast
  drawn, no new places, no logic. Queued map steps need this one first, or they will put worlds on the old grid; it is small and can
  go the same day. Pictures from the real map.
- **M1: tiers on the 2-D map.** The world tier, the cap rule, badges, the phone list. Needs M0.
- **M2: the 3-D map.** The world camera distance, one land whole at a time, silhouettes, lazy per-land chunks, the pan clamp over
  several lands. Measure the silhouette cost first; if it is over 200 triangles, cut it.
- **M3: travel.** The ferry link, the balloon pad, the keys, the zoom-tier buttons, the pan buttons. Needs M2.
- **M4: the Board's per-land boards.** After M2.
- **M5: the atlas page.** After the tour balloon's job lands; a lazy chunk under 6 kB gzip.

## Open questions (none blocks M0; my default in brackets)

1. Is "real named place goes in the atlas, invented place goes on a land" the right split? [yes; it puts 10 in the atlas]
2. Should the Moon count as the Sky's, not the Home Land's? [yes; it is already in the sky]
3. Atlas as a page, or the real places as far islands on the same map? [a page: the owner's "far world reached by the balloon"; islands
   would put Paris next to the Reef and cost another 10 places of density on the sea]
4. Is the Fairground the balloon's start? [yes, a marker only]
5. The spare slots: eight is a guess for "about 15 more worlds". [keep eight]
