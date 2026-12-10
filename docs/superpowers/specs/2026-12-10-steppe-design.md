# The Steppe: an open-sky grassland of felt tents and a wandering herd (design only, 2026-12-10)

Lane E7 (future world planning), job `world-plan-mongolian-steppe`. Docs only: nothing in `src/`, `features/`, `scripts/` or `test/` changes.
No earlier design covers it (`grep -rli steppe docs src`, 2026-12-10: only unrelated hits). The place is our own invention, **inspired by** the
grasslands of Mongolia and Central Asia in general; no real person, named place, brand or family is shown. Players: a girl of 11 and a boy of 9;
gentle, no fail screen, no way to be stuck.

Tags: **[E]** read in code or a doc this session (file:line named), **(est.)** my estimate, not measured, **[J]** my judgment.
Pictures: `tools/verify/steppe/*.png`, drawn by the throwaway page `tools/verify/verify-steppe-mockups.html` with `scripts/record-page.mjs`
(both gitignored: `.gitignore` lines `verify-*.html` and the pictures folder). They are flat 2D paintings of layout, size and mood, **not** the game's
renderer or final art.

## OWNER READ REQUIRED BEFORE ANY BUILD

Nothing here is built, and nothing should be until the owner has read these. One line each; each has a recommendation in section 12.

1. **The verdict** (section 0): **build with changes**, slice 1 first, and slice 1 ends on a frame-time reading before anything else is built.
2. **The cairn and its blue cloth** (section 4.4). A stone cairn with blue cloth is, in the real culture it recalls, a **sacred place** with
   rituals around it. The game shows a quiet landmark only: no walking round it, no offerings, no names, nothing to press. Does the owner want the
   blue cloth at all? Fallback: the same cairn with a strip of plain undyed felt.
3. **"Nothing is near" versus the iPad 7.** On the bare rung the fog stops at 85 m (`quality.js:295`) [E], so a "far place" 200 m off is invisible
   there. The design survives only if the far cues (dust, bird, smoke) are **fog-exempt sky layers** (section 3.4). If the slice-1 reading on the
   iPad 7 says no, the verdict drops to "do not build as designed" (section 0).
4. **Order against Sunset Savanna** (section 2): both need a herd that walks in groups. Build the herd once. Recommendation: whichever world is
   built first owns it, the other imports it. The owner picks the order.
5. **Riding.** No horse is ridden, ever, in this design. If the ride kit (`2026-12-09-ride-kit-design.md`) lands and the owner later wants a
   horse ride, that is its own design (a horse is a living animal that has to be asked, not a sled).
6. **A save step in slice 4** (section 10): a `walks.steppe` key and a story record. It is **not** yet approved in principle by the owner; it may
   be able to ride the one save step already approved for three world ids (owner decisions, 2026-12-10). The owner says which.
7. **Words and names** (section 5): the cat's name (**Felt**), the in-game place name ("The Steppe"), whether the tent is called "tent",
   "felt tent" or by its Mongolian name. Nothing here puts a foreign word into player text without the owner's say.

## 0. Should we build it? Verdict: **build with changes**

**Yes, as a small, quiet, very wide place, and only after slice 1 has proved the width holds on the weakest device.**

1. **It is the only world where the lesson is distance.** Every place the cat can walk today is a hollow, a yard, a valley, a town or a coast.
   The nearest open-land worlds (the Moor, the planned Savanna and Dune) all keep the next thing within sight and within a short walk. Here the
   next thing is a day's walk away on the horizon, and **the cat's skill is orienting**: follow the herd's dust, follow a bird, and walk home by
   the sun. That is a different kind of play from climbing, riding or collecting, at the cost of very little art (section 7).
2. **It is cheap for a world.** Grass, sky, sun, six or seven tents, one horse shape, one bird shape. About 14,000 triangles (est.), about
   14 builder-days (est.), no ride and no interior (section 7).
3. **The goal fits the players.** A girl of 11 who loves long stories and a boy of 9 who likes a clear goal: "go there" is a goal a child can say
   in one breath.

**The changes** (what this verdict cuts or fences, and why):

