> **Status (2026-12-17):** all eight premises are built (`neighborhood-glasses`, `neighborhood-gate`, `park-feathers`, `park-butterfly`, `seaside-lunch`, `seaside-ball`, `house-robin`, `house-cheese`), none is unbuilt; coordinates and stats below are the draft's. See [the review](../reviews/2026-12-17-job-premises-town-doc.md).

# New job premises: the town (Neighborhood, Park, Seaside, Old House)

Status (checked 2026-12-17; the text below is the 2026-12-03 draft and is unchanged, so "nothing is built" in it is out of date). Verify any row with `grep -n "id: '<job>'" -r src/jobs/places`.

| Premise | Status | Where in src/ |
|---|---|---|
| `neighborhood-glasses` | built | `src/jobs/places/neighborhood.js:89` |
| `neighborhood-gate` | built | `src/jobs/places/neighborhood.js:138` |
| `park-feathers` | built | `src/jobs/places/park.js:93` |
| `park-butterfly` | built | `src/jobs/places/park.js:140` |
| `seaside-lunch` | built | `src/jobs/places/seaside.js:102` |
| `seaside-ball` | built (ends on `reach`, no `ball` item kind, as drafted) | `src/jobs/places/seaside.js:156` |
| `house-robin` | built | `src/jobs/places/house.js:102` |
| `house-cheese` | built | `src/jobs/places/house.js:152` |

Built 8, not built 0, superseded 0.

Draft for the owner (design doc `docs/superpowers/specs/2026-12-03-job-sets-and-errands-design.md` section 6, step 1). Two new jobs per place, premises only; nothing is built.

How to read it:
- **Steps** use only the kinds in `src/jobs/recipe.js` (`listen reach sneak follow lead carry search repeat hunt wade`). **No step text**: the world guides (help ladder, `src/jobs/ladder.js`).
- **No failure, no timer.** `sneak`, `reach`, `follow` and `hunt` put her back at a retry spot, nothing lost. Every premise is one line, 90 characters or fewer.
- **Words:** each job needs `<place>.job.<id>.premise` and `.finish` in both word sets (`src/jobs/jobwords.js`). The line is the same sentence in both tables and uses no series word, as the five existing jobs do. People are unnamed ("a little girl"); no family names. Mochi is the House's own kitten.
- **Stats:** the recipes have no `stats` field yet. The existing jobs' stats below are my reading of their steps (Neighborhood seed: Speed, Agility; Park picnic: Agility, Speed; Seaside flag: Stealth, Speed; House toy mouse: Heart, Stealth). **Nothing needs a stat level.**
- **No new meshes.** Item kinds used (`ITEM_KINDS`): glasses, key, hat, sandwich, cheese. People, critters and the gull/dog/squirrel pieces come from the existing `*acts.js` files.
- Coordinates are x east, z south (north is -z). They come from the world files and are the builder's to confirm; every one must be walked by a test as the existing `test/jobs<place>.test.js` do.

---

## Neighborhood (existing: `neighborhood-seed`, a squirrel runs off with the seed bag; listen, follow, reach, carry)

### 1. `neighborhood-glasses`
- **Premise:** Grandpa's glasses fell into the dog's yard, and the dog is dozing right there. (78)
- **Steps:** (1) `listen`: Grandpa on the pavement by the yard's west fence holds up his empty hands and points over it. (2) `sneak`: across the lawn to the glasses while the dog dozes; he lifts his chin before each look. (3) `reach` holding the glasses: out over the fence top (hop to y 0.85, along it) instead of back across the lawn. (4) `carry` (set them down): at Grandpa's feet.
- **Where:** the dog yard in the north-east: lawn (22, -24) r 4, kennel (20.3, -26.3), fence tops (22, -28) and (18, -24). Grandpa near (15.5, -22), the glasses near (23.5, -22.5).
- **Reuses:** the yard and kennel (`src/propsets.js` `dogYard`, `src/world/neighborhood.js` fence perches); the dog's body from `src/yarddog.js`, played as a watcher with two looks the way the House job plays its old dog (`src/jobs/places/houseacts.js`, `housedata.js` `DOG_YAWS`); a person actor like the Park's child (`parkacts.js`); the `glasses` mesh (`itemmeshes.js`). On a job walk the yard's own chase sits out, as the feeder-raid moment does (`neighborhood.js` `life({ jobActive })`).
- **Stats:** Stealth, Courage.
- **World shows:** (1) Grandpa is in view from the fence line, glasses glint on the grass inside, the dog's snoring Zs rise. (2) a glint on the lawn; the dog's head tilts a beat before it turns, so the child sees when to freeze. (3) the fence top is a clear white rail running toward Grandpa, who waves. (4) Grandpa bends to take them and puts them on.
- **Blind-test risk:** step 3: a child may simply walk back over the lawn (that is fine: the dog dozes on; the fence is a bonus, so make the lawn return safe too). The dog must read as asleep, not as a threat (Courage is the feeling, not a fight).
- **Differs:** the seed job is a chase and a climb after a thief; this one is quiet and close to a dog, and uses the fence run instead of the billboard crates.

