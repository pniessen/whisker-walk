# Guidance audit, December 2026

Date: 2026-12-03. Docs only: no game code changed. The standard used is `docs/guidance.md`.

This audit asks one question of every step of every place story, job place, place job and villager quest: **how does
the child know what to do next?** It sorts the answer by the five guidance layers, rates each step, guesses where she
first goes wrong, and proposes a fix in the world.

## How to read it

**Layers** (from `docs/guidance.md`):

| Code | Layer |
|---|---|
| L1 | The world shows the goal (the goal is visible, or a character acts out its want) |
| L2 | The path pulls (a glint, light, column, trail, or a creature going ahead). An edge arrow on the HUD is marked L2-HUD: it pulls, but it is not part of the world. |
| L3 | The cat notices (a no-progress clock that makes her cat look or trot) |
| L4 | A picture thought (an emoji bubble) |
| L5 | Words: a toast, a card, a goal line or a prompt label. A prompt label that only shows at the spot is marked L5-prompt. |

**Ratings**

| Rating | Meaning |
|---|---|
| **W** (world-led) | The world alone would get most children there. Words only confirm. |
| **M** (mixed) | There is a world signal, but it is weak, far away or ambiguous, and words carry the "which" or the "where". |
| **T** (text-led) | A toast, a card or a goal line is the only real signal. |
| **U** (unsignalled) | Nothing tells her: not the world and not words. This is worse than T. |

**Sizes** for fixes: **S** is under a day and touches one place's files. **M** is a few days, or a shared module. **L** is a new system or new art.

**Method.** The steps were traced from the mission files to the code that draws, plays or says things, with file and
line for each signal. Positions and distances come from the plan files' coordinates. Several key citations were checked
by hand. Some things cannot be seen in code, such as whether a glint is visible through fog or foliage; those are best
guesses and are marked "likely". One story start was played blind in headless Chromium: see "Blind play" at the end.

File names without a folder are in `src/world/`.

---

## Summary

### Counts

| Group | Steps | W | M | T | U | Share T + U |
|---|---|---|---|---|---|---|
| Six place stories | 58 | 18 | 27 | 13 | 0 | **22%** |
| Four job places (Greenhouse, Lighthouse, Farm, Market) | 24 | 6 | 11 | 3 | 4 | **29%** |
| Place jobs (28 jobs in 22 places, `?jobs=1`) | 117 | 81 | 36 | 0 | 0 | **0%** |
| Villager quests | 4 | 3 | 1 | 0 | 0 | 0% |
| **All** | **203** | **108** | **75** | **16** | **4** | **10%** |

The pattern is clear. **The place jobs are the best-guided part of the game**, because they were designed to this
standard: no step text, a glimpse, cue sounds and a help ladder. **The stories, the heart of play, are the most
text-dependent.** About one story step in five has only words to go on.

**The stories also lean on words in a second way.** The Moon, Reef and Crystal Cave stories, and the Greenhouse, show
an always-on goal line with directions ("about 25 m ahead") and an edge arrow with metres. That covers about 30 of the
58 story steps. Those steps rate W or M because the words are backed by a beacon or a glint. But they break "words only
on request" and "not too obvious". The child never needs to look at the world: she reads the line and follows the arrow.

### Cross-cutting findings

1. **No story has a help ladder.** All story help is either always on (goal line, arrow, glint), fired once by
   proximity, or given when she meows. The only story-side no-progress clock is the Moon's idle ring: 30 s, 60 s, then
   every 90 s (`moonidle.js:15`). The ladder's hooks are generic (`session.notice`, `session.autoTrot` in
   `src/game/avatar.js:94-113, 346-350`), but only the jobs set them.
2. **No story character leads.** Marlo, Lumi, Tilly and Tink follow. Mossy and Nutmeg never move. Only Pip leads, and
   he leads to the dome while the first power cell is on the ridge (`moonplan.js:94`). He also stops when she is more
   than 12 m behind (`moonpip.js:26, 217`).
3. **No story sound is positional.** Every story chime goes straight to the master output (`src/audio.js:665`). The
   jobs' panned cue sounds (`src/jobs/cuesound.js`) are never used by a story.
4. **The meow is the stories' "ask", and nothing on screen teaches it.** It is named only in each character's "met"
   toast ("Meow and she will show you the way"). The game's own meow hint fires only when a stray cat is far away
   (`src/hints.js:73`).
5. **After a delivery, the next item is never placed in the world.** In the Jungle, Snowville and Treehouse, the next
   item's whereabouts are spoken only when she meows (`junglelife.js:252`, `snowvillelife.js:229`,
   `treehouselife.js:224`) or reopens the story card.
6. **The story card does not open by itself on a keyboard walk.** The code means it to open on every arrival
   (`src/ui/storycard.js:135-139`). That already differs from the spec, which says the first two walks only
   (`docs/superpowers/specs/2026-11-28-story-cards-design.md:28`). In the blind play it never opened at all.
   - The cause: the card waits while `#btn-resume` exists (`storycard.js:198, 247`). When the walk begins, the overlay is
     hidden but refilled with the pause card, which contains `#btn-resume` (`src/game/walkevents.js:106, 110-113`).
     So the card waits for the whole walk.
   - The same check also blocks the B key and the pad's Select toggle (`storycard.js:224, 244`). Only "Story so far" on
     the pause card works.
   - This was seen once, on a desktop walk with a new save. The touch path may race differently. It needs checking on a
     real device.
7. **Several words point the wrong way.**
   - The Reef tip says Marlo hides "in the coral", but he is on the sand by the ladder (`src/tutorialwords.js:36`).
   - The Jungle card says to begin the supper "at the table", but the prompt is at Mossy (`junglewinglive.js:154`).
   - After the launch, a Moon toast sends her to the Viewing Mound, but the story waits on Earthrise Rock.
   - The Crystal goal line says the Heart is "far to the north-east"; it is due east of the Gold crystal.
   - The Echo Deep line says Tink is "past the glowing door", but the nest is to the west and the door is south.
   - The letter quest says "sparkly drop-off", but the drop-off has no sparkle.

### The worst ten steps

Ranked by how likely a child is to stall and how much of the story waits behind the step.

