# CI timing

## Cost table re-measured (2026-12-10)

CI runs 8 test shards. The table in `test/heavy.js` dates from 2026-11-29 (the four-shard days) and no longer matched the
suite. It is now built from the per-file times vitest prints in CI's own logs: the median over ten green `ci.yml` runs of
2026-12-10 (1262 files, about 5100 worker-seconds of tests per run).

- `HEAVY_COST`: files over about 15 s on a runner (75, was 70). `test:quick` leaves these out and they start first.
- `MID_COST` (new): files from about 5 to 15 s (178). Dealing only; `test:quick` still runs them.
- `LIGHT_COST`: 1 (was 2). The other 1009 files average 0.55 units of test time, plus loading.
- Units: CI seconds x 0.787, so `gorge.test.js` stays the 82 that `test/heavy.test.js` pins. Only proportions matter.

### Predicted shard sums (worker-seconds of test time)

| timings used | table | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | spread (max-min) |
|---|---|---|---|---|---|---|---|---|---|---|
| median of the ten runs | old | 746 | 686 | 739 | 602 | 655 | 569 | 535 | 570 | 211 (33%) |
| median of the ten runs | new | 640 | 636 | 660 | 647 | 623 | 632 | 635 | 629 | 38 (6%) |
| run 48555675199, not used to build it | old | 660 | 656 | 704 | 596 | 557 | 567 | 525 | 540 | 179 (30%) |
| run 48555675199, not used to build it | new | 617 | 568 | 583 | 621 | 614 | 597 | 608 | 597 | 53 (9%) |
| run 48555559725, not used to build it | old | 879 | 649 | 730 | 701 | 716 | 599 | 541 | 676 | 339 (49%) |
| run 48555559725, not used to build it | new | 695 | 682 | 727 | 754 | 647 | 643 | 684 | 660 | 112 (16%) |

A single run is noisier than the median (one runner can be much slower than another), so expect real shards to differ by
more than the predicted 6%. A runner runs several files at once, so wall time is a fraction of these sums.

With only the files over 15 s costed, the predicted spread stayed at 16-20%, which is why `MID_COST` exists.

### Regenerating

Take the median per file from several green runs' logs (`gh run view <id> --log`; the lines are
`✓ test/x.test.js (N tests) 1234ms`), or use one `npx vitest run --reporter=json --outputFile=vt.json`. Express the times as a
`vitest --reporter=json` report, scaled so `gorge.test.js` is 82 s, and run `node scripts/heavycost.mjs report.json 12`
(`HEAVY_COST`), then with `3` and drop the rows already above (`MID_COST`).

---

# Earlier: static job and first refreshed heavy-file table (P2-7)

Measured 2026-11-29. Responds to finding T1 of `docs/engineering-review-2026-11-27d.md`
(stale `HEAVY_COST`; shard 1 took 7m27s, shards 2-4 about 4m).

## Load caveat

The full-suite run behind these numbers was `npx vitest run` (the exact command CI
uses per shard, minus `--shard`) on a 4-core Linux box, 27 minutes wall
(16:20 to 16:47 UTC). Other workers were editing `src/` and running their own tests
at the same time (load average 7 to 16), so every second below is inflated and noisy.
Only the proportions matter, which is all `dealShards` needs. Two files
(`farm.test.js`, `iosbuild.test.js`; one failed test in total) failed in that run from
other workers' in-flight edits; their timings are still counted. Wall times for CI
itself are NOT measured here, only predicted.

## What changed

- `.github/workflows/deploy.yml`: new job `static` (needs `gate`, same stale check,
  node 26, `npm ci` with npm cache) runs `typecheck`, `lint`, `anycheck` once.
  `test` now needs `[gate, static]`; `build` needs `[static, test]`; the three steps
  are gone from `build`. `deploy` still needs only `build`, which needs both `static`
  and `test`, so a failed gate, static or shard cannot deploy.
- `test/heavy.js`: `HEAVY_COST` regenerated from this run, all 71 files over 15 s
  (was 71 rows, from the 2026-11-27 Mac run). Newly listed: `catdrape` 23,
  `dencats-den` 44, `holidaywear` 19, `housegame` 27, and also
  `crashhunt.reef` 49, `crashhunt.moon` 30, `reefsealride` 28, `treehousebeauty19` 24,
  `coopseats` 17, `coopchunk` 16, `lighthousekitten` 16, `treehousebeauty20` 16.
  `LIGHT_COST` stays 2 (measured mean of the other 1000 files: 1.5 s).
- `scripts/heavycost.mjs`: optional third argument for the minimum seconds
  (`node scripts/heavycost.mjs report.json 15`); default still 20.

## Top 15 slowest files (seconds, this run)

| # | file | s |
|---|------|---|
| 1 | fairgames | 141 |
| 2 | marketlive | 128 |
| 3 | housecamera | 120 |
| 4 | gorge | 82 |
| 5 | bumps | 75 |
| 6 | reeflabshow | 69 |
| 7 | housebudget | 66 |
| 8 | reefridelive | 64 |
| 9 | fairshow.people | 55 |
| 10 | people.reach | 55 |
| 11 | houseguards | 54 |
| 12 | roofs | 53 |
| 13 | folds | 53 |
| 14 | catnap | 53 |
| 15 | fightcamworld.pines | 49 |

The old table ranked `housecamera` 223 and `folds` 128 near the top and had no entry
for `crashhunt.*`; `marketlive` (53 listed, 128 measured) was the biggest underestimate.

## Predicted shard split (dealShards over all 1071 test files)

Sum of measured per-file seconds that land on each shard:

| table | shard 1 | shard 2 | shard 3 | shard 4 | spread (max-min) |
|-------|---------|---------|---------|---------|------------------|
| old | 1002 | 932 | 1116 | 1047 | 184 s (18% of mean) |
| new | 1009 | 1067 | 1027 | 994 | 73 s (7% of mean) |

These are worker-seconds under load, not wall seconds. The slowest shard drops from
1116 to 1067 (about 4%) and the gap between shards shrinks by 60%. The single
biggest file (`fairgames`, 141 s here) is a floor on any shard's wall time.
Honest expectation: shard imbalance should shrink from about +/-1 minute to about
+/-20 s; the 7m27s vs 4m gap in T1 is larger than this run's old-table split would
predict, so part of that was probably CI noise or stale rows from files that have since
changed. Check the next three CI runs.

## Critical-path note

`static` sits before the shards, so its time (job start, cached `npm ci`, three checks)
is added in front of the shards and removed from `build`, which runs after them:
the happy path is roughly unchanged (plus one extra job start-up, about 30 s). The
gain is failing earlier: a typing or lint error now stops the run before four shard
machines spin up, instead of after about 4 to 7 minutes of tests.
