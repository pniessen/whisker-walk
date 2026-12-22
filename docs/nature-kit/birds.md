# The nature kit: birds and insects

One page for the next builder. Files: `src/world/naturebirds.js` (`makeBirds`), `naturebirdshape.js` (the body), `naturebirdmove.js` (how they move),
`natureinsects.js` (`makeInsects`), `natureinsectshape.js`, `natureinsectmove.js`. Proved in Alpine Village (`src/world/alpinelife.js`: five alpine choughs
and six butterflies on the meadows). Test: `test/nature-birds.test.js`. Pictures: `node tools/verify/nature-birds-shot.mjs tools/verify/nature-birds-pics`
(page `tools/verify/verify-nature-birds.html`; the pictures are gitignored).

## Use it (five lines, paste and go)

```js
import { makeBirds, birdTier } from './world/naturebirds.js';       // lazy: import it from your world's lazy stage, never from start-up
const flock = makeBirds({ birds: [{ kind: 'crow', x: 4, z: 9 }, { kind: 'crow', x: 5.2, z: 9.6 }], seed: 3, quality: birdTier(rung), reducedMotion, ground: (x, z) => groundY(x, z) });
scene.add(flock.object);                                               // one mesh, one draw call
// every frame:  flock.update(walkSeconds, { x: cat.x, z: cat.z });   // the walk's own clock; the cat's spot (or null)
// when the world goes:  flock.dispose();
```

`makeInsects({ insects: [{ kind: 'butterfly', x, z, y }], sites: [[x, y, z], ...flower heads], seed, quality, reducedMotion })` is the same shape (`near`: how close she
must be before anything moves or draws, 24 m by default). Both return `{ object, update(t, cat), dispose(), info }`; `info` is `{ count, triangles, drawCalls }`.

## Options (the same words in both builders)

| Word | Meaning |
|---|---|
| `birds` / `insects` | placements: `x`, `z`, `y` (the ground's height; a soaring bird: how high it flies), `yaw`, `scale`, `kind`, `look` |
| `seed` | same seed, same flock, always (no `Math.random`) |
| `quality` | `'high'`, `'low'` (about half of them, and a leaner body), `'lite'` (none). `birdTier(rung)` turns the game's rung into one |
| `lean` | birds only: the LOW body (about 450 triangles) at any tier, for a world whose triangle cap is tight (the Polder's lapwings) |
| `reducedMotion` | one pleasant frame (standing and looking, a butterfly perched, a bee on its flower) and no movement at all |
| `ground(x, z)`, `water`, `ok(x, z)` | birds only: how the ground slopes, the level a duck floats on, where a bird may land |

`look` changes one bird: `size`, `beak: { len, depth, curve, wide }`, `tail: { len, fork, width }`, `legLen`, `neck`, `span`, `webbed`, `move`, and up to four colour
zones `colours: [back, belly, head, accent]` (accent: wing tips and tail end), plus `beakColour` and `legColour`. The alpine chough is `kind: 'crow'` with a slim yellow
down-curved beak and red legs (`alpinelife.js` `CHOUGH`).

## The builders: triangles and what they suit

| Builder | High / LOW triangles | Draw calls | Suits |
|---|---|---|---|
| `songbird` (hops) | 776 / 452 | 1 for the whole group | robin, sparrow, wren, finch, tit: gardens, hedges, village lanes, meadow edges |
| `crow` (walks, pecks) | 776 / 452 | same | crow, rook, jackdaw, magpie, chough (change `colours`), blackbird (small `size`) |
| `duck` (paddles, dips, leaves a wake) | 790 / 466 | same | mallard, any dabbling duck, coot, grebe; give it `water` |
| `wader` (stalks) | 856 / 512 | same | heron, egret, crane, ibis, stork (`beak.curve` for an ibis): shores, ponds, marsh |
| `soarer` (circles, flaps in bursts) | 776 / 452 | same | buzzard, eagle, kite, gull (pale `colours`), albatross (`span`), pigeon flocks (small `size`) |
| `butterfly` | 256 | 1 for the whole group | any meadow or garden; `colours: [wing, margin, spot]`, five ready ones in `BUTTERFLY_COLOURS` |
| `dragonfly` | 360 | same | ponds, streams, reeds: hovers, darts |
| `bee` | 392 | same | beside a flower bed or a hedge in bloom: loops round `sites[0]` |

A group is one merged, vertex-coloured mesh: no new light, no collider, no shadow pass, nothing see-through, no glowing dots. Caps: 16 birds high, 8 low
(`BIRD_CAPS`), 12 insects high, 6 low (`INSECT_CAPS`).

## How they behave

- Ground birds: stand and look round (the head snaps), peck, turn, then hop, walk or paddle to the next point within `roam` metres of home. Every bird's round is its
  own, so a group is never in step; neighbours keep a body's length apart.
- The cat: head up at 6 m (and the bird slows to a fifth of its pace), a short flutter away at 3 m (3 to 6 m, with a flare and the feet down on landing; a duck skims and
  its wake shows), the near neighbours follow a moment later, each at its own moment; it comes back by flying once she is 8 m off. Nothing is caught, chased or hurt.
- Soaring birds circle their home banked into the turn, flap in bursts and glide between; they ignore the cat.
- Butterflies perch on a flower (the wings slowly open and close), then take an uneven path to the next: a rising arc, a weave, a bob with each wing beat, now and then a
  glide. Dragonflies hover, turn, dart. Bees loop their flower, dip, work it, loop on.

## Reused, and rules

Reused: `gullshape.js` (its mesh helpers are now exported, and the open and folded wing is its pattern), `hashmath.js` `hash01`, `localuuids.js`, `render/materials.js`
`litMaterial`. Pure data and motion files import no THREE; only `naturebirds.js` and `natureinsects.js` do, and only the classes they use (so the world's own lazy chunk
carries them, not start-up and not the shared world kit). The wake, the wings and the legs are written into the group's buffers each frame without allocating: keep it so
(`test/nature-birds.test.js` watches the heap). Do not reach into `naturebird*.js` from another part of the kit; ask for a word in `look`.
