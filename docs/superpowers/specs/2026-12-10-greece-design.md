# Silverleaf: an Ancient-Greece-inspired hillside world (temple, olive grove, harbour, thread garden), design and honest verdict (design only, 2026-12-10)

Lane E7 (future world planning), job `world-plan-greece`. Docs only: nothing in `src/`, `test/` or `features/` changes. The owner asked on 2026-12-10 for Ancient Greece, a temple-and-olive-grove world. Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck. Tags: **[E]** read in code or a doc this session (file named), **[J]** my judgment, **(est.)** an estimate with no measurement behind it. Pictures: `tools/verify/greece-mockups/{plan,spot,lead,ride,climb,phone}.png` (not in git; the page is `tools/verify/verify-greece-mockups.html`, which is in git; the brief named it `verify-london-mockups.html`, a name that already belongs to the London page, so I used a Greece name). They are **flat primitive shapes**, composition and mood only, not the game's renderer or final art. Format as `2026-12-09-london-design.md`, `2026-12-09-great-wall-design.md` and `2026-11-28-viking-boat-design.md`.

**Names.** The in-game place is **Silverleaf** (id `silverleaf`; olive leaves are silver-green), never "Greece" or "Athens": the real name lives on the postcard line only (the rule Venice and Clockbend use, `great-outdoors-adversarial-review.md:315`). The lead is **Saffron**, a cream harbour cat (own invention). Grepped on 2026-12-10 in `src`, `docs`, `features`: `silverleaf`, `Thread Garden`, `Tumble Yard`, `olivehill`: no hit; `saffron`: one hit, the spice in the Diwali page (`2026-12-10-diwali-design.md:92`), which is no conflict. Every fact about the real country is **from my general knowledge and flagged "check against a reliable source"** before it goes on any card (landmarks pack `:5-7`).

## 0. Should we build it? Verdict: **build with changes**

**Build it, as a later stop of the World Tour (after Venice has proved the Postcard Voyage frame), with four changes to the pitch.** Reasons, in one read:

1. **It has one thing the game has never had, and it is the pitch's heart: a thread.** The game's yarn ball is a bouncing, rolling **toy** (`src/toy.js:1-12`, one ball a walk at one of two spots per area, `src/propsets.js:539-547`) **[E]**. Nothing in the game trails a line behind the cat that she can follow back. A **thread laid as she walks through a small stone maze, plus a pointing marble cat that answers when she asks** is a new verb that suits a cat exactly (yarn!). Everything else (a harbour, a boat ride, goats, stone steps, an owl) is mostly something the game already does; I say so in section 3.
2. **It is cheap.** No moving ground, no new water system, no swimming change: the maze is a flat ground puzzle with colliders, the boat is the proven path-ride (`src/world/pathride.js`, `SPECS.boat`, `loop: true`) **[E]**, the climb is on **fallen stones** a few hops high. About 37 triangle-thousand (est.) and 27 builder-days (est.), no new start-up code.
3. **It is honest about the sensitive part.** The research rule is "Sacred and burial sites are places to admire, not playgrounds ... no climbing on a monument, temple top ... the game's cat jumps and climbs, so each place must have **its own cat-scale ground** and not the monument" (`landmarks-pack.md:189`) **[E]**. A Greek temple is exactly that kind of building. So the **temple is a view**: a small plain one behind a low wall, its steps and porch are floor, and **nothing climbs it**. The brief's "climbing columns and ruins" becomes **climbing the Tumble Yard (fallen column drums and a broken wall, our own invention) up to an Overlook**, and the **signature move is the yarn labyrinth**, not the columns.

**The four changes to the pitch.** (a) The signature is the thread maze, not column climbing; no standing column or temple roof has a jump-onto collider (a test, section 14). (b) **No gods, no monsters, no myth characters**: no minotaur, no hero, no named deity; the "myth-style" part is a stone owl and a stone cat that point the way, and a maze that is only a garden (section 2). (c) The maze has **forks and dead ends but is never a trap**: the thread always leads home and the whole maze is visible from the Overlook (section 6). (d) **Do not build before Venice's slice 1 passes** (it is a tour stop that reuses the balloon arrival and the album page, section 4); until then it stands alone behind a flag.

**The honest weak point:** the story's heart is again "carry a thing back" (section 7), and the Aegean-sea-and-boats side overlaps Venice and the Docks. The thread maze is the reason to build; if the owner does not like it in pictures, I would not build this world (section 15, attack 1).

## 1. The place card (what the research would have written)

| Field | Silverleaf |
|---|---|
| **Place** | An Ancient-Greece-inspired hillside harbour town (about 92 x 80 m), a made-up place with its own name |
| **Lead** | **Saffron**, a cream harbour cat with white socks and a blue thread on her collar (own invention); animals-only cast (landmarks pack section 5, rule 8): goats, an owl (a stone one and a live one), gulls, a tortoise (optional) |
| **Signature move / ride** | **The yarn labyrinth** (a thread unspools behind her through the Thread Garden, a stone cat statue turns its head toward the way when she asks); plus **the Tumble Yard climb** (fallen drums up to an Overlook) and **the old oared boat** (a seated ride round the bay) |
| **Postcard fact (verify all)** | An ancient theatre was shaped like a bowl cut into a hillside so that a person speaking on the stage could be heard on the top row without shouting (I recall this well, **check the source and the sizes**). Second fact: olives were pressed for oil in stone presses, and the grove's oil was food, lamp light and a trade good (**check**). The old story of a labyrinth and a thread is a *story*, told on the card as "a very old story" (**check the version, and say it is a story**) |
| **Effort** | M, about 27 builder-days (est.), slices in section 13 |
| **IP risk** | Low to medium, all avoidable by drawing our own simple shapes and naming no myth character (section 2) |
| **Distinct** (research scale 1-5) | 3 to 4: a dry sunlit stone hillside, a thread maze, an amphitheatre echo, olive trees are all new; a harbour, a boat ride, goats and a white stone look are not (section 3) |

## 2. IP, trademark and respect: an honest check

Not legal advice; recollection; a lawyer decides (landmarks pack `:5-7`). The rule: **draw our own simple shapes, name no real brand, copy no landmark's outline, use no film or book character.**

