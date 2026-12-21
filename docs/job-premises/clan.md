# Clan territory job premises: River, Moor, Pines, Gorge (8 new jobs)

Status (checked 2026-12-17; the text below is the 2026-12-03 draft and is unchanged). Verify any row with `grep -n "id: '<job>'" -r src/jobs/places`.

| Premise | Status | Where in src/ |
|---|---|---|
| `river-kingfisher` | built (`stats: senses, stealth`) | `src/jobs/places/river.js:99` |
| `river-dragonfly` | built (`stats: agility, senses`) | `src/jobs/places/river.js:136` |
| `moor-skylark` | built (the `moor-kite` idea was replaced by the skylark before approval) | `src/jobs/places/moor.js:99` |
| `moor-warren` | built | `src/jobs/places/moor.js:152` |
| `pines-owl` | built | `src/jobs/places/pines.js:100` |
| `pines-frog` | built | `src/jobs/places/pines.js:141` |
| `gorge-glitter` | built (its listen step also has lit pads showing the way up, `gorge.js:6`) | `src/jobs/places/gorge.js:124` |
| `gorge-toy` | built | `src/jobs/places/gorge.js:141` |

Built 8, not built 0, superseded 0.

> Also see [the review](../reviews/2026-12-17-job-premises-clan-fair-doc.md) (main, 2026-12-17): coordinates and line numbers in the 2026-12-03 draft are partly stale.

Status: premises for the owner to OK or change **before** anything is built (`job-sets-and-errands-design.md` §6). Each place gets a second and third job (it has one now), so its set reaches 3.

How to read this:
- **Step kinds** are the ten in `src/jobs/recipe.js` (`STEP_KINDS`); every job has 3-5. Step text does not exist: the world shows each step by a picture, a mover or a sound (sound is only ever an extra, `HEAR_RANGE` 45 m, `SIGHT_RANGE` 30 m).
- **Stats** are the cat-stats tags (Speed, Agility, Stealth, Senses, Courage, Heart). The existing four jobs carry no `stats` yet; read from what they do: River duckling = Heart + Senses (listen, wade, search, lead), Moor apprentice = Heart + Agility (High Tor, log bridge, lead), Pines egg = Heart + Agility (wade, carry x2), Gorge echo = Senses + Courage (search caves, lead).
- **Everyday words:** each premise and finish uses no clan word. Where a clan flavour helps ("the camp's fresh-kill pile" is "the food pile") it comes from a word-table key (`src/jobs/jobwords.js`, like `rankWord`), never from the recipe. No cat names, no family names anywhere.
- **Story rows:** while a Long Dry chapter waits in a territory, `STORY_DONE_STEP` hides these jobs there (`2026-12-03-long-dry-design.md` §6). The Long Dry chapter troubles are the heron and deep channel (River), the border quarrel (Moor), the flooded nursery (Pines) and the High Ledge climb (Gorge). Every job below avoids those four things: no heron and no swimming (River), no border post, patrol or fight (Moor), no kits, nursery or log-carrying (Pines), no climb above the floor (Gorge).
- **Shared rules** all eight keep: the camp discs are never entered (`DISCS` in `src/rivalclans.js`; jobs end outside, as the existing four do); Sea Legs is never needed (shallow wade only, `isWadeableAt`); a missed pounce or a spotted sneak is a soft reset (`retry`), nothing is lost; the cat is never hurt; both of a room's cats get the same job (`src/jobs/pick.js`).

---

## RIVER (spawn `(44, 40)`, `src/world/river.js`; existing job: `river-duckling`, ducks, the pond)

