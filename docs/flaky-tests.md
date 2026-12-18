# Load-flaky tests

Tests that pass alone but failed in a full `npx vitest run` (evidence: the `/tmp/int*.out` merge-gate outputs, 2026-11). The rows below had two causes: an import cycle that depended on which file loaded first, and a per-test timeout too short for real work on a starved machine. (Unseeded randomness has caused flakes since: commits `c160f1f0c`, `5edcab5de`, and a stray spawn beside a star, `c218d7b7b`. A thousand-cat loop that timed out on a busy machine was cut to one reused cat in `9d4385f14`.) No assertion was weakened and no game behaviour changed.

| Test | Cause | Fix |
|---|---|---|
| `gorgelife.test.js` "on any other area none of this exists" | `src/world/junglewingplan.js` read `TABLE.slots` from `junglestory.js` at top level while that file was still loading (cycle through `junglestageb.js`). Whether it broke depended on import order, so it only showed in some full runs. | Already fixed in main by 59634cf1 (PLATES built from the plan alone, with an import-order regression test). The test keeps its 120 s budget (builds every area twice). |
| `areaimport.test.js` "draws no random number and paints nothing" | Same cycle (fixed by 59634cf1). Also one test imports every area's chunks in turn: ~10 s alone, over the 30 s default under load (reproduced: 2 of 3 runs timed out at 3 busy loops per core). | Per-test timeout 180 s (real work, not a hang guard). |
| `housefinds.test.js` (yarn ball, wall and stair cases) | Each case builds the whole Old House several times: ~1.4 s alone, over 60 s when starved. An earlier run (int92) also failed with `audio.tick is not a function`, a source/test mismatch between two merges, since fixed (`audio.tick?.()` in `housesound.js`). | Timeouts of 60/90 s raised to 180 s. |
| `catcape.test.js` "sitting, the cloth never comes within 1 cm of the tail" | Triangle-to-vertex distance sweep over cape cases and sit poses (a pull request runs a sample of the cases; `WW_TEST_GRID=full`, nightly, runs all); CPU-bound, 30 s was too tight under load. | Timeouts 30 s to 180 s. |
| `audio.test.js` | No failure on record (every `osc`/`ctx` leak in the logs is in the `lighthouse*` tests, not this file) and 5 of 5 alone and under load passed. Not changed. | none |

## Reproducing under load

`scripts/flaky-load.sh <name> ...` starts three busy loops per core (`LOAD=n` to change), runs `test/<name>.test.js` five times each, and kills only its own loops:

    scripts/flaky-load.sh areaimport gorgelife housefinds catcape audio

Before the fix `areaimport` timed out at 30 s in 2 of 3 runs. A timeout in the 180 s range now means a real hang, not load.
