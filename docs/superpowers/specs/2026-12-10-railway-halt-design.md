# The Railway Halt (in the game: Hazel Halt): design and a "build it or not" verdict (design only, 2026-12-10)

Lane E7 (future world planning), job `world-plan-railway-halt`. Docs and a throwaway mock-up page only: nothing in `src/`, `features/` or `test/` changes. Source: the owner's brief of 2026-12-10 (a small countryside railway halt: one platform, a signal box, a level crossing, a stopped little train the cat can ride one stop, a stationmaster, luggage and a timetable board; signature verb: a train arrives on the timetable and the cat boards it). Players: two children, a young reader and a younger one; gentle, no fail screen, no way to be stuck. Tags: **[E]** read in code or a doc this session (file named), **[J]** my judgment, **(est.)** an estimate with no measurement behind it. Pictures: `tools/verify/railway-halt/{plan,platform,board,crossing,phone}.png` (gitignored by `.gitignore:76`), copied to `docs/superpowers/specs/img/railway-halt-{plan,platform,board,crossing,phone}.png`; the page is `tools/verify/railway-halt/halt-mockups.html`, drawn with `scripts/record-page.mjs`. They are flat paintings of composition and sizes, **not** the game's renderer or final art.

## Status (checked 2026-12-18, docs only; nothing was built or changed in `src/`)

Tags: **checked** = read or run on `origin/main` (`9b9e3097b`) today; **not checked** = not verified today.

**Gate (ride kit K1): half open.**
- `src/world/ridekit.js` now exists (242 lines, exports `createRideCamera` `:24` and `createPathRider` `:81`) with its own test `test/ridekit.test.js` (94 lines). It landed with PR #1170 (Venice, "the gondola ride", merged 2026-12-11, commit `3da1d0e6b`), not as a ride-kit PR of its own. The design PR #764 is merged. **checked**
- But K1's row (`2026-12-09-ride-kit-design.md:155`) also says "the snow sled moved onto it". That has **not** happened: `src/world/snowvillesledlive.js` does not import the kit (it keeps its own `SEAT_FRAME`, `:25`), and the only importer of `ridekit.js` in `src` is `src/world/venicegondola.js:10`. K2 (moon sled) and K3 (skis) are not done either. **checked**
- So the first slice is built in the sense this spec needs ("a kit exists that a new ride can use"), but not in the sense the kit design called K1. Nothing in the kit takes a timetable drive (no `timetable` or `drive` in `ridekit.js`). **checked**
- Slices 1 and 2 of the Halt (layout, life) never needed the kit. Only slice 3 (the ride) does. **checked** (spec section 11)

**Is the Halt still one of two train worlds with Tinytown?** Yes, on paper only. Neither is built: no `halt` or `tinytown` file in `src/world`, no line in `features/editions.json`, no `?halt` in `src`. Tinytown's design (`2026-12-08-tinytown-design.md`) and this one are both still designs. **checked** The world-build ladder lists both (`2026-12-09-world-build-ladder-design.md:73` Halt, `:83` Tinytown). `~/tripq/lanes.md` names only Tinytown (line 79, "[R&D] More world designs: Tinytown") and never the Halt. **checked** The Alpine Village (the cable-car "alike" worry in section 0) is also only a design (`2026-12-10-alpine-village-design.md`). **checked** Meanwhile the owner's pipeline went on to other worlds (Hollow and Lakefen exist in `src/world`). **checked**

**Recommendation: build the Halt's slice 1 only when the owner starts a train world; do not wait for K2 or K3.** In order:
1. Keep Tinytown as the train world the backlog already names. The Halt's own case (section 0: replay lowest, my guess Distinct 3, Value 3, not on the research ranking) has not improved, and nothing has asked for it. **judgment**
2. If the owner does want it, slices 1 and 2 (about 6 days) are free to start now, behind `?halt=1`. Slice 3 can use `createPathRider` as the Venice gondola does, but the kit has no timetable drive yet, so slice 3 adds it (section 4's `drive: 'input' | 'timetable'`) or the Halt stays a "look, the train comes" station (the spec's smaller cut). **judgment**
3. Next owner step: answer D1 (build it, or keep Tinytown as the only train world) and say whether new worlds are open at all; new worlds are "never start these (owner)" in the lane list. No job should start before that. **not checked** (I did not re-read the ops lane list today; the spec cites it second-hand)

