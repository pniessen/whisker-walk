# Nature kit: plants (`src/world/natureplant*.js`)

Plants that look like plants and move like plants, one call each, for every world. One later fix reaches every world.

```js
const { makeFlowers } = await import('./natureplant.js'); // lazy: only a world that uses it downloads it
const tulips = makeFlowers({ head: 'tulip', placements: [{ x: 3, z: -4 }, { x: 3.4, z: -4.2, scale: 1.1, colour: 0xe8c33a }], colours: [0xc0392b], seed: 7, tier: ctx.tier, reducedMotion });
scene.add(tulips.object);                 // the mesh stays at the world origin
// every frame:  tulips.update(t, cat);   // t = the walk's own clock in seconds, cat = { x, z } (the cat's spot)
// on teardown:  scene.remove(tulips.object); tulips.dispose();
```

Every builder takes the same words: `placements` (`{ x, z, y?, yaw?, scale?, colour? }`, `yaw` and `y` default to a seeded turn and 0), `colours` (a palette: each plant takes one by hash01 of its place; a placement's own `colour` wins), `seed`, `tier` (`'high' | 'low' | 'lite'` or `ctx.tier` from quality.js), `reducedMotion`, for big fields `near` (metres), for trees `keep: 'all'` and for anything that should shade `shadow: true` (both below). It returns `{ object, update(t, cat), dispose(), stats }`. `cat` may be left out (the wind still blows, nothing parts).

## What each does, what it costs, what it suits

Triangles are per plant (high / low); draw calls are 1 per builder call, whatever the count. Scale 1 is the size written here.

| Builder | Size at scale 1 | Triangles high / low | Suits |
|---|---|---|---|
| `makeGrassClump({ blade?, dry? })` | tuft 0.35 m | 180 / 108 | lawn, verge, meadow edge, dry savanna (`dry: 0.8`) |
| `makeFlowers({ head: 'tulip' })` | 0.42 m | 41 / 37 | tulip, crocus; fields, borders |
| `makeFlowers({ head: 'open', petals?: 5 \| 6, eye? })` | 0.24 m | 90 / 82 | a low open flower: 5 (or 6) broad round petals and a raised eye. Buttercup (yellow), poppy (red, `eye: 0x1d1a18`, `petals: 6`), saxifrage or wood anemone (white, scale 0.75), primrose, wild rose. Two heads per plant, faces tilted about 40 degrees to the side so they read from the path |
| `makeFlowers({ head: 'daisy', eye? })` | 0.3 m | 124 / 100 | daisy, ox-eye, chamomile, aster (a coloured ray). Narrow white rays round a raised golden eye; two tilted heads |
| `makeFlowers({ head: 'sprig' })` | 0.4 m | 234 / 136 | a small spike: lavender, heather (scale 0.7, pink), speedwell, a small lupin. A tuft of thin stems, each topped by a coloured spike that swells and narrows in whorls |
| `makeFlowers({ head: 'clover' })` | 0.2 m | 100 / 88 | red or white clover, chive, thrift: a round fuzzy head over three-lobed leaves; two heads |
| `makeFlowers({ head: 'thistle' })` | 0.62 m | 164 / 89 | thistle, knapweed (purple), cornflower (blue): a coloured brush on a spiny green bulb, spiny leaves |
| `makeFlowers({ head: 'bell' })` | 0.38 m | 216 / 144 | bluebell, harebell, snowdrop (white); woods, banks |
| `makeFlowers({ head: 'spike' })` | 0.62 m | 272 / 176 | lupin, foxglove, lavender, salvia; cottage gardens |
| `makeReeds({ head: 'cattail' \| 'plume' \| 'none' })` | 1.5 m | 315 / 210 | pond and canal edges, marsh, riverbank |
| `makeFern({ frond? })` | 0.5 m tall, 0.9 m across | 210 / 76 | woods, shade, jungle floor, gorge. A rosette of arching fronds (a rib with joined leaflets that taper to the tip) and a few curled fiddleheads |
| `makeShrub({ blossom?, colours?, twig? })` | about 1.05 m tall, 1.4 m wide (each bush a little taller or lower, wider or narrower, leaning its own way, seeded by its place) | 332 / 160 (blossom 364 / 176) | hedges, bushes; `blossom: true` with a pale colour: azalea, oleander, alpenrose, hawthorn. A loose dome of leafy sprays (9 on HIGH, 6 on LOW) that all rise from one foot and arch out to uneven heights, each ending in two fine twigs that run over the dome; every leaf sits on a stem: small narrow blunt leaves shingled along the twigs at the outline, a few big darker ones inside (no solid core: nothing to read as a stone), lit on top and shaded beneath; skirt leaves rest on the ground. `twig` colours the stems. `shrubPlan(options)` gives its stems and leaves (for tests) |
| `makeTreeCrown({ kind: 'broadleaf' })` | 4.2 m | 832 / 168 (keep all: 160 / 46) | oak, maple, beech (autumn: pass red or gold `colours`) |
| `makeTreeCrown({ kind: 'poplar' })` | 7 m | 200 / 130 (keep all: 122 / 36) | poplar, cypress, columnar rows. One tall flame, widest a quarter of the way up |
| `makeTreeCrown({ kind: 'conifer' })` | 5 m | 272 / 160 (keep all: 152 / 42) | spruce, fir, pine (snow worlds: pale `colours`) |
| `makeTreeCrown({ kind: 'willow' })` | 4.2 m tall, 4.3 m across | 546 / 324 (keep all: 160 / 38) | willow, weeping birch, weeping trees. A closed, round dome: about 40 fine fronds all start at the crown's top, run down over it and fall in an overlapping curtain to 0.25 to 0.85 m off the ground, a few darker ones inside. Default greens are a willow yellow-green |
| `makeVine({ colours?, leaf?, wood?, width?, height? })` | 2.6 m tall, 1.8 m wide, flat on a wall | 662 / 346 | bougainvillea (default magenta), and with other colours a rambling rose or a wisteria-like climber. Lies flat ON the wall: two (LOW) or three (HIGH) thin woody stems from one foot that wander up and out and fork into side runs, leaves and clusters of three papery bracts along every stem (sparse low down, thicker toward the top), and loose ends trailing off the high tips; no lumps. `width` and `height` are the stretch of wall it covers. The placement is the stems' foot against the wall; `yaw` turns its face, local +z, out of the wall. `vinePlan(options)` gives its stems, leaves and clusters (for tests) |
| `makeMeadow({ area, ok?, count?, ... })` | tuft 0.5 m tall, 0.9 m across | 38 / 30 a tuft | fills a bank or verge (below) |

Tiers: HIGH draws every placement; LOW draws about half of them (deterministic: hash01 of the place), with fewer blades, petals and leaves per plant; LITE draws nothing (`object` is an empty group, `update` and `dispose` are safe to call). The meadow is the exception: LITE keeps one tuft in seven, so a bank is never bare.

## Trees that are never invisible: `keep: 'all'`

A tree with a collider must be seen on every setting, or the cat bumps into nothing (or into a bare trunk). `makeTreeCrown({ ..., keep: 'all' })` draws every placement on every tier: HIGH in its full shape, LOW in a shape of at most 160 triangles, LITE in the far shape of about 40 (a 3-sided trunk post from below the ground into one or two crown lumps; the poplar a five-sided flame, the conifer three cones, the willow a dome with six hanging sheets). Every tree shape, far and cheap ones included, stands on a trunk that runs from the ground up into its crown. Without `keep` the old rule holds. `keep: 'all'` works on any builder (it only stops the thinning), but only trees have a LITE shape of their own.

## Shade: `shadow: true`

The crowns themselves never cast (they are many triangles and they sway). `shadow: true` (makeTreeCrown, makeShrub, makeVine) adds ONE simple stand-in mesh for the whole group: a closed low lump the size of the crown on a 3-sided trunk post (18 to 26 triangles a plant), instanced on the plants' own matrices, which writes nothing on screen and draws only into the shadow map. Cost: one more draw call in the main pass (it writes no pixel) and one in each shadow pass, plus 26 triangles a tree in the shadow pass. It is on for HIGH only; LOW and LITE skip it (their sun shadow is off or cheap): pass `shadow: 'all'` to cast on every tier. The world's own sun decides where the shade falls (rig.js's sun is in the north-west: shade lands south-east of a tree).

## Meadows: `makeMeadow`

`makeMeadow({ area: { minX, maxX, minZ, maxZ }, ok: (x, z) => boolean, count?, density?, back?, edge?, flowers?, colours?, grass?, seedColours?, height?, y?, seed, tier, reducedMotion })` scatters its own tufts (seeded) inside `area` wherever `ok` allows: dense in the middle of the patch and thinning over `edge` metres (default 2.2) toward where `ok` stops, in soft drifts, and taller toward `back` (`[x, z]`, the side away from the path). `count` tufts (or `density` per square metre, default 0.8). Each tuft is about 38 triangles (seven broad arching blades and two little flower heads on stalks); a share `flowers` (default 0.4) of the tufts carry palette colours, the rest straw and pale-green seed heads, so it reads as grass with flowers through it. One draw call. About 70 tufts (2,700 triangles) green a 30 x 5 m bank; Canal Lock's 47 x 7 m verge uses 150. `meadowPlacements(options)` gives the same spots (for tests, or to place wildflowers in the gaps). Put `makeFlowers` drifts of a few kinds in it for named flowers.

## How it moves

- Wind is `src/render/grass.js`'s `WIND_DIR` at about its pace. A gust wave travels across the world along that direction, so a field ripples in one direction instead of nodding together. Roots stay put and tips lead (bend weight squared, per vertex).
- Trunks and branches are rigid (weight 0), as `src/render/wind.js` wants: what is seen matches the colliders. Only leaves and crown tips bend. A world still adds its own tree collider.
- Soft plants (grass, flowers, reeds, fern, shrub) part a little away from the cat and spring back. A willow's fronds hang close to the ground but do not part: give it a collider around the curtain, not only the trunk, if the cat should not walk through it. The cat's spot is eased, so a teleport never snaps anything. Tree crowns do not part.
- Reduced motion holds one still frame: a mid-breeze lean, nothing moves, nothing parts.
- One patched material program for the whole kit (`customProgramCacheKey: 'natureplant-v1'`); nothing else patches materials (the view hole, below, is part of that one patch).

## Trees and the camera

Trees never hide the cat, and nothing to remember: every kit plant does it by itself (`natureplantclear.js`, put into the one material by `natureplantbase.js`).

- **What clears.** Where a plant stands on the line from the walk camera to the cat, it thins out with a stable screen-door pattern (a 4x4 dither, alpha-tested: no blending, no sorting, no extra draw call). The hole is a cone from the camera through the cat: cleared within 0.7 m of the line at the cat, soft out to 1.4 m (never a hard circle), narrowing toward the lens. At most 85 % of the dots go, so a faint trace of the plant stays and the tree never looks cut.
- **What the camera stands in.** Also cleared, every dot (a trace there would be a haze over the whole screen; the tree fade takes a close tree's foliage to 0 too): anything within 1.4 m of the lens, soft out to 3 m (a crown that close fills the screen even off the line); a low plant (under 0.9 m: grass, flowers, fern, the meadow) only within 0.9 m, soft to 1.9 m, and never on the line, so the grass round her paws stays as it is.
- **What stays solid.** Everything beyond the cat: the hole ends 0.6 to 0.15 m short of her look point. Shadows are whole (the plants never cast; their stand-ins do, and three.js's shadow pass has no hole).
- **Same as the tree fade.** `src/treefade.js` fades whole trees and buildings; it cannot reach the kit's merged meshes, so its `update` aims the kit's hole at the same camera and the same look point (`CAT_LOOK_Y` over the cat), once a walk frame, after the camera's final place, and its `dispose` turns it off. The strength eases in over 0.2 s as a walk starts (at once under reduced motion); a trunk the camera swings past thins over the hole's soft band rather than at a line.
- **Where it is off.** Strength is 0 with no walk (the title, the map pictures, thumbnails). The hole is cut only for the camera it was aimed at (`uClearCam`, within 0.75 m), so a picture drawn from any other camera during a walk is untouched. On a split screen each view aims it at its own camera and its own cat before it draws (`coop/splitsys.js`), and view one's goes back after.
- **Cost.** Two shared uniforms (`uClearLook`: the look point and the strength; `uClearCam`), nothing allocated in a frame, a few lines of fragment maths. In the wooded view of Skyreach (software GL, 1280x800) the frame time with the hole on and off was the same within the machine's noise.
- **A world's own tree** (not the kit's) that should clear the same way: one line, `viewClearMaterial(material)` on its own material (the Fjord's LOW/LITE stand-in spruce, `fjordtreelow.js`). Do not put it on a material shared with walls or rocks.
- Pictures: `node tools/verify/nature-viewclear-shot.mjs` (before/after with the same camera, behind a trunk, the camera in a crown, three steps walking past; Skyreach, Lake and Fen, Fjord, Canal Lock). Tests: `test/nature-plants.test.js`, "clears the view".

## Big fields: `near`

A field of thousands: pass `near: 10` and give every plant. Only plants within 10 m of the cat (`update` needs her `cat`) are drawn, and they shrink away toward the edge of the ring, so a whole field costs the draw of its nearest part. Keep a cheap painted band for the far view (the Tulip Polder keeps its low ridge). The ring is rebuilt when the cat has moved 1.5 m, in place, with nothing allocated. LOW shrinks the ring to 70 %.

## Rules the builders keep

Seeded only (hash01 of the place, or a seeded stream), no `Math.random`, no clock of its own. One instanced mesh (plus the shadow stand-in when asked), no light, no collider, no see-through layer (the view hole is alpha-tested, not blended), `castShadow` off on the plants themselves. `update` allocates nothing. Same seed, same plants. `test/nature-plants.test.js` pins all of that, including the triangle cap per builder.

## Reused, not rewritten

`render/grass.js` (`WIND_DIR`), `render/materials.js` (`litMaterial`), `world/hashmath.js` (`hash01`). The mesher in `natureplantgeo.js` is new: `shapekit.js` and `hollowkit.js` paint and merge ready-made three.js shapes, and none of them carries a per-vertex bend weight.

## Files

`natureplant.js` (the one door), `natureplantflora.js` (grass, flowers, reeds, fern), `natureplantheads.js` (the wildflower heads), `natureplantmeadow.js` (the meadow), `natureplantvine.js` (the climber), `natureplantwoody.js` (tree crown), `natureplantshrub.js` (the shrub, and the soft leaf it shares with the climber), `natureplantfar.js` (the far tree shapes and the shadow stand-ins), `natureplantbase.js` (material, instancing, tiers, wind, cat), `natureplantclear.js` (the view hole: trees and the camera), `natureplantgeo.js` (ribbons, tubes, blobs). Pictures: `tools/verify/verify-nature-plants.html` with `node tools/verify/nature-plants-shot.mjs` (close views `shrub-fern-near` and `willow-near`, and `motion-woody`: the fern parting round the cat and the willow's curtain in the wind; `wild-near`, `wild-2m-a`, `wild-2m-b` the wildflowers from 2 m, `meadow` and `meadow-eye`, `vine-near` and `vine-side`, `bush-1.5m`, `bush-4m`, `bush-12m`, `bush-row-4m`, `bush-row-12m` (four bushes of one builder in a row), `climber-1.5m`, `climber-4m`, `climber-12m` (three shrubs and two climbers beside the cat; before and after side by side with `node tools/verify/nature-sidebyside.mjs`), `shade`, `willow-top`; `--tier low` or `--tier lite` for the other settings). In a live world: Canal Lock's towpath verge (`src/world/canallockverge.js`), pictured from the walk camera by `node tools/verify/canallock-verge-shot.mjs <out-dir> --tag after` (HIGH and LOW).
