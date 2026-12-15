# Review: which blind-test failures of the place jobs are fixed, being fixed or still open? (2026-12-11)

Scope: every step that `docs/jobs-blindtest.md` round 3 (line 202 on: Docks, Reef, Woods) grades FAIL or PARTIAL. The later wave tables (2026-11-30) and the 2026-12-04 section are outside this review. No code, test or look changed.

## How this was checked, and its limit

I read the job recipes on `main` (`src/jobs/places/docks.js`, `reef.js`, `woods.js`), their `git log`, the E-button prompt ladder (`src/game/interactprompts.js:664`), `docs/cue-coverage.md`, and `gh pr list --state all --search clarity`. The scorecards in `~/tripq/out/job-clarity/` and `~/tripq/out/story-clarity/` could not be read (no permission in this session), so they are skipped. **There has been no new blind re-test since round 3.** "Fixed" means a merged change that removes the cause the round-3 table named. It is a reading of code and PR titles, not a new player's answer.

Two changes since round 3 touch most steps, so they are named once:

- **A. The job card names the verb** (`b473a966b`, 2026-12-10, "One button: E does the hop or climb, and the job card says what to do next"). Every step's `kidSays` now says what to do ("Creep up slowly, then E to catch the mouse", "Stand still to sniff", "Go to both lit border posts", "Hold jump to float up to the divers"). Round 3's PARTIALs were mostly "right place, verb not read", and the goal line was part of what the test players read, so this probably lifts many of them. No player has checked it.
- **B. Bystander prompts are hushed during a job step** (`interactprompts.js:664`, `s.job.hush`, plus `lift` so E does the climb). This answers round 3's "the E prompt for the neighbouring cat out-shouts the crane".

## Table (round-3 verdict | now)

"Now" is one of: **fixed by PR**, **open PR**, **text only** (only change A: the verb is named, nothing shows it), **nothing**. No open PR targets any of these steps.

### Docks

| job and step | round 3 | now |
|---|---|---|
| sardine 1 sneak | PARTIAL | **text only** (A); the light pools and the fishmonger's look cone already existed |
| sardine 3 carry (the crane) | FAIL | **fixed by B** (neighbour prompt hushed, E climbs, "Take it up the crane. E to climb"); crane light shaft, stair glow and call rings existed since `cb9e01b5d` (2026-11-29). No clarity PR names this step, so re-test it live |
| key 1 search, 2 follow, 3 hunt | PARTIAL | **text only** (A); the rat pauses and looks back since `cb9e01b5d` |
| key 4 carry | PARTIAL | **fixed by #672** (key visible when the rat is caught, the barge door it opens) |
| kitten 2 carry | PARTIAL | **fixed by #1330** (mother, kitten and way home can be seen) |
| kitten 3 carry | PARTIAL | **fixed by #1330** |

### Reef

| job and step | round 3 | now |
|---|---|---|
| hatchling 0 listen | PARTIAL | **nothing** (the goal line names the seaweed; Sela is still not shown) |
| hatchling 2 follow | PARTIAL | **text only** (A: "Swim slowly after the little turtle") |
| hatchling 3 lead | PARTIAL | **text only** (A: "Swim to Sela. The little turtle follows") |
| camera 0 listen, 1 sneak | PARTIAL | **text only** (A); no den or octopus cue |
| camera 2 carry (lilac glass) | FAIL | **fixed by #1336** (the lilac glass and the divers can be seen, the next step is marked) |
| camera 4 reach | PARTIAL | **fixed by #1336 and A** ("Hold jump to float up to the divers") |
| lanterns 2 lead | PARTIAL | **text only** (A: "Swim close to the sleeping fish"); #1335 made the lantern lights work again |
| lanterns 3 repeat | PARTIAL | **text only** (A: "Touch the lanterns in the order they lit"); #1335 lights |

### Woods

| job and step | round 3 | now |
|---|---|---|
| kitten 3 lead | PARTIAL | **fixed by #1331** (kitten seen in the hollow and on the way home, mother in view at the end) |
| border 1 listen | PARTIAL | **text only** (A: "Stand still to sniff. Follow the purple paw prints") |
| border 2 sneak | PARTIAL | **text only** (A: "Creep behind trunks while it looks away") |
| border 3 search | PARTIAL | **text only** (A: "Go to both lit border posts") |
| elders 0 listen | PARTIAL | **nothing** (right way, no named place; the goal line says "the mouse under the light") |
| elders 1 hunt | PARTIAL | **text only** (A: "Creep up slowly, then E to catch the mouse") |

Both round-3 FAILs (sardine 3, camera 2) are now fixed on main. Open clarity PRs (#1349 Park picnic, #1283 Snowville story) and #1406 (a trouble that has to wait says so) touch none of these steps. #1222 (play-test every area) is the only open item that could re-test them.

## Checked, nothing found

- No round-3 step is a dead end on main: each still has a goal line, sound, beacon and a notice state.
- The PASS steps (Docks sardine 0 and 2, kitten 0 and 1, key 0; Reef hatchling 1, camera 3, lanterns 0 and 1; Woods kitten 0 to 2, border 0, elders 2 and 3) are unchanged in meaning.
- No open clarity PR touches the three recipe files.

## Real targets for the clarity lane (nothing but words so far)

1. `clarity-woods-border-sneak-sniff`: border steps 1 to 3. Show the standing-still scent in a still, show cover behind the trunks as a mark, and show two posts, not one, at the marking step.
2. `clarity-reef-hatchling-lead`: hatchling 0, 2, 3. Show Sela at the arch from the first step, the turtle waiting and following, and a mark at Sela for the hand-off.
3. `clarity-reef-lanterns-wake-and-order`: lanterns 2 and 3. Show the sleeping fish as the thing to wake and lead, and the touch order as marks.
4. `clarity-reef-camera-den-sneak`: camera 0 and 1. Show the den and the octopus as the first target, and mark the creep.
5. `clarity-woods-elders-first-step`: elders 0 (a named, marked place) and 1 (the stalk read from a still: the mouse freezing).
6. `clarity-docks-key-search-follow-hunt`: key 1 to 3 (check each hole, follow slowly, stalk). Only if a re-test still fails them after change A.
7. `blindtest-round-4-docks-reef-woods`: a fresh round over these steps from goal line, picture and sound, to turn every "text only" into PASS or FAIL. This is the cheapest way to learn which of 1 to 6 are real, so run it first.

The doc's own watch list (sardine 3, camera 2, kitten 2 and 3, border 3, woods kitten 3) is now answered on paper by A, B and PRs #1330, #1331 and #1336. A child playing it live is still the proof.
