# Lavender Valley: a summer hill of purple rows, bees and a stone farmhouse (design only, 2026-12-10)

Lane E7 (future world planning), job `world-plan-lavender-valley`. Docs only: nothing in `src/`, `features/`, `scripts/` or `test/` changes.
The place is our own invention, inspired by hill farms in southern France in general: no real named farm, village, person or brand.
Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck. **Nothing in it can hurt the cat** (no water to drown in,
no drop, no sting, nothing to flee from).

Tags: **[E]** read in code or a doc this session (file named), **(est.)** my estimate, not measured, **[J]** my judgment.
Pictures: `tools/verify/lavender/*.png`, drawn by the throwaway page `tools/verify/verify-lavender-mockups.html` with
`scripts/record-page.mjs` and the headless Chrome shell. The page is named `verify-*.html` so `.gitignore:23` keeps it out of the repo (the brief's
`lavender-mockups.html` would not have matched that pattern); the pictures are ignored by `.gitignore:76`. They are **flat 2-D paintings of layout,
sizes and mood, not the game's renderer or final art**.

Searched first: `grep -ri lavender|provence docs src` finds only unrelated colour words (`src/world/marshlife.js:364`, `docs/VISUAL-PASS.md:2062`) [E].
`docs/research/2026-12-08-world-pack-ideas.md` has no bee, hive, honey or lavender entry (grepped, 2026-12-10) [E]: nothing here repeats it.

## OWNER READ REQUIRED BEFORE ANY BUILD

**Do not start a builder on this from this document alone.** `test/fixtures/ops/lanes.md` lists "new worlds or places (Great Outdoors)" under
"never start these (owner)" (quoted by `2026-12-09-andean-terraces-design.md`, top) [E], and this brief itself says "no new worlds or places".
The owner must read and answer:

1. **Verdict (section 0): build with changes, and after the Tulip Polder's rows exist.** Yes to the place, as the *smaller, calmer, hill-and-bee sibling*; the
   signature verb (sit still while bees settle) is new and cheap, but the place has no ride and no tall landmark, so it is a quiet world, not a showpiece.
2. **A new "stillness" rule (D3).** The patience job needs the game to notice that the cat is *still*. The existing `listen` step counts time since the step
   began, not stillness (`src/jobs/kinds.js:43`, `src/jobs/live.js:330`) [E]. It is one small pure function, but it is new job machinery.
3. **A save step at slice 3 only, not yet approved (section 9).** `SAVE_FORMAT` 12 to 13 for `walks.lavender` and a story record. The owner's earlier
   "approved in principle" covers the worlds named then, not this one. **Slice 3 waits for the owner's yes; slices 1 and 2 touch no save.**
4. **Bees in a children's game (D5).** They are friendly by design (no sting, no chase, no fear, no health), but a child with a bee fear may not want a
   hum. A "Quiet hum" setting is proposed (the game has a sound settings screen; **verify where** before promising it).
5. **Order against the Polder and the Hollow (D1).** If both rows-of-flowers worlds are wanted, build the row system once, in whichever comes first.
6. **No person but one.** The farmer's apprentice is a fictional drawn figure from the people kit (`src/people/`), unnamed; the farmer is never shown.
   No real person, no portrait.

## 0. Should we build it? Verdict: **build with changes**

**Yes, as a small place, after the Tulip Polder's field system exists or by building that system first (D1).** Reasons:

1. **It is the world of *smell and sound*, which no place has.** The Greenhouse has one bee loop in front of the cat on a flag (`greenhousecreatures.js:6,146`)
   [E] and butterflies; nothing is *about* sound and scent. Here the hum is the compass: it swells toward the hive and dips away from it, and the purple
   rows ripple where bees work. Sound made visible is the whole pitch.
2. **Summer and warm light are missing.** The Polder is spring, Snowville winter, Harvest Hollow (`2026-12-09-harvest-moon-design.md`) autumn.
   Lavender country is the *drowsy high-summer afternoon*: gold light, long shadows, cicadas.
