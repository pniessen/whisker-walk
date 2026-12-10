# The Cenote Pueblo: a sun-baked hill village with a swimming sinkhole (design only, 2026-12-10)

Lane E7 (future world planning), job `world-plan-cenote-pueblo`, for the L8 d world ladder. Docs only: nothing in `src/`, `features/`, `scripts/` or
`test/` changes. The place is our own invention, **inspired by** whitewashed hill villages and by cenotes in general; no real village, cenote,
church, plaza or brand is copied or named. Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck.

Tags: **[E]** read in code or a doc this session (file:line named), **(est.)** my estimate, not measured, **[J]** my judgment.
Pictures: `tools/verify/cenote-pueblo/{layout,lane,cenote}.png`, drawn by `tools/verify/cenote-pueblo/cenote-pueblo-mockups.html` with
`scripts/record-page.mjs`. The page is committed (`.gitignore:23` ignores only `verify-*.html`); the PNGs are gitignored (`.gitignore:76`) and
regenerate with the command at the end. They are flat 2D paintings of layout, colour and sizes, not the game's renderer or final art.

**Owner flags, in one place.** (1) `test/fixtures/ops/lanes.md:6` lists "never start these (owner): new worlds or places": this doc starts nothing.
(2) Section 0: whether to build at all, and after what, is the owner's call. (3) Section 9: a real world needs `walks.cenote` and a story record;
that is the save step already approved in principle, and nothing here builds it. (4) Section 10: **the brief's marigolds are the one thing
I changed on purpose** (they are tied to Day of the Dead), and cenotes are sacred to many Maya communities; both need a native reader first.
(5) Every local name in this doc is a **placeholder** for a native speaker.

## 0. Should we build it? Verdict: **build with changes, after a native reader has looked, and not before Harvest Hollow has landed**

1. **It is the first world whose water is the reward.** Swimming exists in the game (the Farm pond, the Park pond, the Docks canal, the Seaside),
   but no world is built *around* a pool you climb down to. A cool green swimming hole at the bottom of a hot white hill is a new feeling, not a
   re-skin: the Dune Oasis is sand and a camel, the Savanna is wide gold grass at sunset, the Andean terraces are cool mist (section 2).
2. **Three things the game already does well are enough.** A hill climbed in legs (the Gorge path), a pool with a shallow band (the Farm pond),
   and a carry story. No new verb, no new movement state, no new ride (section 4).
3. **It is cheap.** A small 90 x 100 m place, one water footprint, one lane, about 14 small houses: roughly the Farm's cost or less (section 7).

**The changes** (what this verdict cuts or alters from the brief, and why):

- **Altered: marigold lanes.** Marigolds (cempasuchil) are the flower of Day of the Dead, and a petal path is how that tradition guides its
  visitors; the brief's care rules exclude that imagery. The lane is **ochre earth edged with bougainvillea and potted geraniums**; yellow-orange
  flowers appear only as a few mixed pots, never as a path, an arch or an altar. If the owner and the reader both say plain marigolds are fine,
  they go back in as pots (decision D3).
- **Altered: hoopoe cut, motmot kept.** The hoopoe lives in Europe, Africa and Asia; a village with iguanas and a cenote is in the Americas, so the
  hoopoe would be a wrong-continent bird. The turquoise-browed motmot is a real bird of the Yucatan region and has a calm, tail-swinging look
  [J: confirm range and habit against a source before any words say so].
- **Cut: a church.** A whitewashed hill village in many people's minds has a church with a bell tower. A working church is a place of worship,
  so there is none; the bell is a **well-bell on a post in the plaza** (a village signal, section 5).
- **Cut first if the budget bites: the swim-only bonus find** (section 4.3), because it needs Sea Legs and no required step depends on it.

**When to say no instead.** If the reader says the cenote is not a thing to put in a game at all, the same village works with a *spring pool* or
*round tank* fed by a stone spout; the story and lane are unchanged and only the root-ringed bowl is lost. If the owner wants a hot-climate world
sooner and cheaper, the Dune Oasis already has a swimmable pool. Effort: **about 12 builder-days (est.), M**, in three slices (section 11).

## 1. What it is, in one paragraph

A small hill village at noon, always a bright warm day. Whitewashed walls, terracotta roofs, a blue door, a yellow shutter, pink bougainvillea
over a wall. A single ochre lane switchbacks up the hill from a round pool at the bottom to a small plaza at the top. The pool is a **cenote**: a
freshwater sinkhole in pale limestone, ringed by hanging roots and vines, with a shaft of sun on the water. Iguanas sun on the walls, a dog sleeps
in a doorway, a motmot swings its tail on a post and swallows skim the pool. The village's **well-bell has no rope**, so nobody can call anyone to
the plaza. A village cat, **Miel** (placeholder), asks the visitor cat to find three things (a cord, a hook and a handle), carry them up the
lanes one at a time, and then the bell rings.

## 2. How it differs from its neighbours (and is not a copy)

| | Dune Oasis | Sunset Savanna | Andean Terraces | **Cenote Pueblo** |
|---|---|---|---|---|
| Source | `2026-12-09-dune-oasis-design.md` section 2 [E] | `2026-12-09-sunset-savanna-design.md` section 1 [E] | `2026-12-09-andean-terraces-design.md` section 1 [E] | this doc |
| What it is | a dune walk with a palm pool, a sand slide, a dig and a camel | wide golden grass to the horizon, a rock outcrop, a watering hole at sundown, no buildings | five stacked stone terraces in drifting mist, a rope bridge, llamas | a **built village on a hill** with one lane and a swimming sinkhole at the bottom |
| Light | pale gold haze, warm fog | low sunset gold | cool mist, altitude light | **hard bright noon**: white walls, deep blue shade, no fog tint to speak of |
| Palette | sand, gold, palm green | gold, amber, dusk orange | slate, moss, mist white | **white, terracotta, ochre, one bright blue door, pink and cool green water** |
| Water | a small palm-ringed pool (landing and heart) | a muddy watering hole for animals | none central | **the place's reward**: a round bowl with a wade band and a deep centre |
| Main verb | slide, dig | watch herds, climb the kopje | climb, hop, herd | **climb the lane, carry, wade or swim** |
| Animals | camel | lion cub, herds | llamas, vizcacha, condors | iguanas, a sleeping dog, a motmot, swallows, fish |

