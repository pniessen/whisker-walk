# Andean Terraces: a mist-terrace and llama world (design only, 2026-12-09)

Lane E7 (future world planning), job `world-plan-andean-terraces`. Docs only: nothing in `src/`, `features/` or `test/` changes. Source idea: `docs/research/2026-12-08-world-landmarks-pack.md:35` (### 2.2 Andean terraces; scores Distinct 4, Effort M about 12 days, Value 5), with Skyreach in `docs/research/2026-12-08-world-pack-ideas.md:142` as the "same style" sibling (a high, cloud-edged place whose risk was drops and camera; this world avoids that risk by never leaving the ground). Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck. Tags: **[E]** read in code or a spec this session (file named), **[J]** my judgment. Pictures: `tools/verify/andean-mockups/layout.png`, `view.png`, `job.png` (not in git; the page that paints them, `tools/verify/andean-mockups/andean-mockups.html`, is). They are flat 2D paintings of composition and sizes, not the game's renderer or final art.

**Building waits.** `test/fixtures/ops/lanes.md:6` lists "new worlds or places (Great Outdoors)" under "never start these (owner)". This is a plan to be read, not a start. `test/fixtures/ops/lanes.md` has no weight numbers (six lines, no shares), so "weights" below are the doc's own: builder-days and the research's S/M/L bands (S up to 8 days, M 9 to 15, L more: `docs/research/2026-12-08-world-pack-ideas.md:61`).

## 1. What this world is, and what is new

A cloud-terrace world, about 80 x 72 m (the size of its neighbours: Treehouse bounds are 64 x 64 m, `src/world/treehouseplan.js:18`), with five stacked stone terraces climbing a mountainside through drifting mist. A rope-and-plank bridge crosses a gap at the third terrace. A llama family lives on the fourth. A vizcacha (a rabbit-like Andean rodent) peeps from the walls. Condors glide far overhead. The anti-goals hold (`docs/research/2026-12-08-world-pack-ideas.md:52`): no scary content, no fail screens, no being stuck, no "straight down a drop", no toast from the story, no clan words in the everyday set.

### Compared with the Treehouse and the Jungle

| | Treehouse (levels) | Jungle (green and wet) | **Terraces** |
|---|---|---|---|
| Height | four decks at 1.4 / 2.8 / 4.2 / 5.6 m, hung in an oak **[E]** `treehouseplan.js:32` | flat river valley | five **stone terraces** with long, wide, flat tops, each 1.2 m above the last [J] |
| How she goes up | four flights of stairs, hops of 1.4 m, rope bridges **[E]** `treehouseplan.js:26`, `:50-55` | log bridge, stepping stones, a canopy walk | the same strips-and-stairs rule; a terrace is wide land to roam, a deck is a small stage |
| Light and air | dappled leaf light, lanterns | warm green mist, rain on a schedule, a rainbow **[E]** `jungle.js:4-8` | **cool, thin mountain light and low mist that drifts across the steps**, never rain |
| Life | people, a bell, letters | macaws, sloth, fruit | **a herd to guide** (the Treehouse and the Jungle have no herd) |
| Colour | green and brown | greens | **warm stone, ochre grass, glacier-blue sky** [J] |

**What is actually new** (not a re-skin): (1) terraces as the *ground itself*: wide stone shelves, not leaf decks; (2) the **herd**: a family of five that follows the cat as a group, where every lead job so far leads one creature **[E]** `src/jobs/movers.js:87` (`leadMover` has one `x,z`); (3) a **sun that moves in the walk** (the sun-stone job, section 5.3); (4) a flat-card **condor**. Everything else (stairs, hops, ground strips, mist, a bridge) is reuse, so it is cheap. Honest limit [J]: a child who has been to the Treehouse will see "stairs and hops" again; the herd and the sun are what a child can call new.

## 2. The layout: stacked terraces, stairs, climb and hop (no new movement)

**The rule is the Treehouse's, copied.** In `treehouseplan.js` every deck, bridge and flight of stairs is a strip of `src/ground.js` at its own height, so a cat on foot *walks* up and down; a rim of 0.3 m or more is a wall (`ground.js canStep`), so a deck's edge holds her in and **she never falls off** **[E]** `treehouseplan.js:44-48`. No flight is steeper than 1 in 3 (`ground.js:22`, `MAX_PATH_GRADE`, copied as `STAIR_GRADE_MAX` at `treehouseplan.js:57`). A hop gains at most 1.4 m and reaches 2.4 m across, under the baseline's 1.6 and 2.6 **[E]** `src/climbing.js:28-31`, `treehouseplan.js:26-27`, and `reachReport()` proves every hop is possible with no skills. This world adopts all three numbers.

**Five terraces, from the pool up:**

| Terrace | Height | What is on it |
|---|---|---|
| T1 water terrace | 0 m | the spawn, a shallow pool the llamas drink at (the "down" goal), a gateway back to the map |
| T2 | 1.2 m | maize store (the carry job's start), the llama pen's gate |
| T3 | 2.4 m | the sun-stone (a standing stone with a groove), the rope-and-plank bridge over a narrow gap |
| T4 | 3.6 m | the llama family's pen, the needs-two stone door and its two sun marks |
| T5 | 4.8 m | the high terrace: the lost baby llama's ledge, the view, condors |

**Stairs:** four flights of one metre-wide strips, one per riser, each at a grade of 1 in 3 or less, placed on the terraces' faces with a gap in the wall (the Bakery's "ladder-stair through the railing gap", `treehouseplan.js:51`). **Down is always a hop to the terrace below** (the Treehouse's rule, `treehouseplan.js:8-9`), because a 1.2 m wall is under 1.4 m. The bridge is a raised strip with side rails of 0.3 m or more, like the Treehouse's two rope bridges **[E]** `treehouseplan.js:44-48`. **No cat can see straight down:** the camera at zoom step 2 stands about 3.8 m above its target (`treehouseplan.js:28` for the Treehouse; this world copies the canopy-clear rule), and a terrace has no ceiling at all, so the camera is never pulled in.

**Mock-up:** `tools/verify/andean-mockups/layout.png` (plan view; the dashed blue line is the herding route) and `view.png` (the camera across the terraces). [J] The mock-up shows rectangles; the real terraces get curved, hand-set walls and irregular ends so it does not look like a cake.

## 3. Mist and altitude light

- **Mist.** Reuse the Jungle's drifting mist technique: a pooled `Points` of soft sprites with `fog: true`, `depthWrite: false`, a seeded stream, **reduced motion stands the mist still and the low rungs draw half** **[E]** `src/world/jungle.js:8` and `src/world/junglebeauty12.js:102`. Here the sprites drift *horizontally* across the steps at about 0.3 m/s in two layers, one below the cat's terrace and one thin one above it, so the view is clouds beneath you and thin air around you. The shader rule is the same; the new part is **placement** (two layers tied to terrace heights).
- **Altitude light.** A cooler, thinner key light and a pale-blue sky gradient with a far silhouette of ridges as **flat cards in fog** (the research's landmark-scale rule, `docs/research/2026-12-08-world-landmarks-pack.md:21`). One light only (the walk's one real light); fog distances set short so the far side of a gap fades. Numbers "start" and are tuned from pictures, as the Treehouse's were.
- **No wall-clock traps.** The place must look good at any hour: `snowvilleweather.js:25` shows how the game turns the hour into a night weight, and the aurora spec found that a wall-clock event is missed by a child who plays at 4 pm (`docs/superpowers/specs/2026-12-08-aurora-bay-design.md:19`). Terraces is a **daylight place all day**: the weather weights are held at "bright, thin mist", and the "noon" in section 5.3 is a walk-local cycle, not the clock.
- **Condors.** Flat shapes in the same pooled `Points` atlas the Snowville folk use (the `snowvillefolk.js` pool is "NET ZERO triangles, meshes and casters", `src/world/snowvillefolk.js:1`): two birds, each a cell, riding a slow circle far above the high terrace. They never swoop, never come near, never are a scary shadow (anti-goal).

## 4. The herding lead

The job kind **already exists** (`lead`, `src/jobs/kinds.js:70`), and `leadMover` already makes a creature follow the cat at any speed, waiting and calling when she is far (`src/jobs/movers.js:22-26`, `LEAD`: catch-up 18 m, chase 1.15 x her speed, max 9 m/s). The Woods playtest rewrote it so the follower "keeps pace with the cat at ANY speed" (`movers.js:22`). That is the whole of the mechanism.

**The herd is a small extension, not new tech** [J]: a herd is one `leadMover` for the **lead llama** (the young llama, who follows the cat) plus four *trailing* llamas that each follow the one in front of them with the same rule (a chain: llama *n* follows llama *n-1*). So there is a single lead step, the whole family arrives together, and nothing needs a "herd" physics. A test (section 8) must check the chain never strands one: if the lead waits (`mode: 'wait'`), all wait; if the cat comes back, all come on.

**No hurry, no loss.** The `lead` kind has no fail path (`kinds.js:70`: `done` only), so a child who wanders off merely finds the family standing and calling (the `call` mode). The llama rig is the **Farm animal rig** (`src/farmanimals.js:1-15`; `src/farmsim.js:5` for the plain-number simulation that animals use), with a long-necked, small-headed variant. **Nothing frightens or chases the cat** (`src/farmsim.js:14`), matching the Terraces' own anti-goal.

## 5. Four things to do (the jobs)

The jobs file is `src/jobs/places/terraces.js` with `terracesdata.js` and `terracesacts.js`, like every other place (`src/jobs/places/jungle*.js` is the template).

1. **Lead the llamas down** (kind `lead`). The family starts in the T4 pen. A mother llama's call, then the lead llama follows the cat down the staircase (the dashed blue route on `layout.png`) to the T1 pool, where they drink. The family may stop at a stair and "look back" (the mover's `stop`/`call` mode). *No timer.* The sky just gets a little more golden when they arrive.
2. **Carry a maize bundle up** (kind `carry`, with `autoDrop`). A bundle of maize lies in the T2 store; she carries it by mouth (the mouth-carry she already has) up two flights to the T4 pen's trough (`kinds.js:55-64`: `carry` is done at the spot, at that height, within `DELIVER_HEIGHT`). **This repeats "carry X to Y"** (`docks-sardine`, `seaside-lunch`, `pines-egg` from the Great Outdoors review): see attack 3. I keep it because the *stairs are the point* (a carry that is also a climb), and it is cuttable.
3. **Find the sun-stone shadow at noon** (kind `search`, gentle watching puzzle). A standing stone with a groove on T3: when the sun is high enough, the stone's shadow lies along the groove (`job.png`), and a small "chime" glows the groove's end. **The sun moves in a walk-local 90 s loop (low, rising, high, then lingering high for 30 s)**, not the wall clock, so a child who plays at 4 pm sees noon. It is the "what is new" of section 1. Standing near the stone is the whole move: she waits, the shadow comes. Reduced motion holds the sun at noon.
4. **The stone door, needs-two** (the `gate` or `calm` rule of `src/jobs/needstwo.js:11-21`). Two sun marks on T4, each `TWO_RADIUS` 0.9 m, both held for `hold` seconds; a stone door in the T4 wall slides. `MOMENTS` is a hand table (`needstwo.js:19`: `farm-kitten`, `docks-kitten`, `park-feathers`), and the Terraces' line would be one more. **It is off by default** (`?needstwo=1`, `needstwoflag.js`), a solo walk never sees it, and `TWO_GIVE_UP` (90 s, `needstwo.js:10`) lets the job go on by itself: **nobody is ever stuck**.

## 6. The arc hook: the baby llama and the hiding cloud

**The story in one line** (research `landmarks-pack.md:35`): a baby llama (name proposed: **Quilla**, which I believe is a real Quechua word for "moon" **[J: check against a reliable source before it is used]**; not Mossy, Tilly, Pebble, Marlo, Mochi, Pia, Lumi, Nutmeg) has wandered onto the high terrace and a cloud keeps hiding the way. The cat follows her bleat up through the mist. At the top the cloud thins and she finds Quilla, who follows her down to the herd.

**Told in the walk, not saved.** The mist is *denser* around a first thing you must do: standing on the T3 bridge lifts the mist along the route, one terrace at a time. The "hiding cloud" is the **mist layer** from section 3 with one local clearing that follows Quilla's bleat. No save key.

**Order of the arc** [J]: a first walk plays "the bleat" (a quiet cue, the story host's way, `docs/story-host.md`), the cat climbs, Quilla follows her down. It resets next walk (the aurora spec's cheapest honest version, `aurora-bay-design.md:79`). **A story that must not be finished:** the child can ignore it and still have a nice walk (the research anti-goal).

## 7. The `?terraces=1` switch, the editions line, the manifest

**Switch:** `src/terracesflag.js`, the same file as `src/jungleflag.js` and `src/treehouseflag.js` (`jungleOn()`, `setJungle()`, `jungleShortcut()`): **default OFF** for the first PR (`?terraces=1` turns it on, and a developer shortcut starts a solo walk), and the release pass flips it to "on, `?terraces=0` turns it off", as the Jungle's and Treehouse's did **[E]** `src/jungleflag.js:1-5`. The switch also gates the map circle (`src/edition.js areaShown`) and the gateway (`src/teleport.js` or `src/gateways.js`): `docs/new-world.md:68-71` lists these as "what this test does not check".

**Editions line** (`features/editions.json`; a new place needs its line or `test/editions.test.js` fails). Match the neighbours at `features/editions.json:13` (treehouse) and `:19` (jungle):

```json
{"id":"place-terraces","kind":"place","desc":"Andean Terraces (Quilla's story, llama herd, sun-stone)","area":"terraces","switches":["?terraces"],"default":"off until the owner has seen the pictures; then on; ?terraces=0 turns it off","status":{"web":"on","ios":"on","android":"on","board":"on","family":"on","swift":"missing"},"note":"swift: not started (a Swift edition would need the llama rig and the terrace strips)"}
```

**Manifest:** a world, not a wing, so `features/worlds.json` gets **one row** (`docs/new-world.md:3-4`; the Treehouse row is at `features/worlds.json:463`), `budget: "staged"`, `flag: "terraces"`, region `other` (`src/regions.js:29`, five members today). Also the hand tables of `docs/new-world.md:45-59` (`AREA_LOADERS` and `AREA_ENTRY_MODULES` in `src/world/areas.js`, `CATALOG.areas`, `walks`, `PLACE_STORIES`, the map `LAYOUT`, `ICON`, `JOB_PLACES`, `PLACE_LOADERS`, `STAGED_AREAS` in `scripts/buildjson.mjs`, `public/places/terraces.jpg`). [J] Names: the pick of "Andean Terraces" must be a place name on the map in both word sets; Peru-specific wording stays on the postcard.

**Postcard (real facts; every one flagged: check against a reliable source before it goes on any card).** From my general knowledge, the research's own wording (`landmarks-pack.md:35`): the Inca built stone terraces so crops could grow on steep mountainsides; a famous Inca citadel stands at about 2,400 m; maize is a real Andean crop; a llama is a pack animal and a vizcacha is a real Andean rodent; the condor is among the largest flying birds. **No real monument copied**: no Machu Picchu layout, no named gate, no exact building, no sign or logo; the stone is a made-up, hand-set shape. Image rights, heritage rules and any mention of the Inca are a lawyer's and a native speaker's check (research note at `landmarks-pack.md:6-7`).

## 8. Size, triangles and the iPad 7

The iPad 7 is graphics-bound (`docs/VISUAL-PASS.md:896`, the weakest target; `docs/VISUAL-PASS.md:1073` how it is measured). The research's cap is a lazy chunk of 110 kB gz or less per place and a triangle row per place (`landmarks-pack.md:14`).

**Neighbours' rows** **[E]** `test/fixtures/area-budgets.json:145-165` (and the long note): Treehouse `63,500` triangles ceiling (built 56,689 after beauty round two), Jungle `55,900` (built 49,894), Snowville `47,400` (built 44,826). A first Terraces slice is **plan about 28,000 triangles built, ceiling +12 % about 31,400** [J], with at most 8 meshes / 3 casters; the Jungle's stage A started at 23,540 built (`area-budgets.json`), so that is in range. Fog hides the far side of every gap, so far geometry costs nothing.

| Thing | Cost (planned) | How |
|---|---|---|
| Terrace walls, steps and four flights | about 9,000 | ground strips (`ground.js`: **0 triangles for the surface**, vertex colour) plus merged paint-bucket walls, like the Treehouse's decks |
| Bridge, rails, posts, huts (3), pen fence, the sun-stone, the door | about 6,000 | merged by material |
| Dry-stone detail and plants (grass tufts, ichu bunches, small flowers) | about 8,000 | instanced, hidden on LOW and LITE as the Treehouse's tufts are (`area-budgets.json` note) |
| Flat ridge silhouettes, sky | about 600 | flat cards in fog |
| Llamas (5) and the vizcacha | about 2,500 live | the farm-animal rig, `src/farmanimals.js`; each llama about 400 |
| Condors, mist | **0 triangles, 0 meshes** | atlas `Points` cells, like `snowvillefolk.js:1` |
| **Total** | **about 26,000 to 28,000** | |

**Chunks (all lazy, none at start-up):** a world is `staged`: the landing `terraces.js` plus stages `b` (life), `story` (arc), the ceiling rows copy `{ id: 'jungle', stageCeiling: 65, totalCeiling: 150 }` (`scripts/buildjson.mjs:156`). Estimate **about 60 to 75 kB gz** in total [J]: the Jungle's whole lodge is the model. **Start-up growth: 0 to 0.2 kB** (the registry line in `src/world/areas.js` and the flag file are the only start-up parts; the job limit is 0.5 kB and the 720 kB ceiling (`CLAUDE.md`) is untouched). Measure it in each slice and record it; `test/fixtures/startup-kb.json` is 625.93 kB today.

## 9. Save: none expected, with one honest caveat

**No new save *data*.** The arc is walk-scoped (section 6), the jobs' progress uses the existing job save (`src/jobs/jobsave.js`), and there is no find or collectable. The flat-trace fixtures (`test/fixtures/flat-trace.*.json`) stay byte-identical.

**The caveat I found and the owner must decide.** A world with a catalog row needs a `walks.terraces` key in `defaultState().walks` ("without it the walk count becomes `NaN` for good", `docs/new-world.md:49`; the table at `docs/save-format.md:141`), and `docs/save-format.md:10` says a new "area ... id an older build would not know" is a save **growth** that bumps `SAVE_FORMAT` (currently 8). So "none expected" is true for data but a world with its own map card may still need a format bump. Two ways:
- **T-A (recommended): a developer-only place first** (`?terraces=1` only, no catalog row, no gate: exactly the Moon's first milestone, `src/world/areas.js:69`), with a `KNOWN_GAPS` reason in `test/worldmanifest.test.js`. **Zero save change** for slices 1 and 2.
- **T-B: a catalog row at release**, which grows the save (walks key, possibly a story record): that waits for the owner's say-so (`CLAUDE.md`, "Ask the owner first ... saved-game format"), and is a separate pull request.

## 10. Test plan

A "walk simulation that cannot get stuck on a terrace edge" is the heart. The pattern already exists **[E]** `test/treehouse.test.js:280-325` (`walkFlood` plus a `G.slide` sweep, "the stairs are real: walked up, walked down, never walked through") and `src/world/treehouseplan.js:223` (`walkFlood`: the cells a cat can stand on from the spawn on foot, 0.25 m grid).

1. **Walk flood** (`test/terracesplan.test.js`): from the spawn, every terrace's centre, the maize store, the sun-stone's standing spot, the pen, the two sun marks, Quilla's ledge and the pool are all in the flooded set, **on foot, no hop**. Every flooded cell has a flooded path *back* to the spawn (no one-way pocket).
2. **No edge trap**: for every flooded cell within 0.5 m of a terrace's edge, moving *outward* is blocked by the wall (rim of 0.3 m or more) and moving *inward* is free; for every cell, at least one of eight neighbours is flooded and not a dead end (**no 1-cell pockets**).
3. **Hop proof**: `reachReport()` as in the Treehouse (`treehouse.test.js:79`): no hop needs more than the no-skills budget (1.4 up, 2.4 across), "a skill never makes it worse".
4. **Stairs**: each flight walked up and down by the `G.slide` sweep, grade at most `STAIR_GRADE_MAX`, no step over a rim.
5. **Herd**: the chain of five follows without stranding on a stair; a lead that stops, the others stop; the lead blocked by a wall: the path waits, never loops. All in `movers.js` terms (pure, no `Math.random`).
6. **Sun**: the 90 s loop is a pure function; the shadow lies along the groove for 30 s of it; reduced motion holds noon; the step is `done` at the right moment and **the job can also finish when she has gone** (nobody is stuck).
7. **Jobs and needs-two**: a recipe test like `test/jobsjungle.test.js`; a needs-two moment that gives up after `TWO_GIVE_UP`.
8. **Words**: both word sets, no clan words, a lint test as the other places do.
9. **Contracts**: area registry (`test/areas.test.js`, `test/lazybuild.test.js`), world manifest (`test/worldmanifest.test.js`), editions (`test/editions.test.js`), budgets (`npm run build`, `npm run headroom`). New beauty passes later add **rows to `terraces.contract.test.js`**, not a new test file (`CLAUDE.md`).
10. **Pictures** (owner reviews): a `tools/verify/` page like the Jungle's, shots from the zoom steps and the phone at 390 x 844; **a stair, a bridge and the high terrace's edge** must each show a wall or rail, not a cliff.

## 11. Three-slice build plan

Each slice is one pull request, behind `?terraces=1` (default off), ending with a picture sheet. Weights are the doc's own (section lead).

| Slice | What | Weight |
|---|---|---|
| **1. Layout** | The pure plan file `terracesplan.js` (bounds, five terraces, four flights, bridge, colliders, perches), the ground strips, the landing build, the mist (two layers) and the altitude light, the flag, editions line and registry line (T-A: no catalog row), the walk-flood tests (tests 1 to 4 above), the picture sheet. **No llamas yet.** | **M-lite, about 5 days** |
| **2. Life** | The llama rig, the herd chain (test 5), the vizcacha, the condors, ambient mist life, the jobs `lead` and `carry` (jobs 1 and 2) and the sun-stone (job 3, tests 6, 7), words, the budget row measured and `area-budgets.json` set (never raised). | **M, about 4 days** |
| **3. Story** | Quilla and the cloud (section 6), the needs-two door (job 4), the postcard (flagged), the gateway and map card, the release flip (T-B waits for the owner). | **S, about 3 days** |

Total **about 12 days**, as the research's estimate says (`landmarks-pack.md:35`). All three are small enough for a Sonnet builder under the repo's model-routing rule [J].

## 12. Attacks and answers

1. **"It is the Treehouse again: stairs and hops."** [J] Fair. Answer: the shape is different (wide shelves of walking land, not small decks), but the honest new things are the herd and the moving sun. If those two do not delight, the world is a re-skin with llamas. I rate the repetition risk **medium**.
2. **"A drop that looks like a fall conflicts with the anti-goals (Skyreach's risk)."** [E] `treehouseplan.js:44-48`: a rim of 0.3 m or more is a wall; she never falls off. The camera never looks straight down. Check `view.png`-style sheets for a visible rim.
3. **"The maize carry is a carry job again."** [E] `docks-sardine`, `seaside-lunch`, `pines-egg`. True; cuttable (decision D3).
4. **"The sun at 'noon' is wall-clock; a child at 4 pm misses it."** [E] `snowvilleweather.js:25`. Solved by the walk-local cycle (section 5.3).
5. **"A herd needs herd physics."** [J] No: a chain of `leadMover`s (section 4). A test proves it.
6. **"The world needs a save change after all."** [E] Section 9. Stated, with T-A as the way to avoid it.
7. **"Llamas as 3D animals cost triangles on the iPad 7."** [J] About 2,500 for six; if the first measure is over, the vizcacha becomes an atlas cell and the herd shrinks to three.
8. **"Real facts and a real culture."** [J] Facts only on a flagged postcard; the name Quilla and any Quechua word need a native-speaker check; no monument is copied.
9. **"Fun on the fifth visit?"** [J] Weak half: the herd and the sun are toys with no mastery curve. A seeded variant per walk (the family's route down, which terrace the baby is on) keeps it save-free.
10. **"Did you verify the claims?"** Read this session: the research section, `new-world.md`, the Treehouse plan and tests, the movers, kinds and needs-two files, the budgets file, the flags. **Not verified**: how `farmmodels.js` rigs scale to a long-necked animal, the stage sizes (slice 2 measures them), and any real-world fact.

## 13. Decisions for the owner (the three likeliest to change are first)

- **D1.** *Developer-only first (T-A, recommended) or a catalog row at once (T-B, a save-format question).*
- **D2.** *The herd of five (chain of leads) or a single young llama only.* A single llama is about 2,100 triangles cheaper and a day shorter, but loses the thing that is new.
- **D3.** *Keep the maize carry or cut it* (a repeat; default keep).
- **D4.** The baby's name (Quilla proposed, to be checked).
- **D5.** Whether the needs-two door ships with the world or later (default: with slice 3, switch off).
