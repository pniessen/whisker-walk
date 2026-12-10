# Granite Valley: a big-wall, waterfall world with a bear and three pikas (design only, 2026-12-10)

Lane E7 (future world planning), job `world-plan-yosemite`, asked for by the owner on 2026-12-10 (a Yosemite area with El Capitan and Half Dome, "Grizzly & Lemmings type characters", fish, a chocolate-nut spread, silly gadgets). Docs only: nothing in `src/`, `features/`, `scripts/` or `test/` changes. Players: aged 9 and 11. Gentle, no fail screen, no way to be stuck.

Tags: **[E]** read in code or a doc this session, **[W]** from a web search summary this session (source linked; the page itself was not read), **[R]** my recollection, check before use, **[J]** my judgment, **(est.)** an estimate. Legal remarks are not advice.

Pictures (gitignored; page `tools/verify/verify-yosemite-mockups.html`): `tools/verify/yosemite-mockups/{plan,overlook,lead,climb,float,dusk,phone}.png`. Flat primitive shapes that show composition and sizes, not the game's renderer, cats or final art.

**Every name here is a placeholder** (the valley, the bear, the pikas, the spread, the maker). In this doc the jar's contents are "the spread".

## Verdict: build with changes

The place is strong: no current world has a huge sheer wall, a tall waterfall or a whole-valley reveal, and the bear-and-pika comedy gives it a heart most places lack. Build it **if**:

1. **The owner accepts the IP position in section 6, or trims it.** Each idea is common. All four together (grumpy brown bear, gang of small rodents, chocolate spread, mail-order gadgets) is the show's premise, and our own names and designs do not fully remove that. My advice: fish is the main prize, the spread is second, gadgets appear in a few gags rather than on everything, and a lawyer looks before it goes in a paid store.
2. **The spread is never eaten with the fish.** The show's bear eats his spread on salmon ([W](https://en.wikipedia.org/wiki/Grizzy_%26_the_Lemmings)). This is a fixed rule, with a test.
3. **The real wildlife rule is told honestly:** never feed wild animals, never leave food out. Bramwell is a story character, and the postcard says so plainly.
4. **A phone picture check passes after slice 1:** the wall and the falls must read as huge at 390 x 844. If they do not, stop.

Why not "build" outright: points 1 and 4. Why not "do not build": the layout slice is cheap, behind a dev switch, needs no save change, and the movement reuses code that exists. Effort M to L: about 15 to 18 builder-days (est.).

## 0. Place card (the card the landmarks research would have written)