**Honest overlaps, and the answer.** The Dune Oasis also has a swimmable pool: but its pool is where a slide *lands*, and here the pool is the
*end of a climb down* and the start of the story; they share the water footprint code and nothing else. The Andean terraces also climb in legs: the
terraces are stacked stone steps in mist, the lane is one switchback road between houses in hard sun. If both get built, the pair side by side is the
check (section 12, attack 2).

## 3. The place (pictures: `layout.png`, `lane.png`, `cenote.png`)

### 3.1 Size and layout, and the path-length budget

North up (north is -z, east is +x, the Farm's convention, `src/world/farm.js:22` [E]). **Walkable box 90 x 100 m (est.)**, x -45..45, z -50..50:
smaller than the Farm's 120 m ground [E, quoted in the Tulip Polder design section 3.1] and the Moor's 100 x 100 m, so the whole place is one view
from the hill's upper landing.

| Thing | Where (x, z) | Size | Notes |
|---|---|---|---|
| **Spawn** | (0, 36), on the cenote's north apron | | the child's first sight is the water and the foot of the lane (arrival signpost, as the generator places it) |
| **The cenote** | centre (0, 40), south edge | water circle **r 8 m**, shallow band **3 m**, deep centre **r 5 m** | section 3.2 |
| **Stone apron** | ring r 8..9.2 round the water | 1.2 m wide, flat | every point of the shore is walkable ground; the rim rises beyond it |
| **The rim** | r 9.2..14 on the south, east and west | 2 to 3.5 m high (est.), cream limestone | with a gap on the north where the lane arrives, and **four root stairs** (N, E, S, W) |
| **The lane** | from (0, 30) to (0, -30) | about **150 m** of path, 3 m wide, **rise 14 m, never steeper than 10 degrees** | three flat landings (10 m long) at one third, two thirds and the top |
| **Houses** | 14 small houses on both sides of the lane | 5 to 7 m wide, one storey, flat or low roofs | whitewash, ochre, pale pink, pale blue, a few terracotta roofs |
| **2. The dog's doorway** | (-22, -8), west side, lower landing | blue door, step | the dog sleeps on the step |
| **3. The iguana wall** | (22, -22), east side, middle landing | 10 m low garden wall, 1.1 m high | 4 to 5 iguanas sun on its top |
| **1. The plaza and well-bell** | (0, -38), top | 22 x 14 m, paved | the round stone well, a post with the bell, a stone bench, two trees |
| **Edges** | north z -48, east x 43, west x -43 | | houses' backs and garden walls, a double row of fig and tamarind trees; south: the cenote's rim and fig roots. A wall is the line; never a gap to fall through |

**Where it is worth walking:** (1) the plaza and bell, (2) the dog's doorway, (3) the iguana wall, (4) the cenote. They sit down the lane in a
line, so from any landing you see the next.

**Path-length budget [J].** The lane is about **150 m** from apron to plaza, which at a trot is about **2 minutes one way (est.**, the Polder's
300 m in 4 minutes, `2026-12-10-tulip-polder-design.md` section 3.2**)**. The whole story is three one-thing round trips: dog about 70 m up, wall
about 100 m up, cenote about 150 m up, so **about 640 m walked, about 8 minutes over the whole arc, never more than 5 minutes in one sitting** (est.).
A child who wants to skip the climb can leave and the step waits.

### 3.2 The cenote and where swimming starts and ends

This section is the part that must be right. Facts first, all **[E]**:

- Every cat wades: a footprint with a `shallow` width lets a cat in the band at its shore and holds her at the band's inner line
  (`src/player.js:318-323`, `src/playermove.js:170-176` `pushIntoShallow`). The Farm's pond is exactly this: `{ kind: 'circle', r: 7, shallow: 1.5, decks }`
  (`src/world/farm.js:70`).
- **Only a cat with the Sea Legs skill swims into the deep.** `canSwim` is `hasSkill(state, 'sea-legs')` (`src/player.js:347`); the skill is earned by
  "Explore the Seaside 5 times" (`src/skills.js:253-255`). Water collision is skipped entirely for a cat that can swim (`playermove.js:259-261`).
- The wading/swimming look and slow-down come from the water state machine (`src/waterstate.js:6-26`: dry, wading, swimming, with hysteresis
  and a shake on leaving); swimming pace is `SWIM_SPEED` 0.55 (`src/player.js:324-336`) and wading `WADE_SPEED` 0.8 (`waterstate.js:20`); the swim look
  is `swimLook` (`src/cat/swimpose.js:117`, `STROKE` at `:22`).
- A cat that finds herself in water she cannot be in is pushed out on its first grounded frame ("no input required and no way to hold it under",
  `playermove.js:262-272`), by `nearestDry` (`src/world/water.js:443`) or `nearestShallow` (`water.js:343`).
- The Reef's `FLOAT_PADDLE` float (`src/game/avatar.js:84`) is a *different* thing (swimming up and down off the sand); the cenote does not use it.

**Design, from those facts** (picture: `cenote.png`):

1. **Where wading starts and ends.** The water is one circle footprint, `{ id: 'cenote', kind: 'circle', x: 0, z: 40, r: 8, shallow: 3 }`. Everyone walks
   in from the apron to the band's inner line, 3 m in, knee-deep, as a non-swimmer: the whole band is a ring of shallow water a child can
   splash in. **Everything the story needs is inside the band** (the handle, section 5), so a child without Sea Legs never needs the deep.
2. **Where swimming starts and ends.** Swimming starts at the band's inner line (radius 5 m from the centre) and covers the **deep centre, r 5 m,
   about 78 m²**; it ends the moment she is within `DRY_HYST` (0.1 m) of the waterline on the apron (`waterstate.js:25-26`). The worst swim is
   centre to apron: **8 m at SWIM_SPEED 0.55**, a few seconds (est.).
3. **The apron rule (what makes her never stuck).** A swimmer is not held by water walls (`playermove.js:259-261` skips the water pass), so the
   danger is the *edge*: a taller rim collider right at the waterline would pin a swimmer in the pool. So: **a flat, walkable stone apron 1.2 m wide
   runs unbroken round the whole water**, with no collider closer than 0.5 m outside it, and the rim begins beyond the apron. From any point
   on the water's edge a cat stands on the apron and reaches a root stair or the north lane within **at most 14 m** (a quarter circuit, est.).
4. **Four ways out.** Root stairs at N, E, S and W, each a run of 4 steps 0.3 m high and 1.5 m wide (the Farm's `STEPS` shape [J]), take her from
   the apron up through the rim to a flat terrace (fig tree and bench). The north one is the lane's own wide ramp. The east, south and west terraces
   are dead ends, **flat and open, never pockets** (the test below checks each is walkable out).
5. **What non-swimmers see.** The deep centre is drawn deeper teal (the Park pond look is `PARK_POND_LOOK`, `farm.js:307-310`; the cenote uses a
   greener tint, section 7), and the band line is the water's colour change. A non-swimmer pressing in stops on the band's inner line, "dead still"
   (`playermove.js:163-165`), which is the existing, already-liked behaviour at the Farm pond. **No new text hint**: the game's own water hint
   (`src/game/tips.js:192`, `player.canSwim`) already tells a non-swimmer she can paddle the shallows.
6. **A sunken look, not a sunken floor.** Water is flat at ground level; the bowl effect is the rim rising 2 to 3.5 m on three sides and the hanging
   roots (a real cenote is a pit). A true sunken bowl (water 2 m below the apron, a lane down) would need ground heights under a swimming cat; whether
   the heightfield path supports that with the water pass is **not verified**, so slice 1 builds the at-grade version and tests a sunken one only as an
   option (attack 4).
7. **Never stuck, in tests** (section 8): a flood of the 0.25 m grid over the water, apron and terraces (every walkable cell reaches the spawn; every
   water cell within the band is within 3 m of the apron; from every swim cell the apron is within 8 m); a seeded random swimmer with and without Sea
   Legs, 200 seeds of 300 simulated seconds, always ends on a free spot; no collider within 0.5 m of the apron.

### 3.3 How a small hill stays interesting

1. **Two heights**: the lane climbs 14 m, so from the top landing you look down on every roof and the pool. The Farm and the Polder are flat.
2. **One line that leads**: the lane switchbacks on the hill and the bell post is the top of every view down it.
3. **Colour that names places**: "the blue door", "the pink wall", "the yellow shutter" are each one house, so a child can say where she is without a map.
4. **Things that move on the stillness**: iguanas' head-bobs, the motmot's tail (a slow swing), swallows over the water, the bell and its post.
5. **Water as the low point**: every view down the lane ends in green water at the bottom.

### 3.4 How the far edge is hidden

- **North and sides**: garden walls and houses' backs (no windows), a double row of fig and tamarind trees merged into one tree bucket, 8 to 10 m (est.),
  and a painted horizon card behind them (hills and far roofs as flat silhouettes) in the Moor's horizon pattern (`MOOR_HORIZON`, `moor.js:185`,
  quoted in the Tulip Polder design [E]).
- **South**: the cenote's rim and fig roots hide everything past the water; the rim at 3.5 m is higher than the cat's eye.
- **Everywhere**: a faint warm heat-haze line; the bare rung's `fogFar` cap of 85 m (`quality.js:295`, quoted in the savanna design section 5a [E]) is
  larger than the 90 x 100 m box.

## 4. What the cat does there

No new verb, no new movement state, no ride.

### 4.1 The signature: climb the lane, carry one thing at a time

The existing **carry** kind (`src/jobs/kinds.js:55`, with `grab: true`, the Gorge's toy mouse shape, `src/jobs/places/gorge.js:171` [E, quoted from the Hill
Path design section 5]): take a thing, carry it to a mark, put it down. There is no timer, no spill and no fail; the carry kind has no such rule.

