# Sunreed: a Giza-inspired riverbank world, design and honest verdict (design only, 2026-12-09)

Lane E7 (future world planning), job `world-plan-pyramids-2`. Docs only: nothing in `src/`, `test/` or `features/` changes. The owner asked on 2026-12-09 to consider a Pyramids world. Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck. Tags: **[E]** read in code or a doc this session (file named), **[J]** my judgment, **(est.)** an estimate with nothing measured behind it. Pictures: `tools/verify/pyramids-mockups/{plan,spot,lead,ride,grain,phone}.png` (not in git; the page is `tools/verify/verify-pyramids-mockups.html`). They are **flat primitive shapes**, composition and mood only, not the game's renderer or art.

**Names.** The in-game place is **Sunreed** (id `sunreed`), never "Giza": the real name lives on the postcard line only (`great-outdoors-adversarial-review.md`, section 15 (a), the Venice rule). The lead is **Mishmish**, a working name (I recall it is a common Egyptian Arabic word for apricot and a pet name: **check with an Egyptian reader**). `sunreed` and `mishmish` had no hit in `src`, `features`, `docs`, `test` on 2026-12-09 **[E]**.

## 0. Should we build it? Verdict: **build with changes** (and not soon)

The research ranked this "Low (risk)": distinct 3, value 4, "tombs and religion; recommend only with advice" (`docs/research/2026-12-08-world-landmarks-pack.md`, sections 2.8 and 3) **[E]**. The risk is real, and this design answers it by changing what the place is: **not a world about tombs, but a Nile village from which you can see them.**

Build it only with all four of these:

