# Chimney Valley: a Cappadocia-inspired valley, cave houses and a morning of balloons (design only, 2026-12-10)

Lane E7 (future world planning), job `world-plan-cappadocia-valley`. Docs only: nothing in `src/`, `features/`, `scripts/` or `test/` changes. Source: the ideas pack names the gaps this fills (`docs/research/2026-12-08-world-pack-ideas.md:34-40`, section 1.3: biomes, verbs, times of day). It is not one of the ten ranked packs, so it has no research score; the Distinct and Value figures below are mine. Players: two children, gentle, no fail screen, no way to be stuck. Tags: **[E]** read in code or a doc this session (file named), **[J]** my judgment, **(est.)** an estimate to measure. Pictures: `tools/verify/cappadocia-valley/{plan,morning,lane,tie,ride}.png` (gitignored; the page `tools/verify/cappadocia-valley/index.html` is in git and re-makes them, see section 12). They are flat 2-D paintings of composition and sizes, not the game's renderer, cats or final art. `.superpowers/PLATFORM.md` is not in this checkout, so no generator plan was read; `docs/new-world.md` was used for the tables.

Working name **Chimney Valley**, working area id `chimneyvale`. (The real region that inspired it is not named anywhere a child sees; section 8 says why.)

## 1. The world in one paragraph

A pale, soft-rock valley, 96 x 84 m, where wind and rain have left tall cone-shaped rock chimneys standing in the grass and apricot orchards. Round doors and little windows are cut into the cones; a wall of pigeon-house holes runs down the west side with a few doves tucked in; a winding lane links a tiny bakery that smells of warm bread, a pottery yard with a kiln and rows of pots, a village well and, in the north-east, a broad launch field. Every morning at first light the balloon keeper lays out six baskets and a fleet of hot-air balloons lifts off one by one. This morning one basket's lines have come loose. The cat walks to the field, finds which one, and ties it down in a gentle tap-and-carry loop of three little knots; as thanks the keeper lets her step into the low basket for a slow, tethered lap about five metres up, with the valley spread out below in morning mist. Nothing falls, nothing is lost, nothing is timed.

## 2. Overlap check (done 2026-12-10) and what makes it different

**Grep.** `grep -rilE "cappadocia|fairy chimney|cave house" docs ~/tripq-laptop/briefs`: the only hit is this job's own brief. No spec, research note or brief mentions fairy chimneys or cave houses. `grep -rin balloon docs/superpowers/specs ~/tripq-laptop/briefs docs/research` finds five unrelated kinds of hit, none a valley or a ride:

| Hit | What it is | Why it is not this |
|---|---|---|
| **Juniper's balloon**, the World Tour's travel moment (Paris `2026-12-09-paris-design.md:105-108`, Pyramids `:82`, Arches `2026-12-10-arches-design.md:32,140`, Australia `2026-12-10-australia-design.md:108`; research `landmarks-pack.md` section 4) | a post cat's patched balloon: a **marker on the world map** that brings the cat to each stop and lands in a field or square | a *way in*, never a place to play; the child never rides or ties it. Chimney Valley's balloons are the valley's own fleet. They can share the *look* of the balloon kit; the tour's balloon and this world never need to meet (an optional tie-in is question D6) |
| The Fairground's **Runaway Balloon** to chase (`2026-11-18-fairground-design.md:100`, idea E; "Zoom" row of the new-arcs skills table, `2026-12-06-new-arcs-design.md:373`) | a chase across a field | a chase is the opposite of tying one down; an idea only, not built |
| New-arcs failing-beats table (`2026-12-06-new-arcs-design.md:590-593`) | "the balloon snags and drifts back to the start" as a story beat of the Mochi arc | a retry beat of another arc; nothing here "snags" |
| Party Balloon Bunch (`2026-10-25-whisker-walk-visit-milestones-design.md:148`) | a wearable prize | no relation |
| Holi's "avoid" list (`2026-12-10-holi-design.md:124,145`) | says to avoid water balloons | no relation, and it confirms the park's habit of not mixing balloons with throwing |

**How it differs from its four nearest neighbours.**