| | |
|---|---|
| **Place** | Granite Valley (placeholder name), inspired by Yosemite Valley |
| **Lead** | **Bramwell**, a big, grumpy, soft-hearted brown bear, and three pikas, **Nib, Wick and Tuft** (all our own) |
| **Signature move** | **The ledge-and-crack climb** up the Long Face to a lookout |
| **Postcard fact** (verify before use) | "In Yosemite, campers lock food in metal bear lockers, so bears stay wild and safe. Never feed a wild animal." Every campsite has a locker and food must go in it ([W: NPS](https://www.nps.gov/yose/planyourvisit/lockers.htm)). |
| **Second fact, for the dusk picture** | "Some evenings in February, one waterfall there glows orange in the sunset." It needs flowing water and a clear sky ([W: NPS](https://www.nps.gov/yose/planyourvisit/horsetailfall.htm)). |
| **Effort** | M to L, 15 to 18 builder-days (est.) |
| **IP risk** | Landforms: low [J]. **Characters: medium** (section 6). |
| **Distinct / Value** | 4 / 4 [J] |

### Care

- **Our own name, no park marks.** No "Yosemite", "El Capitan" or "Half Dome" as place names in the game, no National Park Service arrowhead, logo, sign style or ranger uniform. The real name appears only on the postcard fact (research section 5, point 4 **[E]**).
- **The valley is Native homeland** (Ahwahneechee and Southern Sierra Miwok people, among others) **[R: check]**. We use no Native names, stories, patterns or people. A reviewer reads the postcard before release.
- **Nothing sacred or burial is a toy** (research section 5, point 3 **[E]**): the climb is a path of our own on our own wall, and the dome is only admired.
- **Bears there are black bears**, often brown or cinnamon; grizzlies are gone from California **[R: check]**. So Bramwell is "a big brown bear". That is true, and one more step away from the show's grizzly.

## 1. The place (pictures: `plan.png`, `overlook.png`)

**110 x 76 m**, x from -55 to 55 (east), z from -38 to 38 (south), all (est.). For scale: the Reef is 96 x 84 m, Snowville 80 x 72 m **[E]** (`src/world/reef.js:2`, `snowvilleplan.js`).

**Four spots worth walking to**

| # | Spot | Where (x, z) | What is there |
|---|---|---|---|
| 1 | **Tunnel Overlook** (arrival) | -46, 29 | A short dark rock tunnel opens onto a stone terrace 3 m up. The whole valley appears at once. |
| 2 | **Bramwell's Camp** | -24, 13 | His nap rock, the brown metal food locker, parcels, the pikas' hay. |
| 3 | **Falls Pool** | 18, -28 | A 12 m pool under **Lace Falls**, mist, a rainbow, trout. The float starts here. |
| 4 | **Wall Lookout** | -3, -34, 7 m up | The end of the climb: a railed ledge facing the falls. |

On the way: the meadow with mule deer, a log bridge, a **giant-sequoia grove** (south-east, six huge red trunks), a talus slope under the wall where the pikas live, a marmot on a warm rock, Steller's jays that follow anyone carrying a snack.

**Paths.** Main: overlook, camp, bridge, foot of the wall, ledge (about 70 m of walking). East loop: camp, sequoia grove, Falls Pool (about 75 m). The float joins pool back to camp (about 50 m). The river is shallow and swimmable with the existing swim code.

**Edges and horizon.**

| Side | Edge | Horizon |
|---|---|---|
| North | **The Long Face**, a sheer pale granite wall, 30 m drawn (the real one rises about 1,100 m, [W: NPS](https://home.nps.gov/yose/faqs.htm); we compress) | Pines on the rim, sky |
| East | Talus and pines | **The Split Dome**: a half dome about 45 m tall, flat face to the west, 40 m past the bounds. Never walked. |
| South | A dense pine and sequoia treeline | Flat blue ridge cards in fog |
| West | The overlook's rock and tunnel; the river leaves under boulders | Ridge cards |

**Seeing the wall.** The walk camera's vertical field of view is 70° (`src/main.js:139` **[E]**) and it pitches from -0.25 to 0.85 rad (`src/player.js:746` **[E]**). From 40 m, a 30 m wall tops out about 35° up (est.), which needs the cat to look up a little. From the overlook (about 65 m) it fits. Slice 1 judges this on a phone.

## 2. What the cat does

**Signature move: ledge-and-crack climb** (`climb.png`). Three ramps zig-zag up the wall from the talus to the lookout at 7 m, each with a raised lip and a rest ledge, with three short hops onto cracks. This is the Gorge's own pattern (ramps with a lip, `src/world/gorgeshape.js:128-146` **[E]**) and the climb rule's 1.6 m per hop (`src/climbing.js:29` **[E]**). No timing, no stamina, no falling: the lip is a wall. "Hop down" at the lookout offers the pikas' pulley basket as a gentle ride back.

**Ride: the meadow float** (`float.png`). A small log raft from Falls Pool to camp. It reuses the pure path ride (`src/world/pathride.js`, the Crystal boat's spec: 0.6 to 2.0 m/s) and the boarding leap (`src/game/rideleap.js`) **[E]**, as `crystalriverlive.js` does: hop on, steer a little, "Hop off" anywhere onto a precomputed free spot. At about 1.2 m/s it takes about 40 s (est.). Trout jump beside it.

**Fishing** is Bramwell's favourite thing. The cat helps with existing step kinds (below): she spots the trout's ripple, carries the basket, or chases the one that got away. There is no hook shown, no fish in pain, no new fishing mechanic in slices 1 and 2.

**Stretch, not planned:** the dome's cable path to the top at sunset. It needs a walkable dome and a long exposed climb. Cut it unless the owner asks.

## 3. The leads (picture: `lead.png`)

**Bramwell.** Cinnamon coat, cream bib, a squashed canvas fishing hat and a teal knitted scarf. Slow, fussy, polite. Wants three things: a nap, a trout, the spread. When cross he sighs, folds his arms or pulls his hat over his eyes. **He never roars, never chases, never moves toward the cat faster than a stroll**, and nobody is ever hurt.

**The pikas.** Three, not a crowd. Round, grey-buff, big round ears, no tail. **Nib** (acorn cap) is the planner, **Wick** (red collar) the pincher, **Tuft** (hay-stalk whiskers) the hay stacker and look-out. They squeak "eep!" as an alarm (real pikas do call, and pile hay for winter) **[R: check]**. Real pikas live on high rocky slopes, not valley floors **[R]**: our talus is a story licence.

**The cat** is the friend of both. She helps, hides, carries the jar or lifts the latch. **The cat never eats the spread** (chocolate is poisonous to cats). She gets fish. No pose, job or toast shows her eating it, and a contract test says so.

**The spread: three PLACEHOLDER names** (the kids may pick): **Hazel Gloop**, **Scoopadoo**, **Cocoa Mud**. A web search found no spread under these names ([W](https://en.wikipedia.com/wiki/Nutella) was among the results; a light check, not a trademark clearance). The jar is plain and round with a wooden lid and a cream label with one leaf. Never "Nutella", "Yummy" or any brand.

**The locker twist.** Bramwell locked his own jar in the bear-proof locker to keep it from the pikas. The latch is made for hands, so his big paws cannot work it. The pikas squeeze in through the vent. The cat can lift the latch.

## 4. The maker and the gadgets

A made-up mail-order firm, in the spirit of the cartoon "send away for it" catalogue. **Three PLACEHOLDER names** (the kids may pick): **Bodkin & Sprocket**, **Doodad Depot**, **Oddment & Co.** A web search found no company called Bodkin & Sprocket or Doodad Depot (a "Doodad Technologies" exists), and Oddment & Co. was not searched. A first idea, "Wobbleworks", is a **real toy company** and was dropped ([W](https://trademarks.justia.com/owners/wobbleworks-inc-2748145)). Search registers properly before release.

**Logo:** a loose coiled spring inside a plain ring, in blue (on the parcels in `lead.png`). Not a star.

It marks parcels, gadgets, spare parts, the fishing basket, the jar's lid stamp and the locker's maker plate. Parcels arrive by a little parcel drone or in crates.

**Ten original things (ship 4 first: 1, 2, 7, 8).** None is a weapon or aimed at an animal.

| # | Thing | Maker | Serves | Gag |
|---|---|---|---|---|
| 1 | **Latch Lifter** (a folding arm) | firm | locker | Opens every lid in camp except the locker's, then politely opens the pikas' hay box. |
| 2 | **Nap Puffer** (self-inflating pillow) | firm | nap | Puffs until Bramwell floats a paw's width up; the pikas bounce on it. |
| 3 | **Peek-a-Trout** (river periscope) | firm | fishing | Shows only a pika making faces. |
| 4 | **Cloud Can** (shade-cloud maker) | firm | nap | Rains one small cloud on him alone, wherever he moves. |
| 5 | **Hay Trundler** (a little cart) | firm | hay | Follows the warmest sleeper and stacks hay on him. |
| 6 | **Flapper** (parcel drone) | firm | parcels | Delivers to the right place a minute after everyone has moved. |
| 7 | **Pinecone Pitcher** (catapult) | pikas, firm parts | fishing | Lobs pinecones into the fish basket as "bait". The basket fills with pinecones. |
| 8 | **Pulley Pantry** (lift up the rock) | pikas | climbing | Hoists the jar to the lookout; carries a surprised bear's hat instead. |
| 9 | **Hay-Bale Glider** | pikas | meadow | Glides one metre and lands as a very comfortable bed, which he takes. |
| 10 | **Rod Grabber** (fishing rod with a loop) | pikas | jar | Reaches for the jar; reels in Tuft. |

Bramwell's own counter-traps fail kindly: a bell on a string that only he trips; a basket over the jar that a pika wears home.

**A running gag across the game?** A suggestion only: now and then a spring-marked parcel on a doorstep elsewhere (the Den, the Market) with something silly inside. It would need its own editions line, and any collecting of them is a **save change: the owner's yes**. Do it only if children laugh here first.

## 5. The story, the cues and the jobs

### Arc: "One Quiet Nap" (four stages, one a day, matching the tour's shape in research section 4 **[E]**)

| Stage | Beats (child-sized) | Cues (cue-language doc **[E]**) |
|---|---|---|
| 1. **The Latch** | Come out of the tunnel. Walk down to camp. Bramwell is tugging the locker. A pika squeaks inside. Lift the latch. Nib runs off with the jar; Bramwell sighs, then laughs. | Call rings from Bramwell; Pillar on the camp after 20 s; Twinkle on nothing (the latch is a prompt) |
| 2. **Hay on the Pillow** | Tuft has stacked hay on the nap rock. Carry three bundles to the pikas' own hay-pile in the talus. Bramwell lies down. "Eep!" A jay alarm. He sits up; the pikas giggle; he pats the nearest one. | Twinkle on each bundle; Pillar on the hay-pile; Map pin while open |
| 3. **Fish for Two** | Walk to Falls Pool. Spot three ripples. Bramwell catches a trout; Wick borrows it. Follow Wick onto the raft and float home. Wick shares it with the cat. | Call rings from Bramwell; Twinkle on the basket; paw trail on a meow |
| 4. **The Fire Falls Picnic** | Climb the ledges to the lookout. The Pulley Pantry brings the jar up (it sticks once; the cat gives the rope a tug). The sun drops and the falls turn orange. Bramwell and the pikas share the spread, the cat has a trout, and he finally naps with three pikas on his tummy. | Pillar on the lookout; Call rings from Nib; Celebration (no gold stars) at the end |

The ending is the point: **he always ends up laughing with them**.

**The glow and the Pillar clash.** The cue language's Pillar is a soft warm-gold column **[E]**, and a glowing waterfall is nearly that. Rules: the glow is deeper orange-red with falling streaks, no Pillar is shown while it plays, and the picture check compares them (`dusk.png`).

### Cue-language moment for each gag

| Gag | Cue |
|---|---|
| Pika in the locker | Call rings from the bear (help me) |
| Jar pinched | Twinkle on the jar when it is set down; paw trail on asking |
| Hay on the nap rock | Twinkle on each bundle |
| Alarm squeak | Call rings from Tuft (decoration squeaks have no rings) |
| Trout pinched | Pillar on the raft |
| Jar stuck on the pulley | Call rings from Nib; Pillar on the rope |

### Three place jobs (existing step kinds, `src/jobs/recipe.js:8` **[E]**)

| Job | Steps | Notes |
|---|---|---|
| **Snack Safe** (the comedy job) | `listen` (squeak in the locker), `follow` (Wick with the jar), `carry` (jar back to the locker), `reach` (the latch) | A pika is back inside as the door shuts. Needs-two (optional, `?needstwo=1`): one cat holds the lid. |
| **Fish Supper** | `search` (three ripples), `carry` (basket to the raft), float, `reach` (camp) | Different ripples each day; the fish basket is a new carry item (a shared-file edit). |
| **Hay Day** | `carry` x3 (bundles to the talus), `sneak` (past the napping bear) | Waking him only earns one grumpy hat-pull; she retries from where she was. |

## 6. IP distance, checked taken together

Show facts below are from the owner's brief, my recollection, and one search summary ([W](https://en.wikipedia.org/wiki/Grizzy_%26_the_Lemmings): a bear in a cabin, a spread he eats on salmon, a tribe of about forty lemmings who steal his jars).

| | The show | Ours |
|---|---|---|
| Bear | Grizzy, a grizzly; enjoys a cabin and TV | Bramwell, a cinnamon black bear; hat and scarf; outdoors; fishes |
| Rodents | A crowd of lemmings | Three named pikas with their own habits and real animal behaviour (hay, alarm calls) |
| Home | A ranger's cabin, the ranger away | A camp in a granite valley; no ranger, no cabin, no TV, no people |
| Food | "Yummy", eaten on salmon | Our own jar; trout and spread never together; a locker is the puzzle |
| Gadgets | Zenithal, four-pointed star | Own firm, coiled-spring ring, own items |
| Tone | Fast silent chaos, the bear furious | Slow, kind, ends shared; a child-friendly bear who never chases |
| The third player | none | **The cat**, who is the player and everyone's friend |

**Honest answer [J]:** a child who knows the show will say "it's like Grizzy". That is what "type" means, and it is allowed to feel like the genre. Copying a name, look, gag or logo is not allowed, and we copy none. The residual risk is the **combination**. If a reviewer says it is too close, cut in this order: (a) gadgets down to the two pika contraptions, (b) the spread becomes a minor snack and fish carries the story. The bear, the pikas, the locker and the valley all survive both cuts.

**Banned words** (a lint row in the world's contract test): Yummy, Nutella, Zenithal, Grizzy, Lemming, Yosemite (outside the postcard), El Capitan, Half Dome.

## 7. The world tour: how a cat arrives, and why it is different

**Arrival.** The tour's balloon (the "Postcard Voyage" and its post cat, research section 4, proposed and not built **[E]**) sets down on a forest road outside. The cat walks about 8 m into a dark rock tunnel, a drip, an echo, then daylight and the whole valley. First arrival holds the view for 3 seconds with the existing camera beat. The passport stamp comes from `walks`, as every place's does (`2026-12-10-postcard-album-design.md` **[E]**).

**Against Venice** (stop 1): Venice is built, busy, water-as-street, boat-hopping between ledges. This is wild, huge and open, with one wall to climb, one lazy river and two big comic characters.

**Nearest existing places**

| Place | Likeness | Why this is not a copy |
|---|---|---|
| **Gorge** | High rock, ledges | Narrow, shaded, serious clan life, fights and borders. Here: wide, bright, one wall you look **up** at, comedy. |
| **Pines** and island | Pines, water | Dense, quiet, a gathering. No cliffs or falls. |
| **Woods** | Big trees | Camp and clan; our sequoias are six giants to marvel at. |

Also unlike the Hill Path (a gated climb, quiet), the planned Himalaya (cold and high, with flags) and Rock Canyon (warm, carved, narrow, echo play) **[E: their design docs and research]**. None has a waterfall, a reveal or a comedy pair.

### The trio of American landscapes

- **Against the desert Southwest** (sibling draft "Long Shadow Flats", read uncommitted on this box **[E]**): red, dry, flat, huge sky, weather you watch. Ours is green, wet, walled and funny. **Keep separate.**
- **Against Arches**: its design was not available to me; from the brief, red-rock arches. Different from ours for the same reasons. **Keep separate.**
- **Merge:** if any two become one world it should be **Southwest and Arches** (two zones: same palette, ground, plants and animals, built once). The Southwest draft recommends the same. This valley shares neither palette nor kit with them, and putting it in one world with them would mean building two art sets inside one download ceiling.

## 8. Budget, size, switch, save

### Triangles and meshes (all est.; slice 1 measures)

| Thing | Triangles | How |
|---|---|---|
| Ground, river, paths | 6,000 | one vertex-coloured heightfield and ribbon |
| Long Face, ledges | 3,500 | merged paint bucket |
| Split Dome and ridges | 1,500 | non-casting bucket |
| Falls, mist, rainbow | 600 | few transparent planes; one animated mesh |
| 6 sequoias, about 60 pines | 12,000 | merged tree buckets, instanced pines |
| Camp, locker, parcels, overlook, tunnel | 5,000 | merged paint bucket |
| Talus, grass, flowers | 6,000 | merged |
| **Built world** | **about 34,600; row about 39,000 with the usual +12%** | |
| Live animals (bear 1,500, 3 pikas 1,500, 2 deer 1,600, jays and marmot 800, raft and gadgets 1,500) | about 6,900 | counted by `test/lifebudget.test.js` |

Row target in `test/fixtures/area-budgets.json`: **8 meshes, 3 casters, 39,000 triangles**. Compare Snowville 6 / 3 / 47,400, Jungle 9 / 4 / 55,900, Reef 25 / 2 / 46,200 **[E]**. The game is draw-call bound, not triangle bound (`docs/VISUAL-PASS.md` section 0 **[E]**), so the mesh count matters most. Mist is the iPad 7 risk: few planes, off on the lite rung and still in reduced motion.

### Size and start-up

A **staged** lazy world (`STAGED_AREAS`, stage ceiling 65 kB, total 150 kB, `scripts/buildjson.mjs` **[E]**): landing (ground, wall, falls, overlook, camp) and a life-and-story stage. Estimate 50 to 70 kB gz in all (est.). Start-up: recorded 625.93 kB with 0.5 slack (`test/fixtures/startup-kb.json` **[E]**). Slice 1 adds one switch line (under 0.1 kB, est.); the map slice adds catalogue, walks, region and map rows (under 0.4 kB, est.). `npm run headroom` decides.

### Switch, manifest, editions

`?granite=1` first, from the world generator: `node scripts/newworld.mjs --id granite --name "Granite Valley"`. The generator is on branch `new-world-hollow-layout`, **not yet merged** (PR #560) **[E]**, so slice 1 waits for it. It writes a `STAGED_AREAS` row, loader, switch, contract test, a `world-granite` editions line and a manifest row with no map, jobs or save. The final rows (**not added by this PR**):

```json
{"budget":"staged","flag":"granite","gate":null,"id":"granite","jobs":"src/jobs/places/granite.js","map":{"node":"granite","table":"GATE_PLACES"},"modules":["src/world/granite.js"],"nameKey":"CATALOG.areas.granite.name","region":"wild","storyPlace":true,"storyRecord":"granite","walksKey":"granite"}
```

```json
{"id":"place-granite","kind":"place","desc":"Granite Valley (Bramwell and the pikas, the ledge climb, the meadow float)","area":"granite","switches":["?granite"],"default":"off until the owner has seen the pictures; then on","status":{"web":"on","ios":"on","android":"on","board":"on","family":"on","swift":"missing"},"note":"swift: not started (needs the climb, the raft and the bear)"}
```

How the tour gates and sells a stop is not decided; the `map` row may change to the balloon marker.

### Save keys

| Key | When | Status |
|---|---|---|
| area id `granite` (`CATALOG.areas`) and `walks.granite` | map slice | approved in principle (owner, 2026-12-09) |
| `STORY_PLACE_IDS` `granite`: which stage is done | story slice | approved in principle (same) |
| job records naming the new place; its Winter Lights entry | story slice | new keys under a new area id; the session checks them against `docs/save-format.md` |
| Collecting parcels, gadget keepsakes, a found outfit (Bramwell's hat), the kids' chosen names | not planned | **save change: the owner's yes** |

## 9. Slices (lane L8 d): one job each

| Slice | What | Weight | Done when | Needs the owner |
|---|---|---|---|---|
| **1. Layout** | Generator, then the ground, wall, falls, dome, overlook, grove, camp, ledge ramps; the never-stuck flood; budget row | **3** (about 4 days) | Walkable at `?granite=1`; phone and desktop pictures show a **huge** wall | The look check; the names |
| **2. Life** | Bramwell, pikas, deer, jays, marmot, the float, the climb's hops, the locker latch, 4 gadgets, mist and dusk glow | **4** (about 5 to 6 days) | Gags play on pad and phone; the "bear never scary" tests pass | IP position (section 6) |
| **3. Story** | Catalogue, map, walks key, the four stages, three jobs, cues, postcard (sourced), words in both sets | **4** (about 6 to 7 days) | A child finishes it; all gates green | Merge of the saved keys after his review |

Contract rows live in `test/granite.contract.test.js`: every free point reachable from the overlook; the ledge never drops her; every "Hop off" spot free; the cat never eats the spread; spread and trout never in one scene; Bramwell keeps 1.5 m from the cat and never outpaces a stroll; banned words absent; reduced motion holds the glow, mist and drone still. The flat-trace fixtures stay byte-identical.

## 10. Attacks and answers

1. **"It is Grizzy & the Lemmings with the labels changed."** The strongest attack. Section 6 says how ours differs and admits the combination stays recognisable. Cheap exits are listed. The owner decides.
2. **"The big wall will look like a row of grey boxes."** The mock-up does. Slice 1 must give it cracks, streaks, colour bands, ledges, tiny pines for scale and haze. If it still reads as small on a phone, stop (verdict point 4).
3. **"It teaches that bears and human food are fun."** A real concern: the real park's whole message is the opposite. Bramwell eats only his own parcel food, the cat never feeds a wild animal, and the postcard states the rule. If that is not enough, he stores a nut paste and the chocolate goes; ask the owner.
4. **"Chocolate is bad for real bears too."** I believe so **[R: check]**. The spread is a cartoon food; the postcard says real bears must never eat people food.
5. **"Climbing a cliff is scary or copyable."** It is 7 m, ramps with lips, no fall, no ropes, no jumps. No picture looks straight down.
6. **"Ten gadgets is a toy box."** Ship four, each tied to a gag in the arc. Add more only if laughed at.
7. **"The bear and pikas need real animation."** Yes, this is the biggest cost: a sitting, lying and strolling bear rig with no walk cycle fancier than a sway, and hopping pikas. If slice 2 overruns, the bear mostly sits.
8. **"Low replay after the fourth day."** Honest: partly. Jobs vary the ripples, jar hiding spot and gag order by day; the glow comes every dusk.
9. **"Another big world while others are unbuilt."** There are many design drafts. This one should wait behind Venice and Harvest Hollow (the research's own order **[E]**).
10. **"A compressed valley is not Yosemite."** Right: it is inspired by, with our own name. A parent will still recognise the wall, the dome and the falls, which is what the owner asked for.

## 11. Decisions for the owner

- **D1.** Names: valley, bear, pikas, spread (three offered), maker (three offered). Let the kids pick; check the picks before use.
- **D2.** IP: as designed, or with the trim in section 6; and whether a lawyer looks before a store release.
- **D3.** Merge Southwest and Arches (recommended), keep this one separate (recommended).
- **D4.** Build order: after Venice and Harvest Hollow (recommended).
- **D5.** The cross-game parcel gag: no for now (recommended).

## Not verified

The sibling Arches design (not available); Native homeland names, bear species, pika behaviour and chocolate's effect on bears (recollection); trademark registers for any proposed name; the chunk size, triangle counts and camera framing (slice 1 measures them). The web facts were read as search summaries only.
