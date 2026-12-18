# How games use 3D overworld maps: research for the world map (2026-12-07)

**Status 2026-12-18:** of the 14 ideas in section 4, 4 are built (3, 4, 5, 13), 6 partly (1, 6, 7, 9, 10, 11), 3 not built (2, 8, 14) and 1 not planned (12).
The empty seams are `src/worldwalk/life/memory.js` and `invite.js`. Rows, proof and next steps: `docs/reviews/2026-12-18-overworld-research.md`.

Research only. No code changed. Method: web search and page fetches (December 2026), the earlier note
`docs/research/walkable-world-map-2026-12.md`, our Board notes (`docs/board/`) and today's map code (`src/worldwalk/`).
Marks as in the earlier note: **[read]** a page I fetched or a search summary (link given), **[knowledge]** my own
recollection, not checked today, **[guess]** my inference. Sources are paraphrased; quotes are rare and short.

**Our rule holds throughout:** we take patterns and mechanics only. No other game's characters, art, names, levels or look.
Every idea in section 4 is described in Whisker Walk's own terms (cats, places, jobs, stories, clans, the den).

## Summary

1. **"Bloogs" is Save the Bloogs on Board** (Webcore Games, 2025), as the owner confirmed. It is a puzzle game (5 worlds, 100
   levels, 3 stars a level, physical pieces). **No public source describes its world or level select.** A phone photo of
   that screen from the family's Board would settle it in a minute. What Board teaches us is clear, though: a map on the
   table has no "front", several children lean over it at once, and every action must be readable from any side.
2. The best overworld maps are **small games, not menus**. Across Mario, Kirby, Astro Bot, Spyro and Animal Crossing the
   same few moves repeat: the map **changes as you progress** (things move in, lights come on, gates crumble), it
   **hides small secrets** off the obvious path, it **leads with landmarks and life** rather than arrows, and it keeps
   travel **short or skippable**.
3. Progress is **shown in the world** (a lighthouse cleaned, a town that grows, a hub that fills with the friends you
   rescued), with a quiet checklist one tap away for the completionist (Wonder's green tick, Rayman's plaques).
4. The **cautionary tale** is Mario Kart World's free roam: a big connected world that reviewers found lifeless, with thin
   rewards and no way to track collectibles. Size without things to do makes a map worse, not better.
5. **For two children on one Board or one iPad**, the strongest ideas are: the map remembers what you did; living "come
   here" cues instead of arrows; a short gate-opening moment; a zoom that shows regions far out and miniatures close in;
   and both cats on the map together.

**Top 5 ideas** (section 4 has all 14, with looks and costs):
1. **The map remembers** (both looks, M): each place's miniature or token gains visible marks of what was done there.
2. **Living invitations, not arrows** (both, S to M): something alive at each place with something new or unfinished.
3. **The gate opens in front of you** (both, S): the first map visit after an unlock plays a short, skippable reveal.
4. **Zoom that changes what you see** (both, M): far out = regions with counts; close in = miniatures and the cat.
5. **A table map for the Board** (board-game look first, M): no front, a token per child, labels that face each child.

---

## 1. What "Bloogs" is, and what Board tells us

**Conclusion: Save the Bloogs, a Board console game.** The owner confirmed this (2026-12-07), and it matches every lead: a
search for "Bloogs" returns it almost exclusively; our own Board notes already use it as the family's reference game
(`docs/board/2026-12-05-board-native-plan.md`); the other near-names (Bloons, a jam game called Bloobs) are unrelated.

