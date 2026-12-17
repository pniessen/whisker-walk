# Review: does `docs/test-diet.md` still match the diet tools, steps and protected list? (2026-12-11)

Read at `d8a7ef8b3` (`origin/main`): `docs/test-diet.md` (as it was, 74 lines), `scripts/testdiet.mjs`,
`test/fixtures/test-diet-baseline.json`, `test/helpers/{grid,table,pins,cape}.js`, `.github/workflows/{ci,nightly-full}.yml`,
`docs/test-diet-duplicates.md`, `docs/pin-tests.md`, the two 2026-12-10 reviews, and `git log --since=2026-12-08` on the diet files.
Nothing was run beyond reading and listing files. No test was changed and the baseline was not re-recorded.

## Verdict

The tools section is accurate. The page had gone stale in **the steps** (a duplicate "6.", no step marked done but 4) and
in **one number in "Why"** (4 shards, now 8). The **protected list** is accurate only as patterns: it names no files, and
two patterns match fewer files than a reader would expect. Small corrections to `docs/test-diet.md` are **in this PR**
(the findings marked "fixed"); the rest are follow-up jobs.

## Table

| Claim (line in the old page) | Verdict | Evidence |
|---|---|---|
| L5 "CI ran `--shard=N/4`" | stale (fixed: says it is now 8) | `ci.yml:51-60` matrix `[1..8]`, `--shard=…/8`; same in `nightly-full.yml` |
| L5-7 "about 30,000 tests in about 1,500 files" | true as history | baseline: 1491 files, 30228 tests; now 1279 `test/*.test.js` files |
| L14 `--check` fails on a 0.5-point drop of line or branch | true | `testdiet.mjs:12` `MAX_DROP = 0.5`, `:84-91` |
| L33 `--record` rewrites the baseline | true | `testdiet.mjs:75-80` |
| L36 "honours `VITEST_MAX_WORKERS`" | true | the env is passed to vitest (`testdiet.mjs:37`); vitest reads it itself (not in `vite.config.js`) |
| Tools: failing tests do not fail `--check` | missing (fixed) | `testdiet.mjs:70-73` warns only; the 2026-12-10 coverage review saw 53 failures that way |
| Tools: `--from-existing`, `--wall=` flags | missing (fixed) | `testdiet.mjs:22-23` |
| Tools: baseline is from 2026-12-08 (`15a8e7a7`) and compares the whole tree | missing (fixed) | baseline JSON; `docs/reviews/2026-12-10-test-diet-coverage.md` "Coverage" |
| L37 `grid(items, { keep, sample, seed })`, every item on `WW_TEST_GRID=full` | true | `grid.js:33-37`; default `sample` 12 was missing (fixed); `gridCover` default is 4 |
| L39 nightly runs full grid and coverage check, not required | true | `nightly-full.yml` jobs `full-grid` (8 shards) and `coverage-check`; `test/nightlyworkflow.test.js` exists |
| L40 coverage off unless `--coverage`, reports in gitignored `coverage/` | true | `vite.config.js:206-211` |
| L44 step 0 | true, now marked done (fixed) | `df3e0e2e5` |
| L45 steps 1-3 contract files | true, now marked done (fixed) | 34 `test/*.contract.test.js` |
| L46-52 step 4 done; `grid`, `cover`, `gridCover`; sampled list | true | all 12 named files exist and import `test/helpers/grid.js` (catcape via `helpers/cape.js`); "a PR runs the first and last rows" is true of `gridCover` only, not plain `grid()` |
| L52 "Not sampled" files (foundspots, errandspots, greenhousesolid, water, interactions, progression) | true | all exist; none imports `grid.js` |
| L53-55 step 5 "The next step takes it" | stale (fixed) | the measurement (`1d161150b`) and 24 folds (`3a584bbed`) merged; rows "left for the next job" in `docs/test-diet-duplicates.md` are open. That file says 1260 files; the tree now has 1279 |
| L56-59 step 6 tables: `rowsIt`, `describeRows`, `test/table.helper.test.js` | true | `table.js:63,110`; diet-tables-a/b merged (`725bddd3c`, `31421c6af`) |
| L61 second "6." (source pins) | wrong numbering (fixed: 7, "in progress, batch 1 of 4 merged") | `164cc22e4`, `bf59aefc0` |
| L66 `test/<area>.pins.test.js`, `pinsTable()` in `test/helpers/pins.js` | true | 6 files: found, ground, purity, safety, ui, walk; each calls `pinsTable` |
| L29 "Exactly (b)... does not edit these files" | true but loose | (b) gives patterns, no file list; see next three rows |
| (b) "`*.walk.test.js`" | narrower than the real set | 8 files match `*.walk.test.js`; 46 test files have "walk" in the name (`roofswalk`, `worldwalk.*`, `guidewalk`, `*cowalk`...). `testdup` protects by wider name match |
| (b) "sanitizer" tests, "eval/inline checks" | no file of that name | no `test/*sanit*`; the checks live in `csp.test.js`, `htmlsink.scan.test.js`, `buildscan.test.js`, `privacyscan.test.js`, `padkeys.scan.test.js` |
| (b) "`budget*.test.js`" | matches one file | only `test/budget.test.js`; `housebudget`, `lifebudget`, `coopbudget` do not match the prefix |
| (b) frozen-trace tests | incomplete | `flattrace*.test.js` is named, but `growtrace.*.test.js` and `woodsgrowtrace.*` (kept as "frozen trace" in `docs/test-diet-duplicates.md`) are not in (b) |
| (b) files that exist | true | `flattrace.test.js`, `flattrace.offwords.test.js`, `test/fixtures/flat-trace.{gameplay,render}.json`, `savekeys`, `catmerge*`, `cloud*`, `csp`, `htmlsink.scan`, `budget`, `scripts/smoke.mjs`, `scripts/buildjson.mjs`, `smoke.test.js`, `postdeploysmoke.test.js` |
| `test/helpers/pins.js:1` says "docs/test-diet.md, step 6" | stale after the renumbering | pins step is now 7 (comment in a test helper, left alone: no test file changed here) |

## Checked, nothing found

- Every file the protected list and the sampled/not-sampled lists name exists (listed above).
- `CLAUDE.md` and `CONTRIBUTING.md` describe the exception and the `--check` row the same way as the page.
- `docs/test-diet-duplicates.md` method (per-file coverage, `testdup.mjs --run`, `--analyze --report`) matches `testdup.mjs:3-10`.
- `cover()` / `gridCover()` are what step 4 says (greedy cover, first and last, seeded sample).
- The nightly workflow's Node version rule is guarded by a test, as its header says.

## Suggested follow-up jobs

1. **protected-list-names**: turn rule (b) into a concrete checked list (a `test/fixtures/test-diet-protected.json` or a printed
   list from `testdiet.mjs`) that includes `growtrace.*`, `woodsgrowtrace.*`, the wider `*walk*` and `*budget*` files and
   the real security-scan files, so a diet PR can be checked against it mechanically. Decide with the owner whether the
   wider set is meant (the page says "exactly (b)").
2. **diet-baseline-refresh**: ask the owner whether to re-record the baseline (it is 3 days and many merges old); only the
   owner's approval allows `--record`.
3. **pins-helper-comment**: change "step 6" to "step 7" in `test/helpers/pins.js:1` (one comment; a diet PR or any PR that may touch helpers).
4. **dups-doc-count**: re-run `testdup.mjs --analyze --report` after the next folds so the 1260-file figure and the open rows are current.