| # | Step | Why it is bad | Fix (size) |
|---|---|---|---|
| 1 | **Snowville: warm up at the hearth, then begin Lantern Night** (S5, S6) | S5 has no prompt and no world cue: she must stand still within 2.7 m of the hearth for 1 s (`snowvillewinglive.js:243-248`). S6's place, the Square fir, is never named, and its prompt shows only within 4.4 m. Only the story card's words and the meow ring carry either step. | Tilly hops to the hearth, sits and warms her paws, and the fire flares. Then Tilly goes to the fir and looks up at it. Add a "warm your paws" prompt. (S) |
| 2 | **Jungle: begin the Rain Supper** (J6) | The prompt shows only within 3.2 m of Mossy (`junglewinglive.js:154`). The card says "at the table", and the "supper is ready" toast says nowhere. A child waits at the table. | Mossy walks to the table and sits at its head, so the prompt is where the card says. If she stays put, change the card's words instead. (S) |
| 3 | **Lighthouse: lead the kitten home** (H5), and its offer (H2) | Nothing names the cottage; the last toast is "Stay close". The job itself is offered only within 7 m of the mother on the porch (`lighthousecats.js:233`). The place hint sends her up the tower instead. | The mother waits at the open cottage door with a lamp lit inside, and calls with call rings. The kitten mews toward home. (S) |
| 4 | **Farm: learning there are jobs at all** (F0), and finding the chicks (F1) | Jobs are offered only by a prompt within 3 m of the giver (`src/farmjobs.js:449-453`). There is no hint, card line or act. The chicks' objective line has no target and says "walk home" before any chick is found. | The givers act out their wants: the hen pacing and clucking at the empty coop, the goat trotting past wearing the hat. Offer from 8 m. The chicks peep from their spots (cue sound "squeak"). (S) |
| 5 | **Moon: fetch the first power cell** (M2) | Pip leads to the dome, not to the cell (`moonplan.js:94`), and stops when she is 12 m away. The cell is about 80 m north and is not drawn beyond 50 m (`moonbaselive.js:42, 214`). The world signal points the wrong way. | Pip leads toward the current goal (the ridge, then the Core) and waits at the pillar's foot, looking up. (S) |
| 6 | **Crystal Echo Deep: the opening and the singing wall** (D0, D1) | Nothing in the world marks the deep opening. For the wall and prism steps the goal line falls back to an errand or to nothing (`crystaldeeptinklive.js:140`). Meowing rings around Lumi, not the wall (`crystallife.js:264`). | When it opens, a hum from the deep (a positional cue) and Lumi flying to the passage mouth and waiting. Point the meow goal at the wall. (S–M) |
| 7 | **Reef wreck: the anchor and the lantern** (W2, W4) | "It shows an anchor" with no place; the anchor is about 56 m west. W4 counts only the sea-blue lantern, out of three, and gives no feedback for the other two. | The torn map is drawn with the anchor's direction. The sea-blue lantern flickers when she comes near, as the main story's wrong-lantern flicker already does (`reefhouse.js:299-303`). (S) |
| 8 | **Market: the bicycle bell** (K4), and the glove's owner (K2) | Nothing hints that the basket can be jumped into. The glove's owner is named only in the "done" line. | The bell gives a tiny ring when she is near, and a pigeon lands on the basket. The flower seller pats her pockets, looking for her glove. (S) |
| 9 | **Jungle: the banana and the cacao pod** (J3, J4) | The next fruit is placed only by meow text. The bubble shows 🥭 for all three fruits (`junglemission.js:91`). The cacao must be picked up from the branch, and only the meow text says "hop up". | The bubble shows the right fruit. When a fruit lands on the table, Mossy turns her head toward the next one, and a parrot flies to it and waits. (S) |
| 10 | **Reef: shell 2 on the ledge** (R3) | Floating is the Reef's own move and is taught only in words. The ledge is beyond the 40 m fog. Below 0.95 m no prompt shows, and nothing says why. | Bubbles rise from the ledge's foot (an L2 column she can ride up). Marlo bobs upward and looks at her. At rung 1, her cat looks up. (S) |

### The five cheapest high-value fixes

1. **Fix the signals that point the wrong way (S, about a day in total).**
   - Pip leads to the goal, not the dome.
   - The Jungle supper prompt and the card agree.
   - The Reef tip says "by the ladder", and the hatch toast waits until Marlo's story is done.
   - The Moon's Viewing Mound toast goes.
   - The Crystal "north-east" and Tink "past the door" lines are corrected.

   Each one costs a line or two, and each removes a step where the game itself misleads her.
2. **Make the story card open as designed (S).** Make `blocked()` (`src/ui/storycard.js:198`) check that the overlay is
   visible, not just that `#btn-resume` exists. Then apply the spec's first-two-walks rule. The card is the stories' only
   layer-5 setup, and on a keyboard walk it is currently invisible.
3. **Give every story the help ladder's rungs 1 and 2 (S to M, one shared module).** Every story already computes a
   goal point for its meow ring. Feed that point to `createLadder` (`src/jobs/ladder.js`). At 40 s, set `session.notice`
   so her cat's ears and head turn toward it; at 90 s with the stick idle, set `session.autoTrot`. The meow stays as
   rung 3. This brings layer 3 to all six stories at once, with no words.
4. **When a step ends, the next goal announces itself once (S per story).** The next item's glint flares, and one
   positional chime (`cuesound` voice `chime`) plays from its direction. This fixes the "next item never placed" gap in
   the Jungle, Snowville and Treehouse (and in the Reef and Crystal shells and stones) without a word.
5. **Characters stand where the next step happens (S per story).** Tilly to the hearth and then the fir; Mossy to the
   table; Nutmeg glancing at the basket at the roots; the Lighthouse mother at the open door. It is the cheapest form of
   layer 1: the character acts out the want.

---

## Place stories

### Moon: Pip (`moonmission.js`, `moonpip.js`, `moonbaselive.js`, `moonguidelive.js`)

Signals on every step:
- **Beacon (L2):** a gold ring and a 28.8 m light column, always on while there is a goal (`moonbaselive.js:39-41, 488-512`).
- **Goal line (L5, always on)** with "{at}" directions (`moonguidelive.js:129-151`, `moonguide.js:35-59`).
- **Edge arrow with metres (L2-HUD)** (`moonguidelive.js:181-193`).
- **Meow (L4 plus L5, on ask):** Pip turns to the goal, with an emoji bubble and a chip of words (`moonbaselive.js:303-314`).
- **Idle ring (time-gated):** after 30 s, then 60 s, then every 90 s; the first ring adds a toast (`moonidle.js:15`, `moonlate.js:171-173`).
- **No positional sound** (`moonsound.js`), and no glimpse.

