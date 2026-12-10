# The Redwood Hollow: a foggy giant-tree grove of log tunnels and a ranger's cabin (design only, 2026-12-10)

Lane E7 (future world planning), job `world-plan-redwood-fog`. Docs and three flat pictures only: nothing in `src/`, `test/`, `features/` or `scripts/` changes. Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck, nothing scary (fog is soft and bright, never dark; no bears; no people shown).

Tags: **[E]** read in code, a doc or a brief this session (file and line named), **(est.)** my estimate, not measured, **[J]** my judgment.
Pictures: `docs/superpowers/specs/img/redwood-fog/{grove,tunnel,cabin}.png`, drawn by `tools/verify/redwood-fog/index.html` with `scripts/record-page.mjs` (the page is tracked; its `.png` outputs under `tools/verify/` are gitignored, `.gitignore:76`). They are flat 2D paintings of mood, composition and sizes, not the game's renderer or final art.

**Owner flags, in one place.** (1) `test/fixtures/ops/lanes.md:6` says "never start these (owner): new worlds or places": this doc starts nothing. (2) The shown name: "Redwood Hollow" sits next to Harvest Hollow (ladder world 1); the id is `redwood`, and I recommend a shown name without "Hollow" (D2). (3) Section 8: a real world is one save step (a `walks.redwood` key and a story record), approved in principle by the lane plan of 2026-12-09. (4) Section 5: a real park-ranger idea is used only as an empty cabin and a lantern; no person.

## 0. Verdict: **build with changes**

**Build it, but not first, and with three cuts.** The cuts: (a) **no new fog system** (reuse the eased-fog pattern, section 4); (b) **the log tunnels are walk-through logs, not a second teleport kind** (section 3); (c) **share a plant kit and a footbridge** with Bamboo Mist instead of drawing them twice (section 2).

Why build:

