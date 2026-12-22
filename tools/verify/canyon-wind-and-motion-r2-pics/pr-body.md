Rock Canyon beauty pass: wind and motion

## What changed (round 2)
- Took out the dry-grass tufts and the drifting leaves of round one (HQ's call). Nothing new stands in the canyon from this pass.
- Merged `beauty-canyon-first-view-r2` (common reed at the spring, grey-green wormwood on the verges) and made THOSE sway, with the old crowns and oleanders (the kit's own wind, turned up 1.6x and 1.8x, kept from round one).
- Each part moves by exactly as much as what it stands on: every blade vertex carries its plant's root and a weight by height (root 0, middle 0.2, tip 1, times the plant's lean: reed 0.42 m, wormwood 0.22 m at a gust peak). The two sides of a blade carry the same weight, so nothing tears; roots never move. A gust travels up the canyon along the kit's wind direction (same shader maths as the kit's plants).
- Reduced motion: the crowns keep the kit's still frame, the reed and wormwood hold one mid-breeze frame; nothing in mid-air. LOW: crowns turn up less, half the plants (first-view's rule). LITE: none.
- Cost against main: 0 new triangles and 0 draw calls from this pass (the reed and wormwood are first-view-r2's: one mesh, one draw call). `canyonwind.js` shrank to the crown boost only. Start-up unchanged.

## The five biggest things in the three path views (before, from the walk camera), rough share of the picture
1. Sandstone walls and facades: 55%
2. Sandy floor: 30%
3. Sky: 5%
4. Old broadleaf trees: 4%
5. Oleanders and wormwood: 3% (cat and camel about 2%)
The walls and floor do not sway; the crowns and the green are the things that truly move, so they got the work.

## What I saw and changed
- Round 1 (kept): crowns lean harder; looked at tufts/leaves, HQ took them out.
- Round 2: looked at the strip of four frames, one second apart (`after/strip-1..4.png`): the reed leans and springs back, roots stay put in the same place frame to frame; the pair `before/after` of the close view shows the reed now standing where there was bare ground.

## Pictures (before = origin/main, after = this branch; same names)
tools/verify/canyon-wind-and-motion-r2-pics/before|after/: path-a, path-b, path-c, reed-close, brush-close, cat-spring, strip-1..4. Phone: after-phone/.

## Still weak
- A still picture cannot show motion; the strips show the lean only at the reed beside the spring.
- Wormwood leans little (0.22 m) so it reads as a slight shiver, which is true to a stiff shrub.
- The oleander crowns and old trees were not re-shot close up this round.
- Full suite left to GitHub.
