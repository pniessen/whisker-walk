# Review: does `docs/ci-timing.md` still match the workflows and the cost-table tools?

Checked 2026-12-11 at `23ea914f2`. Line numbers are those of `docs/ci-timing.md` before this PR's edits (138 lines). #1397
("even out the groups") is the merge that brought the evening rebuild and `heavycost.mjs --ci` (commit `6e455e4c6`); #1409 pinned
the shard list.

## How it was checked

- **Read:** `docs/ci-timing.md`, `.github/workflows/ci.yml`, `deploy.yml`, `nightly-full.yml`, `scripts/heavycost.mjs`,
  `test/heavy.js`, `test/ciworkflow.test.js`, `vite.config.js` (test section).
- **Run:** `node scripts/heavycost.mjs --ci` without `--write` (it only prints; the tree stayed clean), and `gh run view --log`
  on two `ci.yml` runs (48932350538 of 2026-12-12 and 48799989885 of 2026-12-11) and `gh run view --job ... --log` on one shard.
  A throwaway `node -e` import of `test/heavy.js` for the row counts.
- **Not done:** no full test run (as briefed), so the spread figures were not re-measured. The logs of the runs behind the doc's
  tables (2026-12-10) are no longer in `gh run list`'s last 100, so they could not be re-read.

## Claims

| Claim (doc line) | Verdict | Evidence |
|---|---|---|
| CI runs 8 test shards (37) | **true** | `ci.yml:52`, `deploy.yml:139`, `nightly-full.yml:22` all `shard: [1, 2, 3, 4, 5, 6, 7, 8]` with `--shard=${{ matrix.shard }}/8`; `test/ciworkflow.test.js:80-132` pins the list and N in all three. |
| `node scripts/heavycost.mjs --ci --write` is the regenerating command (24) | **wrong today** | The command exists and parses, but on the latest ten green `ci.yml` runs it prints `0 files` for each and throws `no time for gorge.test.js in these logs`. The logs (2026-12-11 14:13 and 2026-12-12 04:44 UTC) have only the per-file-less summary (`Test Files 162 passed`, `Duration 223.61s`) and stderr; no `✓ test/x.test.js (N tests) NNNms` lines, which `parseCiLog` (`heavycost.mjs:48`) needs. Cause not found: no reporter setting, vitest version (4.1.12) or workflow change since 2026-12-10 shows in git. |
| It reads the ten latest green `ci.yml` runs with `gh`, median per file, rewrites both tables, prints old against new, never moves a file between tables (27-31) | **true as written** | `lastGreenRuns` (limit 10, `--status success`), `medianSeconds`, `buildTables`, `replaceTable`; the "never moves" and the two "look as if" lists are in `fromCi`. Unit tests (`test/heavycost.test.js`) pass on canned logs, which is why nothing caught the log change. |
| `HEAVY_COST` holds 71 files; 18 are at or under 15 (18) | **true** | `test/heavy.js` at HEAD: 71 rows; 18 with cost <= 15. |
| `MID_COST` went from 181 rows to 168 (18) | **stale by one** | 167 rows at HEAD. |
| `LIGHT_COST` is 1 (44) | **true** | `heavy.js` exports `LIGHT_COST` 1. |
| Units are CI seconds x 0.863, `gorge.test.js` is 31 (44) | **half stale** | `gorge.test.js` is 31 (true). The factor was re-derived in the evening rebuild; the header of `heavy.js` says "about 0.8". |
| The table in the doc is the one `heavycost.mjs` reads (the brief's question) | **no, and the doc does not say so** | The tables in the doc (9-13, 48-51, 119-122) are predicted shard sums, not costs. `heavycost.mjs:18` reads `HEAVY_COST`/`MID_COST`/`LIGHT_COST`/`dealShards` from `test/heavy.js`, and `--write` rewrites those two arrays there (`heavycost.mjs:138-141`). The doc's text (37-44, 18-19) describes `heavy.js` correctly. |
| Spread: new table 28 (ten runs) and 54 (twelve runs); old 153 and 143 (10-13) | **unchecked, plausible** | These are the 2026-12-10 evening scorings that #1397 brought in. They could not be re-run (see above), and the ten-run row is scored on the runs the table was built from. One real shard on 2026-12-12 took `tests 545.98s` of test time (shard 6), inside the 508-563 range of the doc's new rows. One run is not a spread. |
| Spread 34 (6%) and 195 (34%), afternoon table (50-51) | **true as history, superseded** | Replaced by the evening rows at 5-13; the doc says the table was "already off by the evening". |
| Minimum-seconds argument, default 20 (89) | **true** | `heavycost.mjs:20` (`minSeconds = 20`) and `:152` (`Number(rest[0] ?? 20)`); usage in the header comment. |
| `test` now needs `[gate, static]` and `build` needs `[static, test]` (78-82) | **stale** | `ci.yml:43-45` has no `needs: static` for `test`; `deploy.yml:127` has `needs: [gate, proof]` for `test` (HQ 2026-12-09). `build` still waits for both. |
| "`static` sits before the shards ... the gain is failing earlier" (134-138) | **stale** | Same cause; in both workflows the shards and `static` start together now. |
| `npx vitest run` is "the exact command CI uses per shard, minus `--shard`" (68) | **true** | `ci.yml:60`, `deploy.yml:162`, `nightly-full.yml:32`. |
| Third section: four shards, 1071 files, shard 1-4 table (115-122) | **true as history** | It is headed "Earlier" and dated 2026-11-29. Not a finding. |
| Nightly full grid (not in the doc) | **gap** | `nightly-full.yml` also runs 8 shards (with `WW_TEST_GRID=full`); the doc never mentions it. |

## Proposed corrections

Applied to `docs/ci-timing.md` in this PR (text only):

1. 168 rows becomes "168 (167 on 2026-12-11)".
2. A paragraph under "Regenerating" saying `--ci` finds no per-file lines in current logs, with the two ways round it.
3. The unit factor notes the evening change.
4. Notes at "What changed" and "Critical-path note" that `test` no longer waits for `static`.

Not applied: re-measuring the spread figures (needs a full run or fresh logs); a sentence saying the doc's tables are sums and
`test/heavy.js` holds the costs; a line on `nightly-full.yml`.

## Checked, nothing found

- The shard list and N in all three workflows agree, and a test pins them.
- `heavycost.mjs` imports and exports match `test/heavy.js` (`HEAVY_COST`, `MID_COST`, `LIGHT_COST`, `dealShards`); `dealShards` is
  deterministic and path-only, as `heavy.js` says.
- `--write` rewrites only the two arrays (`replaceTable`); on the failed run above nothing was written.
- The "Top 15" and 4-shard predictions are labelled as measured on 2026-11-29.
- No mention of the children's names or ages.

## Suggested follow-up jobs

1. **heavycost-ci-logs** (real, the one that matters): find why current `ci.yml` logs have no per-file lines (try a shard job's log
   at `--log`, compare with a run of 2026-12-10 if one can be found, check the vitest default reporter in non-TTY), then either
   make the shard command print them (a `--reporter=default --reporter=junit` style change in `ci.yml`, with the
   workflow pin test updated) or make `heavycost.mjs` read another source (the json reporter as an artifact). Add a test
   that runs `parseCiLog` on a real, saved log line from today's format so a format change fails a test.
2. **ci-timing-remeasure** (after 1): re-score the old and new table on fresh runs and replace the spread rows at 10-13.
3. **ci-timing-doc-trim**: fold the "Earlier" section (60-138) into a short history note, and add one line saying the cost table
   lives in `test/heavy.js` and that `nightly-full.yml` also uses 8 shards.
