# Dune Oasis: design and honest verdict (design only, 2026-12-09)

Lane E7 (future world planning), job `world-plan-dune-oasis`. Docs only: nothing in `src/`, `features/` or `test/` changes. Source idea: `docs/research/2026-12-08-world-pack-ideas.md:131` (section 7, "Dune Oasis"; ranking row at `:186`: rank 8 of 10, Distinct 3, Value 3, Effort M, "Medium-low"). Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck. Tags: **[E]** read in code or a doc this session (file named), **[J]** my judgment. Pictures: `tools/verify/dune-mockups/*.png` (not in git; page `tools/verify/verify-dune-mockups.html`, drawn with `scripts/record-page.mjs`). They are flat 2D paintings that show composition and sizes, not the game's renderer or final art. `.superpowers/PLATFORM.md` does not exist in this checkout, so the world-generator plan was not available; `docs/new-world.md` was used for the tables.

## 1. Comparison with Snowville, and the verdict

The research warns the world "resembles Snowville mechanically (sled retune)" (`world-pack-ideas.md:139`). Checking the code, the warning is fair but narrower than it sounds:

| The pitch says | What exists today | Evidence |
|---|---|---|
| Slide down a dune on a flat board | The **sled run**: sit pose, packed track, 2.4 to 5.6 m/s, 1.5 m of lean either side, "Hop off" anywhere, no way to be stuck | **[E]** `src/world/snowvillesledlive.js:1-14` (header), `src/world/snowvillesledplan.js:35` (`RUN_SPEC`), `src/world/pathride.js:23` (`SPECS.sled`) |
| Steering and boarding code | One pure path sim (`createPathRide`, `stepPath`, `hopOffSpot`), one leap-on helper, one camera hand-back | **[E]** `snowvillesledlive.js:15-16` imports `pathride.js` and `game/rideleap.js` |
| A sparse, dusty plain | The Moon's plain and its own sled (a closed lane) | **[E]** `src/world/moonsledlive.js:1-12` |
| Sand ripples, "sand dunes" | The Reef's seabed is "gently rolled dunes of sand (one vertex-coloured heightfield with ripples)", 96 x 84 m | **[E]** `src/world/reef.js:2` |
| Dune grass | Seaside's marram style, "a cat in it is still a cat in it" | **[E]** `src/render/grass.js:299-303` |
| A caravan, camels, an oasis, a ruined gate | **Nothing.** `grep -ri "camel\|dune\|oasis" src` finds only the Seaside's dune grass and beach text, no camel, no oasis, no ruin | **[E]** grep of `src`, 2026-12-09 |
| Dig for a buried thing | **No dig action exists.** The Reef's chest is "dig at the X" in a comment only; it is a find at a point (`xShown`, `chestFound`) | **[E]** `src/world/reefwreck.js:32-33,71` |

So the slide is a retune and the dig, the camel, the oasis, the gate, the haze and the journey story are new. One ride and one carry-style find is all it shares; most of the child's minutes would be on new things.

### The verdict: build it as its own world, late, and only if it passes a "does it feel new?" picture check at the end of slice 2

Unlike Aurora Bay (`2026-12-08-aurora-bay-design.md`, section 1: most of the pitch already ships), almost none of this pitch ships, so a wing of Snowville (the Aurora answer) does not fit: Snowville is cold, white, quiet and cosy, and Dune Oasis is the opposite on every axis a child can see. The research's own score is honest: Distinct 3, Value 3. I rate it **medium-low priority, and a fine slot once the four "Great Outdoors" worlds and Skyreach are decided** [J]. If the owner wants only the cheapest slice of it, slice 1 plus a small oasis is a decent "Seaside, but a desert" place.

### How the sled run is reused, and why it does not feel like Snowville

**Reused, unchanged:** `pathride.js` (the pure path sim), `rideleap.js` (hop on and off), the `session.fair` hook-and-hand-back pattern, the sit pose (no new cat triangles), the camera hand-back, the speed-line pool, the "stand beside it, press the action button" prompt shape (`snowvillesledlive.js:1-14`). A sweep test per run is a copy of `test/snowvilleskis.test.js:226` (a sweep of sticks: never off the lane, never stuck, always set down on a free spot, the run over in under twelve seconds).

**Retuned, so it plays differently** (all numbers "start", tuned from pictures; none is in `pathride.js` yet, a new `SPECS.board` row is the only shared-file change):

