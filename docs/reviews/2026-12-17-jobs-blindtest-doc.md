# Review: which blind-test findings in docs/jobs-blindtest.md are fixed, and which still stand? (2026-12-17)

Scope: the nine Docks, Reef and Woods place jobs, every step that round 3 of `docs/jobs-blindtest.md` (line 202 on) grades FAIL or PARTIAL: 23 rows (Docks 8, Reef 9, Woods 6). Round 3 is the last blind round, so its table is the one to compare with. The wave tables (2026-11-30) are out of scope. This is a follow-up to [the 2026-12-11 review](2026-12-11-jobs-blindtest-doc.md). Docs only: no code, test or look changed.

## How this was checked, and its limits

- **No new blind re-test since round 3.** "Fixed" means a merged change that removes the cause the round-3 table named. It is a reading of code, tests and PRs, not a new player's answer.
- **The evidence folder is not here.** The doc cites `.superpowers/sdd/2026-11-29-place-jobs/blind/`; it is not in this checkout (there is no `.superpowers/` at all). I did not recreate it, so the answers behind the grades cannot be re-read.
- **`test/jobsblindfix.test.js` pins none of these nine jobs.** It is the fix pin for the 2026-12-04 blind test of the 20 newest place jobs (fair, river, roofs, gorge, house, park, pines and so on). The proof for the nine below is `test/jobsdocks.test.js`, `jobsreef.test.js`, `jobswoods.test.js` and `jobskey.test.js`.
- **The clarity scorecard is old.** `~/tripq/out/job-clarity/scorecard.md` was written on 2026-12-08 (still pictures, 187 steps). It predates every clarity fix merged since (#672, #1330, #1331, #1335, #1336), so its rows show the "before" for those and a current "before" only for the steps nothing has touched. Its step numbers run from 1 and include the final delivery step; the blind test numbers from 0.
- `docs/job-premises/` has no premise for any of the nine (it holds `town.md`, `fair-roofs.md`, `clan.md`), so there is nothing to compare there.
- Recipes now live in `src/jobs/places/docks.js`, `reef.js`, `woods.js` (since `9850087ef`), and their step effects in `docksacts.js`, `reefacts.js`, `woodsacts.js`.

Two changes since round 3 touch most steps, named once (both as in the 2026-12-11 review):

- **A. The job card names the verb** (`b473a966b`): every step's `kidSays` now says what to do, for example `woods.js:166` "Creep up slowly, then E to catch the mouse", `woods.js:131` "Go to both lit border posts", `reef.js:136` "Hold jump to float up to the divers". Round 3's PARTIALs were mostly "right place, verb not read", so this probably lifts many. No player has checked it.
- **B. Bystander prompts are hushed during a job step** (`src/game/interactprompts.js:243,271`, the `hushed` flag; `:667` `lift`, so E does the climb), plus the `docks-hush` and `clearzone` effects on every Docks step. This answers round 3's "the neighbour's E prompt out-shouts the crane".

## What changed since the 2026-12-11 review

Only one thing: **#1575** (open, Docks sardine clarity) is now the open PR for part of the sardine job. Everything else is as on 12-11. I re-checked each cited fix on `main` (HEAD 2026-12-18): the recipes and effects named below are all still there.

Status words: **fixed on main** (cause removed, cited), **open PR** (number), **text only** (only change A: the verb is named, nothing shows it), **still open** (nothing shows it). "Scorecard" says whether `scorecard.md` already has a row for the step.

## Docks (8 rows)

| job, step | now | proof | scorecard row |
|---|---|---|---|
| sardine 1 sneak | **text only** | A (`docks.js:63` "Creep to the crate while the man looks away"). The light pools, the fishmonger's look cone (`docks-tell`, `docksacts.js:319`, `docks.js:64`) and the glowing crate already existed in round 3. #1575 does not change this step's cue. | docks-sardine step 2: B PARTIAL, C PARTIAL |
| sardine 3 carry (the crane) | **fixed in part on main; open PR #1575** | Neighbour prompt hushed and E climbs (B); crane shaft, stair glow, call rings at `docks.js:77-80`, pinned `jobsdocks.test.js:787`. Still missing on main: the carried sardine cannot be seen in her mouth. #1575 adds that (`sardineCarried`) and marks the crane. | docks-sardine step 3: B PARTIAL, C FAIL ("sardine not visible in mouth; nothing points up to the crane") |
| key 1 search | **text only** | A (`docks.js:117` "look in every hole"); rats peek from the holes (`docks.js:115,118`) | docks-key step 1: all PARTIAL |
| key 2 follow | **text only** | A (`docks.js:126` "Walk, do not run"); the rat carries a big gold key and pauses (`docks-rat-glint`, `docksacts.js:249`, `docks.js:127`) | docks-key step 2/3: PARTIAL (rat tiny at the end of the run) |
| key 3 hunt | **text only** | A (`docks.js:135` "Creep close, then E"); rat sits in a light pool (`docks.js:133,136`) | docks-key step 4: B FAIL, C FAIL, pre-#672 |
| key 4 carry | **fixed on main (#672)** | Key shown when the rat is caught, locked barge door marked: `docksacts.js:272` (`keyDrop`), `:348` (`bargeLocked`), `docks.js:141-144`. | docks-key steps 4 and 5 FAIL / PARTIAL, before the fix |
| kitten 2 carry | **fixed on main (#1330)** | Kitten under a short column at the crate foot, ring of sparkles down from the roof: `docks.js:183-186`; `jobsdocks.test.js:788` (`stairglow`). | docks-kitten step 2: C FAIL, before the fix |
| kitten 3 carry | **fixed on main (#1330)** | Column and call rings over the mother at the bridge end: `docks.js:191-194`. | docks-kitten step 3: C FAIL ("mother not in view"), before the fix |

## Reef (9 rows)

| job, step | now | proof | scorecard row |
|---|---|---|---|
| hatchling 0 listen | **still open** | `reef.js:52` names the seaweed where the turtle looks; Sela is still not drawn at the arch (the actor is a `reef-lure`, `reef.js:53`). | reef-hatchling step 1: A PARTIAL, B FAIL |
| hatchling 2 follow | **text only** | A (`reef.js:69` "Swim slowly after the little turtle") | step 3: B FAIL ("little turtle hardly visible") |
| hatchling 3 lead | **text only** | A (`reef.js:78` "Swim to Sela. The little turtle follows") | step 4: B PASS (the end), step 3 covers the approach |
| camera 0 listen | **text only** | A (`reef.js:103`); `reef-trail` bubbles (`reefacts.js:406`) and a tall flash at the den (`reef.js:104`) | reef-camera step 1: all PARTIAL |
| camera 1 sneak | **text only** | A (`reef.js:112` "Sneak slowly round to the side of the octopus") | step 2: B PARTIAL |
| camera 2 carry (lilac glass) | **fixed on main (#1336)** | Lilac glass in its own tall shimmering column, the octopus reaches toward it: `reef.js:120-121`, `reefacts.js:622` (`reef-glassbeam`); `jobsreef.test.js:801`. | step 2/3 (C FAIL "lilac glass 20 m away"), before the fix |
| camera 4 reach | **fixed on main (#1336, A)** | Two big divers and a bubble column: `reef.js:136-137`, `reefacts.js:657`; `jobsreef.test.js:841`. | step 5: B FAIL ("no divers visible"), before the fix |
| lanterns 2 lead | **text only** | A (`reef.js:163` "Swim close to the sleeping fish"); the sleeping school is drawn (`reef.js:164`). Not made brighter or bigger. #1335 only fixed the lantern lights. | reef-lanterns step 2: B PARTIAL ("fish only a little brighter") |
| lanterns 3 repeat | **text only** | A (`reef.js:180` "Touch the lanterns in the order they lit"); the real corals show the order (`reefacts.js:446`, #1335). | step 3/4: PASS / PARTIAL |

## Woods (6 rows)

| job, step | now | proof | scorecard row |
|---|---|---|---|
| kitten 3 lead | **fixed on main (#1331)** | Kitten bigger in the hollow, carried kitten visible (`woods.js:80-82`, `woodsacts.js:367` `scruff`), mother in view at the end; `jobswoods.test.js:706-749`. | woods-kitten steps 3, 4: FAIL, before the fix |
| border 1 listen | **text only** | A (`woods.js:115` "Stand still to sniff"); scent cloud `woods-scent` (`woodsacts.js:184`). | woods-border step 2: C FAIL ("promised purple pawprints not visible") |
| border 2 sneak | **text only** | A (`woods.js:124` "Creep behind trunks while it looks away"); the stranger is drawn (`woods.js:132`). | step 3: PARTIAL |
| border 3 search | **text only** | A (`woods.js:131` "both lit border posts"); `woods-marks` (`woodsacts.js:242`). | step 4: B PARTIAL ("second post not in view") |
| elders 0 listen | **still open** | `woods.js:157` "Go to the mouse under the light"; step is already counted at the moment of noticing (scorecard repeat 2). | woods-elders step 1: B FAIL |
| elders 1 hunt | **text only** | A (`woods.js:166`); `woods-hunt` (`woodsacts.js:412`). The mouse-in-front and camp-light picture (elders 2, 3) went PASS in round 2. | step 2: B FAIL, C PARTIAL |

## Totals

Of the 23 FAIL or PARTIAL rows: **6 fixed on main** (key 4, kitten 2 and 3 at Docks; camera 2 and 4 at Reef; woods kitten 3), **1 fixed in part with an open PR** (sardine 3, #1575), **13 text only**, **2 still open** (hatchling 0, elders 0). Both round-3 FAILs (sardine 3, camera 2) have a fix on main; sardine 3's last gap is #1575's.

Open PRs that touch none of the rest: #1222 (play-test every area) is the only open item that could re-test them. #1575 touches only the sardine job.

## Still-standing findings: candidate L1 clarity jobs

Ordered by how little a still can say for them, and each a single PR in its own file set:

1. `clarity-docks-sardine-sneak` (sardine 1): show the fishmonger as the biggest figure, a lit look cone on the ground, the safe hiding place marked. Wait for #1575 to land first (same two files).
2. `clarity-woods-border-sneak-sniff` (border 1 to 3): show the standing-still scent as purple prints, cover behind the trunks as marks, and two posts in one picture at the marking step.
3. `clarity-reef-hatchling-lead` (hatchling 0, 2, 3): Sela drawn at the arch from the first step; the little turtle bigger and waiting; a mark on Sela for the hand-off.
4. `clarity-reef-lanterns-wake-and-order` (lanterns 2, 3): the sleeping fish bigger and brighter at the back of the cave; each lantern halo a different tint.
5. `clarity-reef-camera-den-sneak` (camera 0, 1): the den and octopus as the first target, the creep marked.
6. `clarity-woods-elders-first-step` (elders 0, 1): a named, marked place for the first step, and the freezing mouse for the stalk.
7. `clarity-docks-key-search-follow-hunt` (key 1 to 3): only if a re-test still fails them after change A.
8. `blindtest-round-4-docks-reef-woods`: a fresh blind round over the 14 "text only" rows, from goal line, picture and sound, to turn each into PASS or FAIL before spending 2 to 7. The cheapest way to learn which are real, so run it first. It needs a new evidence folder: the old one is not in this checkout.

## Checked, nothing found

- No step is a dead end on main: each still has a goal line, a sound and a beacon.
- The PASS steps of round 3 are unchanged in meaning.
- The three recipe files and their act files hold no conflict markers and no leftover of the round-3 hand-off bugs I could find by reading.
