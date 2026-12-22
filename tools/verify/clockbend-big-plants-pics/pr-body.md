Clockbend beauty pass: big plants

## What changed
The park's 13 plane trees were a fat trunk with five faceted lumps on top. Now the crowns are the shared nature kit's own (`makeTreeCrown`), on the trunks the place already draws (with the rock pass's mottled bark):
- **6 London planes** (the six nearest a path): a trunk that forks into real branches, each carrying a leaf cluster, with sky showing between. A twin trunk in the pond lawn shares one big crown.
- **6 tall poplars** (the rest, at the lawns' edges): a slim column of leaf lumps, a different outline from the planes, with fresher greens.
- Sizes follow the plan's own tree sizes (about 8 to 12 m), each turned by a seeded yaw. The crowns sway with the walk clock (tips only; trunks are rigid) and hold one still frame under reduced motion.
- New file `src/world/clockbendtrees.js`; the stage (`clockbendstageb.js`) now draws the old lumps only on trunks with no kit crown; `clockbendlife.js` passes the clock in (one existing line). No new collider, no light, no shadow caster. The plan, the trees' places and their colliders are untouched.

## Why these plants
A riverside London park: plane trees are the street and park tree of the city (pale mottled bark, forked limbs), and Lombardy-type poplars are a common tall edge planting. Nothing sacred, no brand, no words.

## The five biggest things in the "before" views (walk camera, three views, rough share of the picture)
1. Paving and lawn ground: about 45 %
2. Terrace buildings: about 18 %
3. Tree crowns: about 12 %
4. River and pond water: about 8 %
5. Tree trunks: about 5 %
Ground, buildings and water belong to other themes. Crowns are the biggest thing in this one, so all the work went there (trunks are the rock pass's).

## Cost
- New kit triangles (HIGH): 6 x 832 + 6 x 228 = 6,360, in 2 draw calls (one instanced mesh each).
- The old lumps they replace: 13 trees x 400 = 5,200 triangles removed. The scene total went **down** (keep-lawn view 51,992 to 47,952 triangles, pictures below), so net the pass saves about 4,000 triangles in view. The test pins "at most 2,500 more than the lumps it replaces".
- LOW: the kit's half, and the trees it drops keep their old crowns (so none stands bare). LITE: none of this, old crowns as before.
- Start-up 631.8 kB (unchanged; the code is in the lazy stage). Baselines: not touched (typecheck 0, nia 8498, any 564 all unchanged).
- Own shapes: none. Everything is the kit's.

## What I saw and changed
1. Round 1: the kit crowns stood well (forked branches, sky gaps, poplar columns) but pale grey fins poked out of the trunk feet (the kit's own flared trunk foot outside the old trunk) and the crowns were small beside the fat trunks.
2. Round 2: sank the kit trunk into the ground so its foot is buried (fins gone), raised the plane crown to 1.35 x tree size: forks now come out of the trunk's upper half.
3. Round 3: poplar crowns started too high over a bare fat trunk; made them larger and lower. Looked at the keep lawn, pond lawn, embankment, close and cat views again.
Still weak: the old 7-sided trunks are thick for the thin kit branches (a rock-and-bark / trunk-shape job), planes of one size share one leaf-lump pattern (the kit uses one seed per call), the poplar trunks are fat, and one twin trunk pair shares a crown.

## Pictures (gitignored, not in the repo)
Folder `tools/verify/clockbend-big-plants-pics/`, same names in `before/` and `after/`, 1280x800: `keep-lawn`, `keep-lawn-b`, `pond-lawn`, `pond-lawn-b`, `embank` (path views), `tree-close` (close), `cat-tree` (cat by a trunk), `plan` (from above). After only, phone 390x844: `keep-lawn`, `pond-lawn`, `tree-close`.

## How it was checked
`test/clockbend.contract.test.js` (5 new rows: seeded and on the plan, budget with LOW half and LITE none, kit only with no light or random, reduced motion still, old crowns kept where LOW drops one), plus mapframe, editions, budget, newworld.smoke, solidprops, silhouette, clockbendmap, nature-plants, gorgelife, noages, htmlsink. typecheck, typecheck:nia, anycheck, filesize, cycles, fnlength, lint, build and headroom are all green. Full suite left to GitHub.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
