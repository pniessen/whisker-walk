# The nature kit: small wild animals

One page for the next builder. Files: `src/world/natureanimals.js` (`makeAnimals`), `natureanimalhome.js` (`makeBurrow`), `natureanimalkinds.js` (the
22 kinds as recipes), `natureanimalbody.js` (one skin from a recipe), `natureanimalskin.js` and `natureanimalparts.js` (lofting, legs, ears, tails, shells,
spines, horns, claws), `natureanimalmove.js` (what each animal does), `natureanimalpose.js` (bending the skin with eleven bones). Proved in Alpine Village
(`src/world/alpinelife.js`: two marmots at their burrow under the north wall, one mountain hare on the mid meadow). Tests: `test/nature-animals.test.js`, and
Alpine's rows in `test/alpine.contract.test.js`. Pictures: `node tools/verify/nature-animals-shot.mjs tools/verify/nature-animals-pics` (page
`tools/verify/verify-nature-animals.html`; the pictures are gitignored).

## Use it (five lines, paste and go)

```js
import { makeAnimals, animalTier } from './world/natureanimals.js';   // lazy: import it from your world's lazy stage, never from start-up
const wild = makeAnimals({ animals: [{ kind: 'hedgehog', x: 4, z: 9 }, { kind: 'frog', x: 6, z: 2, yaw: 1 }], seed: 3, quality: animalTier(rung), reducedMotion, ground: (x, z) => groundY(x, z) });
scene.add(wild.object);                                                // one mesh for the whole group, one draw call
// every frame:  wild.update(walkSeconds, { x: cat.x, z: cat.z });   // the walk's own clock; the cat's spot (or null)
// when the world goes:  wild.dispose();
```

`makeBurrow({ homes: [{ x, z, yaw }], seed, quality, ground })` is a heap of dug earth with a dark mouth, spilled soil and a few stones (static, one draw call).
Give a den-keeper (`marmot`, or any kind with `den: true` in its `look`) a `den: [x, z]` at the mouth: when the cat comes near it trots home and turns to watch her.
Both return `{ object, update(t, cat), dispose(), info }`; `info` is `{ count, triangles, drawCalls }`, and `makeAnimals` also gives `animals` (each one's state).

## Options (the same words as the birds' builder)

| Word | Meaning |
|---|---|
| `animals` | placements: `kind`, `x`, `z`, `yaw`, `scale`, `look`, `den` (`[x, z]`), `y` (a flat world's height when there is no `ground`) |
| `seed` | same seed, same animals, always (no `Math.random`) |
| `quality` | `'high'` (up to 12), `'low'` (every other one, up to 6, leaner bodies), `'lite'` (none). `animalTier(rung)` turns the game's rung into one |
| `reducedMotion` | one pleasant frame (every other sitter sits up, the rest stand and look) and no movement at all |
| `ground(x, z)` | the ground's height: the body's pitch and roll follow it under the fore and hind feet |
| `ok(x, z)` | where an animal may step (keep them off paths, out of rocks and water); they never step where it says no |
| `look` | for all of them (a placement's own `look` is laid over it); `far` (40 m): beyond it an animal is not re-posed |

`look` changes a kind: any body number (`len`, `girth`, `legLen`, `earLen`, `tailBush`...), `colours: [coat, belly]`, extra `marks` (`{ on, u, a, hex, soft, spots }`),
`size` (every length at once), and any behaviour word (`gait`, `speed`, `flee`, `notice`, `near`, `sitter`, `shy`, `den`...). The Alpine hare is `kind: 'hare'` with
`look: { coat: 0x8f7d66 }` (a greyer mountain coat).

## What they do (clock-driven, calm, never frightened or chased)

They look round, flick ears, sway or flick the tail, nibble, groom, take a few steps or hops, and sitters sit up. Within `notice` metres they look up at the cat
(sitters sit up); within `near` they move a little way off (a den-keeper goes home), stop and turn to watch her, and go back to their round when she has gone.
Turtles and hedgehogs (`shy: 'hide'`) tuck in instead: head in, curled. Crabs walk sideways, lizards scurry and bob, herons and storks stalk.

## The kinds: triangles (high / LOW), one draw call per group whatever the kinds

| Kind | Tris | Telling feature | Suits |
|---|---|---|---|
| `marmot` | 766 / 490 | sits up tall, dark face, dark-tipped tail; den-keeper | alpine meadows, rock walls, high pasture |
| `hyrax` | 670 / 426 | tailless round rock-sitter, pale back spot and brow | savanna kopjes, desert cliffs, canyon ledges |
| `hare` | 814 / 498 | long black-tipped ears, long hind legs, sits up | meadows, fields, moor, steppe |
| `rabbit` | 730 / 466 | white scut, shorter ears, rounder | gardens, hedges, village greens, dunes |
| `agouti` | ~760 / 480 | orange-brown, small round low ears, golden rump, cream belly, tiny tail | Neotropical forest floors (the Jungle Lodge) |
| `squirrel` | 779 / 490 | bushy tail curled over the back, sits up | parks, woods, gardens, temple grounds |
| `hedgehog` | 842 / 508 | spines, tucks in | gardens, hedges, autumn woods (dusk) |
| `otter` | 814 / 486 | long humped body, thick tapering tail, pale throat | riverbanks, fjords, canals, lake shores |
| `fox` | 815 / 490 | bushy white-tipped tail, black socks, big ears | woods' edges, farmland, snow, villages at dusk |
| `deer` (fawn) | 802 / 466 | dappled back, long legs, big ears | woods, glades, temple gardens |
| `goat` | 882 / 543 | horns and a beard | mountains, terraces, farms, rocky islands |
| `turtle` | 876 / 500 | plated dome, tucks its head in | ponds, bamboo streams, warm lakes |
| `lizard` | 652 / 416 | long tail, sprawled legs, basks and bobs | walls, ruins, desert, sunny rocks |
| `gecko` | 700 / 448 | big ringed eyes, fat tail, dark spots on sand | warm walls, night markets, islands |
| `skink` | 634 / 404 | dark with pale stripes, blue tail, tiny legs | gardens, forest floor, dunes |
| `frog` | 574 / 388 | folded hind legs, gold-ringed eyes, green | ponds, rice terraces, reed beds |
| `toad` | 574 / 388 | warty, squat, walks | gardens, damp woods, cellars' edges |
| `heron` | 834 / 539 | S-neck, dagger beak, black plume, stalks | rivers, rice paddies, canals, lakes |
| `stork` | 740 / 486 | white with black wings, red beak and legs | farmland, wetlands, village roofs' fields |
| `crab` | 836 / 646 | claws up, walks sideways | beaches, rock pools, mangroves |
| `mouse` | 766 / 490 | big round ears, thin tail, scurries | barns, gardens, fields, kitchens' edges |
| `llama` | 802 / 466 | long upright neck, tall ears | Andean terraces, high pasture, farms |
| `makeBurrow` | 684 / 330 per home | a dug heap with a dark mouth | with marmots, rabbits, foxes |

Near the cat a group of six costs about 4,800 triangles and one draw call. No light, no collider, nothing see-through, no glowing points. Not at start-up:
the kit belongs in a world's lazy stage. Alpine gives it its own, stage c (`alpinestagec.js`, about 18 kB gzipped), which fills `ST.c` for `alpinelife.js`.
