# An "Around the World" pack: famous places as cat-scale worlds (design research)

Status: research and design proposal, 2026-12-08. Docs only: nothing built or watched in play. Companions:
`docs/research/2026-12-08-world-pack-ideas.md` (the ten worlds and the Great Outdoors pack) and
`docs/research/2026-12-08-great-outdoors-stories-jobs.md` (its stories and jobs). Players: aged 9 and 11. Builder-day figures are
estimates. **Facts about real places are from my general knowledge and must be checked against a reliable source before they go on any
postcard; legal remarks (image rights, trademarks, heritage rules) are recollection, not advice: a lawyer decides.**

## 1. The idea in one paragraph

Each world is **inspired by** a famous place, never a copy: a cat-scale walkable place (about 70 to 90 m across, like the others) that
captures the feeling of the real one (a wall along a ridge, terraces in the clouds, a town of water) and teaches one true thing
about it on a **postcard**. We borrow shapes, light, plants, animals and crafts, not logos, signs or exact buildings. The game's
anti-goals hold (nothing scary, no fail screens, no clan words in the everyday set, no toast from a story, nothing a child must tick
off), and so do its budgets (lazy chunk of 110 kB gz or less per place; a triangle row per place; the iPad 7 is graphics-bound).

## 2. Ten candidates

Scores as before: **Distinct** 1-5 (vs the 22 current worlds and the Great Outdoors pack: Harvest Hollow, Firefly Fen, Lantern Lake,
Bonebrook Valley), **Effort** S (up to 8 builder-days), M (9 to 15), L (more), **Value** 1-5 (for players aged 9 and 11, and broader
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

### 2.3 Canal city (Venice-inspired, Italy)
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

## 3. Ranking

| Rank | Place (cat-scale area) | Distinct | Effort | Value | Priority | Notes |
|---|---|---|---|---|---|---|
| 1 | Great Wall ridge | 4 | M (11d) | 5 | High | New long walk and beacon relay; cheap triangles |
| 2 | Andean terraces | 4 | M (12d) | 5 | High | Llamas; low new tech |
| 3 | Rock-carved city (Petra-inspired) | 4 | M (11d) | 4 | High | Echo verb; low cultural risk |
| 4 | Hill-path shrine village (Kyoto-inspired) | 4 | M (11d) | 4 | Medium (risk) | Beautiful but the most sensitive |
| 5 | Canal city (Venice-inspired) | 3 | L (17d) | 4 | Medium | Moving boats; duplicates "Lagoon Lanes" |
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
  nature, social pack fits two players aged 9 and 11 who play together. (4) Around the World needs outside review (native speakers or cultural
  advisers, a lawyer on image rights) which takes calendar time, so **start that review now in parallel** so it is not the bottleneck. A
  one-place **Great Wall prototype** could be the first Around the World slice (its triangle cost is the lowest) while the Great Outdoors builds.

## 5. How to do this respectfully (owner decisions to flag: none of this is decided)

1. **No caricature.** No accents or pidgin in the words, no costume-party clothes, no "mystic" or "exotic" framing, no jokes at a culture's expense. Characters are people and animals with ordinary, specific lives. Names for local leads come from the real language, chosen **with a native speaker**, and not a stereotype.
2. **Real, local, specific.** Real foods (for example maize and potatoes in the Andes, bread and rice, tea in Jordan and Japan), real crafts (glass, textiles, pottery), real animals of the region (llama, vizcacha, condor, fox, camel, yak), real plants. Each from a reliable source.
3. **Sacred and burial sites are places to admire, not playgrounds.** No climbing on a monument, temple top, tomb or moai; no jumping on altars; no game mechanic that treats the sacred place as a toy; no horror or "curse" stories; no music or prayer used as a game sound. The Taj Mahal, Chichen Itza, the Giza tombs and the moai are the most sensitive. The Kyoto-inspired path and the Himalayan prayer flags are living religious practice: depict them quietly and accurately, or skip them. The game's cat jumps and climbs, so each place must have **its own cat-scale ground** (a ridge wall, a terrace, a canyon floor) and not the monument.
4. **"Inspired by", not "replica".** A made-up place with its own name ("The Long Ridge", "The Cloud Terraces") that shows the real place's name only on the postcard fact. No official logos or flags used as decoration.
5. **Accurate, gentle facts.** One fact per place, with a source, written for age 9; no myths repeated as truth (the Great Wall is not visible from space); say who built a place, in the right terms (the Inca, the Nabataeans, the Sherpa people). Have a person from the culture or a subject expert read it.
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
