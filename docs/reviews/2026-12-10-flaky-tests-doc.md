# Review: does docs/flaky-tests.md still name the tests that really flake? (2026-12-10)

**Short answer.** The five tests it names all exist and pass, and its fixes are still in the code. It is a record of one
round of load flakes (2026-11-28), not a current list. Two of its general statements were stale and are fixed here. It
says nothing about CI, the heavy-file list, or the flakes found since.

Line numbers for `docs/flaky-tests.md` are those **before** this change. No test or config was changed.

## Claims in the doc

| # | Claim (`docs/flaky-tests.md`) | Verdict | Evidence |
|---|---|---|---|
| 1 | `:3` The rows are tests that passed alone and failed in a full run; evidence in `/tmp/int*.out` | Not checkable | Those files are not in the repo or on this VM. |
| 2 | `:3` "Two causes only: an import cycle ... and a per-test timeout too short" | **Stale** | Unseeded randomness has flaked since: a wrong passphrase that sometimes "decrypts" (commit `c160f1f0c`, `test/recoveryfiles.test.js`) and a random walk seed (commit `5edcab5de`, `test/blackbirds.test.js`). Fixed in the doc. |
| 3 | `:3` No assertion weakened, no game behaviour changed | True | Commit `5a47c82f9` changes only timeouts in the three test files. `59634cf1` changes how one table is built and adds a test. |
| 4 | `:7` `gorgelife` "on any other area none of this exists", 120 s budget | True | `test/gorgelife.test.js:427`, `:469`. Took 59 s and 71 s here (load average about 70 on 16 cores), so less than 2x spare on a starved machine. |
| 5 | `:7` PLATES built from the plan alone, with an import-order regression test (`59634cf1`) | True | `src/world/junglewingplan.js:54-55`; the test went into `test/junglerace.test.js`. The one later read of `TABLE` (`:92`) is inside a function, so it does not depend on load order. |
| 6 | `:8` `areaimport` "draws no random number and paints nothing", 180 s | True | `test/areaimport.test.js:9`, `:20`. "~10 s alone" was 4.2 s here; it depends on the machine, left as written. |
| 7 | `:9` `housefinds` yarn ball, wall and stair cases; timeouts 180 s | True | `test/housefinds.test.js:517`, `:555`, `:599`, `:613`. Single cases took 1 to 7 s here ("~1.4 s alone"). |
| 8 | `:9` `audio.tick?.()` in `housesound.js` | True | `src/world/housesound.js:75`, `:88`, `:118`. |
| 9 | `:10` `catcape` "sitting, the cloth never comes within 1 cm of the tail", 30 s raised to 180 s | True | `test/catcape.test.js:191`, `:214`. |
| 10 | `:10` the sweep covers "every cape and sit pose" | **Stale** | Since the test diet (commit `3fdab57c7`) a pull request runs a covering sample of cat and cape cases (`test/helpers/cape.js:33-37`); all of them run only with `WW_TEST_GRID=full`, nightly (`.github/workflows/nightly-full.yml`). Fixed in the doc. |
| 11 | `:11` `audio.test.js` has no failure on record; every leak is in `lighthouse*` tests | Partly checkable | The file exists and passes. The old logs are gone. |
| 12 | `:15-17` `scripts/flaky-load.sh`: three busy loops per core, `LOAD=n`, five runs, kills only its own | True | `scripts/flaky-load.sh:4-11`; the `nproc` fallback works on Linux. Not run here (the VM was already loaded). |
| 13 | `:19` `areaimport` timed out in 2 of 3 runs before the fix; a timeout near 180 s means a hang | History / true for the 180 s tests | Not true of tests with shorter limits, such as claim 4's 120 s and the 30 s sweeps below. |

## Missing from the doc

**How CI handles flakes.** Not mentioned at all.

- No retry anywhere: `vite.config.js` sets no `retry`, and no test or workflow does. A flake fails the check.
- The default limit is `testTimeout: 30000` (`vite.config.js:201`), pinned by `test/iosbuild.test.js:30-31`.
- CI runs eight shards (`.github/workflows/ci.yml:51`, `:59`; the same in `deploy.yml:111`, `:134`), each job limited to 30 minutes
  (`ci.yml:47`), `fail-fast: false`. Vitest's own worker count is used (nothing in `ci.yml` or `vite.config.js` sets one).
- Shards are dealt by `test/heavy.js` (`HEAVY_COST`, `dealShards`), and heavy files start first. Of the five named files,
  `gorgelife` and `housefinds` are heavy (`test/heavy.js:45`, `:78`, so `npm run test:quick` skips them); `catcape` is only in
  the second, dealing-only table (`:136`); `areaimport` and `audio` are in neither. (`docs/ci-timing.md` describes the
  2026-12-10 re-measurement.)
- `scripts/balanced-run.sh` caps workers (5 on the laptop `:12`, 4 on the box `:22`). It changes no timeout.

**CLAUDE.md's note** that the heavy Reef, Fair and Gorge tests can time out on a busy machine is not in the doc.

