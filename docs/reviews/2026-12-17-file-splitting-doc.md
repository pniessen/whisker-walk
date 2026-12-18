# Review: does docs/file-splitting.md match today's file sizes and finished seams?

Checked at `4e63c8ead` (main, 2026-12-17). Read only except for `docs/file-splitting.md`, which is corrected in the same PR. Method: `wc -l` on every file in the table, compared with `scripts/filesize-baseline.json` (they agree for all 38 baselined files), `git log` per file, `grep -n` for each seam's first function, and `scripts/filesize.mjs` for the prose rules. Line numbers for `docs/file-splitting.md` are before this PR's corrections. No code changed, no look change, no pictures.

**One correction to the brief:** the Market stall move is **not done on `main`.** `eaa09a479` (2026-12-11, "move the Market stall builders out of market.js into marketstalls.js") is only on `origin/filesplit-market-stalls`, open PR #1322; `src/world/marketstalls.js` is not in the tree and `src/world/market.js:706` still holds `drawStall`. So market's missing "done" mark was right; the doc now says why.

## Table (docs/file-splitting.md:38-55)

| Doc line | Says now | Proof | Verdict |
|---|---|---|---|
| 40 waterdress | Seam 1 done, "1348 lines now" | `wc -l` 1348; baseline 1348; `waterdressbank.js` 337 lines; commit 266415f05 | true. Fixed: date added. Seams 2, 3 open (`bendOntoFillet` `waterdress.js:690`, `fillGround` `:797`, `riffles` `:922`). Now under 1,500 |
| 41 plants | no mark, 1896 | 1867 lines; no commit touches it since 12-09 | true (not started); size now recorded. "One importer" is wrong: 7 (greenhouse*.js, builder.js) |
| 42 gorge | no mark, 1957, "46 tests" | 1699 lines; `gorgecaves.js` (288) from f46cdd486 (2026-12-11) | **missing mark**. Fixed. Tests 49 by grep |
| 43 houseparts | Seam 1 and 2 done, 1214 | `wc -l` 1214 | true |
| 44 roofs | no mark in the table | 2325 lines; `roofsstreet.js` 660 and `roofskit.js` 277; f55d0612b | **missing mark** (section 5 had it, table did not). Fixed |
| 45 market | no mark, "69.1 of 110 kB" | 1851 lines; `docs/headroom.md:49`: 73.6 of 80, 6.4 spare | mark correctly absent (PR #1322 open). **Stale kB**: fixed |
| 46 camp | no mark | 1364 lines; `camprock.js` 523 from 7b0093249; `campbedding.js` 112 from 362520170 | **missing mark**. Fixed. Under 1,500 now |
| 47 builder | "3144 lines now" | 2950 lines; `builderbarge.js` 210 from ad95ae0c5 (`builder.js:2321` `barge = makeBarge`) | **stale number, barge unmarked**. Fixed |
| 48 animator | 965 | 965 | true |
| 49 style.css | "23 test files read it" | 3072 lines; 42 test files mention `style.css`, 36 mention `src/style.css` | **stale**: fixed to about 36. Size was 3116 |
| 50 model | 858 | 858 | true |
| 51 progression | "200 lines" | 202 | stale by 2, fixed |
| 52 interactions | "200" | 208 | stale by 8, fixed |
| 53 homebase | "240" | 242 | stale by 2, fixed |
| 54 main | "425" | 440 | stale by 15, fixed |
| 55 walk | "1053, startWalk 346" | 1040; `scripts/fnlength-baseline.json:2-3` `createWalkLifecycle` 941, `startWalk` 346 | file size stale (13 fewer); fixed. Section 16 still says 945 and 1053 (history, left) |
| 36 | "Next to take: roofs street, builder bridges and barge" | street done f55d0612b, barge done ad95ae0c5 | **stale**. Replaced: builder bridges, plants beds, gorge mouths |

## Prose (docs/file-splitting.md:1-31)

| Doc line | Says now | Proof | Verdict |
|---|---|---|---|
| 3 | "Still untouched: waterdress, gorge, roofs, camp, ..." | each has a done seam above | **wrong**. Status block rewritten |
| 7 | counts newlines in git-tracked `src/**/*.js` and `.css`, directory-walk fallback | `scripts/filesize.mjs:26-30, 69-75` | true |
| 8 | baseline = files over 800; "43 of 1957" | `filesize.mjs:22, 51-53`; baseline has 38 entries; 2216 tracked source files | stale counts, fixed (38 of 2216) |
| 9 | fails if a baselined file grows by one, or an unlisted file passes 800 | `filesize.mjs:33-42` | true |
| 10 | prints `run with --write to lower the baseline`, exit 0; a file at 800 or less leaves the baseline | `filesize.mjs:111, 51-52` | true. `--write` also rewrites upward in principle: the baseline rule is "never raise", which this doc leaves to CLAUDE.md |
| 11 | script in `package.json` and a CI step | `package.json:35`, `.github/workflows/ci.yml:39`; `test/filesize.test.js` exists | true |
| 13 | builder.js "3144 on 2026-12-10" | 2950 | stale, fixed |
| 17, 19 | split only when in the file; move as its own commit | policy, not a fact to check | no change |
| 26 | test counts per file; "walk.js 38 text readers" | grep: builder 75, roofs 23, gorge 49, houseparts 2, plants 0, camp 17, market 19, waterdress 6 | within a few of the doc (method differs); left as dated 2026-12-10 figures |
| 28 | "start-up 679.4 now", "roofs 100", moon A 9.8 spare | `docs/headroom.md:7-8, 49, 53-54`: start-up 619.3, moon A 11.8, market landing 73.6 of 80, roofs 67.0 of 110, house A 65.0 of 65 (0.0 spare, TIGHT) | **stale**. Fixed. The House landing having no room is new and worth a builder's attention |
| 30 | "builder.js has 81 importers" | 91 files import `builder.js` | stale (about 90), fixed |
| 31 | roofs and gorge reached by dynamic import via `areas.js` | `src/world/areas.js:58, 119`: `gorge: () => import(...)`, file set lists only `src/world/gorge.js` | true; and gorge:97's "check whether a new module must be added" is answered: no, the list holds entry modules (`gorgecaves.js` is absent and the build is green) |
| 32 | new file at or under 800 | `filesize.mjs:38` | true |

## Remaining seams (today's line starts)

Done: waterdress 1; gorge 1; houseparts 1 and 2; roofs kit and street; camp 1; builder part 1 and barge; and all of main, walk, progression, interactions, homebase, model, animator.
Open: waterdress 2, 3; plants 1 to 3; gorge 2 to 4; roofs tower (`climbedFace` `roofs.js:2038`), terrace (`stackQuarters` `:993`), alley (`drawGround` `:574`); market (all, PR #1322 holds seam 1); camp 2, 3; builder bridges, props, structures; houseparts 3; style.css all.

**Next three a builder can take:**
1. `builder.js` bridges: `bridgeDeck` `src/world/builder.js:2325` to end (about 625 lines).
2. `plants.js` beds: `reedBed` `src/world/plants.js:922` to the end of `gorseBed` (about 620 lines; no pin tests).
3. `gorge.js` mouths: `nearestRock` `src/world/gorge.js:872` to the end of `trimHiddenGround` (about 400 lines).

## Not changed, for the owner

Nothing in the doc touches privacy or legal wording or what is promised to families. Two things worth a decision: PR #1322 sits open, so the Market row stays "not done" until it merges; and the House landing is at its 65 kB ceiling (`docs/headroom.md:54`), so houseparts seam 3 or any `house*` growth needs a lazy-stage move first.
