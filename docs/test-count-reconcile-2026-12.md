# Why the Vitest total fell by about 1,000 (Dec 10 to Dec 17)

Review finding 5 of `~/tripq/out/code-review/2026-12-17.md`. This page is documentation only: no code, test or baseline
file changed. Nothing here removes or lowers a test.

## Flagged for the owner (read this first)

**One removed test with no replacement, outside a test-diet PR.** `test/treehouse.contract.test.js` lost the test
"the firefly keeper is drawn 1.4 times larger (cell 31)". It was deleted in #1206 (commit `0a28b5165`, "Treehouse: warm windows
instead of a white-out, cats and villagers in the round, bats that read as bats"): the firefly keeper became one 3D mesh in
the round. The old test read her scale from the art cell; I found no test that asserts her size now.
CLAUDE.md allows a removal only in a test-diet PR. The owner should decide: restore a size check on the new mesh, or confirm
the removal was intended.

Every other fall is accounted for (below). Two more non-diet commits look like removals but are not:

- #1390 (`8cec49b9c`, the Gorge hanging bridge) dropped the "is drawn" ray test from `gorgehighlands.test.js` and wrote the
  same check for the bridge in the new `test/gorgebridge.test.js` (a new file, +160 lines).
- #650 (`577dd192b`, Old House toys) renamed "nine rows" to "eight rows" and changed what it asserts; #734 (`7c23c97fd`,
  cat kneading) split one test into two. Neither changes the count by removal.

## Result

Compared: `d5137c643` (the Dec 10 review's commit: 1,263 files) and `d081ed781` (`origin/main` when this job started: 1,317
files). The Dec 17 review ran at `995be32db`, which is 1,316 files and 28,059 tests; `origin/main` has since moved on to
`674965124` (not measured here). Between `995be32db` and `d081ed781` one test file was added (`worldwalk.geography`, 8 tests)
and 13 files changed; the other 22 tests of the 30 difference are in those 13 changed files (not broken down).

| Change, Dec 10 to `d081ed781` | Files | Tests |
|---|--:|--:|
| Dec 10 total | 1,263 | 29,047 |
| 26 test files deleted (`git diff` status D) | -26 | -233 |
| 80 test files added | +80 | +1,479 |
| 86 files whose count fell | (86) | -3,194 |
| 146 files whose count rose (new rows, new cases) | (146) | +990 |
| 1,005 files unchanged | (1,005) | 0 |
| **Now** | **1,317** | **28,089** |

Check: 29,047 - 233 + 1,479 - 3,194 + 990 = 28,089.

Test declarations (`it(`, `test(`, `.each`) in `test/` are nearly flat (347 then, 346 now) because most of the fall is one
declaration turned into many rows, not many declarations removed.

## Causes of the 3,194 lost in the 86 files (by main cause)