### 2. `neighborhood-gate`
- **Premise:** A boy's garden key is stuck behind the gate. Only a cat fits through the flap. (80)
- **Steps:** (1) `listen`: the boy rattles the gate and points at the little flap. (2) `reach`: squeeze through the flap into the front yard. (3) `carry` (grab): the key, found by its glint at the foot of the lean-to porch. (4) `carry` (deliver): back out through the flap to the boy.
- **Where:** the west front fence gate with the cat flap (`neighborhood-flap-1`, x -9, z 11); the yard of the house at (-12, 15) and its lean-to porch (-9, 17.5). Boy at (-7.5, 11), key near (-10.4, 12.5).
- **Reuses:** the flap (`src/propsets.js:102`, `src/pushthrough.js`); the porch and fences (`neighborhood.js`); a person actor (the `child` of `parkacts.js`); the `key` mesh (`itemmeshes.js`).
- **Stats:** Agility, Senses.
- **World shows:** (1) the boy leans on a gate with a small bright flap, a hand points at it. (2) the flap glows softly and the yard behind it shows through; the cat's own nose points at it. (3) a key glint in the grass, plus a faint jingle up close. (4) the boy waits at the gate, hand out, and cheers when it clicks.
- **Blind-test risk:** a child may not know a cat can use the flap (squeeze is a new verb for this place). Reduced by the boy pointing at it and the cat sniffing at it on the help ladder. Check the key is not hidden by the porch.
- **Differs:** the seed job is open street and heights; this one is a squeeze through a tiny gap into a private yard and back.

---

## Park (existing: `park-picnic`, a squirrel steals the sandwich; listen, reach, hunt, carry)

### 3. `park-feathers`
- **Premise:** A little girl is making a feather crown and needs three more feathers. (71)
- **Steps:** (1) `listen`: the girl at the fountain holds up a crown with three bare gaps. (2) `search`: two feathers in the western lawn and the pond shore; each twitches and glints only up close. (3) `reach`: the third feather stands in the fountain's spray on the rim perch (y 0.75). (4) `reach`: back to the girl, who tucks them in.
- **Where:** fountain (0, 20) and its rim perch (2.8, 22.2); pond (-14, 2) with the shore spot (-14, 10); the west lawn near (-6, 17). The girl near (2, 17.5).
- **Reuses:** fountain and pond (`src/world/park.js`, `parkfountain.js`); the three ducks and butterflies as life around the search spots (`critterSpawns`); a person actor (`parkacts.js`). The job's feathers sit in new spots, not the five `feather-*` collectibles (`park.js:465`). Sparkle is the `search` step's own.
- **Stats:** Senses, Heart.
- **World shows:** (1) she waves a crown with gaps; a feather drifts down past her. (2) ducks stare toward a spot; a feather lifts in the breeze there. (3) a feather flutters high in the fountain spray with a small hop-ledge below. (4) the girl holds the crown up; it is whole.
- **Blind-test risk:** `search` is the step children fail most (the Docks key job, `docs/jobs-blindtest.md`): say it with a ring of ducks or a puff of down, never a wide empty lawn. Keep spots within 15 m of each other.
- **Differs:** the picnic job is a chase up a tree; this is a gentle gathering round the pond and fountain, with no creature to catch.

