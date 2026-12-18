# Review: which town job premises were built, and does docs/job-premises/town.md say so?

Checked at `2f8a02c2e` (main, 2026-12-17). Read only; nothing under `src/` or `test/` changed. Compared `docs/job-premises/town.md`
(from 2026-12-11 or older; its line 3 says "nothing is built") with `src/jobs/jobset.js`, `src/jobs/recipe.js`, `src/jobs/jobwords.js`,
`src/jobs/places/{neighborhood,park,seaside,house}.js` and their `*data.js` files, `src/placestory/list.js`.
Line numbers for `town.md` are before the status note added in this PR (which shifts them by 2).

**Result: all eight premises were built**, with the ids the doc gave. The doc still says none were.

## One row per premise

| Premise (town.md line) | Built? | Recipe | Verdict |
|---|---|---|---|
| `neighborhood-glasses` (17) | yes | `src/jobs/places/neighborhood.js:88-131`; row `jobset.js:25` | Steps match (listen, sneak, reach holding glasses, carry). Stats `stealth, courage` match (`neighborhood.js:90`). Premise text matches (`jobwords.js:150`). Coordinates **moved**: glasses (22.8, -23) not (23.5, -22.5) (`neighborhooddata.js:48`, comment says why); Grandpa (15.5, -22), lawn, kennel, fence top (18, -24, y 0.85) match. The dog is the job's own `hood-dog` (`neighborhoodacts.js:303`), not the world dog played as a watcher; the place story is told to keep quiet (`placestory/list.js:20`). |
| `neighborhood-gate` (27) | yes | `neighborhood.js:133-` (GATE `:137`); row `jobset.js:25` | Steps match (listen, reach through flap, carry grab, carry deliver). Stats `agility, senses` match (`neighborhood.js:139`). Premise text matches (`jobwords.js:152`). Flap (-9, 11) and boy (-7.5, 11) match. Key **moved** to (-10.9, 10.2) from (-10.4, 12.5): the old spot is inside the house's lot collider (`neighborhooddata.js:63`). |
| `park-feathers` (41) | yes | `src/jobs/places/park.js:90-134` (`FEATHERS_JOB` `:92`); row `jobset.js:25` | Steps match (listen, search two feathers, reach the rim, reach back). Stats `senses, heart` match (`park.js:94`). Premise matches (`jobwords.js:154`). Rim perch (2.8, 22.2, y 0.75) matches. **Moved**: girl (2.6, 17.2) not (2, 17.5); feathers at (-7, 18.5) and (-8.5, 12.8), not the pond shore spot (-14, 10), which was 20 m from the rim and broke the doc's own 15 m rule (`parkdata.js:10`). |
| `park-butterfly` (51) | yes | `park.js:136-` (`BUTTERFLY_JOB` `:139`); row `jobset.js:25` | Steps match (listen, follow, carry grab, carry deliver). Stats `stealth, heart` match (`park.js:141`). Premise matches (`jobwords.js:156`). Hat (10, -31) and meadow bench match. **Moved**: woman (-3.2, 12.6) by the bench at (-4, 14); the path is a ten-point list ending (10.8, -30.2) (`parkdata.js:25-29`). |
| `seaside-lunch` (65) | yes | `src/jobs/places/seaside.js:90-141` (`LUNCH` `:101`); row `jobset.js:36` | Steps match in kind (listen, wade, carry, carry). Stats `courage, agility` match. Premise matches (`jobwords.js:163`). **Changed**: the bag floats at (26, -2.5) in the walkable shallows, not at (31, -3) out in the sea, "so it needs no Sea Legs" (`seasidedata.js:42-43`); the step is a wade, not a swim. Fisherman (32, -10) matches. Three gulls circle, never dive (`seasidedata.js:51-55`). |
| `seaside-ball` (75) | yes | `seaside.js:143-196` (`BALL` `:155`); row `jobset.js:36` | Steps match (listen, hunt, reach; no carry, no `ball` item kind: `recipe.js:21` has none). Stats `speed, heart` match. Premise matches (`jobwords.js:165`). **Moved**: snags (7.6, -8.6), (-6.6, 10.8), (5.4, 19.2) and rest (4.2, 19.0) (`seasidedata.js:63-67`); the kids stand at (9.2, -3.4) and (12, -5.8) as the doc said. The job plays its own pair and ball while the world's sit out (`seasidedata.js:58-59`). |
| `house-robin` (89) | yes | `src/jobs/places/house.js:91-143` (`ROBIN` `:101`); row `jobset.js:36` | Steps match (listen, reach, lead, reach). Stats `heart, agility` match. Premise matches (`jobwords.js:167`). Landing (0.9, -7.6) matches. **Moved**: table is (-2.2, 10.4) not (-2.9, 10.6) (`housedata.js:65`). The world's robin sits out (`houseacts.js:418,438`). |
| `house-cheese` (99) | yes | `house.js:145-207` (`CHEESE` `:151`); row `jobset.js:36` | Steps match (listen, reach, hunt, carry). Stats `courage, speed` match. Premise matches (`jobwords.js:169`). Lamps (21.6, -1.6) and (28.4, -8.4) match. **Moved**: stair top (13.4, -5), cellar foot (21.4, -5, y -1.8) (`housedata.js:76-77`). Adds a 2.5 s `hold` on step 1 (`house.js:160`, `kinds.js:51`) that the doc does not know. |

