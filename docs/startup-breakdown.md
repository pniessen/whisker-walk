# Start-up size, module by module (2026-12-06, review E)

**Today** (2026-12-17, `main` at `79624605d`): start-up builds at **619.3 kB gzipped** of the 720 kB ceiling (100.7 kB free); the record in
`test/fixtures/startup-kb.json` is 619.16, and `test/lazybuild.test.js` fails a build more than 0.5 kB above it. Everything below the
"Top 15 now" table is a dated snapshot: each section's figures are as measured then, not today. Diets 3 to 6 all still hold (checked
in `docs/reviews/2026-12-17-startup-breakdown-doc.md`).

### Top 15 now (gzip kB, measured 2026-12-17 at `79624605d`)

| # | kB | Module |
|---|---:|---|
| 1 | 92.7 | three/build/three.core.js |
| 2 | 71.2 | three/build/three.module.js |
| 3 | 11.6 | src/clanphrases.js |
| 4 | 9.7 | src/cat/hats.js |
| 5 | 7.5 | src/cat/foundneck.js |
| 6 | 5.7 | src/game/walk.js |
| 7 | 5.3 | src/cat/animator.js |
| 8 | 5.2 | src/propsets.js |
| 9 | 5.1 | src/cat/model.js |
| 10 | 5.0 | src/ui/dressingroom.js |
| 11 | 4.3 | src/cat/tufts.js |
| 12 | 4.3 | src/colony.js |
| 13 | 4.1 | src/cat/face.js |
| 14 | 4.1 | src/cat/hen.js |
| 15 | 4.0 | src/cat/limbs.js |
three.js is 164 kB of the 619 (26%). Biggest of the repo's own modules: `clanphrases.js` (11.6), then the accessory trio
`hats`, `foundneck`, `backitems` (21.0 together). The 40-row table further down is the 2026-12-06 snapshot.

Start-up is one chunk (`assets/index-*.js`, the entry and everything it imports statically). At `84d0fe41` it was
**702.15 kB gzipped** of the 720 kB ceiling. After the claw-back below it is **690.99 kB** (11.16 kB less).

## How it was measured

`npx vite build --sourcemap --outDir <scratch>`, then each byte of the minified chunk is attributed to the source file
its source-map segment points at, and each file's share of the chunk's gzip size is taken in proportion to those bytes.
It is an estimate (gzip shares are not additive), good to about 0.1 kB per module, and the totals add up to the chunk's
real gzip size. To repeat it: build with `--sourcemap`, decode `mappings`, sum segment lengths per source.

## Top 40 before the move (gzip kB, snapshot of 2026-12-06 at `84d0fe41`)

Many of these have since left start-up or been split (see the diets below).

"First frame" = needed to draw the launch screen; "first walk" = needed when Start is pressed (the place's own chunk is
fetched then, but anything the walk machinery imports statically is already in start-up).

| # | kB | Module | What it is | Needed |
|---|---:|---|---|---|
| 1 | 94.7 | three/build/three.core.js | three.js core | first frame (hero cat) |
| 2 | 72.6 | three/build/three.module.js | three.js renderer | first frame |
| 3 | 23.4 | src/world/builder.js | terrain, water and deck queries every mover uses | first walk |
| 4 | 19.4 | src/ui/homebase.js | the launch screen and every sheet's controller | first frame |
| 5 | 16.2 | src/cat/model.js | builds the cat | first frame |
| 6 | 15.9 | src/progression.js | save, catalogue, sanitizers | first frame |
| 7 | 12.0 | src/cat/hats.js | hat and head-gear drawing | first frame if worn |
| 8 | 11.0 | src/clanphrases.js | the word table | first frame |
| 9 | 10.5 | src/world/plants.js | shared tree and plant builders | first walk |
| 10 | 8.2 | src/cat/animator.js | cat animation | first frame |
| 11 | 6.7 | src/main.js | boot wiring | first frame |
| 12 | 6.6 | src/game/interactions.js | walk interactions | first walk |
| 13 | 6.6 | src/cat/foundneck.js | found neck wear | first frame if worn |
| 14 | 6.5 | src/cat/backitems.js | back items | first frame if worn |
| 15 | 5.9 | src/game/session.js | walk session | first walk |
| 16 | 5.8 | src/ui/dressingroomview.js | dressing room controller | first frame |
| 17 | 5.6 | src/world/rocks.js | shared rock builders | first walk |
| 18 | 5.4 | src/game/walk.js | walk lifecycle | first walk |
| 19 | 5.3 | src/propsets.js | shared props | first walk |
| 20 | 5.0 | src/ui/dressingroom.js | dressing room model and HTML | first frame |
| 21 | 4.5 | src/fightcam.js | fight camera | first walk |
| 22 | 4.3 | src/colony.js | colony rules | first frame (menu tile) |
| 23 | 4.3 | src/cat/tufts.js | tufts and fur detail | first frame |
| 24 | 4.2 | src/cat/face.js | cat face | first frame |
| 25 | 4.2 | src/cat/hen.js | cat and hen fight pose parts | first walk |
| 26 | 4.0 | src/nametag.js | name tags | first walk |
| 27 | 4.0 | src/cat/limbs.js | cat limbs | first frame |
| 28 | 3.9 | src/render/grass.js | grass | first walk |
| 29 | 3.7 | src/world/warehouselook.js | shared hash and look helpers | first walk |
| 30 | 3.7 | src/ui/colonypanel.js | My clan sheet, news, start button | first frame (part) |
| 31 | 3.6 | src/render/water.js | water | first walk |
| 32 | 3.2 | src/render/textures.js | textures | first walk |
| 33 | 3.2 | src/world/pathribbon.js | path ribbons | first walk |
| 34 | 3.2 | src/critters.js | critters | first walk |
| 35 | 3.2 | src/game/avatar.js | avatar updater | first walk |
| 36 | 3.1 | src/ui/territorymap.js | the world map's drawing | first frame (Places sheet) |
| 37 | 3.1 | src/game/netevents.js | co-walk events | first walk |
| 38 | 3.0 | src/cat/scarmesh.js | scars | first walk |
| 39 | 3.0 | src/ui/hud.js | walk HUD | first walk |
| 40 | 3.0 | src/treefade.js | tree fade | first walk |

