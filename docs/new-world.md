# Adding a world

A world (a walkable place) needs a line in several hand-written tables. The **world manifest** is one row per world, kept on the
world's own card (`features/worlds/<id>.json`, `"row"`), and `test/worldmanifest.test.js` compares it with those tables. A failure names the missing line and its file.

## One world, its own files (no shared line to merge)

Since 2026-12-20 a new world adds **new files only**: no line in any file another world edits, so two world pull requests never conflict
(before, each world added a line to about ten shared lists, and every world that merged made every other open world PR conflict).

| The world's file | What it holds | Who reads it |
|---|---|---|
| `src/world/registry/<id>.js` | the loader: its world and its stages, in parallel | `src/world/areas.js` (`AREA_LOADERS`, `AREA_ENTRY_MODULES`: the builder module alone), through Vite's `import.meta.glob`; `src/devworlds.js`: every world in the registry is a `?<id>=1` dev switch |
| `src/world/winter/<id>.js` | `STRINGS` (its Winter Lights), and `TREE_LIGHTS_NONE` when it has no tree for bulbs | `src/world/holidayspots.js`, through the glob (the files are data, no imports) |
| `features/worlds/<id>.json`, the **card** | `row` (the manifest row), `edition` (its `features/editions.json` line), `gaps` (its `KNOWN_GAPS`: `"devswitch"`, `"mapstep"` or a reason), `coop` (couch play: `true` needs no line in `src/coop/table.js`; `false` is solo and keeps its `false` line there), `life` (whether its build hands the walk a life, `test/gorgelife.test.js`), `staged` (its `STAGED_AREAS` row, `scripts/buildjson.mjs`), `budget` (its build ceilings, `test/budget.test.js`; `scripts/recordbudgets.mjs` writes it) | the build scripts and the tests, through `scripts/worldcards.mjs`; never the game |
| `test/budgetworlds/<id>.js` | the builder `test/budget.test.js` measures (it loads the world's stage and exports `build`; #1883) | `test/budget.test.js`, through the glob |
| `test/fixtures/solidsoft/<id>.json` | when a mesh is soft on purpose (the cat walks through it): `{ "names": ["<id>:<part>"], "reason": "..." }` (#1883) | `test/solidprops.test.js` |

Never add an alternative to a shared regex or list; `.gitignore` already keeps every `verify-*-layout.html`.

- `docs/editions.md` is made from `features/editions.json` alone, so a new world never edits it; `npm run editions` lists every line, the cards' too.
- Plain Node has no glob: there `src/world/areas.js` sees no registry world, and `scripts/worldcards.mjs` lists the folder instead (`scripts/buildjson.mjs` merges the two).
  `test/worldmanifest.test.js` holds the two lists equal.
- A card of a world that is not in the registry (the older places) holds only its `row`; their other lines stay in the hand tables.
- **The proof:** `node scripts/worldmerge-check.mjs` makes two throwaway worlds with neighbouring ids on two branches of a clone of HEAD and merges them:
  zero conflicts, no file in common. `test/worldmerge.test.js` runs the same check on every pull request.
- **An open world pull request made before the split** (its lines in the shared lists): `node scripts/migrate-world-pr.mjs --branch <its branch>` checks it out
  into a new worktree, moves its world's lines into the world's own files, commits, merges `origin/main` (now without a conflict in those lists) and rewrites
  `docs/editions.md`. It pushes nothing: run the gates there, then push it to the pull request's branch (the command it prints). It moves only what the generator
  writes; a branch that changes another world's lines (a map step, a promotion) can still conflict in that world's own card, which is then resolved by hand.
  `--id <id> [--root DIR]` does the same move in place (it moved the 30 dev-switch worlds already on main, and every manifest row). `--onto REF` merges another ref than `origin/main`.

The manifest is only a checklist the test can read:

- The game never imports it, so it adds nothing to the download.
- No table is generated from it. In particular the save's `walks` keys and `STORY_PLACE_IDS` stay written by hand: they decide
  what a child's save may hold.
- It does not say which edition has the world.

## The generator (a world behind a dev switch)

`node scripts/newworld.mjs --id <id> --name "<Name>" [--desc "..."] [--root DIR] [--dry]` does the steps below that are the same for every new world, for a world reached only
with `?<id>=1` (no catalog row, map place, gate or save change; no walks key unless the id is reserved, below). It **edits no file**: it writes the world's own
files only (the table at the top): `src/world/registry/<id>.js` (the loader, which also makes the switch: `src/devworlds.js`, which `walk.js` reads, so `walk.js` is never edited again),
`src/world/winter/<id>.js` (a Winter Lights string), the card `features/worlds/<id>.json` (the manifest row, the editions line, the `devswitch` gaps, `coop: true`, `life: true`
and the `STAGED_AREAS` row), `test/budgetworlds/<id>.js` (its builder for the budget test; its row goes on the card with `scripts/recordbudgets.mjs` once measured), and `src/world/<id>.js` (a bare walkable place), `<id>plan.js`, `<id>stages.js`, `<id>stageb.js` and `test/<id>.contract.test.js`.
It refuses an id that is already a world or a `?switch` name in `features/editions.json`, and a name with a quote, apostrophe or backslash, and writes nothing if a file it leans on has lost its anchor. `test/newworld.test.js` builds a fixture world
with it and compares the golden file `test/fixtures/newworld-golden.json` (regenerate with `--write-golden`, see the test's header, and read the diff); it also fails if the generator ever edits a file.
`test/newworld.smoke.test.js` keeps the generator from rotting: it runs it against the current files (a failure names the file and the anchor that moved), then writes
the world into a temporary copy of the repo and runs the noImplicitAny check, the manifest contract, the editions list and the other tests that look at every area on it. Those tests read
the cards (and a new world's `<ID>_BOUNDS`), so no hand list in them is edited; when a slice takes a world's life away, set `"life": false` on its card.

The bare world has two places of interest (never leave `pois` empty: a walk hides a gnome at one and would crash) and a `goalTypes` list of the errands that can be
finished there; widen it as the place gains finds, scenics or a yarn spot. Then fill the plan and the stage, and work through "What this test does not check". Putting the world on the map, a walks key, a story record or a catalog row is
not part of this command (see `--promote` below). The generator was made from the hand wiring of the first such world, Harvest Hollow (`docs/research/2026-12-08-world-pack-ideas.md`).

## The lively standard (finds, animals, cats and small things)

A new world should give as much to do and earn as the Woods or the Seaside. The generator writes a starter plan, `src/world/lively/plans/<id>.js`:
pure data, drawn and added by `src/world/lively/` (no second system: it fills the area's own `collectibles`, `scenics`, `critterSpawns`, `moments`, `boxes`,
`tippables`, `perches`, `yarnSpots`, `strayCap`, `strayHomes` and widens `goalTypes`, which the walk already reads). The souk and the fjord are the worked examples.

**Per 8,000 m² of walkable area** (a smaller place still meets the whole standard; a bigger one scales up):

| What | How many | Notes |
|---|---|---|
| finds (`finds`) | 6 to 8 | two up high (`on: '<stack id>'`) or tucked away |
| scenics | 4 to 5 | a view worth sitting for |
| animals | 10 to 14 | existing critter types only (`bird`, `mouse`, `butterfly`, `seagull`, `goat`...: `src/crittermodels.js`, `src/critters.js`) |
| perches (`stacks`) | 8 or more | some in chains (a `low` next to a `high`); at least one `vantage: true` with a `label` |
| tippables (`tips`) | 3 or more | `prompt` says what to press: `'Tip the pot'` (a capital, plain words) |
| boxes, moments | 2 each | a moment is an animal that runs `from` one spot to another |
| friendly cats | `strayCap` 3 to 5 | as many `strayHomes`, clear of the story cast |
| clusters | 8 or more | baked onto anchors by `node scripts/livelyplace.mjs <id>` from the plan's `family` (`docs/lively.md`); 3 to 7 pieces each |
| playthings (`playthings`) | 5 or more | things that answer, from `SHAPES` (`src/world/lively/playshape.js`); one in sight of the start, no two alike within 25 m, each fitting its place |

Stack kinds: `low` (0.72 m), `barrel`, `logs`, `bales` (1.2 m), `high` (1.9 m; reach it from a `low` within a hop). `walls` and `roofs` dress a wall face or an eave
with small things (brackets, pipes, tiles, pegs...). Everything is merged into at most six meshes; solid pieces get colliders.

**Write the plan** (about an hour): walk the place (`?<id>=1`), note clear corners and edges away from the story spots, the spawn and the water, and put the clusters
there; chain the perches so a high find is a hop from a low one; put the animals where she will see them. Keep the prompts more than 1.5 m apart, and no prices, save keys,
real place names, religious objects as toys or weapons.

**Wire it** (two lines): the stage that draws the place imports it,
`import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/<id>.js';` and adds `lively: livelyStage(LIVELY)` to its `ST.b`;
the world's `build` ends `const area = { ... }; return ST.b?.lively?.(scene, area) ?? area;`.

**Test it:** add the world's line to `WORLDS` in `test/lively.contract.test.js` (its builder and its `inWater`). That one contract checks every plan: the numbers above
by area, the pay (at least 0.8 of the old worlds' median, scaled by area), a real walk or hop to every find, clearance from colliders, water, story spots and spawn,
one prompt per spot, unique ids, and no save or price words. A world's own triangle ceiling in its contract grows by the lively mesh; say so in the row's reason.

**Playthings** (things that answer, like the bell in Skyreach): one line of data each in the plan's `playthings`, built when the walk starts by
`src/world/lively/play.js`, in a lazy chunk of its own: the world's stage carries only the door, `playlazy.js` (no imports), so the start-up and the stage budgets are untouched. Each answers at once, does something new on the second and third
press, says what to press (its kind's three prompts, or your own `prompt: ['Ring it', ...]`), answers E, Cross and a touch from 2.4 m (`PLAY_REACH`), and where
it is natural a hop, a perch, a bump or a step. Sound is soft and never two loud at once; with two cats some do more (a seesaw with both ends taken, a duet on
the bells). The first press of each in a walk pays the `play` award once (no save key); later presses are just for fun. Under reduced motion each part goes
straight to where it ends (no swinging, spinning or bobbing; the ball rolls calmer, the sparkles stay off) and the sounds and the light stay. They never move her, nor a story thing.

Kinds: `bell`, `bells` (a tuned row), `chimes`, `drum`, `pump`, `windmill`, `swing`, `seesaw`, `awning`, `branch`, `pulley` (a rope and a basket), `ball`, `pile`,
`stones` (each sings a note), `lid` (a surprise), `lamp`, `kite`, `telescope` (shows a far scenic; `looks: [scenic ids]`). Each takes a turn `yaw`, a size `s`,
a colour `c` and a height `y` (chimes on a wall); a ball takes a `roam` radius, stones their own `steps`.

```js
playthings: [
  { id: 'fjord-bell', kind: 'bell', x: 5, z: 49, yaw: Math.PI / 2 },          // by the start
  { id: 'fjord-seesaw', kind: 'seesaw', x: 14, z: 55, c: 0x6a8aa0 },
  { id: 'fjord-ball', kind: 'ball', x: -3, z: 56, roam: 3 },
  { id: 'fjord-telescope', kind: 'telescope', x: 33, z: -6, looks: ['fjord-falls', 'fjord-cliffs'] },
  { id: 'souk-chimes', kind: 'chimes', x: -2.5, z: 20, y: 2.3 },               // hung on the lane wall
],
```

The contract checks the count by area, one within 15 m of the spawn, like kinds 25 m apart, and each clear of the water, the colliders, the story spots,
the spawn and the other prompts, in her reach by a real walk, with plain prompts. A new kind goes in `playshape.js` (its prompts, touch, posts and seats), `playkinds.js` (its meshes),
`playact.js` (what each press does) and `playsound.js` (its sounds, from the existing synth: no sound files).

The cats: a world's own cats can use `createWorldCat` (`src/world/lively/cat.js`: the game's cat, simple when far, breathing, blinking, a tail, a look and a hello)
and `catBelonging` (a bowl, a cushion or a ball). The souk's cats use it.

## Putting it on the map: `--promote`

`node scripts/newworld.mjs --promote <id> --region <r> --map <x,y> --gate <rule> [--icon E] [--land #rrggbb] [--root DIR] [--dry]` turns a dev-switch world into a place.

- `--region`: an id in `src/regions.js`. `--map`: its spot on the world map (1840 x 920, at least 168 from every other place).
- `--gate`: `tele:<host>:<walks>` (a gate place, free, drawn once walked, like the Reef) or `road:<host>:<walks>:<price>` (a street place, like the Farm).
- It writes the catalog row (the name is the plan's `<ID>_NAME`), the region, map place, land colour, icon, the card's row, editions line and gaps, and the test lists that name places. `?<id>=1` keeps working.
  (The map tables are shared by nature: the land colour, the icon and the `WANT_*_PLACES` line go one per line, in id order, `insertById`, so two promotions edit different spots.)
- **It writes no save code and needs no new format number**, so the id must already be reserved in `src/reservedplaces.js` (save formats 13, 14 and 17, "Reserved ids" below). Its story goes in `placeStories`, never a new per-world key. An id not on that list is a save-format step of its own.
- **Still by hand** (it prints them): the road or teleport ends, the card picture and thumb, jobs, a story row, yarn spots and finds. The full suite walks every catalog place, so it names what is missing, and some tests pin the places on the map by count or by words (homebase.map, dressingroom, placecard, traversalwiring, the series-words fixtures, the world's own contract test); do those in the same pull request, and read `test/editions.test.js` and the owner's rules before merging.

Tests: `test/newworld.test.js` promotes a throwaway world in memory and compares `test/fixtures/newworld-promote-golden.json` (regenerate with `--promote testmeadow --write-golden`).

## The map step for a flagged world (Dune Oasis is the first)

A world's first slice sits behind `?<id>=1`; its map step puts it on both maps and gives it a way in, still only while that switch is in the address, so
nothing changes without it. The recipe `test/dunesmap.test.js` pins:

The shared lists a map step edits (`src/regions.js` members, `src/worldwalk/life/regions.js` groups, the icon table in `src/ui/territorymap.js`, the `LAYOUT`/`STREET_PLACES`/`STREET_LAND`/`GATEWAYS` spreads in `src/worldmap.js`, the tour names in `src/tour/words.js`) are **one world per line**, so parallel map steps merge cleanly: a new world adds its own line and never edits a neighbour's.

- Every new line is spread in **at load** only while the switch is on (`...(dunesOn() ? { ... } : {})`), as the family build's house is: the `LAYOUT` spot, the
  `STREET_PLACES` row, the land colour, the road in `GATEWAYS`, the catalog row (with its `flag`), the region member, the icon, and the two signposts in `GATEWAY_ENDS`.
  With the switch off every table, the map, the unlock order and every fixture are byte-for-byte as before. The manifest row keeps `map: null` and a `MAPSTEP` gap
  in `test/worldmanifest.test.js` says why (the tests read the switch-off tables).
- The 3-D map needs only its landmark (`src/worldwalk/landmarks2.js`); the stop, the road and the gate come from the 2-D model.
- Pictures: `public/places/<id>.jpg` and `thumb/<id>.webp`, with its hash in `thumb/sources.json` (`scripts/bake-places.mjs`; the build box has no `cwebp`, so
  a headless-Chrome `Page.captureScreenshot` with `format: 'webp'` made the webp).
- A page: `tools/verify/dunes-map.html?dunes=1` (pictures of the walkable map).

A map test loads its address through `alone()` (`test/helpers/alone.js`): `load(alone('?<id>=1'))` turns every other new world off, so a
later switch-on edits no other world's test. Name a world (`&lakefen=1`) only when the test needs it on. Never list `&<other>=0` by hand.

## A World Tour stop

A World Tour stop registers with the tour balloon instead of a road: add its row to `STOPS` in `src/tour/stops.js` (area id, its flag, where the balloon sets down and where the cat steps out) and its name in `src/tour/words.js`. The balloon offers it once the world has a loader and the flag is on (the balloon is on for everyone; `?tour=0` turns it off).

## Steps

1. Make the world with the generator (above), or, by hand, write its card `features/worlds/<id>.json` with the `row` saying what the world **should** have
   (keys in the order below; `cardText` in `scripts/worldcards.mjs` writes the layout the test wants).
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
| `AREA_LOADERS`, `AREA_ENTRY_MODULES` | `src/world/areas.js` (a world in the registry: its file `src/world/registry/<id>.js`) |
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
| `STAGED_AREAS`, for a staged world | `scripts/buildjson.mjs` (a world in the registry: its card's `staged`) |
| `<id>.jpg` and `thumb/<id>.webp` | `public/places/` (`scripts/bake-places.mjs`) |

A world that rightly has no line in a table (the den, the Secret Garden) is listed in `KNOWN_GAPS` in the test with a reason; a world in the registry lists it on its card (`gaps`).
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
- **A new world is two-player from the start.** Its card says `"coop": true` and it has no line in `src/coop/table.js`; `test/coopworlds*.test.js`
  runs the couch place checks (`test/helpers/couchplace.js`) over every world in the registry, so give the place room to join beside her
  and no spot where the second cat is boxed in or lands a level away. A world that cannot pass yet says `"coop": false` on its card AND
  `<id>: false` in the table, with the reason.
- Check the three rows of `npm run headroom` in the world's pull request text.
- **Three quick jobs for a world: `docs/light-jobs.md`** (the light kit, `src/jobs/places/lightkit.js`: a carry, a find and a copy-the-order job, the world's own cats asking).

## `scripts/manifest-from-today.mjs`

It made the first manifest from the tables. `node scripts/manifest-from-today.mjs` prints what the tables say today, one row a line, which helps
you compare with the cards. Rewriting the cards' rows with `--write` would record a forgotten line as "this world has none", so read the diff if you do.
