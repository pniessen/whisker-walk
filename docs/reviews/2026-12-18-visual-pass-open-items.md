# Review: the Visual Pass plan's "Open items" (docs/VISUAL-PASS.md:636-685)

Checked at `f296804bd` (main, 2026-12-18). Read only: code and tests were read and grepped, nothing was run to measure, no picture
was taken. Line numbers for `docs/VISUAL-PASS.md` are before the status notes added in this PR. The file's own status block of
2026-12-17 (`docs/VISUAL-PASS.md:15-43`) already marks all three bullets closed; this review re-checks that against the code and
adds the short note to each bullet.

"Four things this plan got wrong" (`:525-538`) was read as context. It is history (sun elevation, sun intensity, the sky's one draw
call, Wave 3 not being a prerequisite for Wave 4) and has no open item in it. Its fourth point, "triangles were never the
constraint", is the one the Open items lean on.

## One row per bullet

| Bullet (line) | Verdict | Proof |
|---|---|---|
| Waves 3.1/3.2 deferred (:638) | **DONE for 3.1, MOOT for 3.2** | 3.1 was built, as a merge inside one top-level scene child, never across two: `src/render/mergeprops.js:3-4` (header), run from `src/game/walkbuild.js:133`. The three hazards the bullet names are all still honoured. **Contact-decal scan:** `src/render/contactshadows.js:170` (one footprint per top-level child), `:238` (`MAX_SPAN = 6.5`), `:578` (`userData.contactDecal`); `mergeprops.js:142` refuses to merge a decal. **Dusk window swap:** `src/render/dusk.js:83` swaps `userData.window` materials; `mergeprops.js:67-68` and `:142` keep windows unmerged; `src/render/rig.js:422` and `:468` treat them as small non-casters. **Wind registry:** `mergeprops.js:54` (the registry holds the top-level group; merging stays inside it). All three are pinned by `test/mergeprops.test.js:33-37` (the header lists the contact scan, the dusk swap and the wind registry) and `:73-76` (a real `createWind` with its `add` wrapped). 3.2 (instancing) was deliberately not built (`docs/VISUAL-PASS.md:36`); nothing in `src` instances static props for draw-call reasons, and the census shows draw calls are not the limit (below). |
| In-game measurement (:641) | **DONE for draw calls and triangles; fps is now answered by device readings; the "re-make the 3.1/3.2 call" is moot** | The 525-or-1050 doubt is settled: ~1050-class, the scene is drawn once per frame (`docs/VISUAL-PASS.md:657-659`, "Stream 4 step 1" at `:788-792`). That figure is the August/October one for the Neighborhood on high; it is not today's. Today's numbers: `docs/perf-census.md:9` (Docks, desktop, High: 1,184 draw calls, 134,600 triangles, 120 fps) and `:10` (Neighborhood, iPhone, High: 297 draws, 217 in the shadow pass), `:11` (old iPad, Gorge, lowest rung: 58-139 draws, GPU wait 29-35 ms, limited by fill rate, not by draw calls). The Neighborhood's unmerged scene is 325 meshes, 313 casters, 43,114 triangles (`docs/perf-census.md:34`), against the 7,321 triangles of Section 0 (`docs/VISUAL-PASS.md:48-55`): about six times the triangles, as "triangles were never the constraint" predicted. The ceilings in `test/budget.test.js` are per area and have been raised on purpose as places grew: Neighborhood merged 270 meshes / 205 casters (`:487`), against 218 / 169 when set (`:472`). The method rule in the bullet ("harnesses understate real cost, size from in-game or build-time numbers") is **still true**, and `test/budget.test.js` is where it is kept (it builds each area and merges it as the game does, `:640-647`). `renderFrame()` is still outside the engaged guard (`src/main.js:161`, `src/game/composer.js:123`), so the "Ready?" screen trick still works if anyone wants to repeat the count. The sentence "the recommendation to skip 3.1/3.2 ... should be re-made" was re-made in 2026-10 and 3.1 shipped. |
| `verify-*.html` still carry the old rig (:672) | **DONE** | The pages import the game's rig: `tools/verify/verify-park.html:16-17` (`rig.js`, `shadowfit.js`) and `:41` (walk.js's order). Note the pages moved from the repo root to `tools/verify/` after the bullet was written; the bullet's "tracked in git" is still true for those four pages. The caster counts it quotes (park 134, docks 424, seaside 33, neighborhood 314) are the build-time figures of that day; today's are in `docs/perf-census.md` (Neighborhood 313 casters unmerged). `test/budget.test.js:53` (imports `castsFromBox`, `isTransparentMat` from `rig.js`) keeps the test on the same rule as the game. |

## What is still true after all this

- Nothing in the Open items section is still open. The only live statement left in it is the method rule: never size a budget from
  a harness number.
- The numbers in those bullets (1050 draws, 106,700 triangles, caster counts 134/424/33/314) are the numbers of their day. For the
  present cost of an area read `docs/perf-census.md`.
- Not re-measured: draw calls and triangles (read from the census as written; no run), frame rate on a real phone (the census has
  device readings from 2026-12; this review took none).

## What this PR changes

Only the "Open items" section of `docs/VISUAL-PASS.md`: each of the three bullets gets a closing "(2026-12-18: ...)" note. No other
line of that file, no `src`, no tests, no baselines, no pictures.
