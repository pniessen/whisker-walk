# Couch play: what a frame really costs (2026-11-27)

Read-only analysis. No code changed: the one safe candidate (second cat drawn simple) is already the case (`src/coop/second.js` draws cat two through `src/remotecats.js`, `buildCat(..., { simple: true })`, pinned by `test/coopbudget.test.js`).

**Checked 2026-12-17** against the code and `test/coopbudget.test.js` (the section "Check of 2026-12-17" at the end has the numbers). Still true: the second cat is drawn simple, the cats' bill, the lever table, the recommendations. Corrected: the table's whole-scene figures (Treehouse fell 6%; Jungle, Snowville and the Gorge grew 2 to 4%), "seven places" (couch seats now exist in nine), and the solo line (Treehouse is now under 70k).

## How it was measured

- Whole scene = `test/coopbudget.test.js` (place + heaviest full cat + heaviest simple cat, both in the heaviest outfit, d2 in the fisherman jumper: 16,588 + 10,008 triangles, 55 + 51 meshes, plus 72 for the marks).
- Drawn set = a scratch sweep (not committed; same idea as `growbudget.js worstSpot`): build, `mergeStaticProps`, `assignShadowCasters`; every walkable cell of the place (`reachFrom`, about every 3 m), four headings, the chase camera (4.5 m back, 2.2 m up) and the widest couch zoom (`MAX_ZOOM_STEP`), 16:9, fov 70, far 300. A mesh counts when its bounding sphere meets the frustum. Casters = shadow casters within 20 m of the cat (the sun box, `shadowFitRadius`), by the walk rule. Worst cell shown. The Old House is not swept: its drawn set is zone-based and already measured at the worst pair by `test/coopm5house.test.js`.
- Not measured: milliseconds on any device (no iPad 7 reading exists), the walk life layer (sky, particles, critters), and grass tufts (only the Gorge of these seven has them).

## Finding 1: culling does almost nothing here

These places are built as a handful of huge merged meshes (6 to 50 meshes for the whole place). A merged chunk is drawn whole if any of it is in view, so the frustum removes at most about 1,100 triangles. The drawn set is the whole scene, within 1.5 percent. The place cannot be made cheaper per frame by where the cats stand; only by cutting geometry or by the cats.

## Finding 2: the cats are a third of the triangles and nearly all the shadow draws

Casters in the sun box: 107 to 126, of which the two cats are 106. The place adds 1 to 26.

## Table (worst spot; both cats dressed in the heaviest outfit)

| Place | Whole scene, couch | Drawn set, couch | Drawn set, solo (full cat only) | Draws (couch) | Casters in sun box (couch) | Place casters, triangles in shadow pass |
|---|---|---|---|---|---|---|
| Lighthouse | 80.9k | 79.8k (wide 80.7k) | 69.8k | 133 | 113 | 41.1k |
| Greenhouse | 85.3k | 84.4k (wide 85.0k) | 74.4k | 164 | 112 | 14.5k |
| Treehouse | 83.4k | 83.3k | 73.3k | 112 | 107 | 22.4k |
| Jungle | 76.6k | 76.5k | 66.5k | 114 | 109 | 9.3k |
| Snowville | 71.6k | 71.5k | 61.5k | 112 | 108 | 27.2k |
| Gorge | 93.2k | 95.5k (wide 95.2k) | 85.5k | 139 | 126 | 36.4k |
| Old House | 83.3k | 83.3k (zone worst pair, test/coopm5house) | 82.4k (one level) | 420 | 265 | not split |

Notes: Gorge measures above its coopbudget row because the sweep keeps the meshes of the heaviest cell and the cats on top; it is within the place ceiling pin. The Gorge also draws grass tufts that none of these numbers include (quality.js: up to about 41k triangles on HIGH, about 11k on LOW). Shadow pass triangles are extra on top of the drawn set: a frame is roughly drawn set + caster triangles (cats 26.6k + the place column), for example Lighthouse about 79.8k + 41.1k + 26.6k = 147k vertex work on HIGH or LOW with shadows on.

