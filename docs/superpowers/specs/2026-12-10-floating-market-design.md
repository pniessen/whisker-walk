# The floating market: stepping stones of boats on a wide slow canal (design only, 2026-12-10)

Lane E7 (future world planning), job `world-plan-floating-market`. Docs and one throwaway picture page only: nothing in `src/`, `features/`,
`scripts/` or `test/` changes. The idea: a Thai or Vietnamese style floating market, seen as a place of our own: a wide slow canal crowded
with small flat boats selling fruit, noodles and flowers, a plank walkway on the near bank, a wooden bridge arching over the middle, and
stilt houses on the far bank. Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck. No real named market,
town, person or brand, and no real country in the game's text.

Tags: **[E]** read in code or a doc this session (file named), **[J]** my judgment, **(est.)** an estimate, not measured. Statements about
real floating markets are my recollection, not checked: **verify before any of them goes on a card.**

## OWNER READ REQUIRED BEFORE ANY BUILD

Floating markets are real working places in several Southeast Asian countries, and people earn their living on them. Every word and
picture here needs the owner's read, and ideally the read of someone who knows one of these markets, **before slice 2 (people and words)
is built**. Nothing should be built from this document alone. What to read: the place's name (D5), the seller "Gran" (D6), the player
lines in section 7, the clothes and hats, and the "what is left out" list in section 7.

## 0. Verdict: **build with changes**, small, and only with the boat hop agreed with Venice

**Yes to the place and the verb. No to the version where boats are moving ground.**

1. **The verb is good.** Hop, boat, bob, hop: rhythm and balance, no speed, no fall. A 9-year-old gets it from one picture.
2. **It is not as new as the brief hoped.** The research already had a "floating market" inside the canal-town idea ("Lagoon Lanes",
   `docs/research/2026-12-08-world-pack-ideas.md:155` [E]), which was merged into the Venice world, and Venice's job C1 "Parcel by boat"
   is "hop across moored boats (some bob)" (`2026-12-08-world-landmarks-pack.md:252` [E]). The brief's check searched specs and briefs,
   not research. So the boat hop must be **built once and shared**, not designed twice.

The changes:

- **Boats are pads, not ground.** On a boat the cat is *perched* on a seat; she moves only by an authored leap from pad to pad. She never
  walks freely over water. This avoids the first moving ground in the game (`world-pack-ideas.md:160`) and makes "never in the water" a
  property of the code's shape, not of tuned colliders.
- **Boats are moored.** The bob is up and down only. Nothing drifts.
- **One place, one loop, three story steps.** No ride, no minigame score, no clock.
- **Order:** after Harvest Hollow and the places already queued ahead of it in the build ladder. If the owner would like to try boat
  hopping before building Venice, slice 1 here is the cheapest way to do it, and Venice reuses the pads.

**When to say no instead:** if Venice is about to be built anyway and the owner only wants one boat world. Then do not build this one;
move "the seller at the far end who wants one fruit" into Venice as a job (about 2 days, est.).

## 1. The world in one paragraph

It is a bright morning that never ends. A wide brown-green canal moves very slowly between a plank walkway and a row of houses on stilts.
Small flat boats are tied up close together: one piled with mangoes and oranges, one with a steaming noodle pot, one full of flowers. A
wooden bridge arches over the middle. Sellers call out, egrets stand on posts, a kingfisher flashes past. At the far end a grandmother
sits with her flower boat and would like one fruit, and the only short way there is boat by boat, each one dipping a little under her paws.

## 2. How it differs from the nearest places

