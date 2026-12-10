# Adding a world

A world (a walkable place) needs a line in several hand-written tables. `features/worlds.json`, the **world manifest**, has one
row per world, and `test/worldmanifest.test.js` compares it with those tables. A failure names the missing line and its file.

The manifest is only a checklist the test can read:

- The game never imports it, so it adds nothing to the download.
- No table is generated from it. In particular the save's `walks` keys and `STORY_PLACE_IDS` stay written by hand: they decide
  what a child's save may hold.
- It does not say which edition has the world.

## The generator (a world behind a dev switch)

`node scripts/newworld.mjs --id <id> --name "<Name>" [--desc "..."] [--dry]` does the steps below that are the same for every new world, for a world reached only
with `?<id>=1` (no catalog row, map place, gate, walks key or save change): the loader and entry-module lines (`src/world/areas.js`), the switch (`src/devworlds.js`,
which `walk.js` reads, so `walk.js` is never edited again), a `STAGED_AREAS` row (`scripts/buildjson.mjs`), the manifest row, the `features/editions.json` line, the
`KNOWN_GAPS` entry in `test/worldmanifest.test.js`, and the files `src/world/<id>.js` (a bare walkable place), `<id>plan.js`, `<id>stages.js`, `<id>stageb.js` and
`test/<id>.contract.test.js`. It refuses an id that is already a world or a `?switch` name in `features/editions.json`, and a name with a quote, apostrophe or backslash, and writes nothing if a table has lost its anchor. `test/newworld.test.js` builds a fixture world
with it and compares the golden file `test/fixtures/newworld-golden.json` (regenerate with `--write-golden`, see the test's header, and read the diff).
`test/newworld.smoke.test.js` keeps the generator from rotting: it runs it against the current files (a failure names the file and the anchor that moved), then writes
the world into a temporary copy of the repo and runs the noImplicitAny check, the manifest contract and the other tests that look at every area on it. Those tests read
`features/worlds.json` (and a new world's `<ID>_BOUNDS`), so the generator edits no hand list in them; when you give a dev-switch world no life, add it to the short
exception list in `test/gorgelife.test.js`.

The bare world has two places of interest (never leave `pois` empty: a walk hides a gnome at one and would crash) and a `goalTypes` list of the errands that can be
finished there; widen it as the place gains finds, scenics or a yarn spot. Then fill the plan and the stage, and work through "What this test does not check". Putting the world on the map, a walks key, a story record or a catalog row is
not part of this command (see `--promote` below). The first world made this way is Harvest Hollow (`docs/research/2026-12-08-world-pack-ideas.md`).

## Putting it on the map: `--promote`

`node scripts/newworld.mjs --promote <id> --region <r> --map <x,y> --gate <rule> [--icon E] [--land #rrggbb] [--dry]` turns a dev-switch world into a place.

- `--region`: an id in `src/regions.js`. `--map`: its spot on the world map (1840 x 920, at least 168 from every other place).
- `--gate`: `tele:<host>:<walks>` (a gate place, free, drawn once walked, like the Reef) or `road:<host>:<walks>:<price>` (a street place, like the Farm).
- It writes the catalog row (the name is the plan's `<ID>_NAME`), the region, map place, land colour, icon, manifest and editions rows, the coop comment, and the test lists that name places. `?<id>=1` keeps working.
- **It changes nothing in the save**, so the id must already be reserved in `src/reservedplaces.js` (`hollow`, `bonebrook`, `lakefen`: save format 13). Its story goes in `placeStories`, never a new per-world key. A fourth id is a save-format step of its own.
- **Still by hand** (it prints them): the road or teleport ends, the card picture and thumb, jobs, a story row, yarn spots and finds. The full suite walks every catalog place, so it names what is missing, and some tests pin the places on the map by count or by words (homebase.map, dressingroom, placecard, traversalwiring, the series-words fixtures, the world's own contract test); do those in the same pull request, and read `test/editions.test.js` and the owner's rules before merging.

Tests: `test/newworld.test.js` promotes a throwaway world in memory and compares `test/fixtures/newworld-promote-golden.json` (regenerate with `--promote testmeadow --write-golden`).

## Steps

1. Add the world's row to `features/worlds.json`, saying what the world **should** have. Keep rows sorted by `id`, keys in the
   order below, and a blank line between rows.
2. Run `npx vitest run test/worldmanifest.test.js` and add each line it asks for.
3. Work through "What this test does not check" below.
4. Run the gates in `CLAUDE.md`.

A new `walks` key or story record changes the saved game: read `docs/save-format.md`, and ask the owner before merging
(`CLAUDE.md`, "Pull requests and merging").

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
| `nameKey` | where the shown name comes from: `PLACE_WORDS.<node>` (both word sets), else `CATALOG.areas.<id>.name` |
| `region` | the region id in `src/regions.js` |
| `storyPlace` | true when `src/placestory/list.js` has a story row for it |
| `storyRecord` | the key in `STORY_PLACE_IDS` its story saves under, or null |
| `walksKey` | its key in the save's `walks` (the id) |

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
- A story that jobs wait for: `STORY_DONE_STEP` in `src/jobs/jobflag.js`. The jobs recipe key: `JOBS_KEY`, same file.
- Journal pages, finds and things to wear (`src/progcatalogue.js`).
- Per-stage ceilings and any extra lazy chunk (`scripts/buildjson.mjs`).

## `scripts/manifest-from-today.mjs`

It made the first manifest from the tables. `node scripts/manifest-from-today.mjs` prints what the tables say today, which helps
you compare. Rewriting the file with `--write` would record a forgotten line as "this world has none", so read the diff if you do.
