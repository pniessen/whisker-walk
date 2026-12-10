# The Night Museum (a small city museum after closing time): design and honest verdict (design only, 2026-12-10)

Lane E7 (future world planning), job `world-plan-night-museum`. Docs and flat picture pages only: nothing in `src/`, `test/`, `features/` or `scripts/` changes. Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck, nothing scary. Tags: **[E]** read in code or a doc this session (file named), **[J]** my judgment, **(est.)** an estimate to be measured. Pictures: `tools/verify/night-museum/*.html` (flat HTML/SVG, in git); the PNGs they make are gitignored (`.gitignore:76`) and named in section 14. They show composition, sizes and mood, **not the game's renderer** and not final art. Form follows `2026-12-09-paris-design.md` and `2026-12-09-sunset-savanna-design.md`.

**Names and facts that are not mine to settle.** "The Night Museum", "Ledger" (the museum's cat), "Crumb" (the mouse), "Wisp" (the moth) and the id `museum` are working names. Any real-world fact (section 6, the postcard line) is my recollection and **must be checked against a reliable source before it goes in the game**.

## OWNER READ REQUIRED BEFORE ANY BUILD

Nothing below is built, and **no build job (slices M1 to M3) may start** until you have read this block and answered it. Five things are yours:

1. **The verdict (D1).** Recommended: **build with changes**: small, three spaces first, after the worlds already ahead of it in the ladder (`whisker-walk-world-ladder`), never first. If you would rather spend the weight on a world with a bigger new verb, **do not build** (section 0).
2. **A skeleton in a children's game (D2).** The design makes it a friendly, long-necked plant-eater with a smile, painted eyes and a nodding head (section 7). You know your children: say if *any* skeleton is wrong for them. The fallback is a **dinosaur made of cloth and wire, an "armature"** (no bones at all), at no extra cost.
3. **A person in the cast (D3).** The night guard is the one person, and the story's ending needs him or her (the saucer of milk). Earlier worlds went animals-only (Paris D2). A cat world with a kind adult in it is your call.
4. **The save change (D6, section 9).** A `walks.museum` key and one story record are **proposed here and never applied**. They are a save change and wait for your yes (`CLAUDE.md`, "Pull requests and merging"). Slices M1 and M2 need no save at all.
5. **Where the door is (D4).** Which street the museum's side door opens from (proposal: the Neighborhood, a big stone building, behind `?museum=1` only at first).

Everything else is a default. Privacy and legal wording are not touched. No live database is touched. The 720 kB start-up ceiling is not touched (section 8).

## 0. Verdict: **build with changes**, small, and not before the tour's first stops

**What is genuinely new** (checked against the code and the earlier designs, section 2): a *whole building at night* where the child **tidies**; a verb nothing in the game has (**nudge it home**); and the one mood no world has (indoor, quiet, silver-blue moon through glass with warm lamp pools). **What is reuse:** doors, indoor wall and level hiding from the Old House, glow pools from the Rooftops and Den, a find-at-a-point from the Market, a person figure, the cue language.

**The honest scoring.** Distinct 4 [J] (a new verb, a new mood, a new shape: a ring of halls); Value 3 [J] (a place to explore and a task a seven-year-old can finish; low replay, as with every walk-scoped story); Effort M (about 8 weight, section 11). The risk is not the content, it is **the verb on a phone**: a pushed object is the first thing in the game that is neither carried nor leapt. I answer it by making the nudge **not physics at all** (section 4) and by making slice M1 the proof.

**The verdict: build with changes.**
1. **Small first**: slice M1 is **four spaces and one puzzle** (foyer, atrium, dinosaur hall, tea room; the egg and the saucer), about 27,000 triangles (est.). If the nudge does not feel good with two children, we learn it for 3 weight, not 8.
2. **No physics.** Each odd-one-out slides along an authored guide line to its outline. It cannot jam, fall, roll under something or leave its room (section 4).
3. **A bright night.** No black anywhere; moonlight is lilac-blue and light; no shadows from the skeleton; no flicker (section 7).
4. **Order**: after the tour's first stops and the worlds the ladder has ahead of it; **never first**.
5. **The cheaper cut, if the owner says "not a whole world":** put **one hall**, the dinosaur hall with the egg, behind a door in an existing building (the Old House's front is the nearest model) as a **side room**, no new world, no new map circle. It keeps the verb and loses the mood. I rate it a fair alternative (D1).

**Do not build** if the owner would rather spend the weight on a world with a new *way of moving* (the Wall's relay, the Terraces' climb): the Night Museum adds a new verb and a new mood but **no new way of moving**.

## 1. The world in one paragraph

After closing time a small city museum is quiet. The night guard has gone to the tea room to make tea, and the cat has the halls. A long-necked dinosaur skeleton stands in the big hall under three tall windows; a gallery of four little rooms has one picture frame in each; a clock room has a great brass clock that has stopped for want of one small cog; a hall of painted wooden birds has a lamp lit in every case; and in the middle a glass atrium lets in a pool of moonlight. In every hall **one thing has been moved**, by the mice, who are the night shift and cannot lift it. The cat **nudges each one home**. When the last is home the clock chimes, the atrium fills with moon, the guard comes back with his or her tea, finds everything tidy, believes it was the mice, and leaves a **saucer of milk**. The cat curls up in the moon patch. That is the whole night, about 12 to 15 minutes (est.), and the cat is never chased, never told off and never late.

## 2. How it differs from the nearest places, and from the Postcard Album

| Nearest | What it shares | Why the museum is not a copy |
|---|---|---|
| **The Old House** (a home; the east wing, `2026-11-22-old-house-wing-design.md`) | indoor rooms, doors, hidden levels, lamp glow **[E]** | The House is **a family's home**: soft furniture, naps, a secret room found by discovery, rooms at human scale. The museum is **a public building built for exhibits**: huge halls (the skeleton is 18 m, the atrium 9 m high), a **ring of halls round a hub** instead of a house of split levels, and a job to do (tidy), not a home to know. The House's questions are "what is behind that?"; the museum's is "what does not belong?". I grepped the specs for "museum" on 2026-12-10: **no spec uses the word**; the wing design has only a "covered gallery" stair, so the brief's note on a museum-like room does not reproduce. **[E]** |
| **The Greenhouse** (a glasshouse, the Palm House; 80 x 72 m, `greenhouseplan.js:13`, registered `areas.js:68`) | glass roof, a moon/sun through it, a hub with wings **[E]** | The Greenhouse is **living and green**: plants, butterflies (`greenhousebutterflies.js`), water, a steamy mood, a day place. The museum's glass is **one atrium**, the rest is **stone floors, wood, brass and painted rooms**, nothing grows, and it is **night**. |
| **Rooftops** (outdoor, vertical, tiled levels, leaps) | night and lamp glows (Rooftops flicker, `ROF-1`) | The Rooftops are **outside, high and about leaping**; the museum is **inside, flat and about nudging**. No climbing at all. |
| **Market Square** (42 x 44 m, a crowded open-air room of stalls, six missions, find-at-a-point `marketfinds.js`) | a find-at-a-point, a lived-in clutter | The Market is **daylight and busy** with people; the museum is **empty and hushed**. The market's moves are *find* and *carry*; ours is *nudge*. |
| **Bonebrook Valley** (research idea, `2026-12-08-world-pack-ideas.md:65-71`, not built: dinosaurs *outdoors*, dig and carry bones to a museum *tent*, "the den's museum corner") | dinosaurs, a museum word | Bonebrook is **outdoor and about digging**. If it is ever built, our skeleton is the *finished* thing that its bones would join, and the two can share one model. They do not compete: a verb of **digging** against a verb of **tidying**. |
| **The Postcard Album** (`2026-12-10-postcard-album-design.md`: one true fact and one "look for this" per place, in the passport) | a fact per place; a thing to look for | See below. |

**Could a museum label do the Postcard Album's job?** Partly, and that is a feature, not an overlap. **[J]** The album is *about the places you have been*, opened from the Journal; a museum label is *in the place*. The two do not need to choose: the museum's four halls give the album **four honest "one true facts" for one place** (a long-necked plant-eater; a pendulum; hollow bird bones; a painter's colour), each already carried on a **picture label** (a drawing and at most one short line) that the cat can sit at. The rule I would keep: **the labels are optional and never part of the puzzle** (the puzzle is reading-free, section 4); and **the museum's postcard reuses one label's line**, so there is one source of truth. If the album is not built, the labels still stand alone as scenery. If the museum is not built, the album loses nothing. Facts to verify are in section 6.

## 3. Layout (picture `plan.png`)

**Size: 64 x 52 m (est.)**, bounds x -32..32, z -26..26 (x east, z south, north is -z), a walkable floor of about 3,330 m2. **Against the Reef's 96 x 84 (8,064 m2) that is 41 percent**; the Greenhouse is 80 x 72 **[E]**. Indoor places feel larger than their floor; the Old House is far smaller than either. The plan is a **ring of halls round the atrium**; a corner bit (the north-west and north-east, 23 x 12 m each) is outside wall and not walkable.

| Space | Where (x, z), size | What is in it | Doors |
|---|---|---|---|
| **Foyer** (spawn at x 0, z 22) | -10..10 by 14..26, 20 x 12 | the guard's desk and chair, a coat stand, a warm lamp, a rug; the front door (shut, never opened) | N to the atrium; W to the bird hall; E to the tea room |
| **Glass atrium** (the hub) | -11..11 by -6..14, 22 x 20, **9 m high** | a glass dome, a round **moon patch** on the floor (the nap spot), four brass lamps at the four doorways that light as each hall is put right, a dry fountain basin with a bench | S foyer, W dino hall, E gallery, N clock room |
| **Dinosaur hall** | -32..-11 by -14..14, 21 x 28 | the skeleton (18 m, on a low plinth ring, **the cat can walk between its legs**), three tall windows, an empty **nest plinth** with a painted outline, a picture label | E to the atrium; S to the bird hall |
| **Gallery** (four rooms) | 11..32 by -14..14, 21 x 28, four rooms 10 x 14 | one coloured room each (blue sea, yellow sun, green meadow, pink flower), **one frame per room**, a bench each | W to the atrium; rooms join round a small hub |
| **Clock room** | -9..9 by -24..-6, 18 x 18 | the great gear clock on the north wall with a gap in its gear window, two pendulum clocks, a brass compass tile | S to the atrium |
| **Hall of birds** | -32..-11 by 14..26, 21 x 12 | eight lit cases of **painted wooden birds**, step stools, a bench | E to the foyer; N to the dino hall |
| **Tea room** | 11..32 by 14..26, 21 x 12 | the kettle and a hob, two armchairs, a radiator with **Ledger asleep**, a window, the **saucer's mat** | W to the foyer; N to the gallery |

**Never-stuck:** every doorway is **3 m wide** (the cat is 0.6 m; the Old House's passages are the tightest in the game); there are **no stairs, no drops, no water**; the halls form a **ring** (atrium -> dino hall -> bird hall -> foyer -> tea room -> gallery -> atrium) so no hall is a dead end; every wall, case, plinth and bench is a **solid collider with its own footprint kept 1.2 m clear of every doorway**; the egg's, cog's, wren's and painting's **guide lines** and **homes** are kept clear of all of those. The spawn (x 0, z 22) is **15 m clear** of the first odd-one-out (the egg at x -12, z -2).

**Light** (see section 7 for the rules): hemisphere ambient set so no surface is below about 35 percent lightness; **lamp pools are additive floor quads, never real lights**; moon is a **bright, lilac-blue** shaft; no shadows from the skeleton.

**The horizon:** none to draw. Every window looks onto a **painted city card** in soft haze (a few rooflines, a church-clock-sized round clock face, a moon); it is a backdrop, **never reachable**. About 120 triangles (est.).

## 4. The signature verb: **nudge it home** (and its loop)

**The thing a child does.** In each hall *one* exhibit is **out of place**. It **twinkles** (the game's take-it cue: a small golden sparkle, `2026-12-08-cue-language-design.md`) and its **home** is a painted **dashed outline** on the plinth, wall or floor. The child walks into it, or **presses the paw button beside it**, and it **slides a little way** along a soft guide line, with a small scrape and a mouse's squeak of effort. A few nudges and it settles into its outline with a **click, a chime and a glow**, and **that hall's lamp in the atrium lights**. **No words are needed**: the question is "does it match the outline?", which a six-year-old can answer.

| Hall | The odd one out | Its home | What "home" does (the reward you hear and see) |
|---|---|---|---|
| Dinosaur hall | a speckled **egg** on the floor | the empty **nest plinth** | the skeleton's head **nods once** and its jaw smiles; a long soft low note, never a roar |
| Gallery | the **green painting** (a meadow), leaning in the pink room | the empty **hook in the green room** | all four frames **glow once**; a small bell run |
| Clock room | a **small brass cog** on the floor | the **gap in the great clock's gear window** | the gears **turn**, the hands sweep once, a **soft chime** (not a bong) |
| Hall of birds | a **wooden wren** off its branch | the empty **perch in the third case** | every case's lamp **brightens**, the birds **chirp once**, softly |

**The loop** (per hall, about 2 to 4 minutes, est.): arrive -> glimpse (a 3-second camera beat on the odd one, the jobs' glimpse pattern `src/jobs/glimpse.js` **[E]**) -> go to it (Twinkle; a Pillar of light if she has not moved in 20 s, the cue language's rule) -> nudge, nudge, nudge -> click -> the hall wakes up -> the atrium lamp lights -> a mouse cheers. **Any order**, any hall first. **No timer, no count shown on screen, no penalty.**

**Why it is not a physics puzzle (the design's key decision).** Each odd-one-out has a **polyline guide** from its start to its home (3 to 6 points, 4 to 12 m long), authored in the plan, and a **tolerance of 0.6 m** to either side. A nudge moves it **0.8 to 1.2 m along the line**, not in the push direction, so **any push moves it the right way**. It **cannot be pushed into a wall, a corner or another exhibit**, because it never leaves its line. If left alone for 90 s the **mice give it a shove** and it advances one step by itself: the `TWO_GIVE_UP` pattern of `src/jobs/needstwo.js` **[E]** (a moment that waits 90 s and then lets the job go on, so nobody is stuck). **Two cats**: either cat's nudge counts, and both nudging together is just faster (a nudge by the second cat within 1 s adds 50 percent); **a solo child is never slower than a pair by more than a minute**. **[J]** The verb is a new tiny module (a pure `museumnudge.js` model: `advance(state, push) -> state`), no change to the carry code.

**Replay.** Each hall holds **two or three candidate odd-ones-out** (the egg or a *toe bone*; the green frame or the blue; the cog or the pendulum's weight; the wren or the robin) and **the day picks one** (`dayIndex % n`, the jobs' daily-variation rule, `whisker-walk-area-jobs` memory), so the same hall is a different small question on the next visit. This is **modest** replay, honest about it (section 13, item 6).

**What the older child gets.** A second, optional layer for the 11-year-old and no one else needs it: the **mice's tiny doors**, six of them in skirting boards, each a find-at-a-point (`marketfinds.js` pattern **[E]**) with a scrap of cheese or a button; **six of six lights a small lamp in the foyer**. No reward but the lamp. **[J]**

## 5. Life: the guard, the mice, a moth and a night-shift cat

All **friends**. **None hunts, chases, startles or catches.** Animals follow `critters.js`-style small rigs; the guard is the game's jointed person (`src/people/`, `figure.js` **[E]**, the "lifelike people" figure).

- **The night guard** (working name: Mr. Pell; a round-faced adult in a cardigan, warm blue, a grey cap, a ring of keys; **one** person; D3). Hums. Is **in the tea room, pottering at the kettle**, in a lit window you can see from the foyer: he has "gone to make tea". He **never walks the halls** while you play (so no "being found"), turns to a **warm, round, steady** torch only in the finale, and **never** looks for or at the cat. At the end he walks in with a tray, sees the tidy halls, says (a speech line, 6 words): "The mice have been busy," and puts down the **saucer of milk** near the moon patch. He may glance at the cat and wink once; that is all the "seeing" there is.
- **The mice** (three, working name Crumb and her cousins; grey with pink ears): the **night shift**. They scurry from skirting-board door to door, carry crumbs and a bit of string, **squeak** a cheer when something goes home, and **give a shove** when you wait too long (section 4). They are **friends**: the cat can sit beside them; no `hunt` kind runs in this place (the jobs file never lists one; the kinds in `src/jobs/kinds.js` are `listen reach wade sneak carry follow lead hunt search repeat` **[E]**).
- **A moth** (working name Wisp): a soft, large, pale moth, **glowing faintly**, that circles the **nearest lit lamp**. As each hall's lamp lights, the moth moves on to it: a **free, readable "progress bar"** with nothing to read. It never lands on the cat, and is a friend. (The Greenhouse's butterflies, `greenhousebutterflies.js`, are the model for a small flier **[E]**.)
- **Ledger, the museum's own cat** (the **night-shift cat**; a round grey tabby, spectacle-ish markings round the eyes, a bell with a tiny brass key): asleep on the tea-room radiator at the start. He **wakes at the finale**, stretches, and **walks the cat to the atrium** and sits in the moon patch beside her. He is gentle and a little dry; speaks in short lines (a purr, a "mrrp"); he does not need words.

## 6. The story: three steps, told alone

Shape per the cue language (`2026-12-08-cue-language-design.md`: Twinkle = take, Pillar = go here at 20 s without progress, Call rings = someone calls, one Map pin while a step is open, a Celebration is round confetti and **never gold stars**). Stories run **alone** (never in a room); the **puzzles** may be done together. Each step is under about 5 minutes. **Meow is asking.**

| Step | Name (child words) | What happens | Cues | Beat |
|---|---|---|---|---|
| 1 | **The kettle clicks** | The cat slips in at the side door. The guard hums off to the tea room: *click*, a kettle. A mouse waves from the foyer, points at the dino hall: **one egg is out of place**. The cat nudges it home. The skeleton **nods**; **the first lamp lights** in the atrium. | Call rings from the mouse; Map pin on the dino hall; camera beat on the egg; Twinkle on the egg; Pillar at 20 s | Curious, a little giggle |
| 2 | **Three more things** | Three more halls each have one thing moved. Any order. As each goes home, **the moth moves on** to the next lit lamp. | Twinkle on the current one (the nearest to her); the moth is the guide | A quiet tidy, a small chorus of chimes and chirps |
| 3 | **By morning** | All four lamps lit: the atrium **fills with moon**, the clock chimes, **Ledger wakes** and leads the cat to the moon patch. The guard comes in with a tray, sees tidy halls, says "The mice have been busy", and **puts down a saucer of milk**. The cat laps and curls up. A stamp lands in the passport. | Pillar to the moon patch; Map pin on the atrium; a **Celebration** (round confetti); the stamp | Warm, proud, sleepy |

**Postcard line (verify first):** a candidate fact per hall, **none checked** (the Postcard Album's rule, `2026-12-10-postcard-album-design.md:5`: every fact marked "verify before use"): (a) *long-necked plant-eating dinosaurs had hollow-ish bones that kept them light* (check "hollow-ish": air spaces in vertebrae); (b) *a pendulum clock keeps time because a pendulum swings at a steady pace* (check wording: it is approximately true for small swings); (c) *many birds have hollow bones* (true as I recall: verify wording); (d) *old paintings were made from coloured earth and plants* (verify). **One** is chosen and read by a person for the label and the postcard. **No quiz.**

## 7. Wording and warmth: no scares (the rules this world is built to)

**Banned words, scanned in every string this world adds** (the winter and Summer Splash scan, `2026-12-09-summer-splash-design.md:50`): `scary, dark, lost, trapped, hurt, dead, grave, haunted, fight`. **Added for this world:** `skeleton`, `ghost`, `spooky`, `creepy`, `bones` (as a line the child reads; the thing is called "the long-neck" or "Bonnie", never "the skeleton"; the picture label shows a drawing, not the word), `stuffed`, `specimen`. **Words we use:** tidy, home, tea, moon, lamp, night shift, hush, sleepy, soft, "the mice have been busy". The word "night" is fine; **"dark" is never the way the place is described** (the Summer Splash rule: a dusk "stays warm and bright", `:50`). Both word sets (`src/clanwords.js`, `src/offclanwords.js`) get every string, with a scan test as the Summer Splash design does **[E for the scan; J for the new list]**.

**How the place avoids "dark" and scary shadows:**
1. **Value floor.** Nothing in the museum is below about 35 percent lightness: the floors are honey wood (#e5c79a), the walls cream, peach and soft colours, the ceiling a warm cream. **There is no black** (not even in a corner or under a plinth). The moon is lilac-blue **#b9c6ec to #e8e2f6**, a *sky*, not a void (picture `atrium.png`).
2. **Lamp pools, not shadows.** Light comes from **round warm pools** (additive floor quads), **hall by hall**; **shadow casting is off in the halls**, so nothing looms and the skeleton throws **no long shadow** across the floor. (This is also the cheaper choice for the iPad 7, which is graphics-bound; section 8.)
3. **Moonlight is a feature.** Tall windows put **pale lilac-blue floor shafts** on the boards; the moon patch in the atrium is a **bright cream disc**. It is lit, not dim.
4. **No flicker, no flashing.** Lamps and glows are steady; under reduced motion they are frozen; no bulb "dies", no light goes out behind the cat.
5. **No jump scares and no sudden loud sounds.** The chime is **soft**; the clock **does not tick loudly** (a quiet tock, off under reduced sound); the "nod" of the skeleton is slow (about 1.2 s, eased).
6. **No chasing and no catching.** The guard never walks the halls, never looks for the cat, never "finds" it. The mice are friends. Nothing can fail.
7. **No fall, no trap.** No stairs, no drops, no water; every doorway 3 m; a ring of halls with no dead end; the egg and the other three can never jam (section 4).
8. **No countdown.** "By morning" is a **story beat**, not a clock: the child can take an hour.

**Why the dinosaur skeleton is friendly here** (picture `dino.png`), and **a skeleton is not spooky** because: (a) it is a **long-necked plant-eater**, the oldest picture of a gentle giant; **no jaws of sharp teeth are drawn** (blunt peg teeth, or a closed smile); (b) it has **big, round, painted eyes** in a skull that is a **friendly shape** (a long, horse-like head), and **a smile**; (c) it is **cream and ivory against a warm wall**, never grey, never against black; (d) it is **big the way a tree is big**, and **the cat can walk between its legs**, which makes it a tunnel and a toy, not a looming thing; (e) it **nods** when the egg is home, so it is **a friend who is glad**, not an object; (f) it has a **name** (working name "Bonnie") the mice use, and **no "bones" wording** (above); (g) the only other animals in the museum are **painted wooden birds**, not taxidermy, with **bright round eyes** and warm lamp-lit cases, so **nothing in the place was once alive and looks it**; (h) the lamp under it lights from below in **gold**, so the head looks **down kindly**, not down from a dark ceiling; (i) the owner may choose a **cloth-and-wire dinosaur** instead (D2), a free swap.

## 8. Cost: triangles per space, meshes and start-up (est., to be measured)

**Rows for scale [E]**: from the Old House wing design (`2026-11-22-old-house-wing-design.md`, "Facts measured today"): the House's worst spot is **308 meshes, 171 casters, 63,292 triangles** against a ceiling of **450 / 380 / 70,000**, and it hides levels and furniture out of view; from the Paris design: Seaside 34,900, Market 62,000, Roofs 70,000, Fair 80,000 triangles; start-up **625.93 kB** (`test/fixtures/startup-kb.json`, slack 0.5) against **720** (never raised).

**My plan (est.)** by space, triangles built:

| Space | Triangles (est.) | Notes |
|---|---|---|
| Shell (floors, walls, doorways, ceilings, windows, skirting) | 4,500 | merged by material |
| Foyer + tea room (desk, chairs, kettle, hob, radiator, two armchairs, saucer) | 5,500 | slice M1 |
| Glass atrium (dome ribs, glass, basin, bench, four lamps) | 7,000 | slice M1 |
| Dinosaur hall (the long-neck ~90 pieces at ~64 = 5,800; plinths, windows, nest, label) | 11,500 | slice M1 |
| Gallery (four rooms, four frames, 12 small filler frames, benches, ropes) | 8,500 | slice M2 |
| Clock room (the gear clock, two pendulum clocks, compass tile, gears) | 7,500 | slice M2 |
| Hall of birds (eight cases at ~130 = 1,040; 40 birds at ~70 = 2,800; stools, bench, hall) | 9,500 | slice M2 |
| Life (guard figure, three mice, a moth, Ledger) | 1,500 | |
| **Built total** | **about 55,500; +12 percent (the budget file's ruling) about 62,000** | |

**Slice M1 alone** is shell 2,000 + foyer/tea 5,500 + atrium 7,000 + dino 11,500 + life 1,000 = **about 27,000**, +12 percent about **30,200**.

**Proposed new rows to measure and record** (the Moon's format, `scripts/recordbudgets.mjs`): area ceiling **meshes 260, casters 120, triangles 62,000** and, as for the Old House, **rooms out of view are hidden**: the worst-spot (the atrium, with its four doorways) is about **28,000 triangles and 140 meshes** (est.), far under the Old House's 63,000. **Casters are few on purpose**: **shadow casting is off in the halls** (section 7), so the iPad 7 (graphics-bound; `whisker-walk-perf-cpu` memory) is not the problem. **No point lights at all** (moon is a baked shaft, the lamps additive quads); one hemisphere light and one soft directional.

**Start-up growth: 0 kB.** All of it is a lazy chunk behind an `AREA_LOADERS` line (`src/world/areas.js`) and the area-chunk ceiling (`AREA_GZIP_CEILING_KB`, 110, `scripts/buildjson.mjs`). The flag module (`src/museumflag.js`, the Moon's `moonflag.js` copy) and one boot line are **well under 0.1 kB** gzip. The chunk, est.: plan and shell 4 kB, atrium and dino hall 5, foyer and tea 2, gallery, clock and birds 6, life 3, words 1.5, story 2, nudge model 1: **about 25 kB gzip**, far under 110. M1 alone about 14 kB. **Not a staged world** (`budget: "area"`).

## 9. The save-id and ?switch PROPOSAL (never applied by this PR)

**Nothing here is added. It is what the slices would add, for the owner's read.**

| Change | Slice | Status |
|---|---|---|
| World id **`museum`**; flag module `src/museumflag.js`; switch **`?museum=1`** (off by default; flag only, no catalogue row, no map circle, no gate) | M1 | not a save change; **proposal** |
| `features/worlds.json` row (budget `"area"`, flag `"museum"`, gate null, jobs null, map null, region `"other"` for now, storyPlace false, walksKey `"museum"`); each missing table line is a `KNOWN_GAPS` entry **with a written reason** in `test/worldmanifest.test.js` | M1 | **proposal** (`docs/new-world.md`) |
| `features/editions.json` line (below) | M1 | **proposal** |
| `defaultState().walks.museum` (`src/progsanitize.js`; without it the walk count becomes `NaN`, `docs/new-world.md`) | M3 (a flagged world that counts no walks needs none in M1, M2) | **save change: the owner's yes** |
| `STORY_PLACE_IDS` entry `museum` (`src/placestory/save.js`) and its story record | M3 | **save change: the owner's yes** |
| The tidy state of a night (which hall is home, which odd-one-out was picked) | never | **walk-scoped, in memory only: no key**; the day picks the odd-one-out by `dayIndex` |
| Mice doors, a keepsake, a collar (a "key on a ribbon"), a den item | not planned | **save change: the owner's yes** each |
| The Postcard Album page | the album's | **derived from `walks.museum`: no extra field** |

Draft editions line (modelled on `den-upstairs`, Paris section 11):
```json
{"id":"place-museum","kind":"place","desc":"The Night Museum: a small city museum after closing time; nudge each hall's one moved exhibit home","area":"museum","switches":["?museum"],"default":"off; ?museum=1 turns it on","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not started; flagged slice, no catalogue row"}
```

The format number moves by the one approved change (`docs/save-format.md`); **the flat-trace fixtures (`test/fixtures/flat-trace.*.json`) stay byte-identical** in slices M1 and M2 (the place is reachable only by its flag) and M3 follows the owner's rule for approved save steps (the new keys entry is the previous one byte-for-byte plus the new keys; full suite green; the owner has the pictures; HQ re-records the flat-trace after a field-by-field check, never the builder).

## 10. How a cat gets in (a proposal; D4)

A **side door the guard left on the latch**: the museum is a **big stone building on a street of the Neighborhood** (the nearest model for a door into a built place is `OLD_HOUSE_FRONT`, `src/world/oldhousefront.js:49`, the door into the Old House **[E, line cited by the brief; not read in this session]**). At first the door exists **only with `?museum=1`**; later a **teleport-gate** pair (`gate: "tele"`) or a map circle, the owner's call. The first-visit glimpse (`src/jobs/glimpse.js`) runs **the atrium's moon -> the long-neck's head -> the kettle's steam**.

## 11. Slice order (each slice is one job, one pull request, behind `?museum=1`, ending with a picture sheet from the real renderer)

Weights: 1 = about a day, 2 = two days, 3 = three to four, 4 = a week (the scale of the Paris design). Total **8**.

| Slice | What | Weight | Done when |
|---|---|---|---|
| **M1. Layout** (the smallest first slice) | From the world generator (`scripts/newworld.mjs` if merged, else `docs/new-world.md` by hand): `museum.js` and `museumplan.js` (the pure plan), the **shell, foyer, atrium, dinosaur hall and tea room** only; the long-neck, the nest plinth, the **egg and its guide line**, the pure `museumnudge.js`, the **saucer's mat**, hall-hiding by room, the lamp pools, the flag, loader, entry-module, manifest row, `KNOWN_GAPS`, editions line and budget rows; the **never-stuck flood**, the nudge model test and the budget measure. **No save.** | **3** | walkable end to end; the egg goes home with two cats and with one; a picture sheet (desktop and 390 x 844) |
| **M2. Life** | The **gallery, clock room and bird hall** and their three odd-ones-out and rewards; the guard (in the tea room), three mice, the moth, Ledger; the mice's doors; sound (a soft chime, tock, birds, a kettle; no music cue of its own); reduced motion; lite rung; the daily pick | **3** | all four halls finish on keyboard, pad and phone; a film |
| **M3. Story** | The three steps, cues and words in both word sets, the banned-word scan, the arrival glimpse, the guard's finale and the saucer, the postcard line (once sourced), the story record and `walks.museum` (**the owner's yes**, section 9) | **2** | a child can finish the night; one iPhone run |

## 12. Test plan (pure Node, no browser; the Paris and Wall models)

1. **Never-stuck flood** from the spawn over every hall: every free point reachable; every doorway 3 m wide at the 0.6 m cat radius; every odd-one-out, home, lamp, mouse door and the saucer's mat reachable; **no pocket** with a single exit narrower than 3 m.
2. **The nudge model:** `advance` is finite for NaN, negative, huge and fractional pushes; **monotone** along its guide line; never leaves the polyline (distance bound 0.6 m); the **90 s shove** advances one step; reaching the home is idempotent; two cats at once never overshoot.
3. **A seeded random-walk bot** (200 seeds, 300 s): always on a free spot; every hall can be finished **in any order**; the story can finish.
4. **Bright night:** a test reads the plan's palette and fails on any colour under the 35 percent floor; and fails if any mesh in a hall has `castShadow`; and fails if a light of kind `PointLight` is added.
5. **Words:** the banned-word scan over every string, in both word sets (the Summer Splash rule); parity of the two sets.
6. **Gates:** `KNOWN_GAPS` reasons, the editions line, the budget rows, `htmlsink` (no player text near HTML), typecheck, filesize, fnlength.
7. **Not covered by any test:** whether the nudge *feels* good on a phone, how calm the moon *looks*, and whether the skeleton reads as a friend. These need the real picture sheet and the owner's eye.

## 13. Attacks on this design, and answers

1. **"A museum is a house with labels."** No: the House is a home with **split levels and a secret**; the museum is **a ring of public halls at monumental scale with a verb of tidying** (section 2). If the owner thinks the new part is not enough, they should not build it (verdict, point 5).
2. **"A pushed object is the first physics in the game."** It is **not physics**: a guide line, a 0.6 m tolerance, a 90 s helper (section 4). It cannot jam. The tests of section 12.2 prove it.
3. **"A skeleton in a children's game."** Section 7 and D2: friendly by design; a cloth-and-wire swap is free. The owner decides.
4. **"A night guard is an adult who could catch the cat."** He never walks the halls, never looks, never catches; the story ends with a saucer of milk. If the owner would rather have **no person**, the **mice leave the saucer** and the guard is a *voice* off stage and a shadow-free lit window (D3).
5. **"A dark building is dark."** It is not: the value floor, the lamp pools, the lilac moon and the shadow-off rule (section 7); the picture `atrium.png` is the test of the look.
6. **"Fun on the fifth visit?"** Honest: **low replay**, like every walk-scoped story. The day's pick changes the odd-one-out; the mice's doors are a second layer; the moth and the moon are nice to visit. This is the weak half of the stop, as in the Paris and Aurora docs. If the owner wants replay, the way is the album and the season, not more rooms.
7. **"Four halls is a lot of assets."** Slice M1 is **one hall** and one hub; M2 and M3 wait on M1's feel. That is the point of the order.
8. **"The clock room has a ticking clock."** A quiet tock, off under reduced sound; the chime is soft. A test in M2 pins the sound's gain ceiling.
9. **"Privacy and security."** No player text, no network, no HTML interpolation of anything typed, nothing stored but the approved keys. Nothing touches Supabase.
10. **"Did you verify?"** I read `CLAUDE.md`, `docs/new-world.md`, the Paris, Savanna, Postcard Album, Old House wing and Summer Splash designs, `features/worlds.json` (the Greenhouse row), `src/world/areas.js` (the Greenhouse loader), `src/world/greenhouseplan.js:13`, `src/jobs/needstwo.js` (the give-up rule), `test/fixtures/startup-kb.json`, and the research notes for Bonebrook. **Not verified:** `oldhousefront.js` and `greenhouse.js` bodies (only cited), every real-world fact in section 6, the exact size of the existing person and mouse rigs, how the guide-line nudge feels, and `scripts/newworld.mjs` (not looked for). The mock-ups are flat paintings, not the renderer.

## 14. Decisions for the owner

- **D1.** Build with changes (recommended, after the tour's first stops), take the **cheaper cut** (one hall as a side room, no world), or drop.
- **D2.** The friendly long-necked skeleton (recommended), or a **cloth-and-wire dinosaur**, or none.
- **D3.** The guard as a **person** (recommended), or the mice leave the saucer and the guard is off stage.
- **D4.** Where the door is: the Neighborhood (recommended), or elsewhere; and whether it ever gets a map circle.
- **D5.** The name: "The Night Museum" and the cast's names are working names.
- **D6.** The save change (`walks.museum`, one story record) at M3: yes or not.
- **D7.** Whether the mice's doors (a second layer for the older child) are wanted.

## 15. The pictures (`tools/verify/night-museum/`, PNGs not in git)

Each page is flat HTML/SVG at 960 x 540, rendered with `scripts/record-page.mjs --url file://<page> --out <dir> --shots main` and the headless Chrome shell. Outputs: `tools/verify/night-museum/png-<name>/main.png`.

1. `plan.html` (**plan**): the floor plan, 64 x 52 m, the ring round the atrium, the four odd-ones-out and their homes, and the size against the Reef. *Judge: is it a ring with no dead end; does 41 percent of the Reef feel right?*
2. `dino.html` (**dinosaur hall**): the long-necked skeleton as a friend, the egg and the nest plinth. *Judge: does the skeleton read as friendly; is the hall bright?*
3. `gallery.html` (**gallery**): four coloured rooms, one frame each, the green one wandered off. *Judge: is the colour match readable without words?*
4. `clock.html` (**clock room**): the great clock, the missing cog, the moth. *Judge: can a child see what goes where?*
5. `birds.html` (**hall of birds**): painted wooden birds in lit cases, the wren off its perch. *Judge: kindly drawn, nothing frightening?*
6. `atrium.html` (**the end**): moon patch, four lit lamps, the guard with a saucer, Ledger, the moth. *Judge: warm and bright at "night"?*
