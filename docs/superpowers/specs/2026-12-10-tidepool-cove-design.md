# Tidepool Cove: design (design only, 2026-12-10)

## OWNER READ REQUIRED BEFORE ANY BUILD

Nothing here is built. **Verdict: build with changes, and late** (section 11). Please decide:

| # | Question | Recommended |
|---|---|---|
| D1 | Build it at all? Lighthouse Point already has six rock pools with starfish, crabs and a tide (section 1). | Yes, but only after the ladder's ten and only for the moving shoreline. "No" is a fair answer. |
| D2 | The cove's tide moves about 50 minutes a day, as real tides do. Lighthouse Point's does not, so the two places can show different tides at the same moment. | Accept that; leave the Lighthouse alone. |
| D3 | A real tide comes about twice a day, so 07:00 and 19:00 look much alike. Morning and *afternoon* differ, and so does the same hour a few days later. Or: one high tide a day, so morning and evening always differ. | Keep it real. |
| D4 | The jellyfish is moved by pushing a piece of driftwood, never touched with a paw (jellyfish can sting). | Keep this. |
| D5 | The names: Tidepool Cove, Button the hermit crab. | Your daughter's pick. |
| D6 | The cove shows no paw prints at all (section 4, "wet paws"). | Yes. |

**Sources.** Tags: **[E]** read in code or a doc this session, **[J]** judgment. Pictures: `tools/verify/tidepool/{low,high,pool,jellyfish,map}.png`, flat paintings made from `tools/verify/tidepool/index.html` with `node scripts/record-page.mjs --url file://<path>/index.html --out tools/verify/tidepool --shots low,high,pool,jellyfish,map`. Page and pictures are **not committed**; they live in the job's worktree. They show composition and sizes, not the game's renderer.

## 1. What it is, and what it adds

A small rocky cove between two headlands. The sea comes in and goes out with the real clock. At low water seven rock pools lie open round a flat sand shelf; at high water four of them are under the sea and the flat stepping stones with them. The cat looks into pools and helps what the tide left behind. Nothing fights, nothing is caught.

**Overlap, stated plainly.** No spec or brief designs a tide-pool *place*, but the pieces exist:

| Already in the game | What it does | What the cove does that it does not |
|---|---|---|
| **Lighthouse Point** | six wadeable rock pools (`src/world/lighthouseplan.js:57`); starfish and tiny crabs at low tide from `tideAt` (`src/world/lighthousetide.js:59`); jellyfish in the pools (`src/world/lighthousecritters.js:117`); a find for standing still by a pool (`lighthouseplan.js`, `LIGHTHOUSE_FIND_ZONES.pool`) **[E]** | there the tide changes sparkle, foam and what sits by a pool; the ground you can walk stays the same. Here **the shore moves about 17 m** and pools, stones and routes go with it |
| **Seaside** | a wet band of sand along the shore (`src/world/seasidewet.js:7`). It is a fixed colour by position, **not** a tide that moves **[E]** | a sea that moves |
| **Reef** | under the water | the shore seen from above, and what the sea leaves |
| **Fjord Harbour** (design) | the tide changes the boat's route, chosen by the walk's seed, "never the clock, so friends agree and a child cannot miss one" (`2026-12-09-fjord-harbour-design.md` section on routes) **[E]** | the clock on purpose; sections 3 and 6 answer both worries |
| **Aurora Ice Bay** (design) | ice and snow, no tide **[E]** | no overlap |

**Why a child comes back:** the same walk looks and plays differently after school than it did at breakfast, and different again next week. **[J]** That is the only new thing here, so the build must deliver it or not happen.

## 2. Layout (pictures `low.png`, `high.png`)

56 x 44 m: x -28..28, z -22..22 (x east, z south). **Flat walkable ground at y 0** from end to end, as the Seaside's shore is flat **[J]**: the tide is the sea's edge moving, not hills filling up. Headlands close west, north and east; the south is open sea.

| Band | z | What |
|---|---|---|
| Shingle top | -22..-10 | spawn (0, -18), three pools that never cover, Button's home |
| Sand shelf | -10..14 | the stepping stones and four pools that cover |
| Skerry | centre (0, 15), r 3 | a rock with grass on top, always above water; the look-out and photo spot |

**The ring of pools** (x, z, radius), all shallow end to end like the Lighthouse's:

