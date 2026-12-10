# Sunset Savanna: design (design only, 2026-12-09; the safari merged in 2026-12-10)

> **2026-12-10, owner: "Merge Safari and Sunset Savanna": one world, not two.** The safari trail, extra animals, the spotting job (E) and the sunset waterhole are now part of this design; section 13 lists what changed. Sections 1-12 are edited in place only where a line would otherwise be wrong (marked **[safari]**).

Lane E7 (future world planning), job `world-plan-savanna`. Docs only: nothing in `src/`, `features/`, `scripts/` or `test/` changes. Source idea: `docs/research/2026-12-08-world-pack-ideas.md:109` (section 5, rank 7 of 10 at `:187`: "Distinct 4, Value 4, Effort L (15 days)"); the same place appears as "Serengeti plains" in `docs/research/2026-12-08-world-landmarks-pack.md:95` and `:144` ("Same as Sunset Savanna; herd cost"). Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck. Tags: **[E]** read in code or a doc this session (file:line named), **[J]** my judgment. `.superpowers/PLATFORM.md` does not exist in this checkout, so no generator plan was read. Pictures: `tools/verify/savanna-mockups/{map,lookout,storm}.png` (pictures are gitignored by `.gitignore:76`; the page `tools/verify/savanna-mockups/index.html` is in git and re-makes them with `node scripts/record-page.mjs --url file://<path>/index.html --out tools/verify/savanna-mockups --shots map,lookout,storm`). They are flat 2D paintings of composition and sizes, not the game's renderer or final art.

## 1. What it is, and how it differs from the Moor and the Farm

Golden grass to the horizon, flat-topped trees, a rock outcrop (a *kopje*) to climb, a watering hole where three herd species come to drink at sundown (research `:111`). A lion cub, *Zuri*, is the story (`:113`). **[safari]** A gentle open-top safari trail winds through it, with zebras, giraffes, elephants, a resting rhino and birds to spot (section 13).

| | Moor | Farm | Savanna |
|---|---|---|---|
| What it is | a clan place with a camp, heather, tors, lake and rivers **[E]** `src/world/moor.js:125` (waters), `:251` (tors), `:178` (heather); `features/editions.json:23` ("Moor territory") | a street place with a barn and four animal kinds **[E]** `src/farmanimals.js:36` (`cow`, `farmgoat`, `sheepdog`), `src/farmflock.js:1-3` (hens and chicks) | a wide, bright, wild-animal place with long sightlines and no buildings |
| Ground | rolling heather hills, dark pine edge, 100 x 100 m walkable box **[E]** `moor.js:70` | flat yard and beds | very gentle swells, golden turf, a pale mud ring round the hole |
| Animals | rabbits and prey the cat stalks **[E]** `src/critters.js:25` | tame, fenced, a few **[E]** `src/farmanimals.js:127` | **wild herds that walk in groups and ignore the cat** |
| Feeling | cosy, hidden, "belonging" | tidy, human | open, far, big sky; the cat is small in a large place |

[J] The Moor is the nearest neighbour for terrain and the Farm for animals, as the research says (`:114`); nothing in the game gives a wide-open view with distant life. That is the whole reason to build it, and also its cost (section 4).

## 2. Layout (picture: `map.png`)

One world, ordinary `area` budget class **[J]**, region `wild` (`src/regions.js:28`, today `woods, river, moor, pines, gorge`) so its map circle sits with the Moor.

