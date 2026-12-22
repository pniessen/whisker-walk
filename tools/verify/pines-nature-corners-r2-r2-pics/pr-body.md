The Pines beauty pass: nature corners

Second round of three corners (a fallen pine log with bracket fungi, a mossy stump with a snail, a mossy stone with fly agarics), all beside the first paths. The look is unchanged from round one; this round makes the solid pieces solid.

What changed in round two
- Merged origin/main (conflicts in pines.js imports, pines.contract and growpines rows: both sides kept).
- Colliders fitted to the shapes: the log now has 4 rounds of 0.6 m (was 5 of 0.4 m, with gaps at its sides and past its ends), the stump 1, the stone 1: 6 in all, fewer than before. Each is more than 1 m clear of every path (the contract row checks it).
- One fly agaric at the stone's foot made a little smaller (cap top 0.27 m to 0.22 m) so a cat steps over it.
- Walk-through check: the 29 spots in pinesCornersShapes are gone. The kit ferns (soft, knee-high, brushed through by design) are recorded in test/fixtures/walkthrough.json (59 spots), as the Gorge's kit meadow is. Nothing else in that file changed.
- Log height comment says 0.7 m.
- Triangles unchanged from round one (+1,223 on the Pines, 2 draws); growpines rows match the merged main (123 meshes, 69,926 triangles).

Checks: walkthrough, solidprops, pines.contract, growpines, budget all pass (471 tests); typecheck, lint, filesize, build and headroom pass. Full suite left to GitHub.
Brightness: scripts could not run on this machine (python is not allowed here), so `brightness.py` was NOT run; the corners are small and the page's own mean luminance for arrival is 126.2 after. Please run it on the folder.

Pictures: tools/verify/pines-nature-corners-r2-r2-pics/before and /after (same names; 1280x800 all spots, 390x844 arrival and close-log).
Biggest things in the views (rough share): ground and paths 40%, pine trees 25%, sky and haze 20%, log 4%, bushes and ferns 3%.
Still weak: the arrival's stump and stone are small at distance; the dark bush leaves at the left of the log are main's, not this pass's.
