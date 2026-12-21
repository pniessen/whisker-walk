# Review: the open beauty-pass pull requests, 2026-12-18

Read only: no game code, test or baseline changed. Checked against `origin/main` at `c5495ea0d`.

**Two of the six pull requests are already merged**, so the brief's "open" list is shorter than it says: #1625 (River west reedbed),
#1619 (River shore foam overlap), #1641 (water sparkle) and #1620 (Woods foam test) are on `main`. Only #1637 (Neighborhood gardens,
branch `beauty-neighborhood-gardens`) and #1524 (Island meeting stones, `beauty-island-meeting-stones`) are open. The merged ones were
read on `main`, for what they did to the files. Because #1625 and #1619 are both merged there is no conflict left to predict (they
touched different parts of `test/river.contract.test.js` and merged cleanly).

## How it was checked

- `gh pr diff` for each; the two open branches were checked out detached, one at a time, in this worktree (the sandbox did not allow
  a second worktree with its own `node_modules`), and `main` for the merged ones.
- Numbers come from running the tests and small throwaway probe tests (deleted again; nothing of them is in this PR).
- `npm run filesize`, `npm run fnlength`, `npm run typecheck:nia` on #1637; `filesize` and `fnlength` on #1524; `npm run build` then
  `npm run headroom` on #1637 (it adds the most code: a new 169-line file).
- Not done: a picture of the water shader. A headless render of Pines plus Moor did not finish in four minutes under SwiftShader, so
  findings 11 to 13 come from reading `src/render/water.js` and three 0.187's shader source, and are marked unconfirmed.

## Findings

Severity: **high** the pass breaks the game or its test run; **medium** the pass does not do what it says, or is wrong in some
conditions; **low** cosmetic, a weak test, or a cost with no visible effect.

