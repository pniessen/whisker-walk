# Kettle Quay: a Bosphorus-style harbour city of street cats, ferries and rooftops (design only, 2026-12-10)

Lane E7 (future world planning), job `world-plan-istanbul-cats`. Docs only: nothing in `src/`, `test/`, `features/` or `scripts/` changes. Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck. Tags: **[E]** read in code or a doc this session (file named), **[J]** my judgment, **(est.)** an estimate with no measurement behind it. Form follows `2026-12-09-london-design.md` and `2026-12-09-paris-design.md` (Decisions, verdict), cultural rules follow `2026-12-09-hill-path-design.md` section 1.

**OWNER READ REQUIRED BEFORE ANY BUILD (D1).** This world is a real city's everyday life: its streets, its shopkeepers, its food, and (in the city it is inspired by) its mosques, a call to prayer and a mostly Muslim population. A child from that city, or from a family that keeps those customs, will notice a wrong detail at once. Every name, word, picture, food, sound and silhouette in this design needs the owner's read, and ideally a reader from that city's culture, before slice S2 (the people) is built. Slice S1 (layout, no people, no names, no words) may be built after the owner says "build", not before. Nothing here should be built from this document alone. Nothing in this PR touches `src/`, the save, the database, or any word the game shows.

**Names.** The in-game place is **Kettle Quay** (id `kettlequay`), never "Istanbul": the real name lives on the postcard line only (the Venice rule, `great-outdoors-adversarial-review.md:315` as quoted in the London doc). The lead cat is **Thimble**. Grepped 2026-12-10 in `src`, `docs`, `features`: `kettlequay`, `Kettle Quay` no hit; `Thimble` appears only as a word or prop (`src/world/roofsplan.js`, `src/placestory/house/index.js`, `src/jobs/jobwords.js`), never as a cat. The shopkeepers' names in section 6 are **placeholders** (common given names, chosen by me), to be replaced or confirmed by a native reader (rule C3).