- **Arrival**: south-west corner, on a short dusty track (like `MOOR_TRAIL`, `moor.js:326`).
- **The watering hole**: centre, an irregular oval about 30 x 14 m (**[safari]** was 26 x 12: elephants need room), shallow (wading, no swimming, so no new water code beyond what `src/world/water.js` already gives the Moor's lake). Mud ring, reeds (reuse `moorReeds`, `moor.js:473`, retinted).
- **The kopje (lookout rock)**: north-west, a stack of three tiered boulders reached by a stepped ramp. **Climbing is a walk up a ramp plus the existing perch/leap**, not a new verb: the top is a perch disc like `HIGH_TOR` (`moor.js:251`, a record with `y`, `r`, `rTop`) and the last step is a leap (`src/game/leap.js:1-4`, "any seat, perch or vehicle can use it"). A photo spot on top.
- **Grass plains**: everything else, with three shallow swells (heightfield) so the herd route is not a straight line.
- **Tall-grass patch** (stalk job): south-east, 12 x 8 m, in the grass hooks' `bare`/`tint` terms (section 5).
- **Gazelle ribbon line**: a flat east-west run on the plains, 40 m long, between two painted poles.
- **Flat-topped acacias**: 25-30 scattered, merged into the tree bucket (section 4).
- **Zuri's den**: a hollow in the kopje's foot, her home base. A tiny cave mouth, not a room.
- **[safari] The safari trail**: a closed loop of about 220 m round the plains and past the south and east of the hole (picture `safari-map.png`); see section 13.
- **Walkable box**: about 110 x 110 m [J] (the Moor's is 100 x 100, `moor.js:70`, and grows to z -90..50 with its north strip, `moor.js:535-546`); beyond it a painted horizon like `MOOR_HORIZON` (`moor.js:185`: kind `hills`, inner 56, outer 116) but flatter and paler, with distant herd dots. The edge is a ridge of tall dry grass and low termite mounds, not a wall.

## 3. The arc: Zuri the lion cub

Hook (research `:113`): a lion cub learning to be brave and quiet; the cat teaches her to **sneak**, to **climb the rock**, and to **lead the herd home** when a dust storm hides the path.

Three short beats, each gentle, none can fail **[J]**:

1. **Sneak** (reuses the stalk lesson): Zuri follows the cat through the tall grass. The existing stalk errand already says "Creeping (the sneak pace) lets her close; rushing ... sends it scurrying, and it comes back to try again: nothing fails" (`src/errands/stalk.js:1-3`, `POUNCE_R = 1.8` at `:18`). Beat 1 is that errand with Zuri copying the cat's pace; if the cat rushes, Zuri tumbles and tries again.
2. **Climb the rock**: the cat leaps to the top first and Zuri follows by the ramp. On top: the view, and Zuri's first roar (a squeak). This is the arrival of the lookout photo job (A below).
3. **Lead the herd home through a dust storm**: dusk, the plains fill with dust and the horizon goes. A visibility ring round the cat clears (picture `storm.png`), Zuri's roar is a sound and a glow that always points home, and the herd follows the cat. The storm is a weather state, not a hazard: nothing hurts, the herd cannot be lost (it follows, section 7), and it ends with a calm sunset. The Moor is listed with a "storm job" (`features/editions.json:23`; I did not find the word "storm" in `src/jobs/places/moor.js` or `src/world/moor*.js`, so that job was not read), but it is a job, not a dust-and-visibility look, so the look is new.

The arc is **walk-scoped** (a record that lives for one walk, like the other place stories under `src/placestory/`; see section 10 for the save point). Words in both word sets (`src/clanwords.js`, `src/offclanwords.js`); Zuri's name and the animals use no series words **[J]**; run the words lint as the other places do.

## 4. The four things to do

Names are proposals. Each is a place job in `src/jobs/places/savanna.js` (new, the pattern of the Farm's and Moor's: `src/jobs/jobflag.js:17` lists `JOB_PLACES`).

- **A. Count the herd from the lookout (a photo).** Climb the kopje, sit, press the photo key. The existing photo mode (`src/game/photo.js`) takes the picture; the job completes when the frame contains at least one animal of each herd species and the herd is in the picture (a distance + angle test, not a count: the research says "no list, just a photo", `:115`). No number to get right.
- **B. Lead a lost calf home.** A calf has strayed from the herd. The cat walks near it softly and it follows (the same "follows a calm cat" rule as the Farm's chicks, `src/farmflock.js:1-3`, and the Park's fledgling "hops away from a cat that comes near", `src/placestory/park/herd.js:1-5`, turned the other way). Lead it to the herd; the herd lows, done. Never hops into the water: a keep-out test like the Park's.
- **C. Stalk a butterfly in tall grass.** Reuse the stalk errand (`src/errands/stalk.js:1-3`) with a butterfly as the target. `butterfly` is CHASEABLE but not STALKABLE today (`src/critters.js:16,25`), so the plan adds a savanna-only butterfly to the stalk set, or gives the errand its own target record **[J: slice 2 decides which; the second touches no shared set]**. Pouncing range is the same 1.8 m.
- **D. Race a gazelle for a ribbon (no loss).** A gazelle starts alongside her on the ribbon line; the finish is a ribbon on a pole. She cannot lose: the gazelle slows when she falls behind and speeds up when she leads, and both "win" at the line (a rubber-band, like a friendly rival). The existing race is a ring course (`src/race.js:7`, `raceCourse` at `:55`), so this is **new** code, small; the speed rubber-band is a pure function, tested alone.

## 5. What it reuses, and what is new

**[safari]** Also reused: `src/world/pathride.js` for the safari cart (section 13).

**Reuses** (named so the builder can find it):

- **Ground and grass hooks**: the Moor's heightfield build and tint (`moor.js:572-580`, `tintGround` from `src/world/dressing.js:216`), and the `GRASS_HOOKS` seam the grass reads (`src/world/areas.js:5-7`, `src/render/grass.js:435-437`; the Moor's at `moor.js:784`, the Farm's at `src/world/farm.js:607`). A `savannaGroundTint` and a `bare` hook for the mud ring.
- **Critters and the stalk lesson**: `src/critters.js` (the `createCritters` factory, `:377`) and `src/errands/stalk.js`.
- **Leap**: `src/game/leap.js` for the kopje's last step.
- **Perches**: `HIGH_TOR`-style records (`moor.js:251`).
- **Photo**: `src/game/photo.js`.
- **Pooled sprites for far life**: Snowville's "pooled Points with one canvas atlas" (`src/world/snowvillefolk.js:1-3`: "NET ZERO triangles, meshes and casters").
- **Instancing precedent**: `InstancedMesh` for hoops and flowers in the Moon (`src/world/moonboundlive.js:11`, `moondeeplive.js:97`).
- **A herding precedent** for "animals follow a calm cat": `src/placestory/park/herd.js`, `src/farmflock.js`.

**New:**
- Three herd species (a wildebeest-like, a zebra-like, a gazelle) walking in groups. These do not exist: the Farm's animals are tame and few (`farmanimals.js:36`).
- The kopje (stepped boulders, one merged bucket).
- The dust-storm weather state and its visibility ring.
- The ribbon-race rubber-band.
- A herd "group walker" (a leader plus followers on a seeded route, always pooled).

## 5a. Herds under the triangle ceiling, and the iPad 7

**The ceiling.** The Moor's build ceiling is **70,000** triangles, 450 meshes, 380 casters (`test/fixtures/area-budgets.json:61-65`); the Farm's 62,000 (`:82`). The plan holds the Savanna to **about 48,000** ([safari] was 45,000, section 13.6) [J: it has no buildings, so the ground and trees are cheap], a `staged` row only if it passes the ordinary area ceiling of 110 kB gz (`scripts/buildjson.mjs:54`, `AREA_GZIP_CEILING_KB`), which a no-buildings world should.

**Three levels of detail for herds** (picture `lookout.png`, bottom caption):

| Distance | What it is | Cost |
|---|---|---|
| **Near (under 25 m)**: a few animals at the hole and the calf | simple 3D, flat-shaded, a body, a head, four legs as one merged mesh each; about 90-120 triangles | at most 12 animals: about 1,400 triangles, no more than 12 meshes (an `InstancedMesh` per species makes it 3 draws, as the moon's hoops do) |
| **Mid (25-70 m)**: the moving herd | **flat cut-out silhouettes**, one instanced quad pair (8 triangles) per animal, facing the camera on the Y axis only | 60 animals: about 480 triangles, 3 draws (one per species) |
| **Far (over 70 m)**: the horizon herd | dots/dashes in one pooled `Points` draw (the Snowville folk pattern, `snowvillefolk.js:1-3`) | 0 triangles, 0 meshes, +1 draw |

An animal moves between levels by distance with a fade (the same idea as the tree fade, `src/treefade.js`). The herd's *route* is seeded and runs the same whether or not you see it, so LOD only changes the picture, never where an animal is, and the count photo (A) reads the route, not the pixels.

**The iPad 7th generation** (A10, 3 GB) is the weakest target (`docs/VISUAL-PASS.md` "Measuring the iPad 7th generation", `:1073`; `src/render/quality.js:267`: lite ran at a median 48.5 ms there, hence the "bare" rung). A wide view is exactly what it hates. The plan:
1. **Fog is part of the design.** A warm haze, sunset-coloured, so the horizon is a smooth blend, not a hard line. On the bare rung `fogFar` is capped at 85 m (`quality.js:295`), so the herd's mid level (to 70 m) still fits inside it; the far level disappears into haze on that rung, which is fine.
2. **Grass radius** follows the device tier already (`grassRadius` 9 on high, `quality.js:76`; 5 and 3.5 on the low rungs, `:257,291`). The savanna sets its own *look* with the tint hook and a pale ground texture so a short grass radius still reads as grass.
3. **The pooled Points effects are dropped on the bare rung** (`render/baregate.js`, per the comment at `quality.js:277`), so on that rung the far herd and the storm dust are skipped. The ring of visibility in the storm is then a *fog* change, not a particle one, so the story still works.
4. **Measure first.** The research already asks for a one-herd throwaway to measure frame cost before spending effort (`world-pack-ideas.md:262`). Slice 1 ends with it: a bare plain plus 60 mid animals, run on the iPad 7 by the owner's rig. If it does not hold 30 fps on the bare rung, the mid count halves.

## 6. Budgets and start-up

- **Start-up growth: 0.** The world, jobs and herd code are lazy: `savanna: () => import('./savanna.js').then((w) => own('savanna', w))` in `src/world/areas.js` (the Moor's line is at `:52`, its files list `AREA_ENTRY_MODULES` at `:104`). The only start-up touch is the registry line itself, and a one-line `?savanna` flag read (below). Target under the 0.5 kB the job rules allow; the 720 kB start-up ceiling (recorded 625.93 kB, `test/fixtures/startup-kb.json`) is not touched.
- **Area chunk:** about 60-80 kB gz [J], under the 110 kB per-area ceiling (`scripts/buildjson.mjs:54`); the herd and the storm go into a stage (`STAGED_AREAS`, `:118`, the Snowville row at `:151` shows the shape: `stageCeiling` 65, `totalCeiling` 150) if the first estimate is over 90 kB.
- **Triangle row:** a new row in `test/fixtures/area-budgets.json` (the owner's file; a new row is added, never an existing one raised): meshes about 90, casters about 40, triangles **about 48,000** ([safari] was 45,000).
- **Meshes and draws:** ground 1, acacias 1 merged bucket, rocks 1, near herd 3, mid herd 3, far herd 1 `Points`, hole water 1 = about 12 draws before the weather's.

## 7. The ?switch and the lines to add (drafted; this PR adds none)

**Switch: `?savanna=1`**, the developer shortcut, as the others are (`src/snowvilleflag.js`, `src/jungleflag.js`). Needs `src/savannaflag.js` (modelled on `snowvilleflag.js:1-20`: `savannaOn`, `setSavanna`, `savannaShortcut`) and a line in `src/edition.js` (`areaShown`, `:43`, with its `entry.flag === 'treehouse'` pattern at `:45`). Default: **off until the owner has seen the pictures**, as the Aurora Bay doc proposes.

**`features/editions.json`** (a new place needs its line or `test/editions.test.js` fails). Shaped after the Moor's line (`:23`):

```json
{"id":"place-savanna","kind":"place","desc":"Sunset Savanna (lion cub Zuri, watering hole, herds, lookout rock)","area":"savanna","switches":["?savanna"],"default":"off until the owner has seen the pictures; then on","status":{"web":"on","ios":"on","android":"on","board":"on","family":"on","swift":"missing"},"note":"swift: not started (herd LOD and the dust storm would need porting)"}
```

**`features/worlds.json`** (one row, `docs/new-world.md` "The row"): `budget` `"area"`, `flag` `"savanna"`, `region` `"wild"`, `jobs` `src/jobs/places/savanna.js`, `modules` `["src/world/savanna.js"]`, `walksKey` `"savanna"`. And the hand tables in `docs/new-world.md` "The hand tables the test checks": `AREA_LOADERS` and `AREA_ENTRY_MODULES` (`areas.js`), `CATALOG.areas`, `defaultState().walks`, `PLACE_STORIES`, `REGIONS`, `LAYOUT` + the gate list in `worldmap.js`, `ICON`, `PLACE_WORDS`, `JOB_PLACES` (`jobflag.js:17`), `PLACE_LOADERS`, and `public/places/savanna.jpg` + thumbnail.

## 8. Save keys

**None expected.** The arc and jobs are walk-scoped; the herd, storm and race are not saved; Zuri's friendship is not a stored value; the lookout photo reuses the existing photo album path. `docs/save-format.md` unchanged and `test/fixtures/flat-trace.*.json` stay byte-identical.

**But, flagged for the owner:** a new *place* adds a key to `defaultState().walks` (`docs/new-world.md`: "without it the walk count becomes `NaN` for good") and, if the story saves progress, to `STORY_PLACE_IDS` (`src/placestory/save.js`). **`docs/new-world.md` says a new `walks` key or story record changes the saved game: read `docs/save-format.md`, and ask the owner before merging.** So honestly: adding the world is "none expected" only if no `walks` key is added, which is not possible if the world is in the catalogue. Plan: slice 3 (or the owner's yes) decides whether the Savanna gets a `walks` key; it is **a save-format change and waits for his approval** (`CLAUDE.md`, "Ask the owner first"). Slices 1 and 2 stay behind `?savanna=1` and add no key.

## 9. Test plan (a walk simulation that cannot get stuck)

Modelled on the existing never-stuck tests (`test/soakstuck.test.js`, `test/straystuck.test.js`, `test/boardstuck.test.js`) and `test/moor.test.js`:

1. **Pure plan file** `savannaplan.js`: every position (hole, kopje, tall grass, ribbon line, den, spawn, herd routes) with its radius. A sweep over a 1 m grid inside the bounds: every walkable point reaches the spawn without crossing a collider or deep water, **and** the kopje's top and the den mouth are reachable from the spawn.
2. **Walk simulation**: a scripted cat walks spawn -> kopje top -> hole -> tall grass -> ribbon line -> spawn in fixed steps; assert it finishes with no step blocked for over 2 s. A second run with the storm on: the visibility ring changes the camera/fog only, so the same route finishes.
3. **Herd tests (pure)**: every herd route stays outside the hole's deep area and every collider; the leader-follower walker never leaves the bounds; a seeded route is identical on two runs (so LOD changes no position); the count in job A is the same with or without LOD.
4. **Jobs**: each of the four reaches `done` in a scripted run; the calf never enters the water; the gazelle race ends within 60 s whether the cat runs, walks or stands still (the rubber-band test).
5. **Never-stuck for the child**: no state that needs a restart; "Hop off"/"Go home" always available; reduced motion holds the herd still (a seeded still frame).
6. **Budget and size**: `test/budget.test.js` row, `npm run build` + `npm run headroom`, the area's gz under 110 kB.
7. **Pictures**: from `tools/verify/`, a new `verify-savanna.html` (the owner's picture sheet, as the other places have); a phone shot at 390 x 844; a bare-rung shot to show the far herd gone.

## 10. Slices (one builder job each, each one pull request, behind `?savanna=1`)

**[safari]** Slice 1 gains the trail and slice 2 splits into 2a and 2b: about 20 builder days in all (section 13.8).

**Slice 1: layout (about 5 days).** `savannaplan.js`, `savanna.js` (ground, grass hooks, hole, kopje, acacias, horizon), the flag, the registry lines, the editions line, `worlds.json`, the area budget row, the never-stuck sweep and the walk simulation (tests 1, 2, 6). **Ends with the one-herd frame-cost throwaway** (section 5a, item 4) and a picture sheet. No animals yet, no jobs. **No `walks` key yet** (section 8): the slice is dev-only via `?savanna=1`; if the world manifest test demands the key, stop and ask the owner.

**Slice 2: life (about 5 days).** The three herd species and their three LOD levels, the group walker and routes, the near animals at the hole, the tall-grass butterfly, jobs A (photo), B (calf) and C (stalk); herd tests (3) and job tests (4). Picture sheet incl. the bare rung.

**Slice 3: story (about 5 days).** Zuri, the three arc beats, the dust storm, job D (gazelle race), words in both sets, the story card, the save decision for the owner (section 8), final picture sheet and phone check.

Total about **15 builder days**, matching the research's L (15 days, `world-pack-ideas.md:187`).

## 11. Attacks and answers

1. **"Herds will sink the iPad 7."** [J] The biggest risk, and the research says so (`world-pack-ideas.md:262`). Answer: LOD, pooled `Points`, a fixed ceiling, and a throwaway at the end of slice 1 before any life is built. If it fails, the herd shrinks to the near and mid levels only, and the "wide view" is carried by fog and the painted horizon.
2. **"It is the Moor with yellow paint."** [E for the overlap] The Moor is a clan place with water and trees (`moor.js:125,251`). The Savanna has no buildings, no camp, no clan; its *difference* is the herds and the sightline. Honest rating: the first walk is clearly different; the repeat value rests on the four jobs and the story.
3. **"A race is a repeat of the existing race."** The existing race is a ring course (`race.js:55`). This is a one-line sprint with a rubber-band and no loss.
4. **"A lion near a calf is scary."** [J] Zuri is a *cub* and the calf's herd is not afraid of her; no predator behaviour exists. The dust storm is the only "danger" and it does not hurt.
5. **"Count the herd is a puzzle with a number."** No: it is a photo with a presence test (section 4 A), the research's "no list, just a photo".
6. **"Save format."** Section 8. Raised openly, not hidden.
7. **"Privacy and security."** No player text, no network, no HTML interpolation, no new storage; nothing touches Supabase.
8. **"Did you verify the claims?"** Read this session: `areas.js:1-110`, `moor.js` (listed lines), `critters.js:1-30`, `errands/stalk.js:1-18`, `farmanimals.js`, `farmflock.js:1-10`, `snowvillefolk.js:1-12`, `quality.js:76-295`, `area-budgets.json:61-90`, `buildjson.mjs:54,118-155`, `editions.json:23`, `new-world.md`, `worldmap.js`, `regions.js`. **Not verified:** the actual cost of one animal in this renderer (the throwaway measures it), whether `src/game/photo.js` can answer a "which animals are in frame" query without new code, and whether the world manifest test passes without a `walks` key.

## 12. Decisions for the owner

- **D1.** Build it at all, at **20** builder days (**[safari]** was 15), ranked 7th of 10. Default: yes, after the Tinytown and Skyreach decisions.
- **D2.** The save question (section 8): is a `walks` key for the Savanna approved in principle? Without it the world cannot be a normal catalogue place.
- **D3.** Herd detail: flat silhouettes for the mid and far herd (recommended) vs 3D for more of them (does not fit the iPad 7).
- **D4.** The dust storm as a fog-and-ring (recommended, works on the bare rung) vs a particle storm (prettier, dropped on the bare rung).
- **D5.** The race: a rubber-banded no-loss gazelle (recommended) or a real race with a time.
- **D6.** Zuri's name, and whether the herd species are real (wildebeest, zebra, gazelle) or stylised.

## 13. Safari merged in (2026-12-10)

Owner, 2026-12-10: "Merge Safari and Sunset Savanna". One world: no second place, no second `?switch`, no second map circle, no second `walks` key. The lion cub lead (Zuri, section 3), jobs A-D, the kopje, the herd LOD and the dust storm are all kept. Tags: **[E]** read in code this session, **[J]** judgment. (The "Photo Safari" pack at `docs/research/2026-12-08-world-pack-ideas.md:309`, rank 9, is a different scavenger-photo idea; this section does not build that pack.) Pictures: `tools/verify/savanna-mockups/safari-map.png` and `safari-view.png` (page `safari.html`, re-made with `node scripts/record-page.mjs --url file://<path>/safari.html --out tools/verify/savanna-mockups --shots safari-map,safari-view`; pictures are gitignored, flat 2-D paintings, not the renderer).

### 13.1 What changed

| Part | Before (2026-12-09) | Now |
|---|---|---|
| Idea | grassland, herds, lion cub | the same, **plus a safari trail** ridden in a gentle open-top cart |
| Animals | wildebeest-like, zebra-like, gazelle herds; calf | those, **plus giraffes, elephants at the hole, a resting rhino, birds** (13.3) |
| Jobs | A photo count, B calf, C butterfly, D gazelle race | A-D unchanged, **plus E "Spot the safari" (a picture card)** (13.4) |
| Watering hole | oval 26 x 12 m, herds drink at sundown | about 30 x 14 m, a **sunset gathering** with elephants, and the trail's last stop (13.5) |
| Triangle ceiling | about 45,000 | about 48,000 (13.6) |
| Builder days | about 15 | about 20 |
| Save | none expected; a `walks` key waits for the owner (section 8) | **unchanged**: the picture card is walk-scoped, no new key |

### 13.2 The safari trail (pictures `safari-map.png`, `safari-view.png`)

**What it is.** A closed loop of about 220 m (a squashed ring about 80 x 60 m inside the 110 x 110 m box), a wide pale dirt track with painted verge posts. The cat sits in a small **open-top safari cart**: wooden sides, a canvas roof on poles, no walls, two bench rows. She boards at a cart stop beside the arrival track and can hop off at any moment.

**It reuses `src/world/pathride.js` [E].** That file is the pure path sim (no THREE, no clock, `pathride.js:1-4`) with specs `boat`, `cart`, `sled` (`:20-24`). The stock cart is an open path with bumpers; a safari wants a **loop**, so the savanna's plan file adds its own spec record, as the Crystal Cave does for its cart (`src/world/crystalcartplan.js:4`, wrapped live by `src/world/crystalcartlive.js:40`, `createPathRide(C.TRACK_PATH, C.CART_SPEC, 0)`): `{ id: 'safari', vMin: 0.8, vMax: 2.2, laneHalf: 0, loop: true, bumpers: false, accel: 0.8, ease: 0.3, latSpeed: 0 }` (the boat's shape at a walking-to-trotting pace [J]) plus named stops through `withStops` (`pathride.js:157`). `hopOffSpot` (`:160`) already guarantees a free landing spot. **No new ride code**: the new files are a pure `savanna/safariplan.js` (path, stops, hop-off spots) and a live wrapper like `crystalcartlive.js`.

**Nobody drives.** As `pathride.js:6-8` says, the stick only nudges speed inside the spec's range; there is no steering. The cart has no driver and no driver figure; it paces itself like a park tram, and the child chooses only "a bit faster / slower" and "hop off". (D7 below asks if the owner meant something stricter.)

**Stops (five, a few seconds' dwell each):** (1) **Gate** (boarding); (2) **Zebra bend**; (3) **Giraffe grove**; (4) **Rhino rock**; (5) **Sundown hole** (13.5). At a stop the cart halts, a small card names the animal in plain words, and the photo key works as always.

**Kindness rules [J], each a test (13.7):**
- The trail never comes within **8 m** of any animal's rest spot, and every animal route keeps **6 m** from the cart.
- Animals **ignore the cart**: none flees, charges or is startled; nothing is hunted, chased or caught; the only tool is the photo.
- No animal behaves as a predator (section 11 item 4 stands).
- The cart is on rails and the path is checked against every collider, the hole's deep part and every route.
- Hop off, "Go home" and the pause menu always work, also in the storm; reduced motion halts the cart at the nearest stop and holds the animals still.

**Zuri on the trail [J].** Zuri trots beside the cart (a follower with a seeded offset, never ahead of the cat) and sits on the back bench at the last stop; her squeak is the "something to look at" cue. The cub stays the lead of the world.

### 13.3 More animals

Counts are [J]; the first throwaway measures them.

| Animal | Where | Near (under 25 m) | Mid / far | Behaviour (calm, seeded, ignores cat and cart) |
|---|---|---|---|---|
| Zebras | Zebra bend, plains | 4 | mid cut-outs | graze, walk a seeded route |
| Wildebeest-like, gazelles | plains (section 5) | calf only | mid, far | as before |
| **Giraffes** | Giraffe grove | 2 near, 1 browsing an acacia top | 2 mid | slow browse; only the head rises above the tree fade |
| **Elephants** | the hole: a mother, a calf, one more | 3, wading to the knee | 2 far | drink, a little spray |
| **Rhino** | Rhino rock | 1, lying down, a bird on its back | none | it **rests**: never charges, never stands for the cart; an ear flick |
| **Birds** | everywhere | 2 egrets wading, a few on acacias | flocks in the far `Points` draw | cross the sunset sky; one flock rises once |

No new animal system: near animals are the section 5a merged-mesh kind, mid and far are the same cut-outs and pooled `Points`, routes come from the same seeded group walker. The giraffe is the one new shape problem (a tall thin cut-out: one tall quad pair, 8 triangles, plus a small quad for the turned head). **Near count up to 18 (was 12)**, one `InstancedMesh` per near species (zebra, giraffe, elephant, rhino, egret) = **5 draws** (was 3); about +600 triangles. Elephants (about 160 triangles each) are the first thing trimmed on the bare rung.

### 13.4 Job E: "Spot the safari" (a picture card)

A fifth place job in `src/jobs/places/savanna.js`, next to A-D (names are proposals).

- **What she does.** Ride (or walk) the trail and **find six animals** on a picture card: zebra, giraffe, elephant, rhino, a bird, and a **mystery animal** (gazelle, wildebeest, warthog or a tortoise at the hole; a seeded draw per walk [J]). The card is a row of six soft silhouettes; each fills with a small drawing when found.
- **What counts as found.** The animal is **in view** (in the camera's cone, within 45 m, not hidden by the kopje or a tree) for a second, **or** she takes a photo with it in frame (the presence test of job A). Section 11 item 8 says it is not verified that `src/game/photo.js` can answer "what is in frame" without new code: the plan is a small pure helper (animal positions, camera, range) [J]. Seeing is enough, so a child who never presses the photo key can finish; the photo only adds the drawing to her album. **No wrong answer, no timer, nothing lost.**
- **Hints, never a fail.** Zuri's squeak and a soft glow on the next animal ahead; at each stop the next silhouette pulses. Each stop brings its animal within 8-25 m, so one full loop always shows all six.
- **The card.** When the sixth fills she gets the **picture card**: six drawings in a frame with a little sunset, shown on the existing story-card path (`src/placestory/`). **It is walk-scoped (no new stored field), and its drawings can go to the existing photo album**, so section 8 stands. D8 asks whether it should remember across walks; that is a save change and waits for the owner.
- **Never stuck.** The animals are reachable on foot too, so the card works for a cat on the trail's verge as well as one in the cart; reduced motion halts the cart and the walk still finishes it.

### 13.5 The watering hole at sunset

Section 1 already had herds drinking at sundown; it is now the **climax of the safari**.
- The trail's last stop, **Sundown hole**, sits on the south mud ring, 10 m from the water's edge (outside the 8 m rule).
- A **golden-hour light state** (a walk-scoped record like the storm: low warm sun, long shadows, warm haze, sun on the water) begins when the cart reaches that stop, or when she climbs the kopje at dusk. It is a look, not a hazard, and it is also the "calm sunset" that ends the dust storm (section 3 beat 3), so one state serves both.
- **The gathering:** three elephants wade in, zebras and wildebeest line the far bank, egrets cross, a flock rises once. It is the seeded route replayed at its sunset point, so LOD changes the picture only, never where an animal is (section 5a).
- Zuri sits on the back bench and her small roar closes the day. Jobs A and E can both finish here: the natural last picture.
- On the iPad 7 bare rung the golden hour is a fog and light colour change only; the spray and bird flock are dropped, and the scene still reads.

### 13.6 Budgets and start-up, after the safari

- **Start-up growth: 0, unchanged.** Trail, cart and animals are in the lazy savanna chunk; `pathride.js` is already a shared lazy module. Target stays under 0.5 kB; the 720 kB ceiling is not touched.
- **Triangles about 48,000** (was 45,000): +600 near animals, +300 cart and posts, +about 2,000 for the larger hole, more acacias and the rhino rock [J].
- **Draws** about 12 -> about **17** (near species 3 -> 5, the cart, the trail; the bird flock rides the existing far `Points` draw).
- **The iPad 7 throwaway** (section 5a item 4) now also carries the cart, the trail and 12 near animals and must hold 30 fps on the bare rung. Cuts, in order: elephant spray, elephants to 2, giraffes to mid cut-outs only, then the mid count halves.
- **Area chunk** about 70-90 kB gz [J] (was 60-80), under the 110 kB ceiling (`scripts/buildjson.mjs:54`); the staged-row option in section 6 applies from the start.

### 13.7 Test plan additions (to section 9)

1. **Trail plan (pure):** closed loop; every stop's `s` is inside it and has a walkable, collider-free hop-off spot; every path point is clear of the hole's deep part, the kopje and every collider by the cart's width; a full loop through `stepPath` returns to the start with `loop: true` and never a negative speed.
2. **Kindness sweep (pure):** along the path, no rest spot nearer than 8 m and no route sample nearer than 6 m over the whole seeded cycle; the rhino 10 m or more.
3. **Cannot get stuck:** a scripted rider runs two loops at minimum and maximum stick and hops off at every stop; no step blocked over 2 s; with reduced motion the cart halts and `Hop off` works.
4. **Job E:** the scripted ride finds all six in one loop, and so does a foot walk along the verge; seeing without a photo is enough; the mystery animal is stable for a walk seed and never one of the five fixed ones.
5. **Budget and size:** the `area-budgets.json` row at 48,000, `npm run build` and `npm run headroom`, the area chunk under 110 kB gz, start-up unchanged.
6. **Words and privacy:** card and stop texts pass the words lint in both sets; no player text, no network, no Supabase.

### 13.8 Slices, after the safari

- **Slice 1 (layout + trail, about 6 days):** section 10's slice 1, plus `safariplan.js`, the cart wrapper, the trail tests (13.7 items 1-3, no animals yet) and the bigger throwaway. The trail without animals is already a pretty ride, so slice 1 alone is shippable behind the flag.
- **Slice 2a (herds, about 5 days):** section 10's slice 2 unchanged.
- **Slice 2b (safari animals and job E, about 4 days):** giraffes, elephants, rhino, birds, the in-frame helper, job E and the card, the kindness sweep. Does not start before slice 1's throwaway passes.
- **Slice 3 (story + sunset, about 5 days):** section 10's slice 3, plus the golden-hour state (13.5), which also ends the storm.

Total about **20 builder days** (was 15).

### 13.9 Attacks and answers (safari)

1. **"Is a cart ride a driving game?"** No: no steering, no driver; the stick only nudges speed (`pathride.js:6-8`), and she can hop off.
2. **"Big animals near a small child are scary."** The 8 m rule, calm animals that ignore the cart, a resting rhino, the cub on the bench, no predator behaviour.
3. **"The look is unchecked."** Yes: the two new pictures are flat paintings of composition, as the first three were. Nothing can be seen in the game before slice 1.
4. **"Elephants will cost the iPad 7."** The cuts are written down (13.6) before any code; the throwaway measures the real cost.
5. **"Does this add a save key?"** No; D8 is the only route to one and waits for the owner.

### 13.10 New decisions for the owner

- **D7.** "No driving people": read as *no driver and no steering* (recommended), or stricter (no cart, only a walking trail)?
- **D8.** Should the picture card **remember across walks** (a collection)? Recommended: not in v1; it is a save change and waits for his yes.
- **D9.** The mystery animal: a seeded surprise each walk (recommended), or always the same sixth?
