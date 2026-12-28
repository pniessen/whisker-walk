# The test diet

## Why

The suite had grown to about 30,000 tests in about 1,500 files (the baseline of 2026-12-08: 30,228 tests in 1,491 files; on
2026-12-17 it was about 28,000 tests in 1,321 files, 24,900 in the sampled quick run, `docs/test-count-reconcile-2026-12.md`). CI ran `npx vitest run --shard=N/4` at 6-10 minutes a
shard (it is now 8 shards, `ci.yml`), and a full run on one busy Mac took 30-37 minutes. Most of the growth is beauty passes that each added a new
test file pinning exact numbers. The goal: about 15-18k tests, a full single-Mac run of 10-12 minutes, CI at 5-6
minutes, with no loss of protection.

## The rules (owner's decision 2026-12-08)

"Never skip, disable or weaken a test" holds everywhere EXCEPT a test-diet PR that proves all of:

(a) line AND branch coverage over src/ drop no more than 0.5 points vs `test/fixtures/test-diet-baseline.json`
(`node scripts/testdiet.mjs --check`);

(b) untouched: flat-trace fixtures and `test/flattrace*.test.js`, every save-format/save-keys/sanitizer/catmerge/cloud
test, the security scans (htmlsink, CSP, eval/inline checks), `scripts/smoke.mjs`, walk simulations
(`*.walk.test.js`), size budgets (`budget*.test.js`, buildjson). The security checks live in `csp.test.js`,
`htmlsink.scan.test.js` and the other scan tests (there is no file named for "sanitizer" or "eval"); `*.walk.test.js` matches 8 files and
`budget*.test.js` one (`budget.test.js`);

(c) nothing that guarded behaviour is lost: an exact pinned number may become a CEILING at today's value, a behaviour
assertion is kept, moved into the consolidated test as a table row, or shown redundant (name the kept test that
asserts it);

(d) the PR body has a before/after table: files, tests, full-suite time, coverage (line, branch).

## The protected list

Exactly (b) above, as patterns (it names no file list). A diet PR does not edit these files at all.

## Tools

- `node scripts/testdiet.mjs --record` runs the full suite with coverage and rewrites the baseline fixture. Only the
  first step and an owner-approved re-baseline do this.
- `node scripts/testdiet.mjs --check` runs the same and fails on a coverage drop over 0.5 points; it prints the
  before/after table to paste into the PR. It honours `VITEST_MAX_WORKERS`. A test that fails in the
  coverage run only prints a warning (pass/fail is the plain suite's job). `--from-existing` reads the last run's
  `coverage/` instead of running again; `--wall=SECONDS` records the time of a run that was not timed. The baseline is
  still the one of 2026-12-08 (`15a8e7a7`): it compares the whole tree, so it shows the rule is met, not that no line
  lost its test.
- `grid(items, { keep, sample, seed })` in `test/helpers/grid.js`: a table test runs the `keep` items plus a seeded
  sample (default 12) on pull requests, and every item when `WW_TEST_GRID=full`. The nightly workflow
  (`.github/workflows/nightly-full.yml`) runs the full grid and the coverage check; it is not a required check. The coverage
  check runs in eight parts (`testdiet.mjs --shard=I/8`), put together by `--merge=coverage-blobs` before the comparison.
- Coverage is off unless `--coverage` is passed; reports land in `coverage/` (gitignored).

## The steps

0. Tooling, the baseline and this page (no test changes; done).
1-3. (Done.) Beauty-pass files folded into one contract file per area (`<area>.contract.test.js`), rows instead of files.
4. Grids sampled on pull requests, the full grid nightly (done). `grid()` plus `cover()` / `gridCover()` in
   `test/helpers/grid.js`: a PR runs the first and last rows, a covering set (every breed, item, state and build at least
   once) and a seeded sample; `WW_TEST_GRID=full` runs everything. Sampled: the cat-by-item-by-build grids (catmodel's item
   rows, catcape and its sweeps through `test/helpers/cape.js`, catballoon, cathats, catsit, catsitupright (+ .items), catnap,
   catface3's option rows, foundwearfit and holidaywear's per-outfit shape loops, errandhopplay's skill sets). Not sampled: the
   protected list, progression, and the place-by-spot files (foundspots, errandspots, greenhousesolid, water, interactions),
   whose rows are distinct world facts, not combinations.
5. Duplicates found by per-file coverage: `node scripts/testdup.mjs` (`--run`, then `--analyze --report`) lists test
   files whose coverage over src/ another file already has. Full measurement:
   `docs/test-diet-duplicates.md`. Done: the measurement and the first folds (24 files, moved whole); the rows marked "left for the next job" in that
   file are still open.
6. (Done, two PRs.) Table tests for near-identical rows, `test/helpers/table.js` (guarded by `test/table.helper.test.js`): `rowsIt(name,
   rows, fn)` is one test over all the rows, and `describeRows(title, rows, declare)` is `describe.each` with one test per
   check. Both run every row and name each one that failed, so a loop or `it.each` that only changes a number, place or
   breed from row to row belongs in one of them.

7. Source pins (in progress, batch 1 of 4 merged; owner's decision 2026-12-10, "Yes, trim them"). A pin reads source as text (`readSource`) and never runs
   it, so the coverage check cannot protect it. Every pin in a diet PR gets one of three decisions, recorded in a table in
   the PR (test name, decision, reason):
   - KEEP when it guards a real past bug (`git log -S` / `git blame` on the pinned text shows the fix), or security, CSP,
     escaping, save-format, sanitizer, privacy or cloud behaviour. Kept pins are folded into one pins table test per area
     or topic (`test/<area>.pins.test.js`, rows through `pinsTable()` in `test/helpers/pins.js`, one failure message naming
     every broken row).
   - DROP when another test already exercises that behaviour by running the code: the reason names that test.
   - CONVERT when it is neither but checks something a player would notice: replace it with a small behaviour test if that
     is cheap, else KEEP.
   Never drop a pin under `test/htmlsink*`, the CSP tests, savekeys or the protected list. Files the remaining pins read
   keep the one-line JSDoc rule (`docs/pin-tests.md`).

New beauty passes add rows to their area's contract file, not a new test file.
