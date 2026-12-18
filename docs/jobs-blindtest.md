# Place jobs: blind usability test (2026-11-29)

> Latest review (2026-12-17): which Docks, Reef and Woods findings below are fixed and which still stand: [docs/reviews/2026-12-17-jobs-blindtest-doc.md](reviews/2026-12-17-jobs-blindtest-doc.md).

# Round 1 (before the cue changes)

## What was tested and how

Nine place jobs (Docks: sardine, key, kitten; Reef: hatchling, camera, lanterns; Woods: kitten, border, elders) were tested blind. A fresh player, acting as a young reader, saw only the job's one-line goal (a "glimpse" note), then for each step only the hand-off picture and a description of what could be heard. They said what they would do next and where. Answers were graded against the intended target and action in each `<place>-key.json`. Evidence: `.superpowers/sdd/2026-11-29-place-jobs/blind/`.

Design rule: no text guides the player between the goal line and the finish. Every fix below is therefore non-text: a stronger sight cue in the world, an actor's act, a light shaft, call rings, a runner creature that heads toward the goal, or making a thing bigger, brighter or earlier.

Grades: PASS = right target and action. PARTIAL = right direction or target, but vague or incomplete action, or they would get there with a little wandering. FAIL = wrong target, or "I don't know".

Glimpse notes: all nine were understood well enough (the player stated the job correctly each time). Only reef-camera was slightly off (the player said "bring it back to the diver" without knowing the octopus holds it), which is acceptable.

Caveats: the player only heard "from somewhere ahead", never a direction, so "swim toward the sound" is a weak signal that the test rewards a bit generously. Several hand-off pictures show an E prompt for the step before (see woods-elders:3), which can mislead.

## Docks

| job | step | what they said (short) | verdict | why |
|---|---|---|---|---|
| sardine | 0 listen | Follow the paw prints left, gull ahead | PARTIAL | Followed the trail (good), but nothing said "fish market yard, gulls circling"; the crane cat and gulls did not read as a target |
| sardine | 1 sneak | Walk around the lady toward the calling cat | FAIL | Never noticed the fishmonger, crate or barrow; a lady in red blocked the view and the hiding rule was invisible |
| sardine | 2 carry | Press E to pick up the sparkling sardine | PASS | Sparkle plus prompt worked |
| sardine | 3 carry | Walk forward along the path toward the sound, unsure where Old Salty is | PARTIAL | Knew to find Old Salty, but did not see he is up the crane (vertical goal invisible) |
| key | 0 listen | Keep walking straight toward the squeak | PARTIAL | Right direction, no alley or light picked out |
| key | 1 search | Walk to the sparkle on the ground, watch for the rat | PARTIAL | Went to a sparkle; did not read the holes as "check each one" |
| key | 2 follow | Walk to sparkles and the dark hole, rat may be in it | FAIL | Never saw the rat holding a key; no one to follow, so no follow behaviour |
| key | 3 hunt | Go through the blue ring (jump) toward the sound | FAIL | Treated the tall ring as the goal; did not see a cornered rat to stalk |
| key | 4 carry | Walk around the black cat toward the bell; unsure | FAIL | Did not see a dropped key or barge; a border message dominated the screen |
| kitten | 0 listen | Walk to the white cat by the lamp post | PASS | Mother cat plus light worked |
| kitten | 1 reach | Walk to the woman in purple, press E to meow; noted a ladder | PARTIAL | Neighbour with an E prompt out-shouted the crates, fire escape and roof; they did see a ladder |
| kitten | 2 carry | Cannot see the kitten; walk along the ledge | FAIL | Kitten not visible in the picture; no cue at the crate foot |
| kitten | 3 carry | Press E at the woman, maybe check the boat cat; unsure which is mother | FAIL | Mother not distinguished from other cats; no light or call ring at the bridge end |

## Reef

| job | step | what they said (short) | verdict | why |
|---|---|---|---|---|
| hatchling | 0 listen | Swim through the arch toward the light | PASS | Light plus chime led to Sela |
| hatchling | 1 search | Swim forward-right into the kelp where the sound is | PASS | Went into the kelp |
| hatchling | 2 follow | Swim into the kelp toward the sparkle and bubbles; saw a seahorse | PARTIAL | Little turtle read as a seahorse; no sense of going slowly or following it |
| hatchling | 3 lead | Keep going forward toward the light column; unsure | PARTIAL | The light column is a fine target, but they did not know the little turtle follows them, so "lead it" is missing |
| camera | 0 listen | Swim toward the ring of pebbles and the ladder area | PARTIAL | Chose a wrong landmark; the octopus's flashes were not the dominant cue |
| camera | 1 sneak | Swim toward the dark rock with a white shape | PARTIAL | Right place, but no hint to approach low and slow or avoid the octopus's gaze |
| camera | 2 carry | Swim into the rock pile, press C to take a photo | FAIL | Never saw the lilac sea glass; the swap idea is invisible |
| camera | 3 carry | Press E to pick up the camera | PASS | Prompt plus sparkle |
| camera | 4 reach | Swim to the bright column and the seal; unsure where the diver is | PARTIAL | Followed a light column (maybe correct), but divers hovering high are not obvious and the seal competes |
| lanterns | 0 listen | Swim through the arch toward the glowing light | PASS | Glow drew them |
| lanterns | 1 reach | Swim into the rocks gap toward the cave | PASS | Good |
| lanterns | 2 lead | Look around inside the cave for the dark corals | PARTIAL | Did not notice the sleeping glow fish that should wake; thought the corals were inside |
| lanterns | 3 repeat | In the garden, do not know which coral is the lantern | FAIL | The three lantern corals (and the fish lighting them) are not distinguishable in the picture |

## Woods

| job | step | what they said (short) | verdict | why |
|---|---|---|---|---|
| kitten | 0 listen | Walk up the path following the paw prints | PARTIAL | Right direction, but did not see the fork where the faint trail leaves the path |
| kitten | 1 listen | Keep straight toward the tall light | PASS | Light shaft read as the goal |
| kitten | 2 search | Walk into the clearing to the sparkling kitten, press E | PASS | Sparkling kitten is clear |
| kitten | 3 lead | Do not know; go back or keep going | FAIL | No sight of the mother's light or of the kitten following them |
| border | 0 listen | Walk up the path toward the calling cat | PASS | Good |
| border | 1 listen | Go to the striped cat and press E | PARTIAL | Reached the right cat, but nothing prompted standing still and sniffing the violet puff |
| border | 2 sneak | Walk up to the little white cat in the blue ring, press E | PARTIAL | Found the stranger, but would walk up openly instead of creeping behind trunks |
| border | 3 search | Walk to the sparkles by the light beam past the tree | PARTIAL | Headed to the lights, but did not understand it is two posts to mark |
| elders | 0 listen | Follow the path toward the squeak | PARTIAL | Right direction; the bramble light was not named as the place |
| elders | 1 hunt | Keep walking forward; thinks the mouse was already caught | PARTIAL | Misread the picture; no stalking cue |
| elders | 2 carry | Walk toward sparkles bottom right | PARTIAL | Sparkles read as "collect", right idea |
| elders | 3 carry | Press E to pick up the mouse | PARTIAL | The picture still shows "E pick up the mouse" while the light column to the camp is visible but ignored; capture artifact likely, but the camp light was not noticed |

## Summary

| place | PASS | PARTIAL | FAIL | total |
|---|---|---|---|---|
| Docks | 2 | 5 | 6 | 13 |
| Reef | 4 | 6 | 2 | 12 |
| Woods | 4 | 7 | 1 | 12 |
| Total | 10 | 18 | 9 | 37 |

FAIL steps: docks-sardine:1, docks-key:2, docks-key:3, docks-key:4, docks-kitten:2, docks-kitten:3, reef-camera:2, reef-lanterns:3, woods-kitten:3.

Pattern: "listen" and "pick up" steps work (sound, light shaft, sparkle plus E prompt). Steps that need a verb (sneak, follow, hunt, lead, repeat) or that hinge on an actor the player must see fail, because the actor or object is not in the picture or is outshone by a distractor (neighbour with an E prompt, blue ring, seal, border message).

## Fixes (most important first)

