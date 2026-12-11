# Review: the four open beauty-pass pull requests (2026-12-11)

#1304 Docks net floats, #1300 Farm chimney smoke (FRM-4), #1288 Fairground balloon sway, #1270 Moon launch scorch (MON-4).
Read for what a picture cannot show, so the owner only has to judge the look. Report only: nothing was fixed.

## How it was checked

- Each diff was read in full (`gh pr diff`). Each branch was put in a throwaway worktree of its own, with `origin/main` merged in
  (all three merged without a conflict), and run there: its area's contract test, `filesize`, `fnlength`, `cycles`, `anycheck`,
  `lint`, `tsc` for `jsconfig.json` and `jsconfig.noimplicitany.json`, then `vite build` and `headroom`. The main checkout was not touched.
- **#1288 is no longer open**: it merged to `main` at 12:53 today (`a043da5ef`, train merge). It was read at its merged state and
  its contract test (70 tests) passes on current `main`. Its picture check is now a check after the merge.
- Not run: the full suite (docs-only PR; `npm run test:quick` is the gate for this one). The `typecheck.mjs` and `typecheck:nia`
  scripts need a `node_modules` inside the worktree, so `tsc` was run directly with the same two project files and the counts
  compared with the baselines.

## Numbers (branch merged with main)

| | #1304 Docks | #1300 Farm | #1270 Moon | #1288 Fair (main) |
|---|---|---|---|---|
| contract test | 38 pass | 124 pass (farm + roofs) | 102 pass | 70 pass |
| tsc / nia | 0 / 9388 = baseline | 0 / 9388 = baseline | 0 / 9388 = baseline | n/a |
| anycheck | 589 = baseline | 589 | 589 | n/a |
| filesize, fnlength, cycles, lint | pass; 1 baselined file shrank (not lowered here, the queue's job) | pass | pass | n/a |
| triangles added | 0 (area dressing 32,432, pinned) | 7 puffs x 20 = 140 (4 x 20 = 80 on Low) | about 140 (ring 128 + nine streaks), test band 100 to 220; Moon total 41,155 of 41,400 | 0 (meshes 180, tris 71,549, draws 1,344 unchanged) |
| meshes / draw calls added | 0 | +1 mesh, +1 draw (`farmSmoke`) | 0 | 0 |
| start-up (recorded 614.11, limit 614.61) | 614.3, same as main | 614.4 (+0.1 over main) | 614.3 | n/a |
| lazy stage | n/a | n/a | moon launch 29.2 to 30.3 of 65; moon all stages 135.9 to 137.1 of 150 | n/a |

Main alone is at 614.3 kB start-up, so only about 0.3 kB of the 0.5 kB slack is left for the next pass. This is not any one PR's fault.

## Findings

| # | PR | Where file:line | What is wrong | What a player sees | Severity | Status |
|---|---|---|---|---|---|---|
| 1 | #1270 | `src/world/moonlaunchscorch.js:123` and `:131`, caller `src/world/moonlaunchlive.js:443` | The `reduced` option of `shimmerStrength` is never passed (the call is `{ low: puffs !== SMOKE.high }`). Reduced motion is honoured only because `moonlaunchlive.js:125` sets `puffs` to 0 under it, so `shimmerPuffs` is never reached. It works today; the guard that reads as the reduced-motion guard is dead, and a later change to how `puffs` is set could switch the shimmer on for a child who asked for stillness. The call also builds a one-key options object each frame while the smoke is on. | Nothing today. | Low | Open |
| 2 | #1304 | `docs/beauty-backlog.md` (no row), Docks section | The pass has no backlog row or pass-log row (the other open passes each name an id: FRM-4, MON-4). The Docks list stops at DCK-4, so the nets pass cannot be found from the backlog and a later Docks pass may redo it. | Nothing. | Low | Open |
| 3 | #1300 | `test/farm.contract.test.js` (new FRM-4 block), `test/budget.test.js` | The smoke's 140 triangles are checked only against its own cap (200). The Farm's 75,000 ceiling rows build the place without `life`, so the smoke is never added to them. Real sum: 53,419 + 18,858 + 140 = 72,417, under 75,000 with 2,583 spare, so this is a gap in the test, not a breach. | Nothing. | Low | Open |
| 4 | #1288 | PR state | Listed as waiting for the owner's picture check, but it merged at 12:53 today. If the owner meant to veto the look, it is now a revert or a follow-up, not a "no" on the PR. | The bunches bob and lean in the live game once deployed. | Info | Merged |

No finding is above Low. Nothing found that blocks a merge.

## Per pull request: ready for the owner's picture check?

- **#1304 Docks net floats: yes.** Colour only, on the parts the heaps already had; 0 triangles, 0 meshes, 0 colliders (the contract test pins 32,432 and 320 / 360 per cluster). Nothing moves, so reduced motion and the Low tier do not apply (it costs the same on every tier). No import cycle (`docksnets.js` takes `paint` and `hash01` as an argument). Only the missing backlog row (finding 2).
- **#1300 Farm chimney smoke: yes.** One instanced mesh, no shadow, no collider, 140 triangles; Low draws 4 puffs and the lite tier none; reduced motion draws one still frame and then stops writing; dusk is thicker and warm. `update` allocates nothing (the record and buffers are reused; the test checks the same arrays). The weathervane half of FRM-4 is correctly left marked "still to do" in the backlog row.
- **#1288 Fairground balloon sway: already merged**, so "yes" in the sense that the code is clean; the owner's check is now of the deployed look. Vertex shader only, 0 meshes, 0 triangles, 0 random draws; the clock is three uniforms set once a frame with no allocation; reduced motion gives `fairFlutterOn` 0 and the bunches stand still; a gust scales it and the amounts are capped (bob under 6 cm, lean under 6 degrees, tested).
- **#1270 Moon launch scorch: yes.** Ring and streaks are flat, `noCast`, in the existing floor bucket, kept off the pad and every collider (tested point by point), so no path change. The shimmer borrows 24 of the 150 smoke Points that are idle during the whole burn (tested), so no new draw; it is off on the Low rung and under reduced motion. Only finding 1. The Moon is 245 triangles under its 41,400 ceiling, which is tight for the next Moon pass.

## Conflicts between #1300 and #1270

None. Both edit `docs/beauty-backlog.md`, in different hunks (FRM-4 near line 205, MON-4 near line 289). A throwaway merge of each into the other's branch, and of #1270 into #1304, ran clean. All three also merge into current `main` cleanly.

## Checked, nothing found

- Rows go in the area's `*.contract.test.js` and there is no new test file: #1304 `docks.contract.test.js`, #1300 `farm.contract.test.js`, #1288 `fair.contract.test.js`, #1270 `moon.contract.test.js`.
- Triangle caps: Docks pinned unchanged; Farm 72,417 of 75,000; Fair 71,549 unchanged; Moon 41,155 of 41,400.
- Per-frame work: `farmPuffAt` fills one reused record, `writePuff` writes into the existing matrix array, `setBalloonClock` sets three numbers, `shimmerPuffs` writes straight into the position and colour arrays. No new vectors or arrays per frame (apart from the small object in finding 1).
- Reduced motion: Farm smoke, Fair balloons and Moon shimmer all follow the walk's `reducedMotion` flag. None reads the device's own "reduce motion" media query; nothing in `src/settings.js` does either (only `ui/homebase.js` does), so the game has one setting, the same for every area. That is a project-wide fact, not these PRs'.
- Low quality: Farm drops to 4 puffs and to none on lite; the Moon shimmer is dropped on the Low rung; Fair and Docks add only shader or vertex-colour work.
- The Farm and Roofs smoke materials share the program key `roofs-smoke-v1`; the shader text is identical and colour and opacity are uniforms, so sharing is safe. `roofsair.js` behaves as before (its tests pass).
- Farm: the smoke's tier and dusk are read once when the walk starts, so a mid-walk drop of the quality rung does not shrink it; the saving would be 60 triangles, so not worth a finding.
- `docksnets.js` `ropesOver` assumes non-indexed triangles; `paint()` makes them non-indexed, and the contract test finds the tar colour on every heap.
- `filesize`, `fnlength`, `cycles`, `lint`, `anycheck`, `tsc` (both configs) pass on all three open branches merged with main. `docksdressing.js` shrank (net and rope moved out); nothing grew.
- Backlog ids: FRM-4 (#1300) and MON-4 (#1270) are the right ones and match the rows they edit.
- A cosmetic missing space in `moonstagelaunch.js:15` (`drawStanding,drawLaunchWing`) is not worth a job.

## Suggested fix jobs (one per real finding)

- `moon-shimmer-reduced-guard | src/world/moonlaunchscorch.js, src/world/moonlaunchlive.js, test/moon.contract.test.js (a row in the MON-4 block) | shimmerPuffs takes the walk's reducedMotion and passes it on (or drops the unused option), the options object is not rebuilt each frame, and a test row shows no shimmer under reduced motion with a full pool`
- `docks-nets-backlog-row | docs/beauty-backlog.md | a Docks row (an id after DCK-4) and a pass-log line for the heaped nets and floats, naming docksnets.js, marked done`
- `farm-smoke-in-budget | test/farm.contract.test.js (or test/budget.test.js) | the Farm's 75,000 triangle row includes the 140 puff triangles from life, and still passes`
