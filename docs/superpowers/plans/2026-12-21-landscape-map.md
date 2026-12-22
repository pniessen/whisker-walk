# Landscape Map Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task (if skills are available to you; otherwise work the steps in order). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Slice 1 of the landscape map: one tested data file that says where every place, road, boat, range and river is, with nothing visible to players.

**Architecture:** `src/mapregions.js` is pure data plus a few pure look-ups, with no imports. Nothing in the game imports it until slice 2, so start-up size and today's maps cannot change. The spec's rules become tests on that data.

**Tech Stack:** plain JavaScript with one-line JSDoc types, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-21-landscape-map-design.md` (approved by the owner 2026-12-21). Picture: `docs/pictures/landscape-map/map.jpg`.

## The slices

This file plans slice 1 in full. Slices 2 to 5 can run at the same time once slice 1 is on `main`; each gets its own plan then, written against the real interfaces. What is fixed now is who owns which files, so that they do not collide:

| Slice | Owns | Uses from slice 1 |
|---|---|---|
| 2. 2-D map | `src/ui/territorymap.js`, `src/ui/mapframe.js`, `src/ui/mapbadges.js`, `src/ui/mappan.js`, the place positions in `worldMapModel` | everything |
| 3. 3-D map | `src/worldwalk/` | everything |
| 4. Signposts and unlocks | `src/gateways.js`, `src/gatecross.js`, `src/areaoffer.js` and its readers (spec section 6) | `ROADS`, `openFrom` |
| 5. Words and list | the region names in both word sets, the All places grouping | `REGION_IDS`, `regionOf`, `TOUR_IDS` |

Slice 6 (on for everyone) waits for the owner to see both maps.

## Global Constraints

- "With the switch off, both maps are exactly as today."
- Frame 4800 x 3280, north up. Every place at least 184 map units from every neighbour. At most 13 places in a region.
- No hint and no road that opens a world ever names a secret place: Snowville, Venice, Crystal Cave, Jungle Lodge, Reef, Moon.
- No save change. No Supabase change. Start-up must not grow.
- Annotations on one line. New files at most 800 lines. Never skip, disable or weaken a test; never raise a baseline.

## Review Focus

- A world that is not built or is switched off must never be offered as the way to open another: `openFrom` takes a `shown` test (Task 2).
- An unknown id (a newer save, a typo) must give an empty answer, not an error (Tasks 1 and 2).
- A new world added to the game without a row here must fail a test that says so by name (Task 1).
- A paid place, a clan land or a town place must never open early through a road (Task 2).
- A caller must not be able to change the shared lists by accident: they are frozen (Task 1).

---

### Task 1: The places, the land and the switch

**Files:**
- Create: `src/mapregions.js`, `src/landscapeflag.js`
- Modify: `features/editions.json`
- Test: `test/mapregions.test.js`

**Interfaces:**
- Produces: `FRAME = { x: 0, y: 0, w: 4800, h: 3280 }`; `REGION_IDS = ['home', 'farm', 'snow', 'mountains', 'drylands', 'jungle', 'coast', 'sky']`; `PLACES` (id to `[region, x, y]`); `SECRET_IDS`; `TOUR_IDS`; `COAST`; `ISLES`; `RANGES`; `RIVERS`; `LAKE`; `regionOf(id: string): string | null`; `placeAt(id: string): [number, number] | null`; `placesIn(region: string): string[]`. All constants frozen, inner arrays included.
- Produces: `landscapeOn(): boolean`, `setLandscape(value: unknown): void` in `src/landscapeflag.js`, the same shape as `src/landsflag.js` but **off** unless `?landscape=1`.

- [ ] **Step 1: Write the failing tests** in `test/mapregions.test.js`:
  - `places keep their distance`: every pair in `PLACES` is `>= 184` apart.
  - `every place stands on land`: every place outside `sky`, except `reef`, is inside the `COAST` polygon or an `ISLES` ellipse; `reef` is in neither. Every place is inside `FRAME`.
  - `a region fits one phone screen`: `REGION_IDS` equals the regions used; each has 1 to 13 places; `Object.keys(PLACES).length === 61`.
  - `water places are near water`: `docks, seaside, lighthouse, venice, tidepoolcove, fjord` are within 260 units of the `COAST` line; `river, bamboo, floatingmarket, mangrove` within 420 units of a `RIVERS` line or `COAST`.
  - `the World Tour is not on the land`: `TOUR_IDS` equals `['terraces', 'greatwall', 'silverleaf', 'castlehill', 'clockbend', 'polder', 'canallock', 'paris']`, holds every id in `STOPS` (`src/tour/stops.js`) except `practice`, and shares no id with `PLACES`.
  - `every world has a place`: each file name in `features/worlds/` (without `.json`) is in `PLACES` or `TOUR_IDS`, except the rooms `den, garden, playroom, upstairs`; the message names the missing id.
  - `unknown ids are calm`: `regionOf('nowhere')`, `placeAt('nowhere')`, `regionOf('toString')` are `null`; `placesIn('nowhere')` is `[]`.
  - `the lists are frozen`: `Object.isFrozen` holds for each constant and for `PLACES.park` and `COAST[0]`.
  - `the switch`: `landscapeOn()` is `false` in node, `true` after `setLandscape(true)`, `false` again after `setLandscape(null)`.
- [ ] **Step 2: Run** `npx vitest run test/mapregions.test.js`. Expected: FAIL, the module is missing.
- [ ] **Step 3: Write the two modules.** The data, exactly (map units; Geyser Basin's id is `kettle`, Kettle Quay's is `kettlequay`, the Long Hill's is `hillpath`). `SECRET_IDS` is `['snowville', 'venice', 'crystal', 'jungle', 'reef', 'moon']`. A place not built yet has a row already; the maps draw a row only when the game has that area.

```js
export const PLACES = {
  // snow
  aurora: ['snow', 1320, 530], fjord: ['snow', 1900, 660], kettle: ['snow', 2380, 470], alpine: ['snow', 2270, 780], snowville: ['snow', 2660, 670], himalayantrail: ['snow', 3020, 630],
  // mountains
  scottishhighlands: ['mountains', 910, 840], starobservatory: ['mountains', 1280, 960], granite: ['mountains', 980, 1220], redwoodfog: ['mountains', 650, 1400], treehouse: ['mountains', 1360, 1400], hillpath: ['mountains', 940, 1600], templegarden: ['mountains', 680, 1800], crystal: ['mountains', 1300, 1680], bonebrook: ['mountains', 1000, 1930],
  // home
  pines: ['home', 1700, 1120], moor: ['home', 2020, 1040], gorge: ['home', 2320, 1104], river: ['home', 1660, 1380], woods: ['home', 1970, 1360], neighborhood: ['home', 2270, 1520], roofs: ['home', 2380, 1310], park: ['home', 2600, 1460], fair: ['home', 2620, 1230], house: ['home', 1920, 1620], market: ['home', 2200, 1720], tinytown: ['home', 2640, 1670], greenhouse: ['home', 2840, 1580],
  // farm
  hollow: ['farm', 2880, 940], farm: ['farm', 3000, 1180], lavender: ['farm', 3240, 940], lakefen: ['farm', 3240, 1380], railwayhalt: ['farm', 3380, 1170], steppe: ['farm', 3300, 670],
  // coast
  docks: ['coast', 2720, 1870], venice: ['coast', 3090, 1650], seaside: ['coast', 3490, 1490], lighthouse: ['coast', 3800, 1270], tidepoolcove: ['coast', 3280, 2120], reef: ['coast', 3580, 1850], kettlequay: ['coast', 4140, 1260], piratecove: ['coast', 4360, 1724], windisle: ['coast', 4470, 2250],
  // drylands
  savanna: ['drylands', 960, 2260], wattle: ['drylands', 900, 2540], arches: ['drylands', 1680, 2140], canyon: ['drylands', 2020, 2100], souk: ['drylands', 2360, 2100], redrockdesert: ['drylands', 1780, 2400], tumbleford: ['drylands', 2160, 2370], dunes: ['drylands', 1320, 2460], chimneyvale: ['drylands', 1280, 2780], sunreed: ['drylands', 1980, 2700],
  // jungle
  jungle: ['jungle', 3460, 2380], bamboo: ['jungle', 3040, 2320], floatingmarket: ['jungle', 3160, 2620], nightmarket: ['jungle', 3810, 2470], cenote: ['jungle', 3520, 2780], mangrove: ['jungle', 3200, 2860],
  // sky
  skyreach: ['sky', 4060, 450], moon: ['sky', 4420, 450],
};
export const COAST = [[660, 660], [860, 500], [1000, 530], [1180, 340], [1480, 300], [1630, 380], [1670, 600], [1692, 850], [1768, 860], [1784, 600], [1850, 340], [2120, 240], [2380, 330], [2660, 250], [3000, 340], [3140, 500], [3380, 470], [3600, 660], [3580, 880], [3460, 1020], [3600, 1140], [3820, 1150], [3970, 1280], [3800, 1440], [3580, 1480], [3480, 1600], [3280, 1610], [3180, 1720], [3000, 1700], [2860, 1800], [2800, 1920], [2900, 2080], [3120, 2060], [3300, 2050], [3440, 2150], [3660, 2120], [3880, 2260], [3970, 2500], [3820, 2660], [3860, 2860], [4020, 3060], [3780, 3100], [3540, 2960], [3280, 3080], [3000, 3000], [2860, 2800], [2740, 2580], [2650, 2540], [2580, 2740], [2420, 2880], [2340, 3080], [2100, 3160], [1860, 3060], [1580, 3180], [1320, 3080], [1180, 2940], [900, 2920], [800, 2740], [580, 2620], [640, 2420], [540, 2240], [780, 2100], [660, 2020], [460, 1920], [380, 1660], [520, 1500], [430, 1280], [580, 1080], [540, 860]];
// islands: [x, y, half width, half height]
export const ISLES = [[4120, 1250, 150, 190], [4260, 1120, 120, 90], [4040, 1430, 80, 80], [4340, 1720, 260, 84], [4180, 1810, 90, 96], [4530, 1790, 80, 110], [4470, 2220, 164, 156], [4180, 2120, 60, 40], [3760, 1800, 56, 36], [4640, 1400, 56, 40], [260, 2260, 92, 60], [340, 2380, 52, 36], [220, 1120, 60, 80], [3400, 280, 112, 52], [4120, 2480, 44, 32]];
// ranges: the ridge line, its half width, its height 0..1
export const RANGES = [
  { line: [[1120, 880], [1520, 860], [1920, 910], [2440, 940], [2800, 800], [3180, 740]], width: 68, height: 0.8 },
  { line: [[840, 960], [800, 1200], [820, 1460], [840, 1720], [1120, 1800]], width: 92, height: 1.0 },
  { line: [[1140, 1120], [1180, 1360], [1140, 1580]], width: 68, height: 0.8 },
  { line: [[2720, 2100], [2780, 2320], [2800, 2580]], width: 76, height: 0.85 },
  { line: [[1400, 1920], [1720, 1940]], width: 60, height: 0.5 },
  { line: [[1520, 2600], [1700, 2580]], width: 48, height: 0.4 },
];
export const RIVERS = [
  [[1180, 1220], [1400, 1280], [1520, 1480], [1760, 1500], [2020, 1480], [2120, 1600], [2360, 1600], [2580, 1780], [2800, 1800], [2940, 1810]],
  [[1580, 1920], [1560, 2200], [1580, 2400], [1800, 2600], [2000, 2600], [2080, 2840], [2180, 3120]],
  [[2820, 2400], [3000, 2480], [3320, 2500], [3380, 2660], [3360, 2900], [3400, 3080]],
  [[2840, 860], [3080, 1040], [3120, 1280], [3300, 1480], [3330, 1640]],
];
export const LAKE = { x: 3250, y: 1472, rx: 70, ry: 32 };
```

- [ ] **Step 4: Add the switch's row** to `features/editions.json`, next to `feature-lands-on` and in its form: id `feature-landscape`, switch `?landscape`, default "off; ?landscape=1 turns it on", description "One world map grouped by landscape, 2-D and 3-D (being built)".
- [ ] **Step 5: Run** `npx vitest run test/mapregions.test.js test/editions.test.js`. Expected: PASS.
- [ ] **Step 6: Commit** `Landscape map: the places, the land and the switch (nothing visible)`.

### Task 2: Roads, boats and which worlds open which

**Files:**
- Modify: `src/mapregions.js`
- Test: `test/mapregions.test.js`

**Interfaces:**
- Produces: `ROADS`, a frozen list of `{ id: string, from: string, to: string, kind: 'road' | 'boat' | 'path' | 'secret' | 'beam', via?: [number, number][] }`, `id` being `from-to`; `TODAY_ONLY: string[]`; `openFrom(id: string, shown: (id: string) => boolean): string[]`.
- `road` and `boat` are real ways through signposts and open worlds. `path` is drawn only (border posts, the Park's archway). `secret` is drawn once the secret place is found. `beam` is a glow. Only `road` and `boat` count in `openFrom`.

- [ ] **Step 1: Write the failing tests:**
  - `roads join places that exist`: both ends in `PLACES`, no pair twice in either direction, `id` is `from-to`.
  - `the live worlds hang together`: with `LIVE` written out in the test as every place in the spec's "In the game now" column minus `SECRET_IDS`, a walk from `neighborhood` over `road`, `boat`, `path` and `beam` rows, using only `LIVE` ids, reaches every one.
  - `a world still to come joins a live one`: every place in neither `LIVE` nor `SECRET_IDS` has a `road` or `boat` straight to a `LIVE` place.
  - `secret places are joined only by secret rows`: a row touches a `SECRET_IDS` id exactly when its kind is `secret`, except `park-moon`, a `beam`.
  - `the clan lands keep their border posts`: each pair of areas joined in `BORDER_POSTS` (`src/borderposts.js`) is a `path` row, and none of those pairs is a `road`.
  - `paid places and clan lands are not opened by a road`: `openFrom(id, () => true)` is `[]` for every id in `TODAY_ONLY`, in `SECRET_IDS` and in `TOUR_IDS`; every area in `src/progcatalogue.js` with a price above 0 is in `TODAY_ONLY`.
  - `never a secret or a missing world in the answer`: for every id, `openFrom(id, () => true)` holds no `SECRET_IDS` id; `openFrom('fjord', (id) => id !== 'alpine')` is `['aurora']`; `openFrom('nowhere', () => true)` is `[]`.
  - `the way from home comes first`: `openFrom('granite', () => true)[0]` is `'treehouse'`; `openFrom('bamboo', () => true)[0]` is `'docks'`; `openFrom('lakefen', () => true)[0]` is `'farm'`.
- [ ] **Step 2: Run** `npx vitest run test/mapregions.test.js`. Expected: the new tests FAIL.
- [ ] **Step 3: Write `ROADS`, `TODAY_ONLY` and `openFrom`.** Neighbours are ordered by the number of `road`, `boat`, `path` and `beam` steps from `neighborhood`, ties in `ROADS` order. The rows, by kind:
  - `road`: neighborhood to park, roofs, market, house, docks; park to fair, farm (via 2800,1380); roofs-gorge; house-woods; river-treehouse; treehouse-granite; granite-hillpath; hillpath-bonebrook; bonebrook-savanna; farm-hollow; farm-lakefen; lakefen-seaside; seaside-lighthouse; gorge-alpine; alpine-fjord; fjord-aurora (via 1850,840 then 1730,936 then 1580,800); market-souk; souk-canyon; canyon-arches; canyon-sunreed; arches-savanna (via 1320,2150); savanna-wattle; savanna-dunes; docks-bamboo; bamboo-floatingmarket; floatingmarket-cenote; cenote-nightmarket; and, for worlds to come, alpine-kettle, hollow-himalayantrail, hollow-steppe, granite-scottishhighlands, granite-starobservatory, hillpath-redwoodfog, hillpath-templegarden, park-tinytown, farm-lavender, lakefen-railwayhalt, bamboo-tidepoolcove, arches-redrockdesert, canyon-tumbleford, dunes-chimneyvale, floatingmarket-mangrove.
  - `boat`: docks-seaside (via 3000,1780 then 3240,1700); docks-windisle (via 3040,1910, 3400,1970, 3700,1980, 3920,2140, 4160,2250); docks-piratecove (the same first three points, then 3920,1860, 4120,1760); lighthouse-kettlequay (via 3970,1230).
  - `path`: park-greenhouse, and one row for each pair of areas joined in `BORDER_POSTS` (write them out; do not import that file).
  - `secret`: hollow-snowville, treehouse-crystal, greenhouse-venice, nightmarket-jungle, docks-reef.
  - `beam`: treehouse-skyreach, park-moon.
  - `TODAY_ONLY`: neighborhood, park, farm, fair, roofs, market, house, docks, seaside, lighthouse, greenhouse, skyreach, woods, river, moor, pines, gorge.
- [ ] **Step 4: Run** `npx vitest run test/mapregions.test.js`. Expected: PASS.
- [ ] **Step 5: Check nothing reached the game.** `git grep -n "mapregions\|landscapeflag" -- src` lists only the two new files. Run every gate in `CLAUDE.md`'s table; `npm run headroom` must show the same start-up size as before.
- [ ] **Step 6: Commit** `Landscape map: roads, boats and which worlds open which`, then open one pull request titled `Landscape map, slice 1: the shared map data (nothing visible)`.
