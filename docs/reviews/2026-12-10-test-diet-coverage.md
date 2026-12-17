# Did the test diet keep its promise? (2026-12-10)

Read: `docs/test-diet.md`, the 27 merged test-diet PRs that fold or sample tests (#450 to #700), and the three then open
(#914, #935, #925). Read on `origin/main` at `daf7e7727`. Nothing was changed: findings are only reported.

## Verdict

**The promise holds, with small named gaps.** Coverage is within the limit, no protected test was deleted or weakened by
a diet PR, no flat-trace or save fixture was changed by one, and no behaviour assertion was found to have vanished.
The gaps are one exact count that became a ceiling, a loosely worded protected list, and housekeeping on the open PRs.

## Coverage

`node scripts/testdiet.mjs --check` on `daf7e7727` passed (2026-12-10):

| | Baseline (`15a8e7a7`, 2026-12-08) | Now | Change |
|---|---|---|---|
| Line coverage | 97.37 % | 97.39 % | +0.02 |
| Branch coverage | 89.46 % | 89.60 % | +0.14 |
| Function coverage | 93.63 % | 93.67 % | +0.04 |
| Test files | 1491 | 1266 | -225 |
| Tests | 30228 | 29109 | -1119 |

- The figures compare the whole tree, not the diet alone: much new code and many new tests landed since the baseline, so
  they cannot show that no line lost its test. They show only that the rule as written is met.
- 53 tests in 44 files failed during the coverage run, on a machine at a load of about 55 on 16 cores: test and hook
  timeouts, plus `document is not defined` errors from a toast timer firing after `hud.test.js` and `moonarrival.test.js`
  had finished (`src/ui/hud.js:237`). All 44 files pass when run again without coverage. A failed test can only have
  covered less, so the coverage figures are not flattered.
- The run took 4595 s against the baseline's 2269 s. That is the load, not a measure of the suite.

## Protected tests and frozen fixtures

- Across the merge commits of all the diet PRs (against each first parent), the only protected-looking paths touched are
  #402's own additions (`scripts/testdiet.mjs`, the baseline fixture, `vite.config.js`). No `flattrace*`, save,
  sanitizer, catmerge, cloud, security-scan, `*.walk.test.js` or `budget*.test.js` file was edited by a diet PR.
- `test/roofscowalk.test.js` was deleted by #542's fold. It is a co-walk test, not a `*.walk.test.js` walk simulation,
  and its assertions are in `test/roofs.contract.test.js`.
- Since the baseline (`15a8e7a7`) the flat-trace fixtures have no change. The save fixtures changed only in feature PRs
  (save formats 8 and 12 among them), not diet PRs.
- Since the baseline, `budget.test.js`, `coopbudget.test.js` and `htmlsink.allow.json` changed, and `scripts/smoke.mjs` and
  `scripts/buildjson.mjs` too, all from feature and start-up diet PRs, outside the test diet's rule.
- The three branches that were open touch no flat-trace or save fixture and no `budget*.test.js`. #935 does edit
  `test/coopbudget.test.js` (finding 2).

Run on their own on this branch, all passing: the flat-trace, save-keys, HTML-sink, CSP and budget tests (332), the
save, sanitizer, catmerge and cloud tests (496) and the walk simulations (74).

## How the folds were compared

For each merge commit, every `expect(...)` in the changed test files before the merge was looked for in the tree after it
(whitespace ignored), the misses were read by hand against the contract file, and `it(`/`expect(` counts and
`.skip`/`.todo`/`.only` counts were compared. This reads source, not what runs: a table with a lost row but the same
source line would not show. #914's author counted executed assertions per file; I did not repeat that.

## The five biggest merged folds

| PR | What went | Where it lives now | Verdict |
|---|---|---|---|
| #456 (77 files, 757 to 750 `it`, 3746 to 3717 `expect`) | Snowville, Lighthouse, Jungle, Market, Moon, Long Dry beauty-pass files | the six `*.contract.test.js` | Kept. About 20 lines differ: exact draw/mesh/vertex counts became ceilings (allowed), and the snapshot checks became rows. |
| #450 (66 files, 489 to 449 `it`, 2432 to 2185 `expect`) | Greenhouse, Reef, Crystal beauty-pass files | `greenhouse.contract` (`CEILING`, `PURE`, `PINS`, banned words), `reef.contract`, `crystal.contract` | Kept. The repeated per-pass clock, word and budget checks are one list each. Reef and Crystal triangle ceilings are tighter (71,195 vs 71,216; 39,582 vs 42,200). |
| #474 (67 files, 485 to 440 `it`, 2509 to 2207 `expect`) | Treehouse and Old House beauty-pass files | `treehouse.contract` (`CEILINGS`, `PINS`, a 3-clock trace), `house.contract` (`source pins`, a clock-independence block) | Kept. The per-pass `snap(8) equals snap(23)` pairs are one forced-clock test over every module. |
| #504 (6 files, 233 `it`, 1025 `expect`) | Dressing-pass files for Docks, Seaside, River, Moor, Camp | their contracts | Kept: same counts. Camp clump and water-dressing triangle counts became ceilings (allowed). |
| #542 (8 files, 43 `it`, 202 to 203 `expect`) | Small Rooftops tests | `roofs.contract` | Kept, except finding 1. |

The other merged PRs: #518, #521, #546, #552, #585, #587, #588, #593, #597, #609, #610, #611, #664, #665, #675, #679,
#697, #699 and #700 have the same `it(` and `expect(` counts before and after (#548 is one `expect` short). #484 (grid
sampling) only adds. #590 (Park) merged two pairs of cases; the four lines that no longer match are in
`park.contract.test.js` in a rewritten form (limb exists, trunk clearance, limb casts), as its PR says. #548 (Farm) turned
exact meshes/casters/triangles/`seen.size` pins into ceilings. None added a skip.

## The three PRs that were open

| PR / branch | What goes | Where it lives now | Verdict |
|---|---|---|---|
| #914 `diet-tables-a` (22 files) | near-identical `it`s | `rowsIt` / `describeRows` in `test/helpers/table.js`, with its own tests | Sound: every row runs, failures are named, an empty table fails. Same `expect` count apart from the added row guard (4169 to 4183). **Conflicts with main** (finding 3). |
| #935 `diet-tables-b` (35 files) | near-identical `it`s | `eachRow` in `test/helpers/eachrow.js` | Sound: 2589 `expect` before and after. Edits `coopbudget` (finding 2); second helper (finding 4). |
| #925 `diet-dups-full` (24 files deleted; merged while this was written) | whole files that another file's coverage contains | moved whole into the sibling file | Kept: 1677 `it` before and after, no `expect` line missing, skips unchanged. |

## Findings

1. **`test/roofs.contract.test.js:48`: the stack count is no longer pinned (low).** `expect(stacks.length).toBe(8)` in
   `roofsflicker.test.js` became `<= 8` plus `> 0`, so a stack that drops out of `BLOCKS` passes this test. This is a count
   of things the cat stands on, not a cost number, so rule (b)/(c)'s "exact number may become a ceiling" fits it badly. No
   other test was found that pins the total (route tests would catch some stacks, not necessarily every one).
   *Fix job:* put `toBe(8)` back (one line).
2. **`docs/test-diet.md` rule (b): "size budgets (`budget*.test.js`)" is ambiguous (low).** The glob misses
   `housebudget`, `lifebudget` and `coopbudget`, which are size budgets too. #935 folds a loop in
   `test/coopbudget.test.js` (ceilings and rows unchanged; one 120 s limit now covers all scenes together instead of
   each), while #914 left `budget` alone as protected. *Fix job:* name `*budget*.test.js` in the rule, then drop the
   `coopbudget` hunk from #935 or say why it stays.
3. **#914 and #935 do not merge (housekeeping).** GitHub reports both CONFLICTING (2026-12-10, end of this review). *Fix job:* merge `main`, and re-check the
   per-file assertion counts, since beauty passes have added rows to the same contract files since.
4. **Two helpers do one job (tidiness).** `test/helpers/table.js` (#914) and `test/helpers/eachrow.js` (#935) are both
   "run every row, name each failure". *Fix job:* after both land, keep one.
5. **Ceilings without a floor (note, allowed by the rule).** Several former exact pins are now `<= N` only, for example
   the Farm's `seen.size <= 18` (`test/farm.contract.test.js:544`) and the water dressing triangle counts. Most have a
   neighbouring check that fails on an empty result. A later ceiling pass could add `> 0` where it does not.

## Not checked

- Step 6 (trimming source-pin tests, branches `diet-pins-*`), which was being worked on while this was written. Coverage
  cannot protect a source pin, so it wants its own reading.
- #484's sampled grids: the full grid runs nightly; I did not run `WW_TEST_GRID=full`.
- Whether a moved assertion still runs against the same world setup (a changed fixture or `beforeAll` could make it
  vacuous). Coverage and the full run do not prove that.
- The other start-up diet and feature PRs' effect on tests.
