# File splitting plan

Companion to the file-size ratchet (`scripts/filesize.mjs`, baseline in `scripts/filesize-baseline.json`, test in `test/filesize.test.js`). Written 2026-11-29 from a read of the tree; line numbers are as of that day and will drift. **Status 2026-12-17 (re-measured against the tree, see `docs/reviews/2026-12-17-file-splitting-doc.md`):** these are marked **Done** below: `main.js`, `walk.js`, `progression.js`, `interactions.js`, `homebase.js`, `model.js`, `animator.js`, and `houseparts.js` (atlas and furniture). Partly done: `waterdress.js` (bank profiles), `gorge.js` (caves), `roofs.js` (kit and street), `camp.js` (high rock, bedding hook) and `builder.js` (horizon band, barge). Not started: `plants.js`, `style.css`. The `market.js` stall move is **not** on `main`: it is open pull request #1322 (branch `filesplit-market-stalls`). The per-file sections keep the 2026-11-29 plan and its line numbers (which have drifted); each says what is done, and the "Order of attack" at the end has current line numbers.

## The ratchet

- Counts newlines in every git-tracked `src/**/*.js` and `src/**/*.css` file (`git ls-files`; a directory walk of `src/` is the fallback when the root is not a git repo, which is how the unit test runs on a temp dir).
- `scripts/filesize-baseline.json` maps file -> lines for every file over 800 lines (38 files on 2026-12-17, out of 2216 counted; 43 of 1957 on 2026-12-10; 55 of 1103 when written).
- Fails (exit 1) if a baselined file grows by even one line, or a file that is not in the baseline passes 800 lines. A new file starts under the 800 cap.
- When a baselined file shrinks it prints `run with --write to lower the baseline` and exits 0. `npm run filesize -- --write` rewrites the baseline from the tree. A file that drops to 800 or fewer leaves the baseline and is then held to 800.
- Wired: `"filesize": "node scripts/filesize.mjs"` in `package.json`, and `npm run filesize` is a step in `.github/workflows/ci.yml`.

A consequence worth knowing: you cannot add a line to `builder.js` (2950 on 2026-12-17; 4942 when this was written) any more. Adding to a baselined file means moving at least as much out of it in the same change. That is the intended pressure, and it is why the seams below are written down.

## Rule of thumb

**Split a file only when you are already changing it. Do not do a dedicated refactor.** When a feature has to touch one of these files, take the nearest seam below, move that block into a new module in the same change (or the change just before it), re-export from the old file so importers do not move, run `--write`, and commit the lower baseline. The ratchet will push you towards this on its own: the change that wants +20 lines in `walk.js` has to take 20 out. A split costs nothing extra when you are already in the file, and a pure-move commit is easy to review. A split done on its own earns a large diff, merge conflicts with whatever else is in flight, and risk with no feature to show for it.

Do the move as its own commit with no edits to the moved text, so a reviewer can check it with a diff-aware tool.

## What breaks when a file is split

Check each of these before moving anything. The per-file sections name the ones that bite.

1. **Shared closure state.** `createWalkLifecycle`/`startWalk` (walk.js), `createInteractions` (interactions.js), `createHomeBase` (homebase.js) and `init()` (main.js) are each one huge closure over many `let` bindings. A function cannot move out of the closure unless its free variables are passed in. The safe pattern: a factory `createX(ctx)` in the new module that takes the few things it reads (a getter for mutable state such as `getSession()`, not the value), and is called from the old closure. Do not move a function that assigns a closure `let` unless the binding moves too.
2. **Pin tests that read the file as text.** About 312 test files read source text (`docs/pin-tests.md`). Via `test/helpers/readsrc.js` or raw `readFileSync`, they assert that a string or regex is in a named file. Moving code out of that file turns the pin red even though the behaviour is unchanged. Before a move, run `grep -lF 'game/walk.js' test/*.js` (or the file in question), and for each hit decide: repoint the pin to the new file (it is the same code), or, for a "no Math.random in this module" class B pin, extend it to the new file too. Test counts that mention each file (2026-12-10, for the files still big): builder 77, roofs 24, gorge 52, houseparts 3, plants 0, camp 19, market 21, waterdress 6, style.css 38. (On 2026-11-29: builder 78, walk 75, progression 293, roofs 20, homebase 37, model 87, houseparts 3, interactions 31, gorge 46, plants 0, camp 17, market 17, waterdress 7, animator 48, main.js 40, style.css 27; the split files are not recounted.) Counts include tests that import the module and tests that read it as text; walk.js (38 text readers), main.js (24) and style.css (23) are the heavy text-pin files. You are told not to edit other tests in the pass that wrote this doc; a real split will have to.
3. **Budget tests.** `test/budget.test.js`, `housebudget.test.js`, `lifebudget.test.js`, `coopbudget.test.js` and friends run `build()` for places and count triangles, meshes, materials and draw calls. A pure move of a function does not change those. Moving across a merge boundary (two `mergeGeometries` calls become one, or the other way) does. Keep merged-mesh groupings identical.
4. **Lazy chunk ceilings.** `scripts/buildjson.mjs` holds a gzip ceiling for start-up (`MAIN_GZIP_CEILING_KB` = 720, 619.3 on 2026-12-17), for each area's landing (`AREA_GZIP_CEILING_KB` = 110; the Market and House landings have 80 and 65) and for each lazy stage (65 or 80), with totals per place. `docs/headroom.md` is the table of spare kB (moon A had 0.2 kB spare on 2026-11-29; 11.8 on 2026-12-17; the House landing has 0.0 spare and the Market landing 6.4, so a split that touches `houseparts.js` or `market.js` must be built and checked). Splitting never removes code, and two files compress slightly worse than one, so **a split adds a little to whichever chunk holds both halves**. Typically under 0.5 kB per new module (the module wrapper, imports and repeated strings no longer shared). Where the new module is only imported by a lazy stage, a split can move bytes out of the landing: that is a real win and the main reason to prefer cutting along an existing stage line. After any split of a file in a ceiling-tight chunk, run `npm run build` and read the postbuild lines, then `npm run headroom`.
5. **Import cycles.** Most files here import small helpers from `builder.js` (`hash01`, `roundedBox`, `mat`) and are imported back by it. If a new module needs a helper from the old file and the old file re-exports the new module, that is a cycle. Put the helper in the new module (or a third) and re-export it from the old one.
6. **Re-exports.** `builder.js` has about 90 importers (102 on 2026-11-29; `progression.js` 213, `model.js` 90 and `animator.js` 58 then, now split). Keep every old export name working with `export * from './newmodule.js'` (or a named re-export) so the move touches no importer. Tidy up callers later, again only when you are in them.
7. **Tree-shaking and chunk boundaries.** `roofs.js` and `gorge.js` are only reached through dynamic `import()` of the area chunk (`src/world/areas.js`). A new module they import statically lands in the same chunk, which is what you want. Do not import a new module from the area file *and* from start-up code, or it will be pulled into start-up.
8. **The ratchet itself.** The new file must come in at or under 800 lines. Target 300 to 700.