| | Chimney Valley | Skyreach | Desert Southwest (Long Shadow Flats) | Dune Oasis | The Gorge |
|---|---|---|---|---|---|
| What it is | a lived-in village valley on the ground | a cloud-island wind glide (`2026-12-09-skyreach-design.md`) | red buttes, a huge sky, a dry wash that floods (`2026-12-10-desert-southwest-design.md`) | sand, a caravan, a dune board, a dig (`2026-12-09-dune-oasis-design.md`) | an existing clan place: cliffs, pines, cat territory (`src/world/gorge.js`) |
| Ground | pale soft rock, green orchard strips, a lane | cloud puffs, nothing below | red dust, flat | sand, rolled dunes | rocky highlands, pine floor |
| Shapes | **many small cone chimneys with doors**, a dove wall | a few round islands | a few huge buttes, one spire outside the world | dunes, palms, a ruined gate | tall walls, ledges, pine slopes |
| People | **villagers: baker, potter, balloon keeper** | one cloud (Wisp) | none; a tortoise leads | one caravan guide | clan cats only |
| Signature verb | **tie down a basket (tap-and-carry), then a low tethered hover** | a button-press glide between islands (a new movement state, a lower camera cap) | run the bank beside the first water | slide a dune on a board, then dig | climb and leap |
| The height | **drawn lift of about 5 m, on a tether, fenced, one fixed lap, always "Come down"** | a 4 m rise and an 18 m glide to a ledge over a void of cloud | none; no butte is climbable | a 6 m dune, slope under 30 degrees | real ledges and drops |
| Time of day | **dawn, at first light** (a gold sky eased by the walk's own second) | always bright | storm light | noon to dusk to dawn | day |
| Scale | the Reef's 96 x 84 m [E `reef.js:2`] | 70 x 40 m | wide | 96 x 84 m | clan-sized |

[J] In one line each: Skyreach is **a ride over nothing**; Chimney Valley is **a ride over a real, small, friendly place that the child has just walked through**, so the view is the reward for the walk and the places below are ones she knows. The Desert Southwest is **big and empty on purpose**; this valley is **small and full of doors**. Dune Oasis is **sand and a slide**; this is **stone and a hover**. The Gorge is **a clan's rough territory**; this is **a village morning with no clan**. The one honest similarity is "pale warm ground": the orchard strips, the green poplars and the bright pastel balloons are there to keep it from reading as a third desert (see attack 2).

## 3. Layout (picture `plan.png`)

North up, 96 x 84 m walkable box (the Reef's size) with a painted soft-rock horizon behind it. Sizes are **[J]** starting values. **No cliff edges anywhere:** the highest walkable ground is 1.2 m (the launch field's low rim); the chimneys and the dove wall are scenery you walk around, never climb.

| # | Piece | Where, size | Notes |
|---|---|---|---|
| 1 | **Arrival** | south-west corner (8, 8) | a green strip and a signpost, as other places |
| 2 | **The lane** | a winding packed path about 3 m wide, about 160 m long | the spine; every piece sits within 12 m of it |
| 3 | **Chimney grove** | the middle and north-west: **12 cones**, base radius 2 to 4 m, height 6 to 14 m | each has a shallow arched door and, on half, a small window. **Doors are shallow cut-in decals about 0.3 m deep, not rooms**: nothing is walked into. Two of the nearest hold a lit window the morning sun warms |
| 4 | **Dove wall** | west edge, a soft rock face about 30 m long, 9 m tall | about 40 dark square holes (merged dark quads, no meshes); 20 drawn doves (section 5). A painted horizon past the wall; it is a boundary, not a cliff to look down |
| 5 | **Cave houses** | 6 low rounded houses at the feet of the cones | a door, a window, two or three steps (0.15 m risers) and a plant pot |
| 6 | **Bakery** | beside the lane, (22, 26) | a cave house with a tiny oven chimney, a bench, a basket of loaves, a plume of white smoke |
| 7 | **Pottery yard** | south-centre, 10 x 6 m, (40, 22) | a low kiln, a wheel, drying shelves, 10 pots (colour only; a plain mark, no writing) |
| 8 | **The well** | lane bend, (52, 40) | a flat rest spot and a story prompt |
| 9 | **Orchard strips** | two bands of small apricot and poplar trees, 20 trees | the green that separates it from a desert |
| 10 | **Launch field** | north-east, an oval about 26 x 14 m, (66, 66) | six basket rings, a keeper's hut, stakes, bunting. The ground is a **very gently raised flat** (1.2 m at the rim, rounded). Spawn point of the ride |
| 11 | **Tether loop** | a flat oval 14 x 7 m above the field | the ride's lap, not drawn on the ground |

The ground is one vertex-coloured heightfield with swells, as the Reef's seabed and Snowville's `snowY` ground are [E `reef.js:2`; Dune Oasis design section 2], so it adds 0 meshes. The grass reads from the area's own hook, as the Moor and Farm do (`GRASS_HOOKS`, notes at the top of `src/world/areas.js` [E]).

## 4. The signature verb: "the balloon morning" (pictures `morning.png`, `tie.png`, `ride.png`)

The child's verb first. In one line: **help the keeper get the last balloon ready, by tying three lines and then riding the first low lap.** It is a small physical job a child can read at a glance: the pink basket is loose, its red lines flutter.

### 4.1 The loop, step by step

1. **Walk to the field.** The path leads there; the sky is gold and low. The keeper, Berrin (name check, section 11), waves from the hut. As the cat comes into view of the field the fleet lifts off **one by one** (the walk's own second, no clock): five of six baskets rise on a fixed seeded order and drift to a gentle hover along the ridge. They stay in the sky for the rest of the walk, soft and pretty and out of reach.
2. **Find the one that waits.** The sixth basket, **chosen per walk by a seeded draw** (so the field changes between visits without a save), has three red lines lying loose and a warm glow on the nearest end. The cat finds it by looking: the glow and a flutter are the cue, and Berrin points. No searching puzzle: it is in plain view, which keeps the "which basket" a pleasure, not a hunt. (If the owner wants a real search, the lines could be on a second field; not planned, D5.)
3. **Tap and carry, three times.** Stand by a loose line: the action button says **"Pick up the line"**. She takes the end in her mouth (the existing one-thing-at-a-time carry [E `src/carry.js:1-5`]). The three **stakes** around the basket glow in turn; she carries the line to the nearest lit stake (4 to 6 m) and taps: **"Tie it"**. A yellow bow appears and the basket settles a little firmer. **A line set down anywhere stays there**, so a distracted walk or a playful side trip loses nothing. Three ties finish the job.
4. **The basket lifts to a low hover.** The pink balloon fills (a slow colour-and-shape ease) and rises a metre, then settles at about **5 m on its three ropes**, which stay tied to the stakes. Berrin cheers; the keeper's "thank you" line plays.
5. **The ride.** The cat walks to the basket's step stool (a low 0.4 m step) and presses **"Step in"**. The ride kit's boarding leap [E `src/game/rideleap.js`, ride kit design section 3] puts her in. The balloon rises over **6 s** to about 5 m and floats a single slow **lap of about 50 s** on its tether loop at under 1 m/s. **Nobody steers**; the stick may nudge the speed a little, as on every path ride [E `pathride.js:6-8`, via the Savanna design section 13.2]. The camera pulls out and **looks level or slightly up** (section 6). A **"Come down"** button is on screen the whole time; pressing it, or finishing the lap, lowers the basket over **4 s** back to the step stool and she steps out.
6. **After.** The balloon stays tethered and can be ridden again. The valley is the reward: from 5 m she sees the bakery roof, the dove wall, the pots, the other five balloons and the mist. A photo is allowed in the basket (existing photo mode [E `src/game/photo.js`]).

### 4.2 Why this is "a verb", not just a ride

The research's gap list asks for new verbs (`world-pack-ideas.md:34-40`). The loop's **tie** is the new part: **"carry a line to the right stake and tie it"** is a precise, repeatable tap-and-carry with a visible result. It borrows the game's carry (so there is a precedent [E `carry.js`, `carryables.js`]), but unlike a plain carry job it **changes the thing she carries to**: the basket rises, which is something a child sees. The ride is the pay-off, as the Dune Oasis dig leads to the springs [Dune design section 3]. The balloon rise-and-hover is also the **one thing in the game that is both a ride and a view**: no earlier ride goes up.

### 4.3 What it reuses, what is new

| Part | Reused | New |
|---|---|---|
| Carry | `src/carry.js` (one item, set-down marks) | **a "line" carry kind** that returns to its basket when a walk ends instead of going to the den as a keepsake (verify `carry.js` end-of-walk rule in slice 3: "whatever is still held goes to the den as a keepsake", `carry.js:5-6`, would otherwise bring a rope home) |
| Ride | the ride kit's `createPathRider` (K1 of `2026-12-09-ride-kit-design.md` section 6) with a closed loop; a `seat(ride)` whose `y` is above the ground, as the kit allows; `canBoard` only while the basket is hovering at the field | a `balloon` spec **in the area's own plan file, no shared `SPECS` edit** (as the Savanna's `safari` spec and the Crystal cart do); a drawn lift curve in the basket's `seat()`; **a "Come down" instead of "Hop off in mid-air"** (section 6) |
| Path sim | `pathride.js`: no THREE, no clock | none |
| Second cat | `PILLION_RIDES` row and a `SEATS` row (kit section 3: "no new code") | none: the basket holds two |
| Dawn light | the clear-day `dayLook` hook (`weather.js:138-149` as the Dune design cites) and a fog colour; the walk's own second | a three-stop gold ease |

If the ride kit's K1 has not merged when this world's story slice starts, the balloon is written as a plain `pathride` wrapper like `crystalcartlive.js` (about 100 to 130 lines more [E, kit design section 2.3]); that is the only dependency that can delay it.

## 5. Life: strays, doves, a baker, a potter, a balloon keeper

All of it is ambient and gentle; nothing is needed to finish the loop except the keeper.

| Who | What they do | Cost and source |
|---|---|---|
| **Balloon keeper (Berrin)** | at the hut; waves; points at the loose basket; cheers each tie; steps back during the ride | one jointed person from the existing people kit [E `src/people/`, the figure and `look.js` recipes; the Fairground, Market and Old House use them], about 450 triangles |
| **Baker** | stands at the bakery bench; every so often holds up a warm loaf; a plume of smoke | one person, about 450 |
| **Potter** | turns a wheel in the yard; gentle pat on a pot; a pause to nod | one person, about 450 |
| **Strays** | the game's existing stray cats wander the lane and the field's edge, a seeded stream like in other places (verify the strays system for a new world, `src/stray*.js` [E exists]); one dozes by the kiln | no new rig |
| **Doves** | 20 small white-and-grey birds on the dove wall and on stakes; a few flutter up when she passes and settle again; **they never rise out of sight** | flat quads, about 12 triangles each, one pooled `Points` draw for the far flock, as Snowville's folk [E `snowvillefolk.js:1-3`] |
| **The fleet** | 6 balloons: five rise at first light, one waits; the five drift to a hover along the ridge, bob a little, and **never come near the ground or the child** | about 220 triangles each (a lathed envelope, a basket, two ropes) merged per balloon, plus 6 far cut-outs of 12 triangles |
| **Customers** | none; no crowds, no tourists | by design: this is a village morning, not a sight to look at |

People are **villagers dressed from the existing people recipes**: everyday jackets, an apron, a flat cap; no national dress, no flags, no religious symbols or clothing, nothing a particular culture would read as costume. (Section 8.)

## 6. Safety and wording (the part that matters most)

### 6.1 No fear of heights on the ride

All numbers **[J]**, each a test in section 12.

- **Low.** Top height about **5 m** of drawn lift; the cat's real position never leaves the ground (the Moon bound's rule: "the cat is moved by the module, the height is a drawn lift" [E `moonboundlive.js:1-17`, via the Skyreach design section 3]). Hard ceiling 6 m, never higher in any state.
- **Tethered.** Three ropes to the field's stakes are drawn the whole ride. The basket moves on a **fixed 14 x 7 m oval above the field**; it cannot drift over the dove wall or a chimney, and never over the edge of the map.
- **Fenced.** The basket rim is **0.9 m, high for a cat** and its sides are woven, no open side, no gap. The camera frames the cat and the rim.
- **No look-down.** The camera pitch while riding is level to slightly up; the child never sees a long drop. If the Skyreach camera cap (`PITCH_MAX` in `src/player.js:20-22,746,831`, Skyreach design section 1) has been built by then, reuse it; if not, the ride camera sets its own **fixed pitch** inside the kit's `RideFrame`'s `camUp` (kit design section 3), which needs no shared change. A pale morning mist plane fills the lower view so the ground reads as soft, not a gap.
- **Slow.** Under 1 m/s; no sway, no bump, no wind gust, no sound of rushing wind. Soft burner whoosh at the start, then quiet.
- **Never stuck, never forced.** A step-in is a choice; she can walk off without riding. **"Come down"** is always on screen, lowers over 4 s, and a walk that ends while she rides sets her down on the step stool.
- **Reduced motion.** The lap stays but the bob and the burner flicker hold still, and the top height is capped at 2 m.
- **Pad.** The ride is stick plus one button, as every path ride. Phone: the button is bigger than the cat's thumb target. (A 390 x 844 check is part of slice 3's gate.)
- **No falling, ever.** There is no fall state and no way to leave the basket in the air. This is also why the ride is a path ride and not a glide: the Skyreach design's own risk table lists "a drop that looks like a fall conflicts with the anti-goals" [E `world-pack-ideas.md:150`, via the Skyreach design section 1]. This design takes the opposite path: no gap to cross, no glide, no landing spot to miss.

### 6.2 Banned-word scan

The summer-splash design's list applies to **every player-facing word** (cards, prompts, names, journal lines) and to filenames of pictures shown to the children: **scary, dark, lost, trapped, hurt, dead, grave, haunted, fight** [E `2026-12-09-summer-splash-design.md:50`, as the job brief gives it]. Extra rules for this world, from the same habit: no "fall", "drop", "edge", "high up", "tumble", "crash", "snap", "danger", "burn" (a burner is "the warm light" or "the whoosh"), "cliff" (the dove wall is **"the pigeon wall"**, "the dove wall"), "underground", "tomb", "cave of" (a cave house is **"a round house"**, "the cave house" at most). The loose basket is **"still waiting"** or **"has loose lines"**, never "broken", "out of control" or "adrift". Use rise, float, drift, settle, tie, tuck, snug. A words-lint test is a row in the contract file; the scan reads both word sets.

## 7. A three-step story (walk-scoped, no save)

Zero stored state: each walk begins at first light, the sixth basket drawn by the walk's seed, as the Dune Oasis arc is walk-scoped [Dune design section 4]. Words in both word sets (`src/clanwords.js`, `src/offclanwords.js`); no series words.

1. **"The Quiet Field."** The cat arrives; the lane smells of bread. Following the smell she meets the baker, who gives Berrin's morning bun a warm wrap and asks the cat to take it up the lane. At the field the fleet lifts, one, two, three... and one basket **still has loose lines**. Berrin points. *Step 1 ends when she has read which basket it is.* (The bun is a carry too, a warm cheer, not a requirement.)
2. **"Three Little Knots."** The tie loop of section 4.1 steps 3-4. Each tie plays one soft chime, three in all; the basket's balloon fills and rises as the last tie is made.
3. **"The Valley From Low Down."** She steps into the basket for the first lap (section 4.1 step 5), floating over the orchard, the pottery yard and the dove wall; Berrin hands up the warm bun; and from the basket she sees the whole valley lit in gold. A small **picture card** ("a morning of balloons") appears, walk-scoped, with an optional album photo [E photo path]. No prize list, no count to get right.

Each step can be done in any order after step 1's reading, nothing times out, and a child who only wants to look at balloons and pet the strays can do that for ever.

## 8. Cultural care

The real region that inspired this (soft volcanic-rock chimneys, houses cut into them, pigeon houses, a famous morning balloon season) is a living place with its own people, history and sacred and heritage sites. The game borrows only **the look of the landscape and a gentle, universal morning job**. So:

- **People are villagers**: a baker, a potter, a balloon keeper, dressed from the existing people recipes in everyday work clothes. **No national or regional costume, no flags, no religious symbols, no places of worship, no frescoes, no tomb or hidden-city imagery.** The cave houses are plain round houses. There are no inscriptions, no calligraphy, no saints or ornament that belongs to a faith.
- **No real names.** The world's name, its area id, its postcards and the story use none of the real region's place names or its country's name. The people's names are everyday and short (`Berrin` is a proposal; name-check in slice 1 that no name is used elsewhere in `src` or `docs` or is a series word, as the Dune design did for *Sahar*).
- **Facts on a postcard** (for example "wind and rain wore the soft rock into chimneys"; "pigeons once lived in holes in the rock walls") are **checked against a reliable source before they are written**, as the Desert Southwest design requires of its own postcards [E `2026-12-10-desert-southwest-design.md`, top note]. This design makes no factual claim about the real region beyond the broad words in the paragraph above; the **dimensions and counts are ours**.
- **A reviewer.** The Desert Southwest design gates its look on a reviewer from the community whose land it draws on, because it draws a sacred peak. This place draws **no single sacred landmark**, so I do not make a reviewer a gate [J], but I **recommend** one friendly read from someone who knows the region before the story slice's words and the picture card are final (D4). If that is not available, the wording stays at "a soft-rock valley" and nothing more.
- **Do not turn it into a tourist spectacle.** The balloons are the keeper's own small fleet; no queues, no crowds, no prices, nothing to buy.
- **No photo or real outline is copied.** The mock-ups are our own flat shapes.

## 9. Cost table (all lazy; targets until a slice measures them)

Triangles **(est.)**; the area gets **its own row** in `test/fixtures/area-budgets.json` (a new row only; never raise another place's, the ladder's rule 7 [E `2026-12-09-world-build-ladder-design.md` section 3]). For scale (**[E]** `area-budgets.json`): the Gorge's row is 70,800 triangles; Snowville's about 47,400 built; Dune Oasis's target is under 20,000; the Reef's pass-by-pass build ran from about 6,100 to well over 40,000. The **backlog's "full" rows** (the Crystal Cave's draw row, `docs/beauty-backlog.md:132,273`) belong to other places and are **not touched**.