1. **Scale is the one thing no place has.** Every ground-level place so far is cat-sized trees with a sky. The Treehouse's "giant, friendly oak" is a *village you climb* (`src/world/treehouse.js:2`), and its rim trees are ordinary. A trunk **5 to 6 m across and out of sight in the fog** is a feeling, "how big!", not a mechanic, and it costs almost nothing to draw (columns that fade into fog; section 7).
2. **A log you can walk inside is a real new shape of ground.** The cat has crossed logs (the Jungle's log bridge) and crawled into hollows (the secret tunnels), but never *walked a long, lit, hollow tube and come out in the same place*. It is a quiet, safe, cat-sized adventure (section 3).
3. **The story is small and cheap**: a lost lantern and one tree with a door (section 6), which uses job kinds that exist.
4. **It is cheap and calm.** About 18,000 triangles (est.), lazy chunk about 12 to 16 kB gz (est.), no ride, no climb chain, no new movement state.

Why not first: Hill Path and Bamboo Mist are queued ahead of it on the same "calm, green, misty" ground, and the **fog overlaps Bamboo Mist** (section 2). **Do not build if** (any one): (1) the owner thinks Bamboo Mist's fog plus Woods ferns already covers "foggy forest" (then this is a re-dress, not a world); (2) slice 1's measure shows the log tunnel cannot keep the camera sane (section 3, risk 1) and no fix fits in one slice; (3) the world generator (PR #560, `scripts/newworld.mjs`) has not merged: **neither `scripts/newworld.mjs` nor `src/devworlds.js` exists on this checkout [E, 2026-12-10]**, so the seam would be hand-made; (4) it would push back Harvest Hollow, Bonebrook or the Lake and Fen on the ladder (`2026-12-09-world-build-ladder-design.md:13-22`).

## 1. What it is, in one paragraph

A grove of Pacific-coast redwoods on a fern-carpeted floor, always a bright, soft morning. A pale fog **rises and falls** between the trunks over a minute or two: low, the trunks stand up out of it into pale light; high, the grove closes into a glowing, quiet room with the nearest trunks still clear. A packed-earth trail winds from a creek-side start to a **ranger's cabin** (small, shingled, empty, a lantern hook by the door with nothing on it), over a **footbridge** across a creek. **Fallen redwoods** lie across the floor; two are hollow and the cat walks through them; two have a ramp of roots up to a long flat walk along the back. **Banana slugs** (yellow, soft, slow) are the trail's markers. A small cast of animals only: a banana-slug herd, a Steller's jay, a salamander at the creek, a young deer that drifts in the fog, and a bat-free, owl-free day (nothing nocturnal). The story: the ranger's lantern is lost, and the cat finds it, following the slug trail, and on the way finds **the one tree with a door in it** (section 6).

## 2. What is new against the nearest places, and the overlap (listed plainly)

| | Pines | Woods | Treehouse | Bamboo Mist (designed, branch `world-plan-bamboo-mist`) | **Redwood Hollow** |
|---|---|---|---|---|---|
| What it is | a dark pine forest and swamp, clan territory with a lake and an island (`src/world/pines.js:20-24`) | a clan-territory oak wood with a Great Oak, camp, island (`src/world/woods.js`) | a village in one friendly oak, climbed by perches, bridges and decks (`treehouse.js:2-5`) | a low, wet, hushed bamboo grove with boardwalks and a tea hut (design, section 1) | a **huge-trunk** grove with fog that moves, log tunnels, a cabin |
| Tree scale | pines, cat-sized | oaks, cat-sized | one big oak, ordinary rim trees | stalks, thin | **trunks 5 to 6 m across, tops lost in fog** |
| Light | sun shafts through a dark wood (`pinesshafts.js:1`) | woodland dapple | warm lanterns, a dapple, one light | fixed cool fog, no schedule (Bamboo Mist design, section 2) | **bright, soft fog on a slow cycle**, a few sun shafts |
| Ground | needle floor, mud, a bridge | grass, leaf floor | decks at height | planks over wet ground | **fern floor, fallen logs, a creek and a footbridge** |
| Story | clan arcs, Gathering | clan arcs | Nutmeg, letters, a supper | three silent chimes | **a lost lantern and a tree with a door** |

**What is NEW (the list a builder can check):** (1) the **scale** read (huge trunks, fog-lost tops); (2) the **walk-through hollow log** as a place shape; (3) the **fog that cycles** (rises and falls) rather than a fixed tint; (4) a **fern floor with slugs** as the wayfinding (a trail of small living things); (5) the **cabin plus footbridge** as the one built thing; (6) the **bright** fog mood on a forest (the Pines are dark, the Bamboo grove is cool and grey-green).

**Honest overlaps, and the answer:**

- **Fog with Bamboo Mist.** Both are misty groves. *Answer:* Bamboo Mist is "cool, fixed, short sight lines, very low sound"; Redwood is "bright, **cycling**, long vertical sight lines, birdsong". Whichever is built first writes the fog look; the other reuses it with different numbers. If the owner finds them the same, **build only one** (D1).
- **A footbridge and a creek with Bamboo Mist's boardwalk and stream and the Gorge's stepping stones** (`gorge.js:97-105` as quoted in the Bamboo Mist design). *Answer:* one plank-deck kind exists in the water code; reuse it.
- **A hut with Hill Path's tea house and Bamboo Mist's tea hut.** *Answer:* the cabin is a plain empty ranger's cabin with **no tea, no basket, no ritual**; if both neighbours are built, it is the third "small building", so keep it a **door, a window, a porch and a lantern hook** only, no interior.
- **Forest floor, ferns and moss with the Woods and Pines** (`forestfloor.js`, `pinesFloorTint`, `pinesMossField`, `canopyShade` as imported in `pines.js:19`). *Answer:* **reuse, do not rebuild**; this is a recolour and a denser fern bucket.
- **Sun shafts with the Pines** (`pinesshafts.js:1-9`: one merged non-casting additive mesh of soft tapered tubes, hidden on LOW and LITE). *Answer:* **reuse the module's idea** (a shaft plan from a seeded stream, held still under reduced motion), with warmer colour and fewer shafts, brightest where the fog is low.
- **A hollow tree as a door with the secret tunnels** (`src/tunnelpairs.js`, `src/tunnel.js`; the design `2026-12-07-teleport-doors-design.md` section 3). *Answer:* section 3.
- **A giant tree with a door in it with the Treehouse's great oak.** *Answer:* the Treehouse is a village on a tree; here the door is **a small door at the foot of one trunk** and what is behind it is **a tiny room, not a place** (section 6).

## 3. The signature: the scale of the trunks, and the log tunnels (checked against the secret tunnels)

**D3. The signature moment is "the first trunk": the path rounds a bend, the fog drops, and a single trunk fills the screen. The signature verb is "walk through the log". Recommended: yes to both, and no new verb or movement state.** Reason: the first is a camera and fog beat (free, section 4); the second is ordinary walking in a place that has a roof.

**The log tunnel.** A fallen redwood, **2.4 m across and about 14 m long**, hollow, open at both ends, a floor at least **1 m wide**, a roof about **1.9 m** over the cat, **lit** at both ends and by 2 or 3 knot holes ("a window in the wall", `tunnel.png`). Two of four logs on the map are hollow. The other two are *walk-along* logs (a ramp of roots, a flat top about 1.2 m wide, **no gap, no jump chain**, a railing of branch stubs at the one drop-off). Hand-placed, like every other world's logs.

**Checked against the secret-tunnels design** (`src/tunnelpairs.js`, `src/tunnel.js:31-47`, `2026-12-07-teleport-doors-design.md` section 3):

| | Secret tunnel | Redwood log tunnel |
|---|---|---|
| What it does | a **teleport**: crawl in at one place, pop out in another place far away | a **walk-through**: in one end, out the other end of the same log, **the same place** |
| Look | a **dark** cat-sized hole, plugged until both places are hers (`tunnel.js:85`) | **lit**, wide, open at both ends, never plugged |
| Found how | a small animal pops out and ducks back (a cue) | seen from the trail; no cue needed |
| Table / cap | `TUNNEL_PAIRS`, 4 pairs, cap 6, one end per place | none: logs are part of the place's plan |
| Look word | the `log` end already exists at the River bank (`tunnel.js:40`) | not a tunnel end; it is a prop |

**Recommendation (D4): keep them apart.** No log of the grove is a `TUNNEL_ENDS` row, and the game never calls a redwood log a "tunnel" in a word (the words say "the long log"). Reason: a child who learns "dark hole means a secret journey" must not meet a lit log that does nothing, or the reverse. **A later option, not in these slices:** one *real* secret-tunnel end in the redwood grove (a gap under a great root, the `roots` look already exists, `tunnel.js:42`) pairing it with the Pines (the same forest family), as a **separate PR** that follows the secret-tunnels rules (cap 6, one end per place, never between neighbours), and it must be **dark and small** so it reads as a different thing from the lit log.

**Risks for the log (what slice 1 must measure, not guess):**

1. **The camera.** A third-person camera behind a cat inside a 2.4 m hollow tube will clip the log. The game already hides overhead things that block the view (`src/world/viewfade.js`, used by the Treehouse: `treehousefade.js:1-12` fades leaves, huts and the great trunk). **[verify in slice 1]** that the log's near wall can be a view-fade piece; `viewfade.js` was **not read** this session. If it cannot, the fallback is a **half-pipe**: the log is a trough open at the camera's side. This is the "do not build" trigger in section 0 if neither works.
2. **A roof over the cat.** The Treehouse notes "NO real `ground.ceil`" (`treehouse.js:7`). The log's roof is **drawn only**; the cat never needs a ceiling because the log's floor is the ground and the walls are colliders at its sides.
3. **Stuck cases.** Both ends are open and 1 m wide; the flood-fill test (section 9) proves any floor cell reaches the grove.

## 4. Fog: how it rises and falls, and never goes dark

**D5. One scene fog, eased each frame, plus two or three soft fog cards. No volumetric pass, no post-process.** Recommended: yes. Reason: the precedents already do this.

- `src/world/builder.js:533`: `scene.fog = new THREE.Fog(horizon, 40, 130)`, from `applySky`; a place can set its own near and far (the Jungle passes `fogNear`/`fogFar`, `jungle.js:29`).
- `src/world/crystalalive.js:163-168`: the cave **eases the fog colour a little each frame** (`fogNow.lerp(fogTo, reducedMotion ? 1 : 1 - Math.exp(-dt * 1.4))`, then `scene.fog.color.copy(fogNow)`), "also with reduced motion: it is only a colour".

**The Redwood fog** is the same idea on distance: a place `update(dt, t, catPos)` sets `scene.fog.near` and `scene.fog.far` from a slow function of the walk's own time `t` (a sine of about 90 s, plus a small shift where the cat stands near the creek), the Dune and Hill Path "walk's own second" method (`hill-path-design.md:73`: "eased by the walk's own second (no real clock)"). Low fog: `near` 22 m, `far` 85 m (the tops show). High fog: `near` 6 m, `far` 38 m (a glowing room). (All **(est.)**, tuned from pictures.)

**Never dark, by rule (and a test):** the fog colour is a pale warm white (about `#eef0e0`); `far` is never under 35 m and `near` never under 5 m, so the cat, the path and the next trunk are always clear; the "blue hour" of the Hill Path does not exist here; no `PointLight`. The **three fog cards** (huge soft quads low between trunks, additive, slowly drifting) are **hidden on LOW and LITE** (the Pines' `isLowTier` pattern, `pinesshafts.js:15`) and **held still under reduced motion**, where the fog sits at its mid value. Cost: 0 extra post-process draws, at most 3 transparent draws.

**First-trunk beat:** at the one spot on the trail (a bend), the fog starts high and eases low as she rounds it, so the nearest trunk appears. **Not a cutscene, not a lock, just a weather curve tied to where she stands.**

## 5. The place (picture: `grove.png`)

**Size and shape (D6): a box about 100 x 80 m (est.), one long trail, no dead ends but the cabin's porch.** For scale, the Jungle is 88 x 76 m, the Reef 96 x 84 m, Snowville 80 x 72 m [E, as quoted in the Hill Path and Bamboo Mist designs]. Trunks need space, so the box is a little roomier than Bamboo Mist's 84 x 66 m. A walk from start to cabin is about **150 m**, **under 4 minutes** at her walking pace.

**Layout, north up (north is -z):** the trail starts at the **creek landing** in the south-west (a flat spot, a post with a faded trail map that is a picture, no words), runs east through the **Big Trees** (5 giant trunks, 4 to 6 m across, with ring paths a cat can circle), forks at a **slug meadow** of ferns, crosses the **footbridge** (a plank deck 1.6 m wide, two log rails) over a creek, passes the **two hollow logs** and the **two walk-along logs**, and ends at the **ranger's cabin** in the north-east clearing. A **side path** goes to the door tree (section 6). **Allowed things:** `redwood` trunk, `fern`, `slug`, `log`, `cabin`, `bridge`, `lantern` (the quest item), `tree door`, `stump`, `sorrel` (the clover-like ground plant, tinted only), nothing else without a picture check.

- **Trunks.** 24 giant trunks plus about 30 far silhouettes. A giant trunk is an **8-sided tapered column** with a root flare, the first 14 m drawn solid and the rest fading into fog above (the fog's `far` hides the top). About 110 triangles each, one merged bucket, **a collider on the trunk's base** only. Far silhouettes are flat tall cards, 2 triangles each, in the fog colour.
- **Ground.** One vertex-coloured heightfield (the Reef's and Snowville's pattern, `hill-path-design.md:50`), gentle relief under 0.5 m so the frozen flat-trace fixtures are untouched [J].
- **Ferns and moss.** About 800 fern fronds in one instanced bucket and the Woods' floor mesh reused (`forestfloor.js`); **sorrel** and **moss** as vertex tints.
- **Creek.** A 2 m wide shallow creek (the Woods' and River's `createWater`, `woods.js:5`), **ankle deep, a 1.6 m bridge**, **no swimming**; the paws that wade it are fine (the Jungle's "she wades across (shallows ... NO swimming)", `jungle.js:3`).
- **Cabin.** One small shingled cabin, 5 x 4 m, a porch, a door, a lit window, an **empty lantern hook**; no interior; about 1,200 triangles merged (section 7).
- **Sound.** A jay, the creek, wind high up, drips, slug-quiet footfalls; no night sounds; **low and calm** (the Dune and Canyon docs' rule that nothing can startle).

## 6. The story (picture: `cabin.png`, `grove.png`)

**D7. The arc: "The ranger's lantern" and the tree with a door. Recommended: yes.** Reasons: it has a clear small goal, a place to look, a reveal and no enemy; **and it matches what these two players like**, a girl of 11 who loves Warrior Cats' secret places and a boy of 9 who likes finding things [E, `whisker-walk-players.md`: she loves Warrior Cats; the spec's anti-goals are written around them].

**The set-up:** the cabin's lantern hook is empty. A small Steller's jay hops on the porch rail and flies up the trail, then waits; the cat follows (kind `follow`). **No ranger is shown**: a pencil-drawn note pinned inside the window (a picture of a lantern, no words) says "someone lost this".

**The jobs (data rows, the Gorge's and Hill Path's pattern, `gorge.js:41-171`; kinds from `src/jobs/kinds.js`):**

1. **Follow the jay** (`follow`, `kinds.js:63`): it flies from the cabin to the slug meadow and **waits when she falls behind** (the Snowville robin's rule), never faster than a walk.
2. **Follow the slug trail** (`search`, `kinds.js:74`): five slugs have each slid a little way from a hiding spot along the trail; touching each (a find, not a dig) lights the next; no timer. **The slugs are the guide**, so there is no goal arrow.
3. **Carry the lantern home** (`carry`, `kinds.js:55`): the lantern is lying in a root hollow; pick it up (`grab`), carry it to the cabin's hook; **no spill, no timer, no fail**.
4. **Needs-two (optional): two cats hold a heavy fern frond aside** so the lantern can be pulled out of a small crevice. Uses the `calm` moment (`needstwo.js`) with the frond as the drawn payoff; alone, it gives up kindly after 90 s (`needstwo.js:11`, "nobody is ever stuck"); behind `?needstwo=1`.

**The one tree with a door (the reveal).** After job 3 the jay lands on a trunk at the end of the side path: a **small round door at its foot, painted pale green, no knob, no writing**. It opens by itself when she brings the lantern near; behind it is a **tiny lit room** (a drawn alcove 2 m across, a lit lantern shelf, a rug, a slug asleep on a cushion), **not a separate place**, not a teleport, not the secret-tunnel thing, and the jay's feather is a keepsake in the album's postcard. **Why a tiny room and not a world:** it keeps the save at one place (section 8) and keeps the log tunnels the only "inside" shape.

**Arc ending:** she hangs the lantern, the fog goes golden for a minute at the end (a fog colour nudge, still bright), the jay sings. **Told in a walk, not saved** (the Dune and Hill Path pattern: each walk begins with the story fresh), **except** the one story record in section 8 that remembers she found the door.

**No scary, by rule:** no bear (no animal with claws is shown but the cat), no thunder, no dark, no being lost, no night, no spider; the deer is shy and goes away if she runs, never chases.

## 7. Size, triangles and budget

**Shape budget** (`docs/new-world.md` names the budget kinds: `"area"` the ordinary ceiling, `"staged"`, `"garden"`; ceilings in `scripts/buildjson.mjs`). Facts: area ceiling `AREA_GZIP_CEILING_KB = 110`; a staged world 65 per stage, 150 in all (`2026-12-09-world-build-ladder-design.md:56`); start-up recorded 625.93 kB, ceiling 720 (`hill-path-design.md:114`, `buildjson.mjs:28-37`, quoted). The budget row is `test/fixtures/area-budgets.json` (meshes, casters, triangles; the Treehouse's row is the closest in kind, at 6 meshes / 2 casters / 63,500 allowed after two beauty rounds, `area-budgets.json:145-149`).

| Thing | Triangles (est.) | How |
|---|---|---|
| Ground heightfield | 0 extra | vertex colours |
| 24 giant trunks (110 each) and 30 far cards | about 2,700 | 1 merged bucket + 1 card bucket |
| 800 ferns | about 3,200 | 1 instanced draw |
| 4 fallen logs (hollow ones with an inside) | about 3,200 | 1 merged bucket |
| Cabin, footbridge, lantern hook | about 2,200 | 1 merged bucket |
| Creek, moss, sorrel, small things | about 1,800 | vertex tint and one water mesh |
| Sun shafts and 3 fog cards | about 300 | 2 non-casting meshes |
| Creatures (jay, deer, salamander, slugs, the cat's friends) | about 1,800 | creatures |
| **Total** | **about 15,200, call it 18,000 with margin** | **(est.)** |

**Target: under 30,000 triangles, 7 meshes, 3 casters, 0 post-process draws.** (The trunks cast; ferns, shafts and cards do not.) **Chunk:** about **12 to 16 kB gz** (est., measured in slice 1), a plain `AREA_LOADERS` row (`areas.js:56` shape) and an entry-module row (`areas.js:106`); **not staged** unless slice 3's story pushes it past 90 kB, which is unlikely. **Start-up growth: 0 kB**; the shared edits (`edition.js` one line, `itemmeshes.js` one lantern, maybe `needstwo.js`) are tiny and `npm run headroom` decides (the owner's 720 kB ceiling is not for raising).

## 8. Save cost, switch, manifest and editions

**Save cost: one step, and it is approved in principle.** A real world needs `walks.redwood` in `defaultState().walks` (without it the walk count becomes `NaN` for good, `docs/new-world.md`, "The hand tables the test checks") and a story record `redwood` in `STORY_PLACE_IDS` (`src/placestory/save.js`). Both are in the **Map set** and **Story set** of the ladder (`world-build-ladder-design.md:42-46`). The lane plan of 2026-12-09 **approves a new world's area id, story record and save keys in principle** (one step per PR; HQ reviews and merges, `world-build-ladder-design.md:93-95`). `SAVE_FORMAT` on this checkout is **12** (`src/saveformat.js:10`), so the step is "whatever `main` is when the PR merges, plus one" (ladder rule 3); no number is reserved here. **The flagged slices (1 and 2) save nothing** (a dev switch and no catalogue row, the Skyreach pattern, `world-build-ladder-design.md:27`); only the **map** slice and the story record need the step. The recorded flat-trace fixtures (`test/fixtures/flat-trace.*.json`) stay byte-identical: no flat-ground physics change.

| | Value | Why |
|---|---|---|
| Area id | `redwood` | grep of `docs/superpowers/specs` found no `redwood`, `sequoia` or `giant tree` (brief, 2026-12-10); no clash with a gate look or a water id (ladder section 4 lists `hollow`, `canal`, `lake`) |
| Story record | `redwood` | one record: "found the door in the tree" (a number or a flag; the shape is the builder's choice in slice 3) |
| Switch | `?redwood` | one per world, named for its id (ladder rule 5) |
| Editions line | `place-redwood` | all editions `flag`, swift `missing`, like `place-hillpath` (`hill-path-design.md:107`); `test/editions.test.js` fails without it |
| Catalogue ids besides the area | a found outfit and keepsake (names only: "Jay Feather", "Lantern Charm"), **no ids yet** | choose ids that cannot be confused with shipped ones (ladder section 4, last row) |
| Region | not decided (D8): `wild` fits | `src/regions.js` |

**Manifest.** One row in `features/worlds.json` and the hand tables `docs/new-world.md` lists (`test/worldmanifest.test.js` checks them).

## 9. Slices (weights as in the Hill Path doc: 1 = about a day, 2 = two days, 3 = three to four days)

Each slice is one pull request behind `?redwood` (default off) with a picture sheet; slice 1 is a **seam** (rule 1 of the ladder: first PR is only the generator's output), then the work stays in `src/world/redwood*`, `src/jobs/places/redwood.js`, `src/placestory/redwood/` and its own tests.

| Slice | What | Weight | Needs the owner |
|---|---|---|---|
| **0. Seam** | the generator's run (`scripts/newworld.mjs`, PR #560; if still unmerged, the hand-made seam), `features/worlds.json` row, editions line, budget row, a stub floor | 1 | no |
| **1. Layout** | `src/world/redwood.js` plan and builder: heightfield, 24 trunks and far cards, the trail, the creek and footbridge, the four logs (the hollow ones with the camera fade, section 3 risk 1), cabin shell, the **fog curve** (section 4), the sun shafts, the flood-fill tests. A walk, nothing alive. | **3** | the look check (pictures) |
| **2. Life** | the jay, deer, salamander, slugs; ferns' sway, fog cards, creek, sound; reduced motion and the phone pass | **2** | the look check |
| **3. Story** | the four jobs and the arc; the lantern item (`itemmeshes.js`); the door tree; words in both word sets (`phrase()`, `docs/new-world.md`); the bot-walk test; **the map slice: `walks.redwood` and the story record (one save step)** | **3** | the save step (approved in principle; HQ merges after its trap check) |

Total about **9 days (est.)**, S to M. **Tests (in `test/redwood.test.js`, a new area, not a beauty pass, `CLAUDE.md` "Rules"):** (1) **never-stuck flood** on 0.25 m cells from the start: every free cell reaches the cabin and **both ends of every log**; the trail is at least **2 m wide**; (2) **log floors never narrower than 1 m** and each hollow log's two ends open; (3) **fog bounds**: `near` >= 5 m and `far` >= 35 m for every `t`, the colour above a fixed brightness (never dark); (4) **no `PointLight`**, no new scene light; (5) **the whole walk simulated** (a bot over the follow, search, carry): bounded time, 200 seeded random walks always on a free spot; (6) **allowed-prop list** (section 5) and **no person kit loaded**; (7) **words lint over both word sets** (no series words, nothing scary); (8) **budget row** and chunk under the ceiling; (9) **a picture sheet** for the owner at each slice end, phone view included.

## 10. Decisions for the owner

- **D1. Build or not:** recommend **build with changes, after Hill Path and Bamboo Mist's fog look exists** (or, if the owner would rather only one misty forest, build this one and drop Bamboo Mist; it is the less alike of the two to every other place because of the scale). **Likeliest to change.**
- **D2. The shown name.** "Redwood Hollow" is too near *Harvest Hollow*; recommend **"The Redwoods"** or **"Fogwood"**; the id stays `redwood`. **Likeliest to change.**
- **D3. The signature is scale plus the walk-through log**, no new verb: recommended.
- **D4. Log tunnels are not secret tunnels** (lit, same place, no `TUNNEL_ENDS` row; the words say "the long log"); a real dark root tunnel to the Pines is a separate later PR: recommended.
- **D5. One eased scene fog plus at most three cards**, never dark: recommended.
- **D6. About 100 x 80 m, a 150 m trail, 24 trunks:** recommended starting values.
- **D7. The story: the ranger's lantern, the jay, the slug trail, the door tree (a tiny room, not a place), no person shown:** recommended.
- **D8. One save step in slice 3** (`walks.redwood` and the story record `redwood`), region `wild` (to confirm): approved in principle by the lane plan; the flagged slices save nothing.

## 11. Attacks and answers

1. **"This is Bamboo Mist with bigger trees."** [J] Partly, and section 2 says so. What is not shared: the scale, the cycling bright fog, the walk-through logs, the story. If the owner finds that too close, D1 says build one.
2. **"A tube the camera cannot see into."** [J] The honest risk (section 3, risk 1); the answer is the view-fade seam the Treehouse already uses, then the half-pipe fallback; slice 1 proves or stops it.
3. **"Giant trees mean a lot of triangles."** [J] No: an 8-sided column with fog on top; the whole place is about 15,000 to 18,000 (est.), the Treehouse 63,500 allowed.
4. **"Fog could be scary."** [J] Section 4's bounds (near >= 5 m, far >= 35 m, pale, no dark phase) are a test, not a mood.
5. **"A door in a tree is the Treehouse again."** [J] The Treehouse is a village you climb; the door here is a tiny lit alcove, with no deck, no stairs and no extra place.
6. **"Privacy and security."** No player text, no network, no HTML interpolation, no storage beyond the walk count and the one record. Nothing touches Supabase.
7. **"Did you verify?"** **Read this session:** `CLAUDE.md`, `docs/new-world.md`, the ladder, Hill Path and Rock Canyon designs, the teleport gates and teleport doors designs, the Bamboo Mist design (from its branch), `src/tunnelpairs.js`, `src/tunnel.js` (ends and solids), `areas.js` (loaders), `pines.js` (header), `pinesshafts.js`, `crystalalive.js:150-185`, `builder.js:520-545`, `treehouse.js` and `treehousefade.js` (headers), `jungle.js` (header), `kinds.js:55-66`, `src/saveformat.js:10`. **Not verified:** `viewfade.js` (whether a hollow log can use it), the climbing rules for a log's back, whether a banana-slug prop exists (no slug mesh found by a text search, only the Jungle's banana *plants*), the exact chunk size, every triangle number (all estimates), and every real-world fact about redwoods or banana slugs (nothing in a story line; any postcard fact is to be checked against a reliable source before use).
