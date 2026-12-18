# The Himalayan trail: a rope-bridge and yak world (design only, 2026-12-12)

Lane E7 (future world planning), job `world-plan-himalayan-trail`. Docs only: nothing in `src/`, `features/` or `test/` changes. Source idea: `docs/research/2026-12-08-world-landmarks-pack.md:104` (### 2.6 Himalayan trail; scores Distinct 3, Effort M about 12 days, Value 4; rank 6, "Medium-low", `:178`). Format: the Aurora Bay and Andean Terraces specs. Players: two children; gentle, no fail screen, no way to be stuck. Tags: **[E]** read in code or a doc this session (file named), **[J]** my judgment. Pictures: `docs/superpowers/specs/img/himalayan-trail/layout.png`, `view.png`, `job.png` (committed; the page that paints them is `tools/verify/himalayan-mockups/himalayan-mockups.html`). They are flat 2D paintings of composition and sizes, not the game's renderer or final art.

**Building waits.** `test/fixtures/ops/lanes.md:6` lists "new worlds or places (Great Outdoors)" under "never start these (owner)". This is a plan to be read, not a start. `lanes.md` has no weight numbers (it is six lines, no shares), so "weights" below are the doc's own: builder-days and the research's S/M/L bands (S up to 8 days, M 9 to 15, L more: `docs/research/2026-12-08-world-pack-ideas.md:61`).

**Line numbers.** The brief quoted `landmarks-pack.md:81`, `:134`, `:185`; the file has grown since (section 0 and 0b were added), so this doc cites the current lines: 2.6 at `:104-112`, the ranking at `:178`, section 5 (respect) at `:220-229`, the postcard facts at `:235`.

## 1. What is new, and the recommendation (read this first)

**Recommendation: DO NOT BUILD this as its own world now.** [J] The research already says why in one line (`landmarks-pack.md:108`): "nearest Snowville and the Gorge; **overlaps both**; no new verb". I checked that claim against the code and it holds. The design below is ready to pick up if the owner wants a mountain place anyway, but the honest order is: Great Wall and Andean Terraces first (both ranked High, `landmarks-pack.md:173-174`), and revisit this one only if the owner misses a **bridge and a yak**.

### What the Snowville and the Gorge already give

| | Snowville | The Gorge | **Himalayan trail** |
|---|---|---|---|
| Setting | a small cosy snow village, 80 x 72 m, always snowy, always bright **[E]** `src/world/snowville.js:2-8` | the clan's cliff canyon with caves, a stream, fights, a colony **[E]** `src/jobs/places/gorge.js:1-6`, `features/editions.json:27` | a dry, high mountain trail with a village at the top |
| A bridge | none | **a rope hanging bridge**, 20 m, planks on ropes, 1.2 m deck, rope walls both sides, sways as she walks **[E]** `src/world/gorgehighlands.js:15-22`, `:36`, `src/world/gorgebridge.js:13-19` | one rope bridge of the same kind (reused, shorter) |
| Cold air and flakes | falling flakes, pennant strings, a far ridge **[E]** `src/world/snowville.js:4`, `test/fixtures/area-budgets.json:170` | no | clear thin light; no flakes (snow only on far flat cards) |
| A creature to lead | Tilly, a story cat **[E]** `features/editions.json:19` | a lost young cat **[E]** `src/jobs/places/gorge.js:5` | a **yak calf** (a new animal rig) |
| Warm room | cottages, cocoa stall (`snowville.js:2-3`) | cave camp | a **tea house** (a single room, no new tech) |
| Clan and fighting | no | yes, canon territory | **none** (Gorge is not reused as a place, only its bridge recipe) |

### What is actually new

1. **The yak calf** and its rig: the one new asset (the research agrees, `landmarks-pack.md:109`). The job that uses it, `lead`, already exists (`src/jobs/kinds.js:88`, `src/jobs/movers.js:92`).
2. **A climb as the whole world**: a switchback trail that rises about 6 m in four legs to a village. Snowville is a flat square with one hill; the Gorge's way up is a scramble slot and a bridge (`gorgehighlands.js:9-16`). [J] This is a layout, not a verb.
3. **A different light**: clear thin air (deep blue sky top, long fog distance, hard sun) instead of Snowville's soft haze **[E]** `snowville.js:28-32` and the Andean spec's mist. [J] This is the most visible difference to a child and costs almost nothing.
4. **Nothing else.** No new movement, no new job kind, no new tech. The Gorge's bridge is reused as it is.

### Honest limit and the verdict

A child who has been to the Gorge will meet "a rope bridge that sways" again, and a child who has been to Snowville will meet "a cosy mountain village" again. The yak calf and the clear light are what she can call new. [J] That is about one idea (a calf to walk over a bridge), and a world of 12 days for one idea is too much beside an unbuilt list that has four High-ranked places. **Cheaper alternative if the owner likes the idea:** put the yak calf and a "walk the calf over the bridge" job into the Andean Terraces' herd work (the llama chain, Andean spec section 4), which needs the same long-legged rig family; it is about 3 days instead of 12 and shares the cultural review.

## 2. The layout: switchbacks, one rope bridge, no new movement

Size about 84 x 72 m, the size of its neighbours (Snowville 80 x 72, `snowville.js:2`). Picture: `docs/superpowers/specs/img/himalayan-trail/layout.png`.

**The rule is the Gorge's and the Treehouse's, copied.** Every walkable thing is a strip of `src/ground.js` at its own height; a rim of 0.3 m or more is a wall; no strip is steeper than 1 in 3 (`MAX_PATH_GRADE`, `src/ground.js:22`); so a cat on foot **cannot fall off anything** (the Gorge says it plainly: "there are no falls in the Gorge: every drop is a wall", `gorgehighlands.js:20-21`).

| Piece | Height | Notes |
|---|---|---|
| Spawn and gateway back to the map | 0 m | a flat shelf at the foot |
| Switchback leg 1, 2, 3 | 0 to 5 m | three legs of walked ground ramp, hairpins as wide flat landings (1.5 m or more), grade at most 1 in 3, **rim walls on the outer edge of every leg** [J] |
| West rim | 5 m | the bridge's start; a lookout bench with the view |
| **Rope bridge** | 5 to 6 m | about 14 m across (the Gorge's is 20 m), planks on ropes, deck 1.2 m wide, an unseen wall 0.4 m wide and 0.35 m up on each rope side, sag at most 0.7 m, nowhere steeper than 1 in 3 **[E]** `gorgehighlands.js:36` (`BRIDGE`), `:15-18` |
| East rim, the village | 6 m | the tea house, the yak shed and grazing pen, a drying line, firewood, a far lookout |

**The bridge is a walked deck, not a balance walk, and that is a decision.** [J] The yak calf has to follow her across (job 1), and `leadMover` moves a creature over ground (`src/jobs/movers.js:92`); a balance crossing is a rail in the air that only the cat is snapped onto (`src/traversal.js:7-10`). So the main bridge copies the Gorge's ground-strip deck, and the **sway** is only drawn, the floor stays put (`gorgebridge.js:13-19`, `SWAY` at `:19`). Reduced motion never sways.

**Where the existing leap and balance are used (no new movement)** [E]:

- **One balance crossing** (optional shortcut): a plank log, about 4 m, over a side stream near the third leg. It is a `plank` crossing of the Rooftops' traversal system (`src/traversal.js:36`, `CROSSING_MAX_LEN` 12 m at `:40`); she steps off it whenever she lets go of the stick, onto ground below (`traversal.js:7-10`: the ground under the rail stays what it is).
- **One leap**: a washed-out step on the third leg, a marked gap of about 2.4 m, which is between `GAP_MIN` 1.0 and `GAP_MAX` 3.5 m (`traversal.js:57-58`; no Long Leap needed) with a ground path around it for anyone who would rather not. The rule for a leap spot comes from `validateTraversal` (`traversal.js:277`).

Nothing here needs a new tuning table; this is the research's "bridge crossing (new tuning of existing leap and balance)" (`landmarks-pack.md:105`) read the cheapest way: **no new tuning at all**. If a builder finds the tuning wants changing, that is a movement change and it stops the slice (see section 9).

**Cliff drops.** The research lists "cliff drops" as a risk (`landmarks-pack.md:110`). Answer: every outer edge is a wall, the bridge has rope walls, the camera at zoom step 2 never looks straight down, and the gorge floor is a far painted card in fog, never reachable. A rim must be visible in every picture.

## 3. Thin-air light and colour (no sacred objects)

- **Light.** One light only (the walk's one real light). Sun colour a little cooler and harder than Snowville's, sky gradient from deep cobalt at the top to pale at the horizon, fog distance **long** (clear air) so far ridges stay sharp, ridges drawn as **flat cards in fog** (the same far-ridge card trick Snowville uses, `test/fixtures/area-budgets.json:170`). Numbers start from `P.SNOW_LOOK` (`snowville.js:28-32`) and are tuned from pictures, as the Treehouse's were. Picture: `view.png`.
- **Daylight all day.** No wall-clock events. The aurora spec found a child who plays at 4 pm misses a clock event (`docs/superpowers/specs/2026-12-08-aurora-bay-design.md:19`), and Snowville turns the hour into a night weight (`src/world/snowvilleweather.js:25`). This place holds "bright, clear" always. A walk-local **gust** (a slow swell now and then; the Snowville one is a pure function of walk time, `src/world/snowvillegust.js:6`, and reduced motion passes t = 0) leans the cloth and the tea-house smoke together.
- **Snow only far away.** Ridges are flat cards with a white cap; nothing near is snowy, so it does not read as Snowville.
- **Colour from the village, not from a ritual.** The palette is rust and dun rock, dark juniper green, a deep sky, and **plain coloured cloth**: laundry on a line, wool hanks drying, a tea-house awning, a child's bunting. The Snowville already draws "two strings of pennants" as secular decoration (`area-budgets.json:170`), so a coloured string is not itself a new idea; **what we avoid is the prayer flag**.

### The prayer-flag rule (research section 5)

The research says the Himalayan prayer flags are living religious practice: "depict them quietly and accurately, or skip them" (`landmarks-pack.md:224`), and "no music or prayer used as a game sound" (same line). Rules for this world:

1. **No prayer flags as a prop.** No five-colour strings in the traditional order, no printed symbols or script, no strings on a bridge, a peak or a "summit".
2. **No sacred objects anywhere**: no prayer wheels, no stacked-stone shrines, no stupas, no monastery, no mountain a child can climb as a goal (`landmarks-pack.md:224`: "places to admire, not playgrounds"). Far ridges are unnamed flat cards, never a job target.
3. **Plain unmarked cloth only**, in mixed colours with no fixed order, on the tea house and the drying line. It is bunting, and it has no print.
4. **No prayer, chant or bell used as a sound.** The sound set is wind, a stove, a yak's low call, bridge creak, footsteps.
5. **People.** The first slice has **no people** (animals only: the yak calf, its mother, the cub far off). A tea-house keeper is a possible later addition **only** with a cultural adviser, per `landmarks-pack.md:229` (consider animals as the cast).

## 4. The cast

- **Yak calf, the local lead** (research `landmarks-pack.md:106`). A small shaggy dark calf with a pale fringe. Placeholder name **Tufty** [J]: an English name, so no language is borrowed (research section 5 rule 1, `:222`, wants local names chosen with a native speaker; none is used here). Not in the cat name pool (`src/clanwords.js:228` uses names such as Barley, so avoided). The rig is a variant of the Farm animal rig (`src/farmanimals.js:1-15`, models in `src/farmmodels.js`), about 400 triangles [J]. The yak calf is the only creature that ever follows her. **Not verified:** how the farm rig scales to a long-haired animal; slice 2 measures it.
- **Its mother** grazes in the pen, a second, standing copy of the same rig (no follow).
- **The snow leopard cub** (`landmarks-pack.md:106`): **one flat cell** in the same pooled `Points` atlas the Snowville folk use ("NET ZERO triangles, meshes and casters", `src/world/snowvillefolk.js:1`), sitting on a far crag. It appears when she stands at the lookout bench and stays in view for a slow count, then is gone. **It never moves toward her, makes no sound, has no mother drawn, no growl, no chase, no shadow, nothing a child can fail at.** Reduced motion: it simply sits there. It is a "look for this" and a postcard note, never a job (a job would make it a goal to approach).
- **No enemies, no fights, no clan words** (anti-goals: `docs/research/2026-12-08-world-pack-ideas.md:52`).

## 5. Four things to do (the jobs)

The jobs file is `src/jobs/places/himalaya.js` with `himalayadata.js` and `himalayaacts.js`, like every other place (`src/jobs/places/gorge.js` and `gorgedata.js`, `gorgeacts.js` are the template).

1. **Lead the yak calf across** (kind `lead`, `src/jobs/kinds.js:88`). The calf stands at its shed on the east rim; the job begins when she has crossed to the west and calls (the mover's `call` mode); then it follows her back over the bridge and down the first leg to the lookout, where it stops to look at the view. Or the other way round; one direction is enough [J]. *No timer*, no fail path: `lead` has only `done` (`kinds.js:88`), and a child who wanders off finds the calf standing and calling. `leadMover` already keeps pace with her at any speed (`movers.js:27`). Picture: `job.png`.
2. **Carry tea up the trail** (kind `carry`, `kinds.js:71`). A flask (a plain vacuum flask or a pot, not named) waits at the shed at the foot of the trail; she carries it in her mouth up the three legs (the existing mouth-carry) over the bridge to the tea house stove. **It repeats "carry X to Y"** (docks, seaside, pines carries: the Andean spec names the same issue, `2026-12-09-andean-terraces-design.md:61`), but the climb and the bridge are the point, and it is cuttable (D3).
3. **The flag-string job: replace it** (the careful one, `landmarks-pack.md:107`). See the reasoned choice below.
4. **Hold the yak calf steady** (needs two, `calm` kind, `src/jobs/needstwo.js:15-22`). A gust makes the calf stop at the bridge's east end; two cats each stand on a mark (`TWO_RADIUS` 0.9 m, `needstwo.js:8`) for the hold, and the calf settles and goes on. **Off by default** (`?needstwo=1`, `src/jobs/needstwoflag.js`), a solo walk never meets it, and `TWO_GIVE_UP` (90 s, `needstwo.js:10`) lets the job go on by itself: nobody is stuck. One new row in `MOMENTS` (`needstwo.js:19`: `farm-kitten`, `docks-kitten`, `park-feathers` are the existing three).

### The flag-string job: a respectful replacement, and a reason to keep it

The research flags it (`landmarks-pack.md:107`, "careful: see section 5"). The job as written asks a child to **find and restring** prayer flags: that makes a religious object a toy to find, pick up and rehang, exactly the "game mechanic that treats the sacred ... as a toy" that `landmarks-pack.md:224` rules out. **Recommendation: replace it**, do not keep it.

- **Replacement: "The blown-away wool"** (kind `search`, `kinds.js:92`, three items). A gust has blown three dyed wool hanks off the village drying line and down the trail; she finds the three (red, gold, blue; plain, no print) and, back at the tea house, the line has its colour again. Same job shape (find three, bring colour back), no sacred object, and the gust is the one from section 3. The three hanks give the colour the owner liked in the original idea (the brief's "prayer-flag colour") without the flag.
- **Reason someone might keep the original:** it is the best-known sight of the region and a child may look for it. Answer: a postcard can name the practice (flagged, section 7) and a **later**, adviser-checked card could show a flag from far away, never as a thing to touch. Keeping the job needs the owner's decision and an adviser (`landmarks-pack.md:230`, item 9, lists "whether sacred-site depictions are acceptable" as an owner decision).

## 6. The arc hook

**The story in one line** [J]: the yak calf has stopped at the bridge, afraid of the sway; the cat crosses first, and the calf follows, and at the tea house it is warm. The arc is the child's own walk with a small beat at each end: no fail, no ordering, no toast.

**Told in the walk, not saved.** The first walk plays the calf's low call from the east rim (a quiet cue; the story host's way, `docs/story-host.md`). Crossing makes the calf come. It resets next walk, the aurora spec's cheapest honest version (`aurora-bay-design.md:79`). A story that must not be finished: the child can ignore it and still have a nice walk. No save key (section 9). A **stage**, not a chapter: a second day's arc is only worth designing if the world is built.

## 7. The `?himalaya=1` switch, the editions line, the manifest

**Switch:** `src/himalayaflag.js`, the same shape as `src/jungleflag.js` (`jungleOn()`, a forced value for tests, `?jungle=` read from the address, off in node tests unless forced; `src/jungleflag.js:1-17`): **default OFF**, `?himalaya=1` turns it on, a developer shortcut starts a solo walk; the release pass would flip it to "on, `?himalaya=0` turns it off" only after the owner has seen pictures. The switch also gates the map circle (`src/edition.js areaShown`) and the gateway (`docs/new-world.md:112`: roads and signposts are "what this test does not check").

**Editions line** (`features/editions.json`; a new place needs its line or `test/editions.test.js` fails). Match `features/editions.json:13` (treehouse) and `:19` (snowville):

```json
{"id":"place-himalaya","kind":"place","desc":"Himalayan trail (yak calf, rope bridge, tea house, the blown-away wool)","area":"himalaya","switches":["?himalaya"],"default":"off until the owner has seen the pictures; then on; ?himalaya=0 turns it off","status":{"web":"on","ios":"on","android":"on","board":"on","family":"on","swift":"missing"},"note":"swift: not started (a Swift edition would need the yak rig and the trail strips)"}
```

**Manifest and hand tables.** A world needs one row in `features/worlds.json` (`docs/new-world.md:3-4`; the Treehouse row is at `features/worlds.json:551`), `budget: "staged"`, `flag: "himalaya"`, region `other` (`src/regions.js:29`, which holds moon, reef, crystal, snowville, jungle) or `wild` if the owner wants it beside the Gorge (`regions.js:28`; but `wild` is "the five clan lands only", `docs/new-world.md:83`, so **`other`**). Plus the hand tables of `docs/new-world.md` (`:90-100`) (`AREA_LOADERS` and `AREA_ENTRY_MODULES` in `src/world/areas.js:9-14`, `CATALOG.areas`, the map `LAYOUT`, `ICON`, `JOB_PLACES`, `PLACE_LOADERS`, `STAGED_AREAS` in `scripts/buildjson.mjs`, `public/places/himalaya.jpg`).

**The name.** The place is made up and named in English on the map (for example "High Trail" [J]); real names appear only on the postcard (`landmarks-pack.md:225`, rule 4).

**Postcard** (real facts, every one **flagged: check against a reliable source before it goes on any card**; all from general knowledge, as the research's own lines `landmarks-pack.md:112` and `:235`):

- "The world's highest mountains stand in this range." (the range, never a named peak)
- "**The Sherpa are a people** who live in the high mountains of Nepal and nearby; they have their own language and culture. The word is also used for mountain guides and porters, but a Sherpa is a person from that people, not a job title." Say it that way round (`landmarks-pack.md:112`, "also an ethnic group: say it correctly"; `:226`, rule 5). **Check against a reliable source, and have a Sherpa or a subject expert read the card** (`landmarks-pack.md:226`).
- "A yak is a shaggy mountain animal that carries loads where the air is thin; high villages keep yaks." Check.
- "Strings of coloured cloth hang on high passes and bridges in many places in the region" (**only if the owner wants this line and an adviser agrees**; default: leave it off the card).
- **No real monument or peak copied by name as a climbable thing**: no named summit, no base camp, no monastery, no real bridge or village layout. The ridges are unnamed flat cards. Image rights and heritage rules are a lawyer's check (`landmarks-pack.md:6-7`).

## 8. Size, triangles and the iPad 7

The iPad 7 is graphics-bound (`docs/VISUAL-PASS.md:896`, the weakest target; how it is measured, `:1073`). The research's cap is a lazy chunk of 110 kB gz or less per place and a triangle row per place (`landmarks-pack.md:38`).

**Neighbours' rows** **[E]** `test/fixtures/area-budgets.json`: Snowville ceiling 47,400 triangles (`:169`), Gorge ceiling 70,800 (`:85`), Treehouse and Jungle as quoted in the Andean spec. A first slice here is **plan about 22,000 triangles built, ceiling +12 % about 24,600** [J], at most 7 meshes and 3 casters; the Gorge's bridge alone is under 1,000 triangles in one merged mesh (`gorgebridge.js:5-8`). Fewer plants than the Andean world (dry ground), so lower.

| Thing | Cost (planned) | How |
|---|---|---|
| Ground: three legs, rim, village shelf | 0 for the surface (vertex colour), about 5,000 for retaining walls and rim rock | ground strips (`ground.js`) plus merged paint-bucket walls |
| Rope bridge | under 1,000 | the Gorge's recipe, a shorter span (`gorgebridge.js`) |
| Tea house, yak shed, pen fence, drying line, firewood, bench | about 7,000 | merged by material |
| Rocks, juniper shrubs, dry grass tufts | about 6,000 | instanced, hidden on LOW and LITE as the Treehouse's tufts are |
| Far ridges, sky | about 600 | flat cards in fog |
| Yak calf and mother | about 800 live | the farm rig, about 400 each |
| Snow leopard cub, cloth, gust, smoke | **0 triangles, 0 meshes** | atlas `Points` cells, like `snowvillefolk.js:1` |
| **Total** | **about 20,000 to 22,000** | |

**Chunks (all lazy, none at start-up):** a `staged` world, landing `himalaya.js` plus stages `b` (life) and `story`; ceiling rows copy the shape of `{ id: 'snowville', stageCeiling: 65, totalCeiling: 150 }` (`scripts/buildjson.mjs:151`). Estimate **about 50 to 65 kB gz** in total [J]. **Start-up growth: 0 to 0.2 kB** (the registry line in `src/world/areas.js` and the flag file are the only start-up parts); the job limit is 0.5 kB and the 720 kB ceiling (`CLAUDE.md`) is untouched. `test/fixtures/startup-kb.json:2` is 615.17 kB today with 0.5 slack. Measure it in each slice.

## 9. Save: none expected, stated plainly, with the one catch

**No new save *data*.** The arc is walk-scoped (section 6), job progress uses the existing job save (`src/jobs/jobsave.js`), there is no find or collectable. The flat-trace fixtures (`test/fixtures/flat-trace.*.json`) stay byte-identical. **Save: none expected.**

**The catch I found (different from the Andean world).** `docs/new-world.md:49-54` lists the reserved ids that can go on the map without a format step, and **`himalaya` is not on that list** (`src/reservedplaces.js:5-7`: terraces, hillpath, greatwall, fjord and others are; nothing for this place). The same document says "An id that is **not** on the list is a save-format step of its own" (`docs/new-world.md:61`), and `docs/save-format.md:10` says a new area id is a save **growth** (`SAVE_FORMAT` is 14 today, `src/saveformat.js`). So:

- **H-A (recommended): developer-only first.** `?himalaya=1` only, no catalog row, no gate, no map circle: exactly the Moon's first milestone (`src/world/areas.js:71`), with a reason in `test/worldmanifest.test.js`'s `KNOWN_GAPS` (`docs/new-world.md:104`). **Zero save change** for all three slices.
- **H-B: a catalog row at release.** Either a save-format step (and the owner's say-so first, `CLAUDE.md`, "Ask the owner first ... saved-game format"), or reuse of a reserved id. Reusing an unrelated reserved id would be a hack; do not. A separate pull request, after the owner has seen pictures.

## 10. Test plan: a walk that cannot fall off the bridge

The pattern exists **[E]**: `test/gorgebridge.test.js:44` ("cannot be fallen off: the rope sides are a wall the whole way across") and `:25` (walked both ways in `canStep` steps), and the Treehouse's `walkFlood` (`src/world/treehouseplan.js:226`, used at `test/treehouse.test.js:284`).

1. **Bridge walk simulation** (`test/himalayabridge.test.js`, pure, no `Math.random`): sweep every plank cell and every one of 16 headings, with a thumb-stick step of up to the stride length; for every step that would leave the deck sideways, `canStep` is **false** (rope wall 0.35 m up), and **no sequence of steps** (a seeded fuzz of 10,000 steps from every start) ever reaches a cell off the deck. Both ends are reachable from the spawn **on foot**, and every deck cell has a path back.
2. **Walk flood**: from the spawn, the tea house door, the shed, the lookout, the washed-out step's near side, the two marks and the three wool spots are all in the flooded set, on foot; every flooded cell can walk back (no one-way pocket). The leap is optional: the ground path around the gap is also flooded.
3. **No edge trap**: for every flooded cell within 0.5 m of a leg's outer edge, moving outward is blocked and inward is free; no one-cell pockets.
4. **Grades**: every leg and the bridge at most 1 in 3 (`MAX_PATH_GRADE`).
5. **Leap and balance**: `validateTraversal` passes for the one gap and the one plank (`traversal.js:277`); no new movement, so no tuning table changes (`git diff` on `src/traversal*.js` is empty in every slice).
6. **Yak chain**: the calf follows over the bridge and never strands on a leg; a lead that waits (`mode: 'wait'`) stays waiting; blocked by a wall, it never loops. Pure in `movers.js` terms.
7. **Cub**: appears only at the lookout, stays at its crag position (never closer than a fixed minimum distance, tested), no sound, never a job target; reduced motion shows it still.
8. **Jobs**: a recipe test like `test/jobsjungle.test.js`; the wool job finishes with all three; the needs-two moment gives up after `TWO_GIVE_UP`.
9. **Respect lint**: a test that fails on the words "prayer", "flag" in a cloth's text and on any flag-order table in the files (words and props), as the places' word lints do.
10. **Contracts**: area registry (`test/areas.test.js`), world manifest (`test/worldmanifest.test.js`), editions (`test/editions.test.js`), budgets (`npm run build`, `npm run headroom`). Later beauty passes add rows to `himalaya.contract.test.js`, not a new file (`CLAUDE.md`).
11. **Pictures** (the owner reviews): a `tools/verify/` page, shots at the zoom steps and at 390 x 844; a leg edge, the bridge and the lookout must each show a wall or rope, never a cliff.

## 11. Three-slice build plan (if the owner says build)

Each slice is one pull request, behind `?himalaya=1` (default off), ending with a picture sheet. Weights are the doc's own (see the top).

| Slice | What | Weight |
|---|---|---|
| **1. Layout** | The pure plan file (`himalayaplan.js`: bounds, legs, bridge, colliders, the one gap and plank), ground strips, landing build, the clear light and far ridges, flag, editions line, registry line (H-A: no catalog row), the walk tests (1 to 5), the picture sheet. **No yak yet.** | **S-M, about 4 days** |
| **2. Life** | The yak calf and mother, the lead chain test (6), the cub cell, the gust and cloth, the jobs `lead`, `carry` and the wool search, words, the budget row measured and set (never raised). | **M, about 4 days** |
| **3. Story** | The calf's low call and the crossing beat, the needs-two row, the postcard (flagged), the gateway and map card (H-B waits for the owner), the release flip. | **S, about 2 days** |

Total **about 10 days**, a little under the research's 12 (`landmarks-pack.md:110`) because the bridge and the leap are reused whole. All three are small enough for a Sonnet builder [J].

## 12. Attacks and answers

1. **"It is the Gorge with a yak."** [J] Mostly true; that is why the recommendation is do not build. The honest new parts are the yak calf, the clear light and the climb.
2. **"It is Snowville with rocks."** [J] The look differs (dry, clear, hard light, no flakes), but a child sees a cosy mountain village twice. Medium risk.
3. **"A cliff drop is scary."** [E] `gorgehighlands.js:20-21`: every drop is a wall; the camera never looks straight down.
4. **"Prayer flags are the point of the Himalaya."** Section 3: not as props; plain cloth only; the job is replaced, with the reason given. This is the choice the owner is likeliest to change.
5. **"Sherpa is a job."** Section 7: a people first, flagged for a reliable source.
6. **"A cub is a danger."** Section 4: one flat cell, far away, silent, never a job, never nearer.
7. **"It needs a save change after all."** [E] Section 9: not for a developer-only first slice; a catalog row would, because `himalaya` is not a reserved id.
8. **"The leap and the balance need new tuning."** [E] They do not; if they did, it stops the slice (section 2).
9. **"A yak rig costs triangles on the iPad 7."** [J] About 800 for two; if over, the mother becomes a far atlas cell.
10. **"Fun on the fifth visit?"** [J] Weak: one calf, one bridge, one trail. This is the main reason for the recommendation.
11. **"Did you verify the claims?"** Read this session: the research file sections 1, 2.6, 3, 5, 6, `docs/new-world.md`, the Andean and Aurora specs, the Gorge bridge files, the Snowville header, `traversal.js` headers and limits, `kinds.js`, `needstwo.js`, `movers.js`, `reservedplaces.js`, the budgets file. **Not verified:** the farm rig's fit for a yak; stage sizes (slice 2 measures); every real-world fact (all flagged); cultural wording, which needs an adviser.

## 13. Decisions for the owner (the three likeliest to change are first)

- **D1.** *Build or not.* **Recommendation: not now** (overlap, no new verb, lowest-ranked of the middle group). The cheap alternative: the yak calf as one more animal in the Andean world's herd work.
- **D2.** *The flag-string job: replace (recommended, "The blown-away wool") or keep with an adviser.*
- **D3.** *Keep the tea carry or cut it* (a repeat; default keep).
- **D4.** *Developer-only first (H-A, recommended) or a catalog row at once (a save-format step, H-B).*
- **D5.** *People or animals only.* Default: animals only until an adviser reads the cast.
- **D6.** The calf's name (Tufty proposed; an English placeholder).
