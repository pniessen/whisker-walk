# Review: the ten world ideas of 12-08 against what is built and on the ladder (2026-12-18)

Job `review-world-pack-ideas-1218` (lane E7, future world planning; read-only). Docs only: nothing under `src/`, `test/`, `features/` or
`scripts/` was changed. Reads `docs/research/2026-12-08-world-pack-ideas.md` (the "research doc"), its adversarial review
(`docs/research/2026-12-08-great-outdoors-adversarial-review.md`, Part C), the build ladder
(`docs/superpowers/specs/2026-12-09-world-build-ladder-design.md`), `features/editions.json`, `features/worlds.json`, `src/devworlds.js`,
`src/world/areas.js`, `src/worldmap.js` and the merged "New world" pull requests, on `origin/main` at `f49d91155`.
Nothing was played; "built" means the code is on `main`, not that it was watched on a device.

## 1. The place count in the research doc is out of date

The research doc (section 1.1) says "22 places on one continent plus the den". Counted on `main` today:

| Count | Today | Where |
|---|---|---|
| Places on the world map | **23** (the 22 of 12-08 plus **Venice**, `venice: [100, 320]`), and the den | `LAYOUT` in `src/worldmap.js:46-53` (Neighbourhood is `town`) |
| Entries in `AREA_LOADERS` | **35**: the 22 map places, the home rooms (`den`, `garden`, `upstairs`, `playroom`), `skyreach`, `venice`, and seven dev-switch worlds | `src/world/areas.js` (entry modules, lines 110-146) |
| Dev-switch worlds (built, not on the map) | **8**: `hollow`, `lakefen`, `aurora`, `venice` (also on the map), `bonebrook`, `savanna`, `dunes`, `granite` | `SWITCHES` in `src/devworlds.js` |

So the new worlds that landed since 12-08 (Savanna, Granite, Dunes and the rest) are in the registry but **not on the map**; only Venice is.
The research doc's own table is otherwise still true for the places it lists.

## 2. The ten ideas

State key: **on the map** (a child can reach it), **built, dev switch** (code on `main`, reached with `?<id>=1`), **prototype**,
**designed** (a design doc, no code), **dropped / folded**. "Slice" is the ladder's build step (1 the place, 2 life or ride, 3 story and jobs).