| Thing | Triangles | How |
|---|---|---|
| Ground (valley floor, lane, orchard strips, launch-field rise) | 0 | one vertex-coloured heightfield |
| 12 chimney cones with door and window decals | about 3,200 | one merged "rock" bucket, lathed 14 x 6, plus about 20 triangles of door each |
| Dove wall (a wide rock face plus 40 dark hole quads) | about 1,900 | one merged mesh |
| 6 cave houses and steps | about 1,500 | the paint bucket |
| Bakery (oven, bench, loaves) and pottery yard (kiln, wheel, shelves, 10 pots) | about 1,600 | merged paint |
| Keeper's hut, stakes, bunting, well | about 700 | merged paint |
| 20 apricot and poplar trees, shrubs, fences | about 2,800 | the tree and paint buckets |
| 6 balloons (near, 220 each) and 6 far cut-outs | about 1,400 | one merged mesh per balloon so one can rise; far ones in one instanced quad draw |
| 20 doves | about 240 | quads, one pooled draw |
| 3 people (keeper, baker, potter) | about 1,350 | the people kit |
| Mist plane and light shafts | about 50 | camera-hung quad, `fog: false`, `depthWrite: false` |
| **World total** | **about 14,800** | **target under 22,000 triangles, 9 meshes, 3 casters (the chimneys cast)** |