The 70,000 worst-spot line was set for one full cat. Solo (full cat alone) is already over it in Greenhouse, Treehouse, Gorge and Old House. Couch adds a flat 10.0k (a simple cat in the heaviest outfit; a bare simple cat is 5.0k).

## What each lever costs and buys

| Lever | Saves | Costs | Status |
|---|---|---|---|
| Second cat always simple | 6.6k triangles and a few draws against a second full cat | none | already done |
| Cat one also simple in couch | another 6.6k | the child own cat looks flatter; she picked its look | not recommended |
| Shadows off for cat two only | 51 shadow draws, 10.0k shadow triangles | cat two stands without a shadow while cat one has one; the two ground marks stay | needs a small change in remotecats or coop (not one line, a visible change) |
| Shadow-light rung (rung 4, parts under 0.3 m stop casting) | cat casters 106 to 34 (72 draws), about 10k of the 26.6k cat shadow triangles; place casters unchanged (merged chunks) | tiny shadows (paws, collars, whiskers) vanish | exists: adaptive rung 4 |
| Lite rung (rung 5, no shadow pass, pixel ratio 1, no clouds) | the whole shadow pass: 42k to 68k triangles per place, all caster draws | no shadows at all, thinner grass and strays | exists: adaptive rung 5 |
| LOW tier (rung 3) | post-fx off, pixel ratio 1.5, shadow map 1024, grass 11k not 41k (Gorge), strays 14 | softer picture, no bloom or MSAA | exists; iPad 7 already starts here by device profile |
| Zone culling / frustum | nothing at these places (merged chunks) | none | cannot help without splitting meshes |

No tier changes the triangle count of the place or of the cats: the tiers cut shadows, grass, post-fx and pixels. The cat simple variant is the only existing triangle lever for the cats.

## Recommendation

1. Keep the second cat simple and change no place ceiling: nothing here is a regression, and the 70k line is a single-cat line that couch cannot meet without a change in look.
2. Do not force a tier on the iPad Pro, iPhone 18 or desktop: the walks fit there already (iPhone 18 held 60 fps on HIGH in the Neighborhood, cpu 4.6 ms).
3. For an iPad 7 (and any device that starts on rung 3 or lower) start couch walks one rung lower, so the first couch minute is on the shadow-light rung (cats 106 to 34 casters) instead of spending it stuttering down the ladder. This is the largest saving that costs no geometry. It needs a small change in `adaptquality.js` (couch flag adds one to the start rung), with tests; not made here.
4. Keep shadows on for both cats on HIGH and MED. Shadow off for cat two alone is the cheapest visible trade if a real iPad reading shows trouble; try it only after that reading.
5. Before any further art in these seven places, remember the places are one merged chunk each: adding detail adds triangles to every frame in full, in both shadow and main pass when it casts.

## Owner decisions

- A. Start couch walks one rung lower on rung 3 or lower devices (recommended default: yes, shadow-light for iPad 7).
- B. Leave cat one full (recommended default: yes) or draw both cats simple in couch (saves 6.6k, flatter cat).
- C. Allow cat two without a shadow if an iPad 7 reading needs it (recommended default: not until a reading says so).
- D. Take a real iPad 7 couch reading in Greenhouse and Gorge (worst two) before deciding A to C.

## Check of 2026-12-17

Read against the code and a fresh run of the `coopbudget` scene (place + full cat + simple cat + marks with the hop puff, the same sum the test makes). The scene sweep (drawn set, draws, casters in the sun box, shadow-pass triangles) was **not** redone: the tables above keep their 2026-11-27 values for those columns, and Finding 1 (merged chunks, so drawn set ~ whole scene) still holds because the whole-scene figure moved the same way as the places did.

### Claims against the code

