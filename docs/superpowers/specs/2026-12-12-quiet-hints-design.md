# Quiet hints: a tiered look for stars, pillars and glows in every area (DESIGN, 2026-12-12)

Docs only. No game code changes in this pull request. Written from `main` at `91d4d243d`. Builds on
`docs/superpowers/specs/2026-12-08-cue-language-design.md` (the one look per meaning, the limits of 2026-12-10) and
`docs/cue-coverage.md` (who reaches which mark).

> **Status 2026-12-18** (details and proof: `docs/reviews/2026-12-18-quiet-hints-spec.md`). Slices 1 to 4b are on `main`. **Built:** `src/cuetier.js` with `decide`,
> the `tag` on the Twinkle, Pillar and Call rings and on the jobs, stories, errands, finds, collectibles and goal Pillars, the lazy load, the Crystal Pillar, the
> four-point-star pin, finds for Jungle, Snowville and Treehouse, the Market's daytime glow dim. **Not built:** nothing yet *reads* `Mark.tier` (`limitMarks`
> still shows 2 stars and 1 ring set), `quietLayer` is an empty placeholder so no tier-2 ring or tier-3 pip is drawn, the census, the opacity pulse, the tier
> tests, the finds for six more places. Marks beyond 15 m are off, not pips. Read the sections below as the plan, not as what a child sees today.

## Why

The owner, 2026-12-12, from a screenshot of the Market Square with a Race running (five big gold four-point stars at once, plus glows
round stalls): *"Too many stars glowing at once. Is there a more subtle visual hint when many hintable objects are on screen, some lesser
glow or aura?"* and *"This should be deployed across ALL areas, not just one."*

What the code already does (so this design is a step on, not a restart):

- `src/cuemarks.js` `limitMarks` already caps **Twinkles at 2** (nearest, in view, within 8 m, a job's or story's own first) and **Call rings at
  1 set** (within 15 m, none while a card is up). It only sees marks made with `watch()` (the Twinkle and the Call rings).
- Everything else is **uncapped and unranked**: the Pillar (one per scene by convention, checked by name in `cuegoallive.js`, `moonacts.js:304`,
  `reefacts.js:646`), the Race hoops, the job sparkle pool, the job shaft, light pools, the daily goal lines, the old ring of the Crystal Cave, and
  every decoration glow.
- Nothing says that a *second* mark of the same task is less important than the first. A Race has five hoops; a hunt has several things to take; a
  story step lists several `take` points. They all want the full look.

**Not reproduced.** The screenshot is not in the repository, and from the code alone five full gold stars cannot happen with the cap in place (a
Race errand shows no star of its own: its hoops are tori, the next one wears the Pillar). Candidates for the five stars and the stall glows: find
Twinkles plus collectible Twinkles plus the Market glove/bell glints, a build from before the 2026-12-10 cap, or the festival `sparkle` cell and the
lantern/window glows of `marketdusk.js` (`LANTERN_DAY` 0.6: a lit lantern glows in full sun). Slice 1 starts with a **census** (a headless
picture of the Market with a Race running, every mark named) so the fix is built against the real five, not a guess. See risk 1.

## 1. INVENTORY

Every kind of hint or marker the game draws. "Cues on" is the default; `?cues=0` shows the old looks (rows marked **old**). Cost is meshes /
triangles / draws for ONE instance. A Twinkle is a sprite: 1 mesh, 2 triangles, 1 draw (a sprite is a quad, and transparent, so it is its own draw).

### 1a. The cue language (src/cuemarks.js, src/cuesigns.js): the marks everything should go through