| Cause | Tests lost | Files |
|---|--:|--:|
| Diet step 6, table tests (a): near-identical rows folded into `rowsIt` / `describeRows` (#914) | 2,475 | 22 |
| Diet step 6, table tests (b): same, second batch (#935) | 670 | 35 |
| Diet step 7, source pins batch 1: pins dropped (DROP, a named test covers each) or folded into a pins table (#1086) | 48 | 28 |
| Gorge hanging bridge: the ray test moved to a new file (#1390) | 1 | 1 |

The "files" column counts files whose main cause is that row. The totals (2,475 + 670 + 48 + 1 = 3,194) match the fall.

These are the 86 counts in the first table below. The `.each` / loop rows still run in the folded tests; the diet PRs
(`docs/test-diet.md`, step 6) fold rows on purpose.

## Causes of the 233 in the 26 deleted files

- 227 tests in 24 files were folded whole into a container file by the diet step 5 PR (#925, `docs/test-diet-duplicates.md`).
  Found by exact name in the container, except the minimap and lighthouse ones noted in the table.
- 6 tests in 2 files (`summary-continue`, `walk.safety`) were pins that PR #1086 KEEPs and moved into the new pins tables
  (`ui.pins`, `safety.pins`). They are rows now, not dropped.

Grid sampling (`grid()`, default sample 12 when `WW_TEST_GRID` is unset) is on in both trees, so it is not a cause of the
change. Turning it on (`WW_TEST_GRID=full`) would add tests in the grid files (for example `cathats` 173 to 451,
`catsit` 38 to 58), but both trees sample alike.

## Method

- Per-file counts come from `npx vitest list --json` on each tree (batches of 110 files, `VITEST_MAX_WORKERS=3`). This lists
  the test cases vitest collects, `.each` rows and sampled grid rows included. Check: on the first 110 files the per-file counts
  match the JSON run of `npx vitest run` exactly (2,654 tests, same 110 files), and the Dec 10 tree lists 1,263 files and
  29,047 tests, the same as that review. I did not run a second full suite on the old tree; the full run is the PR's gate
  on the new tree (see the PR).
- Causes come from `git log` per file and per commit (test declarations and table-helper calls added and removed), mapped to
  the merge that landed each commit. Deleted files were matched to their containers by exact test name.
- Not checked: assertion by assertion, whether each diet fold kept every `expect` (rule (c) of `docs/test-diet.md`). This page
  compares test names and counts only.

## Per file: the 86 files whose count fell

Main cause = the one commit to the file that changed its count most.

## Fell files: every file whose count fell (86)

Main cause = the one commit to the file that changed its count most. Each cause is read from `git log` and the merge that landed it; "rows" means the old tests became rows of one table test (`rowsIt`, `describeRows`, `pinsTable`), so the rows still run.

| File | Dec 10 | now | fell by | Main cause |
|---|--:|--:|--:|---|
| `test/catmodel.test.js` | 494 | 112 | 382 | diet step 6 table rows (a), #914 |
| `test/foundspots.test.js` | 214 | 19 | 195 | diet step 6 table rows (a), #914 |
| `test/errandspots.test.js` | 203 | 14 | 189 | diet step 6 table rows (a), #914 |
| `test/water.test.js` | 226 | 42 | 184 | diet step 6 table rows (a), #914 |
| `test/catcape.test.js` | 185 | 24 | 161 | diet step 6 table rows (a), #914 |
| `test/greenhousesolid.test.js` | 157 | 11 | 146 | diet step 6 table rows (a), #914 |
| `test/errandhopplay.test.js` | 133 | 7 | 126 | diet step 6 table rows (a), #914 |
| `test/catpose.test.js` | 126 | 8 | 118 | diet step 6 table rows (a), #914 |
| `test/catsitupright.test.js` | 130 | 13 | 117 | diet step 6 table rows (a), #914 |
| `test/catnap.test.js` | 166 | 62 | 104 | diet step 6 table rows (a), #914 |
| `test/catsitupright.items.test.js` | 103 | 6 | 97 | diet step 6 table rows (a), #914 |
| `test/allwords.test.js` | 102 | 9 | 93 | diet step 6 table rows (a), #914 |
| `test/greenhousearea.test.js` | 104 | 15 | 89 | diet step 6 table rows (a), #914 |
| `test/catballoon.test.js` | 71 | 6 | 65 | diet step 6 table rows (b), #935 |
| `test/greenhouse.contract.test.js` | 368 | 304 | 64 | diet step 6 table rows (a), #914 |
| `test/jobsnoticezones.test.js` | 66 | 3 | 63 | diet step 6 table rows (a), #914 |
| `test/errandhop.test.js` | 84 | 23 | 61 | diet step 6 table rows (a), #914 |
| `test/mergeprops.test.js` | 84 | 28 | 56 | diet step 6 table rows (a), #914 |
| `test/riverbarriers.test.js` | 63 | 8 | 55 | diet step 6 table rows (a), #914 |
| `test/catcoat.test.js` | 74 | 22 | 52 | diet step 6 table rows (a), #914 |
| `test/waterlook.test.js` | 82 | 33 | 49 | diet step 6 table rows (a), #914 |
| `test/errandbrave.test.js` | 57 | 12 | 45 | diet step 6 table rows (a), #914 |
| `test/catgolden.test.js` | 46 | 3 | 43 | diet step 6 table rows (b), #935 |
| `test/house.contract.test.js` | 287 | 258 | 29 | diet step 6 table rows (a), #914 |
| `test/wadingroutes.test.js` | 31 | 4 | 27 | diet step 6 table rows (b), #935 |
| `test/crystalcues.test.js` | 42 | 17 | 25 | diet step 6 table rows (b), #935 |
| `test/reefcues.test.js` | 41 | 16 | 25 | diet step 6 table rows (b), #935 |
| `test/clouds.test.js` | 67 | 43 | 24 | diet step 6 table rows (b), #935 |
| `test/areacoverage.test.js` | 23 | 1 | 22 | diet step 6 table rows (b), #935 |
| `test/coopbudget.test.js` | 28 | 6 | 22 | diet step 6 table rows (b), #935 |
| `test/placepictures.test.js` | 23 | 1 | 22 | diet step 6 table rows (b), #935 |
| `test/jobsplayable.test.js` | 23 | 2 | 21 | diet step 6 table rows (b), #935 |
| `test/jobsswitchon.test.js` | 25 | 4 | 21 | diet step 6 table rows (b), #935 |
| `test/lighthouse.contract.test.js` | 259 | 238 | 21 | diet step 6 table rows (b), #935 |
| `test/yarnspots.test.js` | 25 | 4 | 21 | diet step 6 table rows (b), #935 |
| `test/coopm5places.test.js` | 25 | 5 | 20 | diet step 6 table rows (b), #935 |
| `test/errandsniff.test.js` | 27 | 7 | 20 | diet step 6 table rows (b), #935 |
| `test/rolequest.leader.test.js` | 37 | 17 | 20 | diet step 6 table rows (b), #935 |
| `test/stageretry.test.js` | 22 | 2 | 20 | diet step 6 table rows (b), #935 |
| `test/clannames.test.js` | 47 | 29 | 18 | diet step 6 table rows (b), #935 |
| `test/borderpost.world.test.js` | 25 | 9 | 16 | diet step 6 table rows (b), #935 |
| `test/holidaysnowstars.test.js` | 45 | 29 | 16 | diet step 6 table rows (b), #935 |
| `test/spots.test.js` | 25 | 9 | 16 | diet step 6 table rows (b), #935 |
| `test/rivalclans.test.js` | 37 | 22 | 15 | diet step 6 table rows (b), #935 |
| `test/rolequest.deputy.test.js` | 31 | 16 | 15 | diet step 6 table rows (b), #935 |
| `test/rolequest.queen.test.js` | 28 | 13 | 15 | diet step 6 table rows (b), #935 |
| `test/trials.hazards.test.js` | 21 | 6 | 15 | diet step 6 table rows (b), #935 |
| `test/edges.test.js` | 32 | 18 | 14 | diet step 6 table rows (b), #935 |
| `test/pathribbon.test.js` | 50 | 38 | 12 | diet step 6 table rows (b), #935 |
| `test/rolequest.deputyspots.test.js` | 15 | 3 | 12 | diet step 6 table rows (b), #935 |
| `test/rolequest.elder.test.js` | 23 | 11 | 12 | diet step 6 table rows (b), #935 |
| `test/rolequest.spots.test.js` | 15 | 3 | 12 | diet step 6 table rows (b), #935 |
| `test/trails.test.js` | 17 | 5 | 12 | diet step 6 table rows (b), #935 |
| `test/goalsarea.test.js` | 21 | 11 | 10 | diet step 6 table rows (b), #935 |
| `test/minimap.test.js` | 49 | 40 | 9 | diet step 6 table rows (b), #935 |
| `test/groundsystems.test.js` | 59 | 52 | 7 | diet step 7 pins batch 1, #1086 |
| `test/holidaybling.test.js` | 31 | 25 | 6 | diet step 6 table rows (b), #935 |
| `test/treehouse.contract.test.js` | 231 | 225 | 6 | diet step 6 table rows (b), #935 |
| `test/foundwiring.test.js` | 9 | 4 | 5 | diet step 7 pins batch 1, #1086 |
| `test/contactshadows.test.js` | 75 | 72 | 3 | diet step 7 pins batch 1, #1086 |
| `test/crystal.contract.test.js` | 118 | 115 | 3 | diet step 7 pins batch 1, #1086 |
| `test/shadowlight.test.js` | 18 | 15 | 3 | diet step 7 pins batch 1, #1086 |
| `test/clanmates.test.js` | 23 | 21 | 2 | diet step 7 pins batch 1, #1086 |
| `test/dusk.test.js` | 21 | 19 | 2 | diet step 7 pins batch 1, #1086 |
| `test/moonjumplive.test.js` | 14 | 12 | 2 | diet step 7 pins batch 1, #1086 |
| `test/reefwreck.test.js` | 22 | 20 | 2 | diet step 7 pins batch 1, #1086 |
| `test/boardtapui.test.js` | 2 | 1 | 1 | diet step 7 pins batch 1, #1086 |
| `test/bootprefetch.test.js` | 4 | 3 | 1 | diet step 7 pins batch 1, #1086 |
| `test/clancast.test.js` | 20 | 19 | 1 | diet step 7 pins batch 1, #1086 |
| `test/coopseatsmore.test.js` | 11 | 10 | 1 | diet step 7 pins batch 1, #1086 |
| `test/fightpad.test.js` | 8 | 7 | 1 | diet step 7 pins batch 1, #1086 |
| `test/folds.test.js` | 19 | 18 | 1 | diet step 7 pins batch 1, #1086 |
| `test/freemaps.test.js` | 6 | 5 | 1 | diet step 7 pins batch 1, #1086 |
| `test/gorgehighlands.test.js` | 17 | 16 | 1 | #1390 Gorge: the fallen-pine crossing is a rope hanging bridge |
| `test/greenhouserooms.test.js` | 30 | 29 | 1 | diet step 7 pins batch 1, #1086 |
| `test/greetcue.test.js` | 7 | 6 | 1 | diet step 7 pins batch 1, #1086 |
| `test/jobssnowville.test.js` | 38 | 37 | 1 | diet step 7 pins batch 1, #1086 |
| `test/knockables.test.js` | 11 | 10 | 1 | diet step 7 pins batch 1, #1086 |
| `test/longdryguide.test.js` | 20 | 19 | 1 | diet step 7 pins batch 1, #1086 |
| `test/moonjoblive.test.js` | 38 | 37 | 1 | diet step 7 pins batch 1, #1086 |
| `test/pawicon.test.js` | 4 | 3 | 1 | diet step 7 pins batch 1, #1086 |
| `test/photosubject.test.js` | 5 | 4 | 1 | diet step 7 pins batch 1, #1086 |
| `test/recovery.test.js` | 14 | 13 | 1 | diet step 7 pins batch 1, #1086 |
| `test/sheetseam.test.js` | 9 | 8 | 1 | diet step 7 pins batch 1, #1086 |
| `test/together.test.js` | 9 | 8 | 1 | diet step 7 pins batch 1, #1086 |
| `test/treehousefinds.test.js` | 26 | 25 | 1 | diet step 7 pins batch 1, #1086 |

## Deleted files (26)

Their tests are in the "where now" column, found by exact test name in the current tree, except where noted.

| File (deleted) | Tests on Dec 10 | Where the tests are now | Found by name | PR |
|---|--:|---|--:|---|
| `test/clanwords.test.js` | 29 | `test/serieswords.test.js` | 29 of 29 | #925 (diet step 5 fold, moved whole) |
| `test/holidayseason.test.js` | 24 | `test/holidays.test.js` | 24 of 24 | #925 (diet step 5 fold, moved whole) |
| `test/territories.test.js` | 19 | `test/worldmap.test.js` | 19 of 19 | #925 (diet step 5 fold, moved whole) |
| `test/marketrules.test.js` | 17 | `test/marketlive.test.js` | 17 of 17 | #925 (diet step 5 fold, moved whole) |
| `test/holidayjudaica.test.js` | 16 | `test/holidaybling.test.js` | 16 of 16 | #925 (diet step 5 fold, moved whole) |
| `test/housewalls.test.js` | 14 | `test/housecamera.test.js` | 14 of 14 | #925 (diet step 5 fold, moved whole) |
| `test/shrubs.test.js` | 13 | `test/builder.test.js` | 13 of 13 | #925 (diet step 5 fold, moved whole) |
| `test/coopframing.test.js` | 11 | `test/coopplay.test.js` | 11 of 11 | #925 (diet step 5 fold, moved whole) |
| `test/phonequarter.test.js` | 11 | `test/phonehud.test.js` | 11 of 11 | #925 (diet step 5 fold, moved whole) |
| `test/glasses.test.js` | 9 | `test/catmodel.test.js` | 9 of 9 | #925 (diet step 5 fold, moved whole) |
| `test/reefbubbles.test.js` | 9 | `test/reef.contract.test.js` | 9 of 9 | #925 (diet step 5 fold, moved whole) |
| `test/lighthousewords.test.js` | 8 | `test/lighthousefinds.test.js` (one test reworded when folded) | 7 of 8 | #925 (diet step 5 fold, moved whole) |
| `test/minimaptrees.test.js` | 7 | `test/minimap.test.js` (names prefixed "folded from minimaptrees") | 7 of 7 | #925 (diet step 5 fold, moved whole) |
| `test/freshcat.words.test.js` | 6 | `test/allwords.test.js` | 6 of 6 | #925 (diet step 5 fold, moved whole) |
| `test/tailplume.test.js` | 5 | `test/catmodel.test.js` | 5 of 5 | #925 (diet step 5 fold, moved whole) |
| `test/wordids.test.js` | 5 | `test/wordset.test.js` | 5 of 5 | #925 (diet step 5 fold, moved whole) |
| `test/greenhousegoals.test.js` | 4 | `test/greenhouse.contract.test.js` | 4 of 4 | #925 (diet step 5 fold, moved whole) |
| `test/settingsadvanced.test.js` | 4 | `test/profile.test.js` | 4 of 4 | #925 (diet step 5 fold, moved whole) |
| `test/walk.safety.test.js` | 4 | pins table in `test/safety.pins.test.js` | 0 of 4 | #1086 (diet step 7 pins): kept, moved into a pins table (`ui.pins` / `safety.pins`), not dropped |
| `test/catnames.test.js` | 3 | `test/straycats.test.js` | 3 of 3 | #925 (diet step 5 fold, moved whole) |
| `test/crossinglock.test.js` | 3 | `test/crossing.test.js` | 3 of 3 | #925 (diet step 5 fold, moved whole) |
| `test/newbest.test.js` | 3 | `test/walkon.test.js` | 3 of 3 | #925 (diet step 5 fold, moved whole) |
| `test/pausestable.test.js` | 3 | `test/pausecard.test.js` | 3 of 3 | #925 (diet step 5 fold, moved whole) |
| `test/redeemcodes.test.js` | 2 | `test/redeem.test.js` | 2 of 2 | #925 (diet step 5 fold, moved whole) |
| `test/reefkitblending.test.js` | 2 | `test/reeflab.test.js` | 2 of 2 | #925 (diet step 5 fold, moved whole) |
| `test/summary-continue.test.js` | 2 | pins table in `test/ui.pins.test.js` | 0 of 2 | #1086 (diet step 7 pins): kept, moved into a pins table (`ui.pins` / `safety.pins`), not dropped |
