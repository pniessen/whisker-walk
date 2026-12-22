Silverleaf beauty pass: big plants

## What changed
Every olive, cypress and pine of Silverleaf is now drawn the way the real tree grows, all together (no old shape stands beside a new one). New file `src/world/silverleafplants.js`; `silverleafparts.js`, `silverleafparts2.js` and `silverleafstageb.js` only hand the old calls over to it.

- **Olives (24):** the three flat blobs are gone. Each olive forks into three or four limbs (two-section tapered tubes) and every limb carries leaf clumps, silver on top and the blue-green of shade underneath, with a bumpy top and a few dark holes. Spread, height and number of limbs differ by place and by age (older, bigger trees get four limbs). The old trunk, its roots and furrows from the rock-and-bark pass are untouched.
- **Cypresses (14 in the world, the court's two, the ridge and west rows):** a narrow flame with an uneven outline (each ring and side differs), dark at the foot and lighter at the tip, thin or fat by place.
- **Pines (10 on the east face and the five on the edge):** the stacked cones became Aleppo-type umbrella pines: a leaning bare trunk in three bent sections, three or four branches, a flat dark pad on each.
- Why these: olive, cypress and Aleppo pine really grow together on dry limestone slopes round the Aegean, which is the design's own landscape. Nothing sacred, no names. The kit's own builders were not used: its broadleaf crown is 832 triangles per tree, 24 of them would eat the whole budget, and the kit has no olive, umbrella pine or fork-and-clump shape.
- Same places as before, so no collider moved or was added; no new draw call (the pieces go into the existing olive, pine, cypress and bark meshes). Nothing moves (reduced motion is the same still frame). LOW: three limbs, fewer clumps, 5-sided cypresses (well under half of what HIGH adds). LITE: the plain old shapes, nothing added.

## Triangles and draw calls (counted)
- Net new triangles against main: **+4,376** (olive, pine, cypress and bark buckets: 10,450 on HIGH against 6,074 for the old shapes). Under the 5,000 big-plants budget.
- Draw calls: +0. Start-up: 631.9 kB (recorded 634.0), unchanged by this pass (the code is in the lazy stage).
- Ceilings raised, with the reason: the contract test's 43,800 -> 48,500 and the world card's 43,600 -> 48,800 (measured 47,773 with the ground pass already on main). Both are under 1.25 x the 40,000 of 2026-12-21 (50,000 and 54,500). No baseline file touched.

## The five biggest things in my "before" pictures (rough share of the picture, from the walk camera)
1. Ground and grass hill, about 45 percent (another job's theme: ground texture)
2. Olive crowns, about 15 percent (this pass)
3. The path, about 12 percent
4. Sky and far hills, about 10 percent
5. Houses, temple and walls, about 8 percent; cypresses and pines about 4 percent

I spent the work on the second (the biggest thing in my theme), then pines and cypresses.

## What I saw and changed
1. First look: olives were three big smooth blobs on a post; pines two stacked cones; cypresses spun cones. After round one: olive limbs fork properly, but the crowns were separate flat discs on sticks, floating over their limbs.
2. Round two: bigger clumps that overlap and sit over the elbow of each limb and between limbs, a cap, and silver-over-blue-green colouring. Crowns now join up with a few dark holes. Cypresses made wider and thinner by place.
3. The pine view showed bare trunks only, so I framed a wider free-camera picture: the umbrella crowns read clearly against the old cones. It also showed five old stacked-cone pines left on the ridge: I changed those too.

## Pictures (not committed, gitignored; before and after have the same names)
`tools/verify/silverleaf-big-plants-pics/before/1280x800/` and `.../after/1280x800/`: spine-grove, grove, look-olive-close, east-fork, bp-cypress, bp-pines-side, bp-pines-wide (path views, the cat in all but bp-pines-wide, which is a free camera). Phone: `before/390x844/` and `after/390x844/` spine-grove, grove, look-olive-close (after also east-fork, bp-cypress, bp-pines-side). The "before" shots were taken before the ground pass landed on main, so the grass colour differs slightly.

## Still weak
- The olive crowns are still low-poly flat-shaded facets; they are fuller and more natural, not leafy. Close under a tree (look-olive-close) they are big plain planes.
- The cypress outline is better but near the camera its faces are large.
- No LOW/LITE pictures were taken.
- Full suite left to GitHub.

## How it was checked
test/silverleaf.contract.test.js has three new rows (same every time and reduced motion steady, only the plan's places and off the paths with no collider or mesh added, triangle caps and LOW/LITE). Also run and green: budget, editions, mapframe, solidprops, silhouette, newworld.smoke, gorgelife, silverleafmap; typecheck, typecheck:nia, anycheck, filesize, cycles, fnlength, lint, build and headroom.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