| # | What she must do | What tells her today | Rating | Likely first wrong turn | Proposed fix (size) |
|---|---|---|---|---|---|
| M1 | Wake Pip: press E within 2.3 m of him at (3, 43), 3.6 m from the spawn (`moonbaselive.js:329`). | L1: Pip asleep in view. L2: beacon. L5: two toasts at 1.2 s (`:426-427`), the goal line, the arrival card (`moonintro.js:10`). | W | None of note. | Drop the toasts; Pip's snoring and the beacon are enough. (S) |
| M2 | Fetch the first cell: climb two pillars to the ridge cell at (10.65, -37), 5 m up, and press E (`:336`). | L2: the column (visible at any distance); a teal step ring at the pillar's foot (`moonbase.js:153-157`). L5: the goal line; toasts at 26 m and 8 m (`:430`, `moonjumplive.js:125-127`). The cell is not drawn beyond 50 m. **Pip leads to the dome** (`moonplan.js:94`). | M | Following Pip to the dome. | Pip leads to the current goal and waits at the pillars, looking up. (S) |
| M3 | Plug it into the Core: E within 3 m of the Core at (-34, 26) in the dome (`:330`). | L1: the dome is in view. L2: the column; the airlock opens within 5.2 m (`:480-486`). L5: the goal line, the prompt label. | W | Not finding the door. | The airlock lights up from 20 m. (S) |
| M4 | Second cell, by the far beacon at (46, 0), 84 m east. | L1/L2: the Far Beacon lamp blinks while the cell waits (`:444-448`). L2: the column. L5: toasts within 26 m (`:431-432`). | W | Going back to the ridge. | Good already. On the plug-in, the Far Beacon flashes once, as the world change that points onward. (S) |
| M5 | The base wakes (automatic after the second cell; if the walk ended first, go to the dome, `:440`). | L1: lamps light, the glass warms, Pip dances (`:236-262`). L5: toasts. | W | Walking out mid-beat. | None needed. |
| M6 | Find Earth: up the Star Hill ramp, E at the telescope, trace the Mouse and then the Cat (`moonstarlive.js:250`). | L1: the hill is in view. L2: the column at the ramp's mouth (`moonbaselive.js:286-290`); in the telescope, the next star pulses (`moonstars.js:43`). L5: intro card, toasts, 💡 hint. | W | Climbing the tower wall instead of the ramp. | **Show the dish turning** (today it turns while the 3D scene is hidden, `moonstarlive.js:205, 295`): that turn is the change that points at the next step. (S) |
| M7 | Choose a stamp at the Message Desk inside the dome (`moonlaunchlive.js:302`). | L2: the column. L5: the goal line, the found card, flow toasts. The desk cannot be seen from the hill. | M | Pressing the mission board instead. | The desk's screen glows with Earth when the dish finds it; Pip rolls there. (S) |
| M8 | Post the postcard in the rocket at (42, -34), about 97 m away (`:303`). | L2: the column. The rocket is not drawn beyond 92 m (`:406`). L5: the goal line, a 📮 pill within 5 m (`moonflowlive.js:115-126`). | M | The Launch Desk first, which does a free test launch that saves nothing (`moonlaunchlive.js:261`). | Draw the rocket from further away, with its hatch open and lit. (S) |
| M9 | Press the big red button at the Launch Desk, 12 m away (`:305`). | L1: the desk in view. L5: a 🔴 pill and the prompt label. | W | None of note. | None. |
| M10 | Wait on Earthrise Rock, top ledge (-2, -46.4), at least 40 s after the launch (`moonlaunchlive.js:127, 460-466`). | L2: the beacon at the foot ledge (`moonbaselive.js:294`). L5: "For the best view, stand on the Viewing Mound." (contradicts), nudges at 25 s and every 12 s (`moonflowlive.js:95-96`). | M | **Going to the Viewing Mound, as the toast says.** | Remove the Mound toast. Pip rolls to the rock and gazes up at Earth. (S) |
| M11 | After the story: the Deep Cell in the cave. | L2: the beacon at the cave mouth, then the cell. L5: "Something glows deep in the cave." within 22 m (`moonbaselive.js:435-437`). | M | Not finding the cave mouth. | A soft glow and a hum (positional) from the cave. (S) |

The Relay, the sled and Dot's rover have their own prompts; they were not traced step by step.

### Reef: Marlo, the lab and the wreck (`src/reefmission.js`, `reefmarlo.js`, `src/reeflab.js`, `reefwreck.js`)

Signals on every step of the main story:
- **Goal line (L5) plus edge arrow (L2-HUD)**, always on (`reefguidelive.js:145-199`).
- **Meow (on ask):** Marlo's bubble (L4), a ring and a bubble column at the goal, and a trail for 6 s (L2) (`reefmarlo.js:275-287, 351-378`).
- **Marlo** follows shyly and never leads (`reefstory.js:85-113`).
- **Chimes** are not positional. No minimap goal (`src/ui/minimapmath.js:120`).

| # | What she must do | What tells her today | Rating | Likely first wrong turn | Proposed fix (size) |
|---|---|---|---|---|---|
| R1 | Meet Marlo at (-4, 33.5), 4.7 m from the spawn, and Interact (`reefmarlo.js:294`). | L1: Marlo waves a claw (`:453`). L4: a heart bubble within 10 m. L5: the arrival card, story card, goal line, a wrong tip ("hiding in the coral", `src/tutorialwords.js:36`). | W | Swimming through the arch first. | Fix the tip's words. (S) |
| R2 | Shell 1 in the Kelp Garden at (-22.4, 17.2): pick it up, give it to Marlo. | L2: a pulsing glint (`reefmarlo.js:326-335`), a bubble column at the kelp's edge (`reefstory.js:45`), the arrow. L5: the goal line with direction; meow toast. Partly hidden by fog and kelp. | M | Searching among the kelp blades and missing the small glint. | The shell gives off a stream of tiny bubbles above the kelp (L2), and Marlo scuttles a few steps toward the kelp and looks back. (S) |
| R3 | Shell 2 on the ledge at (17.2, 1.6): **float** at least 0.95 m up (`reefmarlo.js:298`). | L2: the glint, the ledge's gold top, a bubble column, the arrow. L5: "Hold the kick button to float" (goal line; toast within 7 m, `:478-481`). About 42 m away, beyond the 40 m fog. | M | Standing at the ledge's foot; no prompt below 0.95 m, and nothing says why. | Rising bubbles at the ledge's foot to ride up; Marlo bobs upward. (S) |
| R4 | Shell 3 in the little cave at (26, -20.4). | L2: the glint and the cave's bubble column (`reefstory.js:47`); the mouth faces the ledge. L5: the goal line. | M | Searching the coral clumps or the Sealab next door. | A glow from inside the cave mouth; the snail who will get the old shell peeks out. (S) |
| R5 | Try-on: stay within 4.5 m of Marlo for 1.8 s (`reefmarlo.js:460-467`). | L1: Marlo tries the shell on. L5: the goal line. | W | Swimming off (he follows, so it still completes). | None. |
| R6 | Light three lantern corals in order: pink, gold, sea-blue (`reefhouse.js:296-298`). | **L1/L2: the next lantern breathes** (orb, halo, a 9 m column, a floor ring, `reefhouse.js:225-241`); a wrong touch makes the right one flicker (`:299-303`). L5: the goal line, toasts. | W | Touching the nearest, the sea-blue, first; the flicker corrects it. | The model for the rest of the game. Drop the goal line here. |
| R7 | The parade (automatic on the third lantern, `reefhouse.js:197-200`). | L1: the parade. L5: toasts. If the walk ended first: a prompt at Marlo (`reefmarlo.js:300`). | W | None. | None. |
| L1 | Lab: climb down the hatch at (-27.6, -32) by the Sunken Boat (`reeflablive.js:120-123`). | L2: a lit disc on the hatch (`reeflabparts.js:280`), the arrow. L5: the goal line; the hatch toast that interrupts the story after shell 1 (`reefmarlo.js:446`); the story card. About 50 m away and hidden. | M | Circling the station building, looking for a door. | Light bubbles rising from the hatch ring, and a seal that circles it. Move the toast to after the story. (S) |
| L2 | Lab: two fuses inside, in the bunk room and the aquarium hall, carried to the panel (`reeflabstory.js:110-121`). | L1/L2: the fuses glow amber, bob and spin; the panel's empty cells blink (`reeflablive.js:146`). L5: lines (`reeflabstory.js`). | W | Trying to take a fuse while holding a shell; no prompt, no reason. | The cat drops the shell by itself, or the fuse wiggles "full mouth". (S) |
| L3 | Lab: the third fuse is outside on the sand at (-14, -27), hidden while she is inside (`reeflabstory.js:161`). | L5 only: "The last fuse is on the sand. Climb up the ladder." | T | Searching every room again. | The panel's last cell blinks with an arrow-shaped light toward the ladder; outside, the fuse glows from the hatch. (S) |
| L4 | The dome show (automatic, counts as seen after 6 s wherever she is, `reeflabstory.js:88-90, 221`). | L5: the line about the lights is overwritten at once (`:221-222`). | M | Staying at the panel and missing the show in the dome room. | The corridor lights run toward the dome. (S) |
| W1 | Wreck: find the torn map on the cabin floor at (32.6, -35); enter by the south breach (`reefwreck.js:82-89`). | L1: the galleon and its flag in the south-east. L5: the story card's line, journal hints (`reefwingwords2.js:11-13`). | M | Searching the deck, not the cabin. | Light through the breach; a fish darting into the cabin. (S) |
| W2 | Reach the anchor at (-23.5, -29.5), about 56 m west. | L5 only: "It shows an anchor." | T | Wandering. | The map shows the anchor's side of the reef; a crab trail leads off west. (S) |
| W3 | Reach the boat's open stern at (-31.8, -27.9), 8.5 m away. | L1: the boat is in view. L5: the line. | M | None of note. | None. |
| W4 | Reach **the sea-blue** lantern coral at (21.2, -16.4). The others do nothing. | L5 only: "a coral that glows like a lantern". | T | Touching the pink or the gold lantern. | Only the sea-blue lantern flickers as she nears; the wrong ones give a "no" flicker. (S) |
| W5 | Reach the X at (42, 2) that appears after W4 (`reefhuntlive.js:10`). | L1: a red X and a pennant appear, about 54 m away and not glowing. L5: the line. | M | Opening the other Treasure Chest on the Sandy Flats (`reefchestlive.js:20`). | The X glints in the shared sparkle; a column of bubbles rises once when it appears. (S) |