Three.js was 167 kB of the 702 (24%); the repo's own code was the rest, spread over about 430 modules.

## What moved (all behind `src/ui/sheetseam.js`, one lazy chunk `sheetkit`, 8.7 kB gzipped on 2026-12-06; more sheets have joined it since)

Only home sheets that are one tap away from the Menu and are drawn only while open:

| Moved | Why it was safe |
|---|---|
| `src/journal.js` and every place's page-word table it pulls in (`reefpages`, `crystalpages`, `moonpages`, `marketpages`, `lighthousepages`, the Snowville, Treehouse, Jungle and Greenhouse pages, `placestory/journalpage`) | drawn only by the Journal sheet; the word tables are also imported by lazy place chunks, so they now sit in a shared lazy chunk |
| `src/foundwear/journal.js` | the Journal's "Things to wear" page |
| `src/redeem.js`, `src/redeemcodes.js` | the Gift code sheet; the redeemer is made on the first submit |
| `src/ui/mappan.js` | the Change place map's pan and pinch, attached after the map is drawn |

Start-up fell from 702.15 to 690.99 kB. A player can notice one thing: the first time the Journal, the Gift code or the
map's pan is used the chunk may still be arriving, so the Journal and Gift code sheets show "Opening..." for a moment and
the map pans a moment after it appears. The kit is fetched as soon as the Menu, For grown-ups or Change place is shown (and
once when the browser is idle after home is first shown), so on any real connection it is already there when a tile is tapped.

## Next candidates (as listed on 2026-12-06; each is a real change, not a free move)

- Done since: the My clan sheet's drawing (`renderColonyHtml`, `renderPairingHtml`, `renderTradesHtml`, then in
  `src/ui/colonypanel.js`) is now in `src/ui/colonysheet.js`, in the `sheetkit` chunk.
- `src/ui/catbuilder.js` (1.7) and `src/ui/visitcelebration.js` (2.2): called synchronously from the dressing room and the
  visit flow.
- `src/cat/hats.js`, `foundneck.js`, `backitems.js` (about 25 kB together): needed only on a cat that wears them, but
  `buildCat` is synchronous and used everywhere, so lazy loading needs an "accessories arrived, rebuild" seam. The largest
  prize left, and the riskiest.
- Mostly done since (diets 3 to 6): the walk engine (`game/walk.js`, `interactions.js`, `session.js`, `fightcam.js`,
  `builder.js` and friends, about 90 kB then). `walk.js` itself is still a static import of `main.js`.

## Diet 3 (2026-12-06): the world kit and the perf readout

Start-up went from **690.09 kB to 630.81 kB** (59.3 kB less); the build's own gzip of the entry file went 694.1 to 635.7.

The cause was one seam, not many modules. `src/world/builder.js` re-exports the tree, rock and interior builders
(`plants.js`, `rocks.js`, `interiors.js`) and every place chunk imports it, so all of it sat in start-up. Start-up code only ever
used a handful of things from it. Those now come from small leaf modules, and `builder.js` and everything under it moved into one
shared lazy chunk (the **world kit**, about 58.6 kB gzipped, fetched once, together with the first place the player walks in):

| Moved out of start-up | How |
|---|---|
| `builder.js`, `plants.js`, `rocks.js`, `interiors.js`, `warehouselook.js`, `rockrelief.js`, `rockshade.js`, `dressing.js` | start-up modules no longer import them |
| water queries (`waterClearance`, `nearestDry`, ...) | start-up imports them from `world/water.js`, where they always lived (`builder.js` still re-exports them for the place chunks and the tests) |
| `hash01`, `SWAY_TREE` | `world/hashmath.js`; `builder.js` re-exports them |
| `softenFoliageNormals` | `world/softnormals.js` (so `builder.js` no longer imports `plants.js` for it) |
| `path()`, `puddle()`, `plankBridge()`, `tree()` (called by `pathribbon.js`, `borderpost.js`, `walklook.js`, `lake.js`) | `world/builderlate.js` calls through `world/builderhooks.js`, which `builder.js` and `plants.js` fill when the kit loads, before any place is built. Under vitest the kit is imported at once |
| the perf readout (`ui/perfhud.js`, about 1.5 kB) | `ui/perfhudlazy.js`: off for children, fetched only with `?perf` or the Settings box |