| # | PR | Where | What is wrong | What a player sees | Severity | Status |
|---|---|---|---|---|---|---|
| 1 | #1637 (open) | `src/world/neighborhoodbeauty.js:130-135`, `:155` | `roundedBox(0.03, 0.25, 0.03)` returns a **cached, shared** geometry (`builder.js:335-343`). The code translates it for every flower, pushes the same object into `geoms` many times, then `dispose()`s it. All stems merge at the final accumulated position. Probe: 2,376 of 5,841 merged vertices (the stems) sit at y above 1 m (one build: up to y 12, z 84; a second build in the same session: y 23, z 168). The cache survives area rebuilds, so the drift grows every time the area is entered. `plants.js:897` asks the cache for the same box. | The blooms (fresh spheres, correct) have no stems; a cloud of stems hangs in the sky past the street. | high | Reported |
| 2 | #1637 | `neighborhoodbeauty.js:158-162` with `neighborhood.js:368-377` | One merged mesh holding every house's flowers (x about -13 to 13, z about -30 to 30) is registered with `wind.add(mesh, { sizeHint: 0.08, amplitude: 0.08 })`. The mesh sits at the origin and wind rotates it about the origin, so a flower 30 m away swings by about 30 x 0.08 = 2.4 m (more with the rain gust, up to x1.7). Compare `builder.js` props, which register one small object each. | In wind, the whole street's flowers heave up and down by metres, sinking into the lawn and floating above it. Reduced motion is honoured (`wind.js:232` returns early), so only players with motion on see it. | high | Reported |
| 3 | #1637 | `test/budget.test.js` (6 neighborhood rows), `test/mergeprops.test.js` (6 rows) | 12 tests fail on the branch and pass on `main` (175 of 175): `Cannot read properties of null (reading 'getAttribute')` in `Box3.setFromObject`. A merged flower mesh with a **null geometry** is in the built scene, which is what `mergeGeometries` returns when the pieces' attributes or indexing do not match (the stems come from the shared, mutated box, finding 1). The PR ran only `test/neighborhood.test.js` (19 of 19 pass). | CI would be red, so the PR cannot merge. A mesh with no geometry in a real build is a crash risk in the renderer. | high | Reported |
| 4 | #1637 | `neighborhoodbeauty.js:41-60` (`addLawnColourPatches`) | The lawn is a `PlaneGeometry` laid flat by `mesh.rotation.x`, so its vertices are in **local** coordinates (local y runs along the street, local z is 0 to 0.1). The code reads them as world x, y (height), z: `y < 0.05` and `z` in `[hz+1, hz+5]`. Probe: no lawn vertex matches (the local z range is 0 to 0.10 and every lot has hz+1 above 5 or below -5). Even if it matched, `col.setXYZ` overwrites the lawn's mottle tint instead of multiplying it (`tintGround` multiplies). | Nothing. The "lawn colour" half of NBH-1 does nothing. | medium | Reported |
| 5 | #1637 | `neighborhoodbeauty.js:6-8`, `:70-110`; backlog line 157 | The header and backlog promise "LOW halves the clump counts", "0 new meshes" for the lawn, "+1,500 triangles". The code has no tier argument at all (`build` passes none; `neighborhood.js:372-374`), so LOW gets full counts. Triangles: the flowers alone are **4,752** (sphere 6x4 per bloom plus a chamfered box per stem), 3x the estimate. Whole Neighborhood scene: 47,866 triangles on the branch, under the 70,000 test ceiling but the budget test cannot say (finding 3). Also: `pathClearance` uses world `Math.abs(clumpX)` and `clumpZ - hz`, and `doorClearance` is always at least 1.5, so those two guards never reject anything; the clumps sit at `hz + 1.5..3.5` (the house's z side) while the mailbox and street are on the x side (`neighborhood.js:225-228`). | On a phone on LOW: the full flower count. The flowers may land beside the house rather than in its front garden (not checked from a picture). | medium | Reported |
| 6 | #1637 | `test/neighborhood.test.js:173-175` | The only test change is the wind count 34 to 35. Nothing tests that the flowers exist, are deterministic, stay out of the house, or that the lawn changed. The area has no `*.contract.test.js` (`ls test | grep neighbor`: `neighborhood.test.js`, `neighborhoodglow.test.js`, `jobsneighborhood.test.js`); `neighborhood.test.js` is the area's main file, so rows belong there, and the "rows not a new file" rule is met. The count change is also what hid findings 1, 2 and 4. | Nothing directly. | low | Reported |
| 7 | #1524 (open) | `src/world/island.js:371-395` (`bridgeLeaves`) | Three leaf triangles are drawn at y 0.045. The deck's plank top is `BRIDGE_PLANK.y + thick/2 = 0.12` (`lake.js:42`), so they sit **inside the planks**. They are also wound facing down (normal y -0.01 to -0.03 for all three) with a front-side material, have no normal attribute, and the `color` attribute is ignored (the material has no `vertexColors`). Probe on the branch. | No leaves on the bridge, from any angle. The "leaves caught in the deck" half of ISL-1 does not show. | high for the pass (nothing delivered), no risk to play | Reported |
| 8 | #1524 | `island.js:230-240`; `test/island.contract.test.js:53-70` | `ISLAND_BEAUTY.puddleEdge` is declared and tested but nothing draws it. `stoneFoot` and `stoneTop` hold the same list, and the stone test compares the list with itself. The bridge test allows `halfW + 1` (1.9 m, a deck is 1.8 m wide), and the puddle test only checks a copied point. None can fail. The meshes row only checks name, no-cast and under 1,500 triangles in total (passes). | Nothing. | low | Reported |
| 9 | #1524 | `island.js:322-352` (`STONE_BEAUTY`) | The wear term multiplies the grey by at most `1 + 0.15 x mask x 0.3` (up to +4.5 %, mask below 1); the damp term darkens by at most 20 %. The "pale worn top" is probably not visible; the damp foot is. Hash seeds `92`, `93`: new salts, existing stone shading untouched (only reached with `enhance` true). | Probably a faint dark foot and no visible pale top. | low (look) | Reported |
| 10 | #1524 | `island.js:371-395` | Each leaf is its own `Mesh` in a `Group` and the function builds a new `Material`, so 3 meshes and 3 draws for 3 triangles; the comment calls it "merged". Island total after the PR: 20 meshes. | One draw call each: negligible. | low | Reported |
| 11 | #1641 (merged) | `src/render/water.js:618-627` | `customProgramCacheKey` stays `'whisker-water'` for **both** the sparkling and the plain water material, but the fragment shader text now differs. Three 0.187 compiles once per cache key (`WebGLPrograms` pushes the custom key, not the shader text). In Pines the lake (sparkle) shares a key with the lake-bay and the mires; in the Moor the three stream pieces with any plain water. Whichever material compiles first decides what all of them get. By reading, not run. | The twinkle shows or not by compile order, and may differ between walks. | medium (unconfirmed) | Reported |
| 12 | #1641 | `water.js:625` | The sparkle line reads `vUv`. In three 0.187, `vUv` is only declared under `USE_UV` or `USE_ANISOTROPY` (`uv_pars_fragment`); nothing in `src/renderers` defines `USE_UV`, and `water.js` sets no `defines`. The material has maps (`vMapUv`, `vNormalMapUv`), not `vUv`. If so the lake and the Moor stream fail to compile on HIGH. By reading, not run: the headless render timed out. | If confirmed: the Pines lake and the Moor stream would not draw on HIGH (a shader error in the console). The picture check will show it at once. | high if confirmed | Reported, needs one headless render |
| 13 | #1641 | `water.js:625`; PR body | The PR says "day only, fades with the sun" and "ripple crest from the normal map". The code adds to `directSpecular` unscaled, so it twinkles at dusk and night too. `normal.z > 0.7` is the **view-space** normal, so it depends on the camera pitch (a steeper look down twinkles more, a low chase view hardly at all), not on the ripple crest. Under reduced motion `uSparkleTime` stays 0, so the pattern is a fixed dotted ring at half brightness, not "frozen" blank. Low tier: off (`tier === 'high'`), good. No allocation per frame: the update line sets one number. | At night the lake still glints. In reduced motion a static pattern of light spots. | medium | Reported |
| 14 | #1625 (merged) | `src/world/river.js:414-418`; `test/river.contract.test.js:325-345` | "Thicker" is `REED_GRID` 1.15 to 1.12 and `REED_KEEP` 0.90 to 0.91 only, under a hard `REED_SPACING = 1.0`. Probe on `main` against the old constants: whole River 533 to 534 reeds; inside the reedbed 346 to 357 (+11, +3 %). The new test's floor (320) passed before too, so it cannot catch a regression to the old bed. The pass also moved every reed (the rng order changed), so `segdist.test.js`'s River digest, `riverwest.test.js` (+40 triangles), `striptiles.test.js` (+40) and `waterlooks.test.js` (River draws +20) were re-pinned by hand. The cap `MAX_REEDS` 560 is not reached (534). | A bed that looks the same, a little denser at best. | low | Reported |
| 15 | #1619 (merged) | `src/world/riverdress.js:545-575`; `test/river.contract.test.js:266-271` | The fix changes the **peat ribbon** (`groundPaint`), not the white foam: it drops ribbon points that lie inside another water. The new test only asserts the paint mesh has more than 100 vertices, true before the fix too, so it cannot fail on the bug. The pools and pond (`isRound`) are exempt. The PR lowered `scripts/any-baseline.json` (572 to 571, `riverdress.js`), which HQ asks PRs not to do (the merge queue does it). | The wet-edge ribbon no longer crosses open water where two waters overlap. | low | Reported |
| 16 | #1620 (merged) | `test/waterfoam.test.js:46-56` | Test only; the Woods fix is the shared `fdca53bdb` ("foam only along real shore"). The River gets the same code (`river.js` passes `waters` to its water, `:610`, `:748`), but `waterfoam.test.js` has no River case, so the River's overlap is not pinned. | Nothing. | low | Reported |
| 17 | docs | `docs/beauty-backlog.md:56`, `:90`, `:157`, `:320` | NBH-1's brief says "instanced, +1 mesh, LOW halves, 1,500 triangles" and the code does neither tier nor instancing. There is **no `ISL-1` row at all** (nothing in the backlog names the Island). The thicker reedbed and the foam overlap have no id (the test is titled `RIV-reedbed`). G-1 (rows 35 and 320) still says "open" and "no sparkle shader" though #1641 shipped the first slice. | Nothing. | low | Reported |