### 4. `park-butterfly`
- **Premise:** An old woman lost her straw hat, and a butterfly keeps circling it. (67)
- **Steps:** (1) `listen`: the woman pats her head on a bench and looks about; a blue butterfly lifts and looks back. (2) `follow`: slowly, along the path past the pond and into the north meadow; the butterfly waits at each bend and goes on only when she is near and not rushing. (3) `carry` (grab): the hat in the long grass, ringed by the butterfly. (4) `carry` (deliver): back to the woman, who has walked down to the meadow bench.
- **Where:** bench (-4, 14) -> pond bend (-4, 4) -> meadow (12, -30) and meadow bench (14, -28). Hat near (10, -31).
- **Reuses:** the winding path and pond (`park.js`); a critter actor (`butterfly` is a park critter type, `critterSpawns`) with the seed job's stop-and-look-back mover (`neighborhoodacts.js`); the meadow bench and gap (`propsets.js` `park-gap-1` (19, -30)); the `hat` mesh (`itemmeshes.js`); a person actor.
- **Stats:** Stealth, Heart.
- **World shows:** (1) a woman patting a bare head; a butterfly with a bright glint hovering close, then moving off down the path. (2) the butterfly is always in sight and hangs in the air until she nears; a faint sparkle trail of pollen behind it. (3) a straw hat in the grass with the butterfly circling it. (4) the woman stands by the meadow bench; she puts the hat on.
- **Blind-test risk:** `follow` failed in round 1 when no one was visible to follow (`jobs-blindtest.md`, Docks key). The butterfly must be bright, close, and in view at hand-off. Rushing makes it hover, never flee away.
- **Differs:** the picnic job has a short, fast hunt; this is the Park's long, slow walk, and the only place a child walks the whole path from fountain to meadow.

---

## Seaside (existing: `seaside-flag`, a gull steals the sand castle's flag; listen, sneak, hunt, carry)

### 5. `seaside-lunch`
- **Premise:** The fisherman's lunch fell in the sea, and the gulls are circling it. (69)
- **Steps:** (1) `listen`: the fisherman at the pier's far end leans over the rail and points at the water; gulls turn above one spot. (2) `wade`: swim out from the sand to the floating lunch bag. (3) `carry` (grab): take the sandwich bag. (4) `carry` (deliver): back to shore, up the boardwalk and along the pier to the fisherman.
- **Where:** the sea (x 25 and out, `SEA`), the pier deck (x 22..46, z -11.5..-8.5, y 0.25). Fisherman near (32, -10); the lunch near (31, -3), 5 m off the deck.
- **Reuses:** the sea water and the pier (`src/world/seaside.js` `SEA`, `PIER`); the pier's villager spot (32, -10) (`critterSpawns`); the gull models and their glide mode (`seasidegulls.js`, `seasideplan.js` `SEASIDE_GULLS`); the deck handling from `seasideacts.js` (`DECK_Y`); the `sandwich` mesh.
- **Stats:** Courage, Agility.
- **World shows:** (1) gulls wheel over one patch of water; the man points at it. (2) a small bobbing bag with a bright glint on the waves; gulls dip toward it. (3) the bag in front of her nose, ready to take. (4) the man at the rail, hands out; the pier's planks are a clear line from the sand.
- **Blind-test risk:** swimming is a verb children may not assume a cat does; the beach and the swim-edge must be clear (the shallows end at a visible line). Gulls must be a beacon, not a threat: they circle and do not dive at her.
- **Differs:** the flag job stays on dry boards and sneaks past a gull; this one is the Seaside's only wet job and trades stealth for courage.