Budgets: `scripts/buildjson.mjs` counts the kit once (`WORLD_KIT_GZIP_CEILING_KB`, 65) and not inside each place's own ceiling,
which is as before for what a place adds. A player notices nothing: the kit rides along with the place chunk the first walk
already waits for (one extra file, fetched in parallel by the module preload). **A start-up module must never import `builder.js`,
`plants.js`, `rocks.js` or `interiors.js` again**: use `water.js`, `hashmath.js` or `builderlate.js`.

## Diet 4 (2026-12-08): the walk's dressing, critters, corner map and chat

Start-up went from **645.83 kB to 622.02 kB** (23.8 kB less; 98 kB under the 720 kB ceiling).

**The record had been stale.** `test/fixtures/startup-kb.json` still said 693.97 kB although `main` built at about 646 kB: diet 3's
lower figure was lost in a merge, and diet 2 then recorded its saving against the old number. The test allows anything under the
record plus 0.5 kB, so for that time it could not have caught about 48 kB of growth. This diet set it to 622.02. **After a merge, compare the
record with what `npm run build` prints.**

| Moved out of start-up | How |
|---|---|
| the ground's dressing and goals (`game/walkdress.js`, `render/grass.js`, `ambient*.js`, `fishjump.js`, `world/pathribbon.js`), the critters, quest and secrets (`game/walkcritters.js`) | `game/walkscenery.js` |
| the corner map (`ui/minimap.js`, already lazy in `walklive.js`, but it held the grass and ambient modules once they left start-up) | moved from `walklive.js` to `walkscenery.js` |
| the walk's chat (`game/walkchat.js`, `walknet.js`, `chatbubble.js`, `ui/chatwheel.js`, `catreplies.js`) | `game/walksocial.js` |

Both are walk chunks like the other four: `world/areas.js` fetches them beside the place (`life.walk`) and `startWalk` reads them
there, so there is no new wait point and no late arrival. The first walk's download is about 27 kB larger, in parallel with the place.

Not done then: `game/walkrival.js`, because the role quests' own download would have gone over its 30 kB ceiling. Done in diet 5.

## Diet 5 (2026-12-08): the rival cats, intruders and fight camera

Start-up went from **624.5 kB to 607.61 kB** (16.9 kB less; 112 kB under the 720 kB ceiling).

| Moved out of start-up | How |
|---|---|
| the rival border and patrol, mark contest, intruders, clan fight's record, fight camera, tree fade (`game/walkrival.js` and what only it imports) | a seventh walk chunk, fetched beside the place like the other six |
| the strip tiles (`render/striptiles.js`) | from `walkextras.js` to `walkrival.js`: they read the fight camera's tree shapes, and `walkextras.js` would have been 32 kB |
| two helpers that held whole modules in start-up | `chaseallowed.js` and `sheettop.js` are leaves; `rivalcats.js` and `fightcam.js` re-export them |

**The role quests are two downloads now.** `rolequest/index.js` is the runner (20.4 kB, with the medicine cat's, elder's and
queen's deeds); `rolequest/seniordeeds.js` is the deputy's and leader's deeds and the intruder routes only they read (14.4 kB beyond
the runner, which `storyDownloads` in `scripts/buildjson.mjs` subtracts). Both are fetched together before the controller is built.

The tightest ceiling after this was the new `walkrival.js` chunk: 28.5 kB of 30.


## Diet 6 (2026-12-10): what startWalk builds with, and the session field notes

Start-up went from **623.8 kB to 608.7 kB** as built (15.1 kB less); the record in `test/fixtures/startup-kb.json` was 625.93.

| Moved out of start-up | How |
|---|---|
| startWalk's own blocks (the cat, look, cast, props, encounters, finish, ghosts), the teardown, the shadow fit, the dusk look, sky and what only they import | `game/walkcore.js`, an eighth walk chunk beside the place's; `walk.js` makes the teardown at the first walk's start |
| the one-line descriptions of the 210 walk session fields (about 5.5 kB of text no player reads) | strings in `game/session.js` became comments |
| the critters, quest and secrets | from `walkscenery.js` to `walksocial.js`, for the scenery chunk's 30 kB ceiling |

**Left in start-up on purpose:** `walksession.js` (water surfaces), `walkareas.js` (traversal rules) and `walkbuild.js` (wind).
Moving them out took 11 kB more, but places count those as their own download once they leave start-up, and the Greenhouse,
the Old House and the Crystal Cave are at their ceilings. The next diet has to make room there first.