## Per-PR: ready for the owner's picture check?

- **#1637 Neighborhood gardens (open): no.** The branch fails 12 existing tests (finding 3), strands the stems in the sky (1), sways the
  whole street (2), and the lawn patches do nothing (4). The pictures would show floating blooms. Fix first.
- **#1524 Island meeting stones (open): no, only half.** The stones can be looked at (a dark foot, a faint top). The bridge leaves
  cannot be seen (7), so there is nothing to approve there; fix or drop them before asking.
- **#1625 River reedbed (merged): yes, but expect to see almost no change** (14).
- **#1619 River foam overlap (merged): yes.** The change is to the wet-edge ribbon at the bend and the transition (15).
- **#1641 water sparkle (merged): no, check the compile first** (11, 12): load the Pines lake and the Moor stream on HIGH with the
  browser console open. If the shader is fine, check at dusk (13).
- **#1620 Woods foam (merged): not a look change** (test only).

## Numbers asked for

- **Caps.** Neighborhood (`test/budget.test.js:483`): built 450 meshes / 380 casters / 70,000 triangles, merged 270 / 205. #1637 cannot be
  measured by that test (it throws, finding 3); its own flowers are +1 mesh and 4,752 triangles; the scene is 47,866 triangles. Island
  (`test/island.contract.test.js`: dressing meshes at most 1,500 triangles in total): passes with the leaves; `budget` Pines rows pass.
  River (`docs/river-worst-spot.md`: ceiling 222 meshes / 155 casters / 70,000 triangles; measured 212 / 148 / 69,825 on 2026-12-11, 175
  under): the worst spot is **x -35, z 0 by the reedbed**, so #1625's +40 triangles come out of that room (about 135 left if the 2026-12-11
  figure still holds; not re-measured). `river.contract`, `riverwest`, `riversouth`, `striptiles`, `waterfoam`: 173 of 173 pass on `main`.
- **Hot path.** No PR adds per-frame allocation. #1637 relies on `wind.update` (allocation-free by its own header); #1641's update line
  sets one number; #1524 and #1619 add build-time code only. (The bad part of #1637 is not allocation but the pivot, finding 2.)
