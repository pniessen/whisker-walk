# A world pack: 10 new world ideas, ranked (research)

Status (2026-12-18): a 12-08 snapshot. Since then: Venice (the Lagoon Lanes idea) is on the map; Lake and Fen (ideas 2 and 3 folded together), Bonebrook, Harvest Hollow, Sunset Savanna, Dune Oasis and Aurora Ice Bay are built behind dev switches; Skyreach is a prototype; Tinytown is designed only. The "22 places" below is now 23 on the map. See `docs/reviews/2026-12-18-world-pack-ideas.md`.

Status: research and design proposal, 2026-12-08. Docs only: no game code changed, nothing built or watched in play. Based on
`origin/main` at `8287ca1d`. Players: two children. Effort figures are my estimates in builder-days (one builder, Sonnet, with
review), calibrated by eye against how big the Snowville, Treehouse and Jungle plans were; they are not measured. Purchase-policy
statements in section 5 come from my recollection of store rules and **must be checked against the current store text** before
anyone relies on them.

## 1. What the game has today

### 1.1 Places (registry: `src/world/areas.js`; map: `src/worldmap.js`, 22 places on one continent plus the den)

| Group | Places | Offer (verbs, mood, story) |
|---|---|---|
| Town streets | Neighbourhood, Park, Docks, Seaside, Lighthouse Point, Rooftops, Market Square, Old House | The core walk: strays, feeding, people, weather. Rooftops = climbing and leaping across roofs; Docks and Seaside = water edge, rock pools, holiday decor; Lighthouse = always golden-hour evening, the beam; Market = stalls and missions; Old House = indoors, wing, quiet mystery. Park carries the Blackbirds' Tree arc; the Farm and Park carry Mochi the kitten. |
| Rural and fun | Farm, Fairground, Treehouse village | Farm = animals, hayloft; Fairground = rides, show stages, Viking boat (designed); Treehouse = multi-level perches, rope bridges, Nutmeg and chapters. |
| Clan territories (Clan Edition) | Woods, River, Moor, Pines and island, Gorge (+ Pine Highlands queued) | Camps, borders, patrols, fights, intruders, swimming, the island Gathering, rank ladder; the Long Dry saga (held). Mood: wild, serious, cat-society. |
| Gate worlds (teleport gates, behind the gates switch) | Greenhouse, Snowville, Jungle lodge, Crystal Cave, Reef, Moon | Greenhouse = glass, koi, butterflies, gardener jobs; Snowville = sled run, Tilly's Lantern Night, skis and snowmobile designed; Jungle = rain, wading, canopy, Mossy; Crystal = glowing cave, Lumi, many stages; Reef = swimming and dive suit, Marlo; Moon = low gravity, space suit. |
| Home | Den, Secret Garden (cat flap) | Den wishes, shop, bigger den, secret tunnels (designed). |

Every area: a lazy chunk under `AREA_GZIP_CEILING_KB` (110 kB gz) in `scripts/buildjson.mjs`, a triangle/mesh/caster row in
`test/fixtures/area-budgets.json` (for example Snowville 47,400 triangles, Seaside about 34,900, Garden 16,000), a place job set
(`src/jobs/places/`), shared errands, a story record, and a map patch. The iPad 7 is graphics-bound (cpu about 7.5 ms of a 40 ms
frame in the Gorge), so triangles and shadow casters, not script, are the scarce resource. Start-up is capped at 720 kB.

### 1.2 What is covered

- **Biomes:** town, park, coast, farm, woodland, moor, river, gorge, pines and swamp, snow, jungle, cave, reef, glasshouse, moon, cliff headland.
- **Verbs:** walk, sneak, hop, leap and climb (Rooftops, Treehouse, Gorge, Long Leap), swim (clan water, Reef), wade (Jungle), ride (Fairground rides, Snowville sled, seal ride and Viking boat queued, Driftwood Raft arc), dig, carry, meow and press beside things, fights (clan), dress-up and cat-building, photo mode, co-walk.
- **Moods:** cosy (Snowville, Treehouse, Market), wild and serious (clans), wonder (Crystal, Reef, Moon), festive (Fair), quiet and mysterious (Old House, Lighthouse).
- **Times of day and seasons:** almost every place is bright day (Jungle and Snowville are "always bright"). Lighthouse is always golden evening; the Moon is black sky; Crystal is a lit cave. There is **no real night world, no dusk-to-dark cycle, and only Snowville is a "season"** (winter). No spring, summer or autumn place.
- **Story genres:** clan saga (Long Dry), caring (Mochi), restraint (Blackbirds), making (Driftwood Raft, designed), small place stories with a named friend (Tilly, Nutmeg, Mossy, Lumi, Marlo). Per `docs/game-strategy-review-2026-12.md`, Park, Seaside, Farm and Greenhouse had no story and a "one story per place" rule is in force.

### 1.3 Gaps this pack can fill

