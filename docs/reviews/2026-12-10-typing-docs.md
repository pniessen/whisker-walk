# Do the typing plan and the strictness plan say where typing stands? (2026-12-10)

Checked at `348f1c8af`; counts re-read after merging `main` at `f260cf79e`. **Answer: not before this change.** The typing plan read as unstarted although all four steps are done. The
strictness plan's status stopped at 2026-12-01, before the `noImplicitAny` work began. Both now carry a dated status at the top.
The measurements below it are left as written. Line numbers for the two docs are the ones **after** this edit.

## The numbers today

| Measure | Today | Source |
|---|---|---|
| `npm run typecheck` | 0 errors | `scripts/typecheck-baseline.json` is `{}` |
| `npm run typecheck:nia` | **11,972 errors in 619 files** | `scripts/typecheck-nia-baseline.json`; a run measures the same |
| `npm run anycheck` | **591 `any` in 309 files** | `scripts/any-baseline.json`; a run measures the same total |

`noImplicitAny` errors by place: `src/world/` 5,251 in 341 files, `src/` root 5,264 in 205, `src/ui/` 1,243 in 62, `src/game/` 213 in 10,
`src/cat/` 1 in 1. Every other directory is clean. 10 files have one error, 217 have ten or fewer, 7 have more than 100
(the largest: `src/catmerge.js` 208, `src/fightcam.js` 151, `src/critters.js` 120).

## typing-plan.md

| Section | Verdict | Evidence |
|---|---|---|
| Opening state (263 errors, 725 `any`) | stale, historical | `docs/typing-plan.md:8-10`; today's figures are above. The `any` count now includes the JSDoc `*` type (`scripts/anyratchet.mjs:12-13`), so 725 and 591 are not like for like |
| Step 1, extra arguments | **done**, all five | table below |
| Step 2, pins tolerate type comments | **done** | `test/helpers/readsrc.js:1-11` strips one-line annotations; `src/main.js:102-103` is annotated |
| Step 3, types for save data and rules | **done for `any`, not for `noImplicitAny`** | most listed modules have no `any` (left: `gatecross` 7, `straycats` 1, `colonypanel` 1, `world/den` 2). Many still have implicit ones: `colony` 80, `net` 83, `marks` 25, `catrole` 24 |
| Step 4, guardrails | **done** | `eslint.config.js`, `scripts/anyratchet.mjs`; both run in `.github/workflows/ci.yml:36-37` |
| Order (waves) | done, historical | follows from steps 1-4 |

### Step 1 call sites

None of the extra arguments is still there.

| Site named in the plan | Today |
|---|---|
| `gorge.js:1540`, `narrowsTint(…, foot)` | fixed in `9957fd384`; the call is `src/world/gorge.js:1541`. `gorgeRockTint` itself still declares `foot` (`:1540`) |
| `treehouseliving.js:148`, weather update, 4th argument | fixed in `17505b419`; `src/world/treehouseliving.js:173` passes three |
| `river.js:710`, `addRiverDressing(…, {})` | fixed in `9957fd384`; `src/world/river.js:722` now passes `water.quality`, which the callee takes (`src/world/riverdress.js:569`) |
| `holidaydecor.js:405,414`, `mergeGeometries(…, false)` | fixed in `9957fd384`; the local helper takes one argument (`src/world/holidaydecor.js:56`) |
| `marketlife.js:344`, sound update `t` | fixed in `9957fd384`; `src/world/marketlife.js:369` |

## strictness-plan.md

| Section | Verdict | Evidence |
|---|---|---|
| Status block | was stale (2026-12-01, "next: noImplicitAny"); **refreshed** | `docs/strictness-plan.md:3-7` |
| Intro and 1, flag costs | historical measurement (190 errors, 1,100 files) | `src/` now has about 2,000 `.js` and `.d.ts` files |
| 2, recommended order | items 1-3 done; 4 under way; 5 not started; 6 stands | `jsconfig.json` |
| 3, `strictNullChecks` | done; the error breakdown is historical | flag on in `jsconfig.json` |
| 3, latent crash sites | line numbers stale; **the pattern is still there where checked**, with type casts that stop the checker reporting it | items 1-7: for example `src/world/traversalyard.js:244`, `src/world/snowvillefolk.js:64`, `src/world/pines.js:1059`, `src/world/moor.js:746`, `src/world/marketweather.js:276`, `src/world/marketsound.js:76`, `src/main.js:102-103` and `:274`. Items 8-10 were only partly checked. Nothing was run to try to make any of them throw |
| 4 and 5, `noImplicitAny` and globals | historical (46,252, measured before `strictNullChecks`) | section 9 says so itself |
| 6, rollout mechanism | step 1 done; step 2 done for `noImplicitAny` (blocking, not "non-blocking"), with no `snc` config or baseline in the tree because that flag is simply on; step 3's reporter not found; step 4 done for `strictNullChecks` | `package.json:32-33`, `.github/workflows/ci.yml:34-35` |
| 7 and 8, effort and uncertainty | historical | |
| Status (2026-11-29) | stale but dated: lists `strictNullChecks` as remaining | `docs/strictness-plan.md:288` |
| 9, order and ratchet | **current** | `package.json:33`, `scripts/typecheck.mjs:6-7`, the gate table in `CLAUDE.md` |
| 9, step results | historical; only steps 1, 2 and 13 are written up, while commit subjects go much higher | `git log -- scripts/typecheck-nia-baseline.json` |

### One thing that could mislead

The step 13 result (`docs/strictness-plan.md:358-364`) says one error was left in `src/game/` apart from `walk.js` and `jumpclock.js`. Today
that directory has 213 errors in 10 files (`clanfight.js` 50, `interactprompts.js` 30, `walk.js` 26, `colonysync.js` 25 among them), and
the baseline at the step's own merge (`216c9e39e`) already listed them. So "one left" describes the branch it was written on, not `main`.
`jumpclock.js` is clean today. I did not trace how each file got its errors back.

## Not done

No source, test, config or baseline changes. The bodies of both plans were not rewritten.