- **Reduced motion.** #1637: wind early-returns, so honoured. #1641: honoured, but see 13. #1524, #1619, #1625: nothing animated.
- **Low tier.** #1637: **not implemented** despite the header (5). #1641: sparkle off on LOW. Others: no tier-dependent code.
- **#1625 vs #1619 vs the foam.** Both merged without a conflict. The thicker bed does not cover the ribbon: reeds that stand 0.4 to
  1.3 m from any water edge inside the bed are 8 both before and after. The grid keeps reeds 0.5 m back, the ribbon runs 0.4 to 1.0 m out,
  so a few reeds still touch it, as before. Woods foam (#1620): shares only the generic water code with the River; no file overlaps.
- **Baselines.** #1637: `filesize` ok (`neighborhood.js` 458 lines, not listed), `fnlength` ok (5 over 300, as on `main`), `typecheck:nia`
  8,828 = baseline, `tsc` 0 errors in the new file, `lint` clean. #1524: `filesize` ok (`island.js` 491), `fnlength` ok (2).
- **Start-up size.** #1637 (the largest add): `npm run build` then `npm run headroom`: 620.4 of 720 kB, no growth (the file loads with
  the Neighborhood chunk). The recorded 621.02 kB on `main` is the same within rounding.

## Checked, nothing found

- Per-frame allocation, in all six PRs (see above).
- The frozen flat-trace fixtures: no PR touches `test/fixtures/flat-trace.*.json`.
- `noages` and `htmlsink` scans: no player text, no HTML in any PR.
- #1524 and #1637 save format and Supabase: untouched.
- #1524 seeds: the new hash calls use fresh salts, so existing stone and boulder layouts do not move. The pass is deterministic
  (`test/island.contract.test.js` compares two builds).
- #1524 `filesize` and `fnlength`; #1637 `filesize`, `fnlength`, `typecheck:nia`.
- `riverReeds` stays under `MAX_REEDS` (534 of 560) and keeps the 2.3 m path and 3 m point clearances (the new test checks both).
- #1641 `tier === 'high'` gate; the type (`water.d.ts` gains `sparkle?: number`).
- #1625 and #1619 on `main`: the River test files pass (173 of 173).

## Suggested fix jobs

```
nbh1-fix-stems-and-wind | src/world/neighborhoodbeauty.js, src/world/neighborhood.js, test/neighborhood.test.js | stems are cloned (new BoxGeometry or geometry.clone()) and never share or dispose the roundedBox cache; the flowers are not registered with wind as one origin-pivoted mesh (one wind entry per house group with pivot at the house, or sway in the vertex shader, or none); test/budget.test.js and test/mergeprops.test.js pass again; a new row proves every merged vertex is within 4 m of a lot and below 1 m
nbh1-fix-lawn-and-low | src/world/neighborhoodbeauty.js, test/neighborhood.test.js | lawn patch reads world coordinates (apply lawn.matrix like tintGround does) and multiplies the existing colour; a row counts changed vertices (more than 0) per lot; a tier argument halves the clumps on LOW (the build call passes it) with a row; the clearance checks use house-local offsets and the clumps sit on the street side of each house; the header's claims match the code
isl1-fix-leaves | src/world/island.js, test/island.contract.test.js | leaves lie at or above y 0.125 (plank top 0.12), face up, carry normals, use the vertex colours or one colour, are merged into one mesh named islandBridgeLeaves; puddleEdge is drawn or removed; the row tests that the leaf is above the deck, not only near it; stoneTop and stoneFoot tests compare against MEETING_STONES
g1-sparkle-compile-check | src/render/water.js, test/water.test.js | a headless render of the Pines lake and the Moor stream on HIGH shows no shader error; vUv is replaced by vNormalMapUv (or a varying that exists); the sparkle and plain materials have different customProgramCacheKey values (for example 'whisker-water-sparkle'); a row pins the two keys apart
g1-sparkle-day-only | src/render/water.js, test/water.test.js | the twinkle is scaled by the same sun term as the glare cap, so it is off at dusk and night; the view-space normal test is replaced by a ripple-height threshold or removed; reduced motion gives no sparkle
river-reedbed-and-foam-rows | test/river.contract.test.js, test/waterfoam.test.js | the reedbed row fails against the 1.15/0.90 constants (for example count inside RIVER_REEDBED at least 355); the foam-overlap row fails without the fix (a ribbon point inside another water is a failure); a River case in waterfoam.test.js pins the white foam at the bend
backlog-ids-1218 | docs/beauty-backlog.md | an ISL-1 row (Island), a row for the thicker reedbed and the foam overlap, G-1 marked "first slice shipped (#1641)", and NBH-1's brief matches what ships
```