**Overlap check (done first, 2026-12-10).** `grep -il "istanbul|bosphorus|bazaar|ferry"` over `docs/superpowers/specs` and `~/tripq-laptop/briefs`: **no** hit for the first three; "ferry" hits only `2026-12-09-fjord-harbour-design.md` (and this job's own brief). Existing ferries in code: Lighthouse Point has a **far** ferry on a slow loop (`src/world/lighthousetide.js`, `TD.ferryEvery`, scenery) **[E, via the Fjord doc, section 1]**; the Canals plan a water bus (`landmarks-pack.md:222`). See section 3.

## 0. Should we build it? Verdict: **build with changes**

**Build it, small, after the owner's read, and only as slices S1 to S3 below.** Reasons, in one read:

1. **It is the first world where the cat is the local, not a visitor.** Every tour design so far (Venice, London, Paris) has a guest cat arriving by balloon and *doing a job for someone*. Here the cat belongs to the neighbourhood and the neighbourhood looks after her. The loop gives food and kindness to the cat and asks nothing back: **no carry, no fetch, no timer, no fail**. That is a different feeling from every other verb in the game (`STEP_KINDS` are `listen, reach, sneak, follow, lead, carry, search, repeat, hunt, wade`, `src/jobs/recipe.js:8` **[E, via the London doc]**; this world needs only `reach` and `listen`).
2. **It is cheap.** No new movement, no moving ground, no ride, no new save key in slice 1. About 45,000 triangles (est.), all lazy, start-up growth 0 (section 8).
3. **It is honest about what is not new** (section 3): a quay is the Docks', stalls are the Market's, roofs are the Rooftops'. What is new is the **round of doors**, the **covered lane at dusk**, the **ferry as the evening's end**, and a **town of cats that is a town of people's kindness**. If the owner sees only "Docks + Market + Rooftops with a ferry", the answer is **do not build**, and nothing is lost (section 11).
4. **It is the riskiest on culture, so it goes small.** The cultural rules (section 2) cost more than the code. That is why the verdict is "with changes": **no sacred buildings, no costume, no call to prayer, no real brands, people only as named shopkeepers with jobs, a native reader before any person is drawn**.

**The changes to the pitch.** (a) The spice-bazaar lane is a **short, quiet covered lane of five doors**, not a crowded bazaar: no haggling, no crowd, no sneak game (that is the Market's). (b) The ferry is **where the day ends**, not a ride; it stays tied up (no moving deck). (c) "Cat on every wall" is the tea garden's feature, not a count: **at most 12 strays, all gentle** (section 6).

**Do not build it before** Harvest Hollow's slice 1 and the Paris/London designs' owner decisions are in (ladder order, `2026-12-09-world-build-ladder-design.md`): this one can go anywhere in the ladder because slice S1 needs no save change; it is **ladder row to add** (section 9).

## 1. The world in one paragraph, and the place card

Kettle Quay is a made-up harbour city on a wide strait, with steep streets climbing from a ferry quay to terraced rooftops. A cat of the neighbourhood, **Thimble** (an old tabby with one torn ear and a bit of rope round her neck that nobody remembers tying), wakes as the lamps come on. Along the quay and up the covered spice lane, shopkeepers have left little plates at their doors, one each, because that is what they do for the cats every evening. The cat chooses her **round of doors**: any four plates of six, in any order, no hurry; at each, the shopkeeper says a small, kind thing, a laundry line sways on a terrace above, strays doze on the walls of a tea garden. The round ends when the cat sits on the **ferry deck at dusk**, the lights come on across the water, and the ferry's evening tune plays. That is the whole day.

| Field | Kettle Quay |
|---|---|
| **Place** | A strait-side harbour city (96 x 84 m, the Reef's box), a made-up place with its own name |
| **Lead** | **Thimble**, a local cat (animals-first cast; named shopkeepers as the only people, section 6) |
| **Signature verb** | **"The neighbourhood feeds you"**: a round of plates at six doors, take any four, end on the ferry deck at dusk |
| **Postcard fact (verify all)** | The city sits on a strait between two continents, and its ferries are ordinary public transport used every day; people in the city look after its street cats (**check wording and sources**) |
| **Effort** | S1 about 9 builder-days, S2 about 7, S3 about 4: **M, about 20 (est.)** |
| **Cultural risk** | **High** (a real, living city; a faith most of its people keep). Mitigation is the rules in section 2, not the code |
| **Distinct** (research scale 1-5) | 3 to 4 as a feeling (the kind round), 2 as a place (quay, stalls, roofs exist) |

## 2. Cultural care: rules, each testable or checkable

The bar is the research's own: "depict them quietly and accurately, or skip them" (`world-landmarks-pack.md:191`), "inspired by, not replica" and animals-first casts (`:194`). A **city** is more than a shrine, so the people rules differ from the Hill Path's, but the same discipline applies. Not legal advice; a native reader decides.

| # | Rule | How it is kept or checked |
|---|---|---|
| C1 | **Nobody wears a costume.** No fez, turban, veil-as-costume, baggy trousers, no cartoon moustache, no "oriental" dress, no belly-dancer, no snake-charmer, no hookah, no flying carpet, no genie, no lamp. People wear what a person in a harbour city wears on an ordinary evening: aprons, jackets, headscarves *only if* a native reader says a real shopkeeper would and in an unmarked plain colour (an open question, D4). | Cast list is a constant (section 6); a test that the people kit has no hat or head-covering part in slice S2 |
| C2 | **People are people with names and jobs, not types.** Each shopkeeper has a given name, a job, one habit, and says one plain kind line. None is the joke. No haggling gag, no "mysterious merchant", no sleepy tea-seller. | The six-person list below, read by the owner and a native reader before S2 |
| C3 | **Names are checked, not guessed.** My placeholder given names are common ones; a native reader replaces or confirms every one and confirms spellings and **diacritics** (the game's font must draw them, or the plain form is chosen: a test draws each name). | Names are a constant list; `test` that no name is outside the confirmed list |
| C4 | **No place of worship in the world.** No mosque, minaret, dome as a landmark, no prayer room, no prayer-mat prop, no cemetery. The city's skyline in the haze is **hills, rooftops, towers of apartments and a plain lighthouse tower** only. A mosque dome and minaret skyline is what a visitor expects and what a native finds a cliché; if the owner and a native reader *want* a far silhouette, it is a flat card, never enterable, never named, never lit as a feature (D3). | The prop list is fixed (section 4); a test lists allowed prop ids |
| C5 | **No call to prayer, no music of worship, no sacred sound as a game sound.** The ferry's tune is **our own**, three plain notes; the lane has footsteps, a kettle, a distant radio-less murmur, gulls. | Sound list in section 5 |
| C6 | **No real brands, no flags as decoration, no political or national symbols, no real newspapers or football-club colours.** Signs are drawn pictures (a fish, a loaf, a tea glass), never text in a real script. Where text is needed it is the game's own words. | Words and texture lint (a canvas texture of letters is banned in the place's module) |
| C7 | **Food is named plainly and drawn simply.** Bread rings, fish in bread, olives, white cheese, tea in tulip-shaped glasses, sweets: real, everyday, and **drawn without ceremony**. Nothing is "exotic"; nothing is a punchline; no food is a reward mechanic that implies the cat *needs* it. **Cat safety:** the plates hold cat-safe things (fish, plain meat, water); no onion, chocolate, spice or sweets on a plate. A child must not learn the wrong thing about feeding a cat. | The plate contents are a constant list; the owner reads it (D5). The **spice lane's spices are for looking and smelling, never on a plate** |
| C8 | **The kindness is the real thing, said plainly.** In real cities people do feed and look after street cats and dogs. The game says so once, kindly, on the postcard, with a checked fact; it does not say "this is how *those people* are". The cat is the local, the child is not asked to rescue anyone. | The postcard text goes through the owner and a native reader (D1) |
| C9 | **No poverty, no begging, no danger as scenery.** Strays are well-fed and calm; none is hurt, thin or sick. No traffic: the quay is closed to vehicles (a plain bollard line). | Stray list and states are a constant (section 6) |
| C10 | **A native reader looks at the finished pictures, names and words before the first public build**, and a **second person** (a parent of a child who grew up in the city, if the owner knows one) reads the postcard. A gate on release, not on design (as the Hill Path's R9). | The owner arranges it (D1) |
| C11 | **Respect for the city's own words.** If a word from the local language appears (a greeting, a food), a native reader chooses it and says if it is fine for a child to read; default is **no foreign words at all**, only English, with the real name on the postcard line. | Words lint over both word sets (`src/wordset.js`) |

**Honest limit [J].** A cat-and-shopkeepers view of a city is still **an outsider's view**: it picks the sweet parts and leaves the rest out. I think that is right for a game for children, but it is a choice, and the native reader may say that the picture is too warm, too tidy, or too "tourist". That is the reason the verdict is "build with changes", not "build".

## 3. How it differs, honestly: the nearest places

| Nearest | What it has **[E]** | Why Kettle Quay is not it |
|---|---|---|
| **Fjord Harbour** (design, not built; its verdict was *no new world*) | The ferry ride was **dropped**: the punt exists, the Lighthouse's far ferry exists, the Canals plan a water bus (`2026-12-09-fjord-harbour-design.md`, sections 1 and 3). Its review's objection to a ferry world: *every noun is already built somewhere* | Kettle Quay **does not ride the ferry**. The ferry is a **tied-up set**, the quiet end of the loop; the deck is a rest. The point of the world is the **round of doors**, not the water. If the owner agrees with the Fjord review that "a harbour is already ours", the answer here is "yes, and the harbour is not the point" |
| **Venice / Canals** (`landmarks-pack.md:222`; water bus, gates, push, calm) | boats as ground, narrow canals, moving moments | Kettle Quay has **no moving ground, no boat to ride, no canal**. Its water is a railed strait you look across. Venice is *a cat on water*; this is *a cat on foot being looked after* |
| **The Old Docks** (`docks`, 76 x 80, row 90,000 tris, `test/fixtures/area-budgets.json:19`) | quay, crates, punt, gulls | The Docks are a **working port with a job and a punt story**. Kettle Quay's quay is a **12 m promenade** with a fish corner and one ferry. The one overlap (quay, crates, gulls) reuses the Docks' kit and is not the point |
| **Market Square** (`market`, 42 x 44, 62,000, stalls, wet cobbles, `marketweather.js`) | stalls, lanterns, a stallholder sneak game | The covered lane is **5 doors on a 26 m lane, no stalls to sneak past, no haggling, no crowd**. It reuses the **stall kit** for sacks and crates (cost: 0 new meshes) and the Market's **dusk lantern look**; nothing else |
| **Rooftops** (`roofs`, 92 x 96, 70,000, chimneys, leaps, a magpie story) | roofs, chimneys, leaps | Kettle Quay's terraces are **stepped, flat, walkable, no leaps**; the only perch is a wall. Laundry lines are scenery. It is a **rest and a view**, not a roof run |
| **Colony feeding** (`src/colony.js`, `src/progcolony.js`; Woods and River colonies; the child *feeds* cats) | the child, with paws, feeds a colony | **Reversed on purpose**: here the *cat is fed*, by people. It is not a colony bar, a cost or a score. No `colony.js` link, no paws. |
| **The Park / Greenhouse / Lighthouse** | rests, tea-time look, a far ferry | The far ferry becomes a *near* ferry that does not move; the Lighthouse keeps its own |

**The honest overlap:** if you list the nouns (quay, stalls, roofs, ferry) all four exist. What has no precedent is **the verb as the whole point** (be looked after, choose where) and **the people as kind neighbours with names**. That is a small, real novelty, which is why this is *small*.

## 4. Layout: 96 x 84 m, three rooms and a vista

Picture: `layout.png` (top down); all numbers are **(est.)** starting values. 96 x 84 m is the **Reef's box** (`2026-11-26` Reef plan, "96x84"), larger than the Market (42 x 44) and a little more than the Docks (76 x 80) in area; the world is meant to be walked end to end in about four minutes.

- **The Strait, 96 x 16 m (south).** A water plane (`src/render/water.js`, the Docks' and Park's water) behind a **railing 1.1 m high, continuous collider** (no way into the water, no way to be stuck; the Rooftops' "an edge stays a wall"). **Never entered, never ridden.** A flat card of a far shore in haze, and a few small boats on a slow loop as scenery.
- **The Ferry Quay, 96 x 12 m.** A paved promenade, bollards (a plain barrier keeps vehicles out), crates, a **fish corner** (door 3), gulls, benches, lamp posts. **The Deck:** a gangway 3 m wide to a **tied-up ferry** (a 28 x 7 m boat of our own plain shape: white hull, a red band, no name, no flag, no real operator's livery) with a 10 x 8 m **open deck** the cat can walk on. The deck is static ground. Colliders never move.
- **The Covered Spice Lane, 8 x 26 m (centre-west).** A cloth-and-arch roof (a vault of strips overhead, vertex-coloured), warm hanging lamps, sacks of spices at the foot of the walls (look and smell, never on a plate), **doors 1 and 2** (baker, spice seller), doors 5 (laundry aunt) reached from the steps. At the north end daylight, then the Washing Steps.
- **The Washing Steps, 14 x 22 m (west of the lane).** A flight of broad steps, slope under 10 degrees (the Docks' steepest), no climbing. They lead up to the terraces.
- **The Rooftop Terraces, 96 x 28 m (north), three steps up.** Flat roofs and courtyards with **laundry lines** (instanced cloth), flowerpots, plain water tanks, a few chimneys, **door 5**. A wall to sit on. **No leaps, no edge you can fall from:** a parapet 1.1 m high round every roof (the Rooftops' rule).
- **The Tea Garden, 32 x 24 m (east, mid-height).** Terraced stone **walls with a cat on each** (stray beds, a cardboard box, a cushion), a few low tables with tulip-shaped glasses, plane trees, **door 4** (the keeper's table). The tea garden is the **rest** space.
- **Edges.** Railings, house walls, hoardings; far flat cards in haze (hills, roofs, a lighthouse tower on the far point; **no minarets, domes or bridges named** (C4)).
- **The four spots worth walking to:** the Fish Corner (a first plate, near the spawn), the Spice Lane (the heart), the Tea Garden (the cat wall), the Deck (the end). The Terraces are the place to *look from*.
- **Paths.** One spine: Quay (east to west), the Lane (south to north), the Steps (west), the Terraces (east along the top), a Garden path down (east). A loop with no dead end; **no stairs steeper than the Docks'**.

## 5. The signature verb: "the neighbourhood feeds you" (the round of doors)

**What the child does.** She walks up to a plate (a small enamel dish on a doorstep, a **warm glow** and a Twinkle on it at dusk, the existing cue language `CUE.take`; the Pillar after 20 s on a first walk; Call rings from the shopkeeper). The cat **eats** (a short existing eat pose, 2 s), the shopkeeper says one kind line, the plate is empty, the door light goes soft. **No button hold, no minigame.** Six plates are out; the cat takes **any four** (to make a "round"). The order is hers: a baker first, a fishmonger first, it does not matter.

**Loop (all numbers (est.), not timed):**

| Step | What happens | Help |
|---|---|---|
| 1. Arrive | Dusk on the quay; Thimble wakes on a bench; the first plate glows near the fish corner | camera beat on the plate; Twinkle on it |
| 2. A plate, a word | Eat, one kind line, plate empties, a **soft lamp** over the door lights up (the world "answers") | none needed |
| 3. Choose | Two or three plates glow at once: the cat **chooses**; a taken plate cannot be retaken this walk | the map pin shows the nearest unvisited door |
| 4. The fourth plate | The ferry's **evening tune** plays (our own, three notes), the **Deck lamp** comes on, the gangway glows | camera beat to the ferry; Pillar on the gangway |
| 5. The Deck | The cat walks on and **sits** (a rest); the strait's lights come on; Thimble looks out; a gentle end line and the postcard stamp | no timer, no fail; she can leave and eat more plates, or keep walking |

**Why it is a game, not a toy [J].** The choice is real (which four of six: each door has a different small reward, below), the places are different to walk to (quay, lane, steps, terrace, garden), the end is a **place** (the deck at dusk). It is a short, kind, replayable loop: **different doors have different reward kinds** and the six plates rotate by a hash of the walk (the review's lens: "a different X by day is not variety", `great-outdoors-adversarial-review.md:54`, so variety is the **choice of four out of six**, not randomness).

**The six doors and their small rewards (all from the existing system, none a new item):**

| Door | Plate | Reward kind (existing) | Why |
|---|---|---|---|
| 1 Baker | a corner of fish-in-bread without onion (a dish *drawn*, shown as "fish") | a cosy line | the lane's first door |
| 2 Spice seller | a saucer of water and a little cooked chicken | a sneeze animation (cute, harmless) | spice never on a plate |
| 3 Fishmonger | a fish head | a gull steals a bite (comic, no harm) | the quay's door |
| 4 Tea-garden keeper | milk-and-water in a saucer | the strays on the wall turn their heads | the rest door |
| 5 Laundry aunt (roof) | a bowl of rice and bits of chicken | a pair of socks drop beside the cat, a cat-sized "gift" | the view door |
| 6 Ferry deckhand | water and a biscuit-sized treat for cats | the ferry horn (a soft one) | the end door; always available last |

Rewards are **animations and lines, not paws or items** in slice S1 and S2. Whether the round pays a small number of paws on the fourth plate (an `AWARDS` change, no new save key) is a decision (D6).

**Co-walk (two cats).** Both cats may eat at the same plate: the plate has **two dishes** when two cats are present (no waiting, no fighting; a gentle line from the shopkeeper). A "round" counts when **either** takes four (a shared walk-scoped counter, not saved). **[J: needs a look at `src/coop/` before S2.]**

## 6. Life: strays, people, boats

- **Strays (at most 12, all gentle, all fed).** A pair on the tea garden's walls, one on a crate at the fish corner, one under a bench, two on the terraces, a kitten with a mother (sleeping) near door 5, a **very old cat in a sunny window** on the lane (a rest, a line), a cat on the ferry's rail. They **do not fight, flee or beg**; they turn heads and may follow Thimble a few steps (the existing follow mover, `src/jobs/movers.js:82`, which waits for her). They stand on their own seeded stream, as in Stream 4's stray design.
- **People (six, named, with a job, a habit and one kind line; slice S2 only; **placeholders, to be replaced after a native reader (C3)**):**

| Name | Job | Habit | Line (kind, plain) |
|---|---|---|---|
| **Hatice** | baker | sweeps her step every dusk | "Little one. There's a corner left for you." |
| **Selim** | spice seller | counts his jars aloud, loses count | "Sniff the air if you like. The plate's by the door." |
| **Mehmet** | fishmonger | talks to the gulls like old friends | "Eat up before the gulls hear." |
| **Kemal** | keeper of the tea garden | polishes the same glass | "The wall's yours. Sit anywhere." |
| **Zeynep** | lives above the lane, hangs the washing | hums | "Mind the socks, they're drying." |
| **Barış** | deckhand on the ferry | ties the rope, whistles | "Last boat's tied up. Stay as long as you like." |

  **Rules: no costume (C1); no accent, no dialect, no "mysterious" speech; the same plain English the game uses.** The existing jointed people kit (`src/people/`, "lifelike people", live 2026-11-21) draws them; **no new people code**. No more than **three people visible at a time**. They stand in their doorways, sweep and hum; **none chases, scolds or sells to the cat.**
- **Boats.** A slow loop of two small boats and one **moving ferry far out on the strait** (a card on a loop) as scenery; the **tied ferry** is the only boat the cat reaches. **No rides.** The far ferry's horn is a soft three-note tune, **not** any real operator's.
- **Birds.** Gulls on the quay (bob and turn heads, as the Docks' gulls), pigeons on the terraces, a few swifts at dusk. Never hunted or harmed.
- **Light.** The world is **always dusk** (a gold-to-violet sky; the sky colours from the Market's lantern look), so the lamp lighting is part of the round (door lamps, the lane's hanging lamps, the deck). Reduced motion: laundry and lights still; the far boats stand.

## 7. The story: "Last Boat Home" (three steps, one a day, walk-scoped in slice S2; a story record in S3)

Gentle, no enemy, no danger, one verb a step; cues follow `2026-12-08-cue-language-design.md` (a story gets the most help).

| # | Step | The child does | Cue | Feels |
|---|---|---|---|---|
| 1 | **A plate by the water** | Wake on the quay at dusk; walk to the first plate; eat. Hatice or Mehmet calls "last boat's in soon" | camera beat on the plate; Twinkle; Call from the shopkeeper | cosy: the city knows her |
| 2 | **Round the doors** | Take any four plates (a round), going through the lane, steps or garden as she chooses. Each shopkeeper gives one clue: *the ferry's kitten* has come off the deck and is asleep somewhere warm | Map pin on the nearest unvisited door; line on a second ask | wandering with a purpose that is not a job |
| 3 | **Last boat home** | The ferry's kitten is asleep on the tea garden wall (the cat **sits beside** it; no carry, no rescue); at dusk both walk down together, the **fourth plate's tune** plays, the deck lamp lights, they sit on the deck. Barış says goodnight. Postcard and album stamp | Pillar on the wall; camera beat to the gangway | home |

**Not a repeat [E]:** no stolen thing (Roofs), no key or bell (London/Venice), no lights to light (Snowville, the Wall), no lost child to find that is *in danger*. A kitten is asleep, found and walked home. **Check against `river-duckling` (follow the little one):** step 3 is a follow-a-kitten shape **inverted** (the cat sits and the kitten follows), flagged as the one near-repeat; the owner may cut the kitten (D7) and end on the fourth plate alone.

**Place jobs (existing step kinds only, none new):** one job in S3 on the `JOB_PLACES` flag: **"The Evening Round"** = `reach` any four plates then `reach` the deck. It is the arc's mechanic without the story, so replay needs no story record.

## 8. Cost table: triangles and meshes against the budget; start-up kB: all lazy

**The rules** (`docs/beauty-backlog.md`, `docs/VISUAL-PASS.md` section 0): the game is **draw-call bound**; detail is paid for in merges and instances. A new area needs **its own row** in `test/fixtures/area-budgets.json`, built by `test/budget.test.js`; slice S1 measures and records. Comparators: Docks 600 / 500 / 90,000 (`:19`), Market 280 / 210 / 62,000 (`:103`), Rooftops row 300 / 120 / 60,000 aim, measured about 37,000.

| Thing | Triangles (est.) | Meshes | How |
|---|---|---|---|
| Ground and stepped terraces | 0 extra | 1 | vertex colours on one heightfield |
| Quay: pavement, bollards, lamps, benches, crates, fish corner | 6,000 | 3 | the Docks' kit; one merged bucket |
| Tied ferry and deck (plain hull, deckhouse, rails, lifebuoys) | 4,500 | 3 | one hull mesh, one merged detail bucket |
| Spice lane: walls, vault strips, 5 doors, hanging lamps, sacks | 9,000 | 4 | **1 instanced draw** for lamps and sacks; the Market's stall kit for crates |
| Terraces: roofs, parapets, tanks, flowerpots, steps, 6 chimneys | 11,000 | 4 | merged buckets (the Rooftops' shape, no leaps) |
| Laundry lines and cloth | 1,800 | 1 | **1 instanced draw** |
| Tea garden: walls, tables, glasses, trees (about 8) | 7,500 | 4 | merged buckets; trees as the Park's |
| Plates, doorsteps, signs (drawn pictures, no text) | 800 | 1 | merged |
| Strays (12 x ~330) + gulls and pigeons | 4,800 | creatures | cat-sized creatures, the existing kit |
| Six people (6 x ~900) | 5,400 | creatures | the existing people kit; at most three visible |
| Far shore cards, boats on a loop | 1,200 | 3 | flat cards, noCast |
| **Total** | **about 52,000** | **about 25 + creatures** | **[J]** |

**Target: under 60,000 triangles, 160 meshes, 70 casters, 0 extra post-process draws**; a new row beside the Market's. That is under the Docks' 90,000 and the Market's 62,000 rows and about the Rooftops' measured size. **The people (5,400) and strays (4,800) are the part to measure first**: if the area is over, drop the people to three at a time.

**Start-up and chunk size [E for the sources, est. for the number].** Everything lazy: one `AREA_LOADERS` row (`src/world/areas.js`, the Snowville/Moon shape) and one entry-module row; **nothing joins start-up**. The recorded start-up is **625.93 kB** with 0.5 slack (`test/fixtures/startup-kb.json`), the ceiling 720 (`scripts/buildjson.mjs`); the area ceiling is 110 kB gzip. **Estimated chunk: 14 to 20 kB gzip** (the Hill Path estimated 12 to 18 for a similar-sized area). **Start-up growth: 0.** If a build shows growth over 0.5 kB, the work stops and moves code to a lazy stage; the 720 kB ceiling is not for raising.

## 9. Save-id and `?switch` PROPOSAL (never applied here)

**Proposal only.** Nothing below is in `src/`, `features/`, or the save; the owner approves, and a save change is HQ-merged only if approved in principle (`CLAUDE.md`).

| Item | Proposal |
|---|---|
| Area id | `kettlequay` |
| Story record | `kettlequay` (S3 only; S1 and S2 are walk-scoped and save-free) |
| Save step | **none in S1 and S2.** S3 and the map: **next free** (`SAVE_FORMAT` is 10 on this branch, `src/saveformat.js:10`; "next free" means what `main` holds when that PR merges, plus one, ladder rule 3). A new `walks.kettlequay` key is **required before the world is on the map**, or the walk count becomes `NaN` (`docs/new-world.md`); that is a save-shape change and waits for the owner |
| Catalogue ids | none besides the area id; **no new item, no outfit** in this design |
| Switch | `?kettlequay=1`, **off by default** until the owner and a native reader have seen the pictures (D1); a flag module copying `src/snowvilleflag.js`; a line in `areaShown` so the card, circle and purchase hide when off |
| `features/editions.json` line (draft) | `{"id":"place-kettlequay","kind":"place","desc":"Kettle Quay (a harbour city of street cats: the round of doors, the spice lane, the ferry deck at dusk)","area":"kettlequay","switches":["?kettlequay"],"default":"off until the owner and a native reader have seen it","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"}}` (`test/editions.test.js` fails without it) |
| World manifest | one row in `features/worlds.json` (`budget: "area"`, `jobs: src/jobs/places/kettlequay.js` in S3, `flag: "kettlequay"`), plus the hand tables `docs/new-world.md` lists |
| **Ladder row to add** | `docs/superpowers/specs/2026-12-09-world-build-ladder-design.md` section 1 is on `main` and has rows 1 to 10 only. **Row 11 to add:** `Kettle Quay` / `kettlequay` / record `kettlequay` (S3) / names only, no ids / save step none in S1-S2, next free for S3 and the map / `?kettlequay` / `place-kettlequay`. **Not added by this PR** (it edits a shared spec other designs also touch) |

## 10. Slice order: layout, then life, then story (each one job, one pull request, flagged)

| Slice | What | Weight (est.) | Save | Done when |
|---|---|---|---|---|
| **S1 Layout** (after the owner says build) | The seam (area, flag, manifest row, editions line, budget row), the ground, the strait with its rail, the quay, the tied ferry and deck, the lane's shell and lamps, the terraces' shell, the tea garden's walls; **no people, no strays, no words**; the six plates as props that glow, and the **round counter** (walk-scoped); the deck rest | 9 days | **none** | Walks end to end without a stuck spot; the budget row recorded; start-up growth 0; pictures before/after |
| **S2 Life** (after the owner's and a reader's yes on names and people, D1) | The strays (12), the gulls and pigeons, the **six named people** (placeholders replaced), the plates' rewards and lines, the evening tune and the deck lamp, the co-walk plate, the ferry's kitten asleep | 7 days | **none** (the round is walk-scoped) | The round works in one and two cats; every line is on the confirmed list; no costume (test) |
| **S3 Story** | The three-step arc, the postcard (checked facts), the `kettlequay` story record, the `walks.kettlequay` key, the map circle, the job "The Evening Round" | 4 days | **next free** (owner approved in principle first) | Arc plays; the owner has the pictures; HQ trap check |

**Never in this design:** a ridden ferry, a bazaar crowd, haggling, a sneak game, a worship building, a call to prayer, a costume, a real brand.

## 11. Attacks on my own design, with answers

1. **"It is Docks + Market + Rooftops with a ferry on top."** Partly right (section 3). The answer is the **verb**: no other place asks the cat to *choose where to be looked after*. If the owner sees only the nouns, **do not build** (verdict reversible at no cost).
2. **"A cat being fed is not a game."** It is a **choice of four from six, over a 96 x 84 m walk, ending on a place**, like the Wall's beacon walk but kind. If it feels thin, S1 can be played in a day and cut; nothing is saved.
3. **"You are making a city into a postcard."** Yes, partly (section 2, honest limit). The mitigation is the **native reader** and the **no-cliché list** (C1, C4, C5); if the reader says "too sweet", the answer is to make it smaller, not bigger.
4. **"Plates for cats are a real-world cat-care claim."** C7 keeps plates to cat-safe food; the postcard says people *do* look after street cats, not that children should feed strays. The owner and a parent read it.
5. **"Six named people is a lot of faces."** At most three are on screen; S2 can ship with **three** (D8).
6. **"No mosque anywhere will look odd to someone from the city."** It may. C4 prefers an absence to a caricature; the far silhouette is the owner's and the reader's call (D3).
7. **"The ferry as a tied-up set wastes the one thing the city is known for."** It does not ride, but it is the end of every round, and it is the cheapest honest way to show it (a moving deck is the Fjord review's objection and costs a new ground mover).

## 12. Decisions for the owner

- **D1 (OWNER READ REQUIRED).** Read this whole page and the five pictures. Say **build**, **build with changes** (default), or **do not build**. Decide whether to ask a **native reader from that city's culture** and a **second reader (a parent)** now, in parallel; both are cheap and neither blocks S1. **No person is drawn and no real word is used until the reader has seen the names and lines (S2 gate).**
- **D2.** Name: **Kettle Quay** and lead **Thimble** (default), or other names.
- **D3.** The far skyline: **hills, roofs and a lighthouse tower only** (default) or a **flat far silhouette** that includes a dome and minaret, chosen *with* the reader.
- **D4.** Whether any shopkeeper wears a **plain headscarf** (only if the reader says a real shopkeeper would; default: none).
- **D5.** The **plate contents list** (cat-safe, section 5).
- **D6.** **Paws** on the fourth plate (an `AWARDS` change, no new key) or none (default: none in S1 and S2).
- **D7.** Keep or **cut the ferry's kitten** (the one near-repeat of `river-duckling`).
- **D8.** Three named people at first (default) or all six.
- **D9.** Save: S3 and the map take **the next free save step**; approve in principle (the world ladder's rule) now or later.
- **D10.** Where in the **ladder** it goes (row 11 to add), and whether it comes before or after Paris and London.

## 13. Pictures (flat sketches of composition and sizes, not the game's renderer or final art)

Page: `tools/verify/istanbul-cats/istanbul-cats.html` (committed); outputs (not committed, `tools/verify/**/*.png` is gitignored): `tools/verify/istanbul-cats/layout.png`, `quay.png`, `lane.png`, `terrace.png`, `deck.png`. Rendered with `scripts/record-page.mjs` (`--shots layout,quay,lane,terrace,deck --size 960x540`) and the headless shell. What to judge: **layout** the sizes and the six-door round; **quay** the golden-hour harbour and a plate; **lane** the covered lane's mood (warm, quiet, not a crowd); **terrace** the laundry, wall-cats and tea glasses (the "rest" rooms); **deck** the end of the round at dusk. The cat in these is a plain silhouette, not the game's cat.

## 14. What this PR does not do

No code, no test, no `features/` or `scripts/` change, no save key, no new place, no database, no privacy or legal wording, no baseline edit. The world is **not** added to the ladder (the row is proposed in section 9).
