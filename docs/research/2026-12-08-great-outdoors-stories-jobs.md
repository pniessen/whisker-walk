# The Great Outdoors pack: stories and jobs, area by area (design research)

Status: design research, 2026-12-08. Docs only: no code changed, nothing built or watched in play. Companion to
`docs/research/2026-12-08-world-pack-ideas.md` (which proposes the pack: Harvest Hollow, Firefly Fen, Lantern Lake Campground,
Bonebrook Valley). Players: two children. Builder-day figures are estimates, not measurements.

## 1. How the game really tells stories and sets jobs (what this design stands on)

Read before writing: `docs/superpowers/specs/2026-11-29-place-jobs-design.md` (Big Jobs), `2026-12-03-job-sets-and-errands-design.md`
(the three layers), `2026-12-07-next-arcs-design.md` and `2026-12-07-third-arc-options.md` (the day-by-day arcs),
`2026-11-27-new-areas-snowville-treehouse-jungle.md` (Tilly, Nutmeg, Mossy stories), `src/jobs/` (kinds, needs-two, help ladder),
`src/placestory/` (story host), and from the branches `guidance-audit-2026-12` (`docs/guidance.md`, the player-guidance standard,
PR #66) and `fun-review-2026-12` (PR #65). Facts that shape every choice below:

- **Three layers per place:** one **story** told once across walks; a **job set** (at least 3, one offered per walk, repeatable); and the six shared **errands** (race, hop course, stalk, sniff out, brave it, lend a paw) which every place offers by itself, so this design does **not** re-invent them.
- **Story first:** while a story chapter waits in a place, that chapter is the walk's one main thing and no job is offered there (`jobsApply`/`storyDone`, `src/jobs/jobflag.js`). So each area below has a story and, after the story is told (or on days a stage is waiting for tomorrow), a job set.
- **One stage a day** is the pattern of the newest arcs (Blackbirds' Tree, the Driftwood Raft): the stage opens when the calendar day changes (stored in the story record's `slot[0]`), a half-done stage restarts, a missed day costs nothing, and a test switch lets builders and playtests skip days.
- **Stories run alone only** (`src/placestory/hook.js`, `alone()`): never in a room or on the couch. So the **needs-two** moments live in the **jobs**, not the stories. Needs-two (`src/jobs/needstwo.js`, behind `?needstwo=1`) is: two marks on the ground, two different cats on them, either child can take either part, a lone cat or 90 seconds of waiting lets the job go on.
- **Guidance standard (PR #66):** want before path, path before help, help before words. The world shows the goal (a 3-second glimpse that ends where the job ends), something on the way pulls (a creature that goes ahead and waits, a positional sound), her cat notices if she stalls (help ladder at 40 s and 90 s), and words appear only on request. One look per meaning: warm-white four-point sparkle for "matters to a story or job", round gold for an optional find, a pale "call ring" for someone calling, a cool cone for a watcher. **No toast between a job's premise and its finish; arcs say nothing through `host.say`.**
- **Job kinds that exist** (`src/jobs/kinds.js`): listen, reach, wade, sneak, carry, follow, lead, hunt, search, repeat. Needs-two kinds: push, gate, calm. Cat verbs: walk, sneak, hop, leap, climb, swim, wade, carry, dig, meow/call, sniff, sit, ride (sled, raft), photo.
- **Rewards:** a job pays through `payJob` (a first-time bonus too) and the shared errands pay 15 paws; stories pay once (about 40 paws) plus a keepsake piece (Tilly's scarf clasp style); finds and prizes are accessories rebuilt from the story record on load. Fun review: paws are already plentiful, so the **real reward is a change in the world and a keepsake that shows**.
- **Anti-goals (v21 spec section 4, place-jobs section 3):** nothing the child must tick off; risk is recoverable, funny and never retroactive; no sibling contest; no timers that scold; no being stuck; no scary content; a step that only makes sense to someone who knows the arc is a bug; clan words stay out of the everyday word set. Every story is "one the child can ignore and still have a nice walk".

**NEW verbs** this pack would add are marked **[NEW]** below: paddle (a canoe), lily-pad bounce, leaf-pile leap, shake-a-tree, fit-a-bone. Everything else is reuse.

## 2. The camping-trip frame

**The frame.** The Lantern Lake Campground is the pack's hub and home camp; its keeper, **Old Marn** (a grey camp cat, kind, a little forgetful), runs a campfire where one story is told each evening. The other three places are **day trips** from the camp by a short trail (like the map's gateways). Each day trip's friend sends the cat home with an **embroidered camp patch** (an acorn, a firefly, a bone), and the Lake's last stage is the evening the patches are sewn onto Marn's big story blanket and the friends come to the fire. A child can go in any order; the Lake's stages are paced so that nothing is walled off (section 7).

**Mood arc of the whole pack:** curious morning (Hollow, autumn sun) -> brave afternoon (Valley, big and warm) -> dusk at the lake (the fire) -> night (Fen, glowing) -> back at the fire for the telling. A child plays them in any order, but each place's own light carries its time of day, so the pack feels like one trip.

**One save-record rule.** Each area's story uses its own story record (the place-story save slot). A **new place with its own record is a save change** (a new id in the sanitizer and `docs/save-format.md`): flag to the owner for each of the four, once, as one change. Nothing else below needs a save change unless stated.

## 3. Harvest Hollow (autumn orchard) -- lead: Burdock the hedgehog

### 3.1 Story: "Burdock's Long Sleep" (5 stages, one a day, about 4 to 6 minutes each)

Burdock is a round, slow, busy hedgehog who must be ready before the first frost. She does not talk; she hums and points (an icon bubble: apple, acorn, leaf, flame, moon). She is never in danger: the only risk is a missed day.

| Stage | Name | What happens | Beat |
|---|---|---|---|
| 1 | The Apples | Burdock stands under a tree with an empty cart, looks up, looks at the cat. The cat shakes three apples down (hop against the trunk) and rolls them to the cart. A first red leaf drifts down; the cart gets a bell. | Curiosity: *this place needs me* |
| 2 | The Pantry | A trail of acorns (not arrows) leads under the great oak to her burrow. The cat carries acorns one at a time into a store room; her pantry shelf fills. A squirrel watches, then leaves a nut on the shelf. | Busy pride |
| 3 | The Leaf Bed | Burdock cannot sleep on a bare floor. The leaf piles are scattered; the cat leaps into each pile to flatten and scoop (the leaf-pile leap **[NEW]**) and rolls leaves to the burrow door. The fun is the leap. | Silly joy |
| 4 | The First Frost | The sun sets early; Burdock shivers. The cat lights the harvest lantern from the scarecrow's glow and carries a warm pumpkin lamp to the burrow door; the orchard's string lights glow along the path (the world shows the next step, as in Snowville). | Worry becomes cosy |
| 5 | The Long Sleep | Burdock curls up, the cat tucks her in with the last leaf; the lantern burns low and the hollow goes quiet. Burdock's acorn-patch is placed in the cat's paw. Last picture: the cat walks out through falling leaves. | Gentle goodbye |

**Ending and what the child keeps:** the **Acorn Patch** (a wearable, plus the camp-blanket patch), a **leaf-pile** that is now always flat and always jumpable (the world changes), and a den **Acorn Shelf** (a den item, shown at home). Burdock stays asleep in her burrow window, visible; "see you in spring" is only a possible future update (a spring visit is **not** promised here).
**Tie to the pack:** the **harvest lantern** at stage 4 is the first lantern of the trip; the same lantern shape lights the Fen and the Lake (the camp's lanterns), so the child sees them as one family.

### 3.2 Jobs (after the story, or on days the next stage waits)

| # | Job (kid words) | Steps (existing kinds) | Verbs | Needs two | Reward / replay |
|---|---|---|---|---|---|
| H1 | **"The cart is empty!"** | listen to the farmer's bell; shake apples **[NEW shake-a-tree: a hop against the trunk, drops 3 apples]**; carry each to the cart; hear the bell ring | hop, carry | **push**: two cats lean on the full cart up the slope | job pay + first-time bonus; different tree and cart spot each day (hash pick) |
| H2 | **"The squirrel took the seeds"** | follow the squirrel along the fence; sneak to the drey while it looks away (watcher cone); carry the seeds home | follow, sneak, carry | none | the squirrel and its route change by day |
| H3 | **"Leaf maze"** | search: an acorn trail through the leaf maze; leaf-pile leaps in the right order (the next pile glints); end at a hidden cache with an outfit find | leap **[NEW surface]**, search | **calm**: one cat holds a gate-gap steady while the other crosses | a different maze seed every walk; an optional find (round gold) |
| H4 | **"The scarecrow's hat"** | listen to the wind; reach the haystack; climb the stack; carry the hat to the scarecrow | climb, carry | none | a different thing blown away each day (hat, scarf, boots) |
| H5 | **"Lantern at dusk"** (after the story) | the harvest lantern lights the way; light five lamps along the orchard path in turn | carry, walk | **gate**: one cat stands on the plate to lift the gate to the pumpkin patch | pairs with Winter/Harvest keepsakes; works for the seasonal set |

Stat tags (job-set model): H1 Agility; H2 Stealth; H3 Agility; H4 Courage/Senses; H5 Heart.

### 3.3 First visit, and what each player gets

- **How the world leads her (no arrows):** she arrives by the farm trail; the glimpse sweeps past a single red tree with an empty cart under it, then settles behind her. Leaves fall *toward* the orchard; Burdock's hum is louder from that side (a positional cue). Burdock looks at the cat, then up at the tree, then at the cart (stage 1's want is acted out). If she stalls: her cat's ears turn to the tree (rung 1), after 90 s the cat trots toward it (rung 2); asking (sniff/meow) draws a trail of paw prints in warm white.
- **The younger child gets:** leaping into leaf piles, shaking apples, climbing a haystack; short, physical, silly.
- **The older child gets:** a small caring story with a sad-sweet end, a decorating payoff (the acorn shelf), and a quiet, pretty place for photos.
- **Wider players:** the lowest-risk, most replayable place of the pack; the first calm autumn place.

### 3.4 Reuse, new, effort, save

Reuse: Farm carts and animal rig, Snowville flake particles (retinted to leaves), the place-story host, jobs kinds (listen, follow, sneak, carry, search, reach), needs-two push, calm, gate, holiday lights. New: shake-a-tree, leaf-pile leap (a surface that adds a soft bounce, a small physics row), a hedgehog with a curl animation. Effort: story about 5 builder-days (one prop set per stage, shared); five jobs about 8 (H1, H2, H4 reuse recipes: 1 each; H3 and H5 new: 2 each; plus words and tests). **Save:** a new story record `hollow` (flag to owner, see section 8).

## 4. Firefly Fen (a cosy night marsh) -- lead: Glim the firefly

### 4.1 Story: "Glim's Light" (5 stages)

Glim is a very young firefly whose lantern has gone out; she cannot glow. Nothing is scary: the fen is dark only where nothing has been lit yet, and every light the cat makes also lights the way for the next step. Glim speaks in a blink pattern shown as an icon bubble (one dot, two dots, a spark).

| Stage | Name | What happens | Beat |
|---|---|---|---|
| 1 | The Dark Lantern | Glim sits by an unlit paper lantern at the fen's edge, dim and small. The cat meows; a single spark answers from far off. The cat carries a first spark (a glint on a reed) to the lantern: it glows. | Wonder, a little sad |
| 2 | Lily Steps | The sparks sit across a ring of lily pads (lily-pad bounce **[NEW]**: a soft splash, never a fall). Three sparks are carried back one by one. As each lantern lights, the path ahead glows. | Playful rhythm |
| 3 | The Frog Choir | The frogs will not sing in the dark. The cat finds each frog by its sound, then calls back a few notes (the `repeat` kind) until the choir sings; the song makes the reeds shimmer. | Listening, joy |
| 4 | The Sleeping Heron | A heron sleeps on the only path to the last clearing. The cat sneaks past (a slow, readable watcher with a cool cone; if it stirs, a gentle hop back to a lily pad, no loss). The heron wakes and simply stretches and lets her through. | Tension, soft release |
| 5 | The Lantern Walk | Glim glows for the first time as the cat leads her through every lit lantern; the whole fen lights in turn (a pure function of one start time, 20 s, like `crystalshow`). Glim's firefly-patch is the keepsake. | Pride, a held breath |

**Ending:** the Fen stays lit forever after (night mood intact), and a **Firefly Patch** plus a **glow-jar** (a den item that glows softly) are kept. **Tie to the pack:** the Fen's lanterns match Burdock's and the camp's; Glim visits the Lake campfire in the last Lake stage, flying over the water.
**Safety rule for the younger child and others:** no jump-scares, no creature chases; the heron is tall and slow; reduced motion and "gentle glow" settings supported; the Fen never goes darker than a readable brightness floor.

### 4.2 Jobs

| # | Job | Steps | Verbs | Needs two | Reward / replay |
|---|---|---|---|---|---|
| F1 | **"Wake the lanterns"** | carry a spark from a reed glint to each dark lantern (3 to 5); each lit lantern lights the next path | carry, walk | **gate**: one cat stands on a lily pad that lowers a reed gate for the other | lantern order changes by day; pays and an outfit find chance |
| F2 | **"Where is the frog?"** | listen to a croak; follow its sound; call back the same notes (a short rhythm) | listen, repeat (call), wade | none | a new three-note tune each day; a calm kind of "puzzle" |
| F3 | **"Photo of the owl"** | sneak to a branch; take a photo without waking the owl (photo mode, the owl turns its head on a slow rhythm) | sneak, photo | **calm**: one cat distracts by standing on a stump that rustles | a picture for the album; a new owl position by day |
| F4 | **"Follow the moth"** | follow a pale moth over the water (lily-pad bounce **[NEW]**) to a hidden clearing; sit and watch fireflies gather | follow, bounce, sit | none | a different clearing each time; a keepsake find in the clearing |
| F5 | **"The jar"** (after the story) | catch three fireflies in a jar (walk into a glowing swarm, carry the jar) and let them out at the lantern | carry, walk | none | the glow-jar finds a place on the den shelf |

Stat tags: F1 Heart; F2 Senses; F3 Stealth; F4 Agility; F5 Heart.

### 4.3 First visit and what each player gets

- **How the world leads her:** she arrives at dusk by a lantern-lined jetty from the Lake; the glimpse ends on one dark paper lantern with a dim firefly beside it. A single spark flickers on and off across the reeds, then moves; Glim's tiny chime is louder toward it; the lantern the cat lights lights the next path (the finished step points at the next). If stalled, her cat's ears turn to the spark; asking draws a warm-white trail. A "gentle glow" setting always keeps the path readable.
- **Younger child:** lily-pad hopping, sneaking past the heron, a satisfying "light the whole fen" ending.
- **Older child:** the most atmospheric, quiet story of the pack; a listening puzzle (frog choir); photo hunt for the album.
- **Wider players:** a calm, wonder-first place, good for bedtime play.

### 4.4 Reuse, new, effort, save

Reuse: Crystal's glow materials and "calm" light rule (one PointLight at most, rest emissive), Snowville's Lantern Night light-in-turn show, Jungle wading, the `repeat` and `listen` kinds, stalk/watcher, photo mode, Lantern lights job family. New: lily-pad bounce (a soft hop surface), an instanced firefly swarm, a heron rig (one tall slow bird), a moth follower. Effort: story about 6 builder-days; five jobs about 8 (F2, F3 reuse; F1 gate needs a lily-pad plate: small; F4 and F5 new). **Save:** story record `fen`. Risk: night readability on phones; test on the smallest screen.

## 5. Lantern Lake Campground (the hub) -- leads: Old Marn and the storytelling fire

### 5.1 Story: "Marn's Evening Tales" (5 stages, and the frame of the whole pack)

Old Marn, a grey camp cat with a cardigan scarf, tells one story each evening, and each story is **made of what the cat did that day**. The Lake story is the thread that lets a child feel the whole pack as one trip.

| Stage | Name | What happens | Beat |
|---|---|---|---|
| 1 | Pitch Camp | The camp is half-built: poles lie by the tents, the fire pit is cold. The cat carries kindling and tent pegs, and the fire is lit (the pack's first warm glow). Marn tells a first story ("The Cat Who Counted Stars"). | Welcome, warmth |
| 2 | The Missing Paddle | A canoe sits on the jetty with one paddle gone. The cat finds it by following a duck family, then paddles (**[NEW]** paddle) to Reed Island and back with Marn's lost tin of treats. | Small adventure |
| 3 | A Story with a Hole | Marn tells a story but forgets the middle. He asks the cat to "bring me something from the trail": **any one patch** (Burdock's, Glim's, Dottie's) fills the hole, and the story is told in a new way. If none is yet earned, Marn tells it with a local find (a lake pebble), nothing is locked. | Curiosity, a reason to travel |
| 4 | A Gentle Rain | An evening shower rolls over the lake; the cat paddles out to rescue the camp lantern floating on the water, and hangs it back on the jetty. The rain ends in a rainbow over the fire. | Cosy peril, relief |
| 5 | Tell It Back | The fire. The friends who were met (Burdock asleep in a lantern, Glim over the water, Dottie's long neck at the shore) gather at the water's edge. The cat sits and "tells" the story back by choosing three patches (a picture choice, no words); Marn sews them to the blanket. | The whole trip, said aloud |

**Ending:** Marn's **Story Blanket** (a den item) and the **Camper's Cap** cosmetic; the fire stays lit at night; the campfire tales continue as a repeatable job (L5).
**Why this works as the frame:** Stages 3 and 5 are the only ones that read the other places' records, and they only ever **add** (a missing patch is replaced by a lake pebble in 3, and a friend who is not yet earned simply is not at the fire in 5; the fire is still lovely). A child who plays the Lake alone still finishes it.

### 5.2 Jobs

| # | Job | Steps | Verbs | Needs two | Reward / replay |
|---|---|---|---|---|---|
| L1 | **"Firewood run"** | collect kindling along the shore (sniff the pile), carry to the fire pit; the fire grows | carry, sniff | **push**: a big log needs two cats | the fire is a bit bigger each time (a visible glow ring) |
| L2 | **"Island supplies"** | paddle **[NEW]** to one of three islands, take the supply (a basket), paddle back; two seats: one cat paddles, one steers | paddle, carry | **two seats** (a ride for two; a lone cat paddles alone) | a different island and a different supply each day; island finds |
| L3 | **"The lost lantern"** | at dusk, a lantern drifts on the water; follow its glow in the canoe, bring it to the jetty | follow, paddle | none | pairs with the night mood; a keepsake find |
| L4 | **"Duck family"** | follow the ducklings to the nest and lead them across the jetty (lead kind, never rushing) | lead, walk | **calm**: one cat holds the gap by standing at the jetty gate while the other leads | the duck family grows, then follows the cat at the lake; photo |
| L5 | **"Story night"** | sit at the fire; Marn tells a story from a list of six, each built from one place's patch (a picture panel, no reading needed); a patch earned elsewhere changes the story | sit, listen | **all seated**: each extra cat adds a part of the story; solo works fine | the nightly reason to return; the story changes with the day |

Stat tags: L1 Agility/Heart; L2 Speed/Heart; L3 Courage; L4 Heart; L5 Senses/Heart.

### 5.3 First visit and what each player gets

- **How the world leads her:** a glimpse over the jetty, the cold fire pit and a half-pitched tent, ending on Marn waving by the pit. The camp lanterns are unlit; a trail of fallen sticks runs to the fire pit; Marn looks at the sticks, then at the pit. Asking draws a trail; the first fire lights up the entire camp (the finished step points to the next: the canoe).
- **Younger child:** canoe rides, a big log push with a friend, rescuing a floating lantern; the Lake's islands feel like a small adventure.
- **Older child:** the nightly storytelling ritual, an emotional "tell it back" ending, and a camp she can decorate (the story blanket and cap). A family can play the evening together.
- **Wider players:** the pack's hub and the best fit for **co-walk**, and an easy way for a parent to join in (seated at the fire).

### 5.4 Reuse, new, effort, save

Reuse: the Driftwood Raft's ride boarding and path-following (build after it), Docks boats, Lantern lights, the Gathering's sitting ring, Snowville's light-in-turn show, jobs kinds, needs-two push and calm, place story host. New: paddle steering (two seats, a small steering model; the one new piece of real tech), a dusk-to-night curve for one place, campfire sit-and-tell UI as pictures. Effort: story about 7 builder-days (stages 2, 4 and 5 are the work); five jobs about 9 (L2 and L3 need the canoe; L5 is the new "sit at the fire"). **Save:** story record `lake`, and an optional small field for "which story was told" if the owner wants a story journal (otherwise derived: no extra save).

## 6. Bonebrook Valley (fossils and friendly dinosaurs) -- leads: Dottie the long-neck, and Digby the dig-tent mole

### 6.1 Story: "Dottie Finds Her Herd" (5 stages)

Digby, a round mole in goggles, runs the dig tent and the museum frame. Dottie is a young long-necked dinosaur who lost her herd in the dust; she is big, gentle, shy, and never chases or stomps. No dinosaur is ever hostile.

| Stage | Name | What happens | Beat |
|---|---|---|---|
| 1 | The Bone Map | Digby has a map but cannot see the glints. The cat sniffs the cliff, digs, and carries the first bone to the museum frame; a toe bone clicks into place. | Treasure-hunter's curiosity |
| 2 | Big Footprints | Huge footprints cross the mud. The cat follows them (sniff, follow) past tall ferns; a long shadow stops; a head rises: Dottie, shy. She hides behind a tree and the cat sits still until she comes out. | Awe, patience |
| 3 | The Wrong Nest | An egg has rolled out of a nest. The cat carries it across the stepping stones (a gentle "carry slowly" rhythm; a splash only wets paws) and returns it; Dottie watches, then trusts the cat. | Responsibility |
| 4 | The Dusty Pass | A haze of warm dust fills the narrow pass. Dottie's call is the only sound; the cat leads her slowly by walking ahead and waiting, and the dust thins as they go. | Trust, patience |
| 5 | The Herd | Over the last ridge: the herd, a whole sunset valley of long necks. Dottie runs to them; the cat stays on the lookout and watches. Digby fits the last bone: a full skeleton stands in the museum frame, and the same skeleton appears in the den. | Awe, relief |

**Ending:** the **Bone Patch** and a **Fossil Gallery** in the den (a collection record: one new entry per skeleton or bone set) grow as the cat finds bones (see V1). The herd stays in the valley, grazing, alive and photographable.
**Tie to the pack:** the Bone Patch is the Lake's last-stage guest (Dottie's neck beside the shore); the camp's museum corner shows the trip.

### 6.2 Jobs

| # | Job | Steps | Verbs | Needs two | Reward / replay |
|---|---|---|---|---|---|
| V1 | **"Dig day"** | search: sniff for glints in the cliff; dig; carry a bone to the museum frame; fit it **[NEW fit-a-bone: placing a carried item on a frame]** | sniff, dig, carry | **push**: a big bone needs two cats to roll it down the slope | a new bone each day from a set of about 8 skeletons; the den gallery fills (a **save change**: the collection, flagged) |
| V2 | **"Whose footprints?"** | sniff out three prints; compare their shape to a picture panel; follow the right ones to the animal | sniff, follow, search | none | a different animal by day; a photo for the album |
| V3 | **"Egg run"** | carry an egg over stepping stones to the nest | carry, hop | **gate**: one cat stands on a stone that keeps a gap-stone steady while the other crosses | the nest shows a new hatchling |
| V4 | **"Walk with the herd"** | walk slowly beside a grazing herd without startling it (a gentle watcher cone: walking pace only, no timer, a startle only resets the step, funny but safe) | sneak, follow | none | the herd's route changes by day |
| V5 | **"Cliff lookout"** | climb the ledges (leap, climb) to the lookout; take a photo of the herd | climb, leap, photo | none | a lookout find; an album picture |

Stat tags: V1 Senses/Heart; V2 Senses; V3 Agility/Heart; V4 Stealth/Heart; V5 Courage.

### 6.3 First visit and what each player gets

- **How the world leads her:** she arrives by the lakeside trail; the glimpse swoops over a tall cliff of pale stone with a bone glint, then settles on the tent and Digby, his goggles on his forehead, looking at a map and then at the cliff. A deep, low footfall sound is louder toward Dottie's tracks; the first bone clicks and a glow rolls along the frame. Stalled: her cat sniffs at the cliff (rung 1), trots to it (rung 2).
- **Younger child:** dinosaurs and digging, a museum he builds himself, and a collection that grows each day; physical and visual.
- **Older child:** the tender "lost child finds her family" story, a detective job (whose footprints?), and photos.
- **Wider players:** the pack's "wow" place and a strong share-with-a-parent moment.

### 6.4 Reuse, new, effort, save

Reuse: dig, carry, sniff, follow, climb, Gorge cliff geometry style, farm-animal rig as the base, Mochi's follow logic, needs-two push and gate, photo mode, the story host. New: a large-animal rig (long neck, slow walk cycle; 2 to 3 species), fit-a-bone placing, the den Fossil Gallery (collection record). Effort: story about 7 builder-days; five jobs about 9 (V1 and V3 reuse; V2 and V4 new rules; V5 reuse). **Save:** story record `bonebrook` (flag) **and** the Fossil Gallery collection (a second save change, flagged). Triangle risk: the biggest of the four (animals); two lazy stages and merged parts.

## 7. The cross-pack thread: the Camp Journal and the Camper's Badge

- **What it is:** every story ends with a **camp patch** (acorn, firefly, paw/bone, plus Marn's lake patch) kept in a **Camp Journal** page on the map and in the den: four small embroidered pictures on a blanket, each drawn the first time the story ends. The journal page already has a home in `src/placestory/journalpage.js` for per-story pages.
- **What finishing all four gives:** the Lake's final stage (5) shows all four friends at the fire if earned; finishing all four gives the **Great Outdoors Camper badge** (a cosmetic: a cap and a scarf), a **night sky photo frame** for photo mode, and a single **campfire song** (music step 2) that can be played at home.
- **How it is paced (no walls):** a child may take the four in any order; Lake stages 3 and 5 use any patches earned and a lake pebble otherwise; a story not yet played only means the friend is absent from the fire. Nothing is lost if a stage is missed.
- **Save:** the four patches are **derived from the four story records** (a prize accessory rebuilt on load, the pattern used for found outfits), so the thread itself needs **no extra save field**. The four story records and the Fossil Gallery are the save changes (section 8). A "trip complete" mark is derived, never stored.
- **Replayable end-game:** the Lake's Story Night (L5) is the evergreen: six stories built from the four patches, a different one on each day, and a family can pick one together.

## 8. Effort, reuse and save summary

| Area | Story | Jobs | New tech | Save change (flag) | Risk |
|---|---|---|---|---|---|
| Harvest Hollow | 5 days | 8 days (5 jobs) | shake-a-tree, leaf-pile leap | story record `hollow` | low |
| Firefly Fen | 6 days | 8 days (5 jobs) | lily-pad bounce, firefly swarm, heron | story record `fen` | medium (night readability) |
| Lantern Lake | 7 days | 9 days (5 jobs) | paddle (two-seat canoe), dusk light | story record `lake` | medium (new ride; build after the Driftwood Raft) |
| Bonebrook Valley | 7 days | 9 days (5 jobs) | large-animal rig, fit-a-bone | story record `bonebrook` + Fossil Gallery | highest (triangles, rig, second save change) |
| Camp thread | 2 days (journal page, badge, final fire) | 0 | none | none (derived) | low |

These add about 61 builder-days on top of the world builds in the companion doc (about 47), so **the full pack is about 108 builder-days, 8 to 10 weeks with 3 builders**; stories and jobs could be released a stage at a time. The four story records (and the gallery) are **one save change to present to the owner at once**; per CLAUDE.md, a save change not approved in principle waits for the owner. Nothing here touches the live Supabase project.

**Constraints to carry into the build:** stories run alone (`alone()`): the needs-two moments therefore live only in jobs; every line exists in the everyday word set with no clan words and is at most 90 characters; no toast between a job's premise and finish; a test runs each job end to end and fails if any toast, hint or objective line appears; each job must pass the blind test (`docs/jobs-blindtest.md`); chunk ceiling 110 kB per area and a triangle row for each area; the Fen and the Lake each keep to one PointLight at most; reduced motion and "bare" graphics rungs work; touch, keyboard, pad, TV and couch layouts work.

## 9. Playtest and decisions to take to the owner

1. The five stages a day may feel slow to a young reader: offer a "next stage today" test switch for the owner and playtests only, not a child-facing skip.
2. Whether a story that ends with a sad-sweet goodbye (Burdock sleeps) is wanted; the alternative is a spring return as a small later update.
3. Whether the Lake's final stage should show friends only when their stories are done (recommended: yes, additive only).
4. The three save changes (the four records, the gallery, nothing else) as one request.
5. Whether the pack's stories are in the **paid pack** only, or the free game gets the Lake's first stage as a taster (store-policy and price are owner decisions, see section 5.3 of the companion document).
6. Real-device checks: the Fen on the smallest phone at night brightness; the Valley's animals on the iPad 7.