| Claim | Now |
|---|---|
| Cat two is drawn simple | **Still true.** `src/remotecats.js:152` builds every co-walker with `buildCat(..., { simple: true })`; `src/coop/second.js:7` says cat two is that same kind of co-walker. `test/coopbudget.test.js` still pins the simple cat's 10,008 triangles / 51 meshes (ceiling 10,510 / 54) next to the full cat's 16,588 / 55. |
| The cats' bill (26.6k, 106 meshes, marks 72 + puff 16) | **Still true** (the test's numbers are unchanged; the totals below minus each place's own count come to 26,684 = 16,588 + 10,008 + 88). |
| The 70,000 worst-spot line is for one full cat | **Still true** as a line (still the number in `test/housebudget.test.js`, `test/woodsgrowcore.test.js`, `coopbudget` comments). The Gorge place alone is now 70,241 triangles in the coopbudget build (`src/world/holidayspots.js:401` says 69,542 built), so it sits at the line, not under it. |
| Gorge grass tufts, about 41k triangles on HIGH, about 11k on LOW | **Still true.** `src/render/quality.js`: HIGH radius 9 / spacing 0.3 is 4,053 tufts at most, LOW 1,129 tufts (11k triangles). |
| Widest couch zoom is `MAX_ZOOM_STEP` | **Still true as a name and value:** `src/camzoom.js:37`, 3 (four steps, 11.0 m back, 6.5 m up). One addition: `ZOOM_CAPPED_AREAS` (`camzoom.js:55`) stops Treehouse and Crystal at step 2, so a real couch walk there never zooms as wide as the sweep assumed; this only makes those two places' drawn sets smaller, and the finding is unchanged. |
| `shadowFitRadius` 20 | **Still true**, `src/render/quality.js:46` (HIGH) and `:134` (LOW), used by `src/game/walk.js:622`. |
| Couch seats in "seven places" | **Out of date.** `src/coop/seats.js:11` now has rows for nine places: Moon, Reef, Crystal, Snowville, Greenhouse, Lighthouse, Jungle, Treehouse, Venice. The table above is the old seven (it has the Gorge and Old House, which have no seat row, and none of Moon, Reef, Crystal, Venice). |

### Whole scene, couch, now against then

| Place | Then (2026-11-27) | Now | Change |
|---|---|---|---|
| Lighthouse | 80.9k | 79,985 | -1.1% |
| Greenhouse | 85.3k | 85,369 | 0% |
| Treehouse | 83.4k | 78,307 | **-6.1%** |
| Jungle | 76.6k | 78,325 | +2.2% |
| Snowville | 71.6k | 73,311 | +2.4% |
| Gorge | 93.2k (sweep) | 96,925 | +4.0% |
| Old House | 83.3k (zone worst pair) | 97,938 whole scene | not comparable: the zone pair was not re-swept (`test/coopm5house.test.js` holds it) |
| Crystal (new here) | not measured | 46,782 | |
| Reef (new here) | not measured | 70,257 | |
| Moon (new here) | not measured | 63,725 | |
| Venice (new here) | not measured | 80,445 | |

Only Treehouse moved by more than 5%. Its `coopbudget` row comment records 85,063 measured after beauty round four (2026-11-28) and the place now builds at 78,307 with the same 115 meshes, so the row's ceiling (85,110) has about 6.8k of slack; not changed here (docs only).

Solo line, estimated as the whole scene minus the second cat and marks (about 10.1k): Lighthouse 69.9k, Greenhouse 75.3k, Treehouse 68.2k, Jungle 68.2k, Snowville 63.2k, Gorge 86.8k. So "solo is already over 70,000 in Greenhouse, Treehouse, Gorge and Old House" is now **Greenhouse, Gorge and Old House**: Treehouse dropped under it. The flat +10.0k couch cost (a simple cat in the heaviest outfit) is unchanged.

The recommendations and owner decisions stand. A and D should now also cover Reef, Venice and Crystal in the iPad 7 reading list only if a reading is taken at all: their whole scenes are 46.8k to 80.4k, below the Greenhouse and the Gorge.
