# Walkable world map: research (2026-12-06)

**Status 2026-12-18:** Option B was built (`src/worldwalk/`: path graph, tap and key travel, baked thumbnails, LIST with last place, gates as locks).
Options A and C were not taken. Row-by-row: `docs/reviews/2026-12-18-walkable-map-research.md` (this page) and `docs/reviews/2026-12-18-overworld-research.md` (the other research page).

Research only. No code changed. Method: web search and page fetches. Claims marked **[read]** come from a page I fetched
or a search snippet (link given); **[knowledge]** means my own recollection of the games, not checked online today;
**[guess]** is my inference. Today's map for context: `src/worldmap.js` (one continent, 22 places on a grid, `GATEWAYS`
roads between places, a pannable "Change place" map) and `src/gateways.js` (gate ends inside each place).

## Summary

1. Mario Wonder's map is a hybrid: tight paths in some stretches, open walk-anywhere areas in others, with levels as 3D icons. Sources agree on that much. They do not document the preview, controls or completion marks, so those parts below are partly **[knowledge]**.
2. I could not find any documented map in "Save the Bloogs" (Board, Lemmings-like puzzle, 5 worlds, 100 levels). No review, FAQ or store page describes a world map or a preview. Ask the owner for a screenshot or video; I will not invent it.
3. The proven pattern is "free walking inside a short, readable network": walk the path, stop next to a node, see a small preview, press one button.
4. The map is a game space, not a menu: SMB3 hubs change as you progress, have small events and secrets, so wandering pays.
5. For touch plus pad: tap-to-travel (auto-walk along the path, cancel on any touch) and stick-with-snapping (stick steers, the cat magnetizes to the nearest node or edge). Offer both; they share one path graph.
6. Speed rule: never more than 3 to 4 seconds from "open map" to "arriving". With 22 places that means auto-run along paths (fast travel at about 2x walk speed), a "last place" shortcut, and tap-a-node-to-go-straight.
7. Previews on a tight start-up budget: a static baked thumbnail per place (about 6 to 15 kB each as WebP, about 150 to 300 kB for 22) beats any live 3D. A 2-frame parallax or tiny looping animated still is the cheap upgrade. Live diorama only for the node you stand on, and only from already-loaded assets.
8. Pitfalls: map fatigue for frequent pickers (keep a one-tap list and "go to last place"), getting lost (landmarks, "you are here", a pull-back overview), accessibility (no motion-only cues, big targets, a reduced-motion setting).
9. Recommended: Option B (walkable path graph + baked thumbnails + overview/list fallback), medium size. Option A (smallest) is a walkable cat sprite on today's map.

## 1. How the two references actually work

### Super Mario Bros. Wonder (Nintendo, 2023)