What the public sources say **[read]**:
- A Lemmings-style rescue puzzle: little creatures march on their own, and players place physical pieces (2 cannons, 2
  stairs, 2 blocks, a shapeshifter ring) to get them across. Ages 6 and up. [Board FAQ](https://board.gorgias.help/en-US/save-the-bloogs-faqs-4192672)
- **Five worlds** (Forest, Frost, Gemstone, Lava, Wind), **100 levels**; one listing says four worlds.
  [board.fun product page](https://board.fun/products/bloogs), [nextquest](https://nextquest.dev/games/save-the-bloogs), [everygame.gg](https://everygame.gg/game/save-the-bloogs)
- Up to **3 stars per level**: save the minimum, save more, then also collect the crystals. Each level's objective is shown
  on its start screen. No separate tutorial: the game teaches as you play. [Board FAQ](https://board.gorgias.help/en-US/save-the-bloogs-faqs-4192672)
- **Modes:** a campaign (solo or with friends) and a competitive mode for up to six; some levels are built for co-op, where
  one child holds pieces in place while another confirms. [Board instructions](https://board.gorgias.help/en-US/save-the-bloogs-instructions-4192672)
- A follow-up, **Bloogs Blitz**, is listed as 70+ treasure-rescue levels, team up or compete. [Board games library](https://board.fun/pages/games)

**The map itself: not documented.** None of the store page, FAQ, instructions, listings or four reviews I could reach
(The Shortcut, Studio Wallflowr, Co-Optimus (blocked), AltWire (gone)) describe how a world or level is chosen.
[The Shortcut](https://www.theshortcut.com/p/board-feels-like-the-future-of-family-game-night-and-fixes-gamings-biggest-problem),
[Studio Wallflowr](https://studiowallflowr.com/2026/08/12/youve-never-seen-anything-like-the-board-but-you-absolutely-should/).
I did not guess at it. **Ask the owner:** a photo of the Bloogs world screen and one level-select screen, and what the
children do there (tap a world? slide a piece onto it? does anything move?).

What a world screen in a five-world, 3-star game usually shows **[guess, not about Bloogs specifically]**: worlds as big
themed islands or tiles, a star total per world, the next level highlighted, and later worlds locked until enough stars.
That is the same "stars open the next region" loop as Mario 3D World's green-star gates (section 2).

**Other Board games with a map in them** (none of their maps is documented either) **[read]**: Thrasos (a Risk-like
conquest of city-states), Spycraft (a mystery that moves from city to city), Strata (claiming territory), Signal & Switch (a
city-wide traffic puzzle). [Board games library](https://board.fun/pages/games). One review notes Thrasos turns the screen
to face whoever's turn it is. [Studio Wallflowr](https://studiowallflowr.com/2026/08/12/youve-never-seen-anything-like-the-board-but-you-absolutely-should/)

**Board's own design rules that bind any map we put on it** **[read]** ([great games for Board](https://docs.dev.board.fun/great-games-for-board); the rest via `docs/board/2026-12-06-full-screen-touch-ideas.md`):
- Players sit **on all sides**: design the interface for the table, not for one seat.
- No outside instructions needed; mixed ages and skill levels; broadly readable visuals.
- 2 or more players around one Board is the default case.
- Keep lean-in stretches short (Board suggests under about 8 to 10 minutes) so play stays social.
- Use a finger tap where a tap is better than a piece; confirm every placement with sound and light; hold about 200 ms to
  confirm; loose thresholds; never require two hands at once from a child.
- Fingers carry no identity: "whose tap" must come from where it lands or from a piece. The family owns the Board Arcade
  set (8 pieces, 4 colours), so a piece per child is possible without buying anything.

---

## 2. Game by game

Each entry covers only what is known. Headings: **Progress** (what is done, new, unfinished), **Curiosity**, **Leading**
(next thing without arrows), **Travel**, **Places** (icons, miniatures, portals), **Camera**, **Life**, **Many places**,
**Together**, **Young players**.

### Super Mario Bros. Wonder (2023) — the owner's reference
- **Shape [read]:** a central island hub joined to six themed worlds; each level is a 3D model on a continuous map. Some
  stretches are fixed paths, others are open areas where you walk freely and pick courses in any order.
  [Mario Wiki](https://www.mariowiki.com/Super_Mario_Bros._Wonder), [TechRadar](https://techradar.com/gaming/nintendo-switch/super-mario-bros-wonder-review-sheer-joy-in-video-game-form)
  The developers say the 3D map was built for exploring and that players are free to choose any course.
  [Nintendo, Ask the Developer](https://www.nintendo.com/sg/interview/aqmx/04.html)
- **Progress [read]:** locks are things in the world: plants that block courses until you have enough seeds, cloud plants
  around the final castle that vanish one per big seed, rocks and missing bridges that a helper clears for coins. A full
  course gets a faint green tick in the course list; a world's counter turns green when all its seeds are found. The tips
  page tells players a course without a tick probably hides a secret path.
  [Mario Wiki](https://www.mariowiki.com/Super_Mario_Bros._Wonder), [Nintendo tips](https://nintendo.com/us/whatsnew/super-mario-bros-wonder-heres-a-few-tips-for-secret-seekers)
- **Curiosity [read]:** a hidden character to find on most world maps, helper houses with small tasks, shops on the map,
  secret exits that open new paths; Nintendo's tips tell players to look behind things and around corners.
- **Travel [knowledge]:** walk with the stick; stand on a course and press a button.
- **Life and together [read]:** with online play on, faint shadows of other players wander the same map; they can greet or
  help but cannot interfere. Friends can see which course the group is on and enter together.
  [Nintendo, online play](https://nintendo.com/us/whatsnew/share-the-wonder-with-online-play), [Ask the Developer](https://www.nintendo.com/sg/interview/aqmx/04.html)
- **Young players [read]:** two characters take no damage; in local co-op a parent can carry a child.
- **Lesson:** the map is a playground with small reasons to wander, and other players are present but harmless.

### Super Mario 3D World + Bowser's Fury (2013/2021)
- **3D World progress [read]:** some map courses need a number of green stars before they open; bonus tents and pipes on
  the map hide stamps. [Mario Wiki, Green Star](https://www.mariowiki.com/Green_Star), [GamesRadar guide](https://www.gamesradar.com/super-mario-3d-world-green-star-and-stamp-locations-guide/14)
- **Bowser's Fury [read]:** no map screen at all. One open lake of islands; each region has lighthouses smeared with goo,
  and every collected shine cleans one. Clean lighthouses reveal new land and more islands open over time.
  [Mario Wiki, Lighthouse](https://mariowiki.com/Lighthouse_(Bowser%27s_Fury)), [VGC](https://videogameschronicle.com/review/super-mario-3d-world-bowsers-fury), [GameSkinny](https://www.gameskinny.com/424uq/super-mario-3d-world-bowsers-fury-review-the-best-of-both-worlds)
- **Lesson:** a landmark per region that visibly changes when you finish things there is progress, map and goal in one.
  (It is also the closest big game to our theme: a cat-themed island world.)

### Super Mario Odyssey (2017) and the Galaxy hubs (2007/2010)
- **Odyssey [read]:** you travel between kingdoms on a ship with a globe; you choose the next kingdom on it, and a coloured
  light is added under the globe for each kingdom you finish supplying. In-kingdom maps are styled like travel brochures
  and allow fast travel. [Mario Wiki, The Odyssey](https://www.mariowiki.com/The_Odyssey), [Nintendo guide](https://www.nintendo.com/my/switch/aaac/sp/guide/index.html), [Yahoo review](https://www.yahoo.com/news/apos-super-mario-odyssey-apos-130000466.html)
- **Galaxy [read]:** an observatory hub with six rooms; each room shows up to five destinations; rooms open as you collect
  stars. [Mario Wiki, Comet Observatory](https://mariowiki.com/Comet_Observatory)
- **Lesson:** the "globe" and the "brochure" are diegetic: the map is an object in the world, and it records your trips.

### Mario Kart World free roam (2025) — the cautionary tale
- **[read]** All tracks are joined into one open world you can drive around. Reviewers liked the idea but called the
  roam mode undercooked: repetitive small missions, rewards not worth having, stickers that fall flat, no easy way to
  track what you have found, and an open world one review called surprisingly lifeless.
  [Game Informer](https://www.gameinformer.com/review/mario-kart-world/roam-if-you-want-to), [VGC](https://www.videogameschronicle.com/review/mario-kart-world-review/), [Inverse](https://www.inverse.com/gaming/mario-kart-world-review-switch-2), [TechRadar](https://www.techradar.com/gaming/nintendo/mario-kart-world-review)
- **Lesson:** joining places with roads is not enough. A map needs things to do, rewards worth having, and a tracker.

### Super Mario Party Jamboree (2024) — the board-game look
- **[read]** Seven boards, each built around one twist (a tide that strands players on an island; extra shops); reviewers
  found a small board that works like a racetrack, giving new chances each lap, among the best.
  [Tom's Guide](https://www.tomsguide.com/gaming/super-mario-party-jamboree-review), [Shacknews](https://shacknews.com/article/141803/super-mario-party-jamboree-review-score), [TechRadar](https://www.techradar.com/gaming/super-mario-party-jamboree-review)
- **[knowledge]** Spaces are coloured by what they do; dice decide how far you go; things happen when you land or pass.
- **Lesson for our board-game look:** a board is fun when spaces *do* things and the board itself has one twist. Dice
  that only decide distance, with nothing on the spaces, would be slow forced walking with extra steps.

### Yoshi's Crafted World (2019) — the handmade diorama
- **[read]** Levels are dioramas of cardboard, tape and paper; small clusters of two or three levels sit together on a
  papercraft map. After you finish a level its "flip side" opens: the same diorama seen from behind, showing the tape and
  string. [Kotaku](https://kotaku.com/yoshis-crafted-world-the-kotaku-review-1833604173), [GameSpot](https://www.gamespot.com/reviews/yoshis-crafted-world-review-thinking-creatively/1900-6417110/), [Mario Wiki](https://www.mariowiki.com/Yoshi's_Crafted_World)
- **Lesson:** "the back of the miniature" is a cheap, delightful second look at a place you already know.

### Captain Toad: Treasure Tracker (2014/2018) — the turnable diorama
- **[read]** Every level is a small self-contained box you rotate to find hidden paths and objects. The developers made
  camera turning necessary on purpose, to teach it. Reviewers note the camera sometimes cannot keep up.
  [Wikipedia](https://en.wikipedia.org/wiki/Captain_Toad:_Treasure_Tracker), [GameSpot](https://gamespot.com/reviews/captain-toad-treasure-tracker-nintendo-switch-revi/1900-6416940/)
- **Lesson:** turning a miniature to find something on its far side is play. Our map camera's tilt and turn (branch
  `map-camera`) could carry the same small reward.

### The Legend of Zelda: Link's Awakening (2019) — the toy-world look
- **[read]** The remake's look is a diorama of toy-like figures with a tilt-shift blur; Nintendo's producer tied it to an
  island that is small but deep, and to the original's tiny handheld screen.
  [Wikipedia](https://en.wikipedia.org/wiki/The_Legend_of_Zelda:_Link%27s_Awakening_(2019_video_game)), [Zelda Dungeon](https://www.zeldadungeon.net/links-awakening-graphics-director-sheds-light-on-the-remakes-diorama-inspired-visuals/), [Nintendo Soup](https://nintendosoup.com/eiji-aonuma-confirms-links-awakenings-art-style-was-inspired-by-dioramas-as-it-fit-the-games-setting/amp/)
- **Lesson for the living diorama:** tilt-shift works because the world is *small and dense*. It flatters a compact map
  with lots of detail per place and exposes an empty one.

### Kirby and the Forgotten Land (2022)
- **[read]** A world map split into themed worlds, each with a handful of stages and a boss; hidden extra challenge
  stages appear on the map; a home town grows new buildings, shops and games as you rescue more of its residents.
  Reviewers single out the loop of finishing stages and going home to see what was new.
  [Game Informer](https://gameinformer.com/review/kirby-and-the-forgotten-land/stretching-into-a-new-dimension), [GamesRadar](https://gamesradar.com/kirby-and-the-forgotten-land-review), [Nintendo World Report](https://nintendoworldreport.com/review/60126/kirby-and-the-forgotten-land-switch-review)
- **Young players [knowledge]:** a gentler difficulty chosen at the start, and one clear stage at a time.
- **Lesson:** "go home and see what changed" is a reward by itself.

### Astro Bot (2024)
- **[read]** A crash-site hub that starts barren and fills up: every rescued bot moves into a small diorama there, and
  more bots unlock hub puzzles. Galaxies open by bot count; between them you fly a little ship over a galaxy map.
  [Kotaku](https://kotaku.com/astro-bot-kotaku-review-playstation-5-1851640280), [GGRecon](https://ggrecon.com/reviews/astro-bot-review), [PowerPyx hub guide](https://www.powerpyx.com/astro-bot-crash-site-hub-area-bots-puzzle-pieces-locations/)
- Reviews disagree on whether the hub is fun to play in or mostly to look at.
- **Lesson:** the friends you helped *living* on your map is the warmest progress display there is.

### Rayman Legends (2013)
- **[read]** A gallery hub: each painting is a door to a world or level; you run around and jump into a painting. A plaque
  on each painting shows how many rescued creatures it holds; levels can be played out of order.
  [GameRevolution](https://www.gamerevolution.com/?p=61280), [Digital Trends](https://digitaltrends.com/gaming/rayman-legends-review)
- **Lesson:** stepping *into a picture* of the place is a fast, readable way to enter. The plaque is a quiet tally.

### Spyro (Reignited Trilogy, 2018) and Crash (N. Sane Trilogy, 2017)
- **Spyro [read]:** home worlds hold arches that lead to levels; in the remake an arch shows the sky of the place it leads
  to; some arches open only after enough gems; a balloonist takes you on to the next home world once enough dragons are
  freed. [Spyro Wiki, Homeworlds](https://spyro.fandom.com/wiki/Homeworlds)
- **Crash [read]:** "warp rooms" with five portals each; a centre platform opens when the room is done and takes you to the
  next room. [Gamepressure guide](https://www.gamepressure.com/crash-bandicoot-n-sane-trilogy/ice-warp-room-crash-bandicoot-2-levels/z79efc)
- **Lesson:** a portal that *shows a glimpse of the place* (its sky, its colour) is a preview with no picture to load.

### Animal Crossing: New Horizons (2020)
- **[read]** Travel is a place on your island: an airport desk sends you to a random mystery island (never the same one
  twice), to a friend's island by code, or to fixed special islands. A later update added a boat to more islands.
  [Nookipedia](https://nookipedia.com/wiki/Mystery_island), [Nintendo Life](https://www.nintendolife.com/news/2020/07/soapbox_forget_terraforming_and_crafting_island_hopping_is_the_best_thing_about_animal_crossing_new_horizons)
- **Lesson:** a "surprise me" trip is loved; a short arrival moment makes a trip feel like a trip. (For children, avoid the
  "lost forever" part: a mystery trip should never cost them something they cannot get back.)

### Pokémon Scarlet/Violet (2022) and Legends: Arceus (2022)
- **[read]** Fast travel from the map to places you have already walked near; a gliding ride covers long distances in
  Arceus. A quirk worth avoiding: in Scarlet/Violet the fully zoomed-out map hides the fast-travel points.
  [Bulbapedia, Flying Taxi](https://Bulbapedia.Bulbagarden.net/wiki/Flying_Taxi), [Attack of the Fanboy](https://attackofthefanboy.com/guides/how-to-fast-travel-in-pokemon-scarlet-and-violet/)
- **Lesson:** "walk there once, then it is one tap" respects both exploring and hurrying. Never make a zoom level lose
  the ability to act.

### Hello Kitty Island Adventure (2023) — a game children of this age actually play
- **[read]** A cozy open island of regions that open through quests; fast travel uses mailboxes you switch on by visiting
  them (about 19), with no cooldown; some regions are reached by hidden or climbing routes before the easy route opens.
  [GodIsAGeek](https://godisageek.com/2023/07/hello-kitty-island-adventure-how-to-unlock-fast-travel/), [GGRecon](https://ggrecon.com/guides/hello-kitty-island-adventure-fast-travel), [Nintendo Everything](https://nintendoeverything.com/hello-kitty-island-adventure-review-for-nintendo-switch/)
- **Lesson:** a found "shortcut post" per place, and a secret early way in for the curious, suit young readers.

### Toca Boca World and Sago Mini World — kids' apps
- **Toca [read]:** a globe you swipe to spin, districts on it, tap a building to go in; a sun and moon toggle day and
  night; many more places are sold in a shop. [Toca Boca for parents](https://www.tocaboca.com/for-parents/toca-boca-world)
- **Sago [read]:** one world of many small activities, built so young children can find their own way back and switch.
  [App Store](https://apps.apple.com/us/app/id874425722)
- **Lesson:** spin, tap, go; day and night as a toy. The anti-lesson: a map that doubles as a store.

### Alba: A Wildlife Adventure (2020) — the snapshot habit
- **[read]** Explore an island and photograph its animals with a phone; fixing things (clearing rubbish, mending bird
  houses) brings more animals back. Rated for young children and liked by adults.
  [Common Sense Media](https://www.commonsensemedia.org/game-reviews/alba-a-wildlife-adventure), [Engadget](https://www.engadget.com/alba-a-wildlife-adventure-steam-apple-arcade-ustwo-review-152045112.html)
- **Lesson:** a photo album that fills as you explore is progress children want to complete; fixing a place visibly brings
  life back to it.

### Monument Valley (2014) — look only
- **[read]** Isometric "impossible" architecture; the team wanted every frame to be good enough to hang on a wall; the
  look barely changed from the first concept art. [Creative Bloq](https://creativebloq.com/computer-arts/making-monument-valley-71412213), [Game Developer](https://gamedeveloper.com/design/designing-the-surprise-mobile-game-hit-i-monument-valley-i-)
- **Lesson:** one strong, consistent look with a limited palette reads well on a phone. For us: decide each look's palette
  and stick to it across all 22 miniatures.

### Considered and left out
Dragon Quest Builders and Minecraft Legends (their maps serve building or strategy, not travel between play spaces);
Roblox hub worlds (lobbies of portals to other games; the useful idea, "portals with a picture", is covered by Spyro and
Rayman, and strangers on a map are not something we want); Celeste and SMB3 (covered in the earlier note).

---

## 3. Patterns across the games

| Pattern | Seen in | Where we are today |
|---|---|---|
| Locks are physical and go away in view | Wonder, 3D World, Bowser's Fury, Spyro | Gates on roads exist; no opening moment yet |
| The map changes with your progress | Bowser's Fury, Kirby, Astro Bot, Odyssey globe | Landmarks are the same before and after |
| Friends you helped live on the map | Astro Bot, Kirby, Rayman | Nothing yet |
| Secrets on the map, off the obvious path | Wonder, 3D World, Hello Kitty | Secret tunnels (found ones only), behind `?tunnels=1` |
| A quiet tally one tap away | Wonder green tick, Rayman plaque, Galaxy domes | Picture card; tallies vary by place |
| Portal or picture that previews the place | Spyro arches, Rayman paintings | Baked thumbnails on the card (`thumbs.js`) |
| Short travel, or travel as a tiny event | Animal Crossing airport, Odyssey ship, Pokémon taxi | Walk capped at 3 s; LIST to jump straight in |
| Others present but harmless | Wonder shadows, Animal Crossing visits | Co-walk in places; not on the map |
| Spaces that do something | Mario Party | Board-game spike draws spaces; they do nothing yet |

---

## 4. Ideas for Whisker Walk, ranked

Costs are rough builder time **[guess]**: **S** about a day or two, **M** under a week, **L** more. "Both" means it suits
the living diorama and the board-game world. All of it is original: our cats, our places, our jobs and stories.

### 1. The map remembers what you did — both, M
Each place's miniature (diorama) or token (board game) gains small marks of what was done there: a lantern lit for each
finished story, a kitten you returned sitting on the plaza, a ribbon on the token for every job, a flag in your clan's
colour once everything there is done. **Why it matters:** children want to *see* their own history; going to the map
becomes a look at "my world", not a menu. It is the strongest pattern across Bowser's Fury, Kirby and Astro Bot.
**Note:** marks come from the save (`journal`, job and story state) and draw into the merged geometry, so no extra draw
calls; each mark is a few triangles (budget it against the terrain count; the board-game spike already sits at about 24,600).

### 2. Living invitations instead of arrows — both, S to M
At a place with something new or unfinished, something *alive* says so: a cat waiting on the plaza and waving its tail, a
bird circling over the landmark, smoke from a chimney, a sparkle on a token, a parcel on the step. Finished places go
calm. **Why:** this is "the world leading without arrows", the owner's stated aim, and a young reader reads a waiting cat
faster than a badge. **Note:** one small animated sprite or a few vertex-shader wiggles per place, paused when the map is
still; follow reduced-motion (a still marker in its place).

### 3. The gate opens in front of you — both, S
The first time the map opens after a place unlocks, the camera glides to that gate and it opens (vines pull back, a
fence swings, a token flips face up) in about 2 seconds, skippable with any tap. **Why:** an unlock should be an *event*.
Children remember the moment a way opened (Wonder's plants, Bowser's Fury's lighthouses). **Note:** gates already exist on
the roads; this adds a one-time "seen" flag per gate and a short tween.

### 4. Zoom that changes what you see — both, M
Far out: 4 to 6 named regions, each with a tally ("3 of 5 places", a paw per finished place) and only its biggest
landmark. Close in: the miniatures, the cat, the living cues. Every zoom level can still act (tap a region to fly in,
tap a place to go). **Why:** 22 places on a phone is a crowd; regions are how children learn a world ("the sea side",
"the woods"). It makes the pinch zoom now being built on `map-camera` *mean* something. **Avoid** Scarlet/Violet's quirk
of losing actions when zoomed out.

### 5. A table map for the Board — board-game look first, M
On the Board the map lies flat with no "up": labels are short and turn toward the nearest edge or the child who tapped;
each child's cat is a token in their colour (or under their Arcade piece); "Go" needs a 200 ms hold and answers with sound
and light; a child can tap a place on their side without reaching across. **Why:** two children around one table is the
Board's whole point, and today's map assumes one player at the bottom of a screen. Board's own rules ask for exactly this.
**Note:** see `docs/board/2026-12-06-full-screen-touch-ideas.md`; pieces stay optional.

### 6. Both cats on the map — both, M to L
When two children play (co-walk on one device, or the Board), both cats stand on the map; one walks onto the other's
plaza and they go in together. In a family setting, a sibling's cat could show where it last walked, as a gentle shadow
(Wonder's harmless shadows). **Never strangers**; family only, nothing new leaves the device. **Why:** the younger player
should never be a spectator on the map (our couch assessment found exactly that). **Note:** branch `family-on-map` exists;
anything from the cloud counts as a change to what is shared, so it needs the owner's word under CLAUDE.md.

### 7. Small secrets on the map itself — both, M
A few things to find *on the map*, off the roads: a lost toy behind a hill, a mouse hole that only shows when you turn the
camera, a picnic blanket on a far beach, a burrow (the tunnels already do this). Each gives a tiny reward (a sticker for
the den, a found outfit hint). Never needed to progress. **Why:** a reason to wander rewards curiosity, the older child's
style, and turning the camera to find something is play, not chore (Captain Toad). **Avoid** making them missable.

### 8. Postcards from each place — diorama, M
Every place card becomes a postcard: the first visit stamps it; taking a picture in a place lets the child choose that
picture as the card's front (kept on the device, never uploaded); the album shows which postcards are still blank.
**Why:** collecting and choosing "my picture" is what young readers do with cameras (Alba's album; the owner's
"snapshot cards"). **Note:** pictures must stay small (a 256 px JPEG each); the card is HTML, so any text on it goes
through `escapeHtml`.

### 9. Regions with their own feel — both, M
Group places into regions with their own ground colour, sounds and a short music cue as you cross a border (`themeCue`
is already in `index.js`). Each region has one tall landmark visible from anywhere. **Why:** a sense of place makes the
map memorable and helps children say where things are. It also gives idea 4 something to show.

### 10. Spaces that do something, and a dice "surprise me" — board-game look, S to M
Some road spaces hold a small happening: a treat, a friendly cat with a hint, a puddle that splashes. A "roll" button
hops the cat that many spaces toward a random open place and lands on a happening. Always optional; tap-to-go stays.
**Why:** turn-taking dice suit two children at a table, and a surprise trip is loved (Animal Crossing's mystery tours).
**Avoid** dice as the only way to move: that is slow forced walking.

### 11. A quiet tally, one tap away — both, S
A small mark per place: a ring that fills as jobs and stories are done, a star when all are done, and a "something still
hidden here" hint when a secret remains (Wonder's missing-tick clue). The LIST view shows the same marks. **Why:** the
older child likes completing things; the marks stay small so the map is not a spreadsheet.

### 12. Step into the miniature — diorama, M to L
"Go" dives the camera into the place's miniature, which grows into the real place while it loads (Rayman's jump into a
painting, Spyro's arch showing the destination's sky). **Why:** it turns the load wait (1.5 to 5 s on weak devices) into
a moment, and it ties the miniature to the place. **Note:** must not hold anything in memory after the place loads; on the
iPad 7 a plain fade may stay.

### 13. Day, night and weather on the map — diorama, S to M
The map follows the time of day: windows light at dusk, the Fairground's wheel glows, snow on the Snowville miniature in
winter. **Why:** it makes the map feel alive between visits and costs little (light colour and a few emissive faces).
**Avoid** making night hard to read; keep labels and gates clear.

### 14. Found shortcut posts — both, S
The first walk to a place puts up a small post there (a mailbox, a scratching post); after that, tapping a place with a
post goes straight in without walking (Hello Kitty's mailboxes; Pokémon's "walk there once"). **Why:** exploring is
rewarded once, and frequent pickers never walk twice. **Note:** today's LIST already jumps straight in; this makes the
shortcut something you *earn* on the map instead of a menu.

---

## 5. Anti-patterns to avoid

- **A menu disguised as a map:** pretty scenery with icons that do nothing but open a card. If nothing on the map changes,
  moves or can be found, a list is faster and more honest.
- **Slow forced walking:** keep the owner's 3 s cap for any trip (`graph.js`), keep tap-to-go and LIST, never make dice or
  walking the only way.
- **Big but lifeless:** Mario Kart World's roam was criticised for being empty with thin rewards. Add places and roads only
  with things to do on them.
- **Collectibles you cannot track:** the same reviews faulted the missing tracker. Every map find shows in one place.
- **A zoom level that loses actions:** Scarlet/Violet hides fast travel when zoomed out. Every zoom level must still act.
- **A camera that fights the player:** Captain Toad's camera sometimes lags. Our tilt and zoom must snap back to a good
  view on one tap, and the cat must never hide behind a landmark.
- **Arrows and beacons everywhere:** the owner's aim is a world that leads without them; living cues do the job.
- **One-seat screens on the Board:** text and buttons readable only from one edge leave the other child out.
- **Strangers on the map:** presence is family only. Nothing new from the cloud without the owner's word.
- **Missable or lost-forever things:** fine for adults, upsetting for a young reader.
- **A map that sells:** no shop on the map, no locked places shown as things to buy.
- **Motion-only cues:** every living invitation has a still equivalent under reduced motion; colour is never the only cue.

---

## 6. Open questions for the owner

1. A photo of Save the Bloogs' world screen and one level screen: what do the children do there?
2. Which ideas from the top five does he want in the first look comparison (diorama vs board game)?
3. Family cats on the map: same device only, or across devices (that touches what is shared)?
4. Are postcards with the child's own picture wanted (kept on the device only)?

## Sources

Board and Bloogs: [board.fun Save the Bloogs](https://board.fun/products/bloogs) · [FAQ](https://board.gorgias.help/en-US/save-the-bloogs-faqs-4192672) · [instructions](https://board.gorgias.help/en-US/save-the-bloogs-instructions-4192672) · [nextquest](https://nextquest.dev/games/save-the-bloogs) · [everygame.gg](https://everygame.gg/game/save-the-bloogs) · [playpile](https://playpile.gg/games/save-the-bloogs) · [Board games library](https://board.fun/pages/games) · [Great games for Board](https://docs.dev.board.fun/great-games-for-board) · [The Shortcut](https://www.theshortcut.com/p/board-feels-like-the-future-of-family-game-night-and-fixes-gamings-biggest-problem) · [Studio Wallflowr](https://studiowallflowr.com/2026/08/12/youve-never-seen-anything-like-the-board-but-you-absolutely-should/)

Mario: [Mario Wiki, Wonder](https://www.mariowiki.com/Super_Mario_Bros._Wonder) · [TechRadar, Wonder](https://techradar.com/gaming/nintendo-switch/super-mario-bros-wonder-review-sheer-joy-in-video-game-form) · [Nintendo, Ask the Developer](https://www.nintendo.com/sg/interview/aqmx/04.html) · [Nintendo, online play](https://nintendo.com/us/whatsnew/share-the-wonder-with-online-play) · [Nintendo, secret tips](https://nintendo.com/us/whatsnew/super-mario-bros-wonder-heres-a-few-tips-for-secret-seekers) · [Mario Wiki, Green Star](https://www.mariowiki.com/Green_Star) · [GamesRadar, 3D World guide](https://www.gamesradar.com/super-mario-3d-world-green-star-and-stamp-locations-guide/14) · [Mario Wiki, Lighthouse](https://mariowiki.com/Lighthouse_(Bowser%27s_Fury)) · [VGC, Bowser's Fury](https://videogameschronicle.com/review/super-mario-3d-world-bowsers-fury) · [GameSkinny, Bowser's Fury](https://www.gameskinny.com/424uq/super-mario-3d-world-bowsers-fury-review-the-best-of-both-worlds) · [Mario Wiki, The Odyssey](https://www.mariowiki.com/The_Odyssey) · [Nintendo Odyssey guide](https://www.nintendo.com/my/switch/aaac/sp/guide/index.html) · [Yahoo, Odyssey](https://www.yahoo.com/news/apos-super-mario-odyssey-apos-130000466.html) · [Mario Wiki, Comet Observatory](https://mariowiki.com/Comet_Observatory) · [Game Informer, Mario Kart World](https://www.gameinformer.com/review/mario-kart-world/roam-if-you-want-to) · [VGC, Mario Kart World](https://www.videogameschronicle.com/review/mario-kart-world-review/) · [Inverse, Mario Kart World](https://www.inverse.com/gaming/mario-kart-world-review-switch-2) · [TechRadar, Mario Kart World](https://www.techradar.com/gaming/nintendo/mario-kart-world-review) · [Tom's Guide, Jamboree](https://www.tomsguide.com/gaming/super-mario-party-jamboree-review) · [Shacknews, Jamboree](https://shacknews.com/article/141803/super-mario-party-jamboree-review-score) · [TechRadar, Jamboree](https://www.techradar.com/gaming/super-mario-party-jamboree-review)

Other Nintendo: [Kotaku, Yoshi's Crafted World](https://kotaku.com/yoshis-crafted-world-the-kotaku-review-1833604173) · [GameSpot, Yoshi](https://www.gamespot.com/reviews/yoshis-crafted-world-review-thinking-creatively/1900-6417110/) · [Mario Wiki, Yoshi](https://www.mariowiki.com/Yoshi's_Crafted_World) · [Wikipedia, Captain Toad](https://en.wikipedia.org/wiki/Captain_Toad:_Treasure_Tracker) · [GameSpot, Captain Toad](https://gamespot.com/reviews/captain-toad-treasure-tracker-nintendo-switch-revi/1900-6416940/) · [Wikipedia, Link's Awakening 2019](https://en.wikipedia.org/wiki/The_Legend_of_Zelda:_Link%27s_Awakening_(2019_video_game)) · [Zelda Dungeon](https://www.zeldadungeon.net/links-awakening-graphics-director-sheds-light-on-the-remakes-diorama-inspired-visuals/) · [Nintendo Soup](https://nintendosoup.com/eiji-aonuma-confirms-links-awakenings-art-style-was-inspired-by-dioramas-as-it-fit-the-games-setting/amp/) · [Game Informer, Kirby](https://gameinformer.com/review/kirby-and-the-forgotten-land/stretching-into-a-new-dimension) · [GamesRadar, Kirby](https://gamesradar.com/kirby-and-the-forgotten-land-review) · [Nintendo World Report, Kirby](https://nintendoworldreport.com/review/60126/kirby-and-the-forgotten-land-switch-review) · [Nookipedia, Mystery Tour](https://nookipedia.com/wiki/Mystery_island) · [Nintendo Life, island hopping](https://www.nintendolife.com/news/2020/07/soapbox_forget_terraforming_and_crafting_island_hopping_is_the_best_thing_about_animal_crossing_new_horizons) · [Bulbapedia, Flying Taxi](https://Bulbapedia.Bulbagarden.net/wiki/Flying_Taxi) · [Attack of the Fanboy, fast travel](https://attackofthefanboy.com/guides/how-to-fast-travel-in-pokemon-scarlet-and-violet/)

Others: [Kotaku, Astro Bot](https://kotaku.com/astro-bot-kotaku-review-playstation-5-1851640280) · [GGRecon, Astro Bot](https://ggrecon.com/reviews/astro-bot-review) · [PowerPyx, Astro Bot hub](https://www.powerpyx.com/astro-bot-crash-site-hub-area-bots-puzzle-pieces-locations/) · [GameRevolution, Rayman Legends](https://www.gamerevolution.com/?p=61280) · [Digital Trends, Rayman Legends](https://digitaltrends.com/gaming/rayman-legends-review) · [Spyro Wiki, Homeworlds](https://spyro.fandom.com/wiki/Homeworlds) · [Gamepressure, Crash warp rooms](https://www.gamepressure.com/crash-bandicoot-n-sane-trilogy/ice-warp-room-crash-bandicoot-2-levels/z79efc) · [GodIsAGeek, Hello Kitty fast travel](https://godisageek.com/2023/07/hello-kitty-island-adventure-how-to-unlock-fast-travel/) · [GGRecon, Hello Kitty](https://ggrecon.com/guides/hello-kitty-island-adventure-fast-travel) · [Nintendo Everything, Hello Kitty](https://nintendoeverything.com/hello-kitty-island-adventure-review-for-nintendo-switch/) · [Toca Boca World for parents](https://www.tocaboca.com/for-parents/toca-boca-world) · [Sago Mini World, App Store](https://apps.apple.com/us/app/id874425722) · [Common Sense Media, Alba](https://www.commonsensemedia.org/game-reviews/alba-a-wildlife-adventure) · [Engadget, Alba](https://www.engadget.com/alba-a-wildlife-adventure-steam-apple-arcade-ustwo-review-152045112.html) · [Creative Bloq, Monument Valley](https://creativebloq.com/computer-arts/making-monument-valley-71412213) · [Game Developer, Monument Valley](https://gamedeveloper.com/design/designing-the-surprise-mobile-game-hit-i-monument-valley-i-)
