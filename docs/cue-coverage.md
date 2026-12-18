# Cue coverage: what has a mark today, and the shortest order to finish

An audit, no code (2026-12-10, `main` at b71dff12c). Spec: `docs/superpowers/specs/2026-12-08-cue-language-design.md` (marks table line 61,
"How it gets built" line 81). Every row below was found by reading what each consumer reaches, not from names.

**State of the switch.** On `main`, `cuesOn()` is still default **off** (`src/cues.js:10`, `=== '1'`); PR #573 turns it on for everyone
(`?cues=0` off). Everything below says what a child sees **with the flag on**. Review findings of #573 (OS reduced motion, per-frame
garbage in `cuetakes.js`, flag edge-case tests, a failing cue chunk killing a place) are queued jobs, not repeated here.

**Mark kinds** (spec line 61): **take** = Twinkle (`twinkle` `src/cuemarks.js:23`), **go** = Pillar (`pillar` :42), **call** = Call rings
(`callRings` :65), **trail** = paw trail (`pawTrail` :98); the celebration is `burst` :115. Right kind = the mark's meaning matches the thing.

**Places: 22**, equal to the keys of `PLACE_LOADERS` (`src/jobs/places/registry.js:5`) and to the rows of `ERRAND_SPOTS`
(`src/errands/spots.js:36-58`). 48 jobs in 22 places.

## 1. The systems, and which builder draws each

