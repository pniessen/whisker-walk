# Tulip Polder: a spring world of flower fields and windmills (design only, 2026-12-10)

Lane E7 (future world planning), job `world-plan-tulip-polder`. Docs only: nothing in `src/`, `features/`, `scripts/` or `test/` changes.
Source gap: `docs/research/2026-12-08-world-pack-ideas.md:31` ("only Snowville is a 'season' (winter). No spring, summer or autumn place")
and gap 2 at `:37`. Harvest Hollow takes autumn (`:98`, building as PR #560), Snowville is winter; nothing is spring. The place is our own
invention, inspired by Dutch flower polders in general: no real named place, mill, farm or brand. Players: a girl of 11 and a boy of 9;
gentle, no fail screen, no way to be stuck.

Tags: **[E]** read in code or a doc this session (file:line named), **(est.)** my estimate, not measured, **[J]** my judgment.
Pictures: `tools/verify/tulip-polder-mockups/*.png`, drawn by the throwaway page `tools/verify/verify-tulip-polder-mockups.html`
with `scripts/record-page.mjs` (both gitignored: `.gitignore:23` `verify-*.html`, `.gitignore:76` pictures). They are flat 2D paintings of
layout and sizes, not the game's renderer or final art.

## 0. Should we build it? Verdict: **build with changes**, after Harvest Hollow

**Yes, but smaller than the brief's list, and only after Harvest Hollow (PR #560) has landed and the kids have walked it.** Reasons, in one read:

1. **It fills a real gap with a real place, not decor.** Spring Bloom (`2026-12-09-spring-bloom-design.md`) is an 11-day decor week on
   the Neighbourhood and the Park (its D10); it gives spring a *week*. The Polder gives spring a *place* you can go to any day of the year,
   the way Snowville is always winter. They do not compete (section 2).
2. **The windmill is the reason, and nothing like it exists.** `grep -rliw windmill src` finds nothing [E, 2026-12-09]. A 16 m landmark the
   cat climbs *inside* (a sack-hoist ride up through trapdoors), then rides *round the outside* on the gallery while the cap turns into the
   wind, after which the sails turn and their shadows sweep the tulip stripes: that is one coherent toy, built almost entirely from kits that
   ship (section 4).
3. **Flat and wide is new.** Every outdoor place today is a hollow, a valley, a town or a coast. A polder is a table-top under a big sky with
   straight lines to the horizon. The design shows how flat stays interesting (section 3.3).

**The changes** (what this verdict cuts from the brief's wish list, and why):

- **Cut: a climbable bulb barn interior.** The Farm already has a red barn with a hayloft (`src/world/farm.js:27`, "RED BARN (hayloft)").
  The Polder's barn is a shell with open drying racks seen from outside, a quay and the stork pole. No second hayloft.
- **Cut: a duckling line.** The Farm has one (`src/farmducklings.js:1`) and Spring Bloom adds one to the Park (its D10). Polder ducks are
  pairs on the ditches, decoration only.
- **Cut first if the budget bites: the third job** (ditch leaps, section 6, J3), because the Rooftops already have leap chains.
- **Riding the sails themselves: never.** A cat on a turning sail is a dizzy camera and a drop (anti-goals,
  `world-pack-ideas.md:55-56`). She rides the *cap*, round the gallery, with the sails braked.

**When to say no instead.** If the owner wants spring filled at the lowest cost, Harvest Hollow re-dressed for spring (blossom orchard)
is cheaper (the research floats a seasonal Hollow, `world-pack-ideas.md:104`). That gives spring blossom but no mill, no water, no wide
view. If the Hollow's slice 1 shows the generator still costs more than a few days per world, park the Polder behind the Great Outdoors
pack (`great-outdoors-adversarial-review.md` section 10). Effort: **about 13 builder-days (est.), M**, in three slices (section 11).

## 1. What it is, in one paragraph

A flat green polder under a huge spring sky, always a bright April morning. On the west a long straight dyke holds back a wide river you
only see from the top. By the dyke stands a tall wooden windmill with a gallery round its middle. East of it, tulip fields lie in long
stripes of red, yellow, pink, white and purple, cut into blocks by ditches full of lily pads and ducks. A straight canal runs north to south
through the middle, crossed by a white lifting bridge; a flat barge carries crates of bulbs along it to a bulb barn with a stork's nest on a
pole beside it. Lambs play on the dyke's slope. The mill's cat, **Wiek**, has kept the mill all winter; the mill has stood still, and the
storks find their way home by its turning sails.

## 2. How it differs from the nearest places (and is not a copy)

| | Appletree Farm | The Greenhouse | Venice-inspired canal city | Spring Bloom week | **Tulip Polder** |
|---|---|---|---|---|---|
| Source | `src/world/farm.js:1-30` [E] | `src/world/greenhouse.js:1-9` [E] | `world-landmarks-pack.md` section 8 [E] | `2026-12-09-spring-bloom-design.md` [E] | this doc |
| What it is | a working farmyard: barn and hayloft, cow, goats, hens, sheepdog, wheat field, pond | flowers **indoors**: glass houses, koi, butterflies, gardener jobs | a **built town** whose streets are water: boat-hopping, gondola, rooftops, square | an 11-day **decor week** on existing places (bed, blossom, Park ducklings) | an **open, flat landscape** of fields, water lines and one tall machine |
| Ground | yards and beds, enclosed by buildings | floors under glass | paving, bridges, ledges | the host place's | dead flat, plus one raised dyke and one tall mill |
| Flowers | 8 flower patches (`area-budgets.json`, farm row note) [E] | potted, bedded, under glass | window boxes | blossom branches, one seed bed | **fields of striped colour to the horizon** |
| Water | one pond to wade and swim | one pond with koi | the whole town | the Park pond | **straight lines**: ditches and one canal, a river behind the dyke |
| Ride | the cow ride | none | gondola and water bus through a city of junctions | none | **the mill's cap round the gallery** (and a barge on one straight canal) |
| Animals | cow, goats, hens, chicks, ducklings, sheepdog (`src/farmanimals.js:24,36`) [E] | koi, butterflies | pigeons, ducks, gulls | ducklings in the Park | **lambs (the game has no sheep: `grep -wi sheep src` finds only moor paths and a bell)** [E], storks, duck pairs |
| Season | year-round green | indoor | none (Carnival story) | 15-25 March only | **always spring** |

**Honest overlaps, and the answer:**
- *Barn and animals (Farm).* Kept small: the Polder's barn is not climbable inside, and the Polder's animals are lambs and storks, which the
  Farm does not have. Nothing in the Polder is a Farm job re-skinned (section 6).
- *Boat on water (Venice, Docks punt).* The Docks story already has a ridden punt (`src/placestory/docks/punt.js:1`, "the seal ride's
  pattern") [E]. The barge is a *slow straight* ride on one canal with one bridge to lift: a minor feature here, the headline in Venice.
  If the Venice world is built, the barge is the first thing to cut from the Polder (the mill stands alone).
- *Spring (Spring Bloom).* Spring Bloom stays a calendar week in town; the Polder adds nothing to it and it adds nothing to the Polder
  (its D13 already keeps it to two places). Both say "spring" in different ways: a week of decor at home versus a place to visit.

## 3. The place (picture: `plan.png`)

### 3.1 Size and layout

North up (north is -z, east is +x, the Farm's convention, `farm.js:22`). **Walkable box 120 x 100 m (est.)**, x -60..60, z -50..50. The
Farm sits on the same 120 m ground (`farm.js:22`) [E]; the Moor's box is 100 x 100 m (`savanna design` section 2, `moor.js:70`) [E].

| Thing | Where (x, z) | Size | Notes |
|---|---|---|---|
| **Spawn** | (50, 44), SE corner, on the farm track | | arrival signpost (the generator places it) |
| **The dyke** | x -60..-50, the whole west edge, z -50..50 | base 10 m, top path 2.5 m wide at y 3.5, **100 m straight** | two ramps up (at z -30 and z 35, 1 in 5, about 18 m long, est.); a white rail on the river side |
| **The river** | beyond x -60 | water plane at y 1 fading into haze | seen only from the dyke top and the gallery; out of bounds |
| **1. The windmill** | (-38, -18) on a 1 m mound | body 7 m across at the foot, 4.5 m at the top, 15 m tall; gallery ring at y 4, radius 6.5 m; sail hub y 16, arms 10 m (sails' lowest tip at y 6, 2 m over the gallery) (est.) | the landmark, seen from everywhere; Wiek's home |
| **Tulip fields** | four blocks east of the mill: F1 (-25..2, -46..-22), F2 (11..46, -46..-22), F3 (-25..2, -8..16), F4 (11..46, -8..16) | about 27-35 x 24 m each (est.) | rows run **east-west**, so a child walking down a row looks at the mill or the dyke |
| **Field ditches** | round each block | 1.5 m wide, shallow (wade) | lily pads, reeds, duck pairs; plank bridges every block side |
| **The canal (the vaart)** | x 5..9, z -50..50 | 4 m wide, swimmable | the barge's line |
| **2. The lifting bridge** | (7, -15), on the farm track | deck 5 x 3 m, lifts to 70 degrees (est.) | white beams and a winch post on the west bank |
| **Farm track** | z -15, from the dyke's ramp to the east edge | 3 m | the place's main street; crosses the bridge |
| **3. The bulb barn and stork pole** | barn (28, 36), 18 x 10 m; quay at (10, 36); pole (34, 26), nest at 7 m | | open drying racks seen through the side; not climbable inside |
| **4. The dyke-top lookout** | bench at (-55, 5) on the top path | | where the story ends; the long straight walk |
| **Lambs' meadow** | (-48..-12, 22..48) and the dyke's east slope | | ewes and lambs |
| **North landing** | (7, -46) | jetty, crates | the barge's far end |
| **Edges** | north z -48 and east x 58: a double row of poplars (12 m, est.); south z 48: pollard willows along a ditch | | the ditch, a reed bank and a low post-and-wire fence are the line; never a wall |

**The 3-4 spots worth walking to:** (1) the windmill, (2) the lifting bridge, (3) the barn and stork pole, (4) the dyke-top lookout. They sit at
the corners of a loose square about 60 m on a side, so from any one of them you can see at least two of the others [J].

### 3.2 Paths

The farm track (east-west) joins the dyke, the mill, the bridge and the east edge. The canal's east bank path (north-south) joins the barn quay,
the bridge and the north landing. The dyke-top path is the long straight one, 100 m, raised 3.5 m: the place's promenade. Plank bridges cross
every field ditch, so the fields are never islands. A child can walk the whole loop (spawn, barn, bridge, mill, dyke, lambs, spawn) in about 4
minutes at a trot (est., about 300 m).

### 3.3 How a flat place stays interesting

1. **Two heights to climb**: the dyke (3.5 m) and the mill's gallery (4 m) and cap floor (12 m). From either, the stripes read as a pattern
   and the far spots come into view. On the ground the tulips hide nothing; up high they become a picture.
2. **Lines that lead**: rows, ditches, the canal and the dyke are all straight and all point at the mill or the bridge. Flat land with straight
   lines reads as depth; the eye runs down them [J].
3. **Colour blocks you can name**: each field has its own stripe order (red-yellow, pink-white, purple-orange, white-red), so "meet me at the
   pink field" works without a map.
4. **Things that move across the flatness**: the turning sails and their **sweeping shadows**, the barge, storks circling, lambs racing on the
   slope, clouds' shadows (the game's cloud layer, `src/render/clouds.js`, if its shadows are on; verify in slice 1).
5. **Water as thresholds**: every field is a step across a plank bridge; the canal is crossed only at the bridge (or by swimming).
6. **Three scales**: tulips at 0.4 m, people-height things (bridge, barge, barn, lambs), and the mill at 16 m plus its 20 m sails.

### 3.4 How the far edge is hidden

- **West**: the dyke *is* the edge. From the fields you see only sky above it; from its top the river runs into a pale haze.
- **North and east**: double poplar rows, 12 m (est.), merged into one tree bucket; through their gaps a painted horizon card (low far farms,
  two far mills as flat silhouettes) in the Moor's horizon pattern (`MOOR_HORIZON`, `moor.js:185`: kind `hills`, inner 56, outer 116 [E,
  quoted from the savanna design]) but flat.
- **South**: pollard willows along the edge ditch.
- **Everywhere**: a soft spring haze (the fog line), so the last 30 m of the horizon card blend into sky. On the bare rung `fogFar` is capped
  at 85 m (`quality.js:295`, quoted in the savanna design section 5a) [E], which the 120 x 100 m box sits inside.

## 4. What the cat does there

### 4.1 The signature: wake the mill and turn it into the wind (pictures: `mill.png`, `capride.png`)

**Climb inside.** The mill has four floors (est.): the ground floor (door at the mound), the gallery floor (y 4, door out to the gallery),
the stone floor (y 8, two millstones) and the cap floor (y 12, the brake wheel and a small window past the sails). Two ways up:
- **Steep mill ladders** between floors, built as stair crossings the way the Lighthouse builds its stair
  (`LIGHTHOUSE_TRAVERSAL.crossings` of kind `'stair'`, `lighthousebeauty.js:824`) [E] and the Treehouse its stairs. Walkable, no jump.
- **The sack hoist**: a sack on a rope rising through trapdoors from the ground floor to the cap floor. She hops on the sack (the action
  button, `src/game/rideleap.js`, quoted in the dune design section 1) [E], rides up 12 m in about 8 s (est.), and hops off at any floor's
  trapdoor. It is a vertical seat: one Group whose `y` moves, the way a merry-go-round horse rises by its Group's y (`fairrides.js:16-18`) [E].
  Funny, quick, and it makes the mill a toy. A tiny new piece (a 1-D lift), pure and tested alone.

**Ride the cap.** Real stage mills are turned into the wind from the gallery by a tail pole and a winch wheel [J, general knowledge; verify the
word "stage" against a source before it goes in player text]. Here the cat sits on the **winch wheel's bench at the foot of the tail pole**. The
stick moves her round the gallery ring; **the cap, the tail pole and the braked sails turn with her** (one turning Group, the fair's rule:
"the part that TURNS is a child Group whose origin is the pivot", `fairrides.js:13-15`) [E]. The ring is a closed path ridden by the pure
path sim: `pathride.js` with a closed polyline (`spec.loop`, `pathride.js:11-13`) [E] and a new `SPECS.cap` row (est.: `vMin 0, vMax 0.9 m/s`,
so a full circle of the 41 m ring takes at least 45 s; `laneHalf 0`; the stick's forward/back picks the direction). Every metre of the ride is
at gallery height, behind a rail: **no drop, the camera stays level and looks outward over the fields** (the anti-goal "no dizzy camera, no
looking straight down a drop", `world-pack-ideas.md:55-56`) [E]. "Hop off" anywhere puts her on the gallery's floor beside the bench (a
precomputed free spot, `hopOffSpot`, `pathride.js:19`) [E].

**The sails turn.** A small flag on the barn roof and a weathervane on the cap show the wind. When the sails face it (within 15 degrees, est.),
the brake lifts by itself, the sails start turning (one revolution in 8 s, est.; 20 s with reduced motion) and the bench stops. Their
**shadows sweep across the tulip fields** east of the mill. The wind is the same for the whole walk, seeded by the walk (never a clock), and set
so the sails face over the fields (est.: from the west-south-west).

**The sail shadows.** Not real shadow-map shadows (those change with the quality rung and fall off on the bare rung). One flat dark mesh on the
ground, four soft bars, whose matrix is the sails' rotation projected along a fixed sun direction (a rotation followed by a shear: one matrix
a frame, no rebuild). **1 mesh, 16 triangles (est.)**, the same on every rung, so job J2 (section 6) plays the same on an iPad 7.

### 4.2 The other verbs (all existing kits)

| Verb | Where | Kit |
|---|---|---|
| Ride the bulb barge | the canal, barn quay to north landing | `pathride.js` open path with bumpers (`spec.bumpers`, `pathride.js:13`) [E], a new `SPECS.barge` row (est. `vMin 0.8, vMax 1.8`); one stop at the bridge (`spec.stops`, `pathride.js:14`) that holds until the bridge is up |
| Lift the bridge | winch post, west bank | press beside a thing (the action button), the bridge deck a turning Group like a ride's |
| Swim | the canal and the river side ditches | the existing swim; the canal banks have shallow steps out every 10 m (est.) |
| Wade | field ditches (shallow) | the existing wading |
| Walk the dyke | the top path | plain walking; the long straight is the point |
| Sit and look | the lookout bench, the gallery | the existing rest |

## 5. The arc: "The Storks Come Home" (Wiek, four stages, one a day)

**Wiek** (picture `wiek.png`): the mill's cat, an older, stocky cat, cream with a flour-grey back like a dusty sack, white socks, a
red neckerchief. Brisk, proud of her mill, always talking about the wind. Our own invention. Name: *wiek* is a Dutch word for a windmill
sail [J, verify with a Dutch speaker]; it is used nowhere in `src` or `docs` (`grep -rliw wiek src docs` finds nothing, 2026-12-09) [E].
Not "Pebble", not an existing cat or person. A mill cat is an old idea (mills kept cats against mice) [J, verify before any player text says so].
Supporting cast: a pair of storks (unnamed), the lambs, the duck pairs. **No people shown** (the barge poles itself, the bulb crates come and go;
the Viking boat and Venice designs use the same animals-only rule).

**One line.** The mill has stood still all winter. Storks find their way home in spring by the turning sails, so the mill must turn before
they come. The cat helps Wiek wake the mill, turn it into the wind, get the nest ready, and watch the storks land.

Cues use the cue language exactly (`2026-12-08-cue-language-design.md`, "How much help": **stories** get the camera beat on every step,
the head turn after 10 s, the **Pillar** after 20 s or when she asks (meow), the paw trail when asked, the **Map pin** while a step is open, one
line from Wiek on the second ask; **Call rings** from a caller; a **Twinkle** on a thing to take or use; a **Celebration**, never gold stars,
when a step is done) [E]. Nothing here invents a new mark. Meow stays "asking for help" and is never a story action.

| Stage | What she does (child-sized steps) | Cues |
|---|---|---|
| **1. The Sleepy Mill** | (a) Go to Wiek at the mill door. (b) Ride the sack hoist up (or climb the ladders). (c) Press the brake rope on the cap floor: the brake creaks off, but the sails stay still: "The wind's on the other side." | Call rings from Wiek at the door; camera beat on the mill; Map pin on the mill; Twinkle on the hoist's sack, then on the brake rope; Pillar on the door after 20 s, then on the hoist |
| **2. Into the Wind** | (a) Go out on the gallery. (b) Sit on the winch bench. (c) Ride round until the sails face the wind (the weathervane and the barn flag point the way; a Pillar on the gallery ring marks the right spot). The sails turn; their shadows sweep the fields for the first time. | Camera beat on the weathervane, then the ring spot; Twinkle on the bench; Pillar at the ring spot after 20 s (it is reachable either way round); Celebration as the sails start |
| **3. A Nest for the Pole** | (a) At the north landing the barge waits with a cartwheel of twigs (the storks' nest base). Hop aboard. (b) At the bridge the barge stops: hop off, press the winch, hop back on. (c) At the barn quay the quay's crane lifts the wheel onto the stork pole. One way, about 50 s of riding (est., 70 m at the barge's pace). | Camera beat on the barge; Twinkle on the barge's deck, then the winch; Pillar on the winch while the barge waits; Map pin on the landing, then the bridge, then the quay |
| **4. The Storks Come Home** | (a) Walk up the dyke. (b) Sit on the lookout bench beside Wiek. Two storks circle the turning mill three times and land on the new nest; they clatter their beaks; the lambs run along the slope. Wiek: "Now it's spring." | Call rings from Wiek on the dyke; Pillar on the bench after 20 s; camera beat on the storks; Celebration as they land |

**Rules kept** [E, from the sibling designs]: one stage a day; nothing fails (a missed bench, a hop off mid-ride, leaving the place: the step
just waits); no toast from the arc; words in both word sets (`src/clanwords.js`, `src/offclanwords.js`), no series words (Wiek is not a clan
name; she is a mill cat in both sets); no player text into HTML.

**After the story** the mill keeps turning on every later walk, the nest stays on the pole with the storks on it, and the jobs open (jobs wait for
the story, `STORY_DONE_STEP` in `src/jobs/jobflag.js`, per `great-outdoors-adversarial-review.md` section 1) [E].

## 6. Place jobs (two, a third optional), checked against existing ones

The review found the game's job shapes worn thin: "carry the small thing, follow the small animal", six "lead the little one home" jobs
(`great-outdoors-adversarial-review.md` section 2) [E]. So: no lead-the-lamb, no carry-the-twigs, no follow-the-flier, no lanterns.

- **J1 "Bridge up!" (`polder-barge`)**: ride the bulb barge from the barn quay; at the bridge, hop off and press the winch, hop back on;
  arrive at the north landing and see the crates unloaded. *Two cats make it better, never required*: the existing needs-two **gate** kind
  ("one cat holds ... while the other crosses", the review's section 4 recommendation [E]) lets one hold the winch while the other rides through;
  alone, the bridge stays up for 25 s (est.). New: little (a stop that waits for an event). Familiar part: a ride. The 5th visit: thin, it is a
  ride with one button [J]. Keep it short.
- **J2 "Shadow hop" (`polder-shadows`)**: stand in a marked row of the field east of the mill while the sails turn. Each sail's shadow band
  sweeps past about every 2 s (est.); hop as it reaches you. A chime for each clean hop; **five in a row** and Wiek's flag waves (done). A miss
  costs nothing and the count simply starts again; a walk remembers its best run for the walk only (no save). **This is the job whose verb can
  be done better** (the review asks for "a mastery shape", section 3, Harvest Hollow H3) [E]: timing, not finding. New: a pure "band passes x
  at time t" function and a hop test, both testable without THREE. Needs the mill to be turning (after stage 2).
- **J3 "Ditch leaps" (`polder-leaps`, optional, cut first)**: a marked line of five narrow ditches (1.8-2.2 m, est.) from the dyke to the stork
  pole; leap each. A short leap lands in the water with a soft splash and she wades out (the ditches are shallow): never a fall, never a loss.
  Overlap: the Rooftops' leap chains (`world-pack-ideas.md:15`) [E]. Its only new feel is water underneath.

Job words and the job recipe key follow `docs/new-world.md` ("What this test does not check": `JOBS_KEY`, `STORY_DONE_STEP`) [E].

## 7. Budget: triangles, meshes, draws, and the flower fields

The rule is VISUAL-PASS section 0: **meshes (draws) are the scarce resource, triangles are nearly free** ("Every new mesh is expensive",
`docs/VISUAL-PASS.md:33`; `test/budget.test.js` header: "tight on meshes, looser on casters, loose on triangles") [E].

### 7.1 The flower fields (many small things)

Four fields of about 750 m² each (est.). At 0.5 m rows and 0.25 m spacing that is about 24,000 tulips (est.): never drawn one by one.
Three layers, by distance:

| Layer | What | Cost | How |
|---|---|---|---|
| **Far (whole field)** | the stripes painted into the ground's **vertex colour** | 0 triangles, 0 meshes | one vertex-coloured heightfield, like the Reef's seabed (`reef.js:2`, quoted in the dune design) [E]; the ground needs about 2 vertices per row edge, so its grid is finer across the rows (est. 0.5 m) |
| **Mid (every row)** | each row a low "ribbon": two crossed long quads with a flower-head texture strip, one segment per 10 m | about 8 triangles a segment; 4 fields x 48 rows x 3 segments = about 4,600 triangles (est.) | **one merged non-casting mesh** for all four fields (the Treehouse's tufts are one non-casting mesh, `area-budgets.json` treehouse note) [E] |
| **Near (round the cat)** | real 3D tulips (cup of six petals and a stem, about 16 triangles) | a pool of 700 instances (est.), about 11,000 triangles | **one `InstancedMesh` with per-instance colour**, the moon's hoops and the Reef's kelp pattern (one InstancedMesh counts as one geometry in the budget file, `area-budgets.json` moon note) [E]; re-placed as she walks, inside the grass radius (`grassRadius` 9 on high, 5 and 3.5 lower, `quality.js:76,257,291`, quoted in the savanna design) [E]. Slice 1 checks whether `src/render/grass.js` can take a bloom blade kind; if not, the pool is its own small file |

A row seen from the dyke is a stripe (far layer), from the path a ribbon of heads (mid layer), and at her paws real flowers that sway (near layer).
The near pool shrinks with the rung and is dropped on the bare rung; the mid ribbons stay, so the fields always read as fields.

### 7.2 The whole place (all est., measured in slice 1 and set at measured +12%, the Farm's and the Market's ruling, `area-budgets.json`)

| Thing | Triangles | Meshes | Casters | Notes |
|---|---|---|---|---|
| Ground (dyke, ditch beds, canal bed, stripes) | 9,000 | 1 | 0 | one heightfield |
| Water (ditches, canal, river) | 200 | 2 | 0 | `createWater` (`farm.js:2`) [E] |
| Mill body, gallery, interior floors, ladders, millstones | 4,500 | 1 | 1 | the paint bucket (merged) |
| Mill cap and tail pole (turns) | 900 | 1 | 1 | a turning Group, `noMerge` like the fair's rides (`fairrides.js:11-12`) [E] |
| Sails (turn) | 700 | 1 | 1 | lattice as one mesh |
| Sail shadows | 16 | 1 | 0 | section 4.1 |
| Sack hoist | 100 | 1 | 0 | |
| Barn shell, racks, quay, crane, stork pole | 3,000 | (paint bucket) | | merged |
| Bridge deck (lifts) | 400 | 1 | 1 | |
| Barge | 500 | 1 | 0 | |
| Poplars and willows (about 70, est.) | 9,000 | 1 | 1 | tree bucket |
| Fences, plank bridges, reeds, lily pads, jetty | 3,500 | 1 | 0 | noCast detail bucket |
| Horizon card | 400 | 1 | 0 | |
| Tulip ribbons (mid) | 4,600 | 1 | 0 | |
| Tulips near (instanced) | 16 (11,000 drawn) | 1 | 0 | counted as one geometry |
| **Built place** | **about 37,000** (48,000 drawn with the near pool) | **15** | **6** | |

**Life** (the walk's, counted separately, as the other places count theirs, e.g. `test/lifebudget.test.js` for Snowville [E, named in the
snowville row note]): Wiek about 450 triangles (the villagers' pattern, dune design section 6) [E]; lambs and ewes, 8 at most, from the goat rig
with a woolly look (`buildGoat`, `GOAT_LOOKS`, `src/farmmodels.js:405,420`, quoted in the dune design) [E; whether a woolly look fits the goat
rig is slice 2's check], about 300 each; 2 storks, a new small bird of about 250 each; duck pairs from `src/critters.js` [J: the Farm's pond
ducks come from there, `farmanimals.js:124`]. About 4,000 triangles and 6-10 meshes of life (est.).

**Proposed row in `test/fixtures/area-budgets.json`** (a new row; no existing row raised): **meshes 20, casters 8, triangles 52,000** (est.),
until slice 1 measures and re-sets it at +12%. For scale: Snowville 6 / 3 / 47,400, the Jungle 9 / 4 / 55,900, the Farm 280 / 210 / 62,000 [E].
Draws before life: about 15 main pass, 6 shadow pass (est.).

### 7.3 The iPad 7

The iPad 7 is graphics-bound (cpu about 7.5 ms of a 40 ms frame in the Gorge, `world-pack-ideas.md:23`) [E]. The Polder is kind to it: a flat
place with no walls means **few overlapping things on screen**, so overdraw is low; the long view is mostly ground and sky, two big cheap
draws. Its risks are the near tulip pool (dropped on the bare rung) and the water (three planes, the same `createWater` the Farm uses). Slice 1
ends with a frame-time reading on the owner's rig before life is built (the savanna design's rule, section 5a item 4) [E].

## 8. Start-up and size

- **Start-up growth: about 0 (est. under 0.2 kB).** The world is a lazy chunk plus a stage, the generator's shape (`scripts/newworld.mjs` on
  PR #560's branch: a loader line in `src/world/areas.js`, a switch line in `src/devworlds.js`, a `STAGED_AREAS` row) [E]. The start-up figure is
  625.93 kB, slack 0.5 (`test/fixtures/startup-kb.json`) [E]; the 720 kB ceiling is not touched. `npm run headroom` decides.
- **Area chunk**: about 40-55 kB gz (est.), under the 110 kB area ceiling (`AREA_GZIP_CEILING_KB`, `scripts/buildjson.mjs:54`) [E]. The
  generator gives every new world a stage row with `stageCeiling: 65, totalCeiling: 150` [E, newworld.mjs]; the mill interior, the rides and the
  story go into the stage.

## 9. Manifest, editions and switch (drafted; this PR adds none)

**Id `polder`**, switch **`?polder=1`** (the generator's: 3-20 lowercase letters, a dev switch in `src/devworlds.js`) [E].

**Slice 1, as the generator writes it** (`features/worlds.json`, the Hollow's row shape on PR #560's branch) [E]:

```json
{
  "budget": "staged", "flag": null, "gate": null, "id": "polder", "jobs": null, "map": null,
  "modules": ["src/world/polder.js"], "nameKey": null, "region": null,
  "storyPlace": false, "storyRecord": null, "walksKey": null
}
```

**At release (slice 3)**: `jobs` `"src/jobs/places/polder.js"`, `map` `{ "node": "polder", "table": "STREET_PLACES" }` (reached by a road from
the Farm, `GATEWAYS` in `src/worldmap.js`, `docs/new-world.md`) [J: a rural place sits better on a road than behind a teleport gate],
`nameKey` `"CATALOG.areas.polder.name"`, `region` `"suburban"` (with the Farm, the Fair, the House and the Treehouse, `src/regions.js:26`) [E],
`storyPlace` true, `storyRecord` `"polder"`, `walksKey` `"polder"`. Then every hand table in `docs/new-world.md` "The hand tables the test
checks" (`AREA_LOADERS`, `CATALOG.areas`, `defaultState().walks`, `STORY_PLACE_IDS`, `PLACE_STORIES`, `REGIONS`, `LAYOUT`, `ICON`,
`JOB_PLACES`, `PLACE_LOADERS`, the place pictures) [E].

**`features/editions.json`, slice 1** (the generator's line, the Hollow's shape) [E]:

```json
{"id":"world-polder","kind":"feature","desc":"Tulip Polder (the spring world, slice 1: the place only)","switches":["?polder"],"default":"off; ?polder=1 starts a solo walk there (a dev switch, not in the menu)","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not built"}
```

**At release** it becomes a place line in the shape of `place-snowville` (`features/editions.json:18`) [E]:
`{"id":"place-polder","kind":"place","desc":"Tulip Polder (Wiek the mill cat, the windmill, the tulip fields, the lifting bridge)","area":"polder","switches":["?polder"],"default":"off until the owner has seen the pictures; then on","status":{...,"swift":"missing"},"note":"swift: not started"}`.

## 10. Save keys

- **Slices 1 and 2: none.** The generator adds "no catalog row, no map place, no gate, no walks key, no save change" (`newworld.mjs` header) [E].
- **Slice 3, approved in principle by the owner (2026-12-09, per the brief)**: the new area id (`walks.polder` in `defaultState().walks`,
  `src/progsanitize.js`; without it "the walk count becomes NaN for good", `docs/new-world.md`) and the story record (`'polder'` in
  `STORY_PLACE_IDS`, `src/placestory/save.js:22`) [E]. Its `docs/save-format.md` entry and the save-keys fixture follow the approved pattern
  (the previous entry byte-for-byte plus the new keys, CLAUDE.md).
- **Not planned, and each would be "save change: the owner's yes"**: a keepsake to wear or put in the den (a stork feather, a tulip-bulb den
  pot: catalogue ids an older build would not know); a saved best for Shadow hop; anything that remembers the wind or the barge's cargo.
- The jobs' progress rides the existing jobs record (as every place's jobs do) [J: confirm in slice 2 that a new `JOB_PLACES` id needs no new key].
- `test/fixtures/flat-trace.*.json` stay byte-identical: nothing here touches flat-ground physics.

## 11. Slice plan (lane L8 d): layout, then life, then story; one job each, behind `?polder=1`

Built from the world generator once PR #560 merges: `node scripts/newworld.mjs --id polder --name "Tulip Polder"` (`docs/new-world.md`
"The generator", on PR #560's branch) [E]. New area tests go in `test/polder.contract.test.js`, which the generator creates (CLAUDE.md: new
rows go in the area's contract test) [E].

| Slice | What | Size (est.) | Ends with | Owner |
|---|---|---|---|---|
| **1. Layout** | Generator run; `polderplan.js` (every number above); the ground with the dyke, ditches, canal and stripes; the mill's outside (static sails), barn shell, bridge (down), barge (moored), trees, horizon, fences; the mid tulip ribbons. Tests: a never-stuck flood on a 1 m grid (every walkable point reaches the spawn; the dyke top, the mill door and the barn quay are reachable); canal banks have a way out every 10 m; budget row. | 4 days | a picture sheet (from above, the dyke top, the mill, the phone view) and an iPad 7 frame reading | no |
| **2. Life** | The mill's inside (floors, ladders, hoist), the cap ride (`SPECS.cap`), the turning sails and their shadow mesh; the bridge's lift and the barge (`SPECS.barge`); the near tulip pool; lambs, storks, duck pairs; jobs J1 and J2 (J3 only if the measured budget is well under the row). Tests: the hoist and cap ride always end and always set her down on a free spot; the sails face the wind from any start; the shadow band math (pure); the barge never strands her. | 5 days | picture sheet incl. the bare rung | no |
| **3. Story** | Wiek, the four stages with their cues, words in both sets, the catalog row, map, region, road from the Farm, `walks.polder`, the story record, the story card, the release editions line. Tests: the arc walked end to end in fake time from any start; word-set parity and the banned-word scan. | 4 days | final picture sheet and phone check | the save keys are approved in principle; it merges after HQ's review (CLAUDE.md). Turning the switch on for everyone waits for the owner's pictures |

Total **about 13 builder-days (est.)**, the research's M.

## 12. Attacks on this design, with answers

1. **"It is the Farm with tulips."** [E for the Farm] The Farm is a farmyard with a barn, a hayloft, a cow ride and fenced animals. Strip the
   Polder's barn to a shell, keep the Farm's animals out, and what is left (a windmill to climb and turn, flat striped fields, a dyke, a canal
   and bridge, storks, lambs) is not in the Farm. The risk is real if the barn grows: hence the cut in section 0.
2. **"Flat is boring."** [J] It can be. Section 3.3 is the answer: two heights, lines that lead, nameable colour blocks, moving shadows and the
   sails. If slice 1's pictures look empty, add height before adding things: a second, smaller drainage mill at the north landing (est. +1,500
   triangles in the paint bucket, no new mesh), not more props.
3. **"The windmill is one toy. What about the fifth visit?"** [J] Honest: the climb and the cap ride are best on day 1. The fifth visit rests
   on Shadow hop (a timing game you can do better), the barge with a sibling (needs-two gate), and the place's mood. That is about what the
   other gate worlds give. Not a strong replay place; a strong *first* visit and a calm place to walk.
4. **"Shadow hop is a minigame with a stopwatch."** No clock and no fail: the shadows come round by the sails' own turning, a miss costs
   nothing, and the count resets quietly. The anti-goal is a checklist with a stopwatch (`world-pack-ideas.md:54`) [E]; this has neither.
5. **"A ride inside a 16 m tower is a drop."** The hoist runs inside the mill's body (walls round it), the cap ride runs on the gallery
   behind a rail at 4 m, the camera stays level, and nothing ever looks straight down. The sails never carry the cat. Every ride has "Hop off".
6. **"Venice will have the boats; why a barge here?"** Agreed in part: the barge is the first cut if Venice is built (section 2). The bridge-lift
   job (J1) then becomes "lift the bridge for the passing barge" with the cat on the bank, which still needs no new code.
7. **"Spring Bloom already does spring."** It does a week of decor in town (its D10, D13) [E]. A season *place* and a season *week* are
   different products; the Polder adds nothing to Spring Bloom's save or decor and needs nothing from it.
8. **"24,000 flowers will sink the budget."** Three layers: stripes in the ground's vertex colour (0 meshes), one merged ribbon mesh, one
   instanced near pool (one mesh). Two meshes for every flower in the place (section 7.1).
9. **"The research already has a fen, a lake and a hollow; is a polder needed?"** Section 1.4 of the research lists what is planned; a spring
   world is not on it [E, `world-pack-ideas.md:42-50`]. The Great Outdoors review cut the Fen into the Lake; the Polder overlaps neither
   (no night, no camp). It does overlap the research's "marsh and wetland" biome gap (`:36`) in part, which is a plus.
10. **"Real places and cultural respect."** No real named polder, mill, farm or brand; no costumes, no clogs joke, no flag. Dutch words (*wiek*,
    *vaart*) appear in this doc only as design notes; player text uses plain English ("the mill", "the canal", "the bridge") and Wiek's name
    is checked with a Dutch speaker first.
11. **"Did you verify?"** Read this session: the research doc (`:1-200`), the savanna, dune, cue-language and Spring Bloom designs, the
    adversarial review (sections 0-5), `docs/new-world.md`, the generator on PR #560's branch, `area-budgets.json`, `pathride.js:1-25`,
    `fairrides.js:1-30`, `farm.js:1-30`, `greenhouse.js:1-15`, `farmducklings.js`, `regions.js`, `placestory/save.js:22`,
    `startup-kb.json`, `editions.json` lines. **Not verified:** whether `grass.js` can take a bloom kind; whether the goat rig can be a lamb;
    the cloud layer's ground shadows; the real cost of the near tulip pool; whether a `JOB_PLACES` id needs a save key; the history claims
    (mill cats, stage mills) and the name *Wiek*.

## 13. Decisions for the owner

- **D1.** Build it (with the cuts in section 0), after Harvest Hollow has landed and been walked. Default: yes, at about 13 days.
- **D2.** The barge and bridge: keep (recommended unless the Venice world is built), or cut to "lift the bridge for a passing barge".
- **D3.** The way in: a road from the Farm (recommended) or a teleport gate.
- **D4.** Wiek's name (after a Dutch speaker's check) and whether any keepsake is wanted (each is a save change needing his yes).
- **D5.** J3 (ditch leaps): in, or cut (recommended: cut unless slice 2 measures room).

## Pictures (gitignored; regenerate with the page)

`node scripts/record-page.mjs --url file://$PWD/tools/verify/verify-tulip-polder-mockups.html --out tools/verify/tulip-polder-mockups --shots plan,mill,wiek,capride,shadowhop`
then `--size 390x844 --shots phone`. Flat primitive shapes only.

| Picture | What to judge |
|---|---|
| `plan.png` | the layout from above: is the square of four spots readable, and do the stripes and lines lead to the mill? |
| `mill.png` | the mill cut open: floors, hoist, gallery height and the sails' clearance over the gallery |
| `wiek.png` | the lead character: does she read as a mill cat, not a clan cat? |
| `capride.png` | the ride moment: the cat on the gallery bench, the cap turning, the sails' shadows on the stripes |
| `shadowhop.png` | job J2: a shadow band arriving at the cat in a tulip row, the hop count |
| `phone.png` | the 390 x 844 phone view from the dyke path: is the mill readable at phone size, and do the controls cover nothing important? |