### river-kingfisher
- **Premise:** "A kingfisher flashes between the willows. Follow it to its fishing spot!" (80)
- **Steps:** `listen` (a thin whistle and a blue flash from a willow on the river-west bank), `follow` (the bird hops willow to willow along the bank; it waits if she falls behind and flits off to the next tree if she rushes), `wade` (it dives into the shallows; she wades in where the ripples spread, paw-deep only).
- **Where:** the west bank, from the path near `(-6, 22)` north-west along river-west to the pool by the old willow `(-13.9, -21.9)`; the wade is the shallow band of `RIVER_WATERS` river-west (never the deep middle).
- **Reuses:** the willows `riverTrees().willows` (`river.js`, birds already perch in the first four); the critter `bird` actor via `createCritterActor` (`src/jobs/actors.js:204`) re-coloured blue and orange as a new `river-kingfisher` actor in `riveracts.js` (like `river-duck`); `followMover` (`src/jobs/movers.js:27`); finds `river-find-2` "a kingfisher feather" `(24, -18)` and `river-find-4` "a silver fish scale" (`river.js:207`).
- **Stats:** Senses + Stealth (a calm pace keeps it near; rushing sends it on).
- **World shows:** 1) a blue streak from one willow and a high whistle from the left; 2) the bird sits on a low branch and looks back, the next willow's leaves flutter; 3) it plunges, rings spread on the shallows, a silver glint. Finish: it surfaces with a fish and perches, content.
- **Blind-test risk:** a small blue bird in a green scene could be missed. Fix with the blue streak, the whistle and the sun glint, not words. "Is a bird a thing to follow?" is the open question; the duck-leads-you pattern (`river-duckling`) already teaches it.
- **Differs:** the duckling leads by walking toward the cat and ends in a lead; this is a shy wild bird that keeps its distance and ends in the water, with no creature to bring home. Long Dry: no heron, no fish pool raid, no channel; the bird is a visitor, not a threat.

### river-dragonfly
- **Premise:** "Watch which stones the dragonflies land on. Then hop on them in the same order!" (79)
- **Steps:** `listen` (a shimmering cloud hums over the stones), `repeat` (the dragonflies settle on three of the stones one by one; she hops onto the same stones in that order; a wrong stone and they lift and dance it again), `reach` (the cloud flies up to the low warm rock by the east bank and hovers; she hops up to it).
- **Where:** the 14 stepping stones across river-east (`RIVER_STONES`, x 28, z -15 to -8; `river.js:273`), ending on the warm pebble rock `river-find-5` `(34, -26, y 0.72)` (one hop, `river.js:212`).
- **Reuses:** `dragonflies(homes)` and `riverDragonflyHomes()` (`src/world/marshlife.js:231,331`) for the cloud (a `river-flies` actor drives them for the job); the repeat step machine and its `facts.repeat` live part (`src/jobs/kinds.js`, `kindslive.js`; the Reef's glowfish use it); the stones are a deck, so nothing is wet.
- **Stats:** Agility (precise hops in order).
- **World shows:** 1) the cloud and a gentle hum; 2) each stone in turn gets a landing dragonfly and a small ring of light; a wrong hop makes the cloud scatter and re-show; 3) the cloud streams to the rock and hangs there. Finish: they spiral up and the warm rock glints.
- **Blind-test risk:** HIGH, the most abstract of the eight. "Copy the order" is learned by a replay, as with the Reef. Needs a clear stone-by-stone landing, a different chime per stone, and the replay on a miss. Fall back to a 2-stone order if the third reads badly.
- **Differs:** the duckling is a walk-and-fetch with a lead; this is a pure hopping puzzle on the crossing. Long Dry: the stones are above water and the channel the chapter swims is the deep one, so there is no overlap; no water changes the pattern.

---

## MOOR (spawn `(46, 44)`, `src/world/moor.js`; existing job: `moor-apprentice`, High Tor, river, lead)