## One row per stale general claim

| Claim (town.md line) | Verdict | Evidence |
|---|---|---|
| 3: "premises only; nothing is built" | **wrong** | All eight jobs exist: `jobset.js:25`, `:36`. Status note added at the top of `town.md`. |
| 3: "Two new jobs per place" | true, built | Four places, eight rows. |
| 6: STEP_KINDS are `listen reach sneak follow lead carry search repeat hunt wade` | true | `recipe.js:8`. |
| 7: retry kinds `sneak reach follow hunt` | true | `recipe.js:10` (`RETRY_KINDS`). |
| 8: "each job needs `<place>.job.<id>.premise` and `.finish` in both word sets" | **stale** | All sixteen keys exist, once, in `jobwords.js:150-170` (a single table, `LINES`, `:7`). No second table was found. |
| 8: premise lines are 90 characters or fewer, no series word | true | The eight lines in `jobwords.js` are 57 to 78 characters. The counts in the doc (78, 80, 71, ...) are those of the draft; finals read the same. |
| 9: "the recipes have no `stats` field yet" | **wrong** | The glasses, gate, feathers and butterfly recipes carry `stats` (`neighborhood.js:90,139`, `park.js:94,141`). The seaside and house recipes do not; their stats live only in `jobset.js:36`. |
| 9: stats of the existing jobs (seed Speed, Agility; picnic Agility, Speed; flag Stealth, Speed; toy mouse Heart, Stealth) | **wrong** | `jobset.js:28`: seed `speed, heart`; picnic `speed, heart`; flag `agility, speed`. `jobset.js:35`: toy mouse `stealth, senses`. |
| 9: "Nothing needs a stat level" | true | `seasidedata.js:42` (the shallows need no skill); the bag was moved into the shallows for it. |
| 10: "No new meshes. Item kinds used: glasses, key, hat, sandwich, cheese" | true | All five are in `ITEM_KINDS` (`recipe.js:21-22`). Beyond meshes, the jobs add actors (`park-girl`, `park-woman`, `park-butterfly`, `seaside-kid`, `seaside-ball`, `house-robin`; registered in the `*acts.js` files), so "no new meshes" holds only for items. |
| 11: coordinates are "the builder's to confirm" and each walked by a test | partly stale | Walked by `test/jobsbatcha.test.js` (neighborhood, park; named in `neighborhooddata.js:39`, `parkdata.js:1`), `test/jobsseaside.test.js`, `test/jobshouse.test.js`. Many were then moved (see rows above); the doc's numbers are the draft's. |
| 21: "On a job walk the yard's own chase sits out, as ... `neighborhood.js` `life({ jobActive })`" | **stale** | No `jobActive` in `src/world/neighborhood.js`. The job brings its own dog (`neighborhoodacts.js:303`) and `placestory/list.js:20` quiets the story's own use of the yard dog. |
| 21: "the dog's body from `src/yarddog.js`, played as a watcher with two looks" | partly true | Two looks and a watcher: `neighborhooddata.js:54` (`DOG_LOOKS`), `neighborhood.js:107`. |
| 45: "feathers sit in new spots, not the five `feather-*` collectibles (`park.js:465`)" | not checked | That is `src/world/park.js`, not this review's scope. |
| 79: "A carry would need the owner's OK for one new `ITEM_KINDS` entry" | true, unchanged | No `ball` kind exists. |
| 3 and the heading "(existing: ...)" lines | true | `neighborhood-seed`, `park-picnic`, `seaside-flag`, `house-toymouse` exist (`jobset.js:28,35`). |

## Checked, nothing found

- Every premise and finish key exists for all eight ids (`jobwords.js:150-170`).
- Every recipe's ending id and step kinds are in `STEP_KINDS`.
- Existing-job step lists in the "existing:" headers (seed: listen, follow, reach, carry; flag: listen, sneak, hunt, carry).

## Follow-up jobs

1. **town-doc-rewrite**: turn `town.md` into a record: built per job, final coordinates, "stats" read from `jobset.js`. Left out of this PR on purpose: the brief allows only the status note.
2. **seaside-house-recipe-stats**: the seaside and house recipes have no `stats` field while the four new town ones do; one source would be tidier. Owner's call.
