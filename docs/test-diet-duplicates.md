# Test diet: duplicates found by per-file coverage (step 5)

The full measurement (every test file, 2026-12-10), and what was done with it. Made by `node scripts/testdup.mjs` (`--run` then `--analyze --report`).

## How it was measured

- 1260 of the 1260 test files were run **alone** with vitest v8 coverage over `src/`; the covered statement lines and covered branches of each were kept.

- File A is a **candidate** when every line and every branch A covers is also covered by one other file B (identical coverage: the later name is the candidate).
- Files covering fewer than 40 lines+branches are left out (a tiny test fits inside anything and says little).
- Ranked by lines+branches covered, so the biggest wholly-covered files come first. Time is the file's run time alone, with its start-up.
- Protected files (`docs/test-diet.md` rule (b)) are matched by file name, a little wider than the rule on purpose; they are counted, not listed as candidates.
- Measured on the build box (10 cores), 6 single-file runs at a time with 1 vitest worker each, in about 75 minutes. The five files that failed under that load were measured again and passed.

## What was done

- **24 files folded**, each moved **whole** (every `it`, every assertion) into a block at the end of a file about the same subject that already covered its lines. Nothing was rewritten or dropped: the 52 files before and the 28 after hold the same 2258 tests, all passing. Two pieces of wiring changed: an import whose name the container already used is now a block-local `await import`, and the old `minimaptrees` tests sit in their own `describe` so their fake `document` is removed again.
- **Kept on purpose:** the `catcape.*` and `catbackitems.*` files are one-sweep shards of their container, split so the sweeps run in parallel; the build and chunk tests check `scripts/` and the bundle, so coverage over `src/` says nothing about them; the frozen trace files stay as they are.
- **Next job:** the rows marked "left for the next job". Several are covered only by a file about something else (move them to a better home, or leave them), some have a golden fixture or a named pin (`catgolden`, `profilepin`), and some are already in `test/heavy.js` (`stalktail`).
- The table below is the measurement **before** the folds (the "also covered by" names are as measured).
- Coverage after the folds (`node scripts/testdiet.mjs --check`): lines 97.51 % (baseline 97.37), branches 89.72 % (89.46).
- **Checked again 2026-12-17** (`docs/reviews/2026-12-17-test-diet-duplicates-doc.md`): the 24 "folded" files are gone and their containers exist; every other file in the table still exists under its name (no test file was deleted or renamed since 2026-12-10), so each "left for the next job" and "kept" row still holds, and no further folds have landed. The tree now has 1306 `test/*.test.js` files (1313 with the `test/*/` folders), so the counts above are of 2026-12-10. The 97.51 % / 89.72 % figures are that day's measurement and were not re-run (it is a full coverage run); the baseline file (`test/fixtures/test-diet-baseline.json`, recorded 2026-12-08, not re-recorded) still reads lines 97.37, branches 89.46, as quoted.
- In `test/heavy.js` today: `areas` (row 1) and `scarmesh` (the container of row 45) are in the heavy table; `platformaudit` (row 1's container) and `stalktail` (row 31) are in the mid table.

## Result

- 96 files are wholly contained in another file: **93 may be touched**, 3 are protected, not candidates.
- Contained in is not the same as redundant: coverage says the code ran, not that the same thing was asserted. A fold must keep (rule (c)) every assertion.

## Top 93 candidates

| # | File | Lines | Branches | Seconds | Also covered by (count, first three) | Outcome |
|---|---|---|---|---|---|---|
| 1 | `test/areas.test.js` | 49640 | 14096 | 29.5 | 1: `test/platformaudit.test.js` | left for the next job |
| 2 | `test/growtrace.moor.off.test.js` | 18626 | 6242 | 20.8 | 1: `test/flattrace.test.js` | kept: frozen trace |
| 3 | `test/areaimport.test.js` | 15280 | 958 | 25.3 | 3: `test/areas.test.js`, `test/gorgelife.test.js`, `test/platformaudit.test.js` | left for the next job |
| 4 | `test/horizonwater.test.js` | 12352 | 3234 | 19.4 | 24: `test/ambient.test.js`, `test/areas.test.js`, `test/budget.test.js` | left for the next job |
| 5 | `test/growtrace.off.test.js` | 11478 | 3626 | 15.7 | 3: `test/flattrace.test.js`, `test/growtrace.moor.off.test.js`, `test/growtrace.moor.on.test.js` | kept: frozen trace |
| 6 | `test/woodsgrowtrace.off.test.js` | 11377 | 3712 | 16.9 | 3: `test/flattrace.test.js`, `test/growtrace.moor.off.test.js`, `test/growtrace.moor.on.test.js` | kept: frozen trace |
| 7 | `test/minimaptrees.test.js` | 10748 | 2851 | 23 | 1: `test/minimap.test.js` | folded into `minimap` |
| 8 | `test/silhouette.test.js` | 7321 | 1908 | 31.8 | 3: `test/ambient.test.js`, `test/clouds.test.js`, `test/shaderpatches.test.js` | left for the next job |
| 9 | `test/sheen.test.js` | 6425 | 1751 | 16.3 | 2: `test/dogs.test.js`, `test/shaderpatches.test.js` | left for the next job |
| 10 | `test/canopies.test.js` | 5967 | 1857 | 13.8 | 3: `test/borderpost.world.test.js`, `test/budget.test.js`, `test/holidaytreefit.test.js` | left for the next job |
| 11 | `test/lighthousewords.test.js` | 4766 | 967 | 22.5 | 1: `test/lighthousefinds.test.js` | folded into `lighthousefinds` |
| 12 | `test/fairstalls.test.js` | 4313 | 1180 | 28 | 48: `test/ambient.test.js`, `test/areas.test.js`, `test/budget.test.js` | left for the next job |
| 13 | `test/catbackitems.flowerbasket.test.js` | 3835 | 1641 | 28.4 | 1: `test/catbackitems.test.js` | kept: parallel shard |
| 14 | `test/catbackitems.haybalepack.test.js` | 3831 | 1637 | 34.3 | 1: `test/catbackitems.test.js` | kept: parallel shard |
| 15 | `test/catbackitems.backpack.test.js` | 3826 | 1629 | 19.2 | 1: `test/catbackitems.test.js` | kept: parallel shard |
| 16 | `test/catbackitems.jetpack.test.js` | 3823 | 1619 | 38.7 | 1: `test/catbackitems.test.js` | kept: parallel shard |
| 17 | `test/catcape.tie.confetticape.test.js` | 3718 | 1515 | 12.6 | 1: `test/catcape.test.js` | kept: parallel shard |
| 18 | `test/catcape.tie.doormatcape.test.js` | 3699 | 1519 | 20.2 | 1: `test/catcape.test.js` | kept: parallel shard |
| 19 | `test/catcape.tie.cape.test.js` | 3689 | 1514 | 17.6 | 1: `test/catcape.test.js` | kept: parallel shard |
| 20 | `test/catgolden.test.js` | 3775 | 1331 | 17.6 | 1: `test/catmodel.test.js` | left for the next job |
| 21 | `test/catcape.tail.confetticape.test.js` | 3594 | 1481 | 16.8 | 3: `test/catcape.fur.confetticape.test.js`, `test/catcape.test.js`, `test/catcape.tie.confetticape.test.js` | kept: parallel shard |
| 22 | `test/catcape.fur.confetticape.test.js` | 3594 | 1481 | 15.9 | 2: `test/catcape.test.js`, `test/catcape.tie.confetticape.test.js` | kept: parallel shard |
| 23 | `test/catcape.tie.beachtowelcape.test.js` | 3608 | 1462 | 32.7 | 1: `test/catcape.test.js` | kept: parallel shard |
| 24 | `test/catcape.tail.doormatcape.test.js` | 3575 | 1485 | 22.4 | 3: `test/catcape.fur.doormatcape.test.js`, `test/catcape.test.js`, `test/catcape.tie.doormatcape.test.js` | kept: parallel shard |
| 25 | `test/catcape.fur.doormatcape.test.js` | 3575 | 1485 | 16.4 | 2: `test/catcape.test.js`, `test/catcape.tie.doormatcape.test.js` | kept: parallel shard |
| 26 | `test/catcape.fur.cape.test.js` | 3565 | 1480 | 17.4 | 2: `test/catcape.test.js`, `test/catcape.tie.cape.test.js` | kept: parallel shard |
| 27 | `test/catcape.tail.cape.test.js` | 3565 | 1480 | 16.6 | 3: `test/catcape.fur.cape.test.js`, `test/catcape.test.js`, `test/catcape.tie.cape.test.js` | kept: parallel shard |
| 28 | `test/catcape.fur.beachtowelcape.test.js` | 3484 | 1428 | 21.1 | 2: `test/catcape.test.js`, `test/catcape.tie.beachtowelcape.test.js` | kept: parallel shard |
| 29 | `test/catcape.tail.beachtowelcape.test.js` | 3484 | 1428 | 11.3 | 3: `test/catcape.fur.beachtowelcape.test.js`, `test/catcape.test.js`, `test/catcape.tie.beachtowelcape.test.js` | kept: parallel shard |
| 30 | `test/reefdecor.test.js` | 4103 | 729 | 17.7 | 42: `test/areas.test.js`, `test/budget.test.js`, `test/coopbudget.test.js` | left for the next job |
| 31 | `test/stalktail.test.js` | 3455 | 1280 | 28.9 | 1: `test/catmodel.test.js` | left for the next job |
| 32 | `test/catcape.sit.confetticape.test.js` | 3339 | 1271 | 12 | 3: `test/catcape.test.js`, `test/catdrape.test.js`, `test/catsitupright.items.test.js` | kept: parallel shard |
| 33 | `test/catcape.sit.doormatcape.test.js` | 3320 | 1272 | 13 | 1: `test/catcape.test.js` | kept: parallel shard |
| 34 | `test/catcape.sit.cape.test.js` | 3310 | 1267 | 17.8 | 2: `test/catcape.test.js`, `test/catsitupright.items.test.js` | kept: parallel shard |
| 35 | `test/catcape.sit.beachtowelcape.test.js` | 3229 | 1215 | 14.1 | 1: `test/catcape.test.js` | kept: parallel shard |
| 36 | `test/catnames.test.js` | 3218 | 1194 | 16.9 | 2: `test/guidewalk.test.js`, `test/straycats.test.js` | folded into `straycats` |
| 37 | `test/phonequarter.test.js` | 4070 | 266 | 16.5 | 1: `test/phonehud.test.js` | folded into `phonehud` |
| 38 | `test/greenhousegoals.test.js` | 3409 | 806 | 18.4 | 1: `test/greenhouse.contract.test.js` | folded into `greenhouse.contract` |
| 39 | `test/glasses.test.js` | 3210 | 989 | 29.6 | 1: `test/catmodel.test.js` | folded into `catmodel` |
| 40 | `test/tailplume.test.js` | 3082 | 1010 | 14.3 | 6: `test/catmodel.test.js`, `test/foundwearfit.test.js`, `test/giftwearfit.test.js` | folded into `catmodel` |
| 41 | `test/walkcombatlazy.test.js` | 3886 | 191 | 16.8 | 29: `test/areaimport.test.js`, `test/areas.test.js`, `test/errandbrave.test.js` | left for the next job |
| 42 | `test/jobskey.test.js` | 3785 | 155 | 16.9 | 31: `test/jobnotice.test.js`, `test/jobsbatcha.test.js`, `test/jobscrystal.test.js` | left for the next job |
| 43 | `test/seaside-visuals.test.js` | 2971 | 843 | 14.6 | 40: `test/ambient.test.js`, `test/areas.test.js`, `test/budget.test.js` | left for the next job |
| 44 | `test/seasidedusksky.test.js` | 2971 | 842 | 13.8 | 73: `test/ambient.test.js`, `test/areas.test.js`, `test/budget.test.js` | left for the next job |
| 45 | `test/catfaces.test.js` | 2724 | 952 | 16.4 | 1: `test/scarmesh.test.js` | left for the next job |
| 46 | `test/warehouselook.test.js` | 2809 | 765 | 21.7 | 2: `test/budget.test.js`, `test/viewclear2.test.js` | left for the next job |
| 47 | `test/persianears.test.js` | 2598 | 836 | 15.5 | 38: `test/bumps.test.js`, `test/cart.test.js`, `test/catcape.test.js` | left for the next job |
| 48 | `test/waterfoam.test.js` | 2946 | 314 | 15.8 | 53: `test/ambient.test.js`, `test/areas.test.js`, `test/borderpost.world.test.js` | left for the next job |
| 49 | `test/crossinglock.test.js` | 2945 | 247 | 16.2 | 1: `test/crossing.test.js` | folded into `crossing` |
| 50 | `test/arealeaves.test.js` | 2537 | 127 | 15.4 | 2: `test/errandhopplay.test.js`, `test/jobsplayable.test.js` | left for the next job |
| 51 | `test/newbest.test.js` | 1942 | 215 | 15.2 | 1: `test/walkon.test.js` | folded into `walkon` |
| 52 | `test/petnameload.test.js` | 1208 | 477 | 14.6 | 5: `test/catmerge.paws.test.js`, `test/catsync.test.js`, `test/offwords.test.js` | left for the next job |
| 53 | `test/pausestable.test.js` | 1420 | 105 | 20 | 1: `test/pausecard.test.js` | folded into `pausecard` |
| 54 | `test/holidayjudaica.test.js` | 1031 | 425 | 16.5 | 1: `test/holidaybling.test.js` | folded into `holidaybling` |
| 55 | `test/island.contract.test.js` | 1200 | 183 | 13.6 | 68: `test/ambient.test.js`, `test/areas.test.js`, `test/birthdaygathering.test.js` | left for the next job |
| 56 | `test/territories.test.js` | 1040 | 308 | 20.2 | 2: `test/placecard.test.js`, `test/worldmap.test.js` | folded into `worldmap` |
| 57 | `test/pricedids.test.js` | 895 | 280 | 10.9 | 3: `test/catmerge.paws.test.js`, `test/savekeys.test.js`, `test/upstairs.test.js` | left for the next job |
| 58 | `test/placepictures.test.js` | 959 | 74 | 15.8 | 52: `test/a11y-names.test.js`, `test/catbuilder-picker.test.js`, `test/catstats/live.test.js` | left for the next job |
| 59 | `test/shrubs.test.js` | 833 | 111 | 10.5 | 1: `test/builder.test.js` | folded into `builder` |
| 60 | `test/redeemcodes.test.js` | 684 | 67 | 15.4 | 3: `test/giftevents.test.js`, `test/makecode.test.js`, `test/redeem.test.js` | folded into `redeem` |
| 61 | `test/brain.test.js` | 668 | 64 | 14.7 | 492: `test/a11y-names.test.js`, `test/allwords.test.js`, `test/areacoverage.test.js` | left for the next job |
| 62 | `test/editions.test.js` | 668 | 64 | 13.5 | 493: `test/a11y-names.test.js`, `test/allwords.test.js`, `test/areacoverage.test.js` | left for the next job |
| 63 | `test/plankbridge.test.js` | 600 | 85 | 27.8 | 109: `test/ambient.test.js`, `test/areas.test.js`, `test/birthdaywalk.test.js` | left for the next job |
| 64 | `test/islandgold.test.js` | 596 | 59 | 13.3 | 104: `test/ambient.test.js`, `test/areaimport.test.js`, `test/arealeaves.test.js` | left for the next job |
| 65 | `test/housewalls.test.js` | 319 | 158 | 26.4 | 1: `test/housecamera.test.js` | folded into `housecamera` |
| 66 | `test/marketrules.test.js` | 345 | 129 | 13.8 | 1: `test/marketlive.test.js` | folded into `marketlive` |
| 67 | `test/reefkitblending.test.js` | 424 | 29 | 15.4 | 5: `test/reefdivers.test.js`, `test/reeflab.test.js`, `test/reeflabshow.test.js` | folded into `reeflab` |
| 68 | `test/reefbubbles.test.js` | 275 | 85 | 14.4 | 12: `test/crashhunt.reef.test.js`, `test/jobsreef.test.js`, `test/reef.contract.test.js` | folded into `reef.contract` |
| 69 | `test/clanwords.test.js` | 269 | 73 | 15.7 | 1: `test/serieswords.test.js` | folded into `serieswords` |
| 70 | `test/jobsboot.test.js` | 274 | 47 | 10.2 | 43: `test/birthdaywalk.test.js`, `test/errandhopplay.test.js`, `test/errands.test.js` | left for the next job |
| 71 | `test/colonysql.test.js` | 248 | 46 | 13 | 523: `test/a11y-names.test.js`, `test/allwords.test.js`, `test/areaLifeCowalk.test.js` | left for the next job |
| 72 | `test/snowvillesolid.test.js` | 159 | 38 | 15.3 | 36: `test/areaimport.test.js`, `test/areas.test.js`, `test/budget.test.js` | left for the next job |
| 73 | `test/freshcat.words.test.js` | 95 | 47 | 10 | 1: `test/allwords.test.js` | folded into `allwords` |
| 74 | `test/coopframing.test.js` | 98 | 40 | 14.2 | 1: `test/coopplay.test.js` | folded into `coopplay` |
| 75 | `test/padkeys.scan.test.js` | 96 | 40 | 13.9 | 16: `test/allwords.test.js`, `test/catbuilder-picker.test.js`, `test/clanphrases.test.js` | left for the next job |
| 76 | `test/wordids.test.js` | 79 | 42 | 16.6 | 1: `test/wordset.test.js` | folded into `wordset` |
| 77 | `test/alltext.test.js` | 79 | 37 | 15.2 | 964: `test/a11y-names.test.js`, `test/allwords.test.js`, `test/ambient.test.js` | left for the next job |
| 78 | `test/soakslow.test.js` | 62 | 47 | 12.4 | 2: `test/couchsettings.test.js`, `test/settings.test.js` | left for the next job |
| 79 | `test/holidayseason.test.js` | 50 | 36 | 13.3 | 1: `test/holidays.test.js` | folded into `holidays` |
| 80 | `test/supabase-schema.test.js` | 58 | 24 | 18.9 | 1: `test/telemetry.test.js` | left for the next job |
| 81 | `test/soakprofile.test.js` | 52 | 26 | 13.3 | 2: `test/adaptquality.test.js`, `test/deviceprofile.test.js` | left for the next job |
| 82 | `test/profilepin.test.js` | 34 | 25 | 15.1 | 2: `test/hud.test.js`, `test/profile.test.js` | left for the next job |
| 83 | `test/platformaudit.fixture.test.js` | 37 | 19 | 14.9 | 16: `test/cuestories-a.test.js`, `test/errandbrave.test.js`, `test/errandhop.test.js` | left for the next job |
| 84 | `test/settingsadvanced.test.js` | 30 | 12 | 17.8 | 1: `test/profile.test.js` | folded into `profile` |
| 85 | `test/telechunk.test.js` | 35 | 6 | 17.9 | 139: `test/a11y-names.test.js`, `test/areacoverage.test.js`, `test/areaimport.test.js` | kept: tests scripts/, not src/ |
| 86 | `test/coopchunk.test.js` | 35 | 6 | 16.5 | 134: `test/a11y-names.test.js`, `test/areacoverage.test.js`, `test/areaimport.test.js` | kept: tests scripts/, not src/ |
| 87 | `test/iosbundle.test.js` | 35 | 6 | 16.5 | 136: `test/a11y-names.test.js`, `test/areacoverage.test.js`, `test/areaimport.test.js` | kept: tests scripts/, not src/ |
| 88 | `test/lazybuild.test.js` | 35 | 6 | 15.6 | 137: `test/a11y-names.test.js`, `test/areacoverage.test.js`, `test/areaimport.test.js` | kept: tests scripts/, not src/ |
| 89 | `test/tvchunk.test.js` | 35 | 6 | 15.4 | 140: `test/a11y-names.test.js`, `test/areacoverage.test.js`, `test/areaimport.test.js` | kept: tests scripts/, not src/ |
| 90 | `test/tvoffline.test.js` | 35 | 6 | 14.3 | 141: `test/a11y-names.test.js`, `test/areacoverage.test.js`, `test/areaimport.test.js` | kept: tests scripts/, not src/ |
| 91 | `test/headroom.test.js` | 35 | 6 | 10.5 | 135: `test/a11y-names.test.js`, `test/areacoverage.test.js`, `test/areaimport.test.js` | kept: tests scripts/, not src/ |
| 92 | `test/buildsize.test.js` | 35 | 6 | 9.6 | 133: `test/a11y-names.test.js`, `test/areacoverage.test.js`, `test/areaimport.test.js` | kept: tests scripts/, not src/ |
| 93 | `test/buildscan.test.js` | 35 | 6 | 9.5 | 132: `test/a11y-names.test.js`, `test/areacoverage.test.js`, `test/areaimport.test.js` | kept: tests scripts/, not src/ |

## Protected, not a candidate

Wholly contained in another file, but the diet rules protect them. The largest 3:

| File | Lines | Branches | Rule |
|---|---|---|---|
| `test/savefixture.test.js` | 1266 | 535 | save / sanitizer / cloud |
| `test/boardcloud.test.js` | 104 | 56 | save / sanitizer / cloud |
| `test/postdeploysmoke.test.js` | 35 | 6 | smoke |

## Status (checked 2026-12-18)

Read-only check against `main` at `9b9e3097b`: `ls test`, `git log --diff-filter=DR` since the fold commit, `git log` per file, and `test/heavy.js`. `testdup.mjs --run` was **not** run; no test, baseline or fixture was touched.

**Summary of the 93 rows:** 24 FOLDED (all by `3a584bbed`; every one is gone from `test/`, every container exists), 0 GONE by any other route (no candidate was deleted or renamed outside that commit), 69 STILL THERE (37 "left for the next job", and 32 kept on purpose: 3 frozen traces, 20 parallel shards of `catcape.*` / `catbackitems.*`, 9 that test `scripts/`). No row has been folded, moved or edited since 2026-12-10; the rows with a named pin (`catgolden`, `profilepin`) or in `heavy.js` (`areas`, `stalktail`) are unchanged too.

| # | File | Status |
|---|---|---|
| 1 | `test/areas.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 2 | `test/growtrace.moor.off.test.js` | STILL THERE, kept on purpose (frozen trace) |
| 3 | `test/areaimport.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 4 | `test/horizonwater.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 5 | `test/growtrace.off.test.js` | STILL THERE, kept on purpose (frozen trace) |
| 6 | `test/woodsgrowtrace.off.test.js` | STILL THERE, kept on purpose (frozen trace) |
| 7 | `test/minimaptrees.test.js` | FOLDED: `3a584bbed` (2026-12-10, step 5, "fold 24 duplicate test files"); file gone, container `minimap` exists |
| 8 | `test/silhouette.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 9 | `test/sheen.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 10 | `test/canopies.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 11 | `test/lighthousewords.test.js` | FOLDED: `3a584bbed` (2026-12-10, step 5, "fold 24 duplicate test files"); file gone, container `lighthousefinds` exists |
| 12 | `test/fairstalls.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 13 | `test/catbackitems.flowerbasket.test.js` | STILL THERE, kept on purpose (parallel shard) |
| 14 | `test/catbackitems.haybalepack.test.js` | STILL THERE, kept on purpose (parallel shard) |
| 15 | `test/catbackitems.backpack.test.js` | STILL THERE, kept on purpose (parallel shard) |
| 16 | `test/catbackitems.jetpack.test.js` | STILL THERE, kept on purpose (parallel shard) |
| 17 | `test/catcape.tie.confetticape.test.js` | STILL THERE, kept on purpose (parallel shard) |
| 18 | `test/catcape.tie.doormatcape.test.js` | STILL THERE, kept on purpose (parallel shard) |
| 19 | `test/catcape.tie.cape.test.js` | STILL THERE, kept on purpose (parallel shard) |
| 20 | `test/catgolden.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 21 | `test/catcape.tail.confetticape.test.js` | STILL THERE, kept on purpose (parallel shard) |
| 22 | `test/catcape.fur.confetticape.test.js` | STILL THERE, kept on purpose (parallel shard) |
| 23 | `test/catcape.tie.beachtowelcape.test.js` | STILL THERE, kept on purpose (parallel shard) |
| 24 | `test/catcape.tail.doormatcape.test.js` | STILL THERE, kept on purpose (parallel shard) |
| 25 | `test/catcape.fur.doormatcape.test.js` | STILL THERE, kept on purpose (parallel shard) |
| 26 | `test/catcape.fur.cape.test.js` | STILL THERE, kept on purpose (parallel shard) |
| 27 | `test/catcape.tail.cape.test.js` | STILL THERE, kept on purpose (parallel shard) |
| 28 | `test/catcape.fur.beachtowelcape.test.js` | STILL THERE, kept on purpose (parallel shard) |
| 29 | `test/catcape.tail.beachtowelcape.test.js` | STILL THERE, kept on purpose (parallel shard) |
| 30 | `test/reefdecor.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 31 | `test/stalktail.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 32 | `test/catcape.sit.confetticape.test.js` | STILL THERE, kept on purpose (parallel shard) |
| 33 | `test/catcape.sit.doormatcape.test.js` | STILL THERE, kept on purpose (parallel shard) |
| 34 | `test/catcape.sit.cape.test.js` | STILL THERE, kept on purpose (parallel shard) |
| 35 | `test/catcape.sit.beachtowelcape.test.js` | STILL THERE, kept on purpose (parallel shard) |
| 36 | `test/catnames.test.js` | FOLDED: `3a584bbed` (2026-12-10, step 5, "fold 24 duplicate test files"); file gone, container `straycats` exists |
| 37 | `test/phonequarter.test.js` | FOLDED: `3a584bbed` (2026-12-10, step 5, "fold 24 duplicate test files"); file gone, container `phonehud` exists |
| 38 | `test/greenhousegoals.test.js` | FOLDED: `3a584bbed` (2026-12-10, step 5, "fold 24 duplicate test files"); file gone, container `greenhouse.contract` exists |
| 39 | `test/glasses.test.js` | FOLDED: `3a584bbed` (2026-12-10, step 5, "fold 24 duplicate test files"); file gone, container `catmodel` exists |
| 40 | `test/tailplume.test.js` | FOLDED: `3a584bbed` (2026-12-10, step 5, "fold 24 duplicate test files"); file gone, container `catmodel` exists |
| 41 | `test/walkcombatlazy.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 42 | `test/jobskey.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 43 | `test/seaside-visuals.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 44 | `test/seasidedusksky.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 45 | `test/catfaces.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 46 | `test/warehouselook.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 47 | `test/persianears.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 48 | `test/waterfoam.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 49 | `test/crossinglock.test.js` | FOLDED: `3a584bbed` (2026-12-10, step 5, "fold 24 duplicate test files"); file gone, container `crossing` exists |
| 50 | `test/arealeaves.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 51 | `test/newbest.test.js` | FOLDED: `3a584bbed` (2026-12-10, step 5, "fold 24 duplicate test files"); file gone, container `walkon` exists |
| 52 | `test/petnameload.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 53 | `test/pausestable.test.js` | FOLDED: `3a584bbed` (2026-12-10, step 5, "fold 24 duplicate test files"); file gone, container `pausecard` exists |
| 54 | `test/holidayjudaica.test.js` | FOLDED: `3a584bbed` (2026-12-10, step 5, "fold 24 duplicate test files"); file gone, container `holidaybling` exists |
| 55 | `test/island.contract.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 56 | `test/territories.test.js` | FOLDED: `3a584bbed` (2026-12-10, step 5, "fold 24 duplicate test files"); file gone, container `worldmap` exists |
| 57 | `test/pricedids.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 58 | `test/placepictures.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 59 | `test/shrubs.test.js` | FOLDED: `3a584bbed` (2026-12-10, step 5, "fold 24 duplicate test files"); file gone, container `builder` exists |
| 60 | `test/redeemcodes.test.js` | FOLDED: `3a584bbed` (2026-12-10, step 5, "fold 24 duplicate test files"); file gone, container `redeem` exists |
| 61 | `test/brain.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 62 | `test/editions.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 63 | `test/plankbridge.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 64 | `test/islandgold.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 65 | `test/housewalls.test.js` | FOLDED: `3a584bbed` (2026-12-10, step 5, "fold 24 duplicate test files"); file gone, container `housecamera` exists |
| 66 | `test/marketrules.test.js` | FOLDED: `3a584bbed` (2026-12-10, step 5, "fold 24 duplicate test files"); file gone, container `marketlive` exists |
| 67 | `test/reefkitblending.test.js` | FOLDED: `3a584bbed` (2026-12-10, step 5, "fold 24 duplicate test files"); file gone, container `reeflab` exists |
| 68 | `test/reefbubbles.test.js` | FOLDED: `3a584bbed` (2026-12-10, step 5, "fold 24 duplicate test files"); file gone, container `reef.contract` exists |
| 69 | `test/clanwords.test.js` | FOLDED: `3a584bbed` (2026-12-10, step 5, "fold 24 duplicate test files"); file gone, container `serieswords` exists |
| 70 | `test/jobsboot.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 71 | `test/colonysql.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 72 | `test/snowvillesolid.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 73 | `test/freshcat.words.test.js` | FOLDED: `3a584bbed` (2026-12-10, step 5, "fold 24 duplicate test files"); file gone, container `allwords` exists |
| 74 | `test/coopframing.test.js` | FOLDED: `3a584bbed` (2026-12-10, step 5, "fold 24 duplicate test files"); file gone, container `coopplay` exists |
| 75 | `test/padkeys.scan.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 76 | `test/wordids.test.js` | FOLDED: `3a584bbed` (2026-12-10, step 5, "fold 24 duplicate test files"); file gone, container `wordset` exists |
| 77 | `test/alltext.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 78 | `test/soakslow.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 79 | `test/holidayseason.test.js` | FOLDED: `3a584bbed` (2026-12-10, step 5, "fold 24 duplicate test files"); file gone, container `holidays` exists |
| 80 | `test/supabase-schema.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 81 | `test/soakprofile.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 82 | `test/profilepin.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 83 | `test/platformaudit.fixture.test.js` | STILL THERE, still open (no commit since 2026-12-10 touches it) |
| 84 | `test/settingsadvanced.test.js` | FOLDED: `3a584bbed` (2026-12-10, step 5, "fold 24 duplicate test files"); file gone, container `profile` exists |
| 85 | `test/telechunk.test.js` | STILL THERE, kept on purpose (tests `scripts/`) |
| 86 | `test/coopchunk.test.js` | STILL THERE, kept on purpose (tests `scripts/`) |
| 87 | `test/iosbundle.test.js` | STILL THERE, kept on purpose (tests `scripts/`) |
| 88 | `test/lazybuild.test.js` | STILL THERE, kept on purpose (tests `scripts/`) |
| 89 | `test/tvchunk.test.js` | STILL THERE, kept on purpose (tests `scripts/`) |
| 90 | `test/tvoffline.test.js` | STILL THERE, kept on purpose (tests `scripts/`) |
| 91 | `test/headroom.test.js` | STILL THERE, kept on purpose (tests `scripts/`) |
| 92 | `test/buildsize.test.js` | STILL THERE, kept on purpose (tests `scripts/`) |
| 93 | `test/buildscan.test.js` | STILL THERE, kept on purpose (tests `scripts/`) |

### Are the counts still the numbers the doc's rules would give?

- **1260 files measured:** no. Today `ls test/*.test.js` gives 1317 (1327 with the `test/*/` folders; the 2026-12-17 review of `~/tripq/out/code-review/2026-12-17.md` counted 1316). `docs/test-count-reconcile-2026-12.md` puts 1263 at 2026-12-10, so about 54 files are new since (80 added, 26 deleted, as listed there).
- **24 folded:** yes, still true: all 24 are gone and their containers exist. The count of folded files has not grown.
- **2258 tests in the 52 / 28 files:** not re-derived (it needs a vitest run). Two later test-diet commits (`725bddd3c`, `31421c6af`, table tests, same day) and later edits to `catmodel` and `minimap` (e.g. `6446a8ba5`) changed those containers, so the figure is of 2026-12-10.
- **Candidate list itself (93 rows, 96 contained, 3 protected):** a measurement of 2026-12-10. About 80 test files are new since and some containers changed, so rows 1-93 would shift under a re-measure; "also covered by" names are as measured.

### Verdict: is a re-measure worth the 75 minutes?

1. Not now for the table: all 69 open or kept rows still stand and nothing moved, so a re-run would mostly repeat it.
2. It is worth it only as a start to a "next job" fold pass, because about 80 new files (many beauty-pass contracts) have never been checked for wholly-contained coverage; do it then, on the box, with the 30 "left" rows as the first worklist.
3. The "left" rows need a human choice (move to a better home or leave), not a new measurement, and rule (b)/(c) of `docs/test-diet.md` still apply to every fold.
