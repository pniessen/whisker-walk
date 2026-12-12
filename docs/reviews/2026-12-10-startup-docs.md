# Review: do the start-up size docs still match the build after diet 6? (2026-12-10 job, run 2026-12-11)

Checked `docs/headroom.md` and `docs/startup-breakdown.md` against `main` at `e46d267fc`. Line numbers are those of the two
docs **before** this change.

**Measured with:** `npm run build` (its postbuild log), `npm run headroom` (no `--write`), a second build with
`npx vite build --sourcemap --outDir <scratch>` for per-module attribution, and one run of the `test/lifebudget.test.js`
measuring helper (a temporary test file, removed). Start-up: **612.9 kB** of 720; recorded 612.92
(`test/fixtures/startup-kb.json:2`), slack 0.5. No fixture, baseline or code file was changed.

After merging `main` at `b57d177ce` (before opening the pull request) the build says 613.0 kB, and no figure in the table
moved by more than 0.1 kB, so the docs keep the `e46d267fc` figures.

**In short:** rules and mechanisms mostly hold. Nearly every number in `headroom.md` was stale (and three ceilings).
`startup-breakdown.md` is a history, correct as history, but nothing said so and two of its "not done" items have been done.

## docs/headroom.md

| Line | Claim | Verdict | What settles it |
|---|---|---|---|
| 3 | Written by `npm run headroom -- --write`; 1 kB = 1000 bytes; TIGHT under 3 kB; ceilings in `scripts/buildjson.mjs` | matches | `scripts/headroom.mjs:11`, `:64`, `:78-82` |
| 3 | `--write` would drop the hand-written rows | stale in part | `--write` now prints the Snowville and Jungle rows (`scripts/headroom.mjs:53`); it drops treehouse, lighthouse, the fair/market/house stages, farm |
| 3 | History of the hand edits (2026-11-28 figures) | matches as dated history | `git log -- docs/headroom.md` (`71331b428`, `8ffe2d57c`) |
| 7 | start-up 679.4 | stale | 612.9 (build log, `npm run headroom`) |
| 8-58 | per-place and per-stage kB | stale | build log; for example reef story 27.2 -> 49.0, market all 105.5 -> 148.9, house A 52.2 -> 64.9 |
| 26 | crystal total ceiling 120 | stale | 122, `scripts/buildjson.mjs:140` |
| 45, 49 | fair and market stage A ceiling 110 | stale | stage ceiling 80, `scripts/buildjson.mjs:132`, `:136` (it includes A) |
| 54 | house stage A ceiling 110 | stale | stage ceiling 65, `scripts/buildjson.mjs:119` |
| 53, 58 | roofs and farm ceiling 100 | stale | 110, `scripts/buildjson.mjs:54` |
| table | hollow, aurora, venice stages; greenhouse | missing | `scripts/buildjson.mjs:168-176`; greenhouse is now the largest unstaged place (106.5) |
| table | world kit, walk chunks, jobs, map, TV, co-op, story budgets | missing | `scripts/buildjson.mjs:366-465`. Not added as rows; one sentence now points at the build log |
| 62 | what `lifebudget.test.js` counts; street budget 280 / 210 / 62,000 | matches | `test/lifebudget.test.js:21-25`, `test/helpers/lifebudget.js` |
| 62 | rows are "measured +12%, measured 2026-11-27" | stale | later raises, `test/lifebudget.test.js:30-34`; the Reef is at 96 of 101 meshes |
| 66, 69 | moon and treehouse rows | matches (measured figures stale) | `test/lifebudget.test.js:28`, `:31` |
| 67 | reef row 101 / 2 / 74,200; measured 90 / 1 / 66,187 | row matches, measured stale | 96 / 1 / 71,063 today |
| 68, 70, 71 | crystal, snowville, jungle rows | stale | `test/lifebudget.test.js:30`, `:32`, `:33` |
| 73 | Reef over the street triangles; meshes and casters far under | matches (figures stale) | measuring run |
| 73 | the Treehouse is the next closest (59,091) | stale | Jungle 60,542, then Treehouse 60,413 |

