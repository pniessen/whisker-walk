# Nature kit: ground (`src/world/natureground*.js`)

The ground is the biggest thing on the screen in every walk. This kit paints a world's **whole floor, edge to edge**, from a small recipe, and strews it with small solid things. One later fix reaches every world.

```js
const { makePaintedGround, makeGroundDressing, dressingPlacements } = await import('./natureground.js'); // lazy: from a world's stage, never start-up
const paths = [{ w: 2, segs: [[-20, 0, 20, 0]] }], box = { minX: -40, maxX: 40, minZ: -40, maxZ: 40 };
const floor = makePaintedGround({ ground: 'meadow', box, paths, seed: 3 }); // or onto: the world's own ground mesh (no new draw)
const dress = makeGroundDressing({ placements: dressingPlacements({ box, tufts: 200, stones: 40, pebbles: 80, paths }), seed: 3, tier: 'high' });
scene.add(floor.object, dress.object); // in the life: floor.setTier(ctx.tier); teardown: floor.dispose(); dress.dispose(); (update(t, cat) does nothing: ground holds still)
```

## The builders

| Builder | What it makes | Triangles | Draws |
|---|---|---|---|
| `makePaintedGround({ onto })` | the world's own ground mesh gets the painted material (the old one comes back on dispose) | 0 new | 0 new |
| `makePaintedGround({ heightAt, cell })` | its own surface on those heights, polygon-offset over the world's ground (no gap, no flicker) | 2 per `cell`² (1 m: 12,800 for 80 x 80 m) | 1 |
| `makeGroundDressing` | tufts, half-sunk stones, pebbles, merged | tuft 54, stone 21, pebble 6 (caps 600 / 160 / 400 a call) | 1 |
| `dressingPlacements` | seeded places for the dressing, thicker at path, wall and tree edges; never on a path, in water or where `avoid(x, z, r)` says | (data) | 0 |

**Recipe words** (all optional but `ground` and `box`): `paths` (the plans' `{ w, segs: [[x1, z1, x2, z2]] }`), `water(x, z)` and `walls(x, z)` (distance functions, negative inside), `trees` (`{ x, z, r }`), `heightAt(x, z)` with `relief` (0 to 1: faces turned to the sun paler), `zones`, `colours` (the base palette), `seed`, `size` (texels on the long side, 512 by default, never over 1024), `grain` (0 to 1, default 0.5), `angle` (the pattern's turn: ripple crests), `defaults: false` (drop the default zones), `key` (cache the painted bytes for the session). Every builder also takes `tier` and `reducedMotion`.

**Zones** paint another ground (or a `colour`) softly by distance: `{ near, within, from, ground | colour, amount, modeAmount, wobble }`. `near` is `'path' | 'water' | 'wall' | 'tree'`, `'noise'` (patches, `scale` metres, `within` the threshold), `'slope'` (faces looking toward `facing: [x, z]`, from `heightAt`), a list of lines (a river, a slide run), or any `(x, z) => distance`. Every edge is wobbled by noise, so none reads as a line. The paths are painted last, so the path is always the calmest, clearest strip. Default zones: scree at the walls, damp moss and a wet edge at water, litter round tree feet, a dry verge and trodden earth on paths.

## The grounds, and what they suit

| `ground` | Its pattern at the cat's feet | Suits |
|---|---|---|
| `turf`, `meadow` | tussocks, stamped grass blades | lawns, village greens; hay and alpine meadows, pasture |
| `sand` | wind ripples (turn them with `angle`), grit | desert dunes, beaches above the tide, wadis |
| `redEarth`, `packedEarth` | clods and fine cracks | outback, savanna tracks, terracotta country; footpaths, farmyards |
| `litter` | fallen leaves, gold to rust, on humus | beech and oak woods, tree feet |
| `snow` | soft scallops with blue hollows (paths are trodden snow) | snowfields, winter villages, passes |
| `shingle` | oval pebbles of many tones | stony shores, river bars, fjord beaches |
| `slabs` | flagstones edge to edge, thin joints | squares, temple courts, quays |
| zone-only: `scree`, `moss`, `mud`, `straw`, `dampSand`, `packedSnow` | | wall feet, damp shade, pond edges, verges, pool and tide lines, trodden snow |

## How it is drawn

One colour map (512 texels by default, at most 1024; RGBA: the colour, and in alpha the texture *mode*: 0 calm path, 0.5 the ground's own pattern, 1 bedded stones), read by **world x and z**, so it fits a flat plane, a slope or a heightfield alike. One 256-texel repeating tile per ground (R pattern, G stones, B grain, A warm/cool). The grain is read at two scales and fades out between 6 and 22 m from the eye (with mipmaps), so it does not shimmer on an iPad as the cat walks. The patch is part of the material's class (`PaintedGroundMaterial`), so the walk's dusk and rain clones keep it. Tiers: LOW keeps the pattern with less grain and half the dressing; LITE shows the colours only and no dressing. No light, no collider, no see-through layer, no `Math.random`; nothing moves, so reduced motion is the same picture.

Cost (measured in Node on the busy build box, so an idle M2 is about half): painting a 512 map takes about 70 to 200 ms (more zones, more time; world functions are sampled every 4 texels), a ground's tile about 50 to 150 ms, both once a session with `key`. Memory: 1 MB for a 512 map (4 MB at 1024) and 256 kB a tile, plus mipmaps on the GPU.

## Reused, not rewritten

Rock Canyon's soil (wind ripples, tiling value noise) and Fjord Harbour's ground (the colour map's way: noise on small lattice tables, paths rasterised per segment, the pebble field, the two-scale grain, the tufts and stones), both from their branches, made general; `world/hashmath.js` (`hash01`); `render/rig.js`'s sun direction for `relief`. Pictures: `tools/verify/verify-nature-ground.html` and `verify-nature-ground-world.html`, with `node tools/verify/nature-ground-shot.mjs`. Proved in Alpine Village (`alpineground.js`) and Dune Oasis (`dunesgroundkit.js`).
