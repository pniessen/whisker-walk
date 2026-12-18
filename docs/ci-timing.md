# CI timing

## Cost table rebuilt again (2026-12-10, evening)

The table below (#957) was already off by the evening: on the medians of ten later green runs it dealt shards of 466 to
619 s of test time. Rebuilt from those runs (22:30 to 23:05 UTC) with the new one-command script:

| scored on | table | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | spread (max-min) |
|---|---|---|---|---|---|---|---|---|---|---|
| the ten runs it was built from | old | 557 | 507 | 619 | 466 | 526 | 511 | 491 | 516 | 153 |
| the ten runs it was built from | new | 521 | 535 | 521 | 523 | 515 | 536 | 508 | 534 | 28 |
| twelve other runs (22:03 to 22:30) | old | 508 | 583 | 518 | 490 | 626 | 483 | 599 | 498 | 143 |
| twelve other runs (22:03 to 22:30) | new | 530 | 534 | 509 | 546 | 563 | 541 | 533 | 550 | 54 |

The twelve-run rows are the fairer ones. They are seconds of test time, not wall time: each runner also loads and
transforms its files, and one runner can be slower than the next.

`HEAVY_COST` holds the same 71 files as before (so `test:quick` is unchanged), with new figures; 18 of them are now at or
under 15 and would belong in `MID_COST` if `test:quick` were allowed to run them. `MID_COST` went from 181 rows to 168 (167 on 2026-12-11, as files were removed).

### Regenerating

```
node scripts/heavycost.mjs --ci --write
```

**Checked 2026-12-11: this does not work on today's logs.** The `ci.yml` logs of 2026-12-11 and 2026-12-12 hold no per-file
`✓ test/x.test.js (N tests) 1234ms` lines (only the summary and failures), so `--ci` reads 0 files from every run and stops
with "no time for gorge.test.js". Until that is fixed, give it saved logs that have those lines, or use the
`vitest --reporter=json` form in the script's header comment. The description below is how it is meant to work.

It reads the logs of the ten latest green `ci.yml` runs with `gh` (or the run ids or saved log files you name), takes the
median time of each file, rewrites both tables in `test/heavy.js` and prints the predicted shard sums, old table against
new. Without `--write` it only prints. It never moves a file between `HEAVY_COST` and `MID_COST`, so `test:quick` runs
the same files; it lists the rows that look as if they belong in the other table. A new slow file is added to `MID_COST`;
move it to `HEAVY_COST` by hand if `test:quick` should skip it.

---

## Cost table re-measured (2026-12-10, afternoon; #957)

CI runs 8 test shards (`ci.yml`, `deploy.yml` and `nightly-full.yml` alike; the cost tables live in `test/heavy.js`, the sums below are not costs). The table in `test/heavy.js` dates from 2026-11-29 (the four-shard days) and no longer matched the
suite. It is now built from the per-file times vitest prints in CI's own logs: the median over eight green `ci.yml` runs of
2026-12-10, all after the test-diet speed-ups (about 1240-1270 files and 4200-4750 worker-seconds of tests per run).

- `HEAVY_COST`: files over about 15 s on a runner (71, was 68). `test:quick` leaves these out and they start first.
- `MID_COST` (new): files from about 4 to 15 s (181). Dealing only; `test:quick` still runs them.
- `LIGHT_COST`: 1 (was 2). The other files average 0.58 units of test time, plus loading.
- Units: CI seconds x 0.863 (about 0.8 after the evening rebuild), so `gorge.test.js` stays the 31 that `test/heavy.test.js` pins. Only proportions matter.

### Predicted shard sums (worker-seconds of test time)

| timings used | table | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | spread (max-min) |
|---|---|---|---|---|---|---|---|---|---|---|
| median of the eight runs | old (rescaled by hand) | 622 | 630 | 585 | 622 | 438 | 586 | 439 | 633 | 195 (34%) |
| median of the eight runs | new | 579 | 555 | 589 | 564 | 567 | 562 | 563 | 575 | 34 (6%) |

The new table is scored on the runs it was built from, and one runner can be much slower than another, so expect real
shards to differ by more than 6%. A runner runs several files at once, so wall time is a fraction of these sums.

With only the files over 15 s costed, the predicted spread stayed at 16-20%, which is why `MID_COST` exists.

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

(Since written: `test` no longer needs `static` in `ci.yml` or `deploy.yml` (HQ, 2026-12-09); in `deploy.yml` it needs
`[gate, proof]`, and `build` still waits for both `static` and `test`. The wiring below is the first version.)

- `.github/workflows/deploy.yml`: new job `static` (needs `gate`, same stale check,
  node 26, `npm ci` with npm cache) runs `typecheck`, `lint`, `anycheck` once.
  `test` now needs `[gate, static]`; `build` needs `[static, test]`; the three steps
  are gone from `build`. `deploy` still needs only `build`, which needs both `static`
  and `test`, so a failed gate, static or shard cannot deploy.
- `test/heavy.js`: `HEAVY_COST` regenerated from this run, all 71 files over 15 s
  (was 71 rows, from the 2026-11-27 Mac run). Newly listed: `catdrape` 23,
  `dencats-den` 44, `holidaywear` 19, `housegame` 27, and also
  `crashhunt.reef` 49, `crashhunt.moon` 30, `reefsealride` 28, `treehousebeauty19` 24 (file since removed),
  `coopseats` 17, `coopchunk` 16, `lighthousekitten` 16, `treehousebeauty20` 16 (file since removed).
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

(Out of date: since 2026-12-09 the shards start at once, not after `static`.)

`static` sits before the shards, so its time (job start, cached `npm ci`, three checks)
is added in front of the shards and removed from `build`, which runs after them:
the happy path is roughly unchanged (plus one extra job start-up, about 30 s). The
gain is failing earlier: a typing or lint error now stops the run before the shard
machines spin up, instead of after about 4 to 7 minutes of tests.