| System | Reaches a mark through | Marks | Covers | Where it stops |
|---|---|---|---|---|
| **Jobs** (48) | `cuejob.js` `createCueJob` (:125), fetched with each place (`registry.js:70,80`); one rule for every recipe: `stepTargets` `cuejob.js:69` | take (search items, carry item, hunted thing), go (Pillar after wait/ask), call (actor/receiver), trail on ask, confetti on step end | every job of every place, automatically | `reach`, `lead`, `wade`, `sneak`, `repeat` steps get **go only** (no take) except the three in `TAKE_HERE` `cuejob.js:34` (`fair-juggler`, `park-feathers`, `gorge-glitter`). Right by the spec. |
| **Place stories** (17 rows of `PLACE_STORIES`, `placestory/list.js:15`, plus Mochi and Lantern Night) | host `host.js:172` `createStoryCues` (`cuestory.js:32`); the story gives `cue()` | go, take, call, trail on ask, map pin, camera beat, one line | every story with a `cue()` (table 3) | steps where `cue()` returns null on purpose (timed moments, cut-scenes) |
| **Goal places** | `goalPillar` `cuegoal.js:14` → `cuegoallive.js:11` | go (one Pillar, replaces the old ring) | Moon, Reef, Greenhouse, Jungle, Treehouse, races, hoop trials, Long Dry deep (table 4) | **Crystal Cave converted in slice 4a** (its meow is the shared Pillar; its 'deeper' errand Twinkles are still gap A) |
| **Finds** (found by being there) | `findMarks`/`takeMarks` `cues.js:24-26` → `cuetakes.js:38` | take | Reef, Crystal, Market, Greenhouse (the spec's list) | Jungle, Snowville, Treehouse, Moon, Lighthouse, Roofs, House (+wing), Farm, Fair have a find system and **no mark** (gap D) |
| **Collectibles and found outfits** | `createCueCollectibles` `cuetakes.js:58`, made at `game/walk.js:705` | take (orbs, gold mice, outfit, holiday finds) | all places, one walk-wide hook | none |
| **Errands** (6 kinds) | `createCueErrands` `errands/cueerrands.js:29`, made at `errands/index.js:121` | go (Pillar at errand level), take, trail on ask, confetti, no pin | all six kinds in all 22 places; daily tallies deliberately unmarked | two kind questions (gap E) |
| **Place errands of the day** | their own lives | take via shared Twinkle | Market glove and bell `marketcues.js:57`; Lighthouse kitten rings `lighthousecues.js:2`; Crystal glove `crystalerrandlive.js:248` and Reef shell `reeferrandlive.js:268` (own glow hidden, Twinkle on the collectible: `crystallife.js:250,360`, `reefmarlo.js:244`) | Crystal "deeper" errand (gems, moss pad, hide ring): none, `crystaldeeperrandlive.js:7,79` (gap A) |
| **Paw trails** | `scent.js:160` `pawDecal`, `errands/errandprops.js:74`, `pinesground.js:176`, `jobs/fx.js:172` | trail, one colour | sniff, quest, errand, job, Pines ground | none found |
| **Minimap pin** | `cueladder.js:34` sets `session.cuePin`; `ui/minimapmath.js:144`, `ui/mappin.js:12` draw it | pin on the corner map | jobs and stories (errands: no pin, by the spec) | **world map (Change place): not built** (gap C). Goals/races/quests set no pin: by owner decision 3 the pin is for job and story steps only, so not a gap |
| **Decoration** (`deco`, `decoHex`) | `cues.js:30-41` | round white/many-coloured instead of gold | 31 files use `deco`/`decoHex`/`decoRgb` | not audited row by row (the decoration pass landed; a colour test is `test/cuedeco.test.js`) |

## 2. Per place: jobs, finds, errands, goal

Jobs: all get the full kit by rule (table 1). Errands: all kinds in `spots.js` get the errand kit; kinds present per place are listed.
Finds: "Twinkle" = reaches `findMarks`/`takeMarks`; "none" = a find system exists with no mark (gap D); "-" = no `*finds.js` system.

| Place | Jobs (recipe file:line) | Finds | Errand kinds (`spots.js` line) | Goal mark |
|---|---|---|---|---|
| neighborhood | seed, glasses, gate (`neighborhood.js:38,88,137`) | - | race hop stalk brave lend (:37) | hoop trial `trials/hoops.js:28` |
| park | picnic, feathers, butterfly (`park.js:44,92,139`) | - | race hop stalk sniff lend (:38) | hoop trial |
| seaside | flag, lunch, ball (`seaside.js:45,102,156`) | - | all six (:39) | hoop trial |
| docks | sardine, key, kitten (`docks.js:39,96,156`) | - | all six (:40) | - |
| woods | kitten, border, elders (`woods.js:43,94,144`) | - | all six (:41) | Long Dry deep `longdry/deep.js:30` |
| river | duckling, kingfisher, dragonfly (`river.js:77,99,136`) | - | all six (:42) | deep Pillar `deep.js:30` |
| moor | skylark, warren (`moor.js:99,152`) | - | race hop stalk sniff lend (:43) | - |
| pines | egg, owl, frog (`pines.js:35,98,139`) | - | all six (:44) | - |
| gorge | echo, glitter, toy (`gorge.js:73,124,141`) | - | all six (:45) | - |
| farm | kitten (`farm.js:66`) | none (`farmfinds.js`, six finds) | all six (:46) | hoop trial |
| fair | juggler, fortune, tune (`fair.js:39,115,130`) | none (`fairgamefinds.js`, four finds) | all six (:47) | - |
| roofs | pigeon, kite, chimneys, long-leap (`roofs.js:44,98,150,194`) | none (`roofsfinds.js`) | race hop stalk sniff lend (:48) | hoop trial |
| market | cheese (`market.js:28`) | Twinkle `marketlife.js:233`, errand rings `marketcues.js:57` | race hop stalk sniff lend (:49) | - |
| house | toymouse, robin, cheese (`house.js:39,102,152`) | none (`housefinds.js` six, `housewingfinds.js`) | all six (:50) | - |
| lighthouse | glasses (`lighthouse.js:30`) | none (`lighthousefinds.js`, six); kitten errand has rings `lighthousecues.js` | race hop sniff brave (:51) | - |
| greenhouse | hat (`greenhouse.js:29`) | Twinkle `greenhousecues.js:46` | race hop sniff (:52) | Pillar `greenhouseguidelive.js:43` |
| moon | moonling (`moon.js:28`) | none (`moonfinds.js`, six) | race hop sniff brave lend (:53) | Pillar `moonbaselive.js:182`, `moonjoblive.js:142` |
| reef | hatchling, camera, lanterns (`reef.js:40,91,188`) | Twinkle `reeffinds.js:70` | race hop sniff brave lend (:54) | Pillar `reefmarlo.js:251`, lanterns `reefhouse.js:164` |
| crystal | bat (`crystal.js:26`) | Twinkle `crystalfinds.js:66` | race hop sniff brave lend (:55) | **Pillar** via `goalPillar` (slice 4a; the old ring is deleted); deeper errand: Twinkles (tune, prisms, moss), Pillars (moss nest, hide ring) |
| treehouse | kite (`treehouse.js:34`) | Twinkle `treehousefinds.js:69` | race hop sniff lend (:56) | Pillar `treehouselife.js:188` |
| jungle | chick (`jungle.js:27`) | Twinkle `junglefinds.js:70` | race hop sniff brave lend (:57) | Pillar `junglelife.js:228` |
| snowville | ginger (`snowville.js:30`) | Twinkle `snowvillefinds.js:69` | race hop sniff brave lend (:58) | Lantern Night via `areacues.js` |

## 3. Stories: every step

"Kind check" says whether each mark is the right kind. All are right by the spec's table unless a row says otherwise.
Call = `caller`, take = `take`, go = `goal`. A story step with no `cue()` result is listed as "none" with the reason.

| Place / story | Cue file:line (host hook) | Steps and marks | Kind check |
|---|---|---|---|
| Neighborhood, Odd Sock | `neighborhood/cue.js:59` (`index.js:312`) | clues (take+go, caller Woman), hooks, wool traps (take), stubs, nest/soft/socks (take), case, button (take on roof), wait spot "away" (go) | ok |
| Fair, Ginger Show-off | `fair/cue.js:24` (`index.js:162`) | meet (call), bell pad (take), flag (take), practice, leg-up mark/back/roof (take); none while he demonstrates | ok |
| House, Drawings | `house/cue.js:11` (`index.js:307`) | Thimble (call), corner (go), attic latch (take); none once told | ok |
| Lighthouse, Pebble | `lighthouse/cue.js:27` (`index.js:147`) | Biscuit (call), coils (take), posts (go), blanket (take), pulls (take); none while the rope is tied without a way across | ok (the "watch" step points a Pillar at a wait; harmless) |
| Docks, Supper | `docks/cue.js:29` (`index.js:297`) | plate (take), hides at crates (go), sit (go), punt (take), drift (take), ashore (go), give (call); none while tipping | ok |
| Roofs, Magpie | `roofs/cue.js:22` (`index.js:356`) | foil, nest (take), pile items (take), telescope crate (take), spike (take), loft (call); none during the theft | ok |
| Park, Blackbirds | `park/cue.js:27` (`index.js:116`) | oak (call), soft things (take), magpie (go), chicks (take), herd (go), family (call); none when no stage/flying | ok |
| Greenhouse, Moonflower | `greenhouse/cue.js:13` (`index.js:227`) | follow Teasel (go), can (take), fluffs (take), sit (go); none after step 3 | ok |
| Seaside, Raft | `seaside/index.js:118` | dig spots (take), planks (take), slots (go); none after step 2 | ok |
| Farm, Round-up | `farm/cue.js:15` (`index.js:86`) | straw (take), gap/gate (go), Gaffer and hen (call) | ok |
| Snowville, Pocket | `snowville/cue.js:12` (`index.js:89`) | five days: burrow, pond, snowman, cub (call+go), fir (go) | ok |
| Market, Button | `market/cue.js:9` (`index.js:207`) | boy/stalls (call), button, basket, keys (take), balcony | ok |
| Woods, Long Dry | `longdry/woods.js:197` | elders (call), follow (go), stick (take) | ok |
| River, Long Dry | `longdry/river.js:216` | meet (call), swim steps (go), print (take) | ok |
| Moor, Long Dry | `longdry/moor.js:231` | meet/race (call), standoff (go), rings (take) | ok |
| Pines, Long Dry | `longdry/pines.js:242` | mother (call), WAIT items (take), safe spot, inlet (go) | ok |
| Gorge, Long Dry | `longdry/gorge.js:268` | guide (call), climb (go), view edge (go) | ok |
| Dam, Gathering, Ceremony (Long Dry) | `dam.js:344`, `gathering.js:182`, `ceremony.js:170` | beavers (call), lead and back (go), "come" (call+go) | ok. `promotion.js` is a timed cut-scene: none, right |
| Long Dry deep | `longdry/deep.js:30` | goal Pillar via `goalPillar` | ok |
| Mochi (`?mochi=1`) | `mochi/cue.js:4` (`index.js:379,394`) | gate (call+go), "look" (take) | ok |
| Snowville, Lantern Night | `world/snowvillecue.js:53` via `placestory/areacues.js:21` | meet (call), candle (take), deliver, warm, glow (go) | ok |
| Reef, Marlo; Moon base; Jungle; Treehouse; Greenhouse guide | goal Pillar only (table 4) | the old ring became the Pillar; no ladder timings, no pin, no Twinkle on the item to take except shells (`reefmarlo.js:244`) | ok by the owner (goal places keep goal lines, spec line 74) |

## 4. Goal places

Converted to the one Pillar (`goalPillar`): `race.js:298`, `trials/hoops.js:28`, `world/greenhouseguidelive.js:43`, `world/reefhouse.js:164`,
`world/reefmarlo.js:251`, `world/junglelife.js:228`, `world/treehouselife.js:188`, `world/moonbaselive.js:182`, `world/moonjoblive.js:142`,
`placestory/longdry/deep.js:30`. Every goal Pillar carries `GOAL_TAG` (`cuegoallive.js`: class 2 go, the next target, its own task `goal`; slice 4a). **Converted in slice 4a:** Crystal Cave's meow (`world/crystallife.js`, read by `crystalguidelive.js`): the old sparkle ring and its code are deleted, and the meow's goal is the shared Pillar for `RING.secs` (6 s). Two consequences, both for the owner's pictures: with `?cues=0` the meow shows no ring (the picture and the chime still answer), and while the Pillar's code is still downloading or has failed, the meow has no ring (the one caller that does not keep an old mark: the brief asked for the old code to go). Headroom: the Crystal stage grew by 0.1 to 0.2 kB gzip (all stages 120.0 to 120.2 of 122 kB), not shrank: the goal doorway (`cuegoal.js`) costs more than the ring it replaces.

## 5. Things that look wrong

- `src/errands/brave.js:91`: while crossing out, the errand reports `take: goal.position`; the far mark is where she must **go**, not a thing she takes, so a Twinkle there is the wrong kind (it should be Pillar only; the floating thing in water stays itself).
- `src/errands/stalk.js:111`: the prey is only a `to` (Pillar). A jobs `hunt` step puts a Twinkle on the hunted creature (`cuejob.js:91`). One of the two is out of step; the spec table says "take" for something she can take or use, so either is defensible, but they should agree.
- Not wrong, only stale: about 107 comments say "?cues=1" as the switch, and 38 sites (23 files) keep an old look behind `!cuesOn()`.

## 6. The gaps, in order (at most 8; none is in `~/tripq-laptop/jobs.txt`)

Weight is the lane's 1-3 (1 small, 3 heavy). A look job renders before/after pictures.

| # | Job name | One place or system | Files | Weight | Why first |
|---|---|---|---|---|---|
| A | `cue-crystal-deeper-marks` | **DONE**: the "deeper" errand of the day (gems, moss pad, hide ring) gets Twinkles (tune, prisms, moss) and Pillars (moss nest, hide ring) | `src/world/crystallife.js`, `src/world/crystalguidelive.js` (reads the goal), `src/world/crystaldeeperrandlive.js`; model `src/world/reefmarlo.js`; tests `test/crystalcues.test.js` | 2 | the one goal place the spec names that was missed |
| B | `cue-reef-wreck-hunt` | Reef galleon hunt (map, three clues, the X, the chest): a Twinkle on each clue and the chest, Pillar on the next step; today `reefhuntlive.js` has no cue reference | `src/world/reefhuntlive.js`, `src/world/reefwrecklife.js`; test `test/reefcues.test.js` | 2 | a story-like chain with no mark at all |
| C | `cue-world-map-pin` | the pin on the world map (Change place), larger, on the place where the open step waits (decision 3 bullet 5): `drawCuePin` takes `k` but nothing on the world map calls it; `session.cuePin` already carries `place` | `src/ui/mappin.js:12`, `src/ui/territorymap.js`, `src/worldwalk/scene.js` / `input.js`; test `test/cuepin.test.js`; pictures at phone size | 3 | the last item of the owner's pin decision |
| D | `cue-finds-stage-places` | **DONE in slice 4b**: Twinkles on the six find spots of Jungle, Snowville and Treehouse, exactly as `reeffinds.js:70` does (a spot table plus one `findMarks` call; each has a `*findsplan.js`). Remaining: House, Farm, Fair, Lighthouse, Moon, Roofs (gap F) | Done. | 2 | same pattern as Reef and Crystal, three places in one pass |
| E | `cue-errand-kinds-fix` | make brave and stalk follow the table: no Twinkle on the brave far mark (`brave.js:91`), and decide stalk's prey (`stalk.js:111`) to match jobs' hunt | `src/errands/brave.js`, `src/errands/stalk.js`, `test/` errand cue test | 1 | tiny, removes two wrong-kind marks |
| F | `cue-finds-other-places` | Lighthouse, Moon and Roofs finds (they are found by standing still, like Reef's): decide, then Twinkle the spots. **Needs the owner's yes** because the spec lists only four places for finds | `src/world/lighthousefinds.js`, `moonfinds.js`, `roofsfinds.js`; House/Farm/Fair later | 2 | closes finds; hold until the owner says whether all finds are marked |
| G | `cue-retire-old-looks` | after #573 merges and the owner is happy: delete the `!cuesOn()` branches and the "?cues=1" comments (38 sites in 23 files, about 107 comments), then drop the flag test seams | `grep -rn "!cuesOn()" src`, `src/cues.js`, `docs/*` | 3 | the spec says "the flag goes on and the old constants go"; do last, one file group at a time to avoid `src/world/` conflicts |

Seven jobs. Suggested order: **A, B, D, E** (independent, can run together), then **C** (needs pictures), **F** after an owner decision,
**G** last. The one question for the owner: should *every* find in the game get a Twinkle (gap F), or only the four the spec named?

## 7. How this was checked

Greps of every consumer named in the brief; a script over `src/jobs/places/*.js` (48 recipes, 22 places, equal to `PLACE_LOADERS`) and over
`src/errands/spots.js` (22 rows); reading each story's `cue()`; the `*finds.js` importers searched for a cue reference. Not checked:
pictures (none needed), the full decoration pass row by row, and whether the 6 find systems in gap D/F have spots that fit a Twinkle's
20 m range (the build jobs check that).
