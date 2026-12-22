# Nature kit: plants (`src/world/natureplant*.js`)

Plants that look like plants and move like plants, one call each, for every world. One later fix reaches every world.

```js
const { makeFlowers } = await import('./natureplant.js'); // lazy: only a world that uses it downloads it
const tulips = makeFlowers({ head: 'tulip', placements: [{ x: 3, z: -4 }, { x: 3.4, z: -4.2, scale: 1.1, colour: 0xe8c33a }], colours: [0xc0392b], seed: 7, tier: ctx.tier, reducedMotion });
scene.add(tulips.object);                 // the mesh stays at the world origin
// every frame:  tulips.update(t, cat);   // t = the walk's own clock in seconds, cat = { x, z } (the cat's spot)
// on teardown:  scene.remove(tulips.object); tulips.dispose();
```

Every builder takes the same words: `placements` (`{ x, z, y?, yaw?, scale?, colour? }`, `yaw` and `y` default to a seeded turn and 0), `colours` (a palette: each plant takes one by hash01 of its place; a placement's own `colour` wins), `seed`, `tier` (`'high' | 'low' | 'lite'` or `ctx.tier` from quality.js), `reducedMotion`, and, for big fields, `near` (metres). It returns `{ object, update(t, cat), dispose(), stats }`. `cat` may be left out (the wind still blows, nothing parts).

## What each does, what it costs, what it suits

Triangles are per plant (high / low); draw calls are 1 per builder call, whatever the count. Scale 1 is the size written here.

| Builder | Size at scale 1 | Triangles high / low | Suits |
|---|---|---|---|
| `makeGrassClump({ blade?, dry? })` | tuft 0.35 m | 180 / 108 | lawn, verge, meadow edge, dry savanna (`dry: 0.8`) |
| `makeFlowers({ head: 'tulip' })` | 0.42 m | 41 / 37 | tulip, crocus; fields, borders |
| `makeFlowers({ head: 'daisy' })` | 0.32 m | 228 / 156 | daisy, cosmos, marigold; meadows |
| `makeFlowers({ head: 'bell' })` | 0.38 m | 216 / 144 | bluebell, harebell, snowdrop (white); woods, banks |
| `makeFlowers({ head: 'spike' })` | 0.62 m | 272 / 176 | lupin, foxglove, lavender, salvia; cottage gardens |
| `makeReeds({ head: 'cattail' \| 'plume' \| 'none' })` | 1.5 m | 315 / 210 | pond and canal edges, marsh, riverbank |
| `makeFern({ frond? })` | 0.5 m tall, 0.9 m across | 210 / 76 | woods, shade, jungle floor, gorge. A rosette of arching fronds (a rib with joined leaflets that taper to the tip) and a few curled fiddleheads |
| `makeShrub({ blossom?, colours?, twig? })` | 1.05 m tall, 1.4 m wide | 256 / 160 (blossom 288 / 176) | hedges, bushes; `blossom: true` with a pale colour: azalea, hawthorn, blackthorn. Leafy from the ground up (leaf lumps under leaf shingles), no trunk shows; `twig` only darkens the hollow at its foot |
| `makeTreeCrown({ kind: 'broadleaf' })` | 4.2 m | 832 / 168 | oak, maple, beech (autumn: pass red or gold `colours`) |
| `makeTreeCrown({ kind: 'poplar' })` | 7 m | 200 / 130 | poplar, cypress, columnar rows. One tall flame, widest a quarter of the way up |
| `makeTreeCrown({ kind: 'conifer' })` | 5 m | 272 / 160 | spruce, fir, pine (snow worlds: pale `colours`) |
| `makeTreeCrown({ kind: 'willow' })` | 4 m tall, 4.3 m across | 558 / 328 | willow, weeping birch, weeping trees. A rounded dome under about 66 fine fronds that start all over it and fall in an overlapping curtain to 0.25 to 0.85 m off the ground, darker inside. Default greens are a willow yellow-green |

Tiers: HIGH draws every placement; LOW draws about half of them (deterministic: hash01 of the place), with fewer blades, petals and leaves per plant; LITE draws nothing (`object` is an empty group, `update` and `dispose` are safe to call).

## How it moves

- Wind is `src/render/grass.js`'s `WIND_DIR` at about its pace. A gust wave travels across the world along that direction, so a field ripples in one direction instead of nodding together. Roots stay put and tips lead (bend weight squared, per vertex).
- Trunks and branches are rigid (weight 0), as `src/render/wind.js` wants: what is seen matches the colliders. Only leaves and crown tips bend. A world still adds its own tree collider.
- Soft plants (grass, flowers, reeds, fern, shrub) part a little away from the cat and spring back. A willow's fronds hang close to the ground but do not part: give it a collider around the curtain, not only the trunk, if the cat should not walk through it. The cat's spot is eased, so a teleport never snaps anything. Tree crowns do not part.
- Reduced motion holds one still frame: a mid-breeze lean, nothing moves, nothing parts.
- One patched material program for the whole kit (`customProgramCacheKey: 'natureplant-v1'`); nothing else patches materials.

## Big fields: `near`

A field of thousands: pass `near: 10` and give every plant. Only plants within 10 m of the cat (`update` needs her `cat`) are drawn, and they shrink away toward the edge of the ring, so a whole field costs the draw of its nearest part. Keep a cheap painted band for the far view (the Tulip Polder keeps its low ridge). The ring is rebuilt when the cat has moved 1.5 m, in place, with nothing allocated. LOW shrinks the ring to 70 %.

## Rules the builders keep

Seeded only (hash01 of the place, or a seeded stream), no `Math.random`, no clock of its own. One instanced mesh, no light, no collider, no see-through layer, `castShadow` off. `update` allocates nothing. Same seed, same plants. `test/nature-plants.test.js` pins all of that, including the triangle cap per builder.

## Reused, not rewritten

`render/grass.js` (`WIND_DIR`), `render/materials.js` (`litMaterial`), `world/hashmath.js` (`hash01`). The mesher in `natureplantgeo.js` is new: `shapekit.js` and `hollowkit.js` paint and merge ready-made three.js shapes, and none of them carries a per-vertex bend weight.

## Files

`natureplant.js` (the one door), `natureplantflora.js` (grass, flowers, reeds, fern), `natureplantwoody.js` (shrub, tree crown), `natureplantbase.js` (material, instancing, tiers, wind, cat), `natureplantgeo.js` (ribbons, tubes, blobs). Pictures: `tools/verify/verify-nature-plants.html` with `node tools/verify/nature-plants-shot.mjs` (close views `shrub-fern-near` and `willow-near`, and `motion-woody`: the fern parting round the cat and the willow's curtain in the wind).