| # | What | Drawn by | Areas | At once | Look | Removed | Cost |
|---|---|---|---|---|---|---|---|
| 1 | **Twinkle** "take or use this" | `twinkle` `cuemarks.js` (via `createTakeMarks`, `cuetakes.js`) | all (collectibles, errand takes, job and story takes, finds in Reef, Crystal, Market, Greenhouse, Jungle mango `jungleclarity.js`) | capped 2 in view within 8 m (`STARS`, `STAR_RANGE`) | warm gold 0xffc83c four-point star, dark rim, soft halo, 0.5 m, 0.9 m above the foot, swell 8 % over 4 s (still under reduced motion) | taken, step over, `dispose` | 1 / 2 / 1 (cloned material each) |
| 2 | **Pillar** "go here" | `pillar` `cuesigns.js`; goal places via `goalPillar` (`cuegoal.js` → `cuegoallive.js`) | story steps, errands, jobs (after the ladder wait or a meow); goal places: daily race and hoop trials (Neighborhood, Park, Seaside, Farm, Roofs), Moon, Reef (2), Greenhouse, Jungle, Treehouse, Long Dry deep | 1 by convention (name check `cue:pillar`), not enforced by a cap | pale gold 0xffd466, additive, 5 bands 24 m tall, 0.8 m wide, foot disc, fades inside 3 to 17 m, widens beyond 20 m; **no pulse** | step over, goal reached | 6 / ~168 / 6 |
| 3 | **Call rings** "someone calls" | `callRings` `cuesigns.js` | jobs and stories with a caller; Lighthouse kitten errand; waiting job troubles | capped 1 set, within 15 m, none under a card | 3 expanding pale rings 0xe7f3ff, opacity <= 0.4, 3.2 s loop | caller gone | 3 / 240 / 3 |
| 4 | **Paw trail** "follow this" | `pawTrail` `cuemarks.js`; also `scent.js`, `errandprops.js`, `pinesground.js`, `jobs/fx.js` | all, on a second ask | 1 per step | teal 0x35d3e6 paw decals, 3 to 24 of them, fading toward the end, 10 s | timer | up to 24 / 48 / 24 (each its own material) |
| 5 | **Confetti** "you did it" | `burst` `cuesigns.js` (and `fx.burst`) | all | few, 1.4 s | white and many colours, never gold | timer | 25 sprites / 50 / 25 |
| 6 | **Map pin** | `cueladder.js` `session.cuePin`, `ui/mappin.js` | jobs, stories (not errands) | 1 | 2D pin on the corner map | step over | none (2D) |
| 7 | **Camera beat, head turn, character line, call sound** | `cuebeat.js`, `glimpselive.js`, `cuesound.js` | stories, jobs | 1 | no marker drawn | ends itself | none |

### 1b. Race and errands (src/race.js, src/errands/)

| # | What | Drawn by | Areas | At once | Look | Removed | Cost |
|---|---|---|---|---|---|---|---|
| 8 | **Race hoops** | `race.js` `createRace` (`RING_LOOK`, `hoopgeo.js`) | every place that has a race (daily race, the errand, the Gorge climb) | 5 (1 thick + 4 thin) | next: thick candy hoop, white, opacity 1; upcoming: thin 0xbfe3ff opacity 0.55; passed: green 0.3; the one near the camera fades to 12 % | `reset()` on finish or walking off | 5 / 720 + 4 x 384 = ~2,260 / 5 |
| 9 | **Race pennant** with the ring number | `race.js` `placePennant` | same | 1 | pole and yellow flag, number on a canvas | with the race | ~3 / small / 2 |
| 10 | **Race start flag and pad** | `race.js` `standFlag`, pad of 8 paw stones | errand races | 1 | flag 2 x scale; `?cues=1` hides the pad and, while idle, the flag (the Pillar shows the way) | with the errand | pad 392 triangles |
| 11 | **Errand start marks** (hop, sniff, stalk, brave) | `markerrand.js`, `errandprops.js` | all 22 places that list the kind (`errands/spots.js`) | 1 per kind present (up to 5) | a small mark mesh at the spot; hidden with cues except where a Twinkle sits on the start (`startTake`) | with the errand | 1 to 4 meshes each |
| 12 | **Errand take Twinkles and the errand Pillar** | `cueerrands.js` (`createTakeMarks`, `pillar`) | all six kinds, all places | 1 Pillar, takes via the cap | as rows 1 and 2; the Pillar after 30 s or a meow | step over | as rows 1 and 2 |
| 13 | **Daily tallies** | `goals.js` | all | 0 marks | none by decision (spec 2026-12-08) | | none |

### 1c. Jobs (src/jobs/)