| Place | What it is [E] | What this is not |
|---|---|---|
| **Venice** (tour stop 1, `world-landmarks-pack.md` section 8) | stone canals, gondola and water bus on a path (ride kit), tides, a bell story; some boat hopping in two jobs | wood and stilts, no stone, no ride, no tide; boat hopping is the whole place, not one job |
| **The Old Docks** (`src/world/docks.js`) | a night-time working harbour, 7 m canal, two barges as scenery, two bridges, you wade or punt | a morning market; the water is never entered; boats are things to stand on |
| **Fjord Harbour** (design) | rowing a boat together | nobody rows; sellers' boats stay tied up |
| **Market Square** (`src/world/market.js`, `marketplan.js`, 42 x 44 m) | stalls on cobbles, climb awnings, jobs on land | stalls that float; the way between them is the game |
| **Lantern Night Market** (open PR #911) | an always-evening place of tight lanes, found by a chime | always morning, open and wide, found by sight and rhythm |
| **Paris / London** (designs) | a river you look at from a quay, never on it | you are out on the water |

## 3. Layout (picture `plan.png`)

**72 x 48 m** (x along the canal, z across), 3,456 m2, about 43% of the Reef's 96 x 84 m. [J] Small on purpose: every boat is in sight.

| Part | Size and position |
|---|---|
| Canal | 18 m wide (z -9 to 9), 72 m long; water is flat, with slow ripple lines |
| Near walkway | planks 3 m wide (z 9 to 12) the whole length; grass and palms behind to z 24; spawn here |
| Rail | 0.9 m, **unbroken on both banks**, no gate and no gap |
| Boarding steps | a low platform at x -24; "Hop on" is a button prompt that leaps her over the rail to the first boat |
| Route boats | 14 pads, 3.6 x 1.8 m, deck 0.35 m over the water, from the steps (x -24, z 7.4) to Gran's (x 28, z -6), 4 m apart along the canal, at most 1.4 m across per hop; gap between decks at most 0.6 m |
| Side boats | 3 pads off the route: fruit (x -8), noodles (x 12), flowers (x 20), each next to a route boat |
| Scenery boats | about 15, with a grey roof and no mat, so they read as "not for hopping" |
| Bridge | wood, 3 m wide, arch peak 3.3 m, at x 6, from bank to bank; rails both sides; boats pass under it |
| Far bank | 2 m back walk behind its rail, 9 stilt houses (shells, no interiors), trees as the horizon |

The way back from Gran is the far walk and the bridge, so the loop closes without hopping the same chain twice (picture `bridge.png`).

## 4. The signature verb: stepping stones of boats (pictures `hop.png`, `phone.png`)

**One button.** On a pad, a white ring shows the boat she will hop to: the one most in the direction of her stick, or the next route boat
with no stick. Press: she leaps (`createRideLeap`, `src/game/rideleap.js`; arc and timing from `src/game/leap.js`, 0.3 to 0.5 s) and lands
on that pad. Under her the boat dips 0.05 m and a ripple spreads.

**The loop (about 90 seconds):**

1. Gran asks for one fruit (a mango, an orange or a pomelo, picked by the day).
2. Hop from the steps out to the fruit boat. The seller gives it; she carries it.
3. Hop on down the chain to Gran's boat, give it, hear thank you.
4. Walk home over the bridge.

**Rhythm.** The pads bob with a 1.8 s period, each a little after the one before, so a wave runs along the chain toward Gran. A hop
pressed while the ringed boat is high plays a soft note; notes in a row climb a short tune; four in a row and Gran hums it back. An
off-beat press hops just the same, with no note. Nothing counts down and nothing resets that she can see.

**A "missed" hop.** There is no aim to miss. A stick pointing at open water picks the **nearest pad** to that direction; if there is none
within 5 m she does a little shuffle and stays where she is. Dropping the fruit cannot happen.

**Reduced motion:** boats still, no ripple; `rideleap` already turns jumps into quick slides (ride kit design, section 2.1 [E]); the ring
brightens on the beat and the note still plays. **Sound off:** the ring's brightening is the whole cue.

**Second cat:** she hops on behind the first, as on the sleds (`src/coop/seatpillion.js`), or takes the same pads herself; D4.

## 5. Safety: the cat can never fall into the water

1. **No free movement over water.** On a pad she is perched: only the hop moves her, and a hop's target is always a pad or the steps.
2. **Rails on both banks and the bridge are solid for every cat.** Important finding [E]: a water footprint is **not** enough. A cat with
   Sea Legs is never pushed out of water (`src/player.js`, `blocked = watered && !swim`), so the rails must be **colliders**, which apply
   to every cat. The water may still be declared in `waters` so a thrown yarn ball floats ashore.
3. **Leaving a pad** is only "Hop off" at the steps or at Gran's landing (the far walk). A walk that ends mid-hop sets her on the steps.
4. **Pounce, Spring Paws, zoomies:** none moves her on a pad; on land the rail stops her.
5. **Strays and ghost cats are bounds-only** and would stroll on the canal [E]. The area record sets `strays: false`
   (`src/straycats.js`) and has three authored cats instead; friends' ghosts need the same check in slice 1.
6. **Tests (slice 1):** from every pad, every stick direction and button timing in fake time ends on a pad; a 1 m flood of the land never
   reaches the water, **with and without Sea Legs**; walk-end during a leap sets her down on land.

## 6. Life

- **Sellers, 4:** fruit, noodles, flowers and Gran, each sitting in their boat (`createPeopleKit`). They wave, call a line when she lands
  next to them, and never mind a cat on board.
- **Gran:** a seller with a flower boat, a shelf of cut flowers and a stool. She is kind and unhurried. She is a person, not a quest sign:
  she looks up as the cat comes down the chain.
- **Cats (3, authored):** one asleep on the bridge post, one on the far walk, one on the boarding steps who hops one boat ahead of a new
  player the first time, as the teacher. Tap to meow; none follow onto the water.
- **Birds:** two egrets on posts (lift and settle when she hops near), a kingfisher that crosses the canal now and then, a duck family
  between the scenery boats (never in the way). No gulls: that is the Docks.
- **Small things:** noodle steam, a paddle laid across a boat, baskets, a wind chime on one house, fish rings on the water.

## 7. The story, in three steps

Walk-scoped; steps use existing job kinds (`carry`, `follow`, `listen`, `src/jobs/recipe.js:8` [E]).

1. **A fruit for Gran.** The steps cat hops ahead; she learns the hop; one fruit, one thank you.
2. **The noodle seller's herbs.** He has none left. A kingfisher flashes to the right boat: follow it, carry the bundle back. The side
   boats come into play.
3. **Lunch together.** The sellers pole three more boats into the chain (a one-off move she watches), so the hop runs all the way to
   Gran's. Fruit, noodles and flowers arrive by cat; Gran hums the tune; the sellers share lunch and she gets the warmest mat.

**Draft player lines (owner reads):** "Hop on" · "Hop" · "Hop off" · "One fruit for Gran" · "Oh, a mango! Thank you, little one." ·
"My herbs are all gone. Will you fetch some?" · "Watch the blue bird." · "Come and sit. There is enough for everyone." · "What a good hop!"

**Wording rules.** Strings pass the banned-word scan of `2026-12-09-summer-splash-design.md` (scary, dark, lost, trapped, hurt, dead,
grave, haunted, fight) plus `drown, sink, fall`. The lines above were written to that list.

**Left out on purpose:** flags and country names; religion (no monks, shrines, offerings, flower garlands or lotus); costume (sellers wear
everyday shirts and a plain sun hat or none; the conical hat is not used unless the owner and a reader want it, and never as a thing the
cat wears); bargaining or money jokes; fish or animals for sale; an accent or broken English; poverty as scenery.

## 8. What it costs

**Triangles (est.)** against a new row. Nearby rows [E] (`test/fixtures/area-budgets.json`): Docks 90,000, Market 62,000, Reef 46,200.

| Part | How | Triangles |
|---|---|---|
| Boat hulls and rails, 32 boats | one `InstancedMesh` for hulls, one for rails | 5,000 |
| Mats, roofs, paddles, baskets | instanced, per kind | 2,500 |
| Goods: fruit, bowls, flowers | one instanced mesh per kind | 4,500 |
| Walkway, rails, steps | merged | 3,500 |
| Bridge | merged | 2,000 |
| Stilt houses, 9 | merged by material | 5,000 |
| Palms, far trees | instanced and merged | 3,500 |
| Water and ripple lines | `createWater`, one instance | 2,000 |
| 4 sellers, 3 cats, birds | people kit and authored cats; **measure first, the biggest unknown** | 7,000 |
| **Total** | | **about 35,000** |

Proposed row: **45,000 triangles, 130 meshes, 60 casters** (a new row, never a raised one). Boats cast no shadow except the near route
pads. A bobbing instanced boat costs one matrix write per pad per frame: 17 writes, no new draws.

**Size.** Start-up: **all lazy**. Only a loader line and a switch, about 0.1 kB (est.), well under the 0.5 kB rule and the 720 kB ceiling
(recorded 625.93 kB, `test/fixtures/startup-kb.json` [E]). Area download about 25 kB gz for the layout stage and 20 for life (est.),
against 65 per stage and 150 in all (`STAGED_AREAS`, `scripts/buildjson.mjs` [E]). If it later goes on the walk-around map, that chunk
has little room (build ladder: 1.7 kB for all new circles [E]).

## 9. Save id and switch: a PROPOSAL, never applied

- Switch **`?floatingmarket=1`**, off by default; area id `floatingmarket`; made with
  `node scripts/newworld.mjs --id floatingmarket --name "..."` (`docs/new-world.md` [E]), which adds no save key.
- Draft editions line:
  `{"id":"place-floatingmarket","kind":"place","desc":"Floating market (boat hopping, Gran's fruit)","area":"floatingmarket","switches":["?floatingmarket"],"default":"off until the owner has seen the pictures","status":{"web":"on","ios":"on","android":"on","board":"on","family":"on","swift":"missing"}}`
- Manifest row (generator): `budget` `"staged"`, `modules` `["src/world/floatingmarket.js"]`, everything about map, jobs and story null.
- **Later, only with the owner's yes:** `walks.floatingmarket` and a story record `floatingmarket` in `STORY_PLACE_IDS`. That changes the
  saved game (`docs/save-format.md`); the save step is whatever is next free on `main` when it merges (ladder rule 3). It has **no**
  approval in principle today.

## 10. Slices

All behind `?floatingmarket=1`; each is one pull request.

| Slice | What | Size (est.) | Ends with |
|---|---|---|---|
| **0 (can stand alone)** | Smallest first slice: water, near walkway, 6 pads, the hop, one fruit to Gran's pad. No people, no art beyond boxes | 3 days | the owner's children try it: is hopping fun the third time? |
| **1. Layout** | full canal, 17 pads, scenery boats, bridge, far bank, rails, the flood tests of section 5, budget row | 3 days | pictures and an iPad 7 frame reading |
| **2. Life** | bob and rhythm, sellers, Gran, cats, birds, sounds, both word sets | 4 days | pictures, phone check |
| **3. Story** | three steps, story card; map, catalogue and save only with the owner's yes | 3 days | final pictures |

About **13 builder-days (est.)** in all. Stop after slice 0 if the hop is not fun by itself.

## 11. Decisions for the owner

- **D1.** Build, with the changes in section 0? Default: yes, after the places already queued.
- **D2.** Venice and this: share the boat-hop pads (recommended), or fold this into Venice and build no new world?
- **D3.** Order: may slice 0 here be built before Venice to prove the hop?
- **D4.** Second cat: rides behind the first (recommended) or hops the pads by herself?
- **D5.** The name. Working id `floatingmarket`; shown name draft "Floating Market".
- **D6.** "Gran": is that the right word, and who reads it?
- **D7.** The save keys (section 9), when and if slice 3 puts it on the map.

## 12. Not verified

The real triangle cost of four seated people from the people kit; whether `rideleap` onto a bobbing target looks right (its target may
move, `leap.js` [E], but no ride bobs this fast); camera behaviour when a leap passes under the bridge; whether friends' ghosts respect
`strays: false`; where a yarn ball settles; the download sizes; the day counts. Nothing was run in the game's renderer.

## Pictures (not in git; `tools/verify/floating-market/`)

Flat paintings of layout and sizes from one set of numbers, not the game's renderer or final art. The page `index.html` in that folder
re-makes them: `node scripts/record-page.mjs --url file://$PWD/tools/verify/floating-market/index.html --out tools/verify/floating-market
--shots plan,hop,gran,bridge --size 1200x800`, then `--shots phone --size 390x844`.

| Picture | What to judge |
|---|---|
| `plan.png` | can you see the route from the steps to Gran at a glance, and do hoppable boats read differently from scenery boats? |
| `hop.png` | the verb: is the next boat and the moment to press obvious? |
| `gran.png` | the arrival: warm and plain, a seller and not a costume? |
| `bridge.png` | the walk back: do the bridge and stilt houses feel like somewhere new, not the Docks? |
| `phone.png` | phone size: is the ringed boat clear of both thumbs? |