3. **It is cheap for what it is.** No water (so none of the water planes, swimming, wading or boat code), no ride, no tall interior, no new movement:
   terraces use stairs and ramps. The risk is only the row renderer, which is shared work (section 7).
4. **It is the lowest-risk place to put a *patience* verb**, which the job set lacks: every job today is find, carry, follow, hunt or lead [E, `kinds.js`],
   and the Great Outdoors review calls those worn thin (as the Polder design quotes, its section 6).

**The changes** (what this verdict cuts from the brief):

- **Cut: a walkable hilltop village.** It is a painted horizon card only (far, small, with a bell tower). A walkable village is a second place.
- **Cut: the farmer, any named person, any dialogue.** The apprentice is seen at work; her/his "speech" is a Call ring and a bell (cue language), not text.
- **Cut first if the budget bites: the bridge's walkable stream bed.** The bridge can arch over a stony path nobody needs to walk; the bed is decor.
- **Rows never collide.** A child steering a cat down 60 cm aisles is frustration; rows are walk-through plants that rustle and puff scent. (Section 4.)

**When to say no instead.** If the owner would rather spend a new-world slot on something with a ride or a landmark, say no: this place is a *breather*, and
a world list of only breathers is flat. If the Polder is built first and its rows look the same from the path, the Valley's reason shrinks to "bees and hills";
then park it behind the Great Outdoors pack. Effort **about 10 builder-days (est.), M-small**, in three slices (section 10), about 8 if the Polder's row
system already exists.

## 1. What it is, in one paragraph

A steep green valley in high summer, always a late, warm afternoon. Three stone-walled terraces climb north; long curved rows of lavender follow their
contours, so from the lower terrace the valley looks like a purple hand-drawn contour map. A low stone farmhouse with blue shutters sits on the middle
terrace, a drying barn with open sides and hanging purple bunches on the top one. A dry stream runs down the middle under a small arched stone bridge;
its bed is stony and shallow, never water. Far up the north horizon a hill village with a bell tower sits in the haze. Bees work the rows all day.
The farmer's apprentice cuts bunches in the far rows; the cat follows the bees to a hive the family has lost track of, carries bunches to the barn, and learns
to sit still while the bees settle on a row. The day ends at golden hour on a bench that looks at the village.

## 2. How it differs from the nearest places (and the Tulip Polder paragraph)