- **Structure [read].** The Mario wiki describes a contiguous world map in the style of NSMB U, each level shown as a 3D icon; Petal Isles is the central world that connects the others. [mariowiki: Super Mario Bros. Wonder](https://www.mariowiki.com/Super_Mario_Bros._Wonder)
- **Free roam vs nodes [read].** Reviews call it looser than earlier 2D Mario maps: open sections where you choose between courses, and a mix of constrained paths and explorable areas. TechRadar says some stages unlock in a linear manner, while many can be reached in any order in free-roam sections, and those parts can hide secrets. [TechRadar review](https://techradar.com/gaming/nintendo-switch/super-mario-bros-wonder-review-sheer-joy-in-video-game-form); roundups via search: [Slant](https://www.slantmagazine.com/games/super-mario-bros-wonder-review/), [Sportskeeda](https://sportskeeda.com/esports/super-mario-bros-wonder-review). So: **mostly path-following with open "plazas"**, not a single free field. (I could not fetch Slant; the quote of "constrained paths and explorable environments" is from a search summary.)
- **How a level is chosen [knowledge].** Walk onto the level icon and press a button (A). Walking on the map uses the stick or d-pad. Up to four players share the map [read: page says up to four players in the game; map behaviour not described]. I could not find a source on the exact controls.
- **Preview [knowledge, unverified].** As I recall, standing on a level shows its name and a few facts (and a difficulty rating shown in the course list); there is no video loop. The wiki confirms every course has a name and a 1 to 5 difficulty rating [read]. I found no source for a 3D diorama or video preview. Treat "mini-preview" in the owner's picture as his memory of the icon plus name, not a documented feature.
- **Locks and paths opening [read].** Wonder Piranha Plants block locked courses and go away once you have enough Wonder Seeds; six Cloud Piranhas guard Castle Bowser and vanish one per Royal Seed; Poplins break rocks or build bridges for a fee of Flower coins; Kamek's flying battleships block the way on some maps; a golden Propeller Flower appears after a Game Over. [mariowiki](https://www.mariowiki.com/Super_Mario_Bros._Wonder) Lesson: **locks are physical things in the world (plants, rocks, bridges), not greyed icons.**
- **Secrets on the map [read].** Secret exits yield hidden Wonder Seeds, Captain Toad hides on maps, Poplin houses with small tasks. Director Mouri names "secrets and mysteries" as a pillar of the design [Game Informer](https://www.gameinformer.com/2023/10/06/how-super-mario-bros-wonder-pays-homage-to-the-past-as-it-expands-in-new-directions); that article is about levels, not the map.
- **Completion marks [knowledge].** I recall level icons changing once done, but found no source; the wiki page is silent. Do not copy this on faith.

### "The Bloogs" on Board

- **What Board is [read].** A face-to-face tabletop console: a 24-inch touchscreen, "PieceSense" tracking of physical pieces on the screen, no subscription, about $499, launched October 2025 with 12 original titles. [Engadget](https://www.engadget.com/gaming/board-is-a-500-board-game-console-with-12-original-titles-223313978.html), [BusinessWire launch note](https://www.businesswire.com/news/home/20251028494163/en), [Meeple Mountain review](https://www.meeplemountain.com/reviews/board-fun-device/).
- **What the Bloogs game is [read].** "Save the Bloogs" (by Webcore Games per one listing) is a Lemmings-inspired puzzle for ages 6+, one to six players: five worlds (Forest, Frost, Gemstone, Lava, Wind), 100 levels, up to three stars per level (save a minimum, save more, then collect crystals). You place physical pieces (stairs, cannons, blocks, a shapeshifter ring) to steer the creatures. [board.fun product page](https://board.fun/products/bloogs), [Board FAQ](https://board.gorgias.help/en-US/save-the-bloogs-faqs-4192672), [nextquest listing](https://nextquest.dev/games/save-the-bloogs).
- **The map: not documented.** None of those pages describe a walkable map, level-select style, preview, or lock look. A Wargamer review exists but I could not read it for map details ([Wargamer](https://www.wargamer.com/board/games-console-review)). **Open question for the owner:** what does he remember (islands joined by paths, a piece placed on the map?). Note: our own plan (`docs/board/2026-12-05-board-native-plan.md`) already floats a piece set on the world map picking where to walk, which fits.
- **Likely controls on Board [read in our own plan]:** multi-touch fingers and pieces; backgrounding cancels contacts, so a held-stick state must reset.

## 2. Design ideas behind walkable maps

What the sources and the classics point to (the SMB3 analysis is **[read]**, the rest **[knowledge]**):

- **The map is a small game.** SMB3's overworld has wandering Hammer Bros., a canoe slower than walking, pipes that ferry you across the map, rocks that hide a warp whistle, and bridges and doors that open as you win. It also changes as you progress and lets players skip ahead so the hardest levels do not block most players. [Game Developer: SMB3 level design lessons pt 3](https://www.gamedeveloper.com/design/super-mario-bros-3-level-design-lessons-part-3)
- **Sense of place.** Each region has its own look and music so the map itself says where you are (Mario World, 3D World, Wonder: each world is a different biome visible from the path). Landmarks you can see from far away (a volcano, a lighthouse) are the "where next" signal.
- **Curiosity.** Side paths, hidden houses, an object that did not exist yesterday (the Mario wiki's bridges and Poplin houses). A small reward for wandering teaches the map is worth walking.
- **Progress shown in the world.** Locks that dissolve, a path that lights up or grows, flags/stars on a node (SMB3 fortresses crumble after a win). Better than a percentage bar for children.
- **Telling players where to go next.** A gentle pulse or a visible unopened path, not an arrow. The owner's own notes say arrows are held for now and the aim is "the world leading without them" (memory: goal arrows), so use landmarks and glowing path ends.
- **Other examples [knowledge, not verified today]:**
  - Super Mario World / 3D World: open-ended branches and secret exits; short paths, level ends by walking onto a node.
  - Yoshi's Crafted World: a handmade diorama look, simple hub.
  - Kirby (Return to Dream Land, Forgotten Land): a hub town with clear doors per area and a visible progress count; **good for young players** because the choice is one door at a time.
  - Astro Bot (2024): a sparse hub plus a galaxy map of planets; I could only confirm 6 galaxies and 60 planets [read, Wikipedia](https://en.wikipedia.org/wiki/Astro_Bot). Navigation details not confirmed.
  - Rayman Legends: paintings as level doors in a tiny hub; **fast to get around**.
  - Spyro: portals in a hub, each lit when open.
  - Animal Crossing-style hubs: the place is the menu; you walk to the ferry or airport.
  - Pikmin: a few big spaces, no map screen.
  - Captain Toad: diorama cubes you can look all around: the strongest "tiny diorama" feel.
  - Celeste: a chapter select that is a single large tile card per chapter with a mountain, strawberry count and clear state; **no walking at all, very fast**.
- **What works for children [knowledge]:** big targets, one clear action, immediate feedback, a short fixed route, a landmark per place, a friendly "you are here", and never a dead end.

## 3. Touch and controller patterns

- **Tap-to-walk.** Tap a node or ground point, the cat auto-walks along the path graph (A* over a small graph of nodes and edges), tap again to redirect. Fast and good for small hands, and does not require a stick on a phone.
- **Virtual stick.** Familiar from the main walk; but on a map it is imprecise unless the cat **snaps** to the graph (stick pushes along the edge nearest the stick direction; at a junction it picks the edge with the smallest angle). Without snapping, children drift off paths and get stuck on scenery.
- **Controller.** Stick = move with snapping; one button = enter; another = "overview/list"; shoulder buttons = jump to next/previous node (this is the fast path for 22 places). Our `src/gamepadnav.js` already drives the pannable map with a pad: reuse its focus order as the jump order **[guess: not read in detail]**.
- **Keep it fast.** Auto-run speed about 2 to 3x the normal walk on map; "hold to run" is not needed. Arriving at a node should stop you exactly on it (snap), then the preview opens by itself. Add **"Back to last place"** and a **"Go" on any tapped node** so a child who knows the place never walks at all. Target: 3 s or less for any trip, measured as tap to arrival. Total path length from home to the far end should be about 6 to 8 s at map speed, so a long trip is shortened by a skip (see Option C).
- **Cancel everywhere.** Any tap or stick input interrupts auto-walk.
- **Board [read from our plan]:** touch and pieces; system menu cancels contacts, so reset input state.

## 4. Preview techniques in a three.js game with a tight budget

Our start-up ceiling is 720 kB and the file is already near it (see `CLAUDE.md`: recorded start-up 691.94 kB). Previews must be lazy and cheap.

| Technique | What it is | Rough cost [guess] | Notes |
|---|---|---|---|
| Baked thumbnail | One picture per place, rendered offline by a script that loads each area and takes a screenshot (a `scripts/` tool, run once per beauty pass). | 22 images x 6 to 15 kB WebP = 130 to 330 kB lazy, off the start-up path; or one atlas of about 150 to 250 kB | Zero runtime cost. Goes stale when an area changes: add a CI/pin test that the image is newer than the area, or re-bake as part of the release. |
| Animated still | A thumbnail with 2 to 3 layers (sky, middle, front), slow parallax from a tilt or pointer, perhaps a wiggling sprite. | 2 to 3 small layers per place, about 20 to 40 kB each | Looks alive, almost free in GPU, but 3x the art. A cheap version: one image plus a CSS shimmer. |
| Short looped video | 2 to 3 s WebM/MP4. | 100 to 300 kB per place (about 2 to 6 MB for 22) | Heavy for download, iOS autoplay rules, battery. I do not recommend it. |
| Tiny live diorama | Render a miniature low-poly scene per node in the same canvas (instanced or merged geometry, lit with one directional light). | Geometry about 20 to 60 kB per place if procedural; draw cost small | Best "alive" feel; only for the node you stand on, or the map is the diorama. Needs hand-built miniatures, so the work grows with 22 places. |
| Live 3D of the real area | Load the area behind the card. | Hundreds of kB each | **No.** Breaks start-up and memory. |
| Text card only | Name, one line, progress marks. | About 0 | Needed anyway as the base layer. |

Practical recommendation **[guess]**: the map itself is a **single low-poly diorama** (terrain, water, paths, one landmark prop per place, merged geometry and a shared palette, the same style as the pannable map's patches). The "preview" on arrival is the **baked thumbnail card**, lazy loaded when the cat gets within about two nodes. The landmark prop doubles as the preview "from afar".

## 5. Pitfalls

- **Map fatigue (frequent pickers).** A child who goes to the same three places should not walk to them daily. Provide: last place, favorites or recent three, a list view, and tap-to-go. Make the first screen already near their last place (camera and cat start there).
- **Getting lost.** A "you are here" ring and a gentle always-visible compass back to home, an overview zoom (pinch or button), distinctive landmarks per region, no featureless connectors. 22 places on a 1840 x 920 board means regional clusters (north woods, town, sea) so players learn "regions" first.
- **22 places.** Do not make a single chain: use a hub-and-spoke, 4 to 6 regions each with a few places and a clear region entrance; add shortcuts (a ferry, a balloon, tunnels: the SMB3 pipe idea) so the longest trip stays short. Hide or fold places the child has not unlocked; show only the next 1 to 2 locked as silhouettes.
- **Accessibility.** A list view as a full alternative (screen reader labels, large text), colour is never the only cue (shape and icon for locked/done), reduce-motion mode (no bobbing/parallax, instant travel), tap targets about 48 px, hold-free controls, auto-walk for players who cannot steer, and captions for any sound cue. Our own audit is `docs/a11y-audit.md`; check it before building.
- **Load stutter [from our plan].** Area loads take 1.5 to 5 s on weak devices; the map should arrive and show a friendly "walking over" card while loading rather than freeze.
- **Memory.** Keep the map scene separate and dispose it when entering an area; Board and old iPads are tight.
- **Children's data.** Nothing here touches saves; but anything shown on the map from the save (visit counts, jobs done) must go through the existing escaping rules (`escapeHtml`).

## Three design options for our game

### Option A: Walking cat on today's map (small)
Keep the existing pannable map and `GATEWAYS`; add the player's cat as a small token that auto-walks along the roads to the tapped place, with a stick/pad snap along roads. Previews are the existing place cards plus a baked thumbnail.
- **Good:** smallest change; reuses `worldmap.js`, `gateways.js` data and `gamepadnav.js`; no new scene; start-up cost near zero.
- **Bad:** it is a moving marker, not a place you are in; little sense of exploration; the owner's "walk across it" feel is only partly met.
- **Size:** small (about 1 to 2 days of builder time **[guess]**).

### Option B: A small 3D diorama map with a path graph (medium) [recommended]
A new lazy map scene: low-poly continent, water, paths as a graph from `GATEWAYS`, a landmark per place, the cat walking on it (tap-to-travel and snapped stick), arrival stops on a node and opens a baked thumbnail card with name, progress marks (stars, jobs) and "Go". Locks are physical (a closed gate, a fallen log) and open when unlocked. An overview pinch and a list fallback; a "last place" button.
- **Good:** matches the references (walk, stop at a station, mini-preview); progress and locks live in the world; thumbnails are cheap; works with touch, pad and Board.
- **Bad:** a new scene to build, dispose and test; 22 landmark props to model (merged geometry, cheap but real work); thumbnails need a bake script and a staleness test; must fit the lazy-stage budget (aim for 100 kB or less of code and geometry, plus 150 to 300 kB of lazy images).
- **Size:** medium (about 1 to 2 weeks **[guess]**), done in steps: path graph and walk, then landmarks, then previews, then locks and effects.

### Option C: Regional hubs with a mini-map (large)
Break the world into 4 to 6 regional hub scenes (like Kirby's hub towns or Rayman's painting rooms), each with a handful of places as visible doors or gates you walk up to, and a regional overview that is a simple selector (a Celeste-style card per region). Previews are live miniatures at the door (a tiny diorama per door) or animated stills.
- **Good:** strongest sense of place and the best fit for 20+ areas (short walks, no long map); each region can have its own secrets and events; lightest per-scene memory.
- **Bad:** most art and content (5 hubs plus the overview), more tests, the most risk to the freeze (no new places or beauty passes until about 12-20 per the content freeze) and to start-up size; two levels of navigation can slow frequent pickers unless there is a quick travel list.
- **Size:** large (about 3 to 6 weeks **[guess]**).

## Open questions for the owner
1. What exactly does he remember of the Bloogs map (a screenshot or video would settle it)?
2. Must the cat walk on the map, or is a walking token enough for the first release?
3. Should locked places be silhouettes or hidden until near?
4. Is a plain list view (no walking) an acceptable fast path for frequent pickers?

## Sources
- Mario Wiki, Super Mario Bros. Wonder: https://www.mariowiki.com/Super_Mario_Bros._Wonder
- TechRadar review: https://techradar.com/gaming/nintendo-switch/super-mario-bros-wonder-review-sheer-joy-in-video-game-form
- Slant review (search summary; page returned 403): https://www.slantmagazine.com/games/super-mario-bros-wonder-review/
- Game Informer on Wonder's design: https://www.gameinformer.com/2023/10/06/how-super-mario-bros-wonder-pays-homage-to-the-past-as-it-expands-in-new-directions
- Game Developer, SMB3 level design lessons pt 3: https://www.gamedeveloper.com/design/super-mario-bros-3-level-design-lessons-part-3
- Board, Save the Bloogs: https://board.fun/products/bloogs ; FAQ: https://board.gorgias.help/en-US/save-the-bloogs-faqs-4192672 ; listing: https://nextquest.dev/games/save-the-bloogs
- Board console: https://www.engadget.com/gaming/board-is-a-500-board-game-console-with-12-original-titles-223313978.html ; https://www.meeplemountain.com/reviews/board-fun-device/
- Astro Bot (Wikipedia): https://en.wikipedia.org/wiki/Astro_Bot