| Pool | At | Open while the tide level is below |
|---|---|---|
| Anemones | (-14, -9, 1.8) | always |
| Button's pool | (0, -12, 2.0) | always |
| Crabs | (14, -9, 1.6) | always |
| Starfish | (-18, 1, 2.2) | 0.64 |
| Shrimps | (17, 2, 2.0) | 0.60 |
| Deep garden | (-9, 9, 2.4) | 0.23 |
| Big star | (9, 10, 2.2) | 0.19 |

Over time that is: only the three upper pools about 41% of visits, five open about 24%, all seven about 29% (computed from the cosine in `tideAt`).

**The hop-across route.** Two rows lead to the Skerry. **Tall stones**: seven on x 0 at z -4, -1.6, 0.8, 3.2, 5.6, 8, 10.4, radius about 0.7, tops 0.35 m, dry at every tide: hop stone to stone. **Flat stones**: eight in two looping side paths, level with the sand, walked at low water and covered at high. A missed hop is a splash and a wade; the whole sea inside the bounds is wadeable (a `shallow` wide enough that she never has to swim), so no one can be stuck. The hop spacing is a first number: slice 1 tunes it on the real jump.

## 3. How the tide drives the world

**One clock, one function.** The level is `tideAt(hours)` (1 high, 0 low), the Lighthouse's own function, with the hours counted from the epoch: `level = tideAt(now.getTime() / 3.6e6)`. **[J]**

Why not the local hour of day, as the Lighthouse feeds it: `tideAt(16)` is 0.62 **every day**, so a child who always plays after school would see one cove for ever (the period is 12.42 h, and the hour restarts at midnight). Counting from the epoch the level drifts about 50 minutes a day, has no jump at midnight or at daylight saving, and is the same for two friends in different time zones. It is still the one tide function, not a second clock. Example, 16:00 UTC on eight days from 2026-12-10: 0.57, 0.77, 0.92, 0.99, 0.98, 0.89, 0.72, 0.52. Over about two weeks every state comes round at any given hour.

`tideAt` and `TD` move to a small leaf module (`src/world/tideclock.js`), re-exported by `lighthousetide.js`. Importing them from where they are now would pull the Lighthouse's tide module and its two dozen detail files into the cove's download **[E]**.

**Read once, held for the walk.** The level is taken when the walk starts. In a ten-minute walk it would move at most about 0.04, nobody would see it, and holding it means the water never rises under a cat, no collider or water record changes mid-walk, and no job target moves. A walk of several hours stays as it began. **[J]**

**What rises and falls**, from one number `shore = 16 - 20 * level` (so z -4 at high, 16 at low):

| Thing | At high water | At low water |
|---|---|---|
| The sea (one rect water record and its mesh) | from `shore` south | the same rule |
| Foam line and wet-sand band | at `shore` | at `shore` |
| Pools with `z + r > shore` | under the translucent sea, no pool sounds or peeking | open |
| Flat stones past `shore` | seen through the water | dry |
| Weed | stands and sways | lies flat |
| Gulls | on the headland | on the shelf |

A pure `coveAtTide(areaData, level)` rewrites the water list and the lists of open pools after the build, the way `goatForDay` does for the Gorge in `src/game/walkbuild.js` **[E]**. Tests pass a level directly; there is no URL parameter for it.

**Per-frame cost:** nothing about the tide is computed per frame. Per frame: the sea's lapping (two numbers written on one mesh), the foam's opacity, the crabs' matrices from one scratch object made at start, an anemone's closing factor. **No allocation.** Reduced motion holds all of it still.

**Rooms.** Two cats share a clock-based level, so they see one cove. A friend whose device clock is wrong sees a slightly different shore line; nothing deep exists, so the worst case is a cat that looks as if it wades dry sand.

## 4. The cat's verbs

| Verb | How | Reuses |
|---|---|---|
| **Peer into a pool** (`pool.png`) | stand still at the rim for a second: the camera dips, anemones open, a crab looks up. No button, nothing taken | the standing-still find zone (`still` seconds) |
| **Nudge a creature back** (`jellyfish.png`) | it lies on a driftwood board at the water line; three pushes with the action button slide the board into the foam, a wave takes it | the action button and a short slide |
| **Hop the stones** | the jump she has | none |

A starfish or a stray crab is helped the same way, on a shell or a frond: **the cat moves the thing it sits on, never the creature.** **[J]**