1. **The monuments are scenery nobody can reach.** A low wall is the edge of the world. Pyramids and Sphinx are drawn whole beyond it: no collider to stand on, no door, no inside, no digging. A test holds that.
2. **No tomb story.** No mummies, curses, treasure, pharaoh's ghost, gods as game objects, or "secret chamber". The story is about a grain store and a family of mice.
3. **An Egyptian reader** checks the lead's name, the words, the dress of anything drawn and the postcard **before slice 3 ships any of them**, and a lawyer glances at image rules (section 2). **If no reader can be found, do not build it.**
4. **After the World Tour has proven itself** (Venice's first slice, then probably London or the Great Wall). A felucca is close to Venice's boats; it should not be stop 2.

**Why build at all [J]:** cats and Egypt is the one landmark story that is *about the player's animal*, a 9- and an 11-year-old both know the pyramids, and the cost is low (a seated boat ride that already exists in code, almost no new movement). **Why not:** it is a quiet place; its best moment is looking, which a child may do once. If the owner wants a desert for *play*, build Dune Oasis instead.

## 1. The place card

| Field | Sunreed |
|---|---|
| **Place** | A made-up village on a green riverbank where the desert begins, 88 x 76 m (est.) |
| **Lead** | **Mishmish**, an apricot cat who keeps the grain watch (our invention). Animals-only cast |
| **Signature move / ride** | **The felucca** (a small sailboat) between three jetties; and **the long look**, sitting at the lookout while the camera takes in the pyramids and the Sphinx |
| **Postcard fact** | "People and cats have lived together beside this river for thousands of years; cats were welcome because they kept mice away from the grain." Second: "The Great Pyramid was built as a tomb about 4,500 years ago, and people still look after it: we look, we don't climb." (sources in section 2.1) |
| **Effort** | M, about 22 builder-days (est.), three slices (section 12) |
| **Risk** | Cultural: medium after the changes (high without them). Technical: low |

## 2. Respect, facts and image rights

The rule the research sets (`landmarks-pack.md`, section 5, rule 3) **[E]**: sacred and burial sites are places to admire, not playgrounds; no climbing on a tomb, no mechanic that treats a sacred place as a toy, no horror or curse stories; each place has **its own cat-scale ground and not the monument**.

| Thing | What we do |
|---|---|
| Pyramids, Sphinx | Beyond the wall, drawn whole from simple shapes, inspired and not a survey copy. Never reachable, never touched, never a goal marker (no cue ever sits on them) |
| Tombs, mummies, cat mummies | **Not mentioned anywhere**, including the postcard. (Real history includes cats killed to be offerings [Brooklyn Museum, as returned by a search]: not for this game) |
| Gods (Bastet and others) | No statue, no shrine, no blessing mechanic. The postcard speaks of people and cats only |
| Hieroglyphs, writing | **None drawn.** No fake "ancient" scribbles |
| People | **Animals only** (the review's recommended cast). No costume anyone could mock |
| Egypt today | A living village: boats, bread, beans, dates, hibiscus drink, pottery, cloth. Not a museum of sand, no "mystic" or "exotic" words (rule 1) |
| Camels | **None** (they are Dune Oasis's, and a camel ride at the pyramids is a tourist cliche) |
| The mice | Neighbours, **never hunted**: the `hunt` step kind is not used |
| Crocodiles, snakes, scorpions, sandstorms | None |

### 2.1 Facts and their sources (an adult checks each before it goes on a card)

- The Great Pyramid was built as the pharaoh Khufu's tomb; about 146.6 m high when built, base about 230 m a side: [Wikipedia, Great Pyramid of Giza](https://en.wikipedia.org/wiki/Great_Pyramid_of_Giza) (seen as a search summary, not read in full). "About 4,500 years ago" is the research's wording (`landmarks-pack.md`, 2.8).
- The Sphinx is a limestone lion with a human head, most often dated to the time of Khafre: [Britannica, Great Sphinx](https://www.britannica.com/place/Great-Sphinx) (search summary).
- Cats were valued partly because they hunt vermin such as mice: [Brooklyn Museum object note](https://www.brooklynmuseum.org/objects/4197) (search summary). **The "grain store" part is my recollection; no source I saw says it.** Check it.
- That Giza lies on the west side of the Nile, so the river is east and the Sphinx faces east: my recollection.
- **Image rules:** Egypt has proposed or made rules about commercial use of antiquity images and replicas (Law 117 of 1983 as amended in 2010; 2007-2008 press: [NPR](https://www.npr.org/2007/12/29/17691833/egypt-seeks-to-copyright-pyramids)). What the final text says about drawings in a game I **could not confirm**. Not legal advice: ask a lawyer before it is sold.

## 3. Not Dune Oasis twice

Dune Oasis (design #511, `2026-12-09-dune-oasis-design.md`) **[E]**:

| | Dune Oasis | Sunreed |
|---|---|---|
| Ground | Empty dunes, 6 m high | A flat green riverbank with a strip of sand |
| Signature ride | Dune board downhill, three runs | Felucca on water, out and back |
| Second verb | Digging | Looking; following a trail |
| Company | A caravan and camels | A village, a market, a family of mice |
| Water | Three hidden springs | One wide river that is always there |
| Story | Find water before the caravan leaves | Move a family whose nest got wet |
| Heart | A journey | A home |

**Rule for later builders:** Sunreed gets no sand slide, no dig, no camel, no hidden spring, no heat shimmer. If Dune Oasis is never built, that does not free these up: a pyramid-side slide is exactly what section 2 forbids.

### 3.1 Nearest existing and planned places

| Nearest | Why Sunreed is not it |
|---|---|
| **The Old Docks** (`docks`: canal, punt, quay) **[E]** | A working canal you wade; here a wide river you never enter, sailed with a sail, with a far shore |
| **The Crystal Cave's river boat** (`crystalriverlive.js`) **[E]** | Same code on purpose; there a dark cave loop with a lantern, here open sky and a sail you lean |
| **The Market Square** (`market`) **[E]** | One lane of six stalls as a stop, no sneak game, no square |
| **The Reef / the Moon** (sand and a stark plain) **[E]** | Neither is a lived-in village; neither has a horizon you came to see |

### 3.2 On the World Tour: arrival, and unlike Venice

The tour's travel moment is the research's: **the post cat Juniper's patched balloon**, a marker on the world map (`landmarks-pack.md`, section 4) **[E]**. For Sunreed it comes in at **dawn-gold light**, the river below, three small triangles on the western edge growing as the basket drops; it lands in a **bean field by the river, well away from the monuments**. The cat's first sight on the ground is Mishmish counting sacks; her second, from the Landing, is the pyramids. Leaving: the balloon lifts from the same field.

Venice (stop 1, `landmarks-pack.md`, section 8) is narrow water streets, hopping between boats, glass, masks, evening fog. Sunreed is **wide and still**: one river, one boat that carries you, low houses, a huge sky, and a horizon. Venice is played close up; Sunreed asks the cat to stop and look. London's design (`2026-12-09-london-design.md`) is grey, wet and rides a bus; no clash.

## 4. Layout (picture: `plan.png`)

All numbers (est.) for slice 1 to tune. 88 x 76 m is in the range of existing places (Docks 76 x 80) and the research's "70 to 90 m across" **[E]**. North up.

- **East: the river**, 22 m wide, behind a reed bank and a 1.1 m rail with a continuous collider. **Nobody swims.** Three jetties: **A the Landing** (south), **B Market steps** (middle), **C Reed Bank** (north).
- **Middle: the green bank** (about 24 m): the market lane, the grain yard, bean fields, about 25 date palms.
- **West: the sand** (about 40 m), rising gently by 2 m to the lookout. A well and a shade cloth half way, so the walk has a middle.
- **The edge:** a **low dry-stone wall**, drawn 0.8 m, collider 3 m so no hop clears it, the whole west side. Beyond it, flat sand (never walkable): the **Sphinx** 20 to 30 m out facing east, **three pyramids** 40 to 90 m out, drawn whole at small scale. North and south edges are fields, houses and fences; the east horizon is the far bank as flat cards in warm haze.
- **Four spots worth walking to:** **1 the Landing** (arrival), **2 Market lane** (6 stalls, 12 m long), **3 the Grain Yard** (three clay stores 2 m tall, the cats' mat, the story's start), **4 the Sunset Lookout** (a bench at the wall).
- **Paths:** one sand path, Landing to Grain Yard to Market to well to Lookout, about 55 m (est.); a bank path joining the jetties; slopes under 10 degrees.

## 5. What the cat does

### 5.1 The felucca (pictures: `ride.png`, `plan.png`)

Walk to a jetty, press the action button, hop aboard, sit in the bow. The boat sails **A to B to C and back**, waiting 8 s at each jetty (the Crystal boat's dwell). The stick **leans the sail**: the boat drifts up to 1.5 m either side and a little faster or slower. Jump steps off at a jetty (or sets her on the nearest jetty from mid-river: **never into the water**). Two seats, so a second cat sits in the stern.

**Reuse, checked [E]:** `src/world/pathride.js` has `SPECS.boat` (0.6 to 2.0 m/s) and `withStops()`; the Crystal Cave's boat is exactly a path boat with two docks (`crystalriverplan.js:111`, `crystalriverlive.js`). Boarding uses `createRideLeap` (`src/game/rideleap.js`); the seated-cat pattern is the Docks punt's. A `FELUCCA_SPEC` lives in the place's own plan file (as `RUN_SPEC` and `BOAT_SPEC` do), so **no shared-file change**: `withStops({ ...SPECS.boat, laneHalf: 1.5, latSpeed: 1.2 }, STOPS)` (est.). The Fairground's boarding (`fairrides.js` and the fair sim) and the Viking boat's swing are **not** needed.

**New:** a boat and sail mesh, the steering feel, two seats (the Crystal boat has one).

### 5.2 The long look (pictures: `spot.png`, `phone.png`)

At the lookout bench the one button reads **"Sit"**. She sits; over 4 s the camera lifts and widens to hold the wall, the Sphinx and the three pyramids; birds cross; the light warms. Any stick or button ends it at once. No reward, no counter, no timer. The Rooftops' telescope is the nearest precedent (`roofsplan.js`, `TELESCOPE`) **[E that it exists; reuse of its camera code not checked]**. Reduced motion: a cut, no sweep.

**It is not the cat's only fun.** Also: climb low things in the village (sacks, a mud-brick wall, a boat on its side), chase the feluccas' wake along the bank path, nap in the market shade, listen to the potter's wheel. All existing verbs.

## 6. The arc: "The Grain Watch" (four beats; picture: `grain.png`)

**Hook.** Every evening Mishmish sits by the grain stores so the mice know the grain is spoken for. Tonight a sack has a hole and a trail of grain leads away. At its end: a mother mouse and two little ones whose reed nest got soaked. **Nobody is chased.** The cats find them a dry home, with their own basket of grain, so everyone has supper. Four beats, one sitting of about 10 minutes (est.).

| # | Beat | The child's step | Cue (cue language, story level) |
|---|---|---|---|
| 1 | **Sit the watch** | From the Landing, walk to Mishmish; sit beside Mishmish on the mat | Call rings from Mishmish; camera beat on the Grain Yard; Pillar after 20 s or a meow; map pin |
| 2 | **Follow the grain** | Walk the trail of spilled grain (it is the story's own scenery, **not** a paw trail) to the wet nest by the Reed Bank path | Head turn at 10 s; camera beat; Pillar on the nest after 20 s; paw trail on request |
| 3 | **Reeds by water** | Take a reed bundle at jetty C, **sail** with it to the Market steps, carry it up to a dry corner of the grain yard | Twinkle on the bundle; Pillar on the jetty, then on the corner; at most one Pillar in view |
| 4 | **Lamps and the long look** | Lead the mice home (they follow, and wait if she stops); then walk with Mishmish to the lookout and sit | Call rings from the mouse; camera beat; Celebration (white and many colours, never gold stars) as the lamps light |

Cue timings and rules are the owner's, from `2026-12-08-cue-language-design.md` ("How much help") **[E]**; `src/cues.js` exists, and builders use it rather than making marks of their own. Two cats: both see the same marks; one boat, two seats.

## 7. Place jobs (three, existing step kinds)

`STEP_KINDS` in `src/jobs/recipe.js` already holds `search`, `carry`, `reach`, `listen`, `wade` **[E, as quoted in the London design]**.

| Job (kid words) | Steps | Replay |
|---|---|---|
| **J1 "Bread for the Far Jetty"** | `carry` a basket of flat bread from the baker's stall, ride the felucca, `reach` the named jetty | the jetty changes; two cats can each hold a seat |
| **J2 "Which Pot?"** | `listen` to the potter tap three pots, then `search` for the one that rings like that around the market | a different pot and hiding place |
| **J3 "Reeds for the Mat"** | `wade` the paw-deep reed shallow at jetty C, `carry` two bundles to the grain yard mat | the mat visibly grows over the walk |

J3 is the weakest (carry again); **cut it first**. The shallow in J3 is inside the rail at one spot only and must be paw-deep. No daily-chore tally and no job at the monuments.

## 8. The lead and cast (picture: `lead.png`)

**Mishmish** (our invention): an apricot tabby with one cream paw and a plain teal neck cord with one brass bead; slow blinks; counts the sacks every evening; proud of the watch, patient with newcomers. Not a god, not a "sacred cat", not a pharaoh's pet, no gold collar or eye make-up. Cast: the mouse mother and two young, a hoopoe (a bird of the Nile valley, recollection: check), ducks, a potter's cat and a baker's cat.

## 9. Budget: triangles and meshes

Draw calls are the scarce resource, not triangles (`docs/VISUAL-PASS.md`, section 0) **[E]**: merge by material, instance the repeats. `test/budget.test.js` holds each area to a row in `test/fixtures/area-budgets.json`. Rows for scale **[E]** (meshes / casters / triangles): Docks 600 / 500 / 90,000; Market 280 / 210 / 62,000; Seaside 85 / 45 / 34,900; Reef 25 / 2 / 46,200; Moon 28 / 9 / 41,200; Snowville 6 / 3 / 47,400.

| Part (all est.) | Triangles |
|---|---|
| Ground and river plane (one heightfield) | 4,000 |
| Rail, wall, three jetties (instanced) | 2,500 |
| Village: 8 flat-roofed houses | 4,000 |
| Market: 6 stalls, pots, cloth | 5,000 |
| Grain yard, mat, sacks, well | 2,000 |
| 25 palms (instanced) and reeds | 6,000 |
| Two feluccas (one ridden) | 1,400 |
| Three pyramids with course lines | 300 |
| The Sphinx | 1,200 |
| Far bank and skyline cards | 600 |
| **Built total** | **about 27,000** |

**Proposed row (est.):** `{"name":"sunreed","meshes":40,"casters":10,"triangles":34000}`, measured and set by slice 1 and not raised after. Animals are outside the build count, about 3,000 more (est.). No glass, no haze shader, no real-time reflections, one point light at most. The pyramids cast **no shadows** and are fogged lightly (cheap, and far).

## 10. Start-up and download

A world is lazy: **target 0 kB of start-up growth**, under 0.5 kB at worst. Recorded start-up is **625.93 kB** with 0.5 slack (`test/fixtures/startup-kb.json`) and the 720 kB ceiling is untouched **[E]**. The lazy chunk (est.): ground and village 8 kB gzip, boat 3, story 4, jobs 3, life and words 4: **about 22 kB**, under `AREA_GZIP_CEILING_KB` 110 (`scripts/buildjson.mjs`) **[E for the ceiling]**. One chunk; stage it only if a measurement says so.

## 11. Manifest, editions and save (drafts; not added by this PR)

`features/worlds.json` (rows sorted by `id`; `docs/new-world.md`):

```json
    {
      "budget": "area",
      "flag": "sunreed",
      "gate": "tele",
      "id": "sunreed",
      "jobs": "src/jobs/places/sunreed.js",
      "map": {
        "node": "sunreed",
        "table": "GATE_PLACES"
      },
      "modules": [
        "src/world/sunreed.js"
      ],
      "nameKey": "CATALOG.areas.sunreed.name",
      "region": "other",
      "storyPlace": true,
      "storyRecord": "sunreed",
      "walksKey": "sunreed"
    },
```

`gate: "tele"` is a stand-in: the tour's balloon opens its stops, and whatever rule Venice defines replaces it.

`features/editions.json`:

```json
{"id":"place-sunreed","kind":"place","desc":"Sunreed: a riverbank village below the pyramids, a felucca ride, a grain watch (a World Tour stop)","area":"sunreed","switches":["?sunreed"],"default":"off; ?sunreed=1 turns it on","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not started"}
```

**Save.** Approved in principle by the owner (2026-12-09, from this job's brief): the new area id `sunreed` (`CATALOG.areas`), `walks.sunreed` (without it the walk count becomes `NaN`, `docs/new-world.md`) and the story record `sunreed` (`STORY_PLACE_IDS`). `SAVE_FORMAT` is 10 today (`src/saveformat.js`) **[E]**; the build follows `docs/save-format.md` (previous keys byte for byte plus the new ones). **Save change: the owner's yes** for anything else: a keepsake or collar (Mishmish's bead), a postcard-album field if the album is not derived, Winter Lights sparks, any paws award for the ride, and anything the job list writes beyond the new place's id (not checked). Slice 1 is save-free; the flat-trace fixtures stay byte-identical.

## 12. Slice plan for lane L8 d) (each one job, one pull request, behind `?sunreed=1`)

Start from the world generator once Hollow's PR puts `scripts/newworld.mjs` on `main` (**it is not there today** **[E]**); until then follow `docs/new-world.md` by hand. Weights: 1 about a day, 2 two days, 3 three to four, 4 a week.

| Slice | The job | Weight | Done when |
|---|---|---|---|
| **1. Layout** | Generator skeleton; ground, river, rail, jetties, village, market, grain yard, palms, **wall and monuments**, lookout with the long look; flag, loader, editions line, budget row, `KNOWN_GAPS` with reasons. No save | 4 | walkable by address; **flood test** (every free point reachable) and **wall test** (no reachable point west of the wall, by walking, hopping or from any perch) green; budget measured; pictures |
| **2. Life** | The felucca (spec, boarding, two seats, three stops, never in the water, reduced motion), ducks, hoopoe, mice, potter, lamps, sounds | 4 | boat sweep test (every stick, every moment: set down free on a jetty); phone and pad; pictures |
| **3. Story** | **Only after the Egyptian reader.** Mishmish, the four beats with cues, three jobs, words in both sets, postcard, the three save keys, catalogue row, map circle | 4 | finished by a child in one sitting; save test green; pictures |

Total weight 12, about 22 builder-days with review (est.).

## 13. Attacks on this design, with answers

1. **"It is still a game at a graveyard."** Partly true; no wall changes what the pyramids are. *Answer:* the play is in a living village, the monuments are a view, nothing about death appears, and a reader from Egypt decides whether that is enough. If the answer is no, drop it.
2. **"The thing the child came for is the one thing she cannot touch."** The sharpest attack. A cat game says "climb it"; an invisible-feeling wall on the best object may feel like a broken promise. *Answer:* the wall is a real, visible thing; Mishmish stops there too ("We look from here."); the long look is a proper moment. **I cannot prove this works from pictures: the test is the two children on slice 1.**
3. **"It is a postcard, not a world."** One lookout, one boat loop, one market. *Answer:* the felucca, the village climbing, the story and jobs; but replay is modest [J], like most story places.
4. **"Cats and Egypt is the cliche."** *Answer:* the link is told as neighbours keeping mice from grain, not worship, gold or mummies. The reader may still prefer the cat link to go unsaid.
5. **"The mice story is hunting with the claws off, and mice in a grain store are a pest."** *Answer:* the game never harms animals; the family gets its own basket outside the stores. It is a fable, not farming advice.
6. **"The felucca is the Crystal boat with a sail."** Yes, and that is why it is cheap. The sail lean and open water are the difference [J]; if slice 2's film shows no difference in feel, it still serves as transport.
7. **"Sand and tan everywhere will look flat."** *Answer:* two thirds of the frame is river, green bank and sky; the picture of the real renderer in slice 1 decides.
8. **"Modern Egypt is missing."** A village with no road or city is a storybook past, and Giza is beside a huge city. *Answer:* a made-up village, by design; ask the reader whether it reads as quaint-izing, and add ordinary modern things (a radio, a bicycle) if so.
9. **"The wall can be beaten."** A climbing cat from a perch near it could clear 3 m. *Answer:* no climbable prop within 6 m of the wall, and slice 1's wall test hops from every perch.
10. **"A balloon over pyramids is itself a tourist intrusion."** It lands in a bean field by the river and never flies over the monuments on screen.

## 14. Decisions for the owner

- **D1.** Build with the four conditions in section 0 (default), park it, or drop it. Parking costs nothing.
- **D2.** Whether you can find an **Egyptian reader**. This decides D1.
- **D3.** The name **Sunreed** and the working lead name **Mishmish** (reader's check).
- **D4.** Dune Oasis and Sunreed both, or one. They differ (section 3), but two sandy places in one year is a lot.

## 15. Not verified

No picture is from the game's renderer; every size, time, triangle and kB marked (est.) is unmeasured; the facts in 2.1 were seen as search summaries or are recollection; the telescope's camera code, the job kinds' exact limits and what a new job place writes to the save were not checked; I did not read Venice build work (the tour's arrival may change).
