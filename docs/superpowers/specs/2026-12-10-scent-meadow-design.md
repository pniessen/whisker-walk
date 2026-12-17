# The Scent Meadow: a summer field of trails to nose along (design only, 2026-12-10)

Lane E7 (future world planning), job `world-plan-scent-meadow`. Docs only: nothing in `src/`, `features/`, `scripts/` or `test/` changes.
The place is our own invention, a wide summer hay meadow in general. No person, named place or brand is shown. Players: two children;
gentle, no fail screen, no clock, no way to be stuck.

Tags: **[E]** read in code or a doc for this design (file named), **(est.)** my estimate, not measured, **(meas.)** measured on this
checkout, **[J]** my judgment. Pictures: `tools/verify/scent-meadow/*.png`, drawn by the throwaway page
`tools/verify/verify-scent-meadow-mockups.html` with `scripts/record-page.mjs` (both gitignored). They are flat 2D paintings of layout,
sizes and idea, **not** the game's renderer or final art.

## 0. Verdict: **build with changes**

**Yes, as a small, soft, cheap place built around one verb: choose a smell and follow it home.**

1. **The machinery exists, a place for it does not.** Buried-treat sniffing (`src/scent.js`), the quest trail (`src/questscent.js`), the
   one-paw-print cue (`src/cuemarks.js`), the stand-still sniff for touch players (`src/game/autosniff.js`) and a one-trail errand
   (`src/errands/sniff.js`) are all built [E]. In every place today the nose is a side tool. Here it is the whole game.
2. **A goal a young reader can hold without reading.** Three smells, three pictures, three endings.
3. **It is cheap.** Grass, flowers, one tree, a hedge, haycocks, a rug and a basket, two small animals. No ride, interior, water or new
   movement.

**The changes** to the brief's picture:

- **Three trails, not four.** A fourth (a catmint patch where she rolls over) is written down in 3.4 and cut first.
- **Layers are told by shape and sound, never by print colour.** The cue language holds every paw trail to one colour
  (`2026-12-08-cue-language-design.md`; `src/cues.js` `CUE.trail`) [E].
- **The grass is trampled low along every trail.** Prints lie flat on the ground and tall grass would hide them. It also reads as
  "something walked here".
- **Nothing is hunted.** The field mouse is a friend: no stalk, no pounce target, no carry in the mouth.
- **No people.** The picnic basket was left behind, with a kind thing in it for whoever finds it.

**When to say no instead.** If slice 1 on a real screen shows the prints and motes do not read against grass at phone size, or the walk
feels like following a dotted line with nothing to decide, stop after slice 1. The meadow without trails is not worth a place on the map.

## 1. What it is, in one paragraph

A wide summer meadow in warm morning light, hemmed by a hedge, with long grass, daisies, poppies and cornflowers. The cat comes in over a
stile at the south gate. A mown path loops round the middle past a fallen log. A great oak stands in the north-east with a checked rug
under it, hawthorn crowds the north-west corner, and three haycocks sit in the south-east. From the gate three smells set off across the
grass. They cross at the log. Each one, followed to its end, finds someone or something small and glad to be found.

## 2. How it differs from the nearest places

