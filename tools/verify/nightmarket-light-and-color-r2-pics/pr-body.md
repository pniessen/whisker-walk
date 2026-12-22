Night Market beauty pass: light and color

Second round. The first round's wall shade was a sheet 11 cm in front of the wall: it stuck out past house corners and left dark bars on the paving. Now every run of shade fades to nothing over 0.8 m before each corner (and keeps 0.3 m clear of it), so nothing shows past a corner. The warm lantern light under the eaves and the stall shade stay. Merged origin/beauty-nightmarket-landmark-and-walls-r2 first (conflicts in the stage file, the world card and the budget note: kept both sides; ceilings now 32 meshes, 20,100 triangles, under the 40,000 cap).

**Biggest things in the three path views (before, rough share):** 1. house walls 35%; 2. paving 30%; 3. stalls and goods 8%; 4. lantern strings and sky 7%; 5. windows 6%. The work goes on walls and paving: shade at the wall foot, warm light up the wall.

**What I saw and changed**
- Round 1 pictures: dark bars on the paving beside corners. Fixed: all runs fade out at both ends.
- Brightness against main was +3.6% in the main lane and -2.3% at the gate. Lowered the warm wash (0.42 to 0.15) and the shade (0.30/0.28/0.45 to 0.22/0.20/0.40). Now within about 2% of main in the views (see below).
- The fade columns pushed the mesh to 540 triangles; short runs under 4.5 m are now skipped, 486 triangles, one draw call.

**Numbers:** shade mesh 486 triangles, 1 draw call (was 414). Mean brightness (my own measure, 160x100 luminance, main vs after): gate-lane 109.6 to 107.7, main-east 89.6 to 90.8, square 88.7 to 90.0, tea-alley 98.9 to 101.2 (+2.4%, the landmark pass adds some of that), close 100.0 to 101.2, close-square 139.4 to 139.8. brightness.py could not be run here (python is not allowed on this machine): please run `python3 ~/tripq/brightness.py tools/verify/nightmarket-light-and-color-r2-pics`.
Baselines untouched. Start-up unchanged (headroom OK). Full suite left to GitHub; ran the contract, budget, mapframe, editions, newworld, solidprops, silhouette and gorgelife tests.

**Still weak:** tea-alley is slightly over 2% brighter; the warm wash is faint from far away; "before" is real main, so "after" also shows the landmark pass.

**Pictures** (before/after, same names), in tools/verify/nightmarket-light-and-color-r2-pics/: gate-lane, main-east, square, tea-alley, close, close-square (each -1280x800.png).
