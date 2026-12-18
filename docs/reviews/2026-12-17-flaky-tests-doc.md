# Review: does docs/flaky-tests.md still list the right tests, timeouts and fixes? (2026-12-17)

**Short answer.** Yes. All five named tests exist, every stated timeout is still in the file, the fix in `junglewingplan.js`
and `housesound.js` is still there, and all five cited commits exist. Nothing in the doc is wrong. It is still a record of one
round of load flakes (2026-11), not a live list. Two flakes found since 12-10 were not in it; one plain wording fix adds them.

Read only: no test was run or changed, `scripts/flaky-load.sh` was not run. Checked on `main` at `f465bd9d0`. Line numbers for
`docs/flaky-tests.md` are before this change.

## Claims in the doc

| # | Doc line | Says | Proof (file:line) | Verdict |
|---|---|---|---|---|
| 1 | 3 | Commit `59634cf1` exists | `git cat-file -e 59634cf1` ok | True |
| 2 | 3 | Commits `c160f1f0c`, `5edcab5de` (unseeded randomness) exist | `git cat-file -e` ok for both | True |
| 3 | 7 | `gorgelife` "on any other area none of this exists" | `test/gorgelife.test.js:427` | True |
| 4 | 7 | It keeps a 120 s budget | `test/gorgelife.test.js:473` (`120000`) | True |
| 5 | 7 | PLATES built from the plan alone (`59634cf1`) | `src/world/junglewingplan.js:60-61` (comment and `PLATES`); the only `TABLE` read is inside an object in a function, `:98` | True |
| 6 | 8 | `areaimport` "draws no random number and paints nothing" | `test/areaimport.test.js:9` | True |
| 7 | 8 | Per-test timeout 180 s | `test/areaimport.test.js:20` (`180_000`), the only explicit limit in the file | True |
| 8 | 8 | Default is 30 s | `vite.config.js:210` (`testTimeout: 30000`) | True |
| 9 | 9 | `housefinds` yarn ball, wall and stair cases | `test/housefinds.test.js:555` (wall), `:599` (cellar wall), `:613` (cellar stair); yarn ball cases are the other `it`s | True |
| 10 | 9 | Timeouts raised to 180 s | All 17 explicit limits in the file are `180_000` (`:104` to `:627`); none is 60 or 90 s any more | True |
| 11 | 9 | `audio.tick?.()` in `housesound.js` | `src/world/housesound.js:75`, `:88` | True |
| 12 | 10 | `catcape` "sitting, the cloth never comes within 1 cm of the tail" | `test/catcape.test.js:192` (`every row: sitting, ...`) | True |
| 13 | 10 | Timeouts 30 s to 180 s | `test/catcape.test.js:145`, `:215` (`180_000`) | True |
| 14 | 10 | PRs run a sample, `WW_TEST_GRID=full` runs all | `test/foundwearfit.test.js:29`, `test/catnap.test.js:32`, `test/nightlyworkflow.test.js:15` | True |
| 15 | 11 | `audio.test.js` exists, no failure on record, not changed | File exists; no explicit timeout in it (the `timeouts` hits are counters of faked `setTimeout`) | True; old logs are gone, so "no failure on record" cannot be re-checked |
| 16 | 15-17 | `scripts/flaky-load.sh`: three loops per core, `LOAD=n`, five runs, kills only its own | `scripts/flaky-load.sh:4-12` | True (not run) |
| 17 | 19 | "A timeout in the 180 s range means a real hang" | Holds for the 180 s tests; not for `gorgelife` (120 s) or the 30 s default | True, as in the 12-10 review (its claim 13) |

Of the cited commits the doc names, all three it asks about exist. `5a47c82f9` and `3fdab57c7` (used by the 12-10 review) also exist.

## Flakes seen since 12-10 that the doc did not know

Searched `git log --since=2026-12-10` (by message: flak, seed, time out; and by diff: explicit limits, `retry`, `testTimeout`).
No test file had an existing limit raised and none has `retry` or a `testTimeout` change. Two commits fix real load or random flakes:

| Commit | Date | File | What |
|---|---|---|---|
| `9d4385f14` | 12-11 | `test/catgait.test.js` | Trot-skip rows built up to 1000 cats and timed out on a busy machine; now one reused cat. A new load-flaky candidate. |
| `c218d7b7b` (PR #1230, `330ef84a3`) | 12-11 | `test/seasidestars.test.js` | The star test failed when a stray spawned beside the star: random-placement flake, not load. |

Both are now named in `docs/flaky-tests.md` (plain wording change, no test touched).

New files with big explicit limits (not flakes, set at creation): `cattailhead` (60 to 300 s), `catnap` (120 s), `catstair`
(120 s), `docks.contract` (120 s), `noages.scan` (120 s), `longdrydam`, `longdrypines`, `mochi.hayloft.walk` (360 s, from
`680d183c9`), and 90 s on `raftstory`, `roofs.contract`, `sockstory`, `fair.contract`, `market.contract`,
`placestoryfair.walk`, `placestorymarket.walk` (the "Every press answers" work). Their limits show which files expect to be slow;
none shows a recorded failure. `longdrydam` and `longdrypines` at 360 s now exceed the 12-10 review's top row (300 to 600 s still).

## Not checked

- Whether any of these tests fails on CI today: that needs CI history, which was not read.
- The `/tmp/int*.out` evidence (gone, as in the 12-10 review).

## Follow-up

When a file next times out under load, add it to the doc with its commit, so the list stays real data.
