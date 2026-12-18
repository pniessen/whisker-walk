# Review: do the numbers and rules in `docs/test-diet.md` still match the repo? (2026-12-17)

Read at `3788c83ee` (`origin/main`): `docs/test-diet.md` (79 lines), the review of 2026-12-11
(`docs/reviews/2026-12-11-test-diet-doc.md`), `scripts/testdiet.mjs`, `test/fixtures/test-diet-baseline.json`,
`.github/workflows/{ci,nightly-full}.yml`, `docs/test-count-reconcile-2026-12.md`, and the files rule (b) names.
`testdiet.mjs --record` and `--check` were **not** run (each runs the whole suite with coverage). No test, rule or baseline was changed.
`docs/test-diet-duplicates.md` is reviewed in a separate job and was left alone.

## Verdict

The rules and the tool descriptions still match. Three things were stale or loose and are fixed in `docs/test-diet.md`:
the "Why" numbers were only history (now shown next to today's), and rule (b) named patterns that match fewer files than its words
suggest (now said plainly; the rule itself is unchanged).

## Table

| Doc line | What it says now | Evidence | Verdict |
|---|---|---|---|
| L5 "about 30,000 tests in about 1,500 files" | the size at the baseline | baseline JSON: 1491 files, 30228 tests (2026-12-08). Today: **1321 files** (`npx vitest list --filesOnly`, 1321 lines; `find test -name '*.test.js'` also 1321). Tests: about 28,100 by the reconcile page's arithmetic (29,047 on Dec 10, -233 +1,479 -3,194 +990, `test-count-reconcile-2026-12.md:28-35`, measured with `vitest list --json`) | true as history; fixed: today's figures added |
| L5 "`--shard=N/4`... now 8 shards" | 8 | `ci.yml:52` `shard: [1..8]`, `ci.yml:60` `--shard=…/8`; also `nightly-full.yml:22,32` | true |
| L7 goal "about 15-18k tests" | target | by the same arithmetic the suite is at about 28k, so the goal is far from met; no file contradicts it | still the goal, not yet reached; left as is |
| L14 / `testdiet.mjs:3-5` 0.5 points, line AND branch | 0.5 | `testdiet.mjs:15` `MAX_DROP = 0.5`, `:88-89` line and branch checks | true (the brief's "`:13`" is now `:15` for the constant; `:13` is the baseline path) |
| L14 baseline `test/fixtures/test-diet-baseline.json` | exists | `testdiet.mjs:13`; JSON: 2026-12-08, `15a8e7a7`, line 97.37, branch 89.46 | true |
| L36-40 baseline "still the one of 2026-12-08 (`15a8e7a7`)" | | `git log` on the file: only `df3e0e2e5` | true |
| L33-38 `--record`, `--check`, `--from-existing`, `--wall=`, `VITEST_MAX_WORKERS` | | `testdiet.mjs:17,26,27,36`; the warning-only failed tests are unchanged since the last review | true |
| (b) flat-trace fixtures, `test/flattrace*.test.js` | exist | `test/fixtures/flat-trace.{gameplay,render}.json`, `test/flattrace.test.js`, `test/flattrace.offwords.test.js` | true |
| (b) save-format / save-keys / catmerge / cloud tests | exist | `savekeys.test.js`, `catmerge.test.js`, `catmerge.paws.test.js`, `cloud.test.js`, `cloud.hop.test.js`, `cloudsave.sql.test.js`, `cloudsync.test.js`, `loadfromcloud.test.js`, `cloudundo.test.js`, `boardcloud.test.js` | true |
| (b) "sanitizer" tests | no file has "sanit" in its name | `find test -name '*sanit*'` is empty | pattern matches nothing; fixed (wording says so) |
| (b) security scans: htmlsink, CSP, eval/inline | exist | `htmlsink.scan.test.js`, `htmlsink.allow.json`, `csp.test.js`; no file named "eval" or "inline" (those checks sit in the scans) | true; wording fixed |
| (b) `scripts/smoke.mjs` | exists | `scripts/smoke.mjs`; tests `smoke.test.js`, `postdeploysmoke.test.js` | true |
| (b) `*.walk.test.js` | 8 files | `ls test/*.walk.test.js`: 8; 54 test files have "walk" in the name | true as a pattern; count now stated |
| (b) `budget*.test.js` | 1 file | only `test/budget.test.js`; `coopbudget`, `housebudget`, `lifebudget` do not match; `scripts/buildjson.mjs` exists | true as a pattern; fixed (said plainly) |
| L29 "Exactly (b)" | | (b) is patterns, no file list | fixed: "as patterns" |
| Tools: `grid`, `rowsIt`, `describeRows`, `pinsTable` helpers | exist | `test/helpers/{grid,table,pins,cape}.js` | true |
| Step 7 pins files `test/<area>.pins.test.js` | 6 files | found, ground, purity, safety, ui, walk | true |
| Steps 1-3 contract files | 36 files | `ls test/*.contract.test.js` (34 on 12-11) | true |
| Nightly workflow | exists | `.github/workflows/nightly-full.yml` | true |

## How the test count was found

1. **Files**: `npx vitest list --filesOnly`: 1321 (agrees with `find`). This is exact.
2. **Tests, static grep** (read-only): `it(`/`test(` calls at line start in `test/**/*.test.js`: about 24,200 (24,452 with `.each`/`.skip`/`.only`
   forms). This **undercounts** the real total: one `it.each` line makes many tests, and `rowsIt`/`describeRows` (100 call sites) and
   `grid()` samples change the count again.
3. **Tests, a real run**: `npm run test:quick` (`WW_TEST_QUICK=1`, grids sampled) on this branch: **24,943 tests in 1,250 files, all passed**
   (1951 s with `VITEST_MAX_WORKERS=3` on a busy box). This is the quick-mode count, so it is lower than a full-grid run.
4. **Tests, `vitest list`**: the full `npx vitest list` did not finish in 400 s on a busy box, so no number came from it.
   The full-grid figure (about 28,100) is the reconcile page's, which used `vitest list --json` and checked it against a real run.

## Not changed / follow-ups

- The goal "about 15-18k" is the owner's; the suite is at about 28k, so most of the diet is still ahead.
- The 2026-12-11 follow-ups (a concrete protected-file list including `growtrace.*` and the wider `*budget*`/`*walk*` files; an owner decision on
  re-recording the 2026-12-08 baseline; "step 6" to "step 7" in `test/helpers/pins.js:1`; `docs/test-count-reconcile-2026-12.md:56` also still says step 6 for tables, which is right there) are still open.