**Facts the spec cites that changed on `main`:**

| The spec says | Today | |
|---|---|---|
| ride kit not built, "seventh copy of the glue" (section 0) | kit exists; sled not moved; the gondola uses it | checked |
| `pathride.js:13-14,157` stops have a `dwell` | the `dwell` comment is still `:13-14`; `:157` is now the `stepPath` signature (the spec's section 0 says `:146`). Stop dwell handling sits just above it (`:144-148`) | checked |
| `area-budgets.json:40,117`: Secret Garden 12,118 triangles, Greenhouse 57,796 | garden row still `:40` (note `:44` says 12,118, ceiling 16,000); the Greenhouse row moved to `:124` (note `:128`); its ceiling is 64,730 triangles, and 57,796 is the built figure inside the note | checked |
| `SAVE_FORMAT` is 12 (`src/saveformat.js:10`) | 17, same line | checked |
| `buildjson.mjs:54` area ceiling | `AREA_GZIP_CEILING_KB = 110` at `:54` | checked |
| `regions.js:24-30` region lists | same lines; `venice` is now in `other`, `halt` is in no region | checked |
| the Halt in the ladder, row 36, region `suburban` | unchanged | checked |
| `seatpillion.js:8`, `snowvillesledlive.js:25`, `moor.js:186`, `clockhands.js`, the build-box `lanes.md` | `snowvillesledlive.js:25` still holds `SEAT_FRAME`; `src/seatpillion.js` is not at that path; the others were not re-read | partly checked |
| `world-plan-canal-lock` has no design | Venice has since been built (a canal city); the branch was not re-checked | not checked |

Nothing here changes the design itself, its estimates, or the questions in section 13.

## 0. Should we build it? Verdict: **build with changes** (small, late, behind the ride kit)

**Yes, as a small world after the ride kit's first slice has merged, behind `?halt=1`, with three changes to the brief:**

1. **The train is a timetabled shuttle, not a pathride you steer.** The brief's verb ("a train arrives on the timetable and the cat boards it") means the train's position is a pure function of the shared walk clock, so it is *the same train for a co-op partner* and always arrives. `src/world/pathride.js` is an input-driven stepper (`stepPath`, `:146`) **[E]**, so the Halt reuses its path maths (`posAt`, `pathLength`, `hopOffSpot`) and not its stepper (section 4).
2. **Nothing is a puzzle.** No lever sets a route, no signal must be cleared. The signal box is a place to climb to and a bell to ring; the luggage is a carry job that can never time out (section 6).
3. **Words go "friendly".** "Halt", "signal box" and "level crossing" are British railway words. In the game's own text the place is "Hazel Halt" and "the little station"; section 8.

**Why build it.**

1. **It is the only world whose verb is *waiting for something that comes*.** Every other place asks the cat to chase, carry, climb or herd. This one asks her to sit on a platform and look at a board. Anticipation, a whistle in the distance and a door that opens for her are cheap, warm and new **[J]**.
2. **It is cheap.** An 80 x 48 m box, about 60 meshes and 20,000 triangles (est.), no new verb, no weather, one ride row (section 3).
3. **It is the plainest test of the ride kit.** A closed train that shuttles and dwells is the case `SPECS` was designed for: its `stops` have a `dwell` already (`pathride.js:13-14,157`) **[E]**.

**The case against, honestly.** (a) The ride is short: one stop, about 25 s. A child may ride it three times and be done; replay is the lowest of any world **[J]**. It must be a place to *be*, not a ride to *score*. (b) The Alpine Village's cable car (branch `origin/world-plan-alpine-village`, `docs/superpowers/specs/2026-12-10-alpine-village-design.md` section 6) is also a closed, safe, one-run ride built from one ride-kit row; two such worlds will feel alike unless the Halt leans on *the waiting* and *the people*, not the ride. (c) It is not on the research ranking (`docs/research/2026-12-08-world-pack-ideas.md`), so nobody has scored Distinct or Value; my guess is Distinct 3, Value 3 **[J]**. If the owner wants only the best few worlds, drop this one and keep Tinytown (below) as the train world.

**Do not build** if the ride kit's first slice (K1) has not merged and a dedicated train copy would be the only way: that is a seventh copy of the glue (`2026-12-09-ride-kit-design.md` section 1: "Six path rides each carry their own copy") **[E]**. Wait for it.

## 1. How it differs from Tinytown (the only near neighbour)

I grepped `src`, `docs`, `features` for "railway", "signal box", "station", "stationmaster", "timetable" on 2026-12-10: the only hits are `docs/superpowers/specs/2026-12-08-tinytown-design.md` and the research note's idea 6 behind it **[E]**. Nothing is built.

| | Tinytown (toy train **table**) | Railway Halt |
|---|---|---|
| Scale | the cat is toy-sized on a baize table; ceiling for a sky | real scale, a countryside afternoon |
| Line | a closed loop of 121 m with 4 stations, points and two tunnels | one straight track, two platforms, a shuttle of about 60 m |
| Control | the child **chooses** the station, sets the points lever, has a STOP button | none: the train comes **on the timetable**; she boards or waits |
| Puzzle | lever and delivery planning, passengers' tickets | none; waiting is the verb |
| Size | 64 x 44 m, about 8,000 triangles of track alone | 80 x 48 m, about 20,000 in all |
| Mood | a toy shop window | a quiet, real, small place; sheep, a pond, a pace of its own |

They can both exist; they share the train and nothing else. Tinytown's `train` row (`vMax 3.2`) would be a different drive from the Halt's (timetable). If both are ever built, the ride kit should take a `drive: 'input' | 'timetable'` choice in its def **[J]** (section 4).

## 2. Layout (picture: `plan.png`)

East is +x, south is +z, metres, centre (0, 0). Positions are proposals **[J]**; slice 1 writes them as a pure `haltplan.js` as every world's plan file does.

| # | Thing | Where and what |
|---|---|---|
| 1 | **Spawn and platform** | (-2, -2). One platform, 30 x 3 m, deck 0.4 m (one step up, as the Tinytown station and the Temple Garden's veranda), with a timber shelter and a bench |
| 2 | **The line** | one straight track along z = +2.4, x -40 to +40, with a buffer stop at each end. Fenced on both sides except at the platforms and the crossing. About 80 m, the train uses about 60 m of it |
| 3 | **Stationmaster's office and luggage** | north of the platform, (-14, -9): a small brick-and-timber office, a trolley and a stack of cases (the carry job, section 6) |
| 4 | **Signal box** | (6, -8): a red-brick box 6 x 4 m on a brick base, **steps up** to a veranda at 1.8 m she can reach; its window looks down the line (a lookout, the photo spot). A closed shell inside |
| 5 | **Timetable board** | (16, -5), beside the platform's east end: a signboard with three rows of clock faces and pictures (picture `board.png`) |
| 6 | **Level crossing** | (23, 2.4): a gravel lane (north-east to south-west) crosses the line; two barriers (one each side) dip while the bell rings; a signal lamp each side. The lane is the way to the pond and the meadow |
| 7 | **Far End** | (32, -1): a tiny platform 10 x 2.5 m and a bench, a pond beyond it (a shallow pond, no swimming: `jungle.js:3` rule **[E]** as in the Temple Garden doc) and a footpath that runs back to the Halt along the north fence, so the ride is **never** the only way |
| 8 | **Meadow** | south: a sheep meadow behind a fence (look only; the Farm's animals, `src/farmlife.js`, are the pattern **[E]**), an oak, a bench |

The footprint is one world, ordinary `area` budget class. It is smaller than Hollow (60 x 60 m, `2026-12-09-world-build-ladder-design.md` section 2) in triangles, bigger in length. The walkable edge is a hedge-and-fence line with painted countryside beyond (the Moor's horizon pattern, `src/world/moor.js:186`, as the Temple Garden doc cites **[E]**).

**Never stuck, never hurt.** The line is fenced except where a platform or the crossing is; the crossing's barriers are *visual*, the cat is never a hazard: **the train never starts moving while the cat is within 2 m of its path ahead** (the stationmaster's whistle sounds, the train waits, up to 10 s, then the barrier-side "step back" nudge moves her to the nearest platform spot) **[J]**. A pure function tests this (section 9).

## 3. Size and draw budget (est., all to be measured in slice 1)

**Target: about 60 meshes, 12 casters, 20,000 triangles (est.)**, then the row in `test/fixtures/area-budgets.json` set at measured +12% after slice 1, as the Greenhouse's and Snowville's were (the Temple Garden doc, section 2) **[E]**. A rough split (est.): ground and fences 2,600; track (one instanced sleeper mesh, two rails) 1,800; platform, shelter, bench 2,000; stationmaster's office 1,200; signal box and steps 1,800; board and signs 900; crossing, barriers, lamps 1,300; Far End platform and pond 1,700; train (small steam engine, two coaches, one luggage van) 3,600; trees and hedges 2,200; luggage, trolley, cases 700; sheep, meadow, props 600. For scale: the Secret Garden is 12,118 triangles and the Greenhouse 57,796 (`area-budgets.json:40,117`, as the Temple Garden doc cites them) **[E]**.

**Download:** ordinary `area` class under `AREA_GZIP_CEILING_KB = 110` (`scripts/buildjson.mjs:54`) **[E]**; my guess 30 to 45 kB gz (est.), no staging unless the first measure is over 90 kB (`STAGED_AREAS`, `buildjson.mjs:118`). **Start-up growth: 0**: the world loads lazily and the only start-up touches are the registry lines the generator writes (`scripts/newworld.mjs`, `docs/new-world.md`) **[E]**; the 720 kB ceiling and the 0.5 kB slack are not touched. iPad 7 is graphics-bound (Tinytown doc, section 3): no fog, no transparency; steam is a pooled sprite, off on the bare rung.

## 4. The ride (picture: `platform.png`, `phone.png`)

**The train.** A small green-or-blue steam engine, two yellow coaches and a luggage van (about 14 m). It is a *toy-sized real train*: slow, rounded, painted, never loud. Doors are open boxes of wood with a bench; the cat sees the seat from the platform.

**The timetable is one pure function.** `halttimetable.js` (no THREE, no clock, no random number, like `pathride.js`'s header says of itself **[E]**):

```
trainAt(t) -> { s, v, phase, nextArrivalIn }       // t = the walk's shared seconds, any number >= 0
period P = 120 s (est.):  0..30  dwell at the Halt, doors open
                          30..55 run out to Far End (about 60 m at 2.4 m/s)
                          55..75 dwell at Far End, doors open
                          75..100 run back, 100..120 sit empty at the Halt buffer, doors shut, then P
```

It is a function of the shared clock and nothing else, so a co-op partner sees the same train (the Fairground rides' rule; `src/fairsim.js` keeps "the train's own clock" **[E]**, the Tinytown doc relies on the same). A tab that sleeps and returns simply finds the train where `t` says. **A child never waits more than 90 s (est.) for the doors to open**; the board says so with a lit "soon" card, never a countdown number (picture `board.png`).

**Reuse and not.** From `src/world/pathride.js` **[E]**: `posAt` (where is distance `s` on the polyline), `pathLength`, `withStops` (`:157`, so the line is named: Halt, Far End), `hopOffSpot` (`:160`, the nearest of the precomputed free spots). *Not* `stepPath`/`createPathRide`: those integrate speed from a stick input with `accel`, `ease` and `dwell` timers, and a timetable must be exact. So **no new `SPECS` row**; the world has its own `drive` (the one function above). From the ride kit (design `2026-12-09-ride-kit-design.md`, `createPathRider(ctx, def)`, **not built**: `src/world/ridekit.js` does not exist, checked 2026-12-10 **[E]**): boarding, seat record, camera and clean-up. **Open question for the kit** (**[J]**): `def` needs `drive: 'timetable'` with a `posAt(t)`-style callback, or the Halt owns the position and hands the kit only `ride.s`. Slice 3 cannot start until the kit's K1 has merged (the Alpine doc has the same dependency, section 6 there).

**Boarding.** Stand at an open door and press the action (jump) button: the leap onto the seat (`src/game/rideleap.js`, used by every path ride **[E]**). The paw hint shows ("Hop on!", picture `phone.png` left). Two seats; a partner takes the other (`src/coop/seatpillion.js:8`, `PILLION_RIDES` lists the id, and `SEATS` gets a row: no new code, per the kit doc) **[E]**. A cat who is *not aboard* when the doors close simply waits for the next train. **The doors close only when no cat is mid-leap and none is within 1.5 m of a door** (so a late cat is never shut out; the stationmaster waves her flag and waits up to 10 s) **[J]**.

**Riding.** One stop. The line is a straight line; the camera uses the sled's carry (`SEAT_FRAME`, `src/world/snowvillesledlive.js:25`: `camOut 0.4, camUp 0.45, camEase 2.4, lead 1.5` **[E]**), no roll, no sideways swing. About 25 s of countryside: sheep, the crossing's barriers, the pond. **"Hop off" is always on screen** (picture `phone.png` right); pressing it puts her on the nearest precomputed spot via `hopOffSpot`, never on a rail. At Far End the doors open and she steps out, or stays for the return. **A walk that ends mid-ride puts her down at the Halt platform's spot.**

**Reduced motion:** the carry is the same, `camEase` halved, the look-ahead lead 0 (the Tinytown rule); the steam sprite is still.

## 5. The life (works on any day; nothing needs a holiday)

- **The stationmaster.** One figure of the existing jointed people kit (`src/world/marketlivepeople.js`, the Market's villagers **[E]**; I did not check its API), in a cap with a flag: she stands by the doors, raises a **green flag** when the train is in and a **red one** when it leaves, blows a whistle (an existing audio helper) and says one line on a second ask. She never gives an order, never scolds, never blocks. Her name is "Mrs. Fennel" **[J]** (unused in `src`: grep found no "fennel" in names; not exhaustively checked).
- **Luggage.** Cases, a trolley, a hat box, a basket with a hen in it that clucks. They sit on the platform and are the carry job's props (section 6).
- **The crossing.** Barriers dip with a bell 6 s (est.) before the train crosses and rise after; a sheep may come to the lane fence and look. The cat can step through while they are up and is gently moved to the nearer side when they come down (she cannot be on the line when the train comes: section 2).
- **Signal box.** The little signal arm on a post swings green/red with the train (one pooled animated mesh); inside the box a **bell** she can ring by sitting on the stool at the window (a quiet extra, no effect on the timetable).
- **Weather and light:** a bright afternoon; no night, no rain (the Lighthouse's rule: it never gets dark, Tinytown doc section 3). Soft steam from the engine at the dwell.
- **Nothing is a season or a date.** Any holiday goes through the holiday calendar (`2026-12-10-holiday-calendar-design.md`), never this world.

## 6. Cat verbs it uses: all exist; one story slice; one place job

**No new verb.** Walk and sneak (`src/player.js`), the perch and leap for steps and the signal box (`src/game/leap.js`), photo mode (`src/game/photo.js`), carry (`src/errands/index.js:83` `mouthFull`; the errand `carry` type the Tinytown doc uses), the leap-on of a path ride (`src/game/rideleap.js`) **[E]**.

**Place job: "Load the luggage".** Three cases wait by the office, each with a coloured tag that matches a stripe on the luggage van's side. She carries each to the van's open door at the Halt platform, a short walk. The job is done when all three are in. **It cannot be missed or run out:** if the train leaves before she is done, the cases stay on the platform and the next train's doors open the same job (no timer, no loss, the number of cases left is shown as three small bag pictures). It is a job in the existing kit: `src/jobs/places/halt.js` (the pattern of `src/jobs/places/jungle.js`) and `'halt'` added to `JOB_PLACES` (`src/jobs/jobflag.js:17`, as the Temple Garden doc cites **[E]**). Cue level: the jobs column of `docs/superpowers/specs/2026-12-08-cue-language-design.md` (Twinkle on the thing, Pillar after 45 s without progress, Map pin while open) **[E]**.

**Story slice (a story arc): "The Ticket Cat".** Walk-scoped (a record that lives for one walk, like the other place stories under `src/placestory/`; no save key of its own beyond the shared world step in section 10) **[E]**. Four beats, no fail, no timer, none can be restarted or lost:

1. **The first train.** She walks up; Mrs. Fennel is stamping a small paper ticket for a hen (a cartoon hen in the basket) and drops it: the hen is going to Far End to see the pond, but the **ticket has blown under the platform bench**. The cat sniffs it out (a Twinkle on the ticket; Pillar after 20 s; Call ring from the stationmaster), carries it back and Mrs. Fennel stamps it.
2. **The ride.** The next train comes in on the timetable; the hen and the cat **board together** (the hen sits on the other seat: a pillion-style figure, no new code if the kit allows a second NPC seat, else the hen sits in the luggage van window) and ride one stop to Far End.
3. **The pond.** At Far End the hen wades the shallows and clucks; the cat sits on the bench (the sit pose) for a moment, and the pond's ducks come (the existing critter pattern); the hen is happy. Mrs. Fennel's line: "She wanted to see the pond, did she not."
4. **Home on the timetable.** The cat takes the return train, or walks the footpath back (both finish the arc); the stationmaster rings the bell, the barriers dip, the train crosses the lane and pulls in; her flag goes green. End. Words go in both word sets (`src/clanwords.js`, `src/offclanwords.js`) and none are series words **[J]**.

The story's emotional beat is **being on time for something small that matters to someone else**, never the fear of being late. If a child misses a train, the next is at most 90 s away and nothing changes.

## 7. The ?switch, `features/editions.json` and `features/worlds.json` (drafted; this PR adds none)

**Area id `halt`; switch `?halt=1`** (grepped free in `src`, `features`, `docs`, 2026-12-10, and no `?halt` in `features/editions.json` **[E]**). Built with the world generator (`node scripts/newworld.mjs --id halt --name "Hazel Halt" --desc "a little country station where a timetabled train waits"`, `docs/new-world.md` "The generator"), which writes the loader and entry-module lines, the dev switch (`src/devworlds.js`), the `STAGED_AREAS` row, the manifest row, the editions line, the `KNOWN_GAPS` entry and the files `src/world/halt.js`, `haltplan.js`, `haltstages.js`, `haltstageb.js` and `test/halt.contract.test.js` **[E]**. A world made that way is reached only with `?halt=1`: no catalog row, map place, gate, walks key or save change. Draft editions line, the generator's shape (see `features/editions.json:19`, the Jungle's):

```json
{"id":"place-halt","kind":"place","desc":"Hazel Halt (a timetabled little train, signal box, level crossing, stationmaster and luggage)","area":"halt","switches":["?halt"],"default":"off until the owner has seen the pictures; then on","status":{"web":"on","ios":"on","android":"on","board":"on","family":"on","swift":"missing"},"note":"swift: not started"}
```

The manifest row's draft: `budget: "area"`, `flag: "halt"`, `gate: null`, `id: "halt"`, `jobs: "src/jobs/places/halt.js"`, `region: "suburban"` (the Farm, Fair, House and Treehouse region, `src/regions.js:26` **[E]**; a countryside place sits better there than in `other`) **[J]**, `storyPlace: true`, `storyRecord: "halt"`, `walksKey: "halt"`. When the world is put on the map, the hand tables `docs/new-world.md` lists need a line each (map node, region, `CATALOG.areas`, `PLACE_WORDS`, `JOB_PLACES`, `PLACE_LOADERS`, a `public/places/halt.jpg` and thumbnail). The in-game name "Hazel Halt" and "Mrs. Fennel" are mine (decision D5).

## 8. Words, care and the series switch

- The place's shown words: "Hazel Halt", "the little station", "the signal hut" (alternative to "signal box"), "the stationmaster". "Halt" is kept only in the place's name because it reads as a short, friendly noun; if the owner wants plain words, the name is "Hazel Station" (D5). No text anywhere says "level crossing"; the sign says "Look both ways", picture only.
- Everything passes the wording lint and the series switch's two word sets like every place's.
- **A friendly railway:** no accident, no near miss, no warning siren, no "danger" sign, no tracks you can be killed on. The line is fenced, the train never moves while she is near its path, and nothing in the story is about being late or left behind.
- **No real railway company, route, loco number or station name** is used; the engine is a made-up small one. No fact about a real railway reaches a card (any that ever does is "from general knowledge, check against a reliable source" first, the London doc's rule, `2026-12-09-london-design.md:5` **[E, as the Temple Garden doc cites it]**).

## 9. Test plan (a walk that cannot get stuck)

Modelled on the Temple Garden doc (section 9) and the existing never-stuck tests (`test/soakstuck.test.js`, `test/straystuck.test.js`), with the world's rows in `test/halt.contract.test.js` (CLAUDE.md: new passes add rows to the contract file) **[E]**:

1. **Pure plan file** `haltplan.js`: every point on a 1 m grid inside the fence reaches the spawn **on foot**, and Far End, the signal box steps, the office, the meadow and the crossing are reachable (Far End by the footpath too, so the ride is never the only way).
2. **Timetable function:** `trainAt` is periodic, continuous in `s`, `v >= 0`, never moves while `phase` is a dwell, `nextArrivalIn` is always `<= 90` (est.), no `Math.random`, no clock read (the kit's `readSource` check, as `test/crystalcart.test.js` does **[E]**).
3. **Safety:** no `t` puts the train within 2 m of a cat standing on the line unless that cat is aboard; the doors-hold rule (section 4) in a scripted run; the stepped-back cat is on a platform spot, never on a rail.
4. **Ride:** from any `t`, boarding at an open door then `Hop off` anywhere on the 60 m puts her on a free spot; a walk ended mid-ride puts her on the Halt spot.
5. **Life and job:** the stationmaster's flags follow `phase`; "Load the luggage" reaches `done` from any start, including after a train leaves; the story arc walked end to end in fake time from any start, the hen never ends in the pond's deep or off the map.
6. **Budget and size:** a row in `area-budgets.json`, `npm run build` then `npm run headroom`, area chunk under 110 kB gz.
7. **Pictures:** the owner's picture sheet from `tools/verify/`, a phone shot at 390 x 844 (mock: `phone.png`) and a bare-rung shot.

## 10. Save impact: none of its own

**This design makes no save change and no `SAVE_FORMAT` bump of its own.** If the world is ever put on the map, its area id `halt`, its `walks.halt` key and (if the story keeps a record) `'halt'` in `STORY_PLACE_IDS` go **with the one shared world save step** the owner approved in principle for several new world ids (2026-12-09 and the ruling of 2026-12-10: one step for all of them) **[E per the Temple Garden doc, section 10]**. `SAVE_FORMAT` is **12** on this checkout (`src/saveformat.js:10`) **[E]**; the shared step takes "the next number when it merges" and its log entry in `docs/save-format.md` is the previous one byte-for-byte plus the new keys, with the key list in `test/fixtures/save-keys.json` (CLAUDE.md). Slices 1 and 2 add no key (reached only with `?halt=1`, the generator's contract: `docs/new-world.md`). **Not planned** (each would be "save change: the owner's yes"): a saved ticket, a collection of stamps, a "rode the train" tally beyond the existing one-per-walk award patterns. The paw award, if the owner wants one, follows the boat's rule with no new key (`AWARDS` tally, the Tinytown doc section 4) **[J]**. `test/fixtures/flat-trace.*.json` stay byte-identical: nothing here touches flat-ground physics.

## 11. Slices

Each is one pull request behind `?halt=1`, ending with a picture sheet. **Building waits** for the ride kit's K1 (slice 3 only) and for the owner's go on new worlds (`test/fixtures/ops/lanes.md` lists new worlds under "never start these (owner)", as the Temple Garden doc cites it **[E, second-hand]**); this is a plan to be read, not a start.

| Slice | What | Size (est.) |
|---|---|---|
| **1. Layout** | The generator run, `haltplan.js`, the world: ground, fences, track, platforms, office, signal box with steps, board, crossing, pond, meadow, horizon, **a static train standing at the Halt**; the never-stuck flood and walk; budget row. Ends with a picture sheet and the "is it different from the Alpine cable car and Tinytown?" check. | 3 days |
| **2. Life** | `halttimetable.js` and its tests, the moving train and its dwell, the barriers, the signal arm, the stationmaster's flags and whistle, steam, sheep, the "Load the luggage" job. | 3 days |
| **3. Ride** | The boarding, the seat, the camera and the hop-off through the ride kit (waits for K1), the pillion seat, the two stops. | 2 days |
| **4. Story** | "The Ticket Cat", the words in both sets, the walk simulation, the shared world save step's lines if the owner has scheduled it. | 1 day |

About **9 builder days (est.)**, the research's S band to low M (`world-pack-ideas.md:61`, as the Andean doc cites it; I did not re-check). A smaller cut if the owner wants less: slices 1 and 2 only, a static-but-timetabled station with no ride (about 6 days); the ride is then "look, the train comes" only, which is a weaker game but still a world.

## 12. Attacks and answers

1. **"It is the Alpine cable car again."** The cable car is called and carries her up for a view; this train comes on the timetable and she waits for it. If slice 1's pictures feel alike, stop before slice 3.
2. **"Waiting is boring."** It is the verb, so the wait is short (at most 90 s), has things to do in it (the luggage, the signal box bell, the sheep, the hen, the photo spot) and never has a counter. If playtest says "boring", shorten the period before adding anything.
3. **"A train is a danger."** Fenced line, no moving while she is near, no near-miss text or sound, a door that waits for her. Section 2 and 9.
4. **"Timetable is a clock to read."** A young reader may read the board; a younger one does not need to: pictures, a "soon" card and the stationmaster's flag say the same. No digit anywhere on screen.
5. **"The timetable is real time."** It is not: it is the walk's shared seconds, not the wall clock or the date (`src/world/clockhands.js` reads the real local time for the Rooftops tower **[E]**; this is deliberately not that).
6. **"Dependent on the ride kit."** Said plainly in section 4. If the kit is never built, slice 3 would copy the sled's glue (a seventh copy) or the Halt stays a still station; the owner chooses (D2).
7. **"Save format."** Section 10: none of its own.
8. **"Privacy and security."** No player text, no network, no HTML interpolation, nothing touches Supabase.
9. **"Did you verify the claims?"** Read this session: `CLAUDE.md`, `docs/new-world.md`, the world build ladder, the Temple Garden, Tinytown and ride kit designs, the Alpine Village design (from `origin/world-plan-alpine-village`), `pathride.js` header, `SPECS`, `posAt`, `withStops`, `hopOffSpot`, `seatpillion.js:8`, `snowvillesledlive.js:25`, `saveformat.js:10`, `regions.js:24-30`, `buildjson.mjs:54,118`, `clockhands.js`, `record-page.mjs`. **Not verified:** the real cost of a train mesh and of the board's clocks (slice 1 measures); whether the ride kit can take a timetable drive; whether a second seat can hold an NPC (the hen); the jointed people kit's API; whether `world-plan-canal-lock` overlaps: that branch holds no commit beyond `main` (checked 2026-12-10: `git log world-plan-canal-lock` ends at `f51992d5c`, no new files), so **no canal-lock design exists to compare**; and the pictures' look in the game's own renderer (they are sketches).

## 13. Decisions for the owner

- **D1.** Build it at all (default: build with changes, after the ride kit's K1, at about 9 builder days). Or keep Tinytown as the only train world.
- **D2.** If the ride kit is never built, a stand-alone train copy, a still station with no ride, or drop the world.
- **D3.** Ride length: one stop (this design), or a two-stop line with the Far End as a halfway place.
- **D4.** A paw award for a ride (the boat's rule), or none.
- **D5.** The in-game names: "Hazel Halt" (or "Hazel Station"), "Mrs. Fennel", the hen.
- **D6.** The region: `suburban` (recommended) or `other`.
