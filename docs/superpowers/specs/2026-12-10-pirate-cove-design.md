# Pirate Cove: a hidden cove with a wrecked ship, a rope bridge and a treasure map (design only, 2026-12-10)

Lane E7 (world plan), job `world-plan-pirate-cove`. Docs and mock-ups only: nothing in `src/`, `test/`, `features/` or `scripts/` changes, and no save changes. Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck. Tags: **[E]** read in code or a doc this session (file named), **[J]** my judgment, **(est.)** an estimate to be measured. Form follows `2026-12-10-greece-design.md` and `2026-12-09-fjord-harbour-design.md`.

Grepped on 2026-12-10: no spec or brief covers a pirate world; the only "pirate" hits in `src` are word lists in `src/catcodes.js` **[E]**. `piratecove` is not an id, switch or editions id anywhere **[E]**. Names below (Old Marrow, Pip, Dab, Mizzen) are drafts, not yet grepped against every word table: do that in slice 3.

**Pictures** (flat shapes: composition and mood only, not the game's renderer; the page `tools/verify/pirate-cove/pirate-cove-mockups.html` is in git, the PNGs under `tools/verify/` are not; copies for the PR are in `docs/superpowers/specs/img/pirate-cove/`): `plan.png` (top-down layout), `deck.png` (the cat's-eye view on the ship's deck), `bridge.png` (the rope bridge), `spot.png` (the drawn map with its X spots).

## 0. Verdict: **build, with changes**

A small, cheap, cheerful world, and the **most self-contained** one on the ladder: it needs no new movement verb (the cat already climbs, balances and hops **[E]** `src/climbing.js`), no new ride mechanics (it reuses the `boat` row), and no save step of its own. What it adds is a *reading* of a map, which no other place asks of the child.

Changes I would make before building:
1. **Slice 1 is layout only**, behind `?piratecove=1`, exactly as Hollow's was. Nothing else is promised.
2. **No weapons, no fighting, no skull flag.** The flag is a gull. The "pirates" are gulls in paper hats and one old sailor who is not there (section 7).
3. **The map is pictures, not words** (the younger player reads slowly, and word tables are a second pair of files for every line).
4. **The treasure is never lost, locked or timed.** Walk off, come back, and the spots are where they were.

Risk, honestly: a treasure hunt of "find three marked spots" is a job the Reef already has (`src/world/reefhuntlive.js`, a hunt in the water) **[E]**. The Cove only earns its place if the *map* is the new thing: the cat walks a dotted trail and sees each spot in the world. If the owner thinks one hunt is enough, the Cove's worth falls to "a nice place to climb". I say so in the verdict block at the end.

## 1. What this adds over the Docks, the Reef and the Fjord Harbour designs

- **Docks** (`src/world/docks.js`, 76 x 80 m, 584 lines **[E]**): a working harbour of quays, canal, warehouses and containers; hard edges, human-made, busy. The Cove is the opposite mood: sheltered, sandy, quiet, handmade, with no warehouses and no canal. The Docks has seagulls and a crab **[E]** `docks.js:455,469`; the Cove gives gulls a *crew role* instead of background.
- **Reef** (130 m seabed, the Sunken Boat in wing C **[E]**): a wreck **from below**, seen swimming, among coral. The Cove is the same idea **from above and inside**: the cat walks the tilted deck, goes down a hatch to the cabin and sits where the captain sat. Nothing in the Reef lets the cat *climb through a ship*.
- **Fjord Harbour** (70 x 140 m, a rowing corridor between rock walls, a village, a shelf path **[E]** `2026-12-09-fjord-harbour-design.md:79`): a long, vertical, wild place whose ride is a long row. The Cove is short and round (80 x 64 m), has no village, and its ride is a 40-metre dinghy loop between beach and ship. The Fjord's rock walls are scenery to row between; the Cove's two stacks are **climbed and crossed**.
- **New to the game:** a rope bridge (a long, gently swaying, solid-planked crossing), a lookout barrel (a high perch with a view of all three spots), and a **map the cat follows** (a picture with a dotted trail, shown as a card, with each X standing in the world).

## 2. Layout: 80 x 64 m (`plan.png`)

x runs west to east (-40..40), z north to south (-32..32). Sea to the north; beach and arrival to the south.

```
 z -32  ~~~~~~~~~~~~~~~~~~~~~~~ open shallow sea ~~~~~~~~~~~~~~~~~~~~~~~~
        ####                                               ( Lookout )
        ####        __,-=[ WRECKED SHIP ]=-,__             ( Stack,   )
        ####       /  stern     deck     bow \             ( barrel B)
 CLIFF  ####       \__ hatch >cabin     X2  _/   ( Gull )===rope====^
 (W)    ####        ~~ dinghy loop ~~~~~~~     ( Stack  )   bridge   X3
        ####   ........ waterline / shallows .........
        ####  (pool)(pool)                                    ####
 z   0  ####   X1 (pool)   <- tide pools                       #### CLIFF
        ######  beach, soft sand, driftwood, crab holes        #### (SE)
 z +32  ######   [start]  [old sailor's bench]  [dinghy dock]
        x -40                       0                         x +40
```

| Part | Size and place (est.) | Notes |
|---|---|---|
| Beach | about 80 x 22 m, south | flat; the arrival spot; no step above 0.3 m |
| Wrecked ship | about 28 m long, 8 m wide, bow up, half sunk in 0.8 m of shallows, north-centre | deck tilted 10 to 14 degrees; a hatch to the cabin; ladder or ramp at the stern from the beach side |
| Gull Stack | 9 m across, 3.5 m high, east of the ship | flat top; the gulls' perch |
| Lookout Stack | 8 m across, 5.5 m high, north-east | the lookout barrel on a short mast; the view over all three spots |
| Rope bridge | about 14 m between the two tops, 1.4 m wide | see section 3.3 |
| Tide pools | three, west; the largest 5 x 3 m, 0.25 m deep | crabs, a starfish; shallow, no swimming needed |
| Cliffs | west and south-east | the walls; no climbing out of the box |

The bounds are a box (x -40..40, z -32..32) with the sea as a soft wall (shallows turn the cat back, as at the Docks and the Hollow's bounds **[E]** `docs/new-world.md`). **The shallows are 0.8 m or less everywhere in the walkable box [J]**, so a miss on the bridge or ship ends in a splash and a walk back, never a drowning screen (the cat already swims: Pines and island, Reef **[E]**).

## 3. What the cat does

### 3.1 The wreck: walk, climb, go below
The ship lies bow-up on the shallows. The cat reaches the stern from the beach by a driftwood ramp (no hop above 1.4 m: the no-skill budget is 1.6 up, 2.6 across, `src/climbing.js:28-31` as the Fjord design cites **[E]**). The tilted deck has **wide planks**, rails along both sides, barrels, a rope coil, two masts (one broken, one standing with a lookout hoop), and a **hatch with a bright rim** down to the cabin (`deck.png`). No open holes: the dark places have a lit rim so she never reads them as a pit. The cabin holds the table where Old Marrow's map lies and where **X 2** is marked.

### 3.2 The lookout barrel
At the top of the Lookout Stack, on a mast: a barrel the cat climbs into (a perch, like the Docks' roof perches) with a wide view. From here the three X spots are marked with a faint glint, once the map has been found. It is a reward for crossing the bridge, and a help for a lost child.

### 3.3 The rope bridge (`bridge.png`)
The bridge joins Gull Stack to Lookout Stack. It is **solid-planked with rope rails both sides**, 14 m long and 1.4 m wide. It **sags and sways** by a small cosmetic amount (a visual only: the collision plane is a fixed, gently curved ramp, so no input is ever dropped). There is a gull on the rail. Falling is not possible: the rails are collision walls. This is a bridge, not an obstacle.

### 3.4 The treasure map: three spots
The map is a picture (`spot.png`): the cove drawn flat, a dotted trail, three red crosses numbered 1 to 3, with the ship, stacks and pools drawn as pictures. It is a card the child opens from the pause menu or the ship's table. **Following it**: the dotted trail on the card shows the order; in the world each spot is a patch of disturbed sand or a scratched plank with a faint glint, found by walking up to it (no digging minigame, no timer).

| Spot | Where | What it asks |
|---|---|---|
| X 1 | beside the largest tide pool, on the beach | walk there; the first one is easy |
| X 2 | in the ship's cabin, under the table | climb the deck, go down the hatch |
| X 3 | on top of the Lookout Stack | cross the bridge |

Each find opens one small thing: a shell, a brass button, a coin. They are **walk-scoped** at first; whether a collected set is kept belongs to a later save step the owner decides (section 8).

### 3.5 The ride: a rowing dinghy (the one ride)
The brief offers a rope swing or a rowing dinghy. **Choose the dinghy.** The path-ride sim (`src/world/pathride.js:20` `SPECS`) already has a `boat` row (closed loop, `vMin 0.6`, `vMax 2.0`, no new row) **[E]**, and the ride kit (`docs/superpowers/specs/2026-12-09-ride-kit-design.md`) is designed to hold the boarding, camera and hop-off glue **[E]**. A rope swing is a pendulum, not a path: it would need new sim code, so it is not "the ride kit's one ride". The dinghy runs a 40 m loop from the dock on the beach to the ship's stern and back, waits at each end (`withStops` in the kit's design), and the cat can hop off to the nearest shore or ladder spot at any time. This is a short ride, not the Fjord's long row; no new `SPECS` row is added (a different loop is a different *path*, not a different spec). If the kit has not merged when the Cove reaches the ride slice, the ride waits for it: it is not a reason to duplicate the glue.

## 4. Life: gulls, crabs, tide pools

Existing critter types are `seagull` and `crab` **[E]** `src/critters.js:16`; the Cove uses them and adds placement, not new species.

- **The gull crew:** three named gulls in paper hats (Pip, Dab, Mizzen) who sit at fixed posts (the mast, Gull Stack, the rail) and turn their heads to the cat. They are the "pirate crew": scene dressing with a job (they point, by looking, at the next X). They never swoop or take anything.
- **Crabs:** six to eight on the beach, two in the tide pools; they scuttle sideways and hide in their holes when the cat comes close, then come out again. Chaseable, never hurt.
- **Tide pools:** starfish, a snail, small fish as flat props. A slow **tide** (a cosmetic water line that rises and falls by about 0.2 m every few minutes, walk-scoped, never blocking a path).
- **Ambient:** gulls' cries, waves, creaking timbers; wind in the rope; day and sunset light. Reduced-motion turns the bridge sway and the tide still.

## 5. The story in three beats ("Old Marrow's Map")

Told by objects and pictures, one short card each. **Old Marrow** is a retired sailor who is never seen as a person on the cove; he left a **bench, a hat on a post, a pipe he does not light, a carved gull on the post**, and the map. He is gentle, funny and not scary. No one is armed; nothing is stolen.

1. **The map in the cabin (find it).** The cat arrives on the beach; the gulls look toward the ship. Going down the hatch, she finds Old Marrow's map on the cabin table, and the first X lights on it: *the sand by the tide pool*. Reward: a small shell.
2. **Across the bridge (the climb).** The second X is in the cabin, the third on the Lookout Stack. The gulls watch the cat cross the rope bridge, and a gull on the rail makes the cross feel safe, not scary.
3. **The sailor's thank-you (the end).** At the lookout barrel the cat finds the last X and a note-picture: "for whoever follows the gulls". The crew fly a small flag, a cat-shaped one, from the masthead. The cove has a soft evening light. The hunt can be walked again (the map stays), and nothing in the game ends.

(Three beats, not the five of the Greece arc; this is a small world.)

## 6. Size, switch and manifest lines

**Switch:** `?piratecove=1` (a dev switch through `src/devworlds.js`; not in the menu) **[E]** `docs/new-world.md`, `docs/superpowers/specs/2026-12-09-world-build-ladder-design.md` rule 5. Area id: `piratecove`. The place's shown name is "Pirate Cove" (the brief's name; not a Warrior-Cats word, so no second word set unless the series switch wants one).

Made with the generator: `node scripts/newworld.mjs --id piratecove --name "Pirate Cove" --desc "Pirate Cove (a hidden cove with a wrecked ship, a rope bridge and a treasure map)"`. Its defaults to change in slice 1: bounds 60 x 60 become 80 x 64; solo-only in `src/coop/table.js` stays until slice 3.

`features/worlds.json` row as the generator writes it (draft, not added by this PR):

```json
{"budget":"staged","flag":null,"gate":null,"id":"piratecove","jobs":null,"map":null,"modules":["src/world/piratecove.js"],"nameKey":null,"region":null,"storyPlace":false,"storyRecord":null,"walksKey":null}
```

`features/editions.json` line (draft):

```json
{"id":"world-piratecove","kind":"feature","desc":"Pirate Cove (a hidden cove with a wrecked ship, a rope bridge and a treasure map)","switches":["?piratecove"],"default":"off; ?piratecove=1 starts a solo walk there (a dev switch, not in the menu)","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not built"}
```

At release the manifest row becomes `jobs: "src/jobs/places/piratecove.js"`, a map node, `storyRecord: "piratecove"`, `walksKey: "piratecove"` (all in the shared save step below).

## 7. Save: the ONE shared world-ids step, none of its own

`SAVE_FORMAT` is **12** on this checkout **[E]** `src/saveformat.js:10`. The ladder (`2026-12-09-world-build-ladder-design.md` rule 3 and section 3) says one save step belongs to whoever merges first; the owner has since ruled **one save step for all new world ids** (job `world-ids-all`). **Pirate Cove adds no `SAVE_FORMAT` bump.** In that single step it contributes only:

| Item | In the shared step? |
|---|---|
| `walks.piratecove` | yes (one key, so the walk count is never `NaN`) |
| story record `piratecove` in `STORY_PLACE_IDS` | yes (the three beats of section 5) |
| catalog row, journal pages, a keepsake (a brass button?), a collected-spots set | **no: later, the owner's yes**; none is designed here |

Slices 1 and 2 (layout, life) change no save and stand behind the switch. The treasure's progress is **walk-scoped** until the story record exists. The frozen flat-trace fixtures stay byte-identical (no gameplay change).

## 8. Budget: triangles, meshes, start-up

New row in `test/fixtures/area-budgets.json`, set from the measured build plus 12%, **never above 40,000 triangles**, no other place's row raised. For scale: the Docks' row is 90,000 triangles and the Reef's 46,200 **[E]**; the Fjord plan is about 31,000; Dune Oasis (96 x 84 m) under 20,000 **[E]** (ladder section 2).

| Part | Triangles (est.) | How |
|---|---|---|
| Cliffs, two stacks, rocks | 5,500 | faceted, vertex-coloured, merged, no casters |
| Wrecked ship (hull, decks, masts, rails, cabin) | 6,000 | lofted hull, merged by material; 2 casters |
| Rope bridge (planks, rails, posts) | 1,200 | merged; sway is a vertex shader-free transform of one group |
| Beach, driftwood, barrels, props | 3,000 | merged |
| Water and shore | 2,000 | `waters` footprint, opaque, no reflections |
| Tide pools, crabs, shells, plants | 2,000 | merged; instanced shells and grass off on LOW and LITE |
| Gulls (3 named, about 6 more) | 1,000 | the existing critter models |
| Lookout barrel, flags, signs, the map card | 800 | small groups |
| **Total** | **about 21,500** (ceiling about 25,000) | about 10 meshes, 3 casters (est.) |

**Chunks:** stage A `piratecove.js` (cliffs, sea, beach, ship hull and bridge) plus `STAGED_AREAS` stages for b (the ship's inside, the dinghy and life) and story: 65 kB gz per stage, 150 in all. Estimate **35 to 50 kB gz** [J], under the default 110 kB for an area. **Start-up:** the loader and switch lines only, about 0.1 kB (est.), under the 0.5 kB slack (`test/fixtures/startup-kb.json`; ceiling 720 kB). **World map:** the walk-around map chunk has about 1.7 kB left (ladder section 2), so a map circle waits for room to be made, a separate PR. **iPad 7** (graphics-bound): the likely cost is the water fill and the ship's tilted deck, not triangles [J]; measure from the beach looking north and on the Lookout Stack, with `docs/VISUAL-PASS.md`'s method.

## 9. Slices (one job each, one PR, behind `?piratecove=1`)

1. **Layout only** (the first slice): run the generator; build the beach, the cliffs, the sea with its shallows, the ship hull and deck, the two stacks and the bridge as **geometry and collision only**. No life, no map, no story, no ride. A contract test (`test/piratecove.contract.test.js`) for the bounds, the bridge's walkability and that no spot is unreachable from the start. **No save change.** `plan.png` and `bridge.png` are its before/after pictures.
2. **Life:** gulls, crabs, tide pools, ambient sound, the tide. No save.
3. **Map and spots, the lookout barrel, the story record's content:** needs the shared world-ids step to have merged. The first slice that touches the save.
4. **The dinghy:** the ride kit's first boat; only after the kit exists.
5. **Map circle and gateway:** its own PR (rule 4 of the ladder).

## 10. Attacks on my own design, with answers

- *"It is the Reef's hunt again."* The Reef's hunt is in water; this is on land, ship and rock, and the *map* is the object. If the owner agrees it is the same hunt, do not build it (verdict).
- *"A pirate theme is scary."* No weapons, no skulls, no fights; the "crew" are gulls in paper hats, and the sailor is an absent, friendly figure. Nothing happens to the cat or the cove.
- *"The tilted ship is hard to walk."* The tilt is 10 to 14 degrees and planks are wide; a slope that the Fjord's shelf path already shows works (1 in 3 or less) **[E]**. The slice's contract test walks the deck.
- *"The bridge sways and the cat falls."* The sway is cosmetic; the collision is fixed; the rails are walls.
- *"Another world, another cost."* It is the cheapest on the ladder in code (no new verb, no ride row, no save step) and the most expensive in art (a hull and a rope bridge are the first of their kind here).

## 11. OWNER READ REQUIRED BEFORE ANY BUILD

**Nobody builds anything from this page until the owner has read it and answered these.** The recommendation is my own, not a decision.

1. **Is a second treasure hunt wanted at all** (the Reef already has one)? My recommendation: yes only if the map-following is the point. If not, drop the world.
2. **Pirates, as a theme, for a boy of 9 and a girl of 11?** I designed it with no weapons and gull "pirates". Say if even a ship's flag should be a gull flag or no flag.
3. **The ride:** dinghy (my pick, uses the `boat` row and the kit) or a rope swing (needs new sim code)?
4. **The save:** confirm the Cove adds only `walks.piratecove` and the story record `piratecove` inside the one world-ids step (job `world-ids-all`), and nothing of its own. Whether the three finds are *kept* (a collection or a keepsake) is a separate save change not designed here.
5. **Order on the ladder:** after Tulip Polder and the Fjord Harbour, or elsewhere? It is a small build, so it can fill a gap.

## 12. Verdict

**Build with changes**, in this order: (1) get the owner's yes on questions 1 to 3; (2) slice 1, layout only, behind `?piratecove=1`; (3) life; (4) the map, spots and story with the shared save step; (5) the dinghy once the ride kit exists. Estimated total for slices 1 to 2: two jobs and about 35 to 50 kB gz of lazy code. If the owner says one hunt is enough, the honest verdict is **do not build**.