- **Cut: riding horses.** No ride, no mounted people. The ride kit says how rides work [E: `2026-12-09-ride-kit-design.md` section 1];
  it does not say how an animal that must consent is ridden, and this design does not invent it.
- **Cut: people.** Like the Polder and the Viking boat designs, no person is shown. The camp is in use (smoke, a lit tent at dusk, laundry-like
  felt on a rack) but nobody stands in it.
- **Cut: hunting, and anything harmful to an animal.** The cranes are watched, not chased; the horses are never startled into a run. Nothing
  here uses the stalk errand (`src/errands/stalk.js`) [E].
- **Cut: the cairn as an interaction.** It is a view and a landmark (section 4.4).
- **Fence: the width.** The walkable box is **400 x 240 m (est.)** in the picture, but slice 1 must *measure* the cat's pace and the bare-rung
  view, then fix the box between **300 x 180 and 400 x 240 m**. If a child's walk to the farthest hollow takes over about 90 s of plain walking
  (est.), shrink it.

**When to say no instead.** (a) If the iPad 7 reading in slice 1 shows the fog-exempt sky layers do not hold the premise (the far place has to be
visible from the start point), the world is just a big empty field and **should not be built**; spend the days on a Savanna that reuses a herd.
(b) If the owner does not want the cairn shown at all, still build: the world stands without it (it is one of three "far places").

## 1. What it is, in one paragraph

A wide green steppe under a big sky. Rolling grass runs to a pale far horizon; a low blue-grey ridge sits at the very edge. In a shallow fold near
where the cat arrives stand **three round felt tents**, white and low, with a thread of smoke from each roof and a rack of red felt between them.
Far off, past a slow river with one wide bend, a **herd of horses** moves in a loose group, and over it hangs a column of dust you can see from the
camp. Two **far hollows** hold a lone tree and a spring; a **stone cairn** sits on the rise with a strip of blue cloth in the wind. Cranes cross
now and then. A camp cat, **Felt**, wants to know where the herd went. The cat follows the dust, follows the birds, climbs the rise to see, and
at dusk walks home by the sun to the glow of the tent.

## 2. How it differs from the nearest open-land worlds (one paragraph, then a table)

**The Savanna** (`2026-12-09-sunset-savanna-design.md`) is a place full of things: a 110 m box with a rock to climb, a watering hole in the middle, three herd
species, a lion cub, a dust storm and four jobs, so the next thing is always about 30 m away. **The Dune Oasis** (`2026-12-09-dune-oasis-design.md`)
is mostly a sled run retuned for sand (its own verdict: "resembles Snowville mechanically"). **The Steppe** has a 3-4 times larger box, **one**
herd species, no climb and no ride; its mechanic is **going to something you can see but cannot yet reach**, and **finding the way back**. A child who
plays the Savanna is nearly always doing something within 40 m; a child on the Steppe spends most of the walk with nothing near her.

| | Moor (built) | Sunset Savanna (design) | Dune Oasis (design) | **The Steppe** |
|---|---|---|---|---|
| Source | `src/world/moor.js:70` [E] | savanna design section 2 [E] | dune design section 1 [E] | this doc |
| Walkable box | 100 x 100 m | about 110 x 110 m | about the Moor's | **300-400 x 180-240 m (est.)** |
| What is near | tors, heather, rivers, camp | hole, kopje, herds | oasis, dunes | **almost nothing** by design |
| Animals | rabbits and prey the cat stalks | three herd species that ignore the cat | camels or similar (draft) | **horses in one herd, cranes, one lark-like bird** |
| Main verb | clan life, fights, rivers | sneak, climb, lead a herd | sled run | **follow a far cue; walk home by the sun** |
| Ride | none | none | sled | **none** |
| Climb | tors | the kopje | dunes | **one broad rise** (a walk, no climb, no leap) |
| What it asks | explore the camp | notice the herd | go fast | **notice the sky** |

**Overlaps and the answer.** The herd walker (a leader plus followers on a seeded route, three levels of detail) is the same piece in both the Savanna
and the Steppe (savanna design section 5a, [E]): build it once, as a shared module (`src/world/herdwalk.js`, est.), and pick the order in
owner item 4. The Steppe uses **one species and no near-detail shaded animals beyond 12**, so it is the smaller user.

