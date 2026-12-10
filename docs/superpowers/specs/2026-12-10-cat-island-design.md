# Cat Island: a small fishing island where the cats outnumber the people (design only, 2026-12-10)

Lane E7 (future world planning), job `world-plan-cat-island`. Docs only: nothing in `src/`, `features/`, `scripts/` or `test/` changes.
No earlier design covers it (`grep -ri "cat island\|aoshima" docs src` finds nothing, 2026-12-10). The place is our own invention, inspired by
small Japanese-style fishing islands in general: **no real island, village, shrine, person or brand is named**. Players: a girl of 11 and a
boy of 9; gentle, no fail screen, no way to be stuck.

Tags: **[E]** read in code or a doc this session (file named), **(est.)** my estimate, not measured, **[J]** my judgment.
Pictures (flat 2D paintings of composition and sizes, not the game's renderer or final art), gitignored, drawn by the throwaway page
`tools/verify/verify-cat-island-mockups.html` (`.gitignore` `verify-*.html`) with `scripts/record-page.mjs`:
`tools/verify/cat-island/harbour.png`, `catboat.png`, `plan.png`, `ferry.png`, `clock.png`.

## 0. Verdict: **build with changes**, after the ride kit lands

**Yes, because it is the one world where the cats are the crowd, and the crowd is the content.** Every other place is a stage with a few
cats on it; here the place is almost a pretext for the cats. Reasons, in one read:

1. **It is a different kind of thing to do.** Not carry, climb, ride or find, but *learn who sits where and when*, then bring the right small
   gift at the right hour. A child can say "Tama is on the boat in the morning and wants a fish head". That is a thing to do, a problem and
   a reason to come back (the game-not-toybox test, memory `feedback-game-not-toybox`).
2. **It is the only cheap way to put dozens of individual cats on screen**, because they are lying down. A lying cat is a few hundred
   triangles drawn by instancing (section 6), against 10,350 for a full cat [E: `test/catfaces`-style caps quoted in the realism plan].
3. **Almost all of it is kits that ship.** The ferry is the ride kit's closed two-stop path ride (like the Crystal boat); the place is a
   small harbour in the Docks' idiom; carrying a small thing is the Docks job D1's pattern (`src/jobs/places/docks.js:3`) [E].

**The changes** this verdict makes to the brief:

- **Cut: a cat that is hunted-for or hunts.** No fish are caught on screen. Nets are drying; villagers' fishing is off-screen. The only fish
  is a tin of cooked scraps on the ferry cook's hatch.
- **Cut: any shrine action.** The shrine is a quiet landmark on the hill, like the cairn in the Dune Oasis design
  (`2026-12-09-dune-oasis-design.md:90` [E]). Nothing is rung, clapped, offered or prayed at, and no gift item sits at it. The bell is a
  *toy* bell on a string from a basket at the foot of the path.
- **Cut: all 38 cats as named habits.** 12 cats have a habit and a gift; the other ~24 are "the crowd": they sit, blink, shuffle and watch,
  and need nothing. Twelve is what a child can learn; 38 would be a spreadsheet.
- **Cut: real clock hours.** The island day is a short in-walk cycle (section 4.3), so a child who plays at 4 pm still sees dawn.
- **Cut first if the budget bites: the second lap on the ferry and the "feeding time" scene** (section 5 slice 2).

**When to say no instead.** If the owner would rather not add a place whose heart is a clock the child must read, the cheaper option is a
"cat roost" corner added to the Docks (the Fjord Harbour doc's option B shape, `2026-12-09-fjord-harbour-design.md`): six habit cats on
the existing quay, same gift idea, no new world, no ferry. It would give the idea about a third of its value for about a fifth of the cost.
Effort for the island: **about 11 builder-days (est.), M**, in three slices (section 8). Nothing starts until the owner reads the block below.

## OWNER READ REQUIRED BEFORE ANY BUILD

`test/fixtures/ops/lanes.md:6` lists "new worlds or places" under "never start these (owner)" [E]. This design recommends one. Decisions
(one line each, my recommendation first):

1. **Build it at all?** Recommended: yes, build with changes, after the ride kit lands (PR #764's design is the one named; its module
   `src/world/ridekit.js` does not exist on `main` today [E, 2026-12-10]). Alternative: the Docks roost corner.
2. **The island day.** Recommended: a 10-minute in-walk day, dawn, noon, dusk, then dawn again. Alternative: real clock hours (cats
   missing for kids who play in the afternoon: rejected [J]).
3. **Twelve habit cats and a crowd of about 24.** Recommended as written. Alternative: 8 habits (cheaper to author, less to learn).
4. **Befriending is remembered.** Recommended: a small save step (section 7), **a proposal only, the owner's yes first**. Alternative: no
   save, friendship resets every walk (slices 1 and 2 need none; slice 3 works but feels thin).
5. **The hill-top building is a landmark and nothing else.** Recommended: a plain stone hut, the word "shrine" never shown, no
   interaction, no ritual, no sound but wind, and a native reader's look before any public build (as the Hill Path design asks). Confirm.
6. **The cats' names and the look.** The names in the pictures (Tama, Nori, Azuki, Kinako and so on) are placeholders of mine; they are
   short everyday words, not names of real cats. Confirm, or give your own.
7. **Behind `?catisland=1` until the kids have walked it**, like every new world.

Not asked: nothing here touches the live database or privacy wording.

## 1. What it is, in one paragraph

A tiny island, 90 x 80 m, always a gentle morning, noon or evening (the island day cycles). A little ferry from a mainland pier lands at a
wooden jetty on the south-east. A harbour basin on the west holds a dozen small boats; nets dry on frames along the quay; five wooden
houses and a lamp-lit lane climb a stepped hill to a small stone hut at the top (the quiet landmark; see section 5). Three or four villagers do their work (the ferry cook, a
net-mender, a woman who feeds the harbour cats at the hatch, a man who mends boats). Thirty-six cats live here, one to a boat, a net, a step, a
wall, a roof, a lamp. Each of twelve has a habit: where she sits at dawn, noon and dusk, and one small thing she would like. The child
learns the island by walking it and watching.

## 2. How it differs from the Docks and the Fjord Harbour (one paragraph)

The **Old Docks** are a night-lit industrial canal with 22 strays that *wander* as a scattering and a place job about a crane; its cats are
atmosphere and the place is the content. The **Fjord Harbour** design (`2026-12-09-fjord-harbour-design.md`) found that every noun of its pitch
(ferry, fish racks, village cat, lamps) already exists at the Docks or Lighthouse Point, and recommended no new world, only racks at the
Docks; its cat is one old cat by a rowboat. **Cat Island** differs in kind, not dressing: it is **daylit and small enough to learn**; its
cats are **placed, individual and fixed to a seat for each hour**, they never wander off as rivals or strays, and *they are the
content*, the place is the stage. The ferry is borrowed from the ride kit, not the Lighthouse's far decorative ferry
(`src/world/lighthousetide.js:8,50` [E]) and not the Docks' story punt. Nothing in the Fjord doc's "what is actually new" list (rowing
together, racks to fill, a Norway look) is repeated here.

Nearest in other ways, and why it is not a copy: the **Hill Path** design (`2026-12-09-hill-path-design.md`) is the other Japan-inspired
place and recommends "not yet, after a native reader checks"; its respect rules R1 to R6 bind this island too (section 5). Hill Path is
about *climbing a gate-lined route*; Cat Island's hill is only where the lane ends. The **Lantern Canals** are about lamps, the **Farm**
about working animals. None has more than a dozen animals or asks "who, where, when".

## 3. The place (picture: `plan.png`)

North up (-z), the Farm's convention (`src/world/farm.js:24` [E]). **Walkable box about 90 x 80 m (est.)**, smaller than the Farm's 88 x 94
(`FARM_BOUNDS`, `farm.js:64` [E]) and the Docks' 76 x 80 (docks.js header [E]), so the colony reads as dense.

| Thing | Where (x, z) | Notes |
|---|---|---|
| **Spawn and ferry landing** | (34, 30), south-east jetty | the arrival; the walk opens looking up the lane (cf. Farm `SPAWN`, `farm.js:60` [E]) |
| **Harbour basin** | x -40..-14, z 8..30 | shallow water, 12 boats; **swimmable**: a cat who slips in swims (`src/cat/swimpose.js` [E]) and climbs out at two sets of quay steps, never lost |
| **Quay** | x -14..10, z 8..30 | the feeding hatch, nets on frames, lamp posts |
| **Village** | five houses around (-4..14, -14..18) | wooden, grey-tile roofs; roofs are walkable by the Docks' roof-chain idiom (cats sit there too) |
| **Stepped lane** | (8, 8) up to (12, -26) | switchbacks with steps and low walls; cats on the steps |
| **Hill-top hut** | (12, -30) at the hill top | landmark only (the brief's "shrine"): a plain small stone hut and wall, seen from everywhere (the Dune Oasis cairn's role) |
| **Edges** | rocks and a low sea wall; the sea is the edge | never an invisible wall: the water is shallow-then-deep, and the cat is nudged back like every sea edge in the game |

**The eight spots shown on the plan**: 1 boat, 2 net, 3 step, 4 wall, 5 lamp, 6 cook hatch, 7 roof, 8 bell path. Four more habits (the washing
line, the well, the jetty post, the tea-house sill) are added in slice 3.

## 4. What the cat does there

### 4.1 The ferry (picture: `ferry.png`)

A closed two-stop **path ride** on the ride kit (`createPathRider` of `2026-12-09-ride-kit-design.md` section 3 [E]): board at the
mainland pier, a seat on the ferry, about 40 s across, hop off at the landing or stay for a second lap. The kit gives boarding, the seat
record, the camera, the second cat as pillion (`PILLION_RIDES`) and the clean-up at a walk's end. **No new boarding way.** If the kit has
not landed when slice 1 is built, the island is entered from the world map and the ferry ships in slice 2 (decision 1).
The ferry cook leans out of a hatch; a **tin of fish heads** (cooked scraps) sits on it. Taking one is the carry pattern of Docks job D1.

### 4.2 The gifts

Four small things, each from one place, each a carry item (one at a time; the source never runs out):

| Gift | Where from | Who wants it (examples) |
|---|---|---|
| a fish head | the ferry cook's tin | Tama (boat), Azuki (step) |
| a toy bell on a string | the basket at the foot of the hill path (the path passes the shrine; nothing at the shrine is used) | Nori (net), Kinako (wall) |
| a bit of soft rope | the net-mender's bench | the lamp cat, the roof cat |
| a warm folded cloth | the tea-house sill | the oldest cats |

Give the right thing at the right hour: she eats, bats, kneads or settles, her paws-and-heart cue plays, and the child gets a **page in
the island book** (a journal page per cat, in the journal's existing style). **A wrong gift or hour is never punished**: she sniffs and politely
declines; on the second try a hint bubble shows the hour icon and the gift (`catboat.png`). The tin and basket never empty. No timer fails.

### 4.3 The island day and the habits (picture: `clock.png`)

The island has its own short day: dawn (about 3 min), noon (3), dusk (3), one minute of blend between. Each of the twelve cats has three
seats, one per hour of day, and moves between them while the child is not looking at her (slow walk, then the pose; never a teleport on screen).
One of the three hours is the **gift hour**. The skill is *noticing*: Tama is on the boat at dawn (fish head), in its shade at noon, on the
pier post at dusk. The crowd cats do the same but ask for nothing, so the island is always lively and the twelve are found among them.

### 4.4 Feeding time, the crowd, and calm

At dawn the hatch woman puts out bowls and about six cats gather (`harbour.png`): the one time the island is *busy*. The other
hours are quiet: wind, water, a distant gull, a very soft bell. No fight, no chase, no rival. Cats lying down only blink, stretch, turn a
head toward the child, and flick a tail.

## 5. Care list (what this design promises)

- **No hunting and no harm to cats.** No fish is caught on screen; no cat hunts; nothing falls on a cat; nothing is thrown at one.
- **No real place or person** is named. Cat names are everyday words (placeholders, decision 6).
- **No religious ritual as play.** The brief calls it a shrine; **in the game it is a plain small stone hut with a wall at the lane's end,
  and the word "shrine" is never shown** (Hill Path rule R4, no shrine buildings or sacred objects, and its banned-word list, `hill-path-design.md`
  section 9 [E]). No ringing, clapping, offering, coin, charm or prayer; no gift is used at it; no sound or reward is tied to it. (The bell
  is a toy from a basket, on purpose.) A native reader looks at the finished pictures and words before any public build (its R9).
- **No fail state.** The ferry cannot be missed; gifts never run out; no cat leaves for good.
- **Cat names** are told apart like every named cat: a fixed id per cat (`ic-<name>`), unique, and the test in slice 2 checks no island
  name is a word of `CAT_WORDS` (the cat-code list rules out stray and family cat names, `src/catcodes.js:6-9` [E]), so a cat code
  never reads as an island cat.
- **Words** need both word sets (`src/clanwords.js`, `src/offclanwords.js`) like every place; no series word in the public bundle.

## 6. Cost table (cat count against the triangle caps)

Caps in play [E]: a full cat 10,350 triangles, a simple cat 5,500 (realism plan and `test/catfaces`); per-area rows in
`test/fixtures/area-budgets.json` (Farm 62,000 triangles / 280 meshes / 210 casters, Docks 90,000 / 600 / 500). The proposed Cat Island row is
the Farm's shape, **62,000 / 200 / 120 (proposed, to measure)**, because the island is smaller.

**An island cat is not the walk's cat.** Proposed: three `InstancedMesh` poses (loaf, sit, stretch) of about **650 triangles each (est.)**,
per-instance colour for the coat and a second colour for the stripes, drawn as one noCast bucket each (3 draws for any number of cats).
Only the cat the child is serving is a **simple cat** (5,500), swapped in for the length of the gift.
Rule from `docs/beauty-backlog.md:24`: instanced or merged, a stated draw cap, per-vertex colour over new meshes [E].

| Tier | Island cats drawn | At 650 each | Bare place (est. 32,000) + 1 simple cat (5,500) | Fits 62,000? |
|---|---|---|---|---|
| LOW | 14 | 9,100 | 46,600 | yes, 15k to spare |
| MID | 24 | 15,600 | 53,100 | yes, 9k to spare |
| HIGH | 36 | 23,400 | 60,900 | yes, 1k to spare |
| (38, all) | 38 | 24,700 | 62,200 | **no**: over by 200 |

So **36 cats at the top tier**, fewer on lower rungs; the cats beyond the tier's count are simply not placed (the crowd shrinks, the twelve
habit cats are always there). The "bare place" (houses 7k, boats and masts 7k, quay, steps and walls 6k, ground and sea 5k, nets and props
4k, trees 3k) is my estimate; it is the first thing slice 1 measures. Meshes about 150 and casters about 90 (est.); the cats add 3 draws.

**Start-up (the 720 kB ceiling).** The recorded start-up is 625.93 kB with 0.5 kB slack (`test/fixtures/startup-kb.json` [E]). **All the
island's code is lazy**: `src/world/catisland.js` is the area's own entry, reached through `AREA_LOADERS`
(`src/world/areas.js:85-91` [E]); stage B (the island cats and the ferry) is a `STAGED_AREAS` row in `scripts/buildjson.mjs` like Snowville's
and the Reef's [E]. Expected start-up growth: **0 kB** except the table lines (about 0.3 kB, est.: the loader line, the catalog row, the word
pair, the map node). This design PR adds none. Chunk sizes (est.): stage A 35 kB, stage B 20 kB, both far under the per-stage ceilings.

## 7. The save step (a proposal only: `docs/save-format.md`)

Slices 1 and 2 change nothing in the save. Slice 3 would need, **and the owner must say yes first** (CLAUDE.md, "ask the owner first"):

- `walks.catisland` in `defaultState().walks` (`src/progsanitize.js`; without it the walk count becomes `NaN`, `docs/new-world.md` [E]) and
  `'catisland'` in `STORY_PLACE_IDS` (`src/placestory/save.js`).
- One new top-level key, **`islandCats`**: an array of the ids of cats the child has befriended (at most 40 short ids, sanitized to the known
  list), plus the island book's pages derived from it (no second key).
- `SAVE_FORMAT` goes up by one **in the same PR** (the next number at the time; it is 12 today [E: `docs/save-format.md`]), with a new
  `test/fixtures/save-keys.json` entry that is the previous one byte for byte plus the new keys, and a `docs/save-format.md` log line.
- Not proposed: a wearable keepsake, a saved best time, anything per hour or per gift. Each would be its own yes.
- The frozen `test/fixtures/flat-trace.*.json` stay byte-identical: nothing here touches flat-ground physics.

## 8. Build order: three finishable slices, one job each, behind `?catisland=1`

Registration work every slice shares (`docs/new-world.md` [E]): the world row in `features/worlds.json`, `AREA_LOADERS` and
`AREA_ENTRY_MODULES` lines, a line in `features/editions.json`, the map node and gateway, the budget row, a switch file and `areaShown`
(`src/edition.js`). The generator the Tulip Polder doc mentions (`newworld.mjs`) is **not in the repository today** [E, 2026-12-10], so
slice 1 writes these by hand, with `test/worldmanifest.test.js` naming each missing line.

| Slice | What | Done when | Effort (est.) |
|---|---|---|---|
| **1 Layout** | island ground, basin, quay, five houses, steps, shrine landmark, nets, boats, lamps; spawn; map entry; ferry landing. The ferry ride on the ride kit if `ridekit.js` has landed, else the map is the way in | the place builds, a child walks every spot in about 3 min, no triangle row over; pictures from the real renderer | 4 days |
| **2 Life** | the island day; the instanced island cats (36 at HIGH, fewer below); seats per hour for the twelve; the crowd; feeding time; sound and music; the ferry if not yet in | cats move between seats without a teleport; the lifebudget row holds; LOW tier fine | 3.5 days |
| **3 Story** | the four gifts and the carry; twelve habits and answers; hints; the island book; two place jobs; the save step (owner's yes first) | the owner has the pictures; save-keys fixture is the previous entry plus the new keys | 3.5 days |

Each slice ends with the gates in CLAUDE.md. Slice 3's job ids go in `JOB_PLACES` (`src/jobs/jobflag.js`) as every place's do.

## 9. Attacks on this design, with answers

- **"A clock puzzle is for older kids; the boy is 9."** The hour icon is on the hint bubble, the island day is only 10 minutes, a wrong try
  costs nothing, and the crowd cats ask for nothing. The goal can be met by wandering and watching.
- **"36 cats is a lot of animation."** They lie still almost all the time: a blink, a tail flick, a head turn. Movement happens only at an
  hour change, and out of the child's view where the camera allows.
- **"Cats on boats means collision work."** The seats are fixed points on props (a deck, a frame top, a step), not physics; the child's cat
  never stands on them. Only the boats' and roofs' own walkable parts are collision.
- **"Another harbour."** The Docks are at night and industrial; this is a day-lit crowd. If the owner sees them as the same, the Docks roost
  is the fallback (section 0).
- **"The ferry will drift from the ride kit."** It is written only against `createPathRider`'s `def` (path, spec, drawing, words, hop-off
  spots); if the kit changes, only that `def` changes.

## 10. What this design does not do

No code, no test, no feature row, no save change, no real renderer work. The pictures are flat paintings of composition and size. It does
not name any real place, does not decide the music (slice 2), and does not touch the Fjord Harbour or Docks designs.