1. **Biomes absent:** desert, open grassland (savanna), prehistoric, sky and clouds, marsh and wetland, a lake and camp setting, tiny-scale worlds, canals, polar ice.
2. **Times and seasons:** night as a place's whole mood (not a 5-minute weather change), and autumn, spring or summer.
3. **Verbs:** gliding or riding wind, paddling a boat (the raft is a one-off arc), a train ride, sliding on ice or sand beyond the sled, balance walking, following light, stalking big animals.
4. **Social play:** the world has co-walk but almost nothing that **needs two** or gathers a group in a cosy way (the Gathering is the only one). "One steers, one helps" (Board) and "needs-two moments" (fun review #6) are open.
5. **Story genres:** nothing that is a mystery or a find-the-past story (fossils), a journey/migration, or a shared evening ritual (campfire stories).

### 1.4 Already planned or in progress (NOT proposed here)

Per `.superpowers/BACKLOG.md`, the design specs and the memory queue: Mochi slices 2 to 4 and its ending; the Blackbirds' Tree (Park);
the Driftwood Raft (Seaside; third-arc option A) and its alternates (Whisker Games, Post Cat's Round); the Long Dry saga (held) and a second
saga a season; role quests (medicine cat, elder, queen, deputy, leader); skill trials and movement trials; Snowville skis and snowmobile;
Fairground Viking boat and 1 to 2 more rides; secret tunnels (`?tunnels=1`); Gorge Pine Highlands (#259); Secret Garden; Travelling Cart,
bigger den and den wishes (paw sink); map gateways and map place pictures; found outfits; Market missions and extra stalls; Treehouse,
Moon, Crystal and Reef follow-on stages; cat-fight "play-fight dance" (PR #366); Android and Board and Swift editions; family home (private).
Earlier "next areas" queued in memory (greenhouse, reef, crystal cave, snowville, treehouse) are all built. None of the ten below repeats these.

### 1.5 Anti-goals respected

From the v21 spec (section 4) and place specs: no checklist-with-a-stopwatch (every activity must be ignorable); risk must be recoverable,
funny and never retroactive; nothing destroys progress; no scary content, no fail screens, no being stuck; "no dizzy camera, no looking
straight down a drop"; people never in the way; no toasts from arcs; no clan words in the everyday set; no sibling contest. Each idea below
is written to those rules (drops are shown as soft, recoverable bounces; "night" is cosy, never scary).

## 2. The ten ideas

Scores: **Distinct** 1-5 (vs current worlds), **Value** 1-5 (for the players, and broader players), **Effort** S (up to 8 builder-days), M (9 to 15), L (16 to 25). Unless stated, "reuse" means the area registry, place jobs, the story host, critters, wading, swimming, rides, leap and climb.

### 1. Bonebrook Valley (fossils and friendly dinosaurs)

- **Pitch.** A warm, steamy valley where big gentle dinosaurs graze beside a stream, and the cliffs are full of half-buried bones. A museum tent
  on the edge needs the cat's help finding bones, and every skeleton she completes stands up in the den's museum corner.
- **Signature verb.** Dig and assemble: sniff out glints in the cliff, dig (existing dig verb), carry a bone to the museum tent, fit it on the frame.
- **Arc hook.** *Dottie*, a young long-necked dinosaur who has lost her herd's trail; the cat follows her tracks and the bone map across the valley, and in the end Dottie's herd walks the valley together at sunset.
- **Things to do.** (a) Find and fit the Skull, the Spine, the Tail (a one-bone-a-day bonus, optional). (b) Walk beside a grazing herd without startling it (stalk lesson, no fail). (c) Carry a baby's egg back to the nest across stepping stones. (d) Photo tasks: a cat beside each dinosaur.
- **Different from.** Nearest the Gorge (cliffs, leaping) and the Jungle (green, wet), but no world has huge animals, a museum loop or a discovery-and-collect arc with a visible, growing display.
- **Reuse / new.** Reuse: dig, carry, place jobs, story host, den fixtures (museum corner), farm-animal rig. New: a large-animal rig (long neck, slow walk cycle: at most 3 species) and the den display. No new movement tech.
- **Effort and risk.** M (about 14 days, including 3 animals and the den corner). Risk: triangles (big animals plus cliffs); keep animals low-poly with merged parts; budget about 45k triangles, 2 chunks (world plus a lazy "bones" stage). The den display needs a **save change** (a collection record): owner approval needed.
- **Scores.** Distinct 4, Value 5 (strong for a young reader; broad appeal), Effort M. 

### 2. Lantern Lake Campground (canoes and campfire stories)

- **Pitch.** A still lake under a huge sky, a ring of tents, a wooden jetty, and a campfire where the stories get told. By day you paddle a canoe to
  tiny islands; at dusk everyone gathers at the fire and the day's finds become the evening's story. It is the cosy social place the game does not have.
- **Signature verb.** Paddle a canoe (two seats: one steers, one paddles or helps), then sit at the fire.
- **Arc hook.** *Old Marn*, a camp keeper cat who tells one story a night; each story is a short real errand the player did that day, and by the last night the whole camp sits round and the cat tells the story back.
- **Things to do.** (a) Paddle to three islands for supplies (a two-cat canoe is nicer; a single cat paddles alone). (b) Gather kindling and light the evening fire (the Lantern lights job family). (c) Toast a treat at the fire and pass it round. (d) Find the camp's lost lantern by paddling at dusk.
- **Different from.** Nearest the River and Pines island (water and a gathering) and the Lighthouse (evening), but the River is clan-rank serious, the island Gathering is one event; this is a gentle, repeatable social night. First place built around **needs-two** by choice.
- **Reuse / new.** Reuse: the raft riding code from the Driftwood Raft and the sled's "board, steer, step off" pattern; water body shader; the Gathering's sitting ring; place jobs. New: paddling steering model (two modes), a dusk-to-night light curve for one place (shared with idea 3).
- **Effort and risk.** M (about 13 days). Risk: the canoe is a ride on water, which the Driftwood Raft has not proved yet (build after it); co-walk framing; a dusk light curve must not break the "one PointLight" rule used in other areas. Needs no save change if progress sits in a place story record.
- **Scores.** Distinct 4, Value 5 (social and calm; all ages; also good for a parent playing along), Effort M.

### 3. Firefly Fen (a night world)

- **Pitch.** A soft, glowing marsh at night: lily pads like stepping stones, reeds with fireflies, a path of paper lanterns, and glow-moths. There is no scary dark here: everything glows kindly, and the cat's own eyes brighten.
- **Signature verb.** Follow the light: hop between lily pads and follow fireflies that lead to hidden clearings; sneak without startling shy night animals (frogs, owls).
- **Arc hook.** *Glim*, a young firefly whose light has gone out; the cat leads her round the fen, waking the lanterns one by one, until the whole fen blazes (a sibling story to Tilly's Lantern Night, but at night).
- **Things to do.** (a) Light six lanterns by carrying a spark. (b) Photograph a sleeping owl without waking it. (c) Cross the lily-pad ring in a bouncing rhythm (soft splash, never a fall). (d) Collect fireflies in a jar and release them at the clearing.
- **Different from.** Nearest the Crystal Cave (glow) and the Lighthouse (evening), but both are warm indoor or golden light; this is the first real **night** under sky, wetland and star reflections, and it has a different mood (hushed).
- **Reuse / new.** Reuse: Crystal's glow materials and "calm" mood, wading and shallow water, the Lantern lights job family, shy-animal "scare" logic (stalk errand). New: a small night-sky and star-reflection look, an emissive-sprite firefly swarm (instanced, cheap).
- **Effort and risk.** M (about 12 days). Risk: night readability on a small phone (needs a brightness floor and a "gentle glow" setting); lighting rule (one PointLight at most, rest emissive); not scary (test with the players). Low triangle cost (reeds merged, water quad). No save change.
- **Scores.** Distinct 5, Value 4, Effort M.

### 4. Harvest Hollow (autumn orchard and pumpkin patch)

- **Pitch.** A sleepy hollow in full autumn: red and gold trees, apple orchard, a pumpkin patch, a scarecrow, and piles of leaves to leap into. Leaves drift down all day and the sun is low and orange. It is the game's first season other than winter.
- **Signature verb.** Leap into leaf piles (a bouncy, safe, silly leap), carry apples, and roll pumpkins into place.
- **Arc hook.** *Burdock*, a hedgehog preparing for the long sleep, who needs the cat's help to gather acorns, apples and a warm bed of leaves before the first frost; at the end she curls up and the cat gets a quiet farewell.
- **Things to do.** (a) Fill Burdock's cart with apples (a harvest job). (b) Jump through a leaf maze in a set order for a hidden cache. (c) Guard the pumpkin patch from a cheeky squirrel (a chase, not a fight). (d) Light the harvest lantern at dusk.
- **Different from.** Nearest the Farm (rural, animals) and the Woods (trees), but those are year-round green; this is a place with its own time of year, a ready hook for a **seasonal return** (the same place could later get a spring and summer mood, as the strategy review's "one saga a season" suggests).
- **Reuse / new.** Reuse: Farm animals and carts, carry, wind and drifting-leaf particles (Snowville's flakes, retinted), place jobs, Treehouse perch geometry for tree climbing. New: little. The leaf-pile leap is a bounce on existing leap code.
- **Effort and risk.** S (about 8 days). Very low risk; the main risk is a "just another farm" feel, so the look (colours, light, leaves) must carry it. A seasonal swap (autumn now, same place re-skinned) needs a calendar read: an owner decision (real-date or manual).
- **Scores.** Distinct 3, Value 4, Effort S. Cheapest and safest.

### 5. Sunset Savanna (grass plains and a watering hole)

- **Pitch.** Golden grass to the horizon, flat-topped trees, a rocky outcrop to climb, and a watering hole where herds come to drink as the sun goes down. Big cats here are friends, and a lion cub wants a hunting buddy.
- **Signature verb.** Stalk and sprint across open grass; climb the outcrop to look out; walk alongside a migrating herd.
- **Arc hook.** *Zuri*, a lion cub learning to be brave and quiet; the cat teaches her to sneak, to climb the rock, and to lead the herd home when a dust storm hides the path.
- **Things to do.** (a) Count the herd from the lookout rock (no list, just a photo). (b) Lead a lost calf back to its herd. (c) Stalk a butterfly through tall grass. (d) Race a gazelle for a ribbon (friendly, no loss).
- **Different from.** Nearest the Moor (open land) and the Farm (animals), but the Moor is a clan place with a camp; this is a wide, bright biome with wild animals and long sightlines, a feeling none of the current worlds gives.
- **Reuse / new.** Reuse: Moor's heightfield and grass hooks, critters, stalk lesson, leap, the Treehouse's "perches". New: herd animals (3 species walking in groups), a wide view without hitting the triangle ceiling (distant flat silhouettes).
- **Effort and risk.** M to L (about 15 days). Risk: herds cost triangles and animation; view distance on the iPad 7. Needs strict LOD and instancing; animals could be flat-shaded.
- **Scores.** Distinct 4, Value 4, Effort L.

### 6. Tinytown (the train table)

- **Pitch.** The cat has shrunk to the size of a toy and is walking on a giant model railway: little painted houses, a station, a toy forest, tunnels and a railway you can ride. Everything is bright, clean and slightly wobbly, like a toy shop window.
- **Signature verb.** Ride a toy train (hop on, choose a station, ride round the table), and wind keys to start the wind-up toys.
- **Arc hook.** *Clack*, a wind-up toy engine who has run down in the middle of the table; the cat finds his key, three coal-nuggets and a signal flag, and gets the Grand Opening Run going with every station lit.
- **Things to do.** (a) Find the key. (b) Fetch passengers and deliver them to their stations (a mini-delivery job). (c) Set the points (a lever) to send the train a different way. (d) Photograph the town from the roof of the station.
- **Different from.** Nearest the Old House (indoor, quiet) and the Fairground (rides, bright), but the scale trick (the whole place is tiny, so the sky is a ceiling and the horizon a table edge) and a ride that is the **map itself** is new. Tiny scale also makes the triangle budget cheap (flat toy shapes).
- **Reuse / new.** Reuse: fairground ride boarding and the Viking boat's path-following rail logic, Market's props, place jobs. New: a train on a looped track with 3 to 4 stations and a switch; a "table" skybox.
- **Effort and risk.** M (about 11 days). Risk: a ride that goes where a child has not chosen (keep it a choose-a-station ride, with a "stop" always available); camera on a moving ride (reuse the sled's). Low triangles. No save change.
- **Scores.** Distinct 5, Value 4, Effort M.

### 7. Dune Oasis (desert caravan)

- **Pitch.** Rolling sand dunes under a hot pale sky, a palm-ringed oasis with a pool, a ruined stone gate, and a caravan stopping for the night. Sand sliding down the dunes is the main fun.
- **Signature verb.** Slide down sand dunes on a flat board (the sled's boarding and steering, retuned) and dig for buried things.
- **Arc hook.** *Sahar*, a caravan cat whose water jar has cracked; the cat finds the way to three hidden springs by reading tracks and the stars, so the caravan can leave at dawn.
- **Things to do.** (a) Dune-slide run to the oasis. (b) Dig for a buried jar. (c) Cross the ruined gate by climbing its broken steps. (d) Help a camel find shade (a gentle follow task).
- **Different from.** Nearest Snowville (sled run, same riding code) and the Moon (dust, sparse), but no place is hot, dry and sandy, and the caravan and the oasis give a different story shape (a journey).
- **Reuse / new.** Reuse: Snowville's sled boarding (nearly the whole run), Moon's sparse plain, Reef's sand ripples, dig, Market's stall look. New: dune heightfield with moving-sand shader (optional), camels (one rig), heat-haze look (cheap fog tint).
- **Effort and risk.** M (about 11 days). Risk: it resembles Snowville mechanically (sled retune), so the style and the journey story must differ; heat haze costs fill rate on the iPad 7; a mid-world "does it feel new?" check is needed. 
- **Scores.** Distinct 3, Value 3, Effort M.

### 8. Skyreach (cloud islands)

- **Pitch.** Small green islands drifting in a sea of clouds, joined by rainbow bridges and ridge-top paths, with wind that lifts the cat over gaps. Sunrise-gold light and soft sounds.
- **Signature verb.** Ride the wind: step onto an updraft and glide a short, slow, gentle arc to the next island (never a long fall).
- **Arc hook.** *Wisp*, a baby cloud who has lost her puff; the cat walks the islands collecting breezes in a ribbon until the cloud floats up and rains a rainbow.
- **Things to do.** (a) Glide between five islands in any order. (b) Gather three sky-flowers. (c) Ring the island bell with a hop. (d) Rescue a kite caught on a peak.
- **Different from.** Nearest the Moon (low gravity) and the Gorge (leaping), but those are on ground; here the **sky itself is the playground**, and the game's soft, no-fall rule is told by the world, not removed.
- **Reuse / new.** Reuse: Moon's low-gravity physics rows (`src/placephysics.js`), Treehouse's perch rules, Jungle canopy bridges, sky shader (`src/render/sky.js`). New: a glide state (gentle arc) and wind pillars, plus a camera that never looks straight down (anti-goal).
- **Effort and risk.** L (about 18 days). Risk: highest. A drop that looks like a fall conflicts with the anti-goals; gliding needs a new movement state, a camera fix, a never-stuck test and gamepad/phone control passes. Likely **a save-free** build but a physics row change touches shared files.
- **Scores.** Distinct 5, Value 4, Effort L.

### 9. Lagoon Lanes (a town on canals): **merged into the Venice-inspired world in `2026-12-08-world-landmarks-pack.md` section 8 (owner liked it, 2026-12-08)**

- **Pitch.** A pastel town where the streets are canals: little boats, hump-backed bridges, window flower boxes, a floating market, and ducks everywhere. You move by bridge, jetty and, best of all, by hopping aboard a drifting boat.
- **Signature verb.** Hop between boats and ride a gondola-style ferry along the canals.
- **Arc hook.** *Pia*, a ferry cat who has lost the last boat's bell; the cat follows the sound through the canals, and the bell turns out to be tangled in a duck family's nest.
- **Things to do.** (a) Ferry a passenger to a landing. (b) Deliver flowers boat to boat. (c) Race the ducks (friendly). (d) Light the evening lamps along the canal.
- **Different from.** Nearest the Docks and Seaside (water edges) and the Market (stalls), but those are harbour or beach; this one is a built, picture-postcard town on water and the boat is the main way round.
- **Reuse / new.** Reuse: the Docks' boats, Market's stalls and missions, the Viking boat's path rail, Driftwood Raft's ride code, Lighthouse's evening look. New: a canal system with moving boats as walk surfaces (careful with moving-platform physics).
- **Effort and risk.** L (about 17 days). Risk: moving platforms under the cat are the first in the game; falling into water must be a soft, funny recovery; high triangle load from many houses.
- **Scores.** Distinct 3, Value 3, Effort L.

### 10. Aurora Ice Bay (penguins and the northern lights)

- **Pitch.** A frozen bay under green and pink northern lights: ice floes, slides, a penguin colony, and seals who play. You slide on your belly across the ice, and the sky is the show.
- **Signature verb.** Belly-slide on ice (a long, glassy, steerable slide) and hop between floes.
- **Arc hook.** *Pebble*, a penguin chick who cannot slide yet; the cat teaches her by sliding first, until the whole colony slides in a line.
- **Things to do.** (a) Slide round the ice track. (b) Bring a fish to the seal pup. (c) Find the glowing ice cave behind the colony. (d) Watch the aurora from the lookout.
- **Different from.** Nearest Snowville (snow, sled, cosy) and the Reef (animals and swimming); distinct only in the penguin colony and the aurora, so it is the least different of the ten. (A name clash: "Pebble" is already in the story queue; pick another name.)
- **Reuse / new.** Reuse: Snowville's flakes, glints and pawprints, the sled run, Reef swimming and animals, the Moon's sky. New: an aurora sky shader and a belly-slide pose.
- **Effort and risk.** M (about 12 days). Low risk, but it competes with Snowville's own skis and snowmobile work.
- **Scores.** Distinct 2, Value 3, Effort M.

## 3. Ranking

Priority is a judgement that weights player value and distinctness first, then effort and risk. "Base" is how safe it is to start now.

| Rank | World | Distinct | Effort (builder-days) | Value | Priority | Nearest existing | Why this place in the list |
|---|---|---|---|---|---|---|---|
| 1 | Lantern Lake Campground | 4 | M (13) | 5 | **High** | River, Pines island, Lighthouse | Fills the social/needs-two and evening gaps; a hub for a pack |
| 2 | Bonebrook Valley | 4 | M (14) | 5 | **High** | Gorge, Jungle | Biggest new theme (dinosaurs, a collection); headline for a pack; one save change |
| 3 | Firefly Fen | 5 | M (12) | 4 | **High** | Crystal, Lighthouse | First true night; cheap on triangles; strong mood |
| 4 | Harvest Hollow | 3 | S (8) | 4 | **High** (cheap) | Farm, Woods | First other season; lowest effort and risk; builds the return habit |
| 5 | Tinytown | 5 | M (11) | 4 | Medium-high | Old House, Fairground | Most distinct look; train ride; very cheap triangles |
| 6 | Skyreach | 5 | L (18) | 4 | Medium | Moon, Gorge | New movement, but the riskiest; do a one-island prototype first |
| 7 | Sunset Savanna | 4 | L (15) | 4 | Medium | Moor, Farm | A big new biome with a wide-view, animal-heavy cost |
| 8 | Dune Oasis | 3 | M (11) | 3 | Medium-low | Snowville, Moon | Reuses the sled; the journey story is its edge |
| 9 | Lagoon Lanes | 3 | L (17) | 3 | Low | Docks, Market | Moving platforms are costly for the value |
| 10 | Aurora Ice Bay | 2 | M (12) | 3 | Low | Snowville, Reef | Too near Snowville, which still has skis and a snowmobile queued |

## 4. Recommended pack (3 or 4 worlds that belong together)

**"The Great Outdoors" pack (working name): Lantern Lake Campground (hub), Firefly Fen, Harvest Hollow, Bonebrook Valley.**
(A) *Why this set.* A parent can describe it in one line: "a camping trip: a lake with a campfire, a glowing night marsh, an autumn
orchard, and a valley of dinosaur bones." The four cover the main gaps in one purchase (night, autumn, social play, a new biome
and a collection) and together are a **day, dusk, night and a year** story.

1. **Lantern Lake Campground (hub, rank 1).** The pack's home. The campfire is the shared place where the day's finds from the other three become the evening story, so the pack feels like one thing, not four.
2. **Firefly Fen (rank 3).** The night half, a short paddle or path from the camp; low triangle cost.
3. **Harvest Hollow (rank 4).** The cheapest build and the daytime anchor, with an easy "same place, new season" return later.
4. **Bonebrook Valley (rank 2).** The headline place for the younger child and the "wow" for any parent; its den museum gives something to show off.

Total estimate: about 47 builder-days for all four (13 + 12 + 8 + 14), plus about 5 for the pack plumbing (section 5) and the map
patch and the den corner; call it 8 to 10 weeks for one builder, less for several. **Order of build:** Harvest Hollow first (cheap, proves
the pack's map and unlock path), then Firefly Fen, then the Campground after the Driftwood Raft's ride code is proved, then Bonebrook Valley
(the one save change; ask the owner). Triangle risk is low overall: the Fen and the Hollow are light, the Valley is the one to watch.

*A second, alternative pack if the owner prefers wildlife and a faster path:* **"Wild Lands": Savanna, Dune Oasis, Bonebrook Valley, Skyreach**, a
journey-and-animals theme. It is larger (about 58 builder-days), riskier (two new movement or herd systems), and less cosy; I do not recommend it first.

*Why not a pack of the top four by rank alone?* Ranks 1 to 4 are the recommendation; the next best (Tinytown) is more distinct but
is an odd fit with a camping theme, so it is the first candidate for a **second pack** or a free update.

## 5. How an upsell pack could work (all owner decisions: nothing here is decided)

### 5.1 What is free and what is in the pack

- **Keep free (my suggestion):** every current place and story, the world map, the pack's **map patch** (shown locked, with a picture), and
  the first visit's arrival card (so a child can see the pack without being nagged).
- **In the pack:** the four worlds' walkable areas, their stories and place jobs, and their den collectibles. Cosmetic and collection items
  could be included; the game's currency (paw points) should **not** be sold (see 5.3).
- **Shape of the offer:** one pack, a one-time unlock (no subscription, no consumables), a clear price in the store's own language, and a
  parent-facing page. Owner decision: one-time vs seasonal; pack price; whether any world is free as a taster (for example Harvest Hollow).

### 5.2 How it appears in the world map

- The four places show as **locked patches** at the map edge or near the Moon and the Reef (the map already has "afar" places), with a small
  picture (the map's baked thumbnail path, `docs/research/walkable-world-map-2026-12.md`), their name, and a padlock mark. Locks should be
  **in the world** (a gate with a sign), not a greyed icon, in line with the map research.
- Opening a locked patch shows a **parent page** (behind a parental gate: see below), not a child-facing "buy" button. The child sees "ask a grown-up".
- After purchase the patches become ordinary places: same arrival card, same unlock order rules, same gateways. They use the existing
  `AREA_LOADERS` and catalog rows and should be **lazy chunks** like every other area (no start-up growth).
- The pack's ownership must live where? In the save (an additive field, so a **save-format change**, which CLAUDE.md says the owner approves) or
  in a receipt check kept outside the save. Owner decision.

### 5.3 Constraints to check before any real-money purchase in a children's app

These are checks to run, not conclusions. Statements about Apple, Google and COPPA are from my recollection; each needs a fresh read of the current policy text, and
legal advice from someone qualified (the project already notes that a lawyer should read the privacy policy before a public launch: `docs/PRIVACY.md`).

1. **Apple (iPhone and iPad).** Apps for children may be in the Kids Category, which (as I recall) forbids third-party ads and analytics, requires a **parental gate** before any purchase, external link or sign-in, and limits data collection. Purchases of digital content must use In-App Purchase, so a web or external payment link inside the app is not allowed. Family Sharing and Ask to Buy are Apple's own parent controls. Check: the current App Review Guidelines (5.1.4 Kids, 3.1 payments, 1.3 Kids Category) and the Privacy "nutrition label".
2. **Google (Android).** Play's Families policy and "Designed for Families" program restrict ads, SDKs and data, require a privacy policy and the Data Safety form, and need purchases to use Google Play Billing. The Android port is not yet built, so the closed test (12 testers, 14 days) and the Families review are already budgeted; a purchase adds a billing library and a gate. Check the current Families policy text.
3. **COPPA (US), the UK Children's Code, and EU rules.** Anything that collects personal information from a child under 13 needs verifiable parental consent (COPPA); the UK Code asks for high-privacy defaults. A purchase flow run by the stores keeps card details out of the game, but a **receipt, a purchase token or an account id is a persistent identifier**, so the pack's ownership record needs a design review. `docs/PRIVACY.md` already flags reports-on-by-default as a likely lawyer question (item 11 in its open list).
4. **The game's own privacy promises** (`docs/PRIVACY.md`, "Children"): no accounts, no ads, no tracking, nothing personal to give. A purchase must not break any of these. In particular: no email or account sign-in to buy; no third-party payment SDK that adds a tracker; the "Send play and speed reports" switch must stay off the purchase path; and the privacy page (owner-approved wording only) needs a short, honest line about purchases.
5. **A public repository.** The code is public (CLAUDE.md), so a client-side check of "owns the pack" is trivially bypassed by editing a local file. Options (owner decision): rely on the store receipt check on each platform; accept that a determined family can bypass it (a low-stakes choice for a children's game); or keep the pack's content out of the public repo. The family edition already shows how a private edition is built (`__PRIVATE_FAMILY__`), though that does not itself sell anything.
6. **Where the web edition fits.** The GitHub Pages site has no store: it cannot sell without a third-party payment page, which raises COPPA, privacy and Apple rules above. A likely simple rule is: **the pack is sold only inside the stores' apps (iOS, Android), and the web edition either shows it as "available in the app" or unlocks by a code redeemed from the app.** The game already has gift codes (`docs/superpowers/specs/2026-10-25-whisker-walk-redeem-codes-design.md`); whether a code is allowed to unlock paid content, and Apple's rules about codes sold outside IAP, must be checked. The Board console and the Swift edition have their own store rules (Board's portal, App Store).
7. **Dark patterns and kids.** No countdown timers, no "limited time", no pester power, no child-facing price, no pack-gated progress in the free game, and nothing that makes the free game feel broken. This matches the game's anti-goals ("a checklist with a stopwatch", no sibling contest) and the parent trust the game relies on.
8. **Refunds, restore and ownership across devices.** Store "Restore purchases" must work; the game's existing cat-login and cloud-save idea (`docs/superpowers/specs/2026-11-22-cat-login-design.md`) would need to carry the owned-pack flag without an account. Co-walk with a friend who does not own the pack needs a rule (the owner's pack hosts, or the partner sees a locked gate).
9. **Process.** A save change, a migration or live Supabase work follows the project's own rules (CLAUDE.md: the owner's yes first), and a purchase flag stored in the cloud counts as new data under `docs/PRIVACY.md`.

**Owner decisions to put to the owner:** (1) pack at all vs a free expansion; (2) which platforms sell it, and whether web and Board stay free or code-only;
(3) one-time price and whether one taster world is free; (4) where ownership lives (store receipt vs save field, which is a save change);
(5) parental gate design and who writes the parent page; (6) the privacy wording and a lawyer's read before submission (owner and legal team only);
(7) which pack theme (section 4) and whether any world should be a Board or Swift exclusive; (8) whether a story arc (Dottie, Marn, Glim, Burdock) uses new characters or reuses existing friends.

## 6. Next steps if the owner wants to proceed

1. Pick the pack and its first world. Suggested: Harvest Hollow (S) as the pipeline proof, then Firefly Fen.
2. For the chosen world: a short design spec in `docs/superpowers/specs/` (place, plan, jobs, story steps, triangle row proposal), then a builder plan in milestones like Snowville's (V1: world, V2: story, V3: jobs, V4: polish).
3. In parallel, a **purchase-feasibility note** (Legal and compliance team): the checks in section 5.3, with current policy text quoted and dated.
4. Before spending effort on the Sky or Savanna prototypes, build a one-island or one-herd throwaway to measure frame cost on the iPad 7.

## 7. Bundles beyond worlds (added 2026-12-08 at the owner's request)

### 7.1 What a well-liked cat game's range looks like (Duet Cats, as far as I could confirm)

I could not find a merchandise catalogue for Duet Cats, and the App Store page would not load for me (rate limit), so I cannot describe its
full range or prices. What search results and store listings did confirm (sources: its App Store and Google Play listings, for example
[Duet Cats on the App Store](https://apps.apple.com/us/app/duet-cats/id1658687701)):

- It is free with in-app purchases, from the Amanotes studio. Listings mention themed **cat packs** (a spa-day pack, a banana-cat pack, Halloween packs, a pack of three "royal" cat breeds), **new song packs and albums**, cats, rooms and songs also **unlocked by playing** (with in-game coins), a VIP subscription, and a "remove pop-up ads" purchase.
- I could not confirm price points, how outfits appear in play, or collectability mechanics. Do not treat the rest as fact.

What seems to make that kind of range work (this is my reading of the listings plus general practice, not a confirmed analysis): **variety of
kinds** (cats, rooms, songs, themes), **small themed packs** a child can describe in one phrase, **seasonal packs** tied to holidays, **earn-or-buy
overlap** (the same kind of thing can be won by playing, so buying is a shortcut, not a gate), and items that **show up in the play itself** (the
cat you picked is the cat on screen). What not to copy: ads, a VIP subscription, pop-ups and coin pressure; those clash with this game's
promises (no ads, no tracking) and with the rules for apps for children. Our own range should be built from our own art and names.

### 7.2 What our game already has to build bundles from

Accessories with shop, prize, find-only and gift-code kinds (`CATALOG.accessories`, `src/foundwear/`, `src/giftevents.js`); outfits and the
dressing room (`src/outfits.js`); the cat builder (coats, shapes, bodies); the den and den shop, den wishes and the paw sink (Travelling
Cart, bigger den); a holiday window system and Winter Lights design (`src/holidays.js`, `docs/superpowers/specs/2026-11-27-holiday-merch-design.md`);
rides (Fairground, Snowville sled, Viking boat, seal ride); music (step 2, `?music2=1`) and the theme song; photo mode; Mochi and the
Blackbirds as story arcs; co-walk and the Board's team play. Today everything is earned with paws or by play; nothing is bought with money.

**Ground rules for every bundle below (my proposal; owner decides):** cosmetic or experience only; **nothing that raises a stat, speeds a
rank, or gives a gameplay edge** (no pay-to-win); **no loot boxes and no random paid rewards**: every item is shown before buying and
you get exactly what the picture shows; no paw points sold for money; nothing needed to finish the free game's stories; one-time purchases,
kept forever, restorable; seasonal items return every year (no "gone forever" pressure); everything works on a walk together.
Prices below are illustrative tiers only.

### 7.3 Ten bundle ideas

Scores as in section 2 (Distinct vs what the free game already offers; Value for the players and for a paying parent; Effort S up to 6 builder-days, M 7 to 12, L more).

| # | Bundle | Contents | Theme and who for | Kind | Effort | Value | Distinct |
|---|---|---|---|---|---|---|---|
| 1 | **Seasonal keepsake sets** (Winter Lights, Spring Bloom, Harvest Moon, Summer Splash; the free earned pieces stay free) | 4 to 6 outfit pieces, 3 den items, 1 place decor set each, in its holiday window or any time after buying | Holidays; all ages; the first one to build (rides on the holiday-window design) | Cosmetic | S to M per set (about 6 each) | 4 | 3 |
| 2 | **Dress-up sets** (Stargazer, Explorer, Storybook, Garden Party) | A themed set of 5 to 7 pieces (hat, neck, back, face) that mix with all others | Fashion and collecting; the older player first, then everyone | Cosmetic | S (4 to 5) per set | 4 | 3 |
| 3 | **Coats and breeds pack** (cat builder) | 8 to 10 new coats, patterns, eye colours and two new body shapes, all usable in the builder and on the ready-made cats | Players who love making "their" cat; clan-story fans | Cosmetic | M (9) | 5 | 4 |
| 4 | **Companion pack** | A small follower that trots or floats beside the cat (duckling, hedgehog, firefly, paper kite, little crab); 3 to 4 to choose from | Younger players; photo mode; no gameplay effect (not a helper like Mochi, who is a free story) | Cosmetic (a follower) | M (8): a follower rig and its walk and idle | 4 | 4 |
| 5 | **Den style packs** (Cabin, Seaside Cottage, Star Nook, Tea Garden) | 10 to 14 den items, a wallpaper and floor set, and one wish line each | Decorating; slow, calm play; parents like it | Cosmetic | S to M (5 to 7) per pack; uses den shop and wishes | 4 | 3 |
| 6 | **Bonus story episodes** | A short extra arc (3 to 5 days, like the Blackbirds' Tree) with a new friend, ending in a keepsake | Players who finished the free arcs; story lovers. Free arcs stay free; this is extra | Experience | L (14+) each; best after the arc system is proven | 5 | 4 |
| 7 | **Ride pack** | Two or three extra rides or toys (a skis-and-snowmobile run, a Viking boat sail, a hot-air balloon lap), with matching outfits | The younger player; Fairground and Snowville fans | Experience (no stats) | M (7 to 10); builds on rides already designed | 4 | 3 |
| 8 | **Music box** | A set of calm or lively walk soundtracks and a "play it at home" shelf item (music step 2) | Parents like calm play; players who like sound | Cosmetic | S to M (5); content from a composer or licensed music, **a licence check** is needed | 3 | 3 |
| 9 | **Special walk and photo packs** (Starlight Walk, Photo Safari) | A scripted special walk through an existing place (night lanterns, a scavenger photo hunt), frames, stickers and photo backdrops | Short, replayable experiences; families doing it together | Experience | S to M (5 to 7) | 3 | 3 |
| 10 | **Team and duo pack** (Board and co-walk) | Matching duo outfits for two cats, two "needs-two" mini-adventures (one steers, one helps), and Board pieces glow sets | Siblings and parents playing together; the Board edition | Experience and cosmetic | M (9 to 12); needs the spotter and needs-two features first | 5 | 4 |

### 7.4 Ranking

Priority weighs player value and distinctness first, then effort and the chance of trouble (licensing, new tech, or a save change).

| Rank | Bundle | Why |
|---|---|---|
| 1 | Coats and breeds pack (3) | Highest value, fits the builder, cosmetic, no new tech; one save change for new coat ids (owner approval) |
| 2 | Seasonal keepsake sets (1) | Cheapest, repeats every year, reuses the holiday window design; the cleanest "come back" hook |
| 3 | Dress-up sets (2) | Small and fast, builds the range's variety, and works with found outfits |
| 4 | Companion pack (4) | Warm and photo-friendly; one new rig, then cheap variants |
| 5 | Den style packs (5) | Reuses den shop and wishes; slow-play appeal |
| 6 | Team and duo pack (10) | Very high value for two players together, but waits for the spotter and needs-two work |
| 7 | Bonus story episodes (6) | Highest ceiling but the most work; after the arc system is proven |
| 8 | Ride pack (7) | Builds on designed rides; wait for them to ship free first |
| 9 | Special walk and photo packs (9) | Light, but thin value on its own; better folded into a world pack |
| 10 | Music box (8) | Licence and composer cost; fold into other packs as a theme song |

### 7.5 One simple storefront for a family

- **One door, in a parent-gated shop** (the home screen's Settings or a parent tab; never in the walk): a single "Shop" page with five shelves: **Worlds**, **Seasons**, **Looks** (dress-up sets, coats), **Friends** (companions), **Home** (den packs, music). Each item shows the same picture the child will see in the game.
- **Three price tiers**, like a shop window: small (a dress-up or den set), medium (coats, a companion, a ride pack), large (a world pack or a story episode). Offer a **Family Pack** that includes everything of a theme (for example the Great Outdoors pack with its outfit set, den cabin and campfire companion), cheaper than the parts. Tier prices are an owner decision; I give no figures.
- **Children see and earn; parents buy.** In the world map and the dressing room, an unowned item shows a soft "ask a grown-up" mark; the parent page lists what is in it. Earned items (paws, finds, free arcs) remain, so the free game is whole.
- **Gifts stay free of money:** gift codes (the birthday style) already exist; whether a code may carry paid content is an owner and store-policy question.
- **Shared by the family:** one purchase should reach all of a family's devices (Family Sharing on Apple, Play family library) without an account, which affects where ownership is stored (section 5.2).

**Owner-decision flags for bundles (same as section 5.3, which applies in full):** (1) whether to sell anything at all, and on which platforms (stores only; web and Board may be code-only or free);
(2) the parental gate and parent page wording; (3) the purchase record and a save change (coats, companions, den items, and ownership flags are all new save keys: owner approval
before building, per CLAUDE.md); (4) privacy wording in `docs/PRIVACY.md` and a lawyer's read; (5) the no-loot-box, no-random-reward, no-subscription, no-ads, no-countdown rules above, and
that no paws are sold; (6) a licence check for any music, font or art not made here; (7) seasonal items and the real-date clock (device clock, per the holiday design); (8) pricing and refunds; (9) whether a bundle is
a store exclusive on a given console (Board, Switch, Swift).

### 7.6 Suggested first slice if the owner wants to test the idea

A **free "preview" of one cosmetic bundle** (the first seasonal set or a coats pack) built behind a developer flag with no payment and no store code at all, so the family can judge whether the items are wanted. Then
a purchase-feasibility note (section 6, item 3) before any real-money work. Worlds and bundles share the same storefront, so the storefront and the ownership model should be designed once.