| # | What | Drawn by | Areas | At once | Look | Removed | Cost |
|---|---|---|---|---|---|---|---|
| 14 | **Job sparkle** (**old**, `?cues=0`; also what `live.js` falls back to when the cue kit is missing) | `sparkle.js` `createSparkle` | all 22 places | 6 ids x 8 points | one Points pool of 48, four-point warm white 0xfff2c8, 0.8 world units, rising 1 m per 1.7 to 2.9 s | step end | 1 / 0 (points) / 1 |
| 15 | **Quiet sparkle** (cues on) | `cuejob.js` `quietSparkle` | jobs with a carried glint (`key-glint`, `glasses-glint`) | 1 | a Twinkle | step end | as row 1 |
| 16 | **Job shaft** (**old**; with cues on it is built but `cued` turns its layers off) | `jobs/fx.js` `buildShaft`, step fx `shaft` | Woods, Reef, Crystal, Moon, Gorge and others via `beacon.shaft` | 1 to 2 | soft column 26 m, veil opacity 0.14, core 0.2, fades inside 5 to 22 m, sway (still under reduced motion) | step end | 2 / ~44 (more with `grad`) / 2 |
| 17 | **Light pool, stair glow** (**old**) | `jobs/fx.js` step fx `lightpool`, `stairglow` | Docks, Roofs, Lighthouse, House and others | per step | flat bright pool; stairs lit in turn | step end | 1 to 6 meshes |
| 18 | **Job trouble** "a job waits here" | `notice.js` `createTroubleCue`; with cues, call rings (`cuejob.js:270`) | every place with a job set: 1 to 4 troubles at once | 1 to 4 (ring cap shows 1) | sparkle (old) or rings; a call sound; a small creature | the job starts | row 3 or 14 |
| 19 | **Per-recipe `beacon` fields** (`sound`, `shaft`, `at`, `pools`, `stairs`, `actor`, `fx`) | recipes in `src/jobs/places/*acts.js`, 48 jobs in 22 places | all | per step | data for rows 16 to 18 and the call sound; under cues the marks are derived from step state (`stepTargets`), not from these | | none of its own |
| 20 | **Opening glimpse** | `glimpselive.js` | all jobs | 1 | camera drift and one caption | 3 s or any key | none |

### 1d. Place stories (src/placestory/)

| # | What | Drawn by | Areas | At once | Look | Removed | Cost |
|---|---|---|---|---|---|---|---|
| 21 | **Story step marks**: goal Pillar, `take` Twinkles, `caller` rings, paw trail, camera beat, pin | `cuestory.js` `createStoryCues` fed by each story's `cue()` | the 17 place stories, Mochi, Lantern Night (Neighborhood, Fair, House, Lighthouse, Docks, Roofs, Park, Greenhouse, Seaside, Farm, Snowville, Market, Woods, River, Moor, Pines, Gorge) | one step at a time; **all down while a place job is open** (`cuestory.js` `tick`) | rows 1 to 4 | step over (a white and pink burst answers) | as rows 1 to 4 |

### 1e. Goal places and finds

| # | What | Drawn by | Areas | At once | Look | Removed | Cost |
|---|---|---|---|---|---|---|---|
| 22 | **Goal Pillar** (the old ring became the Pillar) | `goalMarkNow` `cuegoallive.js` | Moon, Reef (Marlo, lanterns), Greenhouse, Jungle, Treehouse, hoop trials, races, Long Dry deep | 1 (a higher `rank` takes it; steps aside for any other `cue:pillar`) | row 2; the ring of motes stays (`setDrawRange`) | goal reached | 6 / 168 / 6 |
| 23 | **Crystal Cave meow ring** (not converted, gap A of `cue-coverage.md`) | `crystallife.js:262-380` | Crystal Cave | 1 | own gold ring and column | | a ring and a column |
| 24 | **Goal line, edge arrow, guide chip** | `moonguidelive.js`, `reefguidelive.js`, `crystalguidelive.js`, `greenhouseguidelive.js` | Moon, Reef, Crystal, Greenhouse | 1 each | 2D DOM: words, a turning arrow with metres, a chip by the helper's bubble (kept by owner decision 2026-12-04) | goal done | none (DOM) |
| 25 | **Find Twinkles** (found by being there) | `findMarks` (`cuetakes.js`), `reeffinds.js`, `crystalfinds.js`, `marketlifeparts.js`, `greenhousecues.js` | Reef, Crystal, Market, Greenhouse (Jungle, Snowville, Treehouse, Moon, Lighthouse, Roofs, House, Farm, Fair have find systems and **no mark**, gap D/F) | via the cap of 2 | row 1 | found | row 1 each |
| 26 | **Collectible Twinkles**: orbs, gold mice, found outfit, holiday finds | `createCueCollectibles` `cuetakes.js`, made at `game/walk.js:705` | all places, one walk-wide hook | via the cap | row 1; the old glints (`find:twinkle`) are hidden | taken | row 1 each |
| 27 | **Place errand glints** (Market glove and bell, Crystal glove, Reef shell) | `marketcues.js`, `crystalerrandlive.js`, `reeferrandlive.js` | Market, Crystal, Reef | 1 to 2 | old: sprite 0xfff2c8, 0.55 m; with cues a Twinkle stands in and the sprite is hidden | errand done | row 1 |
| 28 | **Hidden-spot motes and stone/shell glints** (**old**) | `greenhousecues.js`, `crystallife.js`, `reefmarlo.js` | Greenhouse, Crystal, Reef | several | little glints; hidden when `takeMarks` is up | | small |

