# Adding a world

A world (a walkable place) needs a line in several hand-written tables. The **world manifest** has one row per world, and
`test/worldmanifest.test.js` compares it with those tables. A failure names the missing line and its file.

The manifest is split per pack, `features/worlds/<pack>.json`, so no file grows past the test's 800-line limit and two pull requests that
each add a world never edit the same file. Every reader goes through one loader, `loadWorlds()` in `scripts/worldmanifest.mjs`, which returns
what the single file used to hold: `{ worlds: [...] }`, every pack's rows sorted by `id`. The packs today:

- `home.json` (den, Secret Garden, Upstairs, playroom), `town.json`, `rural.json`, `shore.json`, `clans.json` (the five clan lands) and
  `gates.json` (the gate worlds, Skyreach, the Terraces): the hand-built worlds, grouped by where they sit.
- `<id>.json`: **one pack per world the generator made** (Aurora, Bonebrook, Venice and the other ladder worlds). A new world gets its own.

A world never has a row in two packs (the loader stops). Moving a row to another pack changes nothing a reader sees. Each pack file is laid out as
`manifestText()` in `scripts/manifest-from-today.mjs` writes it (rows sorted by `id`, a blank line between rows) and stays under 800 lines;
`features/worlds.json` is gone for good (the test fails if it comes back).

The manifest is only a checklist the test can read:

- The game never imports it, so it adds nothing to the download.
- No table is generated from it. In particular the save's `walks` keys and `STORY_PLACE_IDS` stay written by hand: they decide
  what a child's save may hold.
- It does not say which edition has the world.

## The generator (a world behind a dev switch)

