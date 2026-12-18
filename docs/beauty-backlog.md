# Whisker Walk: beauty backlog

Drafted 2026-11-26 against main at 1b51b9e2. A ready, ranked, launchable list of beauty passes, so that an idle jobsite always has something good to run.

Sources: `npm run build` output (kB), a one-off build of every area through the `test/budget.test.js` counting function (meshes, casters, triangles), the budget rows themselves, `git log` (beauty / polish commits), `docs/superpowers/plans/*polish*`, `src/musicthemes.js`. Anything hand-counted or guessed is marked **(est.)**. Sizes in the headroom tables come from `npm run build`; a `npm run headroom` script is being queued, and when it lands it replaces the hand-copied numbers (re-measure with it, do not trust this file's numbers after the next wave).

## 1. How the backlog is used

**Priority rule (owner, 2026-11-26): beauty passes are FILLER.** Order of work:

1. **Intentional queue**: in-flight waves, new areas (Snowville, Treehouse, Jungle, ...), interconnectivity, wave-2 milestones.
2. **Small enablers**: the headroom script, staging moves that free room, test/CI fixes.
3. **Beauty filler**: this file.

A beauty pass never blocks or delays a queued build, and never takes a builder slot that a queued build could use. If in doubt, the queued build wins.

**Idle rule.** When no builder is free for items 1 and 2 and a slot is open:
- pick the top **unblocked** entry in the ranked list (section 3) that does not touch files an active builder touches (check `git worktree list` and each live branch's `git diff --name-only main`; shared files such as `src/render/sky.js`, `water.js`, `dusk.js` are the usual clash);
- max 3 builders at once, counting queued builds first;
- one entry per builder, one commit, merged and pushed under the standing autonomous-merge rule;
- log the pass in section 8 with date, commit and kB; strike or re-rate the entry.

**Standard rules every entry carries (the "STD block").** A lean-builder runs an entry unchanged if it follows these:
- Instanced or merged into the area's existing material buckets; the entry states a **draw-call cap** (usually 0 new meshes, max +1 noCast mesh). Per-vertex colour beats new meshes; new meshes cost draws, triangles are cheap (docs/VISUAL-PASS.md section 0).
- Animation freezes under reduced motion (shown still, not removed). LOW/LITE tiers draw less: drop the layer or halve its counts.
- Randomness comes from the pass's **own seeded stream** (not the walk's shared stream), so every existing seeded layout stays put.
- No banned words (`src/blocklist.js` and the owner's list); any new visible text exists in **both word sets** (Clan and everyday; `src/wordset.js`).
- The entry's budget line is stated; the pass re-pins the area's row in `test/budget.test.js` to measured +12% if it moves, and a staged area's ceiling in `scripts/buildjson.mjs`.
- Focused tests for changed files, then `npm run build`. A picture page `verify-<area>-beauty.html` (as the Crystal, Reef and Moon rounds did) shows before and after.

**Sizes.** S = one builder, one session, one or two files. M = two or three files or a shader plus data. **Impact** H/M/L is an estimate of how much a child notices it walking normally. **Rank score = impact / size** with H=3, M=2, L=1 and S=1, M=2 (so H/S = 3, M/S = 2, H/M = 1.5, M/M = 1, L/S = 1, L/M = 0.5). BLOCKED entries go last regardless of score.

## 2. What makes an area rich (checklist)

Score an area against these before picking a pass; the weakest line is the next pass.

1. **Ground variation**: at least three ground tones plus wear (paths, dust, mud, litter) and edge shading where ground meets objects.
2. **Mid-height clutter**: shrubs, crates, tubs, flowers between ankle and shoulder height, in clumps not in rows.
3. **Vertical interest**: something tall on every sightline (trees, chimneys, flags, towers), and a distinct skyline.
4. **Colour accents by zone**: each zone of the area has its own accent hue (not one shared palette).
5. **Light pools**: lamps, windows and shafts that make local light (dusk matters most), plus a distinct fog/sky mood for the area.
6. **Life**: small ambient creatures or movement that are not the player's mission (birds, butterflies, drifting smoke).
7. **Sound**: an area music theme and at least one place-specific ambient sound.
8. **Signage and story props**: things that say what happened here (a half-built sandcastle, a dropped hat) in both word sets.
9. **Seasonal/time dressing**: bunting, lanterns or colour shifts for dusk, weather and events, cheap to switch on.

## 3. Ranked list (unblocked first)

Top entries by score; ties broken by lower budget risk. Each entry's full brief is in section 5 under its area. IDs: area prefix + number.

| Rank | ID | Score | Impact/size | One line |
|---|---|---|---|---|
| 2026-11-27 | ~~PIN-2~~ | see git log | pines chunk 43.9 -> 48.0 kB; start-up 0 | Frost-tint patches (vertex colour) plus fallen twigs, tree roots, three amber fairy rings and path-edge tufts with harebells, folded into the pines floor mesh (no new mesh or draw; place triangles 67,403 -> 68,313, row 70,000 unchanged); picture page verify-pines-beauty.html |
| 2026-11-27 | ~~PIN-1~~ | see git log | pines chunk 43.9; start-up 0 | Needle-litter and sun-pool vertex colour (0 triangles); one noCast additive shaft mesh, strips only (worst spot 67,597 -> 67,697 triangles, 145 -> 146 meshes; row ceilings 152/80/70,000 unchanged); LOW/LITE hide, still under reduced motion; no picture page |
| 2026-11-27 | ~~WDS-1~~, WDS-3 part | see git log | woods chunk 30.0 -> 31.7; start-up 0 | Sun dapples and yellower greens as ground colour (0 triangles); fallen twigs, tree roots, three fairy rings, path-edge tufts and wood anemones folded into the forestFloor mesh (+569 triangles, 68,810 -> 69,379; no new mesh or draw; row 70,000 untouched); picture page verify-woods-beauty.html |
| 1 | NBH-1 | 3.0 | H/S | Front-garden flower clumps and lawn colour patches on the Neighborhood street |
| 2 | ~~NBH-2~~ | done | H/S | ~~Dusk window glows and porch-lamp light pools on the street houses~~ Done: section 8 |
| 3 | ~~PRK-1~~ | 3.0 | H/S | Park flower beds and meadow clumps (done 2026-11-27, parkbeauty.js) |
| 4 | ~~MKT-2~~ | done | H/S | Done 2026-12-05: Market string bulbs and lantern light pools at dusk |
| 5 | ~~LGT-1~~ | 3.0 | H/S | ~~Lighthouse sea sparkle path and whitecaps~~ Done: section 8 |
| 6 | ~~SEA-1~~ | 3.0 | H/S | Seaside tide-foam lines and wet-sand sheen (done 2026-12-05, section 8) |
| 7 | MOR-1 | 3.0 | H/S | Moor heather drifts and gorse patches (vertex colour only). Conflict, see `docs/reviews/2026-12-11-beauty-backlog-doc.md` finding 1: the tint is in `moordress.js` since `6ba4ba3c9`, yet the owner parked heather |
| 8 | ~~RIV-1~~ | 3.0 | H/S | ~~River sparkle and foam round the stepping stones~~ Done: `riverbeauty.js` |
| 9 | ~~FRM-1~~ | 3.0 | H/S | ~~Farm crop-row colour variation and field-edge wildflowers~~ Done: `farmbeauty.js` |
| 10 | ~~ROF-1~~ | done | H/S | Done 2026-12-05: Rooftops warm window flicker (the smoke was already in `roofsair.js`) |
| 11 | ~~GRN-1~~ | 3.0 | H/S | ~~Greenhouse condensation drops on the glass (no mesh)~~ Done: section 8 |
| 12 | ~~HSE-1~~ | 3.0 | H/S | ~~Old House dust motes in window shafts~~ Done: `houseair.js` |
| 13 | ~~PIN-1~~ | 3.0 | H/S | ~~Pines needle-litter ground and sun shafts~~ Done: section 8 |
| 14 | ~~GRG-1~~ | done | H/S | ~~Gorge strata bands and wet streaks on rock walls~~ Done 2026-12-05: section 8 |
| 15 | CMP-1 | 3.0 | H/S | Clan camp fire glow pool and drifting sparks (shared camp code) |
| 16 | ~~DCK-1~~ | 2.0 | M/S | ~~Docks water glints and lamp reflections~~ Done: `docksbeauty.js` |
| 17 | ~~DCK-2~~ | 2.0 | M/S | ~~Docks lantern light pools on planks at dusk~~ Done: `docksbeauty.js` |
| 18 | ~~PRK-2~~ | done | M/S | ~~Park dappled light pools under trees~~ Done 2026-12-09 (#470): section 8 |
| 19 | ~~NBH-3~~ | done | M/S | ~~Street pavement wear, leaf litter, puddle sheen~~ Done 2026-12-09 (#526): section 8 |
| 20 | ~~MKT-1~~ | done | M/S | ~~Market cobble variation, chalk marks, puddles~~ Done 2026-12-09 (#495): section 8 |
| 21 | ~~MKT-3~~ | done | M/S | ~~Market awning pattern variety~~ Done 2026-12-11 (#1235, `marketawnings.js`): section 8; the hand-painted sign boards were not part of it |
| 22 | ~~LGT-2~~ | done | M/S | ~~Lighthouse thrift clumps and wind-bent grass sway~~ Done 2026-12-09 (#620): section 8 |
| 23 | FRM-2 | 2.0 | M/S | Farm dusk window glows and lantern pools |
| 24 | ~~ROF-2~~ | done | M/S | ~~Rooftops rooftop gardens and pot-plant clumps~~ Done 2026-11-27 (`92544c0e3`): section 8 |
| 25 | ~~ROF-3~~ | done | M/S | ~~Rooftops rain-puddle sheen~~ Done 2026-12-09 (#481): section 8 (lamp pools not part of it) |
| 26 | ~~HSE-2~~ | done | M/S | ~~Old House cat-toy and scratch-wear story props~~ Done 2026-12-09 (#650): section 8 |
| 27 | RIV-2 | 2.0 | M/S | River bank reed and lily clumps |
| 28 | ~~PIN-2~~ | 2.0 | M/S | ~~Pines frost-tint ground patches~~ Done: section 5 |
| 29 | ~~GRN-2~~ | 2.0 | M/S | ~~Greenhouse bloom colour variety on beds~~ Done already: section 8 |
| 30 | ~~DEN-1~~ | done | M/S | ~~Den warm glow pools and nesting rugs~~ Done: `dendetail.js` (02c70ad4) |
| 31 | ~~SEA-2~~ | done | M/S | ~~Seaside towels, buckets and kite props~~ Done: section 8 |
| 32 | ~~SEA-3~~ | done | H/S | Done 2026-12-05: Seaside warm low-sun sky band at dusk (section 8) |
| 33 | ~~WDS-1~~ | 3.0 | H/S | ~~Woods dapple and moss colour variance (vertex colour only, geometry-free so not blocked)~~ Done: `woodsbeauty.js` |
| 34 | ~~MOR-2~~ | done | H/M | ~~Moor cloud shadows sliding over the ground~~ Done 2026-12-09 (#463): section 8 |
| 35 | G-1 | 1.5 | H/M | Shared water sparkle shader (all water areas; touches shared files). Still open (2026-12-11 review) |
| 36 | ~~GRG-2~~ | done | M/S | ~~Gorge hanging ferns and vines in crevices~~ Done 2026-12-09 (#520): section 8 |
| 37 | ~~MOR-3~~ | done | M/S | Done 2026-12-09: Moor waymark cairns and a ring of low standing stones (`moorbeauty.js`, under the 0.35 m low-prop ceiling); MOR-1 (heather, parked by the owner) and MOR-2 (a shader, H/M) not done |
| 38 | ~~MKT-4~~ | done | M/S | ~~Market pigeons and crumbs~~ Done already: section 8 |
| 39 | ~~REF-3~~ | 2.0 | M/S | ~~Reef wreck dressing, in the wreck stage chunk~~ Done: section 8 |
| 40 | ~~REF-4~~ | done | M/S | ~~Reef lab dressing, in the lab stage chunk~~ Done 2026-12-09 (`799e25141`): section 8 |
| 41 | ~~MON-1~~ | 2.0 | M/S | Moon hill-wing dressing, in the hill stage chunk (done 2026-12-09) |
| 42 | ~~MON-2~~ | 2.0 | M/S | Moon rover-wing track marks and wear, in the rover stage chunk (done 2026-12-11) |
| 43 | ~~CRY-1~~ | done | M/S | ~~Crystal glint twinkle shader (no mesh)~~ Done 2026-12-09 (#638, `crystalglint.js`): section 8 |
| 44 | ~~DEN-2~~ | done | M/S | ~~Den hanging herbs and wall marks~~ Done: `dendetail.js` (02c70ad4) |

(Entries not listed above are lower scoring or blocked; see each area in section 5 and the blocked list in section 4. WDS-1 uses colour only, so the Woods triangle row does not block it.)

Passes that are **BLOCKED** are listed in section 4 and ranked last. Re-rank after every wave (section 6).

## 4. Measured headroom (all areas) and the BLOCKED list

**2026-12-18 note:** `npm run headroom` reads start-up 620.2 of 720, Moon stage A 53.2, Reef stage A 46.9, Fair 74.3 of 110, Greenhouse 107.2 of 110 (tight), Crystal all stages 120.1 of 122 (tight); see `docs/reviews/2026-12-18-beauty-backlog-doc.md`.

**2026-12-11 note:** `npm run headroom` now reads start-up 614.4 of 720, Moon stage A 52.7 of 65, Reef stage A 46.8 of 65 and Fair 74.2 of 110, so the Moon, Reef and Fair BLOCKED entries below are no longer blocked by size; see `docs/reviews/2026-12-11-beauty-backlog-doc.md`. The table itself is still the 2026-11-26 figures.

kB gzipped, from `npm run build` on main 1b51b9e2 (2026-11-26). Meshes, casters, triangles: each area built through the `test/budget.test.js` counting function (`meshes/ceiling`, `casters/ceiling`, `triangles/ceiling`), measured today with a one-off copy of the test. The ceilings in the test rows are "measured +12%" rules, so a row can be re-pinned on purpose when a pass needs it.

Guard: every area chunk under `AREA_GZIP_CEILING_KB` = 100; Moon and Reef stage A, and every stage chunk, under 65 (`MOON_STAGE_GZIP_CEILING_KB`, `REEF_STAGE_GZIP_CEILING_KB`, `CRYSTAL_STAGE_GZIP_CEILING_KB`); totals 150 / 150 / 120; start-up 661.0 of 720 kB.

| Area | Chunk kB (ceiling) | Headroom | Meshes | Casters | Triangles | Status |
|---|---|---|---|---|---|---|
| neighborhood | 34.8 (100) | 65.2 | 402/450 | 326/380 | 40,386/70,000 | ok |
| park | 29.4 (100) | 70.6 | 178/210 | 135/170 | 28,214/40,000 | ok (32 meshes left) |
| docks | 35.6 (100) | 64.4 | 527/600 | 426/500 | 76,938/90,000 | ok |
| seaside | 43.8 (100) | 56.2 | 72/85 | 31/45 | 31,093/34,900 | tri-tight (3.8k left); colour/shader passes fine |
| den | 6.5 (100) | 93.5 | 288/340 | 174/220 | 16,269/40,000 | ok, lots of room |
| woods | 30.0 (100) | 70.0 | 184/450 | 154/380 | 68,810/70,000 | **BLOCKED for geometry** (1.2k tris left); colour-only ok |
| river | 34.7 (100) | 65.3 | 172/450 | 135/380 | 63,778/70,000 | ok, 6.2k tris |
| moor | 28.2 (100) | 71.8 | 88/450 | 48/380 | 64,120/70,000 | ok, 5.9k tris |
| pines | 44.6 (100) | 55.4 | 123/450 | 71/380 | 67,403/70,000 | tri-tight (2.6k left) |
| gorge | 44.9 (100) | 55.1 | 61/450 | 36/380 | 66,539/70,000 | tri-tight (3.5k left) |
| farm | 48.7 (100) | 51.3 | 244/280 | 176/210 | 53,259/62,000 | mesh-tight (36 left) |
| fair | 96.4 (100) | 3.6 | 175/250 | 109/180 | 68,572/75,000 | **BLOCKED** (tight; see below) |
| roofs | 57.9 (100) | 42.1 | 117/450 | 68/380 | 37,335/70,000 | ok |
| market | 75.0 (100) | 25.0 | 145/280 | 35/210 | 47,544/62,000 | ok |
| house | 54.0 (100) | 46.0 | per level (HOUSE_LEVELS rows, 450/70,000 shell) | | | ok |
| lighthouse | 33.3 (100) | 66.7 | 59/280 | 15/210 | 54,228/62,000 | ok |
| greenhouse | 37.1 (100) | 62.9 | 74/83 | 7/8 | 58,583/64,730 | mesh-tight (9 left) |
| moon (stage A) | 64.7 (65) | 0.3 | 25/28 | 6/9 | 36,816/41,200 | **BLOCKED** (stage A). Stage chunks: hill 22.0, launch 14.2, rover 16.5, station 0.4, late 3.4, all 121.1 of 150 |
| reef (stage A) | 65.0 (65) | 0.0 | 22/25 | 1/2 | 40,583/46,200 | **BLOCKED** (stage A). Stages: lab 15.3, wreck 6.4, ride 13.7, all 97.3 of 150 |
| crystal (stage A) | 43.4 (65) | 21.6 | 13/13 | 1/2 | 20,314/22,200 | **draw row full**: only no-new-mesh passes (or raise the row on purpose). Stages: wingc 10.4, play 5.2, all 57.7 of 120 |

**BLOCKED list (ranked last):**
- **Moon stage A** (64.7/65): every pass that adds code or data to `moon.js`'s own chunk. Frees room by moving Stage A content (the beauty scatter, paint code) into a stage chunk or `moonlate.js` (3.4 kB so far), as the idle ring move did (64.98 to 64.75). Entries MON-1 and MON-2 are written for the stage chunks, which have 40+ kB each, so they are NOT blocked. MON-3 (regolith colour variety in stage A) is blocked.
- **Reef main / stage A** (65.0/65): same rule. Move the decor and air code (`reefdecor.js`, `reefair.js`) into a new stage chunk first. REF-1 and REF-2 are blocked; REF-3 (wreck stage) and REF-4 (lab stage) are free.
- **Fairground** (96.4/100, 3.6 kB left, under the owner's example threshold): a pass can only add under about 2 kB (est.). To free room, move the show, coaster or stall dressing into a staged chunk (as the Reef and Moon do: `fairstages.js` would be the new seam), which the 65 kB per stage ceiling pattern covers. FAI-1 to FAI-3 are blocked until then.
- **Woods geometry** (68,810/70,000 triangles): WDS-3 is blocked until the row is raised on purpose (the other 70k areas are in the same spot) or hidden faces are trimmed.
- **Crystal draw row** (13/13): any entry that adds a mesh. CRY-1 is written to add none.
- **Greenhouse meshes** (74/83) and **Farm meshes** (244/280): fine for one or two pieces, not for a pass that adds new meshes per prop. Use existing buckets.

## 5. Areas

For each area: (a) rounds already done, (b) headroom (see section 4), (c) sparseness (est.), (d) ready-to-launch passes. All entries follow the STD block (section 1) unless a line says otherwise.

Sparseness columns are estimates: triangles and meshes per 1000 m2 from the table above divided by the walkable bounds in `*_BOUNDS` or the area's `bounds:` (Woods/River/Moor/Pines/Gorge assumed 100 x 100, which is an estimate; Den and House not computed). Palette = distinct `0x` hex literals across `src/world/<area>*.js` (a crude estimate: it counts the area's helper files and not shared palette tables). Fog/mood = whether the area's own files mention fog (`grep -i fog`), meaning it sets its own mood. Music from `src/musicthemes.js`.

### Neighborhood (the default street)
- (a) Done: polish rounds 1-4 and surveys 2-5 and passes 6-11 (`docs/superpowers/plans/2026-11-09-polish-daylight.md`, `-goldenhour`, `-hedgesky`, `-shrubs`, `-bushes`, `-foliage`, `-floors`, `-startpad`, `2026-11-06-polish-canopies.md`, `-cosy`, `-dusk7`). `docs/VISUAL-PASS.md` waves 3-4 for draw-call reclaim and silhouette. No round named "beauty" in git log.
- (b) 34.8 kB, 402/450 meshes, 40.4k/70k triangles. Ample.
- (c) 3.3k triangles and 33 meshes per 1000 m2 (est.); palette 30; own fog/mood yes; ambient life shared (`critters.js`, `skylife.js`, `yarddog.js`); music: null (the lofi base theme).
- (d)
  - **NBH-1** (H/S, 3.0): front-garden flower clumps and lawn colour patches. Brief: per house, 2-4 clumps of 3-5 small flowers (instanced, one `noCast` InstancedMesh, +1 mesh) in 4 hues chosen by house hash; lawn patches as vertex colour on the existing ground (0 meshes). Own seed stream; sway via `wind.js` frozen under reduced motion; LOW halves clump counts. Budget: +1 mesh, about +1,500 triangles (est.), chunk +1 kB (est.). Re-pin: `test/budget.test.js` neighborhood row if >450 meshes or >70k; any ground golden fixture.
  - ~~**NBH-2**~~ (done 2026-12-05, `neighborhoodglow.js`) (H/S, 3.0): dusk window glows and porch-lamp pools. Brief: one shared emissive window material that brightens with dusk (via `dusk.js` weights), plus one merged noCast quad set for lamp pools on ground (additive, 0 casters). Dusk only; frozen under reduced motion (steady glow, no flicker); LOW skips pools. Budget: +1 mesh. Re-pin: neighborhood row.
  - ~~**NBH-3**~~ (done 2026-12-09, `neighborhoodwet.js`; leaf litter was already there) (M/S, 2.0): pavement wear, leaf litter, puddle sheen. Brief: decal-style vertex-colour wear on existing pavement strips; one merged leaf-litter noCast mesh at 60 scraps; puddle sheen only after rain via `weather.js`. Budget: +1 mesh.
  - **NBH-4** (M/M, 1.0): seasonal dressing: bunting strings and window pumpkins/wreaths switched by a date helper (one flag, default off outside the window; text-free). Brief: merged mesh per dressing; date logic in one pure function tested with fixed dates. Budget: +2 meshes; both word sets not needed (no text).

### Park
- (a) Done: `2026-11-02-polish-places.md`, `2026-11-06-polish-park2.md`, `2026-11-09-polish-fountainglow.md`, `src/world/parkfountain.js`.
- (b) 29.4 kB, 178/210 meshes (32 left), 28.2k/40k triangles.
- (c) 3.1k triangles and 19 meshes per 1000 m2 (est.): the sparsest street area by mesh density; palette 20; own fog yes; music `park` theme.
- (d)
  - ~~**PRK-1** (H/S, 3.0): flower beds and meadow clumps.~~ Done 2026-11-27 in the Park beauty round (`parkbeauty.js`, commit 7a16e9e7): beds round the fountain and wildflower clumps in the north meadow.
  - **PRK-2** (M/S, 2.0): dappled light pools under trees. Brief: merged noCast soft quads under the 10 biggest canopies (leaf-light blobs as Greenhouse round 4 did); static; LOW drops. +1 mesh.
  - ~~**PRK-3**~~ (done 2026-12-09, `parkglint.js`) (M/S, 2.0): pond/fountain sparkle: a small additive glint mesh with a time-scrolled alpha, frozen under reduced motion. +1 mesh. Built as 50 two-triangle diamonds (+100 triangles); the Park is now 17 triangles under its 40k row with the most holiday decor on, so the next Park pass must re-pin that row.
  - ~~**PRK-4**~~ (done 2026-12-11, redone 2026-12-17 as `parkpicnic.js`) (M/S, 2.0): picnic blanket, kite and dropped-hat story props on the lawn (one merged mesh). +1 mesh.

### Docks
- (a) Done: `2026-11-02-polish-docks.md`, `2026-11-06-polish-docks2.md`, `2026-11-08-polish-quayside.md`, `src/world/docksdressing.js`, `warehouselook.js`.
- (b) 35.6 kB, 527/600 meshes (73 left), 76.9k/90k triangles.
- (c) 12.7k triangles and 87 meshes per 1000 m2 (est.): densest street area already; palette 90; fog yes; life: gulls (`seasidegulls.js`), `critters.js`; music `docks`.
- (d)
  - **DCK-1** (M/S, 2.0): water glints and lamp reflections (additive glint strip, scrolled; frozen under reduced motion). +1 mesh.
  - **DCK-2** (M/S, 2.0): lantern light pools on planks at dusk (merged noCast quads, dusk-weighted). +1 mesh.
  - ~~**DCK-3** (L/S, 1.0): harbour life: cat-height rope coils, a fish-crate drip and drifting gull feather.~~ Done: `docksharbour.js` (section 8).
  - ~~**DCK-4** (M/S, 2.0): crate stencils and shipping signboards.~~ Done: `docksharbour.js`, pictures only (section 8).

### Seaside
- (a) Done: `2026-11-04-polish-beach.md`, `-polish-water.md`, `-polish-waterlife.md`, `src/world/seasidedecor.js`, `seasidewet.js`, `seasidelife.js`, `seasidegulls.js`.
- (b) 43.8 kB, 72/85 meshes, 31.1k/34.9k triangles (3.8k left).
- (c) 4.5k triangles and 10.5 meshes per 1000 m2 (est.); palette 85; fog yes; music `seaside`.
- (d)
  - ~~**SEA-1** (H/S, 3.0): tide-foam lines and wet-sand sheen.~~ Done 2026-12-05 (section 8). The surf strip and painted wrack lines were already there; `seasidesheen.js` added the sheen and the left-behind lace.
  - ~~**SEA-2** (M/S, 2.0): towels, buckets and kite props.~~ Done (section 8). Towels, buckets and a spade were already there; `seasidekite.js` added the kite.
  - ~~**SEA-3** (H/S est., 3.0): warm low-sun sky band, opt-in via `sky.js`/`dusk.js`.~~ Done 2026-12-05 (section 8).
  - **SEA-4** (L/S, 1.0): shells and starfish scatter in the existing paint bucket.

### Den
- (a) Done: `2026-11-06-polish-cosy.md`, `src/world/dencosy.js`.
- (b) 6.5 kB, 288/340 meshes, 16.3k/40k triangles (most triangle room of any area).
- (c) triangle density not computed (bounds from `BOUND`); palette 59; fog not in area files; music = `house` theme.
- (d)
  - ~~**DEN-1** (M/S, 2.0): warm glow pools and nesting rugs.~~ Already done in `dendetail.js` (02c70ad4).
  - ~~**DEN-2** (M/S, 2.0): hanging herbs and wall marks.~~ Already done in `dendetail.js` (02c70ad4); no feathers were drawn.
  - **DEN-3** (L/S, 1.0): drifting dust in the entrance light (Points, frozen under reduced motion).

### Farm (Appletree Farm)
- (a) Done: `7898435`, `7c4f291f` (lifelike animals and Fairground polish), `73c9b3b7` (farm-beauty: shaped animals; triangle ceiling for place, animals and jobs 75,000). `src/world/farmparts.js`, `farmshapes.js`, `farmmodels.js`.
- (b) 48.7 kB, 244/280 meshes (36 left), 53.3k/62k triangles.
- (c) 6.4k triangles and 29.5 meshes per 1000 m2 (est.); palette 60; own fog no; life `farmlife.js`, `farmanimals.js`; music `farm`.
- (d)
  - **FRM-1** (H/S, 3.0): crop-row colour variation and field-edge wildflowers (vertex colour on the wheat mesh, 0 meshes; flower dots in one existing bucket).
  - **FRM-2** (M/S, 2.0): dusk window glows and lantern pools (1 shared material plus +1 noCast mesh).
  - **FRM-3** (M/S, 2.0): ground wear: tractor tracks, mud puddles and hay scatter as vertex colour (0 meshes).
  - ~~**FRM-4**~~ (M/S, 2.0): chimney smoke puffs (done: `farmsmoke.js`) and a spinning weathervane (done 2026-12-11, `b2c48e28f`, `farmvane.js`).

### Fairground (BLOCKED until staged)
- (a) Done: fair beauty round one `cf42c9e6`, `922b2e58`, round two `df315e4f`, `4fa2e3b9`, `1b9c6dce`, merge `add33075`; fair polish merge `7c4f291f`.
- (b) 96.4 kB of 100 (3.6 left), 175/250 meshes, 68.6k/75k triangles. See section 4.
- (c) 8.3k triangles and 21 meshes per 1000 m2 (est.); palette 110; fog not in area files (dusk mood via the "deeper field" rework); life `fairvisitors.js`, `fairshow.js`; music `fair`.
- (d) All blocked until a `fairstages.js` seam moves dressing into a lazy chunk. Free-room task (an enabler, item 2 in the priority order) is first: **FAI-0** (M): move show/coaster dressing into a staged chunk with its own ceiling. Then: **FAI-1** (M/S, 2.0) confetti and ticket litter in the sawdust; **FAI-2** (M/S, 2.0) colour zones for bunting and balloons; **FAI-3** (L/S, 1.0) glints on the ride metal.

### Rooftops
- (a) Done: round one `43157010` and round two Tasks A-G (`375269ef`, `8aed006f`, `66fc2ce7`, `03b6a0db`, `d44952b8`, `4dc38f08`, `07f61440`, `9ff8c3fa`), merges `b4812048`, `cedddec0`. Plans `2026-11-19-rooftops-step1-moves.md`, `-step2-place.md`.
- (b) 57.9 kB, 117/450 meshes, 37.3k/70k triangles.
- (c) 4.2k triangles and 13 meshes per 1000 m2 (est.); palette 195 (richest of all areas); fog yes; life `roofslife.js`, `roofsbirds.js`, `roofsflock.js`; music `roofs`.
- (d)
  - ~~**ROF-1**~~ (done 2026-12-05, see section 8): chimney smoke puffs and warm window flicker.
  - **ROF-2** (M/S, 2.0): rooftop gardens: flat-roof pot-plant clumps (one InstancedMesh).
  - **ROF-3** (M/S, 2.0): rain-puddle sheen and lamp pools (weather-gated).
  - **ROF-4** (M/S, 2.0): rooftop string lights between aerials (one merged line mesh, glow at dusk).

### Market Square
- (a) Done: `87fdbdcc`, `898ee760`, `e9c80f2b` (stall rounds), `0332c14c` and merge `23ccf633` (buildings round). Plans in `docs/superpowers/plans/` (market). Backlog from memory: six missions, strays through props, 3-4 more stalls (not beauty).
- (b) 75.0 kB (25 left), 145/280 meshes, 47.5k/62k triangles.
- (c) 25.7k triangles and 78 meshes per 1000 m2 (est.): the densest area; palette 278 (est., many from `marketparts.js`); fog yes; life `marketlife.js`, `marketfolk.js`; music `market`.
- (d)
  - **MKT-1** (M/S, 2.0): cobble ground variation, chalk marks, puddles (vertex colour + one noCast decal mesh).
  - ~~**MKT-2**~~ (done 2026-12-05, see section 8): string bulbs and lantern light pools at dusk (merged additive pools, dusk only).
  - **MKT-3** (M/S, 2.0): awning pattern variety and hand-painted sign boards (words in both word sets, blocklist check).
  - ~~**MKT-4** (M/S, 2.0): pigeons and crumbs.~~ Found already done (section 8).

### Old House (Old House, interior + front)
- (a) Done: `80fa677d`, `5a60f696`, `79dcd070` (beauty pass 1), `b1a678da` (round 2), merge `7a0e6f70`. Housing front: `src/world/oldhousefront.js`.
- (b) 54.0 kB; per-level budget rows (`HOUSE_LEVELS`); re-pin to measured when a level grows (the pass names it).
- (c) not computed (per-level); palette 224; fog yes (`houseair.js`); life `houselife.js`; music `house`.
- (d)
  - **HSE-1** (H/S, 3.0): dust motes in window shafts (Points, frozen under reduced motion).
  - **HSE-2** (M/S, 2.0): cat-toy and scratch-wear story props, one merged mesh per level.
  - **HSE-3** (M/S, 2.0): front garden hedges and flower boxes (`oldhousefront.js`).
  - **HSE-4** (L/S, 1.0): hearth flicker glow variation.

### Lighthouse
- (a) Done: `08a7a4a5` (beauty pass), `1ae6e13e` (round 2: warm sky band, sun glow, window glows, wrack, tide pool), merge `feeca708`. Files `lighthousebeauty.js`, `lighthouselife.js`, `lighthousesound.js`.
- (b) 33.3 kB, 59/280 meshes, 54.2k/62k triangles (7.8k left).
- (c) 7.2k triangles and 7.8 meshes per 1000 m2 (est.); palette 214; fog yes; life `lighthouselife.js`; music `lighthouse`.
- (d)
  - ~~**LGT-1** (H/S, 3.0): sea sparkle path under the sun and whitecaps.~~ Done 2026-12-05 (section 8).
  - **LGT-2** (M/S, 2.0): sea-thrift clumps and wind-bent grass (instanced, `wind.js`).
  - **LGT-3** (M/S, 2.0; beam dust done 2026-12-11, `65b411174`, `lighthousedetail38.js`; fog-bell mist still open): beam dust and fog-bell mist at dusk (additive cone; frozen under reduced motion).
  - **LGT-4** (M/S, 2.0): far fishing boats and lit buoys (one merged mesh, 3 boats).

### Greenhouse
- (a) Done: rounds 1-4 (`2de080c1`, `6539dea8`, `7dc8903b`, `8401d344`), merges `bf1a35a5`, `81efdf1b`.
- (b) 37.1 kB, 74/83 meshes (9 left), 58.6k/64.7k triangles (6.1k left).
- (c) 10.2k triangles and 12.8 meshes per 1000 m2 (est.); palette 184; fog (glass cues) yes; life `greenhouselife.js`, `greenhousebutterflies.js`; music `greenhouse`.
- (d)
  - ~~**GRN-1**~~ (done 2026-11-27, see section 8): condensation drops on the glass (shader on the existing glass material, 0 meshes).
  - ~~**GRN-2**~~ (found already done 2026-12-05, see section 8): bloom colour variety on beds (into the existing flower bucket).
  - **GRN-3** (M/S, 2.0): hanging planters and trailing vines (max +2 meshes; mesh row 83 is nearly full).
  - **GRN-4** (L/S, 1.0): pollen motes in shafts.

### Reef (stage A BLOCKED; stage chunks free)
- (a) Done: beauty rounds 1-6 (`204a33bc`, `d268c31f`, `cd8c67ee`, `aa53dceb`, `719baff4`, `af0674fa`), life round `6f5436aa`; merges `a9ee8f11`, `3007de35`, `33a18b51`, `2100aa90`. Picture page `verify-reef-beauty.html`.
- (b) Stage A 65.0/65 BLOCKED; lab 15.3, wreck 6.4, ride 13.7 of 65 each. 22/25 meshes, 40.6k/46.2k triangles.
- (c) 5.0k triangles and 2.7 meshes per 1000 m2 (est.); palette 319; fog yes; life `reeflife.js`, `reefcritters.js`, `reefbubbles.js`; music `reef`.
- (d)
  - **REF-1** (M/S, BLOCKED): caustic shimmer on sand. Needs a stage move first (see section 4).
  - **REF-2** (M/S, BLOCKED): anemone sway and fish colour variety.
  - ~~**REF-3**~~ (done 2026-12-05, see section 8): wreck dressing in `reefwreck*` stage chunk (barnacles, hanging weed, lantern glow). Budget: wreck chunk +1 kB (est.), +0 meshes.
  - **REF-4** (M/S, 2.0): lab dressing in `reeflab*` stage chunk (tank glow, notes, bubbling jars). Same budget.

### Crystal Cave (draw row full)
- (a) Done: beauty rounds 1-6 (`fd82512b`, `30594e9c`, `141f733b`, `bcce3105`, `09422680`, `a907963c`), merges `f04b9848`, `6ee70145`, `59c7d96f`. `verify-crystal-beauty.html`. In flight: Crystal C3-C7 builders.
- (b) Stage A 43.4/65; wingc 10.4, play 5.2. Meshes 13/13, triangles 20.3k/22.2k.
- (c) 4.4k triangles and 2.8 meshes per 1000 m2 (est.); palette 149; fog yes; life `crystallife.js`, `crystalcritters.js`; music `crystal` (pentatonic chimes).
- (d)
  - **CRY-1** (M/S, 2.0): glint twinkle shader on the existing crystal buckets (0 meshes). Touches files active Crystal builders own; check the idle rule.
  - **CRY-2** (L/S, 1.0): coloured light pools on the floor under each crystal hue (vertex colour only).

### Moon (stage A BLOCKED; stage chunks free)
- (a) Done: beauty rounds 1-6 (`690f9476`, `41f68707`, `43898cb8`, `812b6c8b`, `6c4d0758`, `f4c0fca4`), buildings beauty `3706d65d`, suit kit beauty `63dc16be`; merges `4768bb1e`, `e4fae719`, `d236c913`, `6410744d`. Pictures `verify-moon-beauty1..4.html`.
- (b) Stage A 64.7/65 BLOCKED (`baa05126` brought it from 64.98 to 64.75); hill 22.0, launch 14.2, rover 16.5, station 0.4, late 3.4. 25/28 meshes, 36.8k/41.2k triangles.
- (c) 3.4k triangles and 2.3 meshes per 1000 m2 (est.); palette 152; fog yes (`moonsky.js`); life `moonlife.js`, `moonrobots*`; music `moon`.
- (d)
  - ~~**MON-1**~~ (done 2026-12-09, `moonstagehill.js` rows + `moondecorparts.js` kinds `cairn` and `shade` + `moonrobots.js` dust; pictures `verify-moon-beauty5.html`): three cairns (one with a flag-stick), shadow patches under the flag, solar panels and dish (flat, noCast, in the existing floor bucket), six dust puffs by the lamps riding the moths' Points (high rung only, frozen under reduced motion). 0 new meshes; +about 215 triangles paid back by dropping the hidden bottom caps of ground-standing poles (the Moon sits inside its holiday ceiling of 41,400). Hill stage 36.3 of 65 kB, start-up unchanged (615.8 kB, under the recorded figure).
  - **MON-2** (M/S, 2.0): rover-wing track marks and wear in `moonstagerover.js`.
  - **MON-3** (M/S, BLOCKED): regolith colour variety in stage A.
  - ~~**MON-4**~~ (done 2026-12-11, `moonlaunchscorch.js`; picture page `verify-moon-launchscorch.html`): a scorch ring and nine blast streaks round the pad (flat, noCast, in the existing floor bucket), soot on the pad's edge and the nearest fuel sphere, and a heat shimmer during the count's burn (high rung only, none under reduced motion, riding 24 smoke Points idle at that time). 0 new meshes.

### Clan territories (Woods, River, Moor, Pines, Gorge, camps)
- (a) Done: Woods `2026-11-04-polish-forestfloor.md`, `-polish-logs.md`, `-polish-brambles.md`, `-polish-canopies.md`; River/Moor `2026-11-03-polish-rivermoor.md`, `-polish-streams.md`, `-polish-pondrims.md`, `2026-11-09-polish-moorlook.md`; Pines `2026-11-06-polish-pines2.md`; Gorge `-gorge5..7`, `-gorgelight`, `-gorgewall`, `-gorgefloor`, `-gorgeday2`, `-gorgerock2`, `-gorgesky`; camps `2026-11-02-polish-camps.md` to `-camps6`, `2026-11-08-polish-campring.md`.
- (b) Chunks 28-45 kB; triangles 63.8k-68.8k of 70k, see section 4.
- (c) 100 x 100 assumed (est.): Woods 6.9k tris/18 meshes, River 6.4k/17, Moor 6.4k/9, Pines 6.7k/12, Gorge 6.7k/6 per 1000 m2 (est.); palettes 37, 51, 36, 45, 36; fog: Gorge yes, River/Moor via `marshlife.js`, Woods/Pines no fog code in their files (est.); life `marshlife.js`, `gorgelife.js`, `cavelife.js`; music: woods theme shared with Pines, River `river`, Moor and Gorge `air` minor.
- (d) per territory:
  - **WDS-1** (H/S, 3.0): dapple and moss colour variance (vertex colour in `forestfloor.js`, 0 triangles).
  - **WDS-2** (M/S, 2.0): light shafts and dust motes (Points; frozen under reduced motion).
  - **WDS-3** (M/S, BLOCKED): fallen leaves and mushroom rings (geometry; Woods is at 68.8k of 70k).
  - **WDS-4** (M/S, 2.0): dusk fireflies (Points, 16 max; LOW 8).
  - ~~**RIV-1** (H/S, 3.0): sparkle and foam at the stepping stones.~~ Done 2026-11-27 without a shader change: `riverbeauty.js` folds foam collars, wakes and ripple slivers (stones, river, lake, pond, pools; about 600 triangles) into the dressing mesh, paid for by dropping the stones' hidden bottoms (-224). Worst spot 69,598 -> 69,936 of 70,000.
  - ~~**RIV-2** (M/S, 2.0): bank reed and lily clumps (existing `riverdress.js` bucket).~~ Done 2026-12-05 (section 8).
  - ~~**RIV-3** (M/S, 2.0): stepping-stone moss and wet darkening (vertex colour).~~ Done 2026-12-09: `weatherStones` in `riverbeauty.js` re-tints the stones' colour attribute only (wet band toward the river's dark tone, 2-3 upstream moss blotches a stone, a pale dry crown); 0 triangles, 0 meshes, rows in `river.contract.test.js`.
  - **MOR-1** (H/S, 3.0): heather drifts and gorse patches (vertex colour only; Moor uses only 88 meshes).
  - ~~**MOR-2** (H/M, 1.5): cloud shadows sliding across the ground.~~ Done 2026-12-09 (section 8).
  - **MOR-3** (M/S, 2.0): standing stones and cairns (instanced, in `moordress.js`).
  - ~~**PIN-1** (H/S, 3.0): needle-litter ground and sun shafts.~~ Done 2026-11-27 (section 8).
  - ~~**PIN-2** (M/S, 2.0): frost-tint patches.~~ Done 2026-11-27.
  - **PIN-3** (M/S, 2.0): mushrooms and ferns (about 2.6k triangles left; keep to 2k).
  - ~~**GRG-1** (H/S, 3.0): strata bands and wet streaks on cliff walls (vertex or shader; 0 triangles).~~ Done 2026-12-05 (section 8): the strata were already there (`rockshade.js`, polish-gorgewall); the wet streaks were added.
  - **GRG-2** (M/S, 2.0): hanging ferns and vines in crevices (instanced, under 3k triangles).
  - **GRG-3** (M/S, 2.0): light pools through cave mouths.
  - **CMP-1** (H/S, 3.0): camp fire glow pool and drifting sparks (shared `camp.js`; one pass for all five territories; sparks Points, frozen under reduced motion).
  - **CMP-2** (M/S, 2.0; **built but switched off**: `NEST_BEDDING_ON = false` in `campbedding.js`, the faces wind the wrong way, `c1e7dfa80`): nest bedding variety (moss, feathers, pelts) in the existing camp bucket.

### Global (shared files, check idle rule)
- **G-1** (H/M, 1.5): water sparkle shader for all water (`src/render/water.js`, `waterdress.js`). Start-up chunk has 59 kB headroom (661.0 of 720). Conflicts with any area pass touching water files.
- **G-2** (M/M, 1.0): cloud shadows over all open areas (`clouds.js`).

## 6. Refresh (after every wave)

1. Re-run `npm run build` (or `npm run headroom` when it exists) and refresh section 4. Replace estimated numbers with measured ones; keep the "(est.)" tag only on hand guesses.
2. Re-run the budget counting for each area (the `test/budget.test.js` rows) and update meshes/casters/triangles.
3. Re-rank section 3: re-score, move newly blocked entries to the end and newly unblocked ones back up. Entries done are struck through and logged in section 8.
4. Add entries from the owner's screenshots (section 7) as new IDs with the standard brief.
5. New areas (Snowville, Treehouse, Jungle) get their own section the day they merge, scored against the checklist in section 2.

## 7. Owner picture requests

A screenshot from the owner helps most in these eight areas (noon walk, from the spawn, and one at dusk if possible); each is where measured density is lowest or the look is least checked:

1. **Moor**: only 88 meshes; sparsest of the territories.
2. **Gorge**: 61 meshes for 66k triangles; looks may be bare between rock walls.
3. **Woods**: colour-only room left; does the floor read as varied?
4. **Park**: the lowest mesh density of the street areas.
5. **Farm**: one flat field colour risk; own fog not set.
6. **Neighborhood**: the first screen every player sees; the benchmark for "rich".
7. **Seaside**: tight triangle room; check the sand/water look before deciding SEA-1 versus SEA-3.
8. **Den**: most triangle room, least looked-at (an interior).

## 8. Log of completed beauty passes

| Date | Entry | Commit | Chunk kB before/after | Notes |
|---|---|---|---|---|
| 2026-11-27 | ~~GRN-1~~ | COMMIT | 37.1 / 37.8 (greenhouse); start-up +0.01 | Condensation beads and runnels in the glass material's fragment shader; 0 meshes, 0 triangles, row unchanged; low tier none, medium beads only; runnels frozen under reduced motion; no picture page (shader, not renderable headless); warmth/lamp not wired (no light state) |
| 2026-11-27 | NBH street and gardens (not NBH-1 as drawn) | see git log | neighborhood 37.8 -> 41.2 (gzip, row ceiling 110 unchanged); start-up 0 | Kerb stones and a gutter strip along all four pavements, grass blades and daisies on the pavement outer edges, soil beds with edging stones, worn earth and fallen leaves at the street trees, fuller flower patches, mailbox footing/flag/lip, lamp post base/cap/finial; all folded into the lawn, the pavements and the props own meshes (no new mesh or draw; built meshes 400 -> 316, flower patches baked 12 -> 5 meshes); place triangles 40,386 -> 42,776 (row 70,000 and coop ceiling 70,350 unchanged, coop 66,982 -> 69,460); silhouette pin re-pinned 400 -> 316 with note; picture page verify-street-beauty.html |
| 2026-12-05 | ~~SEA-1~~ (PRK-1 found already done) | see git log | seaside 46.4 -> 47.4 (gzip, ceiling 110); start-up 0 | Wet-sand sheen and two broken lines of left-behind foam as a fragment-shader patch on the existing wet-sand mesh (`seasidesheen.js`); 0 meshes, 0 triangles, 0 textures, no random draws, no limit raised; dusk and rain clones keep it; low tier and reduced motion still; seaside.js line-neutral; picture page verify-seaside-sheen.html |
| 2026-12-05 | ~~LGT-1~~ | see git log | lighthouse 37.9 -> 39.5; start-up 0 | Sun path (follows the camera toward the low sun) and open-water whitecaps as a patch on the two seas' own material (`lighthouseshine.js`); 0 meshes, 0 triangles, no limit raised; still under reduced motion; low tier path only; storm and fog fade the path. Shore foam, glints and sheen already existed (pass 2). Shots `sunpath`, `sunpathair` (`?noshine=1` is before) in tools/verify/verify-lighthouse.html. Also struck in section 3 the entries found already in code |

| 2026-12-05 | ~~MKT-2~~ | see git log | market landing 69.2, story stage 62.8, all stages 139.2 of 150 (after merging main); start-up 691.7 | Dusk walks only: 93 small bulbs on the bunting strings between the pennants and 13 soft pools (every stall front and cafe table) in one additive noCast mesh (+1 draw, 1,368 triangles, in the story stage, not in the day build); static, so reduced motion is the same; none on the lite rung; hash01 salt 523, no random number drawn; picture page tools/verify/verify-market-beauty-mkt2.html. Subtle: the cafe tables and the lines of bulbs read at phone size, the stall-front pools only a little (lamp pools and lanterns already light them) |
| 2026-12-05 | ~~GRG-1~~ | see git log | gorge 46.4 / 47.4; start-up unchanged (691.8) | Wet seep streaks on the Gorge rock walls, chained onto the rock's fragment shader (`rockwet.js` `wetRock`, in the Gorge chunk only); the strata bands the entry also names already existed. 0 meshes, 0 triangles, rows unchanged; low tiers none; still (no animation); own hash constants. Subtle from a distance. `verify-gorge-beauty.html` takes `?w=390&h=844&day=1&wet=0` for before/after |
| 2026-12-05 | ~~ROF-1~~ | see git log | roofs area 61.1 -> 61.8 (gzip, ceiling 110); start-up 691.8 unchanged | The smoke already existed; added the window flicker (`roofsglow.js`): about half the warm windows waver like firelight (0.5 to 1.2 of built brightness, under 1.4 Hz) and the TV windows jump with the programme, a patch on the windows' one material plus a per-vertex `aFlick`; 0 meshes, 0 triangles, 0 textures, no random draws (hash01 salt 541), no limit raised; still under reduced motion and on low tiers; `tools/verify/verify-places.html?area=roofs&size=390x844` (`&noflick=1` is before). Moderate: nearby windows visibly waver, the far ones from the spawn only a little |
| 2026-12-05 | ~~NBH-2~~ | see git log | neighborhood 32.7 -> 33.5 (gzip, ceiling 110); start-up 691.8 unchanged | Dusk walks only: a warm pool before each of the eight porch lanterns, a spill under each front window and soft halos round windows and lanterns, one additive noCast mesh (`neighborhoodglow.js`, +1 draw, 1,664 triangles) added by the street's `life()`, so the day build, its mesh pins and its triangle row do not move; panes and lantern glass already lit up and street lamps already had pools (`dusk.js`), so no shared window material was made; static (reduced motion the same); none on the low tier and below; own seeded stream; no limit raised; picture page tools/verify/verify-neighborhood-beauty-nbh2.html. Noticeable up close (porch pools, warm wall round the windows), faint from the road and not visible down the street from the spawn |
| 2026-12-05 | ~~SEA-2~~ (DEN-1 and DEN-2 found already done) | see git log | seaside 47.4 -> 48.2 (gzip, ceiling 110); start-up 691.8 unchanged | A swaying kite with tail, string and peg over the middle beach (`seasidekite.js`), the only part of the entry not already built; merged into the seasideSandwork mesh (0 new meshes, draws or casters, about 50 triangles), paid for by making the nine foot shadow patches flat discs: Seaside dressed triangles 34,729 -> 34,536, no limit raised; sway is a vertex-shader patch, none on low tier or reduced motion (kite hangs still); no random draws, no text, no collider; picture page tools/verify/verify-seaside-kite.html. Very noticeable at 390x844: against the sky from the spawn and along the boardwalk |
| 2026-12-05 | ~~REF-3~~ (GRN-2 found already done) | see git log | reef wreck stage 11.4 -> 12.4 (ceiling 65); start-up 691.8 unchanged | Hanging weed on the galleon's bare walls and the mast's yard, and four ship's lanterns with bright warm panes (`reefwreckdress.js`), all in the existing paint bucket: 0 new draws or lights; weed is three-triangle ribbons, paid for by leaving out never-seen hull faces (buried feet, plank joints), so the whole Reef is 71,216 -> 71,195 triangles under the older reef pass pins; no limit raised; still (no animation); low tier one strand per clump instead of three; own hash salt 0x3e1; no text; barnacles and glowing portholes already existed (reef beauty pass 1). Noticeable: the cabin, the boarding gap and the mast read clearly at 390x844; the panes look lit but cast no light. Picture page tools/verify/verify-reef-wreckdress.html. GRN-2: beds on both paths, catnip beds, kitchen bed, hedge borders and pots already have mixed bloom colours (`1318f63f`, `5af3ac08`) |
| 2026-12-05 | ~~RIV-2~~ | see git log | river area 37.0 (gzip, ceiling 110); start-up 693.9 of 720 | Six bank clumps (`riverclumps.js`): short reeds in the margin, broad pads and open lilies further out, beside the stepping stones (four), the log bridge and the river's bend; all in the existing `dressing` mesh (0 new meshes, draws or casters), tagged for distance streaming, paid for by never-seen triangles (osier undersides, moss under faces, 20-triangle flower hearts to 4, old pads 10 to 8 segments): River 64,154 -> 64,126 triangles, pins re-pinned downward, no limit raised; lilies lie past the Long Dry's mud; still, no random draws (hash01 salts 1500-1599), no collider, no text; low tier draws three of the six; picture page tools/verify/verify-river-clumps.html. Moderate: the lilies are noticed from the bank, the new reeds blend into the cattails |
| 2026-12-05 | ~~SEA-3~~ (MKT-4 found already done) | see git log | seaside chunk unchanged to 0.1 kB; start-up unchanged | One value: `warm` on the Seaside's `skyDusk`, using the sky band `sky.js` already offers; dusk walks only; 0 meshes, 0 triangles, no limit raised; static, same on every tier; no random draws, no text. Noticeable only where open sky shows (toward the pier from the north-middle beach, or camera tilted up): at the default pitch facing straight out to sea the far hills hide most of it. `tools/verify/verify-places.html?area=seaside&size=390x844&dusk&bare&cam=14,2.9,24,18,0.6,20` (`&nowarm` is before). MKT-4: pigeons and crumbs already in `market.js` (patch and crumbs), `marketrhythm.js`, `marketcreatures.js`, `marketstreet.js` |
| 2026-12-09 | ~~DCK-3~~, ~~DCK-4~~ | see git log | docks chunk, see PR; start-up +0 | Five rope coils, six painted shipping boards (fish shed and containers), picture stencils on the eight stall counters and three climbing crates, two dripping fish crates and three drifting gull feathers (`docksharbour.js`), all folded into the docksDressing mesh (0 new meshes, draws, casters or textures; drips and feathers move in the gull vertex shader, still under reduced motion; LOW draws fewer); no words, no colliders, own mulberry32 stream; dressing 30,199 -> 32,432 triangles of 32,756, place 77,351 -> 79,584 of 90,000, no limit raised; picture page tools/verify/verify-docks-harbour.html. Very noticeable at 390x844: boards, stencils and coils; the drip and the feathers are small |
| 2026-12-09 | ~~MOR-2~~ | see git log | moor area chunk +~1 kB (ceiling 110); start-up unchanged | Cloud shadows: a fragment-shader patch on the Moor ground material (`moorshade.js`), drifting along the clouds' wind at 1.7 m/s (about a minute across the ground), clocked by the lake. 0 meshes, 0 draws, 0 triangles; absent on the low tier; still and fainter under reduced motion. |
| 2026-12-11 | ~~MON-2~~ | see git log | Moon rover stage chunk, see PR; start-up unchanged | Dot's wheel tracks and the depot's wear (`moonrovertracks.js`): two ruts with tread bars from the charging pad beside the lit posts to the Far Beacon's pad, a spur to the shed's door, the scuffed swing round the pad, a darker parking patch and blown dust at the door; all flat in the existing floor bucket (0 new meshes, draws or casters, under 400 triangles); static, same on every tier; no words, no collider, no random draws; picture page tools/verify/verify-moon-rovertracks.html |

Rows below were added on 2026-12-11 from the review `docs/reviews/2026-12-11-beauty-backlog-doc.md`, from git history only: the kB columns were not recorded by those passes (see each commit), and the notes are one line.

| Date | Entry | Commit | Chunk kB before/after | Notes |
|---|---|---|---|---|
| 2026-11-27 | ~~RIV-1~~, ~~PIN-1~~, ~~PIN-2~~, ~~WDS-1~~ (WDS-3 part) | `d0ed95ae3`, `e0c37fad7`, `9334303c3`, `cadbe2b78` | see commits | River foam and ripples; Pines needle litter, shafts, frost, rings; Woods dapple, twigs, rings, anemones. All folded into existing meshes |
| 2026-11-27 | ~~DEN-1~~, ~~DEN-2~~, ~~DCK-1~~, ~~DCK-2~~ | `02c70ad46`, `766a06d06` | den 6.5 -> 8.0; docks 35.6 -> 36.3 | Den floor, pools, nests, herbs, scratches; Docks canal glints and lamp reflections |
| 2026-11-27 | ~~FRM-1~~, ~~FRM-3~~, ~~ROF-2~~, ~~GRG-2~~ (floor round), ~~MOR-1~~ | `85493a13f`, `92544c0e3`, `afe715e97`, `6ba4ba3c9` | farm 48.7 -> 53.9; roofs 57.9 -> 60.1; gorge 44.9 -> 46.6 | Farm crops and yard; Rooftops moss and pot plants; Gorge meadow dressing. MOR-1 heather tint is in `moordress.js` although heather was parked: see the review, finding 1 |
| 2026-12-09 | ~~PRK-2~~, ~~PRK-3~~, ~~ROF-3~~, ~~MKT-1~~, ~~WDS-4~~ | #470, #626, #481, #495, #479 | see PRs | Park dapple and pond glints; Rooftop puddles; Market worn cobbles; Woods fireflies |
| 2026-12-09 | ~~GRG-2~~ (ferns), ~~GRG-3~~, ~~MOR-3~~, ~~NBH-3~~, ~~REF-4~~ | #520, #773, #499, #526, `799e25141` | see PRs | Gorge hanging ferns and cave-mouth light pools; Moor cairns and stone ring; street wear and puddles; Reef lab glow |
| 2026-12-09 | ~~MON-1~~, ~~RIV-3~~, ~~FRM-3~~ (yard), ~~LGT-2~~, ~~CRY-1~~, ~~ROF-4~~, ~~HSE-2~~, ~~DEN-3~~ | #595, #586, #613, #620, #638, #642, #650, #742 | see PRs | Star Hill cairns; stepping-stone moss; Farm tracks and hay; thrift and wind grass; crystal glints; string lights; cat toys; den dust |
| 2026-12-10 | ~~SEA-2~~ (pier) | #1113 | see PR | Tide stains, salt-bleached boards, pail, lifebuoy, pennant; net zero triangles |
| 2026-12-11 | ~~MKT-3~~ | #1235 (`a5f470d39`) | market, see PR | Awnings that are not all plain stripes (`marketawnings.js`), net zero triangles; hand-painted sign boards not part of it |
| 2026-12-11 | ~~G-2~~ (River only) | #1215 (`03b23847d`) | river, see PR | Cloud shadows over the marsh ground; the other open areas still have none |
| 2026-12-11 | ~~FRM-4~~ (smoke only) | #1300 (`8b9202c74`) | farm, see PR | Smoke curls from the farmhouse chimney (`farmsmoke.js`); the weathervane is still open |
| 2026-12-11 | ~~FRM-4~~ (weathervane) | #1421 (`b2c48e28f`) | farm, see PR | A weathervane turns on the barn roof (`farmvane.js`); FRM-4 is now done |
| 2026-12-11 | ~~MON-4~~ | #1270 (`7fc91dae1`) | moon launch stage, see PR | Scorch ring, blast streaks and a heat shimmer at the pad (`moonlaunchscorch.js`) |
| 2026-12-11 | ~~LGT-3~~ (beam dust only) | #1428 (`65b411174`) | lighthouse, see PR | Dust motes in the lamp's beam on clear nights (`lighthousedetail38.js`); fog-bell mist not built |
| 2026-12-11 / 12-17 | ~~PRK-4~~ | #1429 (`be5ac5eae`, `549cf8008`) | park, see PR | Picnic blanket, basket and kite on the lawn (`parkpicnic.js`) |
| 2026-12-11 | no id | #1304, #1288, #1143, #1170 | see PRs | Docks net and float colours; Fair balloon sway; Seaside rounded gull; Venice passes 1 to 3 |

Open on 2026-12-18: WDS-2 (#765, open since 2026-12-10) is an open pull request, not merged. MON-4 (#1270) merged 2026-12-11. Review: `docs/reviews/2026-12-18-beauty-backlog-doc.md`.

Past rounds before this file are listed under each area in section 5.
