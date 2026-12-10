# Kettle Basin (a geyser basin): design and honest verdict (design only, 2026-12-10)

Lane E7 (future world planning), job `world-plan-geyser-basin`. Docs only: nothing in `src/`, `features/`, `test/` or `scripts/` changes. Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck. Tags: **[E]** read in code or a doc this session (file named), **[J]** my judgment. "Kettle Basin" is a working name (own name, no park marks; a name that is not a series word and not an existing place is all the rule needs). Pictures: `tools/verify/geyser-basin/*.png` (not in git; page `tools/verify/geyser-basin/geyser-mockups.html`, drawn with `scripts/record-page.mjs` and the headless shell). They are flat 2D paintings that show composition, sizes and mood, not the game's renderer or final art.

## 1. The world in one paragraph

A warm, pale-gold plain of steaming ground, 96 x 84 m (the Reef's size, `src/world/reef.js:2`), crossed by a wooden **boardwalk** (2.2 m wide, rails both sides) that is the only path. Beside it: six little **vents** that puff soft steam on their own beats, a handful of **colour-ringed hot pools** (rim, gold, green, blue), a patch of **mud pots** that go "plop", and in the north-east one big **geyser** in a low cone, with a **viewing deck** facing it. The whole basin waits for the geyser, and the geyser waits for the cat. Everything near water is a rail, a fence or a paw-deep warm shelf. The mood is a bright morning with a soft steam haze, not a dark or dangerous one.

## 2. Overlap check and what makes it different

Grep, 2026-12-10: `geyser`, `geothermal`, `hot spring` and `onsen` in `docs/superpowers/specs`, `docs/research` and `~/tripq-laptop/briefs`. The only hits are this job's own brief, and the letters "onsen" inside the word "consent" in three old specs (`v7-online`, `v18-cat-skills`, `cat-login-design`); no design for a geothermal world exists **[E]**. Two sibling briefs are in flight on the same day (`world-plan-arches`, `world-plan-alpine-village`) and mention Yosemite/Southwest ideas; they are rock and snow worlds and do not touch steam or pools.

| Existing thing | What it has | Why Kettle Basin is not that |
|---|---|---|
| **Aurora Ice Bay** (`2026-12-08-aurora-bay-design.md`) | Cold, still, glassy; ice, snow, a night sky | Opposite on every axis a child can see: warm and moving (steam, bubbling, a rhythm) against cold and still; daytime against night sky. It is a place to *wait for an event on a clock*, where the Bay is a place to *look at a sky*. |
| **The Moon lava parts** (`src/world/moondeeplive.js:2`, "the Lava Tube and the Deep Cell") | A cave, a tube, glowing rock, low gravity | An indoor, black-and-glow cave under a night sky. The Basin is an open, bright, outdoor boardwalk walk; its "heat" is steam and colour, never glow in the dark. |
| **Yosemite / Desert Southwest designs** (briefs in flight) | Granite walls, red rock, arches, dry air | Rock is the subject there; here the *water and steam* are, and the ground is pale mineral crust. A shared sandy palette is the only overlap. |
| **The Greenhouse** (`src/world/greenhouseweather.js:50`) | A few steam puffs off the beds on a dry morning, on the module's one Points (`:104`-`:115`, slots `STM`) | That steam is weather: a decoration that thins over a walk's first minutes. In the Basin steam is the **clock** the child reads. It reuses the *technique* (puffs on a Points) and nothing of the purpose. |

So the pitch ships almost nothing today: there is no timed-event verb anywhere **[E]** (grep of `src/world` finds timed things only as weather, the Fair's rides and the Greenhouse's rain; none is "learn a rhythm, be in the right place").

## 3. The signature verb: "the geyser's timetable"

**Think of the child's verb first**: *read the rhythm, be in the right place*. Not carrying, not fetching, not racing.

**The loop** (picture `loop.png`):

1. She starts at the **ranger hut** by a map sign (south-west corner).
2. She walks the boardwalk past three **small vents** that puff on their own beat (each every 6 to 9 s; a rhythm sign beside each shows it as dots). Each vent has a **paw plate** in the boardwalk next to it.
3. She **stands on a plate for one puff** (about 6 s, a gentle "stand still" prompt like the hush on other places; stepping off pauses it, nothing resets): the plate lights. Light all three and the ranger hut's horn says the big one is called.
4. A short boardwalk leads to the **viewing deck**. No timer: the geyser waits for her. When she stands on the deck it goes (about 6 s up, a hang, a settle). Everyone on the deck cheers.
5. It runs again whenever she likes (a walk keeps looping; the vents keep their beats).

Why this is not a fetch: nothing is carried, nothing is brought back; the only things asked are *watching* and *standing in the right spot*. Why it cannot fail: a missed beat only means the same puff comes round again in 6 to 9 s **[J]**. A second, optional layer: the **timetable sign** at the deck draws the vents' beats and the big one's, so a child who wants to *predict* the geyser can read it.

**Co-walk:** both children can stand on plates; a plate lights for either, the geyser goes when the pair (or one) is on the deck. No ride, no `session.fair.riding`, so no shared-state seam beyond the walk's existing partner cat.

**One action-button arbiter** (as `snowvillelife.js:451-455` and the Dune design's section 3): one function lists slots in priority order, so the later stages add to the list. The Basin has only two button uses (the ranger's greeting, the mud pot's "listen"), so this is small.

## 4. Layout (sizes against the Reef's 96 x 84 m). Picture: `layout.png`

North up, 8 px = 1 m in the picture.

| Thing | Size and place | Notes |
|---|---|---|
| Ground | 96 x 84 m, one vertex-coloured heightfield (as `reef.js:2`), gently rolled; pale crust, gold, rust patches | 0 extra meshes |
| Ranger hut and map sign | 8 x 6 m, south-west (4..12, 74..80) | the spawn court and the return arch |
| Boardwalk A (west loop) | 2.2 m wide, about 150 m long, rails both sides, planks raised 0.3 m | the main path; every turn has a rail on the outside |
| Boardwalk B (east spur) | about 60 m, to the east hot pools | optional |
| Small vents (6) | 1.5 m cones, along the boardwalk | steam only; 3 have paw plates |
| Hot pools (5) | 5 to 14 m wide; rainbow pool 14 x 10 m near the start; others east | rings of vertex colour; rail all round except one shelf |
| Mud pots | 6 x 4 m patch, north; four bubbling pots | seen over a rail |
| Big geyser | cone 14 x 10 m, north-east (76, 30); its own fenced ring of 18 m | the star |
| Viewing deck | 16 x 8 m, north-east (68..84, 12..20), benches, rail | a raised wooden stage facing the geyser |

**Never-stuck rules** (a flood-fill test, as `docs/new-world.md` pattern and the Dune design's section 5): the boardwalk is the only walkable network and every walkable cell is within 12 m of a board; the ground between boards is **a fence line, not a drop**: ground outside the rails is a no-walk collider band (a plain rail wall), so there are no holes, no pockets and nothing to fall into. A child who dislikes the walk has the return arch at the hut.

## 5. Life: strays, birds, a ranger or two

- **Strays:** the walk's existing seeded strays (the Stream 4 adaptive set) loiter at the deck and the pool rails; two "basin cats" with a pale dust-coat palette recolour of an existing rig **[J]** (no new body).
- **Birds:** two ravens on the deck rail and a few small birds that hop along the rail; the existing bird rig (the Park's) with a darker look **[J]**. Plain, friendly, no hunting.
- **Rangers:** a ranger at the hut (greets, explains the map sign: "the big one goes when you stand on the deck") and a second on the deck who cheers. The villagers' pattern (a cat-sized body, about 450 triangles each, the Dune design's Sahar) **[E: pattern in the dune doc, `src/world/snowvillelife.js`]**; one body, one colour change.
- **Critter that moves, never blocks:** a few small ground birds near the mud pots; "never comes at her, blocks her or needs her" (the wording of `snowvillecritters.js:4` as the Dune design quotes it).

## 6. A three-step story

Walk-scoped, no save (section 9). A ranger, **Ranger Ivy**, wants to show visitors the big one:

1. **The hut.** The sign says the big geyser only goes when "its three friends have said hello". Ivy asks the cat to say hello to the three small vents.
2. **The three hellos.** She stands on each vent's plate for one puff. Each says hello with a bigger puff and a small chime. Mud pots plop in the background as a gag ("the pots are saying plop").
3. **The big one.** At the viewing deck the geyser goes, everyone cheers, and Ivy stamps the map. End. Replay: the vents run in a seeded order for each walk (the same walk second always makes the same beats), so the timetable differs each visit **[J]**.

No clock outside the walk (no real time, no "come back at 3 pm"), no countdown, no punishment.

## 7. Safety and wording

**Physical safety (the rule that matters most):** the cat **can never fall into or touch a pool or vent**.
- Every pool, vent, mud pot and the geyser's cone has an unbroken **rail or fence** or sits behind a no-walk collider band wider than the cat's jump (a test sweeps jumps from every board cell toward every pool edge: none lands inside).
- The one wading place is a **warm shelf** on the rainbow pool: paw-deep (0.08 m), a flat 4 x 2 m ledge with a gentle step, using the existing wade pose and not the swim pose (`src/cat/swimpose.js:15`-`:24`, "wade" blend; no deep-water pose is used anywhere). It is optional and off the loop. If the owner wants even that gone, the Basin ships without it.
- No hot-ground damage, no hurt state, no health, no "too hot" signs. Hotness is only drawn (colour, steam) and never changes the cat.
- Steam is a soft particle fade; it never blocks the camera for more than about 1 s (the Greenhouse's puffs are the size reference).
- The geyser's plume is an `fog: false`, `depthWrite: false` translucent mesh; it never hits a collider and nothing is knocked back by it.

**Wording:** every string passes the winter banned-word scan (scary, dark, lost, trapped, hurt, dead, grave, haunted, fight) **plus the summer additions burn, scald** (`2026-12-09-summer-splash-design.md:50,108`, which also lists `drown, sting, thirst`: those are kept off too). I also keep **hot, boiling, danger, warning, keep out** out of the signs: it is a place that is "warm, bubbly and puffy". Allowed words: warm, steam, puff, plop, bubbles, pool, rail, rainbow, boardwalk, ranger, "it goes!". Sign text examples: "The big one goes when you stand on the deck." "Three hellos: puff, puff, puff." No series words (Warrior Cats vocabulary) in the Clan set's item names; the place line may be coloured per the winter/summer convention (plain words in both sets, `src/wordset.js:25`). A words-lint test is a row in the contract file, with both word sets.

## 8. Cost table (all lazy)

Triangle targets are **[J]** estimates in the Dune design's style (its 12k-14k against Snowville's 47,400, `test/fixtures/area-budgets.json:159-162`, and the Reef's row at `:131`); slice 1 measures them.

| Thing | Triangles | How |
|---|---|---|
| Ground heightfield with pool ring colours, crust patches, rails' footings | about 6,500 | one vertex-coloured mesh (as the Reef's seabed) |
| Boardwalk (planks, rails, posts), about 210 m | about 5,500 | one merged `paint` bucket; planks as one strip per run |
| Hut, deck, benches, sign posts | about 2,500 | merged bucket |
| Pools (flat rings), mud pots (4 low domes), vent cones, geyser cone | about 1,500 | flat discs and small domes |
| Rocks, crusty mineral ledges, a few dry shrubs | about 2,500 | merged |
| Rangers (2), ravens (2), one stray palette | about 1,500 | existing rigs, recoloured |
| **Place total** | **about 20,000** | well under Snowville's 47k and the Reef's 41k |

Target: **under 25,000 triangles, 6 meshes, 1 caster, +1 translucent plume mesh** (the one extra draw; **it needs the owner's yes**, as the Dune design asks for its shimmer; the alternative is to draw the plume on the steam Points).

**Steam is points on an existing Points, no new mesh.** The six vents' steam and the geyser's mist ride the Points `createWeatherFx` already builds (`greenhouseweather.js`: slots `POL + FF + RUN + STM + HAL`, the steam curls at `:104`-`:115`), with an extra slot range `VENT` (about 24 points lite, 60 full) and `GEY` (about 40 and 120). The Greenhouse's code builds the points for beds; Kettle needs a small second source of positions, so **the real approach is to lift the steam part into its own small helper both modules call** [J: do not copy; and the module must stay under 300 lines per function]. The one real unknown is that a Points in a place without weather might not exist in the Basin; slice 2 measures that. Reduced motion and the lite rung hold the steam still or cut it (the Greenhouse's own rule, `reducedMotion ? 0`).

**Start-up kB: all lazy.** Nothing joins the start-up bundle: an area chunk and stages through `AREA_LOADERS` (`src/world/areas.js:67`, the `snowville:` row at `:81`) and a `STAGED_AREAS` row. The recorded start-up is **625.93 kB** with 0.5 kB of slack (`test/fixtures/startup-kb.json`), the ceiling 720. Estimate: the world's code is **about 35 to 45 kB gz** in lazy chunks; start-up growth **0** (a flag file and one `AREA_LOADERS` row and entry-module line, a few hundred bytes, as the Dune design says for its row; if it does not fit in 0.5 kB the row moves into a lazy table).

## 9. Save-id and `?switch` PROPOSAL (never applied; an owner decision)

- **Switch:** `?kettle=1`, a flag file `src/kettleflag.js` modelled on `src/snowvilleflag.js` (default **off** in a browser until the owner has seen the pictures), plus a line in `areaShown` in `src/edition.js:43-48`.
- **Area id:** `kettle`; manifest row in `features/worlds.json` (the Snowville row is at `:446`, the shape in `docs/new-world.md`): `{ "id": "kettle", "walksKey": "kettle", "nameKey": "CATALOG.areas.kettle.name", ... }`.
- **Save:** one new key, **`walks.kettle`** in `defaultState().walks` (`src/progsanitize.js`), or the walk count becomes `NaN` for good (the Dune design's note). **This is a save-shape change**: slice 1 waits for the owner's yes (CLAUDE.md, "Ask the owner first", item 1). Nothing else is saved: the plates, the geyser and the story are walk-scoped. If the owner approves the wider "one save step for 3 world ids" (his 2026-12-10 ruling in the memory index), `kettle` rides in that step rather than a new format number.
- **Editions line** (drafted, not added by this PR):

```json
{"id":"place-kettle","kind":"place","desc":"Kettle Basin (vent plates, mud pots, the big geyser)","area":"kettle","switches":["?kettle"],"default":"off until the owner has seen the pictures; then on","status":{"web":"on","ios":"on","android":"on","board":"on","family":"on","swift":"missing"},"note":"swift: not started"}
```

`test/editions.test.js` fails without that line.

## 10. Slice order

Each slice is one pull request behind `?kettle` (default off), ends with a picture sheet, and fits a Sonnet builder. Weights as in the Dune design (1 about 1 to 2 days).

| Slice | What | Weight | Needs the owner |
|---|---|---|---|
| **1. Layout** | `kettle.js` builder, ground heightfield, boardwalk, rails, hut, deck, geyser cone, pools (colour rings), the sky and fog tint, `?kettle`, `AREA_LOADERS` row and entry module, manifest row and the tables, the `walks.kettle` key, the editions line; flood and rail tests; budget row. A walk and a map circle, no life. | **3** | **Yes: the `walks.kettle` save key** (merge waits) |
| **2. Life** | The vent steam and the geyser's plume (on the weather Points, a small lifted helper); the six vents' beats; the paw plates and the "stand still" prompt; the mud pots' plop and sound; rangers, ravens, strays; reduced-motion and lite rungs; a rhythm sign. | **3** | the plume's extra draw if not on the Points |
| **3. Story** | Ranger Ivy's three hellos, the deck, the geyser sequence and cheer, the timetable sign, the seeded beats per walk, words in both sets, a fake-clock walk simulation (below). Final budget re-measure; a picture sheet with a phone view. | **2** | no |

Total **about 8 days**, smaller than the Dune design's 11 (no ride, no dig, no new animal rig) **[J]**.

**Smallest first slice:** slice 1 alone is a walk through a pretty basin with rails and a deck, no verb: a one-PR look check (about 3 days). It proves the look and the safety rails before any life is built, and is the right point to ask the owner.

**Walk-simulation tests** (all pure or fake-clock, rows in `test/kettle.contract.test.js`, not a new file, per CLAUDE.md): (1) from any board cell no jump toward a pool or vent ends inside it; (2) the flood-fill: every board cell is reachable from the hut and the deck; (3) the vents' beats: each period in 6..9 s, the three plates lit in bounded fake time from a stationary cat; (4) the geyser always goes within a bounded time of the cat standing on the deck; (5) steam is held still under reduced motion and cut on the lite rung; (6) banned words, both word sets; (7) budget rows and `npm run headroom` unchanged.

## 11. Verdict: **build with changes**

**Build it, as one small world, late**, with three changes from the pitch:

1. **Make the shallow warm shelf optional and last.** It is the one place the cat is near water; the owner may cut it with no loss to the verb (section 7).
2. **Steam rides the weather Points; do not add a steam module.** Lift the Greenhouse's steam curls into a small helper both call, and spend at most one extra draw (the plume) with the owner's yes.
3. **Ship slice 1 as a look check first**, before the life and the story.

Reasons for yes: it is the only world in the plan whose verb is **reading a rhythm and being in the right place**, which is new to the game (section 2) **[E]**; it is **cheap** (about 20k triangles, no ride, no dig, no new rig, no minigame code); it is **safe by construction** (a boardwalk with rails is the only path); and its look is bright, warm and unlike the ice, lava and red-rock worlds. Reasons to wait or cut: the verb is thin on replay (a timetable you can learn in two walks) **[J]**; the weakest link is the plume, which must look good with a soft mesh or a few dozen points; and a new world needs about a dozen hand tables (`docs/new-world.md`), which is a real part of the cost.

**Attacks and answers.** (a) *"A boardwalk walk is a straight line."* Boardwalk A is a loop with three spurs and the deck at the end, not a corridor; the picture `layout.png` shows it. (b) *"Is a plate a hidden fetch?"* No: nothing is brought back or carried, and the plates only ask her to *stand*. (c) *"Steam will cost the iPad 7."* The steam is points on an existing Points, cut on lite rungs; no distortion pass, no fill-rate cost beyond the Greenhouse's. (d) *"Hot pools sound dangerous for children."* They are drawn warm and bubbly, behind rails, with a paw-deep shelf as the only reachable water; no words of heat or harm. (e) *"Overlap with the Greenhouse?"* Same technique, different job (section 2). (f) *"Did you verify?"* Read: the dune and savanna designs, `greenhouseweather.js`, `areas.js`, `swimpose.js` header, `startup-kb.json`, the summer design's word list. **Not verified:** that the Basin has its own weather Points (slice 2 measures it), the exact `STAGED_AREAS` ceilings, and whether the existing cat rig can hold a "stand still" prompt (slice 2 checks).

## 12. OWNER READ REQUIRED BEFORE ANY BUILD

Nothing here is built, applied or approved. Before slice 1 starts, the owner reads and decides:

- **D1.** Build as proposed (recommended: *build with changes*), or drop. It is queued after the Hollow in the world ladder.
- **D2.** The save key `walks.kettle`, or `kettle` riding in the "one save step for 3 world ids". Slice 1 does not merge without his yes.
- **D3.** The warm shelf: keep (recommended, paw-deep, optional) or cut.
- **D4.** The plume's one extra draw, or steam only on the Points.
- **D5.** The name "Kettle Basin" and the region on the world map.
- **D6.** The pictures: do the colour rings, the rails and the deck read as friendly (the six pages are `tools/verify/geyser-basin/layout.png`, `vent.png`, `mud.png`, `pool.png`, `geyser.png`, `loop.png`)?

Privacy and security: no player text, no network, no HTML from typed words, no storage beyond the one walk count. Nothing touches Supabase.