### Crystal Cave: Lumi, and the Echo Deep (`src/crystalmission.js`, `crystaldeepmission.js`)

Signals on every chapter-1 step:
- **Goal line (L5) plus edge arrow (L2-HUD)**, always on (`crystalguidelive.js:114-127, 153-165`).
- **Meow:** a sparkle ring, a column and a trail for 6 s (L2), and Lumi's ✨ or 💗 bubble (L4) (`crystallife.js:282-296, 341-367`).
- **Lumi** follows shyly and never leads (`crystalstory.js:73-98`).
- **No positional sound.**

| # | What she must do | What tells her today | Rating | Likely first wrong turn | Proposed fix (size) |
|---|---|---|---|---|---|
| C1 | Meet Lumi at (3.4, 21.2), 7.6 m from the spawn (`crystallife.js:303`). | L1: Lumi in view. L4/L5: a ✨ bubble and toast within 10 m (`:501`), the goal line. | W | Walking past her. | None. |
| C2 | Pick up the rose spark stone at (-18.8, 9.2), set it on the Rose crystal at (-22, 1.5). | L2: a pulsing glint on the wanted stone (`crystallife.js:333-337`). L5: the goal line with direction, toasts on meow and pickup. The stone sits behind a cluster, about 25 m from Lumi. | M | Standing at the Rose crystal before picking up the stone; a wrong crystal gives no feedback (`:305`). | The great Rose crystal dims and pulses toward the stone's hiding place. A wrong crystal hums low. (S) |
| C3 | The sky stone at (19.2, -5.4) across the Blue Pool, to the Blue crystal at (7.5, -1.5). | **L2: the pool passage's lamps light when C2 ends** (`crystalwing.js:205-219`, `crystalwingplan.js:62`), but they start from the entry hall. The glint. L5: the goal line. | M | Going to the Blue crystal on the near shore first. | The lamps start at the Rose crystal; a blue glint sparkles once across the water. (S) |
| C4 | The gold stone in the nook at (-5.5, -26.2), to the Gold crystal at (-12.5, -19.5). | L2: a ring of 9 glints, always on (`crystalwing.js:153-163`); the gold passage lamps light when C3 ends. L5: the goal line. | M | Coming at the nook from its closed north side. | A gold moth flutters out of the nook's mouth when she nears. (S) |
| C5 | Wake the Heart at (22, -22), about 35 m east. | L2: the Heart passage lamps light (from (17, -5) to (22, -18)). The Heart itself stays dull, with no halo (`crystalwingparts.js:15`). L5: the goal line says "north-east" (wrong). | M | Heading north-east. | The Heart gives one slow pulse when the lamps finish lighting. Fix the line. (S) |
| D0 | Unlock the Echo Deep: three songs and two of Lumi's rubbings (`crystaldeepmission.js:23`). | L5 only: the story card's "deeplocked" and "deepwall" chapters. Nothing in the world marks the opening. | T | Not knowing a second story exists. | A hum from the deep passage, and Lumi flying to its mouth to wait. (S–M) |
| D1 | Hum back to the wall at (-28, -21.3): Interact, then step on the pads in order. | L5: the prompt label at the wall, then a toast (`crystaldeepwalllive.js:220`). L2: pad flashes once it has started. No goal line, no arrow; the meow points at Lumi (`crystallife.js:264`). The wall opens by itself after two more replays (`crystaldeepwall.js:11, 21`). | T | Using the singing-pad tunes, or never standing at the wall. | The wall hums when she enters the chamber (positional). Point the meow goal at the wall. (S) |
| D2 | Turn the three prisms to match (`crystaldeepprism.js:10-11`). | L1: the wanted colour and shape glow over each stand, and the door shows the same sockets (`crystaldeepparts.js:119-127`); a ring glows on a fit. | W | Turning a stand that already fits. | A fitted stand locks with a click and stops offering the turn. (S) |
| D3 | Say hello to Tink at (-31.35, -28.35), 3.5 m from the stands. | L1: Tink appears. L5: the goal line ("past the glowing door", misleading) and the arrow. | M | Going to the door-crystal. | Fix the line; Tink peeps (positional). (S) |
| D4 | Walk Tink home to the nook at (-6.5, 7), about 43 m away (`crystaldeeptinklive.js:202`). | L2: a faint pink glow disc beyond 26 m (`crystaldeepparts.js:183-185`), the arrow. L5: the goal line. Tink silently goes home if she gets 25 m ahead (`crystaldeeptinklive.js:199`). | M | Going to the Rose crystal itself, or reading "above" as "climb". | Tink flies ahead toward home and waits (the follow kind). When he turns back, he chirps. (S) |

### Jungle: Mossy (`junglemission.js`, `junglelife.js` (JL), `junglewinglive.js` (JW))

Signals on every step: a glint over the wanted item, always on (`JL:282`); the meow (a ring, a column, a trail and a
bubble, `JL:244-254, 295-322`); Mossy turns to face the cat but never moves. No goal line, no arrow.