**Newer load timeouts**, recorded elsewhere without file names: `docs/reviews/2026-12-10-l6-gates.md:56-58`,
`2026-12-10-startup-diet-6.md:62-64`, `2026-12-10-walk-builder-split.md:63-65`. So the doc cannot be checked against them,
and nobody can tell which files flake most today. This review did not measure that either.

**What timed out while gating this review.** The full suite, run in 16 shards on the shared VM (load average 70 to 80 on
16 cores, far worse than a normal run), had many time-limit failures, most of them at the 30 s default. They touched files
including `gorgelife` (a row of this doc), `housecamera`, `houseguards`, `jobsreef`, `treehouse.contract`, `reefsealride`,
`crashhunt.reef`, `reeflab`, `catcodes` and `roofs`. This shows which files have the least spare time on a starved
machine, not which flake on CI. `housecamera` and `houseguards` also passed their own longer limits (60 to 180 s) under
that load. Every file that failed passed when rerun in smaller groups, most with a longer default limit.

**Tight spot to watch.** The cape sweeps that were split out of `catcape.test.js` into 16 files (`catcape.{fur,tail,sit,tie}.*`)
run with explicit 30 s limits (`test/helpers/cape.js:131`, `:151`, `:185`, `:214`). An explicit limit also overrides
`--testTimeout`. Their slowest cases took 10 to 14 s here with load average 78: about 2x spare. No failure is on record.

**Files with a limit over 30 s that the doc does not list.** The doc names four such files; about 200 test files set one.
Listing them all in the doc would go stale at once, so I did not. The longest:

| Limit | Files (under `test/`) |
|---|---|
| 600 s | `bootprefetch`, `lazybuild`, `soakprecache` (real builds), `longdryguide.gorge`, `longdryguide5` |
| 300 s | `bundlewords`, `coopchunk`, `iosbundle`, `jobsnoticezones`, `longdryguide2`, `longdryguide3`, `rolequest.leader`, `telechunk`, `tvchunk`, `tvoffline` |
| 240 s | `catrealposes`, `errandhopplay`, `holidaytrees`, `houselights`, `longdrydam`, `longdrygathering`, `people.reach`, `privateedition`, `waterlooks` |

All files with an explicit limit over 30 s, found by text search (names without `.test.js`; a search like this can miss
or over-count an unusual spelling):

```
areaimport areas birthdaywalk boardpack bootprefetch builder bumps bundlewords camp.contract canopies catcape catcoat
catdrape cathats catland catmodel catnap catrealposes catsit cattail cattailhead caveroom clouds cloudsave.sql
coopchunk coopm5fair coopm5gaps coopm5gorge coopm5house coopm5roofs coopreef crashhunt.moon crashhunt.reef
critters.people crystal.contract dencats-den docks.contract dockstory dogs edges errandbrave errandhop errandhopplay
errands errandsniff errandspots errandstalk fairgames fairshow.people farm.contract farmjobs fishjump flattrace folds
forestfloor gatewayspots ghosts gorge.contract gorge gorgeclan gorgeday2 gorgehighlands gorgelife gorgelight
gorgerock-guard gorgerock2 grass greenhouse.contract greenhousegame groundsystems hagrid headaim helpers/couchplace.js
helpers/fightcamworld.js henfight holidaybling holidaysnowstars holidaytreefit holidaytrees housebudget housecamera
housecowalk housefinds housegame houseguards houselights houseload housemoves houseroom housesecret housestory
housethings housetour housewonder htmlsink.scan iosbundle jobsniff jobsnoticezones jobsplayable jobsstories
jobswalklife lazybuild lighthouseclimb lighthousegame lighthousekitten lighthousestair longdry.contract longdry
longdryceremony longdrydam longdrygathering longdrygorge longdryguide.gorge longdryguide longdryguide2 longdryguide3
longdryguide4 longdryguide5 longdryguide8 longdryguide8b longdrymoor longdrypines longdryriver longdrywoods
marketcowalk marketgame marketlive marketplay marshlife mochi.hayloft.walk mochi.walk monthly moonrobots
moor.contract moor musicthemes narrows passport pathribbon pebblestory people.drape people.parts people.reach
pines.contract pines placestory placestoryfair.view placestoryfair.walk placestorymarket.walk platformaudit
privateedition quayside raftstory reef.contract reeflabshow reefridelive reefsealride rivalworld river.contract river
riverbarriers rockrelief rolequest.deputy rolequest.deputyspots rolequest.elder rolequest.elderspots rolequest.leader
rolequest.leaderspots rolequest.queen rolequest.queenspots rolequest.spots roofs.contract roofs roofsbirds
roofslifectx scarmesh secretgarden.walk sheen skyglide snowville.contract soakprecache sockstory stalktail straycats
straystuck straywater telechunk telegates.walk telemoon telesuit trailidentity trails traversalbaseline tunnel
tunnel.walk tvchunk tvoffline upstairs.walk viewclear2 walkcast walkearned walkfreed walkon warehouselook
waterevening waterlooks
```

## Suggested follow-ups

1. Add a short "In CI" section to `docs/flaky-tests.md`: no retries, eight shards, the 30 s default, run a timed-out file alone.
2. When a file times out under load, add its name to the doc, so there is real data.
3. Consider 120 s for the four sweeps in `test/helpers/cape.js` (a test change, so its own pull request).