### moor-skylark
- **Premise:** "A skylark is singing over the heath. Run with it across the stones to the lake!" (79)
- **Steps:** `listen` (a bright trilling from the heather at the east POI `(30, 24)`; a small brown bird shoots up out of it), `follow` (the lark flits low in long dashes south along the east bank to the stepping stones `(24, 30)`; it hovers and sings until she is close, then dashes on), `follow` (it skims over the stepping stones over river-south and on west along the lake heath to the pebble spot `(-6, 30)`), `reach` (it lands on the boulder at the foot of the old hawthorn `(-3.6, 36.6)`, one hop up, and sings from there).
- **Where:** the south heath, east bank to lakeshore: `(30, 24)` to the ford `(20, 30)` to `(-6, 30)` and the boulder; about 50 m of running, no border post near (the builder checks 15 m clear), the camp `(-1, -43)` far to the north.
- **Reuses:** the `bird` critter via `createCritterActor` (`src/jobs/actors.js:204`) re-coloured sandy brown with a small crest as a new `moor-lark` actor in `mooracts.js` (like `river-duck`); `followMover` (`src/jobs/movers.js:27`); the stepping-stones deck `STEPPING_STONES` (`moor.js:92`, walked, not waded, so no Sea Legs); the hawthorn chain boulder `CHAIN_PERCHES` `(-3.6, 36.6)`; finds `moor-find-2` "a skylark feather" and `moor-find-3` "a smooth pebble" `(-6, 30)` lie on the way. The word table gives nothing; both word sets say "skylark".
- **Stats:** Speed + Senses (a long fast run; the song says where to look).
- **World shows:** 1) a rising trill and a small bird spiralling up out of the heather; 2) the lark dashes ahead low over the heather in bursts, then hangs on the air singing until she nears (a lark far ahead sings louder, so she is never lost; a slow cat is waited for); 3) it skims over the stones and the water and on along the lake; 4) it drops onto the boulder and sings. Finish: it lifts off singing straight up into the sky and she watches it go.
- **Blind-test risk:** a small brown bird on brown heather may not read at 30 m: give it a pale breast, a white tail edge and a rising trill that carries (under 45). The follow's wait-for-her pace must be tested so a fast kid does not just overrun it.
- **Differs:** the apprentice job follows a cat and leads her home; this follows a bird to a perch, and nobody is led. No rabbits (not `moor-warren`), no kite, no border, patrol or quarrel (Long Dry), and the ford is on the south heath, far from the Moor-Pines border.

### moor-warren
- **Premise:** "Rabbit kits are playing by the warren. Creep close, and don't scare them!" (74)
- **Steps:** `listen` (a soft drumming and a lookout rabbit sits up on a mound), `sneak` (creep through the heather and gorse to the warren's edge while the lookouts scan; the cone shows when she is near), `reach` (a spot in the open 4 m from the ring where the kits tumble).
- **Where:** the warren `(34, -32)` and its ring of seven `WARREN_BURROWS` (`moor.js:273`), approached from the south-west heath `(26, -22)`; the lookouts sit on the heath rabbits' spots `(32, -30)` and `(36, -29)`.
- **Reuses:** the rabbit critters (`moor.js:512-514`, a 'rabbit' that bolts to a burrow) plus smaller kit models; the watcher machinery (`src/jobs/watcher.js`, `watcherlive.js`) with a rabbit as watcher (ears-up tell, 3-5 s rhythm); the `rabbit-bolt` moment (`moor.js:772`) sits out on a job walk; `moor-find-1` rabbit fur `(30, 14)`.
- **Stats:** Stealth + Heart (the quiet kindness of watching).
- **World shows:** 1) a rabbit stands up on its hind legs and thumps; 2) a lookout's ears swing round, a faint shaded cone on the heather; a spotted cat is not chased, the lookouts only dive down and pop up again, and she is stepped back a few metres (`retry`); 3) the kits tumble and roll in the open, a lookout settles. Finish: the kits notice her, one sniffs her nose, and they hop off.
- **Blind-test risk:** the watcher cone must be learned in the live game (the blind test passes sneak steps only PARTIAL). The tell must be a body move (ears up, head turn), not text. The rabbits must never look hurt or caught.
- **Differs:** the existing job is a lost young cat found and led; this is a quiet watch with no one to rescue. Long Dry: the Moor chapter is a **border quarrel** at the Moor-Pines border; this job has no clan cats, no border and no argument, and it sits at the opposite (north-east) side of the heath.

---