| # | What she must do | What tells her today | Rating | Likely first wrong turn | Proposed fix (size) |
|---|---|---|---|---|---|
| J1 | Say hello to Mossy on the veranda at (-5.8, 15.4), 17.7 m from the spawn (`JL:261`). | L1: Mossy is small among the veranda's clutter. L4/L5: 🥭 and a toast within 11 m (`JL:394`). L5: the story card (did not open in the blind play). | M | **Walking straight into the stone gate's "E — Go through" prompt** (blind play). | Mossy waves slowly, and a lantern over her lights. The gate's prompt waits until she has stood at it for a moment. (S) |
| J2 | The mango under the mango tree at (-24.4, 3.2): pick it up and take it to the table on the deck (`JL:262, 265`). | L2: the glint. L1: the tree is likely in view. L5: find text on meow only, pickup toast (`JL:357-360`). | M | Looking up at the decorative mangoes; trying to deliver from the ground. | A parrot drops from the tree and perches by the ripe mango. (S) |
| J3 | The banana at (13.6, -13.4), across the log bridge, 38 m away. | L2: the glint (likely not visible from the table). L4: the meow bubble shows **🥭** (`junglemission.js:91`). L5: find text on meow only. No world change points onward. | T | Wading into the river, or not knowing what is next. | Mossy looks toward the bridge; the bubble shows 🍌; a parrot waits on the log. (S) |
| J4 | The cacao pod on the low branch at (27, -27), 58 m away; she must hop up 1 m (`junglewingplan.js:26`). | L2: the glint. L5: "Hop up and fetch it!" only on meow. | T | Standing under the branch; no label until she is up. | A monkey sits on the branch and pats the pod; the branch glows at its foot as a take-off spot. (S) |
| J5 | Set the table: Interact at the table on the deck (`JW:152`). | L5-prompt at once (she is standing there). L1: strings of lights come on after (`JW:164-167`). | M | None of note. | Mossy shuffles to the table. (S) |
| J6 | Begin the Rain Supper: Interact **within 3.2 m of Mossy** (`JW:154`). | L5: the card says "at the table" (`src/ui/storycardwords.js:63`); the toast says nowhere. | T | Waiting at the table. | Mossy walks to the table's head, or the prompt moves to the table. (S) |
| J7 | The show plays (`JW:143, 126-128`). | L1: the show. | W | None. | None. |

### Snowville: Tilly (`snowvillemission.js`, `snowvillelife.js` (SL), `snowvillewinglive.js` (SW))

Signals on every step: the glint, always on (`SL:280`); the meow (ring, column, trail, bubble, `SL:221-231, 300-327`).
Tilly follows the cat and never leads (`snowvillestory.js:66-91`). This is the only story with timed text hints, each
once per walk (`SL:236-250`).

| # | What she must do | What tells her today | Rating | Likely first wrong turn | Proposed fix (size) |
|---|---|---|---|---|---|
| S1 | Say hello to Tilly at (-8, 20), 12.8 m from the spawn (`SL:256`). | L1: Tilly. L4/L5: 🏮 and a toast within 11 m (`SL:401`). The card says "Say hello to her", but not where. | M | Exploring the square. | Tilly waves an ear and hops toward her once. (S) |
| S2 | Candle 1 in the baker's window box at (-1, 18), to the Square lantern at (-6.6, 9.6) (`SL:259, 263`). | L2: the glint, 7 m from Tilly. L5: a timed text hint at 5 s, pickup toast "...by the big fir!" L1: the lantern glows after (`SL:286-296`). | M | "Big fir" read as the Great Fir at (8, -31.7). | Tilly hops to the Square lantern and sits under it. (S) |
| S3 | Candle 2 on the pond stump at (-27.5, -7.5), to the pond lantern at (-18.5, -3.5). | L2: the glint (likely not visible). L5: find text on meow only, pickup toast. | T | Going to the pond lantern first, with no candle. | When candle 1 lights, the pond lantern flickers once in the distance and the stump's candle answers. (S) |
| S4 | Candle 3 on the summit rock at (22, -18), to the lantern at the hill's foot (21, -7). | L2: the glint. L5: meow only, pickup toast. | T | Not knowing what is next. | As S3: the hill lantern flickers and a sledding child points up. (S) |
| S5 | Warm up: stand within 2.7 m of the hearth at (-1.5, 3) for 1 s (`SW:243-248`). **No button, no label.** | L5: the story card's "warm" chapter. L2: the meow ring with 🔥, a flickering flame sprite. A "Brrr" line only as the cold meter builds (`snowvillelight.js:231`). | T | Looking for an Interact prompt at the hearth. | Tilly runs to the hearth, sits and warms her paws; her cat shivers. Add a "warm your paws" prompt. (S) |
| S6 | Begin Lantern Night: Interact within 4.4 m of the Square fir (`SW:152-154`). | L5: the card, which does not say where. L2: the meow ring only. | T | Waiting at the hearth. | Tilly hops to the fir and looks up at its star. (S) |
| S7 | The show plays (`SW:145, 127-129`). | L1. | W | None. | None. |

### Treehouse: Nutmeg (`treehousemission.js`, `treehouselife.js` (TL), `treehousewinglive.js` (TW))

Signals on every step: the glint, always on (`TL:257`); the meow (`TL:216-226`). Nutmeg never moves. A lit window
moves the place's one point light to the newest window (`TL:264-279`).

| # | What she must do | What tells her today | Rating | Likely first wrong turn | Proposed fix (size) |
|---|---|---|---|---|---|
| T1 | Say hello to Nutmeg at (1.6, 22.6), 2.9 m from the spawn (`TL:233`). | L1: Nutmeg is right there. L4/L5: ✉️ and a toast (`TL:382`). | W | None. | None. |
| T2 | Letter 1 from the post box at (4, 23), to the Bakery deck at (-8.2, 10.4), up the stair. | L2: the glint. L5: pickup toast "Carry the letter up to the Bakery!" L1: the Bakery window glows after. | M | Posting from the ground under the deck; no label. | A baker cat leans out of the Bakery window and waves. (S) |
| T3 | Letter 2 in the sorting basket **back at the roots** (6.4, 22.4), to the Bookshop across the rope bridge. | L2: the glint (at the roots, below her). L5: find text on meow only. | T | Searching up in the tree. | Nutmeg chatters and taps the basket when a letter is posted. (S) |
| T4 | Letter 3 from the mail bag on the Bookshop deck (right where letter 2 went), to the Bell Tower at the top. | L2: the glint, close by. L5: pickup toast "at the very top". | M | Not looking up. | The bell sways a little as she nears. (S) |
| T5 | Ring the bell: Interact within 1.8 m, about 2.2 m from where letter 3 went (`TW:155`). | L1: the bell in view. L5-prompt. | W | None. | None. |
| T6 | Begin the firefly supper at the table on the Crown deck (`TW:157-158`). | L5-prompt within 3 m; the card agrees. L2: the meow ring. | M | None of note. | Fireflies gather over the table. (S) |
| T7 | The supper plays (`TW:142, 125-127`). | L1. | W | None. | None. |

---

## Job places

These were built before the place-job system. File names below are in `src/world/` unless shown with a folder.

### Greenhouse (`greenhouselife.js`, `greenhouseguide.js`, `greenhouseguidelive.js`)

