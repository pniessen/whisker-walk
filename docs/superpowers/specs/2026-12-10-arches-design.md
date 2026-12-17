# The Stone Windows: an Arches-inspired world (design only, 2026-12-10)

> **Replaced (2026-12-10)** by [one red-rock desert world](2026-12-10-red-rock-desert-design.md), where this is zone 2. Do not build from this on its own.

Lane E7 (future world planning), job `world-plan-arches`. Docs only: nothing in `src/`, `features/`, `scripts/` or `test/` changes. The owner asked for an "Arches" national-park-inspired area on 2026-12-10, one of three American-landscape ideas designed together (`world-plan-yosemite`, `world-plan-desert-southwest`, this one). Players: two children; gentle, no fail screen, no way to be stuck. Tags: **[E]** read in code or a doc this session (file named), **[J]** my judgment, **(est.)** an estimate. Pictures: `tools/verify/arches-mockups/{plan,bowl,fins,lead,pools,arrival,phone}.png` (gitignored; page `tools/verify/verify-arches-mockups.html`, drawn with `scripts/record-page.mjs`). They are flat 2D paintings of composition and size, not the game's renderer or final art; no real arch, panel or logo is copied.

**Working name: "The Stone Windows"** (placeholder; the owner picks). The real park's name, its Park Service marks and its arch names stay out of the game: the real name appears only on a postcard line, if at all (`docs/research/2026-12-08-world-landmarks-pack.md:5-7,189`, rule 4). One more reason to keep the arch names off signs: the best-known freestanding arch is a state emblem used on licence plates (recollection, **check**), so ours is an unnamed made-up shape.

**Sibling designs.** `world-plan-yosemite` and `world-plan-desert-southwest` were not in the repository when this was written (`git ls-tree origin/main docs/superpowers/specs/` has neither), so section 3 compares with them from the job briefs only. Read their docs before deciding the merge question.

## Should we build it? Verdict: **build with changes** [J]

