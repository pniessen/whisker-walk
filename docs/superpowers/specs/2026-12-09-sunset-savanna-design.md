# Sunset Savanna: design (design only, 2026-12-09)

Lane E7 (future world planning), job `world-plan-savanna`. Docs only: nothing in `src/`, `features/`, `scripts/` or `test/` changes. Source idea: `docs/research/2026-12-08-world-pack-ideas.md:109` (section 5, rank 7 of 10 at `:187`: "Distinct 4, Value 4, Effort L (15 days)"); the same place appears as "Serengeti plains" in `docs/research/2026-12-08-world-landmarks-pack.md:95` and `:144` ("Same as Sunset Savanna; herd cost"). Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck. Tags: **[E]** read in code or a doc this session (file:line named), **[J]** my judgment. `.superpowers/PLATFORM.md` does not exist in this checkout, so no generator plan was read. Pictures: `tools/verify/savanna-mockups/{map,lookout,storm}.png` (pictures are gitignored by `.gitignore:76`; the page `tools/verify/savanna-mockups/index.html` is in git and re-makes them with `node scripts/record-page.mjs --url file://<path>/index.html --out tools/verify/savanna-mockups --shots map,lookout,storm`). They are flat 2D paintings of composition and sizes, not the game's renderer or final art.

## 1. What it is, and how it differs from the Moor and the Farm

Golden grass to the horizon, flat-topped trees, a rock outcrop (a *kopje*) to climb, a watering hole where three herd species come to drink at sundown (research `:111`). A lion cub, *Zuri*, is the story (`:113`).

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
- **The watering hole**: centre, an irregular oval about 26 x 12 m, shallow (wading, no swimming, so no new water code beyond what `src/world/water.js` already gives the Moor's lake). Mud ring, reeds (reuse `moorReeds`, `moor.js:473`, retinted).
- **The kopje (lookout rock)**: north-west, a stack of three tiered boulders reached by a stepped ramp. **Climbing is a walk up a ramp plus the existing perch/leap**, not a new verb: the top is a perch disc like `HIGH_TOR` (`moor.js:251`, a record with `y`, `r`, `rTop`) and the last step is a leap (`src/game/leap.js:1-4`, "any seat, perch or vehicle can use it"). A photo spot on top.
- **Grass plains**: everything else, with three shallow swells (heightfield) so the herd route is not a straight line.
- **Tall-grass patch** (stalk job): south-east, 12 x 8 m, in the grass hooks' `bare`/`tint` terms (section 5).
- **Gazelle ribbon line**: a flat east-west run on the plains, 40 m long, between two painted poles.
- **Flat-topped acacias**: 25-30 scattered, merged into the tree bucket (section 4).
- **Zuri's den**: a hollow in the kopje's foot, her home base. A tiny cave mouth, not a room.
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

**The ceiling.** The Moor's build ceiling is **70,000** triangles, 450 meshes, 380 casters (`test/fixtures/area-budgets.json:61-65`); the Farm's 62,000 (`:82`). The plan holds the Savanna to **about 45,000** [J: it has no buildings, so the ground and trees are cheap], a `staged` row only if it passes the ordinary area ceiling of 110 kB gz (`scripts/buildjson.mjs:54`, `AREA_GZIP_CEILING_KB`), which a no-buildings world should.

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
- **Triangle row:** a new row in `test/fixtures/area-budgets.json` (the owner's file; a new row is added, never an existing one raised): meshes about 90, casters about 40, triangles **about 45,000**.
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

- **D1.** Build it at all, at 15 builder days, ranked 7th of 10. Default: yes, after the Tinytown and Skyreach decisions.
- **D2.** The save question (section 8): is a `walks` key for the Savanna approved in principle? Without it the world cannot be a normal catalogue place.
- **D3.** Herd detail: flat silhouettes for the mid and far herd (recommended) vs 3D for more of them (does not fit the iPad 7).
- **D4.** The dust storm as a fog-and-ring (recommended, works on the bare rung) vs a particle storm (prettier, dropped on the bare rung).
- **D5.** The race: a rubber-banded no-loss gazelle (recommended) or a real race with a time.
- **D6.** Zuri's name, and whether the herd species are real (wildebeest, zebra, gazelle) or stylised.
