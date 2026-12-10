# Test diet: duplicates found by per-file coverage (step 5)

A report only. Nothing was deleted, merged or edited. Made by `node scripts/testdup.mjs` (`--run` then `--analyze --report`).

## How it was measured

- 1260 of the 1260 test files were run **alone** with vitest v8 coverage over `src/`; the covered statement lines and covered branches of each were kept.

- File A is a **candidate** when every line and every branch A covers is also covered by one other file B (identical coverage: the later name is the candidate).
- Files covering fewer than 40 lines+branches are left out (a tiny test fits inside anything and says little).
- Ranked by lines+branches covered, so the biggest wholly-covered files come first. Time is the file's run time alone, with its start-up.
- Protected files (`docs/test-diet.md` rule (b)) are matched by file name, a little wider than the rule on purpose; they are counted, not listed as candidates.
- Measuring took 73 minutes (4400 s) for the files measured (8 at a time, a busy machine).

## Result

- 96 files are wholly contained in another file: **93 may be touched**, 3 are protected, not candidates.
- Contained in is not the same as redundant: coverage says the code ran, not that the same thing was asserted. The next step must check (rule (c)) that the kept file asserts what the folded one did.

## Top 93 candidates

| # | File | Lines | Branches | Seconds | Also covered by (count, first three) |
|---|---|---|---|---|---|
| 1 | `test/areas.test.js` | 49640 | 14096 | 29.5 | 1: `test/platformaudit.test.js` |
| 2 | `test/growtrace.moor.off.test.js` | 18626 | 6242 | 20.8 | 1: `test/flattrace.test.js` |
| 3 | `test/areaimport.test.js` | 15280 | 958 | 25.3 | 3: `test/areas.test.js`, `test/gorgelife.test.js`, `test/platformaudit.test.js` |
| 4 | `test/horizonwater.test.js` | 12352 | 3234 | 19.4 | 24: `test/ambient.test.js`, `test/areas.test.js`, `test/budget.test.js` |
| 5 | `test/growtrace.off.test.js` | 11478 | 3626 | 15.7 | 3: `test/flattrace.test.js`, `test/growtrace.moor.off.test.js`, `test/growtrace.moor.on.test.js` |
| 6 | `test/woodsgrowtrace.off.test.js` | 11377 | 3712 | 16.9 | 3: `test/flattrace.test.js`, `test/growtrace.moor.off.test.js`, `test/growtrace.moor.on.test.js` |
| 7 | `test/minimaptrees.test.js` | 10748 | 2851 | 23 | 1: `test/minimap.test.js` |
| 8 | `test/silhouette.test.js` | 7321 | 1908 | 31.8 | 3: `test/ambient.test.js`, `test/clouds.test.js`, `test/shaderpatches.test.js` |
| 9 | `test/sheen.test.js` | 6425 | 1751 | 16.3 | 2: `test/dogs.test.js`, `test/shaderpatches.test.js` |
| 10 | `test/canopies.test.js` | 5967 | 1857 | 13.8 | 3: `test/borderpost.world.test.js`, `test/budget.test.js`, `test/holidaytreefit.test.js` |
| 11 | `test/lighthousewords.test.js` | 4766 | 967 | 22.5 | 1: `test/lighthousefinds.test.js` |
| 12 | `test/fairstalls.test.js` | 4313 | 1180 | 28 | 48: `test/ambient.test.js`, `test/areas.test.js`, `test/budget.test.js` |
| 13 | `test/catbackitems.flowerbasket.test.js` | 3835 | 1641 | 28.4 | 1: `test/catbackitems.test.js` |
| 14 | `test/catbackitems.haybalepack.test.js` | 3831 | 1637 | 34.3 | 1: `test/catbackitems.test.js` |
| 15 | `test/catbackitems.backpack.test.js` | 3826 | 1629 | 19.2 | 1: `test/catbackitems.test.js` |
| 16 | `test/catbackitems.jetpack.test.js` | 3823 | 1619 | 38.7 | 1: `test/catbackitems.test.js` |
| 17 | `test/catcape.tie.confetticape.test.js` | 3718 | 1515 | 12.6 | 1: `test/catcape.test.js` |
| 18 | `test/catcape.tie.doormatcape.test.js` | 3699 | 1519 | 20.2 | 1: `test/catcape.test.js` |
| 19 | `test/catcape.tie.cape.test.js` | 3689 | 1514 | 17.6 | 1: `test/catcape.test.js` |
| 20 | `test/catgolden.test.js` | 3775 | 1331 | 17.6 | 1: `test/catmodel.test.js` |
| 21 | `test/catcape.tail.confetticape.test.js` | 3594 | 1481 | 16.8 | 3: `test/catcape.fur.confetticape.test.js`, `test/catcape.test.js`, `test/catcape.tie.confetticape.test.js` |
| 22 | `test/catcape.fur.confetticape.test.js` | 3594 | 1481 | 15.9 | 2: `test/catcape.test.js`, `test/catcape.tie.confetticape.test.js` |
| 23 | `test/catcape.tie.beachtowelcape.test.js` | 3608 | 1462 | 32.7 | 1: `test/catcape.test.js` |
| 24 | `test/catcape.tail.doormatcape.test.js` | 3575 | 1485 | 22.4 | 3: `test/catcape.fur.doormatcape.test.js`, `test/catcape.test.js`, `test/catcape.tie.doormatcape.test.js` |
| 25 | `test/catcape.fur.doormatcape.test.js` | 3575 | 1485 | 16.4 | 2: `test/catcape.test.js`, `test/catcape.tie.doormatcape.test.js` |
| 26 | `test/catcape.fur.cape.test.js` | 3565 | 1480 | 17.4 | 2: `test/catcape.test.js`, `test/catcape.tie.cape.test.js` |
| 27 | `test/catcape.tail.cape.test.js` | 3565 | 1480 | 16.6 | 3: `test/catcape.fur.cape.test.js`, `test/catcape.test.js`, `test/catcape.tie.cape.test.js` |
| 28 | `test/catcape.fur.beachtowelcape.test.js` | 3484 | 1428 | 21.1 | 2: `test/catcape.test.js`, `test/catcape.tie.beachtowelcape.test.js` |
| 29 | `test/catcape.tail.beachtowelcape.test.js` | 3484 | 1428 | 11.3 | 3: `test/catcape.fur.beachtowelcape.test.js`, `test/catcape.test.js`, `test/catcape.tie.beachtowelcape.test.js` |
| 30 | `test/reefdecor.test.js` | 4103 | 729 | 17.7 | 42: `test/areas.test.js`, `test/budget.test.js`, `test/coopbudget.test.js` |
| 31 | `test/stalktail.test.js` | 3455 | 1280 | 28.9 | 1: `test/catmodel.test.js` |
| 32 | `test/catcape.sit.confetticape.test.js` | 3339 | 1271 | 12 | 3: `test/catcape.test.js`, `test/catdrape.test.js`, `test/catsitupright.items.test.js` |
| 33 | `test/catcape.sit.doormatcape.test.js` | 3320 | 1272 | 13 | 1: `test/catcape.test.js` |
| 34 | `test/catcape.sit.cape.test.js` | 3310 | 1267 | 17.8 | 2: `test/catcape.test.js`, `test/catsitupright.items.test.js` |
| 35 | `test/catcape.sit.beachtowelcape.test.js` | 3229 | 1215 | 14.1 | 1: `test/catcape.test.js` |
| 36 | `test/catnames.test.js` | 3218 | 1194 | 16.9 | 2: `test/guidewalk.test.js`, `test/straycats.test.js` |
| 37 | `test/phonequarter.test.js` | 4070 | 266 | 16.5 | 1: `test/phonehud.test.js` |
| 38 | `test/greenhousegoals.test.js` | 3409 | 806 | 18.4 | 1: `test/greenhouse.contract.test.js` |
| 39 | `test/glasses.test.js` | 3210 | 989 | 29.6 | 1: `test/catmodel.test.js` |
| 40 | `test/tailplume.test.js` | 3082 | 1010 | 14.3 | 6: `test/catmodel.test.js`, `test/foundwearfit.test.js`, `test/giftwearfit.test.js` |
| 41 | `test/walkcombatlazy.test.js` | 3886 | 191 | 16.8 | 29: `test/areaimport.test.js`, `test/areas.test.js`, `test/errandbrave.test.js` |
| 42 | `test/jobskey.test.js` | 3785 | 155 | 16.9 | 31: `test/jobnotice.test.js`, `test/jobsbatcha.test.js`, `test/jobscrystal.test.js` |
| 43 | `test/seaside-visuals.test.js` | 2971 | 843 | 14.6 | 40: `test/ambient.test.js`, `test/areas.test.js`, `test/budget.test.js` |
| 44 | `test/seasidedusksky.test.js` | 2971 | 842 | 13.8 | 73: `test/ambient.test.js`, `test/areas.test.js`, `test/budget.test.js` |
| 45 | `test/catfaces.test.js` | 2724 | 952 | 16.4 | 1: `test/scarmesh.test.js` |
| 46 | `test/warehouselook.test.js` | 2809 | 765 | 21.7 | 2: `test/budget.test.js`, `test/viewclear2.test.js` |
| 47 | `test/persianears.test.js` | 2598 | 836 | 15.5 | 38: `test/bumps.test.js`, `test/cart.test.js`, `test/catcape.test.js` |
| 48 | `test/waterfoam.test.js` | 2946 | 314 | 15.8 | 53: `test/ambient.test.js`, `test/areas.test.js`, `test/borderpost.world.test.js` |
| 49 | `test/crossinglock.test.js` | 2945 | 247 | 16.2 | 1: `test/crossing.test.js` |
| 50 | `test/arealeaves.test.js` | 2537 | 127 | 15.4 | 2: `test/errandhopplay.test.js`, `test/jobsplayable.test.js` |
| 51 | `test/newbest.test.js` | 1942 | 215 | 15.2 | 1: `test/walkon.test.js` |
| 52 | `test/petnameload.test.js` | 1208 | 477 | 14.6 | 5: `test/catmerge.paws.test.js`, `test/catsync.test.js`, `test/offwords.test.js` |
| 53 | `test/pausestable.test.js` | 1420 | 105 | 20 | 1: `test/pausecard.test.js` |
| 54 | `test/holidayjudaica.test.js` | 1031 | 425 | 16.5 | 1: `test/holidaybling.test.js` |
| 55 | `test/island.contract.test.js` | 1200 | 183 | 13.6 | 68: `test/ambient.test.js`, `test/areas.test.js`, `test/birthdaygathering.test.js` |
| 56 | `test/territories.test.js` | 1040 | 308 | 20.2 | 2: `test/placecard.test.js`, `test/worldmap.test.js` |
| 57 | `test/pricedids.test.js` | 895 | 280 | 10.9 | 3: `test/catmerge.paws.test.js`, `test/savekeys.test.js`, `test/upstairs.test.js` |
| 58 | `test/placepictures.test.js` | 959 | 74 | 15.8 | 52: `test/a11y-names.test.js`, `test/catbuilder-picker.test.js`, `test/catstats/live.test.js` |
| 59 | `test/shrubs.test.js` | 833 | 111 | 10.5 | 1: `test/builder.test.js` |
| 60 | `test/redeemcodes.test.js` | 684 | 67 | 15.4 | 3: `test/giftevents.test.js`, `test/makecode.test.js`, `test/redeem.test.js` |
| 61 | `test/brain.test.js` | 668 | 64 | 14.7 | 492: `test/a11y-names.test.js`, `test/allwords.test.js`, `test/areacoverage.test.js` |
| 62 | `test/editions.test.js` | 668 | 64 | 13.5 | 493: `test/a11y-names.test.js`, `test/allwords.test.js`, `test/areacoverage.test.js` |
| 63 | `test/plankbridge.test.js` | 600 | 85 | 27.8 | 109: `test/ambient.test.js`, `test/areas.test.js`, `test/birthdaywalk.test.js` |
| 64 | `test/islandgold.test.js` | 596 | 59 | 13.3 | 104: `test/ambient.test.js`, `test/areaimport.test.js`, `test/arealeaves.test.js` |
| 65 | `test/housewalls.test.js` | 319 | 158 | 26.4 | 1: `test/housecamera.test.js` |
| 66 | `test/marketrules.test.js` | 345 | 129 | 13.8 | 1: `test/marketlive.test.js` |
| 67 | `test/reefkitblending.test.js` | 424 | 29 | 15.4 | 5: `test/reefdivers.test.js`, `test/reeflab.test.js`, `test/reeflabshow.test.js` |
| 68 | `test/reefbubbles.test.js` | 275 | 85 | 14.4 | 12: `test/crashhunt.reef.test.js`, `test/jobsreef.test.js`, `test/reef.contract.test.js` |
| 69 | `test/clanwords.test.js` | 269 | 73 | 15.7 | 1: `test/serieswords.test.js` |
| 70 | `test/jobsboot.test.js` | 274 | 47 | 10.2 | 43: `test/birthdaywalk.test.js`, `test/errandhopplay.test.js`, `test/errands.test.js` |
| 71 | `test/colonysql.test.js` | 248 | 46 | 13 | 523: `test/a11y-names.test.js`, `test/allwords.test.js`, `test/areaLifeCowalk.test.js` |
| 72 | `test/snowvillesolid.test.js` | 159 | 38 | 15.3 | 36: `test/areaimport.test.js`, `test/areas.test.js`, `test/budget.test.js` |
| 73 | `test/freshcat.words.test.js` | 95 | 47 | 10 | 1: `test/allwords.test.js` |
| 74 | `test/coopframing.test.js` | 98 | 40 | 14.2 | 1: `test/coopplay.test.js` |
| 75 | `test/padkeys.scan.test.js` | 96 | 40 | 13.9 | 16: `test/allwords.test.js`, `test/catbuilder-picker.test.js`, `test/clanphrases.test.js` |
| 76 | `test/wordids.test.js` | 79 | 42 | 16.6 | 1: `test/wordset.test.js` |
| 77 | `test/alltext.test.js` | 79 | 37 | 15.2 | 964: `test/a11y-names.test.js`, `test/allwords.test.js`, `test/ambient.test.js` |
| 78 | `test/soakslow.test.js` | 62 | 47 | 12.4 | 2: `test/couchsettings.test.js`, `test/settings.test.js` |
| 79 | `test/holidayseason.test.js` | 50 | 36 | 13.3 | 1: `test/holidays.test.js` |
| 80 | `test/supabase-schema.test.js` | 58 | 24 | 18.9 | 1: `test/telemetry.test.js` |
| 81 | `test/soakprofile.test.js` | 52 | 26 | 13.3 | 2: `test/adaptquality.test.js`, `test/deviceprofile.test.js` |
| 82 | `test/profilepin.test.js` | 34 | 25 | 15.1 | 2: `test/hud.test.js`, `test/profile.test.js` |
| 83 | `test/platformaudit.fixture.test.js` | 37 | 19 | 14.9 | 16: `test/cuestories-a.test.js`, `test/errandbrave.test.js`, `test/errandhop.test.js` |
| 84 | `test/settingsadvanced.test.js` | 30 | 12 | 17.8 | 1: `test/profile.test.js` |
| 85 | `test/telechunk.test.js` | 35 | 6 | 17.9 | 139: `test/a11y-names.test.js`, `test/areacoverage.test.js`, `test/areaimport.test.js` |
| 86 | `test/coopchunk.test.js` | 35 | 6 | 16.5 | 134: `test/a11y-names.test.js`, `test/areacoverage.test.js`, `test/areaimport.test.js` |
| 87 | `test/iosbundle.test.js` | 35 | 6 | 16.5 | 136: `test/a11y-names.test.js`, `test/areacoverage.test.js`, `test/areaimport.test.js` |
| 88 | `test/lazybuild.test.js` | 35 | 6 | 15.6 | 137: `test/a11y-names.test.js`, `test/areacoverage.test.js`, `test/areaimport.test.js` |
| 89 | `test/tvchunk.test.js` | 35 | 6 | 15.4 | 140: `test/a11y-names.test.js`, `test/areacoverage.test.js`, `test/areaimport.test.js` |
| 90 | `test/tvoffline.test.js` | 35 | 6 | 14.3 | 141: `test/a11y-names.test.js`, `test/areacoverage.test.js`, `test/areaimport.test.js` |
| 91 | `test/headroom.test.js` | 35 | 6 | 10.5 | 135: `test/a11y-names.test.js`, `test/areacoverage.test.js`, `test/areaimport.test.js` |
| 92 | `test/buildsize.test.js` | 35 | 6 | 9.6 | 133: `test/a11y-names.test.js`, `test/areacoverage.test.js`, `test/areaimport.test.js` |
| 93 | `test/buildscan.test.js` | 35 | 6 | 9.5 | 132: `test/a11y-names.test.js`, `test/areacoverage.test.js`, `test/areaimport.test.js` |

## Protected, not a candidate

Wholly contained in another file, but the diet rules protect them. The largest 3:

| File | Lines | Branches | Rule |
|---|---|---|---|
| `test/savefixture.test.js` | 1266 | 535 | save / sanitizer / cloud |
| `test/boardcloud.test.js` | 104 | 56 | save / sanitizer / cloud |
| `test/postdeploysmoke.test.js` | 35 | 6 | smoke |