## PINES (spawn `(-26, 44)`, `src/world/pines.js`; existing job: `pines-egg`, duck, lake, island, carry x2)

### pines-owl
- **Premise:** "A sleepy owl dropped a feather by its tree. Tiptoe in and fetch it!" (68)
- **Steps:** `listen` (a soft hoot from the east pines; a pale shape turns its head), `sneak` (creep under the pines to the owl's tree, using the trunks as cover while the owl turns its head one way and then the other), `carry` (pick up the feather from the needles and take it to the truce stones).
- **Where:** from the truce path's first bend `(-10, 18)` east to the owl pine near the find `pines-find-2` "an owl feather" `(24, -14)` (`pines.js:303`); the feather goes to the truce stones `(9, 3.6)` and `(12.2, 3.6)` (`pines.js:257`).
- **Reuses:** the watcher machinery (`src/jobs/watcher.js`), where the owl turns its head with a chin-lift tell; a new `pines-owl` actor in `pinesacts.js` built from the `bird` critter, drawn larger and pale (no owl model exists in `critters.js`); `grab` carry with item `'pin'` re-skinned as a feather, or a new `feather` in `itemmeshes.js`; the dark under-canopy light (`pinesshafts.js`) for mood. Camp disc `(-38, 41)` is 60+ m away.
- **Stats:** Courage + Stealth (dark woods, a big owl).
- **World shows:** 1) a hoot from the right and a round pale shape on a branch; 2) the owl's head swings slowly, a chin lift just before it turns; 3) a pale feather glints on the dark needles under the tree. Finish: she lays it on the stone and it glows briefly; the owl hoots softly.
- **Blind-test risk:** the owl's rhythm must be legible from one picture; the owl must never look scary enough to upset a young reader (round eyes, slow, a sleepy blink). If the owl model does not exist, a pale large bird must be built before this job, which is the biggest cost of the eight.
- **Differs:** the egg is a daytime, social, water job with ducks and a bridge; this is a solitary dim-wood sneak with no water. Long Dry: the nursery job is carrying kits across logs near the camp; this one is a feather with no kits, no logs, no flood, 55 m from the camp.

### pines-frog
- **Premise:** "A frog has hopped away from the bog. Catch up with it and see where it goes!" (80)
- **Steps:** `listen` (a croak and a plop from the first bog's east rim), `hunt` (the frog hops between two or three dry spots near its hide; a creeping cat gets close, a rushing one sends it off; a pounce pins it gently and it wriggles free), `reach` (it leaps for the Frog Stones and sits on the low stone; she hops up beside it).
- **Where:** bog-1 `(-40, 16)`, its frog hide `(-36.1, 16)` (`pines.js:347`), then north along the bog edge to the Frog Stones `(-38, -16)`, its low stone `(-37, -15, y 0.72)` (`pines.js:319-329`). All of it is north of z 30, well away from the camp and the nursery `(-38, 41)`.
- **Reuses:** the frog critters (`pines.js:787-789`) and `FROG_HIDES`; `fleeMover` (`movers.js:126`, FLEE constants); the `frog-plop` moment (`pines.js:1078`), which sits out on a job walk; `pines-find-5` "a mossy pebble on the low stone" `(-37, -15)` (`pines.js:307`).
- **Stats:** Speed + Senses.
- **World shows:** 1) a ripple in the bog and a croak from the left; 2) a green frog on a dry tussock that squats, watches her and leaps; 3) it jumps along the stepping humps and sits on the mossy stone, croaking, and other frogs answer from the reeds. Finish: three frogs sing together.
- **Blind-test risk:** hunting a frog must not read as hurting it (a gentle pin, then the frog wriggles free). Stalking a frog is taught in the live game by the sneak pace; the blind test passes it PARTIAL.
- **Differs:** the egg is a rescue by carrying along a path and a bridge; this is a chase through the bogs ending on a hop. Long Dry: it is on the west bogs, the rising swamp and the nursery are by the camp at the south-west; nothing is carried and nothing floods.

---

