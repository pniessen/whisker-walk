# Clockbend: a London-inspired river-and-parks world, design and honest verdict (design only, 2026-12-09)

Lane E7 (future world planning), job `world-plan-london`. Docs only: nothing in `src/`, `test/` or `features/` changes. The owner asked on 2026-12-09 to consider London. Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck. Tags: **[E]** read in code or a doc this session (file named), **[J]** my judgment, **(est.)** an estimate with no measurement behind it. Pictures: `tools/verify/london-mockups/{plan,spot,lead,ride,lowtide,phone}.png` (not in git; the page is `tools/verify/verify-london-mockups.html`). They are **flat primitive shapes**, composition and mood only, not the game's renderer or final art. Format as `2026-12-09-great-wall-design.md` and `2026-11-28-viking-boat-design.md`.

**Names.** The in-game place is **Clockbend** (id `clockbend`), never "London": Venice's rule is that the real name lives on the postcard line only (`great-outdoors-adversarial-review.md:315`, section 15 (a)). Lead and cast names here are mine, invented, and grepped free in `src`, `docs`, `features` on 2026-12-09 (`Tuppence`, `clockbend`: no hit; `raven`, `swan`, `pelican`: only a cat-code word list in `src/catcodes.js:126`). Every fact about the real city is **from my general knowledge and flagged "check against a reliable source"** before it goes on any card (landmarks pack `:5-7`).

## 0. Should we build it? Verdict: **build with changes**

**Build it, as the second stop of the World Tour, but only after Venice's first slice has passed its gate, and with three changes to the pitch.** Reasons, in one read:

1. **It is cheap where Venice is risky.** Venice's one new technique is moving ground (`landmarks-pack.md` section 8.6, `great-outdoors-adversarial-review.md:285`). Clockbend has **no moving ground you walk on**: the bus and the riverboat are seated rides on the proven path-ride sim, the river is railed, the tide is a visual (colliders never move). About 40 to 45 triangle-thousand (est.) and 28 builder-days (est.), against Venice's 40 to 45.
2. **What only London gives a cat is real, and mostly new to the game:** a *wide* tidal river you look across (a clock tower on the far bank as the horizon), a **foreshore that opens at low tide** (mudlarking: finds in the pebbles), **swans and ravens** (no swan or raven exists in `src`, [E] grep), and a **red bus you sit on top of and ride**. None of the four exists today.
3. **It is honest about what is not new.** Rain and puddles are *not* London's contribution: the game already rolls rain per walk (30%, `src/weather.js:36-40`), with puddles (`rainPuddleSpots`, `:49`) and, at the Market, wet cobbles, ripples, drumming awnings and a rainbow (`src/world/marketweather.js:1-6`). Chimney pots are decoration only (Rooftops owns roofs). A market is the Market Square's. I use those as *flavour*, not as selling points.

**The three changes to the pitch.** (a) Drop the Tower-with-ravens as a *tower*: it is a round **keep on a lawn** (a place with a sad history is not a playground; section 2), the ravens are the point. (b) Rain is a **weight** (the place rolls drizzle more often), not a system. (c) The Underground, named buses and brands are **not drawn at all** (section 2).