### 4.2 The other verbs (all existing kits)

| Verb | Where | Kit |
|---|---|---|
| Wade | the cenote's band | the existing wading (`waterstate.js`) |
| Swim | the cenote's deep centre, **Sea Legs only** | `canSwim`, `swimLook` (`swimpose.js:117`); nothing new |
| Climb a low wall | the iguana wall (1.1 m) | a vantage perch (`src/climbing.js`, rules **not read this session**: slice 1 checks them) |
| Press by a thing | the bell cord, the hook | the existing action button (a prompt like the Polder's winch) |
| Sit and look | the plaza bench, the landings | the existing rest |

### 4.3 The swim-only bonus (optional, cut first)

A **glinting pebble** on the cenote floor in the deep centre: one per walk, a Twinkle, collectable by a cat with Sea Legs, gives a small Celebration and
nothing saved. No story step needs it. It exists to make the deep worth swimming to. It is cut first if the budget bites; it is **not** a find or
keepsake (no catalogue id, no save).

## 5. The story: "The Bell Has No Rope" (Miel, four stages, one a day)

**Miel** (a placeholder name, Spanish for honey): the village cat, an older, round, honey-coloured cat with a white chest and a faded blue collar,
unhurried and warm, who sits by the bell. Our own invention; the name is checked against `src` and `docs` in slice 3 and with a native speaker now (D2).
**No people shown**: no villagers, no costume; the village is quiet at noon (the Viking boat and Venice designs use the same animals-only rule, and
the research suggests it, `docs/research/2026-12-08-world-landmarks-pack.md:194`, 5.8) [E]. Supporting cast: the sleeping dog (unnamed), the iguanas,
the motmot, the swallows, the fish.

**One line.** The village's well-bell lost its rope, so no one can call anyone together. The cat finds a cord, a hook and a handle, carries them up
one at a time, and when the cord is hung the bell rings.

Cues use the cue language exactly (`2026-12-08-cue-language-design.md`, as the Polder's section 5 quotes it): the camera beat on each step, the head
turn after 10 s, the **Pillar** after 20 s or when she asks (meow), the paw trail when asked, the **Map pin** while a step is open, one line from
Miel on the second ask; **Call rings** from Miel; a **Twinkle** on a thing to take or use; a **Celebration**, never gold stars; meow is "asking for help"
and never a story action. Nothing here invents a new mark.

| Stage | What she does (child-sized steps) | Cues |
|---|---|---|
| **1. The Cord** | (a) Go to Miel at the bell. She looks at the empty post. (b) Walk down to the blue door: the dog sleeps on a coil of cord. Walk softly beside it (no jump, no meow needed): the dog sighs and rolls over, and the cord is free to take. (c) Carry it up to the bell post: it hangs. | Call rings from Miel; camera beat on the bell, then the doorway; Twinkle on the cord; Pillar on the doorway after 20 s; Map pin on the plaza, then the door |
| **2. The Hook** | (a) Miel: "the cord needs a hook". (b) The iron hook lies on the iguana wall's far end; she climbs onto the wall (the iguanas shuffle politely aside and settle again, they never bite or flee off the map), takes the hook. (c) Carry it up and press by the post: it hangs. | Camera beat on the wall; Twinkle on the hook; Pillar on the wall after 20 s; Celebration on the hook fixing |
| **3. The Handle** | (a) Miel: "a pull needs a handle". (b) Go down to the cenote. Wade in: the wooden handle floats in the band (never in the deep). Take it. (c) Carry it up the whole lane. | Camera beat on the cenote and the glint; Twinkle on the handle; Pillar on the band after 20 s; Map pin on the cenote |
| **4. The Bell** | (a) At the post, press the handle on the cord. The bell swings and rings, once plain and clear. (b) The motmot calls, swallows rise over the lane, the dog lifts its head. Miel: "Now they will come." | Call rings; camera beat on the bell; Celebration as it rings |

**Rules kept** [E, from the sibling designs]: one stage a day; nothing fails (a dropped item stays; a missed step waits; leaving the place pauses
it); no toast from the arc; words in both word sets (`src/clanwords.js`, `src/offclanwords.js`), no series words (Miel is a village cat, not a clan
name); no player text into HTML. The wading is shallow and the handle floats in the band, so a child without Sea Legs finishes the story.

**After the story** the bell keeps its cord, the bell can be pulled on any walk (the action button by the post, a plain ring), and the place jobs open
(they wait for the story, `STORY_DONE_STEP` in `src/jobs/jobflag.js` [E, per the Polder design section 5]).

## 6. Place jobs (two, a third optional), checked against existing ones

The game's job shapes are worn thin ("carry the small thing, follow the small animal"; six "lead the little one home" jobs,
`great-outdoors-adversarial-review.md` section 2 [E, as the Polder design cites]). So: no lead-the-lamb, no follow-the-bird.

- **J1 "Soft paws" (`cenote-iguanas`)**: a **search** (`kinds.js:74`) for the five iguanas hidden along the walls and rooftops of the lane, with one
  new feel: **iguanas shuffle away if she runs past and stay if she walks**, so a child finds them by slowing down. A walk-speed check, no timer, no fail;
  a missed iguana simply stays. New: a tiny pure "walking speed under N" test; familiar: search.
- **J2 "Cool drink" (`cenote-fruit`)**: carry a ripe fruit (plain, unnamed, a fig) from the fig tree at the cenote terrace up to the dog on the lower
  landing, who is waking. A short carry with a landing that wags. Familiar, deliberately small.
- **J3 "Two hands on the bell" (`cenote-bell`, optional, needs two cats, off unless `?needstwo=1`)**: two cats pull the cord at the same time
  (`calm` moment kind, `src/jobs/needstwo.js:19-23` [E, quoted in the Hill Path design]); alone, it gives up after 90 seconds (`needstwo.js:11`).
  This is the one co-walk touch; it is optional and cut first with the bonus find.

Job words and the job recipe key follow `docs/new-world.md` ("What this test does not check": `JOBS_KEY`, `STORY_DONE_STEP`) [E].

## 7. Budget: triangles, meshes, draws, light and the iPad 7

The rule is VISUAL-PASS section 0: **meshes (draws) are the scarce resource, triangles are nearly free** (`docs/VISUAL-PASS.md:33`;
`test/budget.test.js` header [E, quoted in the Polder design section 7]). `docs/beauty-backlog.md:24` says the same: "Per-vertex colour beats new
meshes; new meshes cost draws, triangles are cheap" [E].

### 7.1 The whole place (all est., measured in slice 1 and set at measured +12%, the Farm's and the Market's ruling)

| Thing | Triangles | Meshes | Casters | Notes |
|---|---|---|---|---|
| Ground (hill, lane, apron, steps, whitewash and earth as vertex colour) | 8,000 | 1 | 0 | one vertex-coloured heightfield, like the Reef's seabed (`reef.js:2`) [E, quoted in the Dune design] |
| Water (the cenote) | 200 | 1 | 0 | `createWater` (`src/render/water.js:974`, used by the Farm pond at `farm.js:307`) [E] |
| 14 houses, walls, arches, steps, pots, plaza, well, bench | 9,000 | (paint bucket) | 1 | merged; whitewash by vertex colour, roofs terracotta |
| The rim: cream limestone bowl | 4,500 | 1 | 1 | `rockTerrain` shape (`src/world/rocks.js:200`), pale palette (`ROCK_LOW`/`LEDGE_COLOR`, `rocks.js:102,104`), one merged mesh |
| Hanging roots and vines (do not sway) | 1,500 | 1 | 0 | noCast; thin strips, no new material [J] |
| Light shaft over the water | 12 | 1 | 0 | one additive noCast strip, the Pines' shaft pattern (`docs/beauty-backlog.md:54`, PIN-1) [E] |
| The bell and post (the bell swings: a turning Group) | 200 | 1 | 0 | `noMerge`, like a ride's turning part (`fairrides.js:13-15`) [E] |
| Trees (about 25: fig, tamarind, a few palms) | 6,000 | 1 | 1 | the tree bucket |
| Bougainvillea masses, pots, small plants | 2,500 | 1 | 0 | noCast detail bucket |
| Horizon card | 400 | 1 | 0 | |
| **Built place** | **about 32,000** | **9** | **3** | |

**Life** (the walk's, counted separately, as other places count theirs): Miel about 450 triangles (the villagers' pattern [E, dune design section 6]);
the sleeping dog from `src/yarddog.js` (one friendly dog lying by its kennel on its lawn, `yarddog.js:6-13` [E]; whether it can lie on a doorstep is
slice 2's check); 5 iguanas at about 250 each (a new small lizard, the main new creature); 1 motmot at about 250; 6 swallows (the sky life,
`src/skylife.js:6` is one `InstancedMesh` [E, per the Hill Path design]); small fish as one instanced mesh of about 8 fish. **About 3,500
triangles and 6 to 8 meshes of life** (est.).

**Proposed row in `test/fixtures/area-budgets.json`** (a new row; no existing row raised): **meshes 18, casters 7, triangles 42,000** (est.), until
slice 1 measures and re-sets it at +12%. For scale: Snowville 6 / 3 / 47,400, the Jungle 9 / 4 / 55,900, the Farm 280 / 210 / 62,000
[E, `area-budgets.json`, quoted in the Polder design]. **The triangle caps in `docs/beauty-backlog.md`** (the per-area `*/70,000` pattern, lines 53-55 and
the "blocked until the row is raised" note at `:138`) do not bind here: this place is a new row and far below them.

### 7.2 Light and colour (kept distinct from Dune, Savanna and Andean)

The place sets its own `scene.userData.dayLook` (`src/weather.js:138-149`, the Dune design's method [E]): **a clear, high noon sky and a short, faint
warm fog**, so shadows are crisp, not golden-hour. Colours: whitewash white, terracotta, ochre earth, one bright blue (the door), pink
(bougainvillea), a limestone cream, and the cenote's cool teal-green. No sunset tint (the Savanna), no gold haze (the Dune), no mist (the Andean). **Cost:
0 draws, 0 triangles.** White walls in hard light are the overdraw/overexposure risk: slice 1's pictures check that the bare rung does not blow out.

### 7.3 The iPad 7

The iPad 7 is graphics-bound (cpu about 7.5 ms of a 40 ms frame in the Gorge, `world-pack-ideas.md:23` [E, quoted in the Polder design]). This place is
kind to it: one water plane, no post-process, ~9 built meshes, no big fields. Its risks are the **overlap of white houses on a slope** (overdraw) and the
**additive light shaft** (kept to one thin strip; dropped on the bare rung). Slice 1 ends with a frame-time reading on the owner's rig before life is
built (the savanna design's rule, section 5a item 4 [E]).

## 8. Test plan (a walk that cannot get stuck)

All pure Node, in the area's own `test/cenote.contract.test.js` (CLAUDE.md: new rows go in the area's contract test; the generator creates it):

1. **Never-stuck flood** on a 0.25 m grid (the Gorge and Dune method): every free cell, water band cell, apron cell and terrace cell reaches the spawn;
   the lane is at least 2 m wide and never over 10 degrees; no point on the lane is more than 12 m from a flat spot.
2. **The water rules** (`src/world/water.js`'s own functions): the apron is continuous round the whole circle; **no collider within 0.5 m of the apron**;
   from every swim cell the apron is within 8 m; every band cell is within 3 m of the apron; `nearestDry` and `nearestShallow` from every water cell
   return a free spot; each of the four root stairs links apron and terrace at 0.3 m risers.
3. **Swimmers, with and without Sea Legs**: a seeded random walk, 200 seeds of 300 simulated seconds each, with `canSwim` true and false, always ends on a free
   spot; a cat placed in the water at any cell is out on its first grounded frame without Sea Legs.
4. **Story**: the four stages walked end to end in fake time from any start; every item reachable by a cat without Sea Legs; the handle's start point is inside
   the band; a dropped item can be picked up again; leaving mid-stage and returning resumes it.
5. **Jobs**: J1's iguanas are all reachable by walking; the walk-speed check never fails the walk; J3 gives up after 90 s alone.
6. **Words**: both word sets, no series words, the banned-word scan of section 10; no player text into HTML (`escapeHtml`, CLAUDE.md).
7. **The care rules as tests** (section 10): the allowed prop-id list; no `src/people/` kit loaded; no emissive or text/canvas texture on any prop; a sound-name list.
8. **Budget row and chunk size**; `npm run headroom` unchanged; flat-trace fixtures untouched (nothing here changes flat-ground physics).
9. **A picture sheet** from `tools/verify` at each slice end, including the phone view (390 x 844).

## 9. Switch, manifest, editions, save, size

**Id `cenote`, switch `?cenote=1`**: a dev switch the generator writes (`src/devworlds.js`) [E per the Polder design section 9; the generator `scripts/newworld.mjs`
is **not on `main` yet** (checked 2026-12-10: `ls scripts/newworld.mjs` finds nothing), it is on Harvest Hollow's PR #560 branch]. If it has not landed
when this is built, slice 1 hand-adds the tables per `docs/new-world.md` "The hand tables the test checks".

**Slice 1 manifest row** (`features/worlds.json`, the generator's shape):

```json
{
  "budget": "staged", "flag": null, "gate": null, "id": "cenote", "jobs": null, "map": null,
  "modules": ["src/world/cenote.js"], "nameKey": null, "region": null,
  "storyPlace": false, "storyRecord": null, "walksKey": null
}
```

**At release (slice 3)**: `jobs` `"src/jobs/places/cenote.js"`, `map` `{ "node": "cenote", "table": "STREET_PLACES" }` (or `GATE_PLACES`, reached by a road or a gate,
`GATEWAYS` in `src/worldmap.js`) [J], `nameKey` `"CATALOG.areas.cenote.name"`, `region` **`"other"`** (the other-worlds region, `src/regions.js:26-32`: it
is not an urban, suburban, shore or wild place) [E, with `regions.js` read this session], `storyPlace` true, `storyRecord` `"cenote"`, `walksKey` `"cenote"`. Then every
hand table in `docs/new-world.md` ("The hand tables the test checks": `AREA_LOADERS`, `CATALOG.areas`, `defaultState().walks`, `STORY_PLACE_IDS`,
`PLACE_STORIES`, `REGIONS`, `LAYOUT`, `ICON`, `JOB_PLACES`, `PLACE_LOADERS`, the place pictures) [E].

**Editions, one line per slice** (this PR adds none; `test/editions.test.js` fails without them when the code lands).

Slice 1, layout (a dev switch, the generator's shape):

```json
{"id":"world-cenote","kind":"feature","desc":"Cenote Pueblo (the sunny hill village world, slice 1: the place only)","switches":["?cenote"],"default":"off; ?cenote=1 starts a solo walk there (a dev switch, not in the menu)","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not built"}
```

Slice 2, life: the same line, `desc` extended with "(slice 2: the life: iguanas, dog, motmot, swallows, fish, the swim bonus)"; **no new switch**.

Slice 3, story (release):

```json
{"id":"place-cenote","kind":"place","desc":"Cenote Pueblo (Miel, the well-bell, the lane, the cenote)","area":"cenote","switches":["?cenote"],"default":"off until the owner and a native reader have seen it; then on","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not started; see the design doc's care rules"}
```

**Save keys.**

- **Slices 1 and 2: none.** The generator adds no catalog row, no map place, no gate, no walks key, no save change [E per the Polder design section 10].
- **Slice 3, the save step approved in principle by the owner (2026-12-09 / 12-10, the world save step for three world ids):** the **new area id**
  (`walks.cenote` in `defaultState().walks`, `src/progsanitize.js`; without it "the walk count becomes NaN for good", `docs/new-world.md:49`), the **story
  record** (`'cenote'` in `STORY_PLACE_IDS`, `src/placestory/save.js:22`), and the **walk key** for the walk-scoped arc's progress. Its
  `docs/save-format.md` entry and the save-keys fixture follow the approved pattern (the previous entry byte-for-byte plus the new keys, CLAUDE.md). **Do not build;
  this doc only names what it will need.** It joins the save step for the other approved worlds rather than adding its own.
- **Not planned, each would be "save change: the owner's yes"**: a keepsake (a motmot feather, a pebble), a saved best for Soft paws, anything that remembers
  the bell's state or the swim bonus.
- `test/fixtures/flat-trace.*.json` stay byte-identical.

**Size and start-up.** Everything lazy: one `AREA_LOADERS` row (`src/world/areas.js:56-58` shape, `farm` as the pattern) and one entry-module row (`areas.js:107`).
**Start-up growth: about 0 (est. under 0.2 kB)**; the recorded figure is **625.93 kB, slack 0.5** (`test/fixtures/startup-kb.json` [E]); the 720 kB ceiling
is not touched; `npm run headroom` decides. **Area chunk about 35 to 50 kB gz (est.)**, under the 110 kB area ceiling (`AREA_GZIP_CEILING_KB`,
`scripts/buildjson.mjs:54`) [E]; story, life and jobs go into a stage if the generator stages it.

## 10. The cultural-care section

Context: the research's own bar (`world-landmarks-pack.md:187-195`, section 5): "No caricature ... accents ... costume-party clothes ... 'mystic' or 'exotic'
framing"; "Real, local, specific"; "Sacred and burial sites are places to admire, not playgrounds"; "'Inspired by', not 'replica'"; names "chosen with a
native speaker"; consider animals-only casts [E]. The Hill Path design's rules R1 to R9 are the model (`2026-12-09-hill-path-design.md` section 1) [E].

### The rules (each testable or checkable)

| # | Rule | How it is kept or checked |
|---|---|---|
| C1 | **No people shown, and none in costume.** The village is quiet at noon: no villagers, no musicians, no dancers, no `src/people/` kit. | A constant cast list; a test that no people kit is loaded. |
| C2 | **No sacred site, no ritual.** No church or chapel (the bell is a well-bell on a post, no cross, no saint), no pyramid or ruin, no altar, no shrine or niche with objects, no offering, no candle, no incense. **The cat only walks, wades, swims, carries and presses.** | The place's prop-id list is fixed and a test enforces it; the action list in sections 4 and 5. |
| C3 | **The cenote is a village swimming hole, not a ritual pool.** Cenotes are sacred in Maya tradition, and some are protected. No real cenote is named, copied or used as a model; no offerings, no figures in or at the water, no "ancient" or "sacrificial" or "lost" story; no skeletons or bones; nothing dropped in the water as a gift. | Words lint; the prop-id list; the story is a bell and a rope. |
| C4 | **No Day-of-the-Dead imagery**: no skulls, no sugar-skull faces, no papel picado banners, no ofrenda or altar, no candle rows, no petal path, no calavera anything. **Marigolds are the brief's, and are the one flower tied to it**: kept to a few mixed pots, or dropped (D3). | A banned-word list and a banned-prop list; a test that no prop id contains them. |
| C5 | **No flags, no logos, no real brands.** No national colours as a motif (a red-white-green stripe), no coat of arms, no eagle-and-snake, no brand names on a stall or a bottle. The village has **no shops, no signs with writing**. | No text textures anywhere in the area (as Hill Path R3); a test. |
| C6 | **No stereotype set dressing.** No sombrero, poncho, mariachi, siesta joke (a *dog* sleeping in a doorway is fine; a person asleep under a hat is the cliché), piñata, cactus-and-skull desert, "fiesta" accents, or "exotic" or "mystic" words. Surfaces are plain: whitewash, terracotta, ochre earth, blue paint. **Ordinary specific things instead:** a well, a bench, pots, bougainvillea, figs. | Banned-word scan on both word sets; the prop-id list; a human read. |
| C7 | **Real animals only, doing real things.** Iguanas (spiny-tailed iguanas sun on walls in the region), a motmot (a real regional bird), swallows, fish, a dog. No dragon, no spirit animal, no talking statue, no animal in clothing. | The cast is a constant; creature ids checked. |
| C8 | **Geography honesty.** Real cenotes form in flat limestone (the Yucatan Peninsula); whitewashed hill villages are mostly elsewhere in highland Mexico and other countries. The place is a **made-up composite**: it never says it is a real place or a real region. **The postcard names a region only if the reader approves** (D4). | Postcard wording marked "check against a reliable source"; nothing ships until a reader signs it off. |
| C9 | **Names chosen with a native speaker.** The place's name, Miel, and any local word (cenote, pueblo, the bell's name) are **placeholders** until a native speaker of Mexican Spanish **and, if the word "cenote" stays in the game, someone from or close to a Yucatec Maya community** has read them; spelled correctly with accents, said right in any audio. | D2. |
| C10 | **No sacred music.** No chanting, no church bell tone, no liturgical sound. The bell is one plain, small, wooden-knock-and-metal sound; wind, birds, water, footsteps. | A sound-name list; the bell's sound chosen with the reader. |
| C11 | **A native reader looks at the finished pictures, the names and the words before any public build.** A gate on release, not on design. | The owner arranges it (D1, D2). |

### Who the owner should ask (one line)

**One reader who is Mexican (ideally from or familiar with Yucatan *and* the highlands), plus, for the word and the water, someone from or close to a
Maya community**, for ten minutes with the three pictures: "Is a village swimming hole with this name and these animals fine, or does the cenote or the white
village feel wrong?" The Hill Path design recommends the same pattern (`2026-12-09-hill-path-design.md` section 1, R9) [E].

### Honest limit

**Even a plain, ritual-free cenote can feel wrong** to people for whom these water places are sacred, and no amount of care in the geometry removes that.
Equally, many Mexicans swim in cenotes daily and would find the idea of excluding them odd. That tension is for a person to decide, not for me. The fallback in
section 0 (a spring pool or round tank) loses only the root bowl. If the reader says "do not use that place at all", the world should **not** be built (see
section 13).

### Postcard (draft, flagged)

> **Postcard (draft, check against a reliable source before use):** "A cenote is a sinkhole where the roof of a limestone cave has fallen in and the fresh
> water below shows. Many are in Mexico's Yucatan, where families and visitors swim in them. *Look for the roots reaching down to the water.*"

The facts are **my recollection, not verified**: a reader supplies or corrects them, and whether the card says "Mexico" at all is D4. No real cenote is named.

## 11. Slice plan (lane L8 d): layout, then life, then story; one job each, behind `?cenote=1`

Built from the world generator once PR #560 merges: `node scripts/newworld.mjs --id cenote --name "Cenote Pueblo"` (`docs/new-world.md` "The generator",
on PR #560's branch) [E per the Polder design]; if it has not landed, by hand per `docs/new-world.md`. New area tests go in `test/cenote.contract.test.js`.
Weights as the Skyreach and Hill Path docs use them: **1 = about a day, 2 = two days, 3 = three to four days, 4 = a week** (`2026-12-09-hill-path-design.md` section 10).

| Slice | What | Size (est.) | Ends with | Owner |
|---|---|---|---|---|
| **0. Review** (not code) | A native reader reads this page and the three pictures; the names, the flower question (D3) and the cenote are decided. | n/a | the reader's yes or no | **Yes: D1 to D4** |
| **1. Layout** | Generator run; `cenoteplan.js` (every number above); the heightfield, lane, apron, rim, root stairs; the water footprint (`shallow: 3`); houses, plaza, bell post (static); trees, horizon, `dayLook`; the light shaft. Tests: the never-stuck flood, the water rules, the budget row. | 4 days (weight 3) | a picture sheet (the lane, the cenote from the apron, the plaza, the phone view) and an iPad 7 frame reading | no |
| **2. Life** | Iguanas, dog, motmot, swallows, fish; the swimmers' tests; jobs J1 and J2 (J3 and the swim bonus only if the measured budget has room). | 4 days (weight 3) | picture sheet incl. the bare rung | no |
| **3. Story** | Miel, the four stages with their cues, words in both sets, the catalogue row, map, region, `walks.cenote`, the story record, the story card, the release editions line. Tests: the arc walked end to end; word-set parity and the banned-word scan. | 4 days (weight 3) | final picture sheet and phone check | the save keys are approved in principle; it merges after HQ's review (CLAUDE.md). Turning the switch on for everyone waits for the owner's pictures and the reader |

Total **about 12 builder-days (est.)**, the research's M. **Nothing starts before D1.**

## 12. Attacks on this design, with answers

1. **"Marigolds are the whole colour of Mexico; you took them out."** [J] They are also the flower of Day of the Dead and a petal path is part of that
   tradition (`C4`); a bright bougainvillea, geranium and ochre lane keeps the colour without that link. If the reader says pots are fine, they are
   back (D3).
2. **"This is the Dune Oasis or the Andean terraces with a pool."** [E, section 2] Different light (hard noon, not gold haze or mist), different
   verb (climb a built village and carry, not slide and dig or herd), and a different centre (water as the reward at the *bottom*). If two are built
   side by side, the Dune and the Cenote must not both have a palm-ringed pool: the cenote's bowl, roots and rim are what keep them apart.
3. **"A story with a bell is a church story."** [J] The bell is a **well-bell on a post**, a village signal, with no tower, cross, saint or hall (C2,
   C10). The reader decides whether even that reads wrong.
4. **"The cenote is a flat pond; where is the sinkhole?"** [J] The rim (2 to 3.5 m of limestone on three sides), the hanging roots, the light shaft
   and the apron make a pit-like bowl at grade. A truly sunken floor is better looking but needs ground heights under the swim, **not verified**; slice 1
   tries it only after the at-grade version is green.
5. **"A swimming goal that most kids cannot reach (Sea Legs is earned) is a bad reward."** [E] It is not the goal: every story step is in the wade band
   (section 3.2, section 5). Swimming is the deep centre's extra, plus one optional pebble. And the place is a reason to want Sea Legs.
6. **"A dog and a handful of iguanas are weak ambient life."** [J] They are small, calm and real; the J1 "Soft paws" job gives the iguanas a reason
   to be looked for, and the motmot and swallows move on the stillness. The research's other worlds lean on the same few animals.
7. **"Replay: is the climb worth the fifth visit?"** [J] Honest: low, like most story places; the swim and the cord-pull are the replay. A strong first
   visit, a calm place to swim.
8. **"Real places and brands."** No real village, church, cenote, plaza or brand, no flag colours as a motif; the village has no signs with writing
   (C5). Words are plain English ("the lane", "the bell", "the pool") apart from at most one placeholder.
9. **"Did you verify?"** Read this session: the Tulip Polder and Hill Path designs, the Dune, Savanna and Andean designs' headers and section lists,
   `docs/new-world.md`, the research pack section 5 (`world-landmarks-pack.md:175-200`), `src/world/water.js` (header and the shallow, nearest-dry code),
   `src/playermove.js:150-300`, `src/waterstate.js:1-40`, `src/player.js:318-356`, `src/skills.js:253-262`, `src/cat/swimpose.js:1-30`,
   `src/cat/reefswim.js:1-20`, `src/regions.js:15-45`, `src/world/areas.js:52-120`, `src/world/farm.js:70,300-312`, `startup-kb.json`,
   `.gitignore`, `scripts/record-page.mjs`. **Not verified:** whether a sunken floor works with the water pass; `climbing.js`'s rules for the wall;
   whether the yard-dog can lie on a doorstep; the real cost of the rock bowl (`rockTerrain`) in a small place; the motmot's range and habits;
   every real-world fact (all on the postcard, all flagged); the names; the exact chunk size.

## 13. "Do not build if ..."

**Do not build if** (a) a native reader (a Mexican reader, and one from or close to a Maya community for the cenote) says the cenote, the village or the
combination should not be used, **or** (b) the owner does not want a world with a sacred-adjacent water place at all, **or** (c) Harvest Hollow's
generator (PR #560) has not landed and the hand-built tables would cost more than the layout slice (then wait), **or** (d) slice 1's pictures show the
white-house overdraw makes the iPad 7 miss its frame time and the lane cannot be thinned without losing the look.

## 14. OWNER READ REQUIRED BEFORE ANY BUILD

> **Do not start this world until the owner has read this section and answered D1 to D4.** The ladder (lane L8 d) can build it; the care rules in section 10
> say it must not be started without a native reader, and the brief itself says so.

- **D1. Build or not, and after what.** Recommend: not yet; build after Harvest Hollow has landed and a native reader has looked at this page and the three
  pictures. A fair answer is also "never"; the doc loses nothing by waiting. **Likeliest to change.**
- **D2. Names and the reader.** The place's name, Miel, the word "cenote", and any local word are placeholders. Ask **one Mexican reader (and, for the cenote,
  someone from or close to a Maya community)** for ten minutes with the pictures. **Likeliest to change.**
- **D3. The marigolds.** Recommended: **leave them out of the lane**; keep ochre earth, bougainvillea and geraniums; marigolds only as a few mixed pots, and only
  if the reader says so. The brief's "marigold lanes" is changed here on purpose.
- **D4. The cenote and the postcard.** Keep the cenote (recommended only if the reader agrees) or fall back to a spring pool or round tank; and whether the
  postcard names Mexico or the Yucatan (recommend: only if the reader supplies the words).
- **D5.** Sea Legs: the story needs only wading (recommended, section 3.2). Whether the swim bonus pebble (section 4.3) is in or cut (recommend: cut unless slice 2
  measures room).
- **D6.** J3 (two cats on the bell, behind `?needstwo=1`): in or out (recommend: out first).
- **D7.** The way in: a road from a street place, a teleport gate, or a flag-only prototype with no map card (recommend flag-only first, as the Hill Path and
  the Skyreach do).
- **D8.** Save: **none for slices 1 and 2**; slice 3 joins the world save step already approved in principle; nothing here builds it.

## Pictures (PNGs gitignored; regenerate with the page)

`node scripts/record-page.mjs --url file://$PWD/tools/verify/cenote-pueblo/cenote-pueblo-mockups.html --out tools/verify/cenote-pueblo --shots layout,lane,cenote`

| Picture | What to judge |
|---|---|
| `tools/verify/cenote-pueblo/layout.png` | the top-down layout: the size, the climb order (water, dog, wall, bell), the apron and water rings, and whether four spots read at a glance |
| `tools/verify/cenote-pueblo/lane.png` | the lane at noon: white, terracotta, ochre and one bright blue; the sleeping dog and iguanas; warm, not busy; no marigold path |
| `tools/verify/cenote-pueblo/cenote.png` | the reward: the light shaft, cool green, hanging roots, the root stairs, and a wade band wide enough that a non-swimmer still gets water |
