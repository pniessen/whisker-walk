# Venice to the map: what is missing, and the build order (design only, 2026-12-11)

Docs only: no code, no save change. Venice (World Tour stop 1, area id `venice`) is a place a cat can walk and ride a gondola in,
but a child cannot reach it, and once there she has nothing to do but wander. The owner wants it finished next, on the
**game-experience lens**: things to do, problems to solve, rewards, a reason to return.

Sources read: `CLAUDE.md`, `docs/new-world.md` (including `--promote`), `docs/superpowers/specs/2026-12-09-world-build-ladder-design.md`
(row 4, section 4), `docs/reviews/2026-12-10-world-designs-ladder.md`, `docs/research/2026-12-08-world-landmarks-pack.md` section 8
(the Venice treatment) and `…-world-pack-ideas.md` (Lagoon Lanes, merged into it), `features/worlds.json` and `features/editions.json`,
`src/world/venice*.js`, `test/venice.contract.test.js`, `docs/save-format.md`, `docs/headroom.md`, `scripts/buildjson.mjs`. The pattern
for jobs and stories is read from the Docks (`src/jobs/places/docks*.js`, `src/placestory/docks/`) and the Market (`src/jobs/places/market.js`,
`src/placestory/market/`). Figures below were measured on this checkout (`npm run build`, `npm run headroom`, 2026-12-11).

## 1. What Venice has today (from the code)

On the map for everyone since 2026-12-14 (`src/venflag.js`; `?venice=0` turns it off), a solo walk, always a golden evening. 64 x 68 m. Slice 1, beauty passes 1 to 3 and the gondola ride
(slice 2) are on `main`.

| Part | What it is | Files |
|---|---|---|
| The plan | every coordinate: three waters (`lagoon`, `grandwater`, `rio`; none is called `canal`, which would draw a sluice gate), four decks, two walkable hump bridges, paths, the square, landmarks, 13 houses, boats, poles, 10 lamps, 7 points of interest, spawn on the promenade at (0, 24) | `veniceplan.js` (201 lines) |
| The base chunk | sky, stone ground, paths, square, water; returns the area record (colliders, bridge ground, waters, `pois`, `goalTypes: photo, treasure, friend`, nothing else) | `venice.js`, `venicestages.js` |
| The lazy stage | kerbs, bridges, jetty, glass workshop (a warm glow, a door), moored boats, houses drawn as paired narrow ones, washing lines, the water-bus, steps, poles, reflections, lamp light pools | `venicestageb.js`, `venicehouses.js`, `venicewater.js`, `venicekit.js` |
| The square | bell tower, domed front, winged cat on a column and a gold fish on its twin, arcade, well, café tables, flag masts, pale inlay | `venicesquare.js` |
| Distance | skyline, islands, sails past the bounds; boats that drift | `venicedistance.js` |
| Life 1: pigeons | a flock that flutters out of her way and lands elsewhere; scenery only (not a critter, not a hunt, not pressable) | `venicepigeons.js` |
| Life 2: the gondola | two landings (south quay, by the square), a fixed route under both bridges, "Ride the gondola" / "Hop off" / "Call the gondola" on the ride kit, one or two cats, generous reach (`REACH` quay 4.5 m, boat 3.8 m), mid-ride clean-up, reduced motion | `venicegondola.js`, `venicegondolaplan.js`, `venicegondolaparts.js`, `venicegondolawords.js` |
| Tests | 506 lines: the plan, the build, three beauty passes, the seams, the errand pool, bridges, the gondola | `test/venice.contract.test.js`, `test/coopm5venice.test.js` |
| Rows | `features/worlds.json` row (all of `jobs`, `map`, `region`, `nameKey`, `storyRecord` null; `storyPlace` false; `walksKey` `venice`), `features/editions.json` `world-venice` (flag on every edition), `STAGED_AREAS` row, couch play (`src/coop/table.js`) | |

There is no goal here beyond "ride the boat". Nothing is collected, nothing is asked of her, no one speaks to her.

## 2. What it lacks to be a real place, against the `--promote` steps

`docs/new-world.md`: `--promote` writes the catalog row, region, map place, land colour, icon, manifest and editions rows, the coop comment and
the test lists; everything else is by hand. The id `venice` (and `canal`) is already in `src/reservedplaces.js` (save format 14), so none of it
needs a new save format.

