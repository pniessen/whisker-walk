# Play-test: the new worlds (Castle Hill, Granite Valley, Venice), 2026-12-22

Can a young reader finish each world's story, jobs and errands, and know what to do next? Three AI players tried every item
(`docs/playtest.md`): **careful** (reads everything), **impatient** (skims, gives up) and a **control** that is told each step
from the item's own data. Only a step the control did itself and a newcomer did not counts as **unclear**. Production build,
`?playtest=1` only, 960x600. Everything the runs made is in `playtest-out/newworlds-2026-12-22/` (not committed). The pictures
named below are `pictures/2026-12-22-<name>.jpg`, beside this file.

**In short:** the control did every job and errand and both other stories itself, except Castle Hill's Lookout nook (the game took
it) and Granite's race (a harness limit, below); **the Venice story never begins**. The newcomers seldom knew what to do next. The three biggest reasons: the screen does not say what the story wants
once a step is over, the errands' start marks are never named, and in two places a job and a story compete for the same spot.

## Results

"finished with help": the judge moved the player on at a barrier, or the game took a step itself (Castle Hill does that after 90 s).
"step N": the step the run ended at. Actions are the player's own.

| World | Item | Careful | Impatient | Control |
|---|---|---|---|---|
| castlehill | story | finished with help (the game took steps 1, 2, 3 and 5) | not finished (step 5), gave up 3 times | finished with help (the game took step 3) |
| granite | story | not finished (step 2, hay) | not finished (step 4), gave up 3 times | **finished**, 76 actions |
| granite | snack (job) | finished with help | finished with help | **finished** |
| granite | fish (job) | not finished (step 5) | finished with help | **finished** |
| granite | hay (job) | finished with help | **finished** | **finished** |
| granite | race (errand) | start not found | start not found | not finished (see harness limits) |
| granite | hop (errand) | start not found | start not found | **finished** |
| granite | stalk (errand) | start not found | start not found | **finished** |
| venice | story | not played | not played | **never begins**: no step opens |
| venice | lamp (job) | finished with help | finished with help | **finished** |
| venice | parcel (job) | finished with help | finished with help, gave up once | **finished** |
| venice | pigeons (job) | finished with help | finished with help, gave up twice | **finished** |
| venice | race, hop, sniff, lend (errands) | start not found (all four) | start not found (all four) | **finished** (all four) |

## Unclear steps, worst first

1. **Venice: the story never begins.** The control walked the whole city for 40 actions; no story step opened and nothing
   said there was one. *Cause:* a new save has the story at step 0, the story only gives cues for steps 1 to 4, and nothing moves
   step 0 to 1 without `?scenes=1`; also, lighting a lamp needs step 1 in one place and step 0 in another (`src/placestory/venice/index.js`
   `lampLightAct`, `rules.js` `lightLamp`). *Fix:* start the story at step 1 (or open day 1 at the first lamp). Picture: `venice-no-story`.
2. **Castle Hill: after the first step the screen no longer says what to do.** Both newcomers walked about for 90 s on most
   steps and the game took them (careful: 4 of 6 steps, impatient: 3 of the 4 it reached). The first step's words ("Merlon, by the
   well") were on screen in nearly every picture; after that, in the three runs' pictures, the step's words were up in 1 of 87
   (Gate nook), 1 of 70 (Lookout nook), 0 of 53 (twine), 6 of 49 (nest) and 1 of 58 (bell). The words only come with the camera
   look, which is skipped when the step opens while she sits in a nook or on the stump or near the goal; checked by hand, after the
   game takes a step there is **no camera look and no words at all**, only the map pin. The players then followed the errands list
   at the top left (photos, cats, dig), the only words left on screen. *Fix:* show the step's words whenever a step opens, and keep
   them up, whatever the camera does. Pictures: `castlehill-hello-name`, `castlehill-after-game-step`, `castlehill-gate-look`.
3. **Errands: no newcomer found a start mark in 28 runs** (7 errands, 2 players, 40 actions each). Each followed "Today's errands"
   at the top left (hello to cats, photos, dig a treasure), which are a different set. Nothing on screen names the flag, the chalk
   mark, the long grass or the parcel. The control found every start. *Fix:* put the world's errands in that list, or show a short
   line when the cat comes near a start mark. Picture: `errand-not-found`.
4. **Granite: the story and the Snack Safe job start at the same locker.** After the latch, the box at the top left shows the job
   ("A pika ran off with the locker's jar. Follow the little pika") while the story wants hay from the nap rock, 9.9 m away: just
   under the 10 m that brings the camera look and the step's words, so the hay step has none. Careful followed the pika; impatient
   tried to pick up the jar. *Fix:* hold the snack job until the story's hay step is done, or give the hay step its words. Picture:
   `granite-story-and-job`.
5. **Granite: E works the pump instead of picking up the jar.** The pika puts the jar down by the Nap Puffer; the nearest prompt
   wins, so E squeezes the pump again and again ("E keeps squeezing the pump, can't pick up the jar"). *Fix:* the job's carry
   prompt first, or set the jar down further from the gadget. Picture: `granite-jar-by-pump`.
6. **Granite fish: the rings on the pool are hard to find.** "Sparkles keep vanishing before I touch them; can't find the water
   rings." From the bank by the falls the camera is close to the cliff and the rings are faint. *Fix:* keep each ring up until she
   reaches it, with a twinkle on the next. Picture: `granite-ripples`.
