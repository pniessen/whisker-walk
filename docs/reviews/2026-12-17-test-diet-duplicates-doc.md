# Review: do the rows of `docs/test-diet-duplicates.md` still match the test files? (2026-12-17)

Read at `0843f0e09` (`origin/main`): `docs/test-diet-duplicates.md` (93 rows), `docs/test-diet.md`, `scripts/testdup.mjs`,
`scripts/testdiet.mjs`, `test/fixtures/test-diet-baseline.json`, `test/heavy.js`, and `git log --diff-filter=DR` on `test/` since 2026-12-10.
Every test path in the doc was checked with `ls`. No test was run and no coverage was measured; no code or baseline changed.

## Verdict

The table is still true. No test file was deleted or renamed since the doc was written (2026-12-10), so no row moved.
Only the framing was stale: the file counts, and nothing said the rows had been re-checked. One short "Checked again" note and
one line on `test/heavy.js` were added to the doc; no table row changed.

## Table

| Rows | Claim | Verdict | Evidence |
|---|---|---|---|
| 7, 11, 36-40, 49, 51, 53, 54, 56, 59, 60, 65-69, 73, 74, 76, 79, 84 (24 rows) | "folded into X" | true | the 24 files do not exist; all 24 containers exist; no deletion or rename in `test/` since 2026-12-10 |
| 1, 3, 4, 8-10, 12, 20, 30, 31, 41-48, 50, 52, 55, 57, 58, 61-64, 70-72, 75, 77, 78, 80-83 | "left for the next job" | still holds | every file exists, none was folded; the "also covered by" names all exist |
| 1 (`areas`) | left for the next job | holds | exists; `platformaudit.test.js` (the cover) exists; `areas` is in the heavy table of `test/heavy.js:98`, `platformaudit` in the mid table (`:128`) |
| 2, 5, 6 | kept: frozen trace | holds | `growtrace.moor.off`, `growtrace.off`, `woodsgrowtrace.off` exist, with `flattrace.test.js`; the trace fixtures were not touched |
| 13-16, 17-19, 21-29, 32-35 | kept: parallel shard | holds | all `catbackitems.*` and `catcape.*` files exist |
| 31 (`stalktail`) | "already in `test/heavy.js`" | true | `heavy.js:143` (mid table) |
| 85-93 | kept: tests `scripts/`, not `src/` | holds | all nine exist |
| Protected table | 3 files | holds | `savefixture`, `boardcloud`, `postdeploysmoke` exist |
| L7 "1260 test files" | count | history | now 1306 `test/*.test.js` files (1313 with `test/*/`) |
| L21 coverage 97.51 / 89.72 | figures | not re-run | the baseline file reads 97.37 / 89.46 (recorded 2026-12-08, never re-recorded), which is what the doc quotes as "baseline" |

## Not checked

- Whether a "left" file is **still** wholly covered by its container: that needs `testdup.mjs --run` (about 75 minutes on the box). Later PRs have changed `src/`, so some rows may no longer be contained.
- The 97.51 / 89.72 figures: `testdiet.mjs --check` is a full coverage run.

## Suggested follow-up jobs

1. **dups-rerun**: re-run `testdup.mjs --run --force` then `--analyze --report` so the 1260-file figure, the row list and the "left" rows are current.
2. **diet-baseline-refresh**: the baseline is 9 days old; only the owner's approval allows `--record` (already noted on 2026-12-11).
