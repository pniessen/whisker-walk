# An "Around the World" pack: famous places as cat-scale worlds (design research)

Status (2026-12-18): Venice is built and on for everyone; the Great Wall has its layout only (`?greatwall=1`); the Andean terraces, Pyramids, Easter Island, Paris and London are designs only. See `docs/reviews/2026-12-18-world-landmarks-pack.md`.

Status: research and design proposal, 2026-12-08. Docs only: nothing built or watched in play. Companions:
`docs/research/2026-12-08-world-pack-ideas.md` (the ten worlds and the Great Outdoors pack) and
`docs/research/2026-12-08-great-outdoors-stories-jobs.md` (its stories and jobs). Players: two children. Builder-day figures are
estimates. **Facts about real places are from my general knowledge and must be checked against a reliable source before they go on any
postcard; legal remarks (image rights, trademarks, heritage rules) are recollection, not advice: a lawyer decides.**

## 0. Added 2026-12-10: slickrock arches (Utah-inspired, "The Stone Windows")

The owner asked for an Arches-inspired area on 2026-12-10; the full design is `docs/superpowers/specs/2026-12-10-arches-design.md`. The place card, in this pack's format:
- **Cat does:** walks the tops of long sandstone fins, hops the narrow gaps and squeezes the slots, then sits on a worn stone so an arch frames the sun or the moon. Verbs: **fin walk** (Rooftops' hop rules) and **the frame**.
- **Local lead:** *Rusk*, a young desert bighorn lamb (our own invention); lizards, a shy kit fox, ravens, a canyon wren whose falling song leads to a hidden cat-sized arch.
- **Postcard fact (verify):** arches grow from sandstone fins as water seeps into cracks, freezes and wears the rock; they change slowly and new ones form.
- **Effort:** M (about 9 builder-days, three slices). **IP risk:** low to medium (no park marks or arch names; no rock art at all: sacred heritage, left out; check image rules for the real park).
- **Distinct vs existing:** nearest the Gorge, Rooftops and the Moon, and the Rock Canyon and Dune Oasis designs; overlaps the desert Southwest sibling, with which it may be one world of two zones.

## 0b. Western Town (added 2026-12-10, the owner's ask; full design in `docs/superpowers/specs/2026-12-10-western-design.md`)

A place that is **not a real landmark**: an invented frontier-style town, so it has no "inspired by" site and no heritage-image question, but it has **tone, IP and respect risks of its own** (the genre's guns, saloons and its treatment of Native peoples). It is a stop on the World Tour (section 8 and the balloon frame in section 4).

| Field | Tumbleford (working title; the real names "Wild West", Tombstone etc. never appear in the game) |
|---|---|
| **Place** | A made-up frontier town in a dry plain with red mesas on the horizon, about 90 x 78 m |
| **Lead** | **Saffron**, a cream, dark-pointed cat who keeps the town's Milk Bar (not a sheriff, not a calico); the old pony **Chaparral**; calves, prairie dogs, a hawk. Optional: two ranch hands in plain work clothes |
| **Signature move / ride** | **The pony on the Long Trail** (a path ride, the Farm's cow-ride seat); the **tumbleweed pounce**; the herd walking down Main Street at sundown. The mine-cart kit returns as a stretch **handcar** on a rail siding |
| **Postcard fact (verify)** | A tumbleweed is a plant that dries, breaks off and rolls with the wind to scatter its seeds; water towers fed the steam trains. **Check both before a card says them** |
| **Effort** | M, about 24 builder-days (est.) |
| **IP risk** | Medium: no guns, no sheriff, no real brands, no Native American imagery, no alcohol, and a lead that avoids a published children's series' premise (a calico cat sheriff; check) |
| **Distinct** | 3 to 4; nearest: the Farm, the Fairground, Dune Oasis. The risk is a fourth warm, dry, open design in a row (Dune Oasis, Rock Canyon, Sunset Savanna) |

## 1. The idea in one paragraph

Each world is **inspired by** a famous place, never a copy: a cat-scale walkable place (about 70 to 90 m across, like the others) that
captures the feeling of the real one (a wall along a ridge, terraces in the clouds, a town of water) and teaches one true thing
about it on a **postcard**. We borrow shapes, light, plants, animals and crafts, not logos, signs or exact buildings. The game's
anti-goals hold (nothing scary, no fail screens, no clan words in the everyday set, no toast from a story, nothing a child must tick
off), and so do its budgets (lazy chunk of 110 kB gz or less per place; a triangle row per place; the iPad 7 is graphics-bound).

## 2. Ten candidates

Scores as before: **Distinct** 1-5 (vs the 22 current worlds and the Great Outdoors pack: Harvest Hollow, Firefly Fen, Lantern Lake,
Bonebrook Valley), **Effort** S (up to 8 builder-days), M (9 to 15), L (more), **Value** 1-5 (for the players, and broader
players). "Landmark scale" is the key budget trick: **never build the monument whole**; build the cat's view of it (a stretch of wall,
one gate, a facade, a terrace), with distant silhouettes as flat shapes in fog, which also suits the iPad 7.

### 2.1 Great Wall ridge (China)
- **Cat does:** walks and leaps along a wall that climbs a misty ridge, climbs watchtower stairs, relights the beacon towers one by one. **Verb:** the **beacon relay** (light the lights; existing "Light the Lights" idea) and a high ridge walk with parapets (no looking straight down a drop).
- **Local lead:** *a wall-keeper's cat* with a plain, real name chosen with a native speaker, plus magpies and hares.
- **Jobs:** (1) relight three beacons before dusk (no timer; the sky just gets golden); (2) carry a message scroll along the wall to the next tower (carry, climb); (3) follow a magpie to a hidden garden courtyard (follow); (4) needs-two: one cat holds the tower door plate while the other climbs the stair (gate).
- **Arc hook:** the old beacon fires have gone cold and the night watch is far away; the cat lights the line and the whole ridge glows, one tower after another (the Snowville Lantern Night show, reused).
- **Distinct vs existing:** nearest the Gorge (ridges) and Rooftops (walking high); nothing has a long linear walk with a relay. Vs Great Outdoors: none.
- **Reuse / new:** Rooftops leaps, Gorge ridge terrain, Treehouse perches, Snowville light-in-turn show, jobs kinds (listen, carry, reach, follow). New: a long thin heightfield with repeating wall modules (instanced), tower stairs. Cheap triangles (repeating modules, fog).
- **Effort and risk:** M (about 11 days). Risk: height anxiety (keep parapets high, camera never looks straight down).
- **Scores:** Distinct 4, Effort M, Value 5.
- **Postcard fact:** the wall is many walls, built and rebuilt over centuries by different dynasties; beacon towers passed warnings by smoke and fire. (And the myth to correct: it cannot be seen from space with the naked eye.)

### 2.2 Andean terraces (Peru, Machu Picchu-inspired)
- **Cat does:** climbs stone terraces in the clouds, crosses a rope-and-plank bridge, herds a llama family. **Verb:** **terrace climbing** (existing climb and hop) and **gentle herding** (the lead kind; no new tech).
- **Local lead:** *a young llama* (animal lead) and a vizcacha (a real Andean rodent that looks like a rabbit with a long tail); condors overhead.
- **Jobs:** (1) lead the llamas down to the water terrace; (2) carry a bundle of maize (a real Andean crop) up the stairs; (3) find the sun-stone shadow at noon (search, a gentle watching puzzle) ; (4) needs-two: a stone door slides when two cats stand on two sun marks (calm).
- **Arc hook:** a lost baby llama is stuck on a high terrace; a cloud keeps hiding the way; the cat follows its bleating through mist.
- **Distinct vs existing:** nearest the Treehouse (levels) and Jungle (green, wet), but the stacked-terrace geometry and mountain mist are new. Vs Great Outdoors: Harvest Hollow has crops, but no altitude.
- **Reuse / new:** Treehouse perch rules, Gorge heights, Farm animals, Jungle mist and rain. New: llama rig (reuse the farm animal rig), terrace heightfield. Moderate triangles; fog hides the far side.
- **Effort and risk:** M (about 12 days). Risk: camera and drops again; terraces must have walls and low steps.
- **Scores:** Distinct 4, Effort M, Value 5 (llamas).
- **Postcard fact:** the Inca built stone terraces so crops could grow on steep mountainsides; the citadel stands at about 2,400 m.

### 2.3 Canal city (Venice-inspired, Italy): see the full treatment in section 8
**Update 2026-12-08:** the owner reacted warmly ("cat Venice would be super cool"), so Venice is now the **lead candidate to build first**; the earlier "Lagoon Lanes" canal-town idea in the first document is **merged into it** and should be read as the same world. Scores below are revised in section 8.
- **Cat does:** rides a ferry or poled boat between islands, crosses hump-backed bridges, watches glassmakers. **Verb:** **boat ride** (the Docks, raft and canoe code).
- **Local lead:** *a ferryman's cat* and pigeons and gulls.
- **Jobs:** (1) ferry a passenger to a landing; (2) deliver a bakery basket by boat and bridge; (3) light the evening lamps along the canal; (4) needs-two: one cat holds the bridge-lift plate while the other crosses (gate).
- **Arc hook:** the last ferry's bell is lost and the evening fog is coming.
- **Distinct vs existing:** nearest the Docks, Seaside and Market; **same idea as "Lagoon Lanes" in the first document** (so it counts once). Vs Great Outdoors: the canoe at Lantern Lake overlaps in verb.
- **Reuse / new:** Docks boats, Raft and canoe ride code, Market stalls. New: moving boats as walk surfaces (first in the game).
- **Effort and risk:** L (about 17 days). Risk: moving platforms; many houses.
- **Scores:** Distinct 3, Effort L, Value 4.
- **Postcard fact:** the city stands on many small islands, its buildings on wooden piles driven into the lagoon.
- **IP and heritage:** build a made-up canal town, not a piazza copy; check Italian rules on commercial images of heritage buildings.

### 2.4 Hill-path shrine village (Kyoto-inspired, Japan)
- **Cat does:** walks a long path under rows of red gates up a wooded hill, passes tea houses and bamboo, meets foxes. **Verb:** **the long climb** with small stops (an existing walk; a calm rhythm).
- **Local lead:** *a fox* (foxes are messenger figures in this tradition) and a tea-house cat.
- **Jobs:** (1) carry a tea tray to the top (carry, never rushing); (2) follow a fox along the gate path; (3) find the hidden bamboo grove (search); (4) needs-two: ring a bell with a rope that needs two to pull (calm).
- **Arc hook:** a young fox is shy of the dusk path; the cat walks it with her.
- **Distinct vs existing:** nearest the Greenhouse (koi, calm) and Woods; a path-through-gates and a lantern-and-bamboo look are new. Vs Great Outdoors: Firefly Fen has lanterns, so keep colour and light different.
- **Reuse / new:** Jungle mist, Fen lanterns, Woods trees. New: a gate module (instanced). Cheap triangles.
- **Effort and risk:** M (about 11 days). **Risk: highest cultural risk of the ten** (a working Shinto shrine path): see section 5.
- **Scores:** Distinct 4, Effort M, Value 4.
- **Postcard fact:** thousands of gates were given by people and businesses over the centuries, each with the donor's name.

### 2.5 Rock-carved city (Petra-inspired, Jordan)
- **Cat does:** walks a narrow canyon, hears echoes, finds carved facades and water channels, meets camels. **Verb:** **echo-call** (the existing `repeat` job kind), and the long canyon walk.
- **Local lead:** *a desert fox or a camel calf*, with a local guide cat.
- **Jobs:** (1) follow the water channel to the cistern (follow); (2) echo game: call back a tune to open a door (repeat); (3) carry a clay jar up the steps (carry, climb); (4) needs-two: stand on two stones to light a lamp wall (calm).
- **Arc hook:** the lamp to light the canyon has gone out; the cat follows the water that people once guided all the way here.
- **Distinct vs existing:** nearest the Gorge and Crystal; the rose-red carved facades, the narrow canyon and the echo verb are new. Vs Great Outdoors: none; Bonebrook Valley is the other "dig and discover" place but a different feel.
- **Reuse / new:** Gorge cliffs, Crystal glow and echo code, Moon sparse dust, repeat kind. New: facade modules (flat, carved by normal map or vertex colour, cheap).
- **Effort and risk:** M (about 11 days). Risk: low; a working archaeological park and a living Bedouin community: depict respectfully.
- **Scores:** Distinct 4, Effort M, Value 4.
- **Postcard fact:** the Nabataeans carved the city into sandstone and brought water by channels and cisterns.

### 2.6 Himalayan trail (Nepal)
- **Cat does:** crosses a rope bridge, rides or follows a yak, warms up at a tea house. **Verb:** **bridge crossing** (new tuning of existing leap and balance).
- **Local lead:** *a yak calf* and a snow leopard cub far off (kept far, never a threat).
- **Jobs:** (1) lead the yak across the bridge; (2) carry tea up the trail; (3) find the lost prayer-flag string (careful: see section 5); (4) needs-two: hold the yak steady (calm).
- **Distinct vs existing:** nearest Snowville and the Gorge; **overlaps both**; no new verb. Vs Great Outdoors: none.
- **Reuse / new:** Snowville flakes, Gorge bridges. New: yak rig.
- **Effort and risk:** M (12 days). Risk: sacred mountain meaning; cliff drops.
- **Scores:** Distinct 3, Effort M, Value 4.
- **Postcard fact:** the world's highest peaks stand here, and local guides called Sherpas are famed climbers (also an ethnic group: say it correctly).

### 2.7 Great plains migration (Serengeti, Tanzania)
- **Cat does:** stalks and follows across a plain, climbs a kopje (rock outcrop), watches a river crossing from a safe rock. **Verb:** **following a herd** (no new verb).
- **Local lead:** *a young serval* (a real wildcat of the region) and a mongoose.
- **Jobs:** (1) lead a lost calf to its herd; (2) climb the kopje for a photo; (3) follow a honeyguide bird (a real bird) to a hidden find; (4) needs-two: hold the river stones steady (gate).
- **Distinct vs existing:** nearest Moor and Farm; **the "Sunset Savanna" in the first document**; overlaps. Vs Great Outdoors: none.
- **Reuse / new:** Moor terrain, critters, Farm animals. New: herd groups (cost).
- **Effort and risk:** L (15 days); herds are triangle-heavy.
- **Scores:** Distinct 3, Effort L, Value 4.
- **Postcard fact:** over a million wildebeest travel in a yearly circle, following the rains.

### 2.8 Desert of the great tombs (Giza, Egypt)
- **Cat does:** walks the sand, meets camels, studies a sun-clock. **Verb:** **desert walk** (little new; overlaps the Dune Oasis idea).
- **Local lead:** *a sleek desert cat* (real: Egypt has the ancient link between cats and people; see section 5).
- **Jobs:** (1) follow a camel caravan; (2) carry a water jar; (3) find the shadow of noon; (4) needs-two: pull a rope together (push).
- **Distinct vs existing:** nearest the Moon dust and the unbuilt Dune Oasis. Vs Great Outdoors: none.
- **Effort and risk:** M (10 days). **Risk: high** (tombs, a funerary monument, the real cat-and-religion history).
- **Scores:** Distinct 3, Effort M, Value 4.
- **Postcard fact:** the Great Pyramid was built as a tomb about 4,500 years ago.

### 2.9 Paris-inspired rooftops and river (France)
- **Cat does:** walks rooftops and book stalls by a river, a bakery street, a carousel. **Verb:** the Rooftops' own leaps, and a **bookstall browse**.
- **Local lead:** *a bookseller's cat* and pigeons.
- **Jobs:** (1) deliver a baguette to the roof garden; (2) follow a pigeon through chimneys; (3) light the street lamps at dusk; (4) needs-two: carry a long loaf together (push).
- **Distinct vs existing:** **the Rooftops, Market and Fairground (a carousel) already cover most of this**; low. Vs Great Outdoors: none.
- **Effort and risk:** M (10 days). **IP risk:** the Eiffel Tower itself is old and free, but its night lighting display is claimed as a protected work in the EU (as I recall): never draw it sparkling; other modern landmarks have design rights.
- **Scores:** Distinct 2, Effort M, Value 3.
- **Postcard fact:** the tower was built for a world fair in 1889 and was only meant to stand for a few decades.

### 2.10 Fjord and northern lights (Norway)
- **Cat does:** rides a ferry along a fjord, visits a fishing village, watches the aurora. **Verb:** ferry ride.
- **Local lead:** *a village cat* and a reindeer (see the Sámi note in section 5).
- **Jobs:** (1) carry fish crates to the drying racks; (2) ferry ride; (3) light the harbour lamps; (4) needs-two: row a boat together.
- **Distinct vs existing:** **Snowville plus Aurora Ice Bay in the first document**; low. Vs Great Outdoors: the Fen has a night look.
- **Effort and risk:** M (11 days).
- **Scores:** Distinct 2, Effort M, Value 3.
- **Postcard fact:** the aurora is made when particles from the sun meet the air high above the poles.

### 2.11 Left out or held back (and why)
- **Taj Mahal (India):** a mausoleum (built in the 1600s as a tomb for an empress). Recommend **do not make it a walkable world.** If the owner wants India, use a market garden or a stepwell as the setting and mention the monument only as a distant postcard.
- **Chichen Itza (Mexico) and Rapa Nui's moai (Chile):** living cultural heritage with sacred meaning, and moai are ancestors for the Rapa Nui people. Recommend **leave out** unless the owner commissions advice from people of those cultures; if ever done, as places to admire, never to climb.
- **Amazon, Grand Canyon:** duplicate the Jungle and the Gorge.
- **Sydney Harbour:** the Opera House has trademark and image-use history (as I recall); skip it.

### 2.12 Outback Australia, "Wattle Creek" (added 2026-12-10, owner request; full design `docs/superpowers/specs/2026-12-10-australia-design.md`)
The pack had no Australia card (it only says "Sydney Harbour: skip it", 2.11). This is the bush, not the harbour, and no named landmark is drawn.
- **Cat does:** hops **along with a kangaroo mob** (a gait built on the jump, the mob matches her pace; nothing ridden, chased or scared), wades a billabong, rests in a blue-gum grove of sleeping koalas, hears a kookaburra's laugh at dawn, sees the Southern Cross at night. **Verb:** the **hop-along gait** and wading.
- **Local lead:** *Dusty*, a young red kangaroo (own invention, an English name, no Aboriginal language borrowed), plus koalas, a kookaburra and two station cows. Animals only.
- **Jobs:** (1) keep up with the mob (follow); (2) who laughs? (listen, reach); (3) paws in the shallows (wade, find). No new job kind.
- **Arc hook:** the creek is dry and far-off rain is coming: the cat hears the water first and hops with the mob ahead of it to the billabong ("The Creek Runs").
- **Distinct vs existing:** nearest the Moor, Appletree Farm and the Gorge; vs designed siblings, **Sunset Savanna and Dune Oasis overlap honestly** (dry, open, water at dusk). Differences: a gait not a ride, a mob that answers her, water that arrives, red earth and white gums.
- **Reuse / new:** the Moon's bound seam, `movers.js` follow, wade, farm cow rig. New: the mob's rubber-banded route, the repeating hop, a growing water disc.
- **Effort and risk:** M (about 26 builder-days, est.). Risk: **medium**: do not copy the famous sacred red rock (our own *Leaning Rock*, never climbed, no rock art), no First Nations art styles, no songs, characters or brands (a surf brand, a bush-kangaroo TV star, an airline's flying kangaroo).
- **Scores:** Distinct 3.5, Effort M, Value 4. **Verdict: build with changes**, gated on a hop-gait film.
- **Postcard fact (verify):** a dry creek bed can fill with water from rain that fell far away; a billabong is a pool a creek leaves behind.

## 3. Ranking

| Rank | Place (cat-scale area) | Distinct | Effort | Value | Priority | Notes |
|---|---|---|---|---|---|---|
| 1 | Great Wall ridge | 4 | M (11d) | 5 | High | New long walk and beacon relay; cheap triangles |
| 2 | Andean terraces | 4 | M (12d) | 5 | High | Llamas; low new tech |
| 3 | Rock-carved city (Petra-inspired) | 4 | M (11d) | 4 | High | Echo verb; low cultural risk |
| 4 | Hill-path shrine village (Kyoto-inspired) | 4 | M (11d) | 4 | Medium (risk) | Beautiful but the most sensitive |
| 5 -> **1 (owner's pick)** | Canal city (Venice-inspired): see section 8 | 4 | M-L (12 to 17d, sliced) | 5 | **High, build first** | Owner reaction; merges "Lagoon Lanes"; heavy reuse |
| 6 | Himalayan trail | 3 | M (12d) | 4 | Medium-low | Overlaps Snowville and the Gorge |
| 7 | Serengeti plains | 3 | L (15d) | 4 | Medium-low | Same as "Sunset Savanna"; herd cost |
| 8 | Giza desert | 3 | M (10d) | 4 | Low (risk) | Tombs and religion; recommend only with advice |
| 9 | Paris-inspired rooftops | 2 | M (10d) | 3 | Low | Rooftops and Market already cover it; IP |
| 10 | Fjord and aurora (Norway) | 2 | M (11d) | 3 | Low | Overlaps Snowville |

## 4. Recommended pack: "Around the World"

**Four postcards: Great Wall ridge (Asia), Andean terraces (South America), Rock-carved city (Middle East), Canal city (Europe).**
Why these four: four continents, four different verbs (ridge walk and beacon relay, terrace climb and herd, canyon echo, boat ride),
four different moods (misty and long, airy and green, warm and hushed, watery and busy), and the three highest-value, lowest-risk
places first. The Kyoto-inspired village is the first **alternate** (swap for the canal city if the owner wants lower effort; add it
only after cultural review).

**The travel frame: "The Postcard Voyage."** A travelling post cat, **Juniper**, flies a patched hot-air balloon from place to place and
brings the cat along; each place she lands is a **postcard stop**. Each finished place stamps a **page of the Postcard Album** (the
game already gives each place's story a postcard and album page: place jobs end with "a postcard for the place's album") with a stamp
and one **true fact** (see section 6). The balloon is also the way in: a balloon marker on the world map, not a gate in the town. It
parallels the Great Outdoors pack's camp patches; the album is the pack's one-line description a parent can repeat: "a little
passport of the world's famous places, with a true fact for each".

**Per-place story shape (4 stages a day, shorter than the Great Outdoors' 5 because the stop is a visit):** arrive and meet the local
lead; do the place's signature job; a small problem the cat helps with; a send-off with the stamp. Needs-two lives in the jobs, as in
the Great Outdoors (stories run alone only).

**Effort:** the four worlds about 51 builder-days (11 + 12 + 11 + 17), stories and jobs about 40 more, the balloon, map marker and album
about 6. **Save:** one story record per place (four, flagged for the owner as in the Great Outdoors document) and the album **derived**
from the records (no extra field).

### How it complements or competes with the Great Outdoors pack

- **Complement:** Great Outdoors is *nature and seasons, cosy, social, a camping trip*. Around the World is *culture and landmarks, adventure and
  curiosity, a postcard journey*. They share the same tech (jobs, stories, needs-two, lights, boats), and the same storefront shelf structure.
  Two mechanics link them: the Lake's canoe is the canal city's boat; the Fen's lantern show is the Wall's beacon relay.
- **Compete:** both ask the owner for the same builder weeks, and both would be pitched to the same parent once; two packs in one season could
  feel like too many. **Recommend building them one after the other and selling the second only after the first is proven.**
- **Which first: the Great Outdoors.** (1) It is cheaper and safer per world (Harvest Hollow is the cheapest build on the list) and has no
  cultural-review or image-rights lead time. (2) Its Lake hub builds the canoe and paddle code the canal city then reuses. (3) A cosy,
  nature, social pack fits two the players who play together. (4) Around the World needs outside review (native speakers or cultural
  advisers, a lawyer on image rights) which takes calendar time, so **start that review now in parallel** so it is not the bottleneck. A
  one-place **Great Wall prototype** could be the first Around the World slice (its triangle cost is the lowest) while the Great Outdoors builds.

## 5. How to do this respectfully (owner decisions to flag: none of this is decided)

1. **No caricature.** No accents or pidgin in the words, no costume-party clothes, no "mystic" or "exotic" framing, no jokes at a culture's expense. Characters are people and animals with ordinary, specific lives. Names for local leads come from the real language, chosen **with a native speaker**, and not a stereotype.
2. **Real, local, specific.** Real foods (for example maize and potatoes in the Andes, bread and rice, tea in Jordan and Japan), real crafts (glass, textiles, pottery), real animals of the region (llama, vizcacha, condor, fox, camel, yak), real plants. Each from a reliable source.
3. **Sacred and burial sites are places to admire, not playgrounds.** No climbing on a monument, temple top, tomb or moai; no jumping on altars; no game mechanic that treats the sacred place as a toy; no horror or "curse" stories; no music or prayer used as a game sound. The Taj Mahal, Chichen Itza, the Giza tombs and the moai are the most sensitive. The Kyoto-inspired path and the Himalayan prayer flags are living religious practice: depict them quietly and accurately, or skip them. The game's cat jumps and climbs, so each place must have **its own cat-scale ground** (a ridge wall, a terrace, a canyon floor) and not the monument.
4. **"Inspired by", not "replica".** A made-up place with its own name ("The Long Ridge", "The Cloud Terraces") that shows the real place's name only on the postcard fact. No official logos or flags used as decoration.
5. **Accurate, gentle facts.** One fact per place, with a source, written for a young reader; no myths repeated as truth (the Great Wall is not visible from space); say who built a place, in the right terms (the Inca, the Nabataeans, the Sherpa people). Have a person from the culture or a subject expert read it.
6. **Language.** Where a local word appears (a place or a thing), spell it correctly with accents, and say it right in any audio.
7. **Image rights and IP (check with a lawyer):** landmark names are generally fine and old monuments are in the public domain. Flags to check: the **Eiffel Tower's night lighting** is claimed as a protected work in the EU (as I recall), so do not draw it sparkling; several countries (Italy, for one) regulate **commercial use of images of heritage buildings** (verify); the **Sydney Opera House** and some modern buildings have design or trademark claims; **UNESCO's emblem** and some site logos are restricted; avoid logo-like depictions of any national or shrine symbol.
8. **People of the region.** The game draws people (the `src/people/` figures). Any person shown (a guide, a baker) must avoid costume stereotypes; consider using only animals as the cast, like the Fen and Lake, which also avoids the question.
9. **Owner decisions:** whether to include the Kyoto-inspired and Giza places at all; who reviews (a cultural adviser budget); whether sacred-site depictions are acceptable; the lawyer's read on image rights; how a store listing describes the places.

## 6. Learning value: the Postcard Album

- **The page:** on the first finish of each place, the album gains a **postcard** (the game's picture of that place), a **stamp**, and **one true fact** and one **"look for this"** note that points to something in the place, in the child's own word set. A parent can read it with a child. Example (to verify before use): "The Great Wall is many walls, built over hundreds of years. Look for the beacon towers: they sent signals by smoke and fire." No quiz, no score, nothing to tick off.
- **Place facts, one line each (verify all):** the Great Wall (many walls over centuries; beacon signals); the Andean terraces (the Inca made flat fields on steep slopes; the citadel is high up); the rock-carved city (the Nabataeans carved sandstone and moved water through channels); the canal city (built on small islands on wooden piles); a Kyoto-style path (gates given by many donors, each with a name); the Himalaya (the world's highest peaks; the Sherpa people are expert guides); the Serengeti (a yearly migration of over a million wildebeest following the rain); Paris (a tower built for a world's fair in 1889); the fjord (the aurora comes from particles from the sun).
- **Why parents like it:** it is the "learning without a test" pattern: a map to talk about, a fact to share at dinner, and a reason to look something up. It also makes the pack's one-line description honest ("a postcard album of the world").
- **Journal tie:** the album page reuses the story journal page (`src/placestory/journalpage.js`) and the place album that jobs already feed, so no new menu is needed.

## 7. Open decisions and next steps

1. Owner: pick the pack order (recommendation: Great Outdoors first, Around the World second) and whether to include the Kyoto-inspired and Giza places.
2. Start the cultural-review and image-rights check **now**, in parallel (the long-lead item).
3. Prototype the Great Wall ridge as the cheapest measure of triangle cost on the iPad 7 (repeating wall modules in fog).
4. Decide whether the cast is animals-only (recommended) or includes people.
5. Same real-money, children's-app flags as the first document (section 5.3): store parental gate, COPPA, the privacy promises, where ownership is stored, and a save change (four story records).

## 8. Venice-inspired world in depth: "Canal Cat" (working title; the place is made up, named "The Lantern Canals" or similar)

Why it moves up: it is the most **cat-shaped** of the ten (boats to leap between, ledges, rooftops and chimneys, a city that really has
had cats on its boats and in its courtyards, as far as I recall; verify the history before writing it), it shares more code with what the
game already has than any other landmark, and the owner is excited by it. The earlier distinctness score of 3 is revised to **4**: no current
world is a *built* place whose streets are water, and none has **moving boats as ground**, a **tide-level moment** or a **glassmaking** craft.

### 8.1 What a cat does there (the verbs)

- **Boat-hop:** leap between moored boats, onto window ledges and across bridges' low parapets (the Rooftops' leap rules; a miss is a soft splash and a swim back: swimming already exists, and the game already lets a cat shake off and climb out).
- **Ride:** the cat sits on the **stern of a gondola** (a poled boat: a ride the cat boards, steers lightly by choosing a canal at each junction, and steps off), and a **vaporetto**-style water bus that stops at fixed landings (Docks and Raft ride code; the Fairground's boarding pattern).
- **Rooftops and chimneys:** a stretch of tiled roofs with rooftop wooden terraces (Venice has these, called *altane*) and chimney pots with flared tops: use the Rooftops' take-off glow and chains of moves, kept low and with parapets.
- **Square and pigeons:** a big paved square with a tall bell tower, an arcade and a basilica facade seen **from the ground**: nothing to climb. Pigeons here are friends: **cats do not hunt them** (the game's anti-goal about harming animals; the `hunt` job kind is not used here); the pigeons lead, follow, steal a biscuit.
- **Craft:** watch a glassmaker on the island of Murano and carry a **finished cooled glass bead or ornament**; the furnace is a warm glow behind a rail, never a danger (no burning, no fail).
- **Tide moment:** **acqua alta** (high water): on some autumn and winter days the lowest streets and the square fill ankle-deep; wooden walkway boards go down; boots appear. Here it is a **light weather moment**, a few minutes, calm and a little funny (the pigeons stand on the boards; a cat may paddle or take the boards). The real city has barriers now that protect it on the worst days (verify before stating).

### 8.2 Lead and cast

- **Lead local cat: Baffo** (a plain Italian word for "whisker" or "moustache"; check with an Italian or Venetian speaker before use), an old grey-and-white canal cat who sits on the same gondola stern each evening and keeps the **harbour bell**. Venetian dialect and names should be checked with a native speaker, not guessed.
- **Helpers:** a baker's cat (Burano-style biscuits), a young glassmaker's kitten at Murano, pigeons, a gull, a family of ducks on the canal. A **gondolier** can be shown as a quiet figure in ordinary work clothes (no costume cliche, no striped-shirt joke), or kept off screen (the boat poles itself; the recommended animals-only cast).
- **The winged lion:** the city's old emblem (a winged lion, tied to Saint Mark, the city's patron). Show it as a **statue and carved relief** to admire (on a column and in plaques), never to climb, and never as a logo (several companies use it; see 8.7). The cat can **sit under it** for a photo.

### 8.3 Story: "The Bell Before Carnival" (5 stages, one a day)

Baffo's old bell, which rings the evening landing, has gone quiet the night before the city's Carnival parade, and the whole canal waits.

| Stage | Name | What happens | Beat |
|---|---|---|---|
| 1 | The Quiet Landing | The cat arrives on the water bus. Baffo sits by an empty bell hook; the boats wait with their lamps dark. The cat hops across three boats to a fish-market crate and brings back a first clue (a bell cord). | Curious, the city waiting |
| 2 | Pigeon Roof | Pigeons carried the bell's cord up to a rooftop terrace. The cat follows a pigeon over tiles and chimney pots, never hunting, and finds the bell ringer's small clapper tucked in a flower box. | Playful chase of a friend |
| 3 | The Glass Bell | The bell itself is cracked. At Murano a young glassmaker blows a **new glass bell** (the cat watches from the safe rail, fetches the cooled glass in a straw-lined basket, carries it back by boat). | Making and carrying |
| 4 | High Water | That night the tide rises; the boards go down, the square shines like a mirror. The cat helps neighbours: carries the new bell along the boards, steadies a plank, rescues a drifting mask. | Gentle peril, kindness |
| 5 | The Carnival Boats | At dusk the boats form a procession with lamps and paper masks. Baffo hangs the glass bell; it rings (the first sound the whole place has been waiting for). The cat rides the lead boat's stern as the lamps light down the canal. | Joy, shared ending |

Keepsakes: a **Glass Bell** (a den item that chimes softly), Baffo's **bell-ribbon** (a collar), and the album **postcard** with its fact. After the story the Canal's jobs continue (8.4); the story is **told alone** (stories never run in a room), the jobs can be done together.

### 8.4 Jobs (5; one offered a walk; story first)

| # | Job (kid words) | Steps (existing kinds) | Verbs | Needs two | Reward / replay |
|---|---|---|---|---|---|
| C1 | **"Parcel by boat"** | carry a parcel from a bakery to a window two canals away: hop across moored boats (some bob), take the bridge, reach the ledge | carry, leap (boat-hop **[NEW surface]**), swim if a miss | **gate**: one cat holds a loose boat plank at one end while the other crosses | a different parcel and route each day; first-time bonus; a ledge find |
| C2 | **"The lost lamp"** | listen to a splash; follow a duck family to a drifting lamp; carry it to the landing and hang it | follow, carry | none | a different lamp spot by day |
| C3 | **"Pigeon follow"** | follow the pigeons across the square to a hidden courtyard (they never get hurt, they simply fly up a few steps ahead); sit and watch them gather | follow, sit | none | a different courtyard by day; a photo for the album |
| C4 | **"Glass bead run"** | wait at the workshop rail until a bead is cool (watch the glow turn to colour), carry it to a market stall (Market's stalls) | carry, sit | **push**: two cats carry a big glass bowl by leaning on a cart | a different colour each day; pairs with the glass keepsake |
| C5 | **"Light the lamps"** | at dusk light five lamps along the canal by hopping boats and ledges (Light the lights) | carry, leap | **calm**: both cats on two stones steady a swaying lamp-boat | the canal glows, a seasonal set at Carnival |

Stat tags: C1 Agility; C2 Heart; C3 Senses; C4 Heart/Agility; C5 Courage. **Found outfits:** a set of **Carnival masks** hidden on walks, hand-placed like the other found outfits (brand-new, find-only, as the found-outfits design): a plain white oval, a feathered half-mask, a gold sun and moon, a long-nosed bird mask (the plague-doctor bird mask exists in history but is **associated with disease**: recommend leaving it out for children), a jester cap, a silk ribbon and cloak. Masks are cat-sized craft pieces, made of paper and paint in the real tradition; avoid mocking or generic "fancy dress".

### 8.5 What is new compared with our current worlds (and the merged idea)

| Compared to | Venice shares | Venice adds |
|---|---|---|
| **Docks** | boats, water edge, swimming, crates | boats as ground, a rider's seat on a stern, a whole district of water streets |
| **Rooftops** | take-off glow, leaps, chimneys, chains of moves | tile terraces and rooftop wooden decks as a *view of a canal*, kept lower and with parapets |
| **Market Square** | stalls, missions, baker, lanterns | stalls on a quay, a glass workshop, Carnival masks as the find set |
| **Seaside and Lighthouse** | shore water, evening light, a bell | a **tide moment** (the water plane rises and falls), a bell as the story's heart |
| **Lagoon Lanes (my earlier idea)** | the same: a town on water | **merged here**; keep one world |
| **Great Outdoors Lake** | the canoe ride code | a *city*, not a camp: stone, tile and bridges, not tents and reeds |

### 8.6 Reuse, new tech and effort

- **Reuse:** the Rooftops (`roofs.js`, `roofsplan.js`) leap rules, window atlas and chimneys; the Docks boats and swimming; Market stalls and missions; the Raft and canoe ride boarding and path-following; the Fairground rides' boarding; Light the Lights; found outfits; the people figures (or none); photo mode; the place-story host and the jobs system.
- **New:** (1) **moving boats as walk surfaces** (the first moving ground in the game: start with boats that bob in place and a gondola ride on a fixed rail, and only later boats that drift); (2) a **water level change** for high water (the water plane's height and a set of boards that appear: a small, one-place effect); (3) bridge and stair modules; (4) a glass-workshop prop set; (5) a tower and arcade as flat or lightly modelled backdrops.
- **Triangle plan (the iPad 7 is graphics-bound):** repeat a few house, arch, bridge and boat modules (merged by material); put the far skyline and the basilica façade on flat cards in fog; keep canals water as quads with one shader; cap casters; one PointLight at most (a lamp). The Docks row is 90,000 triangles and the Market row is lower; a Venice row near the Docks' size is plausible but **must be measured** on a one-street slice early.
- **Effort (estimate, sliced so it can ship in steps):** V1 world with static moored boats, bridges and the square (about 10 days); V2 gondola and water-bus ride (3); V3 high-water moment and boards (3); V4 the 5-stage story (6); V5 five jobs (9); V6 Carnival mask finds and keepsakes (3). Total about **34 builder-days**, or about **12 days to a first playable world** (V1+V2) to check feel and budget before spending the rest. Merged with the old Lagoon Lanes (17 days), the total is smaller because the story, jobs and finds are shared.
- **Save:** a new story record `canal` (flag, like the Great Outdoors records); found masks use the existing found-outfit save keys (check if new ids need a sanitizer change: flag).

### 8.7 First-visit guidance, respect and IP

- **How the world leads her:** she arrives on the water bus; the 3-second glimpse drifts along the canal and ends on Baffo and the empty bell hook; the boats' lamps are dark and a faint bell-less *clunk* sounds from the hook; the landing lamps light in turn as the first step ends (the world points to the next). Help ladder as the guidance standard: ears, a trot, a trail on request.
- **What the younger child gets:** boat-hopping, rooftop chases, the splash-and-climb-out comedy, a glass bell that rings. **The older child gets:** a beautiful city to explore, the Carnival mask finds, a gentle story about a tradition kept, and a postcard album page.
- **Respect:** real Venetian foods and crafts only (small bar snacks called *cicchetti*, fried carnival dough, Burano-style biscuits, Murano glass, papier-mache masks, wooden boat carving); no cliches (no gondolier stereotype songs, no mafia or "carnival of fools" jokes); Carnival masks are a craft, handled with care; the basilica and churches are places of worship (admired, never climbed or used as a playground); the plague-doctor mask left out for children; the winged lion shown as a civic emblem, not a logo. Have an Italian or Venetian reader check words and facts.
- **IP and heritage (owner and lawyer):** Italy regulates **commercial use of images of cultural-heritage buildings** (recollection: verify the current rules); do not reproduce the basilica or the Doge's palace façade closely, use inspired shapes; avoid logo-like use of the winged lion (several companies and festivals use it); check any use of the city's official name or logo; Murano glass has its own trade protections (a "Murano" origin label is protected, recollection): call the place a glassmaking island without selling "Murano" items as products.
- **Postcard fact (verify):** the city is built on many small islands, its buildings standing on wooden piles driven into the lagoon, and its streets are canals; Murano's glassmakers have worked there for centuries. **Parent hook:** a true, readable fact, and a Carnival craft they can try (a paper mask).

### 8.8 Recommendation on order

Venice can be built **first, as a single flagship world, without waiting for a full pack**: it has the strongest reuse, the owner's interest, and a clear first slice that proves the one new piece of tech (moving boats). I would run it **in parallel** with the Great Outdoors, not instead of it: the Great Outdoors needs a **different builder** (and also reuses the canoe code the Lake builds, which the canal's gondola ride then shares). Start the heritage-image check and the cultural reading now so they do not block the world. If only one lane is free, **build Venice's V1 and V2 first** (a playable world and a ride in about 12 days), then decide with the family's reaction whether to continue with the story and jobs or switch to Harvest Hollow.