| Step | State | Note |
|---|---|---|
| Id reserved in the save (walks key, unlock, story record, job place) | **have** | `src/reservedplaces.js`; `walks.venice` is in `defaultState()` |
| Catalog row (`CATALOG.areas.venice`: name, price, gate, flag) | missing | `--promote` writes it; name from `VENICE_NAME` |
| Region | missing | `other` (the ladder's proposal: tour stops); never `wild` |
| Map spot (`--map x,y` on the 1840 x 920 map, 168 or more from every other place) | missing | needs an owner-checked spot; map chunk is 27.9 of 34 kB, so about 6.1 kB for every new circle on the ladder together |
| Gate and the road or teleport ends (`GATE_PLACES`, `gateway`, `src/teleport.js` pair) | missing | design says "tour stop 1": no tour rule exists yet (review, clash 12). `tele:<host>:<walks>` is a free gate drawn once walked. The host is an owner question (section 5) |
| Card picture and thumb (`public/places/venice.jpg`, `thumb/venice.webp`, `scripts/bake-places.mjs`) | missing | `worldwalk.thumbs` and `placecard` tests need them |
| Land colour, icon (`ICON` in `src/ui/territorymap.js`) | missing | `--promote` writes them; the owner picks the icon |
| `PLACE_WORDS` if the name differs by word set | not needed | "Venice" is one name in both word sets (the real city's name; see the IP note in section 5) |
| Manifest row complete | partly | row exists with `jobs`, `map`, `region`, `nameKey`, `storyPlace` all empty |
| Editions line for the place (`place-venice`) | missing | only `world-venice` exists; `test/editions.test.js` wants the place line when the catalog row lands |
| `JOB_PLACES` and `PLACE_LOADERS`, the jobs file(s) | missing | `src/jobs/jobflag.js`, `src/jobs/places/registry.js`, `src/jobs/places/venice*.js` do not exist |
| Story row (`PLACE_STORIES` in `src/placestory/list.js`), its module and journal line | missing | `STORY_PLACE_IDS` already holds the reserved ids; no `src/placestory/venice/` |
| Story record in the save | **have** (reserved) | `venice` and `canal` are both there; the list key and record are the place id `venice`, and `canal` stays free for a second Venice story |
| `STORY_DONE_STEP` (jobs wait for the story) | missing | `src/jobs/jobflag.js`; only if the owner wants story-first |
| Story card words (`storycard.js`, `storycardwords.js`, `walkcards.js`) | missing | |
| Yarn spots (`YARN_SPOTS` in `src/propsets.js`, checked by `test/yarnspots.test.js`) | missing | two spots; the pool offers no `play` errand until they exist |
| Finds / journal pages | missing, **and not free** | new journal types and finds are a **save-format step** (`docs/new-world.md`, "Reserved ids"): they are not covered by reserving the id. See section 5 |
| `goalTypes` | partly | `photo, treasure, friend` today; widen to `play` (yarn), `scenic` (scenics), `critter` only if animals other than pigeons are added |
| Scenics, collectibles, tippables, boxes, critter spawns | missing (all empty arrays today) | the errand pool, and what a child does between jobs |
| Walk card, glimpse, story card for a place with jobs | missing | `src/game/walkcards.js` |
| Pinned-count tests (`homebase.map`, `dressingroom`, `placecard`, `traversalwiring`, series-words fixtures) | missing | changed in the same PR as the map spot, per `new-world.md` |

## 3. Proposed jobs and a short story

**The pattern** (from the Docks and the Market): three recipe objects per place, each `{ id, place, icon, premise, finish, ending, glimpse, steps }`.
Every step is `kind` (`listen`, `search`, `follow`, `hunt`, `sneak`, `carry`, `reach`), a `where` with a generous radius, a **`handoff`** (what she
sees and hears that tells her what is next), a **`beacon`** (the sparkle, pillar or cone that marks the spot), a `notice` point and `state`, and a
**`kidSays`** line. The owner's rules, applied to every step below:

- **Cue marks:** each step is found by sight first (a character moves, a thing moves, a sparkle, a pillar of light); a sound is only an extra. `?cues=0` still works.
- **What to press:** every usable thing says it in the line, with `{Act}` (E on a keyboard, the button's own name on a pad or phone): "`{Act}` to pick up the lamp."
  A press is **never met with nothing**: at the wrong spot she is told what to do instead (as the gondola does at the far landing).
- **Generous reach:** pick-ups and hang spots react within 3 to 4.5 m (the gondola's own numbers: quay 4.5 m, boat 3.8 m), `where.r` at least 2 m.
- **No hunting, no harm:** pigeons, ducks and the gull are friends; the `hunt` kind is not used in Venice. No falling-in as a fail: a splash means a paddle back to a step.
- **Prefixed ids:** `venice-…` (ladder rule 6). Daily variation by the walk's day, as the other places do (a different spot, never random per press).

Coordinates below are the plan's (`veniceplan.js`, `venicegondolaplan.js`); the builder checks each with the reachability walk the contract test already has.

### The three jobs (offered one at a time on a walk)

| Id | Name (kid words) | Steps (existing kinds) | What she presses | Where | Reward / return |
|---|---|---|---|---|---|
| `venice-lamp` | **The lost lamp** | 1 `listen`: a splash by the south quay; ducks paddle off along the grand canal, a pillar of light at their turn. 2 `follow` the ducks east, along the quay, not too fast (they wait for her). 3 `carry`: a drifting lamp is caught on the steps; "`{Act}` to pick up the lamp". 4 `carry` to the lamp hook at the square's landing (16.9, -17): "`{Act}` to hang it". The gondola is an optional shortcut: the goal is a spot, so riding or walking both finish it | pick up the lamp; hang it; (optionally) "Ride the gondola" | south quay to the square landing (uses the existing steps and landing) | the hung lamp stays lit for the rest of the walk; a different drifting place each day (the six `STEPS`) |
| `venice-parcel` | **Parcel by boat** | 1 `listen`: the baker waves a parcel from the west lane, a sparkle on the crate. 2 `carry` the parcel: "`{Act}` to pick up the parcel". 3 `carry` across the small bridge, up the north quay and over the hump bridge to the glassmaker's door (27.6, -13.4): "`{Act}` to hand it over". A boat route is the other way there (gondola to the square landing, then across the rio's deck) | pick up; hand over; or "Ride the gondola" | west lane (-20, 18) to the workshop | a different parcel and door each day (the baker, the café, the tower keeper); a second cat can carry the far end of a long parcel (a needs-two "gate" moment, later, `src/jobs/needstwo.js`, one owner for that file) |
| `venice-pigeons` | **Follow the pigeons** | 1 `listen`: the flock bursts up by the winged-cat column and lands in a far huddle; pillar over it. 2 `follow` the pigeons across the square, never fast (the existing scare radius is 2.4 m: a slow cat keeps them close); each lands at the next of `PIGEON_LANDS`. 3 `reach` the well: they gather, she sits; "`{Act}` to sit and watch". Nothing is chased down or caught | follow; sit | the square | a different landing order by day; a photo goal for the album (`photo` is already in the pool) |

A fourth, later: **`venice-glass`** (the glassmaker lets her watch a bead cool: wait at the rail until the glow turns to colour, carry it to a stall
on the quay; a needs-two `push` variant for a big bowl). It needs a small new prop set and the workshop interior view, so it waits for the second round.

### The story: "The Bell Before Carnival" (cut to four beats, one a day)

The research treatment (section 8.3) has five stages; this cuts the two that need new technology (rooftop terraces, a water-level change) and keeps
the heart. Working names, **to be read by an Italian or Venetian speaker before anything ships**: the old grey-and-white canal cat **Baffo**, who keeps the evening bell.

| Day | Name | What happens | Her job, and what she presses |
|---|---|---|---|
| 1 | The Quiet Landing | She arrives on the water bus. Baffo sits under an empty bell hook at the square's landing; the boats' lamps are dark. A bell cord is gone. | Light the first three lamps along the quay: walk to each pillar of light, "`{Act}` to light the lamp" (the lamps are `LAMPS` already in the plan, so it adds no geometry) |
| 2 | Pigeon Square | Pigeons carried the cord up to the tower's foot; they will give it back to a friend, not a chaser. | `venice-pigeons` as a story step: follow to the well, sit, the cord is dropped. "`{Act}` to pick up the cord" |
| 3 | The Glass Bell | The old bell is cracked. At the glass workshop the glassmaker's warm glow turns to colour; a new glass bell is ready when it is cool. | Wait at the rail (sit), "`{Act}` to take the bell"; carry it back by gondola or by the bridges to Baffo (a hung bell hook, no new geometry) |
| 4 | The Lamp Boats | At dusk the boats light one by one down the canal. Baffo hangs the glass bell and it rings: the first sound the whole place has waited for. She rides the lead gondola's stern as the lamps light along the route. | Hang the bell ("`{Act}` to hang it"), then "Ride the gondola": the existing ride, with the boats' lamps and a bell as its finish |

The tide moment (**acqua alta**, boards and boots), the rooftop chase and the Carnival procession of the full research arc are **not** in these four beats; they
are the "later" list (slice 5, section 4).

Keepsakes in the research (a Glass Bell den item, Baffo's bell-ribbon, the postcard): **a keepsake is a save step** (section 5). The postcard album line has its own design (`2026-12-10-postcard-album-design.md`); its fact is verified before it is written ("the city is built on many islands, its houses on wooden piles").

## 4. Build order: four small slices (and one later)

Sizes: today Venice is 6.9 of 150 kB (stage A 2.6, stage b 4.3, ceilings 65 each); start-up is **615.4** of 720 kB and the recorded
figure is 615.17 (+0.5 allowed); the world map chunk is **27.9** of 34 kB. Jobs recipes are a lazy chunk per place (ceiling 14.5 kB each), stories a lazy chunk
each (30 kB). None of those counts against Venice's 150. **No slice needs a save change** (the ids are reserved); the one thing that would is in slice 5. Estimates
are mine, to be replaced by measuring each build.

| # | Slice | Files it touches | Size effect | Save | The owner checks (pictures) |
|---|---|---|---|---|---|
| **S1** | **Reach it.** `node scripts/newworld.mjs --promote venice --region other --map <x,y> --gate tele:<host>:<walks>`; the teleport pair's two ends; card picture and thumb; the yarn spots; widen `goalTypes` to `play`; the editions line `place-venice`; the pinned-count tests. The catalog row keeps a switch (the Skyreach pattern, `areaShown` in `src/edition.js`) so the map does not show a place with nothing to do until S3 lands | `src/progcatalogue.js`, `src/regions.js`, `src/worldmap.js`, `src/ui/territorymap.js`, `src/territories.js`, `src/edition.js`, `src/gateways.js`, `src/teleport.js` (a row), `src/propsets.js`, `src/world/venice.js` (`goalTypes`), `public/places/`, `features/*.json`, the named tests | start-up **+0.2 to +0.4 kB** (a catalog row, a map circle, an icon, one yarn row; keep under 0.5 or move code lazy); map chunk **+0.3 to +0.6 kB** (of 6.1 left); Venice stages unchanged (6.9 of 150) | none | the **map spot** and its neighbours; the **card picture**; the **gate** (look, and the arrival facing the lane); arriving at the promenade; where the yarn sits |
| **S2** | **Jobs.** `venice-lamp`, `venice-parcel`, `venice-pigeons` with cue marks, `kidSays`, glimpse, ending, premise and finish words in both word sets; the lamp hook and parcel as small props in the stage | new `src/jobs/places/venice.js`, `venicedata.js`, `veniceacts.js`; `src/jobs/jobflag.js` (`JOB_PLACES`), `src/jobs/places/registry.js`, `src/jobs/jobtext` rows, `features/worlds.json` (`jobs`), `src/world/venicestageb.js` (props), `src/world/veniceplan.js` (the numbers), `test/venice.contract.test.js` (rows, not a new file), a jobs test as `test/jobsdocks.test.js` | jobs chunk **about 8 to 12 kB** gz (ceiling 14.5 each); start-up **+0.05 kB** (one id in `JOB_PLACES`, one registry line); Venice stage b **+1 to +2 kB** (of 65) | none (jobs "last" for `venice` is reserved) | the **cue marks** in a play-through (a pillar over each step, the line on screen, E does it from 3 m); the lamp and parcel look; the glimpse |
| **S3** | **The story.** The four beats on the place-story host (`src/placestory/venice/`), the list row and journal line (`emoji`, title, `rec.done` text), the story card and its words, the walk card, `STORY_DONE_STEP` if jobs wait for the story, then the catalog switch **on**: Venice appears on the map for everyone | `src/placestory/venice/index.js`, `cue.js`, `rules.js`, `layout.js`, `src/placestory/list.js`, `src/ui/storycard.js`, `storycardwords.js`, `src/game/walkcards.js`, `src/jobs/jobflag.js`, `src/edition.js`, `features/worlds.json` (`storyPlace`, `storyRecord`), `test/venice.contract.test.js` | story chunk **about 15 to 25 kB** gz (ceiling 30); start-up **+0.1 to +0.2 kB** (a list row, a journal line) | none (the `venice` record is reserved; no `wear` or keepsake in this slice) | the **four story days** on the picture page (the glimpse, the lamp lighting, the glass bell, the ending ring and the lamp boats); the words (Italian reader) |
| **S4** | **Things to do between jobs, and a reason to return.** Scenics (the winged-cat column, the tower's foot, the well, the glass workshop window, each a "special place" with a photo), collectibles (a few treasures: a lost mask, a button, a coin, no new save id), the lamp lighting at dusk as an always-on thing, a daily rotation of the three jobs (route, lamp spot, parcel door), `needstwo` rows (`venice-…`) for the parcel (gate) and a calm lamp-boat | `src/world/veniceplan.js`, `venice.js` (scenics, collectibles), `venicestageb.js`, `src/jobs/needstwo.js` (appended rows only; one open PR at a time), `src/jobs/places/venice*.js`, `test/venice.contract.test.js` | Venice stage b **+2 to +4 kB** (of 65); jobs chunk **+1 to +2 kB** (still under 14.5); start-up **0** | none | a walk from the arrival to see what a child sees in the first minute; the daily variety; two cats |
| **S5 (later, owner's pick)** | **Carnival and high water.** The tide moment (boards, boots, a mirror square), the rooftop chase, the Carnival mask finds, the glass-bell and bell-ribbon keepsakes, the glassmaker job. Everything in it needs a new save id (finds, wear, keepsakes) or new technology (a water-level change) | a save-format step (`src/progsanitize.js`, `src/saveformat.js`, `test/fixtures/save-keys.json`, `docs/save-format.md`), `src/progcatalogue.js`, `src/placestory/list.js` (`wear`), new stage chunk in `STAGED_AREAS` | measured then; the stage ceiling is 65 per stage and 150 in all, 143 kB are free | **yes**: one save step, only with the owner's yes (`CLAUDE.md`) | everything, as S4 |

Order rationale: S1 first so a child can reach it, but hidden behind a switch until S3 so no one meets an empty place; S2 before S3 because the story's steps reuse the
jobs' props and the story gets its first playtest through them; S4 last of the buildable four because it adds variety on top of a working loop.

## 5. Risks and open questions (only the owner can decide)

1. **Where is the gate?** There is no tour rule yet (review, clash 12): six other tour stops wait on it. Does the Docks (boats, a sea city) host Venice's gate, or the Reef, or
   does Venice stand alone on a new "World Tour" row of the map? It shapes S1's `--gate tele:<host>:<walks>` (how many walks before it opens) and the map spot.
2. **Is Venice visible to everyone when S3 lands**, or does it keep a switch for a family-only preview first? (I proposed: hidden until S3, then on.)
3. **Finds, keepsakes and things to wear** (a glass bell, a bell-ribbon, the Carnival masks) are a **save-format step**, not covered by the reserved ids. Does the owner
   want one now (S5 earlier), or later with the next step? This design keeps S1 to S4 free of it, so "rewards" there are the jobs' finishes, the lit lamps, the ringing bell and the story's journal line.
4. **The cast and the words** (Baffo, Murano, "cicchetti", Carnival, the winged cat on its column): the research asks for an Italian or Venetian reader before any text
   ships, and a check of the heritage-image rules (the town's emblem, a "Murano" label, real building shapes; the place is already "Venice-inspired", with its own invented names). The shown name today is "Venice". Does the owner want the real city's name on the map, or an invented one ("The Lantern Canals" in the research)? Only the owner and a lawyer can settle that, and it has to be settled before S1 puts a name in the catalog.
5. **Is a gondola press the job's finish, or only a shortcut?** The jobs above finish at a spot, so walking works too; making the ride the finish makes it
   the star but a cat that cannot ride (an unsteady device, a pad with no second press) must still finish: that needs the "never stuck" rule extended to the job step.
6. **The map's room.** One circle fits (6.1 kB left on the map chunk), but every other ladder world also wants a circle; Venice should go first only if the owner agrees it is the first of the tour.
7. **Order against the other tour stops.** Six more stops reuse Venice's gate and ride; if the owner changes the gate or the tour order after S1, those rows change too, so S1 should wait for the answer to question 1.

Nothing in this file has been checked by playing the game; the sizes in section 4 are estimates and each slice measures its own before it asks.