7. **Venice pigeons: "sit by the well" has no spot to see.** Both players reached the well and circled it ("the sitting spot never
   shows up"). *Fix:* a mark or a "Sit" prompt at the spot. Picture: `venice-pigeons-sit`.
8. **Venice parcel: the way to the mailbox crosses canals.** Both carried the parcel into walls and water, and impatient gave up
   ("can't find the mailbox"). *Fix:* a paw trail on the carry step, as Docks has. Picture: `venice-parcel-carry`.
9. **Castle Hill words a young reader may not know:** "nook", "twine", "jackdaws", "the broken corner". And a slip: "E — pick up
   **the the** gardener's ball of twine" (`src/game/interactprompts.js` adds "the" to a label that has one). Picture:
   `castlehill-twine-prompt`.
10. Smaller: Castle Hill's first line points at "the tall tower" while the first goal is Merlon, then the Gate nook; Granite's
    latch prompt reads "Lift the latch" without the "E —" every other prompt has.

## Hints at each story step

What the cue language (`docs/superpowers/specs/2026-12-08-cue-language-design.md`) gives each step, from the code
(`src/placestory/cuestory.js`: a camera look and the step's words only when the goal is more than 10 m away and she is not
perched; the light pillar after 20 s; twinkles on things to take) and the distances between the goals, checked against the pictures.
**Mark** = a step without a hint, or with a hint unlike the others.

| World | Step | Words at the top | Camera look | Pillar / glow | Words a young reader knows? | Mark |
|---|---|---|---|---|---|---|
| castlehill | 1 hello: "Merlon, by the well" | yes, nearly every picture | yes (48 m) | pillar after 20 s | yes | |
| castlehill | 2 gate: "The Gate nook, on the wall" | 1 of 87 pictures | yes (28 m, seen in a picture); none after the game's step | pillar | "nook": no | **words almost never seen; after a game step only the map pin** |
| castlehill | 3 lookout: "The Lookout nook, on the wall" | 1 of 70 | no when it opens in the Gate nook (perched) | pillar | "nook": no | **words almost never seen** |
| castlehill | 4 twine: "The gardener's ball of twine, in the yard" | 0 of 53 | no when it opens in the Lookout nook (perched) | twinkle on the twine | "twine": no | **no words**; prompt "the the" |
| castlehill | 5 nest: "The jackdaws' nest, at the broken corner" | 6 of 49 | yes (29 m) | twinkle on the nest | "jackdaws": no | |
| castlehill | (rope, only if dropped): "The bell rope" | no (0 m) | no | twinkle on the rope | yes | no look by design |
| castlehill | 6 bell: "The bell, at the top of the Bell Tower" | 1 of 58 | likely none (it opens on the stump, perched) | pillar | yes | **words almost never seen** |
| granite | 1 latch: "Bramwell is tugging at the locker" | yes (33 m) | yes | pillar | yes | prompt has no "E —" |
| granite | 2 hay (1st): "Hay on the nap rock" | no (9.9 m) | no | twinkles on the hay | yes | **no look, no words**; the job's box shows instead |
| granite | 2 box / hay (2nd, 3rd) | yes (13 to 14 m) | yes | twinkles | yes | |
| granite | 3 ripples (1st): "A ripple in the falls pool" | yes (54 m) | yes | call rings | yes | |
| granite | 3 ripples (2nd, 3rd) | no (4 m) | no | call rings | yes | close by: fine |
| granite | 3 basket: "Bramwell's fish basket" | no (6 m) | no | twinkle | yes | close by: fine |
| granite | 3 supper: "Supper at the campsite" | yes (56 m) | yes | pillar | yes | |
| granite | 4 climb: "The lookout, up the ledges" | yes (51 m) | yes | pillar | "ledges": maybe | |
| granite | 4 rope: "The pulley rope" | no (2 m) | no | waits until the rope sticks | "pulley": no | |
| granite | picnic | none, by design (the glow) | | dusk glow | | |
| venice | (no step ever opens) | | | | | **the story cannot begin** |

The same rule is used everywhere, but its result is uneven: **a step that opens close by, or while she sits in a nook, has no
words at all**, and the cue words are never on screen except during a camera look. Every step has its pillar or twinkles.

## What the harness still cannot do

- **Time.** The game's clock runs 1.3 s after each action, even a turn. Castle Hill's 90 s "the game does it" clock is therefore
  harder for the players than for a child who walks without stopping; a step the game took is counted "with help".
- **Castle Hill's Lookout nook** from the Gate nook: the control's walkthrough goes down the west stair and up the east one, and it
  went back and forth until the game took the step. The wall walk is not continuous over the gatehouse (tried; it stops there).
- **Granite's race**: one hoop is up on the lookout. The control climbs up (Granite's climb is in `walkthroughs.mjs`) but has no
  way down the ledges again, so the race is not judged; its newcomers' runs are not counted as unclear.
- **Errands**: a newcomer run ends when the start is not found in 40 actions; a child has the whole walk.
- **Pictures only**: no sound but captions, and three stills per action. One run per player per item: a pass is weak evidence, a
  barrier is worth a look.
- The players read better than a young child; the impatient one gave up 10 times in its 15 runs.

## Runs and minutes

| World | Newcomer runs | Control runs | Minutes of play |
|---|---|---|---|
| castlehill | 2 | 1 | 65 |
| granite | 14 | 7 | 180 |
| venice | 14 (the story not played) | 8 | 126 |

Besides these, 15 control runs and a first round of 3 were played and replaced while the harness was mended (about 160 minutes,
`playtest-out/superseded/`): the control was told to walk straight at far goals, had no place for a job not yet started, no way up
Castle Hill's path or Granite's climb, no next hoop for a race, no end for a sniff trail, no moving animal to follow, and turned by
the last picture's camera, which was still swinging. Each of those is mended in `scripts/playtest/` and the reruns are the ones above.