**Versus the Tulip Polder** (`2026-12-10-tulip-polder-design.md`, section 2; the nearest design, also "rows of flowers"): the Polder is a **flat table under
a huge sky**: straight stripes, **water lines** (ditches, a canal, a river), one tall **windmill** with a ride inside it, spring, wood and storks. The Valley is
**a bowl of hills**: *curved* contour rows climbing three terraces, **no water at all**, **bees instead of a machine**, summer gold instead of April green,
dry stone instead of wood, and no landmark to climb. They share the *idea* of coloured rows and, if wanted, one row renderer (section 7); they differ
in terrain, motion (a mill's sails against drifting bees), sound (wind and canvas against hum and cicadas) and what you do (ride a gallery against sit still).
They do not compete: the Polder is a first-visit spectacle, the Valley a place to return to when she wants quiet.

| | Appletree Farm | Greenhouse | Andean Terraces | Tulip Polder | **Lavender Valley** |
|---|---|---|---|---|---|
| Source | `farm.js:1-30` [E] | `greenhouse.js:1-9` [E] | `2026-12-09-andean-terraces-design.md` [E] | `2026-12-10-tulip-polder-design.md` [E] | this doc |
| Land | flat farmyard | floors under glass | five stacked terraces in mist, a rope bridge | dead flat polder, a dyke | **three terraces, curved rows, dry stream** |
| Plants | 8 flower patches (`area-budgets.json`) [E] | potted, indoors | crops on walls | striped tulip fields | **lavender rows to the horizon, olive, cypress** |
| Water | pond | koi pool | none | ditches, canal, river | **none** |
| Small life | cow, goats, hens, butterflies (`farm.js:509`) [E] | koi, butterflies, a bee loop | llamas, vizcacha, condors | lambs, storks, ducks | **bees (the point), butterflies, a lizard, swallows** |
| Verb | cow ride, barn | gardener jobs | herd the llama | ride the mill's gallery | **follow, carry, sit still** |
| Mood | morning, busy | glass, bright | mist, altitude | April morning | **drowsy gold afternoon** |

**Honest overlaps:** the Terraces share *terraced hill and stairs* (the walk-flood test and stair builder can be reused, section 7); the Farm shares *carry
things to a barn* (its kitten carry, `jobs/places/farm.js:47-55`) [E]. The Valley's carry is bunches of flowers, not a kitten, and it is the *second* of
three verbs, not the headline.

## 3. The place (picture: `plan.png`)

North up (north is -z, east is +x, the Farm's convention, `farm.js:22`) [E]. **Walkable box 100 x 90 m (est.)**, x -50..50, z -45..45, the size of the
Moor (100 x 100, `moor.js:69-70`) [E] and the Terraces (80 x 72) [E].

| # | Thing | Where (x, z) | Notes |
|---|---|---|---|
| | **Spawn** | (44, 40), SE corner, on the cart track | the generator's arrival signpost |
| | **Terraces** | T1 valley floor z 15..45 (y 0); T2 z -12..15 (y +1.3); T3 z -45..-12 (y +2.6) (est.) | risers are 1.3 m dry-stone walls; **a stair or ramp in each wall at four places** (so no leap is ever needed) |
| | **The dry stream** | x about 0, north to south, 4 m wide, bed 0.8 m below the terraces, with ramps | pebbles and a few dry-grass tufts; **no water**: the one thing that cannot hurt her |
| **1** | Stone farmhouse with blue shutters | (32, -4) on T2, a courtyard with a well, a plane tree and lavender pots | the first stop; the apprentice's tools |
| **2** | Drying barn | (-30, -26) on T3, 14 x 9 m, open sides, racks of purple bunches | the carry's destination; the barn smells (a haze) |
| **3** | Stone bridge | (1, 10), arched, 6 m span | the cart track crosses; the bed under it is decor |
| **4** | The hidden hive | (-44, 36), an old olive tree with a hollow, behind a rosemary hedge and a low wall | the bees lead her round the hedge; never in view from the spawn |
| **5** | View bench | (20, -40) on T3, facing the village | where the story ends at golden hour |
| | Hilltop village | far north, beyond the box | a painted horizon card only (section 7) |
| | **Edges** | cypress rows, olive terraces, a low dry-stone wall, a rosemary hedge; north is the high hill; never an invisible wall | the Moor's horizon pattern (`moor.js:185`, as the Polder doc quotes it) [E] |

**The 3-4 spots worth walking to:** the farmhouse, the barn, the bridge and the hive. Each is a different height or direction from the others, and from the
view bench you see the whole valley.

**Paths.** A sandy cart track from the spawn climbs by the bridge to the farmhouse and on to the barn. A second, thin path (the bees' own) is *never drawn*:
it is where the bees go. A loop from the spawn, hive, bridge, farmhouse, barn and back is about 350 m (est.): about 4 minutes at a trot.

**How the hills stay interesting.** Three heights to see from; curved rows that lead the eye like a contour map; the far village as the one thing to walk
"toward"; moving things on a still afternoon (bees, butterflies, swallows, cloud shadows if the layer has them, **verify in slice 1**); and one colour that
never changes, so the place reads at a glance. The golden-hour picture (`golden.png`) is the mood bar.

## 4. What the cat does there

### 4.1 The signature: stillness (picture: `patience.png`)

**Sit still.** At a marked row (a slightly brighter strip of lavender and a hum) the cat sits. While she stays still (her speed under a small threshold, no
button; **est. 0.15 m/s**), bees drift down from the air and **land on the row**, a few every second; the row brightens and the hum deepens. After about
**12 seconds of stillness (est.)** the whole row is settled and a bee lands on her paw; the hum resolves into a chord and the step is done. If she
moves, the bees lift and hover; stillness picks up again where it was, the counter eases back, **nothing fails and nothing is lost**. There is no clock
shown: the row *is* the meter (more bees, warmer glow, deeper hum).

This is new job machinery: a `still` step kind (pure: facts `cat.speed`, a counter, a decay), `src/jobs/kinds.js`'s shape [E]. A `listen` step cannot do it
(`kinds.js:43` checks only `within(...)` and `f.secs`, and `f.secs` is time since the step began, `live.js:330`) [E]. **Verify in slice 2** how the
live runner reports `cat.speed` while sitting (the avatar's idle pose is driven by `session.idleTime`, `avatar.js:238-245`) [E].

### 4.2 The other verbs (all existing kits)

| Verb | Where | Kit |
|---|---|---|
| Follow the bees to the hive | farmhouse garden to the olive tree | the `follow` step with a mover (`kinds.js:69`) [E]: bees drift ahead along a route and **wait when she lags** (the Farm's mum cat does this, `jobs/places/farm.js:28-36`) [E] |
| Carry a cut bunch to the barn | the cut rows to the barn's racks | the `carry` step (`kinds.js:61`; the Farm uses it with `itemKind` and `autoDrop`, `jobs/places/farm.js:47-55`) [E]; a bunch needs a prop mesh, `itemmeshes.js` [E] |
| Walk through the rows | everywhere | **non-colliding plants**: a rustle sound, a puff of scent (a few sprites, the grass kit's pattern, **verify in slice 1** that `grass.js` can take a kind) |
| Cross the dry stream | the bridge or the bed | plain walking on the ramps; the bed is shallow and stony |
| Sit and look | the view bench | the existing rest |

**Sound made visible**, the place's one conceit, in three small tricks, each tiny and testable alone:
1. **The hum compass.** A pure function `humAt(x, z)` gives a volume from the distance to the nearest bee group; it drives a quiet loop and a faint
   ring pulse on the nearest row. Follow the loud side.
2. **The row ripple.** Where bees are, lavender heads dip and rise in a slow wave (a vertex-shader sway on the instanced near pool, the same as any grass sway).
3. **Visible scent.** Warm purple haze drifts at the barn and over the sunniest row (sprites, no particles library).

**Friendly bees, rules**: they never approach her face quickly, never "attack" or chase, never sting or damage anything, and a bee *landing on her paw* is the
reward. No health, no fear animation, no scream or fear sound, nothing flees from them. A **"Quiet hum" setting** (D5) swaps the hum for a very soft one.
No clan or series words (`src/clanwords.js`, `src/offclanwords.js`): "bee", "hive", "lavender" are everyday words in both sets.

## 5. The arc: "The Slow Afternoon" (four stages, one a day)

**One line.** The family has lost track of its hive and the lavender is blooming; the cat helps the apprentice cut and dry the bunches, finds where the
bees have moved, and learns to sit still while they come back. The day ends at golden hour on the view bench.

No named cat is required: the cat *is* the player's own. The apprentice is a drawn, unnamed figure (**no real person**) who cuts rows in the distance, rings
a small hand bell and waves. Cues use the cue language exactly (`2026-12-08-cue-language-design.md`: camera beat, head turn at 10 s, Pillar at 20 s or on a
meow, paw trail, Map pin, Call ring, Twinkle, Celebration) [E as quoted by the Polder design]; **no new mark**. Meow stays "asking for help".

| Stage | What she does | Cues |
|---|---|---|
| **1. The First Bunch** | Go to the farmhouse courtyard; the apprentice cuts a bunch and points to the barn; carry one bunch to the barn racks. | Call ring from the bell; Twinkle on the bunch; Pillar on the barn after 20 s; Celebration as the rack fills |
| **2. Where Did They Go?** | The hive is empty. Follow the bees from the garden through the rows, round the rosemary hedge, to the hollow olive tree. | Camera beat on the first bee; Twinkle on the lead bee; the hum compass; Pillar on the hedge after 20 s |
| **3. Sit Still** | Sit on the marked row until the bees settle, then a bee on her paw: the bees stay for the afternoon. | Twinkle on the marked row; Pillar after 20 s; a Celebration (the chord) |
| **4. Golden Hour** | Walk up to the view bench on the top terrace. The light goes gold, the village bell rings far off, the bees go home, the apprentice waves. | Call ring from the bell; Map pin on the bench; Pillar after 20 s; Celebration, then the credits-free fade |

**Rules kept**: one stage a day; nothing fails (a dropped bunch can be picked up again, a missed settle just waits); no toast from the arc; no player text
reaches HTML unescaped (`escapeHtml`, CLAUDE.md); no series words; no sibling contest (it is the same arc for both). After the story the bees stay in the
rows on every later walk and the jobs open (jobs wait for the story: `STORY_DONE_STEP`, `src/jobs/jobflag.js:48`) [E].

## 6. Place jobs (three, repeatable; checked against existing kinds)

The review found "carry the small thing, follow the small animal" worn thin (as the Polder design quotes it, section 6) [E]. So the jobs lean on the new verb:

- **J1 "Settle the bees" (`lavender-settle`)**: sit still on a marked row (the arc's stage 3 verb, daily). A different row each time (seeded by the walk,
  never a clock); a shorter first row, a longer fourth. *Can be done better*: stillness (a steadier sit settles faster), not a score. New: the `still` step.
- **J2 "To the barn" (`lavender-carry`)**: carry three bunches, one at a time, from the apprentice's baskets to the racks; the barn fills visibly and the haze
  deepens. Familiar (the Farm's carry). Keep it short; **the weakest job**, as honest as the review's complaint.
- **J3 "Which way is the hum?" (`lavender-hum`)**: a new small hive spot appears in a different corner each walk; find it by the hum compass alone (no arrow, no
  Pillar unless she asks). Follows bees by *sound*, so it is not the Polder's or the Farm's "follow the animal" in feel. *Cut first if the budget bites.*

Job words and keys follow `docs/new-world.md` ("What this test does not check": `JOBS_KEY`, `STORY_DONE_STEP`) [E].

## 7. Budget: triangles, meshes, draws, and the lavender rows

The rule is VISUAL-PASS section 0: **meshes are the scarce resource, triangles nearly free** (`test/budget.test.js` header: "tight on meshes, looser on
casters, loose on triangles") [E]. `docs/beauty-backlog.md`'s triangle caps apply: **the rows are never one mesh per plant**.

### 7.1 The rows (many small things)

About **3,400 m of row (est.)**: three terraces, about 60 percent planted, a row every 1.2 m. At 0.25 m between plants that is about 13,600 plants.
Three layers by distance (the Polder design's pattern, so they can be one shared system):

| Layer | What | Cost | How |
|---|---|---|---|
| **Far** | the rows painted as a **ground texture** | 0 triangles, 0 extra meshes | rows curve, so vertex colour would need a very fine grid (about 0.4 m, around 70,000 triangles for the floor: too many). **A baked canvas texture per terrace** (1024 x 1024, drawn from the plan once at load) on a coarse 2 m ground grid is cheaper (about 4,500 triangles). **Verify in slice 1** the load cost and the look at an angle on the iPad 7 |
| **Mid** | each row a low ribbon: two crossed quads with a lavender-spike strip | about 12 triangles per 8 m; 425 segments, about 5,100 triangles (est.) | **one merged non-casting mesh** for all rows (the Treehouse tufts, `area-budgets.json` treehouse note) [E] |
| **Near** (round her) | real sprigs: three stems of eight triangles | pool of 600 instances (est.), about 14,400 triangles drawn | **one `InstancedMesh`**, per-instance colour, re-placed as she walks (the Reef's kelp / moon hoops pattern; counted as one geometry in the budget file) [E]. Dropped on the bare rung; the mid ribbons stay |

### 7.2 The whole place (all est., measured in slice 1 and set at measured +12%, the Farm's and Market's ruling) [E]

| Thing | Triangles | Meshes | Casters | Notes |
|---|---|---|---|---|
| Ground (three terraces, stream bed, textures) | 4,500 | 1 | 0 | one heightfield |
| Dry-stone walls, stairs, ramps, field walls | 3,500 | (paint bucket) | | merged |
| Farmhouse, courtyard, well, pots, bench | 4,500 | (paint bucket) | 1 | merged |
| Drying barn, racks, bunches | 3,200 | (paint bucket) | 1 | merged |
| Stone bridge | 900 | (paint bucket) | | merged |
| Olives, cypress, rosemary hedge, plane tree (about 60) | 6,000 | 1 | 1 | tree bucket |
| Props, pots, baskets, fences, bench | 2,500 | 1 | 0 | noCast bucket |
| Horizon card (hill, far village, bell tower) | 600 | 1 | 0 | |
| Row ribbons (mid) | 5,100 | 1 | 0 | |
| Rows near (instanced) | 24 (14,400 drawn) | 1 | 0 | one geometry |
| Haze sprites and scent puffs | 200 | 1 | 0 | |
| **Built place** | **about 31,000** (45,000 drawn with the near pool) | **12** | **4** | |

**Life** (counted separately, as other places count theirs): **bees, 80 at most, one `InstancedMesh` of 8-triangle bodies (about 640 triangles, 1 mesh,
a billboard wing flicker in the shader)**; butterflies (the Farm's critter, `farm.js:509`) [E]; a lizard and swallows (a few hundred triangles); the
apprentice from the people kit (about 1,000, **verify** the kit's triangle count). About **2,500 triangles and 5 to 7 meshes (est.)**.

**Proposed row in `test/fixtures/area-budgets.json`** (new row; no existing row is raised): **meshes 16, casters 7, triangles 52,000 (est.)**, to be measured
and set at +12 percent in slice 1. For scale: Snowville 6 / 3 / 47,400, the Treehouse 6 / 2 / 63,500, the Farm 280 / 210 / 62,000 [E]; the Polder
proposes 20 / 8 / 52,000.

**The iPad 7** is graphics-bound (cpu about 7.5 ms of 40 ms in the Gorge, `world-pack-ideas.md:23` as the Polder design quotes it) [E]. The Valley is kind to
it: no water planes, no mirrors, open sky. Its risk is the **near pool**; it is dropped on the bare rung. Slice 1 ends with a frame-time reading before life is built.

## 8. Start-up and size

- **Start-up growth: about 0 (est. under 0.2 kB).** A lazy area chunk plus a stage; one loader line in `src/world/areas.js:91` (`AREA_LOADERS`) and the
  matching rows. The recorded start-up is **625.93 kB** with 0.5 slack (`test/fixtures/startup-kb.json`) [E]; the **720 kB ceiling** is not touched; `npm run
  headroom` decides.
- **Area chunk about 35 to 50 kB gz (est.)**, under the 110 kB area ceiling (`AREA_GZIP_CEILING_KB`, `scripts/buildjson.mjs:54`) [E]. The mini-world's
  story, jobs and the `still` step go in the stage. A staged row (`STAGED_AREAS`, `scripts/buildjson.mjs:118`) [E]: the Polder doc's `stageCeiling 65,
  totalCeiling 150` is the generator's; **`scripts/newworld.mjs` is not on `main` yet** (PR #560, it was not in this checkout) so the slice 1 builder either
  waits for it or writes the table lines by hand from `docs/new-world.md`.
- The **canvas bake** (7.1) is a one-off at area load, about 3 MB of texture per terrace in GPU memory at 1024 x 1024 (est.): measure on the iPad 7.

## 9. Manifest, editions, save (a proposal only)

**Id `lavender`**, switch **`?lavender=1`** (a dev switch). The manifest row as the generator writes it (shape from the Polder doc, `features/worlds.json`):
`budget: "staged"`, `modules: ["src/world/lavender.js"]`, everything else null at slice 1. At release: `jobs "src/jobs/places/lavender.js"`, a map node reached by a
cart road from the Farm (`GATEWAYS`, `src/worldmap.js`) [J], `region "suburban"` (with the Farm) [J, check `src/regions.js:26`], `storyPlace` true, `walksKey
"lavender"`. Every hand table in `docs/new-world.md` follows [E].

**`features/editions.json`**, at slice 1 (the generator's shape): `{"id":"world-lavender","kind":"feature","desc":"Lavender Valley (the summer world, slice 1: the
place only)","switches":["?lavender"],"default":"off; ?lavender=1 starts a solo walk there (a dev switch)","status":{...flag...,"swift":"missing"}}`.
**This PR adds none** (the brief forbids touching `features/`).

**Save: a proposal only. Slices 1 and 2 add nothing to the save.** At slice 3 the story needs `walks.lavender` (`defaultState().walks`, `src/progsanitize.js`;
without it "the walk count becomes NaN for good", `docs/new-world.md`) and a story record in `STORY_PLACE_IDS` (`src/placestory/save.js`) [E]. That is a **new
top-level shape inside the save**, so by `docs/save-format.md` it bumps **`SAVE_FORMAT` 12 to 13** in the same PR, with a new `test/fixtures/save-keys.json`
entry (the previous one byte-for-byte plus the new keys) [E]. **Not approved**: the owner has approved earlier worlds in principle, not this one. Not
planned, and each would be its own save change needing his yes: a honey jar or a lavender sachet to put in the den (a catalogue id); a saved best for the
sit; a remembered "which row". `test/fixtures/flat-trace.*.json` stay byte-identical: nothing here touches flat-ground physics (terraces use stairs and
ramps, no new movement). The jobs ride the existing jobs record [J, confirm in slice 2 that a new `JOB_PLACES` id needs no new key].

## 10. Slice plan (layout, life, story; behind `?lavender=1`)

| Slice | What | Size (est.) | Ends with |
|---|---|---|---|
| **1. Layout** | Generator or hand tables; `lavenderplan.js` (every number above, pure); three-terrace ground and texture bake; walls, stairs, ramps; farmhouse, barn, bridge, stream bed (static); trees, horizon card with the village; mid ribbons. Tests: a never-stuck flood on a 1 m grid (every walkable point reaches the spawn, **including every terrace via at least two stairs or ramps** and the stream bed); a budget row. | about 4 days (3 if the Polder's rows exist) | a picture sheet from the spawn, the bridge, the top terrace and a close-up of the farmhouse; owner's read of the golden light |
| **2. Life** | Bees, butterflies, lizard, swallows; the apprentice; the near pool; the hum compass and ripple; the `still` step and J1, J2, J3 (J3 only if the measured budget is well under the row). Tests: `still` pure (decay, resume, never fails); `humAt` pure; the follow mover waits; the carry always lets her put down a bunch. | about 4 days | a picture sheet and a frame-time reading; owner pictures of the bees and the sit |
| **3. Story** | The four stages and their cues, words in both sets, the catalog row, map, region, a road from the Farm, `walks.lavender` and the story record (**save step, waits for the owner's yes**), the release editions line. Tests: the arc walked end to end in fake time from any start; word-set parity; the banned-word scan. | about 3 days | final picture sheet and a phone check; turning the switch on waits for the owner's pictures |

Total about **10 builder-days (est.)**. New area tests go in `test/lavender.contract.test.js` (CLAUDE.md: new rows go in the area's contract test, not a new file).

## 11. Attacks on this design, with answers

1. **"It is the Polder in purple."** The Polder is flat, wet and mechanical; the Valley is hilly, dry and alive. The sharing is one row renderer (a saving,
   not a copy). If the rows look the same from the path, the Valley should wait.
2. **"A world of sitting still is boring for a 9-year-old."** [J] It can be. The answer is that sitting is *one of three* verbs, short (12 s), and wins a
   visible, funny reward (a bee on her paw). The bees' hum compass is a hunt by ear. If slice 2's pictures read slow, add a bee-following *run* (the
   bees speed up) before adding props.
3. **"Bees are scary."** They are never aimed at her and there is no sting, fear or damage in the code or the story. A "Quiet hum" setting (D5) covers children
   who do not like the sound. Nothing here is a real-bee safety lesson: it is a story.
4. **"Terraces will trap the cat."** Each wall has a stair or ramp in four places; the slice-1 flood test fails if any terrace is reachable only by leaping.
5. **"13,600 plants will sink the budget."** Three layers (7.1): the far rows are a texture, the mid rows one merged mesh, the near pool one instanced mesh.
   Two meshes for every plant in the place.
6. **"The texture bake is a hidden cost."** True: about 3 MB per terrace of GPU memory (est.) and a bake at load. Slice 1 measures it; the fallback is the
   Polder's vertex-colour ground at a coarser grid and straighter rows.
7. **"A new `still` step is machinery for one job."** Small (pure, about 40 lines) and useful elsewhere (a sit-and-listen at the Moon, a fishing wait at the
   Docks): the review asked for new verb *shapes* (as the Polder design quotes it). It is the one new rule in the place.
8. **"A real person or real place."** No: an unnamed drawn apprentice and an invented valley, farm and village. The French sense of "Provence" is a *mood
   reference only*; no flag, no costume, no real brand. Words in player text are plain English ("the barn", "the hive").
9. **"Did you verify?"** Read this session: CLAUDE.md, `docs/new-world.md`, the Polder and Terraces designs, the research ideas file (grepped), `farm.js:60,509`,
   `areas.js:91`, `moor.js:69`, `jobs/kinds.js:1-80`, `jobs/jobflag.js:17-50`, `jobs/places/farm.js:28-55`, `greenhousecreatures.js:6,146`, `area-budgets.json`
   rows, `startup-kb.json`, `buildjson.mjs:54,118`, `saveformat.js:10`, `docs/save-format.md`. **Not verified:** that the live runner can report stillness; that
   `grass.js` can take a lavender kind; the cloud layer's shadows; the people kit's triangle count; the canvas bake's cost on an iPad 7; where a sound setting
   can live; whether a cart road from the Farm fits the map; the name of the cat's guide (none is proposed).

## 12. Decisions for the owner (a recommendation each)

- **D1. Build it, after the Polder's row system exists (or first, sharing it).** Recommended: yes, about 10 days, after Harvest Hollow, with the order against the Polder decided by which the kids want first.
- **D2. Walkable village or a painted card.** Recommended: painted card only (cut).
- **D3. The `still` step.** Recommended: yes, one pure step kind, tested alone.
- **D4. The save step at slice 3** (`SAVE_FORMAT` 13, `walks.lavender`, a story record). Recommended: yes at slice 3, *his say first*; slices 1 and 2 touch no save.
- **D5. A "Quiet hum" setting.** Recommended: yes; the hum is a core feature but not required for the sit.
- **D6. J3 (the hum hunt).** Recommended: in if the measured budget has room, otherwise cut.
- **D7. Keepsakes (honey jar, sachet).** Recommended: none (each is a save change).

## Pictures (gitignored; regenerate with the page)

`node scripts/record-page.mjs --url file://$PWD/tools/verify/verify-lavender-mockups.html --out tools/verify/lavender --shots wide,farmhouse,plan,golden,patience,barn,hive`

| Picture | What to judge |
|---|---|
| `wide.png` | the view down the rows: do the converging purple rows, the far village and the path read as "the place to walk toward"? |
| `farmhouse.png` | the close-up: stone, blue shutters, lavender pots, bees and a hum ring: is it warm and cheerful, not twee? |
| `plan.png` | the overhead plan: three terraces, four spots and the bees' trail: is it readable, with each terrace reachable in two places? |
| `golden.png` | the golden hour: is the late-afternoon grade the mood to build toward? |
| `patience.png` | the signature moment: the cat sits while bees settle on a row; does it read as calm and friendly, never scary? |
| `barn.png` | the drying barn and the dry-stream bridge: carry-the-bunches destination; is the bridge's stony bed clearly not water or a drop? |
| `hive.png` | the hidden hive in the olive tree: is the find a gentle, rewarding reveal? |