- **Yes, because** it has a verb nothing else has: walking the tops of long stone fins, hopping the narrow gaps and squeezing the slots between them, then **sitting on a worn stone so an arch frames the sun or the moon**. The nearest thing, Rooftops, is a town of perches; this is a quiet landscape of rock (section 3). It is also the **cheapest** world on the ladder: about 28,000 triangles (est.), no ride, no new job kind, no camel, no new save shape beyond a new world's usual two ids.
- **With changes, because** (1) it overlaps the Rock Canyon (#569), the Dune Oasis (#511) and the desert Southwest sibling in palette, ground and animals, so **do not build it as a fourth red-rock stop**: either fold it with the desert Southwest sibling as one world with two zones (section 3, my recommendation) or make sure its fin-and-frame verb is what the tour remembers; (2) **no rock art, at all** (section 7): sacred heritage, so the world leaves it out rather than draw it; (3) the crust lesson is taught by layout, not by scolding.
- **Do not build** if the owner would rather spend the "desert" slot on the Dune Oasis's board slide or the Canyon's echo: they are heavier, but they have a ride and a call. This one is calmer and lighter, and it should be a **tour stop**, not a hub.

## 1. The place card (also added to the landmarks research as its first section)

| | |
|---|---|
| **Place** | Slickrock arches, balanced rocks and sandstone fins (Utah-inspired; the real park stays on the postcard) |
| **Lead** | **Rusk**, a young desert bighorn lamb, our own invention (grep `Rusk` over `src`, `docs`, `features`: no hit, 2026-12-10) |
| **Signature move** | **Fin walk** (hop the gaps along the fin tops, squeeze the slots) and **the frame** (sit on the frame stone; the arch frames the sun or the moon) |
| **Postcard fact (verify)** | Arches grow from sandstone fins as water seeps into cracks, freezes, thaws and wears the rock away; they change slowly, and new ones form (Utah, thousands of them in one park). **Check against a reliable source before it ships** (`landmarks-pack.md:5-7`). |
| **Effort** | M, about 9 builder-days over three slices (section 10) |
| **IP risk** | Low to medium: no park marks, no arch names, no copied silhouette; no rock art. Check the Park Service's rules on commercial images of the park (recollection, a lawyer decides). |

## 2. Layout (picture: `plan.png`)

**About 100 x 80 m** (est.; the Reef is 96 x 84 `[E]` `src/world/reef.js:2`, Snowville 80 x 72 `[E]` `docs/superpowers/specs/2026-12-09-dune-oasis-design.md:44`). North is up; the landing is south-west and the walk climbs toward the north-east. About **190 m of route** (est.), four stops and one secret.

| # | Spot | Where (x, z from the north-west corner, m) | What is there |
|---|---|---|---|
| 1 | **Landing shelf** | (10, 66) | A flat slickrock shelf, a cairn, the tour balloon sets down here (section 9). Rusk's call starts from the fins. |
| 2 | **Pothole Flats** | (20 to 35, 41 to 58) | Nine rain potholes (0.8 to 2.5 m across, a drawn dish about 0.15 m deep). Dry and cracked at the start. |
| 3 | **Fin Maze** | (52 to 90, 30 to 62) | Six sandstone fins side by side, each 18 to 26 m long and 2.4 m high, round-topped (1.4 m on top, 4.4 m at the base), slots 1.2 m wide between them, three of the gaps narrowed to **1.0 m at the top** for hops (est.). The **Peek Window**, a cat-sized hidden arch (0.8 m), is at the west end. |
| 4 | **Bowl and freestanding arch** | (80, 14), bowl 16 m across | A slickrock bowl with a freestanding arch about 6.5 m tall and 5 m wide on its west rim, a **frame stone** on the east rim. Balanced Rock (a 3 m boulder on a 6 m pedestal) stands at (46, 66) on the way. |
| 5 | **Long Span** | (12 to 50, 8) | A thin arch spanning about 38 m (a Landscape-Arch-inspired shape, made up) along the north wall; the path runs **under** it. |
| + | **Double Arch** | (86, 70) | Two joined arches, scenery to look at and walk past. |

**Paths.** Light slickrock lines join 1 to 2 to 3 (south ends) and 3 (north end) to 4, with a loop back along the north wall under the Long Span. Fin tops are a second, higher route (section 4). No path is narrower than 1.2 m.

**Edges.** Every edge is a **rise, never a drop**: the north wall is a 4 m rise, the south and east are shoulder-high rim rocks, the west is a long gentle slope. No cliff she can reach (the Gorge's ledge rules `[E]` `src/world/gorgeshape.js:1-35`, and `docs/research/2026-12-08-great-outdoors-adversarial-review.md` on height anxiety `[E]`: keep the camera from looking down).

**Horizon.** Snow-topped mountains on the far north horizon and a low mesa line, as **flat cards in fog** (`landmarks-pack.md` section 2: "distant silhouettes as flat shapes in fog", `[E]`): 0 walkable, a few hundred triangles. The sun sets over the west; the moon rises in the east. The sky eases between three looks by the walk's own second (the Dune Oasis method `[E]` `dune-oasis-design.md:60`), with a start-at-dusk skip so a child who plays late is not stuck in noon.

**Ground.** One vertex-coloured heightfield (the Reef, the Moon and Snowville do this `[E]` `area-budgets.json:128,142`), strata drawn as colour bands on the fins. Slickrock is pale red-gold; **crust gardens** are dark and speckled (section 7).

## 3. How it differs (and the trio question)

**The three nearest existing places, and why this is not a copy:**

| Existing | What it is | Why the Windows are not it |
|---|---|---|
| **Gorge** | A vertical clan territory: three-leg climbing path to a clifftop, fights, caves `[E]` `gorge.js:2-5`, ceiling 450 meshes / 70,800 triangles | The Windows have **no climb, no fight, no clan words, no drop**: rock is walked on top of and between, not up. Open sky, not a shaded floor. |
| **Rooftops** | A town of perches; leap chains, chimneys, take-off glow `[E]` `roofsmoments.js`, `climbing.js:1-14` | Same hop rules (reused), different **feeling**: no town, no people, no lights; a still landscape with one long gap-hopping route and a view to frame. |
| **Moon** | A sparse dusty plain, closed-lane sled `[E]` `moonsledlive.js:1-12` | The Moon is grey, airless and empty; this is warm red rock with water life and animals, and the sky is the subject. |

**Against the three desert siblings:**

| | Rock Canyon (#569) | Dune Oasis (#511) | Desert Southwest (sibling) | **The Stone Windows** |
|---|---|---|---|---|
| Land | a winding warm canyon floor, walls drawn not walked `[E]` `2026-12-09-rock-canyon-design.md:21-29` | open sand dunes, palm pool, ruined gate `[E]` `dune-oasis-design.md:42-44` | (not read; brief: desert Southwest) | open slickrock bowls, fins, arches |
| Verb | echo-call (a `repeat` job) | board slide, dig | (not read) | **fin walk and the frame** |
| Cast | fox kit lead, camels | Sahar, camels | (not read) | **Rusk the lamb**, lizard, kit fox, raven, wren; **no camels** |
| Story | a lamp relit | a jar mended, a caravan leaves | (not read) | rain comes to the pools; the herd drinks |
| Sky and look | pale strip, canyon V | hot noon to dusk to dawn | (not read) | **big sky, golden hour, snow-capped far mountains** |

Honest overlap: the **warm palette, the kit fox, the lizards and the "desert" mood** are shared with the Canyon and the Southwest sibling; a child will say "another red place". What is new is that you **walk on top of the rock** and **take a picture of the sky through it**.

**Should any two of the three be one world with two zones? My recommendation: yes, the desert Southwest and this one, if the Southwest design reads as open flats, plants and buttes (condition: read its doc first).** Reasons [J]: (1) they share the palette, ground, sky, lizard, kit fox, raven and bighorn rigs, so the rigs are built once; (2) on a **world tour**, two red-rock stops back to back feel like repetition, one stop with two zones feels like a journey; (3) a single stop saves one set of the dozen hand tables (`docs/new-world.md`), one map circle and one postcard; (4) the budget fits: two zones of about 28,000 and about 30,000 triangles are under the 70,000 ceilings the Moor, Gorge and Rooftops carry `[E]` `area-budgets.json:61-99`, staged as two lazy stages (the Reef and Market pattern `[E]` `scripts/buildjson.mjs:118`). **The cost:** a bigger world (about 100 x 160 m, longer than the Reef) and one blocking design. **Yosemite stays separate**: granite, green trees and waterfalls share neither land nor animals. If the Southwest sibling's verb is the same walking-and-photo kind, merge; if it brings a ride or a quest of its own, keep them two stops and let this be the quiet one. **The owner asked for three, so this stays a recommendation, not a decision.**

## 4. What the cat does (the signature move)

**Reused kits only; no new ride, no new job kind.** Fin tops are cat-scale slickrock; the move is built from the perch and hop rules the Rooftops use.

- **Fin walk.** Each fin is 2.4 m high with a **rounded end she walks up on foot (about 20 degrees)**, so no hop is needed to climb on. On top, the way is 1.4 m wide; between fins the gap is **1.0 m at the top** for a hop. Climbing up costs a hop budget, dropping down is always allowed `[E]` `src/climbing.js:1-14`. The gap size must fit that budget **[verify in slice 1 against `climbing.js` and the skills that widen it]**. A missed hop **lands her on the slot's sand floor**, set down on free ground, nothing lost (the Gorge and Rooftops set-down rule; the squeeze lane is 1.2 m wide and raised 0.1 m so it never pools, picture `fins.png`).
- **Squeeze.** The slots are a walkable lane between fins, with the stone close on both sides (a camera-narrow moment, a quiet wren). A flood test proves every slot reaches both ends.
- **The frame (picture: `bowl.png`, `phone.png`).** She walks to the worn **frame stone** and sits (the existing sit); the arch, the sun or moon and the far mountains line up in the camera; the **standard Pillar cue** rises from the stone when she asks for help (`2026-12-08-cue-language-design.md:34-41`). The pure rule is "the stone, the arch centre and the sun or moon direction line up within a tolerance"; at golden hour the arch glows and Rusk joins her in the frame. The child's own photo is the existing C-key camera `[E]` `src/game/photo.js:1`, saved to the existing album (cap 24, `postcard-album-design.md:20`): **no new save**.
- **Pothole life (picture: `pools.png`).** After the story's short shower the dry dishes fill; fairy shrimp, a tadpole and a snail appear (sniff, or sit and look; the paw dip is the existing wade step `[E]` `src/jobs/recipe.js:8`). The shimmer on water must not be gold stars (cue-language rule: decoration never uses the cue shape and colour `[E]` `cue-language-design.md:5-10`).
- **Ride: none.** The nearest ride kits (the Viking boat's boarding `[E]` `2026-11-28-viking-boat-design.md`, the sled's path ride `[E]` `pathride.js:20-24`, slides, swimming) are not used; the Dune Oasis already spends the "slide the desert" idea. If the owner wants a ride, a **balloon lift to the Long Span's view** reusing the boat's `loop`/`stops` spec is the cheap option, but it is a second verb and is **not** planned.

## 5. The arc: "Rain on the Rocks" (walk-scoped, five beats)

Rusk's herd has gone up to the high ledges to wait for rain and the pools are dry. Told in one walk, nothing saved (the Dune and Canyon pattern: each walk begins dry). Cues are the same everywhere (`cue-language-design.md:19-45`): a story step gets the **head turn at about 10 s, the Pillar when asked or after about 20 s, one line from a character on a second ask, a map pin while a step is open**; Call rings come from Rusk (the caller). There is **nothing to carry**, so no Twinkle, no gold stars.

| Beat | Child-sized step | Cue | After |
|---|---|---|---|
| 1. Landing | Step off the balloon; follow Rusk's call to the fins | Call rings from the Fin Maze; map pin on the maze; her head turns | Rusk waits at the first fin's ramp |
| 2. The fins | Walk up a fin end; hop two gaps (or squeeze the slots: either works) to the far side | Pillar over the first ramp after about 20 s; Rusk bounds ahead | A soft chime at the far fin; the wren starts |
| 3. The Peek Window | Listen for the wren's falling song; follow it behind the last fin; find the cat-sized window | Ears first (head turn); Rusk looks; no pillar on the window until asked | Through the window she sees the herd on a far ledge (a camera beat) |
| 4. Waiting for rain | Walk to the Balanced Rock and sit in its shade as clouds gather | Pillar to the rock when asked | A short, soft shower (no flood, ever); the pools fill; a rainbow over the Long Span |
| 5. The pools and the frame | Sit by two pools, then sit on the frame stone as the sun sets through the arch | Map pin, then the Pillar at the frame stone; one line from Rusk | The herd walks down to drink; Rusk steps into the frame; the sun frames |

The **hidden-arch** beat can also be reached first (any order ends well: no beat needs another to be possible).

## 6. Place jobs (3) and the lead

Plain recipe data in `src/jobs/places/arches.js`, no words on a step (`BANNED_STEP_KEYS` `[E]` `recipe.js:15`); ids match `JOB_ID_RE`.

| Job | Steps (from `STEP_KINDS`) | Notes |
|---|---|---|
| `arches-frame` "Frame the sun" | `reach` the frame stone, sit; a second variant at moonrise | A `reach` step can fail so it names a retry spot (`RETRY_KINDS` `[E]` `recipe.js:10`). The frame alignment is a small pure function, the one new rule. |
| `arches-window` "The hidden window" | `listen` (the wren), `follow` (the song), `search`, `reach` | `follow` names a retry spot. Never hunts anything (no `hunt` kind). |
| `arches-pools` "Pool life" | `listen`, `wade`, `search` three pools | After rain only; at least three kinds of tiny life; never a count to tick off, never a quiz. |

**Lead: Rusk**, a young desert bighorn lamb (picture: `lead.png`). A little bigger than the cat; pale rump, small round horn nubs; leads along the ledges and fins and never butts. Name check: plain, not a series word; "not Pebble, not an existing cat or person" `[E]` the Aurora doc rule. Cast: a collared lizard that does push-ups, a kit fox that stays far and shy, ravens that play in the wind, a canyon wren whose **falling song** is the hidden window's cue. **No animal is hunted, scared or fed**; the lamb never fights.

## 7. Respect and care (the part the owner asked for plainly)

1. **No rock art, in any form.** Petroglyph and pictograph panels are sacred heritage of living peoples. A cat game cannot honestly "see, not copy, not touch" them: any drawn panel would be a copy. **Recommendation: leave them out of the world entirely** (`landmarks-pack.md:189` rule 3, "sacred and burial sites are places to admire, not playgrounds"). A test in the contract file keeps it that way (no mesh or texture named like rock art). If the owner wants a mention, it is **one postcard line** ("Some rock walls here carry old pictures made by the first peoples of this land. They are theirs: look with your eyes, never copy or touch."), worded with a person from those communities. That is cultural wording, so it is **the owner's call**, and the names of peoples stay on the postcard, not in the world.
2. **The dark crust is alive; keep to the slickrock.** Crust gardens are drawn as dark speckled patches, each **ringed by cairns that act as a soft wall** (the Gorge's rim push-back `[E]`, `2026-12-09-rock-canyon-design.md:25`), so she is guided onto slickrock by the layout and **never scolded**. A sniff (the Nose) at a garden shows a close-up of tiny living crust. Nothing in a path crosses crust (a flood test), and no crust cell is within 0.5 m of a route. One line from Rusk, if she asks for help near one. The lesson on the postcard is original wording: "The dark crusty soil is alive. Stay on the red rock." **No Park Service slogan is used** (recollection that a similar one is theirs: **check**).
3. **Arches are never climbed.** Arches, the balanced rock and the Double Arch have **no perch and no collider top**: they are looked at, as the real park asks. A test (the landmarks review's "no sacred-site mesh has a climbable collider" `[E]` `adversarial-review.md:315`) covers arches too. Fin tops are slickrock cat ground by design (the Gorge precedent); this is a judgment call for the owner: it differs from real park rules, and the postcard says so honestly ("the real fins are not for walking on").
4. **Animals only, no people** (`landmarks-pack.md:194` rule 8). No ranger figure, no tourists, no flag.
5. **No scary weather.** A short soft shower, a rainbow, **no flash flood and no thunder**; slots are raised so they never pool.
6. **Facts** are on the postcard only, each "check against a reliable source", written for a young reader. Nothing here was checked against a source.

## 8. Budget, start-up and files

Triangles are estimates (est.) from the Moon's plane `[E]` `area-budgets.json:128` (5,408) and the Reef and Snowville rows as orders of size; slice 1 measures them.

| Thing | Triangles (est.) | How |
|---|---|---|
| Ground heightfield (100 x 80 m at 1.25 m) | 10,200 | one vertex-coloured mesh |
| 16 fins (6 main, 10 minor) | 4,800 | merged paint bucket, strata as colour |
| Long Span, bowl arch, Double Arch, Peek Window | 2,300 | swept arch profiles |
| Balanced Rock and 60 rocks | 4,000 | merged rock bucket |
| 50 juniper and sage clumps, shrubs | 4,000 | merged tree bucket |
| Crust gardens and 70 cairn stones | 1,500 | merged noCast bucket |
| Nine pothole dishes and water discs | 600 | flat discs |
| Far mountain and mesa cards | 800 | flat cards, fog |
| Signs, frame stone, props | 300 | merged |
| **Built world** | **about 28,500** | |
| Walk's life: Rusk 600, 3 bighorn 1,800, lizards, fox, ravens, wren, pool sprites | about 3,900 | not in the row (`test/lifebudget.test.js` pattern `[E]` in the Snowville note) |

**Row to add in slice 1** (the Snowville note's method: built, then +12%): **about 32,000 triangles, 8 meshes, 3 casters** (est.), next to Crystal 22,200 / 13 / 2, Reef 46,200 / 25 / 2, Snowville 47,400 / 6 / 3 and the Moon 41,200 / 28 / 9 `[E]` `test/fixtures/area-budgets.json`. A new row also needs a builder in `AREA_BUILDERS` in `test/budget.test.js` `[E]` `budget.test.js:417`. Draws: about 8 built plus 1 for the shower (est.).

**Start-up cost: lazy; target 0 kB, hard limit under 0.5 kB.** The world is an area chunk behind `AREA_LOADERS`; only the registry lines join start-up. Recorded start-up is **625.93 kB** with 0.5 kB slack `[E]` `test/fixtures/startup-kb.json`, ceiling 720 (CLAUDE.md). World code about **30 to 45 kB gzip** (est.) against `AREA_GZIP_CEILING_KB = 110` `[E]` `scripts/buildjson.mjs:54`, **not** staged at first (`STAGED_AREAS`, `:118`, only if the chunk nears 65 kB, or if merged with the Southwest zone). `npm run headroom` decides.

## 9. The tour: how a cat arrives, and why this stop feels different

**Stop on the World Tour** (Venice is stop 1, `landmarks-pack.md` section 8; the season shape is "the balloon lands in a new place" on a date, with Juniper's balloon over the map, `adversarial-review.md:410-424` `[E]`). **Travel moment (picture: `arrival.png`):** the tour balloon drifts in over the far snow mountains, passes **under the Long Span** in a 3-second glimpse (the way the canal city's water bus gives its glimpse `[E]` `landmarks-pack.md` section 8.7), and sets down on the landing shelf; the cat steps out and Rusk calls from the fins. The arrival card rides the monthly card path (`adversarial-review.md:414`, **[verify in slice 3]**). A stop is never withdrawn once open.

**Different from Venice [J]:** Venice is a **built, busy, wet** city: boats as ground, bells, pigeons, a story of a tradition kept. The Windows are an **empty, still, dry** landscape: no people, no boats, no town, the subject is **rock and sky**. Venice's verb is a ride and boat-hopping; ours is walking stone and framing the sky. Palette: blue-green water and warm plaster against red-gold rock and cold white mountains. Sound: bells and water against wind and one bird.

## 10. Slices for lane L8 d) (each one job, from the world generator)

`scripts/newworld.mjs` is not in this checkout (`ls scripts`, 2026-12-10); Hollow's first slice is on `origin/new-world-hollow-layout` `[E]` and is the pattern. Until it merges, follow `docs/new-world.md` by hand. Each slice is behind `?arches=1`, default off, and ends with a picture sheet.

| Slice | What | Weight | Needs the owner |
|---|---|---|---|
| **1. Layout** | The area from the generator: ground, fins with hop gaps and slots, arches (no perch), Balanced Rock, potholes (dry), crust gardens with cairns, horizon cards, sky and light; the flood test; the budget row; the manifest row and the editions line (Hollow pattern: place only, no `walks` key). | 3 | no (no save) |
| **2. Life** | Rusk and the cast (one rig each), the wren's falling song, the shower and the filling pools with tiny life, the frame rule and glow, reduced motion and lite rung, the phone pass, sound. | 3 | the owner's look check |
| **3. Story** | The five beats, the three jobs, words in both sets, the postcard lines, the tour arrival, the map circle and the **new-world ids** (section 11), the walk simulation. | 3 | the postcard wording; the save ids |

About **9 builder-days** (est.), the research's M.

## 11. Manifest, editions and save keys

**Manifest row (drafted, not added here).** Slice 1 follows Hollow's row (place only) `[E]` `origin/new-world-hollow-layout:features/worlds.json:160-175`:

```json
{ "budget": "area", "flag": null, "gate": null, "id": "arches", "jobs": null, "map": null,
  "modules": ["src/world/arches.js"], "nameKey": null, "region": null, "storyPlace": false, "storyRecord": null, "walksKey": null }
```

Slice 3 fills it in: `"jobs": "src/jobs/places/arches.js"`, `"map": {"node":"arches","table":"GATE_PLACES"}`, `"nameKey": "CATALOG.areas.arches.name"`, `"region"` (the owner picks: "wild" holds woods, river, moor, pines, gorge; "other" holds the far places `[E]` `src/regions.js:25-29`), `"storyPlace": true`, `"storyRecord": "arches"`, `"walksKey": "arches"`, and the tables in `docs/new-world.md`.

**Editions line (drafted).** Slice 1, Hollow's shape `[E]`:

```json
{"id":"world-arches","kind":"feature","desc":"The Stone Windows (an arches-inspired desert world, slice 1: the place only)","switches":["?arches"],"default":"off; ?arches=1 starts a solo walk there (a dev switch, not in the menu)","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not built"}
```

**Save keys.** Slice 1 none. Slice 3: `walks.arches` (a new-world area id) and a `STORY_PLACE_IDS` record `arches` are the **ids approved in principle by the owner on 2026-12-09** (brief); without `walks.arches` the walk count becomes `NaN` for good (`docs/new-world.md`). **Anything beyond that is "save change: the owner's yes"**: a postcard album page for this place, a found item, "the pools were filled" remembered. None is planned. The flat-trace fixtures stay byte-identical: nothing touches flat-ground physics.

## 12. Test plan (pure Node, in `test/arches.contract.test.js`)

Flood fill over the fin tops, slots and slickrock routes: every free point reaches the landing and the frame stone, no pocket, no dead end smaller than the cat. Hop gaps within the climb budget (with and without the widening skills). A missed hop is always set down on free ground. No perch or collider top on any arch. Crust never within 0.5 m of a route; cairn ring a collider. The shower never floods: slot floors stay above water. No `Math.random` and no clock read (`readSource` from `test/helpers/readsrc.js`). No mesh named like rock art. The frame rule's tolerance is pure. Words lint in both sets, no series words, no player text into HTML. A bot walk finishes the five beats in bounded fake time from any start. Budget rows and `npm run headroom`.

## 13. Attacks and answers

1. **"Another red desert after the Canyon, the Dune and the Southwest."** [E] Honest: yes, in palette. The answer is the verb (walk the rock, frame the sky) and the merge recommendation (section 3). If the merge and the verb both fail, do not build it.
2. **"Walking on the fins breaks the park's own rule."** [E] True: real visitors keep off them. It is a game cat on cat-scale ground; the postcard says so plainly (section 7.3). The owner can cut fin tops and keep the slots only, at the cost of the signature.
3. **"The frame is a photo job and children will not care."** [J] It is a sit and a glow, not a photo test; the child's own photo is optional. If it is flat in the pictures it is the weak half; the fin walk carries the place.
4. **"Fifth visit?"** [J] Low replay, as with every story in a walk. Mitigations without a save: the sky starts at a different hour, the pool life varies by walk second, the herd stands somewhere else.
5. **"Height and drops."** [E] No drop exists: every edge is a rise, slots set her down, the camera never looks down (section 2).
6. **"A hop gap is a skill gate."** [J] No gap is required: the slots reach every spot. Hopping is the fun, never the way.
7. **"Rock art left out is a loss."** [J] Better a gap than a copy. A postcard line, with the right person, is the honest path.
8. **"A new world needs a dozen hand tables."** [E] `docs/new-world.md`; slice 1 avoids most of them with Hollow's place-only pattern.
9. **"Privacy and security."** No player text, no network, no HTML interpolation of anything typed, nothing in Supabase.
10. **"Did you verify?"** Read: the Dune, Canyon and Great Wall designs' style, the budget rows, `recipe.js`, `pathride.js`, `climbing.js` (header), `photo.js` (header), `regions.js`, the research's rules and section 8, the Hollow row. **Not verified:** the sibling designs (absent), the hop-gap budget (`climbing.js` skills), the shower reusing the Jungle's rain code, the arrival card path, every real-world fact, the Park Service's and the Utah emblem's rules, and all triangle figures (est.).

## 14. Decisions for the owner

- **D1.** Build with changes (recommended), or fold into one world with the desert Southwest sibling (recommended, after reading its doc), or do not build.
- **D2.** The working name "The Stone Windows" and the lead "Rusk".
- **D3.** Rock art: **leave out entirely (recommended)**; one postcard line only with a community reader.
- **D4.** Fin tops walkable (the signature, differs from the real park) or slots only.
- **D5.** Region ("wild" or "other"), and a place on the tour after Venice.
- **D6.** The ids `walks.arches` and the `arches` story record (approved in principle 2026-12-09); anything else a "save change: the owner's yes".