### 1f. Not hints, but they look like hints (decoration; `deco`, `decoHex`, `decoRgb`, 31 files)

| # | What | Drawn by | Areas | Look | Cost |
|---|---|---|---|---|---|
| 29 | **Sparkles and glints** | `fx.js`, `fairlive.js`, `marketfest.js` (`FCELLS.sparkle`), `snowvillelight.js` (glints, halos), `garden.js` (fountain), `junglebeauty*.js`, `roofssky.js`, `greenhousevista.js`, `lighthouseweather.js` | Fair, Market, Snowville, Garden, Jungle, Roofs, Greenhouse, Lighthouse | with cues on they are round white or pink, never a gold four-point star | Points or sprites, per place budget |
| 30 | **Lantern, window and lamp glows** | `marketdusk.js` (`LANTERN_DAY` 0.6, `WINDOW_DAY` 0.3), `snowvillelight.js`, `lighthousenight.js`, `marketnight.js` | Market (the "glow round stalls" of the screenshot), Snowville, Lighthouse | emissive material or halo sprite; warm; present by day | in the place budget |

### 1g. Worlds that have no hint marks of their own

Aurora, Bonebrook, Hollow, Venice, Lakefen (ladder worlds on `main`; `features/worlds.json` lists no jobs and no story for them) and Den,
Playroom, Skyreach, Upstairs: no hint maker lives in their files. They get only the walk-wide rows: collectibles (26), the daily tallies (no mark), and
the daily race where the walk makes one. Their `goalTypes` lists (`aurora.js:65`, `bonebrook.js:99`, `hollow.js:68`, `venice.js:54`, `lakefen.js:77`)
are daily-goal kinds, not markers. Garden has fountain sparkles (decoration, row 29). **Any new world adopts the tiers for free** because the walk-wide
rows go through the shared module; a world with its own marks must use rows 1 to 4, never a private star (the pin test in slice 4 enforces it).

**Count: 30 kinds of hint or marker** (rows 1 to 30; row 19 is data for others, row 13 draws nothing), in **9 makers that matter** for this
design: Twinkle, Pillar, Call rings, paw trail, Race hoops, job sparkle/shaft/pools (old), goal Pillar, Crystal ring (old), decoration glows.

## 2. THE HIERARCHY

### 2.1 What a "task" is

A **task** is one open thing the child is doing: a story step, a job (and its current step), an errand run, a Race, a hunt, a find hunt in a
place. Each mark belongs to a task and says whether it is that task's **next** target. Same-kind marks of one task are tiered against each other;
different tasks are ranked against each other by class (2.3).

### 2.2 Three tiers