- **Draws** about 12 before the weather's. The only extra draw is the mist plane, off on the lowest rung (the Moon-sky pattern [Dune design section 6]).
- **iPad 7.** A close, small valley with a short fog: the haze is a fog colour and a dayLook tint (0 triangles), as the Dune Oasis design's first and probably only step. No wide herds, so the "wide view" cost the Savanna worries about does not apply. The doves' pooled draw and the mist plane are dropped on the bare rung [E `render/baregate.js`, per `quality.js:277`].
- **Start-up growth: 0 kB.** The world is `chimneyvale: () => import('./chimneyvale.js')…` in `AREA_LOADERS` (the same shape as the Reef's row [E `src/world/areas.js:67-69`]): nothing joins the start-up bundle but that one registry line and the `?switch` read. **Recorded start-up is 625.93 kB** with 0.5 kB slack (`test/fixtures/startup-kb.json`), the ceiling 720; target growth under 0.5 kB, `npm run headroom` decides.
- **Chunks.** A staged world: the landing (the valley, the field, the lane; about 18 to 22 kB gz), a life stage (people, doves, the fleet; about 10 kB), a story-and-ride stage (the loop, the balloon, words; about 14 kB), all under the 65 kB per stage and 150 kB total (`STAGED_AREAS`, `scripts/buildjson.mjs` [E, per the Savanna and Dune designs]) **(est.)**. The wider estimate is **40 to 55 kB gz** across stages, as for Dune Oasis.
- **World map room.** The map chunk has **1.7 kB left** (`WALKMAP_GZIP_CEILING_KB`, ladder section 2, [E]). One more circle spends part of it; the map PR names the chunk's size in its body (rule 4). Not this PR's problem.

## 10. Save-id and `?switch` PROPOSAL (not applied, not reserved)

Nothing below is applied by this PR. **All the ids go in the one reserved-ids step of the `world-ids-all` job** (owner 2026-12-10: "one save step for 3 world ids"), and the numbers are whatever `SAVE_FORMAT` is on `main` when that step lands (**it is 12 on this checkout**, `src/saveformat.js:10`), plus one.

| What | Proposal | Evidence |
|---|---|---|
| Area id | **`chimneyvale`** (not `chimneys`: that word is a plain word in three existing files, `storycardwords.js`, `worldprops.d.ts`, `roofsair.js`, none an id; `chimneyvale` is unused) | `grep -rli chimneyvale src features test` finds nothing |
| Switch | **`?chimneyvale`**, developer-only until the owner has seen the pictures; one world, one switch, named for its id (the ladder's rule 5). Slices 1 to 3 sit behind it and need **no** per-world flag file if built with `src/devworlds.js` as the generator does [E `docs/new-world.md`, "The generator"] | |
| Editions line | `place-chimneyvale` in `features/editions.json` (the Dune and Savanna shape) | `test/editions.test.js` fails without it |
| Manifest | one row in `features/worlds.json`: `budget` `"staged"`, `flag` `null` (dev switch), `region` the owner's choice, `jobs` null in v1, `modules` `["src/world/chimneyvale.js"]`, `walksKey` `"chimneyvale"` | `docs/new-world.md` "The row" |
| Save keys | **a `walks.chimneyvale` key** (unavoidable if it is a map place: the walk count would be `NaN` without it [E `docs/new-world.md`: "without it the walk count becomes `NaN` for good"]). **No story record** in v1: the arc is walk-scoped. A "balloon morning" keepsake or picture-card collection is **not planned** and would be a further save shape | ladder section 1 |
| Region | **the owner picks**: "Wild lands" (Dune and Savanna's option, `src/regions.js:28`) is not a fit for a village; a **street/town-style region** or a new one is closer [J] | |
| Ride id | `chimneyvale-balloon` (prefixed with the world, ladder rule 6) for `fair.riding.id`; `PILLION_RIDES` and `SEATS` get one row each | kit design |

**Collisions checked** (ladder section 4): no other design claims `chimneyvale`; "Valley" is shared with `Bonebrook Valley` (research, id not stated), different word in the id; the word **"balloon"** is shared with the World Tour (section 2), but only as a marker, never an id. The flat-trace fixtures (`test/fixtures/flat-trace.*.json`) are untouched: nothing here changes flat physics.

## 11. Slice order (layout, life, story)

Weights as in the Dune design (1 about 1 to 2 days, 2 about 3, 3 about 4). Each slice is one pull request behind `?chimneyvale`, ends with a picture sheet from `tools/verify` (a real renderer this time) including a phone view, and fits a Sonnet builder. Total about **10 to 12 days** (research-style "M").

| Slice | What | Weight | Needs the owner |
|---|---|---|---|
| **1. Layout** | `chimneyvale.js`, its plan file and stages from `scripts/newworld.mjs`; the ground, lane, 12 chimneys, dove wall, cave houses, orchard, the launch field with six basket rings (unlit), the dawn `dayLook`, the area's budget row, never-stuck flood (every walkable point reaches the arrival, and every point within 12 m of a flat spot), the manifest row, the editions line. A walk, no people, no ride | **3** | **Yes, the `walks` key (the one reserved-ids step)** |
| **2. Life** | Keeper, baker, potter (people kit); doves on the pooled draw; the fleet's dawn lift and hover (the walk's second); strays; the bakery plume and kiln glow; both word sets for names and the three shop lines; the words lint; a phone and a lite-rung pass | **3** | no |
| **3. Story** | The tie loop (the `line` carry kind, stakes, bows), the seeded loose basket, the balloon ride on the ride kit (or a plain `pathride` wrapper), "Come down", the three story steps and picture card, the walk simulation, the final budget re-measure, one iPad 7 run | **4** | the ride-kit K1 must have merged (or accept the wrapper); a **look check** of the ride camera pictures before merge |

**How small could a first slice be?** Smaller than slice 1 as written: **a bare valley and the launch field only** (the ground, the dove wall, three chimneys, the field, the sky ease and the fleet rising, no people, no ride): about **2 days**, behind the switch, with **no `walks` key** (like Hollow's slice 1: none in the slice [E ladder section 1]). It gives the owner the one picture that decides whether the world has a feel: the morning, the fleet lifting. Slice 1 as written adds the lane, the village and the never-stuck flood. Recommended: **build the 2-day cut first**, then decide.

## 12. Tests (walk-simulation, all pure or fake-clock, in `test/chimneyvale.contract.test.js`)

New rows go in the area's contract file, as CLAUDE.md requires.

1. **Never stuck:** a flood over the walkable grid from the arrival reaches every point; none is more than 12 m from a flat spot; the doors are decals (no collision pocket).
2. **Balloon spec (pure):** the lap ends; speed in range; the path never leaves the tether oval; top height at most 6 m, at most 2 m under reduced motion; "Come down" ends the ride in 4 s from every `s`.
3. **Ride safety:** boarding only while the basket is at the step stool; the camera's pitch while riding never points below level; a walk that ends mid-lap sets her on the stool.
4. **Tie loop:** lines picked up and set down anywhere stay there; three ties finish the job in any order; a line held at a walk's end returns to its basket, not the den; one tie twice counts once; no timer.
5. **Fleet:** five rise on a seeded order, the sixth is the walk's seeded one; the fleet never comes within 8 m of the lane or the field's ring, and never lower than the ride's top in any state.
6. **Words lint:** both word sets, no series words, none of the banned words in section 6.2, no player text into HTML (`escapeHtml`, CLAUDE.md).
7. **Co-walk:** one rider at a time on a single seat, or two with the pillion row; the partner sees `riding = { id: 'chimneyvale-balloon' }`.
8. **Budget:** the area's rows in `area-budgets.json` and `STAGED_AREAS`; `npm run build`, then `npm run headroom` (start-up growth under 0.5 kB).
9. **Pictures:** the owner's sheet at each slice end; this page's pictures are re-made with `node scripts/record-page.mjs --url file://$PWD/tools/verify/cappadocia-valley/index.html --out tools/verify/cappadocia-valley --shots plan,morning,lane,tie,ride --size 960x540`.

## 13. Attacks and answers

1. **"A third pale-stone world; it will feel like the desert."** [J] The Desert Southwest is red, vast and empty on purpose; this is small, cream and green, full of doors, doves and bread. The honest risk is the colour; the answer is green orchard strips, pastel balloons and gold light. A picture check at the end of slice 1 decides.
2. **"The ride is a seventh path ride."** [E] It is the first that goes **up**, the first with a view, and the first that follows a story step. It is also the cheapest: a `seat()` with a height on a kit that already exists. If the owner thinks the game is "ride-full" (the Dune Oasis design asked the same), the balloon can ship **as a view platform only** (a tethered basket that rises on press and lowers on press, no lap), and the tie loop and the village still stand.
3. **"Height will frighten a cat or a child."** Section 6.1: 5 m, tethered, fenced, level camera, always "Come down", no fall state in code. If a child is still unsure, the loop pays off without the ride: the basket rises and the keeper hands over the bun on the ground.
4. **"A carried rope is the existing carry job again."** [J] The carry is the same; the target and result are new (a thing rises). Repeat value is low-to-medium, as with every story-in-a-walk; mitigations that save nothing: the basket chosen by the walk's seed, the sky starting at a slightly different gold.
5. **"This is a real culture's home."** Section 8: borrowed look only, no symbols, no real names, a recommended friendly read.
6. **"Another world, another `walks` key."** Yes: that is the ladder's job (the one reserved-ids step), not this PR's.
7. **"The ride kit is not built."** Slice 3 can use a plain wrapper; the K1 job lands first if the lane allows.
8. **"The tour already has a balloon."** [E] As a map marker only; see D6.
9. **"Did you verify?"** Read this session: the Dune Oasis, Sunset Savanna, ride-kit, ladder, Skyreach and Desert Southwest designs, `docs/new-world.md`, `src/carry.js:1-14`, `src/world/areas.js:56-74`, `src/saveformat.js:10`, `test/fixtures/startup-kb.json`, `test/fixtures/area-budgets.json` (Gorge and Reef rows), `src/regions.js:28`, and the grep results of section 2. **Not verified:** that `carry.js` can carry a rope that returns to the basket (slice 3), that the strays system accepts a new world without code (slice 2), the ride kit's `seat().y` against a real lift (slice 3), `PITCH_MAX` as built, the people recipes' exact clothing options, and the cost of one balloon in this renderer (slice 2's throwaway).

## 14. Verdict: **build with changes**

**Build it, in the order of section 11, with these changes to the pitch:**

1. **No gliding and no free flight.** The ride is a **tethered path ride**, one slow lap, the cat's real position on the ground, drawn lift only, "Come down" always (section 6.1).
2. **Start with the 2-day cut** (the valley, the field and the lifting fleet, no key), judge the picture, then slices 1 to 3.
3. **No real names, symbols or costumes**, and a friendly read before the words are final (section 8).
4. **Do not build it in the same stretch as the Desert Southwest and Dune Oasis.** Three pale open stone-and-sand worlds in one season would blur; this one has the most distinct verb and the smallest size, so if only one of the three goes ahead, **this** is the cheapest and the most different, [J] with the Desert Southwest second (the owner's own request) and Dune Oasis third.

**Why not "build" outright:** the world rests on **two things nothing in the game has done yet**: a ride that goes up, and a camera that looks level from above. Both are safe in the design and unverified in the engine; slice 3 owns them. **Why not "do not build":** no earlier spec covers a **lived-in village morning**; the verb is easy to read; the cost is small (about 15,000 triangles, 0 kB start-up); and it is the only candidate world in which **the view from the ride is of a place the child has just walked through**. Distinct 4, Value 3 to 4, Effort M (about 10 to 12 days) [J].

## OWNER READ REQUIRED BEFORE ANY BUILD

Nothing here is decided for you. A builder must **not start** until the owner has answered at least D1 to D4 and seen the five pictures.

- **D1. Build it at all, and when?** Verdict is "build with changes". Recommended: the 2-day cut first, then the rest, **not** alongside the other two open-ground worlds.
- **D2. The save step.** A `walks.chimneyvale` key (and no story record) goes into the **one reserved-ids step of `world-ids-all`**. This PR does not apply it, reserve a number or touch `SAVE_FORMAT` (12 today). Slice 1 waits for it. The 2-day cut needs none.
- **D3. The ride's rule.** "Come down" (a controlled lowering) in place of "hop off anywhere". Is a 5 m tethered hover, a camera that looks level, and **no jumping out in mid-air**, the right safety line? Or should the ride be cut to a view platform on the ground floor of the field (attack 2)?
- **D4. Cultural care.** Is "borrowed look, villagers only, no symbols, no real names" right, and may a friendly read from someone who knows the region happen before the words are final (recommended)?
- **D5. Search or sight.** The loose basket is **in plain view** (the glow and a flutter) so there is no search. Keep, or add a small hunt?
- **D6. The tour's balloon.** Leave the World Tour's balloon and this fleet apart (recommended), or let Juniper's balloon be one of the fleet?
- **D7. Name, region and switch.** `Chimney Valley`, region (not "Wild lands"), `?chimneyvale`. The name *Berrin* is a proposal. May the builder pick another if the name check hits?
- **D8. The ride kit.** Wait for the kit's K1 (recommended if the lane has room), or let slice 3 carry its own wrapper (about 100 to 130 lines more)?
- **D9. The camera cap.** Reuse Skyreach's lower pitch cap if it is built first, or give this ride its own fixed pitch in `RideFrame` (recommended, no shared-file change)?
- **D10. Order against the other candidates.** If only one of the Desert Southwest, Dune Oasis and this one goes ahead this season, which? My lean: this one is cheapest and most different; the Desert Southwest is the one you asked for.
