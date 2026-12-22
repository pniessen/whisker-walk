Seaside beauty pass: landmark and walls

**What changed.** The Seaside's landmark is its pier, and it was a bare textured sheet with no thickness, standing on nothing. New file `src/world/seasidepier.js` (folded into the existing `seasideSandwork` mesh by `seasidedecor.js`: no new mesh, no new draw call, no collider, no clock):
- a rim of weathered boards hangs from the deck's edge (two courses, uneven lengths, thin gaps, three tones), so the deck has a body. Every new piece ends under the old deck top (y 0.245 against 0.25): nothing the cat walks on is raised;
- round piles stand in the water against the rim about every 3 m (uneven), dark and wet at the waterline, a pale barnacle ring, silvered above; the old gull posts are untouched;
- butt joints cross the boards of the pier (staggered, 3 cm wide, 4 mm over the deck) and the near stretch of the boardwalk.
Not changed: the cliff, huts, stands, boats, the old pier wear, anything in the save or the maps.

**Triangles and draws.** +1,198 triangles (Seaside bare 34,212 -> 35,410; dressed ~35,977), +0 draw calls, +0 meshes. Raised the one Seaside ceiling (test/fixtures/area-budgets.json 34,900 -> 36,000, and its mirrors in test/seaside.test.js and test/budget.test.js, 34,212 -> 35,500 and 34,792 -> 36,100), under 1.25x. Start-up 632.7 kB (ceiling 720), unchanged. Baselines not touched (typecheck 0, nia 8498, any 564, all at their records).

**Biggest things in the three path views (before, rough share of the picture):** sand and beach ground ~35%; sea ~22%; sky ~20% (not ours); boardwalk or pier deck ~12%; the sandstone cliff and dunes far off ~4%. The pier deck is the biggest built surface and the landmark, so it got the work. The cliff was left alone (the rock pass did its strata).

**What I saw and changed.**
1. Before: the pier is a flat tan strip with no edge, no piles under it and no joints; from the beach it reads as a painted line on the water. First after: the rim and piles give it a body and a shadowed side, joints break the long boards. Clearly different at a glance in the pier and cat views.
2. Round two: checked the cat view, the under-the-deck view and the phone sizes. The piles read as short round stumps because the water stands high against the rim; I left that, they are rooted in the water and round. The thin blue sliver where two rim boards meet is a real gap. Brightness is the same as main (only the rim side is darker).

**Pictures** (not committed, gitignored), `tools/verify/seaside-landmark-and-walls-pics/before/` and `.../after/`, same names: `arrival-1280x800`, `walk-1280x800`, `pier-1280x800`, `pier-wide-1280x800`, `pier-side-1280x800` (close), `close-1280x800`, `cat-1280x800` (cat on the pier), `under-1280x800`; phone `arrival-390x844`, `pier-390x844`, `close-390x844`, `cat-390x844`.

**Nature is true.** Pier piles are untreated softwood, dark where the tide wets them, barnacled just over the waterline, silvered by sun above: what a seaside pier on a temperate coast really shows.

**Still weak.** The tiers: this is fixed structure in the sand mesh, so LOW and LITE draw it too (it is the landmark and costs no draw); there is no LOW/LITE row because there is no tier switch for the Seaside's decor. The boardwalk joints are sparse and a flat dark line; the old salt patches on the deck still look like pale rectangles (not mine). The piles are short. The cliff and huts are unchanged. Full suite left to GitHub.