| Place | Its verb | How the Meadow differs |
|---|---|---|
| Lavender Valley (design, PR #958) [E] | follow bees, carry bunches, sit still among them | Terraces, purple rows, a farmhouse and a far village there; flat, green, no building and no rows here. Smell, not sight. |
| The Steppe (`2026-12-10-steppe-design.md`) [E] | go to a far thing you can see; walk home by the sun | 400 m and a herd there; 80 m and nothing visible to aim at until you are close here. |
| Highland Loch (`2026-12-10-scottish-highlands-design.md`) | a loch place | No water at all here. |
| SNIFF OUT errand, `src/errands/sniff.js` [E] | one short trail from a mark to a hidden thing | Here three authored trails cross, the child picks one, and each has its own look, sound and ending. |
| The Park's picnic job (`src/jobs/places/park.js`) [E] | a squirrel stole a sandwich; get it back | No thief, no carry; the basket is a find. |
| Teasel the hedgehog (`src/placestory/greenhouse/`, `?teasel=1`) [E] | a four-day flower story | A different, unnamed mother hedgehog with two hoglets. Do not reuse Teasel's name or the Moonflower. |

## 3. The place (picture: `plan.png`, `wide.png`)

### 3.1 Layout

North is -z, east is +x. Walkable box **80 x 70 m** (x -40..40, z -35..35). Flat ground (a rise of at most 1 m if it costs nothing).

| Thing | Where (x, z) | Size (est.) | Notes |
|---|---|---|---|
| Gate and stile, spawn | (0, 31) | gate 5 m | the way in |
| Mown path loop | from the gate round (-10, 8), (4, -14), (14, -4) | 1.8 m wide, about 90 m | always visible; walk it and you cannot be lost |
| Crossing log | (-2, 0) | 4 m long, cat can hop on | all three trails pass within a few metres |
| Hawthorn hedge, hedgehog nest | (-30, -22) | 10 x 6 m, a gap the cat looks into | north-west |
| Great oak, rug, picnic basket | (24, -22) | oak 12 m, rug 2.5 x 2 m | north-east; the one tall landmark, seen from anywhere |
| Three haycocks, mouse nest | (30, 18) | each 2.5 m, 1.8 m tall | south-east |
| Boundary | the box edge | hedge and field fence | no invisible wall in open grass |

Points of interest: the five places above, so the place also gets the daily race (`docs/new-world.md`) [E]. A race gate must not sit in a
trail ending.

### 3.2 The three trails

Each is a hand-written list of points, **not** random and not pathfinding: the same every walk, no draw from the walk's stream, easy to
test. A straight hedgehog line would be dull, so each wanders (see `plan.png`).

| Trail | Mote shape and sound (est.) | Length (est.) | Along the way | The ending (the small kind surprise) |
|---|---|---|---|---|
| **Hedgehog** (west) | leaf curl; a dry rustle | about 60 m | a snuffled-up patch, a tiny footprint in dust | The mother hedgehog in the hawthorn. **Sit still** for three seconds (`session.idleTime`) and two hoglets peep out; one touches noses with the cat. Moving early only makes them tuck in and come out again. |
| **Field mouse** (east) | three seeds; two high squeaks | about 45 m | nibbled seed heads | The mouse in the haycock. The cat settles; the mouse tucks one seed by her paws and goes back in. |
| **Picnic basket** (north-east) | a little loaf; a creak of wicker | about 70 m | a dropped napkin, a crumb or two | The basket by the oak's rug. Nose the lid: inside is a saucer of cream with a paw drawn on its card. She laps, then naps on the rug. |

Endings are walk-scoped. A found trail stays found for that walk: its prints fade and the animal can be visited again. After all three,
one soft chime and the hedgehogs, mouse and cat are all out by the rug in the late light. No count, score or words are required.

### 3.3 Order, help, getting lost

Any order. At the log the three smells are all there; she takes whichever she likes. Walking off a trail loses nothing: its motes keep
rising where she left it, and standing still re-lays a short run of prints toward the nearest unfinished point of the trail she was last
on (the stand-still sniff's rule: 2 s still, at most every 20 s, `src/game/autosniff.js`) [E]. The mown path always leads home.

### 3.4 Cut first: the catmint patch

A fourth, very short trail (a mint-leaf mote) to a patch in the south-west where she rolls and flops. Only if slice 2 is under budget
and a roll pose is wanted; otherwise she naps there.

## 4. How a scent is shown to a child who cannot smell (`nose.png`, `choose.png`)

Never by sound alone, never by colour alone. Four layers, all saying the same thing:

1. **The cat's nose goes down.** `session.sniffTime` plays the `sniff` pose (`src/game/avatar.js:241`) [E]. It plays when she first
   meets a trail, when she stands still on one, and on E. The pose overrides the walking pose while it lasts, so **slice 1 must look at
   a nose-down walk**; if it slides, play it only when she is still. The chin-up air sniff of cat motion round 10 (PR #972, a design)
   would be a good "I smell something" at the log, if it is built.
2. **Motes with shapes.** Small white discs holding a leaf curl, seeds or a loaf rise from the trail and drift, as in the pictures.
   Shapes, so colour-blind players can tell them apart. Under reduced motion they stand still. One instanced mesh or sprite batch per
   trail.
3. **Paw prints, the cue language's own mark.** One colour for all trails. Only prints within the nose's reach show, 7 m for a plain
   nose and 14 m for a keen one (`revealRange`, `src/catstats/effects.js`) [E], so a Tabby feels clever here. They fade after use.
4. **A sound per smell**, played with the pose, in the place's own lazy voice file (the Greenhouse does this on `sniffTime`,
   `src/world/greenhousevoice.js`) [E]. Muted play loses nothing.

**`?cues`.** The brief says "behind `?cues`"; on `main` the cue language is **on by default** and `?cues=0` turns it off
(`src/cues.js`, `cuesOn`) [E]. So: with cues on, prints are `pawDecal`; with `?cues=0`, plain discs as the sniff errand does
(`trailPrints`, `src/errands/errandprops.js`). The motes, pose and sound stay either way: they are the place, not a cue mark. The hoglets
and mouse get no gold star (gold means "take this"); the basket lid may carry the Twinkle.

**Two things to settle in the seam, not left to chance:**

- **Buried treats.** Every walk scatters two treats at points of interest and `E` or standing still lays a paw trail to one, in the same
  colour [E: `rollTreats`, `createScent`]. In the Meadow that would be a fourth, unlabelled trail. While a smell trail is unfinished and
  the cat is within reach of it, the treat sniff stays quiet (a gate beside `session.stepNear` in `keySniff` and `tickAutoSniff`). The
  draws from the walk's stream do not change. The same for the Twitchy Nose and quest trails.
- **Two cats.** Couch and room play: each trail's found state belongs to the walk on that device; nothing new goes on the wire. The
  generator marks a dev-switch world as solo (`COOP_READY` false) [E], so couch play is a later choice.

## 5. Budget and size

| Item | Figure |
|---|---|
| Triangles | about 40,000 to 50,000 (est.), grass and flowers most of it |
| Meshes / casters | about 40 / 12 (est.); casters: oak, haycocks, log, basket, hedge clumps. For scale `test/fixtures/area-budgets.json` allows the Moor 450 / 380 [E] |
| Trail cost | prints and motes instanced, or hidden beyond reach (`visible = false` draws nothing). About 200 prints in all if every one showed (est.): never one live draw each |
| Grass | trampled strips come from the area's `GRASS_HOOKS` (`src/world/areas.js`) [E]; motes and grass tufts stay below the cat's ears near trails |
| Lazy download | **30 to 45 kB gz** in all (est.), a staged world (65 per stage, 150 total) |
| Start-up | the generator's seam alone: **625.1 to 625.2 kB (meas.)**, on a throwaway run since reverted. With the later map rows, under 0.5 kB growth (est.); ceiling 720 |

A bare world built by the generator is not yet the meadow: the figures above for the drawn place are estimates, and slice 1 measures them.

## 6. Switch, editions, manifest (drafted; this PR adds none)

- **Switch:** `?scentmeadow=1`. **Area id:** `scentmeadow` (not `meadow`: the Park already has a point of interest called `meadow` [E]).
- **Layout-slice generator command** (its `--dry` run lists 11 edits and 5 new files, no error) [E]:

```
node scripts/newworld.mjs --id scentmeadow --name "Scent Meadow" --desc "Scent Meadow, a summer field of scent trails to nose along"
```

- **`features/editions.json` line** the generator writes (a build adds it, not this PR):

```
{"id":"world-scentmeadow","kind":"feature","desc":"Scent Meadow, a summer field of scent trails to nose along","switches":["?scentmeadow"],"default":"off; ?scentmeadow=1 starts a solo walk there (a dev switch, not in the menu)","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not built"},
```

## 7. Save: yes, it needs an id in the one save step (`world-ids-all`)

Slices 1 and 2 behind the switch save nothing. A place on the map needs its area id and a `walks.scentmeadow` count. PR #1000
(`world-ids-all`, format 13, open on 2026-12-10) registers every ladder world's id at once, and `scentmeadow` is **not** in its list [E].

- **Recommended:** add `scentmeadow` to `RESERVED_PLACE_IDS` in PR #1000 **before it merges** (one word, plus that PR's own fixtures).
  Then this world never raises `SAVE_FORMAT` to go on the map. Order matters: run the generator after #1000, so it writes `walksKey`.
- If #1000 has merged without it, going on the map is a save step of its own, which waits for the owner.

No story record, keepsake, journal page or find is planned. Any of those would be a further step.

## 8. Slice plan, one job each, behind `?scentmeadow=1`

1. **Layout and one trail.** The generator, the meadow (grass, path, log, oak, hedge, haycocks), trampled strips, and the hedgehog trail
   with pose, motes, prints and sound. Ends on a look at phone size and a frame reading on the iPad 7. This decides the verdict.
2. **The other two trails and the three endings**, the treat-sniff gate, reduced motion.
3. **On the map**, only if the owner says so: catalog row, map place, picture. The map chunk has little room (about 1.7 kB spare when the
   build ladder was written) [E], so measure first.

Effort: about 7 builder-days (est.).

Tests for the build: trail points are inside the bounds, clear of colliders and the mouse's end is not a stalk target; the three trails
cross near the log; each ending can be reached from the gate; no walk-stream draw from any trail; the treat sniff is quiet on an
unfinished trail; `?cues=0` still shows a trail; reduced motion holds the motes.

## 9. Attacks on this design, with answers

| Attack | Answer |
|---|---|
| "It is just following dots." | The dots are only near the nose; the choice of smell, the wander and the sit-still ending are the play. Slice 1 tests it. |
| "Three crossing trails will confuse." | Each has its own shape and sound; the one she is on shows brightest, the others' motes shrink while she follows. |
| "A child never stands still and never sees the hoglets." | The mother hedgehog sits down herself and looks at the cat; the cat's own idle pose comes soon enough. Nothing is lost by waiting. |
| "A cat would eat the mouse." | Not in this meadow: no stalk, no pounce, the mouse is not a critter. |
| "Cream is not good for cats." | The Market already gives cream treats (`src/marketlivetreats.js`) [E]. The owner can swap it for a fish biscuit. |
| "Grass on an old iPad." | Grass density follows the quality rung as elsewhere; the bare rung keeps path, prints and motes. |

## 10. Decisions for the owner

1. **Add `scentmeadow` to PR #1000 before it merges?** Recommended: yes.
2. **Cream or a fish biscuit** in the basket?
3. **The name:** "Scent Meadow", or something warmer ("Nosing Meadow", "Summer Meadow")? The id stays.

## Pictures (gitignored; regenerate with the page)

`plan.png` (layout and trails), `wide.png` (from the gate), `nose.png` (how a smell looks), `choose.png` (picking at the log),
`ends.png` (the three surprises).