| | Sled (Snowville) | Dune board (this world) | Why a child feels it |
|---|---|---|---|
| Spec | `vMin 2.4, vMax 5.6, laneHalf 1.5` | `vMin 3.0, vMax 9.0, laneHalf 2.6, latSpeed 4.5`, a flat open run | Wider and faster: a swoop, not a track |
| Shape | one winding packed track, one start | **a fork: three runs** (west bank, centre, east bank) off the big dune's crest, choosing by which side of the sign she boards from | "Which way?" is a choice; the sled has none |
| Mount | a wooden sled, she sits | **a flat board she stands beside and hops onto (the sit pose, tail trailing)**, the board kept in a rack and carried back by a camel at the foot (visual only) | New object, new rhythm |
| What it feels like | gates, chime, snow puffs | **sand hiss, a long spray fan behind the board, a lean that sprays more**; no gates, no chime | A different sound and picture, not a repaint |
| Ends | a landing at the hill's foot | each run ends at a *dig mound* (section 3); the three mounds are the three runs' payoff | The ride **leads into the second verb** |
| Climb back | the sled slides itself up | she **walks up** the dune (a soft sand slope, section 5) | The climb is part of the place |

**Why the place and the journey feel different** (the story, not the ride): Snowville is a hub with an errand-giver. Tilly's prompts come first in the one action-button arbiter and everything is a visit to a spot near the square (`src/world/snowvillelife.js:454`, `createSnowvillePrompts`). Dune Oasis is a **line**: three springs spread over the map, each found by reading something different (tracks, a rock cairn's shadow, the star), so a walk has a direction and an ending (the caravan leaves at dawn). The sky matters too: Snowville is "always bright" (Aurora doc section 1); this world slides from hot noon to rose dusk to a starry dawn **across one walk** (section 4), so the same dune looks different at each spring. I rate the "feels like Snowville" risk **low after the retune, high if the fork and the dig are cut** [J]; do not cut both.

## 2. The place (picture: `plan.png`)

A 96 x 84 m walk (the Reef's size, `reef.js:2`; Snowville is 80 x 72, `snowvilleplan.js:12`), north up. A broad crest in the north-west (the slide start), a palm-ringed pool in the south-east (the landing and the heart), a ruined stone gate in the north-east with broken steps she can climb, and the caravan camp (four tents, a fire, a camel, the water jars) in the south-west near the pool. Three hidden springs, each a small blue shimmer once found: one in the west dune hollow, one behind the north dune, one in the far south-east corner. **No cliff edges anywhere**: the highest dune is 6 m at the crest with a slope under 30 degrees, and every dune top is rounded. The ground is one vertex-coloured heightfield with ripples, as the Reef's seabed and Snowville's `snowY` ground (`snowvilleplan.js:42`) already are, so there are 0 extra meshes for it.

## 3. The slide, and the dig (second verb). Picture: `profile.png`, `phone.png`

**Slide.** Section 1's table. Co-walk: `session.fair.riding = { id: 'dune-board' }`, one rider at a time, the partner sees her seated (`snowvillesledlive.js:10` does this for `'snow-sled'`). "Hop off" anywhere puts her on one of the precomputed spots beside the run (a test floods each). A walk that ends while she rides sets her down on a free spot.

**Dig.** At the end of each run is a dune mound with a small dark patch ("scratch here"). The action button is **"Dig"**: she paws the sand (existing `'pounce'`-style paw swipe, no new pose to start with [verify in slice 2]) for about 2 s and a puff of sand rises, then a buried thing pops out (a clay jar piece, a bead, a coin, a bone toy). The three mounds hold the **three jar pieces** of Sahar's cracked jar (section 4). Extra random "scratch here" patches (4 to 6, seeded by the walk's second, no clock) hold only a bead or a gentle gag ("a very old sock"): a reason to wander the dunes, never a chore. A dig can never fail, never needs a tool and never has a timer; if she walks off the mound the dig simply stops. **There is no existing dig to reuse** (section 1), so this is the world's one new mechanic; it is a prompt in the arbiter, nothing more.

**One action-button arbiter.** Follow Snowville's: one function lists slots in priority order, each answering `null` until its stage fills it, so later slices add to the list and never fight over the button (`snowvillelife.js:451-455`). Order here: the board's "Hop off" first (a rider always gets it), then the board's boarding, Sahar, the dig mounds, the gate steps' prompt, the camel.