The guide is a gold ring, a written goal line and an edge arrow, always on and not time-gated (`greenhouse.js:137-138`).
Its arrow code is a copy of the Moon's.

| # | What she must do | What tells her today | Rating | Likely first wrong turn | Proposed fix (size) |
|---|---|---|---|---|---|
| G1 | Go to the potting bench at (22, 14), about 23 m away. | L2: the ring and the arrow. L5: the goal line, the arrival card (`greenhouseintro.js:7-11`), a toast on her first frame and two more near the bench (`greenhouselife.js:363-366`). | M | Following the butterflies and the gold find-motes (`greenhousecues.js`), which look like the goal ring. | The gardener's robin hops on the bench; drop the first-frame toast. (S) |
| G2 | Find 5 seed packets (pick up by walking within 1.15 m). | L2: the ring on the nearest packet. L5: the goal line, a count toast. | M | Picking up the can first, which switches the guide. | Packets flutter when she is within 6 m. (S) |
| G3 | Sow at the seed tray (`greenhouselife.js:216`). | L5-prompt. L1: sprouts pop up after. | M | None. | None. |
| G4 | Pick up the watering can. | L5-prompt, the goal line, toast. | M | None. | The can drips and glints. (S) |
| G5 | Water 4 thirsty pots. | **L1: each thirsty pot shows a cloud and dull gold leaves** (`greenhouselife.js:181-186`). L2: the ring on the nearest. | W | Missing the two pots in the garden. | The cloud is the model sign; let it stand without the ring. |

### Lighthouse (`lighthouselife.js`, `lighthousecats.js`)

| # | What she must do | What tells her today | Rating | Likely first wrong turn | Proposed fix (size) |
|---|---|---|---|---|---|
| H1 | Climb the tower and pull the lamp lever (`lighthouse.js:108`). | L1: the tower in view, 67 m away. L2: a painted arrow and a bollard at the stair foot (`lighthouseparts.js:885-897`). L5: a place hint (`src/tutorialwords.js:34`), the prompt label. | W | None. | None. |
| H2 | Kitten job: come within 7 m of the mother on the cottage porch, about 60 m away (`lighthousecats.js:233`). | L1: the mother paces and stares at the shore. L5: the offer toast. | M | Never going near the porch, because the place hint sends her up the tower. | A thin mew from the shore (positional) on arrival; the mother runs to the gate and back. (S) |
| H3 | Find the kitten in one of three spots (`lighthouseplan.js:310-314`). | L2: a paw-print trail over the last ~16 m (`lighthousecats.js:153-156`); mews every 6 s within 14 m (not positional, `lighthousesound.js:157`). L1: the kitten turns to face her. | W | None of note. | Make the mew positional (`cuesound` "mew"). (S) |
| H4 | Say hello to the kitten (`lighthousecats.js:204-208`). | L5-prompt, toast. | W | None. | None. |
| H5 | Lead it home: both within 4 m of the cottage door (`lighthousecats.js:277-279`). | **Nothing.** The last line is "Stay close." | U | Wandering with the kitten. | The mother waits at the open door with a lamp lit inside and calls (call rings). (S) |

### Farm (`src/farmjobs.js`, `src/game/farmplay.js`)

There is no place hint, no arrival card and no guide. A job starts only from a prompt within 3 m of its giver
(4.5 m for the goat, `src/farmjobs.js:449-453`). A job under way shows an objective line with metres (L5).

| # | What she must do | What tells her today | Rating | Likely first wrong turn | Proposed fix (size) |
|---|---|---|---|---|---|
| F0 | Find out there are jobs: stand within 3 m of a giver. | Nothing until she is that close (the story card, if it opens, says "four small jobs"). | U | Never learning the farm has jobs. | Givers act out their want (below); offer from 8 m. (S) |
| F1 | Chicks: find four chicks round the yard. | L5: an offer toast; the objective line "Walk the chicks home: 0 of 4" with **no target** (`src/farmjobs.js:503`). | T | Not knowing where to look. | Each chick peeps from its spot (positional "squeak"); the hen paces at the coop. (S) |
| F2 | Walk them back calmly to the coop (`src/farmsim.js:769, 783-785`). | L1: a chick follows. L5: a toast. | M | Running, so the chicks stop. | The chick looks back and waits, the "follow me" sign in reverse. (S) |
| F3 | Cow: walk ahead and she follows to the milking shed. | L1: the cow follows. L5: an offer toast, objective line with metres. | M | Walking too far ahead. | The shed's door stands open with a lamp. (S) |
| F4 | Lap up the milk (`src/farmjobs.js:463`). | L5-prompt. L1: a saucer appears. | M | None. | None. |
| F5 | Goat: catch up with it; it waits, then skips on (`src/farmjobs.js:265-274`). | **L1: the goat itself, who waits and looks back.** L5: toasts. | W | None. | None. |
| F6 | Pick up the hat and take it to the farmhouse door. | L5: the objective line only. | T | Taking it to the scarecrow (who has a "try on the hat" prompt). | The farmer at the door pats a bare head. (S) |
| F7 | Mice: walk up to each of five. | L1: the mice in the store. L5: an objective line with no target (`src/farmjobs.js:510`). | M | Missing one. | The last mice squeak from their spots. (S) |

### Market errands (`marketerrandlive.js`, `marketerrands.js`)

There is no card line beyond the story card, no guide and no objective. Every errand starts by itself.

| # | What she must do | What tells her today | Rating | Likely first wrong turn | Proposed fix (size) |
|---|---|---|---|---|---|
| K1 | Mouse: go near it behind the cheese stall four times. | L1: the mouse darts. L5: a toast within 8 m (`marketerrandlive.js:262`). | M | None of note. | A squeak from behind the stall (positional). (S) |
| K2 | Glove: carry it from the east bench to the flower seller. | L5: the pickup toast does not name the owner. | U | Carrying it around with no idea whose it is. | The flower seller pats her pockets and looks about. (S) |
| K3 | Pigeons: flush them off three café tables. | L1: pigeons on the tables. | W | None. | None. |
| K4 | Bell: land in the bicycle basket to ring it, then reach three awnings in 30 s (`marketlife.js:308-313`). | Nothing hints at the basket. After the ring: L5 toasts. | U | Never jumping into the basket. | A pigeon on the basket's rim; a tiny ring as she passes. (S) |
| K5 | Stray: take the fish head to the thin cat (`marketerrandlive.js:233-235, 325-326`). | L1: the stray eyes the stall. L5: a toast within 4 m. | M | None of note. | None. |
| K6 | Fiddle: sit still within 3.2 m for 14 s (`marketerrands.js:130-136`). | L5 only: "Sit still and listen..." | T | Walking off. | The fiddler beckons with the bow; other cats sit and listen. (S) |

---

## Place jobs (`src/jobs/`, behind `?jobs=1`)

The place jobs follow the standard by design. Step text is banned in recipes (`src/jobs/recipe.js:15, 59, 110, 116`),
and `live.js` never calls a toast, hint or objective (`src/jobs/live.js:5`). Every step has:
- a hand-off (the cat perks toward the clue, a sound plays, an actor acts; `src/jobs/kindslive.js:129-157`);
- a beacon: the job sparkle plus a looping positional cue sound;
- the help ladder.