**Do not build it first.** Order: Venice V1+V2 (owner's flagship, `landmarks-pack.md` section 8.8) proves the Postcard Voyage frame; Clockbend then reuses its balloon arrival, album page and tour plumbing. If Venice's gate fails, Clockbend still stands alone as a flagged, save-free-until-approved place (section 13, slice 1).

## 1. The place card (what the research would have written)

| Field | Clockbend |
|---|---|
| **Place** | A London-inspired river-and-parks town (about 88 x 76 m), a made-up place with its own name |
| **Lead** | **Tuppence**, a ginger bus-stop cat (own invention); animals-only cast (landmarks pack section 5, rule 8), plus swans, ducks, ravens, one pelican (optional, see section 9) |
| **Signature move / ride** | **The red bus**: board at the Landing's stop, sit on the top-deck front seat, ride an out-and-back Embankment route that halts at two stops; plus **low tide**, the foreshore that opens once a walk |
| **Postcard fact (verify all)** | The river rises and falls with the tide *in the middle of a city*; at low tide a stony beach, the foreshore, appears, and people have long searched it for things the river kept (old pottery, buttons, coins). Second fact: a raven keep, with the saying that the ravens must stay (**check the saying, its source and its age: I recall it may be a later story**) |
| **Effort** | M, about 28 builder-days (est.), slices in section 13 |
| **IP risk** | Medium, all avoidable by drawing none of the named things (section 2) |
| **Distinct** (research scale 1-5) | 4: no wide river, no foreshore, no street vehicle ride, no swan or raven; one clear overlap (park pond and ducks) |

## 2. IP, trademark and respect: an honest check

Not legal advice; recollection; a lawyer decides (landmarks pack `:5-7`). The rule: **draw our own simple shapes and name nothing real in the game.**

| Thing | The worry (as I recall it) | What we do |
|---|---|---|
| **Underground roundel, tube map style, "Mind the gap" lettering** | The roundel is a registered mark and the map's diagram style is a well-known protected look, both claimed by the city's transport authority | **Draw none.** No circle-and-bar sign, no coloured-line diagram, no station names, no "underground" at all. Clockbend's own map circle and signposts use the game's own style |
| **The red double-decker, its route numbers, livery text, "London Bus" wording** | The transport authority claims marks on its liveries and, I believe, on one classic bus's shape (**check; I am not sure**) | A **plain rounded red two-decker of our own proportions** (`ride.png`, `lead.png`), no route number, no operator lettering, no roundel, no stripe pattern. If the lawyer dislikes even the shape: a green-and-cream one, nothing else changes |
| **The red phone box** | A classic kiosk is a named design by a known architect; its copyright status and the crown emblem on it are uncertain to me (**check**) | Our own box: **flat roof, 6 plain panes, no crown, no lettering**. A cat can sit in it (a *rest*), which is the point |
| **Royal symbols, crowns, guards, a flag drawn as decoration** | Royal cyphers and the crown are protected emblems; guards invite caricature | **None.** No palace, no guard, no flag, no cipher. "Royal park" is a mood (a bandstand, deck chairs), not a sign |
| **The clock tower and its bell's name** | A famous building; UK law, as I recall, lets buildings be drawn freely (**check**), but its exact outline is the thing | **Our own simple tower**: a square cream stone shaft, four round faces, a plain pyramid roof, **no spire detail, no gothic parliament-style neighbour**, never called by the real name. It is seen across the river, as a horizon |
| **The tower-with-ravens (a castle that was a prison and a place of executions)** | History is dark; a children's game must not treat it as a toy | A **round keep on a lawn with a low wall, no dungeon, no scaffold, no crown jewels, no guards, no story of prisoners**. Ravens on the lawn are the whole content |
| **Bridges** | The famous twin-tower bridge is a registered look in places, as I recall (**check**) | A **plain iron footbridge** (the one we need), and far *flat cards* of a stone-arch bridge in the fog |
| **Brands** | Shops, newspapers, football clubs, tea brands, "black cab" liveries | None. Market stalls sell apples, flowers, pies, scarves, tea in plain cups |
| **Sacred and burial sites** (`landmarks-pack.md:189`) | The big abbey and cathedral are places of worship and tombs | **Not in the world at all.** A far flat dome silhouette in the fog is the most we would ever do (I would skip it) |
| **People** | Bobbies, beefeaters, bowler hats are stereotypes | **Animals only** (rule 8). Nobody wears a costume |
| **Accents and words** | "Cockney", slang, "innit" are caricature | The words stay plain, both word sets; a **British reader checks spelling** ("colour", "pavement") only if the owner wants British spellings at all (a decision, D5) |

**What we do not need a lawyer for [J]:** a river, a clock tower of our own shape, a bus that is red, a box that is red, ravens, swans. Red is an accent, not a logo: nothing red carries a symbol.

## 3. How it differs, honestly: the nearest places

The nearest existing places, and why Clockbend is not a copy:

| Nearest | What it has [E] | Why Clockbend is not it |
|---|---|---|
| **The Old Docks** (`docks`, 76 x 80, row 90,000 tris, `test/fixtures/area-budgets.json`; canal 7 m wide, `src/world/docks.js:71`; a ridden punt, `src/placestory/docks/punt.js:1-4`) | water, boats, bollards, gulls, a quay | The Docks' water is a **narrow canal you wade or punt on**, working-port look. Clockbend's river is **wide, railed, never entered**, a vista with a far bank; its water *moves by tide* (foreshore), and its ride is on **land** (the bus). Same cat verb as the punt (a seated ride): different surface, route and view |
| **The Park** (`park`; a 7 m duck pond at (-14, 2), `src/world/park.js:27`) | a pond and ducks, trees | **The most honest overlap.** Clockbend's park is *one third of the place* (Swan Pond, bandstand, deck chairs): swans (new), a bandstand (new), but a pond with ducks is not. If the owner finds it too close, the park shrinks to the pond and the keep lawn |
| **The Market Square** (`market`, 42 x 44, 62,000, stalls, rain look, `marketweather.js`) | stalls, cobbles, rain, lanterns | One small glass-roofed hall (6 stalls) reusing the stall kit, **one job stop, no stallholder sneak game, no square, no fountain**. Rain is the Market's already (section 0) |
| **The Rooftops** (`roofs`, 92 x 96, 70,000, chimneys, leaps, a magpie story) | chimneys, roofs, a pigeon and a magpie | Clockbend has **no roof walk and no leaps**: chimney pots are a skyline of a terrace. Its one bird story is not a thief and not a bell (Roofs' *Magpie's Stash* is exactly that shape, `great-outdoors-adversarial-review.md:266`) |

**Versus Venice (stop 1), in a line each [E from the research, section 8]:** Venice is *warm, narrow, watery streets, boats as ground, a tide that rises (high water), glass, masks, a bell*. Clockbend is *cool, wide, one river you look across, land vehicles, a tide that falls (foreshore), ravens and swans, a clock that has stopped*. The palette is grey stone, green lawn, silver water with **red only as an accent** (Venice is terracotta and blue). The verbs differ: Venice hops *boats*; Clockbend rides a *bus* and *searches a beach*. They share one thing, deliberately: a seated ride that follows a path.

**Versus Paris (a sibling design running at the same time; I have not read it and do not coordinate).** From the research alone (`landmarks-pack.md:200`: "a tower built for a world's fair in 1889"), both would be **grey-stone European river cities with a tower on the skyline**: the shared risk is two stops that read as "a river, bridges, a tower". Clockbend's defence is what is *not* Paris-able: **a bus, a tidal foreshore, swans and ravens, a clock that is a *story* (it stopped), the weather as mood**. If the owner builds both, they should not share a skyline silhouette (ours is a square clock tower in cream stone; a lattice or spire would be Paris's) and not the same signature verb.

## 4. The World Tour: how a cat arrives, and why it does not feel like Venice

**The travel moment** is the tour's, not Clockbend's: **the Postcard Voyage balloon** (`landmarks-pack.md` section 4: a travelling post cat, **Juniper**, flies a patched balloon from stop to stop; the balloon is a marker on the world map, not a gate in the town; each place stamps a page of the album). Clockbend adds one thing, its **arrival**: the balloon comes down through **low cloud and a light drizzle**, the grey parts, and the first thing the cat sees is the **clock tower across the river** (`spot.png`); the balloon's basket lands on the **Landing steps**, Juniper hands over the postcard, and Tuppence is already at the bus stop (the 3-second glimpse of `landmarks-pack.md` section 8.7 ends on her, as Venice's ends on Baffo). Leaving: the balloon lifts off from the same steps at the end of the arc. **A grey arrival after Venice's bright canal is deliberate**: the second stop should feel like a different weather.