## Files over 1,500 lines, ranked by value over risk

The 16 files at or over 1,500 lines on 2026-11-29 (animator was exactly 1,500). **The Lines column is from that day; the Verdict column says what happened since and the size on 2026-12-17 (`wc -l`, equal to `scripts/filesize-baseline.json`).** Of the 16, six are still over 1,500 (`plants.js`, `gorge.js`, `roofs.js`, `market.js`, `builder.js`, `style.css`; `waterdress.js`, `camp.js` and `houseparts.js` fell under it). **Next to take, in order: `builder.js` bridges, `plants.js` beds, `gorge.js` mouths** (line numbers in "Order of attack"). "Value" is mostly lines freed per seam plus how often the file is touched; "risk" is the fan-in, pins and closure state above. Effort is one engineer-session for S, a day for M, several days for L, and counts the pin repointing.

| Rank | File | Lines | Value | Risk | Effort | Verdict |
| ---: | --- | ---: | --- | --- | --- | --- |
| 1 | `src/render/waterdress.js` | 1661 | med | very low | S | Pure module scope, 7 pin tests, one importer. **Seam 1 (bank profiles) done 2026-12-11: `waterdressbank.js` (337); 1348 lines now (2026-12-17).** |
| 2 | `src/world/plants.js` | 1896 | med | very low | S | 7 importers (grep, 2026-12-17; the table said one), no pins, flat list of independent exports. **Not started: 1867 lines now.** |
| 3 | `src/world/gorge.js` | 1957 | high | low | M | Already half-split (gorgebeauty, gorgeshape); clear sections. 49 tests touch it. **Seam 1 (caves) done 2026-12-11: `gorgecaves.js` (288); 1699 lines now.** |
| 4 | `src/world/houseparts.js` | 2541 | high | low | M | 3 pin tests, 4 importers; sections are labelled in the file. **Seam 2 (atlas) done: `houseatlas.js`; Seam 1 (furniture) done 2026-12-11; 1214 lines now (2026-12-17).** |
| 5 | `src/world/roofs.js` | 3236 | high | low-med | M | Zero static importers (lazy area); `drawX(...)` functions are already independent. **Kit (`roofskit.js`, 277) and street (`roofsstreet.js`, 660) done 2026-12-11; 2325 lines now.** |
| 6 | `src/world/market.js` | 1858 | med | low-med | M | `drawX` helpers take a context object already. Landing is at 73.6 of 80 kB (2026-12-17). **Not done on `main`: the stall move is open PR #1322 (`filesplit-market-stalls`); 1851 lines now.** |
| 7 | `src/world/camp.js` | 1888 | med | low-med | M | Geometry builders at module scope; the layout already moved to camplayout.js. **Seam 1 (high rock) done 2026-12-11: `camprock.js` (523); bedding hook moved out 2026-12-17 (`campbedding.js`, 112); 1364 lines now.** |
| 8 | `src/world/builder.js` | 4942 | very high | med | L | Biggest file, but 102 importers: keep it as a barrel. Pure helpers move cleanly. **Part 1 done (horizon band and edges, `horizon*.js`); barge done 2026-12-11 (`builderbarge.js`, 210); 2950 lines now.** |
| 9 | `src/cat/animator.js` | 1500 | low | med | S | **Done: 965 lines now (2026-12-17).** |
| 10 | `src/style.css` | 3116 | med | med | M | Selector order matters in CSS; about 36 test files read it as text (42 mention it). Not started: 3072 lines now. |
| 11 | `src/cat/model.js` | 2621 | med | high | L | `buildCat` is one 1,200 line function; 87 tests, 90 importers. **Done: 858 lines now (2026-12-17).** |
| 12 | `src/progression.js` | 3366 | high | high | L | Sanitizers split cleanly, but 293 tests and the save format. **Done 2026-12-06: 202 lines now (2026-12-17).** |
| 13 | `src/game/interactions.js` | 2122 | med | high | L | One closure of 35 functions over shared state. **Done: 208 lines now (2026-12-17).** |
| 14 | `src/ui/homebase.js` | 2952 | med | high | L | One 2,800 line closure; DOM and `let` state everywhere. **Done 2026-12-09: 242 lines now (2026-12-17).** |
| 15 | `src/main.js` | 1815 | low | high | L | `init()` is the whole app wiring. Already shrunk by earlier lifts (walk.js came out of it). **Done: 440 lines now (2026-12-17).** |
| 16 | `src/game/walk.js` | 3391 | very high | very high | L | `startWalk` alone is about 2,165 lines in one function; 75 tests, 38 read it as text. **Done: 1040 lines now, `startWalk` 346 (2026-12-17).** |

