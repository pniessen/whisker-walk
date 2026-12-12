# Review: the open clarity pull requests read together, 2026-12-11

Seven open clarity PRs, each fixing one place's job or story, read as one set against `main` at `6da3bef0d`. Report only: no code was changed.
The earlier review (`docs/reviews/2026-12-10-clarity-stories.md`) covered the stories' scorecard fixes; this one covers the PRs as built.

| PR | Branch head | What | Against `main` |
|---|---|---|---|
| #1336 | `54c098ba3` | Reef camera job: lilac glass, camera, divers | merges |
| #1334 | `0c01cc8bf` | Lighthouse glasses job | merges |
| #1333 | `50296341b` | Neighbourhood gate job: key, gate leaf | merges |
| #1331 | `f0e62f98c` | Woods lost-kitten job | merges |
| #1330 | `ba8b94383` | Old Docks kitten job | merges |
| #1326 | `56fcda3ac` | Crystal Cave bat job | merges |
| #1283 | `a664fd0f9` | Snowville hearth warm-up (**CI red**, finding 9) | merges |
| #1247 | `21ed2fd63` | Whoever you help stays in sight (`fix-reunion-motherly`) | **conflicts** (`live.js`, `notice.js`) |
| #1308 | `64839a86e` | Errands: no "take me" star after done or during a job | merges |

**The brief says #1247 and #1308 are merged. Both are still open** (`gh pr view`: `OPEN`, `mergedAt: null`). #1247 is an old branch: it conflicts with `main`
itself in `src/jobs/live.js` and `src/jobs/notice.js`, and with three of the seven (see "Files edited by more than one PR"). So "must agree with them" below
means "must agree with them once they land". Line numbers are at each PR's head. Merge checks were done with `git merge-tree` (no worktree touched); finding 5
was reproduced by running `test/jobskey.test.js` with #1333's two `src/` files in place (it passes, with the key and the pin unchanged). The other findings
come from reading the code; nothing was played, so every "what a child sees" is read, not seen.