**"Wet paws".** I grepped `docs` and `src`. The only trace is an old plan task, "Wet paws print until they dry" (`docs/superpowers/plans/2026-10-25-whisker-walk-v21-stream3b-verbs.md`, Task 19); `src/wetpaws.js` does not exist, and **I found no written record of the owner cutting it** (the job brief says the owner did). The cove does not conflict either way: it adds no wet state, no drying timer and no prints. Concretely it gets **no row in `AREA_RULES`** (`src/render/pawprints.js:96`), so the shared paw prints are off there. Wading already exists at the Lighthouse pools and is not "wet paws". Lighthouse Point does draw fading wet prints (`src/world/lighthousealive.js`, pass three); that is not touched.

## 5. Creatures

The Seaside's pattern **[E]**: one `life` module per walk (`src/world/seasidelife.js`), each kind one merged or instanced mesh, every pose a pure function of the walk's seconds and a hashed phase, a hop-away rule that never moves toward the cat (`src/world/seasidegulls.js`), fewer on low tiers, frozen for reduced motion.

| Creature | Count | Behaviour | Draws |
|---|---|---|---|
| Anemones | 24 | tentacles open; they shut for a moment if a paw comes close | 1 instanced |
| Starfish | 14 | still | 1 instanced |
| Crabs | 12 | sidle, scuttle away from her | 1 instanced |
| Shrimps and little fish | 30 | dart in open pools | 1 points |
| Jellyfish | 1 | breathes, bobs once afloat | 1 |
| Button (hermit crab) | 1 | the local lead; waits, walks slowly beside her | 2 |
| Gulls | 4 | stand and glide | 1 |

The Seaside's gull factory reads the Seaside's own plan, so the cove needs it to accept a plan (a small change) or draws its own. No people.

## 6. The first story and the job

**Story, "Button's New House"** (walk-scoped steps, then one record saying it is done). Button the hermit crab has outgrown the old shell.

1. **Meet.** Peer into Button's pool (upper, open at any tide). A squeeze, a squeak, the shell is too tight.
2. **Find three shells.** Each walk places them on whatever is dry: the tide picks from a list of spots, keeping those with `z < shore - 1`. Low water spreads them out to the Skerry; high water keeps them near the top.
3. **Try them on.** Bring each back (carry, as in other worlds). Too big, too wobbly, just right. Button's old shell stays in the pool and a tiny younger crab moves in.

**Job, "Back to the Sea"** (`jellyfish.png`). A jellyfish is stranded just above the water line, wherever that line is today (`z = shore - 1.5`, at an x clear of pools and stones). Walk to it, push the driftwood three times, watch it go. Repeatable on later walks.

**Every verb works at every tide.** No step needs a covered pool, so no child is ever told to come back later. What the tide changes is where things are and what else is there to look at: at low water the deep garden and the big star are extra, never required. This answers the Fjord design's reason for not using the clock.

## 7. Cost

| Part | Draws | Triangles (estimate) |
|---|---|---|
| Sand and shingle | 1 | 2,500 |
| Headlands, Skerry | 2 | 9,000 |
| Pool rims and pool water | 2 | 3,500 |
| Stones (tall and flat, instanced) | 2 | 1,500 |
| Sea, foam, wet band, far sea and horizon | 5 | 1,500 |
| Weed | 1 | 4,000 |
| Creatures, board, shells | 10 | 8,500 |
| **Total** | **about 23** | **about 30,500** |

- **Area budget row** (`test/fixtures/area-budgets.json`): meshes 80, casters 30, triangles 40,000, to be recorded from the first real build. The Seaside's row is 85 / 45 / 34,900, the Lighthouse's 280 / 210 / 62,000 **[E]**.
- **Download:** about 18-22 kB gz, far under `AREA_GZIP_CEILING_KB` 110 (`scripts/buildjson.mjs`). Not staged; if the generator writes a `STAGED_AREAS` row, edit it to match.
- **Start-up growth:** the loader line and the switch only, under 0.1 kB; the 0.5 kB allowance and the 720 kB ceiling are not approached.
- **Map chunk:** the build ladder measured only 1.7 kB left under the 34 kB walk-map ceiling for all new circles **[E]**. Re-measure before the map slice.
- **iPad 7:** the translucent sea over four pools is the one thing to measure; the fallback is an opaque sea with the covered pools hidden.

## 8. Switch, editions line, manifest