**The Postcard fact and stamp** are derived from the story record, no extra field (`great-outdoors-adversarial-review.md:296`): section 12.

**What makes the stop its own, in three sentences [J]:** you *look across* a river instead of hopping on it; you ride a bus on top deck instead of a boat; the place's heart is a *stopped clock* that the whole river waits for, found through a beach that is only there at low tide.

## 5. Layout: about 88 x 76 m, a river through the middle

Picture: `plan.png` (top down), `spot.png`, `phone.png`. All numbers are **(est.)** starting values for slice 1, except where a source is named. 88 x 76 m is in the range of the existing worlds (Docks 76 x 80, `docks.js:420`; Market 42 x 44, `marketplan.js:64`; Roofs 92 x 96, `roofsplan.js:106`; research "70 to 90 m across", `landmarks-pack.md:11`).

- **South bank (the Embankment), 88 x 30 m, spawn at the Landing.** A paved walk 6 m wide along a stone river wall with a **railing 1.1 m high, continuous collider** (no way into the river, no way to be stuck: Rooftops' "an edge stays a wall", `rooftops-design.md:118-121`). **1 The Landing:** wide stone steps down to the water, a bus stop with a glass **shelter and a bench** (a dry spot), **two red boxes** (a cat sits in one), lamp posts, the **red bus** parked at the stop. East along the Embankment: **The Iron Market**, a 24 x 10 m glass-roofed hall with 6 stalls under an arched iron frame (Market stall kit, section 10).
- **The river, 88 x 18 m, bending gently.** A water plane (the Docks' and Park's water, `src/render/water.js`) with one **footbridge** (iron, 3 m wide, railings 1.1 m) near the east end. Nobody swims: the Docks' canal has a shallow wading band (`docks.js:80`, `shallow: 1.2`); Clockbend has **none** except the **foreshore** (below). A riverboat passes as scenery on a loop (section 6).
- **The foreshore, 40 x 4 m, south bank, west of the Landing.** A strip of pebbles and sand along the wall's foot, **always walkable** (static colliders), **covered by shallow water most of the walk and uncovered at low tide** (a visual water edge; a collider never moves). Finds are hand-placed here.
- **North bank, 88 x 28 m, the park and the keep.** **2 The Swan Pond** (a 14 x 8 m pond, the Park's water, bandstand, deck chairs, plane trees) in the west; **3 The Raven Keep** (a round stone keep 10 m across, a lawn 22 x 14 m, a low wall the cat can sit on, 5 ravens) in the centre; **4 Clock Court** at the east end (a 12 x 10 m paved court at the **foot of the clock tower**, a key hook, a bench, reached by the footbridge). Behind, a **chimney-pot terrace** (12 narrow houses, about 60 chimney pots) closing the north edge as a **wall of fronts the cat cannot enter** (skyline, never a roof walk).
- **Paths.** The Embankment is one long east-west spine; the footbridge is the only crossing; the bus route runs **out and back along the Embankment** (below); a short path round the pond; a lawn path to the keep; a ramp (slope under 10 degrees) to the foreshore. No stairs steeper than the Docks' (stairs are sloping ground, `rooftops-design.md:123-124`).
- **Edges.** Railings, hedges and hoardings on all four sides (the Market's way: `marketplan.js`: edge strips), plus **far flat cards in fog**: a south skyline of grey roofs, a **stone-arch bridge in the haze** to the west, and **the clock tower itself is the one near-landmark** (it stands in Clock Court, drawn whole but small). The horizon is a **low, grey, drizzled sky**: the sky colours are the Gorge's fog trick (`gorge.js:133`, `GORGE_FOG`), nothing new.
- **The four spots worth walking to:** the Landing (arrival, view), the Swan Pond (swans, ducks), the Raven Keep (ravens), Clock Court (the clock, the story's end). The Iron Market is a stop on the way, not a goal.

## 6. What the cat does: the red bus (signature), low tide, and the rest

### 6.1 The red bus: a ride on the Fairground's boarding and the path-ride sim

**What it is.** A plain red two-decker, parked at the Landing's stop. The cat walks up and presses the action button (jump) like every ride in the game (Viking boat: "walk up ... press the action button ... the paw hint shows up", `viking-boat-design.md`). She climbs a short inner stair (sloping ground, no jump) to the **top-deck front seat** (`ride.png`). The bus **pulls away along a 46 m out-and-back route** at 1 to 3 m/s, **halts at two stops (the Market, the Bridge Foot)**, waits, and returns. The stop cord is an optional **Ding** (a round cord ring, never a gold star, per the cue language: the Twinkle is for things to take). Jump or the stick **gets off at any moment** to free ground, never under the wheels.

**How it is built (checked).** `src/world/pathride.js` is a **pure path sim** for "a mount (the boat, the cart or the sled)" riding a polyline, with `SPECS.cart` (`vMin 1, vMax 3, bumpers: true`: an open path whose ends bounce) and a **`stops: [{ name, s, dwell }]`** field that halts the mount for `dwell` seconds on a stop, then pulls away (`pathride.js:3-8, 20-24`) **[E]**. So a bus is a **new `SPECS.bus` row** (a shared-file change of one line, as Dune Oasis asks for `SPECS.board`) or a reuse of `cart` with stops. Hop on and off is `createRideLeap` (`src/game/rideleap.js:14`), the camera hand-back is `createCameraHandback` (`:82`), the seated-ride pattern is the Docks punt's (`session.perched`, `perchY`, "she is never dropped in the water", `punt.js:1-4`) **[E]**. The Fairground's boarding pattern is `src/world/fairrides.js`; **two seats**, so a second cat sits next to her (the Viking boat's seats, `viking-boat-design.md`: "a taken seat is never offered") **[E]**.

**What is new.** The bus's mesh, the stair, the stops' words, a speed of 1 to 3 m/s along a *street* (every existing ride is a water, ice or fair ride), the top-deck **view**. **Cost (est.):** the bus about 1,400 triangles, 3 meshes (body, glass, wheels merged); the stair and seat collider; **no new movement**.

**Reward.** One friendly line the first time (`Ding ding! Hold on!` as a walk toast, once a walk), no paws in slice 1 (a paw price for a ride is the Viking boat's 6 paws, `viking-boat-design.md`; paying paws is **an owner choice, D6**, because it needs no new save key but is an `AWARDS` change).

### 6.2 Low tide: the foreshore opens (once a walk)

A **slow tide by the walk's own clock** (the Lighthouse's tide is the model: a slow tide that moves a wet band and shows pools at low water; it uses no `Date` inside, takes the real hour in as input, and has a `clock: 'off'` for tests, `lighthousetide.js:1-12`) **[E]**. **Reuse is limited, honestly:** the Lighthouse's tide is **visual only** and "the pools' own water is not touched" (`:5`); Clockbend's needs a **water edge that retreats** along one 40 x 4 m strip (a moving quad's edge) and **finds that exist only while it is out**. No collider moves. At the foot of the wall there is nothing the cat needs to wade through: the strip is dry sand in both states, only *wet* at high tide.

**What it gives the child.** A reason to walk to the west end, a **search** step (the Reef chest is only a find at a point, `reefwreck.js:32-33`, so there is no dig action; here the finds are *on the surface*): the Twinkle (cue language `CUE.take`) shows on what can be taken (`lowtide.png`).

### 6.3 The rest of the verbs

- **Sit in a phone box, on a shelter bench, under the bandstand roof, on the keep's low wall:** *rests*, existing (Park benches, Greenhouse rests) [E: `greenhouse` milestone G3 lists rests and perches in the manifest notes, `area-budgets.json`].
- **Swans, ducks and ravens are scenery with a head turn and a gentle flutter** (the Lighthouse's gulls turn heads, `docks` gulls bob: `bffa6a1e9`); never hunted, never harmed. A raven hops toward a key or a shiny thing *only in the story* (section 7).
- **The riverboat** is **scenery on a loop** in slice 1 (visual); a *ridden* riverboat (the same `SPECS.boat`, `loop: true`, with three stops) is a **stretch slice** (section 13) only if the bus plays well. It is **not needed** for the stop.
- **Drizzle** is a **weight**: the walk's weather already rolls rain 30% (`weather.js:36-40`); Clockbend asks the roll to be **60% (est.)** and shows the Market's rain look (wet stone, ripples, a rainbow after) from the same kit (`marketweather.js`). Whether `rollWeather` can take an area weight is **[not verified]**; the fallback is the place's own gentle drizzle layer. **Never a fail, never a storm; thunder off.**

## 7. The arc: "The Quiet Clock" (4 beats, one a day, told in a walk or a story record: section 12)

**Hook.** The clock across the river has stopped at five to four, and it is the sound the whole river waits for (the postcard: a bell in a tower that *everybody* hears). Tuppence says its brass winding key fell into the river last night. The raven who saw it fall knows where. Not a thief, not a lost bell: a **fallen key and a helpful bird** (Roofs' *Magpie's Stash* and Venice's bell are both a stolen or missing bell; the review says to avoid exactly that shape, `great-outdoors-adversarial-review.md:267, 324`).

Each beat is **child-sized: one verb, a clear place, no waiting**. Cues follow the cue-language page: a story gets the most help (Twinkle always; Call rings always; camera beat on every step; Pillar after 20 s or on a meow; paw trail on request; a line from a character on a second ask; map pin while a step is open: `cue-language-design.md` "How much help").

| # | Beat | The child's step | Cue (cue language) | What it teaches / feels |
|---|---|---|---|---|
| 1 | **The Quiet Landing** | Arrive by balloon (the tour's moment). The camera drifts across the river to the **tower, its hands still**, ends on Tuppence at the stop. She calls (Call rings). Walk to her | Camera beat on Tuppence; Call rings from her; no Pillar unless she waits 20 s; the first Map pin on Tuppence | Curious: a city waiting; the grey, the drizzle |
| 2 | **Ride to the Bridge** | Board the **red bus** (the signature ride) with Tuppence; ride to the **Bridge Foot** stop; hop off; walk over the footbridge to the **Raven Keep** | **Pillar** on the bus door; camera beat on the Bridge Foot sign; the Ding is optional | The ride; the first view of the keep and the ravens |
| 3 | **The Raven Saw It** | At the keep, the oldest raven turns its head to the river and flaps to the **foreshore**; the cat follows it (a `follow` step on the existing follow mover, `src/jobs/movers.js:82`, which **waits for her**); the tide is out; **search** the pebbles: three shiny things, one is the **brass key** (Twinkle). Carry it | Call rings from the raven; **Twinkle on the real key**; the other two (a blue-white china chip, a button) are optional finds for the album (Twinkle too: they can be taken) | Detective: a beach that is only there at low tide; *no timer*, the water comes back by itself and takes nothing |
| 4 | **Five Minutes to Four** | Carry the key across the footbridge to **Clock Court**, hang it on the **key hook**; the clock **moves** and **chimes** (a soft three-note tune, not a bell and not any real tower's, a **tune of our own**); the drizzle clears; a **rainbow**; the swans, ducks and ravens gather on the river wall; Tuppence sits on the bench. The balloon waits on the steps. Postcard and stamp | **Pillar** on the key hook (reach), Map pin; **Celebration** (white and many colours, never gold four-point stars, per the cue page) | Joy; the shared ending; what the postcard fact explains |

**Tone [J].** Gentle, no enemy, no danger (`world-pack-ideas.md:52-57`: nothing scary, nothing a child must tick off). A river *is* dangerous; Clockbend never shows a drowned or "lost to the river" thing except a key. **Ending beat after the clock:** with the clock ringing, the clock shows the **real local hour** after the story (or stays at the story's chosen hour; an owner choice, D7), so the place has a second life: a child who returns at 4 pm hears it chime.

**Not repeated from existing arcs [E]:** the Roofs *Magpie's Stash* (a stolen bell), the Docks story ending on a punt that is yours, Snowville's lanterns, the Wall's beacons, Venice's bell and lamps. The clock key is a **carry-and-search** story with a helper bird: the nearest existing verb is `river-duckling` (follow the little one), which the review lists as a repeat; the foreshore search is the new part.

## 8. Place jobs: three, in the existing step kinds

`STEP_KINDS` are `listen, reach, sneak, follow, lead, carry, search, repeat, hunt, wade` (`src/jobs/recipe.js:8`) **[E]**, so **no new job kind**. The review's repetition lens (`great-outdoors-adversarial-review.md:32-57`, and its Venice cuts C2/C3: duck-follow and pigeon-follow are repeats) is applied: **three jobs, each with a different verb**, and none a "light the lights".

| # | Job (kid words) | Steps (existing kinds) | Replay | Needs two |
|---|---|---|---|---|
| **K1** | **"The Low-Tide Box"** | `search` the foreshore for 3 shiny things (a button, a chip, a pebble with a hole), `carry` them to Tuppence's box at the Landing | a different three each walk (a hash variant exists, but **the review says "a different X by day is not variety"**, `great-outdoors-adversarial-review.md:54`: so the real replay is the *tide*, a beach that is only open part of the walk, and the box that fills during the walk; a shelf of finds kept between walks would be a save change: the owner's yes) | no |
| **K2** | **"Next Stop, Please"** | `reach` the bus, **ride** to a named stop (Market or Bridge Foot; the passenger is a duck who asks by pointing with its bill and a Call ring), `reach` the stop sign; a different stop each walk | the stop changes; a passenger varies (a duck, a hedgehog) | **calm** (the existing needs-two kind: both cats sit on the top-deck's two front seats so the bus can start, a calm moment, never a barrier: `needstwo.js`, behind `?needstwo=1`, 90 s give-up, solo walks never see one [E: the Wall's page, `great-wall-design.md:62`]) |
| **K3** | **"Dry for Tea"** | in drizzle: `lead` a small duckling... **cut**; replaced by `listen` then `reach`: **the swans honk from the pond; the cat finds which of three shelters (a box, a bandstand, the bench) has the umbrella left in it, and `carry`s it to Tuppence** | which shelter holds it varies by walk | no |

K3 is the weakest: it is a carry of a thing (the review's "carry X" template, `:36`); I keep it as a *drizzle-only* job (only offered in rain) so the weather has a gameplay hook, and flag it as **cut first** if the owner wants two jobs. The jobs recipes live in `src/jobs/places/clockbend.js`, loaded by the `PLACE_LOADERS` row (`src/jobs/places/registry.js`) and `JOB_PLACES` (`src/jobs/jobflag.js:17`).

## 9. The lead and the cast

- **Tuppence** (own invention; plain English coin name, found no hit in `src`, `docs`, `features`): a ginger tabby with **one white back sock** and a worn bus ticket on her collar (`lead.png`). She sits at the bus stop every day, knows every stop, is a little bossy about queues, never cross. **She is not a clan name and uses no series word**; the lint tests run per word set (`src/clanwords.js`, `src/offclanwords.js`, as the Wall's page says, `great-wall-design.md:89`). The ticket is a *worn paper ticket*, not any transport authority's.
- **The ravens** (5; the oldest is the one who saw the key; the keep's ravens "must stay" is a legend, **verify its source and age before the postcard says it**).
- **The swans** (a pair on the pond; a cygnet only in the story's last beat, optional) and **ducks**.
- **One pelican** (optional, slice 3): I recall pelicans live in a London royal park and were once a gift from a foreign ruler (**check the fact before using it**); it costs one more animal. **Cut first** if the cast is full.
- A **duck**, **hedgehog** as bus passengers (K2). No people anywhere.

## 10. Budget: triangles and meshes against the per-area rows in `test/budget.test.js`

**The rules.** The game is draw-call bound, not triangle bound (`VISUAL-PASS.md` section 0): "every new mesh is expensive; detail is paid for in merges and instances". A new area needs **its own row** in `test/fixtures/area-budgets.json` (the Moon's note shows the format) and the **budget test builds it** (`test/budget.test.js:6-40` builds each area); slice 1 measures and records. The existing rows for reference: Docks 600 / 500 / 90,000; Market 280 / 210 / 62,000; Roofs 450 / 380 / 70,000 (ordinary); and the **staged** worlds' very low mesh counts because they merge: Snowville 6 / 3 / 47,400, Treehouse 6 / 2 / 63,500, Jungle 9 / 4 / 55,900, Moon 28 / 9 / 41,200, Reef 25 / 2 / 46,200 (`area-budgets.json`) **[E]**.

**My estimate of the built triangles (est., one decimal in thousands):**

| Part | Triangles |
|---|---|
| Ground, both banks (heightfield, flat mostly) | 3.4 |
| River water plane, foreshore strip, river wall (instanced blocks) | 2.4 |
| Railings, lamp posts (16), bollards, benches | 2.6 |
| The bus (1.4), two phone boxes (0.35), the shelter (0.3) | 2.1 |
| The Iron Market hall (arched frame, glass) and six stalls | 2.6 |
| The park: 30 plane trees (4.8), pond, bandstand (0.7), deck chairs (0.3) | 6.1 |
| The Raven Keep (drum, wall, lawn) | 3.3 |
| The clock tower and Clock Court | 2.0 |
| The footbridge | 1.3 |
| The chimney-pot terrace: 12 fronts (4.2) and 60 pots (3.6, instanced) | 7.8 |
| Far cards: skyline, a bridge in fog, a second tower far off | 0.9 |
| **Built total** | **about 34.5** |
| With the +12% ruling the budget file uses | **about 38.6 (so a row of 40,000)** |

The life (swans, ducks, ravens, a passing riverboat, the bus's riders, the drizzle's points) is counted **outside** the build count, as the Lighthouse's life is (`area-budgets.json`, lighthouse note: "the life ... is counted in test/lighthousebeam.test.js, never in this build count"), about 6,000 more triangles (est.) in about 25 meshes, drawn within 48 m.

**The proposed row (est.).** `{ "name": "clockbend", "meshes": 60, "casters": 14, "triangles": 40000 }`, *measured and re-set by slice 1*, never raised afterwards (the rule of the greenhouse and lighthouse notes). Compare the sibling designs: the Wall about 17,000 to 19,000 (`great-wall-design.md:128`), the Garden 16,000, Snowville 47,400. **Meshes:** about 60 after merging by material, about 14 casters (the bus, the keep, the tower, the trees merge), as Moon's 28 / 9. The stage-by-stage merging is the staged worlds' way.

**What stays out on purpose:** no transparent layers beyond the glass hall and the far fog cards (the iPad 7 is graphics-bound: the fill-rate cost `world-pack-ideas.md:139`); **one PointLight at most** (a lamp), the rest are emissive materials; the drizzle is one pooled Points mesh (the Market's way, `marketweather.js:1-6`: no triangle, mesh or caster added).

## 11. Start-up cost, the manifest row and the editions line

**Start-up cost: 0 kB.** Recorded start-up is **625.93 kB** with 0.5 slack (`test/fixtures/startup-kb.json`), ceiling 720 kB, **never raised**. A world is a lazy chunk: one `loaders` line in `src/world/areas.js`, plus its `AREA_ENTRY_MODULES` line; the map and catalogue rows add a few hundred bytes **if** they are in start-up code (**the Snowville precedent**, in the same tables, grew start-up by 0.1 kB for one phrase in the Viking boat's case: `viking-boat-design.md` "Cost, measured" shows 676.2 to 676.3 kB). **Goal: growth under 0.5 kB**; slice 1 measures with `npm run build && npm run headroom`.

**The lazy download (est.):** world and ground 5 kB gz, bus + ride 3, foreshore + tide 2, life (swans, ravens, drizzle) 4, jobs 3, story 4, words 2: **about 23 kB gz**, far under `AREA_GZIP_CEILING_KB` 110 (`scripts/buildjson.mjs:54`) **[E for the ceiling, est. for the chunk]**. **Staged** (a row in `STAGED_AREAS`, like Snowville, Jungle and Reef): the landing (ground, bus, keep, clock) under 65 kB, and a `clockbendlive` stage (swans, ravens, drizzle, tide) and a `clockbendstory` stage (the arc, jobs) loaded behind it, so the arrival is fast. Not needed at 23 kB total: **start as one chunk, stage only if a measurement says so** (the Wall's page makes the same call).

**The manifest row** (`features/worlds.json`, rows sorted by `id`, keys in the file's order, one blank line between rows, `docs/new-world.md`). **Drafted here; not added by this PR** (the brief and `new-world.md` step 1 apply when the world is built, and the manifest test fails on a half-added world):

```json
    {
      "budget": "staged",
      "flag": "clockbend",
      "gate": "tele",
      "id": "clockbend",
      "jobs": "src/jobs/places/clockbend.js",
      "map": {
        "node": "clockbend",
        "table": "GATE_PLACES"
      },
      "modules": [
        "src/world/clockbend.js"
      ],
      "nameKey": "CATALOG.areas.clockbend.name",
      "region": "other",
      "storyPlace": true,
      "storyRecord": "clockbend",
      "walksKey": "clockbend"
    },
```

`budget: "staged"` only if section 10's stage split is taken (otherwise `"area"`). `flag`/`gate`: a World Tour stop opens by the tour's own rule (the balloon on the map, `landmarks-pack.md` section 4), **not** a town gate; I draft `gate: "tele"` and `GATE_PLACES` (Reef, Crystal, Moon, Jungle, Snowville are there, `src/worldmap.js:76-82`) as the closest existing slot, **and the tour's real opening rule replaces it when Venice's PR defines it** [not verified: the Venice stop has no PR I could read]. `region: "other"` ("Other worlds", `src/regions.js:14`): no new region.

**The editions line** (`features/editions.json`, drafted to the shape of its neighbours, e.g. `place-snowville`, `editions.json:18`; **not added by this PR**):

```json
{"id":"place-clockbend","kind":"place","desc":"Clockbend: a river town with a clock that stopped, a red bus ride, a low-tide beach, swans and ravens (a World Tour stop)","area":"clockbend","switches":["?clockbend"],"default":"off; ?clockbend=1 turns it on","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not started"}
```

**Other hand tables** the manifest test lists (`docs/new-world.md`): `AREA_LOADERS`/`AREA_ENTRY_MODULES`, `CATALOG.areas.clockbend` (name, price, gate, flag), `defaultState().walks.clockbend`, `STORY_PLACE_IDS` and `PLACE_STORIES`, `REGIONS`, `LAYOUT` and the map list, `ICON`, `PLACE_WORDS` (both word sets), `JOB_PLACES`, `PLACE_LOADERS`, `STAGED_AREAS`, and `public/places/clockbend.jpg` + `thumb/clockbend.webp` (`scripts/bake-places.mjs`). Slice 1 adds each as the test names it, **generated by `scripts/newworld.mjs` once Hollow's PR merges** (the brief: "scripts/newworld.mjs once Hollow's PR merges"; it is **not on `main` today**: `ls scripts | grep newworld` finds none; until then slice 1 uses the hand steps of `docs/new-world.md`).

## 12. Save: only what the owner approved in principle, and what is not

**Approved in principle (the owner, 2026-12-09): new-world area ids, story records and their save keys.** So, for the real world (not a flagged slice):

| Key | Where | Why |
|---|---|---|
| `walks.clockbend` | `defaultState().walks` (`src/progsanitize.js:123-131`) | without it the walk count "becomes `NaN` for good" (`new-world.md`) |
| the area id `clockbend` | `CATALOG.areas` | the sanitiser keeps only catalogued ids (`progsanitize.js:484`, as the Wall's page says) |
| story record `clockbend` | `STORY_PLACE_IDS` (`src/placestory/save.js:22`) | the arc's saved step; the album's **stamp is derived** from it, no extra field (`great-outdoors-adversarial-review.md:296`) |

Each is a `SAVE_FORMAT` bump if it grows the save (`docs/save-format.md`; today `SAVE_FORMAT` is 8) with the new `save-keys.json` entry being the previous one plus the new key **byte for byte**, per `CLAUDE.md`'s approved-in-principle rule.

**Not covered; each is "save change: the owner's yes":**

1. **Place jobs writing the save.** The job part of the saved game holds "which job each place did last" and counts (`src/jobs/jobsave.js:1`); listing `clockbend` in `JOB_PLACES` may record a new job id. **[Not verified]** whether that is only a new place id (covered) or a new field; the Wall's page flags the same (`great-wall-design.md:92`). Slice 2 checks.
2. **Winter Lights third** `winter2026.clockbend` (an existing map, a new key) for the "all areas" rule (`light-the-lights-design.md:123-127`).
3. **A keepsake or a found outfit** (Tuppence's bus ticket as a collar, a raven-feather charm, a rain cape): new catalogue ids are a `SAVE_FORMAT` bump too (`save-format.md`). **None is in slices 1-3.**
4. **Paws for the bus** (D6): an `AWARDS` feat tally may be saved (`viking-boat-design.md`: "no new save key: the type adds only an `AWARDS` feat tally"); the Viking page calls it no new key, but I flag it because I have not re-verified.
5. **"Tuppence remembers you"** (a per-cat fact) and **the clock showing the real hour** (a read of the clock, never saved).

**Slice 1 is save-free** (a flagged place, `countArea: false` as the Garden: `progrecords.js:40-41`, a `KNOWN_GAPS` entry for each table it rightly has no line in with a reason, `worldmanifest.test.js:58-67`; the Wall's precedent). The frozen flat-trace fixtures (`test/fixtures/flat-trace.*.json`) **stay byte-identical** because the place is reachable only by its flag.

## 13. Slice plan for lane L8 d): layout, then life, then story (each one job, one pull request, behind `?clockbend=1`)

Weights (`lanes.md` defines none; I use the sibling pages' scale: 1 about a day, 2 two days, 3 three to four, 4 a week). **Total 12, about 28 builder-days (est.) with the review slack.** Built from the world generator once `scripts/newworld.mjs` lands; until then by `docs/new-world.md`.

| Slice | One job: what | Weight | Done when | Pictures |
|---|---|---|---|---|
| **1. Layout** | The generator's skeleton (`newworld.mjs` or the hand steps); the ground (both banks), the river and wall, the foreshore strip (static), the railings, the Landing, the **bus parked (no ride)**, boxes, shelter, the Iron Market hall (empty), the park (pond, trees), the keep, the footbridge, Clock Court and the **clock tower**, the terrace and far cards; the flag, loader, entry module, `KNOWN_GAPS`, editions line and the **budget row** (measured); **the never-stuck flood** (`test/helpers/flood.js`, the Wall's test 1) and railing containment. **No save.** | 5 | the owner can walk the whole place by address; flood green; budget measured; start-up growth under 0.5 kB | place from above, the Landing, the keep, phone view at 390 x 844 (the pictures this page mocks, real) |
| **2. Life** | **The red bus ride** (`SPECS.bus` or cart-with-stops, board, stair, two seats, two stops, get off any time, reduced motion), the **tide** (a moving water edge, finds that exist at low tide), swans, ducks, ravens (head turns), the drizzle weight and rain look, sounds (reuse helpers), lamps at dusk, the Iron Market's six stalls; the **seated-ride sweep test** (never off the path, never stuck, always set down free: the sled's sweep, `snowvilleskis.test.js:226`) and a pure `tideAt(k)` test | 4 | the bus runs, low tide opens and closes, on keyboard, pad and phone; a film | the bus ride, the foreshore at both tides, a drizzle |
| **3. Story** | **Tuppence**, the four-beat arc, the three jobs (`clockbend.js` recipes, `JOB_PLACES`, `PLACE_LOADERS`), the cue marks per the cue page, both word sets, the postcard fact (sourced) and the album stamp, the walk-scoped state, one iPhone run. **Stop at the owner's yes** for the saved parts (section 12) | 3 | a child finishes the story in one walk; save keys only as approved | the lead, the key on the foreshore, the clock moving |

Stretch (not scheduled): a ridden riverboat (`SPECS.boat` with three stops, weight 2), the pelican, a keepsake (a save change).

## 14. Tests (a plan; none written here)

New area, so new files are right (CLAUDE.md: the row-in-the-contract rule is for beauty passes): `test/clockbend.test.js`, `test/clockbendbus.test.js`, `test/clockbendtide.test.js`. Pure Node, no browser.

1. **The never-stuck flood** (`test/helpers/flood.js`): from the spawn, flood the Embankment, the foreshore ramp, the footbridge, the park, the keep lawn and Clock Court using the area's own colliders; **every free point reachable**, every goal spot (the stop, the key hook, the box) free, **the railing line closed** (no cell in the river is reachable).
2. **Seeded random-walk bot** (200 seeds, 300 simulated seconds): always on free ground inside bounds, can always reach the next step.
3. **Bus sweep:** every stick and every moment of the lap, she is set down on a free spot; the ride cannot leave the polyline (the sled's sweep is the model).
4. **Pure tide:** `tideAt(k)` finite for NaN, negative, huge and fractional `k`, monotone to the low point, the same `k` gives the same answer, reduced motion gives the still state.
5. **Respect tests** (the review's suggestion, section 15: "a test that no sacred-site mesh has a climbable collider"): no mesh named a keep, tower or box carries a **jump-onto** collider above 1.4 m; no ceremonial emblem, crown or lettering texture (a name list the test scans).
6. **Gates** (`CLAUDE.md`): manifest `KNOWN_GAPS` with reasons, editions line, budget row, both word sets, `htmlsink` scan, `typecheck`, `filesize`, `fnlength`.
7. **Pictures** at 960 x 540 and 390 x 844 (`scripts/record-page.mjs`) before slice 2 merges. **Not covered by any test:** whether the grey arrival feels welcoming, whether a child reads the bus as a ride, how the foreshore *looks*.

## 15. Attacks on my own design, with answers

1. **"The signature ride is another ride."** Fair: the game has a punt, a seal ride, a raft in design, a sled, a cart and the Fairground's six. *Answer:* it is the first ride on a **street**, on top of a **bus**, with a **view across a river**; the sim is the sled's and cart's (so the cost is low); and if the owner feels the bus is one ride too many, the stop still has a low-tide search and a story. **I rate this the weakest pillar, and it is why the verdict is "with changes", not "build".**
2. **"Rain and puddles is London, but the game already has them."** Yes (section 0). *Answer:* they are not claimed as new; they are mood. If a walk rolls no rain, Clockbend is still itself.
3. **"A tidal beach is a new water system on a graphics-bound iPad 7."** *Answer:* it is a **visual edge on one 40 x 4 m strip**, no collider moves, no swimming change (`great-outdoors-adversarial-review.md:311`'s "water-level change" risk is avoided by *not* raising the plane over walking areas); the Lighthouse already has a tide that moves a wet band (`lighthousetide.js:1-12`). The extra cost is one moving quad.
4. **"It is Venice with a bus."** A river, bridges, boats, and a bell-or-clock heart: the same *shape of idea*. *Answer:* different surface (land vs water), different palette (grey-silver-red vs warm), different verb (a beach search, a bus), different heart (a stopped clock with a **fallen key** vs a bell). Honest overlap: **both are "a story about a sound that went missing"**, and Roofs is a third. *Mitigation:* if the owner dislikes that, the story's heart can be **a key that opens the hall's lamps** instead of a clock, and nothing else changes.
5. **"Paris will be the same river city."** See section 3: the defence is the bus, the foreshore, swans and ravens. I have not read the Paris design (the brief says not to coordinate); if both are built the **owner** should look at the two skylines side by side.
6. **"Cultural and IP risk."** Section 2: nothing real is drawn; the real name is only on the postcard; no people; no sacred site; a lawyer checks the bus shape and the box before slice 1's pictures ship. A **British reader** checks any spelling or fact on the card. **The keep's history is dark** and the design avoids it entirely: if the owner feels even a keep is wrong, it becomes a **garden pavilion** and the ravens go to the bandstand with no other change.
7. **"A long Embankment is a corridor."** *Answer:* the place is a **ring** (Embankment, footbridge, park, keep, court), not a line; the bus is the long hop; the foreshore, pond and keep are three small destinations; one hop across the river is the footbridge. The Wall's own "corridor" attack (`great-wall-design.md:140`) is worse.
8. **"Co-walk."** Two cats may ride the bus (two seats, the Viking boat's seat rule), may both search the foreshore; the tide is a pure function of the walk's clock so a late cat sees the right state; the story's saved step follows the Docks and Market stories' per-cat rule (`slot[0]`).
9. **"The clock showing the real hour is a gimmick."** It is optional (D7). Reading the device's clock is not a save and not a network call.
10. **"Did you verify the claims?"** The files and lines cited were read this session. **Not verified:** whether `rollWeather` can take a per-area weight (section 6.3); the real size of the chunk (slice 1 measures); whether a jobs row for a new place writes only an id (section 12); the tour's opening rule and the exact Venice arrival (no Venice PR was readable); whether the bus's `SPECS` row can be a shared-file change; every real-world fact (all from recollection, section 9, section 2); the lawyer's read.

## 16. Decisions for the owner

- **D1.** Build Clockbend as the **second World Tour stop**, after Venice's first slice passes its gate (default), or **skip** London (the verdict is "build with changes"; skipping is fine and costs nothing).
- **D2.** The ride is a **bus** (default). If the lawyer dislikes a red two-decker's shape: a **green-and-cream tram or a riverboat** instead, no other change.
- **D3.** The keep stays a **round lawn keep with ravens** (default) or becomes a **garden pavilion** (no ravens at a castle; the safest).
- **D4.** Slice 1 is **flagged and save-free** (default) or goes straight to a catalogue row (`walks.clockbend`, area id, story record: approved in principle).
- **D5.** **British spellings** in the words (colour, pavement) or the game's usual spellings. A reader checks either.
- **D6.** **Paws for the bus ride** (the Viking boat pays 6, two a walk) or none in slice 1.
- **D7.** After the story the **clock shows the real hour** (default off; reads the device clock, never saved) or stays at one hour.
- **D8.** Whether to ask a **British reader** and a **lawyer** now, in parallel (the long-lead item, as the research says): both are cheap and neither blocks slice 1.

## 17. Pictures

`tools/verify/london-mockups/` (not in git; `tools/verify/**/*.png` is gitignored). The page is `tools/verify/verify-london-mockups.html`, read headless with `scripts/record-page.mjs` (`--shots plan,spot,lead,ride,lowtide --size 960x540`, and `--shots phone --size 390x844`). **They are flat shapes, not the game's renderer or art.**

| Picture | What to judge |
|---|---|
| `plan.png` | Is the ring (Landing, bus, bridge, park, keep, court) a place worth walking? Is the 88 x 76 m size right? |
| `spot.png` | Does the Landing read as a place: the clock across the river, the shelter, the boxes? Is red as an accent (not a logo) right? |
| `lead.png` | Is Tuppence a cat children would pick? Is the bus plain enough to be ours? |
| `ride.png` | Is the top-deck front-seat view of the river, the swans and the tower the moment you would want to ride for? |
| `lowtide.png` | Does the foreshore find (the key with the Twinkle) read as a reward at a glance? |
| `phone.png` | At 390 x 844: do the bus, the box and the tower read; is the toast under a sixth of the height? |