## docs/startup-breakdown.md

| Line | Claim | Verdict | What settles it |
|---|---|---|---|
| 3 | start-up is one chunk, `assets/index-*.js` | matches | build log: "1 files" |
| 3-4 | 702.15 and 690.99 kB | matches as of 2026-12-06 | commit `1de942d95`; today 612.9, now stated at the top |
| 8-11 | the method; the sourcemap build command | matches | the command runs; the attribution totals 613.0 kB. No script for it is in the repo (missing, but the steps suffice) |
| 13-59 | top 40 | snapshot, now marked | `builder.js`, `plants.js`, `rocks.js`, `fightcam.js`, `treefade.js` are no longer in the chunk; `progression.js` is 0.6, `homebase.js` 1.4 |
| 61 | Three.js 167 of 702, about 430 modules | snapshot | today about 172 of 613, 477 modules |
| 63 | `sheetkit` 8.7 kB | stale as a present figure | 17.8 kB in the build log; more sheets in `src/ui/sheetkit.js` |
| 67-72 | what moved behind `sheetseam.js` | matches | `src/ui/sheetkit.js`; none of these is in the start-up chunk |
| 75 | "Opening..." line | matches | `src/ui/sheetseam.js:27-28` |
| 76 | when the kit is fetched | missing one case | also on idle after home, `src/ui/sheetseam.js:33-39`; and `src/ui/homemenu.js:132-134` |
| 81-82 | colonypanel's three renderers are a next candidate | stale (done) | `src/ui/colonysheet.js`, `src/ui/sheetkit.js:9` |
| 83-87 | catbuilder, visitcelebration, accessory modules | matches | still in the chunk: 2.1, 2.2, and 26 kB together |
| 88-89 | the walk engine, about 90 kB, imported by `main.js` | stale (mostly done) | only `walk.js` (5.7) is still large; `src/main.js:48` imports it |
| 93-112 | diet 3: figures, what moved, `WORLD_KIT_GZIP_CEILING_KB` 65, the import rule | matches (kit 58.6 then, 61.9 now) | `scripts/buildjson.mjs:75`; `builder.js` is not in the chunk |
| 116-121 | diet 4 figures; "It now says 622.02" | figures match as history; sentence stale | `test/fixtures/startup-kb.json:2` says 612.92 |
| 123-132 | diet 4 table and notes | matches | `src/game/walkscenery.js:4`; critters moved again in diet 6, as line 159 says |
| 136-146 | diet 5 | matches as of then | runner 21.2 and senior 15.1 today (build log) |
| 148 | walkrival the tightest, 28.5 of 30 | snapshot | 29.3 today; `walklive` is tighter at 29.7 |
| 153 | diet 6: 623.8 -> 608.7, record 625.93 | matches as of then | `docs/reviews/2026-12-10-startup-diet-6.md`; today 612.9 / 612.92 |
| 157-162 | diet 6 table; what stayed in start-up | matches | `src/world/areas.js:36`; `walksession`, `walkareas`, `walkbuild` are in the chunk. The "210 fields" and "11 kB more" were not re-counted |
| 162-163 | Greenhouse, Old House, Crystal Cave at their ceilings | matches | 106.5 / 110, 64.9 / 65, 119.9 / 122 |

## Ceilings that are close today (not a doc fault)

Under 2 kB spare: house stage A 0.1 (65), jobs cues 0.3 (5), live walk chunk 0.3 (30), rival walk chunk 0.7 (30),
map card 0.8 (6), co-op 1.1 (25), market all stages 1.1 (150). A beauty pass in the Old House will fail on size first.

## Seen outside this job (not changed)

- `docs/file-splitting.md:28` still says start-up is 679.4.
- `test/lazybuild.test.js:155` and `scripts/recordstartup.mjs:6` mention a "history" key that
  `test/fixtures/startup-kb.json` no longer has.
