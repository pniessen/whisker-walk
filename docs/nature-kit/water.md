# Nature kit: water edges and drift

Part of the shared nature kit (the plants, and the birds and insects, are the other two parts). One page. Files: `src/world/naturewater*.js` and `src/world/naturedrift*.js`;
the one door is `src/world/naturewater.js`. Proved in Lantern Lake and Fen (`src/world/lakefennature.js`). Pictures: `tools/verify/verify-nature-water.html`, driven by `tools/verify/nature-water-shot.mjs`.

## The rules every builder follows

- `makeX(options)` returns `{ object, update(t, cat), dispose() }`. Add `object` to the scene, call `update(t, cat)` each frame with the walk's own clock `t` (seconds; `cat` is `{ x, z }` or nothing), call `dispose()` at the end.
- The same option words everywhere: `seed`, `tier` (`'high' | 'low' | 'lite'`, or the walk's own tier object; `quality` is accepted too), `reducedMotion`, `y` (the water's or the ground's height), colours as hex numbers.
- Seeded only. The same seed is the same picture. No `Math.random`, no clock read: motion is a pure function of `t`. Reduced motion holds one pleasant still frame whatever `t` says.
- LOW draws about half, LITE (and the bare rung) draws nothing and costs nothing. One draw call each. No light, no collider, no Points, no additive glow.
- Everything is written in place into buffers made at build time: `update` allocates nothing.
- A world's `waters` records stay the one source of where water is. The kit reads them (`shorePieces`, `waterClearance` in `src/world/water.js`); it never draws water itself.
- **Water is opaque in this game** (`src/render/water.js`), so anything "under" it is seen only where it breaks the surface: pebbles that show their tops, weed that comes up and trails along it.
- Import only from a world's lazy stage (`lakefenstageb.js` style), so only a world that uses the kit downloads it. It is not in the shared world-kit chunk.

## The builders

| Builder | What it draws | Triangles (HIGH / LOW) | Draws | Suits |
|---|---|---|---|---|
| `makeShoreline` | a soft damp darkening of the bank that fades out over about half a metre with an uneven edge (no line of its own), and foam only in short broken wisps, never more than 0.45 m out over the water (`FOAM_MAX`), however wide `width` asks. `strength` 0 (the default: still water, a pond or a pool: a damp bank and **no foam at all**), 0.3 (calm water that moves a little: a few faint wisps, most of the shore bare) to 1 (a sea beach: wider damp, foam along most of it). The damp's inner edge lies just under the water (`y`) even where the bank (`ground`) stands over it, and a wide damp band (`wetWidth` over 1) keeps a calmer edge. The foam colour is `water` lifted toward `light` (never pure white) unless you pass `foam`. A water narrower than `minAcross` (8 m) gets nothing at all; pass `minAcross: 0` for a narrow river | 8 a sample, a sample every half metre, at most 700 (4.5k for Lake and Fen: its five small fen pools are skipped) | 1 | lakes, ponds, big pools, slow rivers (`minAcross: 0`), beaches (`strength: 1`); set `water`, `light` and `wet` for the place |
| `makeStones` | pebbles and small rocks lying in shallow water, showing their wet tops | 80 each (the count is yours; LOW takes every other one) | 1 (instanced) | gravel shallows, river fords, lake shores, rocky pools, beaches at low tide |
| `makeWaterPlants` | ribbon weed that undulates and streams along the surface (`weed`; ribbons 2.4 to 3.6 cm wide times the spot's `scale`; from `shallowSpots` a clump streams toward open water and never reaches the bank) and lily pads, one in five in flower (`pads`) | weed 84 a clump; pad 48, flower +20 (LOW half of each) | 1 | eelgrass, pondweed, water crowfoot, frogbit, lily and lotus ponds, fens |
| `makeRipples` | spreading, fading double rings where something touches the water: `touch(x, z, t)` from the world, and `ambient` spots touched now and then (a fish rising) | 240 a ring slot (8 slots; LOW 4) | 1 | any still or slow water; a frog, a dropped leaf, a paddle, rain on a pond |
| `makeFall` | a sheet of falling water with brighter strands running down it, a foam pool and a few leaping spray streaks at the foot | about 390 (LOW 290) | 1 | waterfalls, weirs, spillways, the mouth of a stream over a ledge, fountains (`height` 0.5) |
| `makeDrift` | leaves (`kind: 'leaf'`), petals (`'petal'`) or winged seeds (`'seed'`) that come off a crown, tumble down on the wind, settle, lie, and are blown along the ground until they slip away | 10 a piece (30 pieces: 300 / 150) | 1 | maples, willows, birches, cherry and apple blossom, sycamore keys, linden |
| `makeMist` | a few soft, low, flat mounds of mist (faded to almost nothing by 0.7 of the radius: no dome edge) that drift a little and breathe; never more than `MIST_MAX` (6) patches, whatever you pass | 80 a patch (LOW half the patches) | 1 | fens, river mornings, wet valleys, the foot of a fall, cold lakes at dawn |

Species and settings are only a guide: the colours (`colors`, `foam`, `wet`, `color`) and `size` are how a world says what it is. `makeDrift` is 0.27 m a leaf, 0.17 m a petal, 0.22 m a seed times `size`: big enough to notice from the path.

## Five lines each (paste into a lazy stage; `scene`, `waters`, `reducedMotion` and `tier` are the world's own)

```js
import { makeShoreline, makeStones, makeWaterPlants, shallowSpots, makeRipples, makeFall, makeDrift } from './naturewater.js';
import { makeMist } from './naturedriftmist.js'; // the mist is not in the barrel: a place that used it through the barrel pulled it into every water place's shared chunk
const base = { seed: 7, tier, reducedMotion }, parts = [];            // tier: 'high' | 'low' | 'lite' or the walk's tier object
const spots = shallowSpots({ waters, count: 60, seed: 7 });           // seeded places in the shallows, from the world's own waters
parts.push(makeShoreline({ ...base, waters, y: 0.03, water: LOOK.water, light: LOOK.hemiSky }));   // y: the water surface's height; strength 0 (still: no foam) by default, 0.3 calm, 1 a beach
parts.push(makeStones({ ...base, spots, y: 0.03 }), makeWaterPlants({ ...base, weed: spots.slice(0, 20), pads: [{ x: 3, z: -2, r: 0.3, flower: true }], y: 0.03 }));
for (const p of parts) scene.add(p.object);                           // each frame: for (const p of parts) p.update(t, cat); at the end: p.dispose()
```

```js
const rip = makeRipples({ ...base, ambient: [{ x: 1, z: 2 }, { x: -2, z: 4 }], every: 4.5, y: 0.03 });   // a fish rises at one of these now and then
scene.add(rip.object);
rip.touch(0.5, 1.5, t);                                               // something touches the water now (not in reduced motion)
const fall = makeFall({ ...base, x: 0, z: -6, y: 0.03, height: 2.4, width: 1.5, yaw: 0 });   // yaw: the way the water flows (0 flows toward +z)
scene.add(fall.object);                                               // update(t) both each frame
```

```js
const leaves = makeDrift({ ...base, kind: 'leaf', sources: [{ x: -12, z: 32, r: 2.6, height: 2.7 }], count: 30, colors: [0x9fb454, 0xc4b04a], wind: { x: 0.5, z: -0.28 } });
const petals = makeDrift({ ...base, kind: 'petal', sources: [{ x: 4, z: 4, height: 3 }], colors: [0xf2b5c8, 0xf8d6dc] });   // a seed: kind: 'seed'
const mist = makeMist({ ...base, patches: [{ x: 2, z: -3, r: 2.2 }, { x: -4, z: -5, r: 1.8 }], y: 0.03, height: 0.5 });
scene.add(leaves.object, petals.object, mist.object);                 // update(t, cat) each frame
```

## Notes for the next builder

- `makeShoreline` and `makeRipples` and `makeFall` are **unlit** (their colours are what you see): tint them for the world's light. The rest is lit by the world's own lights.
- `makeShoreline` paints `shorePieces(waters)`: the real shore, clipped where two waters overlap. A deck over the shore hides the foam under it; keep stones and weed off decks (`shallowSpots` never puts one there).
- Stones and weed stand at the water's surface (`y`): if the world's water height is not 0.03, pass its own.
- `makeMist` is the only see-through area to watch: keep patches small (`r` 1.5 to 2.5 m) and few.
- Still water needs no foam: leave `strength` out for a pond, a pool or a fen. Give it (0.3 and up) only where the water moves against the bank: a breathing lake, a river, waves.
- Every lit flat piece (pads, petals, weed, mist) is wound to face up: the two-sided lit material lights a face wound down from below, so it comes out dark. A new flat builder keeps its triangles' normals pointing up (`test/nature-water.test.js` checks).
- Tests: `test/nature-water.test.js` covers every builder (same seed, tier caps, LITE nothing, reduced motion steady, dispose, no allocation in update). A world's own rows go in its contract test (Lake and Fen's: `test/lakefen.contract.test.js`, "the nature kit").
- Pictures: `node tools/verify/nature-water-shot.mjs <out> all 1280x800` (the row of builders beside the cat, near, at 12 m, and a strip of 6 frames); add `'?world=lakefen'` (and `&nature=0` for before). The pictures are gitignored.