Each job opens with a 3-second glimpse (`src/jobs/glimpse.js`). The job's only words are its premise (on the Ready card,
or as a caption on touch) and the finish line.

**Ratings by step kind.** The blind usability test of 2026-11-29 (`docs/jobs-blindtest.md`) failed most often on
sneak, lead, repeat and the final carry. Those four kinds are rated M; all other kinds are W.

| Kind | Rating | Why |
|---|---|---|
| listen, reach, wade, search, follow, hunt, carry (grab) | W | A sight or sound at the target, the perk, the ladder. |
| sneak | M | The view cone helps (`src/jobs/watcherlive.js:22, 56-58`), but the hiding rule is invisible (Docks sardine step 1 FAIL). |
| lead | M | She is not told the creature follows her (Woods kitten step 3, Reef hatchling step 3). |
| repeat | M | The targets are hard to tell apart (Reef lanterns step 3 FAIL). |
| carry (deliver) | M | The destination is often not visible, especially high up (Docks sardine step 3, kitten step 3). |

| Place | Job | Steps (kind, then rating) | W | M |
|---|---|---|---|---|
| Docks | sardine | listen W · sneak M · grab W · carry M | 2 | 2 |
| Docks | key | listen W · search W · follow W · hunt W · carry M | 4 | 1 |
| Docks | kitten | listen W · reach W · grab W · carry M | 3 | 1 |
| Reef | hatchling | listen W · search W · follow W · lead M | 3 | 1 |
| Reef | camera | listen W · sneak M · carry (sea glass) M · grab W · reach W | 3 | 2 |
| Reef | lanterns | listen W · reach W · lead M · repeat M | 2 | 2 |
| Woods | kitten | listen W · listen W · search W · lead M | 3 | 1 |
| Woods | border | listen W · listen W · sneak M · search W | 3 | 1 |
| Woods | elders | listen W · hunt W · grab W · carry M | 3 | 1 |
| Park | picnic | listen W · reach W · hunt W · carry M | 3 | 1 |
| Neighborhood | seed | listen W · follow W · reach W · carry M | 3 | 1 |
| Farm | kitten | listen W · search W · grab W · carry M | 3 | 1 |
| Market | cheese | listen W · follow W · sneak M · carry M | 2 | 2 |
| Fair | juggler | listen W · search W · reach W · carry M | 3 | 1 |
| Rooftops | pigeon | listen W · follow W · reach W · lead M | 3 | 1 |
| Seaside | flag | listen W · sneak M · hunt W · carry M | 2 | 2 |
| Old House | toy mouse | listen W · reach W · grab W · sneak M · carry M | 3 | 2 |
| Lighthouse | glasses | listen W · follow W · reach W · carry M | 3 | 1 |
| Treehouse | kite | listen W · reach W · sneak M · grab W · carry M | 3 | 2 |
| Greenhouse | hat | listen W · reach W · follow W · carry M | 3 | 1 |
| Jungle | chick | listen W · follow W · grab W · carry M | 3 | 1 |
| Crystal Cave | bat | listen W · follow W · reach W · lead M | 3 | 1 |
| Moon | moonling | listen W · reach W · lead M | 2 | 1 |
| Snowville | ginger | listen W · follow W · sneak M · grab W · carry M | 3 | 2 |
| Moor | lost | listen W · listen W · reach W · wade W · lead M | 4 | 1 |
| River | duckling | listen W · wade W · search W · lead M | 3 | 1 |
| Pines | egg | listen W · listen W · wade W · grab W · carry M | 4 | 1 |
| Gorge | echo | listen W · search W · lead M | 2 | 1 |
| **Total** | **28 jobs** | **117 steps** | **81** | **36** |

**Likely first wrong turns, and fixes, by kind:**
- **sneak:** walking straight at the watcher. Fix: before the first look, the watcher lifts its chin while the job's
  own creature hides behind a crate; she copies what she sees. (M)
- **lead:** not noticing the creature behind her. Fix: the creature mews or peeps at each stop, and the beacon moves to
  the destination at the hand-off. (S)
- **repeat:** not telling the targets apart. Fix: each target shows its order's colour once, in turn. (S)
- **carry (deliver):** not seeing a destination up high. Fix: the receiver leans out and calls (call rings), and a
  stair glow leads up to it. (S)

**One gap of its own:** the code found no check that stops a villager quest during a job (`src/game/walk.js:1050`,
`src/game/interactions.js:328-338`). A quest's gold cone, violet column, words and trail may compete with a job's
wordless signals. This was not confirmed by running the game.

---

## Villager quests (`src/quests.js`, `src/questscent.js`)

One quest per walk where a villager stands (`src/game/walk.js:1050-1055`): a lost kitten, a letter or lost glasses.

| # | What she must do | What tells her today | Rating | Likely first wrong turn | Proposed fix (size) |
|---|---|---|---|---|---|
| Q1 | Notice the villager who needs help. | L1/L2: a bobbing gold cone over the villager (`src/game/walk.js:1056-1062`). L5: a hint within 14 m (`src/hints.js:76`). | W | None of note. | The villager acts the want (searching the ground, holding the letter out) instead of a cone. (M) |
| Q2 | Meow at them to take the quest (`src/game/interactions.js:329-332`). | L5-prompt, an offer toast. | M | None. | None. |
| Q3 | Find the kitten or glasses, or take the letter to the drop-off. | L2: a violet column (`src/game/walk.js:1110-1128`), a violet paw trail re-laid every 1.2–4 s (`src/questscent.js:12, 21-35`), a teal minimap pin. L5: an objective line with metres. | W | None. Over-guided: four signals at once, always on. | Keep the trail; show the column only at rung 1; drop the metres. (S) |
| Q4 | Press E at the object. | L5-prompt. | W | None. | Fix "sparkly drop-off" (no sparkle) by giving it the shared sparkle. (S) |

---

## Signals: inventory and clashes

`docs/guidance.md` proposes one look per meaning. The clashes the audit found:

1. **Two "job" colours.** `src/jobs/fx.js:16` calls `0xffe08a` the job sparkle's own colour, but the sparkle and the
   help trail are `0xfff2c8` (`src/jobs/sparkle.js:22`, `src/jobs/ladderlive.js:77`).
2. **The same four-point star** marks a job target (`src/jobs/sparkle.js`) and an optional find (`src/foundwear/display.js:243-270`).
   The Reef's shell glint, `0xfff2c0`, is nearly the job colour.
3. **The same yellow** (`0xf2e04e`) marks a treasure trail (Twitchy Nose), a find trail, the guided walk's route and the
   letter quest's object.
4. **"Go here" columns come in three colours:** the job shaft (warm), the quest column (violet) and the Moon's (gold).
5. **Gold ground marks with opposite meanings:** the lightpool (`0xffe08a`) means "come here"; the watcher's cone
   (`0xffd166`) means "you will be seen".
