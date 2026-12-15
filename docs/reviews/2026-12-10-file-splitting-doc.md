# Review: does docs/file-splitting.md still point at real seams? (2026-12-10)

Checked against the tree at `origin/main` 82af2a58e. Counts below were taken today (`wc -l`, `grep -rl` over `src/` and `test/`).

**Verdict.** Mostly stale. The doc was written when 16 files were over 1,500 lines and "nothing has been done". Today 9 of the 16 have been split (builder part 1, model, progression, interactions, homebase, main, walk, animator, houseparts' atlas) and six of them are no longer over 1,000 lines. The seven that are untouched (waterdress, plants, gorge, roofs, market, camp, style.css) still match the doc's seams, give or take 30 lines. The doc's per-file sections for the split files describe code that no longer lives where it says.

## Table

| # | Doc says (file:line) | Repo says (file:line) | Status | Fix |
|---|---|---|---|---|
| 1 | "Nothing in this document has been done" (:3) | walkcards (2026-12-01), main.js init split (2026-12-05), progression (2026-12-06), interactions and homebase (2026-12-09), builder part 1 (2026-12-10) are all done | stale | Rewritten; status block added at the top |
| 2 | 55 files in the baseline, out of 1103 counted (:8) | 43 entries in `scripts/filesize-baseline.json`; 1957 src js/css files tracked | stale | Numbers updated |
| 3 | "you cannot add a line to `builder.js` (4942)" (:13) | `builder.js` is 3144 (baseline) | stale | Number updated |
| 4 | Text-pin counts per file: builder 78, walk 75, progression 293, roofs 20, homebase 37, model 87, houseparts 3, interactions 31, gorge 46, plants 0, camp 17, market 17, waterdress 7, animator 48, main.js 40, style.css 27 (:26) | Test files naming the module today: builder 77, roofs 24, gorge 52, houseparts 3, plants 0, camp 19, market 21, waterdress 6, style.css 38 (the doc said 27). The others were not re-counted (walk, progression, model, homebase, interactions, main are now barrels or small, so the old counts no longer describe one file) | stale | Counts replaced for the seven files that are still big; the rest marked "split, not recounted" |
| 5 | "About 314 test files read source text" (:26) | `docs/pin-tests.md:23` says 312 | stale (minor) | 312 |
| 6 | Chunk ceilings: start-up 720, 679.4 now; areas 110, roofs 100; stages 65 or 80; moon A 0.2 kB spare (:28) | `scripts/buildjson.mjs:38` 720, `:54` 110; `docs/headroom.md`: start-up 679.4 (40.6 spare), moon A 55.2 of 65 (9.8 spare); roofs 57.9 of 100; market 69.1 of 110; house 52.2 of 110 | stale (moon A figure) / still true (the rest) | Moon A spare corrected to 9.8; the rest stands |
| 7 | "`builder.js` has 102 importers, `progression.js` 213, `model.js` 90, `animator.js` 58" (:30) | `builder.js` 81 importers in `src/`; the others not re-counted (they are barrels now) | stale | builder updated, rest dropped |
| 8 | Rank table, 16 files with line counts (:38-55) | waterdress 1661, plants 1867 (was 1896), gorge 1957, houseparts 2149 (was 2541), roofs 3236, market 1851 (was 1858), camp 1888, builder 3144, animator 965, style.css 3074 (was 3116), model 858, walk 1053; progression 200, interactions 200, homebase 240, main 425 (these four are no longer in the baseline) | stale | Table rewritten with a Status column |
| 9 | §1 waterdress, 1661 lines, three seams (:59-70) | `src/render/waterdress.js` is 1661; `bankProfile` at :507, `fillGeometry` at :1169, `riffles` at :1235; one importer in `src/` (`game/walkscene.js`), 6 test files | still true | none |
| 10 | §2 plants, 1896 lines, `reedBed` 951, `pineStand` 1613-1853 (:72-83) | 1867 lines; `canopyGeometry` :215, `tree` :320, `reedBed` :922, `fernBed` :1004, `brambleBed` :1253, `heatherBed` :1338, `gorseBed` :1438, `pine` :1747, `pineStand` :1779. One importer (`world/builder.js`, so it is in start-up), 0 tests mention it | still true (lines drifted about 30) | Line numbers refreshed; added that the importer is start-up code |
| 11 | §3 gorge, 1957 lines, caves 844-1130, mouths 1128-1365 (:85-97) | 1957 lines (unchanged); `caveInterior` :1013, `mouthArch` :1051, `paintGorgeDay` :1717, `gorgeTors` :420. `src/world/areas.js:111` lists `src/world/gorge.js` as the area's only file | still true (section starts sit 80 to 170 lines lower than the doc says, the sizes did not change) | Note kept; numbers marked "approximate" |
| 12 | §4 houseparts, 2541 lines; atlas painter 46-480 (:99-110) | 2149 lines. The atlas left for `world/houseatlas.js` (445 lines, 2026-12-05). Furniture is now about 1128-1930 (`swUV` :1149, `FLAT_BUILDERS` :1847, `furnitureGeometry` :1902); `wallFrame` :199 | partly done | Seam 2 marked done; seam 1 refreshed |
| 13 | §5 roofs, 3236 lines; `roofskit.js` first (:112-124) | 3236 lines (unchanged); `makeKit` :426, `drawAlley` :861, `drawTerrace` :1331, `drawStreet` :2594; zero static importers, one lazy import in `areas.js:63`, listed at `areas.js:114`; roofs area 57.9 of 100 kB. 24 test files mention it | still true | none |
| 14 | §6 market, 1858 lines (:126-138) | 1851 lines; `makeKit` :280, `drawStall` :706; landing 69.1 of 110 kB | still true | none |
| 15 | §7 camp, 1888 lines (:140-151) | 1888 lines; `highrockGeometry` :823, `ringMesh` :1398, `nestsMesh` :1632 | still true | none |
| 16 | §8 builder, 4942 lines, four seams, core extraction first (:153-165) | 3144 lines. Seam 2 (edges, `horizonBand`) is done, as `horizonband.js` 482, `horizonedge.js` 698, `horizonshapes.js` 290, `horizonskyline.js` 286, `horizonmath.js` 60 (commit df04bd009, 2026-12-10). It did not need `buildercore.js`: `hash01` now comes from `hashmath.js`. Still in `builder.js`: props (`fenceRun` :1477, `mailbox` :1495), structures (`warehouse` :1992, `dockCrane` :2241), `barge` :2460, bridges :2519-2700, `steppingStones` :2968 to the end | partly done | Marked part 1 done; remaining seams renumbered with current lines |
| 17 | §9 animator, 1500 lines, "leave it" (:167-173) | 965 lines (baseline) | done enough (now under the 1,500 line cut-off, no longer a target) | Marked done, dropped from the ranking |
| 18 | §10 style.css, 3116 lines (:175-186) | 3074 lines; 38 test files mention `style.css`, about 28 read it as text | still true | Counts updated |
| 19 | §11 model.js, 2621 lines, `buildCat` about 1,200 lines (:188-200) | 858 lines; `buildCat` at :700 is no longer a giant function; pieces live in `cat/catwear.js` 463, `cat/catmarks.js` 297, `cat/catwearbits.js` | done | Marked done |
| 20 | §12 progression.js, 3366 lines, seams sanitize/backup/catalog (:202-213) | 200 lines. `progsanitize.js` 682, `progcatalogue.js` 514, `progbackups.js`, plus method groups (`progcats`, `progcolony`, `progfights`, `proggifts`, `progshop`, ...; commit 822580031, 2026-12-06). All three seams exist | done | Marked done |
| 21 | §13 interactions.js, 2122 lines, three seams (:215-226) | 200 lines; `interactcarry.js` (2026-12-02), `interactactions`, `interacthandle`, `interactmarks`, `interactprompts`, `interactsenses`; `createInteractions` and `handleInteract` split under 300 lines (1cd4a15a2, 2026-12-09) | done | Marked done |
| 22 | §14 homebase.js, 2952 lines, three seams (:228-237) | 240 lines; ten parts `src/ui/home*.js` and `homebasestate.js` 128, `homebaseclick.js` 228 (1c48292e7, 2026-12-09) | done | Marked done |
| 23 | §15 main.js, 1815 then "about 750" after 2026-12-05 (:239-250) | 425 lines; init and walkFrame split under 300 lines (7e3971571, 2026-12-09); `boot/walkframe.js` is 575 | done | "Done" paragraph updated to 425 |
| 24 | §16 walk.js, 3391 lines, `startWalk` about 2,165 lines, seams 1-4 (:252-264) | `walk.js` 1053; `startWalk` is 346 lines and `createWalkLifecycle` 945 (`scripts/fnlength-baseline.json`). Seam 1 `walkcards.js` 158; seam 2 is `walkend.js` 217; seam 3 is `walkfight.js` 128; birthday and much else split further (`walkstart`, `walkresume`, `walkcast`, `walkrival`, `walkchat`, ...) | done | Marked done; the "highest risk" paragraph retained as history |
| 25 | "First moves that unlock others: `buildercore.js`, `roofskit.js`, `walkcards.js`, `sanitize.js`" (:269) | `walkcards.js` done; `sanitize.js` became `progsanitize.js`; `buildercore.js` was not needed (see 16); `roofskit.js` not made | stale | Reworded |
| 26 | Rule of thumb: split when you are in the file, one pure-move commit (:17-19) | `CLAUDE.md` filesize and fnlength rows still point here | still true | none |
| 27 | Ratchet description (:7-11) | `scripts/filesize.mjs` header matches (newline count, `git ls-files`, 800 cap, `--write`). The wiring "not added; the owner adds it" is wrong: `npm run filesize` exists and is a CI gate (`CLAUDE.md` gates table) | stale | Sentence fixed |

## Top three next seams

1. **`roofs.js` street and town block, `drawStreet` and its helpers (about 2594 to 3236, roughly 640 lines).** Biggest file left (3236), zero static importers, a lazy area chunk with 42 kB spare (57.9 of 100), no text-pin test found for it. `drawStreet` takes `(scene, group, M, win)` with no `K`, so it may move without the kit prerequisite the doc lists; the later seams (terrace, alley) do need `makeKit` in a shared module first. Saves about 640 lines for about 0.3 kB of landing.
2. **`houseparts.js` furniture block (about 1128 to 1930, roughly 800 lines).** Second-biggest saving that stays out of start-up. 3 test files mention the module, the house landing has 57.8 kB spare, and the atlas split proved the pattern (`houseatlas.js`). The kit functions must stay in the base module, as the doc says.
3. **`builder.js` bridges, barge and stepping stones (about 2460 to 3144, roughly 690 lines).** Largest saving per move among the start-up files and 0 text pins, but it is in start-up (40.6 kB spare, ceiling 720, 0.5 kB budget per change), and it needs the `roundedBox`/`mat` helpers; check the cycle gate before moving (the horizon split avoided it by keeping `hash01` in `hashmath.js`). Take it after 1 and 2, and run `npm run build` and `npm run headroom`.

Runner-up: `plants.js` canopy and beds (about 270 and 620 lines): 0 tests, one importer, but the importer is `builder.js`, so it is start-up code too.

## Checked, nothing found

- `scripts/filesize.mjs`: the counting rule (newlines, `git ls-files`, `MAX_LINES` 800) matches the doc's description.
- The doc's claim that `roofs.js` has no static importers: true (0 in `src/`; one `import()` in `areas.js:63`).
- The doc's `areas.js` "check the file list" rule for gorge and roofs: still right (`areas.js:111`, `:114`).
- Chunk-ceiling constants (720 start-up, 110 per area): match `scripts/buildjson.mjs:38` and `:54`.
- The fnlength rows: `startWalk` and `createWalkLifecycle` are the only `walk.js` entries left in `scripts/fnlength-baseline.json`, matching the walk split.
- Plants, gorge, roofs, market, camp and waterdress sections: function names the doc lists exist in the named file.
- No test reads `docs/file-splitting.md` (three scripts name it in messages only), so editing it breaks nothing.
- `scripts/*-baseline.json` were not touched.

## Edits made to docs/file-splitting.md

1. Opening paragraph: replaced "Nothing has been done" with a 2026-12-10 status block (what is done, what is still open).
2. Ratchet section: baseline count 55 of 1103 became 43 of 1957; the "suggested wiring (not added)" bullet now says it is wired; `builder.js` 4942 became 3144.
3. Pin list: 314 became 312; per-file test counts replaced for the files still big (old counts kept in brackets); moon A spare 0.2 became 9.8 kB (with the old figure dated); `builder.js` importers 102 became 81.
4. Rank table intro and verdict cells for animator, model, progression, interactions, homebase, main, walk, houseparts and builder marked done or partly done, plus the three next seams.
5. Section headings for 4, 8, 9, 11, 12, 13, 14, 15, 16 got a "Done" or "partly done" note with current line counts and the new file names.
6. "Order of attack" item 2 reworded (`walkcards.js`, `progsanitize.js` done; `buildercore.js` not needed; `roofskit.js` still open).

No code moved. No `scripts/*-baseline.json` touched.

Not checked: exact per-file test-text-pin counts (the mention counts above include tests that only import the module); the walk, progression, homebase and interactions pin counts, since those files are barrels now; the sizes of each new module beyond those named.