Area id `tidepool`, switch **`?tidepool`** (not `?cove`: "the cove" already means the Lighthouse's beach in its code). Made with `node scripts/newworld.mjs --id tidepool --name "Tidepool Cove"`, so the editions id is `world-tidepool`. Drafts, **not added by this PR**:

```json
{"id":"world-tidepool","kind":"place","desc":"Tidepool Cove (rock pools that cover and uncover with the tide)","area":"tidepool","switches":["?tidepool"],"default":"off; ?tidepool=1 turns it on","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not started"}
```

`features/worlds.json`, when it goes on the map: `budget` `"area"`, `flag` `"tidepool"`, `region` `"shore"` (`src/regions.js:27`), `jobs` `src/jobs/places/tidepool.js`, `storyPlace` true, `storyRecord` `"tidepool"`, `walksKey` `"tidepool"`.

**Map circle** (`map.png`): at (1700, 545), 250 units east of the Lighthouse (1450, 550) and 195 from the Reef (1710, 740), with a short road from the Lighthouse. The family build's house at (1690, 345) is 200 away **[E]** (`src/worldmap.js`, `LAYOUT`).

## 9. Save

- Slices behind `?tidepool`: **no save change.**
- Going on the map: **one `SAVE_FORMAT` step** (12 on this checkout, so the next free number when it merges): `defaultState().walks.tidepool` and the story record `tidepool` in `STORY_PLACE_IDS`. A new world's id, record and keys are approved in principle; follow `docs/save-format.md` and the build ladder's rule 3.
- **Nothing else is stored.** No tide state, no shell collection, no "creatures seen". A collection that fills across tides would be the stronger reason to return, but it is a separate save change and **waits for the owner's yes**.
- The frozen flat-trace fixtures are not touched by the flagged slices.

## 10. Slices and tests

| Slice | What | About |
|---|---|---|
| 1 | Generator seam; plan, flat ground, headlands, the tide leaf module, `coveAtTide`, pools, stones, Skerry. **Ends with pictures at low and high from the real renderer and an iPad 7 frame check** | 4 days |
| 2 | Creatures, peering, the jellyfish job, sounds | 3 days |
| 3 | Button's story, words in both sets, then (after the owner's look) map circle and the save step | 4 days |

About **11 builder days** **[J]**.

Tests: a pure plan sweep at levels 0, 0.19, 0.23, 0.6, 0.64 and 1 (everything walkable reaches the spawn; the Skerry is reachable by the tall stones; no deep water inside the bounds); every shell spot and jellyfish spot is dry and reachable at every level; `tideAt` gives the Lighthouse the same numbers after the move; the level is the same for the same instant in two time zones; no allocation in `update`; reduced motion is still; rows in `test/tidepool.contract.test.js`.

## 11. Verdict and place in the build ladder

**Build with changes.** The changes from the brief's idea:

1. **The tide must drift with the date** (section 3), or "come back and see it different" is false for a child with a fixed play time.
2. **Hold the tide for each walk.** The place differs *between* walks; it does not visibly flood during one.
3. **The moving shore is the headline**, not the starfish and crabs, which the Lighthouse has.
4. **The jellyfish is pushed on driftwood**, never pawed.

**Do not build it** if the pictures from slice 1 look like another corner of Lighthouse Point. The cheaper alternative is a beauty pass that lets the Lighthouse's tide cover its own pools (about 2 days, no save, no new world); it gets part of the idea and none of the new place.

**Ladder** (`2026-12-09-world-build-ladder-design.md`): **after the ten worlds listed there, not before any of them**, and not side by side with another water-level world (Venice, Fjord). Its row, for when the ladder is next edited:

| # | World | Area id | Story record | Save step | Switch | `editions.json` line | Shared files beyond the sets | Lazy chunk | Size and triangles |
|---|---|---|---|---|---|---|---|---|---|
| 11 or later | Tidepool Cove | `tidepool` | `tidepool` | flagged slices none; map: next free | `?tidepool` | `world-tidepool` | `src/world/lighthousetide.js` (the tide leaf), `src/world/seasidegulls.js` (a plan argument), `src/game/walkbuild.js` | about 20 kB, not staged | 56 x 44 m; about 30,500 |

## 12. Not verified

Whether the real jump clears the 2.4 m stone spacing comfortably; how a translucent sea over drawn pools looks and costs in the renderer; how `src/world/waterends.js` treats a sea that meets three edges of the area; whether the job runner can place a target chosen at walk start (the jellyfish) without new code; the artwork, since the pictures are flat paintings.