6. **The Rooftops have two take-off signs:** the amber take-off glow and the jobs' stair glow.
7. **The Woods' rival scent (`0x9a6aa8`) is close to the quest violet.**
8. **The quest is violet in the world but teal on the minimap** (`src/ui/minimap.js:471`).
9. **Emoji clashes:** 🧗 (a reach stamp, and Sure Claws), 👃 (a woods stamp, and Twitchy Nose), 🎪 (a fair stamp, and
   Tightrope Tail), 🐾 (a hunt stamp and five hints), 🏠, ✨.
10. **Skill-gated gaps look the same as open gaps** (`src/world/roofsplan.js:399-401` against `:334-335`). The only
    difference is that the birds avoid them (`roofsflock.js:434, 466`). There is no in-world skill badge: 🏹 appears
    only in the HUD badge strip (`src/ui/skillbadgewords.js:14`).
11. **Words against no words.** The jobs ban step text, while the Moon, Reef, Crystal and Greenhouse guides lead with
    words, metres and arrows.
12. **Six separate glint sprites** for story items (Reef, Crystal, Jungle, Snowville, Treehouse, Moon), each its own code.
13. **Four copies of the edge arrow** (Moon, Reef, Crystal, Greenhouse). Only the screen-edge geometry is shared
    (`guidegeo.js`).

---

## Guidance tools that exist but are underused

| Tool | Where it is | Who uses it | Who could |
|---|---|---|---|
| **Opening glimpse** (goal before path) | `src/jobs/glimpse.js`, `glimpselive.js` | Place jobs only | Each story chapter's start: the two power cells, the three shells, the three fruits, the three lanterns. |
| **Help ladder**: notice (40 s), trot (90 s), trail (asked) | `src/jobs/ladder.js`, `ladderlive.js`; hooks `session.notice`, `session.autoTrot` (`src/game/avatar.js`) | Place jobs only | Every story step. The stories already have a goal point and an "ask" (the meow). |
| **Positional cue sounds** (9 voices, panned, fading) | `src/jobs/cuesound.js` | Place jobs only | Every story item, a lantern waiting to be lit, a mewing kitten (the Lighthouse's is not positional). |
| **Job step effects**: shaft, call rings, stair glow, light pool | `src/jobs/fx.js` | Place jobs only | Story destinations, especially high ones (the Bakery deck, the ledge, Earthrise Rock). |
| **The job sparkle**, one shared look | `src/jobs/sparkle.js` | Place jobs only | Every story item, in place of six glint sprites. |
| **A no-progress clock in a story** | `moonidle.js` (30/60/90 s) | The Moon only | It is a second ladder. Merge it into the shared one. |
| **A character who leads and waits** | The jobs' follow kind (`src/jobs/kindslive.js:217`), `moonpip.js`, the Rooftops' white guide pigeon | Jobs; Pip (pointing the wrong way) | Tilly, Marlo, Lumi and Tink could lead to the next step and look back. |
| **Birds waiting at landings** | `roofsflock.js` | The Rooftops | The Long Leap practice route (see the worked example in `docs/guidance.md`). |
| **The cat "looks" at a locked spot** | `src/traversal.js:382`, `src/traversallive.js:34-36` | Gated gaps and high climbs | Pair it with an in-world skill badge, so the look says which skill. |
| **The guide (goal line, arrow)** | Moon, Reef, Crystal, Greenhouse | Always on | Keep it as the last answer to an ask, or as an assist setting. |
| **The story card** | `src/ui/storycard.js` | Meant for every arrival; does not open by itself on a keyboard walk (finding 6) | Fix the blocked check; apply the spec's first-two-walks rule. |

## Proposal: a shared guidance kit

The stories and the jobs solve the same problem twice. The jobs' solution is the better one. A small shared kit, loaded
lazily with a place's story stage, lets both use it. No start-up code: the jobs' modules are already lazy, and every
story's live files load in stages.

1. **One goal protocol.** Each story and job exposes `goal()`, returning:
   - `at`: where the goal is;
   - `notice`: where her cat should look;
   - `icon`: the picture for the bubble;
   - `voice`: a `cuesound` voice;
   - `progressKey`: what counts as progress.

   The stories already compute most of this for their meow ring (for example `junglemission.js` `nextGoal`).
2. **One ladder.** `createLadder` from `src/jobs/ladder.js`, unchanged. Rung 1: `session.notice`, the sparkle's pulse
   and a louder cue. Rung 2: `session.autoTrot`. Rung 3 is the existing ask: the meow in stories, the sniff key or the
   box tap in jobs. It answers with the scent trail, and words only on a second ask.
3. **One sparkle and one set of effects.** `src/jobs/sparkle.js` and `src/jobs/fx.js`, in the colours of the visual
   language in `docs/guidance.md`. The six story glints are retired.
4. **Positional sound.** `src/jobs/cuesound.js` for every story item and waiting character.
5. **A chapter glimpse.** `glimpselive.js` with stops per chapter, played once when a chapter begins: the goal before
   the path. It is skippable, and a still frame under reduced motion.
6. **Leading characters.** The jobs' follow mover, lent to a story character: go ahead, stop, look back, wait.
7. **The "next step announces itself" beat.** When a step ends: the next goal's sparkle flares once, and one cue sound
   plays from its direction.
8. **Words in one place.** The story card, and the existing guide's goal line kept as an answer to an ask or as an
   assist setting. **The owner decides** whether the always-on goal lines in the Moon, Reef, Crystal and Greenhouse go,
   become an assist setting, or stay for the younger player.

Build order:
- **First (S–M):** items 2 and 7, because they are the cheapest and fix the most text-led steps.
- **Then:** items 3 and 4.
- **Last:** items 1, 5 and 6, which change each story's shape a little.

The Long Leap job on the Rooftops would be the first new content built on the kit, from the start.

---

## Blind play: the Jungle story's start

**Set-up.** A new save, on desktop, in headless Chromium with software WebGL. The walk began from the dev shortcut
`?jungle=1` (`src/jungleflag.js`), with keyboard controls. I knew from the story card's text that a tortoise keeps the
lodge. I did not look at where she stands.

**The arrival** (`docs/pictures/guidance-audit/01-jungle-arrival.png`):
- The story card did not open (finding 6), and the B key did not open it either.
- The only goals on screen were the generic three: "Visit 2 special places", "Take 2 photos", "Pick up 2 treasures".
- Nothing on screen said there was a story here.

**My first wrong turn** (`02-jungle-gate-prompt.png`):
- Walking straight ahead, the natural way, led into a mossy stone gate right in front of the spawn.
- The biggest thing on screen became "E — Go through", a gate out of the place.
- The veranda, with Mossy on it, is ahead and to the left. At this distance she is a small shape among the bunting.
  Her hello toast fires only within 11 m.

**Meowing before the hello** (`03-jungle-meow-before-hello.png`) gave nothing visible.

**From the path beside the gate** (`04-jungle-veranda-from-path.png`), the veranda is in plain view, but I still could
not pick out a tortoise among the bunting and lanterns.

**What would have helped**, in layer order:
1. Mossy waving slowly with a lantern lit over her head (L1).
2. Her soft call from the left, a positional cue (L2).
3. At 40 s, my cat looking toward the veranda (L3).

**Not reached.** Software WebGL moved the cat only a few metres per run, so the rest of the start was not played.
