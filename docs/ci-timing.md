# CI timing: static job and refreshed heavy-file table (P2-7)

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