Static gates were not re-run per PR (no check is failing on any of them apart from #1283's `test (5)`).

## Findings

Severity: **high** breaks play for many players; **medium** a player can get stuck or sees something clearly wrong; **low** rare, cosmetic, or a cost with no visible effect.

| # | PR | Where | What is wrong | What a child sees | Severity | Status |
|---|---|---|---|---|---|---|
| 1 | #1333 | `src/jobs/places/neighborhoodacts.js:421` (`hoodHand`), `neighborhood.js:156`, `:175` | The two new columns (over the key in step 2, riding on her in step 4) are the job kit's shafts. With the cue kit loaded they are built `cued: k.cue`, and `fx.js:85` then switches off every layer of the shaft ("the Pillar is then the only column"). `spot` does the same through the shared `shaft` fx. No Pillar is put in their place. The tests cannot see it: the test rig loads the cue kit, layers are not in the scene graph, and the new test only checks that `spot` has one entry and that `fx` names `hood-hand`. Step 4's column is also not tied to the key: drop the key and it stays on her. | In the default build: no column over the key, none on her back with the key in her mouth. What the PR describes shows only with `?cues=0` or when the cue chunk fails to load. (The bigger key and the Twinkle on it are real: `KEY_AT` is 1 m from step 2's zone, so the kit's `near` rule marks it.) | medium | Reported |
| 2 | #1326 | `src/jobs/places/crystalacts.js:283` | Step 4 builds its own Pillar at once, 12 m tall, at `MOTHER_AT`, and does not look for another. The job kit's help ladder (`cuejob.js` `hooks.pillar`, after 45 s or on a meow) puts its own 24 m Pillar at `step.where` (the arch, 0.65 m away). The design says a job's Pillar comes after the wait or when asked; this one comes at once, in a different way from #1336's (finding 3). | After 45 s (or a meow) two gold columns stand almost on top of each other at the arch, one half the height. "At most one in view" is broken. | low | Reported |
| 3 | #1336 | `src/jobs/places/reefacts.js:577-578` (`droppedCamera`), `:604` (Pillar), `:621-622` | Next-step marks built by hand, in a different way from #1326's. (a) Step 3's Pillar is made at once in `glassbeam.enter` and keeps itself single by scanning `scene.children` for another `cue:pillar` every frame (finding 12), where #1326 does no check at all. (b) Step 4 draws its own white beam (`light.scale.set(1, 12, 1)`, a hand-made 12 m column) and a pulsing glow over the camera on the sand, instead of the shared Twinkle (the kit already stars the item) or Pillar. | A white column over the camera, beside the kit's gold Twinkle, then a second gold column once the ladder's Pillar comes. The cue language says "go here" is one light, one look. | low | Reported |
| 4 | #1330, #1326, #1331 | `src/jobs/jobflag.js:31`, `test/jobskey.test.js:9` | All three set `JOBS_KEY` `j31` to `j32` and pin their own hash (`1d8fd37e`, `98991ac0`, `9498efc7`). The `jobflag.js` line is identical in all three, so git merges it clean; only the `PINNED` line conflicts, and re-pinning on top of `main` makes the test pass **without a bump**. Two different recipe lists would then both be called `j32` on two deploys. | In a room, two devices on consecutive builds (the iPad refresh is manual) both say `j32` but deal different Docks, Crystal or Woods jobs, so they can disagree on the job or its steps. | medium (rooms only) | Must resolve at merge |
| 5 | #1333 | `test/helpers/jobtools.js:31` | The jobs key test loads 20 of the 22 `JOB_PLACES`: `neighborhood` and `fair` are missing, so the pin cannot see their recipes. #1333 changes the gate recipe (a `spot` and two `fx` lists) and passes with `j31` and the old pin (reproduced). It is not the PR's fault, but it is how a recipe change went in without a bump. | Same as 4, for the Neighbourhood gate. | low (rooms only) | Reported |
| 6 | #1331, #1247 (and #1336) | `src/jobs/places/woodsacts.js:479-481`; `src/jobs/live.js` (`tickJob`) in #1247 | Call rings are made at the groom moment and updated only inside the ending's own `update`. Once #1247 lands the ending is kept to the end of the walk but `update` stops being called after the shot (`tickJob` runs `ending.update` only while `endingLeft >= 0`; afterwards only `stay.idle`). The rings freeze mid-pulse and stay. `callRings(..., { job: true })` also beats every other ring set for the single ring slot (`cuemarks.js` `better`). Same class: #1336's photo camera and the divers' `size`/`wave` hooks are only cleared in `dispose`, which #1247 postpones to the walk's end (probably intended, but the camera prop and flash are then updated by nobody). | A pale ring stuck on the ground under the mother for the rest of the walk, and other callers' rings (within 15 m) held back. Today, alone, the rings end at 3 s with the ending. | medium (after #1247) | Reported |
| 7 | #1247 | `src/jobs/live.js`, `notice.js` (vs `main`); `reefacts.js`, `lighthouseacts.js`, `woodsacts.js` (vs #1336, #1334, #1331) | Stale branch with conflicts; it rewrites the same endings (`kittenEnding`, `photoEnding`, `purrEnding`) that three clarity PRs add marks to. Its new `reunion()` replaces the whole grooming block in `kittenEnding` where #1331's rings sit. #1330, #1326 and #1333 touch other parts of their files and auto-merge with it. | Nothing yet. A wrong resolution drops the rings, the glasses flight or the camera hand-over silently. | medium (process) | Must resolve before merge |
| 8 | #1283 | `src/world/snowvillewingwords.js:14` | The new line hard-codes "press E": "Tilly waits by the fire. Stand close, or press E." The project's convention for a prompt is a touch/keys pair (`two(...)` in `tutorialwords.js:59-125`) or the `{act}` token the job cards use. It is shown on a second ask through the cue engine's `line`. | A phone or pad child is told to press a key they do not have. | low | Reported |
| 9 | #1283 | CI `test (5)`: `test/lazybuild.test.js`, "start-up is within the recorded figure" | Red on the latest commit: 613.425 against the recorded 613.42. Either the new line in the start-up words table or the branch being behind `main`. Not for re-recording in the PR (score files are the merge queue's). | Nothing; blocks the merge. | low | Reported |
| 10 | #1331, #1334, #1336 | `src/carryfit.js:54` (`ownFit`); `lighthouseacts.js:236-240` (own size given back, then scaled); `reefacts.js:587` (`jobBig`, multiplied once, never given back) | Three different ways to draw a carried job item bigger than carryfit's measure. 2026-12-10 code review carry-forward 6 (carryfit re-measures a boosted item and records it as its own size) is still open, and now there are three more resizers in front of it. Possible, not reproduced. | A carried camera, glasses or kitten that jumps in size on pick-up or put-down. Needs the pictures the PRs do not have. | low | Reported |
| 11 | #1336, #1326, #1334, #1333, #1331, #1283 | `reefacts.js:586-590`; `crystalacts.js:127-129`, `:194`; `lighthouseacts.js:335-342`; `neighborhoodacts.js` `makeLeaf`; `woodsacts.js` `sideView`; `snowvillewinglive.js:252-256` | Every new hand-made motion reads the in-game "reduced motion" switch only (`settings.js:16`, `walk.js:434`); the device's own setting is not folded in. The shared marks (Twinkle, rings, burst) do go through `stillMotion`. Pulsing: #1336's camera flash and the octopus eyes, #1326's drift lift and Lumi's flare. Same class as finding 7 of the 12-10 stories review. | A flash, a swing or a glasses flight for a child whose device says "Reduce motion". | low | Reported |
| 12 | #1336, #1334 | `reefacts.js:585`, `:621`; `reefdiverslive.js:43`, `:71`; `lighthouseacts.js:230`, `:304-311` | Made every frame: `scene.children.some(closure)` over every child of the Reef scene (621); `list.find(closure)` (585); a template string in the reduced-motion path (`pinKey`); an object per frame for `sparkle.show('glasses-glint', {x,y,z})` while the cue marks are on (230); two `Vector3` per call in `faceSpot`, called every frame during the 1 s glasses flight (304-311). Same class as finding 8 of the 12-10 code review. | Nothing directly; garbage collection on older iPads. | low | Reported |
| 13 | #1333 | `neighborhoodacts.js:406` | `k.sparkle.show('hood-keyglint', ...)`: the cue kit's sparkle (`quietSparkle`) only draws ids listed in `GLINTS` (`cuejob.js:30`), so with the cue marks on it is a dead call; with `?cues=0` step 3 gets this glint on top of the one `kindslive.js` already draws. #1334 added `GLINTS` for exactly this; #1333 did not use it. | With `?cues=0`, two stars on the key in step 3. | low | Reported |
| 14 | #1330 | `src/jobs/places/docks.js:191` | The step-4 rings come from a fixed `ringAt` at the bridge end, though the mother only runs there from the handoff. The cue language keeps rings for a character calling ("never a goal on the ground with nobody there"). The PR's own test says "rings on the mother". | A second or two of rings on empty planks before she arrives. | low | Reported |
| 15 | #1330, #1326, #1333, #1334, #1331 | `test/jobsdocks.test.js` (new `it`), `jobscrystal.test.js`, `jobsbatcha.test.js`, `jobslighthouse.test.js`, `jobswoods.test.js` | Tests assert behaviour (no new test reads source), but several only pin data: #1330 checks `ringAt` and `pools` on the recipe, not that rings or a pool appear; #1333 checks `fx` names (how finding 1 slipped through). The `?cues=0` paths of #1326 (no Pillar), #1331 (`buildRings` ending) and #1334 (old sparkle glint) are not run: the shared rig has the cue kit loaded by default. Only #1336 runs both. | Nothing now; a later change to the off path would not be caught. | low | Reported |

## Files edited by more than one PR

| File | PRs | Merge result |
|---|---|---|
| `src/jobs/jobflag.js:31` | #1331, #1330, #1326 | Same line, same value: merges clean, which is the problem (finding 4). |
| `test/jobskey.test.js:9` | #1331, #1330, #1326 | Conflicts for every pair (`PINNED`). |
| `src/types/jobs.d.ts` | #1331 (`paces`), #1330 (`wait`), #1326 (`rest`, `soften`, `shine`) | Different lines: merges clean. |
| `src/jobs/places/reefacts.js` | #1336, #1247 | Conflicts. |
| `src/jobs/places/lighthouseacts.js` | #1334, #1247 | Conflicts. |
| `src/jobs/places/woodsacts.js` | #1331, #1247 | Conflicts. |
| `src/jobs/places/crystalacts.js`, `docksacts.js`, `neighborhoodacts.js` | #1326 / #1330 / #1333, each with #1247 | Different hunks: merge clean (but see finding 6 for the meaning). |
| `src/jobs/live.js`, `src/jobs/notice.js` | #1247 and `main` | Conflicts today. |
| `src/jobs/cuejob.js` | #1334 only | Nobody else edits it. |
| `src/carryfit.js`, `src/jobs/itemmeshes.js` | #1331 only | Nobody else edits them. |

The six job PRs touch six different place files each, so none of them clash with each other except in the three shared files above.

## Recommended landing order

1. **#1308**: small, errands only, merges clean, no overlap.
2. **#1283**: its own Snowville files. Merge `main` first to clear the red `test (5)` (finding 9); fix the "press E" line (8).
3. **#1330**: the smallest of the three key-bumpers. It goes first and keeps `j32`.
4. **#1326**: take `main`, bump to `j33`, re-pin, and drop or share its Pillar (2).
5. **#1331**: take `main`, bump to `j34`, re-pin. It must land before #1247 (woodsacts).
6. **#1333**: after fixing finding 1; no key bump needed today, but see 5.
7. **#1336** and **#1334**: no key change, no overlap with each other; both before #1247.
8. **#1247 last**: it needs a rebase onto `main` anyway (live.js, notice.js), then reefacts, lighthouseacts and woodsacts by hand, and a re-check of finding 6. If the merge queue is used, one train with the three key-bumpers and a single bump is less work than three re-pins.

## Checked, nothing found

- **Shared builders.** #1334 extends the shared Twinkle through `GLINTS` (size 0.8); #1330 and #1326 use the shared `callring` and `lightpool` step fx (`ringAt`, `pools`); #1331's ending rings use `callRings`; #1336 and #1326 use `pillar` from `cuesigns.js`. None re-implements a Twinkle, a paw trail or a ring set.
- **Chunk placement.** `fx.js:19` already imports `callRings` from `cuesigns.js`, so `pillar` and `callRings` imported into `reefacts.js`, `crystalacts.js` and `woodsacts.js` stay inside the lazy jobs chunk; no start-up growth from them. File sizes: all new totals are under 800 lines and none of the files is in `filesize-baseline.json`.
- **`?cues=0` and a cue chunk that fails to load.** #1336, #1326 and #1333 test `k.cue`, which is false in both cases, so they fall back to the old columns and no Pillar. #1334's `glint` falls back to the old sparkle at 0.4 s and the old sparkle accepts the new id. #1331 tests `cuesOn()` instead of `k.cue` (inconsistent, harmless: the builders are static imports).
- **Marks left behind.** #1336's Pillar, camera flash and beam, #1326's Pillar (`exit`), #1334's glint (`exit`) and keeper's glasses pair (`freeProp` on the ending), #1333's key, shaft and gate leaf, and #1331's rings are all disposed on step exit or ending dispose, and the new tests check "nothing left behind" for #1333, #1326 and #1334. `makeDivers.dispose` clears `h.diver`, so the divers' `size` and `x`/`z` do not outlive an abandoned Reef job.
- **Words.** Only #1283 adds a line; it is in the area's table (`WING_LINES`) and goes through `phrase()`. No PR builds HTML; all the others add no words (their tests pin the old words).
- **Screen readers.** No new DOM in any of the seven. The new marks are 3D only, like every existing mark, so they say nothing to a screen reader; that is the open row 6 of `2026-12-10-a11y-new-screens.md` and it is neither made worse nor fixed here.
- **Tests.** No new test reads source text (`readSource` / `readFileSync`: none in any of the seven diffs).
- **Sizes of the Twinkle and limits.** Nothing raises `STARS`, `STAR_RANGE` or `RING_RANGE`; the new job Twinkles carry `job: true`.
- **#1308 and the seven.** `markTakes(job)` hides the errand star while `session.job.active`, `busyOwn` or `glimpseHold` is set; every PR's mid-job camera glance runs inside an active job, so they agree.
- **#1330's wait.** `lookAt(null)` is safe in all three actor kinds; the 2 s wait cannot be skipped by picking up the kitten (the item stays hidden until it has landed).
- **#1283's flare.** `answer` is set only when `tilly.step({ kind: 'warm' })` took, falls to zero, and the windows and flame drop back (test covers both motion settings). `audio?.purr?.` is optional-chained.
- **No save change, no new place, no step order change** in any of the seven. (`JOBS_KEY` is the room-capability key, not a save key.)

## Suggested fix jobs

Each can go into its PR before it merges.

| Name | Files | Done when |
|---|---|---|
| `gate-columns-cued` (1, 13) | `src/jobs/places/neighborhoodacts.js`, `neighborhood.js`, `test/jobsbatcha.test.js` | With the cue kit loaded, the key in step 2 and the carried key in step 4 show one of the shared marks (Twinkle or `pillar`), not a hidden shaft; the step-4 mark goes when the key leaves her mouth; `hood-keyglint` is in `GLINTS` or gone; a test counts visible marks with the kit on and off. |
| `one-pillar-at-once` (2, 3) | `src/jobs/cuejob.js`, `reefacts.js`, `crystalacts.js`, `test/jobsreef.test.js`, `test/jobscrystal.test.js` | One place decides when a step's Pillar comes early (a step option read by `cuejob.js`), builds it, and dedupes against the ladder's; #1336's scene scan and #1326's own Pillar go; the Reef camera's white beam becomes the shared Twinkle; a test with the ladder forced up shows one `cue:pillar`. |
| `jobs-key-bump-once` (4, 5) | `src/jobs/jobflag.js`, `test/jobskey.test.js`, `test/helpers/jobtools.js` | Land in the order above with `j32`, `j33`, `j34` (or one bump for the train); `neighborhood` and `fair` are added to the helper's list and the pin re-recorded once, with `main`'s own `JOBS_KEY` read in a test so a missed bump cannot pass. |
| `woods-rings-after-stay` (6, 7) | `src/jobs/places/woodsacts.js`, `reefacts.js`, `lighthouseacts.js`, `src/jobs/stay.js` | After #1247 is rebased, the rings and the camera hand-over keep updating (or end) when the ending's `update` stops; with the ending alive no ring set is frozen; a test runs the ending to its end plus 10 s and counts ring opacity changes. |
| `hearth-line-keys` (8, 9) | `src/world/snowvillewingwords.js`, `snowvillecue.js`, `test/snowvillewing.test.js` | The line is a touch/keys pair (or has no key named); `test (5)` green after merging `main`. |
| `carried-item-scale` (10) | `src/carryfit.js`, `lighthouseacts.js`, `reefacts.js`, `woodsacts.js`, `test/carryfit.test.js` | One `userData` convention (own size, boost) read by carryfit; the three PRs use it; a test picks up and puts down each of the kitten, glasses and camera and the size is the same each time. |
| `job-device-reduced-motion` (11) | `src/jobs/live.js`, `src/jobs/notice.js`, the place `*acts.js` files | The `reduced` the jobs read is `stillMotion(inGame)`; a test with the device preference on shows the new flashes, swings and flights still. |
| `clarity-frame-allocs` (12) | `reefacts.js`, `reefdiverslive.js`, `lighthouseacts.js` | The per-frame closures, strings, object literals and `Vector3`s are made once; an allocation count over 120 frames is zero for these paths. |
| `docks-rings-follow` (14, 15) | `docks.js`, `test/jobsdocks.test.js`, `jobscrystal.test.js`, `jobslighthouse.test.js`, `jobswoods.test.js` | The step-4 rings follow the mother's actor; each new test also runs with `setCuesForced(false)`; the Docks test counts the rings and the pool in the scene. |