1. Docks key, steps 2 and 3: make the key rat visible in the hand-off. Give the key rat a big glinting gold key in its mouth and make it pause visibly at the alley mouth and at each plank-bridge end, looking back at the cat. Add a tin-can rattle and dust puffs at every pause. Remove or push the tall blue ring out of the sightline at the container yard, or make the cornered rat sit in a small bright light pool between containers with the ring moved well away.
2. Docks key, step 4: show the dropped key as a large floating shiny key with a light shaft over it and a second shaft over the barge's locked door. Hold the border message back by one step or fade it quickly so it does not fill the screen.
3. Docks kitten, steps 2 and 3: make the kitten visible. At step 2, have it jump down in view and sit under a shaft at the crate foot with a heartbeat-style pulse. At step 3, have the mother walk to the bridge end and stand under a taller light shaft, with call rings pulsing outward so she is the only calling cat; stop the woman in purple from showing an E prompt in the same shot (move her out of range or stop her waving).
4. Docks kitten, step 1: make the roof route legible. Put a light shaft on the warehouse roof edge, make the kitten bigger and visible on the roof with call rings, and glow the crates and fire escape steps as a stair of sparkles. Move the neighbour away from the quay path.
5. Docks sardine, step 1: put the fishmonger front and centre, big and watching, and make the sardine crate glow. Keep the lady in red off the sightline. Let a shaft mark the safe hiding spot behind the crate stack.
6. Reef camera, step 2: make the lilac sea glass large and shining with its own bright shaft, and have the octopus stare at it and reach toward it so the swap is visible. Make the camera in the octopus's tentacle clearly flashing in step 0 and 1.
7. Reef lanterns, step 3: make the three lantern corals tall with distinct halos, and light them one by one with big pulses visible from the cave exit. Have the glow fish hover over the lantern they will light. Step 2: make the sleeping fish brighter and bigger at the back of the cave.
8. Woods kitten, step 3: have the kitten visibly trot after the cat with a trail of paw prints, and show a tall light shaft over the mother at the camp food pile (like in step 1) so the way home is clear. Add call rings from the mother.
9. Woods kitten, step 0: put a light shaft at the fork where the faint trail leaves the main path, and have the mother stand there pointing down it.
10. Reef camera, steps 0, 1, 4: put the white flashing light on the octopus's den (taller, pulsing) and make the pebble ring and ladder dimmer. At step 4, put a bright shaft or bubbles column over the two high divers and make them larger.
11. Reef hatchling, steps 2 and 3: make the little turtle big and bright, with a short bubble trail, and have it wait and bob when the cat is far. At step 3, have it visibly swim behind the cat and Sela's light shaft grow brighter as they near.
12. Woods border, steps 1 to 3: make the violet puff bigger and make the violet paw prints appear on standing still (the cat's sniffing is the cue). Make the pale stranger's eyes glint from behind trunks and have it face away occasionally so creeping reads. Put a bright shaft on each border post.
13. Woods elders, steps 0 to 3: put a shaft on the bramble where the mouse pops up, make the mouse pop up and freeze in view. At step 3, draw the camp light shaft taller and brighter, and make sure the hand-off picture shows the cat already holding the mouse (shoot it after pickup, not before).
14. Docks sardine, step 3: put Old Salty on the crane in a light shaft, with call rings pulsing, and make the crates and container a glowing staircase of sparkles up to him.
15. Docks key steps 0 and 1: show a light shaft over the alley, and make each rat hole peek out a rat with a small bubble puff so the player sees "check every hole". Docks sardine step 0: make the gulls circle low over the market yard, with a light shaft, rather than the crane.


# Round 2 (after the stronger on-screen cues)

Same method and grading. The builders strengthened the cues and re-took the pictures; fresh players saw only each step's picture, the sound description and the goal line. Evidence: the `<place>-answers.json` files in the `blind/` folder (round 1 in `blind/round1/`). Pictures in `tools/verify/jobs-<place>-pics/` were consulted for borderline grades. The "change" column compares with the round 1 verdict above.

## Docks

| job | step | answer (short) | verdict | change | why |
|---|---|---|---|---|---|
| sardine | 0 listen | Walk forward along the path toward the yellow light and the crates | PASS | up (PARTIAL) | The light over the market yard drew them to the right place |
| sardine | 1 sneak | Head left toward the stalls where two cats are, looking for the calling cat | FAIL | same | Called the fishmonger "a person in a red coat"; ignored the glowing crate right ahead; went for the cats instead; no sneaking idea |
| sardine | 2 carry | Press E to grab a sardine | PASS | same | Sparkle plus prompt |
| sardine | 3 carry | Walk left past the building toward a tabby and a white cat | FAIL | down (PARTIAL) | Went to two ground cats; the tall light shaft (the crane) behind the lamp post was not read as "up there" |
| key | 0 listen | Walk toward the lamp post and the small white animal, following the squeak | PASS | up (PARTIAL) | Lamp light plus rat read as the target |
| key | 1 search | Walk toward the sparkles by a barrel; cannot see the rat | PARTIAL | same | Right area, no "check each hole" idea |
| key | 2 follow | Go forward past the barrels toward the small white creature with sparkles | PARTIAL | up (FAIL) | Now sees the rat and heads for it; "slowly, do not rush" is invisible |
| key | 3 hunt | Walk toward the black cat and blue container, rat likely went that way | PARTIAL | up (FAIL) | Heads to the right spot (rat sits in a light pool by the container) but credits the black cat; no stalking |
| key | 4 carry | Walk into the tall glowing column and look around for the bell or key | PARTIAL | up (FAIL) | Goes to the shaft, but does not know it marks the key, nor that the goal is the barge |
| kitten | 0 listen | Walk to the white cat at the lamp post, look up for the kitten | PASS | same | Mother plus light |
| kitten | 1 reach | Climb the crates, then the ladder, toward the mew | PASS | up (PARTIAL) | The crate and fire-escape stair now reads |
| kitten | 2 carry | On the roof, keep forward toward the light column; kitten not in view | FAIL | same | Picture is taken on the roof; the kitten (small ringed cat bottom-left, far below) is not noticed; they keep going rather than going down |
| kitten | 3 carry | Jump on the tugboat's crates to get past toward the calling cat | FAIL | same | Not carrying a kitten in their mind; ignored the light shaft over the mother at the bridge end (top left); chose the boat |

## Reef

| job | step | answer (short) | verdict | change | why |
|---|---|---|---|---|---|
| hatchling | 0 listen | Swim through the gap between the pillars toward the chime | PARTIAL | down (PASS) | Right direction; Sela and her light never named |
| hatchling | 1 search | Swim forward to the kelp, look for something small hiding in it | PASS | same | Went to the kelp |
| hatchling | 2 follow | Swim toward the glowing sparkly light in the kelp | PARTIAL | same | Goes to the light, no "follow slowly" |
| hatchling | 3 lead | Swim up to the turtle in the light beam, look whether the little one is behind it | PARTIAL | same | Goes to the beam (Sela) but thinks it is the goal rather than a place to lead the little one to |
| camera | 0 listen | Swim forward past the pillars toward the chime, watch for the flash | PARTIAL | same | No den or octopus named |
| camera | 1 sneak | Swim forward to the colourful pink coral and light beams | PARTIAL | same | Forward is right (the den's bubble column is ahead) but they chose the pink coral and no creeping |
| camera | 2 carry | Swim past the grey rock, look for the flash, check the dark hole on the left | FAIL | same | The lilac sea glass is not seen; the swap is invisible |
| camera | 3 carry | Press E to pick up the camera | PASS | same | Prompt plus sparkle |
| camera | 4 reach | Do not know; swim toward the bright sparkly light, maybe by the octopus | PARTIAL | same | The tall shaft is right (divers are in it) but not understood as "up to the divers" |
| lanterns | 0 listen | Swim to the stone archway and the glowing area beyond | PARTIAL | down (PASS) | Right way, but unsure where the Glow Cave is |
| lanterns | 1 reach | Swim into the glowing light between the two boulders | PASS | same | Went into the cave |
| lanterns | 2 lead | Go deeper into the cave, look for the dark corals | PARTIAL | same | Still looking for the corals inside; sleeping fish not noticed |
| lanterns | 3 repeat | Swim to the big pink glowing column in the background | PARTIAL | up (FAIL) | Heads for the lit coral garden; does not know to touch three in order |

## Woods

| job | step | answer (short) | verdict | change | why |
|---|---|---|---|---|---|
| kitten | 0 listen | Walk up the path toward the orange cat in the glowing ring, following paw prints | PASS | up (PARTIAL) | Mother at the fork plus ring |
| kitten | 1 listen | Keep walking toward the bright pale light | PASS | same | Shaft reads |
| kitten | 2 search | Walk into the clearing toward the sparkling kitten | PASS | same | Clear |
| kitten | 3 lead | Do not know; walk to the far edge, listen, try V meow | FAIL | same | Kitten not visible, no mother's light or following cue in the picture |
| border | 0 listen | Walk toward the ring of paw prints ahead | PASS | same | Good |
| border | 1 listen | Walk to the brown cat next to the purple sparkly ring, meow; unsure what the ring does | PARTIAL | same | Reaches the cat; the standing-still cue is not read |
| border | 2 sneak | Walk toward the small white cat in the blue ring near the pale trunk | PARTIAL | same | Finds the stranger, no creeping |
| border | 3 search | Do not know; walk back to the path, look for the other cat | FAIL | down (PARTIAL) | White cat gone; a shaft and sparkle beside a tree (the post) were not read as a goal |
| elders | 0 listen | Follow the path toward the squeak, which bends right | PARTIAL | same | Right direction, no named place |
| elders | 1 hunt | Walk toward the small brown mouse on the right near the bushes | PARTIAL | same | Right target; no stalking |
| elders | 2 carry | Press E to pick up the mouse | PASS | up (PARTIAL) | Picture now shows the mouse in front |
| elders | 3 carry | Carry the mouse toward the bell chime and the old cats' bramble ring, press E near them | PASS | up (PARTIAL) | Now holds the mouse and follows the chime and light to the camp |

## Summary

| place | PASS | PARTIAL | FAIL | total | round 1 (P / Pa / F) |
|---|---|---|---|---|---|
| Docks | 5 | 4 | 4 | 13 | 2 / 5 / 6 |
| Reef | 3 | 9 | 1 | 13 | 5 / 6 / 2 |
| Woods | 6 | 4 | 2 | 12 | 3 / 8 / 1 |
| Total | 14 | 17 | 7 | 38 | 10 / 19 / 9 |

(Recount note: the round 1 tables hold 38 rows, not 37. Counting the rows, round 1 was Docks 2/5/6, Reef 5/6/2, Woods 3/8/1, which is 10 PASS, 19 PARTIAL, 9 FAIL. The round 2 table's last column shows the round 1 row counts for that reason, apart from the round 1 Summary above.)

Net: 10 steps improved, 4 dropped one grade (sardine:3, hatchling:0, lanterns:0, border:3), the rest unchanged. FAILs fell from 9 to 7. The biggest gains are the docks key chase and the Woods elders carry; the Docks sardine and kitten jobs are still weak.

FAIL steps remaining: docks-sardine:1, docks-sardine:3, docks-kitten:2, docks-kitten:3, reef-camera:2, woods-kitten:3, woods-border:3.

## Remaining FAIL and PARTIAL: non-text fixes

FAIL steps:

- docks-sardine:1: make the fishmonger the biggest figure on screen, facing the cat, with a bright "eyes" cone (a lit view cone on the ground) so the danger is read; move the glowing sardine crate into the centre of the shot behind the barrow; the two ground cats at left should be moved out of the yard.
- docks-sardine:3: the crane shaft must read as a destination: put Old Salty in the shaft, with call rings on him; spawn a sparkle stair (crate, container, deck) leading up toward the shaft. The ground cats (tabby, white) must not stand near the lamp post.
- docks-kitten:2: take the picture at the crate foot, not on the roof; put the kitten in a short bright shaft with a heartbeat pulse at the crate foot, and glow the roof-edge drop (a ring of sparkles) so "go back down" reads. Remove the roof shaft once the kitten has scrambled down.
- docks-kitten:3: add a small kitten icon trotting behind the cat and a stronger shaft with call rings over the mother at the bridge end; end of bridge visible. Hide or block the tugboat crates (or lower them) so "jump on the boat" is not a route.
- reef-camera:2: put the lilac sea glass in its own tall shaft with a shimmer; have the octopus's eyes fix on it and one tentacle stretch toward it (visible from the picture); darken the rock and hole on the left.
- woods-kitten:3: the kitten must be in the picture (following the cat, with a small paw-print trail); put a tall light shaft over the mother at the camp food pile and call rings; remove the hint icon from the hand-off shot.
- woods-border:3: keep the stranger cat in view or leave it out entirely; put a pillar of light with sparkle burst on each of the two border posts (so the shot always shows at least one post), and a pulse ring that grows as the cat nears.

PARTIAL steps:

- docks-key:1, :2, :3: acceptable in part. A live player gets the squeak, rattle and the rat's own motion (it pauses and looks back), which a still cannot show. Still, a visible gold key glint on the rat should be bigger, and the black cat should be out of the sightline at step 3.
- docks-key:4: put a second shaft over the barge's locked door so key and goal are both marked; show the key floating and spinning in the first shaft.
- reef-hatchling:0, :2, :3: acceptable in part: the live player gets the chime, Sela's circling and the little turtle's bobbing. Fix for the stills: make Sela larger and stand in a taller shaft at step 0; at step 3 show the little turtle visibly trailing the cat.
- reef-camera:0, :1: put the white flash on the den's top, bigger and pulsing; dim the pebble ring.
- reef-camera:4: put the two divers (larger) at the top of the shaft with a bubble column; acceptable: live players can also see the shaft bubbles rise and hear the bell.
- reef-lanterns:0: put a bigger glow pulse at the cave mouth. Lanterns:2: make the sleeping fish bigger and brighter. Lanterns:3: acceptable in part: the lit lantern corals light up in order in the live game, which a still cannot show; make each halo a different tint.
- woods-border:1, :2: acceptable in part: the live cat turns its ear when still and the violet prints appear, and the stranger moves; these are motion cues. Make the violet puff bigger.
- woods-elders:0, :1: put the shaft on the bramble where the mouse pops up; acceptable for the stalk: the live mouse freezes and flees when rushed, which the cat learns by doing.

## Does anything block the pilot?

No remaining step is a certain dead end, because every step has a sound, a prompt and the glimpse goal line, and wandering gets there eventually. But two jobs are likely to stall a child: Docks kitten (steps 2 and 3, the kitten and the mother are not visible when they matter) and Docks sardine (steps 1 and 3, the fishmonger and the crane goal are not read). I would fix those four before the pilot. The other three FAILs (reef-camera:2, woods-kitten:3, woods-border:3) are the next priority and should at least be noted in the pilot as "watch for a stall here".


# Round 3 (last round, after the round-2 fixes)

Same method and grading. Builders fixed the round-2 FAILs with non-text cues and re-took pictures; fresh players (as a young reader) answered from the goal line, each step's picture and the sound description. Evidence: `blind/<place>-answers.json` (round 2 in `blind/round2/`, round 1 in `blind/round1/`). Grades come from the answers against each `<place>-key.json`; I did not re-open the pictures, because no grade sat on the edge of a picture-only question. "Change" compares with round 2.

## Docks

| job | step | answer (short) | verdict | change | why |
|---|---|---|---|---|---|
| sardine | 0 listen | Walk forward toward the gull cry and the tall yellow light | PASS | same | Light over the market yard drew them |
| sardine | 1 sneak | Head toward the lady in orange and the boxes, the calling cat is near there | PARTIAL | up (FAIL) | Now goes to the right area (fishmonger and crates); no sneaking idea |
| sardine | 2 carry | E to pick up the sardine by the box | PASS | same | Sparkle plus prompt |
| sardine | 3 carry | E to touch noses with Dumpling, the black cat beside me | FAIL | same | The E prompt for the neighbouring cat out-shouts the crane; the crane is never mentioned |
| key | 0 listen | Follow the sidewalk toward the small white figure | PASS | same | Rat read as the target |
| key | 1 search | Go to the sparkle by the barrel and the small white object | PARTIAL | same | Right area, not "check each hole" |
| key | 2 follow | Go to the sparkle by the wall and the dark hole, look there | PARTIAL | same | Goes to the spot, does not see a rat to follow slowly |
| key | 3 hunt | Rat and running icons lit; go to the sparkle by the blue container | PARTIAL | same | Right place, no stalking |
| key | 4 carry | Unsure; step further into the glowing column, try E | PARTIAL | same | Reaches the key's shaft; barge not known |
| kitten | 0 listen | Walk to the white cat by the lamp post | PASS | same | Mother plus light |
| kitten | 1 reach | Climb the crates, then the ladder | PASS | same | Stair of crates and fire escape reads |
| kitten | 2 carry | Unsure; go to the glowing yellow spot by the brick building, look up | PARTIAL | up (FAIL) | Goes to the right spot (crate foot) but looks up, so does not see "pick up the kitten" |
| kitten | 3 carry | E to put the kitten down, then go up the wooden steps toward the calling mother | PARTIAL | up (FAIL) | Now knows they are carrying the kitten and heads to the mother; would drop it too early |

## Reef

| job | step | answer (short) | verdict | change | why |
|---|---|---|---|---|---|
| hatchling | 0 listen | Swim through the arch toward the chime | PARTIAL | same | Right way; Sela not named |
| hatchling | 1 search | Swim forward and right toward the turtle and the kelp | PASS | same | Goes into the kelp |
| hatchling | 2 follow | Swim toward the sparkle in the kelp | PARTIAL | same | No "slowly, follow" |
| hatchling | 3 lead | Swim up to the creature in the light beam, press E | PARTIAL | same | Knows it is the little one, but not that it should be led to Sela |
| camera | 0 listen | Swim past the pillars toward the ring of stones and the glow | PARTIAL | same | No den or octopus named |
| camera | 1 sneak | Head to the bubble column ahead where the chime comes from | PARTIAL | same | Right place (the den's bubble column); no creeping |
| camera | 2 carry | Swim left to the dark cave with the octopus, since the camera is by the octopus | FAIL | same | Still never sees the lilac sea glass; goes to the octopus instead of fetching the glass |
| camera | 3 carry | E to pick up the camera | PASS | same | Prompt plus sparkle |
| camera | 4 reach | Unsure; swim past the sand wall toward the bubbles and sparkles | PARTIAL | same | Goes toward the divers' bubble shaft, not "up to the divers" |
| lanterns | 0 listen | Swim forward through the arch toward the light | PASS | up (PARTIAL) | Glow at the cave mouth now read |
| lanterns | 1 reach | Swim into the glowing cave following the tiny lights | PASS | same | Good |
| lanterns | 2 lead | No lantern coral visible; keep going up the passage to the far end | PARTIAL | same | Does not notice sleeping fish to wake and lead |
| lanterns | 3 repeat | Do not know; swim to the pink glowing column | PARTIAL | same | Goes to the lit garden; no "touch three in order" |

## Woods

| job | step | answer (short) | verdict | change | why |
|---|---|---|---|---|---|
| kitten | 0 listen | Follow the path toward the orange cat in the ring | PASS | same | Mother at the fork |
| kitten | 1 listen | Keep walking up the path toward the pale tall shape and the mew | PASS | same | Shaft reads |
| kitten | 2 search | Walk into the clearing to the sparkling kitten | PASS | same | Clear |
| kitten | 3 lead | A striped kitten is right beside me; walk to it and press E | PARTIAL | up (FAIL) | The kitten is now in the picture, and they go to it; no sense of leading it home to the mother's light |
| border | 0 listen | Walk over the paw-print ring toward the pale light and the calling cat | PASS | same | Good |
| border | 1 listen | Walk to the dark cat, press E; unsure what the purple ring does | PARTIAL | same | Reaches the cat; standing-still cue not read |
| border | 2 sneak | Walk to the white cat in the blue ring, press E | PARTIAL | same | Finds the stranger; would walk up openly |
| border | 3 search | Walk into the sparkling pale spot past the big tree | PARTIAL | up (FAIL) | Now heads for the light at a post; no idea there are two to mark |
| elders | 0 listen | Follow the path toward the squeak | PARTIAL | same | Right way, no named place |
| elders | 1 hunt | Walk to the small brown mouse on the right near the bushes, press E | PARTIAL | same | Right target; would rush instead of stalking |
| elders | 2 carry | E to pick up the mouse | PASS | same | Mouse in front |
| elders | 3 carry | Holding the mouse; carry it toward the chime and the ring marker | PASS | same | Follows chime and light to camp |

## Summary: all three rounds side by side

| place | round 1 (P / Pa / F) | round 2 (P / Pa / F) | round 3 (P / Pa / F) | steps |
|---|---|---|---|---|
| Docks | 2 / 5 / 6 | 5 / 4 / 4 | 5 / 7 / 1 | 13 |
| Reef | 5 / 6 / 2 | 3 / 9 / 1 | 4 / 8 / 1 | 13 |
| Woods | 3 / 8 / 1 | 6 / 4 / 2 | 6 / 6 / 0 | 12 |
| Total | 10 / 19 / 9 | 14 / 17 / 7 | 15 / 21 / 2 | 38 |

Net since round 2: 6 steps up (sardine:1, kitten:2, kitten:3 at Docks; woods kitten:3 and border:3; reef lanterns:0), 0 down, the rest unchanged. FAILs fell 9 to 7 to 2. PASSes rose only 10 to 14 to 15: the gain came mostly from FAIL turning PARTIAL, as the player now sees the right actor or place, but the verb (sneak, follow, stalk, lead, repeat) is still not read from stills alone.

## Remaining FAILs and a non-text fix for each

- docks-sardine:3 (carry the sardine up the crane): the player presses E on the ground cat next to them. Fix: move Dumpling (and every cat with an E prompt) out of range at the hand-off so no neighbour prompt shows; put Old Salty in a tall shaft on the crane cab with call rings pulsing on him; lay a glowing sparkle stair (crate, container, deck) rising toward him, and make the carried sardine itself shine so the pair "sardine plus cat on high" reads.
- reef-camera:2 (fetch the lilac sea glass for the octopus): the player goes to the octopus. Fix: put the lilac glass in its own tall shimmering shaft on the sand, well away from the den, and have the octopus's eyes track it with one tentacle reaching out toward it at the hand-off, then make the octopus pulse toward the cat's mouth once the glass is held. The camera could also be dropped from the octopus's grip only after the glass arrives, so the swap is seen.

## Remaining PARTIAL: cheap improvements for the cue-only steps

- docks-key:1 to 4, woods-elders:0 and :1, woods-border:1 to :3, reef-hatchling:0, :2, :3, reef-camera:0, :1, :4, reef-lanterns:2 and :3: all give the right area. The missing piece is the verb, which the live game teaches through motion (the rat pausing and looking back, the mouse freezing and fleeing if rushed, the violet prints that appear when still, the little turtle waiting, the glow fish waking and trailing, the coral lighting in order). No further still-image fix is worth another round for these.

## Ready for the kids' playtest?

Yes, with a short watch list. No step is a certain dead end: every step has a sound, a prompt and the goal line, and in all nine jobs a wandering child lands at the right place for each step except the two FAILs. The grades above are a floor for a still picture. A live child also gets what stills cannot show: motion (the rat that pauses, the mouse that bolts when rushed, the turtle that waits, the stranger cat that turns away), directional sound (the real game pans the sound, while the test said only "from ahead"), the cat's ear turning toward the sound or the violet smell, and the help ladder that escalates when the child stalls. Round 3 therefore probably understates how well the verbs land and could also overstate "go to the light" steps, which a still rewards generously.

Watch these steps live, in this order: (1) docks-sardine:3 (does the child climb or stay on the ground; time how long before the help ladder fires), (2) reef-camera:2 (does the child ever find the lilac glass unaided), (3) docks-kitten:2 and :3 (does the child pick up the kitten at the crate foot, and carry rather than drop it), (4) woods-border:3 (do they find both posts), (5) woods-kitten:3 (does the kitten follow and does the child walk it home). Also note whether children take the verb steps (sneak, stalk, follow) slowly of their own accord or rush and trip the flee behaviour. If a child stalls more than about a minute at any of these without the help ladder making progress, the two fixes above are the first changes to make.

## Wave 1 — new areas (2026-11-30)

Five areas, one job each, four steps each. Blind players saw only the premise, one picture and one sound line per step. Answers number steps 0..3; manifests number 1..4; matched by order. Pictures were not reopened: no answer was borderline enough to need them.

### Neighborhood (neighborhood-seed)

| job | step | answer (short) | verdict | why |
|---|---|---|---|---|
| neighborhood-seed | 0 listen | Trot down the road to the squirrel and feeder | PASS | Right target and place |
| neighborhood-seed | 1 follow | Sneak left after the squirrel, keep close | PASS | Follows, close, no rushing |
| neighborhood-seed | 2 reach | Walk up the road, grab a seed, go to the tall sign where the scolding is | PARTIAL | Reads the billboard from the sound, but plans to walk, not climb the crates |
| neighborhood-seed | 3 carry | Jump down, grab the bag, head up the street to the birds | PASS | Bag and birds both found |

Fix for step 2: make the crates a staircase the squirrel uses. The squirrel hops crate to crate, pausing to chatter on each one so the child sees what it climbs. Frame the camera low so crates, billboard and squirrel are in one view. Add a thump-and-scrabble sound from the crates, panned toward them.

### Park (park-picnic)

| job | step | answer (short) | verdict | why |
|---|---|---|---|---|
| park-picnic | 0 listen | Walk to the girl by the big tree, toward the squirrel | PASS | Girl and tree both found |
| park-picnic | 1 reach | Walk past the bench to the big tree where the squirrel peeks | PARTIAL | Right tree, but no hop onto the bench and up |
| park-picnic | 2 hunt | Run across the grass after the squirrel, bush to bush | PARTIAL | Right target; rushes instead of sneaking and pouncing |
| park-picnic | 3 carry | Press E on the sandwich, take it to the girl | PASS | Pick-up and destination both right |

Fix for step 1: the squirrel dangles the sandwich from the branch, and a second, smaller squirrel (a critter) hops from the bench up the limb as a demonstration. The girl turns and points at the bench, not the tree. Keep the bench and branch in one camera frame.

Fix for step 2: the squirrel should stop, look back, and bolt if the cat comes at it fast, then freeze again. Add a rustle only when the cat is still. The girl should crouch low with a finger to her lips (a character act) to model sneaking.

### Farm (farm-kitten)

| job | step | answer (short) | verdict | why |
|---|---|---|---|---|
| farm-kitten | 0 listen | Walk up the dirt path toward the red barn | PARTIAL | Follows the mew along the lane, but stops at the barn instead of the field edge |
| farm-kitten | 1 search | Push into the wheat toward the swaying patch | PASS | Reads the sway and the mew |
| farm-kitten | 2 carry | Press E to pick up the kitten | PASS | Prompt and kitten both seen |
| farm-kitten | 3 carry | Follow the path past the barn corner toward the hay bales | PARTIAL | Goes to the bales, but no sign of climbing them to the loft |

Fix for step 0: the barn cat trots past the barn, stops, and looks back at the child, ears toward the field. A crow or two lifts out of the wheat as she arrives. Frame the camera so the barn corner and the field edge are both visible.

Fix for step 3: the barn cat jumps from bale to bale up to the loft opening and calls from the top, so the climb route is drawn by her act. A mew from above, panned to the loft. Keep the bale stair and loft in the camera frame at the hand-off.

### Fair (fair-juggler)

| job | step | answer (short) | verdict | why |
|---|---|---|---|---|
| fair-juggler | 0 listen | Walk up the middle path to the juggler, toward the shiny pin | PASS | Juggler and pin both read |
| fair-juggler | 1 search | Grab the sparkly pin by the candy stall, then follow the juggler | PARTIAL | Finds one pin; no sense there are two, and leaves with the juggler |
| fair-juggler | 2 reach | Take the path to the striped tower for the gull; look at the sparkle on the way | PARTIAL | Reads the tower and gull, but not the climb inside |
| fair-juggler | 3 carry | Slide down the slide, get the pin, carry it to the juggler | PASS | The pin and the juggler both found; the slide is a sensible reading |

Fix for step 1: after the child picks up the first pin, the juggler holds up two fingers and glances toward the teacups (a character act). A second chime sounds from the teacups side only. Keep the teacups visible in the frame when the first pin is taken.

Fix for step 2: the gull drops a feather down the tower stair, and a small mouse or bird (a critter) runs up the inside stair. The tower door stands open and its inside is framed with the first steps in view. A flapping-and-cry sound from the top, panned up.

### Market (market-cheese)

| job | step | answer (short) | verdict | why |
|---|---|---|---|---|
| market-cheese | 0 listen | Chase the rolling cheese across the cobbles toward the fountain | PASS | Follows the rattle and the shouting man to the cheese |
| market-cheese | 1 follow | Keep going toward the fountain, look around it for the cheese | PARTIAL | Right area; misses that the cheese ends at the fish stall, and does not read a walking pace |
| market-cheese | 2 sneak | Walk over to the fish stall, check near the stray | PARTIAL | Right place; would walk in openly and be seen |
| market-cheese | 3 carry | Press E on the cheese, carry it back to the seller | PASS | Pick-up and destination right |

Fix for step 1: the cheese rolls in short stages and wobbles to a stop each time, so the child can catch up. Add a dull "bonk" from the fish stall end, panned there. The seller points at the fish stall (a character act) after the fountain bump.

Fix for step 2: the stray cat sits facing the child with a visible turning head. It looks away while a gull or pigeon (a critter) lands on the other side of the stall, which shows when to move. The camera frames the crates and stall back as a shaded route.

### Wave 1 summary

| area | PASS | PARTIAL | FAIL |
|---|---|---|---|
| neighborhood | 3 | 1 | 0 |
| park | 2 | 2 | 0 |
| farm | 2 | 2 | 0 |
| fair | 2 | 2 | 0 |
| market | 2 | 2 | 0 |
| total | 11 | 9 | 0 |

No FAIL: every step led the player to the right place. The PARTIALs are the same verb problem as in the earlier rounds: climb, sneak and stalk are not read from a still, and the live game teaches them through motion. Watch these live first: park-picnic:1 and :2 (bench hop, sneak), market-cheese:2 (sneak past the stray), neighborhood-seed:2 (crate climb), farm-kitten:3 (bale climb).

## Wave 2 — new areas (2026-11-30)

Blind players saw only the premise, one picture and a sentence of sound per step. Pictures for house steps 1 and 4 and seaside step 4 predate the builders' Fix round 1; that is noted where it matters.

### Roofs (roofs-pigeon)

| job | step | answer (short) | verdict | why |
|---|---|---|---|---|
| roofs-pigeon | 1 listen | Walk forward and a little left toward the white pigeon | PARTIAL | Right target and direction; no sense that the bin and shed roof are a climb |
| roofs-pigeon | 2 follow | Jump the gap to the next roof toward the pigeon call | PASS | Roof-to-roof following read correctly; the nap pad was rightly ignored |
| roofs-pigeon | 3 reach | Walk at the clock tower and look for a way up to the balcony | PASS | Tower, height and the cheeping above all read |
| roofs-pigeon | 4 lead | Cross the roof toward the call, check the white figure on the way | PARTIAL | Right direction; does not read the chick as a follower to lead to the loft |

Fix for step 1: the white pigeon hops onto the bin lid, then the shed roof, and looks back down at the cat (a character act), so the climb is drawn by her act. Keep the bin and shed roof in the frame.

Fix for step 4: the chick visibly hops after the cat in the frame (a critter), the white pigeon flies a short hop ahead and lands facing the cat, and the loft call sounds panned from the far end of the roof. Frame the cat, the chick and the open roof beyond together.

### House (house-toymouse)

| job | step | answer (short) | verdict | why |
|---|---|---|---|---|
| house-toymouse | 1 listen | Walk forward through the doorway toward the hallway where the kitten mews | PARTIAL | Right direction (the hall); stairs and "up" not read, the high squeak was ignored. Pre-fix picture had no Mochi in it |
| house-toymouse | 2 reach | Follow the rug forward to the blue bedroom where the kitten is | PARTIAL | Follows the kitten, stops at the bedroom; the attic stair is not read |
| house-toymouse | 3 carry | Walk to the sparkles near the boxes and the red figure | PASS | Toy pile reached; walking onto it picks it up |
| house-toymouse | 4 sneak | Press E to put it down, then walk toward the kitten by the doorway | FAIL | Would drop the mouse too early and walk in without a sneak; the dog is not read and the stairs are skipped. Pre-fix picture (dog not lifted, Mochi absent); Fix round 1 drives the dog's head up as the tell and shows Mochi by the rug, which addresses it, but the new picture needs a re-test |
| house-toymouse | 5 carry | Press E, walk to the green rug and the orange kitten by the fireplace | PASS | Target and drop both right |

Fix for step 1: Mochi pauses at the foot of the stairs, looks back at the cat, then bounds up the first steps. A squeak from high up, panned up. Keep the staircase in the frame.

Fix for step 2: Mochi stops at the bedroom's back door, looks up the attic stair, and mews from the top step; a squeak panned overhead. Keep the stair opening in view.

Fix for step 4: the old dog lifts his chin (the tell) and lowers it while Mochi stays curled on the rug beside him. A soft "tick-tick" from the dog's tail when he is watching, silent when he looks away. Frame the dog and Mochi together, from behind the cat.

### Seaside (seaside-flag)

| job | step | answer (short) | verdict | why |
|---|---|---|---|---|
| seaside-flag | 1 listen | Head up the boardwalk toward the pier and the gull; check the boy left | PASS | Pier and gull read, boy noted |
| seaside-flag | 2 sneak | Walk up the pier ramp toward the gull at the far end | PARTIAL | Right place; would walk in openly, crates not read as cover |
| seaside-flag | 3 hunt | Keep to the pier where the gull stands on the deck; ignore the nibble prompt | PARTIAL | Right place; no chase or pounce |
| seaside-flag | 4 carry | Walk along the pier past the crate, cut back to the sand, look for the flag | FAIL | Never reads the flag on the deck or the boy waving; sounds sent the player to the beach end. Pre-fix picture: boy and a stray villager placed wrongly. Fix round 1 puts the boy at the pier's landward end, jumping and waving once the gull lets go, hides the stray villager, and the boy trots back ahead of the cat. This addresses the cause, but the re-shot picture cannot show it (the harness credits steps instantly), so it needs a live check |

Fix for step 2: the gull turns its head away from the child on a regular beat, and a small crab (a critter) scuttles out from behind the crates just as it turns. The camera frames the crates as a dark strip leading to the post.

Fix for step 3: the gull bolts along the deck with a flap-and-squawk sound that pans along the pier, stopping at each bolt-hole to look back. Frame the whole deck so the run is visible.

Fix for step 4: the flag lies on the deck with the gull flying off, and the boy runs to the landward end waving and calling; the call sounds from the pier foot, not from the beach. Keep the boy and the flag in one frame.

### Lighthouse (lighthouse-glasses)

| job | step | answer (short) | verdict | why |
|---|---|---|---|---|
| lighthouse-glasses | 1 listen | Head toward the mewing cat by the boat; the crab rattles in on the right | PARTIAL | Follows the cat, not the crab; picture was mostly empty so only sound carried it |
| lighthouse-glasses | 2 follow | Walk toward the crab rattling across the sand | PASS | Crab followed |
| lighthouse-glasses | 3 reach | Go forward and up to the rock where the red crab sits | PASS | Crab on the rock reads; the hop is implied |
| lighthouse-glasses | 4 carry | Nothing close by; follow the cat mewing up the cliff path | PARTIAL | Follows the cat up the path but does not read the glasses to pick up |

Fix for step 1: the crab scuttles across the front of the frame past the cat with a glint at its claws, and the cat turns to watch it. Rattle panned in from the crab's side, louder than the cat's mew.

Fix for step 4: the crab drops the glasses with a "clink" panned from the sand patch, and the cat sits beside them, looks back at the player, then trots up the path. Frame the glasses and the cat's path in one view.

### Treehouse (treehouse-kite)

| job | step | answer (short) | verdict | why |
|---|---|---|---|---|
| treehouse-kite | 1 listen | Run toward the treehouse with the yellow flag, where the call comes from | PARTIAL | Right general area; the girl and the stair foot are not named |
| treehouse-kite | 2 reach | Climb the wooden staircase up toward the sound above | PASS | Stair and height both read |
| treehouse-kite | 3 sneak | Follow the walkway to the high platform; a kite near the top right | PARTIAL | Kite and platform seen; no sneak or owl |
| treehouse-kite | 4 carry | Press E to grab the kite | PASS | Pickup right |
| treehouse-kite | 5 carry | Ring the bell beside me to get the child's attention | FAIL | Wrong action: the bell prompt on the walk distracted from carrying the kite down; the girl calling below was heard but not followed |

Fix for step 1: the girl runs from the swings to the foot of the stair, stops, points up and jumps, and calls from there (a character act). Keep the stair foot and the girl in the frame.

Fix for step 3: the owl turns its head away on a slow beat, and a leaf or a small bird (a critter) flutters past on the far side when it turns. Frame the owl and the bell tower pocket beyond it in one shot.

Fix for step 5: the girl waves from the Bookshop deck and runs ahead down the walk, looking back each few steps; the kite is visibly held in the cat's mouth. Take the bell out of range of the carrying route, or frame the girl's run so she, not the bell, is the point. The girl's call sounds from below, panned ahead.

### Wave 2 summary

| area | PASS | PARTIAL | FAIL |
|---|---|---|---|
| roofs | 2 | 2 | 0 |
| house | 2 | 2 | 1 |
| seaside | 1 | 2 | 1 |
| lighthouse | 2 | 2 | 0 |
| treehouse | 2 | 2 | 1 |
| total | 9 | 10 | 3 |

Three FAILs. House:4 and seaside:4 use pre-fix pictures and Fix round 1 addresses their causes; both need a re-shoot and a live check. Treehouse:5 is a real wrong-action risk (the bell prompt), not covered by any fix round yet.
## Wave 3 — new areas (2026-11-30)

Blind players (a young reader shown only the picture, the one-line goal and a plain sentence of what is heard) graded against the keys. Stills cannot show motion, so "follow", "lead" and "sneak" steps are graded as a floor.

### Greenhouse (greenhouse-hat): 3 PASS / 1 PARTIAL / 0 FAIL

| job | step | answer | verdict | why |
|---|---|---|---|---|
| greenhouse-hat | 1 listen | Walk forward and right toward the blue bird by the lamp post and shed | PASS | Goes to the shed where the bird chirps |
| greenhouse-hat | 2 reach | Walk to the shed and climb onto the roof to the bird | PASS | Right target and verb |
| greenhouse-hat | 3 follow | Already on the roof; walk forward along it to the sparkling bird | PARTIAL | Right target (the bird) but treats it as a still goal, no idea it leads into the Palm House |
| greenhouse-hat | 4 deliver | Press E on the hat, then head down the hall to the gardener's voice | PASS | Pick-up and delivery both read |

Fixes: step 3 (picture-rig limit: the bird's waiting-at-each-stop flight cannot be shown). Have the bird take off from the roof toward the Palm House door with a wing-flap sound that pans along the route, and frame the camera so the south door is open and bright behind the bird.

### Jungle (jungle-chick): 0 PASS / 3 PARTIAL / 1 FAIL

| job | step | answer | verdict | why |
|---|---|---|---|---|
| jungle-chick | 1 listen | Go forward-left toward the faint peeping, around the pond | PARTIAL | Heads for the chick sound (right area) but not "follow the swooping parrot"; the parrot is read as the distraction |
| jungle-chick | 2 follow | Step forward-left toward the peep and the small green creature, watch the parrot | PARTIAL | Finds the chick but no sense of following it east to the bridge |
| jungle-chick | 3 grab | Step forward and look at the grass for the chick | PARTIAL | Right place, no pick-up action (no E prompt read) |
| jungle-chick | 4 deliver | Press E to put the chick down, then follow the parrot north across the river | FAIL | Drops it at once and goes the wrong way; the nest on the hill branch is not read |

Fixes: step 1 (rig limit: the swoop and the look-back are motion) have the parrot's swoop pass low across the cat's view and settle with its head turned back, its call panning toward the grove, so the cat's ear leads the same way as the chick peep. Step 2 (rig limit) have the chick hop only a short way, pause facing the cat, and the camera frame the bridge's end behind it. Step 3 frame the chick close and centred at the bridge end with its peep right in front so the pick-up prompt shows. Step 4 (the parrot flying north is a false lead): make the parrot fly UP the hill, not over the river, so the call comes from the branch; frame the nest on the low branch and have the parent bird sit by it, bobbing, with a sibling chick peeping from the nest, so "chick to the nest" reads. Do not show the put-down prompt until the cat is under the branch.

### Moon (moon-moonling): 1 PASS / 2 PARTIAL / 0 FAIL

| job | step | answer | verdict | why |
|---|---|---|---|---|
| moon-moonling | 1 listen | Follow Pip's glow, then head to the big moonling's beep in the crater | PASS | Pip and the crater both read |
| moon-moonling | 2 reach | Head north toward the ridge where the squeak came from, Pip close | PARTIAL | Right direction, but no "hop up the pillars" verb |
| moon-moonling | 3 lead | Look around for the little moonling, then turn south to the crater to find its mum | PARTIAL | Goes home to the crater but as a search, not leading the little one |

Fixes: step 2 have the little moonling bounce on the top of the nearest pillar in plain sight with a squeak at each bounce, and have Pip roll to the pillar's foot and point his light up the stack. Step 3 (rig limit: the follow-bounce is motion) put the little moonling right in front of the cat, facing away toward the crater, with a short hop-and-wait pattern, and let the big moonling blink in step with the little one's hops so the pair reads.

### Crystal (crystal-bat): 1 PASS / 2 PARTIAL / 1 FAIL

| job | step | answer | verdict | why |
|---|---|---|---|---|
| crystal-bat | 1 listen | Walk forward through the arch toward the bat above it | FAIL | Goes to the mother under the arch, not west into the dark hall; Lumi's turn is missed |
| crystal-bat | 2 follow | Turn left and follow the chiming bugs west down the hall | PASS | Bugs and the faint squeak read |
| crystal-bat | 3 reach | Walk up to the purple shelf with the ring, look up for the baby | PARTIAL | Right place, no hop-up verb |
| crystal-bat | 4 lead | Turn round to find the baby, head back toward the arch | PARTIAL | Right destination, but no sense of bringing the baby along |

Fixes: step 1 (not a rig limit: the sound line puts the mother directly overhead) make Lumi drift a body-length ahead of the cat toward the west hall, glowing brighter and pausing at the hall mouth, and quieten the mother's squeak to a steady, faint call while the hall's answer is the louder one; frame the camera down the hall with Lumi in the foreground. Step 3 put two small glow stones as steps up to the shelf, and have the baby peep and wiggle its wings at the edge. Step 4 (rig limit) have the baby flutter in a short hop right at the cat's tail, its peeps close behind, and the mother turn her head and answer at each peep.

### Snowville (snowville-ginger): 3 PASS / 1 PARTIAL / 1 FAIL

| job | step | answer | verdict | why |
|---|---|---|---|---|
| snowville-ginger | 1 listen | Go up-left toward the baker calling close by | PASS | Reaches the baker by the arch |
| snowville-ginger | 2 follow | Keep walking up the lane toward the lamp post where the robin is | PARTIAL | Right direction and lamp, but treats it as one goal rather than a trail |
| snowville-ginger | 3 sneak | Turn left and head to the lamp post where the robin chirped | FAIL | The picture and sound show only the robin; the fox and brazier are not a lead |
| snowville-ginger | 4 grab | Press E on the gingerbread cat in front of me | PASS | Prompt and sparkle read |
| snowville-ginger | 5 deliver | Walk through the arch to the baker, press E to give it back | PASS | Baker call and bell read |

Fixes: step 2 (rig limit: the robin's hop is motion) frame two lamp posts in line, and have the robin hop between them, shaking a little snow at each, looking back. Step 3 (picture-rig limit may explain part: the fox is not in the still) put the sleeping fox's tail and a curl of fire-warm glow in the foreground, give her a slow breathing snore sound from the court, and have the robin sit silent and tuck its head under its wing so the only live lead is the snore; frame the brazier between the cat and the fox so the creep-behind-it path reads.

### Wave 3 totals

| place | P / Pa / F | steps |
|---|---|---|
| Greenhouse | 3 / 1 / 0 | 4 |
| Jungle | 0 / 3 / 1 | 4 |
| Moon | 1 / 2 / 0 | 3 |
| Crystal | 1 / 2 / 1 | 4 |
| Snowville | 3 / 1 / 1 | 5 |
| Total | 8 / 9 / 3 | 20 |

Remaining FAILs: jungle-chick:4 (not a rig limit; the north-flying parrot is a false lead), crystal-bat:1 (not a rig limit; the overhead squeak pulls the player to the mother), snowville-ginger:3 (partly a rig limit; the fox is not in the still).


## Wave 4 — new areas (2026-11-30)

### River (river-duckling): 1 PASS / 3 PARTIAL / 0 FAIL

| job | step | answer | verdict | why |
|---|---|---|---|---|
| river-duckling | 1 listen | Run up the dirt path and bend right toward the quacking | PARTIAL | Right direction, but the mother duck is not seen as the one to follow |
| river-duckling | 2 wade | Walk straight to the pond edge, toward the sparkles and the splash | PARTIAL | Right place, but stops at the edge; no wade-in verb |
| river-duckling | 3 search | Go left into the tall reeds where the thin peep is | PASS | Peep and rustle led to the swaying reeds |
| river-duckling | 4 lead | Press E to pick up the duckling and carry it back to the mother across the water | PARTIAL | Right target, wrong verb (carry, not lead); the duckling is too close to read as a follower |

Fixes: step 1 have the mother duck waddle a few body-lengths up the path, stop, turn her head back at the cat and quack, so she is the moving thing in the picture. Step 2 put the mother duck out on the water with a ring of ripples and a small splash, and let a little wake trail from her to the shallows so the water reads as the way in. Step 4 (picture-rig limit: following is motion) place the duckling a few paces behind the cat's tail with its peeps trailing, and have the mother duck face it and quack at each peep so the pair reads as walk-it-home, not pick-it-up.

### Moor (moor-apprentice): 0 PASS / 4 PARTIAL / 1 FAIL

| job | step | answer | verdict | why |
|---|---|---|---|---|
| moor-apprentice | 1 listen | Walk forward along the path toward the calling and press E to touch noses with Baron von Fluff | PARTIAL | Right direction, but a bystander cat in front is taken as the target |
| moor-apprentice | 2 listen | Head forward and cross the river toward the little cat on the far bank | FAIL | Crosses the river now; the guide leads round its end, and the young cat belongs to step 4 |
| moor-apprentice | 3 reach | Walk forward and bear right toward the tall grey rock stack | PARTIAL | Right target, no hop-up verb |
| moor-apprentice | 4 wade | Press E to pick up the gorse flower first, then head right toward the river | PARTIAL | Right direction, but a gorse prompt distracts and there is no log-bridge or wade verb |
| moor-apprentice | 5 lead | Keep walking forward over the river toward the calling cat, the young cat trailing | PARTIAL | Sees the young cat follows, but goes back across the river instead of home to the guide |

Fixes: step 1 (not a rig limit) keep Baron von Fluff out of the cat's line to the guide, or let the pale guide cat stand clear in front with her tail up and call, so she is the nearest and brightest cat. Step 2 (not a rig limit; the Moor's last picture also predates its final edit, so re-shoot before judging) have the guide run on along the near bank past the river's end and wait with her back to the cat, and quieten the faint far-bank call during this step so no young cat is heard before step 4. Step 3 put the low rock in the foreground as a step toward the tall rock, with the guide gazing up at its top and a skylark or small bird taking off from the summit. Step 4 keep the gorse out of the shot at the bank, put the log bridge between the cat and the young cat in the frame, and let the young cat mew and hop at the water's edge on the far side. Step 5 (rig limit: the follow is motion) put the young cat tight at the cat's tail, facing the camera, and the guide cat in front facing back toward the camp with her calls getting louder, and keep the river out of the frame.

### Pines (pines-egg): 3 PASS / 2 PARTIAL / 0 FAIL

| job | step | answer | verdict | why |
|---|---|---|---|---|
| pines-egg | 1 listen | Walk up the dirt path toward the green egg with the gold ring | PARTIAL | Right way (up the path), but heads for an egg-shaped pickup, not the duck |
| pines-egg | 2 listen | Keep going up the path, then cut right onto the grass by the water where the ducks are fussing | PASS | Two fussing ducks and the egg read |
| pines-egg | 3 wade | Head left toward the sparkles at the water's edge where the small white egg is | PARTIAL | Right target, stops at the edge; no wade-in verb |
| pines-egg | 4 carry | Press E to pick up the duck egg | PASS | Prompt, chime and quack beside the paws read |
| pines-egg | 5 carry | Carry the egg along the shore toward the dock and island, press E to put it down | PASS | Far quack across the bay led to the island |

Fixes: step 1 have the mother duck waddle ahead on the path, stop and quack back at the cat, and keep the gold-ringed decoration out of the first picture so the duck is the only lead. Step 3 put one duck standing knee-deep in the shallows beside the egg, bobbing its head at it, and a ring of ripples round the egg so the shallows read as the way in.

### Gorge (gorge-echo): 0 PASS / 2 PARTIAL / 1 FAIL

| job | step | answer | verdict | why |
|---|---|---|---|---|
| gorge-echo | 1 listen | Walk forward and a little right toward the calling cat; leave the orange cat with the ring alone | PARTIAL | Right direction by sound, but the ginger guide is dismissed as a pickup and the stream crossing is missed |
| gorge-echo | 2 search | Keep walking straight up the path toward the red cat in the distance; skip the orange cat | FAIL | Misses the cave entirely and follows a distant false lead |
| gorge-echo | 3 lead | Turn around to find the young cat, then look for a high spot to reach the cat calling from up high | PARTIAL | Both ends of the job read, but no sense of leading her up the legs |

Fixes: step 1 (not a rig limit) have the ginger guide stand on the far bank, facing the cat, calling with her tail up, and put the stepping stones in a clear line between them; keep the ring pickup out of her space. Step 2 (not a rig limit; the guide's gaze is a still) place the ginger guide at the cave mouth, facing into it, with a faint glow or a flicker of dust at the entrance, and make the echo louder from the cave side while the distant red cat falls silent; frame the camera on the cave mouth. Step 3 (rig limit: the follow is motion) put the young cat tight at the cat's tail looking up, and the clan cat on the ledge above, calling down, with the first leg of the climb in the frame.

### Wave 4 totals

| place | P / Pa / F | steps |
|---|---|---|
| River | 1 / 3 / 0 | 4 |
| Moor | 0 / 4 / 1 | 5 |
| Pines | 3 / 2 / 0 | 5 |
| Gorge | 0 / 2 / 1 | 3 |
| Total | 4 / 11 / 2 | 17 |

Remaining FAILs: moor-apprentice:2 (not a rig limit; the far-bank call makes the young cat a false lead, and the Moor's last picture predates its final edit), gorge-echo:2 (not a rig limit; the distant red cat is a false lead and the cave mouth is not marked).

### All waves

Waves 1-4 (new areas): 32 PASS / 39 PARTIAL / 8 FAIL out of 79 steps (wave 1: 11 / 9 / 0, wave 2: 9 / 10 / 3, wave 3: 8 / 9 / 3, wave 4: 4 / 11 / 2).

## The 20 newest jobs (2026-12-04), and the fixes made before jobs are switched on

Round 1 method: the real game in headless Chrome (960x540, follow camera, toasts hidden), one picture and a sound list per step, three small-model
players per job, "What would you do next, and where?". Players saw still pictures, so motion cues are under-counted. 70 steps: 22 PASS, 24 PARTIAL, 24 FAIL.

| job | steps (1 to n) | what went wrong |
|---|---|---|
| neighborhood-glasses | F P P PASS | all go to the doghouse, nobody to Grandpa |
| neighborhood-gate | PASS PASS F P | key inside the yard not seen; key put down at the gate |
| park-feathers | P F F P | feathers not seen at all |
| park-butterfly | PASS F F P | butterfly and straw hat not seen |
| seaside-lunch | PASS F PASS PASS | lunch missed; the nibble prompt taken instead |
| seaside-ball | P P P | a friend cat's nose-touch prompt; creep and pounce not conveyed |
| house-robin | F P F F | bird tiny; leading it down to the window table not understood |
| house-cheese | P P P PASS | cellar weak as a destination |
| river-kingfisher | PASS PASS P | |
| river-dragonfly | PASS F F | the order to copy not understood |
| moor-skylark | PASS PASS PASS F | final boulder: all run to the lake |
| moor-warren | PASS P F | players pounce where they should sit |
| pines-owl | P F P | feather and owl not seen |
| pines-frog | F F PASS | a nose-touch prompt took both |
| gorge-glitter | F F F | cave mouth, lit pads and crystal order not seen |
| gorge-toy | PASS PASS P PASS | |
| fair-fortune | PASS P PASS | |
| fair-tune | F F P | a nose-touch prompt; post order not understood |
| roofs-kite | F PASS P P | a brick wall in the picture |
| roofs-chimneys | F P P | no pigeons in view; order not understood |

### What changed (no new words anywhere)

- **Bystanders keep quiet.** While a job's trouble waits within 10 m, while a job runs within 10 m of its current step, or while she carries a job's
  item, there is no nose touch, feeding, head scratch, mark, nibble or gift prompt. Strays and roaming clan cats are also kept out of the picture.
- **Copy the order** (fair-tune, river-dragonfly, roofs-chimneys, gorge-glitter): each target has its own note and its own coloured column; the show
  lights them one at a time, her right touches stay lit, a wrong one thumps and drops them all, and it is shown again if she stands about for 6 s.
- **Small things**: columns of light on them (`spot`), bigger items (`big`), bigger robin, butterfly, skylark, dragonflies, frog, feathers, pigeons,
  kingfisher; motes that stream from her toward the goal (`wisp`: robin, glitter cave, rooftops); a pale sitting cat where she should sit (`sitspot`:
  warren); willow branches for the kingfisher.
- **Carry-back steps** (`beckon`): the one she brings it to faces her, waves and calls again and again under a column.
- **Roofs**: the kite and chimney jobs are noticed from up on the roofs where they can be seen, with a column over the waiting trouble.
- **Capture bugs**: follow steps no longer finish by themselves (skylark, chimneys); gorge-toy step 1 needs a walk; the roof pigeon, lighthouse glasses and
  gingerbread jobs no longer start on arrival, and the toy mouse (2 m from the spawn) starts only when she stops by Mochi; cheese is not noticed or finished through the wall; robin step 1 no longer completes at once;
  the gate's boy wears shorts; the ball's two kids are child-sized children; the old woman no longer walks through the cat; the yard dog is held on a
  resumed walk too.
- The new cues are `src/jobs/showcues.js`, a lazy chunk of its own (3.4 kB gzipped, ceiling 5 kB), because the jobs core is at 39.4 of 40 kB.

Not fixable by a still picture, or left as it is: the verbs creep, stalk, pounce and follow slowly (seaside-ball, moor-warren 2, house-cheese) are taught
by motion in the live game; seaside-ball's three PARTIALs and fair-fortune's one are unchanged apart from the quiet bystanders.

### Round 2 on the changed steps (2026-12-04), and the switch-on

Same method, on the parts that changed (material: the gitignored folder `tools/verify/blind-b2-round2/` on the machine that made it; fair-fortune and
the unchanged parts were not re-run). The copy-the-order steps (river-dragonfly 2, gorge-glitter 2, fair-tune 2, roofs-chimneys 2) now PASS. About five
steps still FAIL, to be fixed after the switch:

| code | job | step |
|---|---|---|
| j03.2, j03.3 | park-feathers | 2 and 3 |
| j07.1, j07.3 | house-robin | 1 and 3 |
| j08.1 | house-cheese | 1 |

Jobs and errands were switched on for everyone on 2026-12-04 with these open (the owner's choice).

### After the switch (2026-12-04): cues for those five steps

Not yet re-run with blind players; checked only on pictures taken from the same capture setup.

- park-feathers 2 and 3: a great feather turns over each spot still wanted, small ones drift to it (from the girl, then from the cat), and
  twinkles step up onto the fountain rim.
- house-robin 1 and 3: the bird is drawn big and side on with a picture of a robin over it and motes up the stair; on the way down, a thought
  over it shows a window and an arrow down.
- house-cheese 1: Mochi calls her over under a thought of the cheese and an arrow down.

The same day the notice zones changed (no job starts on the way to an errand, a story spot or from where she arrives), so some of the pictures'
starting spots in the capture driver have to move before a re-run.
