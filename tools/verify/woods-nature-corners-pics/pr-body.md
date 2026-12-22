The Woods beauty pass: nature corners

(NOT opened as a pull request: HQ looks at the pictures first. READY FOR PICTURES.)

## What changed
Two nature corners beside the arrival path (first leg of the short path from Twolegplace), both seen in the arrival view on desktop (1280x800) and the cat view; on the phone (390x844) the stump is plain and the log shows at the right edge.
- **A fallen oak log** (3.8 m long, 0.45 m radius, 2.3 m from the path, lying along it): bark with ridges and dark furrows painted into the surface, moss painted into the top and ground side in soft patches (not separate lumps), a pale peeled patch facing the path, four orange bracket fungi (chicken-of-the-woods) on the path side, pale ringed end faces, one acorn, and a kit fern at each end.
- **A mossy stump** (0.55 m radius, 2.5 m from the path on the other side): buttress root flare, moss on the cut top and rim, a dark rotten pith, a toadstool and two acorns at its foot.
- Code: `src/world/woodscorners.js` (new), one added line in `src/world/woods.js` (line-neutral). Tests: rows in `test/woods.test.js` (there is no `woods.contract.test.js`).

Why these: Woods is an oak wood with a sunny glade. Fallen oak with bracket fungi and moss, a mossy stump, acorns and ferns in the shade really occur together there. Nothing sacred, no words, no brand.

## The five biggest things in the "before" views (arrival, path-west, path-south; rough share of the picture)
1. The ground (lawn, floor, path edges): about 45%
2. The tree crowns: about 25%
3. The path: about 10%
4. The tree trunks: about 6%
5. Sky and far hills: about 6%
These are the ground and the trees, which other themes in this round own (ground texture, big plants, bark). This theme's job is the small groups one to three metres from the path, so I worked on those only and left the five alone.

## Cost
- New triangles: about 518 (log and stump, one merged vertex-coloured mesh) plus a 76-triangle kit fern drawn twice (instanced): 594 as test/budget.test.js counts, about 670 drawn. Brief allowed 2,500.
- New draw calls: 2 (one mesh, one instanced fern). No collider, no light, no see-through layer.
- LOW: about half (305 triangles for the corners at detail 0.5, no acorns, toadstool or second bracket pair; ferns thinned by the kit). LITE: nothing.
- Start-up: 633.2 kB (ceiling 720); the new file is in the Woods' own lazy chunk. Start-up did not grow.
- The Woods was at 69,354 triangles before and test/budget.test.js allows 70,000, so I first built 2,300 triangles, saw it fail, and trimmed to two corners at 594. I did NOT raise the ceiling. I did re-pin three exact Woods counts that the pass moves on purpose: `test/woodssouth.test.js` (69,379 -> 69,973 triangles, 182 -> 184 meshes), `test/forestfloor.test.js` (cap 69,480 -> 70,000, the shared ceiling) and `test/woodsgrowcore.test.js` ("35 meshes over today's Woods": 182 -> 184), and the fireflies test now leaves the corners out of its mesh and triangle comparison (it is about fireflies).

## What I saw and changed (one line a round)
1. Round 1 (first build, three corners): the log read as a bright green pipe with a dark hole at the end and the stump was far off; fixed the cap normals, moved the stump to d=12 on the left so two corners show in the arrival view.
2. Round 2: moss was covering the whole log and the brackets looked like cream paper cut-outs; lowered moss, deepened bark furrows, ringed the end faces.
3. Round 3: the brackets still lit cream (they were bowls seen from below and over-bright on top); made them droop, burnt-orange with a yellow margin, thicker at the log.
4. Round 4: stump top had a creased V; smoothed the cap. A 10 cm snail on the stump read as three pixels, so I removed it.
5. Round 5 (triangle ceiling): dropped the third corner (a small rotten log), the second fern pair and most acorns, and cut ring counts; looked again at arrival, cat view, path-back, phone and three close views.

## Checks
- Brightness (a node copy of `~/tripq/brightness.py`, `tools/verify/woods-brightness.mjs`, because python was refused on this machine): 11 ordinary views, 0 over 2%. Largest change -1.0% (cat-in-view). Output:
```
-0.3%  ok  arrival-1280x800.png
-0.6%  ok  arrival-390x844.png
-0.8%  ok  cat-in-view-1280x800.png
-1.0%  ok  cat-in-view-390x844.png
-0.4%  ok  close-log-1280x800.png
-0.1%  ok  close-stump-1280x800.png
-0.0%  ok  path-back-1280x800.png
 0.0%  ok  path-north-1280x800.png
 0.0%  ok  path-south-1280x800.png
 0.0%  ok  path-west-1280x800.png
 0.0%  ok  path-west-390x844.png
11 views, 0 over 2%
```
  Macro views (`closeups/`, a few centimetres from the log) are not ordinary views and are not in that count.
- Gates: typecheck 0 (baseline 0), typecheck:nia 8,498 (baseline 8,498), anycheck 560, filesize ok, cycles ok, fnlength ok, lint clean, build ok, headroom ok (start-up 633.2 / 720).
- Tests named: woods, woodssouth, woodsgrowcore, woodsgrowtrace on/off, forestfloor, budget, solidprops, silhouette, editions, mapframe, newworld.smoke, flattrace, kitsize, spots, borderposts, walk.clan, shaderpatches, guidewalk, jobswoods and the grow/strip/merge tests: green. Full suite left to GitHub.
- New rows (test/woods.test.js): same seed same result and steady under reduced motion; two sites, 2 to 3.4 m off a path, off every tree, collider, spot of play and the water; at most 2,500 triangles and two draws, no new collider; LOW about half, LITE none.

## Pictures (tools/verify/woods-nature-corners-pics/, gitignored, same names in before/ and after/)
- before/ and after/: arrival, cat-in-view, path-back, path-west, path-south, path-north, close-log, close-stump (1280x800) and arrival, cat-in-view, path-west (390x844).
- closeups/before and closeups/after: near-log, near-stump, near-snail (now the stump top, no snail), near-log-end.
- Page and shot script: `tools/verify/verify-woods-nature-corners.html`, `woods-nature-corners-shot.mjs`, `woods-nature-corners-spots.js`.

## What is still weak
- The log is low-poly (16 sides) to fit the Woods' triangle ceiling: its bark ridges show only as colour at a distance, and the pale peel patch is a soft smear, not a ragged scar.
- Only two corners (the brief asked for up to eight); the third (rotten log with sulphur brackets), the snail, a nest and more acorns did not fit the 70,000 ceiling. If HQ frees triangles in the Woods, these are the next things.
- Nothing has a collider (the brief says none): the cat walks through the log and the stump, as it does through the Woods' ferns and bushes. The log is 2.3 m from the path, off the cat's usual line.
- Phone view: the log is cut by the right edge; only the stump is whole.
- No motion (the Woods has no life): reduced motion is the same still frame.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
