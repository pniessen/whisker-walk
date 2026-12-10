# Alpine Village: bells, hay huts and a cable car (design only, 2026-12-10)

Lane E7 (future world planning), job `world-plan-alpine-village`. Docs only: nothing in `src/`, `features/` or `test/` changes, and no save id, `?switch` or editions line is applied (section 9 is a proposal). No source idea exists in `docs/research/`; the idea is the owner's brief (`~/tripq-laptop/briefs/world-plan-alpine-village.md`). Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck. Tags: **[E]** read in code or a doc this session (file named), **[J]** my judgment, **(est.)** an estimate to be measured. Pictures: `tools/verify/alpine-village/pics/*.png` (not in git; page `tools/verify/alpine-village/alpine-mockups.html`, drawn with `scripts/record-page.mjs`). They are flat 2D paintings of composition and sizes, not the game's renderer or final art.

**Not read:** `.superpowers/PLATFORM.md` (absent here, as in the Dune doc). A Yosemite design is not on `main` (grep of `docs/superpowers/specs` and `docs/research`, 2026-12-10, no hit), so the comparison with it uses the brief's one-line description only.

## 1. The world in one paragraph

A high mountain-meadow village in the Alps, 96 x 84 m (the Reef's size, `src/world/reef.js:2` **[E]**): steep green slopes thick with wild flowers, six wooden chalets with window boxes, four hay huts, a spring-fed fountain, a little dairy, and a pass of snowy peaks standing behind as a backdrop. Three cows and goats have wandered off to far meadows; you hear their bells long before you see them. The cat follows a bell to its animal, the animal falls in behind her, and she walks it home to the home pasture. When all three are home, the village rings its own bell and the little closed **cable car** carries her up to a viewing hut for the view of the pass. It is **green, warm and open**, never snow, never a drop.

## 2. Overlap check, and what makes it different

Searched `docs/superpowers/specs`, `~/tripq-laptop/briefs` and `src/world/areas.js` for "alpine", "alps", "swiss", "cowbell", "cable car", "chalet" **[E]**: the only hit is this job's own brief; no earlier design covers it.

| Existing | What it is **[E]** | How this world differs |
|---|---|---|
| Appletree Farm (`src/world/farm.js`, `2026-11-18-farm-design.md`) | flat, animals in pens and fields, jobs | here the ground is **steep and open**, animals roam to far meadows, the verb is **hearing**, not feeding |
| Aurora Ice Bay (`2026-12-08-aurora-bay-design.md`), Snowville (`src/world/snowville.js`) | snow and ice, a sled, skis, a snowmobile | here the ground is **green meadow in warm light**; the snow is a far backdrop; no sled, no slide |
| Yosemite (brief) | a granite valley | rock walls and a valley floor; this is a **grass slope with a village on it** |
| Hill Path (`2026-12-09-hill-path-design.md`) | a gate-lined path up a hill, animals only, cultural care | this has **people** (cheesemakers), a loop rather than a climb, and no sacred objects at all |
| Skyreach (`2026-12-09-skyreach-design.md`) | floating islands, a glide | no flight; the "up" is a **slow closed cabin** |
| Ride kit (`2026-12-09-ride-kit-design.md`, PR #764) | one shared glue module `src/world/ridekit.js` (proposed): board, ride, seat, camera, hop off | the cable car is **one `createPathRider` row**, not its own copy (section 6) |

The honest overlap is in the farm animals: the cow and goat are reused, not new (section 7). Almost everything else is new: the terrain is the first real **slope** in a street-scale area.

## 3. Layout (picture: `plan.png`)

North up, 96 x 84 m, one vertex-coloured heightfield (as the Reef's seabed, 0 extra meshes for the ground). **[J]** sizes:

| Thing | Size and place |
|---|---|
| Whole walk | 96 x 84 m, a hedge, rail or bank all round |
| Snowy peaks | a backdrop band along the north edge, behind a 3 m rock wall; not walkable, drawn as a few cheap low-poly cones plus vertex colour |
| Village core | about 40 x 16 m in the south-centre: six chalets (about 8 x 6 m), the fountain (3 m basin) in the middle, the dairy (6 x 4 m), the home pasture beside it (14 x 8 m, a low wooden fence with a gate that never closes on her) |
| Hay huts | four, scattered on the slopes (4 x 4 m), each a small shelter she can walk beside |
| Three far meadows | west, mid-north, east, each about 18 m across, each 25 to 40 m from the village by a path |
| Cable car | valley station (6 x 4 m) at the village edge, wire about 55 m long climbing about 10 m, top station and viewing hut (5 x 5 m) in the north-east meadow |
| Slope | at most **28 degrees** anywhere walkable; the height range is about 10 m south to north |

The paths make a loop: village to west meadow, to mid meadow, to east meadow, and back to the village; a short spur leads up to the viewing hut. Every point of walkable ground is within 12 m of a flat spot **(test, section 8)**.

## 4. The signature verb and its loop: "follow the bells"

**One sentence.** A herd animal has wandered to a different meadow; its bell carries on the breeze; the cat follows the sound and walks the animal home.

**The loop** (one animal, about 90 to 150 s of walking):
1. **Hear it.** At the village the cat hears a far bell, louder as she faces and nears it. No arrow, no marker: the sound is the guide (the owner kept goal arrows elsewhere, but this world's aim is "the world leads", `whisker-walk-goal-arrows` memory).
2. **Find it.** At the meadow the animal is grazing, bell clanking. A friendly line appears: "Heidi the goat wandered up here."
3. **Call it.** One action button, **"Call"**: the animal looks up and trots behind her at walking pace, 1.5 m back, never ahead of her, never blocking her.
4. **Walk it home.** The home pasture's gate is open and she walks in; the bell rings "home" (a brighter chime), the animal joins the others, a paw is awarded by the existing once-per-walk path (confirm in slice 2).
5. **Next bell.** The next far bell starts. Three animals in all; a fourth bell (the calf) rings only when the three are home and leads to the cable car.

**Why it is not Farm's chores.** The Farm's jobs are visits to a spot. Here the bell is a **sound-led direction**, so a child who looks away from the screen still finds the way (this is also the accessibility story: a subtle on-screen shimmer near a far meadow after 40 s of wandering so a deaf or muted child is not stuck; the shimmer is a cue only after a delay, never an arrow).

**Never fails, never stuck.** The animal cannot be left behind: if she walks off, it stays and rings and waits; if she is far away the next bell is already ringing. The animal cannot be blocked: it path-follows through a fixed corridor and only ever walks over free ground.

**Co-walk.** Each child's cat can bring a different animal; both are drawn for both (the sim is seeded by the walk).

## 5. Life (picture: `meadow.png`)

- **Herd:** three cows (two brown-and-white, one tan) and two goats, **one shared geometry per species** with a look table (the farm's `COW_LOOKS`, `GOAT_LOOKS`, `buildCow`, `buildGoat`, `src/farmmodels.js:106,129,405,420` **[E]**; the animals live in `src/farmanimals.js`, and the split is on branch `split-farmanimals`). Bells are a small extra mesh at the neck (a merged bell bucket).
- **Birds:** a few swallows and a distant eagle on a wide, high circle (the existing sky-life pattern, `src/skylife.js`); a marmot sitting up near the north wall (never within 3 m of a path), never "chased".
- **Cheesemakers:** two people, the villagers' pattern from the Market and Fair (the jointed figure, `docs/superpowers/specs/2026-11-18-farm-design.md` for the style): one at the dairy turning a cheese, one at the fountain. They greet her; neither gives orders. (In Series-on mode the greeting is one of `PLACE_WORDS` entries.)
- **Flowers and grass:** wild flowers as vertex colour on the slope plus one instanced `noCast` flower field (+1 mesh), swaying under the wind code and still under reduced motion.
- **Ambient sound:** a soft wind, distant bells at random (so the world sounds alive even before she starts), a fountain trickle near the fountain. A place sound module, **lazy** (section 8), modelled on the existing `src/audioambient.js` `buildAmbient(areaKey, …)` pattern and `src/fairlivesound.js`'s "quieter with distance, none far off" bell math **[E]**.

## 6. The cable car (picture: `cable.png`, `phone.png`)

A small closed red cabin on a wire from the valley station to the viewing hut. **Use the ride kit's `createPathRider` (a "def" row), not a copy** of the glue each live file repeats today (`2026-12-09-ride-kit-design.md`, section 3 **[E]**):

| Row | Value |
|---|---|
| `seatId` | `'alpine-cabin'` |
| `path` | one straight open path, bottom to top (an up run, then the cabin waits and is sent back empty or with the next rider) |
| `spec` | a slow speed, about **1.2 m/s** with an ease in and out; the 55 m trip takes about 45 s |
| `canBoard` | only while it waits at the valley station |
| `idle` | glides back down to the valley station by itself |
| `arrived` | the run ends at the top station; she hops off onto the viewing hut's step |
| `steer` | none: it is a ride, not a drive |
| `spots.hop` | the top station only (plus a valley-station spot for a walk that ends mid-ride) |
| camera | the ride kit's frame (`camOut`, `camUp`), a slightly pulled-back view so the peaks fill the screen |
| second cat | add `'alpine-cabin'` to `PILLION_RIDES` and a row in `SEATS` (`src/coop/seatpillion.js`, `seats.js`): no new code, per the kit doc |
| reduced motion | the wire sway holds still; the cabin still moves |

**Dependency, said plainly:** the ride kit is a **design only** (PR #764, branch `ride-kit-design`); `src/world/ridekit.js` does not exist yet **[E]**. Slice 3 here cannot start until the kit's first slice (it moves the Snowville sled) has merged. If it is late, the cable car can ship as a plain station-to-station **teleport with a short cabin fade** and be replaced by the kit later; that is a worse look, and only a fallback.

**Safety.** It is a **closed cabin**: no window she can fall from, no open edge; she is seated; "Hop off" is on the cabin's own button (always there); a walk that ends mid-ride puts her down on the valley station spot. **It never stops between stations** and never goes faster. If the owner finds the cabin too plain, a **second** cabin can pass the other way (visual only).

## 7. Three-step story: "The bells of the village"

Told in a walk, **not saved** (each walk starts with the three animals wandered off, as the Dune doc does with its jar, `2026-12-09-dune-oasis-design.md`, section 4 **[E]**).

1. **Bell one (west meadow): the cow.** The cheesemaker at the dairy says her cow Bruna has wandered up; the cat follows the first bell and brings Bruna home. The cheese begins.
2. **Bell two (mid meadow): the goat Heidi.** Heidi is further, the slope is steeper (still under 28 degrees); bringing her home lights the fountain's trickle and the second cheesemaker greets her.
3. **Bell three (east meadow) and the top.** The last cow is the farthest; once home, the **village bell rings** and the cable car's door opens with a chime. She rides up, hops off at the viewing hut, and the pass of snowy peaks is framed for a few seconds with a gentle swell of music. She can ride down, or walk, as many times as she likes: it is just a view.

The ending is a reward and a place to rest, not a fanfare: a "the village thanks you" line from the cheesemaker, and a paw through the existing once-a-day path (confirm in slice 3).

## 8. Safety and wording

**No way to fall.** Every edge is a **rail, a bank or a hedge**: the walk's rim is a rail and hedge; the north is a 3 m rock wall (the peaks behind it are a backdrop); no ledge, cliff, ravine or open water. The viewing hut's step is a **flat deck with a rail** (so the picture is of the peaks, with nothing beneath her). The hay huts are **not perches** (collider on their feet only, no ledge, the Hill Path doc's R7 rule). The cat cannot slip: the steepest walkable slope is 28 degrees and there is no sliding.

**No scary weather.** Always a bright, clear sky; no storms, thunder, avalanche, rock fall, mist or night. The sky may ease into a **warm gold late afternoon** across a walk (a fog and light tint only, as the Dune doc's section 6) and never into darkness.

**Wording.** The summer-splash banned-word scan applies (`2026-12-09-summer-splash-design.md:50` **[E]**: scary, dark, lost, trapped, hurt, dead, grave, haunted, fight). Plus, for this world: no "fall", "drop", "edge", "cliff", "storm", "avalanche". Say **"wandered"** and **"found"**, **"came home"**, **"the bell rang"**. Every string is a `clanphrases.js` entry **and** an everyday-set `PHRASES` entry, both word sets, plain words (as Summer Splash). **No animal is hurt, scared or chased:** the animal follows by choice, a calm "come on" call. **No real Swiss or Alpine cultural or religious items:** no yodelling loop, no flag, no money, no named real place, no costume stereotypes beyond a cheesemaker's apron and cap (the Hill Path doc's care list: this is a lighter case, but the same rule that nothing is a toy that is sacred).

**Tests that guard it** (rows in the area's `*.contract.test.js`, not a new file, CLAUDE.md): banned-word scan over both word sets; no walkable cell over 28 degrees; every edge cell is blocked (a flood from every spot never leaves the bounds); no mesh is a perch except the deck; reduced motion holds still; a walk simulation reaches every end.

## 9. Cost (all numbers to be measured in slice 1)

| Thing | Triangles (est.) | How |
|---|---|---|
| Ground (slope, paths, flower colour, pasture) | 0 | one vertex-coloured heightfield |
| Peaks (backdrop and rock wall) | about 2,500 | a few merged cones, `fog: true` |
| Six chalets + dairy | about 6,500 | one merged paint bucket, window boxes as vertex colour plus one instanced flower bucket |
| Four hay huts, fence, rails, hedges | about 3,000 | merged buckets |
| Fountain and spring | about 500 | merged |
| Wild-flower field | about 2,000 | one `noCast` InstancedMesh, +1 mesh |
| Herd (3 cows, 2 goats, bells) | about 5,000 | **shared geometry per species**, look tables (`farmmodels.js`), as the farm |
| Two cheesemakers | about 1,800 | the villagers' kit |
| Cable car (station, wire, cabin, hut) | about 2,500 | merged; cabin one mesh |
| **World total** | **about 24,000 (est.)** | target **under 30,000 triangles, about 60 meshes, 25 casters** |

For scale: Snowville is about 47,400 triangles (`test/fixtures/area-budgets.json:159-162`, as the Dune doc cites **[E]**), the Reef-sized worlds and the farm 53,259 of 62,000 (`docs/beauty-backlog.md:123`, **[E]**); the ceiling for a new row is the owner's call but 30,000 is well inside the 62,000 street-scale rows.

| Budget | Plan |
|---|---|
| **Start-up kB** | **all lazy, growth 0.** Recorded start-up is **625.93 kB** with 0.5 kB slack (`test/fixtures/startup-kb.json` **[E]**); the 720 ceiling is not for raising. Shared edits (an `areaShown` line, a catalog row, a `PILLION_RIDES` id) are a few hundred bytes. |
| **Chunk** | an area chunk under `AREA_GZIP_CEILING_KB = 100` (`docs/beauty-backlog.md:109`), about 45 to 60 kB gz (est.) if staged like Snowville (`STAGED_AREAS`, stage ceiling 65, total 150) |
| **Sound** | **lazy**: the bell and wind module loads with the area's stage, nothing at start-up |
| **Textures** | none; vertex colour and flat materials only |

## 10. Save id and `?switch` PROPOSAL (never applied)

- **Area id:** `alpine`. **Switch:** `?alpine=1`, a flag file `src/alpineflag.js` modelled on `src/snowvilleflag.js` (default off in a browser until the owner has seen the pictures). A world needs a `walks.alpine` key in `defaultState().walks` (`src/progsanitize.js`): **a save-shape change** (every new world made one; `docs/new-world.md`, `docs/save-format.md`). **Not applied here; the owner decides, and the merge waits for his yes** (CLAUDE.md, ask-first item 1).
- **No story record** (the arc is walk-scoped); no found-item collectable.
- **Region:** `other` ("Other worlds", `src/regions.js:29`) next to Snowville and the Moon, because it is not one of the clan's wild lands **[J]**.
- **Draft editions line** (match `features/editions.json:18`):

```json
{"id":"place-alpine","kind":"place","desc":"Alpine Village (follow the bells, the cable car, cheesemakers)","area":"alpine","switches":["?alpine"],"default":"off until the owner has seen the pictures; then on","status":{"web":"on","ios":"on","android":"on","board":"on","family":"on","swift":"missing"},"note":"swift: not started"}
```

- **Manifest** (`features/worlds.json`): a row with `budget: "staged"` (or `"area"` if it fits one chunk), `flag: "alpine"`, `region: "other"`, `storyPlace: false`, `storyRecord: null`, and the dozen hand tables in `docs/new-world.md` (the step list).
- The frozen flat-trace fixtures (`test/fixtures/flat-trace.*.json`) are untouched: the slope is this world's own ground and does not change flat-ground physics. **If a slope needs a physics row it stops there** (see risks).

## 11. Slices (weights 1 to 4)

| Slice | What | Weight | Needs the owner |
|---|---|---|---|
| **1. Layout** | Area builder, heightfield, rails and hedges, chalets, huts, fountain, peaks, flag, loaders, manifest row, tables, `walks.alpine`, the editions line. A walk on a slope; no herd, no ride. Never-stuck flood, slope test, budget row, picture sheet from a real renderer. | **3** | **the `walks.alpine` save key** (merge waits) |
| **2. Life** | The herd (shared meshes, look tables), the bell sound module (lazy), the follow-the-bells verb for one animal, the arbiter prompt, both word sets, cheesemakers, flowers. The "does it feel new?" picture check, phone and desktop. | **4** | no |
| **3. Cable car** | The cabin via the ride kit's `createPathRider` (waits for the kit's first slice), pillion seat, the viewing hut, the top deck. | **2** | no |
| **4. Story** | The three bells in order, the fountain and village-bell beats, the ending, the walk simulation end to end, budgets re-measured, one iPad 7 run. | **2** | no |

Total about **11 weight (roughly 10 to 11 days)**. **Smallest honest first slice:** slice 1 plus a single bell with one cow (a 3-day cut): a village on a slope, one bell, one animal, no cable car. It proves the two new things (the slope and a sound-led verb) before any art is spent. A slice may merge only on green required checks; slice 1 carries a save-shape change and waits for the owner.

## 12. Risks and answers

1. **"Slope vs flat physics."** The walk's ground follows a heightfield already (the Reef, the Gorge); a 28-degree cap and a 65 % speed floor (as the Dune doc's sand rule) are the guards, tested by a sweep. If the slope needs a physics row, **stop**: that touches the frozen flat-trace fixtures.
2. **"Sound as the only guide."** Covered by the delayed shimmer and the fact that a bell is always ringing; a muted device gets the shimmer after 40 s. Still, "hearing" is a **real accessibility risk** and the owner should judge it from slice 2 pictures and a play.
3. **"It is the Farm again."** The animals and a cow's look are reused on purpose; the world is not a farm: slope, bells, a ride, a viewing reward. If the pass-first pictures feel flat, the cut is to drop the herd and keep a **walk and a view**.
4. **"The cable car is waiting on the ride kit."** Said plainly in section 6, with a fallback.
5. **"Peaks cost triangles."** About 2,500 est.; far cones can be cheaper than that; colour-only snow.
6. **"Privacy and security."** No player text, no network, no HTML interpolation, nothing stored beyond the walk count. Nothing touches Supabase.
7. **"Did you verify?"** Read: the Dune, Sunset Savanna and Summer Splash designs, the ride kit design, `farmmodels.js` exports, `areas.js` loaders, `regions.js`, `startup-kb.json`, the beauty-backlog tables, `record-page.mjs`. **Not verified:** the exact stage sizes, the `farmanimals.js` interface after the split branch, the shimmer's cost, the climbing rule at the deck, `.superpowers/PLATFORM.md`.

## 13. Verdict: **build with changes**

Build it as its own world, **late**, after the ride kit's first slice has merged. The place is charming and clearly different (green, warm, slope-led, sound-led), the herd is the farm's, the cable car is one ride-kit row, the cost is moderate (about 24,000 triangles, 0 start-up). The changes: (a) start with slice 1 plus one bell and one cow, and look at it before the cable car is built; (b) the verb must **pass a "does the bell lead me?" play**, with the muted-device shimmer, before slice 3; (c) cut to **walk and view** if the verb does not. Priority: **medium**, behind the planned Great Outdoors worlds; I would not build it before the Aurora and Dune answers are known.

## OWNER READ REQUIRED BEFORE ANY BUILD

Nothing here is built, applied or approved. These need the owner (CLAUDE.md, ask-first):

1. **The save key `walks.alpine`** (a new world is a save-shape change; slice 1 does not merge without his yes), and that no story record or collectable is planned.
2. **Whether to build at all, and where it sits** in the world ladder (after the ride kit's first slice).
3. **Hearing as the main guide:** is a sound-led verb with a delayed shimmer acceptable, or should there be a visible marker?
4. **People in the world:** two cheesemakers (the villagers' kit). Fine, or animals only like the Hill Path?
5. **The name and the region** ("Alpine Village" is a placeholder; region `other` proposed).
6. **The cable car's dependency:** wait for the ride kit, or ship the plain fallback first?
7. **The look of the pictures** (`plan.png`, `meadow.png`, `bells.png`, `cable.png`, `phone.png`): warm and green enough? These are flat sketches, not the engine.