## 3. The place (pictures: `plan.png`, `wide.png`)

### 3.1 Layout

North up (north is -z, east is +x, the Farm's convention, `farm.js:22` [E]). Walkable box **400 x 240 m** x 0..400, z 0..240 (picture; est.,
see section 0 "Fence").

| Thing | Where (x, z) | Size | Notes |
|---|---|---|---|
| **Camp and spawn** | (70, 190) in a shallow fold (1.5 m dip) | three felt tents, 6.4 m across at the base each (est.), 3 m tall; a felt rack of 4 m | the home base and the arrival signpost (the generator places it) |
| **The river** | a slow S-bend from the north edge to the south-east | 8 m wide, shallow ford of flat stones at one point; swimmable in the bend | the place's only water; the herd drinks at the bend |
| **The herd** | at the river bend (190, 112), then loops over 55 m | 12 near animals + 60 mid cut-outs (section 6) | sixteen to eighty animals in view at most |
| **Far hollow A** | (120, 40) | a lone tree, a spring 5 m across | one of the three far places |
| **Far hollow B** | (250, 190) | a lone tree, a spring, a flat stone | one of the three far places |
| **The cairn on the rise** | (330, 55) on a broad 6 m rise | stones 2 m high, cloth on a 3 m pole | a view; nothing to press (section 4.4) |
| **Horizon** | past the box | a painted far card: a low blue-grey ridge, as `MOOR_HORIZON` does (`moor.js:185`, kind `hills`) [E] | no wall; the edge is grass and sky |
| **Edges** | the box edge | a band of taller dry grass, then a long soft slope up out of the world | the cat is turned back by the ground, never by a fence |

All distances (est.). The camp-to-hollow legs are 110 to 210 m; the camp-to-cairn leg is about 280 m. Each leg is a place the child **sees first**, then walks to.

### 3.2 How a world with nothing in it stays interesting

1. **Three scales of "far":** the herd (130 m), the hollows (110-210 m), the cairn (280 m) read as near, middle and far, so a child chooses a goal.
2. **Something is always moving in the sky:** cloud shadows, cranes, the dust column, the smoke, the cloth in the wind (the game's cloud layer
   already exists: `src/render/clouds.js`, with an unfogged material at `:591` [E]).
3. **The ground changes slowly and obviously:** three tints (a pale dry rise, a green river flat, a yellow-grey fold) so a child can say "the
   yellow bit". The grass reads the area's own tint hook (`GRASS_HOOKS`, `src/world/areas.js:5-7` [E]).