### 6. `seaside-ball`
- **Premise:** The wind took the kids' beach ball, and it is bouncing down the beach! (71)
- **Steps:** (1) `listen`: two kids who were tossing a ball wave and point south; the ball bounces away on a gust. (2) `hunt`: the ball skips from snag to snag (the finished sand castle, the boulder, the towels); each time she pounces it stops, then a gust frees it. (3) `reach`: it is held for good by the towels, and the kids run down the sand to her.
- **Where:** the kids at (9.2, -3.4) and (12, -5.8); snags near (6, -8), (-8, 10), (6.2, 20.2); end by the umbrella (5, 20.9).
- **Reuses:** the tossing pair and their ball (`src/world/seasidefolk.js`, `seasideplan.js` `SEASIDE_FOLK` role `toss`; the job plays its own pair, as the Seaside flag job's boy stands in for the kneeling kid); the castle, boulder and towels (`seasideplan.js`); the hunt mover in `seasideacts.js` with the ball's geometry. **No `ball` item kind is added**: the job ends on a `reach` instead of a carry. A carry would need the owner's OK for one new `ITEM_KINDS` entry.
- **Stats:** Speed, Heart.
- **World shows:** (1) the ball is bright and large, bouncing past with a little sand spray; the kids' arms pointing. (2) it hops toward the next snag and wobbles when she is near; a tiny trail of sand puffs. (3) the kids run down the beach waving; the ball is back in play.
- **Blind-test risk:** a hunt on an inanimate ball: pounce must read as "stopping" it. Make it wobble and sit still when stalked. Three snags in a straight run make sure she always sees the next one.
- **Differs:** the flag job is stealth on a pier with a gull to catch; this is a chase down open sand after a ball, and the kids' game restarts at the end.

---

## Old House (existing: `house-toymouse`, Mochi's toy mouse; listen, reach, carry, sneak, carry)

### 7. `house-robin`
- **Premise:** A robin flew into the house and cannot find the way out. (57)
- **Steps:** (1) `listen`: the robin flutters and taps at the landing window; a chirp. (2) `reach`: up the main stair to the landing. (3) `lead`: down the stair and across the hall; the robin hops after her, but waits if she runs. (4) `reach`: onto the hall table under the window; the robin hops to the sill and flies out.
- **Where:** hall (0, 9.5), main stair (x 0, z 2 to -6.4), landing (0.9, -7.6, y 2.4); the hall table (-2.9, 10.6).
- **Reuses:** the world's robin (`src/world/housealive.js`, the hall window) sits out on the job walk; a `bird` critter actor and the slow-follow mover that `lead` already uses (`src/jobs/movers.js`); the hall table (`houseplan.js`). No Mochi, no dog.
- **Stats:** Heart, Agility.
- **World shows:** (1) a small bright bird flapping at glass on the landing, chirping. (2) the bird hops along the banister and looks down at her. (3) it follows a step behind and sits to wait when she runs ahead. (4) the sill glows; the bird hops up, then outdoors.
- **Blind-test risk:** a child may not see that the bird is meant to follow her. Show it perching on her shoulder side of the banister and hopping nearer; the world must make "go slow" obvious by the bird flying back up when she dashes.
- **Differs:** the toy mouse job is a story of stairs, an attic and a guarded dog; this is a bird to guide gently, and the only house job with no dog or kitten.

### 8. `house-cheese`
- **Premise:** A mouse took the cheese down to the cellar, and Mochi is too scared to go. (73)
- **Steps:** (1) `listen`: in the kitchen the mouse darts from its wall hole with a cheese wedge; Mochi hides under the table, staring at the cellar stairs. (2) `reach`: down the cellar stairs into the dark. (3) `hunt`: the mouse runs between barrels and crates; she pounces; it drops the cheese and bolts, unhurt. (4) `carry`: up the stairs and across the kitchen to Mochi.
- **Where:** kitchen table (5.6, 0.4); cellar stair (14, -5) to (20, -5, y -1.8); cellar room x 20..30, z -10..0 with lamps (21.6, -1.6) and (28.4, -8.4).
- **Reuses:** the kitchen mouse and hole (`housealive.js`, `mousePos`), played as a `mouse` critter actor; Mochi (`houseacts.js`); the cellar's lamps and stair (`houseplan.js`); the `cheese` mesh. On a job walk the world's mouse sits out.
- **Stats:** Courage, Speed.
- **World shows:** (1) the mouse flashes past a trail of crumbs; Mochi's tail pokes out from the table. (2) a warm glow at the foot of the stair, a squeak below. (3) a mouse tail whisking between crates in the lamp light. (4) Mochi creeps out toward the cheese in her mouth.
- **Blind-test risk:** the cellar must not be dark enough to lose the target; keep both lamps lit. A hunt in a dark room can feel scary, so the mouse never gets hurt and the cat never fights.
- **Differs:** the toy mouse job takes her up (attic) past a dog; this one takes her down into the cellar, the House's only dark place, and is the only job that needs courage.
