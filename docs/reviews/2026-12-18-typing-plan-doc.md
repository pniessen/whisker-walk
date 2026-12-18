# Review: docs/typing-plan.md status paragraph, re-counted from the baselines

Checked at `9bd01d560` (main, 2026-12-18). Read only on code: the counts come from summing `scripts/typecheck-nia-baseline.json` and
`scripts/any-baseline.json`, and from `npm run typecheck:nia` and `npm run anycheck` run without `--write`. Baselines untouched.
Line numbers for `docs/typing-plan.md` are before the correction in this PR. The 2026-12-10 review is
[2026-12-10-typing-docs.md](2026-12-10-typing-docs.md).

| Claim (docs/typing-plan.md line) | Verdict | Evidence |
|---|---|---|
| 3: "State today (2026-12-10)" | **stale** | A week old; now 2026-12-18. |
| 3-4: `npm run typecheck` at 0 errors, baseline `{}`, `strictNullChecks` on | true | `scripts/typecheck-baseline.json` is `{}`; `jsconfig.json:16`. |
| 4: "591 `any` in 309 files" | **wrong now** | `scripts/any-baseline.json`: `total` 571; the `perFile` entries sum to 571 over 306 files. `npm run anycheck`: "any ratchet ok: 571 (baseline 571)". |
| 5: "11,972 errors in 619 files" | **wrong now** | Summing the baseline: 8,828 in 506 files. `npm run typecheck:nia`: "8828 errors in 506 files (baseline 8828)". Down 3,144 errors and 113 files in a week. |
| 6: link to strictness-plan.md | true | File exists. Its status block (`strictness-plan.md:4`) now reads 8,892 in 509 (it was updated by the strictness review PR, which is merged, so left alone here); today's figure is 8,828 in 506, a few merges newer. |
| 14-17 Step 1: `world/gorge.js:1540` `narrowsTint(.., foot)` | **fixed** | The only call is `gorge.js:1283`, five arguments; `narrows.js:74` takes `(x, y, z, rgb, recess)`. Line 1540 is now unrelated. |
| Step 1: `world/treehouseliving.js:148` weather update, 4th arg | **fixed** | `treehouseliving.js:176` `wx.update(t, catPos ?? null, rh)`: three arguments; `treehouseweather.js:81` `update(t, catPos, rh0)`. |
| Step 1: `world/river.js:710` `addRiverDressing(.., {})` | **fixed** | `river.js:722` `addRiverDressing(scene, water.quality)`; `riverdress.js:569` takes `(scene, quality)`. |
| Step 1: `world/holidaydecor.js:405,414` `mergeGeometries(.., false)` | **fixed** | Calls are `holidaydecor.js:581` and `:592`, one argument; `:56` takes `(parts)`. Line 414 is now a `menorah(...)` call with 7 arguments, matching `:200`. |
| Step 1: `world/marketlife.js:344` sound update, `t` | **fixed** | `marketlife.js:306` `sound?.update(dt, catPos)`; `marketsound.js:122` takes `(dt, catPos)`. |
| 14-17: these are "possible bugs" still to decide | **stale** | None is still real. `npm run typecheck` (0 errors, so no TS2554 extra-argument error anywhere) agrees. |
| 19-24 Step 2: pin tests need a shared helper; `test/helpers/readsrc.js` | true, done | The file exists (`readSource`, `readsrc.js:67`); `CLAUDE.md` makes it the rule for source-reading tests. |

## Not changed

- `docs/strictness-plan.md`: its figure (8,892 in 509) is a few merges behind but the other review owns it and its PR is merged.
- The plan text below the status paragraph is history, as the paragraph already says.
- No code, no baseline, no test.