## 4. The arc (Sahar, the cracked jar, three springs). Picture: `springs.png`

**Name check.** *Sahar* is not used anywhere in `src`, `docs` or `features` (grep, 2026-12-09: only `world-pack-ideas.md`). It is a real Arabic name meaning "dawn", which fits a caravan that leaves at dawn; it is fine for both word sets and is not a series word. A different name is fine; the rule is "not Pebble, not an existing cat or person" (the Aurora doc, section 4).

**The story in one line.** Sahar's water jar has cracked and the caravan cannot leave without water. The cat finds three hidden springs by reading **tracks** (paw prints on the sand that lead on), **shadows** (a cairn's long shadow points at the second) and **the guide star** (at dusk it points at the third), carrying jar pieces back to Sahar who mends it. At dawn the caravan walks off and the camp is empty, with the pool still there. **Told in a walk, not saved:** each walk begins with the jar cracked (section 7, no save key). The first spring is shown to a new player by a paw-print trail from the camp (a want, then a path, then a help, no toast: the movement-trials ladder cited in the Aurora doc, section 3).

**Beats and sky.** Spring 1 (noon, west hollow, tracks), spring 2 (late afternoon, north dune, the cairn's shadow), spring 3 (dusk, far south-east, the star), then the mended jar and a short dawn. The sky eases between three looks by the walk's own second (no real-time clock); a walk that is entered "at dusk" skips ahead, so a child who plays at 8 pm is not stuck in noon. Cheap: fog colour and light tint (section 6) and one star `Points`.

## 5. Never-stuck rules for sand, and control

The world is built on **soft ground, no holes**:

1. **Sand slows, never traps.** On a steep dune the player's speed falls by at most 35 % (a floor, never zero), and **at the top of the big dune a "sand ledge" never exceeds 30 degrees**, so she can always walk back up. Sinking is drawn (paw prints deepen, a few grains) and never changes her position.
2. **Walk up, not stuck down.** A child at the foot of the big dune who dislikes the climb has a signpost "back to camp" at the pool and the world map's own return (as other places have a return arch). Every point of ground is within 12 m of a flat, reachable spot (a flood-fill test).
3. **The gate's broken steps** are climbable with the existing climbing code and are a path, not a puzzle: no gap needs a jump; the steps are 0.25 m risers she can walk over [verify against `src/climbing.js` in slice 3].
4. **Digging cannot trap her.** Digging is a prompt on a mound, never a hole she falls into; a dug patch draws a shallow dish with the same height.
5. **A ride always ends**, the slowest speed in under 14 s; "Hop off" is always there; a ride never leaves its lane (`snowvilleskis.test.js:226` method).
6. **The camel is decoration that moves**, never a block: it keeps 1.5 m from her and the paths and "never comes at her, blocks her or needs her" (the wording of Snowville's critters, `snowvillecritters.js:4`). Its "find shade" task (idea d) is a gentle follow: it ambles to a shade patch when she walks near it; no time limit.

**Gamepad.** The walk's one action button is the pad's A; the board is stick plus A, as the sled is (the Aurora doc says Board matches the sled). No new button, no new menu. **Phone** (`phone.png`, 390 x 844): the cat is a fifth of the screen width; the camera pulls out and up for the ride as the sled's (`SEAT_FRAME`, `snowvillesledlive.js:22`); one thumb stick, one button ("Hop off" or "Dig"). A phone check at 390 x 844 is part of slice 2's gate. Reduced motion: board spray and the star twinkle hold still, the ride still moves (the sled's rule, `snowvillesledlive.js:6`, `moonsledlive.js:6`).

## 6. The camel, heat haze and budget (pictures: `camel.png`)

**The one camel rig.** The research says "camels (one rig)" (`world-pack-ideas.md:138`). One rig: body, two humps, neck, head, four legs (9 parts) with 4 poses (stand, two walk frames, lie), built once from merged geometry; further camels are copies with a different blanket colour. About **600 to 700 triangles** [J], and the farm animals are the model: a look table and one builder per animal (`src/farmmodels.js:106,129,405,420`: `COW_LOOKS`, `buildCow`, `GOAT_LOOKS`, `buildGoat`). Three camels at most on the high rung (one on the lite rung, as Snowville thins its otters). The camel is the biggest triangle line in the world.

**Heat haze, cheapest first.** This is the research's named risk: "heat haze costs fill rate on the iPad 7" (`world-pack-ideas.md:139`). The iPad 7 is the weakest target (A10, 3 GB), measured at a 48.5 ms median on a lite rung (`src/render/deviceprofile.js:123`, `src/render/quality.js:169`, `:267`). So the order is fixed:

1. **A warm fog and sky tint (first and probably the only one).** The walk already builds a `THREE.Fog` for the sunset look (`src/weather.js:393`: horizon `0xf8c890` and fog `0xf8c890`, near 40, far 130: "the same value the fog line fades into") and a clear-day look that sets one from a place's own `scene.userData.dayLook` (`weather.js:138-149`). Dune Oasis sets its own `dayLook` to a pale gold with a near fog (a few metres closer), so the horizon dissolves with no extra pass. **Cost: 0 draws, 0 triangles.**
2. **A banded shimmer on the horizon (only if pictures say flat).** One camera-hung quad of two scrolling soft stripes, `fog: false`, `depthWrite: false`, the Moon-sky pattern (`moonsky.js` as the Aurora doc describes it, section 3). Off on the lite rungs and in reduced motion; **needs the owner's yes to spend a draw.**
3. **A real distortion pass: not planned, not recommended.** It costs fill rate on the iPad 7. If the owner wants it, it is its own design.

**Triangle and draw budget** (all lazy; the row's numbers are targets until slice 2 measures them; the Snowville row is 47,400 triangles / 6 meshes / 3 casters, `test/fixtures/area-budgets.json:159-162`, as an order of size):

| Thing | Triangles | How |
|---|---|---|
| Ground (dunes, ripples, pool floor, three runs' tracks) | 0 | one vertex-coloured heightfield (as `reef.js:2`) |
| 10 palms, 12 shrubs, rock cairn | about 3,500 | merged paint and tree buckets |
| The ruined gate and broken steps | about 1,200 | one merged bucket |
| Caravan camp (4 tents, fire, jars, boxes) | about 3,000 | merged paint bucket |
| Pool (flat disc) and the three springs | about 150 | flat discs |
| Camel (1 to 3, one rig) | about 700 each | merged per camel |
| Sahar | about 450 | a cat-sized body, the villagers' pattern |
| **World total** | **about 12,000 to 14,000** | well under Snowville's 47k [J] |

Target: **under 20,000 triangles, 6 meshes, 2 casters, 1 extra draw** (the heat shimmer, only if approved).

**Size and start-up.** A new area chunk plus stages, like Snowville's `AREA_LOADERS` row and stage loader (`src/world/areas.js:81`, `:119`), all **lazy**: nothing joins the start-up bundle. The recorded start-up figure is **625.93 kB** with 0.5 kB of slack (`test/fixtures/startup-kb.json`), and the ceiling is 720 (CLAUDE.md). Estimate: the world's code is about **40 to 55 kB gz** in total across the area chunk and three stages (plan, slide, live, life, words), well under the area ceiling [J, measure in slice 2: the area ceiling is `AREA_GZIP_CEILING_KB` in `scripts/buildjson.mjs`]. **Start-up growth: 0.** The shared code touched (`pathride.js` gets a `SPECS.board` row; `edition.js` needs one `areaShown` line) are tiny and already in the bundle: the target is under 0.5 kB and `npm run headroom` decides. A staged row goes in `STAGED_AREAS` (`scripts/buildjson.mjs:118`), stage ceiling 65 kB, total 150 kB, like Reef and Market.

## 7. Switch, manifest, editions and save

**`?dunes=1`.** The world is built behind its own switch until a release pass, like every other new place: `src/dunesflag.js` modelled on `src/snowvilleflag.js:1-30` (default **off** in a browser until the owner has seen the pictures; `?dunes=1` turns it on and starts a solo walk in the developer shortcut), plus a line in `areaShown` in `src/edition.js:43-48` (the `flag === 'jungle'` pattern). The Snowville flag file shows both the `…On()` and the `…Shortcut()` shapes.

**Manifest.** One row in `features/worlds.json` (the Snowville row is at `:446`), then the tables `docs/new-world.md` lists (`AREA_LOADERS` and `AREA_ENTRY_MODULES`, `CATALOG.areas`, `defaultState().walks`, `REGIONS`, `LAYOUT` and the map, `PLACE_WORDS` if the name differs by word set, `JOB_PLACES` if it has jobs, `STAGED_AREAS`, thumbnails). Region: **a new member of "Wild lands" or "Shore"** [J] (`src/regions.js:16-19`); the owner picks.

**Editions line** (drafted; not added by this PR). Match the neighbouring `place-snowville` line (`features/editions.json:18`):

```json
{"id":"place-dunes","kind":"place","desc":"Dune Oasis (dune board, digging, Sahar and the three springs)","area":"dunes","switches":["?dunes"],"default":"off until the owner has seen the pictures; then on","status":{"web":"on","ios":"on","android":"on","board":"on","family":"on","swift":"missing"},"note":"swift: not started (a Swift edition would need the camel, the board and the dig)"}
```

`test/editions.test.js` fails without it.

**Save: none expected.** The arc is walk-scoped (section 4); the dig finds, the springs and the mended jar are not saved; "Dune seen" paws use the existing once-a-day path if the other places' pattern applies (confirm in slice 2). **But a new world needs `walks.dunes` in `defaultState().walks` (`src/progsanitize.js`) or the walk count becomes `NaN` for good, and the manifest row needs the same key** (`docs/new-world.md`, table). **That is a save-shape change, the same as every previous new world made:** `docs/save-format.md` and the owner's go-ahead (CLAUDE.md, "Ask the owner first" item 1). Flagged for the owner, in the order: **(a)** the `walks.dunes` key (unavoidable, small), **(b)** a story record in `STORY_PLACE_IDS` only if the owner wants "Sahar remembered" (not planned), **(c)** a found-jar collectable, which would be a save change too and is **not** in this plan. The flat-trace fixtures (`test/fixtures/flat-trace.*.json`) must stay byte-identical: nothing here touches the flat-ground physics.

## 8. Walk-simulation test plan

All pure or fake-clock tests, in the area's **contract file** (`test/dunes.contract.test.js`, as `house.contract.test.js`: CLAUDE.md "new beauty passes add rows to the area's contract"), plus a pure test beside `pathride`:

1. **Board spec** (pure): the ride always ends; speed in `[3, 9]`; lateral stays in `laneHalf 2.6`; the slowest speed finishes each of the three runs in **under 14 s**; each run ends within 0.05 m of its mound.
2. **Sweep of sticks** (the `snowvilleskis.test.js:226` method): hold left, hold right, hold back, random; each run ends and sets her on a free spot.
3. **Free spots**: every hop-off spot (every 2.4 m, 2.7 m either side) is clear of palms, gate, camp and camels and is in bounds (a flood).
4. **A walk simulation**: a fake stick walks the whole story: board, run, dig, carry, three springs, jar mended, dawn; it must finish in **bounded fake time**, and from **any** start spot the camp is reachable (a flood-fill over the walkable grid; no pocket; no point more than 12 m from a flat spot).
5. **Sand never traps**: speed on every dune cell is at least 65 % of flat speed, and positive; a sweep of cells at the steepest slope proves it.
6. **Dig**: pressing the button on a mound twice gives one find only; leaving mid-dig does nothing; no mound moves; the extra patches are the same for the same walk second (seeded).
7. **Camel**: never within 1.5 m of the paths; never blocks a hop-off spot; the shade task has no timeout; camels are copies of one geometry.
8. **Co-walk**: only one rider at a time; the partner sees `riding = { id: 'dune-board' }`.
9. **Words lint**: both word sets, no series words, no player text into HTML (the `escapeHtml` rule, CLAUDE.md).
10. **Reduced motion and lite rung**: spray, haze and star twinkle hold still; the camel count drops.
11. **Budget rows**: `area-budgets.json` and the `STAGED_AREAS` ceilings are met; start-up headroom unchanged (`npm run headroom`).
12. **A picture sheet** for the owner at each slice end, from `tools/verify` (a real renderer this time), including the phone view and a before/after of the haze tint.

## 9. Slices (weights 1 to 4)

Weights are rough effort: 1 about 1 to 2 days, 2 about 3, 3 about 4, 4 about 5 or more. Each slice is one pull request behind `?dunes` (default off), ends with a picture sheet, and fits a Sonnet builder. Total about **11 days** (the research's M).

| Slice | What | Weight | Needs the owner |
|---|---|---|---|
| **1. Layout** | The area: `dunes.js` builder, ground heightfield, bounds, palms, pool, gate, camp (static), the sky tint, `?dunes` flag, `AREA_LOADERS` and entry module, manifest row and tables, the `walks.dunes` key, the editions line. A walk, a map circle, no ride. Never-stuck flood and the budget row. | **3** | **Yes: the `walks.dunes` save key** (merge waits) |
| **2. Slide** | `SPECS.board` in `pathride.js` and its pure tests; the live board (boarding, ride, hop-off, spray, co-walk); the three runs and the fork; the dig mounds and the "Dig" prompt; the arbiter; words in both sets. Picture sheet and the **"does it feel new?" check** (phone and desktop). | **4** | no (but the owner's look check before slice 3) |
| **3. Life** | The camel rig and its shade task; the gate's broken steps (climb); Sahar; the caravan's idle life; the optional shimmer (only on yes). Gamepad and phone passes. | **3** | the shimmer's extra draw (if wanted) |
| **4. Story** | Sahar's arc: three springs by tracks, shadow and star; the sky's three looks; the dawn ending; the beats and words; the extra "scratch here" gags; the walk simulation of section 8 end to end. Final budget re-measure and one iPad 7 run. | **2** | no |

A slice may merge only on green required checks (CLAUDE.md); slice 1 carries a save-shape change and so **waits for the owner's yes before it merges**.

## 10. Attacks and answers

1. **"It is a fifth Snowville ride."** [E] Sled, skis and snowmobile are three; the board is the fourth ride code row, but it is the first that **leads into a second verb** (the dig) and the first with a fork. If the owner thinks the game is "ride-full", the dune can ship **without** the ride (a walk, a dig, a camel, a story) and still be a new place [J]; that is the cheapest honest cut and is **slice 1 plus the dig** only.
2. **"The dig is a carry job again."** [E for the repeats: the Aurora doc, attack 4] A dig is a *find*, not a carry; but the jar pieces are carried back to Sahar. Keep the pieces few (three) and the gags many.
3. **"Fun on the fifth visit?"** [J] Honest: low replay, as with every story-in-a-walk. Save-free mitigations: the three runs' mounds hold a different find each walk (seeded by the walk second), the camel's shade shifts, the sky starts at a different hour. This is the weak half, as in the Aurora doc.
4. **"Heat haze will be slow on an iPad 7."** [E, section 6] The plan is a fog tint first, a shimmer only on the top rungs and only with an extra-draw yes, and no distortion pass at all.
5. **"A child cannot get stuck in sand."** [E, section 5] Sand slows to at least 65 %, never traps; a flood tests it.
6. **"The camel is a big new rig."** [J] One rig, 700 triangles, copies share geometry; the farm animals are the pattern.
7. **"The caravan story needs a dusk and a dawn."** [J] A walk-scoped sky eased by the walk second: cheap, no real clock, no save.
8. **"A new world needs about a dozen hand tables."** [E] `docs/new-world.md` lists a dozen: this is real cost and part of why the research gave M (11 days).
9. **"Privacy and security."** No player text, no network, no HTML interpolation of anything typed, no storage beyond the existing walk count. Nothing touches Supabase.
10. **"Did you verify?"** The sled files, `pathride.js`, the arbiter, `areas.js`, `weather.js` fog lines, `deviceprofile.js`, the budgets file and the farm rig names were read. **Not verified:** the paw-swipe pose for digging (slice 2 checks the animator), the climb rules for the broken steps (slice 3), the exact stage sizes, and the world-generator plan (`.superpowers/PLATFORM.md` is absent).

## 11. Decisions for the owner

- **D1.** Build as its own world (recommended), or only the ride-free cut (slice 1 plus the dig), or drop. Default: own world, late in the queue.
- **D2.** The `walks.dunes` save key (slice 1 waits for his yes), and that a Sahar record or a found-jar collectable is **not** planned.
- **D3.** Heat haze: fog tint only (recommended) or a horizon shimmer too (one extra draw, his yes).
- **D4.** The fork (three runs) is kept as the main difference from the sled; cut it only if the dig stays.
- **D5.** The name *Sahar* and the region the world sits in.
- **D6.** Whether Dune Oasis goes in a pack, or after the four "Great Outdoors" worlds (research section 4).