Rank is "do first when you are already in the file". The very large, very risky ones (walk.js, homebase.js, main.js) are last on risk but are also the files people are most likely to be in; for those, the cheapest seams below are the pure-function ones, which is the only kind to take without a long-lived branch.

### 1. src/render/waterdress.js (1661; 1348 on 2026-12-17)

**Seam 1 is done (2026-12-11, 266415f05):** `waterdressbank.js` (337 lines). Seams 2 and 3 are still to do; current starts are `bendOntoFillet` 690, `fillGround` 797 (fill) and `riffles` 922, `pondPlants` 1036 (riffles).

Layout: constants and tuning tables (1 to 345), noise and bank-profile helpers (348 to 620), band and stone geometry (623 to 830), run builders `genericRuns`/`seaRuns` (822 to 925), apron/bite/fillet geometry (925 to 1235), riffles and pond plants (1235 on), then the exported builder that assembles them.

Seams:
1. `waterdressbank.js`: `phases`, `smoothNoise`, `bankWobble`, `bankBite`, `isStream`, `biteKind`, `bankWidth`, `chains`, `sampleChain`, `clipRuns`, `bankProfile`, `lightBankProfile`, `seaLip`, `seaProfile`, `riffleProfile`, `smooth01` (about 270 lines, all pure). `waterdress.js` keeps the exports `bankWobble`/`bankBite` by re-export.
2. `waterdressfill.js`: `fillGround`, `groundSampler`, `sampleGround`, `pushUp`, `fillGeometry`, `inFilletFill`, `bendOntoFillet`, `biteChain`, `biteAtAngle` (about 400 lines; they share the fillet tables, so move `BANK_FILLETS` and `BITE_*` with them).
3. `waterdressriffles.js`: `riffles`, `triSink`, `pondPlants`, `stoneSpots`, `stonesGeometry` (about 300 lines).

Stays: the `DRESSED_AREAS` list, `bandGeometry`/`bandMaterial`, `apronMesh`, the run builders and the top-level assembly (about 600 lines).

Risks: seven tests mention it; check `test/*water*` and `riverdress`/`moordress` pins. The module is pure geometry, so no closure state. The module is in the start-up or area chunks that draw water; recheck the area headroom. Effort: S.

### 2. src/world/plants.js (1896; 1867 on 2026-12-17)

**Not started.** Current starts: `canopyGeometry` 215 (`CANOPY_KINDS` 76), beds `reedBed` 922 to `gorseBed` 1438 (ends about 1541), `PINE_TRUNK` 1584 to `pineStand` 1779 (ends about 1823).

One importer and no text pins; every export is an independent builder.

Seams:
1. `plantbeds.js`: `reedBed`, `fernBed`, `brambleBed`, `heatherBed`, `gorseBed`, `HEATHER_BASE` (lines 951 to 1570, about 620 lines; the "bed" builders take `(spots, seed)`).
2. `pines.js` already exists as another file, so call it `pinetrees.js`: `PINE_TRUNK`, `PINE_CONES`, `PINE_OCCLUDER`, `pine`, `pineStand` (1613 to 1853, about 240 lines; check `src/world/pines.js`, 1128 lines, which may be the better home).
3. `canopy.js`: `CANOPY_KINDS`, `canopyKind`, `softenFoliageNormals`, `canopyGeometry` (74 to 348, about 270 lines), which `tree`, `bush` and `willow` all call.

Stays: `tree`, `bush`, `flowerPatch`, `willow`, `lilyPads`, `toadstools` (about 900 lines, still big; a fourth seam is `tree` itself at 349 to 862, 500 lines, if more is needed).

Risks: `softenFoliageNormals` and `canopyGeometry` are shared by tree, bush and willow, so the canopy module must not import back from plants.js. Triangle budgets (`budget.test.js`) run `tree()`; moving the functions does not change counts. Effort: S.

### 3. src/world/gorge.js (1957; 1699 on 2026-12-17)

**Seam 1 (caves) is done (2026-12-11, f46cdd486):** `gorgecaves.js` (288 lines). Seams 2 to 4 remain. Current starts: terrain `roundTor` 356 to `meadowMesh` 750 (ends about 870); mouths `nearestRock` 872 to `trimHiddenGround` 1215 (ends about 1278); paint `ROCK_KNEE` 1280 to `paintGorgeDay` 1459 (ends about 1505); `build` 1507. `src/world/areas.js:119` lists only the entry file `src/world/gorge.js`, and `gorgecaves.js` is not in it, so the file list there is entry modules only and a new module needs no entry.

Sections: constants and the look tables (30 to 340), tors/trees/scree/meadow geometry (341 to 845), caves (844 to 1130), mouth arches and rock faces (1128 to 1365), floor wash and rock painting (1365 to 1760), then `build(scene, ...)`.

Seams:
1. `gorgecaves.js`: `CAVE_COLORS`, `chamberWalls`, `wallPoint`, `caveFinds`, `caveClear`, `caveRoomFor`, `caveTunnelFor`, `crystalBases`, `caveCrystalSpots`, `glitterFleckSpots`, `caveInterior`, `mouthArch`, `campSpots`, `campDenLining` (844 to 1127, about 290 lines).
2. `gorgemouths.js`: `nearestRock`, `shellOf`, `mouthTintsFor`, `mouthArchesFor`, `computeMouth*`, `appendArches`, `GORGE_ROCK_MOUTHS`, `trimHiddenGround` (1128 to 1535, about 410 lines).
3. `gorgepaint.js`: `GORGE_DAY_PAINT`, `gorgeDay*Mul`, `campShade`, `paintMesh`, `paintGorgeDay`, `ROCK_KNEE`, `STONE_WARM`, `warmStones`, `gorgeRockTint` (1537 to 1763, about 230 lines).
4. `gorgeterrain.js`: `roundTor`, `torColours`, `gorgeTors`, `gorgeTrees`, `gorgeScree`, `gorgeMeadow`, `meadowNoise`, `topColor`, `bankGreen`, `meadowMesh` (341 to 842, about 500 lines).