| Thing | The worry (as I recall it) | What we do |
|---|---|---|
| **The Parthenon (and any famous temple)** | Ancient and long out of copyright, but its exact silhouette (a very wide eight-column front, a sculpted pediment and frieze, a hilltop acropolis) is the instantly recognised landmark, and the research says "do not reproduce ... closely, use inspired shapes" (`landmarks-pack.md` 8.7, said of Venice) | **Our own small temple**: 4 columns across the front and 6 along the side, 12 x 6 m, **plain unfluted columns with a square cap, a low roof, no sculpture, no frieze, no steps wider than the porch**, standing on a terrace of the hill, not an acropolis. It is drawn in `lead.png`, `ride.png`, `climb.png`. Never named |
| **A temple is a religious building of an old religion** | The research treats sacred sites as places to admire (`:189`). Ancient Greek religion is not a living faith the way the Kyoto shrine and prayer-flag places are, but a few people practise a revival and a temple is still a sacred building to many [J] | **No climbing, no jumping on the altar, no prayer or ritual used as a game mechanic, no sacrifice, no offering scene.** The altar is **not drawn**. The porch and steps are floor she may walk and sit on; the roof and columns carry **no jump-onto collider** (test, section 14). The precinct has a low wall |
| **Gods, heroes, monsters and the stories about them** | Mythic figures are ancient and free, but the *versions* children know come from films, books and series (a famous animated hero film, a young-readers' series about demigods, a war-god game series, a strong-man TV series) that are protected, and the labyrinth story has a **killing** in it | **No named god, hero or monster appears.** No minotaur, no thunderbolt, no winged horse, no snake-haired figure, no talking god. The labyrinth is **a garden maze**; the "very old story" is only a postcard line. The statues are **our own**: a marble cat that points, a marble owl. The owl is the owl of a *wise old statue*, not a named goddess |
| **The owl, the olive branch, the laurel wreath** | Old symbols, free; but the owl on a coin is a national currency design and the laurel wreath is a modern emblem of several bodies | A **plain stone owl** (our own proportions, `lead.png`); no coin, no wreath. A wreath outfit would be a found-outfit save change and is not in scope |
| **The Olympic rings, torch, medals** | A heavily protected mark and a protected event | **None drawn at all**, no race, no torch, no medals. (A foot-race on the amphitheatre floor is cut for this reason) |
| **The blue-domed white-church island postcard** | A tourist cliché and, for some buildings, protected heritage | White flat-roofed cubes with small blue doors (**our own**), **no blue domes, no bell tower, no church** |
| **Flags, national emblem, the meander border pattern** | A flag is a national symbol; a meander-key border is an old decoration, free, but also a common trademark device in shop logos | **No flag.** A plain stepped border on the quay is optional and **not a logo** |
| **Brands** | Olive-oil, yoghurt, feta and bottle-water brands, "Greek yogurt" labels | None. A clay jar is plain; stalls (if any) sell olives, bread and figs |
| **Real language** | Greek words must be spelled and spoken right (landmarks pack rule 6) | **No Greek words in the game** (names are plain English: Silverleaf, Saffron, the Tumble Yard). A Greek reader checks only the postcard line if it names a place or a word |
| **People** | Togas, sandals-and-laurel, "ancient Greek" costume cliché | **Animals only** (rule 8). Nobody wears anything |
| **Burial sites and ruins** | Ruins can also be graveyards | The Tumble Yard is **a ruined terrace of fallen drums and a broken wall, nothing that reads as a tomb**: no grave, no urn with bones, no cemetery, no skull |
| **Dark myth tone** | Underworld, plague, war | None. Nothing scary; the dusk is gold, the sea is blue |

**What we do not need a lawyer for [J]:** white stone, plain columns of our own proportion, an olive tree, a goat, a harbour, a maze made of low walls. **What I would show a lawyer once:** the temple's outline (`lead.png`) and the sentence on the postcard about the story.

## 3. How it differs, honestly: the nearest places

The three places the owner named, then the two I found myself:

| Nearest | What it has [E] | Why Silverleaf is not it |
|---|---|---|
| **The Old Docks** (`docks`, row 90,000 tris `area-budgets.json`; canal 7 m wide, wading band, a ridden punt: `src/world/docks.js:71`, `src/placestory/docks/punt.js:1-4`) | water, boats, a quay, bollards, gulls, wading, a seated punt ride | **The honest overlap is the harbour and the boat ride.** The Docks' water is a narrow working canal, grey, with cranes and crates; Silverleaf's sea is **open, blue, railed, with a sunlit bay and a hill above it**, and the harbour is **one of four spots**, not the place. The boat is the *same kind* of ride (a seated path ride) on a different surface and view. If the owner finds the boat one ride too many, the stop still has the maze and the climb (section 6) |
| **The Gorge** (`gorge`, 70,800 tris, clan territory, ridges, ledges, climbing: `gorge.js`, `gorgehang.js`) | stone, ledges, pines, a wild serious mood, a cliff the cat climbs | The Gorge is **wild, grey-brown, dangerous-looking cliffs and a clan's camp**; Silverleaf is **cut stone and terraces, warm white and silver-green, a built garden, gentle**. The climb is the same *ability* (hops up broken ground, tuned to her jump) in a **tamed** setting: a few drums at 0.4 to 1.2 m, not cliff ledges. No clan, no fights, no border |
| **The Market Square** (`market`, 42 x 44, 62,000, `src/world/market.js`; stalls, cobbles, white-and-warm town look, missions) | a stone town square, stalls, awnings, a baker | Silverleaf has **no square and no stall hall**: it is a hillside in the open air; cobbles are **terraced stone and dust**, the walls are **low**, the sky is **dry and bright** (Market has a rain look). One stop sells olives at most (optional, section 6.4) |
| **The Farm** (`farm`; a goat paddock `GOAT_PADDOCK` at `farm.js:85`) | goats, a paddock, hay | **Goats are not new.** Silverleaf's goats are loose on stone terraces and the grove, not a paddock; they are *scenery with a head turn*, not a job. Said plainly so the owner does not count goats as a selling point |
| **Venice** (tour stop 1, `landmarks-pack.md` section 8) | the sea, boats, stone, a harbour, a landmark in the background | Venice is **water as streets, boats as ground, warm terracotta and a tide**. Silverleaf is **land climbing a hill, dry stone, a thread maze and an echo bowl**. They share *a boat ride and the sea*, deliberately |

**What makes this stop its own, in three sentences [J]:** you do not hop on the sea or ride a street; you **climb a ruin to look down on a maze, then walk into it holding the end of a thread**; and the place's heart is **a stone bowl where a small meow comes back to you from the hill**.

## 4. The World Tour: how a cat arrives, and why it does not feel like Venice

**The travel moment** is the tour's, not Silverleaf's: **the Postcard Voyage balloon** (`landmarks-pack.md` section 4: a travelling post cat, **Juniper**, flies a patched balloon from stop to stop; the balloon is a marker on the world map, not a gate in the town; each place stamps a page of the album) **[E]**. Silverleaf adds one thing, its **arrival**: the balloon comes in low from the sea at **late-morning light**, over the blue bay and the white hamlet, and its basket sets down on the **quay**; Juniper hands over the postcard, the camera drifts up the hill (the temple, small, and the pale amphitheatre bowl) and ends on **Saffron**, already sitting by a coil of rope on the quay. Leaving: the balloon lifts off from the quay at the end of the arc. **A dry, bright, quiet arrival after Venice's busy canal is deliberate**: this stop should feel like a different time of day and a different temperature.

**The tour's opening rule is not decided and Venice has no PR I could read.** Until it exists, Silverleaf is reachable by its flag only (section 11, section 13).

**The Postcard fact and stamp** are derived from the story record, no extra field (`great-outdoors-adversarial-review.md:296`): section 12.

## 5. Layout: about 92 x 80 m, a hillside from the sea to a temple

Picture: `plan.png` (top down), `spot.png`, `phone.png`. All numbers are **(est.)** starting values for slice 1, except where a source is named. 92 x 80 m is inside the existing range (Docks 76 x 80 `docks.js:420`, Market 42 x 44, Roofs 92 x 96, research "70 to 90 m across", `landmarks-pack.md:11`) **[E, from the London page's list, not re-read]**.

North is up; the sea is the south edge; the ground **rises about 7 m from the quay to the temple terrace** (one heightfield, Snowville's and the Gorge's shape; Great Wall page `:25`). No slope over 10 degrees; stairs are sloping ground (`rooftops-design.md:123-124`).

- **1 The Harbour (south, 92 x 20 m, spawn on the quay).** A stone quay 8 m wide with a **rail 1.1 m high on the sea side, a continuous collider** (no way into the sea: Rooftops' "an edge stays a wall"), bollards, rope coils, fish crates, the **old oared boat** moored at the quay steps, a **cove** at the west end with a **0.3 m shallows band** (wade only; the Docks' `shallow: 1.2` shows the shape, `docks.js:80`) and a **harbour hamlet** of 5 white flat-roofed cubes with small blue doors at the east end.
- **2 The Olive Grove (centre, 30 x 22 m).** About 24 olive trees in loose rows, a **small stone press house** (4 x 6 m, a round millstone outside, no inside), a goat path, two stone benches. A place to sit under silver leaves; the owl sits here at dusk. The yarn ball's two spots (section 6.2) are in the grove.
- **3 The Thread Garden (north-west, 20 x 20 m).** The labyrinth: **low stone walls 1.0 m (visual) with solid colliders, about 2.2 m between walls, three forks and two dead ends**, one **gate post** at the south entrance where the yarn is tied, a **marble cat statue** at each fork, and a **round stone bowl** (the "centre") holding the story's jar. **The Overlook** (a stone ledge 2 m up, 20 x 6 m) sits at its **north edge**, reached by the **Tumble Yard** (below), so a child can look down on the whole maze before going in. Picture: `spot.png`.
- **The Tumble Yard (north of the maze, 20 x 11 m).** Fallen column drums (0.4, 0.8, 1.2 m high, 1.6 to 2 m across), a broken wall 1.2 m and a step to the Overlook at 2 m: a **climb of four hops**, tuned to the cat's real jump (**not verified**: I did not find the jump height in `src/`; slice 1 reads it). Picture: `climb.png`.
- **3b The Amphitheatre (east, 34 x 26 m).** A half bowl of **9 stone tiers, each 0.35 m high and 0.9 m deep** (walkable as stairs, sloping ground), opening **south toward the sea**, a **round stage 8 m across** at the bottom. **A meow on the stage's centre mark is answered from the top row** (a soft, late, quieter copy; `audio*.js` mention echo and delay, **not read**; slice 2 checks which helper fits). Picture: the bowl in `plan.png`.
- **4 Temple Court (north-centre, 26 x 18 m terrace).** One small plain temple, a low wall round the court, a bench, two cypress trees: **the view**. Picture: `lead.png`, `ride.png`, `climb.png` (all show it far away).
- **Paths.** One switchback path from the quay to the grove (the spine), a fork west up to the Thread Garden and one east to the Amphitheatre, a **flight of wide steps** from the grove to Temple Court. No path crosses water.
- **Edges and horizon.** South: the sea with the quay rail, **two far island cards in haze** (flat, in fog: the Gorge's fog trick, `gorge.js:133`); west: **low stone walls and a row of cypresses**; east: **a rock face and pines** (cheap, reused merges); north: **the ridge, a line of cypresses and open sky**. The horizon is **a bright blue band of sea** with islands; no distant monument copy.
- **The four spots worth walking to:** the Harbour (the boat, the view), the Thread Garden with the Overlook (the signature), the Amphitheatre (the echo), Temple Court (the quiet end). The grove is the way between them.

## 6. What the cat does: the thread, the climb, the boat, and the rest

### 6.1 The yarn labyrinth (signature): a thread behind her

**What exists, honestly.** A ball of yarn already lies about the game (a found toy, `src/toy.js:1-12`, `carry.js:31`, `goals.js:13` "Play with a yarn ball") **[E]**: it rolls, bounces, can be carried and batted. It does not unroll. So **the thread is new** and the yarn ball is only its *look and its start*.

**How it plays.** A **cornflower-blue yarn ball** (the found ball's own look, `toy.js` header) sits at the **gate post** of the Thread Garden, tied by a loose end. When she touches it (the existing pick-up gesture, `carry.js` kind `yarn` **[E]**), **a thread pays out behind her** as she walks inside the maze and **stays on the ground** (one pooled ribbon mesh, a few hundred points, drawn like `pathribbon.js`' trails, which the Gorge already imports: `gorge.js:3`, **whether it fits a growing line is not verified**). **Walk back along the thread and you are out**; the thread cannot be lost, tangled or cut. At the centre there is **a round stone bowl with the jar** (a Twinkle). Take it, and the thread **reels itself in** as she walks back (the thread is a *breadcrumb that follows*, never a rule).

**Forks and dead ends are fine; being stuck is not.** The maze has **three forks and two dead ends**. A dead end is a **small round court with a bench and a goat**, so it feels like somewhere, not a punishment. The whole maze is **visible from the Overlook** (the way, in effect, is on show), and a statue answers when asked:

- **The pointing cat (two statues, at the two main forks).** Per the cue-language page, **a toast never tells her where to go, the marks do** (`cue-language-design.md` "Words") **[E]**. So the statue does not speak a route: on a **meow**, **its marble head turns toward the right way** and **Call rings** spread from its feet (camera beat on it first time); a second meow in a minute brings **the Pillar over the right branch's far end** (the cue ladder: meow is asking; each ask climbs one rung; a story gets the most help). A **sniff** lays the **paw trail** in the one trail colour (`CUE.trail`). **The thread itself is not a cue** and uses no cue gold (cornflower blue), so a child does not mistake "where I have been" for "where to go".
- **The Old Owl statue at the centre** speaks **one line** on a second ask ("one line from a character", `cue-language-design.md` table), in the rhyme style of the game's other characters, never a route.

**Never stuck (tests, section 14):** the flood from the gate reaches **every** free cell of the maze, the bowl and both dead ends; every wall line is closed; the gate is always free.

**The camera [J, the biggest unverified risk].** A 1.0 m wall can hide the way from a low chase camera. Two guards: the **Overlook** (a clear planning view first) and **low walls with solid colliders**, so the child can see over a wall but never cross it (**needs the game's colliders to be flat footprints, not height-checked; not verified**). Slice 1 films the walk at phone size (`phone.png` is the target) before anything else is built on it.

**Co-walk.** Both cats may enter; the thread is **per cat** and cosmetic, so there is nothing to sync except each cat's own line (two threads, two blues; a partner device draws the other from her position messages, as the Docks' ghost cat is drawn **[J]**). The statues' answers are on each device.

### 6.2 The Tumble Yard: climbing ruins (supporting)

**What it is.** Four hops up fallen drums and a broken wall to the Overlook (`climb.png`). **The standing temple is not climbable** (section 2). The hops use the game's ordinary jump and the **take-off glow** the Rooftops uses for a hop that works (`landmarks-pack.md` 8.1, "the Rooftops' take-off glow") **[E, named in the research; the code name not re-read]**. A miss falls onto soft ground 0.4 m below: no damage, no fail screen. **Reduced motion** changes nothing here (a hop is a hop).

**Why it is not just the Gorge again.** The Gorge's ledges are a cliff with a drop (`gorgehang.js`); this is **a staircase of stones with a purpose (a view of the maze)**. The cat's *ability* is the same; the *reason* and the *scale* are not.

### 6.3 The old oared boat: a seated ride (the ride moment)

**What it is.** A broad old wooden rowing boat with two benches, two long oars that dip on their own and a rolled sail (`ride.png`), moored at the quay steps. The cat walks up and presses the action button like every ride (`viking-boat-design.md` "Getting on") **[E]**; she sits on the **bow bench**; the **second seat** is for a second cat (a taken seat is never offered; the Viking boat's seat rule, `fairrides.js`, `viking-boat-design.md`) **[E]**. The boat **rows a slow loop of the bay (about 46 m)** at **0.6 to 2 m/s** with **two stops** (the Cove and the Hamlet steps), pausing at each, and brings her back. **Jump or the stick gets her off at any moment** onto a free spot, never in the water (the punt's rule: "She is never dropped in the water ... sets her down on the last steps she stood at", `punt.js:1-4`) **[E]**.

**How it is built (checked).** `pathride.js` is "a mount (the BOAT, the CART or the SLED) rides a polyline; ... `spec.loop` wraps s round a CLOSED path ... Stops: `spec.stops = [{ name, s, dwell }]`" (`pathride.js:3-8`) and `SPECS.boat` is `{ vMin 0.6, vMax 2.0, loop: true, ... stops: [] }` (`:22`) **[E]**. So **the boat is `SPECS.boat` with two stops** passed per ride, **a shared-file change of nothing** if the stops can be given by the caller (**not verified**; if not, one new `SPECS` row, as the Dune Oasis page asks for `SPECS.board`). Hop on and off: `createRideLeap` (`src/game/rideleap.js:14`) and the camera hand-back (`:82`) **[E, via the London page]**.

**What is new.** The boat's mesh (about 1,200 triangles, 3 meshes: hull, oars, sail), the stops' words, an **open-sea** view. Same code as the Docks punt and the Raft; **no new movement**. **Reward:** one friendly line the first time (a walk toast, once a walk); **paws are an owner choice (D5)**, because the Viking boat pays 6 paws via `AWARDS` and that is a code change in a shared file (`viking-boat-design.md`) **[E]**.

**Sea and swimming (the brief asked about both).** **Swimming is not used**: the clan water and the Reef swim are not this place's verb, and a sea you can swim in needs a bigger edge design. **Wading** is used once, in the cove (the `wade` job kind, Jungle's, `STEP_KINDS`, `recipe.js:8`) **[E]**. **Slides are not used**: a stone slide down an amphitheatre is a playground, and the research says to admire ancient places.

### 6.4 The rest of the verbs

- **Sit and rest** on the quay bench, under an olive tree, on the amphitheatre's tiers, on the temple porch floor (floor, not a climb): the game's existing rests (**[E]** Park benches, Greenhouse rests per the London page).
- **Goats, the owl and gulls are scenery with a head turn** (the Docks' gulls and the Lighthouse's gulls turn heads, per the London page); never hunted, never harmed. The live owl sits on the statue at dusk and **flies a short hop** when she meows near it (a scenery flutter, not a job).
- **The echo.** Meow on the stage's centre mark and a **soft late copy** comes back; two cats on the stage double it. It is a sound, not a game (no score, no timer).
- **A tiny olive stall** at the hamlet is **optional** and **cut first** (the Market's job, section 3).

## 7. The arc: "The Jar in the Thread Garden" (5 beats, one a day, told in a walk or a story record: section 12)

**Hook.** Tonight is **Olive Night**: the hill's old stone lamp on the amphitheatre stage is filled with the first oil of the year and lit **once**, and everyone comes. Saffron carried the oil jar up to the grove, but a goat bumped it and it **rolled through the gate of the Thread Garden into the maze's bowl**. Saffron cannot go in: *her* yarn ball is tied to the gate and the old garden, she says, "is easy if you leave a thread". It is **a lost jar and a maze to learn, no thief, no missing bell, no ghost, no danger** (Roofs' *Magpie's Stash*, Venice's bell and Clockbend's clock are all a missing-sound or stolen-thing shape; the review warns against it, `great-outdoors-adversarial-review.md:267, 324`). **Honest: the story's *carry the jar home* is the game's oldest shape (10 of 20 proposed jobs in that review were "carry"); the new part is the maze, the thread and the Overlook** (section 15, attack 2).

Each beat is **child-sized: one verb, a clear place, no waiting**. Cues follow the cue-language page: a story gets the most help (Twinkle always; Call rings always; camera beat on every step; Pillar after 20 s without progress or on a meow; paw trail on request; one line from a character on a second ask; map pin while a step is open) **[E]**.

| # | Beat | The child's step | Cue (cue language) | What it teaches / feels |
|---|---|---|---|---|
| 1 | **The Quiet Quay** | Arrive by balloon (the tour's moment, section 4). The camera drifts up the hill and ends on Saffron by the coil of rope. She calls; walk to her. She says the jar rolled into the garden | Camera beat on Saffron; **Call rings** from her; the first **Map pin**; no Pillar unless she waits 20 s | Curious: a sunny hill that is waiting |
| 2 | **Up to the Overlook** | Walk the spine to the grove (goats on the path), then **climb the Tumble Yard** (four hops) to the Overlook: **the maze lies open below, the jar glinting in its bowl** | **Camera beat** on the Overlook's edge (a slow look down the maze, the jar Twinkle); **Pillar** on the first drum after 20 s or on a meow; Map pin | A view; "I can see how to do it"; the climb is the game's own |
| 3 | **Tie the Thread** | At the gate post pick up **the yarn ball**; walk in; **the thread pays out**; at the forks, **ask the pointing cat** (a meow) if unsure; reach the bowl; take the jar (**Twinkle**) | **Twinkle** on the yarn ball and on the jar; **Call rings** from the statue when she meows; the statue's **head turns** (hint 1), **Pillar** on the right branch (hint 2), **one line** from the Old Owl (hint 3); Map pin on the garden | The new verb: lay a line, follow it home. *No timer, no wrong turn that costs anything* |
| 4 | **Follow Your Own Thread** | Carry the jar back **along the thread** (it reels in as she goes) and out of the gate; Saffron is waiting | **Call rings** from Saffron; the thread is the visible way (not a cue gold); Map pin | A small "I did it": the thread worked |
| 5 | **Olive Night** | Carry the jar up the east path to the Amphitheatre and **pour it into the stage lamp** (a **Reach** on the lamp, then the lamp lights once); Saffron sits; goats, gulls and the owl come to the tiers; **meow on the centre mark: the hill answers**; dusk gold; the balloon waits on the quay. Postcard and stamp | **Pillar** on the stage lamp, Map pin; **Celebration** (white and many-coloured, never gold four-point stars) | Joy; the shared ending; the postcard fact (a bowl hears a whisper) |

**Tone [J].** Gentle, no enemy, no danger, no sacred act (the lamp is a *lamp*, not an altar flame; **no altar, no offering, no prayer**). The lamp lights **once**, not a relay of lights (the review flags "light the lights" as the most repeated job shape).

**Not repeated from existing arcs [E]:** the Roofs *Magpie's Stash* (a stolen bell), the Docks story ending on a punt that is yours, Snowville's lanterns, the Wall's beacons, Venice's bell, Clockbend's key and clock. The nearest verb shape is a carry-and-search; the thread and the Overlook are the new parts.

## 8. Place jobs: three, in the existing step kinds

`STEP_KINDS` are `listen, reach, sneak, follow, lead, carry, search, repeat, hunt, wade` (`src/jobs/recipe.js:8`) **[E]**, so **no new job kind**. The review's repetition lens (`great-outdoors-adversarial-review.md:32-57`) is applied: **three jobs, three different verbs, none a "light the lights", none a "lead the little one home"**, and the real replay is *a different maze* where it can be.

| # | Job (kid words) | Steps (existing kinds) | Replay | Needs two |
|---|---|---|---|---|
| **S1** | **"Thread Home"** | `search` the maze with the thread for **a lost goat bell** in one of three courts (which court changes by walk: a hash variant exists, but the review says "a different X by day is not variety", `great-outdoors-adversarial-review.md:54`, so the **real** replay is a **second maze layout** the owner can add later at no code cost: a data table of wall lines), then `reach` the gate **by following her own thread out** | the court (cheap); a second layout (data) | **gate**: one cat holds the gate stone pressed while the other goes in (the existing `gate` moment: `marks[0]` the plate, `marks[1]` beyond: `needstwo.js`, behind `?needstwo=1`, solo walks never see one, 90 s give-up **[E, via the Great Wall page `:62`]**) |
| **S2** | **"Back Row"** | `listen` (the Old Owl hoots from one of three tiers), `reach` the top-row seat it names, then `repeat` a **meow on the stage mark** so the hill answers (existing `repeat` kind) | the tier; the owl | **calm** (both cats on two stage marks; never a barrier) |
| **S3** | **"Float in the Cove"** | `wade` the 0.3 m cove to a **drifting net float**, `reach` the quay (the first Greece job that is *not* in the maze) | the float's spot | none |

**S2 is the weakest** (a listen-and-reach with a meow; the Gorge's chime job, `gorge-glitter`, is its nearest cousin: **[E] the review lists "copy its chimes" as a duplicate**). I keep it because it is the only job that uses the amphitheatre and **cut it first** if the owner wants two. The recipes live in `src/jobs/places/silverleaf.js`, loaded by the `PLACE_LOADERS` row (`src/jobs/places/registry.js`) and `JOB_PLACES` (`src/jobs/jobflag.js`).

## 9. The lead and the cast

- **Saffron** (own invention; plain English spice name, no hit but one spice mention in the Diwali page): a **cream harbour cat with four white socks and a blue thread on her collar** (`lead.png`). She sits on the quay by the rope coil every day, knows the hill, is a little shy of the maze (she once got turned round in it, she says, and left a thread ever since), never cross, loves to say "easy if you leave a thread". **Not a clan name, no series word**; the lint tests run per word set (`src/clanwords.js`, `src/offclanwords.js`, as the Wall's page says).
- **The Old Owl statue** (a marble owl on a plinth at the maze's centre) and **a live owl** who sits on it at dusk. **The pointing cats** are two marble cat statues, ours.
- **Goats** (4 to 6, loose on terraces, scenery with a head turn), **gulls** (the harbour), an optional **tortoise** (slow, on the Tumble Yard: a reason to look, never a game), cicadas as sound (existing ambient helpers, **not read**).
- **No people anywhere.**

## 10. Budget: triangles and meshes against the per-area rows in `test/budget.test.js`

**The rules.** The game is draw-call bound, not triangle bound (`VISUAL-PASS.md` section 0): "every new mesh is expensive; detail is paid for in merges and instances" **[E, quoted in the London page]**. A new area needs **its own row** in `test/fixtures/area-budgets.json` and the **budget test builds it** (`test/budget.test.js:6-40`) **[E]**. Rows for reference **[E, read from `area-budgets.json` this session]**: Docks 600 / 500 / 90,000; Gorge 450 / 380 / 70,800; Market 280 / 210 / 62,000; Farm 280 / 210 / 62,000; Park 210 / 170 / 40,000; Moon 28 / 9 / 41,200; Reef 25 / 2 / 46,200; Snowville 6 / 3 / 47,400; Treehouse 6 / 2 / 63,500; Garden 330 / 220 / 16,000.

**My estimate of the built triangles (est., thousands):**

| Part | Triangles |
|---|---|
| Ground heightfield (92 x 80 m, one mesh, a hill and terraces) | 4.5 |
| Sea plane, quay wall and rail, cove strip | 2.0 |
| The olive grove: 24 trees (about 350 each, trunk twisted, canopy as three blobs, instanced) | 8.4 |
| Cypress trees: about 30 at 120 each | 3.6 |
| The Amphitheatre: 9 curved tiers and the round stage | 3.2 |
| The Thread Garden: about 160 m of low wall in 1 m instanced blocks (12 tris), the gate post, bowl, 3 statues | 2.9 |
| The Tumble Yard: 8 drums, a broken wall, the Overlook ledge | 0.9 |
| The temple (14 plain columns at 40, steps, a low roof, no sculpture) and its court wall | 1.8 |
| The old oared boat (1.2) and the quay props (bollards, crates, benches, lamp posts, jars) | 2.6 |
| Harbour hamlet: 5 cubes and doors; press house and millstone | 1.6 |
| Far cards: two islands in haze, a rock face, a ridge | 0.9 |
| **Built total** | **about 32.4** |
| With the +12% ruling the budget file uses | **about 36.3 (so a row of 37,000)** |

The life (goats, the owl, gulls, the boat's oars, the thread ribbon, the echo's dots, the tortoise) is counted **outside** the build count, as the Lighthouse's life is (`area-budgets.json`, lighthouse note) **[E, via the London page]**, about **5,000 more triangles (est.)** in about **22 meshes**, drawn within 48 m.

**The proposed row (est.).** `{ "name": "silverleaf", "meshes": 60, "casters": 14, "triangles": 37000 }`, *measured and re-set by slice 1*, never raised afterwards. For scale: the Park row is 40,000, the London page proposes 40,000, the Wall 17,000 to 19,000 (`great-wall-design.md:128`). **The olive trees are the single biggest item (8.4 of 32.4)**; if the measure comes in high they drop to 250 triangles each and the row to 35,000.

**What stays out on purpose:** no transparent layers beyond the sea's haze cards (the iPad 7 is graphics-bound: `world-pack-ideas.md:139`); **one PointLight at most** (the stage lamp), the rest emissive; the thread is **one pooled ribbon mesh** (no triangle growth beyond a few hundred); no shadows on the grove's merged canopies beyond the casters row.

## 11. Start-up cost, the manifest row and the editions line

**Start-up cost: 0 kB.** Recorded start-up is **625.93 kB** with 0.5 kB slack (`test/fixtures/startup-kb.json`) **[E, read]**, ceiling 720 kB, **never raised**. A world is a lazy chunk: one line in `loaders` in `src/world/areas.js` (`:39`) **[E]**, plus its `AREA_ENTRY_MODULES` line; the map and catalogue rows add a few hundred bytes **if** they are in start-up code (the Viking boat's growth for one phrase was 0.1 kB: `viking-boat-design.md`). **Goal: growth under 0.5 kB**; slice 1 measures with `npm run build && npm run headroom`.

**The lazy download (est.):** world and ground 5 kB gz, grove and props 3, the boat ride 2, the thread and the maze 3, life (goats, owl, echo) 3, jobs 3, story 3, words 2: **about 24 kB gz**, far under `AREA_GZIP_CEILING_KB` = 110 (`scripts/buildjson.mjs:54`) **[E for the ceiling, est. for the chunk]**. **One chunk to start** (`budget: "area"`), **stage only if a measurement says so** (`STAGED_AREAS`, `buildjson.mjs:118`), the call the Wall's and Clockbend's pages also make.

**The manifest row** (`features/worlds.json`, sorted by `id`, keys in the file's order, one blank line between rows, `docs/new-world.md`). **Drafted here; not added by this PR** (the brief says nothing is added to `features/`, and the manifest test fails on a half-added world):

```json
    {
      "budget": "area",
      "flag": "silverleaf",
      "gate": "tele",
      "id": "silverleaf",
      "jobs": "src/jobs/places/silverleaf.js",
      "map": {
        "node": "silverleaf",
        "table": "GATE_PLACES"
      },
      "modules": [
        "src/world/silverleaf.js"
      ],
      "nameKey": "CATALOG.areas.silverleaf.name",
      "region": "other",
      "storyPlace": true,
      "storyRecord": "silverleaf",
      "walksKey": "silverleaf"
    },
```

`flag`/`gate`: a World Tour stop opens by the tour's own rule (the balloon on the map), **not** a town gate; I draft `gate: "tele"` and `GATE_PLACES` (Reef, Crystal, Moon, Jungle, Snowville are there: `src/worldmap.js:76-82`) **[E]** as the closest existing slot, **and the tour's real opening rule replaces it when Venice's PR defines it** (not verified: no Venice PR was readable). `region: "other"` (`src/regions.js:29`: `moon, reef, crystal, snowville, jungle`) **[E]**: no new region.

**The editions line** (`features/editions.json`, drafted to the shape of `place-snowville`, line 18 **[E]**; **not added by this PR**):

```json
{"id":"place-silverleaf","kind":"place","desc":"Silverleaf: a sunlit hillside with a yarn-thread maze, a climb to an Overlook, an echo amphitheatre and an old oared boat (a World Tour stop)","area":"silverleaf","switches":["?silverleaf"],"default":"off; ?silverleaf=1 turns it on","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not started"}
```

**Other hand tables** the manifest test lists (`docs/new-world.md`): `AREA_LOADERS`/`AREA_ENTRY_MODULES`, `CATALOG.areas.silverleaf` (name, price, gate, flag), `defaultState().walks.silverleaf`, `STORY_PLACE_IDS` and `PLACE_STORIES`, `REGIONS`, `LAYOUT` and the map list, `ICON`, `PLACE_WORDS` (both word sets), `JOB_PLACES`, `PLACE_LOADERS`, and `public/places/silverleaf.jpg` + `thumb/silverleaf.webp` (`scripts/bake-places.mjs`). Also: **the yarn ball's two spots for this area** (`YARN_SPOTS`, `propsets.js:547`; `test/yarnspots.test.js` checks them against the built area, **whether it iterates every area or a list is not verified**). Slice 1 adds each as the test names it, **generated by `scripts/newworld.mjs` once Hollow's PR merges**: it is **not on `origin/main` today** (`ls scripts/newworld.mjs`: no such file, 2026-12-10); until then slice 1 uses the hand steps of `docs/new-world.md`.

## 12. Save: only what the owner approved in principle, and what is not

**Approved in principle (the owner, 2026-12-09): new-world area ids, story records and their save keys.** So, for the real world (not a flagged slice):

| Key | Where | Why |
|---|---|---|
| `walks.silverleaf` | `defaultState().walks` (`src/progsanitize.js`) | without it the walk count "becomes `NaN` for good" (`docs/new-world.md`) |
| the area id `silverleaf` | `CATALOG.areas` | the sanitiser keeps only catalogued ids |
| story record `silverleaf` | `STORY_PLACE_IDS` (`src/placestory/save.js`) | the arc's saved step; the album's **stamp is derived** from it, no extra field (`great-outdoors-adversarial-review.md:296`) |

Each is a `SAVE_FORMAT` bump if it grows the save (`docs/save-format.md`), the new `save-keys.json` entry being the previous one plus the new key **byte for byte**, per `CLAUDE.md`'s approved-in-principle rule.

**Not covered; each is "save change: the owner's yes":**

1. **Place jobs writing the save.** Listing `silverleaf` in `JOB_PLACES` may add a job id to the part of the save that holds "which job each place did last" (`src/jobs/jobsave.js`). **[Not verified]** whether that is only a new place id (covered) or a new field; the Wall's page flags the same. Slice 3 checks.
2. **Winter Lights third** `winter2026.silverleaf` for the "all areas" rule (`light-the-lights-design.md:123-127`).
3. **A keepsake or a found outfit** (a blue-thread collar, a clay jar for the den, a **laurel crown**: no, never, section 2): new catalogue ids are a `SAVE_FORMAT` bump (`save-format.md`). **None is in slices 1-3.**
4. **Paws for the boat ride** (D5): the Viking page calls it "no new save key" (an `AWARDS` feat tally) but I have not re-verified.
5. **The thread, the echo, the lamp** are all **walk-scoped and never saved**. A second maze layout would be data, not save. "Saffron remembers you" (a per-cat fact) would be a save field and is not proposed.

**Slice 1 is save-free** (a flagged place, `countArea: false` as the Garden: `progrecords.js:40-41`, with a `KNOWN_GAPS` entry for each table it rightly has no line in, with a reason: `worldmanifest.test.js`, the Wall's precedent) **[E, via the London page]**. The frozen flat-trace fixtures (`test/fixtures/flat-trace.*.json`) **stay byte-identical** because the place is reachable only by its flag.

## 13. Slice plan for lane L8 d): layout, then life, then story (each one job, one pull request, behind `?silverleaf=1`)

Weights (the sibling pages' scale: 1 about a day, 2 two days, 3 three to four, 4 a week). **Total 12, about 27 builder-days (est.) with review slack.** Built from the world generator once `scripts/newworld.mjs` lands (Hollow's PR); until then by `docs/new-world.md`.

| Slice | One job: what | Weight | Done when | Pictures |
|---|---|---|---|---|
| **1. Layout** | The generator's skeleton (or the hand steps); the heightfield and terraces; the sea, quay, rail and cove; the grove; the **Thread Garden's walls and gate** (no thread yet), the **Tumble Yard and Overlook**; the Amphitheatre; the temple court; the hamlet; the flag, loader, entry module, `KNOWN_GAPS`, editions line and the **budget row** (measured); the yarn ball's two spots; the **never-stuck flood** (`test/helpers/flood.js`) over the maze, the climb and the stairs. **No save.** **First, film the maze at phone size** (the camera risk, section 6.1) | 5 | the owner can walk the whole place by address; flood green; budget measured; start-up growth under 0.5 kB | place from above, the Overlook looking down the maze, the Amphitheatre, phone view at 390 x 844 (the pictures this page mocks, real) |
| **2. Life** | **The thread** (a pooled ribbon, pay-out and reel-in, per cat), the **pointing cats' hint ladder** (head turn, Call rings, Pillar, Owl line), the **old oared boat ride** (`SPECS.boat` with two stops, board, two seats, off any time, reduced motion), **goats, owl, gulls**, the **echo**, the wading cove, sounds (existing helpers), the Overlook's climb cues; the **seated-ride sweep test** (never off the path, always set down free: the sled's sweep, `snowvilleskis.test.js:226`) and a pure thread test | 4 | the thread works and can't be lost; the boat runs; keyboard, pad and phone; a film | the thread in the maze, the boat at the quay and mid-bay, the echo moment |
| **3. Story** | **Saffron**, the five-beat arc, the three jobs (`silverleaf.js`, `JOB_PLACES`, `PLACE_LOADERS`), the cue marks per the cue page, both word sets, the postcard fact (sourced) and the album stamp, the walk-scoped state, one iPhone run. **Stop at the owner's yes** for the saved parts (section 12) | 3 | a child finishes the story in one walk; save keys only as approved | Saffron, the jar in its bowl, the lamp lit and the hill answering |

Stretch (not scheduled): a second maze layout (data), the tortoise, a keepsake (a save change).

## 14. Tests (a plan; none written here)

New area, so new files are right (CLAUDE.md: the row-in-the-contract rule is for beauty passes): `test/silverleaf.test.js`, `test/silverleafthread.test.js`, `test/silverleafboat.test.js`. Pure Node, no browser.

1. **The never-stuck flood** (`test/helpers/flood.js`): from the spawn, flood the quay, the grove, the maze, the Tumble Yard hops, the Overlook, the amphitheatre stairs and the temple court using the area's own colliders; **every free point reachable** (every maze cell, the bowl, both dead-end courts), every goal spot (the gate, the bowl, the stage mark, the lamp) free, **the sea rail closed** (no cell in the sea is reachable).
2. **Seeded random-walk bot** (200 seeds, 300 simulated seconds): always on free ground inside bounds; can always reach the next step; **can always leave the maze** by retracing.
3. **Pure thread:** `pay(thread, x, z)` and `reel(thread)` are finite for NaN, negative and huge inputs; the thread never grows past its cap (the ribbon is pooled); reel-in ends at the gate; the same walk gives the same line.
4. **Boat sweep:** every stick and every moment of the lap, she is set down on a free spot; the ride cannot leave the polyline (the sled's sweep is the model).
5. **Respect tests** (the review's suggestion, "a test that no sacred-site mesh has a climbable collider"): no mesh named a temple, column, porch roof or altar carries a **jump-onto** collider above 0.5 m; **no altar mesh exists**; no named-god, flag, ring, torch, wreath or coin texture (a name list the test scans).
6. **Gates** (`CLAUDE.md`): manifest `KNOWN_GAPS` with reasons, editions line, budget row, both word sets, `htmlsink` scan, `typecheck`, `filesize`, `fnlength`.
7. **Pictures** at 960 x 540 and 390 x 844 (`scripts/record-page.mjs`) before slice 2 merges. **Not covered by any test:** whether the maze reads over a 1.0 m wall at phone size, whether the thread is a delight or a chore, how the temple *looks*.

## 15. Attacks on my own design, with answers

1. **"The thread is a mechanic you invented, and kids will not care."** Fair, and it is **the reason this world exists**. *Answer:* it is cheap to find out: slice 1's film and one afternoon with the kids on a bare maze tell us in a week; the verdict is **conditional** on it. If the maze is a chore (a corridor puzzle on a phone) I would not build the rest. The existing yarn ball is a toy, not a trail (section 6.1), so I do not claim reuse.
2. **"The story is again carry-the-jar."** Yes, and I said so (section 7). *Answer:* the *new* parts are the Overlook view, the thread, and the echo ending; the carry is the frame. If the owner wants a different heart, the jar can be **a goat's bell** (the S1 job) and the ending the echo alone, with no code change.
3. **"The labyrinth myth is about a killing and a hero; you cannot use it for children."** *Answer:* we **do not**: no monster, no hero, no sacrifice, no named character; the postcard calls it "a very old story" at most. The maze is a **garden**. A lawyer reads the line once (section 2).
4. **"Climbing a ruin is climbing a sacred site."** *Answer:* the **temple is not climbable** (test, section 14); the Tumble Yard is fallen stone away from the precinct, no tomb, no altar; the Overlook is a plain ledge. The research rule says "each place must have its own cat-scale ground and not the monument" (`landmarks-pack.md:189`): that is what the yard is.
5. **"It is Venice's boat ride and the Docks' harbour again."** *Answer:* yes for the boat (a seated path ride, section 3); I rate the boat the **weakest pillar** and keep it because it costs almost nothing (same sim) and it is the `ride.png` moment. The stop does not depend on it.
6. **"It is the Gorge with white paint."** *Answer:* no cliff, no clan, no danger; a tamed stone garden. The climb is four hops to a *view*. **Honest:** if both are visited in a row the stone-and-ledge look will rhyme; the palette (white, silver-green, sea blue, against the Gorge's brown-grey) and the open sky are the difference.
7. **"The maze camera will fail on a phone."** *Answer:* it is the **biggest unverified risk** (section 6.1) and slice 1 starts by filming it. Mitigations: low walls, the Overlook, the pointing cats, and a thread that is always the way out. **No dead end is a loss.**
8. **"Never stuck?"** *Answer:* the flood test, the random-walk bot, and the thread (retrace to leave). A maze with a closed loop would be the one failure: the flood test fails on an unreachable cell.
9. **"Co-walk?"** *Answer:* two cats may ride the boat (two seats, the Viking rule), both lay a thread (per cat), both stand on the stage for the echo. The story's saved step follows the Docks and Market stories' per-cat rule (`slot[0]`) [J].
10. **"Did you verify the claims?"** The files and lines cited were read this session. **Not verified:** the cat's jump height (so the drum heights are guesses); whether `pathribbon.js` fits a growing thread; whether colliders are height-blind (the maze walls); whether the boat's stops can be given by the caller; which audio helper makes the echo; whether `yarnspots.test.js` requires a spot for every area; the tour's opening rule and Venice's arrival (no Venice PR was readable); whether a jobs row writes only an id; every real-world fact (all from recollection); the lawyer's read.

## 16. Decisions for the owner

- **D1.** Build Silverleaf as a **later World Tour stop**, after Venice's first slice passes its gate (default), or **skip** it. The verdict is "build with changes"; skipping costs nothing.
- **D2.** The signature is **the thread maze** (default), with the Tumble Yard as support. If the owner wants **column climbing**, the answer is no for a standing temple (section 2), but a **bigger ruin yard** (more fallen drums, a taller broken wall) is possible and costs about 1 more weight.
- **D3.** The temple is a **view behind a low wall** (default) or **dropped entirely** (a garden pavilion; the safest) with no other change.
- **D4.** Slice 1 is **flagged and save-free** (default) or goes straight to a catalogue row (`walks.silverleaf`, area id, story record: approved in principle).
- **D5.** **Paws for the boat ride** (the Viking boat pays 6, two a walk) or none in slice 1.
- **D6.** A **second maze layout** (data only) as the replay, after the kids' playtest (default: wait).
- **D7.** Whether to ask a **Greek reader** and a **lawyer** now, in parallel (the long-lead item): both are cheap and neither blocks slice 1.

## 17. Pictures

`tools/verify/greece-mockups/` (not in git; `tools/verify/**/*.png` is gitignored). The page is `tools/verify/verify-greece-mockups.html`, read headless with `scripts/record-page.mjs` (`--shots plan,spot,lead,ride,climb --size 960x540`, and `--shots phone --size 390x844`). **They are flat shapes, not the game's renderer or art.**

| Picture | What to judge |
|---|---|
| `plan.png` | Is the hillside (harbour, grove, maze with Overlook, amphitheatre, temple) a place worth walking? Is 92 x 80 m right? Is the temple small and quiet enough? |
| `spot.png` | From the Overlook: does the maze read at a glance, is the blue thread readable, is the pointing cat's hint a mark and not a sentence? |
| `lead.png` | Is Saffron a cat children would pick? Is the temple (plain, four columns, no sculpture) plainly ours? Does the owl read as stone, not a god? |
| `ride.png` | Is a slow rowing-boat lap with the hill and a plain temple on the skyline a ride a child would choose? |
| `climb.png` | Does a climb on broken stones (never the temple) feel like the cat's own game? Are 0.4 / 0.8 / 1.2 m the right steps? |
| `phone.png` | At 390 x 844: do the walls, thread, statue and jar read; is the toast under a sixth of the height? |