`node scripts/newworld.mjs --id <id> --name "<Name>" [--desc "..."] [--root DIR] [--dry]` does the steps below that are the same for every new world, for a world reached only
with `?<id>=1` (no catalog row, map place, gate or save change; no walks key unless the id is reserved, below): the loader and entry-module lines (`src/world/areas.js`), the switch (`src/devworlds.js`,
which `walk.js` reads, so `walk.js` is never edited again), a `STAGED_AREAS` row (`scripts/buildjson.mjs`), the manifest row in a pack of its own (`features/worlds/<id>.json`), the `features/editions.json` line, the
`KNOWN_GAPS` entry in `test/worldmanifest.test.js`, a solo-place row in `src/coop/table.js`, a Winter Lights string in `src/world/holidayspots.js`, and the files `src/world/<id>.js` (a bare walkable place), `<id>plan.js`, `<id>stages.js`, `<id>stageb.js` and
`test/<id>.contract.test.js`. It refuses an id that is already a world or a `?switch` name in `features/editions.json`, and a name with a quote, apostrophe or backslash, and writes nothing if a table has lost its anchor. `test/newworld.test.js` builds a fixture world
with it and compares the golden file `test/fixtures/newworld-golden.json` (regenerate with `--write-golden`, see the test's header, and read the diff).
`test/newworld.smoke.test.js` keeps the generator from rotting: it runs it against the current files (a failure names the file and the anchor that moved), then writes
the world into a temporary copy of the repo and runs the noImplicitAny check, the manifest contract and the other tests that look at every area on it. Those tests read
the manifest through `loadWorlds()` (and a new world's `<ID>_BOUNDS`), so the generator edits no hand list in them; when you give a dev-switch world no life, add it to the short
exception list in `test/gorgelife.test.js`.

The bare world has two places of interest (never leave `pois` empty: a walk hides a gnome at one and would crash) and a `goalTypes` list of the errands that can be
finished there; widen it as the place gains finds, scenics or a yarn spot. Then fill the plan and the stage, and work through "What this test does not check". Putting the world on the map, a walks key, a story record or a catalog row is
not part of this command (see `--promote` below). The generator was made from the hand wiring of the first such world, Harvest Hollow (`docs/research/2026-12-08-world-pack-ideas.md`).

## Putting it on the map: `--promote`

`node scripts/newworld.mjs --promote <id> --region <r> --map <x,y> --gate <rule> [--icon E] [--land #rrggbb] [--root DIR] [--dry]` turns a dev-switch world into a place.

- `--region`: an id in `src/regions.js`. `--map`: its spot on the world map (1840 x 920, at least 168 from every other place).
- `--gate`: `tele:<host>:<walks>` (a gate place, free, drawn once walked, like the Reef) or `road:<host>:<walks>:<price>` (a street place, like the Farm).
- It writes the catalog row (the name is the plan's `<ID>_NAME`), the region, map place, land colour, icon, manifest row (in whichever pack holds it) and editions row, the coop comment, and the test lists that name places. `?<id>=1` keeps working.
- **It writes no save code and needs no new format number**, so the id must already be reserved in `src/reservedplaces.js` (save formats 13, 14 and 17, "Reserved ids" below). Its story goes in `placeStories`, never a new per-world key. An id not on that list is a save-format step of its own.
- **Still by hand** (it prints them): the road or teleport ends, the card picture and thumb, jobs, a story row, yarn spots and finds. The full suite walks every catalog place, so it names what is missing, and some tests pin the places on the map by count or by words (homebase.map, dressingroom, placecard, traversalwiring, the series-words fixtures, the world's own contract test); do those in the same pull request, and read `test/editions.test.js` and the owner's rules before merging.

Tests: `test/newworld.test.js` promotes a throwaway world in memory and compares `test/fixtures/newworld-promote-golden.json` (regenerate with `--promote testmeadow --write-golden`).

## The map step for a flagged world (Dune Oasis is the first)

A world's first slice sits behind `?<id>=1`; its map step puts it on both maps and gives it a way in, still only while that switch is in the address, so
nothing changes without it. The recipe `test/dunesmap.test.js` pins:

- Every new line is spread in **at load** only while the switch is on (`...(dunesOn() ? { ... } : {})`), as the family build's house is: the `LAYOUT` spot, the
  `STREET_PLACES` row, the land colour, the road in `GATEWAYS`, the catalog row (with its `flag`), the region member, the icon, and the two signposts in `GATEWAY_ENDS`.
  With the switch off every table, the map, the unlock order and every fixture are byte-for-byte as before. The manifest row keeps `map: null` and a `MAPSTEP` gap
  in `test/worldmanifest.test.js` says why (the tests read the switch-off tables).
- The 3-D map needs only its landmark (`src/worldwalk/landmarks2.js`); the stop, the road and the gate come from the 2-D model.
- Pictures: `public/places/<id>.jpg` and `thumb/<id>.webp`, with its hash in `thumb/sources.json` (`scripts/bake-places.mjs`; the build box has no `cwebp`, so
  a headless-Chrome `Page.captureScreenshot` with `format: 'webp'` made the webp).
- A page: `tools/verify/dunes-map.html?dunes=1` (pictures of the walkable map).

## A World Tour stop

A World Tour stop registers with the tour balloon instead of a road: add its row to `STOPS` in `src/tour/stops.js` (area id, its flag, where the balloon sets down and where the cat steps out) and its name in `src/tour/words.js`. The balloon offers it once the world has a loader and the flag is on (all behind `?tour=1`).

## Steps

1. Add the world's row, saying what the world **should** have: a new world in its own pack, `features/worlds/<id>.json` (copy a one-world pack such as
   `features/worlds/aurora.json`); a hand-built world may join a themed pack instead. Within a pack keep rows sorted by `id`, keys in the order below,
   and a blank line between rows.
2. Run `npx vitest run test/worldmanifest.test.js` and add each line it asks for.
3. Work through "What this test does not check" below.
4. Run the gates in `CLAUDE.md`.

A new `walks` key or story record changes the saved game (an id already in `src/reservedplaces.js` has both kept already): read `docs/save-format.md`, and ask the owner before merging
(`CLAUDE.md`, "Pull requests and merging").

## Reserved ids: a ladder world needs no save step

Save formats 13, 14 and 17 registered the id of every world on the build ladder (`src/reservedplaces.js`): `hollow`, `bonebrook`,
`lake`, `fen`, `lakefen`, `venice`, `canal`, `skyreach`, `savanna`, `dunes`, `greatwall`, `terraces`, `paris`, `clockbend` (London),
`canyon`, `hillpath`, `polder`, `fjord`, `sunreed` (Pyramids), `windisle` (Easter Island), and, from format 17, `redrock` and `granite`. The save already keeps each as a walk
count, an unlocked place, a story record, a job place and a race, gift or Winter Lights place (today's place only once it is in the catalog). So:

- **Use a reserved id as the world's id.** Putting it on the map (catalog row, map place, story, and `--promote` once the generator
  has it) then **never raises `SAVE_FORMAT`**: `test/reservedplaces.test.js` already holds the id. The walks line is already in
  `defaultState()`, so add none.
- The list is not shown anywhere. Until a world has a catalog row its id is on no map, menu or area list, and today's place being
  one walks the town. Never remove an id from the list.
- An id that is **not** on the list is a save-format step of its own. So are a world's keepsakes, journal pages and finds.
- A reserved id walked with `?<id>=1` is counted in `walks`; the generator writes `walksKey` and no walks gap for it.

## The row

Every field is required; use `null` where the world has none. The type is `WorldRow` in `src/types/worlds.d.ts`.

| Field | What it holds |
|---|---|
| `budget` | `"area"` (the ordinary ceiling), `"staged"` (a row in `STAGED_AREAS`) or `"garden"` (its own ceiling), all in `scripts/buildjson.mjs` |
| `flag` | the catalog row's `flag`, or null |
| `gate` | the catalog row's `gate` (`"tele"`), or null |
| `id` | the world's id, used as the key in the tables |
| `jobs` | `src/jobs/places/<id>.js`, or null |
| `map` | `{ "node", "table" }`: its id on the world map and the list that holds it |
| `modules` | the files in `AREA_ENTRY_MODULES`; the first is `src/world/<id>.js` |
| `nameKey` | where the shown name comes from: `PLACE_WORDS.<node>` (both word sets), else `CATALOG.areas.<id>.name`; else `DEN_HOP.name` (the Secret Garden) or null |
| `region` | the region id in `src/regions.js` |
| `storyPlace` | true when `src/placestory/list.js` has a story row for it |
| `storyRecord` | the key in `STORY_PLACE_IDS` its story saves under, or null |
| `walksKey` | its key in the save's `walks` (the id) |

**`region`:** `wild` is the five clan lands only (woods, river, moor, pines, gorge), and a child reads it as "Wild lands" or "<Clan> lands". Every other world, however wild it looks,
picks another region or adds one in `src/regions.js` with its own words. `--promote` refuses `--region wild`, and `test/newworld.test.js` fails on any other world filed there.

## The hand tables the test checks

| Table | File |
|---|---|
| `AREA_LOADERS`, `AREA_ENTRY_MODULES` | `src/world/areas.js` |
| `CATALOG.areas` (name, price, gate, flag) | `src/progcatalogue.js` |
| `defaultState().walks` (without it the walk count becomes `NaN` for good) | `src/progsanitize.js` |
| `STORY_PLACE_IDS` | `src/placestory/save.js` |
| `PLACE_STORIES` | `src/placestory/list.js` |
| `REGIONS` | `src/regions.js` |
| `LAYOUT`; `STREET_PLACES`, `GATE_PLACES` or `TOWN_PLACES` (or `TERRITORIES`); the land colour | `src/worldmap.js`, `src/territories.js` |
| `ICON` / `STREET_ICON` | `src/ui/territorymap.js` |
| `PLACE_WORDS`, if the name differs by word set | `src/clanwords.js`, `src/offclanwords.js` |
| `JOB_PLACES` | `src/jobs/jobflag.js` |
| `PLACE_LOADERS` | `src/jobs/places/registry.js` |
| `STAGED_AREAS`, for a staged world | `scripts/buildjson.mjs` |
| `<id>.jpg` and `thumb/<id>.webp` | `public/places/` (`scripts/bake-places.mjs`) |

A world that rightly has no line in a table (the den, the Secret Garden) is listed in `KNOWN_GAPS` in the test with a reason.
Do not add an entry just to get the test green. The private family house is not in the manifest (`KNOWN_PRIVATE_LOADERS`).

## What this test does not check

Other tests catch some of these; the list is a reminder, not a promise that it is complete.

- The builder itself: `build(scene, opts)`, and `GRASS_HOOKS` if it changes the grass (the notes at the top of `src/world/areas.js`).
- How a child gets there: roads (`GATEWAYS` in `src/worldmap.js`), signposts (`src/gateways.js`) or a teleport pair (`src/teleport.js`).
- A switch: `src/<id>flag.js` and `areaShown` in `src/edition.js`.
- The story card for a place with jobs or a mission (`src/ui/storycard.js`, `storycardwords.js`; `src/game/walkcards.js`).
- A story that jobs wait for: `STORY_DONE_STEP` in `src/jobs/jobflag.js`. The jobs recipe key: `JOBS_KEY`, same file, worked out from the pins in `src/jobs/pins/`.
- Journal pages, finds and things to wear (`src/progcatalogue.js`).
- Per-stage ceilings and any extra lazy chunk (`scripts/buildjson.mjs`).

## Jobs and words: where a new world's lines go (so the shared chunks do not grow)

Three shared lazy chunks sit at their size ceilings (`npm run headroom` prints them: **jobs core**, **map card**, **co-op chunk**, with their
ceilings from `scripts/buildjson.mjs`; never raise one). A new world must add nothing to the shared files they are built from:

- **Job rows and job words: one file per place, `src/jobs/places/<id>jobs.js`** (the generator does not write it; it is part of the world's jobs slice).
  It exports `ROWS` (written with `R`, `H`, `E` from `src/jobs/rowkit.js`: `R(place, id, short, stats)` for a recipe, `E(place, short, stats)` for an
  errand of the day) and `WORDS` (the place's `<id>.job.<short>.premise` and `.finish` lines and one `job.name.<id>.<short>` per row), and ends with
  `registerJobPlace('<id>', ROWS, WORDS)`. Copy `src/jobs/places/venicejobs.js`. **Never add a row to `src/jobs/jobset.js` or a line to `src/jobs/jobwords.js`**
  (`jobwords.js` keeps only the words no one place owns: `job.item.*`, `job.first`, `job.wait`).
- **One line to wire it:** `<id>: () => import('./places/<id>jobs.js'),` in `src/jobs/allrows.js`, beside the usual `PLACE_LOADERS` and `JOB_PLACES` lines (table above). That one line is how a walk
  there gets its rows and words (`loadPlace` fetches the file beside the recipes), and how the map card's flags and the next-job pointer see every place's jobs (`loadAllRows`).
  `allrows.js` is its own lazy chunk, so its new line grows no ceilinged chunk. Do **not** import the jobs file from the recipes file `places/<id>.js`: that would count its bytes
  against the place's own ceiling (`JOBS_PLACE_GZIP_CEILING_KB`), which Rooftops and the Seaside are already near. Tests get every place's rows and words through `test/setup/jobrows.js`.
- **Re-pin the place's jobs** when a recipe changes or a place gets jobs: `JOBPINS_WRITE=1 npx vitest run test/jobskey.test.js` writes `src/jobs/pins/<place>.json`; `JOBS_KEY` follows from the pins by itself (no shared line to edit, so job pull requests in different places do not conflict).
- **The co-op table (`src/coop/table.js`) stays one line per world.** Each `COOP_READY` line costs about 10 bytes gzipped; the co-op chunk has 0.7 kB of room for
  the 14 worlds still to come, so the table was not split. If `npm run headroom` ever shows it TIGHT (under 3 kB spare is `TIGHT`), tell the owner before adding a world.
- Check the three rows of `npm run headroom` in the world's pull request text.

## `scripts/manifest-from-today.mjs`

It made the first manifest from the tables. `node scripts/manifest-from-today.mjs` prints what the tables say today, pack by pack, which helps
you compare. `--write` rewrites each pack (a world in no pack gets its own file); it would record a forgotten line as "this world has none", so read the diff if you do.

## An open pull request from before the split

A pull request that added or changed a row of `features/worlds.json` rebases by moving that hunk: a new world's row becomes its own file,
`features/worlds/<id>.json` (the row inside `{ "worlds": [ ... ] }`, laid out as `node scripts/manifest-from-today.mjs` prints it), and a change to an
existing row is made in the pack that holds it (`grep -l '"id": "<id>"' features/worlds/*.json`). Delete the branch's `features/worlds.json`.
A test that read the file reads `loadWorlds().worlds` from `scripts/worldmanifest.mjs`.