| Idea | Rank in the doc | State today | Evidence |
|---|---|---|---|
| Lantern Lake Campground | 1 | **Folded into Lake and Fen at dusk; built, dev switch, slice 1 (the place only)**. No canoe, no campfire story, no needs-two yet. | Part C of the adversarial review: "fold [the Fen] into the Lake as its night". `lakefen` in `src/devworlds.js:6`, `src/world/lakefen*.js` (5 files), `world-lakefen` "a new world, behind a dev switch" in `features/editions.json`, ladder row 3 ("no design doc"), PR #1006 merged. Paddling still waits on the Driftwood Raft ride (review section 1). |
| Bonebrook Valley | 2 | **Built, dev switch, slice 1 (the place)**. No dinosaurs, story, jobs or den museum yet. | `bonebrook` in `src/devworlds.js`, `src/world/bonebrook*.js`, PR #980 merged, `world-bonebrook` in editions, ladder row 2 ("no design doc"; fossil gallery is its own save step). The code comment says "the dinosaurs, the story and the jobs come in later slices". |
| Firefly Fen | 3 | **Folded into Lake and Fen (the night half); same state as the Lake: slice 1.** The separate "Fen" place is dropped. | Adversarial review verdict line 5; `lakefen` is one area; the ladder reserves records `lake` and `fen`, one place. |
| Harvest Hollow | 4 | **Built, dev switch, slice 1 (the place only)**. The pipeline proof the review asked for. Not on the map. No Burdock story or jobs. | `hollow` first in `src/devworlds.js`, `src/world/hollow*.js`, PR #560 merged (also the world generator), `world-hollow` "slice 1: the place only". The autumn *holiday* (`2026-12-09-harvest-moon-design.md`) is a different thing: a design for a calendar window, not the world. |
| Tinytown | 5 | **Designed, not built.** | `docs/superpowers/specs/2026-12-08-tinytown-design.md` (PR #812), ladder row 46 (save step "R", no id registered). No `tinytown` in `src/`, `features/`, `scripts/` or `test/`. |
| Skyreach | 6 | **Prototype built, not on the map.** Two cloud islands, wind glides, Wisp, three sky-flowers, a bell, a rainbow. | `skyreach` in `AREA_LOADERS`, `place-skyreach` in `features/editions.json`, `src/world/skyreach*.js`, design `2026-12-09-skyreach-design.md`, `docs/reviews/2026-12-10-skyreach.md`. Map spot is a recorded gap. The design was a one-island prototype first, as the doc advised. |
| Sunset Savanna | 7 | **Built, dev switch, slices 1 to 3** (place, life with herds, story Zuri and the Golden Dust, jobs). Merged with the safari into one world on the owner's say-so. Not on the map. | `savanna` in `src/devworlds.js`, `src/world/savanna*.js`, `src/jobs/places/savanna*.js`, `world-savanna` in editions, PRs #1589, #1626, #1682, #823 (merge with the safari). Design `2026-12-09-sunset-savanna-design.md`. |
| Dune Oasis | 8 | **Built, dev switch, slices 1 and 2** (place, dune slide). No story or jobs yet. Not on the map. | `dunes` in `src/devworlds.js`, `src/world/dunes*.js`, PRs #1654 and #1681, `world-dunes` in editions, design `2026-12-09-dune-oasis-design.md`. |
| Lagoon Lanes | 9 | **Merged into Venice (World Tour stop 1); on the map.** Venice has a gondola ride, jobs and a story. | The research doc's own heading says it merged into the Venice world (`2026-12-08-world-landmarks-pack.md` section 8). `venice: [100, 320]` in `src/worldmap.js`; `features/worlds.json` lists `venice` with map, jobs and story; PR #979; `2026-12-11-venice-to-the-map-design.md`; `2026-12-14-venice-s5-and-save-step-design.md` says "Venice is on the map for everyone (S1 to S4 merged)". |
| Aurora Ice Bay | 10 | **Designed, then built as slice 1 behind a dev switch**, against the design's own verdict. | `2026-12-08-aurora-bay-design.md` found Snowville already has an aurora, a frozen pond, a sled and skis, and said it was less distinct than the doc claimed (option B: a Snowville wing). Yet `aurora` is in `src/devworlds.js` as its own world (PR #970); the 12-10 ladder review lists it as "P, partly fits" because the design wanted a `?bay` wing. Not registered as a save id (ladder row 5). |

Counts: **on the map** 1 (Lagoon Lanes as Venice); **built, dev switch** 6 (Lake, Bonebrook, Hollow, Savanna, Dunes, Aurora, with Fen folded
into the Lake: 7 ideas land on 6 worlds); **prototype** 1 (Skyreach); **designed only** 1 (Tinytown); **dropped outright** 0 (one idea, the Fen, lost its own place by folding).

## 3. On the L8 ladder?

The ladder (`world-build-ladder-design.md`) puts the owner's lane order first: 1 Hollow, 2 Bonebrook, 3 Lake with Fen, 4 Venice, 5 Aurora,
6 Skyreach, 7 Savanna, 8 Dunes, 9 Great Wall, 10 Terraces; rows 11 onward are other designs, "their order says nothing". Of the ten ideas, **nine are on rows 1 to 8** and
were built in about that order. **Tinytown is on the ladder at row 46** (the unordered part, save step R, and the 12-10 review notes it wants its own save step "S0", which
the ladder proposes to fold into R). The research doc's recommended pack order (Hollow, Fen, Campground, Bonebrook) was followed in spirit; the owner's order put Venice
ahead of the pack, as Part C of the adversarial review recommended.

## 4. What the research doc does not say any more

- **The pack as a purchase** (sections 4 and 5) has not been started: no store code, no ownership flag, no parent page. Worlds were built as free dev-switch places.
- **Section 1.4 "not repeated here"** now includes six built worlds that are not on the map; the research doc should be read as a 12-08 snapshot.
- **The ranking's "Effort" figures** are untested: only Savanna reached slice 3, so no idea has a measured total yet.
- **Score and name clashes** found since: Aurora against Snowville (above); "Wisp" (Skyreach's cloud and a Moor prefix); Redwood Hollow beside Harvest Hollow (12-10 ladder review, clashes 4 and 11).

## 5. Ideas nobody has picked up (for the owner)

1. **Tinytown** (rank 5, "most distinct look"): a design exists and no one has built slice 1. The cheapest triangle budget of the ten, but the design's own sizing is 160 meshes and 90 casters, and the 12-10 ladder review (clash 13) flags it as draw-call heavy for the iPad 7.
2. **The Lake's paddle and the evening fire** (rank 1, the "needs-two, cosy social" idea): only the place is built. The canoe waits on the Driftwood Raft's ride, and needs-two is off by default; nothing in the ladder schedules slice 2.
3. **Bonebrook's dinosaurs, bones and den museum** (rank 2, "headline" and the best paid-value hook): slice 1 only; no design doc exists (ladder row 2). The den display needs a save change, so it needs the owner's yes first.
4. **Hollow's story and jobs** (Burdock, leaf-leap line, apple orders): the stories doc has them (Burdock's "Long Sleep" ending was flagged as breaking the "nothing dies" rule); no later slice is on the ladder.
5. **Dune Oasis and Aurora stories**: both are built to the place or ride only. Aurora's verdict said fold it into Snowville; the owner should say whether it stays a separate world.
6. **The upsell pack and storefront** (research sections 4 to 7): nothing built or decided; every point there is an owner decision.

Nothing here asks for a change. The owner's questions are: which of 1 to 4 is next after the map slices, and whether the worlds that exist
(six dev-switch worlds) should go on the map before more are built.