## GORGE (spawn `(-44, -11)`, `src/world/gorge.js`; existing job: `gorge-echo`, caves, legs, lead). Floor only: nothing here climbs.

### gorge-glitter
- **Premise:** "Something glitters at the back of the Glitter Cave. Copy its chimes to reach it!" (82)
- **Steps:** `listen` (a bell-like chime from the far east cave mouth, a gold pulse at its lip), `repeat` (inside, three crystal clusters chime and glow in an order; she touches them in the same order, a wrong touch dims them and replays), `reach` (the back of the chamber opens a glint; she steps up to the gold-flecked stone).
- **Where:** from the east bank of the stream `(-5.5, -10.8)` (the existing job's stop) to the Glitter Cave mouth `(34, -24.5)`, chamber `(41.5, -39.5)`; the find `gorge-find-3` "a gold-flecked stone" `(43, -40)` (`gorge.js:208`).
- **Reuses:** `GORGE_CAVES` and `CAVE_COLORS.glitter 0xf2d27a` (`gorge.js:844`), the crystal clusters (`caveroom.js`, `CRYSTAL_SIZE.glitter 1.3`), the cave ambience and drips (`gorgelife.js`), the repeat machine and its live facts (as `river-dragonfly`). No clan cats and no legs.
- **Stats:** Courage + Senses (a dark cave, careful listening).
- **World shows:** 1) a chime from the left at distance, a gold pulse on a dark opening; 2) each crystal glows in turn with its own pitch; a wrong touch dims all and replays; 3) the whole cave lights and the stone sparkles. Finish: the cave glows warm gold and the chime plays a short tune.
- **Blind-test risk:** HIGH, "a pattern to copy" in a dark cave; make each cluster a different colour and pitch. The 79 m walk from the spawn needs the first chime to be heard from the stream bank (42 m, under `HEAR_RANGE` 45). If the repeat step fails the test, drop it and make the job `listen, reach, carry` (take the stone out to the sun at the mouth).
- **Differs:** the echo job is search among three caves and a lead up the legs; this is one cave, a pattern, no cat to find, no climb. Long Dry: no High Ledge, no spring; it never leaves the floor and does not go above 4 m.

### gorge-toy
- **Premise:** "A kit's toy mouse fell in the stream. Keep pace with it and rescue it!" (74)
- **Steps:** `listen` (a squeak and a splash north on the stream), `follow` (the toy bobs south with the current, snags on a stone and then drifts on; she walks the bank beside it, and a rush makes it spin out to the far bank), `wade` (it stops against the stepping stones; she wades the shallow stream), `carry` (she grabs it in her mouth).
- **Where:** the stream's north reach `(-8.8, -40)` south to the stepping stones `(-10.5 to -7, -11)` (`gorge.js:90-105`, shallow 0.75 so wadeable everywhere); the bank is the Narrows floor, east side.
- **Reuses:** `GORGE_WATERS` (`gorge.js:105`), `STEPPING_STONES`; the `toymouse` item (`ITEM_KINDS`); the bobbing toy is an adopted object (`createAdoptActor`, `actors.js:256`) driven by `followMover` along the stream; the existing job's `hush` and `away` effects (`gorgeacts.js`) keep the clan cats away.
- **Stats:** Agility + Heart.
- **World shows:** 1) a squeak and a ring of ripples near the stream's north end; 2) a tiny bobbing grey toy with a pink tail; 3) it rocks against the stones, the water ripples round it; 4) the toy squeaks in her mouth. Finish: from high above a kit's mew answers, and a tiny paw waves over the Wide Ledge (a look only, no climb).
- **Blind-test risk:** a small toy on a long grey stream may be missed: a pink tail and a squeak-and-ring cue near it. The follow of an object that is not a creature is new machinery (a drifting mover); keep it a simple scripted path.
- **Differs:** the echo job is a lead and a search among caves; this is a chase along water, with a floating toy rather than a cat. Long Dry: the High Ledge climb is the clan's trust trial; here the cat never climbs, and the toy's kit stays up on the ledge as a sound and a paw only.