| Tier | Which marks | Look | Rules |
|---|---|---|---|
| **1: the next** | the single next target of the winning task | the full marker as today: the Twinkle (take) or the Pillar (go) or the Call rings (call). Slow pulse: opacity-only, about 4 s round, +/- 12 %, never scale or movement, so it **keeps going under reduced motion** (today `stillMotion` freezes the Twinkle's swell: see risk 2) | the only place a four-point star or a column ever appears: **a star always means "this is it"** |
| **2: the rest of the task** | every other goal of the same task: the later hoops of a Race, the other things to take in a hunt, the other `take` points of a step | a small flat ground ring (0.5 m across, a band about 0.08 m wide, same family colour, opacity about 0.25 and a thin dark outer edge so it still reads on snow and sand), no star, no bloom, no sprite. As it becomes next (the previous one taken, or she comes within about 3 m of the one before): opacity 0.25 to 0.5 and size to 1.3 over 0.4 s, then it swaps to tier 1 with a 0.4 s cross-fade | quiet but never absent: a child must still be able to find the rest by sight |
| **3: far or optional** | finds nobody asked for, collectibles, a waiting job's trouble, another task's marks that lost the slot (2.3), anything beyond about 15 m | a small pip: a round dot 0.25 m, opacity 0.35, same family colour, no ring | beyond about 15 m a mark shrinks to a pip; inside about 6 m it is full again **if a slot is free** (else tier 2). Between 6 and 15 m it holds its last tier (hysteresis: 1 m, 0.5 s, so nothing flickers at an edge) |

A tier 2 or 3 mark is the same **family** as its tier 1: take stays gold, go stays pale gold, call stays white-blue, trail stays teal. Only the
shape and strength change (star to ring to pip). No new colour is introduced.

### 2.3 The cap and the priority rule

- **At most 1 full-strength marker (tier 1) on screen**, **2 only when the second is within press reach** (the owner's *generous reach* rule:
  `PRESS_R` 2.5 m of a start that answers E, or the reach of a take). The thing she can press right now takes a slot whatever its class, so a
  prompt ("E - pick up") never sits on a thing drawn as a pip. The Pillar and the Twinkle of the same target count as one marker (the Pillar
  fades out inside 3 m as it does today, and the star carries on).
- **Priority classes** (lower wins the slot; the rule from the brief): **0 story step, 1 job step, 2 errand (and goal-place Pillar), 3 find or
  collectible, 4 ambient** (a waiting job's trouble, decoration that wants a hint look). Within a class the nearest next target wins; the one that
  held the slot keeps it until another is clearly nearer (the 4 m switch rule already in `cueerrands.js` `SWITCH_BY`).
- A losing task's marks **drop one tier** (tier 1 to 2, tier 2 to 3, tier 3 stays), not off: a Race running in the Market turns the find
  Twinkles into pips and the glove glint into a ring, and the Race's own next hoop and Pillar stay full.
- Today's "while a job is open, the story's marks are all taken down" (`cuestory.js` `tick`) and "goal places step aside for another Pillar"
  (`cuegoallive.js`) become two cases of this one rule and are removed from their makers.
- **Where the rule lives**: one function, `decide()` in the new module (section 3), called from the hook `limitMarks` already has (the scene's
  `onBeforeRender`, once per frame, before the draw). It replaces the two-star/one-ring selection there; `STARS`, `STAR_RANGE` and `RING_RANGE`
  stay exported so `test/cuelimits.test.js` keeps its meaning.

### 2.4 Checks against the owner's cue rules

| Rule | How the tiers meet it |
|---|---|
| Cue by **sight** first; words and sound only extra | all three tiers are pictures; the next target is **always** tier 1, so the quiet tiers never carry the one thing a child needs. Sounds, lines, the camera beat and the help ladder (when the Pillar comes) are untouched |
| Usable things say what to press with `{Act}` | the prompt is the interact system's, not the marker's; a thing inside press reach is forced to tier 1 (2.3), so the prompt and the star always agree |
| Never a dead press | a tier 2 or 3 mark is never offered as pressable by itself; `starpress.js` keeps being offered last and is untouched; a thing that answers E is always full while she stands in reach |
| Generous reach | the same reach override; tier 3 to full is at 6 m, wider than any press reach |
| `?cues=0` | the module is not loaded (`cuesOn()` false: `cues.js` hands out `null`, the chunk is never fetched). The old looks stand exactly as today (sparkle pool, shafts, light pools, the old rings), **including their busyness**: `?cues=0` is the "show me the old look" switch and is not quieted. Docs say so |
| Reduced motion | tier 1 pulse is opacity-only (see risk 2); tier 2 and 3 are still; promotions cross-fade in 0.15 s instead of 0.4 s; no scale growth, the "brightening" is opacity only. No sway, no rise, no expanding rings (Call rings keep their existing still pose, `reduced` already draws them once, half spread) |
| TV / Board | sizes follow the couch scale (`tvScale`, `moontv.js`): ring band and pip are drawn 1.4 x larger and tier 2 opacity has a floor of 0.35 on TV, because a low-opacity ring washes out on a living-room screen at couch distance; the instanced layer is two draws in total, so the Board's draw budget (`docs/headroom.md` and the perf KPI work) is spared. Picture-checked at TV size |
| Never a gold four-point star for decoration | untouched (`deco` rule, `test/cuedeco.test.js`); slice 4 adds a pin that no module outside the three mark files builds a four-point-star sprite |

### 2.5 Costs of the new looks

- Tier 2 ring: one shared `RingGeometry(0.42, 0.5, 24)`, 48 triangles; tier 3 pip: `CircleGeometry(0.125, 8)`, 8 triangles. Both are drawn through
  **one `InstancedMesh` each, per scene** (capacity 32 each, `userData.noMerge`, no shadow, depth write off, one shared basic material with a
  per-instance colour and opacity). So the whole quiet layer is **2 draws and at most 32 x 48 + 32 x 8 = 1,792 triangles**, however many hints are
  about, against 1 draw and 2 triangles *per* star today. With one or two stars the quiet layer costs more triangles and two draws; with three or
  more marks it costs fewer draws, and it is the busy screens (the Market) that matter. Race hoops, the thin 384-triangle tori, are **not replaced**
  (see slice 1 and risk 3).
- Pillar: unchanged (it only shows for tier 1 and the ladder).

## 3. ONE SHARED MODULE

**`src/cuetier.js`**, a lazy file beside `cuemarks.js` (same rule: only imported by the lazy chunks that already draw marks; never by start-up
code; `src/cues.js`, the start-up file, is **not touched**, so start-up growth is 0 kB). It holds no art: only the decision and the quiet layer.

```js
// what a maker says about its mark (all optional: the defaults keep today's behaviour)
/** @typedef {{ cls?: 0|1|2|3|4, task?: string, next?: boolean, reach?: number }} HintTag */
export const CLASS = Object.freeze({ story: 0, job: 1, errand: 2, find: 3, ambient: 4 });
export const FULL_MAX = 1, FULL_MAX_REACH = 2, PIP_FAR = 15, FULL_NEAR = 6; // metres; tuned by pictures
/** decide(marks, cat, camera) sets m.tier = 1|2|3 (or 0: off) on every watched mark; called by limitMarks once a frame. */
export function decide(marks, cat, camera) {}
/** The tier a single mark would get by distance alone (pure; for tests and for makers that want to ask). */
export function tierOf(tag, d, held) {}
/** The scene's quiet layer: set(i, family, at, tier, k) / flush(). Made once per scene, on the first mark that asks. */
export function quietLayer(scene, { reduced, tv }) {}
```

How each existing maker adopts it, smallest change first:

- **`cuemarks.js`**: `Mark` gains `tag` and `tier`; `watch(mark)` is unchanged; `limitMarks` calls `decide()` and then `shows(m, tier === 1)`
  for sprites, and hands tier 2 and 3 marks to `quietLayer`. `twinkle(at, { size, reduced, job, tag })`, `callRings(..., { tag })` and
  `pillar(at, { tag })` take one new option. **Default tag derives from the existing `job` flag** (`job: true` is class 1 and next; otherwise class
  3), so a maker that is not touched behaves as it does today, plus the new cap.
- **`createTakeMarks` (`cuetakes.js`)**: `set(id, at, tag)` takes an optional third argument; `createFindMarks` passes class 3, the collectible hook
  passes class 3 (outfits class 3), `cueerrands.js` passes class 2 with `next` for the leg in progress.
- **`cuestory.js`**: `syncStars` passes `{ cls: 0, task: key, next: i === nearest }`; the caller rings `{ cls: 0 }`; the Pillar `{ cls: 0, next: true }`;
  the "all down while a job is open" lines go (the rule does it).
- **`cuejob.js`**: its stars pass `{ cls: 1, task: jobId, next }` (the first of `stepTargets` is next); troubles pass `{ cls: 4 }` so a waiting job's call ring
  is a pip beyond 15 m, and a Call ring within 6 m.
- **`cueerrands.js` / `race.js`**: the errand and the Race register their task (`cls: 2`) so finds and collectibles drop a tier while they run. **`race.js` is
  not edited for the hoops** (the frozen flat-trace fixtures count its objects; risk 3); the registration happens in `errands/cueerrands.js`.
- **Goal places** (`cuegoallive.js`): `goalMarkNow` passes `{ cls: 2, next: true }`; its "step aside while another Pillar stands" check is replaced
  by the shared one. The six goal places keep calling `goalPillar(scene, { rank })` unchanged.
- **Old looks** (rows 14, 16, 17, 23, 28): untouched. They exist only with `?cues=0` (or before a chunk arrives), so they never share a screen with the tiers, except
  the Crystal ring until gap A lands (it is listed in slice 4).

Lazy-chunk rule: nothing in a stage chunk imports `cuetier.js` directly. A stage reaches marks through `takeKit` (`cues.js`) or the `goalPillar` door as
today, so the tight story chunks (Treehouse story 62.8 of 65 kB, Snowville 60.7, Jungle 60.8, Crystal all stages 119.9 of 122) gain only the few bytes of a
`{ tag }` literal, or nothing.

## 4. BUILD ORDER (slices; each its own small pull request, in order)

### Slice 0 (inside slice 1): the census
Before any change: a headless picture of the Market with a Race running (and the Reef and the Fair), with every mark in the scene named by its
`name`/`userData` and counted. Settles risk 1: which five things were the stars. Output: a short table in the slice 1 pull request.

### Slice 1: the shared module, the cap, and Race
- **Files**: new `src/cuetier.js`; `src/cuemarks.js` (`limitMarks`, `Mark`, the one new option); `src/errands/cueerrands.js` (register the running errand as a class 2
  task, including the Race); `src/cuetakes.js` (third argument of `set`).
- **Size**: start-up 0 (no start-up file touched; `startup-kb.json` not re-recorded). The walk's cue chunk gains about 1.5 to 2 kB gzip for the module and the layer
  (to be measured; place budgets in `docs/headroom.md` are not hit, since the file loads once in the cue chunk, not per place). The 720 kB start-up ceiling stays untouched.
  A quiet ring costs 48 triangles in one shared draw against a star's 2 triangles and its own draw.
- **Tests (rows, no new file)**: `test/cuelimits.test.js` gets rows: cap 1 (and 2 with a thing in reach); class order story > job > errand > find; the loser drops one tier,
  not off; tier by distance with hysteresis (15 m and 6 m); reduced-motion pulse is opacity-only; `?cues=0` never fetches the module (extend the existing `cues.test.js` flag
  row); the Market-with-a-Race case as a fixture of marks (cap holds, finds are pips). The flat-trace fixtures are run first and last and must stay byte-identical.
- **Owner picture-check**: Market with a Race running, before and after (phone and TV size, day and dusk); reduced-motion variant.

### Slice 2: errands, finds and collectibles
- **Files**: `src/cuetakes.js` (finds and collectibles at class 3), `src/world/marketcues.js`, `reeffinds.js`, `crystalfinds.js`, `marketlifeparts.js`, `greenhousecues.js`, `jungleclarity.js`
  (a `tag` each, one line); `src/errands/brave.js:91` and `stalk.js:111` only if the owner answers gap E.
- **Size**: a `{ tag }` literal per site, under 0.3 kB across the stages; Crystal (2.1 kB spare in all stages) and Treehouse story (2.2 kB spare) get no addition: their marks go through `takeKit`.
- **Tests**: rows in `test/cuefinds.test.js` and `test/cuelimits.test.js` (a find while a race runs is tier 3; a find within 6 m is full when a slot is free); one row in `test/cuechecks.test.js`.
- **Owner picture-check**: Reef finds, Crystal Cave finds, a Greenhouse hunt, the Hop and Sniff errands.

### Slice 3: job beacons and story cues
- **Files**: `src/jobs/cuejob.js` (tags, troubles as ambient), `src/placestory/cuestory.js` (tags, remove the "all down while a job is open" special case), `src/jobs/fx.js` and `notice.js` untouched
  (they are the old looks). Recipes' `beacon` data is not touched.
- **Size**: net zero or negative (the special cases are deleted); jobs chunk ceilings are not hit.
- **Tests**: rows in `test/cuestory.test.js` and `test/cuejobs.test.js`: a story with five `take` points shows one star and four rings; two tasks at once give one full marker; a job's trouble is a pip at 20 m
  and rings at 5 m.
- **Owner picture-check**: the Odd Sock story (Neighborhood), the Docks job set, the Fair, Lantern Night at Snowville.

### Slice 4: the long tail of per-place glows (several small passes, one place each, merged as ready)
- Goal Pillar tags (`cuegoallive.js`); the Crystal Cave meow ring becomes the Pillar (gap A, `cue-coverage.md`); the finds of the places that have none (gap D/F, **the owner's yes needed**, risk 4);
  Market's daytime lantern and window glows while a hint is on (**the owner's yes**, risk 5); one pin test that no module outside `cuemarks.js`, `cuesigns.js`, `cuetier.js` builds a four-point-star sprite or Points texture
  (a source-text pin: it reads source with `readSource`, so add it to `docs/pin-tests.md` as class B).
- **Size**: each pass within its place's budget; the Crystal pass deletes the old ring code and should shrink that stage.
- **Tests**: rows in each area's `*.contract.test.js` where a place changed, never a new file; `docs/cue-coverage.md` updated.
- **Owner picture-check**: one before/after sheet per place touched.

Every slice: typecheck, typecheck:nia, anycheck, filesize, cycles, fnlength, lint, the full suite, build and headroom; no baseline raised.

## 5. RISKS and questions only the owner can decide

1. **The five stars are not reproduced.** The code caps Twinkles at 2 already, so the screenshot shows either a build from before the cap, or other things (finds,
   glints, festival sparkles, lantern glows). The census (slice 0) settles it; the screenshot itself would help (put it in the PR comments, not in the repo).
2. **Reduced motion and the pulse.** The brief wants the tier 1 pulse to stay under reduced motion; today the Twinkle's swell is held still by the device or in-game setting.
   Proposed: an opacity-only breath (about 4 s round, +/- 12 %, no scale, no movement). If the owner would rather everything stand still, tier 1 is simply steady and the star is
   the brightest thing on screen. **Decide: pulse allowed under reduced motion, yes or no?**
3. **Race hoops are not made quiet.** The Race's later hoops are already tier 2 in look (thin, 0.55 opacity, 384 triangles each), and `race.js` feeds the frozen flat-trace
   fixtures. Replacing them with ground rings would save about 1,300 triangles but may change the fixtures; this design leaves `race.js` alone, and a later pass may
   try it only if the fixtures stay byte-identical (otherwise HQ re-records, never a builder).
4. **Finds from afar.** With tiers, a find nobody asked for is a pip beyond 15 m and a full star inside 6 m. Is exploring a find from afar part of the fun (then pips are right), or should a find show
   nothing beyond 15 m (the map has no pin for it)? And should the places with finds and no mark yet (gap D/F) get them at all? **One yes or no.**
5. **Daytime lantern and window glows.** The "glow round stalls" may be decoration (`LANTERN_DAY` 0.6 shows a lit lantern in full sun, a deliberate beauty pass). Dim them while any hint is
   on screen, or leave them? Taste, so the owner's.
6. **Cap of 1 or 2.** Proposed 1, plus a second only for a thing in press reach. If a child with two things to take in one spot should see two stars, say so.
7. **Contrast.** A 0.25 opacity ring can vanish on snow (Snowville), sand (Seaside) or a bright quay. The dark outer edge and the TV floor of 0.35 are the answer; only the pictures can prove it.
8. **`?cues=0` stays busy** by design. Fine unless the owner wants the old looks thinned too.

## How this was checked

Read, not run: `src/errands/race.js`, `errands/index.js`, `errands/cueerrands.js`, `errands/markerrand.js`, `game/starpress.js`, `placestory/cuestory.js`, `cuemarks.js`, `cuesigns.js`, `cuetakes.js`, `cues.js`,
`cuegoal.js`, `cuegoallive.js`, `race.js`, `hoopgeo.js`, `jobs/notice.js`, `jobs/sparkle.js`, `jobs/fx.js`, `jobs/cuejob.js`, `jobs/glimpselive.js`, `world/marketcues.js`, `world/moonstarlive.js`,
`world/moonguidelive.js`, `features/worlds.json`, the world files of the ladder worlds, `docs/cue-coverage.md`, `docs/headroom.md`, `docs/pin-tests.md`. Triangle counts are computed from the geometry arguments
(not measured in a browser). The estimates of kB are estimates until slice 1 is built. No game code, no test and no baseline was changed by this document.