Stays: the constants, `build`, and re-exports of all former exports (the tests import many of them by name, 46 test files; `test/gorge.test.js` also reads file text at line 324 and `readSource('src/game/walk.js')` at 985, which this does not affect).

Risks: `test/gorge.test.js` is in `test:pins` and in the budget tests; `gorge` is a lazy area chunk (`src/world/areas.js` lists `src/world/gorge.js` as the area's file set (line 98): **check whether a new gorge module must be added to that list** so the per-area byte count in the build includes it). Effort: M.

### 4. src/world/houseparts.js (2541; 2149 on 2026-12-10)

**Seam 2 (the atlas) is done:** `houseatlas.js`. **Seam 1 (the furniture) is done (2026-12-11):** `housepiece.js` (the swatches and `Piece`), `housefurniture.js` (the builders) and `housefindparts.js` (the swinging leaves and the finds' moving parts); they import the kit from `houseparts.js`, which imports none of them (a re-export would be an import cycle), so importers name the new files. `houseparts.js` is 1214 lines. Seam 3 still to do.

Header comment labels the pieces. Layout: the atlas painter (46 to 480), the parts kit and wall sections (484 to 1220), panes, floors, stairs, skirts (1218 to 1400), lamps and the cellar lid (1402 to 1520), then about 800 lines of furniture (1520 to 2300), then the secret bookcase and finds' moving parts (2322 on).

Seams:
1. `housefurniture.js`: `swUV`, `swBox`, `furnitureGeometry`, `furnitureMesh` and every per-piece builder in 1520 to 2300 (about 780 lines, a table of builders keyed by furniture kind).
2. `houseatlas.js`: `createHouseAtlas`, `atlasRgb`, `houseMaterial`, `cellUV`, the per-cell painters and `mul`/`grain`/`wave` helpers (46 to 483, about 440 lines, pure pixel code).
3. `housewalls.js`: `wallFrame`, `wallSpan`, `D`, `houseSconceSpots`, `wallDressing`, `windowDressing`, `frontDoor`, `sectionMesh` (615 to 1217, about 600 lines).

Stays: the kit (`partsKit`, `kitFace`, `kitBox`, `kitMesh`), panes/floors/stairs/lamps, secret bookcase.

Risks: only 3 test files mention it, so cheap. The kit functions are shared by the other three, so they must stay in the base and the new modules import from it (no cycle if `houseparts.js` re-exports the new modules **after** the kit is defined; use `export *` at the bottom, or move the kit into `housekit.js` first). It sits in the house landing (52.2 of 110 kB, `housebudget.test.js`). Effort: M.

### 5. src/world/roofs.js (3236; 2325 on 2026-12-17)

**Partly done 2026-12-11:** seam 2 below is `roofsstreet.js` (660 lines), and the geometry and bucket kit both files build from is `roofskit.js` (the `makeKit` prerequisite for the later seams). `roofs.js` is 2325 lines. The line numbers below are from before the move.

Top-level `drawX(K, group, M, ...)` functions, each building one part of the roofs place, called from `build()` (537 to 660). Already split into roofsair, roofsbeauty, roofsbirds, roofsfinds, roofsflock, roofsmoments, roofsparts, roofsplan, roofssky, roofssound.

Seams:
1. `roofstower.js`: `climbedFace`, `drawTower`, `clockTower` (2285 to 2505, about 320 lines with the parapet/rail helpers it uses).
2. `roofsstreet.js`: `drawStreet`, `roadMarks`, `drawBus`, `drawTown`, `drawLampHalos`, `drawSkyGlow` (2592 to 3236, about 640 lines; the far town and sky glow are the biggest single blocks).
3. `roofsterrace.js`: `drawTerrace`, `stackQuarters`, `aerial`, `dish`, `drawSleepers` and the cat geometry helpers (1244 to 1710, about 470 lines).
4. `roofsalley.js`: `drawGround`, `drawAlley`, `drawBinBags`, `drawClutter`, `drawYards`, washing, weeds (825 to 1243, about 420 lines).

Stays: the shared prims (`box`, `post`, `beam`, `rod`, `wire`, `faceX/Z`, `extrudeX`, `prep`, `makeKit`, `own`; 203 to 470) which every `drawX` uses. Move them first into `roofskit.js` (about 300 lines) and have all four new modules import from it. This is the one prerequisite and it is the seam that makes the others cheap.

Risks: 20 test files mention roofs.js, including `budget.test.js` and `coopbudget.test.js`; roofs is a lazy area chunk with a 100 kB ceiling (57.9 now) and an entry in areas.js per-area file set in areas.js (the same "check the file list" rule as gorge). Effort: M.

### 6. src/world/market.js (1858; 1851 on 2026-12-17)

**Not done on `main`.** Seam 1 (`marketstalls.js`) exists only on the open pull request #1322 (branch `filesplit-market-stalls`, commit eaa09a479); `src/world/marketstalls.js` is not in the tree. Current starts on `main`: `awningGeom` 671, `drawStall` 706, `basketAt` 1102, `drawClutter` 1126, `drawCafe` 1299, `drawBunting` 1441, `drawGroundDecor` 1517, `drawShopFront` 1581, `house` 1711. Its landing is 73.6 of 80 kB.

`build()` (397 to 592), then `drawX` helpers that take a context object (`{ PARTS, M, paint, barrel, wheel, disc, quad, ... }`): `drawGround`, `drawFountain`, `drawStall` (709 to 1105, about 400 lines, the biggest), `drawClutter`, `drawCafe`, `drawBunting`, `drawGroundDecor`, `drawShopFront`, `house`.

Seams:
1. `marketstalls.js`: `awningGeom`, `stallRoof`, `cartWheel`, `drawStall`, `basketAt` (674 to 1128, about 450 lines).
2. `marketdress.js`: `drawClutter`, `clutterAnchor`, `drawBunting`, `scallopedValance`, `crossedString`, `drawGroundDecor`, `flatRing` (1129 to 1587, minus the café; about 380 lines).
3. `marketfront.js`: `drawCafe`, `drawShopFront`, `gradientOf`, `wallBox`, `house` (1302 to 1407 and 1588 on, about 500 lines).
4. The constants block (24 to 230: sky, horizon, anchors) to `marketlook.js` only if the tests that import them by name can be repointed (17 tests mention market.js).

Stays: `build`, `makeKit`, `prep`, `mat4`, valances, exports for `LANTERN_*`/`setMarketDusk`.

Risks: the context object is the seam, so the signatures are already right. `market.js` (landing, 69.1 of 110 kB; marketstages.js moved the life side to a lazy stage). Same areas.js file-list check. `budget.test.js` and `coopbudget.test.js` mention it. Note `src/foundwear/spots/market.js` is a different file. Effort: M.

### 7. src/world/camp.js (1888; 1364 on 2026-12-17)

**Seam 1 (high rock) is done (2026-12-11, 7b0093249):** `camprock.js` (523 lines); the nest bedding hook went to `campbedding.js` on 2026-12-17 (362520170). Seams 2 and 3 remain: `caneTris` 646 to `ringMesh` 873 and on (ring), `NEST` 396 and `nestsMesh` 1107 (nests); `addLedgeCamp` 1261, `addCamp` 1325. The file is now under 1,500 lines.

Constants and `campDressing` (30 to 290), looks (289 to 420), `denGeometry` (488 to 650), the high rock (653 to 1090), cane/ring/clump (1092 to 1630), nests (1632 to 1785), `addLedgeCamp`/`addCamp` (1785 on). Already has camplayout.js.

Seams:
1. `camprock.js`: `HIGHROCK*`, `HIGH_STONE*`, `vnoise`, `faceted`, `highrockGeometry`, `rockStones` (653 to 1090, about 440 lines).
2. `campring.js`: `caneTris`, `RING_*`, `clampToClump`, `facing`, `ringMesh`, `adopt` (1092 to 1631, about 540 lines).
3. `campnests.js`: `NEST*`, `nestsMesh` (417 and 1632 to 1785, about 190 lines).

Stays: `campDressing`, looks, `denGeometry`, `addCamp`, `addLedgeCamp`.

Risks: the `*_TRIS` constants are budget numbers read by tests (17 mention camp.js, `ledge`/`camp` budget tests): keep the constant next to its geometry and re-export. `bake` and `hash01` helpers are shared by the three; put them in `campbake.js` or the first new module. Effort: M.

### 8. src/world/builder.js (4942; 2950 on 2026-12-17)

**Barge done 2026-12-11 (ad95ae0c5):** `builderbarge.js` (210); `builder.js` keeps `export const barge = makeBarge(...)` at 2321. The bridges and stepping stones (`bridgeDeck` 2325 to the end, about 625 lines) are the rest of seam 1. Current starts for the other seams: props `fenceRun` 1477 to `platform` 1957; structures `warehouse` 1992 to `barrel` 2305.

**Part 1 done 2026-12-10 (df04bd009):** seam 2 below (edges and `horizonBand`) now lives in `horizonband.js`, `horizonedge.js`, `horizonshapes.js`, `horizonskyline.js` and `horizonmath.js`. It did not need `buildercore.js`. The line numbers below are from 2026-11-29; today `fenceRun` is at 1477, `warehouse` 1992, `dockCrane` 2241, `barge` 2460, `bridgeDeck` 2519, `steppingStones` 2968. Seams 1, 3 and 4 are still to do.

The grab-bag everyone imports (102 importers, 78 test mentions). Sections in order: materials and `chamferedBoxGeometry` (36 to 340), surfaces (340 to 390), sky/ground/path (391 to 665), the street house (666 to 1088), organic tint and blobs (1089 to 1270), macro variation (1271 to 1484), skyline helpers (1485 to 1888), edge dressing and `horizonBand` (1889 to 3250, about 1,360 lines), street props (3253 to 3760: fence, mailbox, car, bench, lampPost, puddle, billboard, sidewalk, bike), walkable structures (3763 to 4120), barge (4124 to 4317), bridges and stepping stones (4318 to 4942).

Seams (each is a pure move; `builder.js` keeps `export * from` each):
1. `builderbridges.js`: `bridgeDeck`, `plankBridge`, `plankEdgeUVs`, `logBridge`, `logSections`, `logTrunkGeometry`, `steppingStones`, `colourStone` plus `barge` and its `barge*` helpers (4124 to 4942, about 820 lines). Cohesive, only depends on `roundedBox`/`mat`.
2. `builderedges.js`: `edgeSpots`, `edgeSpotsRect`, `buildEdge`, `edgeMesh`, `horizonBand` and the facet/shape helpers (1889 to 3250, about 1,360 lines; may need two modules, shapes and build). The biggest single block.
3. `builderprops.js`: `fenceRun`, `mailbox`, `car*`, `bench`, `lampPost`, `puddle`, `rock`, `billboard`, `sidewalk`, `leafLitter`, `bike`, `platform` (3253 to 3762, about 510 lines).
4. `builderstructures.js`: `warehouse`, `roofTank`, `shippingContainer`, `marketStall`, `fireEscape`, `dockCrane`, `bollard`, `barrel` (3763 to 4122, about 360 lines).

Stays: materials, surfaces, sky/ground/path, `house`, tints and macro variation (about 1,900 lines; a second round can take `house`, `pieceKit` and the skyline helpers).

Risks: the highest import cycle risk in the repo. Every new module needs `roundedBox`, `mat`, `hash01`, `clamp01` from builder.js, and builder.js re-exports the new module: that is a cycle. Fix once: first move the shared base (`mat`, `roundedBox`, `chamferFor`, `hash01`, `clamp01`, `smoothstep`, `organicTint`) into `buildercore.js` and re-export it, then the four seams become trivial. Builder is in start-up (many places draw with it), so the 720 kB ceiling applies (40.6 spare): new modules add a little. 78 test files mention builder.js; `budget.test.js` counts the output of these builders, and the pure move does not change counts. Effort: L (the core extraction is the work; the four moves are then S each).

### 9. src/cat/animator.js (1500)

**Done (965 lines on 2026-12-10).** The section below is the original plan.

Exactly 1,500, so on the line. Sections: neck fit (106, 693 to 860), blink and lids (300 to 343), clothes and wings (344 to 464), tail/body carry (464 to 605), chest sink (555 to 692), gaits and stalk (900 to 976), then `pose` and `animateCat`.

Seams: 1. `animatorneck.js`: `fitNeck`, `fitNeckSkin`, `tieCape`, `refitNeck`, `neckMove`, `applyPoseFit`, `NECK_FIT` (about 250 lines). 2. `animatorbody.js`: `keepChestUnderHead`, `dropChest`, `sinkChest`, `carryBody`, `floatBalloons`, `rideTail` (about 250 lines). 3. `animatorwear.js`: `wearClothes`, `layCloth`, `slideHood`, `flutterWings`, `WING_FLUTTER` (about 150 lines).

Risks: 58 importers and 48 test mentions; `animateCat` runs every frame, so do not add a function-call layer inside the hot loop (moves are fine, per-frame indirection is not). Value is low until the file grows. Effort: S. Leave it.

### 10. src/style.css (3116; 3072 on 2026-12-17)

**Not started.** Section starts today: guided walk 161, touch controls 431, skills 684, small-viewport 1049, skill-unlock card 1211, colony 1258 to 1451, home screen 1451, portrait 1958, sheets 2038, den shop 2229, cat builder 2467 to 2831, phone cleanup 2831, sideways phones 2895. About 36 test files read `src/style.css` as text.

One stylesheet, linked from `index.html` (`/src/style.css`). The comment headings give the sections: guided-walk bubble (164), touch controls (435), skills tab (688), small-viewport pass (1053), skill-unlock card (1230), colony and trading (1278 to 1470), home screen (1471 to 1970, the biggest at about 500 lines), phone/iPad portrait (1971), sheets (2051), den shop (2249), cat builder (2496 to 2860, about 360 lines), phone cleanup and badges (2860), sideways phones and small windows (2924 to 3116).

Seams:
1. `style-catbuilder.css` (2496 to 2859, about 360 lines).
2. `style-den.css` (2249 to 2495, about 250 lines) and colony (1278 to 1470).
3. `style-responsive.css`: the media-query passes at 1053, 1971, 2924 (about 500 lines in total). These must stay **after** the rules they override.

Stays: base, home screen, walk HUD.

Risks: **order is the whole risk in CSS.** The media-query sections override earlier rules; keep the order by listing the new files with `@import` in the original order, or add several `<link>`s in `index.html` in the same order. `@import` in a Vite build is inlined, so there is no runtime cost; check with the build output. 23 test files read `src/style.css` as text (catbuilder, clanpicker, crossing, dressingroom, ...) and assert a rule is present: those will fail on a moved rule until pointed at the new file, a mechanical edit. The ratchet counts `.css` files, so each new file also has the 800-line cap. Effort: M.

### 11. src/cat/model.js (2621)

**Done (858 lines on 2026-12-10).** `buildCat` is at line 700; markings and wear live in `catmarks.js`, `catwear.js`, `catwearbits.js`. The section below is the original plan.

`buildCat` runs 1341 to 2539, about 1,200 lines in one function, preceded by module-scope helpers (190 to 1340: back view, markings, prize heads/necks, underside, coat colour, face genetics, nose, muzzle) and followed by fight measurements (2540 on).

Seams:
1. `modelmarkings.js`: the MARKINGS section (312 to 1055, about 740 lines: `addPatch`, `dirOn`, `crownStripe`, patch tables).
2. `modelprize.js`: `kitBow`, `addSuit`, `addPrizeHead`, `addPrizeNeck`, `ringTheNeck` (536 to 1055, about 520 lines).
3. `modelcoat.js`: `undersideGeometry`, `coatColor`, `noseHex`, `faceHex`, `paintPointMask`, `POINT_MASK`, `NOSE`, `MOUTH`, `CAT_MUZZLE` (1056 to 1340, about 285 lines).
4. `modelmeasure.js`: `catBackY`, `catPivot`, `catDims`, `localBox` (2539 to 2621, about 80 lines).

Stays: `buildCat` and `STYLE`. Splitting `buildCat` itself (e.g. the 1660 "rotation each frame" block, the 1818 "breed markings" block and the 2340 "leg length" block are labelled steps) is the high-value, high-risk cut and should be its own reviewed change.

Risks: 90 importers, 87 test mentions, `coopbudget.test.js`. `buildCat` output is hashed or compared by silhouette/snapshot tests; the moves must not change the order in which random streams or geometry are consumed. Effort: L.

### 12. src/progression.js (3366)

**Done 2026-12-06 (822580031), 200 lines now:** `progsanitize.js` (682), `progcatalogue.js` (514), `progbackups.js` and method groups (`progcats`, `progcolony`, `progfights`, `proggifts`, `progshop`, ...). The section below is the original plan.

Layout: constants and the catalogue (1 to 600: `SAVE_KEY`, `JOURNAL_TYPES`, `RANKS`, `CATALOG`, `STARTER_ACCESSORIES`), sanitizers (600 to 1370), `sanitizeState` (1373 to 1536), migration (1536 to 1570), backups (1572 to 1690), then `createProgression` (1694 to 3366, about 1,670 lines).

Seams:
1. `sanitize.js`: every `sanitizeX` plus `asFiniteNonNeg`, `defaultState`, `emptyTutorial`, `sanitizeSave`, `sanitizeState`, `migrateV3ToV4`, `retireCats` (600 to 1570, about 970 lines). Cleanest block: pure functions of `parsed`.
2. `savebackup.js`: `BACKUP_KEYS`, `readBackup`, `writeBackup`, `removeBackup`, `backUpUnreadable`, `readRaw`, `loadState` (1572 to 1693, about 120 lines; they take a `storage` argument).
3. `catalog.js`: `CATALOG`, `BASE_ACCESSORIES`, `RANKS`, `accessoriesWithFound`, `isPrizeAccessory`, `isTradeableAccessory` (about 400 lines of data).

Stays: `createProgression` (still 1,670 lines; its methods are the next cut, one group per feature, but they share the `state` object).

Risks: 293 test files mention it (213 importers): a re-export barrel is mandatory. The save format is the product's most important contract, and `sanitizeState` has many tests; move it with no edits and run the whole suite, including the save round-trip tests. Do not change key order in `defaultState`: JSON key order can reach the save backup. Effort: L, mostly the test sweep.

### 13. src/game/interactions.js (2122)

**Done (200 lines on 2026-12-10):** `interactcarry.js`, `interactactions.js`, `interacthandle.js`, `interactmarks.js`, `interactprompts.js`, `interactsenses.js`. The section below is the original plan.

`createInteractions` is one closure (150 to 2110) with 35 inner functions: input actions (`doMeow`, `doPounceOrClimb`, `handleTouchAction`, 197 to 495), senses and scuffles (496 to 765), `updateInteractions` (766 to ~1370), stray greeting and feeding (1373 to 1660), carrying (1658 to 1750), the rest to the `return` at 2110.

Seams:
1. `interactionscarry.js`: `pickUpYarn`, `pickUpCarryable`, `putDownCarried`, `tickCarryRain` (1658 to 1790, about 130 lines), factory `createCarry(ctx)`.
2. `interactionsstray.js`: `greetsFor`, `clanPay`, `awardStrayGreet`, `livesElsewhere`, `feedStray` (1373 to 1657, about 290 lines).
3. `interactionssenses.js`: `nearestUncollected`, `openScenicNear`, `maybeScuffle`, `markableToScratch`, `markStamp`, `restInReach`, `updateSenses` (482 to 770, about 290 lines).

Stays: the closure shell, `doMeow`/`doPounceOrClimb`, `updateInteractions`.

Risks: each seam is a factory taking `{ getState, award, toast, ... }`; the free variables must be listed by reading the code. 4 tests read it as text (`clanmates`, `groundsystems`, `interactions`, `reeffloat`) and the `docs/pin-tests.md` class C says these wiring pins are intended to stay, so repoint rather than delete. Effort: L.

### 14. src/ui/homebase.js (2952)

**Done 2026-12-09 (1c48292e7), 240 lines now:** ten parts `src/ui/home*.js`, `homebasestate.js` and `homebaseclick.js`. The section below is the original plan.

`createHomeBase` (167 to 2867) is a closure of about 200 functions grouped by comment banners: birthday and party (220 to 345), the walk-together and name boxes (346 to 500), role (505), sync and online delete (555 to 670), controls and settings (670 to 955), pairing and trade (955 to 1047), news and notices (1047 to 1163), nearby (1163 to 1302), the clan moment (1302 to 1390), visit milestones (1391 to 1530), map and den (1533 to 1720), the menu sheet (1722), change-place sheet (1788 on).

Seams:
1. `homebasenews.js`: `closeNews`, `showNews`, `closeNotice`, `showNotice` (1047 to 1162, about 115 lines) and the nearby card (1163 to 1301, about 140 lines): both are DOM views over a few elements.
2. `homebaseclan.js`: the clan moment (1302 to 1390) plus visit milestones (1391 to 1532): about 230 lines.
3. `homebasesync.js`: `renderSync`, `onlineDelete*`, `renderBackups`, pairing and trade (555 to 670 and 955 to 1046: about 220 lines).

Risks: DOM refs and `let` state are shared across banners; each seam is a `createX({ el, progression, ... })` factory. 8 text-pin tests (`backstack`, `couchsettings`, `foundjournal`, `freshcat.words`...), class C. Back/Esc handling (`setSheet`, `backTo`) is shared, so leave the sheet router. Effort: L.

### 15. src/main.js (1815)

**Done; 425 lines on 2026-12-10** (`init` and `walkFrame` split under 300 lines, 7e3971571, 2026-12-09). The section below is the original plan plus the 2026-12-05 note.

`init()` (167 to the end) is the whole app wiring. Most big subsystems already live in `src/game/*.js` (walk, avatar, rooms, nearby, photo, crossing, tips, guidewalk, netevents). What remains is mostly settings, audio/haptics setup (259 to 330), controls (321 to 385), the lazy TV/coop/crash-log wiring (407 to 450), `walkFrame` (1367 on), the back-stack handlers (`homeDenBack`, `walkBack`, `padBack`, 1044 to 1082), and the per-frame loop (1272 to 1367).

Seams:
1. `mainloop.js`: `stopLoop`, `onFrameError`, `reloadAfterContextLoss`, `walkFrame` (1272 to the end, about 540 lines).
2. `mainback.js`: `homeDenBack`, `walkBack`, `padBack`, `resumeWalk` (967 to 1100, about 130 lines).
3. `maindevices.js`: haptics, camera zoom, game controller and the settings push `applySettings` (259 to 406, about 150 lines).

**Done 2026-12-05 (review F):** `init()` went from 1,461 to about 570 lines and `main.js` from 1,617 to about 750. Lifted into `src/boot/`: `walkframe.js` (the frame, kept intact; its `session` mirrors the store), `frameloop.js` (frame guard, stop, context-loss reload, the animation loop), `overlayclicks.js`, `backwiring.js` (Back, Escape, the pad's B), `colonynews.js`, `devicelogs.js` (crash log, perf log), `pagelife.js` (visibility, wheel, mouse), `tvwiring.js`, `rendersetup.js` and `wiring.js` (cat voice, resize, haptic bus lines). Still inside `init()`: settings and audio, the controls (touch, pad), the couch/split loaders (`loadCouch`, `loadSplit`, kept because their `let` bindings are read and set in several places) and the factory wiring.

Risks: `init()` holds the `session` binding that the loop, key handlers and the discovery bus read (`game/walk.js` header explains this). 40 tests mention it, 24 read the text. `main.js` is the entry chunk; the start-up ceiling applies. Prefer to leave it: it is under 2,000, has no importers, and the earlier lifts already took the heavy parts. Effort: L.

### 16. src/game/walk.js (3391)

**Done; 1053 lines on 2026-12-10**, `createWalkLifecycle` 945 and `startWalk` 346 (`scripts/fnlength-baseline.json`). Seams 1 to 3 exist as `walkcards.js`, `walkend.js` and `walkfight.js`, with many more `walk*.js` modules. The section below is the original plan.

Top-level pure helpers (168 to 360: pause card, hint lines, `takeStartLines`, `bankedLines`), then `createWalkLifecycle` (362 to 3390) whose body is `celebrateNewSkills`, `spawnGhosts`, `beginWalkFromHomebase`, `beginDenWalk`, `startWalkWhenReady`, then **`startWalk` (739 to 2904, about 2,165 lines in one function)**, then `takeCrossing`, `bankWalk`, `freeWalk`, `takeBirthdayPhoto`, `endWalk`, `arrivalLines`, `cannotStart`, `walkOn`. `startWalk`'s comment banners at 4-space indent show its stages: visit prize and guide (751 to 850), gates and zoom (914 to 1031), the far band and ground (1090 to 1167), strays and Snowville cats (1345 to 1430), the birthday gathering (1430 to 1632 and 1841 on), solid posts and rig (1632 to 1841), found outfits and fight record (2121 to 2214), the border patrol fight (2256 to 2448), chat and rest spots (2638 to 2764).

Seams, in the order of cost:
1. `walkcards.js`: the pure helpers, `resumeLabel`, `cardMode`, `pauseCardFor`, `pauseSoundOf`, `pauseCardHtml`, `hasStoryCard`, `takeStartLines`, `chatHintLine`, `bankedLines`, `hintHtml` (about 190 lines, no closure state; walk.js re-exports). This is the one safe cut. **Done 2026-12-01:** `game/walkcards.js` (138 lines) holds them, `walk.js` re-exports every name, and the sink allowlist entries moved with them.
2. `walkend.js`: `takeCrossing`, `bankWalk`, `freeWalk`, `takeBirthdayPhoto`, `endWalk`, `arrivalLines` (2904 to 3260, about 360 lines): factory taking the same dependencies as `createWalkLifecycle` plus `getSession`/`setSession`.
3. `walkfight.js`: the border patrol fight and fight-camera block inside `startWalk` (2256 to 2448, about 190 lines), as `setupPatrolFight(session, deps)`.
4. `walkbirthday.js`: the birthday gathering blocks (1430 to 1632 and 1841 to ~2000, about 350 lines).

Stays: `startWalk`'s spine, which constructs `session`. After 1 to 4 it is still about 1,800 lines; more cuts require the session shape to be typed first.

Risks: the file's own header: `main.js` owns `session`, and callbacks that outlive `startWalk` re-read it through `getSession()`. Anything moved out must keep using `getSession()` and not capture a local snapshot, or a callback landing after `endWalk` will see a dead session (this is the documented bug class). 75 test files mention walk.js; 38 read it as text, and `gorge.test.js` reads it at line 985. The wiring pins are class C. Budget tests (`budget.test.js`, `housebudget.test.js`) run `startWalk` through harnesses. Highest value and highest risk; only cut the pure helpers (1) outside a feature change that already owns the file. Effort: L.

## Order of attack, practically

1. The next change that touches a file here takes its easiest seam, per the tables above.
2. First moves that unlock others are small and pure. Done: `roofskit.js` (roofs.js, 2026-12-11), `walkcards.js` (walk.js), `progsanitize.js` (progression.js); `buildercore.js` turned out not to be needed for the horizon or barge splits.
   **Next three seams a builder can take (2026-12-17, line starts in today's files):**
   1. `builder.js` bridges: `bridgeDeck` at `src/world/builder.js:2325` to the end of the file (about 625 lines: `plankBridge` 2358, `logBridge` 2445, `steppingStones` 2774, `colourStone` 2810). Same shape as the barge, which needed only `litMaterial`; check these need `roundedBox`/`mat` and keep them re-exported to avoid a cycle.
   2. `plants.js` beds: `reedBed` at `src/world/plants.js:922` to the end of `gorseBed` (about 1541; about 620 lines, plus `HEATHER_BASE` 1313). No pin tests mention the file.
   3. `gorge.js` mouths: `nearestRock` at `src/world/gorge.js:872` to the end of `trimHiddenGround` (about 1278; about 400 lines). Then `gorgepaint` from `ROCK_KNEE` 1280.
   Waiting on a merge, not on a builder: the Market stall move (PR #1322).
3. After each split: `node scripts/filesize.mjs --write`, then `npm run build` and `npm run headroom` if the file is in a ceiling-tight chunk (moon A, start-up), `npm run test:pins`, `npm test`, `npm run lint`, `npm run typecheck` (a new file starts with its own error count, which must not exceed the baseline) and `npm run anycheck`.
