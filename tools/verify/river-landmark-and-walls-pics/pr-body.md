The River beauty pass: landmark and walls

## What changed
The River has no buildings, so its landmark is the Sun-warmed Rocks above the lake (the tall rock and the low step rock) and the low boulder at the Old Willow's foot. They were a plain grey 7-sided cylinder and two grey dodecahedra. They are now three layered rocks of bedded sandstone and siltstone (`src/world/riverrocks.js`): 3 to 5 uneven beds each, every bed sitting back or standing out a little from the one below, so there are real ledges; darker damp beds at the foot; moss on the lower beds and the ledges, bleached dust on the sunny tops; each rock a slightly different lumpy shape, sunk 12 cm into the ground. One mesh per rock, flat-shaded, vertex colours only, no texture, no new light, no new collider. Each rock keeps the old footprint (inside its collider) and the old walked top exactly (tall rock top at 1.9 m, low rocks at 0.72 m), so the climbing hops and the golden mice are where they were. Nothing moves, so LOW, LITE and reduced motion draw the same still rocks.

Nature is true: a lowland river valley's outcrops are bedded sedimentary rock (sandstone, siltstone) with moss on the damp and shaded side and lichen/dust on the sun side; the lake, willows, reeds and pines round it already fit that.

## Biggest things (three ordinary path views: arrival, bend, bank), rough share of the picture
1. Meadow grass and ground, about 45%
2. Sky, about 35% (not this theme)
3. Trees (willows, alders, pines), about 8%
4. Path, about 5%
5. Water (river, lake, pond), about 4%
Rocks and the log bridge are under 1% from the path views, so this pass cannot change those five; it works on the landmark first, as briefed, and it is plain when the rocks are in view (rocks, closerocks, rockclose, willow).

## Cost
Net +559 triangles (three rocks about 700, minus the cylinder and two dodecahedra), 0 new draw calls beyond the 3 meshes that replace 3 meshes, 0 new colliders, no start-up growth (632.6 kB, ceiling 720).
Caps touched, each with the reason in the commit and the test: `test/river.contract.test.js` dressing allowance 63,500 -> 64,100 and 64,200 -> 64,900; `test/riversouth.test.js` grown-River worst spot 70,000 -> 70,600 (it stood at 69,970, so any addition tripped it); `test/riverwest.test.js` exact core pin 64,166 -> 64,725. All under 1.25 times the old figures. `test/river.test.js`: the two tests that looked for the old cylinder and dodecahedra now look for the new rocks by name and check the same things (foot as wide as its collider, top at the perch height, shared material).
Score files: not touched. Before/after counts: typecheck 0/0, nia 8498/8498 (riverrocks.js: 0 errors), any 564/564.

## What I saw and changed
- Round 1: first layered rock read as a stack of pale pancakes with a wide flange at the foot of the low rock. Cut the bulge between beds, narrowed the difference between beds, darkened the stone.
- Round 2: moss was too faint and the ledges too pale. Stronger moss on lower beds and ledges, less dust on ledges, darker damp base. Now plainly a bedded mossy rock beside the lake.
- Round 3: the low rocks cast shadows the old boulders did not (two more casters than the pinned count): marked them no-cast.

## Pictures (full paths, same names in before/ and after/)
tools/verify/river-landmark-and-walls-pics/{before,after}/: arrival-1280x800.png, bend-1280x800.png, bank-1280x800.png, bridge-1280x800.png, rocks-1280x800.png (cat in view), closerocks-1280x800.png, rockclose-1280x800.png (close view), closebridge-1280x800.png, willow-1280x800.png, rocks-390x844.png and arrival-390x844.png (phone).

## Still weak
- The Sun-warmed Rocks are small on screen from the path (the footprint is fixed by its collider), so the gain is clear near the lake but not in the arrival, bend or bank views.
- The log bridge's walked top is still one smooth tan face; it cannot be given grain without more vertices than this budget allows, and the earlier rock-and-bark pass already did its sides. Left alone.
- The tops of the rocks are bleached pale; they could be a touch darker.
- Full suite left to GitHub.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
