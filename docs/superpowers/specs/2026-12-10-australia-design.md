# Wattle Creek: an Outback Australia kangaroo world, design and honest verdict (design only, 2026-12-10)

Lane E7 (future world planning), job `world-plan-australia`. Docs only: nothing in `src/`, `test/`, `scripts/` or `features/` changes. The owner asked on 2026-12-10 for "Outback Australia, a kangaroo world". Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck. Tags: **[E]** read in code or a doc this session (file named), **[J]** my judgment, **(est.)** an estimate with no measurement behind it. Pictures: `tools/verify/australia-mockups/{plan,spot,lead,hop,rock,night,phone}.png` (not in git; the page is `tools/verify/verify-australia-mockups.html`, force-added because `.gitignore:23` ignores `verify-*.html`). They are **flat primitive shapes**, composition and mood only, not the game's renderer or final art. Format as `2026-12-09-london-design.md`, `2026-12-09-dune-oasis-design.md` and `2026-11-28-viking-boat-design.md`.

**Page name.** The brief named the page `verify-london-mockups.html`, but that file is already on `main` (the Clockbend page), so this one is `verify-australia-mockups.html` in `tools/verify/australia-mockups/`; nothing of London's is overwritten.

**Names.** The in-game place is **Wattle Creek** (id `wattle`), never "Australia" or "Outback": the real name lives on the postcard line only (`great-outdoors-adversarial-review.md:315`, section 15 (a)). `wattle`, `Dusty` and `Leaning Rock` were grepped in `src`, `docs`, `features` on 2026-12-10: the only hit for `wattle` is a cat-code word list (`src/catcodes.js:140`, not an id). I first thought of "Cleft Rock", but `cleft` is already a teleport-gate look (`src/teleport.js:55`), so the rock is **Leaning Rock**. Every real-world fact below is **from my general knowledge and flagged "check against a reliable source"** before it goes on a card (landmarks pack `:5-7`).

## 0. Should we build it? Verdict: **build with changes**

**Build it as a World Tour stop, but gate it on one thing: the hop gait must feel good in a flat prototype before any life or story is built, and the cattle station must stay a small corner.** Reasons, in one read:

1. **It has the one signature nothing else in the game has, and it is not a ride.** Rides are the game's most-repeated move: a punt, a seal ride, the Fairground's six, the sled, skis, a snowmobile, Dune Oasis's board, Clockbend's bus (`dune-oasis-design.md` attack 1; `london-design.md` section 15, attack 1). Wattle Creek's move is a **gait**: one press at a run next to the kangaroo mob and the cat *hops along with them*. It is built on the jump's own poses and the Moon's proven bound seam (`moonboundlive.js:1-16`), not on a mount. **[E for the seam, J for the feel]**
2. **It is the only world in the queue where the animals *answer* the player's pace.** Sunset Savanna's herds "ignore the cat" (`sunset-savanna-design.md` section 1 table); Dune Oasis's camel is decoration that moves. Here the mob **matches her speed and never flees**: that is the whole emotional beat (a child belongs to the mob). Nothing is chased, ridden, caught or scared.
3. **Its story is a different shape from every sibling's.** Not a lost bell (Roofs, Venice), not a fallen key (Clockbend), not springs *found* (Dune): the **water arrives**, a thin silver front that runs down a dry creek bed just ahead of her (section 7). One caution is honest: see 4.
4. **The big risk is siblings, not the idea.** Three dry, big-sky, water-at-dusk worlds are now designed (Savanna, Dune, this). The Savanna's "watering hole where herds come to drink at sundown" is nearly this billabong at dusk (`sunset-savanna-design.md` section 1). My defences are the gait, red earth with white ghost gums (not golden grass or sand), a koala grove, and water that arrives. **If the owner builds only two of the three, I would keep this one and Savanna over a fifth sled-shaped ride** [J]. Section 3 has the table.

**The four changes to the pitch.** (a) **No rock that copies Uluru**: our own *Leaning Rock*, never climbed, no rock art, no real name (section 2). (b) **The cattle station shrinks to a corner** (homestead, windmill, trough, two cows): it is the weakest pillar and Appletree Farm owns cows and barns (section 3). (c) **Animals only; no people, no snakes or spiders, no fire.** (d) **The hop is never a pay-per-hop or a score**: no streaks in slice 2 (a saved streak would be a save change).

**Do not build it before Venice's first slice has passed its gate** (`landmarks-pack.md` section 8.8): the balloon arrival and album page come from the tour plumbing Venice proves. If Venice's gate fails, Wattle Creek still stands alone as a flagged, save-free place (section 12, slice 1).

## 1. The place card (what the research would have written)

The same card is added to the research pack as section 2.12 (`docs/research/2026-12-08-world-landmarks-pack.md`), since the pack had no Australia section (it only says "Sydney Harbour: skip it", `:132`).

| Field | Wattle Creek |
|---|---|
| **Place** | A made-up red-earth bush place with a gum-tree creek and a billabong (about 92 x 80 m) |
| **Lead** | **Dusty**, a young red kangaroo (own invention, an English word, no language borrowed); animals-only cast: her mother (never named), the mob, sleeping koalas, a kookaburra, two station cows |
| **Signature move** | **Hop-along**: join the kangaroo mob's gait (a jump-built hop, steered by the stick; the mob matches her pace). No ride in the first plan |
| **Postcard fact (verify all)** | A dry creek bed can fill with water from rain that fell far away, so animals gather at a billabong, a pool a creek leaves behind. Second fact: a kangaroo's hop is its fastest, most economical way to travel (check the wording; I recall the tail acts as a fifth leg when walking slowly, so say "hops", not "can only hop") |
| **Effort** | M, about 26 builder-days (est.), slices in section 13 |
| **IP and respect risk** | **Medium, all avoidable**: a sacred rock (do not copy), First Nations cultural material (use none), two trademarked songs and characters (use none), section 2 |
| **Distinct** (research scale 1-5) | 4 by the gait and the arriving water; with a deducted point for "dry, open, dusk" overlapping Savanna and Dune, so honestly **3.5** |

## 2. IP, trademark and respect: an honest check

Not legal advice; recollection; a lawyer decides (landmarks pack `:5-7`). The rule: **draw our own simple shapes, name nothing real in the game, and tell no one's story for them.** The research's own rule 3 applies: "sacred and burial sites are places to admire, not playgrounds ... Each place must have its own cat-scale ground and not the monument" (`landmarks-pack.md:189`).

### 2.1 The big red rock: how we handle it respectfully

The famous red rock of central Australia is sacred to its Aboriginal owners, the Anangu, as I recall (**check the name, the people and the dates with a reliable source**). I recall climbing it was closed to visitors in October 2019 (**check**). So:

1. **Our own shape.** *Leaning Rock* is a **tilted, cracked, craggy bluff about 14 m high with a vertical cleft and a shaded hollow at its foot, ringed by boulders and a ghost gum** (`rock.png`, left). It is **not a single smooth dome or loaf on a flat plain** (`rock.png`, the dashed outline on the right is the shape we do **not** make). It is brown-red, uneven, with no regular vertical fluting and no flat skyline. It sits in the *north-west corner*, never in the middle of the world, and is never the horizon: it is one of three spots, not a pilgrimage object.
2. **Never climbed.** The bluff has a **continuous collider** (Rooftops' "an edge stays a wall", `rooftops-design.md:118-121`). The cat walks the foot, into the shaded hollow to a **rock pool** (a place to drink and rest) and to a low boulder 1.2 m high that is not part of the bluff. A test (section 14) proves nothing named `leaningrock` has a jump-on collider above 1.4 m.
3. **No sacred content borrowed.** No rock art or hand stencils; **no dot or "dreamtime" painting styles** on anything (that is a living art tradition with its own ownership rules; I recall such work is protected by cultural protocol and sometimes law, **check**); no Dreaming story told in the game's voice; no ceremony; no didgeridoo, boomerang or bush-tucker props as decoration; no "mystic" framing.
4. **No real name, and no one speaks for the owners.** The place has an English name. No Aboriginal language word is used as a name (rule 1 of the pack: names "chosen with a native speaker", `:187`). The first-time postcard acknowledges the country the place is *inspired by*, **but that card is wording the owner approves, and ideally an Aboriginal or Torres Strait Islander reader checks it** (D6). I do not draft it here.
5. **If the owner or an adviser still dislikes a rock**, the world loses it and keeps everything else: the rock pool moves into the gum grove. Nothing in the story needs the rock except "the water first shows at its foot" (beat 3), which any low boulder can host.

### 2.2 The rest of the check

| Thing | The worry (as I recall it) | What we do |
|---|---|---|
| **Landmark silhouettes** (the big red rock, the Sydney harbour opera house and bridge, the Twelve Apostles) | Famous shapes; the harbour's opera house has design and trademark history (`landmarks-pack.md:132`) | **None drawn.** The only landmark-scale thing is our own Leaning Rock |
| **Kangaroo logos** (the airline's flying kangaroo, a national sports team's, the coat of arms with an emu) | Registered marks and official emblems | Our roos are **not in a leaping logo pose**, never in profile-silhouette-only, never with a boxing glove, never on a sign, never with an emu shield. Dusty is a plain joey (`lead.png`) |
| **Skippy and other characters** | A 1960s TV bush kangaroo who "understands" people; a mother-and-joey pair from a famous children's book; a book koala hero; a TV naturalist's catchphrase | **None.** Dusty does not talk, solve crimes or fetch help. Her mother is never named. No koala has a name from a book. No "crikey", "mate" or "g'day" |
| **Songs** | A famous kookaburra song (a 1930s children's song with a known copyright history) and a swagman ballad are both real, protected-in-places works | **We use none.** The kookaburra's laugh is **our own synthesised sound** (existing audio helpers, section 9), never that tune |
| **Brands** | A surf brand named "billabong", a hat brand, a spread, a biscuit, a koala-shaped snack, the national airline, a train | **No brand drawn.** "Billabong" is a plain place-word on cards, never as a logo or on a sign; the cattle station has **no brand mark on the cows** |
| **Flags and national symbols** | The flag's star arrangement; the Southern Cross is on several flags | The night sky shows the real star pattern as **round white dots** (`night.png`), not the flag's pointed stars, no flag colours or layout, no Commonwealth star |
| **Animal welfare and "the dangerous continent" cliché** | Snakes, spiders, crocodiles, dingoes are the usual shorthand | **None appear.** No fear, no bushfire, no smoke (sad and recent real events), no drought deaths, no culling, no hunting |
| **Cattle station** | A working farm with real labour and land-ownership history | A tiny station corner, **no people, no musters, no brands, no slaughter**; the cows drink and stand (`plan.png`) |
| **People** | Costume cliches (bush hat, "outback larrikin") and depicting First Nations people | **Animals only** (rule 8). Nobody wears anything |
| **Language** | Slang and caricature | Plain words in both sets; a reader from the region checks spellings (D5) |

**What we do not need a lawyer for [J]:** a red-earth plain, a gum tree, a kangaroo, a koala, a kookaburra, a windmill, a billabong, the real star pattern. **What I would ask a person about:** the Leaning Rock card, the postcard facts and the acknowledgement line.

## 3. How it differs, honestly: the nearest places

### 3.1 The three nearest existing places (and why this is not a copy)

| Nearest | What it has [E] | Why Wattle Creek is not it |
|---|---|---|
| **The Moor** (`moor`, 100 x 100 m walkable box, `moor.js:70`; heather hills, tors, a lake, rabbits, a clan camp) | open rolling ground, a rock (tors), water, prey animals the cat stalks (`savanna design` section 1 table) | The Moor is cool, purple-green and **hidden and cosy**; Wattle Creek is **hot, red, white-trunked and wide-open**, and its animals are *friends the cat joins*, not prey. The Moor's move is the perch and leap (`HIGH_TOR`); ours is a gait. The Moor's water is a lake and rivers to avoid; ours is a shallow pool that **fills while you watch** |
| **Appletree Farm** (`farm`, 62,000-triangle row; barn, cows, goats, hens, a scarecrow, `area-budgets.json`) | cows, a yard, fences, tame animals | The station corner is **one-eighth of Wattle Creek** and is a *backdrop* (windmill, trough, two cows) with **no animal jobs and no barn**. The Farm is green, tidy and made for people; Wattle Creek's animals are wild and its ground is a plain. If the owner finds the cows too close, the corner shrinks to a windmill and a trough and the cows go (a one-line cut) |
| **The Gorge** (`gorge`, 70,800-triangle row; cliffs, a river, pine highlands, `gorge.js:133` fog) | rock walls, a river, ridges | The Gorge is **vertical** (a gorge you walk along the floor of); Wattle Creek is **flat** with one bluff you walk round. No cliff-edge, no stair, no ridge. Its mood is open sky; the Gorge's is enclosed |

### 3.2 Against its designed siblings (Sunset Savanna #502, Dune Oasis #511)

Neither is built, so these are design-to-design comparisons **[E from the two pages]**, and this is where the real overlap is.

| | Sunset Savanna (`2026-12-09-sunset-savanna-design.md`) | Dune Oasis (`2026-12-09-dune-oasis-design.md`) | **Wattle Creek** |
|---|---|---|---|
| Look | golden grass to the horizon, flat-topped acacias, a rock stack (*kopje*) | pale sand, dunes, palms, a ruined gate, haze | **red earth, white-trunked gums, grey-green tussocks, a creek bed, a bluff** |
| Animals | three herd species that **ignore** the cat, a lion cub (Zuri) | a camel that is decoration, no herd | **one species (red kangaroos) plus koalas; the mob *answers* her pace; a joey lead** |
| Signature | sneak, climb the rock, lead a calf, race a gazelle (no loss), a dust storm | **a board ride** (a fork of three runs) and a **dig** | **a jump-built gait** (hop-along) and **wading**; no ride, no dig, no race |
| Story | a cub is brave; a storm hides the way home | a jar is cracked; three springs are *found* by tracks, shadow and star | **water arrives** by a front that follows her; the evening drink and the stars |
| Water at dusk | **a watering hole where herds drink at sundown** | a pool at the foot of the dune, three springs | **a billabong that fills**. **Overlap with the Savanna: honest and high** |
| Sky across a walk | a sunset, then a storm | hot noon, rose dusk, starry dawn by the walk's second | dawn, noon, dusk, night by the walk's second. **Overlap with Dune: honest and medium** (same cheap fog-and-light easing, no shared code needed) |
| Rides | none | one (the board) | **none in the plan** |
| Size / triangles | ~110 x 110 m, about 45,000 (herds) | 96 x 84 m, about 12,000 to 14,000 | 92 x 80 m, about 28,000 with life (section 10) |

**Mitigations if the owner builds more than one:** (1) alternate the **order and the packs**, so a child does not meet three dry open worlds in a row; (2) **let the Savanna's group-walker code be the mob's** if the Savanna ships first (section 5), and design the mob here to be the *small* kind (six animals, one species) so it is cheaper either way; (3) never share a skyline: ours is a red bluff and white gums, the Savanna's is a flat acacia horizon, the Dune's is a rolled dune crest.

### 3.3 Versus Venice and the other tour stops

The tour's "different weather" idea (`london-design.md` section 4) continues here **[E from the London page]**.

| Stop | Mood and weather | Ground and verb | Heart |
|---|---|---|---|
| **Venice** (stop 1, `landmarks-pack.md` section 8) | warm, bright, **narrow and watery**, lamps at dusk | **boats as ground**, a gondola ride, a tide that rises | a bell |
| **Clockbend** (the London design, stop 2) | grey, drizzle, **wide river, stone** | a red bus ride, a low-tide search | a stopped clock |
| **Wattle Creek (this)** | **hot, red, dry, open sky, dawn to stars** | **a gait** (hopping with a mob), wading | **water that arrives** |

What makes this stop its own, in three sentences: **you do not ride or look across; you *move with* a living group**; the place's heart is *water arriving*, not an object found; and the sky does the whole day, ending on stars you can name.

## 4. The World Tour: how a cat arrives

The tour's travel moment is the **Postcard Voyage balloon**, flown by a post cat, **Juniper** (`landmarks-pack.md` section 4: a balloon marker on the world map, not a gate in the town) **[E]**. Wattle Creek adds one thing: its **arrival**. It is the **longest flight of the tour**, so the balloon drifts in **in the dark**: the first thing the cat sees is the **Southern Cross low over a flat horizon**, the stars thinning as the sky pinks; the basket settles in **red dust on the creek bed's bank at first light**, Juniper hands over the postcard, and the **kookaburra's laugh** (beat 1) is the first sound after the balloon's burner goes quiet. The 3-second glimpse (`landmarks-pack.md` section 8.7) ends on **Dusty**, not the rock. Leaving: the balloon lifts from the bank **at night, under the Cross**, after the arc.

The opening rule on the map is the tour's own (the balloon marker), not a town gate. I draft `gate: "tele"` and `GATE_PLACES` as the nearest existing slot, as Clockbend does, **and the tour's real rule replaces it once Venice defines it** [not verified: no Venice PR was readable].

## 5. Layout: about 92 x 80 m, three spots and a moving heart

Picture: `plan.png` (top down), `spot.png`, `phone.png`. All numbers are **(est.)** starting values for slice 1 unless a source is named. 92 x 80 m is inside the range of the existing worlds (Dune 96 x 84, `dune-oasis-design.md` section 2; Reef 96 x 84; Snowville 80 x 72; research "70 to 90 m across", `landmarks-pack.md:11`).

- **1. The Creek Crossing (spawn), west edge, (x -38, z 4).** The balloon's landing on the bank of a **dry creek bed** (a 6 m wide pale-sand channel, sloped under 10 degrees on both sides, always walkable, running from the north-west corner down to the billabong in the south-west). A ghost gum, a drift of dry leaves, a ground sign-free wide view across the plain.
- **2. Leaning Rock, north-west, centre (-25, -28).** The tilted bluff (section 2.1), 14 m high, footprint about 22 x 14 m, a cleft you can see into, a **rock pool** (6 x 3 m, 0.3 m deep, wade-only, the seep point of beat 3) at its foot. The boulder ring and a 1.2 m low boulder to sit on (`plan.png`).
- **3. The Billabong, south-west (-22, 26).** An 18 x 10 m **pool** left in a bend of the creek, with a muddy ring that is the same height as the plain (**no dig, no drop**). **Wade only, 0.6 m deep at most**: the Docks' canal has a shallow band (`docks.js:80`, `shallow: 1.2`) and the Moor's lake edge is the pattern; there is **no swimming** here, so no new water code **[E for the precedent, not verified in this walk]**. It **fills** during beat 3 (section 7): a flat water disc that grows radially, never rises over walking ground (the review's water-level-change risk, `great-outdoors-adversarial-review.md:311`, is avoided).
- **4. The Blue Gum Grove, north-east (30, -28).** Twelve tall blue gums (large crowns), **four koalas asleep in forks** at 1.8 to 2.4 m up (always in a tree, never reachable, never touched: a head turn and an ear flick as she passes within 6 m, nothing else), leaf litter, dappled shade. The grove is where the cat *rests* (a bench-like fallen log).
- **The Station corner, south-east (30, 24).** A small tin-roofed homestead with a veranda (no door to enter), a **windmill** (our own simple four-vane shape, a slow turn, a creak), a round water tank, a **trough**, a 20 x 12 m rail yard with **two cows**, an old forty-four-gallon drum on a post as a letter box (no brand). It is a stop on the way, not a goal; it is where the mob's route first passes.
- **The red plain.** Everything else: gently rolled red earth (one vertex-coloured heightfield, as the Reef's seabed and Snowville's ground, so 0 extra meshes; `dune-oasis-design.md` section 2) with grey-green tussocks (instanced quads), 12 termite mounds (instanced), a few dry shrubs. **The mob grazes in the centre**, at (4, 6) to (14, 12).
- **Paths.** A worn track from the Crossing to the plain's centre and on to the Station corner; the dry creek bed as the second long line; a short path to the Grove; **the mob's seeded route** from the plain's centre to Leaning Rock (`plan.png`, blue dashes). No stairs, no drop anywhere: the highest ground is a 2.5 m swell.
- **Edges.** Low stone and wire fences on the south and east edges (the Market's edge-strip way, `marketplan.js`); tall dry grass on the north; the west edge is the creek bank; **far flat cards in fog**: two ridges of hills and a single far windmill. The horizon is a **warm, low, dusty haze**: a place `dayLook` (the Dune plan's fog tint, `weather.js:138-149`, **0 draws, 0 triangles**) with **no shimmer pass, no distortion** (the iPad 7 is fill-rate bound, `world-pack-ideas.md:139`).
- **The four spots worth walking to:** Leaning Rock, the Billabong, the Blue Gum Grove, and *the mob itself*. (The Station corner is on the way.)

## 6. What the cat does: hop-along (signature), wading, and the rest

### 6.1 Hop-along: the signature, built on the jump (picture: `hop.png`, `phone.png`)

**What the child does.** She runs (the walk's own run rule) while the stick is held within **about 6 m of the mob**. One press of the action (jump) button starts the **hop gait**: a rhythm of **short, low, gentle hops** (about 2.4 m each, 0.4 s in the air, a soft landing, her ears bouncing) that carries her along beside the kangaroos. The stick **steers**, the mob **matches her speed** (never faster than she is, never fleeing), and she is **never stuck**: **let go of the stick, press again, or walk out of the mob's range** and she settles to a walk in a quarter of a second. A hop is **never a score, a streak or a timer**.

**How it is built (checked).** The Moon already has the pattern: a ground pounce at a run, with the stick held and no perch to take, becomes a **bound**; the life hangs a copy of the walk's `session.traversal` with its own `update`, the player is held (`halt`, speed factor 0), the cat is carried along an arc, her height is `session.hopLift`, **she never enters a collider** (the bound ends gently there), is **clamped to the bounds**, and **a mid-air press is swallowed** (`moonboundlive.js:1-16`, `moonbound.js:3-17`) **[E]**. Hop-along is the same hook with a *different arc and a different trigger* (a hop **repeats** by itself while the mob is near, where the Moon's bound is **one big arc per pounce**) and its own switch. It is drawn with the existing jump poses (the pounce window and `session.leapArc`, `jumpclock.js:1-14`, kind "across": `cat/jumppose.js:246`, `JUMP_KIND`) **[E]**. Where the switch is off it is an inert stand-in, as the Moon's is.

**Why this is not the Moon's bound (the honest difference).** The Moon's bound is **one long, high, one-off arc in low gravity** that threads **ring gates**, a hop board and rifts. Wattle Creek's hop is a **continuous low rhythm in normal gravity that exists only beside a mob** and is for company, not scoring. A child who has played the Moon will feel a family resemblance in the code, **not** in the play. If the owner thinks the Moon's bound is "the hop already", the cheaper cut is to drop the gait and keep the mob as a follow-along (section 11, attack 1). **I rate this the weakest *and* the strongest pillar**: the only new verb, so also the only real risk.

**Numbers (est., tuned from the slice 2 film):** hop length 2.4 m; air time 0.4 s; period 0.55 s (about 4.4 m/s along the ground, **the bottom of the Moon's 4.2 to 8.6 m/s bound range**, `moonbound.js:4`, and capped there, so she can never outrun the mob); lift peak 0.5 m (the Moon uses `session.hopLift`; the camera follows 60% of it); steering at 60% of ground turning (the Moon's rule); reduced motion: the arc is simulated, not drawn, and the cat moves at the same speed **(the Moon's rule: "the arc is simulated and not drawn")**.

**Where the mob's pace comes from.** The mob is a **leader plus followers on a seeded route**, the pattern Savanna proposes ("a herd 'group walker'", `sunset-savanna-design.md` section 5) and the jobs kit already has for a single creature: `follow` mode waits for her, never teleports (`src/jobs/movers.js:1-12`: "A creature never teleports: every move is at most speed * dt"; `follow / call / wait` modes) **[E]**. The mob's pace is a **rubber band to her speed**: slower if she is behind, never faster than a hop. **If she stops, the mob stops to graze.** A pure function, tested alone.

### 6.2 Boarding, path-following, slides and swimming: what is reused, what is not

The brief asks to reuse existing kits where they fit. I checked each **[E unless marked]**:

| Kit | Used here? | Why |
|---|---|---|
| **The Fairground's boarding** (`src/world/fairrides.js`; the action button next to a ride, a seat, hop on and off, `rideleap.js`) | **Not used.** | The only candidate ride is *on a kangaroo*, which treats a wild animal as a mount: **never**. A ride on the station's ute or a cart (`pathride.js` `SPECS.cart`, `stops` field) would work as a **stretch slice** (section 13) but adds a ride to a world whose point is *not* a ride |
| **The Viking boat's path-following / `pathride.js`** (pure path sim, `stops`, `hopOffSpot`) | **Used as a pattern only**, for the **mob's route and its stops**, not for the cat | The cat is in free gait, steered by the stick; the mob follows a polyline with `stops` where it grazes. The seated-ride sim itself is unused. A route polyline with stop points reads the same way (`pathride.js:3-8`) |
| **Slides** | **Not used** | Dune Oasis's slide is the board; a red-rock slide would be a fifth sled (attack 1 of the Dune page). If the owner wants a slide, a **rock-pool shelf** (a smooth 4 m slope into the pool) is the cheap way, but it is not planned |
| **Swimming / wading** (`water.js`; the Docks' shallow band; the `wade` step kind, `recipe.js:8`, used by `moor-apprentice` at a 0.55 m shallow: `moor.js:74-75`) | **Used (wade only)** at the Billabong and the rock pool | A paw-deep step; no swimming. It carries the dusk beat (the cat paddles beside Dusty) and one job (section 8) |
| **The jump and perch climb** (`leap.js`, the climb arc) | **Used**: the hop is built on the jump's own poses | Section 6.1 |

### 6.3 The rest of the verbs

- **Rest** (the grove's fallen log, the rock's low boulder, the veranda step): rests exist (Park benches, Greenhouse rests) **[E, as London's page lists]**. Koalas, the kookaburra and the cows are **scenery with head turns**, never hunted, never touched.
- **The kookaburra's laugh** (beat 1, and a different shorter laugh at dusk): our **own synthesised phrase** from the existing audio helpers (no new files), played through the calm gate so it never stacks (`crystalecho.js`: `calm.allow('song')` at `level: 0.2`, **[E]**). **Not verified:** how convincing a synth laugh is; slice 2 films it and a recording is **not** used (copyright and the tune).
- **Heat haze** is the fog tint only (section 5); no shimmer.
- **Gamepad and phone:** the walk's one action button is the pad's A; no new button, no new menu (the Dune page's rule). On a phone the hop is **one thumb stick and the existing jump button** (`phone.png`).

## 7. The arc: "The Creek Runs" (4 beats, one a day, told in a walk or a story record: section 12)

**Hook.** The creek has been dry for a long time. The mob and Dusty gather at the billabong, which is down to mud. **Far away it has rained**, and the water is *coming*, but only the cat's ears can hear it first. The story is **not a lost thing, not a stolen bell, not a fallen key**: the review's repeated shape is avoided (`great-outdoors-adversarial-review.md:266-267, 324`; Clockbend and Venice are bell and key stories). It is "help a friend get to something good", with the cat's own *company* as the help.

Each beat is **child-sized: one verb, a clear place, no waiting**. Cues follow the cue-language page for a story, which gets the most help (`cue-language-design.md`): Twinkle on things to take (none here), **Call rings** from the caller, a **camera beat** on every step, **Pillar** after 20 s or on a meow, a paw trail on request, **a line from a character on a second ask**, a **Map pin** while a step is open. The celebration is **white and many-coloured, never gold four-point stars**.

| # | Beat | The child's step | Cue (cue language) | What it teaches / feels |
|---|---|---|---|---|
| 1 | **The Laugh** | The balloon lands at first light (the tour's moment). A kookaburra laughs from a ghost gum; the camera drifts from the Cross to the bird, then to **Dusty** at the creek bank, ears up, looking north-west. The cat walks to her (a `listen` then `reach`) | Camera beat on the bird, then Dusty; **Call rings** from Dusty; the first **Map pin** on her; Pillar only after 20 s | A big place waking up; the first friend; the sound is the guide |
| 2 | **Hop with the Mob** | The mob moves off up the creek bed toward Leaning Rock; Dusty hops after. The cat **runs beside them and presses jump**: the hop gait begins (a one-time paw hint, never a toast) and she hops to the rock with the mob (`follow`: the mover **waits for her** if she stops) | **Camera beat** on the mob as it starts; **Pillar** on the rock after 20 s or on a meow; the paw hint once; the Map pin on the rock | Belonging: *moving with* them (the signature); a first thrill, no fail |
| 3 | **The Water First Shows** | In the cleft's shade everyone stops; a **gurgle** from the rock's foot. The rock pool begins to *fill*: a thin silver thread runs out and **down the dry creek bed toward the billabong, always about 3 m ahead of the cat** (a `follow` of the water front: `frontAt(k)` is a pure function of the walk's second and her distance, so it **waits for her** and cannot be lost). The mob hops after, drinking at the pool | **Call rings** from the pool (the sound); Pillar on the seep after 20 s; the thread itself is the world's guide, not a cue mark | A creek that *wakes up*; the cat as the one who noticed; the postcard fact's whole moment |
| 4 | **The Evening Drink** | The thread reaches the Billabong and it **fills** (the disc grows over about 8 s). The mob and Dusty step in; the cat **wades** beside Dusty (`wade`). The sky has eased to dusk; at night **the Southern Cross** comes out (`night.png`); the koalas wake and shuffle; the kookaburra gives a short evening laugh; the balloon waits on the bank. Postcard and stamp | **Pillar** on the billabong (reach), Map pin; **Celebration** (white and many colours); the stars are round white dots | Joy; a shared ending; why the creek bed was dry |

**Tone [J].** Gentle, no enemy, no danger (`world-pack-ideas.md:52-57`: nothing scary, nothing a child must tick off). The only "peril" is that it is dry, and the cat fixes nothing but *arrives in company*. **No fail, no timer.** A walk that is entered "at dusk" or at night can skip to beat 4's sky, so a child who plays at 8 pm is not stuck in morning (the Dune page's rule, `dune-oasis-design.md` section 4).

**Not repeated from existing arcs [E]:** the Roofs *Magpie's Stash*, Venice's bell, Clockbend's key, Snowville's lanterns, the Wall's beacons, Dune's three springs. The nearest existing verb is `follow` (several places use it), and the part that is new is *what is followed* (the water, the mob) and *how* (a hop gait).

## 8. Place jobs: three, in the existing step kinds

`STEP_KINDS` are `listen, reach, sneak, follow, lead, carry, search, repeat, hunt, wade` (`src/jobs/recipe.js:8`) **[E]**, so **no new job kind**. The review's repetition lens (`great-outdoors-adversarial-review.md:32-57`) is applied: **three jobs, three verbs**, and none a "carry X", a "light the lights", a "lead the little one home" (the most-repeated shape in the game: six places, `:48`) or a "sneak past a watcher" (`pines-owl`). The recipes live in `src/jobs/places/wattle.js`, loaded by `PLACE_LOADERS` (`src/jobs/places/registry.js`) and listed in `JOB_PLACES` (`src/jobs/jobflag.js:17`).

| # | Job (kid words) | Steps (existing kinds) | Replay | Needs two |
|---|---|---|---|---|
| **A1** | **"Keep Up with the Mob"** | three `follow` legs along the mob's route (the plain to Leaning Rock, to the Grove, to the Billabong); she may hop or walk (walking takes longer: the mob waits) | the mob's route legs rotate by walk (a seeded start); **the real replay is the *gait itself*, which is fun** (the review: "a different X by day is not variety", `:54`) | **calm** (both cats sit on the Billabong's bank to let the mob cross; a calm moment, never a barrier, `needstwo.js`, behind `?needstwo=1`, 90 s give-up, solo walks never see one **[E, the Wall's page `great-wall-design.md:62`]**) |
| **A2** | **"Who Laughs?"** | `listen` to a laugh from one of three ghost gums (a Call ring shows on the right tree only after a meow), then `reach` the tree | which gum varies by walk; a **quieter laugh farther away** on a second visit | no |
| **A3** | **"Paws in the Shallows"** | `wade` into the rock pool or the billabong's edge to **two shining stones** placed in the shallows (Twinkle on what can be taken), then `reach` the log to sit and dry | two stones, different pairs by walk | no |

A3 is the weakest: it is a wade-and-find, close to `moor-apprentice` and London's low-tide search; **cut first** if the owner wants two jobs. A2's `listen` is the same shape as `gorge-glitter` and `fair-tune` (`:47`): I keep it because the kookaburra is the place's sound, and flag it. Only **A1** is new in *feeling*.

## 9. The lead and the cast

- **Dusty** (own invention; an English word, **no Aboriginal language** used for a name): a young red kangaroo with **big feet, big ears and a small pale scarf of dust on her chest** (`lead.png`). She hops, flops, gets her ears up at a sound; she does **not** talk, give orders or solve anything. She is **not a clan name and uses no series word**; the lint tests run per word set (`src/clanwords.js`, `src/offclanwords.js`, as the Wall's page says, `great-wall-design.md:89`). Her mother is **never named**, never ridden, never chased.
- **The mob** (six red kangaroos including Dusty's mother and one more joey), **two to four koalas** asleep, **one kookaburra** (a second on the lite rung only if cheap), **two station cows** (Appletree Farm's cow rig if it can be imported lazily: `farmmodels.js:106,129`, `COW_LOOKS`/`buildCow` **[E from the Savanna page]**, **not verified** for this world).
- **Everything else is scenery:** no dingo, snake, spider, crocodile or emu. (An emu is a harmless, famous bird and a good candidate for a **stretch slice**, but the national coat of arms pairs it with the kangaroo; the owner decides, D7.)
- **No people anywhere.** The homestead is empty by design: a place a family *left a light on in*, not a place with a farmer in it.

## 10. Budget: triangles and meshes against the per-area rows in `test/budget.test.js`

**The rules.** The game is draw-call bound, not triangle bound (`VISUAL-PASS.md` section 0: "580 draw calls, 11,210 triangles ... draw-call bound and nowhere near triangle bound"); "every new mesh is expensive; detail is paid for in merges and instances". A new area needs **its own row** in `test/fixtures/area-budgets.json`, built by `test/budget.test.js` (which builds each area, `:6-40`); slice 1 **measures and records** it; the file's own rule is "never raise an existing one" (`area-budgets.json` about line, recorded with `node scripts/recordbudgets.mjs`). Reference rows **[E]**: Park 210 / 170 / 40,000; Moor 450 / 380 / 70,000; Farm 280 / 210 / 62,000; and the merged staged worlds Snowville 6 / 3 / 47,400, Jungle 9 / 4 / 55,900, Treehouse 6 / 2 / 63,500, Moon 28 / 9 / 41,200, Reef 25 / 2 / 46,200. Siblings: Savanna about 45,000; Dune 12,000 to 14,000 (target under 20,000).

**My estimate of the built triangles (est., thousands):**

| Part | Triangles |
|---|---|
| Ground (one vertex-coloured heightfield: plain, creek bed, billabong bed, rock-pool bed) | 3.2 |
| Leaning Rock (one merged craggy bucket) and the boulder ring | 3.1 |
| 24 ghost gums along the creek (about 120 each, merged) | 2.9 |
| Blue gum grove: 12 trees (about 160 each) and the fallen log | 2.1 |
| 40 tussocks (instanced quads) and 12 termite mounds (instanced) | 1.4 |
| Station corner: homestead (1.2), windmill (0.9), tank and trough (0.4), rail yard (1.2), drum letter box (0.1) | 3.8 |
| Far flat cards (two ridges, a far windmill) | 0.6 |
| Billabong disc, rock pool disc, the water thread (flat quads) | 0.3 |
| **Built total (no animals)** | **about 17.4** |
| With the +12% ruling the budget file uses | **about 19.5 (so a row of 20,000)** |

**Life is counted outside the build count**, as the Lighthouse's life is (`area-budgets.json`, lighthouse note: "the life ... is counted in test/lighthousebeam.test.js, never in this build count"): the mob (6 kangaroos at about 650 and 2 joeys at about 300 = 4.5), 4 koalas (about 350 each, 1.4), the kookaburra (0.2), 2 cows (about 700 each, 1.4), Dusty (counted in the mob) = **about 7.5 thousand (est.)**, in about 12 meshes (a merged mesh per animal; `farmmodels.js` is the pattern). Whole place **about 25,000**, far under Savanna and Snowville.

**The proposed row (est.).** `{ "name": "wattle", "meshes": 40, "casters": 12, "triangles": 20000 }`, *measured and re-set by slice 1*, never raised afterwards. **Why so few meshes:** the staged worlds' trick of one merged bucket per material (Snowville 6 / 3, Jungle 9 / 4). **What stays out on purpose:** no transparent layers beyond the water discs (the iPad 7 is graphics-bound, `world-pack-ideas.md:139`; the weakest target, a 48.5 ms median on lite, `quality.js:169,267`); **no shimmer pass**; **one PointLight at most** (none needed); the night sky is **one `Points` draw** of about 60 stars (the Dune page's "one star `Points`") and is dropped on the bare rung (`render/baregate.js`, the Savanna's note). **Kangaroos by distance:** the mob is **six near-rig animals at most** (no mid or far herd LOD, unlike the Savanna's 60), so no new `Points` herd.

## 11. Start-up cost, the manifest row and the editions line

**Start-up cost: under 0.5 kB.** Recorded start-up is **625.93 kB** with 0.5 slack (`test/fixtures/startup-kb.json`), ceiling 720 kB, **never raised**. A world is a lazy chunk: one `loaders` line in `src/world/areas.js` plus its `AREA_ENTRY_MODULES` line; map and catalogue rows add a few hundred bytes **if** they are in start-up code (the Viking boat's whole change grew start-up 0.1 kB, `viking-boat-design.md` "Cost, measured"). Slice 1 measures with `npm run build && npm run headroom` **[E for the figures, est. for this world]**. The gait's shared hook is the Moon's pattern: **a hung copy of `session.traversal` inside the world's own life** (`moonboundlive.js:1-16`), so **no shared start-up file changes**. **Not verified:** whether this world's walk passes traversal data as null as the Moon's does; slice 2 checks, and if a shared edit is needed it is one line.

**The lazy download (est.):** world and ground 5 kB gz, mob and routes 3, hop gait 2, koalas, kookaburra and cows 3, water front and billabong fill 2, night sky 1, jobs 3, story 3, words 2: **about 24 kB gz**, far under `AREA_GZIP_CEILING_KB` 110 (`scripts/buildjson.mjs:54`) **[E for the ceiling, est. for the chunk]**. **Start as one chunk, stage only if a measurement says so** (a `STAGED_AREAS` row at `:118` is the way if the landing's stage nears its 65 kB ceiling; Clockbend's and the Wall's pages make the same call).

**The manifest row** (`features/worlds.json`, rows sorted by `id`, keys in the file's order, one blank line between rows, `docs/new-world.md`). **Drafted here; not added by this PR** (the manifest test fails on a half-added world, and the brief says nothing is added to `features/`):

```json
    {
      "budget": "area",
      "flag": "wattle",
      "gate": "tele",
      "id": "wattle",
      "jobs": "src/jobs/places/wattle.js",
      "map": {
        "node": "wattle",
        "table": "GATE_PLACES"
      },
      "modules": [
        "src/world/wattle.js"
      ],
      "nameKey": "CATALOG.areas.wattle.name",
      "region": "other",
      "storyPlace": true,
      "storyRecord": "wattle",
      "walksKey": "wattle"
    },
```

`budget: "area"` (the ordinary ceiling, about 24 kB gz is far under 110) unless slice 1 measures a need to stage. `region: "other"` ("Other worlds", `src/regions.js:14-19`): **not** "wild", because "Wild lands" is the clan lands' region that swaps its name with the word set (`regions.js:16-19`), and this place has no clan; no new region. `gate`/`flag`: a tour stop opens by the tour's own rule (section 4).

**The editions line** (`features/editions.json`, drafted to the shape of its neighbours, `place-snowville` at `:18`; **not added by this PR**):

```json
{"id":"place-wattle","kind":"place","desc":"Wattle Creek: a red-earth bush place with a billabong, a kangaroo mob you hop with, koalas, a kookaburra and the Southern Cross (a World Tour stop)","area":"wattle","switches":["?wattle"],"default":"off; ?wattle=1 turns it on","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not started (the hop gait and the mob would need porting)"}
```

**Other hand tables** (`docs/new-world.md`): `AREA_LOADERS`/`AREA_ENTRY_MODULES`, `CATALOG.areas.wattle` (name, price, gate, flag), `defaultState().walks.wattle`, `STORY_PLACE_IDS` and `PLACE_STORIES`, `REGIONS`, `LAYOUT` and the map list (`src/worldmap.js:76-82`, `GATE_PLACES`, `GATE_LAND` colour: a **dusty red** such as `#d9a77e`), `ICON`, `PLACE_WORDS` (both word sets), `JOB_PLACES`, `PLACE_LOADERS`, and `public/places/wattle.jpg` + `thumb/wattle.webp` (`scripts/bake-places.mjs`). Slice 1 adds each as the manifest test names it, **generated by `scripts/newworld.mjs` once Hollow's PR merges** (`ls scripts | grep newworld` finds none on `main` today; until then the hand steps of `docs/new-world.md`).

## 12. Save: only what the owner approved in principle, and what is not

**Approved in principle (the owner, 2026-12-09): new-world area ids, story records and their save keys.** So, for the real world (not a flagged slice):

| Key | Where | Why |
|---|---|---|
| `walks.wattle` | `defaultState().walks` (`src/progsanitize.js`) | without it the walk count "becomes `NaN` for good" (`new-world.md`) |
| the area id `wattle` | `CATALOG.areas` (`src/progcatalogue.js`) | the sanitiser keeps only catalogued ids |
| story record `wattle` | `STORY_PLACE_IDS` (`src/placestory/save.js`) | the arc's saved step; the album's **stamp is derived** from it, no extra field (`great-outdoors-adversarial-review.md:296`) |

Each is a `SAVE_FORMAT` bump if it grows the save (`docs/save-format.md`; **today `SAVE_FORMAT` is 10**, `src/saveformat.js:10`, and the log's bump 10 added a story record `snowville` plus a keepsake id), with the new `save-keys.json` entry being the previous one **plus the new key byte for byte**, per `CLAUDE.md`'s approved-in-principle rule. The number will have moved by the time slice 3 lands; the builder reads the then-current one.

**Not covered; each is "save change: the owner's yes":**

1. **Place jobs writing the save.** The job part of the save holds "which job each place did last" and counts (`src/jobs/jobsave.js:1`); listing `wattle` in `JOB_PLACES` may record a new job id. **[Not verified]** whether that is only a new place id (covered) or a new field; London's page flags the same (`london-design.md` section 12 item 1). Slice 3 checks.
2. **Winter Lights third** `winter2026.wattle` (an existing map, a new key) for the "all areas" rule (`light-the-lights-design.md:123-127`).
3. **A keepsake or found outfit** (Dusty's scarf as a collar, a bush hat, a gum-leaf charm): new catalogue ids are a `SAVE_FORMAT` bump too (`save-format.md` log, bump 8 and 10). **None is in slices 1-3.**
4. **Paws for the hop** or any hop streak or "mob friend" counter: a lifetime feat tally is a saved field (the Viking boat page's `AWARDS` feat tally, flagged by London's D6). **None is planned; hop is never rewarded.**
5. **"Dusty remembers you"** (a per-cat fact): not planned.

**Slice 1 is save-free** (a flagged place, `countArea: false` as the Garden, `progrecords.js:40-41`, with a `KNOWN_GAPS` entry for each table it rightly has no line in, with a reason: `worldmanifest.test.js:58-67`; the Wall's and Clockbend's precedent). The frozen flat-trace fixtures (`test/fixtures/flat-trace.*.json`) **stay byte-identical** because the place and its gait are reachable only by their flag, and the hop never touches flat-ground physics (like the Moon's bound).

## 13. Slice plan for lane L8 d): layout, then life, then story (each one job, one pull request, behind `?wattle=1`)

Weights (`lanes.md` defines none; the sibling pages' scale: 1 about a day, 2 two days, 3 three to four, 4 a week). **Total 12, about 26 builder-days (est.) with the review slack.** Built from the world generator once `scripts/newworld.mjs` lands; until then by `docs/new-world.md`.

| Slice | One job: what | Weight | Done when | Pictures |
|---|---|---|---|---|
| **1. Layout** | The generator's skeleton (`newworld.mjs` or the hand steps); the ground (heightfield, creek bed, billabong bed), the creek, Leaning Rock (with its continuous collider), the rock pool and billabong discs (**static, empty**), the ghost gums and the Blue Gum Grove (trees only, no koalas), the Station corner (homestead, windmill, trough, yard, no cows), tussocks and mounds, edges and far cards, the `dayLook` haze; the flag, loader, entry module, `KNOWN_GAPS`, editions line and the **budget row** (measured); the **never-stuck flood** (`test/helpers/flood.js`) and the rock's no-jump-on test. **No save.** | 4 | the owner can walk the whole place by address; flood green; budget measured; start-up growth under 0.5 kB | place from above, the billabong at dawn, Leaning Rock vs the dome outline, phone view at 390 x 844 (the pictures this page mocks, real) |
| **2. Life** | **The hop gait first, on a bare plain with a grey placeholder mob, as its own gate** ("does it feel good?": a film, an owner look, a phone check; the sled and Moon's checks are the model); then the **mob** (six kangaroos, a joey, the seeded route, the rubber band), **koalas, the kookaburra and the cows**, the **water front and the billabong fill** as pure functions, the evening sky easing, the night `Points`, sounds (the laugh, the creak), reduced motion and the lite rung; the **gait sweep test** (never in a collider, never stuck, always settles) and a pure `frontAt(k)` test | 5 | the gait feels good on keyboard, pad and phone; the mob keeps her pace; **the owner's yes on the gait's film before the rest** | the hop film and sheets, the mob, the fill, the night sky |
| **3. Story** | **Dusty**, the four-beat arc, the three jobs (`wattle.js` recipes, `JOB_PLACES`, `PLACE_LOADERS`), the cue marks per the cue page, both word sets, the postcard fact (sourced) and the album stamp, the walk-scoped state, one iPhone run. **Stop at the owner's yes** for the saved parts (section 12) | 3 | a child finishes the story in one walk; save keys only as approved | the lead, the water running, the Cross over the drink |

Stretch (not scheduled): a **ridden station ute** (`SPECS.cart` with `stops`, weight 2), an **emu**, a **keepsake** (a save change), a **mid/far herd** if the Savanna ships the LOD code.

## 14. Tests (a plan; none written here)

New area, so new files are right (`CLAUDE.md`: the row-in-the-contract rule is for beauty passes): `test/wattle.test.js`, `test/wattlehop.test.js`, `test/wattlewater.test.js`. Pure Node, no browser.

1. **The never-stuck flood** (`test/helpers/flood.js`): from the spawn, flood the plain, creek bed, rock foot, grove, station corner and billabong bank using the area's own colliders; **every free point reachable**, every goal spot free, **no cell in the bluff reachable**.
2. **Seeded random-walk bot** (200 seeds, 300 simulated seconds): always on free ground inside bounds, can always reach the next step.
3. **Hop gait sweep** (the sled's sweep, `snowvilleskis.test.js:226`, and `test/moonbound.test.js`): hold left, right, back, release, random; she **never enters a collider**, is **clamped to bounds**, **always settles to a walk within 0.25 s of a release**, never exceeds the mob's pace, and a mid-air press changes nothing.
4. **The mob**: a pure rubber-band test (speed never above hers; stops when she stops; `follow` never teleports: every move is at most speed x dt), the route stays outside the pools' deep area and every collider, and the same seed gives the same route (so no pictures change a position).
5. **Pure water front:** `frontAt(k, catDist)` finite for NaN, negative, huge `k`; monotone; waits for her; the fill disc radius is monotone; reduced motion gives the end state.
6. **Respect tests** (the review's suggestion, `great-outdoors-adversarial-review.md` section 15): no mesh named `leaningrock` carries a **jump-on** collider above 1.4 m; **no texture, material or word list** contains a name list entry: a real rock name, an airline or brand name, a flag, a coat of arms, a song title, a character name; both word sets are checked.
7. **Gates** (`CLAUDE.md`): manifest `KNOWN_GAPS` with reasons, editions line, budget row, both word sets, `htmlsink` scan, `typecheck`, `filesize`, `fnlength`, and `flat-trace` byte-identical.
8. **Pictures** at 960 x 540 and 390 x 844 (`scripts/record-page.mjs`) before slice 2 merges. **Not covered by any test:** whether the hop feels like company, whether the stars read as the Cross, how the billabong *looks* filling.

## 15. Attacks on my own design, with answers

1. **"The hop is the Moon's bound with a new coat."** The strongest attack. *Answer:* it reuses the **seam** (`moonboundlive.js`), not the **play**: the Moon's is one big low-gravity arc through rings; this is a **repeating low rhythm beside a mob**, with no rings, no board and no score, and capped at the Moon's slowest bound speed (so she cannot outrun the mob). *If the owner disagrees,* the cheaper cut is to **drop the gait** and keep the mob as a `follow` (A1 stays, the arc stays); the world loses its one new verb and the verdict drops to **do not build** (a red plain with koalas is the Savanna).
2. **"It is the Savanna and the Dune with red paint."** *Answer:* section 3.2 is honest: the overlap is the **dry, open, dusk-drink** frame. The differences are verbs (a gait, wading, no ride, no dig, no race), the animals (a mob that answers her, not herds that ignore her), the water (it *arrives*), and the sky's end (stars you can name). **Rate: medium-high overlap in feeling for the first minute, low after the first hop.** If the owner builds only two, section 0's advice stands.
3. **"A kangaroo you hop beside is a mount in disguise, or a toy."** *Answer:* nothing is ridden, chased, caught, scared or fed; the mob **flows around the cat** and keeps her pace; a stopped cat makes the mob stop and graze. A **test** forbids a seat, a boarding prompt or a flee state on any wildlife (section 14).
4. **"A sacred rock is the world's postcard."** *Answer:* it is **not** the postcard: the postcard is *the creek that fills*. The rock is a small, non-climbable, non-named, non-copied bluff in a corner (section 2.1), and the world survives its removal.
5. **"A synthesised kookaburra laugh will sound silly, and a real recording is a rights problem."** *Answer:* honest. We use a **short, stylised phrase** from our own audio helpers and **never the song**; if the owner dislikes it, the laugh becomes a **visual** call ring plus a head turn; no recording is licensed in this plan. **Not verified until slice 2's film.**
6. **"No people means no Aboriginal presence: is that erasure?"** *Answer:* it is a real question and it is the owner's: the alternatives (drawing First Nations people, or telling a story that is not ours to tell) are the riskier ones. The mitigation is an **acknowledgement line on the first card, written or reviewed by an Aboriginal or Torres Strait Islander reader** (D6); I do not draft the wording and it is **privacy/legal-adjacent wording, so not touched here**.
7. **"A cattle station is a working farm with a hard history."** *Answer:* it is a **corner**, no people, no brand, no muster, and it is the first thing cut (D3).
8. **"Is the dry-creek-fills fact right?"** *Answer:* I recall that creeks in dry country can run after rain falling far upstream (**verify**, with a source and a child-readable wording). The postcard is not printed until it is checked.
9. **"The kids' bar is high; is four beats on a flat plain enough?"** *Answer:* the place has three spots, a mob that moves, a sky that changes and the signature gait; stories run one beat a day like the others (`landmarks-pack.md` section 4). **Honest:** replay is low (as with every walk-scoped story; the Dune page's attack 3), and the gait is the replay, so **the slice 2 gate matters most**.
10. **"Co-walk."** Two cats can both hop with the mob (a second cat is a partner with its own `partnerJump` clock, `jumpclock.js`); the water front is a pure function of the walk's clock so a late cat sees the right state; the saved story step follows the Docks and Market stories' per-cat rule (`slot[0]`). **Not verified:** whether a partner's hop is shown (a look-only detail).
11. **"Privacy and security."** No player text, no network, no HTML interpolation, no storage beyond the approved keys; nothing touches Supabase.
12. **"Did you verify the claims?"** I read the sibling pages, `landmarks-pack.md`, `new-world.md`, `cue-language-design.md`, `area-budgets.json`, the `moonbound*.js` headers, `pathride.js` header, `jumpclock.js`, `movers.js` header, `regions.js`, `worldmap.js`, `buildjson.mjs` lines and `save-format.md`. **Not verified:** that `moonboundlive.js`'s seam works for a repeating gait without a shared edit; the cost of the real mob and the real chunk; `session.traversal` nullity in this world; whether the farm cow rig imports lazily; every real-world fact and name (all from recollection, sections 1, 2); and the lawyer's and the cultural reader's reads.

## 16. Decisions for the owner

- **D1.** Build Wattle Creek as a **World Tour stop** after Venice's first slice passes its gate (default), or skip (the verdict is "build with changes"; skipping costs nothing).
- **D2.** The **gate**: slice 2 begins with the hop gait alone, and **the rest waits for his yes on its film** (default), or build the world without the gait.
- **D3.** The **Station corner**: a corner with two cows (default), or a windmill and trough only.
- **D4.** **Slice 1 is flagged and save-free** (default) or goes straight to a catalogue row (`walks.wattle`, area id, story record: approved in principle).
- **D5.** Whether a **regional reader** checks spellings and facts (cheap, parallel, not blocking slice 1).
- **D6.** A **cultural adviser** (an Aboriginal or Torres Strait Islander reader) for Leaning Rock's card and an acknowledgement line **before slice 3 ships**; the wording itself is the owner's.
- **D7.** An **emu** as a stretch (default no, because of the coat of arms pairing).
- **D8.** If three dry open worlds are too many, which two: my advice is Wattle Creek and Sunset Savanna (section 0).

## 17. Pictures

`tools/verify/australia-mockups/` (not in git; `tools/verify/**/*.png` is gitignored at `.gitignore:76`). The page is `tools/verify/verify-australia-mockups.html` (force-added), read headless with `scripts/record-page.mjs` (`--shots plan,spot,lead,hop,rock,night --size 960x540`, and `--shots phone --size 390x844`). **They are flat shapes, not the game's renderer or art.**

| Picture | What to judge |
|---|---|
| `plan.png` | Are the three spots plus the moving mob a place worth walking? Is 92 x 80 m the right size? Is the Station corner small enough? |
| `spot.png` | Does the Billabong at dawn read as a place: white gums, the bluff, the mob at the water, the kookaburra's call rings? Is red earth an accent or too much? |
| `lead.png` | Is Dusty a joey a child would pick, plain enough to be ours (no Skippy, no logo pose)? |
| `hop.png` | Is *joining* the mob's gait the moment you would want to play for? Four frames: mob lands, cat in the air beside, land together, joey keeps up |
| `rock.png` | **Is Leaning Rock clearly not the famous dome?** Do the respect rules on the right go far enough? |
| `night.png` | Do the round white dots read as the Southern Cross over the filled billabong and the drinking mob? |
| `phone.png` | At 390 x 844: do the cat, two kangaroos, the Hop button and a toast under a sixth of the height read? |