4. **Tracks.** A path of flattened, bent grass (vertex colour, not geometry) leads from the camp toward the herd; a second faint one to a hollow.
   The track is a gentle suggestion, not an arrow (the owner's goal-arrow rule: the world leads, no arrows, memory "Goal arrows").
5. **A dip and a rise** break the sight lines so some far places are "behind the hill" until you top it.

### 3.3 The sky is the set (picture: `dusk.png`)

The sky is where the money goes. It reuses the dusk machinery (`src/render/dusk.js`, `src/render/sky.js` [E]; their materials set `fog: false`
at `dusk.js:181`, `nightsky.js:184`) and the cloud layer. Four moments, set by the **story stage** (not a clock, so nothing runs out): morning
(low sun, long shadows), noon (high, short shadows), late afternoon, dusk (the sun low on the right, the tent glowing). A reduced-motion walk shows
the sun and clouds still, and the dust column as a fixed column.

### 3.4 How "far" is drawn, and the bare rung (the premise's risk)

- On the full rungs the fog is the game's usual haze; the far card gives the ridge and the grass reads out to the fog's far edge.
- On the **bare rung** `fogFar` is capped at **85 m** and `grassRadius` is 3.5 m (`quality.js:291,295`) [E]. Anything fogged is gone at 85 m, so
  a far hollow, a cairn at 280 m and a herd at 130 m **cannot be seen** unless they are drawn as **unfogged** things. Therefore:
  - **the dust column, the bird, the smoke and the sun are `fog: false` sprites** on a fixed-radius dome (like the cloud layer, `clouds.js:591`);
  - **the cairn and the lone trees are drawn twice:** the real mesh, and a one-quad silhouette on the far card that fades out as the real mesh
    fades in by distance (the tree fade pattern, `src/treefade.js`, [E] named in the savanna design 5a);
  - **the far herd** is a pooled `Points` draw, which `render/baregate.js` drops on the bare rung (savanna design 5a item 3, [E]); on that rung the
    dust column alone says "the herd is there".
- **Slice 1's gate:** the owner's iPad 7 rig reads frame time with a bare plain, the sky layers and 60 mid cut-outs. If the bare rung cannot show
  the dust column and one far silhouette from the camp, **stop** (section 0, "When to say no").

## 4. What the cat does there

### 4.1 The signature verb: go to the far thing, and find the way home

There is no new movement. The cat walks. The new piece is a **far-place beacon** system (a pure module, section 6): each far place has a
beacon (a dust column, a bird's flight, a cloth in the wind) that is visible from a wide ring, and an **arrival circle** (6 m, est.). Walk into the
circle and the place "wakes": the herd looks up, the cranes settle, the cairn's cloth lifts. Nothing is collected and nothing is timed.

### 4.2 Walk home by the sun (picture: `dusk.png`)

The sun's side is chosen **by the walk's seed** and then fixed for the walk (never a clock), so a child can learn "the sun stays on my right
when I go home". The camp's smoke and one lit tent are fog-exempt sprites, so **home is always visible from anywhere in the box at dusk** (even
on the bare rung). The sun is a hint; the smoke is the guarantee. A child who ignores both is still never stuck (4.3).

### 4.3 Never lost, never stuck

- The smoke column is drawn above the fog line, so the camp is **always in sight** in daylight too (a thin column from the first stage).
- The story's cue language applies (`2026-12-08-cue-language-design.md`, quoted in the Polder design section 5 [E]): the head turn after 10 s,
  the **Pillar** after 20 s or when she meows, the **Map pin** while a step is open, one line from Felt on the second ask, **Twinkle** on a thing
  to take or use, a **Celebration** and never gold stars.
- **A quiet "Back to camp"** after a long walk: the exact form depends on what the walk's existing menu offers. I did not find a "Go home" string
  in `src` (`grep -rl "Go home" src`, 2026-12-10, no hits) [E], so slice 3 must check whether the existing home affordance already works in this
  world; if not, a "Back to camp" (a fade and a place at the tent door) is proposed, usable at any time, never a penalty.
- Pure test: a seeded sweep proves every point in the box is within sight of the smoke column on the full rungs.

### 4.4 The cairn: a quiet landmark (picture: `cairn.png`)

A stack of flat stones about 2 m high on the rise, with one strip of blue cloth on a pole moving in the wind. **That is all it does.**

- It has **no prompt, no pickup, no ring to walk round, no offering, no song, no name**. The cat may sit near it like any rock on a rise.
- It is scenery in the sense that the camp's tents and the horses are scenery: seen with respect, not played with.
- The story uses the **rise**, not the cairn: the cat climbs to the top to look over the world (stage 3), and the cairn is simply there.
- No religious or spiritual claim appears in player text. If the owner prefers (item 2), the cloth becomes plain undyed felt.
- Not a prop for the "wear / collect" systems: no found outfit and no keepsake sits on or beside it.

### 4.5 The other verbs (all existing kits)

| Verb | Where | Kit |
|---|---|---|
| Walk and trot | everywhere | the existing walk |
| Wade and swim | the river | `src/world/water.js` as the Moor's rivers [E] (`MOOR_WATERS`, `moor.js:126`) |
| Sit and look | the rise, the hollows, the tent door | the existing rest |
| Photo | anywhere | `src/game/photo.js` [E, savanna design section 5] |
| Watch the herd | the bend | herd rules (section 6): the herd ignores a calm cat, and **never** runs from one |

## 5. The arc: "Where Did the Herd Go?" (Felt, four stages, one a day)

**Felt** (picture: not drawn): the camp's cat, a small cream cat the colour of felt with a darker grey saddle of fur, a thin silver collar. Quiet,
slightly vain about being the camp's cat, unhurried. Our own invention. **Name check:** `grep -rliw kettle` hits the Old House and others, so I did
not reuse a kitchen word; `felt` is used in `src` only as a material word (not verified one by one: slice 3 greps first). Supporting cast: the herd,
a foal (unnamed), cranes. **No people.**

**One line.** The herd moved at dawn and the camp does not know where; Felt wants the cat to find out and then to be home before the light goes.

| Stage | What she does (child-sized steps) | Cues |
|---|---|---|
| **1. The Dust** | (a) Talk to Felt at the tent. (b) The dust column rises far off. Walk toward it (110 m). (c) Reach the herd at the river bend; the horses look up, and go back to grazing. | Call ring from Felt; camera beat on the dust; Map pin on the herd; the Pillar after 20 s |
| **2. The Cranes' Way** | (a) Cranes cross the sky. Follow them toward hollow B (130 m). (b) Sit by the spring until the cranes land. (c) A foal drinks; it looks at her and goes back to the herd. | Camera beat on the cranes; Twinkle on the spring; a Celebration when they land |
| **3. The Rise** | (a) Climb the broad rise to the cairn's side. (b) Look: the whole world is visible; the camp's smoke is a thread and the herd a dark shape. (c) Sit until Felt's call comes across the grass, faint. | the Map pin on the rise; the head turn at the top; a Celebration |
| **4. Home by the Sun** | (a) It is dusk: the sun sits on the right. (b) Walk home with the sun on the right shoulder. (c) The lit tent, the smoke and Felt at the door. | the smoke and the lit tent as the beacon; the Pillar after 20 s on the camp; a closing Celebration |

All steps can be done in any order within a stage and nothing times out; if a stage is not finished, the next walk resumes it (a `placestory` record,
the shape the other places use, `src/placestory/list.js` [E]). Words in both word sets (`src/clanwords.js`, `src/offclanwords.js`) [E]; the place uses
no Warriors-series words and no foreign-language word without owner item 7. Words lint as the other places do.

## 6. What it reuses, and what is new

**Reuses:**
- Ground, tint and grass hooks: the Moor's heightfield build and `tintGround` (`src/world/dressing.js`), `GRASS_HOOKS` (`src/world/areas.js:5-7`) [E].
- Water: `src/world/water.js` as the Moor's rivers use it [E].
- Sky: `src/render/dusk.js`, `sky.js`, `clouds.js` [E].
- Perch/leap seat for the rise's top: none needed (it is a walk).
- Cues, story and jobs: the cue language and `placestory` pattern [E].
- Herd levels of detail and pooled `Points`: the Savanna's design (section 5a) and Snowville's folk (`src/world/snowvillefolk.js:1-3`) [E].
- The photo mode [E].

**New:**
- **`herdwalk.js`** (shared with the Savanna): a leader plus followers on a seeded route, three LOD levels (near 12 shaded, mid 60 cut-outs, far dots).
  Pure route; the picture follows it, never the other way.
- **`farplaces.js`** (pure): the far-place list, beacons, the arrival circle, "is the camp in sight from here". Tested alone.
- **The unfogged far layer:** the dust column, bird, smoke and the cairn/tree silhouettes as `fog: false` quads on a far dome.
- **The tent drawing**: a round felt tent, lattice wall and roof cone, one merged shape of about 300 triangles (est.).
- One horse shape (about 110 triangles, est.), one crane (about 120, est.), one lark-like bird for ambience.

## 7. Cost table (all lazy)

Existing rows for scale (`test/fixtures/area-budgets.json`) [E]: Moor 450 / 380 / 70,000; Farm 280 / 210 / 62,000; Snowville 6 / 3 / 47,400;
Jungle 9 / 4 / 55,900; Crystal 13 / 2 / 22,200 (meshes / casters / triangles).

| Piece | Meshes | Casters | Triangles (est.) |
|---|---|---|---|
| Ground heightfield (5 m grid over 400 x 240 m = 3,840 quads) | 1 | 0 | 7,700 |
| Three tents + felt rack | 2 | 4 | 1,100 |
| River ribbon + ford stones | 2 | 0 | 700 |
| Two lone trees (merged) + hollow stones | 2 | 2 | 900 |
| Cairn + pole + cloth | 1 | 1 | 400 |
| Near herd (12 horses, instanced) + sheep mass (merged) | 2 | 2 | 1,900 |
| Mid herd (60 cut-outs, 8 triangles each, instanced) | 1 | 0 | 480 |
| Far card (ridge) + far silhouettes | 2 | 0 | 200 |
| Sky layer: sun disc, dust column, smoke x3, bird (fog-exempt quads) | 5 | 0 | 50 |
| Cranes (3, instanced) | 1 | 0 | 360 |
| Grass: the shared system (not counted here; it reads `GRASS_HOOKS`) | (shared) | | |
| **Total (est.)** | **about 19** | **about 9** | **about 13,800** |

**Proposed row in `test/fixtures/area-budgets.json`** (a new row; no existing row raised): **meshes 30, casters 14, triangles 20,000** (est.), until slice 1 measures
and re-sets it at measured +12%. Draws before life: about 12 main pass, 6 shadow pass (est.). Triangle cheapness is the point of this world: its cost
is **screen area and overdraw of one huge ground and sky**, so the iPad 7 (graphics-bound, `world-pack-ideas.md:23` [E]) is the thing to measure, not triangles.

**Grass:** `docs/beauty-backlog.md` and the triangle caps make grass **shader or instanced only** [E]; this world adds no per-blade meshes, only the
area's tint and its own tuft bands in vertex colour.

**Start-up and chunk (all lazy):**
- **Start-up growth: about 0 (est. under 0.2 kB)**: a loader line in `src/world/areas.js` and a switch line in `src/devworlds.js` only. The start-up figure is
  **625.93 kB with 0.5 kB slack** (`test/fixtures/startup-kb.json`) [E]; the **720 kB ceiling** is not touched (headroom about 94 kB). `npm run headroom` decides.
- **Area chunk: about 30-45 kB gz (est.)**, under the 110 kB area ceiling (`AREA_GZIP_CEILING_KB`, `scripts/buildjson.mjs:54`) [E]. A `STAGED_AREAS` row
  (`scripts/buildjson.mjs:118`, ceilings 65 per stage / 150 total, the shape Reef and Market use) holds the herd and the story in a later stage.
- **The generator:** `scripts/newworld.mjs` is **not on main** in this checkout (`ls scripts/newworld.mjs`: no such file); the Polder design says it
  is on PR #560's branch. If it has not landed by slice 1, slice 1 writes the lines by hand from `docs/new-world.md`.

## 8. The ?switch and the lines to add (drafted; this PR adds none)

**Id `steppe`, switch `?steppe=1`** (a developer switch, the generator's convention).

**`features/worlds.json`, slice 1** (`docs/new-world.md` "The row"):

```json
{
  "budget": "staged", "flag": null, "gate": null, "id": "steppe", "jobs": null, "map": null,
  "modules": ["src/world/steppe.js"], "nameKey": null, "region": null,
  "storyPlace": false, "storyRecord": null, "walksKey": null
}
```

**At release (slice 4)**: `jobs` `"src/jobs/places/steppe.js"`, `map` `{ "node": "steppe", "table": "TOWN_PLACES" }` (reached from the Moor's side,
a long road, `GATEWAYS` in `src/worldmap.js` [E, `docs/new-world.md`]; [J] a far-away place suits a gateway at the Moor's open edge), `region` `"wild"`
(with the Moor, `src/regions.js:28` [E]), `nameKey` `"CATALOG.areas.steppe.name"`, `storyPlace` true, `storyRecord` `"steppe"`, `walksKey` `"steppe"`,
plus every hand table in `docs/new-world.md` "The hand tables the test checks".

**`features/editions.json`, slice 1** (the generator's shape) [E]:

```json
{"id":"world-steppe","kind":"feature","desc":"The Steppe (an open-sky grassland world, slice 1: the place only)","switches":["?steppe"],"default":"off; ?steppe=1 starts a solo walk there (a dev switch, not in the menu)","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not built"}
```

At release it becomes a `kind: "place"` line in the shape of `place-snowville` (`features/editions.json:18`) [E], default "off until the owner has seen the pictures; then on".

## 9. Build order: four finishable slices (about 14 builder-days, est.)

Each slice ends in something a child can walk and the owner can look at, and ships behind `?steppe=1` until slice 4.

| Slice | Name | What it is | Days (est.) | Done when |
|---|---|---|---|---|
| **1** | **Layout** | ground, river, camp (three tents, rack), rise and cairn, hollows, far card, sky layers with the sun; spawn, bounds; no animals | 4 | the never-stuck sweep passes (every point reaches spawn); area row measured and re-set; **the iPad 7 bare-rung reading shows dust + one far silhouette from the camp**; four pictures (wide, camp, plan, dusk) from the real build; the gate in section 3.4 |
| **2** | **Life** | `herdwalk.js` (shared with the Savanna), horses (3 LODs), sheep mass, cranes, dust and smoke, the cloth in the wind, ambient sound | 4 | seeded herd route is identical on two runs; the herd never enters deep water; reduced motion holds the herd still; frame time re-read |
| **3** | **Story** | `farplaces.js`, Felt, four stages, three jobs (follow the dust, the cranes' way, home by the sun), cues | 4 | each job reaches `done` in a scripted run; "Back to camp" works at any time; words lint in both sets |
| **4** | **Release** | manifest and editions lines, catalogue, map road, save step (section 10), place picture, flag-on decision | 2 | `test/worldmanifest.test.js`, `test/editions.test.js` green; the owner has seen the pictures |

## 10. Save keys (a proposal only; nothing is changed here)

- **Slices 1-3: none.** A solo `?steppe=1` walk adds no catalogue row, no map place, no gate, no walks key, no save change.
- **Slice 4 (the owner's yes, item 6):** `walks.steppe` in `defaultState().walks` (`src/progsanitize.js`; without it "the walk count becomes `NaN`
  for good", `docs/new-world.md`) and `'steppe'` in `STORY_PLACE_IDS` (`src/placestory/save.js`) [E]. If the owner's save step for three world ids (decided
  2026-12-10) has room, this key rides it; otherwise it is its own step with the new `docs/save-format.md` entry equal to the previous one byte-for-byte
  plus the new keys.
- **Not planned (each would be "save change: the owner's yes"):** a keepsake (a feather, a bell); a remembered sun side; a saved herd position.
- The frozen `test/fixtures/flat-trace.*.json` stay byte-identical; nothing here touches them.

## 11. Care and safety (a children's game, public repository)

- **No real person, family or named place.** "Inspired by" is for this document; in the game the place is called what the owner picks (item 7).
- **No ritual shown as play.** The cairn is a view (4.4). No ceremony, no prayer, no blessing, no offering mechanic, no music made to sound sacred.
- **No hunting, no harm.** Cranes and horses are watched; the herd does not run from the cat and cannot be chased.
- **No stereotype.** No costume dress-up of the cat in "traditional" clothes (no found outfit here), no people, no accents in words.
- **Music:** an ordinary sparse wind-and-bell theme (the game's own `src/musicthemes.js` pattern [E]); no copying a named living tradition.
- **Pictures** show only what a build could draw. The mock-ups are paintings of layout, not final art.

## 12. Recommendation, one line per decision

| # | Decision | Recommendation |
|---|---|---|
| 1 | Build it? | **Build with changes**; slice 1 is a gate (section 0). |
| 2 | Cairn with blue cloth | Keep as scenery with no interaction; owner may swap the cloth for plain felt. |
| 3 | Box size | Measure in slice 1; 300 x 180 to 400 x 240 m. |
| 4 | Far cues on the bare rung | Fog-exempt sky layers; stop if the iPad 7 reading fails. |
| 5 | Order vs the Savanna | Whoever is first writes `herdwalk.js`; the second imports it. |
| 6 | Horse riding | No, never in this design. |
| 7 | People | None shown. |
| 8 | Save step | Slice 4; try to ride the three-world-id step. |
| 9 | Name and words | "The Steppe", Felt, "felt tent"; owner approves any foreign word. |
| 10 | Budget row | New row 30 / 14 / 20,000; re-set at measured +12% after slice 1. |
